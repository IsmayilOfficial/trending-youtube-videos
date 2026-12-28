import { CATEGORY_MAP, NOTEBOOK_BASELINE_DATA, VideoSampleRecord } from './youtubeAnalysisData';

const CHANNEL_POOL: Array<{ channel: string; categoryId: number; avgViews: number }> = [
  { channel: 'SET India', categoryId: 24, avgViews: 640000 },
  { channel: 'MSNBC', categoryId: 25, avgViews: 380000 },
  { channel: 'FBE', categoryId: 24, avgViews: 920000 },
  { channel: 'The Young Turks', categoryId: 25, avgViews: 260000 },
  { channel: 'REACT', categoryId: 24, avgViews: 780000 },
  { channel: 'CNN', categoryId: 25, avgViews: 410000 },
  { channel: 'VikatanTV', categoryId: 24, avgViews: 490000 },
  { channel: 'The Late Show with Stephen Colbert', categoryId: 24, avgViews: 1350000 },
  { channel: 'RadaanMedia', categoryId: 24, avgViews: 310000 },
  { channel: 'ARY Digital', categoryId: 24, avgViews: 520000 },
  { channel: 'Philip DeFranco', categoryId: 25, avgViews: 1120000 },
  { channel: 'MLG Highlights', categoryId: 17, avgViews: 430000 },
  { channel: 'Comment Awards', categoryId: 23, avgViews: 610000 },
  { channel: 'BuzzFeedVideo', categoryId: 22, avgViews: 1240000 },
  { channel: 'Good Mythical Morning', categoryId: 24, avgViews: 1080000 },
  { channel: 'CollegeHumor', categoryId: 23, avgViews: 870000 },
  { channel: 'TheEllenShow', categoryId: 24, avgViews: 1450000 },
  { channel: 'Breakfast Club Power 105.1 FM', categoryId: 24, avgViews: 590000 },
  { channel: 'The View', categoryId: 25, avgViews: 340000 },
  { channel: 'Late Night with Seth Meyers', categoryId: 23, avgViews: 790000 },
  { channel: 'EminemVEVO', categoryId: 10, avgViews: 16500000 },
  { channel: 'Ed Sheeran', categoryId: 10, avgViews: 24000000 },
  { channel: 'Marques Brownlee', categoryId: 28, avgViews: 2300000 },
  { channel: 'Linus Tech Tips', categoryId: 28, avgViews: 1420000 },
  { channel: 'Kurzgesagt – In a Nutshell', categoryId: 27, avgViews: 3100000 },
  { channel: 'Tasty', categoryId: 26, avgViews: 960000 },
  { channel: 'Markiplier', categoryId: 20, avgViews: 1950000 },
  { channel: 'jacksepticeye', categoryId: 20, avgViews: 1680000 },
  { channel: 'Dude Perfect', categoryId: 17, avgViews: 9800000 },
  { channel: 'Sportsnet', categoryId: 17, avgViews: 390000 },
  { channel: 'Brave Wilderness', categoryId: 15, avgViews: 2750000 },
  { channel: 'CaseyNeistat', categoryId: 22, avgViews: 2150000 },
  { channel: 'Vox', categoryId: 25, avgViews: 1580000 },
  { channel: 'Veritasium', categoryId: 27, avgViews: 1920000 },
  { channel: 'CinemaSins', categoryId: 1, avgViews: 1340000 },
  { channel: 'Doug DeMuro', categoryId: 2, avgViews: 1120000 },
  { channel: 'Kara and Nate', categoryId: 19, avgViews: 410000 },
  { channel: 'Warner Bros. Pictures', categoryId: 1, avgViews: 7800000 },
];

