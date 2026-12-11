const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");

const { DEFAULT_TODAY, freezeToday } = require("./support/fixed-today");
const { hasSuite } = require("./support/suites");

// 固定"今天"，否则"补写/更新/枯萎"这些断言会随真实运行日期漂移。
freezeToday(DEFAULT_TODAY);

function readJson(file) {
  return JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
}

function setupWx() {
  global.wx = {
    store: {},
    getStorageSync(key) {
      return this.store[key] || "";
    },
    setStorageSync(key, value) {
      this.store[key] = value;
    },
    removeStorageSync(key) {
      delete this.store[key];
    },
    showModal(options) {
      this.lastModal = options;
      if (options && typeof options.success === "function") {
        options.success({ confirm: true, cancel: false });
      }
    },
    switchTab(options) {
      this.lastSwitchTab = options;
    },
    navigateTo(options) {
      this.lastNavigateTo = options;
    },
    showToast() {
      return undefined;
    }
  };
  global.getApp = () => ({
    globalData: {
      storageKeys: {
        entries: "daily-bloom.test.entries",
        garden: "daily-bloom.test.garden",
        settings: "daily-bloom.test.settings",
        pendingEditDate: "daily-bloom.test.pending-edit-date",
        drafts: "daily-bloom.test.drafts",
        cloudConfig: "daily-bloom.test.cloud-config",
        feedback: "daily-bloom.test.feedback"
      }
    }
  });
}

function checkProjectFiles() {
  const app = readJson("app.json");
  const pkg = readJson("package.json");
  readJson("project.config.json");
  readJson("sitemap.json");
  assert.strictEqual(app.pages.length, 5, "expected five pages");
  assert.strictEqual(app.tabBar.list.length, 4, "expected four tab items");
  assert.ok(hasSuite("tests/static-smoke.js"), "expected test suites to include static smoke");
  assert.ok(hasSuite("tests/interaction-smoke.js"), "expected test suites to include interaction smoke");
  assert.ok(hasSuite("tests/plant-perf.js"), "expected test suites to include plant perf smoke");
  assert.strictEqual(pkg.scripts["test:preview"], "node tests/preview-smoke.js", "expected npm test:preview script");
  assert.strictEqual(pkg.scripts["test:static"], "node tests/static-smoke.js", "expected npm test:static script");
  assert.strictEqual(pkg.scripts["test:interaction"], "node tests/interaction-smoke.js", "expected npm test:interaction script");
  assert.strictEqual(pkg.scripts["test:perf"], "node tests/plant-perf.js", "expected npm test:perf script");
  assert.strictEqual(pkg.scripts["test:ui"], "node tests/preview-ui-smoke.js", "expected npm test:ui script");
  assert.strictEqual(pkg.scripts.verify, "node tests/verify.js", "expected npm verify script");
  assert.strictEqual(pkg.scripts["verify:wechat"], "node tests/wechat-preflight.js", "expected npm verify:wechat script");
  assert.strictEqual(pkg.scripts["check:delivery"], "node tests/delivery-check.js", "expected npm check:delivery script");
  assert.strictEqual(pkg.scripts.preview, "node preview/server.js", "expected npm preview script");
  assert.strictEqual(pkg.scripts.start, "node preview/server.js", "expected npm start script");

  ["js", "json", "wxml", "wxss"].forEach((ext) => {
    const file = path.join(root, `components/plant-preview/plant-preview.${ext}`);
    assert.ok(fs.existsSync(file), `missing plant-preview.${ext}`);
  });
  const plantPreviewWxml = fs.readFileSync(path.join(root, "components/plant-preview/plant-preview.wxml"), "utf8");
  const plantPreviewWxss = fs.readFileSync(path.join(root, "components/plant-preview/plant-preview.wxss"), "utf8");
  assert.ok(plantPreviewWxml.includes("plant.state.isEmpty ? 'is-empty'"), "plant-preview should expose empty state class");
  assert.ok(plantPreviewWxml.includes("empty-sprout-label"), "plant-preview empty state should include a visible waiting label");
  assert.ok(plantPreviewWxss.includes(".is-empty.large .plant-shape"), "plant-preview should position empty large plant shape");
  assert.ok(plantPreviewWxss.includes(".empty-sprout-label"), "plant-preview should style the empty waiting label");
  assert.ok(plantPreviewWxss.includes("position: absolute;"), "plant-preview pot should be positioned independently from flex layout");
  assert.ok(plantPreviewWxss.includes("transform: translateX(-50%)"), "plant-preview pot should stay centered");

  app.pages.forEach((page) => {
    ["js", "json", "wxml", "wxss"].forEach((ext) => {
      const file = path.join(root, `${page}.${ext}`);
      assert.ok(fs.existsSync(file), `missing ${page}.${ext}`);
      if (ext === "json") readJson(`${page}.${ext}`);
    });
  });

  ["server.js", "index.html", "app.js", "styles.css"].forEach((file) => {
    assert.ok(fs.existsSync(path.join(root, "preview", file)), `missing preview/${file}`);
  });

  ["pages/home/home.json", "pages/garden/garden.json", "pages/plant/plant.json", "pages/profile/profile.json"].forEach((file) => {
    const json = readJson(file);
    assert.strictEqual(json.usingComponents["plant-preview"], "/components/plant-preview/plant-preview");
  });

  const homeWxml = fs.readFileSync(path.join(root, "pages/home/home.wxml"), "utf8");
  const plantIndex = homeWxml.indexOf("<plant-preview");
  const entryIndex = homeWxml.indexOf('class="entry-panel"');
  const growthIndex = homeWxml.indexOf('class="growth-moment');
  const ambientIndex = homeWxml.indexOf('class="ambient-card');
  assert.ok(plantIndex >= 0, "home should render plant preview");
  assert.ok(entryIndex > plantIndex, "home entry panel should appear immediately after plant preview");
  assert.ok(growthIndex > entryIndex, "home growth moment should not push entry panel below the first task");
  assert.ok(ambientIndex > entryIndex, "home ambient card should not push entry panel below the first task");
}

function checkDocs() {
  const audit = fs.readFileSync(path.join(root, "docs/COMPLETION_AUDIT.md"), "utf8");
  const dynamicAudit = fs.readFileSync(path.join(root, "docs/DYNAMIC_INTERACTION_AUDIT.md"), "utf8");
  const testPlan = fs.readFileSync(path.join(root, "docs/TEST_PLAN.md"), "utf8");
  const techPlan = fs.readFileSync(path.join(root, "docs/TECH_PLAN.md"), "utf8");
  const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
  const checklist = fs.readFileSync(path.join(root, "docs/INTERFACE_CHECKLIST.md"), "utf8");
  const product = fs.readFileSync(path.join(root, "PRODUCT.md"), "utf8");
  const design = fs.readFileSync(path.join(root, "DESIGN.md"), "utf8");
  const designSidecar = readJson(".impeccable/design.json");
  assert.ok(audit.includes("本地原型已完成"), "completion audit should state local completion");
  assert.ok(audit.includes("微信开发者工具"), "completion audit should keep true runtime blocker visible");
  assert.ok(audit.includes("npm run verify"), "completion audit should include full verification command");
  assert.ok(audit.includes("npm run check:delivery"), "completion audit should include delivery check command");
  assert.ok(audit.includes("植物生成性能基准"), "completion audit should include plant performance evidence");
  assert.ok(dynamicAudit.includes("不是静态页面集合"), "dynamic audit should state pages are interactive");
  assert.ok(dynamicAudit.includes("轻触小花"), "dynamic audit should cover plant touch feedback");
  assert.ok(dynamicAudit.includes("npm run test:interaction"), "dynamic audit should include semantic interaction smoke");
  assert.ok(dynamicAudit.includes("npm run test:ui"), "dynamic audit should include browser interaction verification");
  assert.ok(testPlan.includes("npm run test:perf"), "test plan should document plant performance smoke");
  assert.ok(testPlan.includes("npm run check:delivery"), "test plan should document delivery check");
  assert.ok(techPlan.includes("npm run test:perf"), "tech plan should document plant performance benchmark");
  assert.ok(readme.includes("npm run test:perf"), "README should document plant performance benchmark");
  assert.ok(readme.includes("npm run check:delivery"), "README should document delivery check");
  assert.ok(product.includes("## Register"), "PRODUCT.md missing register");
  assert.ok(product.includes("product"), "PRODUCT.md should define product register");
  assert.ok(design.includes("## 1. Overview"), "DESIGN.md missing overview");
  assert.ok(design.includes("## 6. Do's and Don'ts"), "DESIGN.md missing guardrails");
  assert.strictEqual(designSidecar.schemaVersion, 2);
  [
    "wx.login(Object object)",
    "wx.cloud.init",
    "db.collection(collectionName).get()",
    "wx.cloud.callFunction(object)",
    "/wxa/msg_sec_check",
    "/wxa/media_check_async",
    "wx.requestSubscribeMessage(Object object)",
    "api_sendmessage.html",
    "onShareAppMessage",
    "wx.saveImageToPhotosAlbum(Object object)"
  ].forEach((needle) => {
    assert.ok(checklist.includes(needle), `interface checklist missing ${needle}`);
  });
}

