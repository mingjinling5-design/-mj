const assert = require("assert");
const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "daily-bloom-preview-"));
process.env.PREVIEW_STATE_FILE = path.join(tempDir, "state.json");

const previewServer = require("../preview/server");

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve(`http://127.0.0.1:${address.port}`);
    });
  });
}

async function request(baseUrl, pathname, options) {
  const response = await fetch(`${baseUrl}${pathname}`, options);
  const contentType = response.headers.get("content-type") || "";
  const body = contentType.indexOf("application/json") >= 0
    ? await response.json()
    : await response.text();
  return { response, body };
}

async function postJson(baseUrl, pathname, payload) {
  return request(baseUrl, pathname, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload || {})
  });
}

async function run() {
  const server = http.createServer(previewServer.handleRequest);
  const baseUrl = await listen(server);

  try {
    const home = await request(baseUrl, "/");
    assert.strictEqual(home.response.status, 200);
    assert.ok(home.body.indexOf("每日小花") >= 0);
    assert.ok(home.body.indexOf("浏览器本地预览") >= 0);

    const initial = await request(baseUrl, "/api/state");
    assert.strictEqual(initial.response.status, 200);
    assert.strictEqual(initial.body.ok, true);
    assert.strictEqual(initial.body.snapshot.version, "browser-preview-v1");
    assert.strictEqual(initial.body.snapshot.stats.totalEntries, 0);
    assert.strictEqual(initial.body.snapshot.plant.state.label, "空花盆");
    assert.strictEqual(initial.body.snapshot.blooms.length, 3);
    assert.strictEqual(initial.body.snapshot.gardenVibe.version, "garden-vibe-v1");
    assert.strictEqual(initial.body.snapshot.safetySummary.version, "community-safety-v1");
    assert.strictEqual(initial.body.snapshot.sortGuide.version, "garden-sort-v1");
    assert.strictEqual(initial.body.snapshot.sortGuide.options.length, 2);
    assert.strictEqual(initial.body.snapshot.moderationQueue.version, "moderation-queue-v1");
    assert.strictEqual(initial.body.snapshot.themeGarden.version, "theme-garden-v1");
    assert.strictEqual(initial.body.snapshot.interactionGuide.version, "garden-interaction-v1");
    assert.strictEqual(initial.body.snapshot.commentPreview.version, "comment-preview-v1");
    assert.strictEqual(initial.body.snapshot.commentCare.version, "comment-care-v1");
    assert.strictEqual(initial.body.snapshot.publicPreview.visibleFields.length, 0);
    assert.strictEqual(initial.body.snapshot.geneInsight.version, "plant-gene-insight-v1");
    assert.strictEqual(initial.body.snapshot.geneInsight.hasEntries, false);
    assert.strictEqual(initial.body.snapshot.growthTimeline.version, "plant-timeline-v1");
    assert.strictEqual(initial.body.snapshot.nextGrowth.version, "plant-next-growth-v1");
    assert.strictEqual(initial.body.snapshot.plantAlbum.version, "album-v1");
    assert.strictEqual(initial.body.snapshot.potDecoration.version, "pot-decoration-v1");
    assert.strictEqual(initial.body.snapshot.carePlan.version, "care-plan-v1");
    assert.strictEqual(initial.body.snapshot.ambientScene.version, "ambient-scene-v1");
    assert.strictEqual(initial.body.snapshot.growthMoment.version, "growth-moment-v1");
    assert.strictEqual(initial.body.snapshot.memoryEcho.version, "memory-echo-v1");
    assert.strictEqual(initial.body.snapshot.dateContext.version, "entry-date-context-v1");
    assert.strictEqual(initial.body.snapshot.promptDeck.version, "writing-prompt-v1");
    assert.strictEqual(initial.body.snapshot.plantReply.version, "reply-v1");
    assert.strictEqual(initial.body.snapshot.profileGuide.version, "profile-guide-v1");
    assert.strictEqual(initial.body.snapshot.reminderAuth.version, "reminder-auth-v1");
    assert.strictEqual(initial.body.snapshot.draftBasket.version, "draft-basket-v1");
    assert.strictEqual(initial.body.snapshot.dataStatus.version, "data-status-v1");
    assert.strictEqual(initial.body.snapshot.publicStatus.version, "public-status-v1");
    assert.strictEqual(initial.body.snapshot.cloudReadiness.version, "cloud-readiness-v1");
    assert.strictEqual(initial.body.snapshot.privacyNest.version, "privacy-nest-v1");
    assert.strictEqual(initial.body.snapshot.feedbackCenter.version, "feedback-center-v1");
    assert.strictEqual(initial.body.snapshot.feedbackCenter.total, 0);
    assert.strictEqual(initial.body.snapshot.weeklyReview.completionText, "0/7");
    assert.strictEqual(initial.body.snapshot.milestones.totalCount, 6);
    assert.strictEqual(initial.body.snapshot.reminderPreview.enabled, false);
    assert.strictEqual(initial.body.snapshot.settings.welcomeAcknowledged, false);
    assert.ok(initial.body.snapshot.shareText.indexOf("每日小花") >= 0);
    assert.strictEqual(initial.body.snapshot.shareCard.identity.name, "等风小盆");
    assert.strictEqual(initial.body.snapshot.sharePosterCard.metrics.length, 3);
    assert.strictEqual(initial.body.snapshot.posterReadiness.version, "poster-readiness-v1");
    assert.strictEqual(initial.body.snapshot.posterReadiness.reason, "missing_share_menu");
    assert.strictEqual(initial.body.snapshot.history.version, "history-preview-v1");
    assert.strictEqual(initial.body.snapshot.history.calendar.month, initial.body.snapshot.month);
    assert.strictEqual(initial.body.snapshot.history.memoryCapsule.version, "memory-capsule-v1");
    assert.strictEqual(initial.body.snapshot.history.monthlyLetter.version, "monthly-letter-v1");
    assert.strictEqual(initial.body.snapshot.history.publicTrace.version, "public-trace-v1");
    assert.strictEqual(initial.body.snapshot.history.entries.length, 0);
    const today = initial.body.snapshot.today;

    const feedbackEmpty = await request(baseUrl, "/api/feedback");
    assert.strictEqual(feedbackEmpty.response.status, 200);
    assert.strictEqual(feedbackEmpty.body.feedback.total, 0);

    const invalidFeedback = await postJson(baseUrl, "/api/feedback/submit", {
      page: "home",
      severity: "minor",
      message: "短"
    });
    assert.strictEqual(invalidFeedback.response.status, 422);
    assert.strictEqual(invalidFeedback.body.ok, false);

    const submittedFeedback = await postJson(baseUrl, "/api/feedback/submit", {
      page: "home",
      severity: "suggestion",
      tester: "预览测试",
      device: "preview smoke",
      message: "保存成功提示可以再明显一点。",
      steps: "打开首页，写一句小事，点击保存。",
      expected: "保存后有更明显的成功反馈。",
      actual: "当前有提示，但容易错过。",
      activeView: "home"
    });
    assert.strictEqual(submittedFeedback.response.status, 200);
    assert.strictEqual(submittedFeedback.body.feedback.total, 1);
    assert.strictEqual(submittedFeedback.body.snapshot.feedbackCenter.total, 1);

    const feedbackExport = await request(baseUrl, "/api/feedback/export");
    assert.strictEqual(feedbackExport.response.status, 200);
    assert.ok(feedbackExport.body.feedbackText.indexOf("daily-bloom-feedback-v1") >= 0);
    assert.strictEqual(feedbackExport.body.preview.total, 1);

    const clearedFeedback = await postJson(baseUrl, "/api/feedback/clear");
    assert.strictEqual(clearedFeedback.response.status, 200);
    assert.strictEqual(clearedFeedback.body.feedback.total, 0);
    assert.strictEqual(clearedFeedback.body.snapshot.feedbackCenter.total, 0);

    const invalidEntry = await postJson(baseUrl, "/api/entry", { text: "", date: today });
    assert.strictEqual(invalidEntry.response.status, 422);
    assert.strictEqual(invalidEntry.body.ok, false);

    const dismissedWelcome = await postJson(baseUrl, "/api/settings", {
      welcomeAcknowledged: true
    });
    assert.strictEqual(dismissedWelcome.response.status, 200);
    assert.strictEqual(dismissedWelcome.body.snapshot.settings.welcomeAcknowledged, true);

    const emptyDraftPreview = await postJson(baseUrl, "/api/draft-preview", { text: "" });
    assert.strictEqual(emptyDraftPreview.response.status, 200);
    assert.strictEqual(emptyDraftPreview.body.preview.state, "empty");
    assert.strictEqual(emptyDraftPreview.body.preview.canSave, false);

    const shortDraftPreview = await postJson(baseUrl, "/api/draft-preview", { text: "x" });
    assert.strictEqual(shortDraftPreview.response.status, 200);
    assert.strictEqual(shortDraftPreview.body.preview.state, "needsMore");

    const readyDraftPreview = await postJson(baseUrl, "/api/draft-preview", {
      text: "喝了一杯好喝的咖啡，看到一只很肥的小猫。"
    });
    assert.strictEqual(readyDraftPreview.response.status, 200);
    assert.strictEqual(readyDraftPreview.body.preview.state, "ready");
    assert.strictEqual(readyDraftPreview.body.preview.canSave, true);

    const wiltedSeed = await postJson(baseUrl, "/api/seed-wilted");
    assert.strictEqual(wiltedSeed.response.status, 200);
    assert.strictEqual(wiltedSeed.body.snapshot.stats.totalEntries, 1);
    assert.strictEqual(wiltedSeed.body.snapshot.plant.state.isWilted, true);
    assert.strictEqual(wiltedSeed.body.snapshot.care.tone, "wilted");

    const savedEntry = await postJson(baseUrl, "/api/entry", {
      text: "喝了一杯好喝的咖啡，看到一只很肥的小猫。",
      date: today
    });
    assert.strictEqual(savedEntry.response.status, 200);
    assert.strictEqual(savedEntry.body.ok, true);
    assert.strictEqual(savedEntry.body.snapshot.stats.totalEntries, 2);
    assert.strictEqual(savedEntry.body.snapshot.plant.state.isWilted, false);
    assert.strictEqual(savedEntry.body.snapshot.plant.stage, 2);
    assert.strictEqual(savedEntry.body.snapshot.entries[0].text, "喝了一杯好喝的咖啡，看到一只很肥的小猫。");
    assert.strictEqual(savedEntry.body.snapshot.publicPreview.canPublish, true);
    assert.strictEqual(savedEntry.body.snapshot.publicPreview.visibleFields.length, 5);
    assert.ok(savedEntry.body.snapshot.publicPreview.warningText.indexOf("不会公开") >= 0);
    assert.strictEqual(savedEntry.body.snapshot.geneInsight.hasEntries, true);
    assert.ok(savedEntry.body.snapshot.growthTimeline.items.length > 0);
    assert.strictEqual(savedEntry.body.snapshot.nextGrowth.chips.length, 3);
    assert.ok(savedEntry.body.snapshot.plantAlbum.unlockedCount >= 1);
    assert.ok(savedEntry.body.snapshot.potDecoration.items.length >= 4);
    assert.notStrictEqual(savedEntry.body.snapshot.growthMoment.state, "empty");
    assert.strictEqual(savedEntry.body.snapshot.memoryEcho.state, "ready");
    assert.strictEqual(savedEntry.body.snapshot.dateContext.mode, "edit");
    assert.strictEqual(savedEntry.body.snapshot.plantReply.version, "reply-v1");
    assert.ok(savedEntry.body.snapshot.shareText.indexOf("每日小花") >= 0);
    assert.strictEqual(savedEntry.body.snapshot.sharePosterCard.identity.code, savedEntry.body.snapshot.shareCard.identity.code);
    assert.strictEqual(savedEntry.body.snapshot.sharePosterCard.sharePath, "/pages/plant/plant");
    assert.strictEqual(savedEntry.body.snapshot.posterReadiness.ready, false);
    assert.strictEqual(savedEntry.body.snapshot.posterReadiness.chips.length, 4);
    assert.ok(savedEntry.body.snapshot.weeklyReview.totalEntries >= 1);
    assert.ok(savedEntry.body.snapshot.milestones.unlockedCount >= 1);
    assert.strictEqual(savedEntry.body.snapshot.profileGuide.chips.length, 3);
    assert.strictEqual(savedEntry.body.snapshot.history.version, "history-preview-v1");
    assert.ok(savedEntry.body.snapshot.history.entries.length >= 1);
    assert.strictEqual(savedEntry.body.snapshot.history.entries.find((entry) => entry.date === today).deleteCopy.version, "history-action-v1");
    assert.strictEqual(savedEntry.body.snapshot.history.memoryCapsule.hasEntries, true);

    const savedDraft = await postJson(baseUrl, "/api/draft", {
      date: today,
      text: "这一句还没想好，先放在花盆边。"
    });
    assert.strictEqual(savedDraft.response.status, 200);

    const draftState = await request(baseUrl, "/api/state");
    assert.strictEqual(draftState.response.status, 200);
    assert.strictEqual(draftState.body.snapshot.draftBasket.total, 1);
    assert.strictEqual(draftState.body.snapshot.draftBasket.visibleItems[0].date, today);
    assert.strictEqual(draftState.body.snapshot.draftBasket.visibleItems[0].text, "这一句还没想好，先放在花盆边。");
    assert.strictEqual(draftState.body.snapshot.privacyNest.state, "draft");
    assert.ok(draftState.body.snapshot.dataStatus.summaryText.indexOf("1 份草稿") >= 0);

    const deletedDraft = await postJson(baseUrl, "/api/draft/delete", { date: today });
    assert.strictEqual(deletedDraft.response.status, 200);
    assert.strictEqual(deletedDraft.body.snapshot.draftBasket.total, 0);
    assert.strictEqual(deletedDraft.body.snapshot.stats.totalEntries, 2);

    const missingDraft = await postJson(baseUrl, "/api/draft/delete", { date: today });
    assert.strictEqual(missingDraft.response.status, 404);
    assert.strictEqual(missingDraft.body.ok, false);

    const historySearch = await postJson(baseUrl, "/api/history", {
      month: today.slice(0, 7),
      viewMode: "all",
      query: "咖啡",
      moodLabel: "all"
    });
    assert.strictEqual(historySearch.response.status, 200);
    assert.strictEqual(historySearch.body.history.version, "history-preview-v1");
    assert.strictEqual(historySearch.body.history.filter.viewMode, "all");
    assert.strictEqual(historySearch.body.history.filter.query, "咖啡");
    assert.strictEqual(historySearch.body.history.entries.length, 1);
    assert.strictEqual(historySearch.body.history.entries[0].deleteCopy.version, "history-action-v1");

    const published = await postJson(baseUrl, "/api/publish");
    assert.strictEqual(published.response.status, 200);
    const mine = published.body.snapshot.blooms.find((item) => item.id === "mine");
    assert.ok(mine);
    assert.strictEqual(mine.owner, "我");
    assert.strictEqual(mine.note, "喝了一杯好喝的咖啡，看到一只很肥的小猫。");
    assert.strictEqual(published.body.snapshot.plantAlbum.items.find((item) => item.key === "public-bloom").done, true);
    assert.strictEqual(published.body.snapshot.potDecoration.items.find((item) => item.key === "public").done, true);
    assert.strictEqual(published.body.snapshot.milestones.items.find((item) => item.key === "shared-bloom").done, true);
    assert.strictEqual(published.body.snapshot.publicStatus.state, "synced");
    assert.strictEqual(published.body.snapshot.privacyNest.state, "public");
    assert.strictEqual(published.body.snapshot.history.publicTrace.state, "matched");
    assert.strictEqual(published.body.snapshot.history.entries.find((entry) => entry.publicTrace).publicTrace.label, "公开快照");

    const liked = await postJson(baseUrl, "/api/like", { id: "mine" });
    const likedMine = liked.body.snapshot.blooms.find((item) => item.id === "mine");
    assert.strictEqual(liked.response.status, 200);
    assert.strictEqual(likedMine.likedByMe, true);
    assert.strictEqual(likedMine.likes, 1);

    const commented = await postJson(baseUrl, "/api/comment", {
      id: "mine",
      text: "这朵好温柔"
    });
    const commentedMine = commented.body.snapshot.blooms.find((item) => item.id === "mine");
    assert.strictEqual(commented.response.status, 200);
    assert.strictEqual(commentedMine.comments[commentedMine.comments.length - 1].text, "这朵好温柔");
    assert.ok(commented.body.snapshot.gardenVibe.chips.find((item) => item.key === "comments").value.indexOf("条") >= 0);
    assert.ok(commented.body.snapshot.interactionGuide.chips.find((item) => item.key === "comments").value.indexOf("条") >= 0);
    assert.ok(commented.body.snapshot.safetySummary.chips.find((item) => item.key === "official").value.indexOf("未接入") >= 0);

    const backup = await request(baseUrl, "/api/backup");
    assert.strictEqual(backup.response.status, 200);
    assert.strictEqual(backup.body.ok, true);
    assert.ok(backup.body.backupText.indexOf("daily-bloom-backup-v1") >= 0);
    assert.strictEqual(backup.body.preview.ok, true);
    assert.ok(backup.body.preview.summaryText.indexOf("2 条记录") >= 0);

    const invalidBackupPreview = await postJson(baseUrl, "/api/backup/preview", { text: "{bad" });
    assert.strictEqual(invalidBackupPreview.response.status, 200);
    assert.strictEqual(invalidBackupPreview.body.preview.ok, false);

    const settings = await postJson(baseUrl, "/api/settings", {
      displayName: "夜里浇水",
      privacyDefault: "private",
      plantReplyEnabled: false,
      gentleWilt: false,
      reminderEnabled: true,
      reminderTime: "22:10"
    });
    assert.strictEqual(settings.response.status, 200);
    assert.strictEqual(settings.body.snapshot.settings.displayName, "夜里浇水");
    assert.strictEqual(settings.body.snapshot.settings.plantReplyEnabled, false);
    assert.strictEqual(settings.body.snapshot.settings.gentleWilt, false);
    assert.strictEqual(settings.body.snapshot.settings.reminderEnabled, true);
    assert.strictEqual(settings.body.snapshot.settings.reminderTime, "22:10");
    assert.strictEqual(settings.body.snapshot.reminderPreview.enabled, true);
    assert.strictEqual(settings.body.snapshot.reminderPreview.nextTime, "22:10");
    assert.strictEqual(settings.body.snapshot.reminderAuth.reason, "missing_api");

    const reset = await postJson(baseUrl, "/api/reset");
    assert.strictEqual(reset.response.status, 200);
    assert.strictEqual(reset.body.snapshot.stats.totalEntries, 0);
    assert.strictEqual(reset.body.snapshot.plant.state.label, "空花盆");
    assert.strictEqual(reset.body.snapshot.blooms.length, 3);

    const restored = await postJson(baseUrl, "/api/backup/import", { text: backup.body.backupText });
    assert.strictEqual(restored.response.status, 200);
    assert.strictEqual(restored.body.snapshot.stats.totalEntries, 2);
    assert.strictEqual(restored.body.snapshot.blooms.find((item) => item.id === "mine").note, "喝了一杯好喝的咖啡，看到一只很肥的小猫。");

    const unpublished = await postJson(baseUrl, "/api/unpublish");
    assert.strictEqual(unpublished.response.status, 200);
    assert.strictEqual(unpublished.body.snapshot.blooms.some((item) => item.id === "mine"), false);
    assert.strictEqual(unpublished.body.snapshot.publicStatus.state, "private");
    assert.strictEqual(unpublished.body.snapshot.privacyNest.state, "local");

    const missingUnpublish = await postJson(baseUrl, "/api/unpublish");
    assert.strictEqual(missingUnpublish.response.status, 404);
    assert.strictEqual(missingUnpublish.body.ok, false);

    const restoredHistory = await postJson(baseUrl, "/api/history", {
      month: today.slice(0, 7),
      viewMode: "all",
      query: "咖啡",
      moodLabel: "all"
    });
    const entryToDelete = restoredHistory.body.history.entries[0];
    assert.ok(entryToDelete.id);
    assert.strictEqual(entryToDelete.deleteCopy.version, "history-action-v1");

    const deletedEntry = await postJson(baseUrl, "/api/entry/delete", { id: entryToDelete.id });
    assert.strictEqual(deletedEntry.response.status, 200);
    assert.strictEqual(deletedEntry.body.snapshot.stats.totalEntries, 1);
    assert.strictEqual(deletedEntry.body.snapshot.history.publicTrace.version, "public-trace-v1");

    const finalReset = await postJson(baseUrl, "/api/reset");
    assert.strictEqual(finalReset.response.status, 200);
    assert.strictEqual(finalReset.body.snapshot.stats.totalEntries, 0);

    assert.strictEqual(previewServer.stateFile, process.env.PREVIEW_STATE_FILE);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

run()
  .then(() => {
    console.log("preview smoke ok");
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
