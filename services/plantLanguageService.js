const PLANT_LANGUAGE_VERSION = "plant-language-v1";

const STAGE_LABELS = ["空盆", "冒芽", "小枝", "花苞", "开花", "盛放"];

const MOOD_LINES = {
  joy: {
    tone: "joy",
    quote: "把今天的小亮点收进叶脉里。",
    message: "它最近更像一株会把好心情晒干收藏的小花。"
  },
  calm: {
    tone: "calm",
    quote: "慢一点也没关系，安静也会生长。",
    message: "它最近长得很稳，像把日常放在窗边晾了一会儿。"
  },
  tender: {
    tone: "tender",
    quote: "柔软的小事，也能长出很清楚的形状。",
    message: "它最近带着一点轻轻的照看感，叶片会先接住温柔。"
  },
  tired: {
    tone: "tired",
    quote: "低低的日子也算数，小花会慢慢接住。",
    message: "它最近有一点慢，但慢不是坏事，只是在把力气省着用。"
  },
  spark: {
    tone: "spark",
    quote: "突然亮一下的念头，也可以开成花。",
    message: "它最近有一点跳跃感，像在等下一句新发现。"
  },
  empty: {
    tone: "empty",
    quote: "第一句话落下前，花盆先安静等着。",
    message: "它还没有自己的花语，第一件小事会决定最初的颜色。"
  }
};

function clampStage(stage) {
  return Math.max(0, Math.min(5, Number(stage) || 0));
}

function truncateText(text, maxLength) {
  const value = (text || "").trim();
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength)}...`;
}

function sortEntries(entries) {
  return (Array.isArray(entries) ? entries : []).slice().sort((a, b) => a.date.localeCompare(b.date));
}

function buildEmptyLanguage(plant, identity) {
  const stateLabel = plant && plant.state && plant.state.label ? plant.state.label : "空花盆";
  return {
    version: PLANT_LANGUAGE_VERSION,
    state: "empty",
    tone: "empty",
    title: "还没有花语",
    quote: MOOD_LINES.empty.quote,
    message: MOOD_LINES.empty.message,
    actionLabel: "写第一件小事",
    chips: [
      { key: "name", label: "名字", value: identity && identity.name ? identity.name : "等待发现", tone: "soft" },
      { key: "state", label: "状态", value: stateLabel, tone: "empty" },
      { key: "source", label: "来源", value: "本机规则", tone: "local" }
    ],
    note: "花语便签只基于本机植物状态、记录统计和最近记录生成，不调用 AI，也不会上传记录。"
  };
}

function buildPlantLanguage(plant, identity, stats, entries) {
  const sourceEntries = sortEntries(entries);
  const sourceStats = stats || {};
  const currentPlant = plant || {};
  const currentIdentity = identity || {};
  const traits = currentPlant.traits || {};
  const totalEntries = Number(sourceStats.totalEntries) || sourceEntries.length;

  if (!totalEntries || !sourceEntries.length || (currentPlant.state && currentPlant.state.isEmpty)) {
    return buildEmptyLanguage(currentPlant, currentIdentity);
  }

  const latest = sourceEntries[sourceEntries.length - 1];
  const moodKey = traits.mood || "empty";
  const moodCopy = MOOD_LINES[moodKey] || MOOD_LINES.empty;
  const stage = clampStage(currentPlant.stage);
  const totalDays = Number(sourceStats.totalDays) || 0;
  const isWilted = !!(currentPlant.state && currentPlant.state.isWilted);
  const tone = isWilted ? "wilted" : moodCopy.tone;
  const title = isWilted ? `${currentIdentity.name || "小花"}在等你回来` : `今日花语：${traits.moodLabel || "等待"}`;
  const message = isWilted
    ? `${currentIdentity.name || "这株小花"}有点缺水，但枯萎只是提醒，不是惩罚。补写一件小事，它就会慢慢恢复。`
    : `${currentIdentity.name || "这株小花"}由 ${totalDays} 个记录日养成。${moodCopy.message}`;

  return {
    version: PLANT_LANGUAGE_VERSION,
    state: isWilted ? "wilted" : "ready",
    tone,
    title,
    quote: isWilted ? "回来写一句，它还认得你的生活。" : moodCopy.quote,
    message,
    actionLabel: isWilted ? "补写一件小事" : "继续养这株小花",
    chips: [
      { key: "mood", label: "主色", value: traits.moodLabel || "等待", tone: isWilted ? "warning" : "mood" },
      { key: "stage", label: "阶段", value: STAGE_LABELS[stage], tone: "stage" },
      { key: "latest", label: "最近", value: latest ? `${latest.date} ${truncateText(latest.text, 10)}` : "暂无", tone: "soft" }
    ],
    note: "花语便签只基于本机植物状态、记录统计和最近记录生成，不调用 AI，也不会上传记录。"
  };
}

module.exports = {
  PLANT_LANGUAGE_VERSION,
  buildPlantLanguage
};
