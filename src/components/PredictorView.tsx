import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { BookmarkPlus, Check, Trash2 } from 'lucide-react';
import {
  AnalysisDatasetState,
  CA_CATEGORIES,
  VideoSampleRecord,
} from '../data/youtubeAnalysisData';
import {
  predictWithForest,
  trainRandomForest,
} from '../utils/randomForestEngine';
import { DecisionTreeDiagram } from './DecisionTreeDiagram';

export interface ScenarioDraft {
  label: string;
  views: number;
  dayToTrending: number;
  commentCount: number;
  likes: number;
  dislikes: number;
  title: string;
  categoryName: string;
}

export interface SavedScenario extends ScenarioDraft {
  id: string;
  modelMode: 'pruned' | 'full';
  predictedDays: number;
  rangeMin: number;
  rangeMax: number;
  dislikesRatio: number;
  titleLength: number;
  isCapital: boolean;
  savedAt: string;
}

interface PredictorViewProps {
  data: AnalysisDatasetState;
  trainingRecords: VideoSampleRecord[];
  importedScenario: ScenarioDraft | null;
  onClearImportedScenario: () => void;
}

const STORAGE_KEY = 'yt_trends_saved_scenarios_v1';

const PRESETS: ScenarioDraft[] = [
  {
    label: 'Music Release (Eminem)',
    views: 17_158_579,
    dayToTrending: 4,
    commentCount: 125_882,
    likes: 787_425,
    dislikes: 43_420,
    title: 'Eminem - Walk On Water (Audio) ft. Beyoncé',
    categoryName: 'Music',
  },
  {
    label: 'Creator Unboxing (iDubbbzTV)',
    views: 1_014_651,
    dayToTrending: 1,
    commentCount: 13_030,
    likes: 127_794,
    dislikes: 1_688,
    title: 'PLUSH - Bad Unboxing Fan Mail',
    categoryName: 'Comedy',
  },
  {
    label: 'Mid-Size Tech Review',
    views: 620_000,
    dayToTrending: 1,
    commentCount: 4_200,
    likes: 31_000,
    dislikes: 640,
    title: 'Flagship Camera Blind Test After 30 Days',
    categoryName: 'Science & Technology',
  },
  {
    label: 'Slow-Burn News Clip',
    views: 210_000,
    dayToTrending: 5,
    commentCount: 920,
    likes: 4_100,
    dislikes: 580,
    title: 'BREAKING Policy Update And Live Panel Reaction',
    categoryName: 'News & Politics',
  },
];

