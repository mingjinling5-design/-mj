const MOODS = {
  joy: {
    label: "轻快",
    palette: ["#4f9f6f", "#7fcf92", "#f4b85a", "#f06f5f"],
    leafShape: "round",
    flowerShape: "petal"
  },
  calm: {
    label: "安静",
    palette: ["#4b8f88", "#86b9a9", "#d9c98f", "#7895c9"],
    leafShape: "long",
    flowerShape: "bell"
  },
  tender: {
    label: "柔软",
    palette: ["#6e9f6b", "#a8c982", "#eba5a0", "#d987af"],
    leafShape: "heart",
    flowerShape: "cup"
  },
  tired: {
    label: "低垂",
    palette: ["#66735f", "#8c9270", "#b8a37b", "#9d7a7c"],
    leafShape: "thin",
    flowerShape: "bud"
  },
  spark: {
    label: "明亮",
    palette: ["#2f8a65", "#98c945", "#f1c232", "#e76f51"],
    leafShape: "fern",
    flowerShape: "star"
  }
};

const ALGORITHM_VERSION = "plant-v1";
const PLANT_CACHE_LIMIT = 24;
const plantCache = {
  keys: [],
  values: Object.create(null)
};

const KEYWORDS = {
  joy: ["好喝", "开心", "喜欢", "漂亮", "顺利", "完成", "甜", "笑", "可爱", "舒服"],
  calm: ["雨", "散步", "安静", "风", "月", "书", "海", "慢", "睡", "晨"],
  tender: ["猫", "小猫", "狗", "朋友", "谢谢", "拥抱", "温柔", "肥", "云", "花"],
  tired: ["累", "难过", "压力", "烦", "孤独", "哭", "失望", "糟糕", "痛", "怕"],
  spark: ["新", "惊喜", "跑", "旅行", "音乐", "赢", "热", "冲", "亮", "发现"]
};

// 测试与预览可以固定"今天"，避免断言随真实日期漂移；正常运行保持 null。
let todayOverride = null;

function setTodayOverride(value) {
  todayOverride = value || null;
}

function todayString(date) {
  if (!date && todayOverride) {
    return todayOverride;
  }

  const d = date ? new Date(date) : new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateDiffDays(fromDate, toDate) {
  const from = new Date(`${fromDate}T00:00:00`);
  const to = new Date(`${toDate}T00:00:00`);
  return Math.floor((to.getTime() - from.getTime()) / 86400000);
}

function hashText(text) {
  let hash = 17;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) % 1000003;
  }
  return hash;
}

function analyzeText(text) {
  const scores = {
    joy: 0,
    calm: 0,
    tender: 0,
    tired: 0,
    spark: 0
  };
  Object.keys(KEYWORDS).forEach((mood) => {
    KEYWORDS[mood].forEach((word) => {
      if (text.indexOf(word) >= 0) scores[mood] += 2;
    });
  });
  if (/[!！]/.test(text)) scores.spark += 1;
  if (/[。,.，]/.test(text)) scores.calm += 1;
  if (text.length <= 12) scores.tender += 1;
  if (text.length >= 36) scores.calm += 1;

  let bestMood = "joy";
  Object.keys(scores).forEach((mood) => {
    if (scores[mood] > scores[bestMood]) bestMood = mood;
  });
  if (scores[bestMood] === 0) {
    const moods = Object.keys(MOODS);
    bestMood = moods[hashText(text) % moods.length];
  }

  const base = MOODS[bestMood];
  return {
    algorithmVersion: ALGORITHM_VERSION,
    mood: bestMood,
    moodLabel: base.label,
    leafShape: base.leafShape,
    flowerShape: base.flowerShape,
    colors: base.palette,
    seed: hashText(text)
  };
}

function uniqueDates(entries) {
  const seen = {};
  entries.forEach((entry) => {
    seen[entry.date] = true;
  });
  return Object.keys(seen).sort();
}

function getWaterState(entries, currentDate) {
  if (!entries.length) {
    return {
      isEmpty: true,
      isWilted: false,
      gapDays: 0,
      label: "空花盆"
    };
  }
  const dates = uniqueDates(entries);
  const lastDate = dates[dates.length - 1];
  const gapDays = Math.max(0, dateDiffDays(lastDate, currentDate || todayString()));
  const isWilted = gapDays >= 3;
  return {
    isEmpty: false,
    isWilted,
    gapDays,
    label: isWilted ? "有点枯萎" : "正在生长"
  };
}

