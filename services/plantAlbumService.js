const ALBUM_VERSION = "album-v1";

const ALBUM_DEFS = [
  {
    key: "first-leaf",
    code: "L1",
    title: "第一片叶",
    description: "写下第一件小事后解锁，空花盆开始有自己的颜色。",
    metric: "totalDays",
    target: 1,
    unit: "天",
    tone: "seed"
  },
  {
    key: "joy-sample",
    code: "JY",
    title: "晴糖标本",
    description: "记录过轻快、开心或可爱的瞬间。",
    mood: "joy",
    target: 1,
    unit: "次",
    tone: "joy"
  },
  {
    key: "calm-sample",
    code: "CL",
    title: "晚风标本",
    description: "记录过安静、散步或慢下来的时刻。",
    mood: "calm",
    target: 1,
    unit: "次",
    tone: "calm"
  },
  {
    key: "tender-sample",
    code: "TD",
    title: "抱花标本",
    description: "记录过温柔、朋友、小猫或被照顾的时刻。",
    mood: "tender",
    target: 1,
    unit: "次",
    tone: "tender"
  },
  {
    key: "spark-sample",
    code: "SP",
    title: "星跳标本",
    description: "记录过惊喜、新发现或很亮的瞬间。",
    mood: "spark",
    target: 1,
    unit: "次",
    tone: "spark"
  },
  {
    key: "tired-sample",
    code: "TR",
    title: "慢慢标本",
    description: "记录过疲惫、低落，但仍然被好好接住的日子。",
    mood: "tired",
    target: 1,
    unit: "次",
    tone: "tired"
  },
  {
    key: "bud-stage",
    code: "B3",
    title: "花苞形态",
    description: "小花长到第 3 阶段后解锁花苞观察。",
    metric: "stage",
    target: 3,
    unit: "阶",
    tone: "bud"
  },
  {
    key: "mood-spectrum",
    code: "M3",
    title: "三色情绪谱",
    description: "收集 3 种不同情绪后，图鉴会出现更丰富的叶色。",
    metric: "uniqueMoodCount",
    target: 3,
    unit: "种",
    tone: "mood"
  },
  {
    key: "public-bloom",
    code: "PB",
    title: "公开花影",
    description: "把自己的小花放进公开花园一次后解锁。",
    metric: "publicCount",
    target: 1,
    unit: "次",
    tone: "share"
  },
  {
    key: "mature-plant",
    code: "F5",
    title: "完整植株",
    description: "小花长到第 5 阶段后解锁完整形态收藏。",
    metric: "stage",
    target: 5,
    unit: "阶",
    tone: "forest"
  }
];

function normalizeNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return 0;
  return number;
}

function countMoods(entries) {
  return (Array.isArray(entries) ? entries : []).reduce((counts, entry) => {
    const mood = entry && entry.traits && entry.traits.mood;
    if (mood && mood !== "empty") counts[mood] = (counts[mood] || 0) + 1;
    return counts;
  }, {});
}

function countUniqueMoods(moodCounts) {
  return Object.keys(moodCounts || {}).filter((key) => moodCounts[key] > 0).length;
}

function buildMetrics(entries, stats, options) {
  const sourceStats = stats || {};
  const opts = options || {};
  const moodCounts = countMoods(entries);
  return {
    moodCounts,
    publicCount: normalizeNumber(opts.publicCount),
    stage: normalizeNumber(sourceStats.plant && sourceStats.plant.stage),
    totalDays: normalizeNumber(sourceStats.totalDays),
    totalEntries: normalizeNumber(sourceStats.totalEntries),
    uniqueMoodCount: countUniqueMoods(moodCounts)
  };
}

function getMetricValue(definition, metrics) {
  if (definition.mood) return normalizeNumber(metrics.moodCounts[definition.mood]);
  return normalizeNumber(metrics[definition.metric]);
}

function buildAlbumItem(definition, metrics) {
  const value = getMetricValue(definition, metrics);
  const progress = Math.min(value, definition.target);
  const done = value >= definition.target;
  const percent = definition.target ? Math.min(100, Math.round((progress / definition.target) * 100)) : 100;
  return Object.assign({}, definition, {
    done,
    percent,
    progress,
    progressText: `${progress}/${definition.target}${definition.unit}`,
    value
  });
}

function buildSummary(items, metrics) {
  if (!metrics.totalEntries) return "图鉴还在等第一片叶子。写下一件今天的小事，就会亮起第一枚标本。";
  const unlockedCount = items.filter((item) => item.done).length;
  if (unlockedCount === items.length) return "当前图鉴已经全部点亮，后续可以继续扩展季节、天气和稀有形态。";
  if (metrics.uniqueMoodCount >= 3) return "你的小花已经收集到多种情绪颜色，图鉴正在变得像一本生活标本册。";
  return "继续记录不同心情的小事，图鉴会慢慢长出新的叶形、花苞和收藏形态。";
}

function pickFeaturedItem(items) {
  const unlocked = items.filter((item) => item.done);
  if (!unlocked.length) return null;
  return unlocked[unlocked.length - 1];
}

function buildPlantAlbum(entries, stats, options) {
  const metrics = buildMetrics(entries, stats, options);
  const items = ALBUM_DEFS.map((definition) => buildAlbumItem(definition, metrics));
  const unlockedCount = items.filter((item) => item.done).length;
  const nextItem = items.find((item) => !item.done) || null;
  return {
    version: ALBUM_VERSION,
    completionText: `${unlockedCount}/${items.length}`,
    featuredItem: pickFeaturedItem(items),
    items,
    metrics,
    nextItem,
    summaryText: buildSummary(items, metrics),
    totalCount: items.length,
    unlockedCount
  };
}

module.exports = {
  ALBUM_DEFS,
  ALBUM_VERSION,
  buildPlantAlbum
};
