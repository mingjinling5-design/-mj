const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function assertIncludes(content, needle, label) {
  assert.ok(content.includes(needle), `${label} should include ${needle}`);
}

function assertAllIncludes(content, needles, label) {
  needles.forEach((needle) => assertIncludes(content, needle, label));
}

function count(content, pattern) {
  return (content.match(pattern) || []).length;
}

function assertMinCount(content, pattern, min, label) {
  const actual = count(content, pattern);
  assert.ok(actual >= min, `${label} expected at least ${min}, got ${actual}`);
}

function checkHome() {
  const wxml = read("pages/home/home.wxml");
  const js = read("pages/home/home.js");
  assertAllIncludes(wxml, [
    "<plant-preview",
    'bindinput="onInput"',
    'bindtap="saveEntry"',
    'bindchange="onDateChange"',
    'bindtap="applyPrompt"',
    'bindtap="applyMemoryEchoPrompt"',
    "draft-preview",
    "public-preview-card"
  ], "home page");
  assertAllIncludes(js, [
    "draftService.saveDraft",
    "entryService.saveEntry",
    "draftPreviewService.buildDraftPreview",
    "growthMomentService.buildGrowthMoment",
    "gardenService.publishMine"
  ], "home logic");
  assertMinCount(wxml, /\bbindtap\s*=/g, 5, "home tap interactions");
}

function checkPlant() {
  const wxml = read("pages/plant/plant.wxml");
  const js = read("pages/plant/plant.js");
  assertAllIncludes(wxml, [
    "<plant-preview",
    'bindtap="goHome"',
    "growthTimeline.items",
    "nextGrowth.prompts",
    "posterReadiness"
  ], "plant page");
  assertAllIncludes(js, [
    "plantTimelineService",
    "plantNextGrowthService",
    "shareService",
    "wx.switchTab"
  ], "plant logic");
  assertMinCount(wxml, /\bwx:for\s*=/g, 8, "plant dynamic lists");
}

function checkHistory() {
  const wxml = read("pages/history/history.wxml");
  const js = read("pages/history/history.js");
  assertAllIncludes(wxml, [
    'bindtap="changeMonth"',
    'bindtap="tapCalendarDay"',
    'bindinput="onSearchInput"',
    'bindtap="switchMood"',
    'bindtap="switchViewMode"',
    'bindtap="editEntry"',
    'bindtap="confirmDelete"',
    'bindtap="borrowMonthlyLetterStarter"'
  ], "history page");
  assertAllIncludes(js, [
    "entryService.searchEntries",
    "entryService.setPendingEditDate",
    "entryService.deleteEntry",
    "monthlyLetterService",
    "draftService.saveDraft"
  ], "history logic");
  assertMinCount(wxml, /\bbindtap\s*=/g, 12, "history tap interactions");
}

function checkGarden() {
  const wxml = read("pages/garden/garden.wxml");
  const js = read("pages/garden/garden.js");
  assertAllIncludes(wxml, [
    "<plant-preview",
    'bindtap="switchFilter"',
    'bindtap="switchSort"',
    'bindtap="switchMoodFilter"',
    'bindtap="likeBloom"',
    'bindtap="focusComment"',
    'bindinput="onCommentInput"',
    'bindtap="sendComment"',
    'bindtap="deleteComment"',
    'bindtap="reportComment"',
    'bindtap="reportBloom"',
    'bindtap="unpublishMine"'
  ], "garden page");
  assertAllIncludes(js, [
    "gardenService.likeBloom",
    "gardenService.addComment",
    "gardenService.deleteComment",
    "gardenService.reportComment",
    "gardenService.reportBloom",
    "commentPreviewService.buildCommentPreview"
  ], "garden logic");
  assertMinCount(wxml, /\bbindtap\s*=/g, 12, "garden tap interactions");
}

function checkProfile() {
  const wxml = read("pages/profile/profile.wxml");
  const js = read("pages/profile/profile.js");
  assertAllIncludes(wxml, [
    'bindtap="handleProfileGuideAction"',
    'bindtap="continueDraft"',
    'bindtap="deleteDraft"',
    'bindtap="toggleBackupPanel"',
    'bindtap="exportBackup"',
    'bindinput="onImportInput"',
    'bindtap="importBackup"',
    'bindchange="togglePrivacy"',
    'bindinput="onDisplayNameInput"',
    'bindchange="toggleGentleWilt"',
    'bindchange="togglePlantReply"',
    'bindchange="toggleReminder"',
    'bindchange="onReminderTimeChange"',
    'bindtap="confirmUnpublishPublicSnapshot"'
  ], "profile page");
  assertAllIncludes(js, [
    "settingsService.updateSettings",
    "draftService.clearDraft",
    "backupService.exportBackupText",
    "backupService.importBackupText",
    "gardenService.unpublishMine"
  ], "profile logic");
  assertMinCount(wxml, /\bbindtap\s*=/g, 15, "profile tap interactions");
  assertMinCount(wxml, /\bbindchange\s*=/g, 5, "profile setting interactions");
}

function checkPlantPreviewComponent() {
  const wxml = read("components/plant-preview/plant-preview.wxml");
  const js = read("components/plant-preview/plant-preview.js");
  const wxss = read("components/plant-preview/plant-preview.wxss");
  assertAllIncludes(wxml, [
    'bindtap="handlePlantTap"',
    "plant-touch-bubble",
    "interactionText"
  ], "plant-preview component");
  assertAllIncludes(js, [
    "handlePlantTap",
    "interactionText",
    "triggerEvent",
    "setTimeout"
  ], "plant-preview logic");
  assertAllIncludes(wxss, [
    "plant-wiggle",
    "plant-touch-bubble",
    "is-awake"
  ], "plant-preview styles");
}

function checkBrowserPreviewInteraction() {
  const app = read("preview/app.js");
  const styles = read("preview/styles.css");
  const uiSmoke = read("tests/preview-ui-smoke.js");
  assertAllIncludes(app, [
    'data-plant-preview="true"',
    "showPlantTouchFeedback",
    "getPlantTouchText",
    "document.addEventListener(\"keydown\""
  ], "browser preview plant interaction");
  assertAllIncludes(styles, [
    "plant-touch-bubble",
    "plant-wiggle",
    "plant-scene.is-awake"
  ], "browser preview plant interaction styles");
  assertIncludes(uiSmoke, "叶子轻轻晃了一下", "ui smoke plant interaction");
}

function checkDynamicDocs() {
  const audit = read("docs/DYNAMIC_INTERACTION_AUDIT.md");
  assertAllIncludes(audit, [
    "不是静态页面集合",
    "页面交互地图",
    "轻触小花",
    "点赞、取消点赞、评论",
    "草稿续写/删除",
    "npm run verify"
  ], "dynamic interaction audit");
}

checkHome();
checkPlant();
checkHistory();
checkGarden();
checkProfile();
checkPlantPreviewComponent();
checkBrowserPreviewInteraction();
checkDynamicDocs();

console.log("interaction smoke ok");
