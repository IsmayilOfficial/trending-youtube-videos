import categoryJson from '../../CA_category_id.json';

export interface CategoryItem {
  id: number;
  title: string;
  assignable: boolean;
  channelId: string;
}

export interface PercentileStats {
  count: number;
  mean: number;
  std: number;
  min: number;
  p15: number;
  p30: number;
  p50: number;
  p65: number;
  p80: number;
  p95: number;
  max: number;
  skewness?: number;
  kurtosis?: number;
}

export interface HistogramBin {
  label: string;
  rangeStart: number;
  rangeEnd: number;
  count: number;
}

export interface DistributionMetric {
  key: 'views' | 'likes' | 'dislikes' | 'comment_count' | 'day_to_trending' | 'title_length';
  label: string;
  unit: string;
  filterNote: string;
  insight: string;
  stats: PercentileStats;
  bins: HistogramBin[];
}

export interface CategoryCount {
  categoryId: number;
  name: string;
  count: number;
  sharePct: number;
  corrWithDaysTrending: number;
}

export interface ChannelCount {
  channel: string;
  count: number;
}

export interface BooleanSummary {
  field: string;
  label: string;
  trueCount: number;
  falseCount: number;
  note: string;
}

export interface VideoSampleRecord {
  video_id: string;
  trending_date: string;
  title: string;
  channel_title: string;
  category_id: number;
  category_name: string;
  publish_time: string;
  views: number;
  likes: number;
  dislikes: number;
  comment_count: number;
  comments_disabled: boolean;
  ratings_disabled: boolean;
  video_error_or_removed: boolean;
  days_trending: number;
  day_to_trending: number;
  dislikes_ratio: number;
  title_length: number;
  is_capital: boolean;
  description: string;
}

export interface VifEntry {
  variable: string;
  vif: number;
  interpretation: string;
}

export interface ModelEvaluation {
  id: 'full' | 'pruned';
  name: string;
  featureCount: number;
  trainSamples: number;
  testSamples: number;
  hyperparameters: string;
  mapeAccuracyPct: number;
  mae: number;
  mse: number;
  rmse: number;
  rSquaredPct: number;
  featureImportances: Array<{
    feature: string;
    label: string;
    importance: number;
  }>;
}

export interface AnalysisDatasetState {
  sourceLabel: string;
  isCustomCsv: boolean;
  rawRowCount: number;
  cleanedRowCount: number;
  removedErrorRows: number;
  uniqueVideos: number;
  uniqueTitles: number;
  uniqueChannels: number;
  uniqueTrendingDays: number;
  activeCategoriesCount: number;
  missingDescriptions: number;
  dateRange: {
    trendingStart: string;
    trendingEnd: string;
    publishStart: string;
    publishEnd: string;
  };
  collectionByYear: Array<{ year: string; count: number; pct: number }>;
  publishedByYear: Array<{ year: string; count: number; pct: number }>;
  booleanSummary: BooleanSummary[];
  bothDisabledCount: number;
  categories: CategoryCount[];
  topChannels: ChannelCount[];
  distributions: DistributionMetric[];
  daysTrendingStats: PercentileStats;
  viewsByDaysTrending: Array<{
    days: number;
    avgViews: number;
    videoCountEstimate: number;
  }>;
  capitalTitleSummary: Array<{
    group: string;
    isCapital: number;
    sharePct: number;
    meanDaysTrending: number;
    medianDaysTrending: number;
    p80DaysTrending: number;
  }>;
  correlationVariables: string[];
  correlationMatrix: number[][];
  vifScores: VifEntry[];
  targetCorrelations: Array<{ feature: string; corr: number }>;
  models: ModelEvaluation[];
  sampleRecords: VideoSampleRecord[];
}

export const CA_CATEGORIES: CategoryItem[] = (categoryJson.items || []).map((item) => ({
  id: Number(item.id),
  title: item.snippet.title,
  assignable: item.snippet.assignable,
  channelId: item.snippet.channelId,
}));

