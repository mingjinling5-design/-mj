const http = require("http");
const fs = require("fs");
const path = require("path");

const stateFile = process.env.PREVIEW_STATE_FILE
  ? path.resolve(process.env.PREVIEW_STATE_FILE)
  : path.join(__dirname, ".state.json");
const port = Number(process.env.PORT) || 4173;

const storageKeys = {
  entries: "daily-bloom.preview.entries",
  garden: "daily-bloom.preview.garden",
  settings: "daily-bloom.preview.settings",
  pendingEditDate: "daily-bloom.preview.pending-edit-date",
  drafts: "daily-bloom.preview.drafts",
  cloudConfig: "daily-bloom.preview.cloud-config",
  feedback: "daily-bloom.preview.feedback"
};

function readStore() {
  if (!fs.existsSync(stateFile)) return {};
  try {
    return JSON.parse(fs.readFileSync(stateFile, "utf8"));
  } catch (error) {
    return {};
  }
}

let store = readStore();

function persistStore() {
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify(store, null, 2), "utf8");
}

global.wx = {
  getStorageSync(key) {
    return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : "";
  },
  setStorageSync(key, value) {
    store[key] = value;
    persistStore();
  },
  removeStorageSync(key) {
    delete store[key];
    persistStore();
  },
  showToast() {
    return undefined;
  }
};

global.getApp = () => ({
  globalData: {
    storageKeys
  }
});

const plantTools = require("../utils/plant");
const contentGuard = require("../utils/contentGuard");
const entryService = require("../services/entryService");
const draftService = require("../services/draftService");
const gardenService = require("../services/gardenService");
const settingsService = require("../services/settingsService");
const plantIdentityService = require("../services/plantIdentityService");
const plantLanguageService = require("../services/plantLanguageService");
const plantGeneInsightService = require("../services/plantGeneInsightService");
const plantTimelineService = require("../services/plantTimelineService");
const plantNextGrowthService = require("../services/plantNextGrowthService");
const plantAlbumService = require("../services/plantAlbumService");
const potDecorationService = require("../services/potDecorationService");
const plantReplyService = require("../services/plantReplyService");
const carePlanService = require("../services/carePlanService");
const entryDateContextService = require("../services/entryDateContextService");
const writingPromptService = require("../services/writingPromptService");
const ambientSceneService = require("../services/ambientSceneService");
const memoryEchoService = require("../services/memoryEchoService");
const growthMomentService = require("../services/growthMomentService");
const weeklyReviewService = require("../services/weeklyReviewService");
const milestoneService = require("../services/milestoneService");
const reminderPreviewService = require("../services/reminderPreviewService");
const profileGuideService = require("../services/profileGuideService");
const monthlyReviewService = require("../services/monthlyReviewService");
const monthlyRhythmService = require("../services/monthlyRhythmService");
const memoryCapsuleService = require("../services/memoryCapsuleService");
const monthlyLetterService = require("../services/monthlyLetterService");
const publicTraceService = require("../services/publicTraceService");
const historyActionService = require("../services/historyActionService");
const publicPreviewService = require("../services/publicPreviewService");
const publicStatusService = require("../services/publicStatusService");
const dataStatusService = require("../services/dataStatusService");
const privacyNestService = require("../services/privacyNestService");
const draftBasketService = require("../services/draftBasketService");
const cloudModeService = require("../services/cloud/cloudModeService");
const backupService = require("../services/backupService");
const draftPreviewService = require("../services/draftPreviewService");
const gardenVibeService = require("../services/gardenVibeService");
const gardenSortService = require("../services/gardenSortService");
const communitySafetyService = require("../services/communitySafetyService");
const themeGardenService = require("../services/themeGardenService");
const gardenInteractionService = require("../services/gardenInteractionService");
const commentPreviewService = require("../services/commentPreviewService");
const commentCareService = require("../services/commentCareService");
const shareService = require("../services/shareService");
const feedbackService = require("../services/feedbackService");

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload));
}

function sendFile(res, filePath, contentType) {
  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    res.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": "no-store"
    });
    res.end(content);
  });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1024 * 1024) {
        reject(new Error("Request body is too large."));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(new Error("Invalid JSON body."));
      }
    });
  });
}

function normalizeDate(date) {
  const value = String(date || "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : plantTools.todayString();
}

function isDateString(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(date || "").trim());
}

