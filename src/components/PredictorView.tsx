import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { AnalysisDatasetState, CA_CATEGORIES } from '../data/youtubeAnalysisData';
import { predictDaysTrending } from '../utils/randomForestPredictor';

interface PredictorViewProps {
  data: AnalysisDatasetState;
}

const PRESETS = [
  {
    label: 'Eminem - Walk On Water',
    views: 17_158_579,
    dayToTrending: 4,
    commentCount: 125_882,
    likes: 787_425,
    dislikes: 43_420,
    title: 'Eminem - Walk On Water (Audio) ft. Beyoncé',
    categoryName: 'Music',
  },
  {
    label: 'iDubbbzTV - Bad Unboxing',
    views: 1_014_651,
    dayToTrending: 1,
    commentCount: 13_030,
    likes: 127_794,
    dislikes: 1_688,
    title: 'PLUSH - Bad Unboxing Fan Mail',
    categoryName: 'Comedy',
  },
  {
    label: 'Ed Sheeran - Perfect',
    views: 33_523_622,
    dayToTrending: 5,
    commentCount: 85_067,
    likes: 1_634_130,
    dislikes: 21_082,
    title: 'Ed Sheeran - Perfect (Official Music Video)',
    categoryName: 'Music',
  },
  {
    label: 'Standard Channel Breakout',
    views: 245_000,
    dayToTrending: 2,
    commentCount: 980,
    likes: 6_400,
    dislikes: 210,
    title: 'Daily News Update: Canadian Market Briefing',
    categoryName: 'News & Politics',
  },
];

