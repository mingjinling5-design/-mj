const contentSafetyService = require("./contentSafetyService");

const PUBLIC_TRACE_VERSION = "public-trace-v1";

function normalizeEntries(entries) {
  return Array.isArray(entries) ? entries : [];
}

function getMineBloom(blooms) {
  return (Array.isArray(blooms) ? blooms : []).find((item) => item.id === "mine") || null;
}

function buildBase(state, tone, title, message, chips, note, extra) {
  return Object.assign({
    version: PUBLIC_TRACE_VERSION,
    state,
    tone,
    title,
    message,
    matchedEntryId: "",
    matchedDate: "",
    chips,
    actions: [],
    note
  }, extra || {});
}

function buildPublicTrace(entries, blooms) {
  const sourceEntries = normalizeEntries(entries);
  const mine = getMineBloom(blooms);
  const totalText = `${sourceEntries.length} 条`;

  if (!sourceEntries.length) {
    return buildBase(
      "empty",
      "empty",
      "还没有公开线索",
      "写下第一件小事后，公开快照只会引用你主动放进花园的那一条摘要。",
      [
        { key: "private", label: "本机记录", value: "0 条", tone: "empty" },
        { key: "snapshot", label: "公开快照", value: "无", tone: "empty" },
        { key: "source", label: "来源", value: "本机", tone: "local" }
      ],
      "记录默认留在本机，公开需要主动操作。",
      {
        actions: [
          { key: "goHome", label: "去写一件小事", tone: "primary" }
        ]
      }
    );
  }

  if (!mine) {
    return buildBase(
      "private",
      "private",
      "这些记录还没有进入公开花园",
      "当前没有自己的公开快照；这里的每一条小事都只保存在本机记录里。",
      [
        { key: "private", label: "本机记录", value: totalText, tone: "ok" },
        { key: "snapshot", label: "公开快照", value: "未公开", tone: "empty" },
        { key: "source", label: "来源", value: "本机", tone: "local" }
      ],
      "公开花园只会展示你主动发布的小花快照，不会自动公开整段历史。",
      {
        actions: [
          { key: "goHome", label: "去公开小花", tone: "primary" }
        ]
      }
    );
  }

  const isFlagged = mine.status === contentSafetyService.STATUS.REPORTED || mine.status === contentSafetyService.STATUS.REJECTED;
  const matched = sourceEntries.find((entry) => entry.date === mine.date && entry.text === mine.note);

  if (isFlagged) {
    return buildBase(
      mine.status,
      "warning",
      "公开快照被本机标记",
      "这只小花仍然只是本地标记状态；正式社区需要微信内容安全和云端审核流程。",
      [
        { key: "private", label: "本机记录", value: totalText, tone: "ok" },
        { key: "snapshot", label: "快照状态", value: mine.status === contentSafetyService.STATUS.REJECTED ? "已拒绝" : "已标记", tone: "warning" },
        { key: "date", label: "快照日期", value: mine.date || "未知", tone: "warning" }
      ],
      "被标记的只是公开快照，不代表你的本机私密记录被删除。",
      Object.assign(matched ? {
        matchedEntryId: matched.id,
        matchedDate: matched.date
      } : {}, {
        actions: [
          { key: "goGarden", label: "查看公开花园", tone: "primary" }
        ]
      })
    );
  }

  if (!matched) {
    return buildBase(
      "stale",
      "warning",
      "公开快照和当前记录不完全一致",
      "你可能编辑或删除过原记录。重新公开会用最新记录更新本地花园快照，并保留已有互动。",
      [
        { key: "private", label: "本机记录", value: totalText, tone: "ok" },
        { key: "snapshot", label: "快照日期", value: mine.date || "未知", tone: "warning" },
        { key: "source", label: "来源", value: "本机花园", tone: "local" }
      ],
      "这里按日期和文字摘要精确匹配公开快照，不会猜测相似记录。",
      {
        actions: [
          { key: "goHome", label: "更新公开快照", tone: "primary" },
          { key: "goGarden", label: "查看旧快照", tone: "secondary" }
        ]
      }
    );
  }

  return buildBase(
    "matched",
    "synced",
    "有 1 条记录正在代表公开快照",
    "列表里带有“公开快照”标记的那条小事，正是当前本地花园展示的摘要来源。",
    [
      { key: "private", label: "本机记录", value: totalText, tone: "ok" },
      { key: "snapshot", label: "公开范围", value: "1 条摘要", tone: "share" },
      { key: "date", label: "快照日期", value: matched.date, tone: "ok" }
    ],
    "公开花园不会展示整本记录，只展示这条摘要、小花快照和本地展示名。",
    {
      matchedEntryId: matched.id,
      matchedDate: matched.date,
      actions: [
        { key: "goGarden", label: "查看公开小花", tone: "primary" }
      ]
    }
  );
}

function decorateEntries(entries, trace) {
  const sourceEntries = normalizeEntries(entries);
  if (!trace || !trace.matchedEntryId) {
    return sourceEntries.map((entry) => Object.assign({}, entry, { publicTrace: null }));
  }
  return sourceEntries.map((entry) => Object.assign({}, entry, {
    publicTrace: entry.id === trace.matchedEntryId ? {
      label: trace.tone === "warning" ? "已标记快照" : "公开快照",
      tone: trace.tone,
      date: trace.matchedDate
    } : null
  }));
}

module.exports = {
  PUBLIC_TRACE_VERSION,
  buildPublicTrace,
  decorateEntries
};
