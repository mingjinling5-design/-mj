const MILESTONE_DEFS = [
  {
    key: "first-seed",
    code: "S1",
    title: "第一颗种子",
    description: "完成第一天记录，让空花盆冒出一点绿。",
    metric: "totalDays",
    target: 1,
    unit: "天",
    tone: "seed"
  },
  {
    key: "three-day-sprout",
    code: "3D",
    title: "三日新芽",
    description: "连续照看三天，小花会记住你的节奏。",
    metric: "streak",
    target: 3,
    unit: "天",
    tone: "sprout"
  },
  {
    key: "seven-day-garden",
    code: "7D",
    title: "一周花园",
    description: "累计七天有记录，生活土壤开始变厚。",
    metric: "totalDays",
    target: 7,
    unit: "天",
    tone: "garden"
  },
  {
    key: "mood-collector",
    code: "M3",
    title: "心情色盘",
    description: "收集三种心情颜色，植物会更有层次。",
    metric: "uniqueMoodCount",
    target: 3,
    unit: "种",
    tone: "mood"
  },
  {
    key: "shared-bloom",
    code: "PB",
    title: "公开小花",
    description: "把自己的小花放进公开花园一次。",
    metric: "publicCount",
    target: 1,
    unit: "次",
    tone: "share"
  },
  {
    key: "little-forest",
    code: "14",
    title: "小小森林",
    description: "累计十四天记录，小花会像一片小森林。",
    metric: "totalDays",
    target: 14,
    unit: "天",
    tone: "forest"
  }
];

function normalizeNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return 0;
  return number;
}

function getUniqueMoodCount(stats) {
  const counts = stats && stats.moodCounts ? stats.moodCounts : {};
  return Object.keys(counts).filter((label) => counts[label] > 0 && label !== "未知" && label !== "等待").length;
}

function buildMetrics(stats, options) {
  const source = stats || {};
  const opts = options || {};
  return {
    totalDays: normalizeNumber(source.totalDays),
    totalEntries: normalizeNumber(source.totalEntries),
    streak: normalizeNumber(source.streak),
    publicCount: normalizeNumber(opts.publicCount),
    uniqueMoodCount: getUniqueMoodCount(source)
  };
}

function buildMilestoneItem(definition, metrics) {
  const value = normalizeNumber(metrics[definition.metric]);
  const progress = Math.min(value, definition.target);
  const done = value >= definition.target;
  const remaining = Math.max(0, definition.target - value);
  const percent = definition.target ? Math.min(100, Math.round((progress / definition.target) * 100)) : 100;
  return Object.assign({}, definition, {
    done,
    percent,
    progress,
    progressText: `${progress}/${definition.target}${definition.unit}`,
    remaining,
    value
  });
}

function buildEncouragement(items, stats) {
  const next = items.find((item) => !item.done);
  if (!items.length || !next) return "基础徽章已经全部点亮，后面可以继续做稀有徽章和季节徽章。";
  if (!stats || !stats.totalEntries) return "先写下一件今天的小事，第一枚徽章会立刻亮起来。";
  return `再完成 ${next.remaining}${next.unit}，就能点亮「${next.title}」。`;
}

function buildMilestoneOverview(stats, options) {
  const metrics = buildMetrics(stats, options);
  const items = MILESTONE_DEFS.map((definition) => buildMilestoneItem(definition, metrics));
  const unlockedCount = items.filter((item) => item.done).length;
  const nextMilestone = items.find((item) => !item.done) || null;
  return {
    completionText: `${unlockedCount}/${items.length}`,
    encouragement: buildEncouragement(items, stats),
    items,
    metrics,
    nextMilestone,
    totalCount: items.length,
    unlockedCount
  };
}

module.exports = {
  MILESTONE_DEFS,
  buildMilestoneOverview
};