function normalizeMonth(monthText) {
  const value = String(monthText || "").trim();
  const todayMonth = plantTools.todayString().slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(value)) return todayMonth;
  const month = Number(value.slice(5, 7));
  return month >= 1 && month <= 12 ? value : todayMonth;
}

function buildHistoryResultSummary(result) {
  if (!result.hasActiveFilters) return `${result.total} 条记录`;
  const parts = [];
  if (result.query) parts.push(`包含“${result.query}”`);
  if (result.moodLabel) parts.push(`心情 ${result.moodLabel}`);
  return `${parts.join(" · ")} · ${result.total} 条`;
}

function buildHistoryEmpty(result, entries, currentMonth) {
  if (!entries.length || result.total) return null;

  const hasFilter = result.hasActiveFilters;
  const actions = [];
  let title = "暂时没找到这类小事";
  let message = "可以换个关键词、心情或月份看看，也可以先回到完整记录里慢慢找。";

  if (hasFilter) {
    actions.push({
      key: "clearFilters",
      label: "清空筛选",
      tone: "primary"
    });
  } else if (result.viewMode === "month") {
    title = "这个月还没有记录";
    message = "这只代表这个月的土壤很安静，以前的小事还在全部记录里。";
  }

  if (result.viewMode === "month") {
    actions.push({
      key: "viewAll",
      label: "看全部记录",
      tone: hasFilter ? "secondary" : "primary"
    });
  }

  if (result.month !== currentMonth) {
    actions.push({
      key: "currentMonth",
      label: "回到本月",
      tone: "secondary"
    });
  }

  if (!actions.length) {
    actions.push({
      key: "goHome",
      label: "去写一件小事",
      tone: "primary"
    });
  }

  return {
    title,
    message,
    actions
  };
}

function decorateHistoryEntries(entries, publicTrace) {
  return publicTraceService.decorateEntries(entries, publicTrace).map((entry) => Object.assign({}, entry, {
    deleteCopy: historyActionService.buildDeleteEntryCopy(entry)
  }));
}

function buildHistorySnapshot(options) {
  const today = plantTools.todayString();
  const currentMonth = today.slice(0, 7);
  const opts = options || {};
  const month = normalizeMonth(opts.month || currentMonth);
  const viewMode = opts.viewMode === "all" ? "all" : "month";
  const query = String(opts.query || "");
  const moodLabel = opts.moodLabel && opts.moodLabel !== "all" ? String(opts.moodLabel) : "all";
  const entries = entryService.getEntries();
  const visibleResult = entryService.searchEntries(entries, {
    month,
    viewMode,
    query,
    moodLabel
  });
  const monthlyReview = monthlyReviewService.buildMonthlyReview(entries, month);
  const monthlyRhythm = monthlyRhythmService.buildMonthlyRhythm(entries, month, today);
  const memoryCapsule = memoryCapsuleService.buildMemoryCapsule(entries, month);
  const storedBlooms = gardenService.getStoredBlooms();
  const publicTrace = publicTraceService.buildPublicTrace(entries.slice().reverse(), storedBlooms);
  const moodFilters = entryService.getMoodFilters(entries);

  return {
    version: "history-preview-v1",
    month,
    currentMonth,
    filter: {
      query: visibleResult.query,
      moodLabel: visibleResult.moodLabel || "all",
      viewMode: visibleResult.viewMode
    },
    totalEntries: entries.length,
    resultSummary: buildHistoryResultSummary(visibleResult),
    historyEmpty: buildHistoryEmpty(visibleResult, entries, currentMonth),
    calendar: entryService.getCalendarMonth(month),
    monthNav: {
      previous: entryService.shiftMonth(month, -1),
      current: currentMonth,
      next: entryService.shiftMonth(month, 1)
    },
    moodFilters: [{ label: "all", count: entries.length }].concat(moodFilters),
    monthlyReview,
    monthlyRhythm,
    memoryCapsule,
    monthlyLetter: monthlyLetterService.buildMonthlyLetter(monthlyReview, monthlyRhythm, memoryCapsule, {
      currentMonth
    }),
    publicTrace,
    entries: decorateHistoryEntries(visibleResult.entries, publicTrace),
    note: "历史页预览只读取浏览器本地 wx 存储 mock，不上传记录，也不代表云端同步。"
  };
}

