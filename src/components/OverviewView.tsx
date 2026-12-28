import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Search } from 'lucide-react';
import { AnalysisDatasetState, CA_CATEGORIES } from '../data/youtubeAnalysisData';

interface OverviewViewProps {
  data: AnalysisDatasetState;
}

export const OverviewView: React.FC<OverviewViewProps> = ({ data }) => {
  const [categorySearch, setCategorySearch] = useState('');
  const [recordFilter, setRecordFilter] = useState<'all' | 'clean' | 'removed'>('all');
  const [recordSearch, setRecordSearch] = useState('');
  const [yearView, setYearView] = useState<'collection' | 'published'>('collection');

  const mergedCategories = useMemo(() => {
    const countMap = new Map(data.categories.map((c) => [c.categoryId, c]));
    return CA_CATEGORIES.map((cat) => {
      const obs = countMap.get(cat.id);
      return {
        id: cat.id,
        title: cat.title,
        assignable: cat.assignable,
        count: obs?.count ?? 0,
        sharePct: obs?.sharePct ?? 0,
      };
    })
      .filter(
        (c) =>
          c.title.toLowerCase().includes(categorySearch.toLowerCase()) ||
          String(c.id).includes(categorySearch.trim())
      )
      .sort((a, b) => b.count - a.count || a.id - b.id);
  }, [data.categories, categorySearch]);

  const filteredRecords = useMemo(() => {
    return data.sampleRecords.filter((rec) => {
      if (recordFilter === 'clean' && rec.video_error_or_removed) return false;
      if (recordFilter === 'removed' && !rec.video_error_or_removed) return false;
      if (recordSearch.trim()) {
        const q = recordSearch.toLowerCase();
        return (
          rec.title.toLowerCase().includes(q) ||
          rec.channel_title.toLowerCase().includes(q) ||
          rec.category_name.toLowerCase().includes(q) ||
          rec.video_id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data.sampleRecords, recordFilter, recordSearch]);

  const yearData = yearView === 'collection' ? data.collectionByYear : data.publishedByYear;

  return (
    <div className="space-y-8">
      {/* Executive KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Cleaned Trending Entries</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {data.cleanedRowCount.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {data.rawRowCount.toLocaleString()} raw · {data.removedErrorRows} removed/errored dropped
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Unique Trending Videos</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {data.uniqueVideos.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {data.uniqueTitles.toLocaleString()} unique titles · {data.activeCategoriesCount} active categories
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Unique Channels</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {data.uniqueChannels.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            Top channel: {data.topChannels[0]?.channel ?? 'N/A'} ({data.topChannels[0]?.count ?? 0})
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Collection Span</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {data.uniqueTrendingDays} days
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {data.dateRange.trendingStart} to {data.dateRange.trendingEnd}
          </div>
        </div>
      </section>

      {/* Categories & Top Channels */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Most Trending Categories</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Entertainment leads at {data.categories[0]?.sharePct ?? 32.9}% of all Canadian trending entries
              </p>
            </div>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              n = {data.cleanedRowCount.toLocaleString()}
            </span>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.categories.slice(0, 12)}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={136}
                  tick={{ fontSize: 11, fill: '#334155' }}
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
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {data.categories.slice(0, 12).map((entry, idx) => (
                    <Cell key={entry.categoryId} fill={idx === 0 ? '#dc2626' : '#334155'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Top 20 Trending Channels</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Ranked by total daily appearances on Canada&apos;s trending list
              </p>
            </div>
            <span className="text-xs text-slate-500 font-mono tabular-nums">Top 20 of {data.uniqueChannels.toLocaleString()}</span>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.topChannels.slice(0, 12)}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} domain={[0, 'dataMax + 15']} />
                <YAxis
                  type="category"
                  dataKey="channel"
                  width={165}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip
                  formatter={(value) => [Number(value).toLocaleString(), 'Appearances']}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#0f172a" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Temporal Split + Boolean Cleanup Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Temporal Distribution</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {yearView === 'collection'
                  ? 'Share of trending records collected in 2017 vs. 2018'
                  : `Original publish year (${data.dateRange.publishStart} to ${data.dateRange.publishEnd})`}
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setYearView('collection')}
                className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  yearView === 'collection'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Trending Year
              </button>
              <button
                type="button"
                onClick={() => setYearView('published')}
                className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  yearView === 'published'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Publish Year
              </button>
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={yearData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#334155' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <Tooltip
                  formatter={(value) => [`${value}%`, 'Share']}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="pct" fill="#dc2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-slate-500 mt-3">
            About 1% of trending videos were published prior to 2017 (as far back as 2008), resurfacing years later.
          </p>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Boolean Flags & Data Cleanup</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {data.bothDisabledCount} videos disabled both comments &amp; ratings; {data.missingDescriptions.toLocaleString()} lacked descriptions
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4">Variable</th>
                  <th className="py-2.5 px-3 text-right">True</th>
                  <th className="py-2.5 px-3 text-right">False</th>
                  <th className="py-2.5 pl-3">Action / Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {data.booleanSummary.map((row) => (
                  <tr key={row.field} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4">
                      <div className="font-medium text-slate-900">{row.label}</div>
                      <div className="text-xs font-mono text-slate-500">{row.field}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900">
                      {row.trueCount.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                      {row.falseCount.toLocaleString()}
                    </td>
                    <td className="py-3 pl-3 text-xs text-slate-600">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* CA_category_id.json Lookup & Sample Records */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Category Directory</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Mapped from CA_category_id.json ({CA_CATEGORIES.length} official IDs)
              </p>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={categorySearch}
                onChange={(e) => setCategorySearch(e.target.value)}
                placeholder="Filter categories..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-md bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              />
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto border-t border-slate-200">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-white border-b border-slate-200 text-xs font-medium text-slate-500">
                <tr>
                  <th className="py-2 pr-2">ID</th>
                  <th className="py-2 px-2">Category Title</th>
                  <th className="py-2 px-2 text-right">Videos</th>
                  <th className="py-2 pl-2 text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {mergedCategories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-slate-50/80">
                    <td className="py-2 pr-2 font-mono tabular-nums text-slate-500">{cat.id}</td>
                    <td className="py-2 px-2 font-medium text-slate-900">{cat.title}</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-700">
                      {cat.count > 0 ? cat.count.toLocaleString() : '—'}
                    </td>
                    <td className="py-2 pl-2 text-right font-mono tabular-nums text-slate-500">
                      {cat.sharePct > 0 ? `${cat.sharePct.toFixed(2)}%` : '0.00%'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Video Records Preview</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {data.isCustomCsv
                  ? 'First 150 cleaned rows from uploaded CSV'
                  : 'Notebook head(5) preview plus dropped video_error_or_removed examples'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
                {(['all', 'clean', 'removed'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setRecordFilter(mode)}
                    className={`px-2.5 py-1 text-xs font-medium rounded capitalize whitespace-nowrap shrink-0 transition-colors ${
                      recordFilter === mode
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={recordSearch}
                  onChange={(e) => setRecordSearch(e.target.value)}
                  placeholder="Search title or channel..."
                  className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-md bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                />
              </div>
            </div>
          </div>

          <div className="max-h-72 overflow-auto border-t border-slate-200">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-white border-b border-slate-200 text-xs font-medium text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Video / Channel</th>
                  <th className="py-2 px-2">Category</th>
                  <th className="py-2 px-2 text-right">Views</th>
                  <th className="py-2 px-2 text-right">Likes</th>
                  <th className="py-2 px-2 text-right">Comments</th>
                  <th className="py-2 pl-2 text-right">Days</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No matching video records for the current filter.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((rec) => (
                    <tr key={`${rec.video_id}-${rec.trending_date}`} className="hover:bg-slate-50/80">
                      <td className="py-2.5 pr-3 max-w-[230px]">
                        <div className="font-medium text-slate-900 truncate" title={rec.title}>
                          {rec.title}
                        </div>
                        <div className="text-slate-500 truncate">
                          {rec.channel_title} · {rec.trending_date}
                          {rec.video_error_or_removed ? ' · Removed' : ''}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-slate-700 whitespace-nowrap">
                        {rec.category_name}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-900">
                        {rec.views.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-700">
                        {rec.likes.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-700">
                        {rec.comment_count.toLocaleString()}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono tabular-nums font-medium text-slate-900">
                        {rec.days_trending}d
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
