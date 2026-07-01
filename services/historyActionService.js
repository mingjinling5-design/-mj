const HISTORY_ACTION_VERSION = "history-action-v1";

function buildDeleteEntryCopy(entry) {
  const source = entry || {};
  const publicTrace = source.publicTrace;
  if (publicTrace) {
    return {
      version: HISTORY_ACTION_VERSION,
      tone: "public",
      title: "删除这条记录？",
      content: "这条小事正在代表当前公开快照。删除本机记录不会自动收回公开花园里的小花，之后可以去公开花园收回，或回首页重新公开最新快照。",
      confirmText: "只删本机记录",
      confirmColor: "#9c3b2f"
    };
  }

  return {
    version: HISTORY_ACTION_VERSION,
    tone: "normal",
    title: "删除这条记录？",
    content: "删除后植物会按剩下的记录重新生长；如果它没有进入公开快照，就只会影响本机记录和植物状态。",
    confirmText: "删除",
    confirmColor: "#9c3b2f"
  };
}

module.exports = {
  HISTORY_ACTION_VERSION,
  buildDeleteEntryCopy
};
