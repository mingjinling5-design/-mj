const TIMELINE_VERSION = "plant-timeline-v1";
const MAX_VISIBLE_ITEMS = 5;

const LEAF_LABELS = {
  round: "圆叶",
  long: "长叶",
  heart: "心形叶",
  thin: "细叶",
  fern: "羽状叶"
};

const FLOWER_LABELS = {
  petal: "花瓣",
  bell: "铃形花",
  cup: "杯形花",
  bud: "花苞",
  star: "星形花"
};

function sortEntries(entries) {
  return (Array.isArray(entries) ? entries : []).slice().sort((a, b) => a.date.localeCompare(b.date));
}

function truncateText(text, maxLength) {
  const value = (text || "").trim();
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength)}...`;
}

function uniqueDateCount(entries) {
  const seen = {};
  entries.forEach((entry) => {
    seen[entry.date] = true;
  });
  return Object.keys(seen).length;
}

function buildStageTitle(entry, stage, index) {
  const traits = entry.traits || {};
  if (index === 0) return "第一颗种子落进土里";
  if (stage >= 3 && traits.flowerShape && traits.flowerShape !== "bud") return `${traits.moodLabel || "新的心情"}开出一点花`;
  if (stage >= 2) return `${traits.moodLabel || "新的心情"}长成一片叶`;
  return `${traits.moodLabel || "新的心情"}浇了一次水`;
}

function buildTimelineItem(entry, index, ordered) {
  const traits = entry.traits || {};
  const stage = Math.min(5, Math.max(1, uniqueDateCount(ordered.slice(0, index + 1))));
  const colors = Array.isArray(traits.colors) && traits.colors.length ? traits.colors : ["#72845f", "#9caf75", "#d7b66b", "#c9877a"];
  return {
    key: entry.id || `${entry.date}-${index}`,
    date: entry.date,
    title: buildStageTitle(entry, stage, index),
    text: truncateText(entry.text, 36),
    moodLabel: traits.moodLabel || "等待",
    stage,
    stageText: `${stage}/5`,
    leafLabel: LEAF_LABELS[traits.leafShape] || traits.leafShape || "叶片",
    flowerLabel: FLOWER_LABELS[traits.flowerShape] || traits.flowerShape || "花苞",
    color: colors[0],
    accentColor: colors[3] || colors[0],
    isLatest: index === ordered.length - 1
  };
}

function buildPlantTimeline(entries) {
  const ordered = sortEntries(entries);
  if (!ordered.length) {
    return {
      version: TIMELINE_VERSION,
      hasEntries: false,
      total: 0,
      title: "成长时间线还在等第一滴水",
      message: "写下第一件小事后，这里会记录小花每一次长出新叶、新颜色和新心情。",
      items: [],
      featured: null
    };
  }

  const allItems = ordered.map((entry, index) => buildTimelineItem(entry, index, ordered));
  const visibleItems = allItems.slice(-MAX_VISIBLE_ITEMS).reverse();
  const featured = visibleItems[0];
  return {
    version: TIMELINE_VERSION,
    hasEntries: true,
    total: allItems.length,
    title: `${ordered.length} 次浇水留下了形状`,
    message: featured ? `最近一次是 ${featured.date} 的「${featured.moodLabel}」，它把小花推到 ${featured.stageText} 阶段。` : "",
    items: visibleItems,
    featured
  };
}

module.exports = {
  TIMELINE_VERSION,
  buildPlantTimeline
};
