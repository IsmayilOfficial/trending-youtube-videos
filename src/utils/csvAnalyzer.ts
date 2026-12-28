import Papa from 'papaparse';
import {
  AnalysisDatasetState,
  CATEGORY_MAP,
  DistributionMetric,
  HistogramBin,
  NOTEBOOK_BASELINE_DATA,
  PercentileStats,
  VideoSampleRecord,
} from '../data/youtubeAnalysisData';

interface RawCsvRow {
  video_id?: string;
  trending_date?: string;
  title?: string;
  channel_title?: string;
  category_id?: string | number;
  publish_time?: string;
  views?: string | number;
  likes?: string | number;
  dislikes?: string | number;
  comment_count?: string | number;
  comments_disabled?: string | boolean;
  ratings_disabled?: string | boolean;
  video_error_or_removed?: string | boolean;
  description?: string;
}

function parseBool(v: unknown): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') return v.trim().toLowerCase() === 'true';
  return false;
}

function parseTrendingDate(raw: string): Date | null {
  const parts = raw.trim().split('.');
  if (parts.length !== 3) {
    const fallback = new Date(raw);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  }
  // Format in CAvideos.csv is %y.%d.%m (e.g. 17.14.11)
  const year = 2000 + Number(parts[0]);
  const day = Number(parts[1]);
  const month = Number(parts[2]) - 1;
  const dt = new Date(Date.UTC(year, month, day));
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function formatDateUtc(dt: Date): string {
  return dt.toISOString().slice(0, 10);
}

function containsCapitalizedWord(title: string): boolean {
  const words = title.split(/\s+/);
  return words.some((w) => w.length > 0 && w === w.toUpperCase() && /[A-Z]/.test(w));
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function computeStats(values: number[]): PercentileStats {
  const n = values.length;
  if (n === 0) {
    return { count: 0, mean: 0, std: 0, min: 0, p15: 0, p30: 0, p50: 0, p65: 0, p80: 0, p95: 0, max: 0 };
  }
  const sorted = [...values].sort((a, b) => a - b);
  let sum = 0;
  for (let i = 0; i < n; i++) sum += sorted[i];
  const mean = sum / n;

  let m2 = 0;
  let m3 = 0;
  let m4 = 0;
  for (let i = 0; i < n; i++) {
    const d = sorted[i] - mean;
    m2 += d * d;
    m3 += d * d * d;
    m4 += d * d * d * d;
  }
  const variance = n > 1 ? m2 / (n - 1) : 0;
  const std = Math.sqrt(variance);
  const skewness = std > 0 ? m3 / n / Math.pow(std, 3) : 0;
  const kurtosis = std > 0 ? m4 / n / Math.pow(std, 4) - 3 : 0;

  return {
    count: n,
    mean,
    std,
    min: sorted[0],
    p15: quantile(sorted, 0.15),
    p30: quantile(sorted, 0.3),
    p50: quantile(sorted, 0.5),
    p65: quantile(sorted, 0.65),
    p80: quantile(sorted, 0.8),
    p95: quantile(sorted, 0.95),
    max: sorted[n - 1],
    skewness,
    kurtosis,
  };
}

function buildHistogram(values: number[], edges: number[], formatter: (n: number) => string): HistogramBin[] {
  const bins: HistogramBin[] = [];
  for (let i = 0; i < edges.length - 1; i++) {
    bins.push({
      label: `${formatter(edges[i])}–${formatter(edges[i + 1])}`,
      rangeStart: edges[i],
      rangeEnd: edges[i + 1],
      count: 0,
    });
  }
  for (let vIdx = 0; vIdx < values.length; vIdx++) {
    const v = values[vIdx];
    for (let b = 0; b < bins.length; b++) {
      if (v >= bins[b].rangeStart && (v < bins[b].rangeEnd || (b === bins.length - 1 && v <= bins[b].rangeEnd))) {
        bins[b].count++;
        break;
      }
    }
  }
  return bins;
}

function compactNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}k`;
  return String(n);
}

function pearson(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n === 0) return 0;
  let sx = 0,
    sy = 0;
  for (let i = 0; i < n; i++) {
    sx += xs[i];
    sy += ys[i];
  }
  const mx = sx / n;
  const my = sy / n;
  let num = 0,
    dx = 0,
    dy = 0;
  for (let i = 0; i < n; i++) {
    const ax = xs[i] - mx;
    const ay = ys[i] - my;
    num += ax * ay;
    dx += ax * ax;
    dy += ay * ay;
  }
  const denom = Math.sqrt(dx * dy);
  return denom === 0 ? 0 : Number((num / denom).toFixed(4));
}

export async function analyzeUploadedCsv(file: File): Promise<AnalysisDatasetState> {
  return new Promise((resolve, reject) => {
    Papa.parse<RawCsvRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const rows = results.data;
          if (!rows || rows.length === 0) {
            reject(new Error('The uploaded CSV file contains no rows.'));
            return;
          }
          const first = rows[0];
          if (!('video_id' in first) || !('views' in first) || !('trending_date' in first)) {
            reject(new Error('CSV must include YouTube trending columns (video_id, trending_date, views, likes, comment_count).'));
            return;
          }

          let commentsDisabledTrue = 0;
          let ratingsDisabledTrue = 0;
          let removedTrue = 0;
          let bothDisabled = 0;
          let missingDesc = 0;

          const videoFreq = new Map<string, number>();
          const parsedAll = rows.map((r) => {
            const cDis = parseBool(r.comments_disabled);
            const rDis = parseBool(r.ratings_disabled);
            const errRem = parseBool(r.video_error_or_removed);
            if (cDis) commentsDisabledTrue++;
            if (rDis) ratingsDisabledTrue++;
            if (errRem) removedTrue++;
            if (cDis && rDis) bothDisabled++;
            if (!r.description || String(r.description).trim() === '') missingDesc++;

            const vid = String(r.video_id ?? '').trim();
            if (!errRem && vid) {
              videoFreq.set(vid, (videoFreq.get(vid) ?? 0) + 1);
            }
            return { r, cDis, rDis, errRem, vid };
          });

          const clean = parsedAll.filter((x) => !x.errRem && x.vid.length > 0);
          if (clean.length === 0) {
            reject(new Error('No valid non-removed video rows found in CSV.'));
            return;
          }

          const uniqueTitleSet = new Set<string>();
          const uniqueChannelMap = new Map<string, number>();
          const uniqueTrendingDateSet = new Set<string>();
          const categoryCountMap = new Map<number, number>();
          const collectionYearMap = new Map<string, number>();
          const publishYearMap = new Map<string, number>();

          let minTrending = '9999-12-31';
          let maxTrending = '0000-01-01';
          let minPublish = '9999-12-31';
          let maxPublish = '0000-01-01';

          const viewsArr: number[] = [];
          const likesArr: number[] = [];
          const dislikesArr: number[] = [];
          const commentsArr: number[] = [];
          const catIdArr: number[] = [];
          const dayToTrendingArr: number[] = [];
          const titleLenArr: number[] = [];
          const daysTrendingArr: number[] = [];
          const dislikesRatioArr: number[] = [];

          const records: VideoSampleRecord[] = [];
          const daysViewsSum = new Map<number, { sum: number; count: number }>();
          const capGroup = {
            0: { count: 0, sumDays: 0, daysList: [] as number[] },
            1: { count: 0, sumDays: 0, daysList: [] as number[] },
          };

          for (let i = 0; i < clean.length; i++) {
            const { r, cDis, rDis, vid } = clean[i];
            const title = String(r.title ?? '');
            const channel = String(r.channel_title ?? 'Unknown');
            const catId = Number(r.category_id ?? 0);
            const catName = CATEGORY_MAP[catId] ?? `Category ${catId}`;
            const views = Math.max(0, Number(r.views ?? 0));
            const likes = Math.max(0, Number(r.likes ?? 0));
            const dislikes = Math.max(0, Number(r.dislikes ?? 0));
            const comments = Math.max(0, Number(r.comment_count ?? 0));

            const tDate = parseTrendingDate(String(r.trending_date ?? ''));
            const pDateRaw = new Date(String(r.publish_time ?? ''));
            const pDate = Number.isNaN(pDateRaw.getTime()) ? tDate : pDateRaw;

            const tIso = tDate ? formatDateUtc(tDate) : '2018-01-01';
            const pIso = pDate ? formatDateUtc(pDate) : tIso;

            if (tIso < minTrending) minTrending = tIso;
            if (tIso > maxTrending) maxTrending = tIso;
            if (pIso < minPublish) minPublish = pIso;
            if (pIso > maxPublish) maxPublish = pIso;

            const tYear = tIso.slice(0, 4);
            const pYear = pIso.slice(0, 4);
            collectionYearMap.set(tYear, (collectionYearMap.get(tYear) ?? 0) + 1);
            publishYearMap.set(pYear, (publishYearMap.get(pYear) ?? 0) + 1);

            uniqueTitleSet.add(title);
            uniqueChannelMap.set(channel, (uniqueChannelMap.get(channel) ?? 0) + 1);
            uniqueTrendingDateSet.add(tIso);
            categoryCountMap.set(catId, (categoryCountMap.get(catId) ?? 0) + 1);

            const daysTrending = videoFreq.get(vid) ?? 1;
            const dtt =
              tDate && pDate
                ? Math.max(0, Math.floor((tDate.getTime() - Date.UTC(pDate.getUTCFullYear(), pDate.getUTCMonth(), pDate.getUTCDate())) / 86400000))
                : 1;
            const dRatio = likes + dislikes > 0 ? dislikes / (likes + dislikes) : 0;
            const tLen = title.length;
            const isCap = containsCapitalizedWord(title);

            viewsArr.push(views);
            likesArr.push(likes);
            dislikesArr.push(dislikes);
            commentsArr.push(comments);
            catIdArr.push(catId);
            dayToTrendingArr.push(dtt);
            titleLenArr.push(tLen);
            daysTrendingArr.push(daysTrending);
            dislikesRatioArr.push(dRatio);

            const dv = daysViewsSum.get(daysTrending) ?? { sum: 0, count: 0 };
            dv.sum += views;
            dv.count += 1;
            daysViewsSum.set(daysTrending, dv);

            const cg = isCap ? capGroup[1] : capGroup[0];
            cg.count++;
            cg.sumDays += daysTrending;
            cg.daysList.push(daysTrending);

            if (records.length < 1200) {
              records.push({
                video_id: vid,
                trending_date: tIso,
                title,
                channel_title: channel,
                category_id: catId,
                category_name: catName,
                publish_time: pIso,
                views,
                likes,
                dislikes,
                comment_count: comments,
                comments_disabled: cDis,
                ratings_disabled: rDis,
                video_error_or_removed: false,
                days_trending: daysTrending,
                day_to_trending: dtt,
                dislikes_ratio: Number(dRatio.toFixed(6)),
                title_length: tLen,
                is_capital: isCap,
                description: String(r.description ?? '').slice(0, 140),
              });
            }
          }

          const totalClean = clean.length;
          const totalRaw = rows.length;

          const categories = Array.from(categoryCountMap.entries())
            .map(([categoryId, count]) => ({
              categoryId,
              name: CATEGORY_MAP[categoryId] ?? `Category ${categoryId}`,
              count,
              sharePct: Number(((count / totalClean) * 100).toFixed(2)),
              corrWithDaysTrending: pearson(
                catIdArr.map((id) => (id === categoryId ? 1 : 0)),
                daysTrendingArr
              ),
            }))
            .sort((a, b) => b.count - a.count);

          const topChannels = Array.from(uniqueChannelMap.entries())
            .map(([channel, count]) => ({ channel, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 20);

          const distributions: DistributionMetric[] = [
            {
              key: 'views',
              label: 'Views',
              unit: 'views',
              filterNote: 'Histogram shows videos < 4.5M views',
              insight: 'Live distribution computed directly from your uploaded CSV file.',
              stats: computeStats(viewsArr),
              bins: buildHistogram(
                viewsArr.filter((v) => v < 4_500_000),
                [0, 100000, 250000, 500000, 750000, 1000000, 1500000, 2000000, 3000000, 4500000],
                compactNum
              ),
            },
            {
              key: 'likes',
              label: 'Likes',
              unit: 'likes',
              filterNote: 'Histogram shows videos < 200k likes',
              insight: 'Live likes distribution from uploaded CSV.',
              stats: computeStats(likesArr),
              bins: buildHistogram(
                likesArr.filter((v) => v < 200_000),
                [0, 5000, 10000, 20000, 35000, 50000, 75000, 100000, 150000, 200000],
                compactNum
              ),
            },
            {
              key: 'dislikes',
              label: 'Dislikes',
              unit: 'dislikes',
              filterNote: 'Histogram shows videos < 6k dislikes',
              insight: 'Live dislikes distribution from uploaded CSV.',
              stats: computeStats(dislikesArr),
              bins: buildHistogram(
                dislikesArr.filter((v) => v < 6_000),
                [0, 150, 300, 600, 1000, 1500, 2500, 4000, 6000],
                compactNum
              ),
            },
            {
              key: 'comment_count',
              label: 'Comment Count',
              unit: 'comments',
              filterNote: 'Histogram shows videos < 12k comments',
              insight: 'Live comment count distribution from uploaded CSV.',
              stats: computeStats(commentsArr),
              bins: buildHistogram(
                commentsArr.filter((v) => v < 12_000),
                [0, 300, 750, 1500, 2500, 4000, 6000, 9000, 12000],
                compactNum
              ),
            },
            {
              key: 'day_to_trending',
              label: 'Days to Trending',
              unit: 'days',
              filterNote: 'Histogram shows videos < 50 days from publish to trending',
              insight: 'Elapsed days between publish_time and trending_date.',
              stats: computeStats(dayToTrendingArr),
              bins: buildHistogram(
                dayToTrendingArr.filter((v) => v < 50),
                [0, 1, 2, 3, 4, 5, 7, 10, 20, 50],
                (n) => `${n}d`
              ),
            },
            {
              key: 'title_length',
              label: 'Title Length',
              unit: 'chars',
              filterNote: 'Character count across all cleaned rows',
              insight: 'Distribution of video title character lengths.',
              stats: computeStats(titleLenArr),
              bins: buildHistogram(titleLenArr, [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100], String),
            },
          ];

          const vectors = [catIdArr, viewsArr, likesArr, dislikesArr, commentsArr];
          const corrMatrix = vectors.map((a) => vectors.map((b) => Number(pearson(a, b).toFixed(2))));

          const viewsByDaysTrending = Array.from(daysViewsSum.entries())
            .sort((a, b) => a[0] - b[0])
            .slice(0, 12)
            .map(([days, val]) => ({
              days,
              avgViews: Math.round(val.sum / val.count),
              videoCountEstimate: val.count,
            }));

          const cap0Sorted = [...capGroup[0].daysList].sort((a, b) => a - b);
          const cap1Sorted = [...capGroup[1].daysList].sort((a, b) => a - b);

          resolve({
            ...NOTEBOOK_BASELINE_DATA,
            sourceLabel: `Uploaded CSV (${file.name} · ${totalClean.toLocaleString()} rows)`,
            isCustomCsv: true,
            rawRowCount: totalRaw,
            cleanedRowCount: totalClean,
            removedErrorRows: removedTrue,
            uniqueVideos: videoFreq.size,
            uniqueTitles: uniqueTitleSet.size,
            uniqueChannels: uniqueChannelMap.size,
            uniqueTrendingDays: uniqueTrendingDateSet.size,
            activeCategoriesCount: categories.length,
            missingDescriptions: missingDesc,
            dateRange: {
              trendingStart: minTrending,
              trendingEnd: maxTrending,
              publishStart: minPublish,
              publishEnd: maxPublish,
            },
            collectionByYear: Array.from(collectionYearMap.entries())
              .sort((a, b) => a[0].localeCompare(b[0]))
              .map(([year, count]) => ({
                year,
                count,
                pct: Number(((count / totalClean) * 100).toFixed(2)),
              })),
            publishedByYear: Array.from(publishYearMap.entries())
              .sort((a, b) => a[0].localeCompare(b[0]))
              .map(([year, count]) => ({
                year,
                count,
                pct: Number(((count / totalClean) * 100).toFixed(2)),
              })),
            booleanSummary: [
              {
                field: 'comments_disabled',
                label: 'Comments Disabled',
                trueCount: commentsDisabledTrue,
                falseCount: totalRaw - commentsDisabledTrue,
                note: `${((commentsDisabledTrue / totalRaw) * 100).toFixed(2)}% of raw entries`,
              },
              {
                field: 'ratings_disabled',
                label: 'Ratings Disabled',
                trueCount: ratingsDisabledTrue,
                falseCount: totalRaw - ratingsDisabledTrue,
                note: `${((ratingsDisabledTrue / totalRaw) * 100).toFixed(2)}% of raw entries`,
              },
              {
                field: 'video_error_or_removed',
                label: 'Error or Removed (Dropped)',
                trueCount: removedTrue,
                falseCount: totalRaw - removedTrue,
                note: `Dropped ${removedTrue.toLocaleString()} rows during cleanup`,
              },
            ],
            bothDisabledCount: bothDisabled,
            categories,
            topChannels,
            distributions,
            daysTrendingStats: computeStats(daysTrendingArr),
            viewsByDaysTrending,
            capitalTitleSummary: [
              {
                group: 'No All-Caps Words (is_capital = 0)',
                isCapital: 0,
                sharePct: Number(((capGroup[0].count / totalClean) * 100).toFixed(1)),
                meanDaysTrending: capGroup[0].count ? Number((capGroup[0].sumDays / capGroup[0].count).toFixed(2)) : 0,
                medianDaysTrending: quantile(cap0Sorted, 0.5),
                p80DaysTrending: quantile(cap0Sorted, 0.8),
              },
              {
                group: 'Contains All-Caps Word (is_capital = 1)',
                isCapital: 1,
                sharePct: Number(((capGroup[1].count / totalClean) * 100).toFixed(1)),
                meanDaysTrending: capGroup[1].count ? Number((capGroup[1].sumDays / capGroup[1].count).toFixed(2)) : 0,
                medianDaysTrending: quantile(cap1Sorted, 0.5),
                p80DaysTrending: quantile(cap1Sorted, 0.8),
              },
            ],
            correlationMatrix: corrMatrix,
            targetCorrelations: [
              { feature: 'views', corr: pearson(viewsArr, daysTrendingArr) },
              { feature: 'comment_count', corr: pearson(commentsArr, daysTrendingArr) },
              { feature: 'dislikes_ratio', corr: pearson(dislikesRatioArr, daysTrendingArr) },
              ...categories.slice(0, 8).map((c) => ({
                feature: `category_name_${c.name}`,
                corr: c.corrWithDaysTrending,
              })),
            ],
            sampleRecords: records,
          });
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Failed to parse CSV data.'));
        }
      },
      error: (err) => {
        reject(new Error(err.message));
      },
    });
  });
}
