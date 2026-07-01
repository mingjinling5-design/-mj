const GENE_INSIGHT_VERSION = "plant-gene-insight-v1";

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

function buildPlantGeneInsight(plant, entries) {
  const source = sortEntries(entries);
  const traits = plant && plant.traits ? plant.traits : {};
  const latest = source[source.length - 1];
  const moodLabel = traits.moodLabel || "等待";
  const leafLabel = LEAF_LABELS[traits.leafShape] || traits.leafShape || "叶片";
  const flowerLabel = FLOWER_LABELS[traits.flowerShape] || traits.flowerShape || "花苞";
  const colors = Array.isArray(traits.colors) ? traits.colors : [];

  if (!source.length) {
    return {
      version: GENE_INSIGHT_VERSION,
      hasEntries: false,
      title: "它还没有自己的基因故事",
      message: "第一条记录会决定最初的心情、叶形和颜色。现在看到的是等待发芽的默认小花。",
      chips: [
        { key: "mood", label: "心情", value: moodLabel },
        { key: "leaf", label: "叶形", value: leafLabel },
        { key: "flower", label: "花形", value: flowerLabel },
        { key: "rule", label: "规则", value: "本地" }
      ],
      notes: ["当前不调用 AI 接口，也不会上传记录内容。"]
    };
  }

  return {
    version: GENE_INSIGHT_VERSION,
    hasEntries: true,
    title: `最近的「${moodLabel}」正在影响它`,
    message: `最近一次记录是 ${latest.date}：${truncateText(latest.text, 32)}。小花会把最近几次记录的颜色混在一起，所以每次回看都会有一点个人痕迹。`,
    chips: [
      { key: "mood", label: "主心情", value: moodLabel },
      { key: "leaf", label: "叶形", value: leafLabel },
      { key: "flower", label: "花形", value: flowerLabel },
      { key: "palette", label: "颜色", value: `${colors.length || 0} 色` }
    ],
    notes: [
      "心情来自本地关键词和文本长度规则。",
      "颜色会参考最近几条记录，不代表真实情绪诊断。",
      "正式 AI 情绪分析接入前，需要重新确认隐私和失败降级策略。"
    ]
  };
}

module.exports = {
  GENE_INSIGHT_VERSION,
  buildPlantGeneInsight
};
