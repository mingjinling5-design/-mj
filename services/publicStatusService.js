const contentSafetyService = require("./contentSafetyService");
const settingsService = require("./settingsService");

const PUBLIC_STATUS_VERSION = "public-status-v1";

function sortEntries(entries) {
  return (Array.isArray(entries) ? entries : []).slice().sort((a, b) => a.date.localeCompare(b.date));
}

function getMineBloom(blooms) {
  return (Array.isArray(blooms) ? blooms : []).find((item) => item.id === "mine") || null;
}

function buildEmptyStatus() {
  return {
    version: PUBLIC_STATUS_VERSION,
    state: "empty",
    tone: "empty",
    badge: "未长出",
    title: "还没有可以公开的小花",
    message: "先写下一件小事，公开预览会在小花长出来后出现。",
    actionHint: "开始记录",
    chips: [
      { key: "visibility", label: "花园状态", value: "未公开", tone: "empty" },
      { key: "snapshot", label: "快照", value: "等待记录", tone: "empty" },
      { key: "source", label: "来源", value: "本机", tone: "local" }
    ],
    note: "公开展示必须由你主动点击。"
  };
}

function buildPrivateStatus(latest, displayName) {
  return {
    version: PUBLIC_STATUS_VERSION,
    state: "private",
    tone: "private",
    badge: "私密",
    title: "这株小花还在你的花盆里",
    message: "公开前会展示可见字段，你可以确认展示名、日期和文字摘要后再放进花园。",
    actionHint: "公开展示",
    chips: [
      { key: "visibility", label: "花园状态", value: "未公开", tone: "empty" },
      { key: "owner", label: "展示名", value: displayName, tone: "share" },
      { key: "latest", label: "最近记录", value: latest.date, tone: "ok" }
    ],
    note: "当前记录仍留在本机，公开只会发布小花快照和最近摘要。"
  };
}

function buildFlaggedStatus(mine, displayName) {
  const isRejected = mine.status === contentSafetyService.STATUS.REJECTED;
  return {
    version: PUBLIC_STATUS_VERSION,
    state: mine.status,
    tone: "warning",
    badge: isRejected ? "已拒绝" : "已标记",
    title: isRejected ? "公开快照暂时不适合展示" : "公开快照在本机复查中",
    message: "当前只是本地标记状态。正式版仍需要微信内容安全、云端举报队列和审核后台。",
    actionHint: "查看花园",
    chips: [
      { key: "visibility", label: "花园状态", value: isRejected ? "已拒绝" : "已标记", tone: "warning" },
      { key: "owner", label: "展示名", value: displayName, tone: "share" },
      { key: "review", label: "审核", value: mine.moderation && mine.moderation.label ? mine.moderation.label : "本地标记", tone: "warning" }
    ],
    note: "请先检查公开内容；正式社区上线前不能把本地标记当作最终审核结论。"
  };
}

function buildPublicStatus(entries, blooms, settings) {
  const ordered = sortEntries(entries);
  if (!ordered.length) return buildEmptyStatus();

  const latest = ordered[ordered.length - 1];
  const displayName = settingsService.getDisplayName(settings);
  const mine = getMineBloom(blooms);
  if (!mine) return buildPrivateStatus(latest, displayName);

  if (mine.status === contentSafetyService.STATUS.REPORTED || mine.status === contentSafetyService.STATUS.REJECTED) {
    return buildFlaggedStatus(mine, displayName);
  }

  const needsUpdate = mine.date !== latest.date || mine.note !== latest.text || mine.owner !== displayName;
  const snapshotText = needsUpdate ? "需要更新" : "已同步";
  return {
    version: PUBLIC_STATUS_VERSION,
    state: needsUpdate ? "outdated" : "synced",
    tone: needsUpdate ? "needsUpdate" : "synced",
    badge: snapshotText,
    title: needsUpdate ? "花园里的小花不是最新样子" : "花园里已经有这株小花",
    message: needsUpdate
      ? "你最近更新了记录或展示名。再次公开会更新本地花园快照，并保留已有点赞和评论。"
      : "当前本地花园快照和最近记录一致，可以继续写新的小事，或去花园看看互动。",
    actionHint: needsUpdate ? "更新公开快照" : "去公开花园",
    chips: [
      { key: "visibility", label: "花园状态", value: "已公开", tone: "share" },
      { key: "owner", label: "展示名", value: displayName, tone: mine.owner === displayName ? "ok" : "warning" },
      { key: "snapshot", label: "快照", value: snapshotText, tone: needsUpdate ? "warning" : "ok" }
    ],
    note: "公开快照只保存在本机模拟花园；正式版需要用户身份和云端同步。"
  };
}

module.exports = {
  PUBLIC_STATUS_VERSION,
  buildPublicStatus
};
