const DATE_CONTEXT_VERSION = "entry-date-context-v1";

function buildEntryDateContext(options) {
  const opts = options || {};
  const entryDate = opts.entryDate || "";
  const today = opts.today || "";
  const existingEntry = opts.existingEntry || null;
  const draftText = typeof opts.draftText === "string" ? opts.draftText : "";
  const careSummary = opts.careSummary || {};
  const hasDraft = !!draftText.trim();
  const isToday = !entryDate || entryDate === today;
  const chips = [
    {
      key: "date",
      label: "日期",
      value: isToday ? "今天" : entryDate,
      tone: isToday ? "today" : "past"
    }
  ];

  if (existingEntry) {
    chips.push({
      key: "mode",
      label: "模式",
      value: "更新记录",
      tone: "edit"
    });
    if (hasDraft) {
      chips.push({
        key: "draft",
        label: "草稿",
        value: "已恢复",
        tone: "draft"
      });
    }
    return {
      version: DATE_CONTEXT_VERSION,
      mode: "edit",
      title: "正在整理这一天",
      message: "这天已经有一条正式记录，保存后会更新它，而不是新增重复记录。",
      chips
    };
  }

  if (hasDraft) {
    chips.push({
      key: "mode",
      label: "模式",
      value: "继续草稿",
      tone: "draft"
    });
    return {
      version: DATE_CONTEXT_VERSION,
      mode: "draft",
      title: "草稿还在这里",
      message: isToday ? "你刚才写到一半的小事已经留在本机，可以继续写完再保存。" : "这一天有一份未保存草稿，继续写完后再正式浇水。",
      chips
    };
  }

  if (!isToday) {
    chips.push({
      key: "mode",
      label: "模式",
      value: "补写",
      tone: careSummary.tone === "wilted" ? "recover" : "past"
    });
    return {
      version: DATE_CONTEXT_VERSION,
      mode: "backfill",
      title: careSummary.tone === "wilted" ? "补写也能让小花恢复" : "正在补写过去的小事",
      message: careSummary.tone === "wilted"
        ? "选择过去某天写下真实发生过的小事，保存后会重新计算小花状态。"
        : "补写会放回这一天的土壤里，帮助小花记住更完整的生活节奏。",
      chips
    };
  }

  chips.push({
    key: "mode",
    label: "模式",
    value: "今日记录",
    tone: "today"
  });
  return {
    version: DATE_CONTEXT_VERSION,
    mode: "today",
    title: "今天可以只写一点点",
    message: "一句很小的事就够了，保存后小花会把这句话变成今天的颜色。",
    chips
  };
}

module.exports = {
  DATE_CONTEXT_VERSION,
  buildEntryDateContext
};
