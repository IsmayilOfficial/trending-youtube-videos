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
import { ArrowUpRight, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import {
  AnalysisDatasetState,
  CA_CATEGORIES,
  VideoSampleRecord,
} from '../data/youtubeAnalysisData';
import { ScenarioDraft } from './PredictorView';

interface OverviewViewProps {
  data: AnalysisDatasetState;
  explorerRecords: VideoSampleRecord[];
  onTestInPredictor: (draft: ScenarioDraft) => void;
}

type SortKey = 'views' | 'days_trending' | 'comment_count' | 'likes';

const PAGE_SIZE = 15;

export const OverviewView: React.FC<OverviewViewProps> = ({
  data,
  explorerRecords,
  onTestInPredictor,
}) => {
  const [categorySearch, setCategorySearch] = useState('');
  const [recordFilter, setRecordFilter] = useState<'all' | 'clean' | 'removed'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortKey>('views');
  const [recordSearch, setRecordSearch] = useState('');
  const [page, setPage] = useState(1);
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

  const availableCategories = useMemo(() => {
    const set = new Set(explorerRecords.map((r) => r.category_name));
    return ['All', ...Array.from(set).sort()];
  }, [explorerRecords]);

  const filteredRecords = useMemo(() => {
    const list = explorerRecords.filter((rec) => {
      if (recordFilter === 'clean' && rec.video_error_or_removed) return false;
      if (recordFilter === 'removed' && !rec.video_error_or_removed) return false;
      if (selectedCategory !== 'All' && rec.category_name !== selectedCategory) return false;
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

    return [...list].sort((a, b) => b[sortBy] - a[sortBy]);
  }, [explorerRecords, recordFilter, selectedCategory, recordSearch, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRecords = filteredRecords.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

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
            {data.rawRowCount.toLocaleString()} raw · {data.removedErrorRows} removed dropped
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

      {/* Interactive 500-Video Sample Explorer with Predictor Handoff */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Trending Video Explorer ({filteredRecords.length.toLocaleString()} Videos)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {data.isCustomCsv
                ? 'Showing records parsed from your uploaded CSV'
                : 'Curated 500-video dataset calibrated to CA_category_id.json and notebook distributions'}
              {' · '}Click Test in Predictor on any row to simulate its Random Forest path
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              {(['all', 'clean', 'removed'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setRecordFilter(mode);
                    setPage(1);
                  }}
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

            <select
              aria-label="Filter by category"
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white text-slate-900"
            >
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort records by"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortKey);
                setPage(1);
              }}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white text-slate-900"
            >
              <option value="views">Sort: Views</option>
              <option value="days_trending">Sort: Days Trending</option>
              <option value="comment_count">Sort: Comments</option>
              <option value="likes">Sort: Likes</option>
            </select>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={recordSearch}
                onChange={(e) => {
                  setRecordSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search title or channel..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-md bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto mt-2">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 pr-3">Video / Channel</th>
                <th className="py-2.5 px-2">Category</th>
                <th className="py-2.5 px-2 text-right">Views</th>
                <th className="py-2.5 px-2 text-right">Comments</th>
                <th className="py-2.5 px-2 text-right">Delay</th>
                <th className="py-2.5 px-2 text-right">Trending</th>
                <th className="py-2.5 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {pagedRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No matching video records for the current filter.
                  </td>
                </tr>
              ) : (
                pagedRecords.map((rec) => (
                  <tr
                    key={`${rec.video_id}-${rec.trending_date}`}
                    className="hover:bg-slate-50/80"
                  >
                    <td className="py-2.5 pr-3 max-w-[290px]">
                      <div className="font-medium text-slate-900 truncate" title={rec.title}>
                        {rec.title}
                      </div>
                      <div className="text-slate-500 truncate">
                        {rec.channel_title} · {rec.trending_date} · {rec.title_length}ch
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
                      {rec.comment_count.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-600">
                      {rec.day_to_trending}d
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {rec.days_trending}d
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onTestInPredictor({
                            label: `${rec.channel_title}: ${rec.title.slice(0, 22)}`,
                            views: rec.views,
                            dayToTrending: rec.day_to_trending,
                            commentCount: rec.comment_count,
                            likes: rec.likes,
                            dislikes: rec.dislikes,
                            title: rec.title,
                            categoryName: rec.category_name,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap shrink-0"
                      >
                        Test in Predictor
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span className="font-mono tabular-nums">
            Page {safePage} of {totalPages} ({filteredRecords.length.toLocaleString()} matching)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-200 rounded bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-200 rounded bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Categories & Top 20 Channels */}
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
          <div className="h-[440px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.categories.slice(0, 15)}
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
                  {data.categories.slice(0, 15).map((entry, idx) => (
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
                Full top-20 ranking by daily appearances on Canada&apos;s trending list
              </p>
            </div>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              Top 20 of {data.uniqueChannels.toLocaleString()}
            </span>
          </div>
          <div className="h-[440px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.topChannels.slice(0, 20)}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  domain={[0, 'dataMax + 15']}
                />
                <YAxis
                  type="category"
                  dataKey="channel"
                  width={175}
                  tick={{ fontSize: 10.5, fill: '#334155' }}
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

      {/* Temporal Split + Boolean Cleanup + Category Directory */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Temporal Split</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {yearView === 'collection' ? 'Collected in 2017 vs. 2018' : 'Original publish year'}
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setYearView('collection')}
                className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  yearView === 'collection'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Trending
              </button>
              <button
                type="button"
                onClick={() => setYearView('published')}
                className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  yearView === 'published'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Publish
              </button>
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={yearData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#334155' }} />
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
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-6">
          <h2 className="text-base font-semibold text-slate-900">Boolean Flags &amp; Cleanup</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            {data.bothDisabledCount} disabled both comments &amp; ratings; {data.missingDescriptions.toLocaleString()} lacked descriptions
          </p>

          <div className="divide-y divide-slate-100 text-xs">
            {data.booleanSummary.map((row) => (
              <div key={row.field} className="py-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-900">{row.label}</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {row.trueCount.toLocaleString()} True
                  </span>
                </div>
                <div className="text-slate-500 mt-1">{row.note}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Category Directory</h2>
              <p className="text-xs text-slate-500 mt-0.5">From CA_category_id.json</p>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={categorySearch}
                onChange={(e) => setCategorySearch(e.target.value)}
                placeholder="Filter..."
                className="w-28 pl-7 pr-2 py-1 text-xs border border-slate-200 rounded-md bg-white text-slate-900"
              />
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto border-t border-slate-200">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-white border-b border-slate-200 text-xs font-medium text-slate-500">
                <tr>
                  <th className="py-2 pr-2">ID</th>
                  <th className="py-2 px-2">Category</th>
                  <th className="py-2 pl-2 text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {mergedCategories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-slate-50/80">
                    <td className="py-1.5 pr-2 font-mono tabular-nums text-slate-500">{cat.id}</td>
                    <td className="py-1.5 px-2 font-medium text-slate-900">{cat.title}</td>
                    <td className="py-1.5 pl-2 text-right font-mono tabular-nums text-slate-500">
                      {cat.sharePct > 0 ? `${cat.sharePct.toFixed(1)}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
