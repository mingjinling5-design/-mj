const REPLY_VERSION = "reply-v1";

const MOOD_REPLIES = {
  joy: {
    tone: "joy",
    title: "它接住了一点开心",
    lines: ["这件小事闻起来像刚晒过太阳。", "它把这点轻快收进了新叶子里。"]
  },
  calm: {
    tone: "calm",
    title: "它慢慢舒展开了",
    lines: ["这句话很安静，像给土壤盖了一层柔光。", "它会把这份慢慢的感觉留在枝叶间。"]
  },
  tender: {
    tone: "tender",
    title: "它长出了一点柔软",
    lines: ["这件小事很适合被轻轻记住。", "它把这份柔软藏进了叶脉里。"]
  },
  tired: {
    tone: "tired",
    title: "它陪你慢一点",
    lines: ["今天辛苦也算数，低一点的日子也会被好好接住。", "它没有催你，只是把这句话放在土壤里。"]
  },
  spark: {
    tone: "spark",
    title: "它亮了一小下",
    lines: ["这件事像一颗小火星，刚好点亮了花苞。", "它把这点新鲜劲儿长成了更明亮的颜色。"]
  },
  empty: {
    tone: "empty",
    title: "它还在等你",
    lines: ["写下一件小事后，它就会有第一句回信。"]
  }
};

function pickLine(lines, seed) {
  return lines[Math.abs(seed || 0) % lines.length];
}

function buildReplyForEntry(entry, plant, identity, options) {
  const opts = options || {};
  if (!entry) {
    const empty = MOOD_REPLIES.empty;
    return {
      version: REPLY_VERSION,
      tone: empty.tone,
      title: empty.title,
      text: empty.lines[0],
      meta: "等待第一件小事",
      chips: []
    };
  }

  const traits = entry.traits || {};
  const mood = traits.mood || "empty";
  const config = MOOD_REPLIES[mood] || MOOD_REPLIES.empty;
  const plantName = identity && identity.name ? identity.name : "小花";
  const seed = traits.seed || entry.textHash || 0;
  const prefix = opts.wasWilted ? `${plantName}醒过来啦。` : opts.isBackfill ? `${plantName}收到了这天的补写。` : `${plantName}刚刚喝到水。`;
  const status = plant && plant.state && plant.state.isWilted ? "恢复中" : "已浇水";

  return {
    version: REPLY_VERSION,
    tone: config.tone,
    title: config.title,
    text: `${prefix}${pickLine(config.lines, seed)}`,
    meta: `${entry.date} · ${traits.moodLabel || "等待"} · ${status}`,
    chips: [
      traits.moodLabel || "等待",
      identity && identity.rarityLabel ? identity.rarityLabel : "",
      opts.isBackfill ? "补写" : "今日"
    ].filter(Boolean)
  };
}

function buildLatestReply(entries, plant, identity) {
  if (!entries || !entries.length) return buildReplyForEntry(null, plant, identity);
  const ordered = entries.slice().sort((a, b) => a.date.localeCompare(b.date));
  return buildReplyForEntry(ordered[ordered.length - 1], plant, identity, {});
}

module.exports = {
  REPLY_VERSION,
  buildLatestReply,
  buildReplyForEntry
};