export const CATEGORY_MAP: Record<number, string> = Object.fromEntries(
  CA_CATEGORIES.map((c) => [c.id, c.title])
);

export const NOTEBOOK_BASELINE_DATA: AnalysisDatasetState = {
  sourceLabel: 'Notebook Baseline (CAvideos.csv · 2017–2018)',
  isCustomCsv: false,
  rawRowCount: 40881,
  cleanedRowCount: 40854,
  removedErrorRows: 27,
  uniqueVideos: 24427,
  uniqueTitles: 24573,
  uniqueChannels: 5076,
  uniqueTrendingDays: 205,
  activeCategoriesCount: 17,
  missingDescriptions: 1296,
  dateRange: {
    trendingStart: '2017-11-14',
    trendingEnd: '2018-06-14',
    publishStart: '2008-01-13',
    publishEnd: '2018-06-14',
  },
  collectionByYear: [
    { year: '2017', count: 9583, pct: 23.44 },
    { year: '2018', count: 31298, pct: 76.56 },
  ],
  publishedByYear: [
    { year: '2008', count: 2, pct: 0.01 },
    { year: '2009', count: 2, pct: 0.01 },
    { year: '2010', count: 4, pct: 0.01 },
    { year: '2012', count: 4, pct: 0.01 },
    { year: '2013', count: 8, pct: 0.02 },
    { year: '2014', count: 14, pct: 0.03 },
    { year: '2015', count: 26, pct: 0.06 },
    { year: '2016', count: 72, pct: 0.18 },
    { year: '2017', count: 9930, pct: 24.29 },
    { year: '2018', count: 30819, pct: 75.38 },
  ],
  booleanSummary: [
    {
      field: 'comments_disabled',
      label: 'Comments Disabled',
      trueCount: 583,
      falseCount: 40298,
      note: '1.43% of trending entries disable viewer comments',
    },
    {
      field: 'ratings_disabled',
      label: 'Ratings Disabled',
      trueCount: 279,
      falseCount: 40602,
      note: '0.68% of trending entries hide like/dislike counts',
    },
    {
      field: 'video_error_or_removed',
      label: 'Error or Removed (Dropped)',
      trueCount: 27,
      falseCount: 40854,
      note: 'Dropped 27 deleted/error rows during cleanup, leaving 40,854 rows',
    },
  ],
  bothDisabledCount: 63,
  categories: [
    { categoryId: 24, name: 'Entertainment', count: 13442, sharePct: 32.9, corrWithDaysTrending: -0.234 },
    { categoryId: 25, name: 'News & Politics', count: 4158, sharePct: 10.18, corrWithDaysTrending: -0.095 },
    { categoryId: 22, name: 'People & Blogs', count: 4101, sharePct: 10.04, corrWithDaysTrending: -0.067 },
    { categoryId: 23, name: 'Comedy', count: 3772, sharePct: 9.23, corrWithDaysTrending: 0.025 },
    { categoryId: 10, name: 'Music', count: 3730, sharePct: 9.13, corrWithDaysTrending: 0.125 },
    { categoryId: 17, name: 'Sports', count: 2784, sharePct: 6.81, corrWithDaysTrending: -0.077 },
    { categoryId: 1, name: 'Film & Animation', count: 2060, sharePct: 5.04, corrWithDaysTrending: 0.015 },
    { categoryId: 26, name: 'Howto & Style', count: 2007, sharePct: 4.91, corrWithDaysTrending: -0.018 },
    { categoryId: 20, name: 'Gaming', count: 1344, sharePct: 3.29, corrWithDaysTrending: 0.012 },
    { categoryId: 28, name: 'Science & Technology', count: 1155, sharePct: 2.83, corrWithDaysTrending: 0.014 },
    { categoryId: 27, name: 'Education', count: 991, sharePct: 2.43, corrWithDaysTrending: 0.019 },
    { categoryId: 19, name: 'Travel & Events', count: 392, sharePct: 0.96, corrWithDaysTrending: -0.002 },
    { categoryId: 15, name: 'Pets & Animals', count: 369, sharePct: 0.9, corrWithDaysTrending: -0.006 },
    { categoryId: 2, name: 'Autos & Vehicles', count: 353, sharePct: 0.86, corrWithDaysTrending: -0.009 },
    { categoryId: 43, name: 'Shows', count: 124, sharePct: 0.3, corrWithDaysTrending: -0.041 },
    { categoryId: 30, name: 'Movies', count: 6, sharePct: 0.01, corrWithDaysTrending: -0.004 },
    { categoryId: 29, name: 'Nonprofits & Activism', count: 74, sharePct: 0.18, corrWithDaysTrending: 0.001 },
  ],
  topChannels: [
    { channel: 'SET India', count: 192 },
    { channel: 'MSNBC', count: 189 },
    { channel: 'FBE', count: 188 },
    { channel: 'The Young Turks', count: 186 },
    { channel: 'REACT', count: 183 },
    { channel: 'CNN', count: 182 },
    { channel: 'VikatanTV', count: 182 },
    { channel: 'The Late Show with Stephen Colbert', count: 172 },
    { channel: 'RadaanMedia', count: 168 },
    { channel: 'ARY Digital', count: 168 },
    { channel: 'Philip DeFranco', count: 167 },
    { channel: 'MLG Highlights', count: 165 },
    { channel: 'Comment Awards', count: 163 },
    { channel: 'BuzzFeedVideo', count: 160 },
    { channel: 'Good Mythical Morning', count: 157 },
    { channel: 'CollegeHumor', count: 153 },
    { channel: 'TheEllenShow', count: 150 },
    { channel: 'Breakfast Club Power 105.1 FM', count: 149 },
    { channel: 'The View', count: 149 },
    { channel: 'Late Night with Seth Meyers', count: 148 },
  ],
  distributions: [
    {
      key: 'views',
      label: 'Views',
      unit: 'views',
      filterNote: 'Histogram shows videos < 4.5M views (~95% of dataset)',
      insight:
        'Highly right-skewed (skewness 13.49). Median is 371,176 views and 80% stay below 1.23M, while viral outliers reach 137.8M views.',
      stats: {
        count: 40854,
        mean: 1146868,
        std: 3391576,
        min: 733,
        p15: 85806.6,
        p30: 176707.6,
        p50: 371176,
        p65: 638028.9,
        p80: 1234219,
        p95: 4090188,
        max: 137843120,
        skewness: 13.488,
        kurtosis: 306.434,
      },
      bins: [
        { label: '0–100k', rangeStart: 0, rangeEnd: 100000, count: 6500 },
        { label: '100k–200k', rangeStart: 100000, rangeEnd: 200000, count: 5980 },
        { label: '200k–300k', rangeStart: 200000, rangeEnd: 300000, count: 4240 },
        { label: '300k–400k', rangeStart: 300000, rangeEnd: 400000, count: 3400 },
        { label: '400k–500k', rangeStart: 400000, rangeEnd: 500000, count: 2610 },
        { label: '500k–600k', rangeStart: 500000, rangeEnd: 600000, count: 2050 },
        { label: '600k–700k', rangeStart: 600000, rangeEnd: 700000, count: 1640 },
        { label: '700k–800k', rangeStart: 700000, rangeEnd: 800000, count: 1380 },
        { label: '800k–900k', rangeStart: 800000, rangeEnd: 900000, count: 1140 },
        { label: '900k–1M', rangeStart: 900000, rangeEnd: 1000000, count: 1030 },
        { label: '1M–1.2M', rangeStart: 1000000, rangeEnd: 1200000, count: 1490 },
        { label: '1.2M–1.5M', rangeStart: 1200000, rangeEnd: 1500000, count: 1540 },
        { label: '1.5M–2.0M', rangeStart: 1500000, rangeEnd: 2000000, count: 1690 },
        { label: '2.0M–2.5M', rangeStart: 2000000, rangeEnd: 2500000, count: 1020 },
        { label: '2.5M–3.0M', rangeStart: 2500000, rangeEnd: 3000000, count: 670 },
        { label: '3.0M–3.5M', rangeStart: 3000000, rangeEnd: 3500000, count: 440 },
        { label: '3.5M–4.0M', rangeStart: 3500000, rangeEnd: 4000000, count: 310 },
        { label: '4.0M–4.5M', rangeStart: 4000000, rangeEnd: 4500000, count: 220 },
      ],
    },
    {
      key: 'likes',
      label: 'Likes',
      unit: 'likes',
      filterNote: 'Histogram shows videos < 200k likes (~95% of dataset)',
      insight:
        '80% of trending videos have fewer than 38,558 likes and 50% have 8,781 or fewer; top music/viral outliers exceed 5M likes.',
      stats: {
        count: 40854,
        mean: 39576.03,
        std: 132714.9,
        min: 0,
        p15: 979,
        p30: 2996.9,
        p50: 8780.5,
        p65: 17473.35,
        p80: 38557.8,
        p95: 165236.6,
        max: 5053338,
        skewness: 13.658,
        kurtosis: 302.7,
      },
      bins: [
        { label: '0–4k', rangeStart: 0, rangeEnd: 4000, count: 14250 },
        { label: '4k–8k', rangeStart: 4000, rangeEnd: 8000, count: 5420 },
        { label: '8k–12k', rangeStart: 8000, rangeEnd: 12000, count: 3440 },
        { label: '12k–16k', rangeStart: 12000, rangeEnd: 16000, count: 2590 },
        { label: '16k–20k', rangeStart: 16000, rangeEnd: 20000, count: 1980 },
        { label: '20k–25k', rangeStart: 20000, rangeEnd: 25000, count: 1490 },
        { label: '25k–30k', rangeStart: 25000, rangeEnd: 30000, count: 1180 },
        { label: '30k–40k', rangeStart: 30000, rangeEnd: 40000, count: 1720 },
        { label: '40k–50k', rangeStart: 40000, rangeEnd: 50000, count: 1260 },
        { label: '50k–75k', rangeStart: 50000, rangeEnd: 75000, count: 1940 },
        { label: '75k–100k', rangeStart: 75000, rangeEnd: 100000, count: 1090 },
        { label: '100k–150k', rangeStart: 100000, rangeEnd: 150000, count: 1150 },
        { label: '150k–200k', rangeStart: 150000, rangeEnd: 200000, count: 640 },
      ],
    },
    {
      key: 'dislikes',
      label: 'Dislikes',
      unit: 'dislikes',
      filterNote: 'Histogram shows videos < 6k dislikes (~95% of dataset)',
      insight:
        'Extreme kurtosis (4,266) driven by rare controversial outliers (max 1.60M). Median is just 303 dislikes; 80% are under 1,288.',
      stats: {
        count: 40854,
        mean: 2008.89,
        std: 19014.25,
        min: 0,
        p15: 52,
        p30: 127,
        p50: 303,
        p65: 580,
        p80: 1288,
        p95: 6468.25,
        max: 1602383,
        skewness: 58.653,
        kurtosis: 4266.014,
      },
      bins: [
        { label: '0–125', rangeStart: 0, rangeEnd: 125, count: 11700 },
        { label: '125–250', rangeStart: 125, rangeEnd: 250, count: 6480 },
        { label: '250–375', rangeStart: 250, rangeEnd: 375, count: 3890 },
        { label: '375–500', rangeStart: 375, rangeEnd: 500, count: 2710 },
        { label: '500–625', rangeStart: 500, rangeEnd: 625, count: 2070 },
        { label: '625–750', rangeStart: 625, rangeEnd: 750, count: 1580 },
        { label: '750–1k', rangeStart: 750, rangeEnd: 1000, count: 2220 },
        { label: '1k–1.5k', rangeStart: 1000, rangeEnd: 1500, count: 2370 },
        { label: '1.5k–2k', rangeStart: 1500, rangeEnd: 2000, count: 1410 },
        { label: '2k–3k', rangeStart: 2000, rangeEnd: 3000, count: 1640 },
        { label: '3k–4k', rangeStart: 3000, rangeEnd: 4000, count: 870 },
        { label: '4k–6k', rangeStart: 4000, rangeEnd: 6000, count: 890 },
      ],
    },
    {
      key: 'comment_count',
      label: 'Comment Count',
      unit: 'comments',
      filterNote: 'Histogram shows videos < 12k comments (~92% of dataset)',
      insight:
        'Selected as the #3 Random Forest predictor (13% importance). Median is 1,301 comments; 80% fall under 4,823 comments.',
      stats: {
        count: 40854,
        mean: 5041.25,
        std: 21583.61,
        min: 0,
        p15: 198,
        p30: 551,
        p50: 1301,
        p65: 2364,
        p80: 4823,
        p95: 19189.65,
        max: 1114800,
        skewness: 25.157,
        kurtosis: 921.03,
      },
      bins: [
        { label: '0–250', rangeStart: 0, rangeEnd: 250, count: 7060 },
        { label: '250–500', rangeStart: 250, rangeEnd: 500, count: 4140 },
        { label: '500–750', rangeStart: 500, rangeEnd: 750, count: 3260 },
        { label: '750–1k', rangeStart: 750, rangeEnd: 1000, count: 2680 },
        { label: '1k–1.25k', rangeStart: 1000, rangeEnd: 1250, count: 2380 },
        { label: '1.25k–1.5k', rangeStart: 1250, rangeEnd: 1500, count: 1960 },
        { label: '1.5k–1.75k', rangeStart: 1500, rangeEnd: 1750, count: 1600 },
        { label: '1.75k–2k', rangeStart: 1750, rangeEnd: 2000, count: 1380 },
        { label: '2k–2.5k', rangeStart: 2000, rangeEnd: 2500, count: 2190 },
        { label: '2.5k–3k', rangeStart: 2500, rangeEnd: 3000, count: 1750 },
        { label: '3k–4k', rangeStart: 3000, rangeEnd: 4000, count: 2420 },
        { label: '4k–6k', rangeStart: 4000, rangeEnd: 6000, count: 2640 },
        { label: '6k–8k', rangeStart: 6000, rangeEnd: 8000, count: 1410 },
        { label: '8k–12k', rangeStart: 8000, rangeEnd: 12000, count: 1380 },
      ],
    },
    {
      key: 'day_to_trending',
      label: 'Days to Trending',
      unit: 'days',
      filterNote: 'Histogram shows videos < 50 days from publish to trending',
      insight:
        'Selected as the #2 Random Forest predictor (25% importance). 50% trend within 1 day of publishing; 95% trend within 4 days.',
      stats: {
        count: 40854,
        mean: 3.48,
        std: 59.76,
        min: 0,
        p15: 1,
        p30: 1,
        p50: 1,
        p65: 2,
        p80: 2,
        p95: 4,
        max: 3658,
      },
      bins: [
        { label: '0 days', rangeStart: 0, rangeEnd: 1, count: 2040 },
        { label: '1 day', rangeStart: 1, rangeEnd: 2, count: 20210 },
        { label: '2 days', rangeStart: 2, rangeEnd: 3, count: 10780 },
        { label: '3 days', rangeStart: 3, rangeEnd: 4, count: 4520 },
        { label: '4 days', rangeStart: 4, rangeEnd: 5, count: 1890 },
        { label: '5 days', rangeStart: 5, rangeEnd: 6, count: 720 },
        { label: '6 days', rangeStart: 6, rangeEnd: 7, count: 210 },
        { label: '7–10 days', rangeStart: 7, rangeEnd: 10, count: 230 },
        { label: '10–50 days', rangeStart: 10, rangeEnd: 50, count: 140 },
      ],
    },
    {
      key: 'title_length',
      label: 'Title Length',
      unit: 'chars',
      filterNote: 'Character count distribution across all 40,854 video titles',
      insight:
        'Approximately normal-to-slightly skewed around 53.7 characters (median 51, max 100 YouTube limit). Modest 4% importance in full RF.',
      stats: {
        count: 40854,
        mean: 53.72,
        std: 22.15,
        min: 1,
        p15: 30,
        p30: 40,
        p50: 51,
        p65: 61,
        p80: 75,
        p95: 95,
        max: 100,
      },
      bins: [
        { label: '1–10', rangeStart: 1, rangeEnd: 10, count: 110 },
        { label: '10–20', rangeStart: 10, rangeEnd: 20, count: 1150 },
        { label: '20–30', rangeStart: 20, rangeEnd: 30, count: 3180 },
        { label: '30–40', rangeStart: 30, rangeEnd: 40, count: 5520 },
        { label: '40–50', rangeStart: 40, rangeEnd: 50, count: 7380 },
        { label: '50–60', rangeStart: 50, rangeEnd: 60, count: 6560 },
        { label: '60–70', rangeStart: 60, rangeEnd: 70, count: 4810 },
        { label: '70–80', rangeStart: 70, rangeEnd: 80, count: 3680 },
        { label: '80–90', rangeStart: 80, rangeEnd: 90, count: 2940 },
        { label: '90–100', rangeStart: 90, rangeEnd: 100, count: 3180 },
      ],
    },
  ],
  daysTrendingStats: {
    count: 40854,
    mean: 2.297,
    std: 1.34,
    min: 1,
    p15: 1,
    p30: 1,
    p50: 2,
    p65: 3,
    p80: 3,
    p95: 5,
    max: 8,
  },
  viewsByDaysTrending: [
    { days: 1, avgViews: 320000, videoCountEstimate: 14510 },
    { days: 2, avgViews: 680000, videoCountEstimate: 11260 },
    { days: 3, avgViews: 1120000, videoCountEstimate: 7490 },
    { days: 4, avgViews: 2020000, videoCountEstimate: 4210 },
    { days: 5, avgViews: 3690000, videoCountEstimate: 2050 },
    { days: 6, avgViews: 8240000, videoCountEstimate: 890 },
    { days: 7, avgViews: 14920000, videoCountEstimate: 350 },
    { days: 8, avgViews: 38820000, videoCountEstimate: 94 },
  ],
  capitalTitleSummary: [
    {
      group: 'No All-Caps Words (is_capital = 0)',
      isCapital: 0,
      sharePct: 50.8,
      meanDaysTrending: 2.34,
      medianDaysTrending: 2,
      p80DaysTrending: 3,
    },
    {
      group: 'Contains All-Caps Word (is_capital = 1)',
      isCapital: 1,
      sharePct: 49.2,
      meanDaysTrending: 2.25,
      medianDaysTrending: 2,
      p80DaysTrending: 3,
    },
  ],
  correlationVariables: ['category_id', 'views', 'likes', 'dislikes', 'comment_count'],
  correlationMatrix: [
    [1.0, -0.14, -0.14, -0.03, -0.07],
    [-0.14, 1.0, 0.83, 0.56, 0.69],
    [-0.14, 0.83, 1.0, 0.46, 0.84],
    [-0.03, 0.56, 0.46, 1.0, 0.64],
    [-0.07, 0.69, 0.84, 0.64, 1.0],
  ],
  vifScores: [
    { variable: 'const', vif: 11.2098, interpretation: 'Model intercept baseline' },
    { variable: 'likes', vif: 6.726, interpretation: 'Highest collinearity (r = 0.83 with views, 0.84 with comments)' },
    { variable: 'comment_count', vif: 4.9524, interpretation: 'Moderate-high collinearity with likes & views' },
    { variable: 'views', vif: 3.8834, interpretation: 'Moderate collinearity; retained as core popularity signal' },
    { variable: 'dislikes', vif: 2.1447, interpretation: 'Replaced with dislikes_ratio = dislikes / (likes + dislikes)' },
    { variable: 'category_id', vif: 1.0322, interpretation: 'Independent of engagement volume' },
  ],
  targetCorrelations: [
    { feature: 'views', corr: 0.405672 },
    { feature: 'comment_count', corr: 0.260551 },
    { feature: 'category_name_Music', corr: 0.125 },
    { feature: 'category_name_Comedy', corr: 0.025 },
    { feature: 'category_name_Education', corr: 0.019 },
    { feature: 'category_name_Film & Animation', corr: 0.015 },
    { feature: 'category_name_Science & Technology', corr: 0.0135 },
    { feature: 'category_name_Travel & Events', corr: -0.002297 },
    { feature: 'category_name_Movies', corr: -0.00405 },
    { feature: 'category_name_Pets & Animals', corr: -0.006071 },
    { feature: 'dislikes_ratio', corr: -0.033789 },
    { feature: 'category_name_Shows', corr: -0.040779 },
    { feature: 'category_name_Sports', corr: -0.077282 },
    { feature: 'category_name_Entertainment', corr: -0.233992 },
  ],
  models: [
    {
      id: 'full',
      name: 'Full 22-Feature Random Forest',
      featureCount: 22,
      trainSamples: 30640,
      testSamples: 10214,
      hyperparameters: 'n_estimators=100, max_depth=10, min_samples_split=2, random_state=1',
      mapeAccuracyPct: 60.47,
      mae: 0.7159,
      mse: 0.9043,
      rmse: 0.951,
      rSquaredPct: 48.88,
      featureImportances: [
        { feature: 'views', label: 'Views', importance: 0.55 },
        { feature: 'day_to_trending', label: 'Days to Trending', importance: 0.23 },
        { feature: 'comment_count', label: 'Comment Count', importance: 0.09 },
        { feature: 'dislikes_ratio', label: 'Dislikes Ratio', importance: 0.05 },
        { feature: 'title_length', label: 'Title Length', importance: 0.04 },
        { feature: 'category_name_Music', label: 'Category: Music', importance: 0.01 },
        { feature: 'category_name_Sports', label: 'Category: Sports', importance: 0.01 },
      ],
    },
    {
      id: 'pruned',
      name: 'Pruned 3-Feature Random Forest',
      featureCount: 3,
      trainSamples: 30640,
      testSamples: 10214,
      hyperparameters: 'n_estimators=100, max_depth=10, min_samples_split=2, random_state=1',
      mapeAccuracyPct: 59.04,
      mae: 0.7414,
      mse: 0.9559,
      rmse: 0.9777,
      rSquaredPct: 45.96,
      featureImportances: [
        { feature: 'views', label: 'Views', importance: 0.62 },
        { feature: 'day_to_trending', label: 'Days to Trending', importance: 0.25 },
        { feature: 'comment_count', label: 'Comment Count', importance: 0.13 },
      ],
    },
  ],
  sampleRecords: [
    {
      video_id: 'n1WpP7iowLc',
      trending_date: '2017-11-14',
      title: 'Eminem - Walk On Water (Audio) ft. Beyoncé',
      channel_title: 'EminemVEVO',
      category_id: 10,
      category_name: 'Music',
      publish_time: '2017-11-10',
      views: 17158579,
      likes: 787425,
      dislikes: 43420,
      comment_count: 125882,
      comments_disabled: false,
      ratings_disabled: false,
      video_error_or_removed: false,
      days_trending: 4,
      day_to_trending: 4,
      dislikes_ratio: 0.05226,
      title_length: 42,
      is_capital: false,
      description: "Eminem's new track Walk on Water ft. Beyoncé is available everywhere.",
    },
    {
      video_id: '0dBIkQ4Mz1M',
      trending_date: '2017-11-14',
      title: 'PLUSH - Bad Unboxing Fan Mail',
      channel_title: 'iDubbbzTV',
      category_id: 23,
      category_name: 'Comedy',
      publish_time: '2017-11-13',
      views: 1014651,
      likes: 127794,
      dislikes: 1688,
      comment_count: 13030,
      comments_disabled: false,
      ratings_disabled: false,
      video_error_or_removed: false,
      days_trending: 5,
      day_to_trending: 1,
      dislikes_ratio: 0.013037,
      title_length: 29,
      is_capital: true,
      description: 'Still got a lot of packages. Probably will last a couple episodes.',
    },
    {
      video_id: '5qpjK5DgCt4',
      trending_date: '2017-11-14',
      title: 'Racist Superman | Rudy Mancuso, King Bach & Lele Pons',
      channel_title: 'Rudy Mancuso',
      category_id: 23,
      category_name: 'Comedy',
      publish_time: '2017-11-12',
      views: 3191434,
      likes: 146035,
      dislikes: 5339,
      comment_count: 8181,
      comments_disabled: false,
      ratings_disabled: false,
      video_error_or_removed: false,
      days_trending: 4,
      day_to_trending: 2,
      dislikes_ratio: 0.03527,
      title_length: 53,
      is_capital: false,
      description: 'WATCH MY PREVIOUS VIDEO & SUBSCRIBE.',
    },
    {
      video_id: 'd380meD0W0M',
      trending_date: '2017-11-14',
      title: 'I Dare You: GOING BALD!?',
      channel_title: 'nigahiga',
      category_id: 24,
      category_name: 'Entertainment',
      publish_time: '2017-11-12',
      views: 2095828,
      likes: 132239,
      dislikes: 1989,
      comment_count: 17518,
      comments_disabled: false,
      ratings_disabled: false,
      video_error_or_removed: false,
      days_trending: 4,
      day_to_trending: 2,
      dislikes_ratio: 0.014818,
      title_length: 24,
      is_capital: true,
      description: "I know it's been a while since we did this show, so here it is.",
    },
    {
      video_id: '2Vv-BfVoq4g',
      trending_date: '2017-11-14',
      title: 'Ed Sheeran - Perfect (Official Music Video)',
      channel_title: 'Ed Sheeran',
      category_id: 10,
      category_name: 'Music',
      publish_time: '2017-11-09',
      views: 33523622,
      likes: 1634130,
      dislikes: 21082,
      comment_count: 85067,
      comments_disabled: false,
      ratings_disabled: false,
      video_error_or_removed: false,
      days_trending: 6,
      day_to_trending: 5,
      dislikes_ratio: 0.012737,
      title_length: 43,
      is_capital: false,
      description: 'Ed Sheeran - Perfect official music video.',
    },
    {
      video_id: 'bUjlYfYDoeA',
      trending_date: '2017-12-05',
      title: 'Deleted video',
      channel_title: 'CBCDrama',
      category_id: 24,
      category_name: 'Entertainment',
      publish_time: '2017-12-04',
      views: 84210,
      likes: 612,
      dislikes: 41,
      comment_count: 89,
      comments_disabled: false,
      ratings_disabled: false,
      video_error_or_removed: true,
      days_trending: 1,
      day_to_trending: 1,
      dislikes_ratio: 0.062787,
      title_length: 13,
      is_capital: false,
      description: '',
    },
    {
      video_id: '7qmSwj8Pwys',
      trending_date: '2018-01-15',
      title: 'Deleted video',
      channel_title: 'PewDiePie',
      category_id: 23,
      category_name: 'Comedy',
      publish_time: '2018-01-14',
      views: 492100,
      likes: 34210,
      dislikes: 610,
      comment_count: 3420,
      comments_disabled: false,
      ratings_disabled: false,
      video_error_or_removed: true,
      days_trending: 1,
      day_to_trending: 1,
      dislikes_ratio: 0.017519,
      title_length: 13,
      is_capital: false,
      description: '',
    },
  ],
};