function mergeTraits(entries) {
  if (!entries.length) {
    return {
      mood: "empty",
      moodLabel: "等待",
      leafShape: "round",
      flowerShape: "bud",
      colors: ["#72845f", "#9caf75", "#d7b66b", "#c9877a"],
      seed: 9
    };
  }
  const latest = entries[entries.length - 1].traits;
  const seed = entries.reduce((sum, entry) => sum + entry.traits.seed, 0);
  const colorPool = [];
  entries.slice(-4).forEach((entry) => {
    entry.traits.colors.forEach((color) => colorPool.push(color));
  });
  return {
    mood: latest.mood,
    moodLabel: latest.moodLabel,
    leafShape: latest.leafShape,
    flowerShape: latest.flowerShape,
    colors: [
      colorPool[seed % colorPool.length] || latest.colors[0],
      colorPool[(seed + 2) % colorPool.length] || latest.colors[1],
      colorPool[(seed + 5) % colorPool.length] || latest.colors[2],
      colorPool[(seed + 7) % colorPool.length] || latest.colors[3]
    ],
    seed
  };
}

function buildEntrySignature(entry) {
  const traits = entry.traits || {};
  const textHash = entry.textHash === undefined || entry.textHash === null ? hashText(entry.text || "") : entry.textHash;
  const traitSeed = traits.seed === undefined || traits.seed === null ? "" : traits.seed;
  return [
    entry.id || "",
    entry.date || "",
    textHash,
    entry.algorithmVersion || "",
    traitSeed,
    traits.mood || "",
    traits.leafShape || "",
    traits.flowerShape || ""
  ].join(":");
}

function buildPlantCacheKey(entries, currentDate) {
  return [
    ALGORITHM_VERSION,
    currentDate || todayString(),
    entries.length,
    entries.map(buildEntrySignature).join("|")
  ].join("#");
}

function readPlantCache(cacheKey) {
  const cached = plantCache.values[cacheKey];
  if (!cached) return null;
  plantCache.keys = plantCache.keys.filter((key) => key !== cacheKey).concat(cacheKey);
  return cached;
}

function writePlantCache(cacheKey, plant) {
  if (!plantCache.values[cacheKey]) {
    plantCache.keys.push(cacheKey);
  }
  plantCache.values[cacheKey] = plant;
  while (plantCache.keys.length > PLANT_CACHE_LIMIT) {
    const oldestKey = plantCache.keys.shift();
    delete plantCache.values[oldestKey];
  }
  return plant;
}

function clearPlantCache() {
  plantCache.keys = [];
  plantCache.values = Object.create(null);
}

function getPlantCacheInfo() {
  return {
    limit: PLANT_CACHE_LIMIT,
    size: plantCache.keys.length
  };
}

function getFlowerPetalCount(shape) {
  if (shape === "bud") return 4;
  if (shape === "bell") return 5;
  if (shape === "cup") return 6;
  if (shape === "star") return 7;
  return 6;
}

function buildFlowerPetals(shape, flowerColor, seed, flowerIndex) {
  const count = getFlowerPetalCount(shape);
  const petals = [];
  for (let p = 0; p < count; p += 1) {
    const jitter = ((seed + flowerIndex * 11 + p * 17) % 13) - 6;
    const angle = Math.round((360 / count) * p + jitter);
    const sizeJitter = (seed + p * 5 + flowerIndex) % 8;
    const width = shape === "bud" ? 20 + sizeJitter : shape === "bell" ? 24 + sizeJitter : 26 + sizeJitter;
    const height = shape === "bud" ? 34 + sizeJitter : shape === "star" ? 38 + sizeJitter : 42 + sizeJitter;
    const distance = shape === "bud" ? 11 : shape === "bell" ? 13 : shape === "cup" ? 15 : 18;
    const tilt = shape === "bud" ? angle * 0.45 : angle;
    petals.push({
      key: `${flowerIndex}-${p}`,
      className: `flower-petal-segment petal-${shape}`,
      style: [
        `width:${width}rpx`,
        `height:${height}rpx`,
        `background-color:${flowerColor}`,
        "background-image:radial-gradient(circle at 34% 22%, rgba(255,255,255,0.78), rgba(255,255,255,0.18) 42%, rgba(119,54,48,0.12) 100%)",
        `transform:translate(-50%, -50%) rotate(${tilt}deg) translateY(-${distance}rpx)`
      ].join(";")
    });
  }
  return petals;
}

