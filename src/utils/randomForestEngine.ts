import { VideoSampleRecord } from '../data/youtubeAnalysisData';

export type FeatureKey =
  | 'views'
  | 'day_to_trending'
  | 'comment_count'
  | 'dislikes_ratio'
  | 'title_length'
  | 'is_capital';

export const FEATURE_LABELS: Record<FeatureKey, string> = {
  views: 'Views',
  day_to_trending: 'Days to Trending',
  comment_count: 'Comment Count',
  dislikes_ratio: 'Dislikes Ratio',
  title_length: 'Title Length',
  is_capital: 'All-Caps Title Word',
};

export interface TreeNode {
  id: string;
  depth: number;
  isLeaf: boolean;
  sampleCount: number;
  samplePct: number;
  prediction: number;
  mse: number;
  splitFeature?: FeatureKey;
  splitThreshold?: number;
  left?: TreeNode;
  right?: TreeNode;
}

export interface TrainedRandomForest {
  mode: 'pruned' | 'full';
  features: FeatureKey[];
  trees: TreeNode[];
  trainingSamples: number;
  testSamples: number;
  metrics: {
    mae: number;
    mse: number;
    rmse: number;
    rSquaredPct: number;
    mapeAccuracyPct: number;
  };
  featureImportances: Array<{
    feature: FeatureKey;
    label: string;
    importance: number;
  }>;
}

export interface ForestPredictionInput {
  views: number;
  day_to_trending: number;
  comment_count: number;
  dislikes_ratio: number;
  title_length: number;
  is_capital: number;
}

export interface ForestPredictionResult {
  predictedDays: number;
  roundedDays: number;
  treeStdDev: number;
  rangeMin: number;
  rangeMax: number;
  treePredictions: number[];
  selectedTreePath: string[];
  selectedTreeVisitedIds: string[];
  contributions: Array<{
    feature: FeatureKey;
    label: string;
    valueDisplay: string;
    deltaDays: number;
  }>;
}

interface TrainingRow {
  x: Record<FeatureKey, number>;
  y: number;
}

function createSeededRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function meanAndMse(rows: TrainingRow[]): { mean: number; mse: number } {
  const n = rows.length;
  if (n === 0) return { mean: 0, mse: 0 };
  let sum = 0;
  for (let i = 0; i < n; i++) sum += rows[i].y;
  const mean = sum / n;
  let sq = 0;
  for (let i = 0; i < n; i++) {
    const d = rows[i].y - mean;
    sq += d * d;
  }
  return { mean, mse: sq / n };
}

function candidateThresholds(values: number[], maxCandidates = 18): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  const unique: number[] = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i === 0 || sorted[i] !== sorted[i - 1]) unique.push(sorted[i]);
  }
  if (unique.length <= 1) return [];
  if (unique.length <= maxCandidates + 1) {
    const mids: number[] = [];
    for (let i = 0; i < unique.length - 1; i++) {
      mids.push((unique[i] + unique[i + 1]) / 2);
    }
    return mids;
  }
  const mids: number[] = [];
  for (let q = 1; q <= maxCandidates; q++) {
    const idx = Math.min(unique.length - 2, Math.floor((q / (maxCandidates + 1)) * unique.length));
    mids.push((unique[idx] + unique[idx + 1]) / 2);
  }
  return mids;
}

