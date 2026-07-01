const PROMPT_DECK_VERSION = "writing-prompt-v1";

const DEFAULT_PROMPTS = [
  "今天让我开心的一瞬间是：",
  "路上看到的小可爱是：",
  "今天好好喝/好好吃的是：",
  "我想谢谢今天的：",
  "今天虽然有点累，但："
];

const DECKS = {
  empty: {
    title: "第一滴水可以很小",
    message: "不用写成长篇日记，先给空花盆一点生活的颜色。",
    prompts: [
      "今天最值得留下的一秒是：",
      "我想给第一片叶子的颜色是：",
      "今天让我稍微松一口气的是：",
      "路上看到的一个小细节是：",
      "如果今天是一种天气，它像："
    ]
  },
  warning: {
    title: "先写一句就能接住它",
    message: "快枯萎时不用补很多，一句真实的小事就够。",
    prompts: [
      "今天先写很短的一句：",
      "让我没有彻底变糟的是：",
      "刚刚想到的一点点是：",
      "今天身体或心里需要的是：",
      "如果只给小花一滴水，我会写："
    ]
  },
  wilted: {
    title: "回来就算重新浇水",
    message: "枯萎不是惩罚，补写今天或过去的一点点都可以。",
    prompts: [
      "这几天我其实经历了：",
      "想补给小花的一件小事是：",
      "虽然隔了几天，但我还记得：",
      "今天回来看看它，是因为：",
      "我想让它重新长出的颜色是："
    ]
  },
  hydrated: {
    title: "今天已经有颜色了",
    message: "可以更新今天，也可以轻轻复盘刚才写下的小事。",
    prompts: [
      "如果更新今天，我还想补一句：",
      "刚才那件事让我感觉：",
      "今天的小花像是在说：",
      "我还想记住今天的一个细节：",
      "明天的我可以期待："
    ]
  },
  backfill: {
    title: "把那天放回土里",
    message: "补写过去日期时，可以从一个画面、气味或人开始。",
    prompts: [
      "那天我还记得的画面是：",
      "那天让我停顿一下的是：",
      "如果给那天取一个颜色，它是：",
      "那天和我有关的一个人/物是：",
      "我想把那天补给小花的是："
    ]
  },
  edit: {
    title: "这一天可以再整理一下",
    message: "更新已有记录时，可以补充更准确的感受。",
    prompts: [
      "重新看这一天，我还想补：",
      "这件事真正让我在意的是：",
      "如果把这天写得更准确，它是：",
      "我想保留这天的另一个细节：",
      "这条记录可以再加一句："
    ]
  },
  draft: {
    title: "草稿已经帮你留住了开头",
    message: "接着写，不用从零开始。",
    prompts: [
      "接着刚才的话，我想说：",
      "这份草稿还差一个细节：",
      "我想把这句写完整：",
      "继续写下去，它其实是：",
      "最后再补一点点："
    ]
  }
};

function pickDeck(careSummary, dateContext) {
  const mode = dateContext && dateContext.mode;
  if (mode === "edit") return DECKS.edit;
  if (mode === "draft") return DECKS.draft;
  if (mode === "backfill") return DECKS.backfill;
  const tone = careSummary && careSummary.tone;
  if (tone === "empty") return DECKS.empty;
  if (tone === "warning") return DECKS.warning;
  if (tone === "wilted") return DECKS.wilted;
  if (tone === "hydrated") return DECKS.hydrated;
  return {
    title: "给今天一点颜色",
    message: "写下一个很小但真实的生活碎片。",
    prompts: DEFAULT_PROMPTS
  };
}

function buildWritingPromptDeck(careSummary, dateContext) {
  const deck = pickDeck(careSummary, dateContext);
  return {
    version: PROMPT_DECK_VERSION,
    title: deck.title,
    message: deck.message,
    prompts: deck.prompts.slice()
  };
}

module.exports = {
  PROMPT_DECK_VERSION,
  buildWritingPromptDeck
};