const TITLE_TEMPLATES: Record<number, string[]> = {
  24: [
    'Teens React To Viral 2018 Memes',
    'Behind The Scenes Studio Challenge EXTREME Edition',
    'Celebrity Surprise Guest Interview Highlights',
    'Full Episode Recap and Fan Reactions',
    'Testing Weird Viral Gadgets Under $20',
  ],
  25: [
    'Breaking Analysis: Parliamentary Debate Highlights',
    'Morning Economic Briefing and Policy Update',
    'LIVE Panel: Key Developments This Week',
    'Inside The Investigation: What Changed Today',
    'Weekly News Roundup and Commentary',
  ],
  22: [
    'A Day In My Life Moving To Toronto',
    'HONEST Q&A About Leaving My Job',
    '24 Hours Exploring Winter Food Markets',
    'What Nobody Tells You About Starting Over',
    'Behind The Camera: How We Filmed This',
  ],
  23: [
    'If Every Meeting Was Completely Honest',
    'Standup Bit: Trying To Rent An Apartment',
    'BAD Unboxing Fan Mail Returns',
    'Sketch Comedy: The Group Chat In Real Life',
    'Late Night Monologue Best Moments',
  ],
  10: [
    'Official Music Video (HD)',
    'Acoustic Live Session From Toronto',
    'NEW Single Audio Release ft. Guest Vocalist',
    'Behind The Album Studio Documentary',
    'World Tour Live Performance Highlight',
  ],
  17: [
    'NHL Overtime Highlights & Postgame Breakdown',
    'Trick Shots Battle 2018 EDITION',
    'Top 10 Plays Of The Week',
    'Championship Finals Condensed Replay',
    'Raptors vs Celtics Full Game Recap',
  ],
  1: [
    'Official Teaser Trailer #1 (2018)',
    'Everything Wrong With The Sequel In 15 Minutes',
    'Animated Short Film: Midnight Express',
    'VFX Breakdown: How That Scene Was Built',
  ],
  26: [
    '5 Quick Weeknight Meals Under 15 Minutes',
    'DIY Desk Setup Makeover On A Budget',
    'Step-By-Step Sourdough Starter Guide',
    'Minimalist Packing List For 14 Days',
  ],
  20: [
    'Surviving Night 100 In Hardcore Mode',
    'NEW Update Secrets & Easter Eggs Found',
    'Pro Tournament Finals Highlight Reel',
    'Speedrun World Record Attempt',
  ],
  28: [
    'Smartphone Camera Blind Test Comparison',
    'Building A Silent Liquid-Cooled Workstation',
    'How Solid-State Batteries Actually Work',
    'Review: Flagship Laptop After 30 Days',
  ],
  27: [
    'Why Time Feels Faster As You Get Older',
    'The Paradox That Breaks Simple Probability',
    'How Bridges Survive Extreme Wind Loads',
    'Visualizing Orbital Mechanics In 10 Minutes',
  ],
  19: [
    '48 Hours In Vancouver On A Train Pass',
    'Crossing The Canadian Rockies By Rail',
    'Street Food Tour Through Montreal',
  ],
  15: [
    'Rescuing An Injured Hawk In Northern Ontario',
    'Golden Retriever Meets Snow For The First Time',
    'Up Close With Giant Pacific Tidepool Creatures',
  ],
  2: [
    'Here Is Why This Classic Wagon Costs $90,000',
    'Winter Range Test: Electric SUV At -20C',
    'Restoring A Barn-Find 1989 Coupe',
  ],
};

