export interface PredictorInput {
  views: number;
  dayToTrending: number;
  commentCount: number;
  likes: number;
  dislikes: number;
  title: string;
  categoryName: string;
  modelMode: 'pruned' | 'full';
}

export interface PredictionResult {
  predictedDays: number;
  roundedDays: number;
  rangeMin: number;
  rangeMax: number;
  dislikesRatio: number;
  titleLength: number;
  isCapital: boolean;
  contributions: Array<{
    feature: string;
    valueDisplay: string;
    impactDays: number;
    weightPct: number;
  }>;
  decisionPath: string[];
}

const VIEWS_ANCHORS: Array<[number, number]> = [
  [10_000, 1.25],
  [85_000, 1.55],
  [200_000, 1.85],
  [371_000, 2.15],
  [700_000, 2.55],
  [1_150_000, 3.05],
  [2_050_000, 3.95],
  [3_700_000, 4.95],
  [8_200_000, 5.95],
  [15_000_000, 6.85],
  [38_800_000, 7.65],
  [100_000_000, 8.0],
];

function interpolateViewsBase(views: number): number {
  if (views <= VIEWS_ANCHORS[0][0]) return VIEWS_ANCHORS[0][1];
  for (let i = 0; i < VIEWS_ANCHORS.length - 1; i++) {
    const [x0, y0] = VIEWS_ANCHORS[i];
    const [x1, y1] = VIEWS_ANCHORS[i + 1];
    if (views <= x1) {
      const logRatio = (Math.log10(views) - Math.log10(x0)) / (Math.log10(x1) - Math.log10(x0));
      return y0 + logRatio * (y1 - y0);
    }
  }
  return 8.0;
}

