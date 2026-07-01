const CARE_PLAN_VERSION = "care-plan-v1";

function buildCarePlan(careSummary, entries) {
  const care = careSummary || {};
  const totalEntries = Array.isArray(entries) ? entries.length : 0;
  const base = {
    version: CARE_PLAN_VERSION,
    tone: care.tone || "empty",
    title: "今日照看计划",
    message: "",
    primaryAction: care.actionLabel || "写一件小事",
    tasks: []
  };

  if (care.tone === "empty") {
    return Object.assign({}, base, {
      message: "先不用写很完整，只要给空花盆一点真实生活的碎片。",
      tasks: [
        { key: "tiny", label: "写下今天最小的一件好事", done: false },
        { key: "privacy", label: "默认留在本机，不会自动公开", done: true },
        { key: "seed", label: "保存后会长出第一片叶", done: false }
      ]
    });
  }

  if (care.tone === "hydrated") {
    return Object.assign({}, base, {
      message: care.streak >= 3 ? "今天已经照看过了，可以轻轻复盘一下这几天的节奏。" : "今天已经浇过水，剩下的是给自己一点确认感。",
      primaryAction: "更新今天的小事",
      tasks: [
        { key: "today", label: "今天已经完成记录", done: true },
        { key: "review", label: totalEntries >= 2 ? "去看看小花基因变化" : "明天再来看看新叶", done: false },
        { key: "public", label: "想公开时再主动放进花园", done: false }
      ]
    });
  }

  if (care.tone === "warning") {
    return Object.assign({}, base, {
      message: "小花快要没水了，一句话就够，不需要把今天整理得很漂亮。",
      primaryAction: "现在补一滴水",
      tasks: [
        { key: "short", label: "写一句 10 个字左右的小事", done: false },
        { key: "rescue", label: "保存后会稳住枯萎倒计时", done: false },
        { key: "gentle", label: "枯萎只是提醒，不是惩罚", done: true }
      ]
    });
  }

  if (care.tone === "wilted") {
    return Object.assign({}, base, {
      message: "它还可以恢复。补写今天或过去某天的小事，都会重新计算生长状态。",
      primaryAction: "补写让它恢复",
      tasks: [
        { key: "backfill", label: "可以切换日期补写过去的小事", done: false },
        { key: "recover", label: "保存后会重新长回颜色", done: false },
        { key: "soft", label: "不用连续打卡也可以回来", done: true }
      ]
    });
  }

  return Object.assign({}, base, {
    message: "今天还没有记录，写一点点就能让小花继续生长。",
    tasks: [
      { key: "record", label: "完成今天的记录", done: false },
      { key: "water", label: care.daysUntilWilt ? `距离枯萎还有 ${care.daysUntilWilt} 天` : "保存后刷新水分", done: !!care.daysUntilWilt },
      { key: "draft", label: "输入会自动保存为本机草稿", done: true }
    ]
  });
}

module.exports = {
  CARE_PLAN_VERSION,
  buildCarePlan
};
