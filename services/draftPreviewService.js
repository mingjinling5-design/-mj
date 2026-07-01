const plantTools = require("../utils/plant");
const contentGuard = require("../utils/contentGuard");

const DRAFT_PREVIEW_VERSION = "draft-preview-v1";

function buildValidPreview(text, normalizedText) {
  const traits = plantTools.analyzeText(normalizedText);
  const length = normalizedText.length;
  const title = `可能长出「${traits.moodLabel}」的小芽`;
  const message = length >= 36
    ? "这段文字比较舒展，可能会长出更安静、细密的叶子。"
    : "保存后，小花会把这段心情变成新的叶形和颜色。";
  return {
    version: DRAFT_PREVIEW_VERSION,
    state: "ready",
    canSave: true,
    title,
    message,
    moodLabel: traits.moodLabel,
    leafShape: traits.leafShape,
    flowerShape: traits.flowerShape,
    colors: traits.colors,
    length,
    helperText: "这是本地规则预览，保存后才会正式写进记录。"
  };
}

function buildDraftPreview(text) {
  const normalizedText = contentGuard.normalizeText(text);
  if (!normalizedText) {
    return {
      version: DRAFT_PREVIEW_VERSION,
      state: "empty",
      canSave: false,
      title: "等一句小事发芽",
      message: "写下今天的一点点，花盆会先猜出它的心情颜色。",
      moodLabel: "等待",
      leafShape: "round",
      flowerShape: "bud",
      colors: ["#72845f", "#9caf75", "#d7b66b", "#c9877a"],
      length: 0,
      helperText: "输入时会自动保存本机草稿。"
    };
  }
  const validation = contentGuard.validateEntryText(normalizedText);
  if (!validation.ok) {
    return {
      version: DRAFT_PREVIEW_VERSION,
      state: "needsMore",
      canSave: false,
      title: normalizedText.length > 120 ? "这片土壤有点满" : "再给小芽一点信息",
      message: validation.message,
      moodLabel: "等待",
      leafShape: "round",
      flowerShape: "bud",
      colors: ["#72845f", "#9caf75", "#d7b66b", "#c9877a"],
      length: normalizedText.length,
      helperText: "调整后就能生成正式小花。"
    };
  }
  return buildValidPreview(text, validation.text);
}

module.exports = {
  DRAFT_PREVIEW_VERSION,
  buildDraftPreview
};
