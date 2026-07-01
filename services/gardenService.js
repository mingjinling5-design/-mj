const storage = require("./storage");
const plantTools = require("../utils/plant");
const contentSafetyService = require("./contentSafetyService");
const plantIdentityService = require("./plantIdentityService");

const DEMO_TEXTS = [
  {
    owner: "林间来信",
    date: "2026-06-28",
    text: "下午的风很安静，我在路边看见一朵小黄花。"
  },
  {
    owner: "咖啡星球",
    date: "2026-06-29",
    text: "喝了一杯很好喝的拿铁，今天顺利完成了一件事！"
  },
  {
    owner: "慢慢",
    date: "2026-06-27",
    text: "有点累，但朋友发来的谢谢让我心里柔软了一下。"
  }
];

function createDemoBlooms() {
  return DEMO_TEXTS.map((item, index) => {
    const entries = [
      plantTools.formatEntry(item.text, item.date),
      plantTools.formatEntry(`${item.text} 又记了一点点。`, plantTools.todayString())
    ];
    const plant = plantTools.buildPlant(entries, plantTools.todayString());
    return {
      id: `demo-${index}`,
      owner: item.owner,
      note: item.text,
      date: item.date,
      plant,
      identity: buildIdentityFromEntries(plant, entries),
      likes: index + 2,
      likedByMe: false,
      comments: index === 0 ? [contentSafetyService.normalizeComment({ id: "c-demo", text: "这朵好安静。" })] : [],
      status: "visible",
      moderation: {
        status: "visible",
        source: contentSafetyService.REVIEW_SOURCE,
        label: "示例可见",
        message: "示例内容用于本地体验，正式版仍需接入微信内容安全。",
        needsOfficialCheck: true
      },
      updatedAt: Date.now() - index * 1000
    };
  });
}

function getUniqueDates(entries) {
  const seen = {};
  entries.forEach((entry) => {
    seen[entry.date] = true;
  });
  return Object.keys(seen).sort();
}

function buildMoodCounts(entries) {
  const counts = {};
  entries.forEach((entry) => {
    const label = entry.traits && entry.traits.moodLabel ? entry.traits.moodLabel : "未知";
    counts[label] = (counts[label] || 0) + 1;
  });
  return counts;
}

function buildIdentityFromEntries(plant, entries) {
  const dates = getUniqueDates(entries);
  return plantIdentityService.buildPlantIdentity(plant, {
    totalEntries: entries.length,
    totalDays: dates.length,
    moodCounts: buildMoodCounts(entries),
    plant
  });
}

function buildFallbackIdentity(bloom) {
  const plant = bloom.plant || plantTools.buildPlant([]);
  const totalDays = Math.max(plant.stage || 0, bloom.date ? 1 : 0);
  const totalEntries = Math.max(totalDays, bloom.note ? 1 : 0);
  return plantIdentityService.buildPlantIdentity(plant, {
    totalEntries,
    totalDays,
    moodCounts: plant.traits && plant.traits.moodLabel ? { [plant.traits.moodLabel]: totalEntries } : {},
    plant
  });
}

function normalizeBloom(item) {
  const bloom = contentSafetyService.normalizeModeration(item);
  return Object.assign({}, bloom, {
    identity: bloom.identity || buildFallbackIdentity(bloom),
    likedByMe: !!bloom.likedByMe,
    likes: Math.max(0, Number(bloom.likes) || 0),
    comments: (bloom.comments || []).map(contentSafetyService.normalizeComment)
  });
}

function getBlooms() {
  const stored = storage.read("garden", []);
  if (stored.length) {
    const normalized = stored.map(normalizeBloom);
    if (JSON.stringify(stored) !== JSON.stringify(normalized)) {
      storage.write("garden", normalized);
    }
    return normalized;
  }
  const demos = createDemoBlooms();
  storage.write("garden", demos);
  return demos;
}

function getStoredBlooms() {
  const stored = storage.read("garden", []);
  return Array.isArray(stored) ? stored.map(normalizeBloom) : [];
}

function setBlooms(blooms) {
  return storage.write("garden", blooms.map(normalizeBloom));
}

function publishMine(entries, options) {
  const opts = options || {};
  const garden = getBlooms();
  const plant = plantTools.buildPlant(entries, plantTools.todayString());
  const latest = entries[entries.length - 1];
  const existingMine = garden.find((item) => item.id === "mine");
  const review = contentSafetyService.reviewPublicNote(latest.text);
  const identity = buildIdentityFromEntries(plant, entries);
  const ownerName = String(opts.ownerName || opts.displayName || "我").replace(/\s+/g, " ").trim() || "我";
  const mine = {
    id: "mine",
    owner: ownerName,
    note: latest.text,
    date: latest.date,
    plant,
    identity,
    likes: existingMine ? existingMine.likes : 0,
    likedByMe: existingMine ? !!existingMine.likedByMe : false,
    comments: existingMine ? existingMine.comments : [],
    status: review.status,
    moderation: {
      status: review.status,
      source: review.source,
      label: review.label,
      message: review.message,
      needsOfficialCheck: review.needsOfficialCheck
    },
    updatedAt: Date.now()
  };
  return setBlooms([mine].concat(garden.filter((item) => item.id !== "mine")));
}

function toggleLikeBloom(id) {
  const blooms = getBlooms().map((item) => {
    if (item.id !== id) return item;
    const likedByMe = !item.likedByMe;
    const likes = likedByMe ? item.likes + 1 : Math.max(0, item.likes - 1);
    return Object.assign({}, item, { likedByMe, likes });
  });
  return setBlooms(blooms);
}

function likeBloom(id) {
  return toggleLikeBloom(id);
}

function addComment(id, text) {
  const review = contentSafetyService.reviewComment(text);
  if (!review.ok) return getBlooms();
  const blooms = getBlooms().map((item) => {
    if (item.id !== id) return item;
    const comments = item.comments.concat({
      id: `${Date.now()}`,
      text: review.text,
      isMine: true,
      status: review.status,
      moderation: {
        status: review.status,
        source: review.source,
        label: review.label,
        message: review.message,
        needsOfficialCheck: review.needsOfficialCheck
      }
    });
    return Object.assign({}, item, { comments });
  });
  return setBlooms(blooms);
}

function deleteComment(bloomId, commentId) {
  const blooms = getBlooms().map((item) => {
    if (item.id !== bloomId) return item;
    return Object.assign({}, item, {
      comments: item.comments.filter((comment) => comment.id !== commentId || !comment.isMine)
    });
  });
  return setBlooms(blooms);
}

function reportComment(bloomId, commentId) {
  const blooms = getBlooms().map((item) => {
    if (item.id !== bloomId) return item;
    return Object.assign({}, item, {
      comments: item.comments.map((comment) => {
        if (comment.id !== commentId || comment.isMine) return comment;
        return contentSafetyService.markReported(comment);
      })
    });
  });
  return setBlooms(blooms);
}

function reportBloom(id) {
  const blooms = getBlooms().map((item) => {
    if (item.id !== id) return item;
    return contentSafetyService.markReported(item);
  });
  return setBlooms(blooms);
}

function unpublishMine() {
  return setBlooms(getStoredBlooms().filter((item) => item.id !== "mine"));
}

function clearGarden() {
  return setBlooms([]);
}

module.exports = {
  addComment,
  clearGarden,
  createDemoBlooms,
  deleteComment,
  getBlooms,
  getStoredBlooms,
  likeBloom,
  normalizeBloom,
  publishMine,
  reportComment,
  reportBloom,
  setBlooms,
  toggleLikeBloom,
  unpublishMine
};
