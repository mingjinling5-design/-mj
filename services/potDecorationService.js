const POT_DECORATION_VERSION = "pot-decoration-v1";

function clampPercent(value, target) {
  if (!target) return 0;
  return Math.max(0, Math.min(100, Math.round((value / target) * 100)));
}

function buildDecorationItems(stats, publicCount) {
  const totalEntries = Number(stats.totalEntries) || 0;
  const totalDays = Number(stats.totalDays) || 0;
  const streak = Number(stats.streak) || 0;
  const shared = Number(publicCount) || 0;
  return [
    {
      key: "seed",
      glyph: "芽",
      title: "第一滴水",
      description: "写下第一件小事后，花盆会挂上一枚新芽名牌。",
      done: totalEntries >= 1,
      progressText: `${Math.min(totalEntries, 1)}/1`,
      percent: clampPercent(totalEntries, 1),
      tone: "leaf"
    },
    {
      key: "streak",
      glyph: "3",
      title: "三日缎带",
      description: "连续照看三天，会给花盆系上一条很轻的缎带。",
      done: streak >= 3,
      progressText: `${Math.min(streak, 3)}/3`,
      percent: clampPercent(streak, 3),
      tone: "soil"
    },
    {
      key: "collector",
      glyph: "5",
      title: "五片小石子",
      description: "记录五件小事后，土壤旁会多一枚收藏小石子。",
      done: totalEntries >= 5,
      progressText: `${Math.min(totalEntries, 5)}/5`,
      percent: clampPercent(totalEntries, 5),
      tone: "calm"
    },
    {
      key: "public",
      glyph: "开",
      title: "花园小章",
      description: "主动公开一次小花后，花盆会留下一个花园小章。",
      done: shared >= 1,
      progressText: `${Math.min(shared, 1)}/1`,
      percent: clampPercent(shared, 1),
      tone: "spark"
    }
  ];
}

function buildPotDecoration(stats, options) {
  const sourceStats = stats || {};
  const opts = options || {};
  const items = buildDecorationItems(sourceStats, opts.publicCount);
  const visibleItems = items.filter((item) => item.done);
  const nextItem = items.find((item) => !item.done) || null;
  const unlockedCount = visibleItems.length;
  const title = unlockedCount ? `花盆装饰 ${unlockedCount}/${items.length}` : "花盆还在等第一枚装饰";
  const message = unlockedCount
    ? "这些小印记只来自你的本机记录和主动公开状态，不会改变植物基因。"
    : "写下第一件小事后，花盆会出现第一枚新芽名牌。";

  return {
    version: POT_DECORATION_VERSION,
    title,
    message,
    totalCount: items.length,
    unlockedCount,
    completionText: `${unlockedCount}/${items.length}`,
    visibleItems,
    nextItem,
    items
  };
}

module.exports = {
  POT_DECORATION_VERSION,
  buildPotDecoration
};
