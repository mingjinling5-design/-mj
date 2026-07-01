const AMBIENT_SCENE_VERSION = "ambient-scene-v1";

const SEASONS = {
  spring: {
    label: "春日",
    badge: "新芽风",
    emptyTitle: "花盆在等第一阵风",
    title: "今天有一点新芽气",
    palette: ["#edf4e8", "#fff8ea", "#dbeee7"]
  },
  summer: {
    label: "夏日",
    badge: "晴叶光",
    emptyTitle: "空盆晒着很轻的光",
    title: "今天的小花在晒太阳",
    palette: ["#eff7f4", "#fff4df", "#dbeee7"]
  },
  autumn: {
    label: "秋日",
    badge: "土壤香",
    emptyTitle: "土壤里留着安静的位置",
    title: "今天适合收起一片小叶",
    palette: ["#fff4df", "#f6f1e8", "#e9f3df"]
  },
  winter: {
    label: "冬日",
    badge: "暖盆灯",
    emptyTitle: "小盆旁边亮着一盏灯",
    title: "今天把小事放进暖土里",
    palette: ["#f6f1e8", "#fff8ea", "#e7edf7"]
  }
};

function getMonth(dateString) {
  const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(dateString || "");
  if (!match) return new Date().getMonth() + 1;
  return Number(match[2]);
}

function getSeason(dateString) {
  const month = getMonth(dateString);
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

function getToneCopy(careSummary, seasonConfig, totalEntries) {
  const care = careSummary || {};
  if (care.tone === "wilted") {
    return {
      tone: "wilted",
      title: "今天的风有点干",
      message: "小花不是坏掉了，只是太久没听见你的生活声。补写一件小事，它会慢慢亮回来。",
      careLabel: "待恢复"
    };
  }
  if (care.tone === "warning") {
    return {
      tone: "warning",
      title: "云边提醒你来一滴水",
      message: "不用写完整日记，一句话、一口咖啡、一点路上的光，都够让小花稳住。",
      careLabel: "快缺水"
    };
  }
  if (care.tone === "hydrated") {
    return {
      tone: "hydrated",
      title: totalEntries >= 3 ? seasonConfig.title : "今天已经有颜色了",
      message: "今天已经照看过，小花会把这份记录藏进叶脉里。想补一句也可以。",
      careLabel: "已浇水"
    };
  }
  if (care.tone === "empty") {
    return {
      tone: "empty",
      title: seasonConfig.emptyTitle,
      message: "第一条记录可以很小，小到只是一口好喝的东西，或路上看到的一点可爱。",
      careLabel: "空花盆"
    };
  }
  return {
    tone: "calm",
    title: seasonConfig.title,
    message: "今天的小事会变成这株植物的天气，慢慢写就好。",
    careLabel: "待记录"
  };
}

function buildAmbientScene(options) {
  const opts = options || {};
  const entries = Array.isArray(opts.entries) ? opts.entries : [];
  const date = opts.today || opts.date || "";
  const season = getSeason(date);
  const seasonConfig = SEASONS[season];
  const toneCopy = getToneCopy(opts.careSummary, seasonConfig, entries.length);
  const latestEntry = entries.length ? entries[entries.length - 1] : null;
  const latestLabel = latestEntry ? latestEntry.date : "还没有";

  return {
    version: AMBIENT_SCENE_VERSION,
    season,
    seasonLabel: seasonConfig.label,
    tone: toneCopy.tone,
    badge: seasonConfig.badge,
    title: toneCopy.title,
    message: toneCopy.message,
    palette: seasonConfig.palette.slice(),
    chips: [
      { key: "season", label: "季节", value: seasonConfig.label },
      { key: "care", label: "状态", value: toneCopy.careLabel },
      { key: "count", label: "记录", value: `${entries.length} 天` },
      { key: "latest", label: "最近", value: latestLabel }
    ]
  };
}

module.exports = {
  AMBIENT_SCENE_VERSION,
  buildAmbientScene,
  getSeason
};