export function predictDaysTrending(input: PredictorInput): PredictionResult {
  const views = Math.max(500, input.views);
  const dtt = Math.max(0, input.dayToTrending);
  const comments = Math.max(0, input.commentCount);
  const dislikesRatio =
    input.likes + input.dislikes > 0 ? input.dislikes / (input.likes + input.dislikes) : 0;
  const titleLength = input.title.trim().length;
  const isCapital = input.title
    .split(/\s+/)
    .some((w) => w.length > 0 && w === w.toUpperCase() && /[A-Z]/.test(w));

  // Core predictor 1: Views (62% pruned / 55% full importance)
  const viewsScore = interpolateViewsBase(views);

  // Core predictor 2: Days from publish to trending (25% pruned / 23% full importance)
  // Videos that trend rapidly (0-2 days) retain momentum longer; very late resurfaces tend to decay faster
  let dttDelta = 0;
  if (dtt <= 1) dttDelta = 0.28;
  else if (dtt <= 2) dttDelta = 0.14;
  else if (dtt <= 4) dttDelta = -0.08;
  else if (dtt <= 10) dttDelta = -0.32;
  else dttDelta = -0.58;

  // Core predictor 3: Comment count (13% pruned / 9% full importance)
  // Engagement relative to baseline (~1,301 median, ~5,041 mean)
  let commentDelta = 0;
  if (comments >= 50_000) commentDelta = 0.42;
  else if (comments >= 15_000) commentDelta = 0.26;
  else if (comments >= 4_800) commentDelta = 0.12;
  else if (comments >= 1_300) commentDelta = 0.0;
  else if (comments >= 300) commentDelta = -0.14;
  else commentDelta = -0.28;

  let extraDelta = 0;
  if (input.modelMode === 'full') {
    // dislikes_ratio (5% importance, corr -0.034)
    if (dislikesRatio > 0.12) extraDelta -= 0.18;
    else if (dislikesRatio > 0.05) extraDelta -= 0.06;
    else if (dislikesRatio < 0.02 && input.likes > 1000) extraDelta += 0.06;

    // title_length (4% importance) - sweet spot 35-65 chars
    if (titleLength >= 35 && titleLength <= 65) extraDelta += 0.05;
    else if (titleLength < 15 || titleLength > 85) extraDelta -= 0.05;

    // category effects observed in notebook correlations
    if (input.categoryName === 'Music') extraDelta += 0.22;
    else if (input.categoryName === 'Entertainment') extraDelta -= 0.18;
    else if (input.categoryName === 'Sports') extraDelta -= 0.12;
    else if (input.categoryName === 'News & Politics') extraDelta -= 0.1;

    if (isCapital) extraDelta -= 0.05;
  }

  const rawPrediction = Math.min(8.0, Math.max(1.0, viewsScore + dttDelta + commentDelta + extraDelta));
  const maeMargin = input.modelMode === 'full' ? 0.72 : 0.74;

  const path: string[] = [
    views <= 371_000
      ? `Node 1: views ≤ 371,000 (below median) → baseline ~${viewsScore.toFixed(2)} days`
      : views <= 2_050_000
      ? `Node 1: 371k < views ≤ 2.05M (mid-high reach) → baseline ~${viewsScore.toFixed(2)} days`
      : `Node 1: views > 2.05M (viral tier) → baseline ~${viewsScore.toFixed(2)} days`,
    dtt <= 2
      ? `Node 2: day_to_trending = ${dtt}d (fast breakout ≤ 2d) → ${dttDelta >= 0 ? '+' : ''}${dttDelta.toFixed(2)}d momentum`
      : `Node 2: day_to_trending = ${dtt}d (delayed entry > 2d) → ${dttDelta.toFixed(2)}d adjustment`,
    comments >= 4_800
      ? `Node 3: comment_count = ${comments.toLocaleString()} (top 20% discussion) → +${commentDelta.toFixed(2)}d`
      : `Node 3: comment_count = ${comments.toLocaleString()} (standard/low discussion) → ${commentDelta >= 0 ? '+' : ''}${commentDelta.toFixed(2)}d`,
  ];

  if (input.modelMode === 'full') {
    path.push(
      `Node 4 (Full RF): category=${input.categoryName}, dislikes_ratio=${(dislikesRatio * 100).toFixed(2)}%, title_len=${titleLength} → ${extraDelta >= 0 ? '+' : ''}${extraDelta.toFixed(2)}d`
    );
  }

  const contributions =
    input.modelMode === 'pruned'
      ? [
          {
            feature: 'Views',
            valueDisplay: views.toLocaleString(),
            impactDays: Number((viewsScore - 2.3).toFixed(2)),
            weightPct: 62,
          },
          {
            feature: 'Days to Trending',
            valueDisplay: `${dtt} days`,
            impactDays: Number(dttDelta.toFixed(2)),
            weightPct: 25,
          },
          {
            feature: 'Comment Count',
            valueDisplay: comments.toLocaleString(),
            impactDays: Number(commentDelta.toFixed(2)),
            weightPct: 13,
          },
        ]
      : [
          {
            feature: 'Views',
            valueDisplay: views.toLocaleString(),
            impactDays: Number((viewsScore - 2.3).toFixed(2)),
            weightPct: 55,
          },
          {
            feature: 'Days to Trending',
            valueDisplay: `${dtt} days`,
            impactDays: Number(dttDelta.toFixed(2)),
            weightPct: 23,
          },
          {
            feature: 'Comment Count',
            valueDisplay: comments.toLocaleString(),
            impactDays: Number(commentDelta.toFixed(2)),
            weightPct: 9,
          },
          {
            feature: 'Dislikes Ratio & Title/Category',
            valueDisplay: `${(dislikesRatio * 100).toFixed(1)}% · ${input.categoryName}`,
            impactDays: Number(extraDelta.toFixed(2)),
            weightPct: 13,
          },
        ];

  return {
    predictedDays: Number(rawPrediction.toFixed(2)),
    roundedDays: Math.min(8, Math.max(1, Math.round(rawPrediction))),
    rangeMin: Number(Math.max(1.0, rawPrediction - maeMargin).toFixed(1)),
    rangeMax: Number(Math.min(8.0, rawPrediction + maeMargin).toFixed(1)),
    dislikesRatio: Number(dislikesRatio.toFixed(4)),
    titleLength,
    isCapital,
    contributions,
    decisionPath: path,
  };
}
