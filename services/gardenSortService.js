const GARDEN_SORT_VERSION = "garden-sort-v1";

const SORT_COPY = {
  recent: {
    label: "最新",
    summaryText: "最新优先",
    note: "按最近更新的小花往前放，方便先看新出现的记录。"
  },
  popular: {
    label: "互动多",
    summaryText: "互动多优先",
    note: "按本地点赞和评论把更有互动的小花往前放，只是浏览辅助，不做排行榜。"
  }
};

function normalizeSortMode(sortMode) {
  return SORT_COPY[sortMode] ? sortMode : "recent";
}

function buildGardenSortGuide(sortMode) {
  const mode = normalizeSortMode(sortMode);
  const copy = SORT_COPY[mode];
  return {
    version: GARDEN_SORT_VERSION,
    mode,
    label: copy.label,
    summaryText: copy.summaryText,
    note: copy.note,
    options: [
      {
        mode: "recent",
        label: SORT_COPY.recent.label
      },
      {
        mode: "popular",
        label: SORT_COPY.popular.label
      }
    ]
  };
}

module.exports = {
  GARDEN_SORT_VERSION,
  buildGardenSortGuide
};
