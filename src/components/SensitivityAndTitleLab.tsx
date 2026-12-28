import React, { useEffect, useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  computeSensitivityCurve,
  ForestPredictionInput,
  predictWithForest,
  TrainedRandomForest,
} from '../utils/randomForestEngine';

interface SensitivityAndTitleLabProps {
  activeForest: TrainedRandomForest;
  fullForest: TrainedRandomForest;
  baseInput: ForestPredictionInput;
  currentTitle: string;
  onApplyTitle: (newTitle: string) => void;
}

function hasAllCapsWord(text: string): boolean {
  return text
    .split(/\s+/)
    .some((w) => w.length > 0 && w === w.toUpperCase() && /[A-Z]/.test(w));
}

export const SensitivityAndTitleLab: React.FC<SensitivityAndTitleLabProps> = ({
  activeForest,
  fullForest,
  baseInput,
  currentTitle,
  onApplyTitle,
}) => {
  const [sweepAxis, setSweepAxis] = useState<'views' | 'day_to_trending'>('views');
  const [variants, setVariants] = useState<[string, string, string]>([
    currentTitle,
    currentTitle.length > 55 ? currentTitle.slice(0, 52).trim() : `${currentTitle} (2018 Breakdown)`,
    `WATCH THIS: ${currentTitle.toUpperCase().slice(0, 72)}`,
  ]);

  // Keep Variant A synced when user loads a new preset/video
  useEffect(() => {
    setVariants((prev) => [currentTitle, prev[1], prev[2]]);
  }, [currentTitle]);

  const sensitivityData = useMemo(
    () => computeSensitivityCurve(activeForest, baseInput, sweepAxis),
    [activeForest, baseInput, sweepAxis]
  );

  const abEvaluations = useMemo(() => {
    const scored = variants.map((v, idx) => {
      const len = v.trim().length;
      const caps = hasAllCapsWord(v) ? 1 : 0;
      const res = predictWithForest(
        fullForest,
        {
          ...baseInput,
          title_length: len,
          is_capital: caps,
        },
        0
      );
      return {
        slot: ['A', 'B', 'C'][idx],
        title: v,
        length: len,
        isCapital: caps === 1,
        inSweetSpot: len >= 35 && len <= 65,
        predictedDays: res.predictedDays,
      };
    });
    const bestDays = Math.max(...scored.map((s) => s.predictedDays));
    return scored.map((s) => ({ ...s, isBest: s.predictedDays === bestDays }));
  }, [variants, fullForest, baseInput]);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* What-If Sensitivity Curve */}
      <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              What-If Sensitivity Curve
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Hold other inputs fixed and sweep reach or timing across {activeForest.trees.length} trees
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            <button
              type="button"
              onClick={() => setSweepAxis('views')}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                sweepAxis === 'views'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Views Reach
            </button>
            <button
              type="button"
              onClick={() => setSweepAxis('day_to_trending')}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                sweepAxis === 'day_to_trending'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Publish Delay
            </button>
          </div>
        </div>

        <div className="h-64 w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={sensitivityData}
              margin={{ top: 8, right: 16, left: -12, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis domain={[1, 8]} tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip
                formatter={(value) => [`${Number(value).toFixed(2)} days`, 'Predicted']}
                labelFormatter={(label) =>
                  sweepAxis === 'views' ? `At ${label} views` : `Trending after ${label}`
                }
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#e2e8f0',
                  borderRadius: '6px',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="predictedDays"
                stroke="#dc2626"
                strokeWidth={2}
                fill="#fecaca"
                fillOpacity={0.35}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <p className="text-xs text-slate-500 mt-3">
          {sweepAxis === 'views'
            ? `Your current projection (${baseInput.views.toLocaleString()} views) sits on this curve; crossing 1M–2M views typically triggers steeper multi-day retention.`
            : `Your current delay is ${baseInput.day_to_trending}d; hitting trending within 0–2 days of publishing preserves peak initial momentum.`}
        </p>
      </div>

      {/* Title A/B Testing Lab */}
      <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6">
        <div className="pb-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Title A/B Testing Lab</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Compare up to 3 title drafts using the Full {fullForest.features.length}-feature Random Forest
          </p>
        </div>

        <div className="mt-4 space-y-3">
          {abEvaluations.map((item, idx) => (
            <div
              key={item.slot}
              className="border border-slate-200 rounded-md p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-800">
                  Variant {item.slot}
                  {item.isBest ? ' · Top Score' : ''}
                </span>
                <div className="flex items-center gap-3">
                  <span className="font-mono tabular-nums text-slate-500">
                    {item.length}ch · {item.inSweetSpot ? '35–65ch Sweet Spot' : 'Outside 35–65ch'} ·{' '}
                    {item.isCapital ? 'ALL-CAPS' : 'Mixed'}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {item.predictedDays.toFixed(2)}d
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={100}
                  value={item.title}
                  aria-label={`Title Variant ${item.slot}`}
                  onChange={(e) => {
                    const next = [...variants] as [string, string, string];
                    next[idx] = e.target.value;
                    setVariants(next);
                  }}
                  className="flex-1 px-2.5 py-1.5 text-xs border border-slate-200 rounded bg-white text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => onApplyTitle(item.title)}
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded whitespace-nowrap shrink-0"
                >
                  Apply
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