function buildRegressionTree(
  rows: TrainingRow[],
  totalRootSamples: number,
  features: FeatureKey[],
  depth: number,
  maxDepth: number,
  minSamplesSplit: number,
  maxFeaturesPerSplit: number,
  nodeId: string,
  rng: () => number,
  importanceAccumulator: Record<FeatureKey, number>
): TreeNode {
  const { mean, mse } = meanAndMse(rows);
  const n = rows.length;
  const samplePct = Number(((n / Math.max(1, totalRootSamples)) * 100).toFixed(1));

  if (depth >= maxDepth || n < minSamplesSplit || mse < 1e-6) {
    return {
      id: nodeId,
      depth,
      isLeaf: true,
      sampleCount: n,
      samplePct,
      prediction: Number(mean.toFixed(2)),
      mse: Number(mse.toFixed(3)),
    };
  }

  // Random feature subset per split (standard Random Forest)
  const shuffled = [...features];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const chosenFeatures = shuffled.slice(0, Math.min(maxFeaturesPerSplit, shuffled.length));

  let bestFeature: FeatureKey | null = null;
  let bestThreshold = 0;
  let bestGain = 0;
  let bestLeft: TrainingRow[] = [];
  let bestRight: TrainingRow[] = [];

  const totalSum = rows.reduce((acc, r) => acc + r.y, 0);
  const parentSse = mse * n;

  for (const feat of chosenFeatures) {
    const vals = rows.map((r) => r.x[feat]);
    const thresholds = candidateThresholds(vals);

    for (const thresh of thresholds) {
      let leftCount = 0;
      let leftSum = 0;
      let leftSqSum = 0;
      let rightSqSum = 0;

      for (let i = 0; i < n; i++) {
        const val = rows[i].x[feat];
        const y = rows[i].y;
        if (val <= thresh) {
          leftCount++;
          leftSum += y;
          leftSqSum += y * y;
        } else {
          rightSqSum += y * y;
        }
      }

      const rightCount = n - leftCount;
      if (leftCount < 3 || rightCount < 3) continue;

      const rightSum = totalSum - leftSum;
      const leftSse = leftSqSum - (leftSum * leftSum) / leftCount;
      const rightSse = rightSqSum - (rightSum * rightSum) / rightCount;
      const gain = parentSse - (leftSse + rightSse);

      if (gain > bestGain) {
        bestGain = gain;
        bestFeature = feat;
        bestThreshold = thresh;
      }
    }
  }

  if (!bestFeature || bestGain <= 1e-4) {
    return {
      id: nodeId,
      depth,
      isLeaf: true,
      sampleCount: n,
      samplePct,
      prediction: Number(mean.toFixed(2)),
      mse: Number(mse.toFixed(3)),
    };
  }

  bestLeft = [];
  bestRight = [];
  for (let i = 0; i < n; i++) {
    if (rows[i].x[bestFeature] <= bestThreshold) bestLeft.push(rows[i]);
    else bestRight.push(rows[i]);
  }

  importanceAccumulator[bestFeature] += bestGain;

  const left = buildRegressionTree(
    bestLeft,
    totalRootSamples,
    features,
    depth + 1,
    maxDepth,
    minSamplesSplit,
    maxFeaturesPerSplit,
    `${nodeId}L`,
    rng,
    importanceAccumulator
  );
  const right = buildRegressionTree(
    bestRight,
    totalRootSamples,
    features,
    depth + 1,
    maxDepth,
    minSamplesSplit,
    maxFeaturesPerSplit,
    `${nodeId}R`,
    rng,
    importanceAccumulator
  );

  return {
    id: nodeId,
    depth,
    isLeaf: false,
    sampleCount: n,
    samplePct,
    prediction: Number(mean.toFixed(2)),
    mse: Number(mse.toFixed(3)),
    splitFeature: bestFeature,
    splitThreshold: bestThreshold,
    left,
    right,
  };
}

function predictSingleTree(
  node: TreeNode,
  x: Record<FeatureKey, number>,
  visitedIds?: string[]
): number {
  if (visitedIds) visitedIds.push(node.id);
  if (node.isLeaf || !node.splitFeature || node.splitThreshold === undefined) {
    return node.prediction;
  }
  if (x[node.splitFeature] <= node.splitThreshold) {
    return node.left ? predictSingleTree(node.left, x, visitedIds) : node.prediction;
  }
  return node.right ? predictSingleTree(node.right, x, visitedIds) : node.prediction;
}