function buildHealth() {
  const entries = entryService.getEntries();
  const storedBlooms = gardenService.getStoredBlooms();
  const runtime = cloudModeService.getRuntimeStatus();

  return {
    ok: true,
    service: "daily-bloom-browser-preview",
    version: "browser-preview-v1",
    scope: "browser-local-preview",
    localOnly: true,
    formalWechatReady: false,
    today: plantTools.todayString(),
    stateFile,
    counts: {
      entries: entries.length,
      drafts: draftService.getDraftCount(),
      storedBlooms: storedBlooms.length,
      ownPublicBlooms: storedBlooms.filter((bloom) => bloom.id === "mine").length,
      feedback: feedbackService.getFeedbackItems().length
    },
    runtime: {
      mode: runtime.mode,
      cloudEnabled: runtime.cloudEnabled === true,
      hasCloudApi: runtime.hasCloudApi === true
    },
    boundary: "Local browser preview only. This does not prove WeChat DevTools compile, real AppID, cloud sync, official content safety, subscription messages, system share, canvas poster, save-album, or real AI readiness."
  };
}

function buildSnapshot(meta) {
  const today = plantTools.todayString();
  const month = today.slice(0, 7);
  const entries = entryService.getEntries();
  const settings = settingsService.getSettings();
  const stats = entryService.getStats(today);
  const identity = plantIdentityService.buildPlantIdentity(stats.plant, stats);
  const care = entryService.getCareSummary(today);
  const todayDraft = draftService.getDraftText(today);
  const todayEntry = entries.find((entry) => entry.date === today);
  const momentEntry = todayEntry || entries[entries.length - 1] || null;
  const dateContext = entryDateContextService.buildEntryDateContext({
    entryDate: today,
    today,
    existingEntry: todayEntry,
    draftText: todayDraft,
    careSummary: care
  });
  const promptDeck = writingPromptService.buildWritingPromptDeck(care, dateContext);
  const monthlyReview = monthlyReviewService.buildMonthlyReview(entries, month);
  const monthlyRhythm = monthlyRhythmService.buildMonthlyRhythm(entries, month, today);
  const memoryCapsule = memoryCapsuleService.buildMemoryCapsule(entries, month);
  const history = buildHistorySnapshot({ month });
  const blooms = gardenService.getBlooms();
  const storedBlooms = gardenService.getStoredBlooms();
  const publicCount = storedBlooms.filter((bloom) => bloom.id === "mine").length;
  const potDecoration = potDecorationService.buildPotDecoration(stats, { publicCount });
  const plantAlbum = plantAlbumService.buildPlantAlbum(entries, stats, { publicCount });
  const runtime = cloudModeService.getRuntimeStatus();
  const cloudReadiness = cloudModeService.buildCloudReadiness(runtime);
  const dataStatus = dataStatusService.buildDataStatus(entries, settings, {
    blooms: storedBlooms,
    draftCount: draftService.getDraftCount(),
    runtime
  });
  const draftBasket = draftBasketService.buildDraftBasket();
  const publicStatus = publicStatusService.buildPublicStatus(entries, storedBlooms, settings);
  const reminderPreview = reminderPreviewService.buildReminderPreview(settings, care, today);
  const reminderAuth = reminderPreviewService.buildReminderAuthGuide(settings, null);
  const commentPreview = commentPreviewService.buildCommentPreview("");
  const feedbackCenter = feedbackService.buildFeedbackCenter();

  return {
    version: "browser-preview-v1",
    runtime: {
      title: "浏览器本地预览",
      note: "这是 Node + 浏览器预览壳，复用小程序服务层和本地 wx 存储 mock，不代表真实微信运行环境。"
    },
    today,
    month,
    currentDraft: todayDraft,
    draftPreview: draftPreviewService.buildDraftPreview(todayDraft),
    entries: entries.slice().reverse(),
    recentEntries: entries.slice().reverse().slice(0, 5),
    settings,
    stats,
    plant: stats.plant,
    identity,
    care,
    carePlan: carePlanService.buildCarePlan(care, entries),
    ambientScene: ambientSceneService.buildAmbientScene({
      today,
      entries,
      careSummary: care
    }),
    growthMoment: growthMomentService.buildGrowthMoment(momentEntry, stats.plant),
    memoryEcho: memoryEchoService.buildMemoryEcho(entries, { entryDate: today, today }),
    dateContext,
    promptDeck,
    plantReply: settings.plantReplyEnabled === false
      ? null
      : plantReplyService.buildLatestReply(entries, stats.plant, identity),
    plantLanguage: plantLanguageService.buildPlantLanguage(stats.plant, identity, stats, entries),
    geneInsight: plantGeneInsightService.buildPlantGeneInsight(stats.plant, entries),
    potDecoration,
    plantAlbum,
    nextGrowth: plantNextGrowthService.buildNextGrowthGuide(stats, plantAlbum, potDecoration),
    growthTimeline: plantTimelineService.buildPlantTimeline(entries),
    shareText: shareService.buildShareText(),
    shareCard: shareService.buildShareCard(),
    sharePosterCard: shareService.buildSharePosterCard(),
    posterReadiness: shareService.buildPosterReadiness(null),
    monthlyReview,
    monthlyRhythm,
    memoryCapsule,
    monthlyLetter: monthlyLetterService.buildMonthlyLetter(monthlyReview, monthlyRhythm, memoryCapsule, {
      currentMonth: month
    }),
    history,
    weeklyReview: weeklyReviewService.buildWeeklyReview(entries, today),
    milestones: milestoneService.buildMilestoneOverview(stats, { publicCount }),
    profileGuide: profileGuideService.buildProfileGuide({
      stats,
      draftBasket,
      publicStatus,
      reminderPreview
    }),
    reminderPreview,
    reminderAuth,
    publicPreview: publicPreviewService.buildPublicPreview(entries, settings),
    publicStatus,
    blooms,
    gardenVibe: gardenVibeService.buildGardenVibe(blooms),
    themeGarden: themeGardenService.buildThemeGarden(blooms, { today }),
    interactionGuide: gardenInteractionService.buildGardenInteractionGuide(blooms, {
      filterMode: "all",
      moodFilter: "all",
      sortMode: "recent"
    }),
    commentPreview,
    commentCare: commentCareService.buildCommentCareGuide(null, commentPreview, {
      filterMode: "all",
      moodFilter: "all",
      sortMode: "recent"
    }),
    sortGuide: gardenSortService.buildGardenSortGuide("recent"),
    safetySummary: communitySafetyService.buildCommunitySafetySummary(blooms),
    moderationQueue: communitySafetyService.buildModerationQueuePreview(blooms),
    dataStatus,
    cloudReadiness,
    draftBasket,
    privacyNest: privacyNestService.buildPrivacyNest(dataStatus, publicStatus, cloudReadiness, draftBasket),
    feedbackCenter,
    meta: meta || null
  };
}

