const GROWTH_MOMENT_VERSION = "growth-moment-v1";

const SHAPE_LABELS = {
  round: "圆圆叶",
  long: "长叶",
  heart: "心形叶",
  thin: "细叶",
  fern: "羽状叶",
  bud: "小花苞",
  bell: "铃铛花",
  cup: "杯形花",
  petal: "花瓣",
  star: "星星花"
};

const STAGE_LABELS = ["空盆", "冒芽", "小枝", "花苞", "开花", "盛放"];

function getShapeLabel(key) {
  return SHAPE_LABELS[key] || key || "等待";
}

function getStageLabel(stage) {
  return STAGE_LABELS[Math.max(0, Math.min(STAGE_LABELS.length - 1, Number(stage) || 0))];
}

function trimText(text) {
  const value = String(text || "").replace(/\s+/g, " ").trim();
  return value.length > 18 ? `${value.slice(0, 18)}...` : value;
}

function buildGrowthMoment(entry, plant, context) {
  const opts = context || {};
  if (!entry) {
    return {
      version: GROWTH_MOMENT_VERSION,
      state: "empty",
      tone: "empty",
      title: "还在等第一滴水",
      message: "写下一件小事后，这里会告诉你它让小花长出了什么细节。",
      badge: "等待",
      chips: [
        { key: "stage", label: "阶段", value: "空盆", tone: "empty" },
        { key: "mood", label: "心情", value: "等待", tone: "empty" },
        { key: "change", label: "变化", value: "待生长", tone: "empty" }
      ],
      colors: [],
      note: "成长瞬间只解释本地植物规则，不调用 AI，也不写入新的存储。"
    };
  }

  const traits = entry.traits || {};
  const safePlant = plant || {};
  const state = opts.wasWilted ? "recovered" : opts.isUpdate ? "updated" : opts.isBackfill ? "backfill" : "ready";
  const tone = opts.wasWilted ? "recovered" : traits.mood || "ready";
  const plantStage = getStageLabel(safePlant.stage);
  const moodLabel = traits.moodLabel || "等待";
  const leafLabel = getShapeLabel(traits.leafShape);
  const flowerLabel = getShapeLabel(traits.flowerShape);
  const badge = opts.wasWilted ? "重新舒展" : opts.isUpdate ? "已更新" : opts.isBackfill ? "补写生长" : "刚刚长出";
  const title = opts.wasWilted
    ? "这次记录把小花接回来了"
    : opts.isUpdate
      ? "这天的小花细节更新了"
      : opts.isBackfill
        ? "这天的小事也长进了花盆"
        : "这句话变成了一点新生长";
  const message = opts.wasWilted
    ? `它从「${trimText(entry.text)}」里恢复了一点力气，${moodLabel}的颜色又回到了枝叶上。`
    : `它把「${trimText(entry.text)}」收进土里，长成了${moodLabel}的${leafLabel}。`;

  return {
    version: GROWTH_MOMENT_VERSION,
    state,
    tone,
    title,
    message,
    badge,
    chips: [
      { key: "stage", label: "阶段", value: plantStage, tone: safePlant.stage >= 3 ? "bloom" : "grow" },
      { key: "mood", label: "心情", value: moodLabel, tone: "mood" },
      { key: "shape", label: "细节", value: `${leafLabel} · ${flowerLabel}`, tone: "shape" }
    ],
    colors: (traits.colors || []).slice(0, 4),
    note: "基于当前本地植物算法生成，用来解释本次记录的可见变化，不代表真实情绪诊断。"
  };
}

module.exports = {
  GROWTH_MOMENT_VERSION,
  buildGrowthMoment
};
