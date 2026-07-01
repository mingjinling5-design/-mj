const THEME_GARDEN_VERSION = "theme-garden-v1";

const THEMES = [
  {
    key: "tiny-joy",
    title: "今日小确幸花园",
    badge: "轻轻开心",
    prompt: "找找那些让人嘴角上扬的小事。",
    keywords: ["咖啡", "好喝", "开心", "甜", "可爱", "顺利"],
    moodLabels: ["轻快", "明亮"],
    palette: ["#fff4df", "#edf4e8", "#f8ebe6"]
  },
  {
    key: "soft-company",
    title: "温柔陪伴花园",
    badge: "被接住",
    prompt: "看看朋友、猫咪、谢谢和拥抱留下的柔软。",
    keywords: ["朋友", "谢谢", "温柔", "猫", "小猫", "拥抱"],
    moodLabels: ["柔软"],
    palette: ["#fff8ea", "#f8ebe6", "#edf4e8"]
  },
  {
    key: "quiet-weather",
    title: "安静天气花园",
    badge: "慢慢呼吸",
    prompt: "适合收集雨、风、散步和慢下来的瞬间。",
    keywords: ["雨", "风", "散步", "安静", "月", "慢"],
    moodLabels: ["安静"],
    palette: ["#eff7f4", "#e7edf7", "#fbf7ef"]
  },
  {
    key: "brave-sprout",
    title: "勇敢新芽花园",
    badge: "一点点亮",
    prompt: "把发现、旅行、音乐和新的开始放在一起看。",
    keywords: ["新", "发现", "旅行", "音乐", "亮", "惊喜"],
    moodLabels: ["明亮"],
    palette: ["#edf4e8", "#fff4df", "#e7edf7"]
  }
];

function pickTheme(today, themeKey) {
  if (themeKey) {
    const matched = THEMES.find((theme) => theme.key === themeKey);
    if (matched) return matched;
  }
  const value = (today || "").split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return THEMES[value % THEMES.length];
}

function getMoodLabel(bloom) {
  return bloom && bloom.plant && bloom.plant.traits && bloom.plant.traits.moodLabel
    ? bloom.plant.traits.moodLabel
    : "";
}

function getSearchText(bloom) {
  return `${bloom.note || ""} ${bloom.owner || ""} ${bloom.identity && bloom.identity.name ? bloom.identity.name : ""}`;
}

function matchesTheme(bloom, theme) {
  const moodLabel = getMoodLabel(bloom);
  if (theme.moodLabels.indexOf(moodLabel) >= 0) return true;
  const text = getSearchText(bloom);
  return theme.keywords.some((keyword) => text.indexOf(keyword) >= 0);
}

function buildThemeGarden(blooms, options) {
  const source = Array.isArray(blooms) ? blooms : [];
  const opts = options || {};
  const theme = pickTheme(opts.today, opts.themeKey);
  const matchedBlooms = source.filter((bloom) => matchesTheme(bloom, theme));
  const hasBlooms = source.length > 0;
  const hasMatches = matchedBlooms.length > 0;
  const tone = hasMatches ? "active" : hasBlooms ? "quiet" : "empty";
  const message = hasMatches
    ? `当前视图有 ${matchedBlooms.length} 朵小花落在这个主题里，可以从它们开始轻轻逛。`
    : hasBlooms
      ? "当前视图还没有命中今日主题的小花，换个心情筛选也许会遇到。"
      : "花园出现小花后，会自动看看有没有落在今日主题里的故事。";

  return {
    version: THEME_GARDEN_VERSION,
    themeKey: theme.key,
    tone,
    title: theme.title,
    badge: theme.badge,
    prompt: theme.prompt,
    message,
    palette: theme.palette.slice(),
    total: source.length,
    matchedCount: matchedBlooms.length,
    featuredBlooms: matchedBlooms.slice(0, 3).map((bloom) => ({
      key: bloom.id,
      owner: bloom.owner || "匿名花盆",
      name: bloom.identity && bloom.identity.name ? bloom.identity.name : "一朵小花",
      moodLabel: getMoodLabel(bloom) || "等待"
    })),
    chips: [
      { key: "theme", label: "主题", value: theme.badge, tone: "theme" },
      { key: "matched", label: "命中", value: `${matchedBlooms.length}/${source.length}`, tone: hasMatches ? "ok" : "empty" },
      { key: "keywords", label: "线索", value: theme.keywords.slice(0, 3).join(" / "), tone: "hint" },
      { key: "mode", label: "模式", value: "本地主题", tone: "local" }
    ]
  };
}

module.exports = {
  THEME_GARDEN_VERSION,
  buildThemeGarden
};