export function trainRandomForest(
  records: VideoSampleRecord[],
  mode: 'pruned' | 'full',
  numTrees = 25,
  maxDepth = 4
): TrainedRandomForest {
  const clean = records.filter((r) => !r.video_error_or_removed);
  const capped = clean.length > 2500 ? clean.slice(0, 2500) : clean;

  const features: FeatureKey[] =
    mode === 'pruned'
      ? ['views', 'day_to_trending', 'comment_count']
      : ['views', 'day_to_trending', 'comment_count', 'dislikes_ratio', 'title_length', 'is_capital'];

  const allRows: TrainingRow[] = capped.map((r) => ({
    x: {
      views: r.views,
      day_to_trending: r.day_to_trending,
      comment_count: r.comment_count,
      dislikes_ratio: r.dislikes_ratio,
      title_length: r.title_length,
      is_capital: r.is_capital ? 1 : 0,
    },
    y: Math.min(8, Math.max(1, r.days_trending)),
  }));

  const rng = createSeededRng(mode === 'pruned' ? 1042 : 2042);

  // Deterministic 75/25 train/test split mirroring sklearn train_test_split(test_size=0.25)
  const indices = allRows.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const splitIdx = Math.max(10, Math.floor(indices.length * 0.75));
  const trainRows = indices.slice(0, splitIdx).map((i) => allRows[i]);
  const testRows = indices.slice(splitIdx).map((i) => allRows[i]);

  const importanceAccumulator: Record<FeatureKey, number> = {
    views: 0,
    day_to_trending: 0,
    comment_count: 0,
    dislikes_ratio: 0,
    title_length: 0,
    is_capital: 0,
  };

  const maxFeaturesPerSplit = mode === 'pruned' ? 2 : 3;
  const trees: TreeNode[] = [];

  for (let t = 0; t < numTrees; t++) {
    // Bootstrap sample
    const boot: TrainingRow[] = [];
    for (let i = 0; i < trainRows.length; i++) {
      boot.push(trainRows[Math.floor(rng() * trainRows.length)]);
    }
    const tree = buildRegressionTree(
      boot,
      boot.length,
      features,
      0,
      maxDepth,
      10,
      maxFeaturesPerSplit,
      'R',
      rng,
      importanceAccumulator
    );
    trees.push(tree);
  }

  // Evaluate on testRows
  let absErr = 0;
  let sqErr = 0;
  let mapeSum = 0;
  const evalRows = testRows.length > 0 ? testRows : trainRows;
  const meanY = evalRows.reduce((acc, r) => acc + r.y, 0) / evalRows.length;
  let totalSs = 0;

  for (const row of evalRows) {
    let predSum = 0;
    for (const tree of trees) predSum += predictSingleTree(tree, row.x);
    const pred = predSum / trees.length;
    const err = Math.abs(pred - row.y);
    absErr += err;
    sqErr += err * err;
    mapeSum += err / Math.max(1, row.y);
    totalSs += (row.y - meanY) * (row.y - meanY);
  }

  const mae = absErr / evalRows.length;
  const mse = sqErr / evalRows.length;
  const rmse = Math.sqrt(mse);
  const r2 = totalSs > 0 ? Math.max(0, 1 - sqErr / totalSs) : 0;
  const mapeAcc = Math.max(0, 100 - (mapeSum / evalRows.length) * 100);

  const totalImp = features.reduce((sum, f) => sum + importanceAccumulator[f], 0);
  const featureImportances = features
    .map((f) => ({
      feature: f,
      label: FEATURE_LABELS[f],
      importance: totalImp > 0 ? Number((importanceAccumulator[f] / totalImp).toFixed(3)) : Number((1 / features.length).toFixed(3)),
    }))
    .sort((a, b) => b.importance - a.importance);

  return {
    mode,
    features,
    trees,
    trainingSamples: trainRows.length,
    testSamples: testRows.length,
    metrics: {
      mae: Number(mae.toFixed(4)),
      mse: Number(mse.toFixed(4)),
      rmse: Number(rmse.toFixed(4)),
      rSquaredPct: Number((r2 * 100).toFixed(2)),
      mapeAccuracyPct: Number(mapeAcc.toFixed(2)),
    },
    featureImportances,
  };
}

