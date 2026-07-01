const NEXT_GROWTH_VERSION = "plant-next-growth-v1";

const STAGE_NAMES = ["空盆", "冒芽", "小枝", "花苞", "开花", "盛放"];

function clampStage(stage) {
  return Math.max(0, Math.min(5, Number(stage) || 0));
}

function stageName(stage) {
  return STAGE_NAMES[clampStage(stage)];
}

function buildPromptSet(stage, nextAlbumItem) {
  if (!stage) {
    return ["今天看到的一点小事", "一口好喝的东西", "路上遇到的颜色"];
  }
  if (nextAlbumItem && nextAlbumItem.key === "mood-spectrum") {
    return ["换一种心情颜色", "今天和昨天不一样的地方", "一件小小的新发现"];
  }
  if (stage < 3) {
    return ["让叶子再舒展开一点", "今天的一点亮光", "慢慢写一件小事"];
  }
  return ["给花苞一点颜色", "今天被接住的一刻", "小花的新形状"];
}

function buildNextGrowthGuide(stats, album, decoration) {
  const sourceStats = stats || {};
  const plant = sourceStats.plant || {};
  const stage = clampStage(plant.stage);
  const nextStage = Math.min(5, stage + 1);
  const nextAlbumItem = album && album.nextItem ? album.nextItem : null;
  const nextDecoration = decoration && decoration.nextItem ? decoration.nextItem : null;
  const hasEntries = (Number(sourceStats.totalEntries) || 0) > 0;

  let state = "empty";
  let tone = "empty";
  let badge = "第一滴水";
  let title = "下一次记录会种下第一片叶";
  let message = "写一句今天的小事，小花会从空盆进入冒芽阶段，并得到第一组颜色。";

  if (hasEntries) {
    state = stage >= 5 ? "mature" : "growing";
    tone = stage >= 5 ? "mature" : "ready";
    badge = stage >= 5 ? "继续收藏" : `${stageName(stage)} -> ${stageName(nextStage)}`;
    title = stage >= 5 ? "小花已经长成完整植株" : `再写一件小事，就更靠近${stageName(nextStage)}`;
    message = stage >= 5
      ? "阶段已经长满，后续记录会继续改变颜色、心情标本和花盆装饰。"
      : "植物阶段按有记录的日期推进，新的文字会带来新的心情颜色、叶形和花形线索。";
  }

  return {
    version: NEXT_GROWTH_VERSION,
    state,
    tone,
    badge,
    title,
    message,
    prompts: buildPromptSet(stage, nextAlbumItem),
    chips: [
      {
        key: "stage",
        label: "下一阶段",
        value: stage >= 5 ? "已完整" : stageName(nextStage),
        tone: stage >= 5 ? "ok" : "grow"
      },
      {
        key: "album",
        label: "图鉴下一页",
        value: nextAlbumItem ? nextAlbumItem.title : "已点亮",
        tone: nextAlbumItem ? "album" : "ok"
      },
      {
        key: "decor",
        label: "花盆装饰",
        value: nextDecoration ? nextDecoration.title : "已收齐",
        tone: nextDecoration ? "decor" : "ok"
      }
    ],
    note: "下次生长提示只基于本地记录数量、图鉴和装饰进度生成，不调用 AI，也不制造连续打卡压力。"
  };
}

module.exports = {
  NEXT_GROWTH_VERSION,
  buildNextGrowthGuide
};
