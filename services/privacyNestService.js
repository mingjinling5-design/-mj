const PRIVACY_NEST_VERSION = "privacy-nest-v1";

function findChip(source, key) {
  const chips = source && Array.isArray(source.chips) ? source.chips : [];
  return chips.find((item) => item.key === key) || null;
}

function buildAction(state, publicState, hasLocalData) {
  if (publicState === "synced" || publicState === "reported" || publicState === "rejected") {
    return { action: "goGarden", label: "查看公开小花" };
  }
  if (hasLocalData) {
    return { action: "openBackup", label: "打开备份面板" };
  }
  return { action: "goHome", label: "写第一件小事" };
}

function buildPrivacyNest(dataStatus, publicStatus, cloudReadiness, draftBasket) {
  const status = dataStatus || {};
  const publicSnapshot = publicStatus || {};
  const cloud = cloudReadiness || {};
  const drafts = draftBasket || {};
  const entriesChip = findChip(status, "entries");
  const draftChip = findChip(status, "drafts");
  const publicChip = findChip(status, "public");
  const cloudChip = findChip(status, "cloud");
  const draftCount = Number(drafts.total) || 0;
  const publicState = publicSnapshot.state || "empty";
  const hasPublicSnapshot = ["synced", "outdated", "reported", "rejected"].indexOf(publicState) >= 0;
  const hasLocalData = !!(
    (entriesChip && entriesChip.tone !== "empty") ||
    draftCount ||
    hasPublicSnapshot
  );

  let state = "empty";
  let tone = "empty";
  let title = "安心小窝还在等第一件小事";
  let message = "现在还没有记录、草稿或公开快照。写下第一件小事前，花盆会保持安静。";

  if (cloud.reason === "missing_env_id" || cloud.reason === "missing_wx_cloud_api" || publicState === "reported" || publicState === "rejected") {
    state = "attention";
    tone = "warning";
    title = "有一处需要多看一眼";
    message = publicState === "reported" || publicState === "rejected"
      ? "公开快照处于本机标记状态。它不是正式审核结论，但适合先去花园检查一下。"
      : "云端配置还没完全可用，当前记录和草稿仍按本机原型保存。";
  } else if (hasPublicSnapshot) {
    state = "public";
    tone = "share";
    title = publicState === "outdated" ? "公开快照可以更新" : "公开边界是清楚的";
    message = publicState === "outdated"
      ? "本机花园里已有你的小花，但展示名或最近记录变了。需要时可以回首页更新快照。"
      : "你已经主动公开过一朵小花，私密记录仍保留在本机，不会自动全部公开。";
  } else if (draftCount) {
    state = "draft";
    tone = "warm";
    title = "草稿只在本机等你";
    message = `还有 ${draftCount} 份没写完的小事。它们不会进入公开花园，备份时会随本机数据一起导出。`;
  } else if (hasLocalData) {
    state = "local";
    tone = "local";
    title = "记录正在本机好好待着";
    message = "当前仍是本地原型，记录、草稿和花园缓存不会自动上传。可以定期生成备份文本。";
  }

  return {
    version: PRIVACY_NEST_VERSION,
    state,
    tone,
    title,
    message,
    primaryAction: buildAction(state, publicState, hasLocalData),
    chips: [
      {
        key: "records",
        label: "记录",
        value: entriesChip ? entriesChip.value : "0 条",
        tone: entriesChip ? entriesChip.tone : "empty"
      },
      {
        key: "drafts",
        label: "草稿",
        value: draftChip ? draftChip.value : `${draftCount} 份`,
        tone: draftCount ? "warning" : "ok"
      },
      {
        key: "public",
        label: "公开",
        value: publicChip ? publicChip.value : "0 朵",
        tone: hasPublicSnapshot ? "share" : "empty"
      },
      {
        key: "cloud",
        label: "云端",
        value: cloudChip ? cloudChip.value : (cloud.ready ? "可用" : "本机"),
        tone: cloud.tone || status.modeTone || "local"
      }
    ],
    note: "安心小窝只汇总本机记录、草稿、公开快照和云端预检状态，不会上传数据，也不代表真实云同步已经接入。"
  };
}

module.exports = {
  PRIVACY_NEST_VERSION,
  buildPrivacyNest
};