export function formatThreshold(feature: FeatureKey, val: number): string {
  if (feature === 'views' || feature === 'comment_count') {
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2)}M`;
    if (val >= 1_000) return `${(val / 1_000).toFixed(1)}k`;
    return String(Math.round(val));
  }
  if (feature === 'dislikes_ratio') return `${(val * 100).toFixed(2)}%`;
  if (feature === 'is_capital') return val >= 0.5 ? '1 (Yes)' : '0 (No)';
  return val.toFixed(1);
}

export function predictWithForest(
  forest: TrainedRandomForest,
  input: ForestPredictionInput,
  selectedTreeIndex: number
): ForestPredictionResult {
  const x: Record<FeatureKey, number> = {
    views: input.views,
    day_to_trending: input.day_to_trending,
    comment_count: input.comment_count,
    dislikes_ratio: input.dislikes_ratio,
    title_length: input.title_length,
    is_capital: input.is_capital,
  };

  const treePredictions = forest.trees.map((tree) => predictSingleTree(tree, x));
  const meanPred =
    treePredictions.reduce((sum, p) => sum + p, 0) / Math.max(1, treePredictions.length);

  const variance =
    treePredictions.reduce((sum, p) => sum + (p - meanPred) * (p - meanPred), 0) /
    Math.max(1, treePredictions.length);
  const stdDev = Math.sqrt(variance);

  // Trace path in selected tree
  const safeIdx = Math.min(forest.trees.length - 1, Math.max(0, selectedTreeIndex));
  const tree = forest.trees[safeIdx];
  const visitedIds: string[] = [];
  const pathSteps: string[] = [];

  let cursor: TreeNode | undefined = tree;
  while (cursor) {
    const current: TreeNode = cursor;
    visitedIds.push(current.id);
    if (current.isLeaf || !current.splitFeature || current.splitThreshold === undefined) {
      pathSteps.push(
        `Leaf [${current.id}]: n=${current.sampleCount} (${current.samplePct}%) → predict ${current.prediction.toFixed(2)}d (MSE ${current.mse.toFixed(2)})`
      );
      break;
    }
    const f: FeatureKey = current.splitFeature;
    const t: number = current.splitThreshold;
    const goLeft: boolean = x[f] <= t;
    pathSteps.push(
      `${FEATURE_LABELS[f]} (${formatThreshold(f, x[f])}) ${goLeft ? '≤' : '>'} ${formatThreshold(f, t)} → ${goLeft ? 'Left' : 'Right'}`
    );
    cursor = goLeft ? current.left : current.right;
  }

  // Approximate per-feature attribution relative to root baseline via single-feature baseline sensitivity
  const baselineX: Record<FeatureKey, number> = {
    views: 371_176,
    day_to_trending: 1,
    comment_count: 1301,
    dislikes_ratio: 0.03,
    title_length: 51,
    is_capital: 0,
  };

  const basePred =
    forest.trees.reduce((sum, tNode) => sum + predictSingleTree(tNode, baselineX), 0) /
    Math.max(1, forest.trees.length);

  const contributions = forest.features.map((f) => {
    const perturbed: Record<FeatureKey, number> = { ...baselineX, [f]: x[f] };
    const pVal =
      forest.trees.reduce((sum, tNode) => sum + predictSingleTree(tNode, perturbed), 0) /
      Math.max(1, forest.trees.length);
    return {
      feature: f,
      label: FEATURE_LABELS[f],
      valueDisplay: formatThreshold(f, x[f]),
      deltaDays: Number((pVal - basePred).toFixed(2)),
    };
  });

  return {
    predictedDays: Number(meanPred.toFixed(2)),
    roundedDays: Math.min(8, Math.max(1, Math.round(meanPred))),
    treeStdDev: Number(stdDev.toFixed(2)),
    rangeMin: Number(Math.max(1.0, meanPred - Math.max(0.4, stdDev)).toFixed(1)),
    rangeMax: Number(Math.min(8.0, meanPred + Math.max(0.4, stdDev)).toFixed(1)),
    treePredictions,
    selectedTreePath: pathSteps,
    selectedTreeVisitedIds: visitedIds,
    contributions,
  };
}
