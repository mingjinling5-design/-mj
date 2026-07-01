const assert = require("assert");
const plant = require("../utils/plant");

function addDays(dateText, offset) {
  const date = new Date(`${dateText}T00:00:00`);
  date.setDate(date.getDate() + offset);
  return plant.todayString(date);
}

function makeEntry(index) {
  const samples = [
    "喝了一杯好喝的咖啡，看见路边有一点点阳光。",
    "看到了一只很肥的小猫，慢慢从墙边走过去。",
    "今天下班路上很安静，风也刚刚好。",
    "朋友发来一句很温柔的话，心里轻了一点。",
    "完成了一个小任务，像给花盆添了一颗小石子。"
  ];
  const text = `${samples[index % samples.length]} ${index + 1}`;
  const traits = plant.analyzeText(text);
  return {
    id: `perf-entry-${index}`,
    date: addDays("2026-05-01", index),
    text,
    textHash: traits.seed,
    algorithmVersion: plant.ALGORITHM_VERSION,
    traits,
    createdAt: `${addDays("2026-05-01", index)}T12:00:00.000Z`
  };
}

function measure(fn) {
  const start = process.hrtime.bigint();
  const result = fn();
  const end = process.hrtime.bigint();
  return {
    ms: Number(end - start) / 1000000,
    result
  };
}

const entries = Array.from({ length: 60 }, (_, index) => makeEntry(index));
const targetDate = "2026-07-01";

plant.clearPlantCache();
const first = plant.buildPlant(entries, targetDate);
const second = plant.buildPlant(entries.slice().reverse(), targetDate);
assert.strictEqual(second, first, "same entry set and date should reuse cached plant object");
assert.strictEqual(first.stage, 5, "60 recorded days should produce a mature plant");
assert.strictEqual(first.state.isWilted, false, "target date should keep this benchmark plant alive");

const warmBuilds = 3000;
const warm = measure(() => {
  let latest = null;
  for (let index = 0; index < warmBuilds; index += 1) {
    latest = plant.buildPlant(entries, targetDate);
  }
  return latest;
});
assert.strictEqual(warm.result, first, "warm benchmark should stay on the cached object");

const coldBuilds = 48;
const cold = measure(() => {
  let latest = null;
  for (let index = 0; index < coldBuilds; index += 1) {
    plant.clearPlantCache();
    latest = plant.buildPlant(entries, addDays("2026-07-01", index));
  }
  return latest;
});
assert.ok(cold.result && cold.result.stage === 5, "cold benchmark should still build a plant");

plant.clearPlantCache();
const cacheInfo = plant.getPlantCacheInfo();
for (let index = 0; index < cacheInfo.limit + 8; index += 1) {
  plant.buildPlant(entries, addDays("2026-08-01", index));
}
const filledCache = plant.getPlantCacheInfo();

const warmPerBuild = warm.ms / warmBuilds;
const coldPerBuild = cold.ms / coldBuilds;

assert.ok(filledCache.size <= filledCache.limit, "plant cache should respect its LRU limit");
assert.ok(warmPerBuild < 2, `cached plant generation is too slow: ${warmPerBuild.toFixed(4)}ms/build`);
assert.ok(coldPerBuild < 15, `cold plant generation is too slow: ${coldPerBuild.toFixed(4)}ms/build`);

console.log(JSON.stringify({
  ok: true,
  entries: entries.length,
  warmBuilds,
  coldBuilds,
  warmMs: Number(warm.ms.toFixed(3)),
  coldMs: Number(cold.ms.toFixed(3)),
  warmPerBuildMs: Number(warmPerBuild.toFixed(5)),
  coldPerBuildMs: Number(coldPerBuild.toFixed(5)),
  cache: filledCache
}, null, 2));
console.log("plant perf ok");