function buildPlantFromOrderedEntries(ordered, currentDate) {
  const state = getWaterState(ordered, currentDate);
  const traits = mergeTraits(ordered);
  const stage = Math.min(5, Math.max(0, uniqueDates(ordered).length));
  const stems = [];
  if (stage > 0) {
    const stemCount = Math.min(4, Math.max(1, Math.ceil(stage / 2)));
    for (let i = 0; i < stemCount; i += 1) {
      const offset = i - (stemCount - 1) / 2;
      const height = 112 + stage * 16 + ((traits.seed + i * 19) % 28);
      const bend = ((traits.seed + i * 13) % 22) - 11;
      const leaves = [];
      const leafCount = Math.min(5, 2 + stage + (i % 2));
      for (let j = 0; j < leafCount; j += 1) {
        const side = j % 2 === 0 ? -1 : 1;
        const bottom = 30 + j * 27 + ((traits.seed + j * 7) % 9);
        const scale = 64 + ((traits.seed + i + j) % 26);
        const leafColor = traits.colors[(j + 1) % 2];
        leaves.push({
          key: `${i}-${j}`,
          className: `leaf leaf-${traits.leafShape}`,
          style: [
            `bottom:${bottom}rpx`,
            `left:${side < 0 ? "-44rpx" : "12rpx"}`,
            `width:${scale}rpx`,
            `height:${Math.round(scale * 0.58)}rpx`,
            `color:${leafColor}`,
            `background-color:${leafColor}`,
            "background-image:linear-gradient(28deg, rgba(255,255,255,0) 48%, rgba(255,255,255,0.34) 49%, rgba(255,255,255,0) 52%),linear-gradient(152deg, rgba(255,255,255,0) 48%, rgba(31,52,28,0.13) 50%, rgba(255,255,255,0) 53%),linear-gradient(135deg, rgba(255,255,255,0.54) 0%, rgba(255,255,255,0.12) 34%, rgba(38,56,32,0.2) 100%)",
            "box-shadow:inset 0 0 0 1rpx rgba(255,255,255,0.18), inset -10rpx -10rpx 18rpx rgba(31,52,28,0.18), 0 8rpx 14rpx rgba(53,65,39,0.1)",
            `transform:rotate(${side * (24 + (j % 3) * 8)}deg)`
          ].join(";")
        });
      }
      const flowerCount = stage >= 3 ? 1 + ((traits.seed + i) % 2) : 0;
      const flowers = [];
      for (let f = 0; f < flowerCount; f += 1) {
        const flowerColor = traits.colors[2 + (f % 2)];
        flowers.push({
          key: `${i}-${f}`,
          className: `flower flower-shape-${traits.flowerShape}`,
          petals: buildFlowerPetals(traits.flowerShape, flowerColor, traits.seed + i * 23, f),
          centerStyle: [
            "background-color:#d8943e",
            "background-image:radial-gradient(circle at 38% 30%, rgba(255,255,255,0.78), rgba(247,214,106,0.78) 35%, rgba(128,72,38,0.38) 100%)"
          ].join(";"),
          calyxStyle: [
            `color:${traits.colors[0]}`,
            `background-color:${traits.colors[0]}`,
            "background-image:linear-gradient(135deg, rgba(255,255,255,0.38), rgba(25,57,34,0.22))"
          ].join(";"),
          style: [
            `top:${-20 - f * 18}rpx`,
            `left:${f % 2 === 0 ? "-20rpx" : "10rpx"}`,
            `color:${flowerColor}`,
            "background-color:transparent",
            "background-image:none"
          ].join(";")
        });
      }
      stems.push({
        key: `stem-${i}`,
        style: [
          `height:${height}rpx`,
          `left:calc(50% + ${offset * 54}rpx)`,
          `transform:rotate(${bend}deg)`,
          `background-color:${traits.colors[0]}`,
          "background-image:linear-gradient(90deg, rgba(255,255,255,0.38), rgba(255,255,255,0.06) 42%, rgba(25,57,34,0.24))",
          "box-shadow:inset -3rpx 0 5rpx rgba(21,54,32,0.2), 0 8rpx 12rpx rgba(55,66,45,0.1)"
        ].join(";"),
        leaves,
        flowers
      });
    }
  }
  return {
    stage,
    state,
    traits,
    stems,
    potTone: state.isWilted ? "#a08362" : "#b8754d",
    soilTone: state.isWilted ? "#78624a" : "#594231"
  };
}

function buildPlant(entries, currentDate) {
  const date = currentDate || todayString();
  const ordered = entries.slice().sort((a, b) => a.date.localeCompare(b.date));
  const cacheKey = buildPlantCacheKey(ordered, date);
  return readPlantCache(cacheKey) || writePlantCache(cacheKey, buildPlantFromOrderedEntries(ordered, date));
}

function formatEntry(text, date) {
  const safeText = text.trim();
  return {
    id: `${Date.now()}-${hashText(safeText)}`,
    date,
    text: safeText,
    textHash: hashText(safeText),
    algorithmVersion: ALGORITHM_VERSION,
    traits: analyzeText(safeText),
    createdAt: new Date().toISOString()
  };
}

module.exports = {
  ALGORITHM_VERSION,
  analyzeText,
  buildPlantCacheKey,
  buildPlant,
  clearPlantCache,
  formatEntry,
  getPlantCacheInfo,
  setTodayOverride,
  todayString,
  getWaterState
};
