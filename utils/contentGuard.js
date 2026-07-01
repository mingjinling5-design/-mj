const BLOCKED_WORDS = ["广告", "加微信", "返钱", "兼职", "辱骂"];
const COMMENT_MAX_LENGTH = 60;

function normalizeText(text) {
  return (text || "").replace(/\s+/g, " ").trim();
}

function hasBlockedWord(text) {
  return BLOCKED_WORDS.find((word) => text.indexOf(word) >= 0);
}

function validateEntryText(text) {
  const safeText = normalizeText(text);
  if (!safeText) {
    return { ok: false, message: "先写下一件小事。" };
  }
  if (safeText.length < 2) {
    return { ok: false, message: "再多写一点点，它才知道怎么发芽。" };
  }
  if (safeText.length > 120) {
    return { ok: false, message: "这次先收进 120 个字以内，花盆会更好消化。" };
  }
  const blocked = hasBlockedWord(safeText);
  if (blocked) {
    return { ok: false, message: `这句话里有不适合公开的小片段：${blocked}` };
  }
  return { ok: true, text: safeText };
}

function validateCommentText(text) {
  const safeText = normalizeText(text);
  if (!safeText) {
    return { ok: false, message: "先写一句评论。" };
  }
  if (safeText.length > COMMENT_MAX_LENGTH) {
    return { ok: false, message: "评论先控制在 60 个字以内。" };
  }
  const blocked = hasBlockedWord(safeText);
  if (blocked) {
    return { ok: false, message: "这句评论暂时不适合发出去。" };
  }
  return { ok: true, text: safeText };
}

module.exports = {
  COMMENT_MAX_LENGTH,
  normalizeText,
  validateCommentText,
  validateEntryText
};
