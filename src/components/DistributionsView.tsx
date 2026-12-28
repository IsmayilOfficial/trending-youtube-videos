import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { AnalysisDatasetState, DistributionMetric } from '../data/youtubeAnalysisData';

interface DistributionsViewProps {
  data: AnalysisDatasetState;
}

function formatMetricVal(n: number, key: DistributionMetric['key']): string {
  if (key === 'day_to_trending' || key === 'title_length') {
    return Number.isInteger(n) ? n.toLocaleString() : n.toFixed(2);
  }
  return Math.round(n).toLocaleString();
}

export const DistributionsView: React.FC<DistributionsViewProps> = ({ data }) => {
  const [selectedKey, setSelectedKey] = useState<DistributionMetric['key']>('views');

  const activeDist =
    data.distributions.find((d) => d.key === selectedKey) ?? data.distributions[0];

  const engineeredFeatures = [
    {
      name: 'days_trending',
      role: 'Target Variable (y)',
      formula: "ca_videos['video_id'].map(value_counts)",
      note: `Range ${data.daysTrendingStats.min}–${data.daysTrendingStats.max} days · Mean ${data.daysTrendingStats.mean.toFixed(2)} · 95% ≤ ${data.daysTrendingStats.p95} days`,
    },
    {
      name: 'day_to_trending',
      role: 'Predictor (#2 Importance)',
      formula: '(trending_date - publish_time).dt.days',
      note: 'Median 1 day · 95% reach trending within 4 days · Max 3,658 days (2008 videos)',
    },
    {
      name: 'dislikes_ratio',
      role: 'Collinearity Reducer',
      formula: 'dislikes / (likes + dislikes) → fillna(0)',
      note: 'Zero-filled when likes + dislikes == 0 (ratings disabled or zero engagement)',
    },
    {
      name: 'comment_ratio',
      role: 'Exploration Ratio',
      formula: 'comment_count / (comment_count + views)',
      note: 'Measures discussion intensity relative to raw view count',
    },
    {
      name: 'title_length',
      role: 'Title Feature',
      formula: 'title.apply(len)',
      note: 'Mean 53.72 characters · Min 1 · Max 100 characters',
    },
    {
      name: 'is_capital',
      role: 'Title Feature (Binary)',
      formula: 'any(word.isupper() for word in title.split())',
      note: 'Nearly 50/50 split; longer-trending videos slightly less likely to use all-caps words',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Distribution Switcher + Histogram + Percentiles */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Numerical Feature Distributions
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{activeDist.filterNote}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
            {data.distributions.map((dist) => (
              <button
                key={dist.key}
                type="button"
                onClick={() => setSelectedKey(dist.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  selectedKey === dist.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {dist.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6">
          <div className="lg:col-span-7">
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activeDist.bins} margin={{ top: 8, right: 16, left: 0, bottom: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: '#475569' }}
                    angle={-25}
                    textAnchor="end"
                    height={50}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))}
                  />
                  <Tooltip
                    formatter={(value) => [Number(value).toLocaleString(), 'Videos']}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" fill="#1e293b" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-slate-600 mt-2">{activeDist.insight}</p>
          </div>

          <div className="lg:col-span-5">
            <div className="text-xs font-medium text-slate-500 mb-2">
              Summary Statistics &amp; Percentiles ({activeDist.label})
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 border-t border-slate-200 pt-3 text-xs">
              {[
                ['Count', activeDist.stats.count.toLocaleString()],
                ['Mean', formatMetricVal(activeDist.stats.mean, activeDist.key)],
                ['Std Dev', formatMetricVal(activeDist.stats.std, activeDist.key)],
                ['Min', formatMetricVal(activeDist.stats.min, activeDist.key)],
                ['15th Pct', formatMetricVal(activeDist.stats.p15, activeDist.key)],
                ['30th Pct', formatMetricVal(activeDist.stats.p30, activeDist.key)],
                ['Median (50%)', formatMetricVal(activeDist.stats.p50, activeDist.key)],
                ['65th Pct', formatMetricVal(activeDist.stats.p65, activeDist.key)],
                ['80th Pct', formatMetricVal(activeDist.stats.p80, activeDist.key)],
                ['95th Pct', formatMetricVal(activeDist.stats.p95, activeDist.key)],
                ['Max', formatMetricVal(activeDist.stats.max, activeDist.key)],
                ...(activeDist.stats.skewness !== undefined
                  ? [
                      ['Skewness', activeDist.stats.skewness.toFixed(2)],
                      ['Kurtosis', (activeDist.stats.kurtosis ?? 0).toFixed(2)],
                    ]
                  : []),
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-center justify-between py-1.5 border-b border-slate-100"
                >
                  <span className="text-slate-500">{k}</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Views vs Days Trending + Capitalized Titles */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Average Views by Days Trending
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Target variable (1–8 days): mean views rise steeply for multi-day trending videos
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              r = 0.41
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.viewsByDaysTrending}
                margin={{ top: 8, right: 16, left: 4, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="days"
                  tick={{ fontSize: 12, fill: '#334155' }}
                  tickFormatter={(d: number) => `${d}d`}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v: number) =>
                    v >= 1_000_000 ? `${(v / 1_000_000).toFixed(0)}M` : `${(v / 1000).toFixed(0)}k`
                  }
                />
                <Tooltip
                  formatter={(value) => [Number(value).toLocaleString(), 'Mean Views']}
                  labelFormatter={(label) => `Days Trending: ${label}`}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="avgViews" fill="#dc2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6">
          <h2 className="text-base font-semibold text-slate-900">Title Capitalization vs. Persistence</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Comparison of videos with vs. without all-uppercase words in the title
          </p>

          <div className="space-y-4">
            {data.capitalTitleSummary.map((row) => (
              <div key={row.isCapital} className="border border-slate-200 rounded-md p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-900">{row.group}</span>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {row.sharePct}% of videos
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-3 mt-3 pt-3 border-t border-slate-100 text-xs">
                  <div>
                    <div className="text-slate-500">Mean Days</div>
                    <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                      {row.meanDaysTrending.toFixed(2)}d
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Median Days</div>
                    <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                      {row.medianDaysTrending}d
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">80th Pct</div>
                    <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                      {row.p80DaysTrending}d
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Engineered Features Table */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <h2 className="text-base font-semibold text-slate-900">Feature Engineering Pipeline</h2>
        <p className="text-xs text-slate-500 mt-0.5 mb-4">
          Derived variables constructed prior to Random Forest training
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 pr-4">Feature</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3">Notebook Transformation</th>
                <th className="py-2.5 pl-3">Observed Behaviour</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {engineeredFeatures.map((feat) => (
                <tr key={feat.name} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-4 font-mono font-medium text-slate-900">{feat.name}</td>
                  <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{feat.role}</td>
                  <td className="py-3 px-3 font-mono text-slate-600">{feat.formula}</td>
                  <td className="py-3 pl-3 text-slate-600">{feat.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