function seedSampleEntries() {
  const today = plantTools.todayString();
  const yesterdayDate = new Date(`${today}T00:00:00`);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = plantTools.todayString(yesterdayDate);
  entryService.saveEntry("喝了一杯好喝的咖啡，杯口有很香的奶泡。", yesterday);
  entryService.saveEntry("看到了一只很肥的小猫，在太阳底下慢慢翻身。", today);
  draftService.clearDraft(today);
}

function seedWiltedEntry() {
  const today = plantTools.todayString();
  const oldDate = new Date(`${today}T00:00:00`);
  oldDate.setDate(oldDate.getDate() - 4);
  const entryDate = plantTools.todayString(oldDate);
  entryService.clearEntries();
  draftService.clearAllDrafts();
  gardenService.clearGarden();
  entryService.saveEntry("前几天在路边看到一片很安静的叶子。", entryDate);
}

async function handleApi(req, res, pathname) {
  if (req.method === "GET" && pathname === "/api/health") {
    sendJson(res, 200, buildHealth());
    return;
  }

  if (req.method === "GET" && pathname === "/api/state") {
    sendJson(res, 200, { ok: true, snapshot: buildSnapshot() });
    return;
  }

  if (req.method === "GET" && pathname === "/api/backup") {
    const backupText = backupService.exportBackupText();
    sendJson(res, 200, {
      ok: true,
      backupText,
      preview: backupService.buildBackupPreview(backupText)
    });
    return;
  }

  if (req.method === "GET" && pathname === "/api/feedback") {
    sendJson(res, 200, {
      ok: true,
      feedback: feedbackService.buildFeedbackCenter()
    });
    return;
  }

  if (req.method === "GET" && pathname === "/api/feedback/export") {
    sendJson(res, 200, {
      ok: true,
      feedbackText: feedbackService.exportFeedbackText(),
      preview: feedbackService.buildFeedbackCenter()
    });
    return;
  }

  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false, message: "Method not allowed." });
    return;
  }

  const body = await readBody(req);

  if (pathname === "/api/entry") {
    const date = normalizeDate(body.date);
    const validation = contentGuard.validateEntryText(body.text);
    if (!validation.ok) {
      sendJson(res, 422, { ok: false, message: validation.message, snapshot: buildSnapshot() });
      return;
    }
    entryService.saveEntry(validation.text, date);
    draftService.clearDraft(date);
    sendJson(res, 200, { ok: true, snapshot: buildSnapshot({ message: "小花已经喝到今天这句话。" }) });
    return;
  }

  if (pathname === "/api/entry/delete") {
    const id = String(body.id || "");
    const entry = entryService.getEntries().find((item) => item.id === id);
    if (!entry) {
      sendJson(res, 404, { ok: false, message: "没有找到这条本机记录。", snapshot: buildSnapshot() });
      return;
    }
    entryService.deleteEntry(id);
    sendJson(res, 200, {
      ok: true,
      snapshot: buildSnapshot({ message: "这条本机记录已经删掉，植物会按剩下的小事重新生长。" })
    });
    return;
  }

  if (pathname === "/api/draft") {
    draftService.saveDraft(normalizeDate(body.date), String(body.text || ""));
    sendJson(res, 200, { ok: true });
    return;
  }

  if (pathname === "/api/draft-preview") {
    sendJson(res, 200, {
      ok: true,
      preview: draftPreviewService.buildDraftPreview(String(body.text || ""))
    });
    return;
  }

  if (pathname === "/api/draft/delete") {
    const date = String(body.date || "").trim();
    if (!isDateString(date) || !draftService.getDraft(date)) {
      sendJson(res, 404, { ok: false, message: "没有找到这份本机草稿。", snapshot: buildSnapshot() });
      return;
    }
    draftService.clearDraft(date);
    sendJson(res, 200, {
      ok: true,
      snapshot: buildSnapshot({ message: "这份本机草稿已经删掉。" })
    });
    return;
  }

  if (pathname === "/api/history") {
    sendJson(res, 200, {
      ok: true,
      history: buildHistorySnapshot(body)
    });
    return;
  }

  if (pathname === "/api/publish") {
    const entries = entryService.getEntries();
    const preview = publicPreviewService.buildPublicPreview(entries, settingsService.getSettings());
    if (!preview.canPublish) {
      sendJson(res, 422, { ok: false, message: preview.reviewMessage, snapshot: buildSnapshot() });
      return;
    }
    gardenService.publishMine(entries, { ownerName: settingsService.getDisplayName() });
    sendJson(res, 200, { ok: true, snapshot: buildSnapshot({ message: "已放进本地公开花园。" }) });
    return;
  }

  if (pathname === "/api/unpublish") {
    const hasMine = gardenService.getStoredBlooms().some((item) => item.id === "mine");
    if (!hasMine) {
      sendJson(res, 404, { ok: false, message: "当前没有自己的公开快照。", snapshot: buildSnapshot() });
      return;
    }
    gardenService.unpublishMine();
    sendJson(res, 200, {
      ok: true,
      snapshot: buildSnapshot({ message: "已收回本地公开快照。" })
    });
    return;
  }

  if (pathname === "/api/like") {
    gardenService.toggleLikeBloom(String(body.id || ""));
    sendJson(res, 200, { ok: true, snapshot: buildSnapshot() });
    return;
  }

  if (pathname === "/api/comment") {
    const validation = contentGuard.validateCommentText(body.text);
    if (!validation.ok) {
      sendJson(res, 422, { ok: false, message: validation.message, snapshot: buildSnapshot() });
      return;
    }
    gardenService.addComment(String(body.id || ""), validation.text);
    sendJson(res, 200, { ok: true, snapshot: buildSnapshot({ message: "评论已留在本地花园。" }) });
    return;
  }

  if (pathname === "/api/settings") {
    const patch = {};
    if (Object.prototype.hasOwnProperty.call(body, "displayName")) {
      patch.displayName = body.displayName;
    }
    if (body.privacyDefault === "public" || body.privacyDefault === "private") {
      patch.privacyDefault = body.privacyDefault;
    }
    if (Object.prototype.hasOwnProperty.call(body, "plantReplyEnabled")) {
      patch.plantReplyEnabled = body.plantReplyEnabled === true;
    }
    if (Object.prototype.hasOwnProperty.call(body, "gentleWilt")) {
      patch.gentleWilt = body.gentleWilt === true;
    }
    if (Object.prototype.hasOwnProperty.call(body, "reminderEnabled")) {
      patch.reminderEnabled = body.reminderEnabled === true;
    }
    if (Object.prototype.hasOwnProperty.call(body, "reminderTime")) {
      patch.reminderTime = reminderPreviewService.normalizeTime(body.reminderTime);
    }
    if (Object.prototype.hasOwnProperty.call(body, "welcomeAcknowledged")) {
      patch.welcomeAcknowledged = body.welcomeAcknowledged === true;
    }
    settingsService.updateSettings(patch);
    sendJson(res, 200, { ok: true, snapshot: buildSnapshot({ message: "本机设置已更新。" }) });
    return;
  }

  if (pathname === "/api/feedback/submit") {
    const result = feedbackService.addFeedback(body, {
      activeView: body.activeView,
      totalEntries: entryService.getEntries().length,
      plantState: entryService.getStats().plant.state.label
    });
    if (!result.ok) {
      sendJson(res, 422, { ok: false, message: result.message, snapshot: buildSnapshot() });
      return;
    }
    sendJson(res, 200, {
      ok: true,
      feedback: result.feedback,
      item: result.item,
      snapshot: buildSnapshot({ message: "内测反馈已收进本机反馈盒子。" })
    });
    return;
  }

  if (pathname === "/api/feedback/clear") {
    feedbackService.clearFeedback();
    sendJson(res, 200, {
      ok: true,
      feedback: feedbackService.buildFeedbackCenter(),
      snapshot: buildSnapshot({ message: "本机内测反馈已清空。" })
    });
    return;
  }

  if (pathname === "/api/backup/preview") {
    sendJson(res, 200, {
      ok: true,
      preview: backupService.buildBackupPreview(String(body.text || ""))
    });
    return;
  }

  if (pathname === "/api/backup/import") {
    const preview = backupService.buildBackupPreview(String(body.text || ""));
    if (!preview.ok) {
      sendJson(res, 422, { ok: false, message: preview.message, preview, snapshot: buildSnapshot() });
      return;
    }
    const result = backupService.importBackupText(String(body.text || ""));
    if (!result.ok) {
      sendJson(res, 422, { ok: false, message: result.message, preview, snapshot: buildSnapshot() });
      return;
    }
    sendJson(res, 200, { ok: true, preview, snapshot: buildSnapshot({ message: "已恢复预览本机备份。" }) });
    return;
  }

  if (pathname === "/api/seed") {
    seedSampleEntries();
    sendJson(res, 200, { ok: true, snapshot: buildSnapshot({ message: "示例小事已经种下。" }) });
    return;
  }

  if (pathname === "/api/seed-wilted") {
    seedWiltedEntry();
    sendJson(res, 200, { ok: true, snapshot: buildSnapshot({ message: "已放入一株等你回来的小花。" }) });
    return;
  }

  if (pathname === "/api/reset") {
    entryService.clearEntries();
    draftService.clearAllDrafts();
    gardenService.clearGarden();
    sendJson(res, 200, { ok: true, snapshot: buildSnapshot({ message: "预览数据已清空。" }) });
    return;
  }

  sendJson(res, 404, { ok: false, message: "Unknown API endpoint." });
}

function handleRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname;

  if (pathname.startsWith("/api/")) {
    handleApi(req, res, pathname).catch((error) => {
      sendJson(res, 500, { ok: false, message: error.message });
    });
    return;
  }

  if (pathname === "/" || pathname === "/index.html") {
    sendFile(res, path.join(__dirname, "index.html"), "text/html; charset=utf-8");
    return;
  }
  if (pathname === "/styles.css") {
    sendFile(res, path.join(__dirname, "styles.css"), "text/css; charset=utf-8");
    return;
  }
  if (pathname === "/app.js") {
    sendFile(res, path.join(__dirname, "app.js"), "application/javascript; charset=utf-8");
    return;
  }
  if (pathname === "/api-client.js") {
    sendFile(res, path.join(__dirname, "api-client.js"), "application/javascript; charset=utf-8");
    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not found");
}

if (require.main === module) {
  http.createServer(handleRequest).listen(port, () => {
    console.log(`Daily Bloom preview running at http://localhost:${port}`);
  });
}

module.exports = {
  buildHealth,
  buildHistorySnapshot,
  buildSnapshot,
  handleRequest,
  stateFile,
  storageKeys
};