// Deterministic PRNG (Mulberry32) so bundled 500-video dataset is reproducible across reloads
function createRng(seed: number) {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeVideoId(rng: () => number, idx: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
  let id = '';
  for (let i = 0; i < 8; i++) {
    id += chars[Math.floor(rng() * chars.length)];
  }
  return `${id}${String(idx).padStart(3, '0')}`;
}

function generateCurated500Videos(): VideoSampleRecord[] {
  const baseline = NOTEBOOK_BASELINE_DATA.sampleRecords.filter((r) => !r.video_error_or_removed);
  const rng = createRng(20180614);
  const records: VideoSampleRecord[] = [...baseline];

  const startMs = Date.UTC(2017, 10, 14);
  const spanDays = 205;

  while (records.length < 500) {
    const idx = records.length;
    const ch = CHANNEL_POOL[Math.floor(rng() * CHANNEL_POOL.length)];
    const titles = TITLE_TEMPLATES[ch.categoryId] ?? TITLE_TEMPLATES[24];
    const baseTitle = titles[Math.floor(rng() * titles.length)];
    const suffix = idx % 5 === 0 ? ` — Part ${Math.floor(rng() * 4) + 1}` : '';
    const title = `${baseTitle}${suffix}`.slice(0, 100);
    const isCapital = title
      .split(/\s+/)
      .some((w) => w.length > 0 && w === w.toUpperCase() && /[A-Z]/.test(w));

    // Sample days_trending between 1 and 8 matching empirical skew (mean ~2.3, 95% <= 5)
    const u = rng();
    let daysTrending = 1;
    if (u > 0.992) daysTrending = 8;
    else if (u > 0.978) daysTrending = 7;
    else if (u > 0.95) daysTrending = 6;
    else if (u > 0.89) daysTrending = 5;
    else if (u > 0.77) daysTrending = 4;
    else if (u > 0.56) daysTrending = 3;
    else if (u > 0.3) daysTrending = 2;

    // Views calibrated to daysTrending + channel scale + log-normal spread
    const targetDayMeanViews = [
      320000,
      680000,
      1150000,
      2050000,
      3700000,
      8200000,
      14900000,
      36000000,
    ][daysTrending - 1];
    const noise = Math.exp((rng() - 0.5) * 1.15);
    const channelBlend = targetDayMeanViews * 0.65 + ch.avgViews * 0.35;
    const views = Math.max(4200, Math.round(channelBlend * noise));

    // day_to_trending: median 1d, 95% <= 4d, rare older resurfaces
    const dttRoll = rng();
    let dayToTrending = 1;
    if (dttRoll > 0.985) dayToTrending = Math.floor(15 + rng() * 180);
    else if (dttRoll > 0.93) dayToTrending = Math.floor(5 + rng() * 5);
    else if (dttRoll > 0.84) dayToTrending = 4;
    else if (dttRoll > 0.71) dayToTrending = 3;
    else if (dttRoll > 0.48) dayToTrending = 2;
    else if (dttRoll < 0.06) dayToTrending = 0;

    // Higher day_to_trending slightly pulls down persistence in borderline cases
    if (dayToTrending >= 5 && daysTrending > 2 && rng() > 0.45) {
      daysTrending = Math.max(1, daysTrending - 1);
    }

    // Category tendencies matching correlation.ipynb (Music +, Entertainment/News/Sports -)
    if (ch.categoryId === 10 && daysTrending < 8 && rng() > 0.62) {
      daysTrending = Math.min(8, daysTrending + 1);
    } else if (
      (ch.categoryId === 24 || ch.categoryId === 25 || ch.categoryId === 17) &&
      daysTrending > 1 &&
      rng() > 0.72
    ) {
      daysTrending = Math.max(1, daysTrending - 1);
    }

    const ratingsDisabled = rng() < 0.008;
    const commentsDisabled = rng() < 0.015;

    const likeRate = (0.018 + rng() * 0.052) * (ch.categoryId === 10 ? 1.35 : 1);
    const likes = ratingsDisabled ? 0 : Math.round(views * likeRate);
    const dislikeShare = 0.012 + rng() * 0.065 + (ch.categoryId === 25 ? 0.04 : 0);
    const dislikes = ratingsDisabled ? 0 : Math.round(likes * dislikeShare);
    const commentRate = 0.002 + rng() * 0.007 + (daysTrending >= 4 ? 0.0025 : 0);
    const commentCount = commentsDisabled ? 0 : Math.round(views * commentRate);

    const tOffset = Math.floor(rng() * spanDays);
    const tDate = new Date(startMs + tOffset * 86400000);
    const pDate = new Date(tDate.getTime() - dayToTrending * 86400000);

    records.push({
      video_id: makeVideoId(rng, idx),
      trending_date: tDate.toISOString().slice(0, 10),
      title,
      channel_title: ch.channel,
      category_id: ch.categoryId,
      category_name: CATEGORY_MAP[ch.categoryId] ?? 'Entertainment',
      publish_time: pDate.toISOString().slice(0, 10),
      views,
      likes,
      dislikes,
      comment_count: commentCount,
      comments_disabled: commentsDisabled,
      ratings_disabled: ratingsDisabled,
      video_error_or_removed: false,
      days_trending: daysTrending,
      day_to_trending: dayToTrending,
      dislikes_ratio: likes + dislikes > 0 ? Number((dislikes / (likes + dislikes)).toFixed(6)) : 0,
      title_length: title.length,
      is_capital: isCapital,
      description: `${ch.channel} trending entry in ${CATEGORY_MAP[ch.categoryId] ?? 'Canada'}.`,
    });
  }

  return records;
}

export const SAMPLE_VIDEOS_500: VideoSampleRecord[] = generateCurated500Videos();
