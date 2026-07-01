const IDENTITY_VERSION = "identity-v1";

const MOOD_NAME_PARTS = {
  joy: ["晴糖", "橘光", "笑芽", "暖粒"],
  calm: ["晚风", "月息", "静露", "青眠"],
  tender: ["绒心", "软云", "抱抱", "棉叶"],
  tired: ["慢慢", "雾枝", "低语", "歇叶"],
  spark: ["星跳", "火花", "闪闪", "新亮"],
  empty: ["等风", "空盆", "未名", "初土"]
};

const SPECIES_PARTS = ["小叶花", "铃芽", "杯盏草", "星瓣苗", "圆圆木", "软枝花"];
const PERSONALITIES = ["爱攒一点点开心", "会把日常晒成暖色", "安静但很会长大", "喜欢把小事藏进叶脉", "一被想起就精神起来", "正在练习开花"];
const EMPTY_IDENTITY = {
  version: IDENTITY_VERSION,
  name: "等风小盆",
  code: "BLOOM-000",
  rarityLevel: 0,
  rarityLabel: "未发现",
  personality: "正在等第一句话",
  discoveryText: "写下第一件小事后，它会把那天的颜色记在叶子里。"
};

function normalizeSeed(value) {
  const seed = Number(value) || 0;
  return Math.abs(seed);
}

function pick(list, seed, offset) {
  return list[(seed + offset) % list.length];
}

function getMoodKey(plant) {
  return plant && plant.traits && plant.traits.mood ? plant.traits.mood : "empty";
}

function getMoodTypes(stats) {
  return Object.keys((stats && stats.moodCounts) || {}).filter((label) => label !== "未知").length;
}

function getRarity(stats, plant, seed) {
  const totalDays = stats && stats.totalDays ? stats.totalDays : 0;
  const totalEntries = stats && stats.totalEntries ? stats.totalEntries : 0;
  const moodTypes = getMoodTypes(stats);
  const stage = plant && plant.stage ? plant.stage : 0;
  const rarityScore = stage + totalDays + moodTypes * 2 + (seed % 5);

  if (totalEntries <= 0) return { rarityLevel: 0, rarityLabel: "未发现" };
  if (rarityScore >= 22) return { rarityLevel: 4, rarityLabel: "特别收藏" };
  if (rarityScore >= 14) return { rarityLevel: 3, rarityLabel: "稀有枝影" };
  if (rarityScore >= 8) return { rarityLevel: 2, rarityLabel: "少见小花" };
  return { rarityLevel: 1, rarityLabel: "常见新芽" };
}

function buildCode(plant, stats, seed) {
  const moodMap = {
    joy: "J",
    calm: "C",
    tender: "T",
    tired: "L",
    spark: "S",
    empty: "E"
  };
  const stage = plant && plant.stage ? plant.stage : 0;
  const totalDays = stats && stats.totalDays ? stats.totalDays : 0;
  const moodKey = getMoodKey(plant);
  const serial = (seed % 46656).toString(36).toUpperCase().padStart(3, "0");
  return `${moodMap[moodKey] || "B"}${stage}${String(totalDays).padStart(2, "0")}-${serial}`;
}

function buildPlantIdentity(plant, stats) {
  const totalEntries = stats && stats.totalEntries ? stats.totalEntries : 0;
  if (!plant || !totalEntries || plant.state.isEmpty) {
    return Object.assign({}, EMPTY_IDENTITY);
  }

  const baseSeed = normalizeSeed(plant.traits.seed);
  const totalDays = stats && stats.totalDays ? stats.totalDays : 0;
  const seed = baseSeed + totalDays * 97 + totalEntries * 31;
  const moodKey = getMoodKey(plant);
  const moodParts = MOOD_NAME_PARTS[moodKey] || MOOD_NAME_PARTS.empty;
  const name = `${pick(moodParts, seed, 1)}${pick(SPECIES_PARTS, seed, 3)}`;
  const rarity = getRarity(stats, plant, seed);
  const personality = pick(PERSONALITIES, seed, plant.stage || 0);
  const code = buildCode(plant, stats, seed);

  return {
    version: IDENTITY_VERSION,
    name,
    code,
    rarityLevel: rarity.rarityLevel,
    rarityLabel: rarity.rarityLabel,
    personality,
    discoveryText: `这株「${name}」由 ${totalDays} 天记录养成，最近带着「${plant.traits.moodLabel}」的颜色。`
  };
}

module.exports = {
  IDENTITY_VERSION,
  buildPlantIdentity
};
