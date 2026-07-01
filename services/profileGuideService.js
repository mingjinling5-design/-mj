const PROFILE_GUIDE_VERSION = "profile-guide-v1";

function firstDraft(draftBasket) {
  return draftBasket && draftBasket.visibleItems && draftBasket.visibleItems.length
    ? draftBasket.visibleItems[0]
    : null;
}

function buildAction(label, action, extra) {
  return Object.assign({
    label,
    action,
    date: ""
  }, extra || {});
}

function buildProfileGuide(context) {
  const opts = context || {};
  const stats = opts.stats || {};
  const plant = stats.plant || {};
  const draft = firstDraft(opts.draftBasket);
  const publicStatus = opts.publicStatus || {};
  const reminderPreview = opts.reminderPreview || {};
  const totalDays = Number(stats.totalDays) || 0;

  let state = "review";
  let tone = "calm";
  let badge = "小路标";
  let title = "给今天留一个轻轻的下一步";
  let message = "可以回到花盆写一句，也可以看看这周的小花土壤。";
  let primaryAction = buildAction("写今天的小事", "goHome");
  let secondaryAction = buildAction("看看记录", "goHistory");

  if (!totalDays) {
    state = "empty";
    tone = "empty";
    badge = "第一步";
    title = "先给空花盆一点水";
    message = "不用写长，一件很小的事就能让第一片叶子冒出来。";
    primaryAction = buildAction("开始记录", "goHome");
    secondaryAction = buildAction("看看小花基因", "goPlant");
  } else if (draft) {
    state = "draft";
    tone = "warm";
    badge = "有草稿";
    title = "有一小段还在草稿篮";
    message = `这份 ${draft.date} 的小事只保存在本机，可以继续写完再决定要不要保存。`;
    primaryAction = buildAction("继续这份草稿", "continueDraft", { date: draft.date });
    secondaryAction = buildAction("写新的小事", "goHome");
  } else if (plant.state && plant.state.isWilted) {
    state = "recover";
    tone = "warning";
    badge = "慢慢恢复";
    title = "小花在等你回来";
    message = "枯萎只是提醒，不是惩罚。补写一件小事，它就会慢慢舒展开。";
    primaryAction = buildAction("补写恢复", "goHome");
    secondaryAction = buildAction("看看记录土壤", "goHistory");
  } else if (publicStatus.state === "private" || publicStatus.state === "outdated") {
    state = "public";
    tone = "share";
    badge = publicStatus.state === "outdated" ? "可更新" : "可公开";
    title = publicStatus.state === "outdated" ? "花园里的小花可以更新" : "这株小花可以放进花园";
    message = publicStatus.state === "outdated"
      ? "最近记录或展示名变了。回到花盆公开，会更新本地花园快照并保留已有互动。"
      : "公开前会先给你看可见字段，确认后才会放进本地模拟花园。";
    primaryAction = buildAction(publicStatus.state === "outdated" ? "去更新快照" : "去公开预览", "goHome");
    secondaryAction = buildAction("先逛花园", "goGarden");
  } else if (publicStatus.state === "synced") {
    state = "garden";
    tone = "share";
    badge = "已公开";
    title = "花园里已经有你的小花";
    message = "可以去看看本地互动，也可以继续写新的小事，让它长出下一点颜色。";
    primaryAction = buildAction("去公开花园", "goGarden");
    secondaryAction = buildAction("写新的小事", "goHome");
  } else if (!reminderPreview.enabled) {
    state = "rhythm";
    tone = "calm";
    badge = "轻提醒";
    title = "可以给自己留一个温柔提醒";
    message = "当前还没开启每日提醒。本地只保存偏好，正式版再接微信订阅消息。";
    primaryAction = buildAction("写今天的小事", "goHome");
    secondaryAction = buildAction("看看本周花束", "goHistory");
  }

  return {
    version: PROFILE_GUIDE_VERSION,
    state,
    tone,
    badge,
    title,
    message,
    primaryAction,
    secondaryAction,
    chips: [
      { key: "days", label: "记录天数", value: `${totalDays} 天`, tone: totalDays ? "ok" : "empty" },
      { key: "drafts", label: "草稿", value: `${opts.draftBasket && opts.draftBasket.total ? opts.draftBasket.total : 0} 份`, tone: draft ? "warning" : "ok" },
      { key: "public", label: "公开", value: publicStatus.badge || "未长出", tone: publicStatus.state === "synced" ? "share" : "local" }
    ],
    note: "小路标只基于本机记录、草稿和公开快照生成，不代表云端同步或真实社区状态。"
  };
}

module.exports = {
  PROFILE_GUIDE_VERSION,
  buildProfileGuide
};