function loadSavedScenarios(): SavedScenario[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const PredictorView: React.FC<PredictorViewProps> = ({
  data,
  trainingRecords,
  importedScenario,
  onClearImportedScenario,
}) => {
  const [modelMode, setModelMode] = useState<'pruned' | 'full'>('pruned');
  const [views, setViews] = useState<number>(1_014_651);
  const [dayToTrending, setDayToTrending] = useState<number>(1);
  const [commentCount, setCommentCount] = useState<number>(13_030);
  const [likes, setLikes] = useState<number>(127_794);
  const [dislikes, setDislikes] = useState<number>(1_688);
  const [title, setTitle] = useState<string>('PLUSH - Bad Unboxing Fan Mail');
  const [categoryName, setCategoryName] = useState<string>('Comedy');
  const [scenarioName, setScenarioName] = useState<string>('Creator Unboxing Cut');
  const [selectedTreeIndex, setSelectedTreeIndex] = useState<number>(5);

  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>(loadSavedScenarios);
  const [compareIds, setCompareIds] = useState<string[]>(() =>
    loadSavedScenarios()
      .slice(0, 3)
      .map((s) => s.id)
  );

  // Persist saved scenarios to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedScenarios));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedScenarios]);

  // Apply video loaded from Explorer "Test in Predictor"
  useEffect(() => {
    if (!importedScenario) return;
    setViews(importedScenario.views);
    setDayToTrending(importedScenario.dayToTrending);
    setCommentCount(importedScenario.commentCount);
    setLikes(importedScenario.likes);
    setDislikes(importedScenario.dislikes);
    setTitle(importedScenario.title);
    setCategoryName(importedScenario.categoryName);
    setScenarioName(importedScenario.label.slice(0, 42));
    onClearImportedScenario();
  }, [importedScenario, onClearImportedScenario]);

  // Train real in-browser Random Forests (25 trees, depth 4)
  const prunedForest = useMemo(
    () => trainRandomForest(trainingRecords, 'pruned', 25, 4),
    [trainingRecords]
  );
  const fullForest = useMemo(
    () => trainRandomForest(trainingRecords, 'full', 25, 4),
    [trainingRecords]
  );

  const activeForest = modelMode === 'pruned' ? prunedForest : fullForest;

  const dislikesRatio = likes + dislikes > 0 ? dislikes / (likes + dislikes) : 0;
  const titleLength = title.trim().length;
  const isCapital = title
    .split(/\s+/)
    .some((w) => w.length > 0 && w === w.toUpperCase() && /[A-Z]/.test(w));

  const prediction = useMemo(
    () =>
      predictWithForest(
        activeForest,
        {
          views,
          day_to_trending: dayToTrending,
          comment_count: commentCount,
          dislikes_ratio: dislikesRatio,
          title_length: titleLength,
          is_capital: isCapital ? 1 : 0,
        },
        selectedTreeIndex
      ),
    [
      activeForest,
      views,
      dayToTrending,
      commentCount,
      dislikesRatio,
      titleLength,
      isCapital,
      selectedTreeIndex,
    ]
  );

  const assignableCategories = useMemo(
    () => CA_CATEGORIES.filter((c) => c.assignable).map((c) => c.title),
    []
  );

  const applyDraft = (draft: ScenarioDraft) => {
    setViews(draft.views);
    setDayToTrending(draft.dayToTrending);
    setCommentCount(draft.commentCount);
    setLikes(draft.likes);
    setDislikes(draft.dislikes);
    setTitle(draft.title);
    setCategoryName(draft.categoryName);
    setScenarioName(draft.label);
  };

  const handleSaveScenario = () => {
    const cleanName = scenarioName.trim() || `Scenario ${savedScenarios.length + 1}`;
    const newItem: SavedScenario = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: cleanName,
      views,
      dayToTrending,
      commentCount,
      likes,
      dislikes,
      title,
      categoryName,
      modelMode,
      predictedDays: prediction.predictedDays,
      rangeMin: prediction.rangeMin,
      rangeMax: prediction.rangeMax,
      dislikesRatio: Number(dislikesRatio.toFixed(4)),
      titleLength,
      isCapital,
      savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setSavedScenarios((prev) => [newItem, ...prev]);
    setCompareIds((prev) => [newItem.id, ...prev].slice(0, 4));
  };

  const handleAddStarterScenarios = () => {
    const starters = PRESETS.slice(0, 3).map((p, idx) => {
      const dr = p.likes + p.dislikes > 0 ? p.dislikes / (p.likes + p.dislikes) : 0;
      const tLen = p.title.length;
      const isCap = p.title
        .split(/\s+/)
        .some((w) => w.length > 0 && w === w.toUpperCase() && /[A-Z]/.test(w));
      const res = predictWithForest(
        activeForest,
        {
          views: p.views,
          day_to_trending: p.dayToTrending,
          comment_count: p.commentCount,
          dislikes_ratio: dr,
          title_length: tLen,
          is_capital: isCap ? 1 : 0,
        },
        selectedTreeIndex
      );
      return {
        ...p,
        id: `starter-${Date.now()}-${idx}`,
        modelMode,
        predictedDays: res.predictedDays,
        rangeMin: res.rangeMin,
        rangeMax: res.rangeMax,
        dislikesRatio: Number(dr.toFixed(4)),
        titleLength: tLen,
        isCapital: isCap,
        savedAt: 'Preset',
      };
    });
    setSavedScenarios(starters);
    setCompareIds(starters.map((s) => s.id));
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleDeleteScenario = (id: string) => {
    setSavedScenarios((prev) => prev.filter((s) => s.id !== id));
    setCompareIds((prev) => prev.filter((x) => x !== id));
  };

  const comparedScenarios = useMemo(
    () => savedScenarios.filter((s) => compareIds.includes(s.id)),
    [savedScenarios, compareIds]
  );

  const bestPredicted = useMemo(
    () =>
      comparedScenarios.length > 0
        ? Math.max(...comparedScenarios.map((s) => s.predictedDays))
        : 0,
    [comparedScenarios]
  );

  // Creator strategy coaching note
  const strategyTips = useMemo(() => {
    const tips: string[] = [];
    if (dayToTrending <= 2) {
      tips.push('Fast breakout (≤ 2d): captures early trending momentum.');
    } else {
      tips.push('Delayed entry (> 2d): late entries tend to hold trending fewer days unless views surge.');
    }
    if (titleLength >= 35 && titleLength <= 65) {
      tips.push(`Title length (${titleLength} chars) sits in the 35–65 char sweet spot.`);
    } else {
      tips.push(`Title length (${titleLength} chars) is outside the typical 35–65 char median band.`);
    }
    if (isCapital) {
      tips.push('Title uses an ALL-CAPS word; dataset shows slightly lower persistence for all-caps titles.');
    }
    return tips;
  }, [dayToTrending, titleLength, isCapital]);

  return (
    <div className="space-y-8">
      {/* Live Predictor + Ensemble Output */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Creator Scenario Simulator
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live inference across {activeForest.trees.length} CART regression trees trained in-browser on{' '}
                {activeForest.trainingSamples.toLocaleString()} videos
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setModelMode('pruned')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  modelMode === 'pruned'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Pruned (3 Features)
              </button>
              <button
                type="button"
                onClick={() => setModelMode('full')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  modelMode === 'full'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Full (6 Features)
              </button>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="mt-4">
            <div className="text-xs text-slate-500 mb-2">Load Benchmark Video Preset</div>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => applyDraft(p)}
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap shrink-0"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sliders & Inputs */}
          <div className="mt-6 space-y-5">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label htmlFor="views-slider" className="font-medium text-slate-700">
                  Projected Views
                </label>
                <div className="flex items-center gap-2">
                  <input
                    aria-label="Projected Views numeric input"
                    type="number"
                    min={1000}
                    max={140000000}
                    value={views}
                    onChange={(e) => setViews(Math.max(1000, Number(e.target.value)))}
                    className="w-28 px-2 py-0.5 text-right text-xs font-mono tabular-nums border border-slate-200 rounded bg-white text-slate-900"
                  />
                </div>
              </div>
              <input
                id="views-slider"
                type="range"
                min={5000}
                max={40000000}
                step={5000}
                value={Math.min(40000000, views)}
                onChange={(e) => setViews(Number(e.target.value))}
                className="w-full accent-red-600"
              />
              <div className="flex justify-between text-[11px] text-slate-400 font-mono mt-0.5">
                <span>5k</span>
                <span>Median: 371k</span>
                <span>80th: 1.23M</span>
                <span>40M+</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="dtt-slider" className="font-medium text-slate-700">
                    Days From Publish to Trending
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {dayToTrending}d
                  </span>
                </div>
                <input
                  id="dtt-slider"
                  type="range"
                  min={0}
                  max={30}
                  step={1}
                  value={Math.min(30, dayToTrending)}
                  onChange={(e) => setDayToTrending(Number(e.target.value))}
                  className="w-full accent-slate-900"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="comments-slider" className="font-medium text-slate-700">
                    Comment Count
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {commentCount.toLocaleString()}
                  </span>
                </div>
                <input
                  id="comments-slider"
                  type="range"
                  min={0}
                  max={150000}
                  step={100}
                  value={Math.min(150000, commentCount)}
                  onChange={(e) => setCommentCount(Number(e.target.value))}
                  className="w-full accent-slate-900"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="title-field" className="block text-xs font-medium text-slate-700 mb-1">
                  Video Title ({titleLength} chars · {isCapital ? 'Contains ALL-CAPS' : 'Mixed Case'})
                </label>
                <input
                  id="title-field"
                  type="text"
                  value={title}
                  maxLength={100}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md bg-white text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="category-field" className="block text-xs font-medium text-slate-700 mb-1">
                  Category
                </label>
                <select
                  id="category-field"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md bg-white text-slate-900"
                >
                  {assignableCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="likes-field" className="block text-xs font-medium text-slate-700 mb-1">
                  Likes
                </label>
                <input
                  id="likes-field"
                  type="number"
                  min={0}
                  value={likes}
                  onChange={(e) => setLikes(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-200 rounded-md bg-white text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="dislikes-field" className="block text-xs font-medium text-slate-700 mb-1">
                  Dislikes (Ratio {(dislikesRatio * 100).toFixed(2)}%)
                </label>
                <input
                  id="dislikes-field"
                  type="number"
                  min={0}
                  value={dislikes}
                  onChange={(e) => setDislikes(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-200 rounded-md bg-white text-slate-900"
                />
              </div>
            </div>

            {/* Save Scenario Bar */}
            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={scenarioName}
                onChange={(e) => setScenarioName(e.target.value)}
                placeholder="Scenario name (e.g. Launch Cut A)..."
                className="flex-1 min-w-[200px] px-3 py-2 text-xs border border-slate-200 rounded-md bg-white text-slate-900"
              />
              <button
                type="button"
                onClick={handleSaveScenario}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                Save Scenario
              </button>
            </div>
          </div>
        </div>

        {/* Ensemble Result Card */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Ensemble Prediction ({activeForest.trees.length} Trees ·{' '}
              {modelMode === 'pruned' ? '3 Features' : '6 Features'})
            </div>
            <div className="mt-3 flex items-baseline gap-3">
              <span className="text-4xl font-bold text-slate-900 font-mono tabular-nums">
                {prediction.predictedDays.toFixed(2)}
              </span>
              <span className="text-sm font-medium text-slate-600">days on trending</span>
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              Rounded: {prediction.roundedDays}d · Tree spread (±1 SD): {prediction.rangeMin}–
              {prediction.rangeMax}d (σ = {prediction.treeStdDev.toFixed(2)})
            </div>

            {/* Creator Strategy Guidance */}
            <div className="mt-5 pt-4 border-t border-slate-200">
              <div className="text-xs font-medium text-slate-700 mb-2">
                Creator Strategy Signals
              </div>
              <ul className="space-y-1.5 text-xs text-slate-600">
                {strategyTips.map((tip) => (
                  <li key={tip} className="leading-relaxed">
                    · {tip}
                  </li>
                ))}
              </ul>
            </div>

            {/* Feature Sensitivity vs Median */}
            <div className="mt-5 pt-4 border-t border-slate-200">
              <div className="text-xs font-medium text-slate-700 mb-2.5">
                Sensitivity vs. Median Video Baseline
              </div>
              <div className="space-y-2">
                {prediction.contributions.map((c) => (
                  <div key={c.feature} className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-medium text-slate-900">{c.label}</span>
                      <span className="text-slate-500 ml-2 font-mono">{c.valueDisplay}</span>
                    </div>
                    <span
                      className={`font-mono tabular-nums font-semibold ${
                        c.deltaDays > 0
                          ? 'text-emerald-700'
                          : c.deltaDays < 0
                          ? 'text-amber-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {c.deltaDays > 0 ? `+${c.deltaDays.toFixed(2)}d` : `${c.deltaDays.toFixed(2)}d`}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Path in Selected Tree */}
            <div className="mt-5 pt-4 border-t border-slate-200">
              <div className="text-xs font-medium text-slate-700 mb-2">
                Path in Tree #{selectedTreeIndex + 1}
              </div>
              <ul className="space-y-1 text-[11px] font-mono text-slate-600">
                {prediction.selectedTreePath.map((step) => (
                  <li key={step} className="leading-relaxed">
                    {step}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Side-by-Side Saved Scenario Comparison */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Saved Scenarios &amp; Side-by-Side Comparison
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Saved in your browser · Select up to 4 scenarios to compare side-by-side
            </p>
          </div>
          {savedScenarios.length === 0 && (
            <button
              type="button"
              onClick={handleAddStarterScenarios}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap shrink-0"
            >
              Load 3 Starter Scenarios
            </button>
          )}
        </div>

        {savedScenarios.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-medium text-slate-700">No saved scenarios yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Adjust the simulator above and click Save Scenario, or load 3 starter scenarios to compare.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-6">
            {/* Side-by-Side Cards for Selected Scenarios */}
            {comparedScenarios.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 font-medium">
                        <th className="py-2 pr-3">Metric</th>
                        {comparedScenarios.map((sc) => (
                          <th key={sc.id} className="py-2 px-3 text-right font-semibold text-slate-900">
                            <div className="truncate max-w-[140px] ml-auto" title={sc.label}>
                              {sc.label}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="py-2.5 pr-3 font-medium text-slate-700">Predicted Days</td>
                        {comparedScenarios.map((sc) => (
                          <td
                            key={sc.id}
                            className={`py-2.5 px-3 text-right font-mono tabular-nums font-bold ${
                              sc.predictedDays === bestPredicted
                                ? 'text-red-600'
                                : 'text-slate-900'
                            }`}
                          >
                            {sc.predictedDays.toFixed(2)}d
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-3 text-slate-600">Delta vs. Best</td>
                        {comparedScenarios.map((sc) => {
                          const diff = sc.predictedDays - bestPredicted;
                          return (
                            <td
                              key={sc.id}
                              className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600"
                            >
                              {diff === 0 ? 'Best' : `${diff.toFixed(2)}d`}
                            </td>
                          );
                        })}
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-3 text-slate-600">Views</td>
                        {comparedScenarios.map((sc) => (
                          <td
                            key={sc.id}
                            className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900"
                          >
                            {sc.views.toLocaleString()}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-3 text-slate-600">Days to Trending</td>
                        {comparedScenarios.map((sc) => (
                          <td
                            key={sc.id}
                            className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900"
                          >
                            {sc.dayToTrending}d
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-3 text-slate-600">Comments</td>
                        {comparedScenarios.map((sc) => (
                          <td
                            key={sc.id}
                            className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900"
                          >
                            {sc.commentCount.toLocaleString()}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-3 text-slate-600">Title Length / Caps</td>
                        {comparedScenarios.map((sc) => (
                          <td
                            key={sc.id}
                            className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700"
                          >
                            {sc.titleLength}ch · {sc.isCapital ? 'Caps' : 'Mixed'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-3 text-slate-600">Category</td>
                        {comparedScenarios.map((sc) => (
                          <td key={sc.id} className="py-2.5 px-3 text-right text-slate-700">
                            {sc.categoryName}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="lg:col-span-4 h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={comparedScenarios.map((sc) => ({
                        name: sc.label.length > 14 ? `${sc.label.slice(0, 13)}…` : sc.label,
                        days: sc.predictedDays,
                      }))}
                      margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#475569' }} />
                      <YAxis domain={[0, 8]} tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip
                        formatter={(value) => [`${Number(value).toFixed(2)} days`, 'Predicted']}
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderColor: '#e2e8f0',
                          borderRadius: '6px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="days" fill="#dc2626" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Saved Scenario Management List */}
            <div className="pt-4 border-t border-slate-200">
              <div className="text-xs font-medium text-slate-500 mb-2">
                All Saved Scenarios ({savedScenarios.length})
              </div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                {savedScenarios.map((sc) => {
                  const isChecked = compareIds.includes(sc.id);
                  return (
                    <div
                      key={sc.id}
                      className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleCompare(sc.id)}
                          aria-label={`Toggle comparison for ${sc.label}`}
                          className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                            isChecked
                              ? 'bg-slate-900 border-slate-900 text-white'
                              : 'bg-white border-slate-300 text-transparent hover:border-slate-500'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                        </button>
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 truncate">{sc.label}</div>
                          <div className="text-slate-500 font-mono tabular-nums truncate">
                            {sc.views.toLocaleString()} views · {sc.dayToTrending}d delay ·{' '}
                            {sc.commentCount.toLocaleString()} comments · {sc.categoryName} · {sc.savedAt}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {sc.predictedDays.toFixed(2)}d
                        </span>
                        <button
                          type="button"
                          onClick={() => applyDraft(sc)}
                          className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded whitespace-nowrap"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteScenario(sc.id)}
                          aria-label={`Delete ${sc.label}`}
                          className="p-1 text-slate-400 hover:text-red-600 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Interactive Decision Tree Diagram */}
      <DecisionTreeDiagram
        trees={activeForest.trees}
        selectedTreeIndex={selectedTreeIndex}
        onSelectTreeIndex={setSelectedTreeIndex}
        visitedNodeIds={prediction.selectedTreeVisitedIds}
      />

      {/* Live In-Browser Evaluation vs Notebook Reference */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6">
          <h2 className="text-base font-semibold text-slate-900">
            In-Browser Forest vs. Notebook Baseline
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Live 75/25 split ({activeForest.trainingSamples.toLocaleString()} train /{' '}
            {activeForest.testSamples.toLocaleString()} test) alongside full 40,854-row reference
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-medium">
                  <th className="py-2 pr-3">Metric</th>
                  <th className="py-2 px-3 text-right">Live In-Browser</th>
                  <th className="py-2 pl-3 text-right">Notebook (40.8k)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  [
                    'MAPE Accuracy',
                    `${activeForest.metrics.mapeAccuracyPct.toFixed(2)}%`,
                    `${(modelMode === 'full' ? data.models[0] : data.models[1]).mapeAccuracyPct.toFixed(2)}%`,
                  ],
                  [
                    'R-Squared (R²)',
                    `${activeForest.metrics.rSquaredPct.toFixed(2)}%`,
                    `${(modelMode === 'full' ? data.models[0] : data.models[1]).rSquaredPct.toFixed(2)}%`,
                  ],
                  [
                    'MAE (Days)',
                    activeForest.metrics.mae.toFixed(4),
                    (modelMode === 'full' ? data.models[0] : data.models[1]).mae.toFixed(4),
                  ],
                  [
                    'RMSE (Days)',
                    activeForest.metrics.rmse.toFixed(4),
                    (modelMode === 'full' ? data.models[0] : data.models[1]).rmse.toFixed(4),
                  ],
                ].map(([label, liveVal, nbVal]) => (
                  <tr key={label} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3 font-medium text-slate-800">{label}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {liveVal}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-slate-600">
                      {nbVal}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Live Impurity Feature Importance
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Computed directly from MSE variance reduction across {activeForest.trees.length} trees
              </p>
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={activeForest.featureImportances.map((f) => ({
                  ...f,
                  pct: Number((f.importance * 100).toFixed(1)),
                }))}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 80]}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={135}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip
                  formatter={(value) => [`${value}%`, 'Importance']}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="pct" fill="#dc2626" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
};
