const contentSafetyService = require("./contentSafetyService");
const plantIdentityService = require("./plantIdentityService");
const settingsService = require("./settingsService");
const plantTools = require("../utils/plant");

const PREVIEW_VERSION = "public-preview-v1";
const MAX_NOTE_PREVIEW_LENGTH = 42;

function sortEntries(entries) {
  return (Array.isArray(entries) ? entries : []).slice().sort((a, b) => a.date.localeCompare(b.date));
}

function trimNote(text) {
  const value = String(text || "").replace(/\s+/g, " ").trim();
  if (value.length <= MAX_NOTE_PREVIEW_LENGTH) return value;
  return `${value.slice(0, MAX_NOTE_PREVIEW_LENGTH)}...`;
}

function buildMoodCounts(entries) {
  return entries.reduce((counts, entry) => {
    const label = entry.traits && entry.traits.moodLabel ? entry.traits.moodLabel : "未知";
    counts[label] = (counts[label] || 0) + 1;
    return counts;
  }, {});
}

function buildIdentity(entries, plant) {
  const dates = entries.map((entry) => entry.date).filter((date, index, list) => list.indexOf(date) === index);
  return plantIdentityService.buildPlantIdentity(plant, {
    moodCounts: buildMoodCounts(entries),
    plant,
    totalDays: dates.length,
    totalEntries: entries.length
  });
}

function buildEmptyPreview(settings) {
  const isPublicDefault = settings && settings.privacyDefault === "public";
  const displayName = settingsService.getDisplayName(settings);
  return {
    version: PREVIEW_VERSION,
    canPublish: false,
    state: "empty",
    tone: "empty",
    displayName,
    identityName: "等风小盆",
    isPublicDefault,
    modalContent: "先写下一件小事，小花长出来后才能公开展示。",
    notePreview: "",
    reviewLabel: "等待记录",
    reviewMessage: "当前没有可公开的小花。",
    title: "还不能公开展示",
    visibleFields: [],
    warningText: "记录默认留在本机，公开展示需要你主动点击。"
  };
}

function buildPublicPreview(entries, settings) {
  const ordered = sortEntries(entries);
  if (!ordered.length) return buildEmptyPreview(settings || {});

  const latest = ordered[ordered.length - 1];
  const plant = plantTools.buildPlant(ordered, plantTools.todayString());
  const identity = buildIdentity(ordered, plant);
  const review = contentSafetyService.reviewPublicNote(latest.text);
  const isPublicDefault = settings && settings.privacyDefault === "public";
  const displayName = settingsService.getDisplayName(settings);
  const notePreview = trimNote(review.ok ? review.text : latest.text);
  const canPublish = review.ok && plant.stage > 0;
  const state = canPublish ? "ready" : "blocked";
  const visibleFields = [
    { key: "displayName", label: "展示名", value: displayName },
    { key: "identity", label: "小花身份", value: identity.name },
    { key: "date", label: "记录日期", value: latest.date },
    { key: "mood", label: "心情颜色", value: latest.traits && latest.traits.moodLabel ? latest.traits.moodLabel : "等待" },
    { key: "note", label: "文字摘要", value: notePreview || "暂无摘要" }
  ];
  const confirmMode = isPublicDefault ? "默认公开已开启，点击后会直接发布。" : "默认私密已开启，发布前会再次确认。";

  return {
    version: PREVIEW_VERSION,
    canPublish,
    state,
    tone: review.ok ? "ready" : "blocked",
    confirmMode,
    displayName,
    identityCode: identity.code,
    identityName: identity.name,
    isPublicDefault,
    modalContent: `${confirmMode} 花园会展示：${displayName}、${identity.name}、${latest.date}、${notePreview || "文字摘要"}。正式版仍需接入微信内容安全审核。`,
    notePreview,
    reviewLabel: review.label,
    reviewMessage: review.message,
    title: isPublicDefault ? "公开展示预览" : "公开前先看一眼",
    visibleFields,
    warningText: review.ok
      ? "不会公开你的全部历史记录；当前只发布最近一条摘要和小花快照。"
      : "这条摘要暂时不能放进公开花园；记录仍保留在本机，可以修改文字后再试。"
  };
}

module.exports = {
  MAX_NOTE_PREVIEW_LENGTH,
  PREVIEW_VERSION,
  buildPublicPreview,
  trimNote
};