export const PredictorView: React.FC<PredictorViewProps> = ({ data }) => {
  const [modelMode, setModelMode] = useState<'pruned' | 'full'>('pruned');
  const [views, setViews] = useState<number>(1_014_651);
  const [dayToTrending, setDayToTrending] = useState<number>(1);
  const [commentCount, setCommentCount] = useState<number>(13_030);
  const [likes, setLikes] = useState<number>(127_794);
  const [dislikes, setDislikes] = useState<number>(1_688);
  const [title, setTitle] = useState<string>('PLUSH - Bad Unboxing Fan Mail');
  const [categoryName, setCategoryName] = useState<string>('Comedy');

  const activeModel =
    data.models.find((m) => m.id === modelMode) ?? data.models[1];

  const prediction = useMemo(
    () =>
      predictDaysTrending({
        views,
        dayToTrending,
        commentCount,
        likes,
        dislikes,
        title,
        categoryName,
        modelMode,
      }),
    [views, dayToTrending, commentCount, likes, dislikes, title, categoryName, modelMode]
  );

  const assignableCategories = useMemo(
    () => CA_CATEGORIES.filter((c) => c.assignable).map((c) => c.title),
    []
  );

  const applyPreset = (p: (typeof PRESETS)[number]) => {
    setViews(p.views);
    setDayToTrending(p.dayToTrending);
    setCommentCount(p.commentCount);
    setLikes(p.likes);
    setDislikes(p.dislikes);
    setTitle(p.title);
    setCategoryName(p.categoryName);
  };

  return (
    <div className="space-y-8">
      {/* Interactive Predictor Workspace */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Trending Duration Predictor
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Simulate Random Forest inference on video metrics before or at trending debut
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
                Full (22 Features)
              </button>
            </div>
          </div>

          <div className="mt-4">
            <div className="text-xs text-slate-500 mb-2">Sample Presets from Dataset</div>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap shrink-0"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label htmlFor="views-input" className="font-medium text-slate-700">
                  Views ({modelMode === 'pruned' ? '62%' : '55%'} importance)
                </label>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {views.toLocaleString()}
                </span>
              </div>
              <input
                id="views-input"
                type="range"
                min={5000}
                max={45000000}
                step={5000}
                value={Math.min(45000000, views)}
                onChange={(e) => setViews(Number(e.target.value))}
                className="w-full accent-red-600"
              />
              <div className="flex justify-between text-[11px] text-slate-400 font-mono mt-0.5">
                <span>5k</span>
                <span>Median: 371k</span>
                <span>45M+</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="dtt-input" className="font-medium text-slate-700">
                    Days to Trending ({modelMode === 'pruned' ? '25%' : '23%'} importance)
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {dayToTrending} days
                  </span>
                </div>
                <input
                  id="dtt-input"
                  type="range"
                  min={0}
                  max={30}
                  step={1}
                  value={dayToTrending}
                  onChange={(e) => setDayToTrending(Number(e.target.value))}
                  className="w-full accent-slate-900"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="comments-input" className="font-medium text-slate-700">
                    Comment Count ({modelMode === 'pruned' ? '13%' : '9%'} importance)
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {commentCount.toLocaleString()}
                  </span>
                </div>
                <input
                  id="comments-input"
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

            {modelMode === 'full' && (
              <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="category-select" className="block text-xs font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    id="category-select"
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
                  <label htmlFor="title-input" className="block text-xs font-medium text-slate-700 mb-1">
                    Video Title ({prediction.titleLength} chars · {prediction.isCapital ? 'Has ALL-CAPS' : 'Mixed Case'})
                  </label>
                  <input
                    id="title-input"
                    type="text"
                    value={title}
                    maxLength={100}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md bg-white text-slate-900"
                  />
                </div>

                <div>
                  <label htmlFor="likes-input" className="block text-xs font-medium text-slate-700 mb-1">
                    Likes
                  </label>
                  <input
                    id="likes-input"
                    type="number"
                    min={0}
                    value={likes}
                    onChange={(e) => setLikes(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-200 rounded-md bg-white text-slate-900"
                  />
                </div>

                <div>
                  <label htmlFor="dislikes-input" className="block text-xs font-medium text-slate-700 mb-1">
                    Dislikes (ratio {(prediction.dislikesRatio * 100).toFixed(2)}%)
                  </label>
                  <input
                    id="dislikes-input"
                    type="number"
                    min={0}
                    value={dislikes}
                    onChange={(e) => setDislikes(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-200 rounded-md bg-white text-slate-900"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Live Output Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Predicted Trending Persistence ({activeModel.name})
            </div>
            <div className="mt-3 flex items-baseline gap-3">
              <span className="text-4xl font-bold text-slate-900 font-mono tabular-nums">
                {prediction.predictedDays.toFixed(2)}
              </span>
              <span className="text-sm font-medium text-slate-600">days on trending list</span>
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              Rounded estimate: {prediction.roundedDays} {prediction.roundedDays === 1 ? 'day' : 'days'} · MAE band: {prediction.rangeMin}–{prediction.rangeMax} days
            </div>

            <div className="mt-6 pt-5 border-t border-slate-200">
              <div className="text-xs font-medium text-slate-700 mb-3">Feature Contribution Breakdown</div>
              <div className="space-y-2.5">
                {prediction.contributions.map((c) => (
                  <div key={c.feature} className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-medium text-slate-900">{c.feature}</span>
                      <span className="text-slate-500 ml-2 font-mono">{c.valueDisplay}</span>
                    </div>
                    <span
                      className={`font-mono tabular-nums font-semibold ${
                        c.impactDays >= 0 ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {c.impactDays >= 0 ? `+${c.impactDays.toFixed(2)}d` : `${c.impactDays.toFixed(2)}d`}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-200">
              <div className="text-xs font-medium text-slate-700 mb-2">Decision Path Trace</div>
              <ul className="space-y-1.5 text-xs text-slate-600 font-mono">
                {prediction.decisionPath.map((step) => (
                  <li key={step} className="leading-relaxed">
                    {step}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 text-[11px] text-slate-500">
            Dataset benchmark: max trending persistence is 8 days; 95% of videos remain trending for 5 days or fewer.
          </div>
        </div>
      </section>

      {/* Model Comparison & Feature Importances */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Random Forest Model Evaluation
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            75/25 train-test split ({activeModel.trainSamples.toLocaleString()} train /{' '}
            {activeModel.testSamples.toLocaleString()} test)
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-medium">
                  <th className="py-2.5 pr-3">Metric</th>
                  <th className="py-2.5 px-3 text-right">Full (22 Features)</th>
                  <th className="py-2.5 pl-3 text-right">Pruned (3 Features)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  ['MAPE Accuracy', `${data.models[0].mapeAccuracyPct.toFixed(2)}%`, `${data.models[1].mapeAccuracyPct.toFixed(2)}%`],
                  ['R-Squared (R²)', `${data.models[0].rSquaredPct.toFixed(2)}%`, `${data.models[1].rSquaredPct.toFixed(2)}%`],
                  ['Mean Absolute Error (MAE)', data.models[0].mae.toFixed(4), data.models[1].mae.toFixed(4)],
                  ['Mean Squared Error (MSE)', data.models[0].mse.toFixed(4), data.models[1].mse.toFixed(4)],
                  ['Root Mean Squared Error (RMSE)', data.models[0].rmse.toFixed(4), data.models[1].rmse.toFixed(4)],
                ].map(([label, fullVal, prunedVal]) => (
                  <tr key={label} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3 font-medium text-slate-800">{label}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                      {fullVal}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-slate-900">
                      {prunedVal}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-600 mt-4">
            Pruning 19 low-impact variables retains ~94% of explanatory power (R² 45.96% vs 48.88%) using only Views, Days to Trending, and Comment Count.
          </p>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Feature Importance ({activeModel.featureCount} Features)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 font-mono">
                {activeModel.hyperparameters}
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={activeModel.featureImportances.map((f) => ({
                  ...f,
                  pct: Number((f.importance * 100).toFixed(0)),
                }))}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 70]}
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