function checkServices() {
  setupWx();
  const plant = require("../utils/plant");
  const guard = require("../utils/contentGuard");
  const entryService = require("../services/entryService");
  const gardenService = require("../services/gardenService");
  const contentSafetyService = require("../services/contentSafetyService");
  const communitySafetyService = require("../services/communitySafetyService");
  const gardenVibeService = require("../services/gardenVibeService");
  const themeGardenService = require("../services/themeGardenService");
  const gardenInteractionService = require("../services/gardenInteractionService");
  const gardenSortService = require("../services/gardenSortService");
  const commentPreviewService = require("../services/commentPreviewService");
  const commentCareService = require("../services/commentCareService");
  const settingsService = require("../services/settingsService");
  const backupService = require("../services/backupService");
  const shareService = require("../services/shareService");
  const publicPreviewService = require("../services/publicPreviewService");
  const publicStatusService = require("../services/publicStatusService");
  const publicTraceService = require("../services/publicTraceService");
  const draftPreviewService = require("../services/draftPreviewService");
  const plantIdentityService = require("../services/plantIdentityService");
  const plantGeneInsightService = require("../services/plantGeneInsightService");
  const plantTimelineService = require("../services/plantTimelineService");
  const plantNextGrowthService = require("../services/plantNextGrowthService");
  const plantLanguageService = require("../services/plantLanguageService");
  const plantReplyService = require("../services/plantReplyService");
  const growthMomentService = require("../services/growthMomentService");
  const milestoneService = require("../services/milestoneService");
  const plantAlbumService = require("../services/plantAlbumService");
  const reminderPreviewService = require("../services/reminderPreviewService");
  const dataStatusService = require("../services/dataStatusService");
  const carePlanService = require("../services/carePlanService");
  const profileGuideService = require("../services/profileGuideService");
  const privacyNestService = require("../services/privacyNestService");
  const draftService = require("../services/draftService");
  const draftBasketService = require("../services/draftBasketService");
  const entryDateContextService = require("../services/entryDateContextService");
  const writingPromptService = require("../services/writingPromptService");
  const ambientSceneService = require("../services/ambientSceneService");
  const potDecorationService = require("../services/potDecorationService");
  const weeklyReviewService = require("../services/weeklyReviewService");
  const monthlyReviewService = require("../services/monthlyReviewService");
  const monthlyRhythmService = require("../services/monthlyRhythmService");
  const memoryCapsuleService = require("../services/memoryCapsuleService");
  const monthlyLetterService = require("../services/monthlyLetterService");
  const memoryEchoService = require("../services/memoryEchoService");
  const historyActionService = require("../services/historyActionService");
  const cloudModeService = require("../services/cloud/cloudModeService");
  const feedbackService = require("../services/feedbackService");

  assert.strictEqual(plant.ALGORITHM_VERSION, "plant-v1");
  assert.strictEqual(guard.validateEntryText("").ok, false);
  assert.strictEqual(guard.validateCommentText("好可爱").ok, true);
  assert.strictEqual(guard.validateCommentText("广告").ok, false);
  assert.strictEqual(guard.COMMENT_MAX_LENGTH, 60);
  const emptyCommentPreview = commentPreviewService.buildCommentPreview("");
  assert.strictEqual(emptyCommentPreview.version, commentPreviewService.COMMENT_PREVIEW_VERSION);
  assert.strictEqual(emptyCommentPreview.state, "empty");
  assert.strictEqual(emptyCommentPreview.canSend, false);
  const readyCommentPreview = commentPreviewService.buildCommentPreview("好温柔的一朵小花");
  assert.strictEqual(readyCommentPreview.state, "ready");
  assert.strictEqual(readyCommentPreview.canSend, true);
  assert.strictEqual(commentPreviewService.buildCommentPreview("广告").state, "blocked");
  assert.strictEqual(commentPreviewService.buildCommentPreview("a".repeat(61)).canSend, false);
  assert.strictEqual(feedbackService.buildFeedbackCenter().version, feedbackService.FEEDBACK_VERSION);
  assert.strictEqual(feedbackService.buildFeedbackCenter().total, 0);
  const shortFeedback = feedbackService.addFeedback({ message: "短" }, { activeView: "home" });
  assert.strictEqual(shortFeedback.ok, false);
  const addedFeedback = feedbackService.addFeedback({
    page: "garden",
    severity: "major",
    tester: "服务测试",
    device: "node",
    message: "花园页评论后成功反馈可以再明显一点。",
    steps: "进入花园，输入评论，点击发送。",
    expected: "评论列表马上出现内容。",
    actual: "内容出现了，但成功状态不够醒目。"
  }, {
    activeView: "garden",
    totalEntries: 2,
    plantState: "正在生长"
  });
  assert.strictEqual(addedFeedback.ok, true);
  assert.strictEqual(addedFeedback.feedback.total, 1);
  assert.strictEqual(addedFeedback.item.pageLabel, "花园");
  assert.strictEqual(feedbackService.exportFeedbackText().indexOf(feedbackService.FEEDBACK_EXPORT_VERSION) >= 0, true);
  assert.strictEqual(feedbackService.clearFeedback().length, 0);
  const idleCommentCare = commentCareService.buildCommentCareGuide(null, emptyCommentPreview);
  assert.strictEqual(idleCommentCare.version, commentCareService.COMMENT_CARE_VERSION);
  assert.strictEqual(idleCommentCare.state, "idle");
  assert.strictEqual(idleCommentCare.chips.length, 3);
  const readyCommentCare = commentCareService.buildCommentCareGuide({
    owner: "咖啡星球",
    identity: { name: "拿铁叶" },
    status: contentSafetyService.STATUS.VISIBLE,
    comments: []
  }, readyCommentPreview);
  assert.strictEqual(readyCommentCare.state, "ready");
  assert.strictEqual(readyCommentCare.tone, "ready");
  const blockedCommentCare = commentCareService.buildCommentCareGuide({
    owner: "咖啡星球",
    status: contentSafetyService.STATUS.VISIBLE,
    comments: []
  }, commentPreviewService.buildCommentPreview("广告"));
  assert.strictEqual(blockedCommentCare.state, "blocked");
  assert.strictEqual(blockedCommentCare.tone, "warning");
  const reportedCommentCare = commentCareService.buildCommentCareGuide({
    owner: "复查小花",
    status: contentSafetyService.STATUS.REPORTED,
    comments: []
  }, emptyCommentPreview, { filterMode: "reported" });
  assert.strictEqual(reportedCommentCare.state, "careful");
  assert.ok(reportedCommentCare.note.indexOf("本地") >= 0);
  const emptyDraftPreview = draftPreviewService.buildDraftPreview("");
  assert.strictEqual(emptyDraftPreview.version, draftPreviewService.DRAFT_PREVIEW_VERSION);
  assert.strictEqual(emptyDraftPreview.state, "empty");
  assert.strictEqual(emptyDraftPreview.canSave, false);
  const readyDraftPreview = draftPreviewService.buildDraftPreview("喝了一杯好喝的咖啡");
  assert.strictEqual(readyDraftPreview.state, "ready");
  assert.strictEqual(readyDraftPreview.canSave, true);
  assert.ok(readyDraftPreview.colors.length >= 4);
  assert.strictEqual(draftPreviewService.buildDraftPreview("广告").state, "needsMore");

  assert.strictEqual(settingsService.hasAcknowledgedWelcome(), false);
  assert.strictEqual(settingsService.acknowledgeWelcome().welcomeAcknowledged, true);
  settingsService.updateSettings({ welcomeAcknowledged: false });
  assert.strictEqual(settingsService.isPlantReplyEnabled(), true);

  const settings = settingsService.updateSettings({
    privacyDefault: "public",
    displayName: "  小盆友  ",
    gentleWilt: false,
    plantReplyEnabled: true,
    reminderEnabled: true,
    reminderTime: "22:10"
  });
  assert.strictEqual(settings.privacyDefault, "public");
  assert.strictEqual(settings.displayName, "小盆友");
  assert.strictEqual(settingsService.getDisplayName(settings), "小盆友");
  assert.strictEqual(settingsService.updateSettings({ displayName: "abcdefghijklmnop" }).displayName.length, settingsService.DISPLAY_NAME_MAX_LENGTH);
  assert.strictEqual(settingsService.updateSettings({ displayName: "   " }).displayName, "我");
  settingsService.updateSettings({ displayName: "小盆友" });
  assert.strictEqual(settings.plantReplyEnabled, true);
  assert.strictEqual(settingsService.isPlantReplyEnabled(settings), true);
  assert.strictEqual(settings.reminderTime, "22:10");
  assert.strictEqual(cloudModeService.getCloudConfig().mode, "local");
  assert.strictEqual(cloudModeService.getRuntimeStatus().ready, false);
  const localCloudReadiness = cloudModeService.buildCloudReadiness();
  assert.strictEqual(localCloudReadiness.version, cloudModeService.READINESS_VERSION);
  assert.strictEqual(localCloudReadiness.reason, "cloud_disabled");
  assert.strictEqual(localCloudReadiness.chips.length, 4);
  assert.strictEqual(localCloudReadiness.steps.length, 4);
  assert.strictEqual(cloudModeService.saveCloudConfig({ enabled: true }).reason, "missing_env_id");
  assert.strictEqual(cloudModeService.buildCloudReadiness().tone, "warning");
  cloudModeService.saveCloudConfig({ enabled: true, envId: "daily-bloom-test" });
  assert.strictEqual(cloudModeService.getRuntimeStatus().reason, "missing_wx_cloud_api");
  const missingApiReadiness = cloudModeService.buildCloudReadiness();
  assert.strictEqual(missingApiReadiness.reason, "missing_wx_cloud_api");
  assert.ok(missingApiReadiness.chips.find((item) => item.key === "env").value.indexOf("daily-bloom-test") >= 0);
  assert.strictEqual(
    cloudModeService.getRuntimeStatus({
      cloud: {
        init() {},
        callFunction() {},
        database() {}
      }
    }).ready,
    true
  );
  const readyCloudReadiness = cloudModeService.buildCloudReadiness(cloudModeService.getRuntimeStatus({
    cloud: {
      init() {},
      callFunction() {},
      database() {}
    }
  }));
  assert.strictEqual(readyCloudReadiness.ready, true);
  assert.strictEqual(readyCloudReadiness.tone, "cloud");
  assert.strictEqual(cloudModeService.buildUnavailableResult("syncEntries").recoverable, true);

  gardenService.clearGarden();
  const readOnlyDataStatus = dataStatusService.buildDataStatus([], settingsService.getSettings(), {
    draftCount: 0,
    runtime: cloudModeService.getRuntimeStatus()
  });
  assert.strictEqual(readOnlyDataStatus.version, dataStatusService.DATA_STATUS_VERSION);
  assert.strictEqual(gardenService.getStoredBlooms().length, 0);
  assert.strictEqual(backupService.createBackup().garden.length, 0);
  assert.strictEqual(gardenService.getStoredBlooms().length, 0);
  assert.strictEqual(gardenService.unpublishMine().length, 0);
  assert.strictEqual(gardenService.getStoredBlooms().length, 0);
  let readOnlyProfileDefinition = null;
  global.Page = (definition) => {
    readOnlyProfileDefinition = definition;
  };
  delete require.cache[require.resolve("../pages/profile/profile.js")];
  require("../pages/profile/profile.js");
  const readOnlyProfilePage = Object.assign({}, readOnlyProfileDefinition, {
    data: Object.assign({}, readOnlyProfileDefinition.data),
    setData(patch) {
      this.data = Object.assign({}, this.data, patch);
    }
  });
  assert.strictEqual(readOnlyProfilePage.getPublicCount(), 0);
  assert.strictEqual(gardenService.getStoredBlooms().length, 0);
  assert.strictEqual(gardenService.getBlooms().filter((item) => item.id.indexOf("demo-") === 0).length, 3);
  gardenService.clearGarden();

  draftService.clearAllDrafts();
  draftService.saveDraft("2026-06-30", "想写一件还没保存的小事");
  assert.strictEqual(draftService.getDraftText("2026-06-30"), "想写一件还没保存的小事");
  assert.strictEqual(draftService.getDraftCount(), 1);
  const draftBasket = draftBasketService.buildDraftBasket();
  assert.strictEqual(draftBasket.version, draftBasketService.DRAFT_BASKET_VERSION);
  assert.strictEqual(draftBasket.total, 1);
  assert.strictEqual(draftBasket.visibleItems[0].date, "2026-06-30");
  draftService.saveDraft("2026-06-30", "   ");
  assert.strictEqual(draftService.getDraftText("2026-06-30"), "");
  assert.strictEqual(draftService.getDraftCount(), 0);
  assert.strictEqual(draftBasketService.buildDraftBasket().hasDrafts, false);

  entryService.saveEntry("喝了一杯好喝的咖啡", "2026-06-29");
  entryService.saveEntry("看到一只很肥的小猫", "2026-06-30");
  const entries = entryService.getEntries();
  assert.strictEqual(entries.length, 2);
  assert.strictEqual(entries[0].algorithmVersion, plant.ALGORITHM_VERSION);
  assert.strictEqual(typeof entries[0].textHash, "number");
  plant.clearPlantCache();
  const cachedPlant = plant.buildPlant(entries, "2026-06-30");
  const cachedPlantAgain = plant.buildPlant(entries.slice().reverse(), "2026-06-30");
  assert.strictEqual(cachedPlantAgain, cachedPlant);
  assert.strictEqual(plant.getPlantCacheInfo().size, 1);
  const futurePlant = plant.buildPlant(entries, "2026-07-03");
  assert.notStrictEqual(futurePlant, cachedPlant);
  assert.strictEqual(futurePlant.state.isWilted, true);
  assert.strictEqual(plant.getPlantCacheInfo().size, 2);
  const stats = entryService.getStats("2026-06-30");
  const identity = plantIdentityService.buildPlantIdentity(stats.plant, stats);
  const sameIdentity = plantIdentityService.buildPlantIdentity(stats.plant, stats);
  const futureStats = entryService.getStats("2026-07-03");
  const futureIdentity = plantIdentityService.buildPlantIdentity(futureStats.plant, futureStats);
  assert.strictEqual(identity.version, plantIdentityService.IDENTITY_VERSION);
  assert.strictEqual(identity.name, sameIdentity.name);
  assert.strictEqual(identity.code, sameIdentity.code);
  assert.strictEqual(futureIdentity.name, identity.name);
  assert.strictEqual(futureIdentity.code, identity.code);
  assert.ok(identity.discoveryText.indexOf(identity.name) >= 0);
  const emptyPlantLanguage = plantLanguageService.buildPlantLanguage(plant.buildPlant([]), null, { totalEntries: 0 }, []);
  assert.strictEqual(emptyPlantLanguage.version, plantLanguageService.PLANT_LANGUAGE_VERSION);
  assert.strictEqual(emptyPlantLanguage.state, "empty");
  assert.strictEqual(emptyPlantLanguage.chips.length, 3);
  const readyPlantLanguage = plantLanguageService.buildPlantLanguage(stats.plant, identity, stats, entries);
  assert.strictEqual(readyPlantLanguage.state, "ready");
  assert.strictEqual(readyPlantLanguage.chips.length, 3);
  assert.ok(readyPlantLanguage.message.indexOf(identity.name) >= 0);
  assert.ok(readyPlantLanguage.note.indexOf("AI") >= 0);
  const wiltedPlantLanguage = plantLanguageService.buildPlantLanguage(futureStats.plant, futureIdentity, futureStats, entries);
  assert.strictEqual(wiltedPlantLanguage.state, "wilted");
  assert.ok(wiltedPlantLanguage.message.indexOf("惩罚") >= 0);
  const entryReply = plantReplyService.buildReplyForEntry(entries[1], stats.plant, identity, { isBackfill: true });
  assert.strictEqual(entryReply.version, plantReplyService.REPLY_VERSION);
  assert.ok(entryReply.text.indexOf(identity.name) >= 0);
  assert.ok(entryReply.chips.indexOf("补写") >= 0);
  assert.strictEqual(plantReplyService.buildLatestReply(entries, stats.plant, identity).meta.indexOf("2026-06-30") >= 0, true);
  const emptyGrowthMoment = growthMomentService.buildGrowthMoment(null, plant.buildPlant([]));
  assert.strictEqual(emptyGrowthMoment.version, growthMomentService.GROWTH_MOMENT_VERSION);
  assert.strictEqual(emptyGrowthMoment.state, "empty");
  assert.strictEqual(emptyGrowthMoment.chips.length, 3);
  const readyGrowthMoment = growthMomentService.buildGrowthMoment(entries[1], stats.plant);
  assert.strictEqual(readyGrowthMoment.state, "ready");
  assert.strictEqual(readyGrowthMoment.chips.length, 3);
  assert.ok(readyGrowthMoment.colors.length >= 4);
  assert.ok(readyGrowthMoment.note.indexOf("本地") >= 0);
  const backfillGrowthMoment = growthMomentService.buildGrowthMoment(entries[0], stats.plant, { isBackfill: true });
  assert.strictEqual(backfillGrowthMoment.state, "backfill");
  const recoveredGrowthMoment = growthMomentService.buildGrowthMoment(entries[1], stats.plant, { wasWilted: true });
  assert.strictEqual(recoveredGrowthMoment.state, "recovered");
  const emptyPublicPreview = publicPreviewService.buildPublicPreview([], settings);
  assert.strictEqual(emptyPublicPreview.canPublish, false);
  assert.strictEqual(emptyPublicPreview.version, publicPreviewService.PREVIEW_VERSION);
  assert.strictEqual(emptyPublicPreview.state, "empty");
  const emptyPublicStatus = publicStatusService.buildPublicStatus([], [], settings);
  assert.strictEqual(emptyPublicStatus.version, publicStatusService.PUBLIC_STATUS_VERSION);
  assert.strictEqual(emptyPublicStatus.state, "empty");
  const localRuntime = {
    mode: "local",
    envId: "",
    docsVersion: cloudModeService.DOCS_VERSION,
    hasCloudApi: false,
    ready: false,
    reason: "cloud_disabled"
  };
  const emptyPrivacyNest = privacyNestService.buildPrivacyNest(
    dataStatusService.buildDataStatus([], settings, { draftCount: 0, blooms: [], runtime: localRuntime }),
    emptyPublicStatus,
    cloudModeService.buildCloudReadiness(localRuntime),
    draftBasketService.buildDraftBasket({})
  );
  assert.strictEqual(emptyPrivacyNest.version, privacyNestService.PRIVACY_NEST_VERSION);
  assert.strictEqual(emptyPrivacyNest.state, "empty");
  assert.strictEqual(emptyPrivacyNest.primaryAction.action, "goHome");
  const emptyProfileGuide = profileGuideService.buildProfileGuide({
    stats: { totalDays: 0, plant: plant.buildPlant([]) },
    draftBasket: draftBasketService.buildDraftBasket({}),
    publicStatus: emptyPublicStatus,
    reminderPreview: reminderPreviewService.buildReminderPreview(settings, entryService.buildCareSummary([]))
  });
  assert.strictEqual(emptyProfileGuide.version, profileGuideService.PROFILE_GUIDE_VERSION);
  assert.strictEqual(emptyProfileGuide.state, "empty");
  assert.strictEqual(emptyProfileGuide.primaryAction.action, "goHome");
  const publicPreview = publicPreviewService.buildPublicPreview(entries, { privacyDefault: "private", displayName: "小盆友" });
  assert.strictEqual(publicPreview.canPublish, true);
  assert.strictEqual(publicPreview.state, "ready");
  assert.strictEqual(publicPreview.tone, "ready");
  assert.strictEqual(publicPreview.visibleFields.length, 5);
  assert.strictEqual(publicPreview.displayName, "小盆友");
  assert.strictEqual(publicPreview.visibleFields[0].value, "小盆友");
  assert.strictEqual(publicPreview.identityCode, identity.code);
  assert.ok(publicPreview.modalContent.indexOf("2026-06-30") >= 0);
  assert.ok(publicPreview.modalContent.indexOf("小盆友") >= 0);
  assert.ok(publicPreview.warningText.indexOf("不会公开") >= 0);
  assert.ok(publicPreviewService.trimNote("a".repeat(80)).length <= publicPreviewService.MAX_NOTE_PREVIEW_LENGTH + 3);
  const blockedPublicPreview = publicPreviewService.buildPublicPreview([
    Object.assign({}, entries[1], { text: "广告" })
  ], { displayName: "小盆友" });
  assert.strictEqual(blockedPublicPreview.canPublish, false);
  assert.strictEqual(blockedPublicPreview.state, "blocked");
  assert.strictEqual(blockedPublicPreview.tone, "blocked");
  assert.ok(blockedPublicPreview.warningText.indexOf("暂时不能") >= 0);
  const privatePublicStatus = publicStatusService.buildPublicStatus(entries, [], { displayName: "小盆友" });
  assert.strictEqual(privatePublicStatus.state, "private");
  assert.ok(privatePublicStatus.message.indexOf("可见字段") >= 0);
  const draftPrivacyNest = privacyNestService.buildPrivacyNest(
    dataStatusService.buildDataStatus(entries, settings, { draftCount: 1, blooms: [], runtime: localRuntime }),
    privatePublicStatus,
    cloudModeService.buildCloudReadiness(localRuntime),
    draftBasketService.buildDraftBasket({
      "2026-06-30": { text: "写到一半的小事", updatedAt: "2026-07-01T08:00:00.000Z" }
    })
  );
  assert.strictEqual(draftPrivacyNest.state, "draft");
  assert.strictEqual(draftPrivacyNest.primaryAction.action, "openBackup");
  const draftProfileGuide = profileGuideService.buildProfileGuide({
    stats,
    draftBasket: draftBasketService.buildDraftBasket({
      "2026-06-30": { text: "写到一半的小事", updatedAt: "2026-07-01T08:00:00.000Z" }
    }),
    publicStatus: privatePublicStatus,
    reminderPreview: reminderPreviewService.buildReminderPreview(settings, entryService.buildCareSummary(entries))
  });
  assert.strictEqual(draftProfileGuide.state, "draft");
  assert.strictEqual(draftProfileGuide.primaryAction.action, "continueDraft");
  assert.strictEqual(draftProfileGuide.primaryAction.date, "2026-06-30");
  const privatePublicTrace = publicTraceService.buildPublicTrace(entries, []);
  assert.strictEqual(privatePublicTrace.version, publicTraceService.PUBLIC_TRACE_VERSION);
  assert.strictEqual(privatePublicTrace.state, "private");
  assert.strictEqual(privatePublicTrace.actions[0].key, "goHome");
  assert.strictEqual(publicTraceService.decorateEntries(entries, privatePublicTrace).filter((item) => item.publicTrace).length, 0);
  const normalDeleteCopy = historyActionService.buildDeleteEntryCopy(entries[0]);
  assert.strictEqual(normalDeleteCopy.version, historyActionService.HISTORY_ACTION_VERSION);
  assert.strictEqual(normalDeleteCopy.tone, "normal");
  const publicDeleteCopy = historyActionService.buildDeleteEntryCopy({
    publicTrace: { label: "公开快照" }
  });
  assert.strictEqual(publicDeleteCopy.tone, "public");
  assert.strictEqual(publicDeleteCopy.confirmText, "只删本机记录");
  assert.ok(publicDeleteCopy.content.indexOf("不会自动收回") >= 0);
  const coffeeSearch = entryService.searchEntries(entries, { viewMode: "all", query: "咖啡" });
  assert.strictEqual(coffeeSearch.total, 1);
  assert.strictEqual(coffeeSearch.entries[0].date, "2026-06-29");
  const emptyMonthSearch = entryService.searchEntries(entries, { viewMode: "month", month: "2026-05", query: "咖啡" });
  assert.strictEqual(emptyMonthSearch.total, 0);
  const moodFilters = entryService.getMoodFilters(entries);
  assert.ok(moodFilters.length > 0);
  const moodSearch = entryService.searchEntries(entries, { viewMode: "all", moodLabel: moodFilters[0].label });
  assert.ok(moodSearch.total >= 1);
  assert.strictEqual(entryService.getStats("2026-06-30").streak, 2);
  assert.ok(entryService.getStats("2026-06-30").topMoodLabel.length > 0);
  const milestones = milestoneService.buildMilestoneOverview(entryService.getStats("2026-06-30"), { publicCount: 0 });
  assert.strictEqual(milestones.totalCount, milestoneService.MILESTONE_DEFS.length);
  assert.strictEqual(milestones.items.find((item) => item.key === "first-seed").done, true);
  assert.strictEqual(milestones.items.find((item) => item.key === "three-day-sprout").done, false);
  assert.strictEqual(milestones.nextMilestone.key, "three-day-sprout");
  assert.ok(milestones.encouragement.indexOf("三日新芽") >= 0);
  const plantAlbum = plantAlbumService.buildPlantAlbum(entries, entryService.getStats("2026-06-30"), { publicCount: 0 });
  assert.strictEqual(plantAlbum.version, plantAlbumService.ALBUM_VERSION);
  assert.strictEqual(plantAlbum.totalCount, plantAlbumService.ALBUM_DEFS.length);
  assert.strictEqual(plantAlbum.items.find((item) => item.key === "first-leaf").done, true);
  assert.strictEqual(plantAlbum.items.find((item) => item.key === "public-bloom").done, false);
  assert.ok(plantAlbum.unlockedCount >= 1);
  assert.ok(plantAlbum.nextItem);
  const emptyPotDecoration = potDecorationService.buildPotDecoration({ totalEntries: 0, totalDays: 0, streak: 0 });
  assert.strictEqual(emptyPotDecoration.version, potDecorationService.POT_DECORATION_VERSION);
  assert.strictEqual(emptyPotDecoration.unlockedCount, 0);
  assert.strictEqual(emptyPotDecoration.visibleItems.length, 0);
  assert.strictEqual(emptyPotDecoration.nextItem.key, "seed");
  const potDecoration = potDecorationService.buildPotDecoration(entryService.getStats("2026-06-30"), { publicCount: 1 });
  assert.strictEqual(potDecoration.totalCount, 4);
  assert.ok(potDecoration.visibleItems.find((item) => item.key === "seed"));
  assert.ok(potDecoration.visibleItems.find((item) => item.key === "public"));
  assert.strictEqual(potDecoration.items.find((item) => item.key === "collector").done, false);
  const emptyNextGrowth = plantNextGrowthService.buildNextGrowthGuide(
    { totalEntries: 0, totalDays: 0, streak: 0, plant: plant.buildPlant([]) },
    plantAlbumService.buildPlantAlbum([], { totalEntries: 0, totalDays: 0, plant: plant.buildPlant([]) }),
    emptyPotDecoration
  );
  assert.strictEqual(emptyNextGrowth.version, plantNextGrowthService.NEXT_GROWTH_VERSION);
  assert.strictEqual(emptyNextGrowth.state, "empty");
  assert.strictEqual(emptyNextGrowth.prompts.length, 3);
  const nextGrowth = plantNextGrowthService.buildNextGrowthGuide(entryService.getStats("2026-06-30"), plantAlbum, potDecoration);
  assert.strictEqual(nextGrowth.version, plantNextGrowthService.NEXT_GROWTH_VERSION);
  assert.strictEqual(nextGrowth.state, "growing");
  assert.strictEqual(nextGrowth.chips.length, 3);
  assert.ok(nextGrowth.note.indexOf("AI") >= 0);
  const matureNextGrowth = plantNextGrowthService.buildNextGrowthGuide({
    totalEntries: 6,
    totalDays: 5,
    plant: { stage: 5 }
  }, { nextItem: null }, { nextItem: null });
  assert.strictEqual(matureNextGrowth.state, "mature");
  const emptyPlantTimeline = plantTimelineService.buildPlantTimeline([]);
  assert.strictEqual(emptyPlantTimeline.version, plantTimelineService.TIMELINE_VERSION);
  assert.strictEqual(emptyPlantTimeline.hasEntries, false);
  assert.strictEqual(emptyPlantTimeline.items.length, 0);
  const plantTimeline = plantTimelineService.buildPlantTimeline(entries);
  assert.strictEqual(plantTimeline.version, plantTimelineService.TIMELINE_VERSION);
  assert.strictEqual(plantTimeline.hasEntries, true);
  assert.strictEqual(plantTimeline.total, 2);
  assert.strictEqual(plantTimeline.items.length, 2);
  assert.strictEqual(plantTimeline.items[0].isLatest, true);
  const emptyGeneInsight = plantGeneInsightService.buildPlantGeneInsight(plant.buildPlant([]), []);
  assert.strictEqual(emptyGeneInsight.version, plantGeneInsightService.GENE_INSIGHT_VERSION);
  assert.strictEqual(emptyGeneInsight.hasEntries, false);
  const geneInsight = plantGeneInsightService.buildPlantGeneInsight(stats.plant, entries);
  assert.strictEqual(geneInsight.version, plantGeneInsightService.GENE_INSIGHT_VERSION);
  assert.strictEqual(geneInsight.hasEntries, true);
  assert.strictEqual(geneInsight.chips.length, 4);
  assert.ok(geneInsight.notes.find((item) => item.indexOf("AI") >= 0));
  const dataStatus = dataStatusService.buildDataStatus(entries, settings, {
    blooms: [{ id: "mine" }],
    draftCount: 2,
    runtime: { ready: false, reason: "cloud_disabled" }
  });
  assert.strictEqual(dataStatus.version, dataStatusService.DATA_STATUS_VERSION);
  assert.strictEqual(dataStatus.privacyDefault, "public");
  assert.strictEqual(dataStatus.chips.length, 4);
  assert.ok(dataStatus.summaryText.indexOf("2 份草稿") >= 0);
  assert.ok(dataStatus.notes.find((item) => item.indexOf("花园展示名：小盆友") >= 0));
  assert.ok(dataStatus.notes.find((item) => item.indexOf("备份格式") >= 0));
  const emptyCare = entryService.buildCareSummary([], "2026-06-30");
  assert.strictEqual(emptyCare.tone, "empty");
  assert.strictEqual(emptyCare.waterLevel, 0);
  const emptyCarePlan = carePlanService.buildCarePlan(emptyCare, []);
  assert.strictEqual(emptyCarePlan.version, carePlanService.CARE_PLAN_VERSION);
  assert.strictEqual(emptyCarePlan.tone, "empty");
  assert.strictEqual(emptyCarePlan.tasks.length, 3);
  const hydratedCare = entryService.buildCareSummary(entries, "2026-06-30");
  assert.strictEqual(hydratedCare.tone, "hydrated");
  assert.strictEqual(hydratedCare.hasTodayEntry, true);
  assert.strictEqual(hydratedCare.streak, 2);
  const hydratedCarePlan = carePlanService.buildCarePlan(hydratedCare, entries);
  assert.strictEqual(hydratedCarePlan.tone, "hydrated");
  assert.strictEqual(hydratedCarePlan.tasks[0].done, true);
  assert.strictEqual(entryService.getCareSummary("2026-06-30").tone, "hydrated");
  assert.strictEqual(ambientSceneService.getSeason("2026-06-30"), "summer");
  const emptyAmbientScene = ambientSceneService.buildAmbientScene({
    today: "2026-06-30",
    entries: [],
    careSummary: emptyCare
  });
  assert.strictEqual(emptyAmbientScene.version, ambientSceneService.AMBIENT_SCENE_VERSION);
  assert.strictEqual(emptyAmbientScene.tone, "empty");
  assert.strictEqual(emptyAmbientScene.season, "summer");
  assert.strictEqual(emptyAmbientScene.chips.length, 4);
  const hydratedAmbientScene = ambientSceneService.buildAmbientScene({
    today: "2026-06-30",
    entries,
    careSummary: hydratedCare
  });
  assert.strictEqual(hydratedAmbientScene.tone, "hydrated");
  assert.strictEqual(hydratedAmbientScene.chips.find((item) => item.key === "count").value, "2 天");
  assert.strictEqual(reminderPreviewService.normalizeTime("bad"), reminderPreviewService.DEFAULT_TIME);
  const disabledReminderAuth = reminderPreviewService.buildReminderAuthGuide({ reminderEnabled: false, reminderTime: "20:00" }, global.wx);
  assert.strictEqual(disabledReminderAuth.version, reminderPreviewService.AUTH_VERSION);
  assert.strictEqual(disabledReminderAuth.reason, "disabled");
  assert.strictEqual(disabledReminderAuth.canRequest, false);
  assert.strictEqual(disabledReminderAuth.chips.length, 4);
  const missingApiReminderAuth = reminderPreviewService.buildReminderAuthGuide({ reminderEnabled: true, reminderTime: "20:00" }, global.wx);
  assert.strictEqual(missingApiReminderAuth.reason, "missing_api");
  assert.strictEqual(missingApiReminderAuth.steps.length, 4);
  const missingTemplateReminderAuth = reminderPreviewService.buildReminderAuthGuide(
    { reminderEnabled: true, reminderTime: "20:00" },
    { requestSubscribeMessage() {} }
  );
  assert.strictEqual(missingTemplateReminderAuth.reason, "missing_template");
  const readyReminderAuth = reminderPreviewService.buildReminderAuthGuide(
    { reminderEnabled: true, reminderTime: "20:00" },
    { requestSubscribeMessage() {} },
    { templateId: "template-test" }
  );
  assert.strictEqual(readyReminderAuth.canRequest, true);
  const disabledReminder = reminderPreviewService.buildReminderPreview({ reminderEnabled: false, reminderTime: "20:00" }, hydratedCare, "2026-06-30");
  assert.strictEqual(disabledReminder.enabled, false);
  assert.strictEqual(disabledReminder.nextDateLabel, "未安排");
  const enabledReminder = reminderPreviewService.buildReminderPreview({ reminderEnabled: true, reminderTime: "22:10" }, hydratedCare, "2026-06-30");
  assert.strictEqual(enabledReminder.enabled, true);
  assert.strictEqual(enabledReminder.nextDate, "2026-07-01");
  assert.strictEqual(enabledReminder.nextDateLabel, "明天");
  assert.strictEqual(enabledReminder.nextTime, "22:10");
  const warningCare = entryService.buildCareSummary(entries, "2026-07-02");
  assert.strictEqual(warningCare.tone, "warning");
  assert.strictEqual(warningCare.daysUntilWilt, 1);
  assert.strictEqual(carePlanService.buildCarePlan(warningCare, entries).tone, "warning");
  assert.strictEqual(reminderPreviewService.buildReminderPreview({ reminderEnabled: true, reminderTime: "07:30" }, warningCare, "2026-07-02").tone, "warning");
  const wiltedCare = entryService.buildCareSummary(entries, "2026-07-03");
  assert.strictEqual(wiltedCare.tone, "wilted");
  assert.strictEqual(wiltedCare.waterLevel, 0);
  assert.strictEqual(carePlanService.buildCarePlan(wiltedCare, entries).primaryAction, "补写让它恢复");
  const todayDateContext = entryDateContextService.buildEntryDateContext({
    entryDate: "2026-06-30",
    today: "2026-06-30",
    careSummary: hydratedCare
  });
  assert.strictEqual(todayDateContext.version, entryDateContextService.DATE_CONTEXT_VERSION);
  assert.strictEqual(todayDateContext.mode, "today");
  const editDateContext = entryDateContextService.buildEntryDateContext({
    entryDate: "2026-06-30",
    today: "2026-06-30",
    existingEntry: entries[1],
    careSummary: hydratedCare
  });
  assert.strictEqual(editDateContext.mode, "edit");
  const draftDateContext = entryDateContextService.buildEntryDateContext({
    entryDate: "2026-07-01",
    today: "2026-07-01",
    draftText: "晚点继续写",
    careSummary: hydratedCare
  });
  assert.strictEqual(draftDateContext.mode, "draft");
  const backfillDateContext = entryDateContextService.buildEntryDateContext({
    entryDate: "2026-06-28",
    today: "2026-07-03",
    careSummary: wiltedCare
  });
  assert.strictEqual(backfillDateContext.mode, "backfill");
  assert.ok(backfillDateContext.chips.find((item) => item.tone === "recover"));
  const emptyPromptDeck = writingPromptService.buildWritingPromptDeck(emptyCare, todayDateContext);
  assert.strictEqual(emptyPromptDeck.version, writingPromptService.PROMPT_DECK_VERSION);
  assert.strictEqual(emptyPromptDeck.prompts.length, 5);
  assert.ok(emptyPromptDeck.title.length > 0);
  const draftPromptDeck = writingPromptService.buildWritingPromptDeck(hydratedCare, draftDateContext);
  assert.ok(draftPromptDeck.title.indexOf("草稿") >= 0);
  const backfillPromptDeck = writingPromptService.buildWritingPromptDeck(wiltedCare, backfillDateContext);
  assert.ok(backfillPromptDeck.title.indexOf("土") >= 0);
  const calendar = entryService.getCalendarMonth("2026-06");
  assert.strictEqual(calendar.entryDays, 2);
  assert.ok(calendar.cells.find((cell) => cell.date === "2026-06-30" && cell.hasEntry));
  assert.strictEqual(entryService.getEntriesByMonth("2026-06").length, 2);
  assert.strictEqual(entryService.getEntriesByMonth("2026-05").length, 0);
  assert.strictEqual(entryService.shiftMonth("2026-06", -1), "2026-05");
  assert.strictEqual(entryService.shiftMonth("2026-12", 1), "2027-01");
  const weekRange = weeklyReviewService.getWeekRange("2026-06-30");
  assert.strictEqual(weekRange.start, "2026-06-29");
  assert.strictEqual(weekRange.end, "2026-07-05");
  const weeklyReview = weeklyReviewService.buildWeeklyReview(entries, "2026-06-30");
  assert.strictEqual(weeklyReview.completedDays, 2);
  assert.strictEqual(weeklyReview.completionText, "2/7");
  assert.strictEqual(weeklyReview.highlights.length, 2);
  assert.ok(weeklyReview.petals.length > 0);
  assert.ok(weeklyReview.message.indexOf("这周") >= 0);
  const emptyWeeklyReview = weeklyReviewService.buildWeeklyReview([], "2026-06-30");
  assert.strictEqual(emptyWeeklyReview.hasEntries, false);
  assert.strictEqual(emptyWeeklyReview.topMoodLabel, "等待");
  const monthlyReview = monthlyReviewService.buildMonthlyReview(entries, "2026-06");
  assert.strictEqual(monthlyReview.hasEntries, true);
  assert.strictEqual(monthlyReview.totalEntries, 2);
  assert.strictEqual(monthlyReview.completedDays, 2);
  assert.strictEqual(monthlyReview.completionText, "2/30");
  assert.ok(monthlyReview.moodBars.length > 0);
  assert.strictEqual(monthlyReview.highlights.length, 2);
  const monthlyRhythm = monthlyRhythmService.buildMonthlyRhythm(entries, "2026-06", "2026-06-30");
  assert.strictEqual(monthlyRhythm.version, monthlyRhythmService.RHYTHM_VERSION);
  assert.strictEqual(monthlyRhythm.completionText, "2/30");
  assert.strictEqual(monthlyRhythm.longestRun, 2);
  assert.strictEqual(monthlyRhythm.featuredRunText, "29-30 日");
  assert.strictEqual(monthlyRhythm.days.length, 30);
  assert.strictEqual(monthlyRhythm.days.filter((item) => item.hasEntry).length, 2);
  const memoryCapsule = memoryCapsuleService.buildMemoryCapsule(entries, "2026-06");
  assert.strictEqual(memoryCapsule.version, memoryCapsuleService.CAPSULE_VERSION);
  assert.strictEqual(memoryCapsule.hasEntries, true);
  assert.strictEqual(memoryCapsule.completedDays, 2);
  assert.ok(memoryCapsule.keywordTags.indexOf("咖啡") >= 0);
  assert.ok(memoryCapsule.keywordTags.indexOf("小猫") >= 0);
  assert.ok(memoryCapsule.featuredEntry.text.length > 0);
  assert.ok(memoryCapsule.note.indexOf("本机") >= 0);
  const monthlyLetter = monthlyLetterService.buildMonthlyLetter(monthlyReview, monthlyRhythm, memoryCapsule, { currentMonth: "2026-06" });
  assert.strictEqual(monthlyLetter.version, monthlyLetterService.MONTHLY_LETTER_VERSION);
  assert.strictEqual(monthlyLetter.state, "ready");
  assert.strictEqual(monthlyLetter.action, "goHome");
  assert.strictEqual(monthlyLetter.chips.length, 3);
  assert.ok(monthlyLetter.starterText.length > 0);
  assert.strictEqual(monthlyLetter.starterActionLabel, "借到今天写");
  assert.ok(monthlyLetter.note.indexOf("AI") >= 0);
  const emptyMonthlyReview = monthlyReviewService.buildMonthlyReview(entries, "2026-05");
  assert.strictEqual(emptyMonthlyReview.hasEntries, false);
  assert.strictEqual(emptyMonthlyReview.topMoodLabel, "等待");
  const emptyMonthlyRhythm = monthlyRhythmService.buildMonthlyRhythm(entries, "2026-05", "2026-06-30");
  assert.strictEqual(emptyMonthlyRhythm.longestRun, 0);
  assert.strictEqual(emptyMonthlyRhythm.completionText, "0/31");
  const emptyMemoryCapsule = memoryCapsuleService.buildMemoryCapsule(entries, "2026-05");
  assert.strictEqual(emptyMemoryCapsule.hasEntries, false);
  assert.strictEqual(emptyMemoryCapsule.topMoodLabel, "等待");
  const emptyMonthlyLetter = monthlyLetterService.buildMonthlyLetter(
    emptyMonthlyReview,
    emptyMonthlyRhythm,
    emptyMemoryCapsule,
    { currentMonth: "2026-06" }
  );
  assert.strictEqual(emptyMonthlyLetter.state, "empty");
  assert.strictEqual(emptyMonthlyLetter.action, "currentMonth");
  assert.ok(emptyMonthlyLetter.message.indexOf("空") >= 0);
  const emptyMemoryEcho = memoryEchoService.buildMemoryEcho([], { entryDate: "2026-06-30", today: "2026-06-30" });
  assert.strictEqual(emptyMemoryEcho.version, memoryEchoService.ECHO_VERSION);
  assert.strictEqual(emptyMemoryEcho.state, "empty");
  assert.strictEqual(emptyMemoryEcho.echo, null);
  assert.strictEqual(emptyMemoryEcho.starterText, "");
  assert.ok(emptyMemoryEcho.note.indexOf("本机") >= 0);
  const memoryEcho = memoryEchoService.buildMemoryEcho(entries, { entryDate: "2026-06-30", today: "2026-06-30" });
  assert.strictEqual(memoryEcho.state, "ready");
  assert.strictEqual(memoryEcho.echo.date, "2026-06-29");
  assert.ok(memoryEcho.echo.text.length > 0);
  assert.ok(memoryEcho.prompt.indexOf("今天") >= 0);
  assert.ok(memoryEcho.starterText.indexOf("2026-06-29") >= 0);
  assert.strictEqual(memoryEcho.actionLabel, "借这句开头");
  assert.ok(memoryEcho.note.indexOf("AI") >= 0);

  let homePageDefinition = null;
  global.Page = (definition) => {
    homePageDefinition = definition;
  };
  delete require.cache[require.resolve("../pages/home/home.js")];
  require("../pages/home/home.js");
  draftService.saveDraft("2026-06-30", "更新到一半的正式记录草稿");
  const homePage = Object.assign({}, homePageDefinition, {
    data: Object.assign({}, homePageDefinition.data),
    setData(patch) {
      this.data = Object.assign({}, this.data, patch);
    }
  });
  homePage.refresh(entryService.getEntries(), "2026-06-30");
  assert.strictEqual(homePage.data.hasEntryForDate, true);
  assert.strictEqual(homePage.data.draft, "更新到一半的正式记录草稿");
  assert.strictEqual(homePage.data.draftStatus, "已恢复本机草稿");
  assert.strictEqual(homePage.data.dateContext.version, entryDateContextService.DATE_CONTEXT_VERSION);
  assert.strictEqual(homePage.data.dateContext.mode, "edit");
  assert.strictEqual(homePage.data.promptDeck.version, writingPromptService.PROMPT_DECK_VERSION);
  assert.strictEqual(homePage.data.prompts.length, 5);
  assert.strictEqual(homePage.data.ambientScene.version, ambientSceneService.AMBIENT_SCENE_VERSION);
  assert.strictEqual(homePage.data.ambientScene.chips.length, 4);
  assert.strictEqual(homePage.data.growthMoment.version, growthMomentService.GROWTH_MOMENT_VERSION);
  assert.strictEqual(homePage.data.growthMoment.state, "backfill");
  assert.strictEqual(homePage.data.growthMoment.chips.length, 3);
  assert.strictEqual(homePage.data.memoryEcho.version, memoryEchoService.ECHO_VERSION);
  assert.strictEqual(homePage.data.memoryEcho.state, "ready");
  assert.strictEqual(homePage.data.memoryEcho.echo.date, "2026-06-29");
  assert.ok(homePage.data.memoryEcho.starterText.indexOf("2026-06-29") >= 0);
  assert.ok(homePage.data.memoryEcho.note.indexOf("AI") >= 0);
  assert.strictEqual(homePage.data.potDecoration.version, potDecorationService.POT_DECORATION_VERSION);
  assert.ok(homePage.data.potDecoration.visibleItems.find((item) => item.key === "seed"));
  assert.strictEqual(homePage.data.draftPreview.state, "ready");
  assert.strictEqual(homePage.data.carePlan.version, carePlanService.CARE_PLAN_VERSION);
  assert.strictEqual(homePage.data.carePlan.tone, homePage.data.careSummary.tone);
  assert.strictEqual(homePage.data.carePlan.tasks.length, 3);
  assert.strictEqual(homePage.data.showPlantReply, true);
  assert.strictEqual(homePage.data.plantReply.version, plantReplyService.REPLY_VERSION);
  assert.strictEqual(homePage.data.publicPreview.version, publicPreviewService.PREVIEW_VERSION);
  assert.strictEqual(homePage.data.publicPreview.state, "ready");
  assert.strictEqual(homePage.data.publicPreview.visibleFields.length, 5);
  assert.strictEqual(homePage.data.publicPreview.displayName, "小盆友");
  assert.strictEqual(homePage.data.publicStatus.version, publicStatusService.PUBLIC_STATUS_VERSION);
  assert.strictEqual(homePage.data.publicStatus.state, "private");
  assert.strictEqual(homePage.data.publicStatus.actionHint, "公开展示");
  assert.strictEqual(homePage.data.publicActionDisabled, false);
  assert.strictEqual(homePage.data.showWelcomeCard, true);
  assert.ok(homePage.data.plantReply.text.length > 0);
  settingsService.updateSettings({ plantReplyEnabled: false });
  homePage.refresh(entryService.getEntries(), "2026-06-30");
  assert.strictEqual(homePage.data.showPlantReply, false);
  assert.strictEqual(homePage.data.plantReply, null);
  settingsService.updateSettings({ plantReplyEnabled: true });
  homePage.refresh(entryService.getEntries(), "2026-06-30");
  assert.strictEqual(homePage.data.showPlantReply, true);
  assert.strictEqual(homePage.data.plantReply.version, plantReplyService.REPLY_VERSION);
  homePage.dismissWelcomeCard();
  assert.strictEqual(homePage.data.showWelcomeCard, false);
  assert.strictEqual(settingsService.hasAcknowledgedWelcome(), true);
  homePage.onInput({ detail: { value: "x" } });
  assert.strictEqual(homePage.data.draftPreview.state, "needsMore");
  homePage.applyPrompt({ currentTarget: { dataset: { prompt: "看到一只很肥的小猫" } } });
  assert.strictEqual(homePage.data.draftPreview.state, "ready");
  assert.ok(homePage.data.draftPreview.moodLabel.length > 0);
  homePage.saveEntry();
  assert.strictEqual(homePage.data.growthMoment.version, growthMomentService.GROWTH_MOMENT_VERSION);
  assert.strictEqual(homePage.data.growthMoment.state, "updated");
  assert.ok(homePage.data.growthMoment.message.indexOf("看到一只很肥的小猫") >= 0);
  homePage.applyMemoryEchoPrompt();
  assert.strictEqual(homePage.data.draft, homePage.data.memoryEcho.starterText);
  assert.strictEqual(homePage.data.draftStatus, "已借用旧日回声");
  assert.strictEqual(draftService.getDraftText("2026-06-30"), homePage.data.memoryEcho.starterText);
  assert.strictEqual(homePage.data.draftPreview.state, "ready");
  const blockedHomeEntries = entryService.getEntries().map((entry) => {
    if (entry.date !== "2026-06-30") return entry;
    return Object.assign({}, entry, { text: "广告" });
  });
  homePage.refresh(blockedHomeEntries, "2026-06-30");
  assert.strictEqual(homePage.data.publicPreview.state, "blocked");
  assert.strictEqual(homePage.data.publicActionDisabled, true);
  homePage.refresh(entryService.getEntries(), "2026-06-30");
  assert.strictEqual(homePage.data.publicActionDisabled, false);
  draftService.saveDraft("2026-06-28", "补写那天的小小草稿");
  homePage.onDateChange({ detail: { value: "2026-06-28" } });
  assert.strictEqual(homePage.data.dateContext.mode, "draft");
  assert.strictEqual(homePage.data.memoryEcho.echo.date, "2026-06-30");
  assert.strictEqual(homePage.data.growthMoment.version, growthMomentService.GROWTH_MOMENT_VERSION);
  assert.ok(homePage.data.promptDeck.title.indexOf("草稿") >= 0);
  draftService.clearDraft("2026-06-28");
  homePage.onDateChange({ detail: { value: "2026-06-28" } });
  assert.strictEqual(homePage.data.dateContext.mode, "backfill");
  assert.ok(homePage.data.promptDeck.title.indexOf("土") >= 0);
  settingsService.updateSettings({ privacyDefault: "private" });
  homePage.publishPlant();
  assert.ok(global.wx.lastModal.content.indexOf(homePage.data.publicPreview.identityName) >= 0);
  assert.ok(global.wx.lastModal.content.indexOf("小盆友") >= 0);
  assert.ok(gardenService.getBlooms().find((item) => item.id === "mine"));
  homePage.refresh(entryService.getEntries(), "2026-06-30");
  assert.strictEqual(homePage.data.publicStatus.state, "synced");
  assert.strictEqual(homePage.data.publicActionDisabled, false);
  const matchedPublicTrace = publicTraceService.buildPublicTrace(entryService.getEntries(), gardenService.getStoredBlooms());
  assert.strictEqual(matchedPublicTrace.state, "matched");
  assert.ok(matchedPublicTrace.matchedEntryId.length > 0);
  assert.strictEqual(matchedPublicTrace.actions[0].key, "goGarden");
  const stalePublicTrace = publicTraceService.buildPublicTrace([
    Object.assign({}, entryService.getEntries()[0], { text: "改过的一句" })
  ], gardenService.getStoredBlooms());
  assert.strictEqual(stalePublicTrace.state, "stale");
  assert.strictEqual(stalePublicTrace.actions.length, 2);
  assert.strictEqual(stalePublicTrace.actions[0].key, "goHome");
  const flaggedPublicTrace = publicTraceService.buildPublicTrace(entryService.getEntries(), gardenService.getStoredBlooms().map((item) => {
    if (item.id !== "mine") return item;
    return Object.assign({}, item, { status: contentSafetyService.STATUS.REPORTED });
  }));
  assert.strictEqual(flaggedPublicTrace.state, contentSafetyService.STATUS.REPORTED);
  assert.strictEqual(flaggedPublicTrace.actions[0].key, "goGarden");
  homePage.handlePublicStatusAction();
  assert.strictEqual(global.wx.lastSwitchTab.url, "/pages/garden/garden");
  settingsService.updateSettings({ privacyDefault: "public" });
  draftService.clearDraft("2026-06-30");

  entryService.setPendingEditDate("2026-06-29");
  assert.strictEqual(entryService.consumePendingEditDate(), "2026-06-29");
  assert.strictEqual(entryService.consumePendingEditDate(), "");

  let historyPageDefinition = null;
  global.Page = (definition) => {
    historyPageDefinition = definition;
  };
  delete require.cache[require.resolve("../pages/history/history.js")];
  require("../pages/history/history.js");
  const historyPage = Object.assign({}, historyPageDefinition, {
    data: Object.assign({}, historyPageDefinition.data, { selectedMonth: "2026-06" }),
    setData(patch) {
      this.data = Object.assign({}, this.data, patch);
    }
  });
  historyPage.loadEntries();
  assert.strictEqual(historyPage.data.monthlyReview.month, "2026-06");
  assert.strictEqual(historyPage.data.monthlyReview.completedDays, 2);
  assert.strictEqual(historyPage.data.monthlyRhythm.longestRun, 2);
  assert.strictEqual(historyPage.data.monthlyRhythm.completionText, "2/30");
  assert.strictEqual(historyPage.data.memoryCapsule.month, "2026-06");
  assert.strictEqual(historyPage.data.memoryCapsule.completedDays, 2);
  assert.strictEqual(historyPage.data.monthlyLetter.version, monthlyLetterService.MONTHLY_LETTER_VERSION);
  assert.strictEqual(historyPage.data.monthlyLetter.state, "ready");
  assert.strictEqual(historyPage.data.monthlyLetter.action, "goHome");
  assert.strictEqual(historyPage.data.publicTrace.version, publicTraceService.PUBLIC_TRACE_VERSION);
  assert.strictEqual(historyPage.data.publicTrace.state, "matched");
  const publicTraceEntry = historyPage.data.visibleEntries.find((item) => item.publicTrace && item.publicTrace.label === "公开快照");
  assert.ok(publicTraceEntry);
  assert.strictEqual(historyPage.data.publicTrace.actions[0].key, "goGarden");
  historyPage.handlePublicTraceAction({ currentTarget: { dataset: { action: "goGarden" } } });
  assert.strictEqual(global.wx.lastSwitchTab.url, "/pages/garden/garden");
  historyPage.handleMonthlyLetterAction({ currentTarget: { dataset: { action: "goHome" } } });
  assert.strictEqual(global.wx.lastSwitchTab.url, "/pages/home/home");
  historyPage.setData({ viewMode: "all" });
  historyPage.handleMonthlyLetterAction({ currentTarget: { dataset: { action: "viewMonth" } } });
  assert.strictEqual(historyPage.data.viewMode, "month");
  const monthlyLetterDraftDate = plant.todayString();
  draftService.clearDraft(monthlyLetterDraftDate);
  historyPage.borrowMonthlyLetterStarter();
  assert.strictEqual(draftService.getDraftText(monthlyLetterDraftDate), historyPage.data.monthlyLetter.starterText);
  assert.strictEqual(entryService.consumePendingEditDate(), monthlyLetterDraftDate);
  assert.strictEqual(global.wx.lastSwitchTab.url, "/pages/home/home");
  draftService.clearDraft(monthlyLetterDraftDate);
  const confirmDeleteShowModal = global.wx.showModal;
  global.wx.showModal = (options) => {
    global.wx.lastModal = options;
    if (options && typeof options.success === "function") {
      options.success({ confirm: false, cancel: true });
    }
  };
  historyPage.confirmDelete({ currentTarget: { dataset: { id: publicTraceEntry.id } } });
  assert.ok(global.wx.lastModal.content.indexOf("不会自动收回") >= 0);
  assert.strictEqual(global.wx.lastModal.confirmText, "只删本机记录");
  assert.strictEqual(entryService.getEntries().length, 2);
  global.wx.showModal = confirmDeleteShowModal;
  historyPage.onSearchInput({ detail: { value: "missing-keyword" } });
  assert.strictEqual(historyPage.data.visibleEntries.length, 0);
  assert.strictEqual(historyPage.data.historyEmpty.actions[0].key, "clearFilters");
  historyPage.handleEmptyAction({ currentTarget: { dataset: { action: "clearFilters" } } });
  assert.strictEqual(historyPage.data.searchQuery, "");
  assert.strictEqual(historyPage.data.activeMood, "all");
  assert.strictEqual(historyPage.data.visibleEntries.length, 2);
  assert.strictEqual(historyPage.data.historyEmpty, null);
  historyPage.refreshMonth("2026-05");
  assert.strictEqual(historyPage.data.monthlyReview.hasEntries, false);
  assert.strictEqual(historyPage.data.monthlyRhythm.completionText, "0/31");
  assert.strictEqual(historyPage.data.memoryCapsule.hasEntries, false);
  assert.strictEqual(historyPage.data.monthlyLetter.state, "empty");
  assert.strictEqual(historyPage.data.monthlyLetter.action, "currentMonth");
  assert.ok(historyPage.data.historyEmpty.actions.find((item) => item.key === "viewAll"));
  historyPage.handleMonthlyLetterAction({ currentTarget: { dataset: { action: "currentMonth" } } });
  assert.strictEqual(historyPage.data.selectedMonth, entryService.getCalendarMonth().month);
  historyPage.handleEmptyAction({ currentTarget: { dataset: { action: "viewAll" } } });
  assert.strictEqual(historyPage.data.viewMode, "all");
  assert.strictEqual(historyPage.data.searchQuery, "");
  assert.strictEqual(historyPage.data.activeMood, "all");
  assert.strictEqual(historyPage.data.visibleEntries.length, 2);
  assert.strictEqual(historyPage.data.historyEmpty, null);

  gardenService.publishMine(entries, { ownerName: "小盆友" });
  let blooms = gardenService.getBlooms();
  assert.ok(blooms.find((item) => item.id === "mine"), "mine bloom should exist");
  assert.strictEqual(blooms.find((item) => item.id === "mine").owner, "小盆友");
  assert.strictEqual(blooms.find((item) => item.id === "mine").status, "visible");
  assert.strictEqual(blooms.find((item) => item.id === "mine").moderation.source, "local-mvp");
  assert.strictEqual(blooms.find((item) => item.id === "mine").identity.code, identity.code);
  const syncedPublicStatus = publicStatusService.buildPublicStatus(entries, gardenService.getStoredBlooms(), { displayName: "小盆友" });
  assert.strictEqual(syncedPublicStatus.state, "synced");
  const syncedPrivacyNest = privacyNestService.buildPrivacyNest(
    dataStatusService.buildDataStatus(entries, settings, { draftCount: 0, blooms: gardenService.getStoredBlooms(), runtime: localRuntime }),
    syncedPublicStatus,
    cloudModeService.buildCloudReadiness(localRuntime),
    draftBasketService.buildDraftBasket({})
  );
  assert.strictEqual(syncedPrivacyNest.state, "public");
  assert.strictEqual(syncedPrivacyNest.primaryAction.action, "goGarden");
  const outdatedPublicStatus = publicStatusService.buildPublicStatus(entries, gardenService.getStoredBlooms(), { displayName: "新名字" });
  assert.strictEqual(outdatedPublicStatus.state, "outdated");
  assert.ok(outdatedPublicStatus.message.indexOf("更新") >= 0);
  assert.ok(blooms.find((item) => item.id.indexOf("demo-") === 0).identity.name.length > 0);
  assert.strictEqual(blooms.find((item) => item.id === "mine").likedByMe, false);
  blooms = gardenService.likeBloom("mine");
  assert.strictEqual(blooms.find((item) => item.id === "mine").likedByMe, true);
  assert.strictEqual(blooms.find((item) => item.id === "mine").likes, 1);
  blooms = gardenService.toggleLikeBloom("mine");
  assert.strictEqual(blooms.find((item) => item.id === "mine").likedByMe, false);
  assert.strictEqual(blooms.find((item) => item.id === "mine").likes, 0);
  const sharedMilestones = milestoneService.buildMilestoneOverview(entryService.getStats("2026-06-30"), { publicCount: 1 });
  assert.strictEqual(sharedMilestones.items.find((item) => item.key === "shared-bloom").done, true);
  const sharedAlbum = plantAlbumService.buildPlantAlbum(entries, entryService.getStats("2026-06-30"), { publicCount: 1 });
  assert.strictEqual(sharedAlbum.items.find((item) => item.key === "public-bloom").done, true);
  assert.strictEqual(contentSafetyService.reviewComment("广告").ok, false);
  const calmSafety = communitySafetyService.buildCommunitySafetySummary(gardenService.createDemoBlooms());
  assert.strictEqual(calmSafety.version, communitySafetyService.SAFETY_VERSION);
  assert.strictEqual(calmSafety.tone, "calm");
  assert.strictEqual(calmSafety.officialReady, false);
  assert.strictEqual(calmSafety.chips.length, 4);
  const emptyGardenVibe = gardenVibeService.buildGardenVibe([]);
  assert.strictEqual(emptyGardenVibe.version, gardenVibeService.GARDEN_VIBE_VERSION);
  assert.strictEqual(emptyGardenVibe.tone, "empty");
  assert.strictEqual(emptyGardenVibe.chips.length, 4);
  const recentSortGuide = gardenSortService.buildGardenSortGuide("recent");
  assert.strictEqual(recentSortGuide.version, gardenSortService.GARDEN_SORT_VERSION);
  assert.strictEqual(recentSortGuide.options.length, 2);
  assert.strictEqual(recentSortGuide.label, "最新");
  const interactionSortGuide = gardenSortService.buildGardenSortGuide("popular");
  assert.strictEqual(interactionSortGuide.label, "互动多");
  assert.ok(interactionSortGuide.note.indexOf("不做排行榜") >= 0);
  const emptyThemeGarden = themeGardenService.buildThemeGarden([], { themeKey: "tiny-joy" });
  assert.strictEqual(emptyThemeGarden.version, themeGardenService.THEME_GARDEN_VERSION);
  assert.strictEqual(emptyThemeGarden.tone, "empty");
  assert.strictEqual(emptyThemeGarden.chips.length, 4);
  const matchedThemeGarden = themeGardenService.buildThemeGarden([
    {
      id: "theme-test",
      owner: "咖啡星球",
      note: "喝了一杯好喝的咖啡",
      identity: { name: "拿铁叶" },
      plant: { traits: { moodLabel: "轻快" } }
    }
  ], { themeKey: "tiny-joy" });
  assert.strictEqual(matchedThemeGarden.tone, "active");
  assert.strictEqual(matchedThemeGarden.matchedCount, 1);
  assert.strictEqual(matchedThemeGarden.featuredBlooms[0].name, "拿铁叶");
  const calmGardenVibe = gardenVibeService.buildGardenVibe(gardenService.createDemoBlooms(), { filterMode: "all" });
  assert.strictEqual(calmGardenVibe.version, gardenVibeService.GARDEN_VIBE_VERSION);
  assert.strictEqual(calmGardenVibe.chips.find((item) => item.key === "blooms").value, "3 朵");
  assert.ok(calmGardenVibe.title.indexOf("公开花园") >= 0);
  const emptyInteractionGuide = gardenInteractionService.buildGardenInteractionGuide([]);
  assert.strictEqual(emptyInteractionGuide.version, gardenInteractionService.GARDEN_INTERACTION_VERSION);
  assert.strictEqual(emptyInteractionGuide.tone, "empty");
  assert.strictEqual(emptyInteractionGuide.prompts.length, 3);
  const calmInteractionGuide = gardenInteractionService.buildGardenInteractionGuide(gardenService.createDemoBlooms(), { filterMode: "all" });
  assert.strictEqual(calmInteractionGuide.prompts.length, 3);
  assert.ok(calmInteractionGuide.note.indexOf("本地") >= 0);
  const calmQueue = communitySafetyService.buildModerationQueuePreview(gardenService.createDemoBlooms());
  assert.strictEqual(calmQueue.version, communitySafetyService.QUEUE_VERSION);
  assert.strictEqual(calmQueue.hasItems, false);
  assert.strictEqual(calmQueue.total, 0);
  blooms = gardenService.addComment("mine", "好可爱的一株。");
  const commentId = blooms.find((item) => item.id === "mine").comments[0].id;
  assert.strictEqual(blooms.find((item) => item.id === "mine").comments[0].isMine, true);
  assert.strictEqual(blooms.find((item) => item.id === "mine").comments[0].status, "visible");
  blooms = gardenService.addComment("mine", "广告");
  assert.strictEqual(blooms.find((item) => item.id === "mine").comments.length, 1);
  blooms = gardenService.deleteComment("mine", commentId);
  assert.strictEqual(blooms.find((item) => item.id === "mine").comments.length, 0);
  blooms = gardenService.setBlooms(gardenService.getBlooms().map((item) => {
    if (item.id !== "mine") return item;
    return Object.assign({}, item, {
      comments: [{
        id: "other-comment",
        text: "路过轻轻夸一下。",
        isMine: false,
        status: "visible",
        moderation: {
          status: "visible",
          source: contentSafetyService.REVIEW_SOURCE,
          label: "本地可见",
          message: "测试用非本人评论。",
          needsOfficialCheck: true
        }
      }]
    });
  }));
  blooms = gardenService.deleteComment("mine", "other-comment");
  assert.strictEqual(blooms.find((item) => item.id === "mine").comments.length, 1);
  assert.strictEqual(blooms.find((item) => item.id === "mine").comments[0].isMine, false);
  blooms = gardenService.reportComment("mine", "other-comment");
  assert.strictEqual(blooms.find((item) => item.id === "mine").comments[0].status, "reported");
  const commentWarningSafety = communitySafetyService.buildCommunitySafetySummary(blooms);
  assert.strictEqual(commentWarningSafety.counts.reportedComments, 1);
  const commentWarningQueue = communitySafetyService.buildModerationQueuePreview(blooms);
  assert.strictEqual(commentWarningQueue.total, 1);
  assert.strictEqual(commentWarningQueue.visibleItems[0].type, "comment");
  blooms = gardenService.addComment("mine", "自己写下的一句评论");
  const mySecondCommentId = blooms.find((item) => item.id === "mine").comments.find((comment) => comment.isMine).id;
  blooms = gardenService.reportComment("mine", mySecondCommentId);
  assert.strictEqual(blooms.find((item) => item.id === "mine").comments.find((comment) => comment.id === mySecondCommentId).status, "visible");
  blooms = gardenService.reportBloom("mine");
  assert.strictEqual(blooms.find((item) => item.id === "mine").reported, true);
  assert.strictEqual(blooms.find((item) => item.id === "mine").status, "reported");
  const warningSafety = communitySafetyService.buildCommunitySafetySummary(blooms);
  assert.strictEqual(warningSafety.tone, "warning");
  assert.strictEqual(warningSafety.counts.reported, 1);
  assert.ok(warningSafety.notes.find((item) => item.indexOf("已标记") >= 0));
  const warningGardenVibe = gardenVibeService.buildGardenVibe(blooms.filter((item) => item.status === "reported"), { filterMode: "reported" });
  assert.strictEqual(warningGardenVibe.tone, "warning");
  assert.ok(warningGardenVibe.notes.find((item) => item.indexOf("云端举报") >= 0));
  const warningInteractionGuide = gardenInteractionService.buildGardenInteractionGuide(blooms.filter((item) => item.status === "reported"), { filterMode: "reported" });
  assert.strictEqual(warningInteractionGuide.tone, "careful");
  assert.ok(warningInteractionGuide.message.indexOf("审核") >= 0);
  const warningQueue = communitySafetyService.buildModerationQueuePreview(blooms);
  assert.strictEqual(warningQueue.hasItems, true);
  assert.strictEqual(warningQueue.total, 2);
  assert.strictEqual(warningQueue.visibleItems[0].type, "bloom");
  const normalizedLegacyBloom = gardenService.normalizeBloom({
    id: "legacy",
    owner: "旧缓存",
    note: "今天也看到一点绿色。",
    date: "2026-06-30",
    plant: stats.plant,
    likes: 0,
    comments: [{ id: "legacy-comment", text: "旧评论" }]
  });
  assert.ok(normalizedLegacyBloom.identity.code.length > 0);
  assert.strictEqual(normalizedLegacyBloom.comments[0].isMine, false);
  let gardenPageDefinition = null;
  global.Page = (definition) => {
    gardenPageDefinition = definition;
  };
  delete require.cache[require.resolve("../pages/garden/garden.js")];
  require("../pages/garden/garden.js");
  const gardenPage = Object.assign({}, gardenPageDefinition, {
    data: Object.assign({}, gardenPageDefinition.data),
    setData(patch) {
      this.data = Object.assign({}, this.data, patch);
    }
  });
  gardenPage.refreshGarden(blooms);
  assert.ok(gardenPage.data.gardenSummary.indexOf("公开小花") >= 0);
  assert.strictEqual(gardenPage.data.gardenVibe.version, gardenVibeService.GARDEN_VIBE_VERSION);
  assert.strictEqual(gardenPage.data.gardenVibe.chips.length, 4);
  assert.strictEqual(gardenPage.data.sortGuide.version, gardenSortService.GARDEN_SORT_VERSION);
  assert.strictEqual(gardenPage.data.sortGuide.label, "最新");
  assert.strictEqual(gardenPage.data.interactionGuide.version, gardenInteractionService.GARDEN_INTERACTION_VERSION);
  assert.deepStrictEqual(gardenPage.data.commentPrompts, gardenPage.data.interactionGuide.prompts);
  assert.strictEqual(gardenPage.data.commentCare.version, commentCareService.COMMENT_CARE_VERSION);
  assert.strictEqual(gardenPage.data.themeGarden.version, themeGardenService.THEME_GARDEN_VERSION);
  assert.strictEqual(gardenPage.data.themeGarden.chips.length, 4);
  assert.strictEqual(gardenPage.data.gardenEmpty, null);
  assert.strictEqual(gardenPage.data.safetySummary.version, communitySafetyService.SAFETY_VERSION);
  assert.strictEqual(gardenPage.data.safetySummary.tone, "warning");
  assert.strictEqual(gardenPage.data.safetySummary.counts.reported, 1);
  assert.strictEqual(gardenPage.data.safetySummary.counts.reportedComments, 1);
  assert.strictEqual(gardenPage.data.moderationQueue.version, communitySafetyService.QUEUE_VERSION);
  assert.strictEqual(gardenPage.data.moderationQueue.total, 2);
  assert.ok(gardenPage.data.moodFilters.length > 1);
  const moodFilter = gardenPage.data.moodFilters.find((item) => item.label !== "all");
  gardenPage.switchMoodFilter({ currentTarget: { dataset: { mood: moodFilter.label } } });
  assert.strictEqual(gardenPage.data.moodFilter, moodFilter.label);
  assert.ok(gardenPage.data.visibleBlooms.length > 0);
  assert.ok(gardenPage.data.visibleBlooms.every((item) => item.plant.traits.moodLabel === moodFilter.label));
  assert.ok(gardenPage.data.gardenSummary.indexOf(moodFilter.label) >= 0);
  gardenPage.switchFilter({ currentTarget: { dataset: { mode: "mine" } } });
  assert.strictEqual(gardenPage.data.moodFilter, "all");
  gardenPage.switchFilter({ currentTarget: { dataset: { mode: "reported" } } });
  assert.ok(gardenPage.data.visibleBlooms.length > 0);
  assert.ok(gardenPage.data.gardenSummary.indexOf("已标记内容") >= 0);
  const commentOnlyReportedBlooms = blooms.map((item) => {
    if (item.id !== "mine") return item;
    return Object.assign({}, item, {
      reported: false,
      status: "visible",
      moderation: Object.assign({}, item.moderation, { status: "visible" })
    });
  }).filter((item) => item.status !== "reported");
  gardenPage.refreshGarden(commentOnlyReportedBlooms);
  assert.strictEqual(gardenPage.data.visibleBlooms.length, 1);
  assert.strictEqual(gardenPage.data.visibleBlooms[0].id, "mine");
  const cleanReportedBlooms = commentOnlyReportedBlooms.map((item) => {
    if (item.id !== "mine") return item;
    return Object.assign({}, item, {
      comments: item.comments.map((comment) => Object.assign({}, comment, {
        status: "visible",
        moderation: Object.assign({}, comment.moderation, { status: "visible" })
      }))
    });
  });
  gardenPage.refreshGarden(cleanReportedBlooms);
  assert.strictEqual(gardenPage.data.visibleBlooms.length, 0);
  assert.strictEqual(gardenPage.data.gardenEmpty.action, "viewAll");
  assert.ok(gardenPage.data.gardenEmpty.title.indexOf("没有被标记") >= 0);
  gardenPage.handleEmptyAction({ currentTarget: { dataset: { action: "viewAll" } } });
  assert.strictEqual(gardenPage.data.filterMode, "all");
  gardenPage.setData({ filterMode: "mine", moodFilter: "all" });
  gardenPage.refreshGarden(blooms.filter((item) => item.id !== "mine"));
  assert.strictEqual(gardenPage.data.gardenEmpty.action, "goHome");
  gardenPage.handleEmptyAction({ currentTarget: { dataset: { action: "goHome" } } });
  assert.strictEqual(global.wx.lastSwitchTab.url, "/pages/home/home");
  gardenPage.setData({ filterMode: "all", moodFilter: "不存在的心情" });
  gardenPage.refreshGarden(blooms);
  assert.strictEqual(gardenPage.data.gardenEmpty.action, "clearMood");
  gardenPage.handleEmptyAction({ currentTarget: { dataset: { action: "clearMood" } } });
  assert.strictEqual(gardenPage.data.moodFilter, "all");
  assert.ok(gardenPage.data.visibleBlooms.length > 0);
  gardenPage.setData({ sortMode: "popular" });
  gardenPage.refreshGarden(blooms);
  assert.strictEqual(gardenPage.data.sortGuide.label, "互动多");
  assert.ok(gardenPage.data.gardenSummary.indexOf("互动多优先") >= 0);
  const firstBloom = gardenPage.data.visibleBlooms[0];
  const lastBloom = gardenPage.data.visibleBlooms[gardenPage.data.visibleBlooms.length - 1];
  const firstScore = firstBloom.likes * 3 + firstBloom.comments.length;
  const lastScore = lastBloom.likes * 3 + lastBloom.comments.length;
  assert.ok(firstScore >= lastScore);
  gardenPage.focusComment({ currentTarget: { dataset: { id: "mine" } } });
  assert.strictEqual(gardenPage.data.commentPreview.state, "empty");
  assert.strictEqual(gardenPage.data.commentCare.version, commentCareService.COMMENT_CARE_VERSION);
  assert.strictEqual(gardenPage.data.commentCare.state, "careful");
  gardenPage.onCommentInput({ detail: { value: "广告" } });
  assert.strictEqual(gardenPage.data.commentPreview.canSend, false);
  assert.strictEqual(gardenPage.data.commentPreview.state, "blocked");
  assert.strictEqual(gardenPage.data.commentCare.state, "blocked");
  gardenPage.applyCommentPrompt({ currentTarget: { dataset: { prompt: "这朵好温柔" } } });
  assert.strictEqual(gardenPage.data.commentDraft, "这朵好温柔");
  assert.strictEqual(gardenPage.data.commentPreview.canSend, true);
  assert.strictEqual(gardenPage.data.commentCare.state, "careful-ready");
  gardenPage.sendComment({ currentTarget: { dataset: { id: "mine" } } });
  assert.strictEqual(gardenPage.data.activeCommentId, "");
  assert.strictEqual(gardenPage.data.commentDraft, "");
  assert.strictEqual(gardenPage.data.commentPreview.state, "empty");
  assert.strictEqual(gardenPage.data.commentCare.state, "idle");
  gardenPage.unpublishMine();
  assert.strictEqual(gardenService.getBlooms().find((item) => item.id === "mine"), undefined);
  assert.strictEqual(entryService.getEntries().length, 2);
  gardenPage.setData({ filterMode: "mine", moodFilter: "all" });
  gardenPage.refreshGarden(gardenService.getBlooms());
  assert.strictEqual(gardenPage.data.visibleBlooms.length, 0);
  assert.strictEqual(gardenPage.data.gardenEmpty.action, "goHome");
  gardenService.publishMine(entries);
  assert.ok(shareService.buildShareText().indexOf("每日小花") >= 0);
  const shareCard = shareService.buildShareCard();
  assert.ok(shareCard.title.length > 0);
  assert.strictEqual(shareCard.tags.length, 4);
  assert.ok(shareCard.identity.name.length > 0);
  const posterCard = shareService.buildSharePosterCard();
  assert.strictEqual(posterCard.metrics.length, 3);
  assert.strictEqual(posterCard.identity.code, shareCard.identity.code);
  assert.strictEqual(posterCard.sharePath, "/pages/plant/plant");
  assert.ok(posterCard.palette.primary.indexOf("#") === 0);
  assert.ok(posterCard.imageAlt.indexOf("每日小花") >= 0);
  const posterReadiness = shareService.buildPosterReadiness(global.wx);
  assert.strictEqual(posterReadiness.version, shareService.POSTER_READINESS_VERSION);
  assert.strictEqual(posterReadiness.reason, "missing_share_menu");
  assert.strictEqual(posterReadiness.chips.length, 4);
  assert.strictEqual(posterReadiness.ready, false);
  const readyPosterReadiness = shareService.buildPosterReadiness(
    {
      showShareMenu() {},
      saveImageToPhotosAlbum() {}
    },
    { canvasReady: true }
  );
  assert.strictEqual(readyPosterReadiness.ready, true);

  let plantPageDefinition = null;
  global.Page = (definition) => {
    plantPageDefinition = definition;
  };
  delete require.cache[require.resolve("../pages/plant/plant.js")];
  require("../pages/plant/plant.js");
  const plantPage = Object.assign({}, plantPageDefinition, {
    data: Object.assign({}, plantPageDefinition.data),
    setData(patch) {
      this.data = Object.assign({}, this.data, patch);
    }
  });
  plantPage.loadPlant();
  assert.strictEqual(plantPage.data.plantLanguage.version, plantLanguageService.PLANT_LANGUAGE_VERSION);
  assert.strictEqual(plantPage.data.plantLanguage.state, "ready");
  assert.strictEqual(plantPage.data.plantLanguage.chips.length, 3);
  assert.strictEqual(plantPage.data.geneInsight.version, plantGeneInsightService.GENE_INSIGHT_VERSION);
  assert.strictEqual(plantPage.data.geneInsight.hasEntries, true);
  assert.strictEqual(plantPage.data.nextGrowth.version, plantNextGrowthService.NEXT_GROWTH_VERSION);
  assert.strictEqual(plantPage.data.nextGrowth.state, "growing");
  assert.strictEqual(plantPage.data.growthTimeline.version, plantTimelineService.TIMELINE_VERSION);
  assert.strictEqual(plantPage.data.growthTimeline.items.length, 2);
  assert.strictEqual(plantPage.data.potDecoration.version, potDecorationService.POT_DECORATION_VERSION);
  assert.ok(plantPage.data.potDecoration.items.find((item) => item.key === "streak"));
  assert.strictEqual(plantPage.data.posterReadiness.version, shareService.POSTER_READINESS_VERSION);
  assert.strictEqual(plantPage.data.posterReadiness.reason, "missing_share_menu");
  plantPage.goHome();
  assert.strictEqual(global.wx.lastSwitchTab.url, "/pages/home/home");

  draftService.saveDraft("2026-07-02", "备份里也要带上的半句小事");
  const backupText = backupService.exportBackupText();
  const backup = backupService.parseBackupText(backupText);
  assert.strictEqual(backup.ok, true);
  assert.strictEqual(backup.data.version, backupService.BACKUP_VERSION);
  assert.strictEqual(Object.keys(backup.data.drafts).length, 1);
  const backupPreview = backupService.buildBackupPreview(backupText);
  assert.strictEqual(backupPreview.ok, true);
  assert.strictEqual(backupPreview.chips.length, 6);
  assert.ok(backupPreview.chips.find((item) => item.key === "displayName"));
  assert.ok(backupPreview.summaryText.indexOf("2 条记录") >= 0);
  assert.ok(backupPreview.summaryText.indexOf("1 份草稿") >= 0);
  const legacyBackup = Object.assign({}, backup.data);
  delete legacyBackup.drafts;
  draftService.saveDraft("2026-07-03", "恢复旧备份前的临时草稿");
  assert.strictEqual(backupService.importBackupText(JSON.stringify(legacyBackup)).ok, true);
  assert.strictEqual(draftService.getDraftCount(), 0);
  assert.strictEqual(backupService.importBackupText(backupText).ok, true);
  assert.strictEqual(draftService.getDraftText("2026-07-02"), "备份里也要带上的半句小事");
  draftService.clearAllDrafts();
  assert.strictEqual(backupService.buildBackupPreview("{bad").ok, false);
  const beforeInvalidBackup = backupService.exportBackupText();
  const invalidBackups = [
    { entries: [null] },
    { entries: [{ id: "broken", date: "2026-02-30", text: "损坏记录" }] },
    { entries: [backup.data.entries[0], backup.data.entries[0]] },
    { garden: [null] },
    { garden: [{ id: "mine", comments: {} }] },
    { garden: [{ id: "mine", plant: { traits: {} } }] },
    { settings: true },
    { settings: [] },
    { drafts: { "2026-02-30": { text: "不存在的日期" } } },
    { drafts: { "2026-07-02": { date: "2026-07-03", text: "错位草稿" } } }
  ].concat([
    null,
    { leaves: {} },
    { leaves: [null] },
    { flowers: {} },
    { flowers: [null] },
    { flowers: [{ petals: {} }] },
    { flowers: [{ petals: [null] }] }
  ].map((stem) => ({
    garden: [{ id: "mine", plant: Object.assign({}, plantPage.data.plant, { stems: [stem] }) }]
  })));
  invalidBackups.forEach((patch) => {
    const invalidText = JSON.stringify(Object.assign({}, backup.data, patch));
    assert.strictEqual(backupService.buildBackupPreview(invalidText).ok, false);
    assert.strictEqual(backupService.importBackupText(invalidText).ok, false);
    // exportedAt 会随时间变化，比较实际备份数据。
    const before = JSON.parse(beforeInvalidBackup);
    const after = backupService.createBackup();
    delete before.exportedAt;
    delete after.exportedAt;
    assert.deepStrictEqual(after, before);
  });

  let profilePageDefinition = null;
  global.Page = (definition) => {
    profilePageDefinition = definition;
  };
  delete require.cache[require.resolve("../pages/profile/profile.js")];
  require("../pages/profile/profile.js");
  const profilePage = Object.assign({}, profilePageDefinition, {
    data: Object.assign({}, profilePageDefinition.data),
    setData(patch) {
      this.data = Object.assign({}, this.data, patch);
    }
  });
  draftService.saveDraft("2026-07-01", "晚点继续写的一小段草稿");
  profilePage.onShow();
  assert.strictEqual(profilePage.data.plantIdentity.code, identity.code);
  assert.ok(profilePage.data.insight.indexOf(profilePage.data.plantIdentity.name) >= 0);
  assert.strictEqual(profilePage.data.cloudReadiness.version, cloudModeService.READINESS_VERSION);
  assert.strictEqual(profilePage.data.cloudReadiness.reason, "missing_wx_cloud_api");
  assert.strictEqual(profilePage.data.plantAlbum.version, plantAlbumService.ALBUM_VERSION);
  assert.ok(profilePage.data.plantAlbum.items.find((item) => item.key === "first-leaf").done);
  assert.strictEqual(profilePage.data.potDecoration.version, potDecorationService.POT_DECORATION_VERSION);
  assert.ok(profilePage.data.potDecoration.visibleItems.find((item) => item.key === "seed"));
  assert.strictEqual(profilePage.data.reminderPreview.enabled, true);
  assert.strictEqual(profilePage.data.reminderPreview.nextTime, "22:10");
  assert.strictEqual(profilePage.data.reminderAuth.version, reminderPreviewService.AUTH_VERSION);
  assert.strictEqual(profilePage.data.reminderAuth.reason, "missing_api");
  assert.strictEqual(profilePage.data.draftBasket.version, draftBasketService.DRAFT_BASKET_VERSION);
  assert.strictEqual(profilePage.data.draftBasket.total, 1);
  assert.strictEqual(profilePage.data.profileGuide.version, profileGuideService.PROFILE_GUIDE_VERSION);
  assert.strictEqual(profilePage.data.profileGuide.state, "draft");
  assert.strictEqual(profilePage.data.privacyNest.version, privacyNestService.PRIVACY_NEST_VERSION);
  assert.strictEqual(profilePage.data.privacyNest.state, "attention");
  assert.strictEqual(profilePage.data.privacyNest.primaryAction.action, "openBackup");
  assert.strictEqual(profilePage.data.publicStatus.version, publicStatusService.PUBLIC_STATUS_VERSION);
  assert.strictEqual(profilePage.data.publicStatus.state, "outdated");
  profilePage.handlePrivacyNestAction({
    currentTarget: {
      dataset: {
        action: profilePage.data.privacyNest.primaryAction.action
      }
    }
  });
  assert.strictEqual(profilePage.data.showBackupPanel, true);
  profilePage.handleProfileGuideAction({
    currentTarget: {
      dataset: {
        action: profilePage.data.profileGuide.primaryAction.action,
        date: profilePage.data.profileGuide.primaryAction.date
      }
    }
  });
  assert.strictEqual(global.wx.lastSwitchTab.url, "/pages/home/home");
  assert.strictEqual(entryService.consumePendingEditDate(), "2026-07-01");
  profilePage.deleteDraft({ currentTarget: { dataset: { date: "2026-07-01" } } });
  assert.strictEqual(profilePage.data.draftBasket.total, 0);
  assert.strictEqual(draftService.getDraftCount(), 0);
  assert.strictEqual(profilePage.data.profileGuide.state, "public");
  assert.strictEqual(profilePage.data.dataStatus.version, dataStatusService.DATA_STATUS_VERSION);
  assert.ok(profilePage.data.dataStatus.summaryText.indexOf("2 条记录") >= 0);
  profilePage.togglePrivacy({ detail: { value: false } });
  assert.strictEqual(profilePage.data.dataStatus.privacyDefault, "private");
  profilePage.onDisplayNameInput({ detail: { value: "夜里浇水" } });
  assert.strictEqual(profilePage.data.settings.displayName, "夜里浇水");
  assert.ok(profilePage.data.dataStatus.notes.find((item) => item.indexOf("花园展示名：夜里浇水") >= 0));
  assert.strictEqual(profilePage.data.publicStatus.state, "outdated");
  assert.ok(profilePage.data.publicStatus.chips.find((item) => item.key === "owner" && item.value === "夜里浇水"));
  profilePage.confirmUnpublishPublicSnapshot();
  assert.strictEqual(gardenService.getStoredBlooms().find((item) => item.id === "mine"), undefined);
  assert.strictEqual(entryService.getEntries().length, 2);
  assert.strictEqual(profilePage.data.publicCount, 0);
  assert.strictEqual(profilePage.data.publicStatus.state, "private");
  assert.strictEqual(profilePage.data.profileGuide.state, "public");
  profilePage.togglePlantReply({ detail: { value: false } });
  assert.strictEqual(profilePage.data.settings.plantReplyEnabled, false);
  assert.strictEqual(settingsService.isPlantReplyEnabled(), false);
  assert.ok(profilePage.data.dataStatus.notes.find((item) => item.indexOf("小花回信已关闭") >= 0));
  profilePage.togglePlantReply({ detail: { value: true } });
  assert.strictEqual(profilePage.data.settings.plantReplyEnabled, true);
  profilePage.onImportInput({ detail: { value: backupText } });
  assert.strictEqual(profilePage.data.importPreview.ok, true);
  assert.strictEqual(profilePage.data.importReady, true);
  assert.ok(profilePage.data.importPreview.summaryText.indexOf("2 条记录") >= 0);
  assert.ok(profilePage.data.importPreview.summaryText.indexOf("1 份草稿") >= 0);
  assert.ok(profilePage.data.importPreview.chips.find((item) => item.key === "displayName"));
  profilePage.onImportInput({ detail: { value: "{bad" } });
  assert.strictEqual(profilePage.data.importPreview.ok, false);
  assert.strictEqual(profilePage.data.importReady, false);
  assert.ok(profilePage.data.backupError.length > 0);
  profilePage.onImportInput({ detail: { value: backupText } });

  entryService.clearEntries();
  assert.strictEqual(entryService.getEntries().length, 0);
  const defaultShowModal = global.wx.showModal;
  global.wx.showModal = (options) => {
    global.wx.lastModal = options;
    if (options && typeof options.success === "function") {
      options.success({ confirm: false, cancel: true });
    }
  };
  profilePage.importBackup();
  assert.ok(global.wx.lastModal.content.indexOf("2 条记录") >= 0);
  assert.ok(global.wx.lastModal.content.indexOf("1 份草稿") >= 0);
  assert.strictEqual(entryService.getEntries().length, 0);
  assert.strictEqual(profilePage.data.importReady, true);
  global.wx.showModal = defaultShowModal;

  profilePage.confirmClearLocalData();
  assert.strictEqual(profilePage.data.plantIdentity.name, "等风小盆");
  assert.strictEqual(profilePage.data.plantAlbum.unlockedCount, 0);
  assert.strictEqual(profilePage.data.profileGuide.state, "empty");
  assert.strictEqual(profilePage.data.plantAlbum.nextItem.key, "first-leaf");
  assert.strictEqual(profilePage.data.reminderPreview.tone, "empty");
  assert.ok(profilePage.data.dataStatus.summaryText.indexOf("0 条记录") >= 0);
  assert.strictEqual(profilePage.data.publicStatus.state, "empty");

  const imported = backupService.importBackupText(backupText);
  assert.strictEqual(imported.ok, true);
  assert.strictEqual(entryService.getEntries().length, 2);
  assert.strictEqual(draftService.getDraftText("2026-07-02"), "备份里也要带上的半句小事");
  assert.strictEqual(backupService.importBackupText("{bad").ok, false);
  profilePage.importBackup();
  assert.strictEqual(profilePage.data.importPreview, null);
  assert.strictEqual(profilePage.data.importReady, false);
  assert.strictEqual(profilePage.data.draftBasket.total, 1);
  assert.strictEqual(profilePage.data.publicStatus.version, publicStatusService.PUBLIC_STATUS_VERSION);
  assert.strictEqual(profilePage.data.publicStatus.state, "outdated");

  entryService.clearEntries();
  const emptyPoster = shareService.buildSharePosterCard();
  assert.strictEqual(emptyPoster.state.isEmpty, true);
  assert.strictEqual(emptyPoster.metrics.length, 3);
  assert.strictEqual(emptyPoster.identity.name, "等风小盆");
  const emptyMilestones = milestoneService.buildMilestoneOverview(entryService.getStats("2026-06-30"), { publicCount: 0 });
  assert.strictEqual(emptyMilestones.unlockedCount, 0);
  assert.strictEqual(emptyMilestones.nextMilestone.key, "first-seed");
}

checkProjectFiles();
checkDocs();
checkServices();
console.log("smoke ok");
