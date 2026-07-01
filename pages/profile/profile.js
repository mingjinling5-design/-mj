const entryService = require("../../services/entryService");
const gardenService = require("../../services/gardenService");
const settingsService = require("../../services/settingsService");
const backupService = require("../../services/backupService");
const shareService = require("../../services/shareService");
const milestoneService = require("../../services/milestoneService");
const draftService = require("../../services/draftService");
const draftBasketService = require("../../services/draftBasketService");
const weeklyReviewService = require("../../services/weeklyReviewService");
const plantIdentityService = require("../../services/plantIdentityService");
const plantAlbumService = require("../../services/plantAlbumService");
const reminderPreviewService = require("../../services/reminderPreviewService");
const dataStatusService = require("../../services/dataStatusService");
const publicStatusService = require("../../services/publicStatusService");
const cloudModeService = require("../../services/cloud/cloudModeService");
const potDecorationService = require("../../services/potDecorationService");
const profileGuideService = require("../../services/profileGuideService");
const privacyNestService = require("../../services/privacyNestService");

const initialEntries = entryService.getEntries();
const initialStats = entryService.getStats();
const initialIdentity = plantIdentityService.buildPlantIdentity(initialStats.plant, initialStats);
const initialSettings = settingsService.getSettings();
const initialDraftBasket = draftBasketService.buildDraftBasket();
const initialReminderPreview = reminderPreviewService.buildReminderPreview(initialSettings, entryService.buildCareSummary(initialEntries));
const initialPublicStatus = publicStatusService.buildPublicStatus(initialEntries, gardenService.getStoredBlooms(), initialSettings);
const initialDataStatus = dataStatusService.buildDataStatus(initialEntries, initialSettings);
const initialCloudReadiness = cloudModeService.buildCloudReadiness();

function getReminderRuntime() {
  return typeof wx === "undefined" ? null : wx;
}

Page({
  data: {
    stats: initialStats,
    plantIdentity: initialIdentity,
    publicCount: 0,
    moodTags: [],
    milestones: milestoneService.buildMilestoneOverview(initialStats, { publicCount: 0 }),
    weeklyReview: weeklyReviewService.buildWeeklyReview(initialEntries),
    plantAlbum: plantAlbumService.buildPlantAlbum(initialEntries, initialStats, { publicCount: 0 }),
    potDecoration: potDecorationService.buildPotDecoration(initialStats, { publicCount: 0 }),
    profileGuide: profileGuideService.buildProfileGuide({
      stats: initialStats,
      draftBasket: initialDraftBasket,
      publicStatus: initialPublicStatus,
      reminderPreview: initialReminderPreview
    }),
    reminderPreview: initialReminderPreview,
    reminderAuth: reminderPreviewService.buildReminderAuthGuide(initialSettings, getReminderRuntime()),
    draftBasket: initialDraftBasket,
    dataStatus: initialDataStatus,
    privacyNest: privacyNestService.buildPrivacyNest(initialDataStatus, initialPublicStatus, initialCloudReadiness, initialDraftBasket),
    publicStatus: initialPublicStatus,
    cloudReadiness: initialCloudReadiness,
    settings: initialSettings,
    isPublicDefault: initialSettings.privacyDefault === "public",
    backupText: "",
    importText: "",
    backupError: "",
    importPreview: null,
    importReady: false,
    shareText: "",
    shareCard: null,
    sharePosterCard: null,
    showBackupPanel: false,
    insight: ""
  },

  onShow() {
    const entries = entryService.getEntries();
    const stats = entryService.getStats();
    const plantIdentity = plantIdentityService.buildPlantIdentity(stats.plant, stats);
    const settings = settingsService.getSettings();
    const publicCount = this.getPublicCount();
    const reminderPreview = this.buildReminderPreview(settings, entries);
    const draftBasket = draftBasketService.buildDraftBasket();
    const dataStatus = this.buildDataStatus(entries, settings);
    const publicStatus = this.buildPublicStatus(entries, settings);
    const cloudReadiness = cloudModeService.buildCloudReadiness();
    this.setData({
      stats,
      plantIdentity,
      publicCount,
      moodTags: this.buildMoodTags(stats),
      milestones: milestoneService.buildMilestoneOverview(stats, { publicCount }),
      weeklyReview: weeklyReviewService.buildWeeklyReview(entries),
      plantAlbum: plantAlbumService.buildPlantAlbum(entries, stats, { publicCount }),
      potDecoration: potDecorationService.buildPotDecoration(stats, { publicCount }),
      profileGuide: this.buildProfileGuide(stats, draftBasket, publicStatus, reminderPreview),
      reminderPreview,
      reminderAuth: this.buildReminderAuth(settings),
      draftBasket,
      dataStatus,
      privacyNest: this.buildPrivacyNest(dataStatus, publicStatus, cloudReadiness, draftBasket),
      publicStatus,
      cloudReadiness,
      settings,
      isPublicDefault: settings.privacyDefault === "public",
      insight: this.buildInsight(stats, plantIdentity)
    });
  },

  getPublicCount() {
    return gardenService.getStoredBlooms().filter((item) => item.id === "mine").length;
  },

  buildReminderPreview(settings, entries) {
    return reminderPreviewService.buildReminderPreview(settings, entryService.buildCareSummary(entries || entryService.getEntries()));
  },

  buildReminderAuth(settings) {
    return reminderPreviewService.buildReminderAuthGuide(settings || settingsService.getSettings(), getReminderRuntime());
  },

  buildDataStatus(entries, settings) {
    return dataStatusService.buildDataStatus(entries || entryService.getEntries(), settings || settingsService.getSettings());
  },

  buildPublicStatus(entries, settings) {
    return publicStatusService.buildPublicStatus(
      entries || entryService.getEntries(),
      gardenService.getStoredBlooms(),
      settings || settingsService.getSettings()
    );
  },

  buildProfileGuide(stats, draftBasket, publicStatus, reminderPreview) {
    return profileGuideService.buildProfileGuide({
      stats: stats || entryService.getStats(),
      draftBasket: draftBasket || draftBasketService.buildDraftBasket(),
      publicStatus: publicStatus || this.buildPublicStatus(),
      reminderPreview: reminderPreview || this.buildReminderPreview()
    });
  },

  buildPrivacyNest(dataStatus, publicStatus, cloudReadiness, draftBasket) {
    return privacyNestService.buildPrivacyNest(
      dataStatus || this.data.dataStatus,
      publicStatus || this.data.publicStatus,
      cloudReadiness || this.data.cloudReadiness,
      draftBasket || this.data.draftBasket
    );
  },

  buildInsight(stats, identity) {
    if (!stats.totalEntries) return "花盆还在等第一滴水。写一句今天的小事，就会有一点点绿色冒出来。";
    if (stats.plant.state.isWilted) return `已经 ${stats.plant.state.gapDays} 天没有浇水，补写一件小事就能让它恢复。`;
    if (stats.streak >= 3) return `已经连续 ${stats.streak} 天照顾「${identity.name}」，它正在记住你的生活节奏。`;
    return `最近一次记录在 ${stats.lastDate}，「${identity.name}」今天也可以有一点新的颜色。`;
  },

  buildMoodTags(stats) {
    return Object.keys(stats.moodCounts || {}).map((label) => ({
      label,
      count: stats.moodCounts[label]
    })).sort((a, b) => b.count - a.count);
  },

  goHome() {
    wx.switchTab({
      url: "/pages/home/home"
    });
  },

  goHistory() {
    wx.switchTab({
      url: "/pages/history/history"
    });
  },

  goPlantDetail() {
    wx.navigateTo({
      url: "/pages/plant/plant"
    });
  },

  goGarden() {
    wx.switchTab({
      url: "/pages/garden/garden"
    });
  },

  handleProfileGuideAction(event) {
    const action = event.currentTarget.dataset.action;
    const date = event.currentTarget.dataset.date;
    if (action === "continueDraft") {
      this.continueDraft({ currentTarget: { dataset: { date } } });
      return;
    }
    if (action === "goHistory") {
      this.goHistory();
      return;
    }
    if (action === "goPlant") {
      this.goPlantDetail();
      return;
    }
    if (action === "goGarden") {
      this.goGarden();
      return;
    }
    this.goHome();
  },

  handlePrivacyNestAction(event) {
    const action = event.currentTarget.dataset.action;
    if (action === "openBackup") {
      if (!this.data.showBackupPanel) {
        this.toggleBackupPanel();
      }
      return;
    }
    if (action === "goGarden") {
      this.goGarden();
      return;
    }
    this.goHome();
  },

  confirmUnpublishPublicSnapshot() {
    wx.showModal({
      title: "收回公开快照？",
      content: "只会把自己的小花从本地公开花园移除，不会删除本机记录、草稿或植物成长数据。之后仍可从首页重新公开。",
      confirmText: "收回",
      confirmColor: "#9c3b2f",
      success: (res) => {
        if (!res.confirm) return;
        gardenService.unpublishMine();
        const entries = entryService.getEntries();
        const stats = entryService.getStats();
        const settings = settingsService.getSettings();
        const publicCount = this.getPublicCount();
        const publicStatus = this.buildPublicStatus(entries, settings);
        const dataStatus = this.buildDataStatus(entries, settings);
        this.setData({
          publicCount,
          milestones: milestoneService.buildMilestoneOverview(stats, { publicCount }),
          plantAlbum: plantAlbumService.buildPlantAlbum(entries, stats, { publicCount }),
          potDecoration: potDecorationService.buildPotDecoration(stats, { publicCount }),
          dataStatus,
          publicStatus,
          privacyNest: this.buildPrivacyNest(dataStatus, publicStatus, null, this.data.draftBasket),
          profileGuide: this.buildProfileGuide(stats, null, publicStatus, this.data.reminderPreview)
        });
        wx.showToast({
          title: "已收回",
          icon: "success"
        });
      }
    });
  },

  continueDraft(event) {
    const date = event.currentTarget.dataset.date;
    if (!date) return;
    entryService.setPendingEditDate(date);
    wx.switchTab({
      url: "/pages/home/home"
    });
  },

  deleteDraft(event) {
    const date = event.currentTarget.dataset.date;
    if (!date) return;
    wx.showModal({
      title: "删除这份草稿？",
      content: "只会删除本机未保存草稿，不会影响已经正式保存的记录。",
      confirmText: "删除",
      confirmColor: "#9c3b2f",
      success: (res) => {
        if (!res.confirm) return;
        draftService.clearDraft(date);
        const draftBasket = draftBasketService.buildDraftBasket();
        const dataStatus = this.buildDataStatus();
        this.setData({
          draftBasket,
          dataStatus,
          privacyNest: this.buildPrivacyNest(dataStatus, null, null, draftBasket),
          profileGuide: this.buildProfileGuide(null, draftBasket, null, this.data.reminderPreview)
        });
        wx.showToast({
          title: "已删除",
          icon: "success"
        });
      }
    });
  },

  confirmClearLocalData() {
    wx.showModal({
      title: "清空本机数据？",
      content: "会删除本机记录和花园缓存，设置会保留。这个操作不会影响未来云端数据。",
      confirmText: "清空",
      confirmColor: "#9c3b2f",
      success: (res) => {
        if (!res.confirm) return;
        entryService.clearEntries();
        gardenService.clearGarden();
        draftService.clearAllDrafts();
        const stats = entryService.getStats();
        const plantIdentity = plantIdentityService.buildPlantIdentity(stats.plant, stats);
        const publicCount = 0;
        const draftBasket = draftBasketService.buildDraftBasket();
        const reminderPreview = this.buildReminderPreview(this.data.settings, []);
        const publicStatus = this.buildPublicStatus([], this.data.settings);
        const dataStatus = this.buildDataStatus([], this.data.settings);
        const cloudReadiness = cloudModeService.buildCloudReadiness();
        this.setData({
          stats,
          plantIdentity,
          publicCount,
          moodTags: this.buildMoodTags(stats),
          milestones: milestoneService.buildMilestoneOverview(stats, { publicCount }),
          weeklyReview: weeklyReviewService.buildWeeklyReview([]),
          plantAlbum: plantAlbumService.buildPlantAlbum([], stats, { publicCount }),
          potDecoration: potDecorationService.buildPotDecoration(stats, { publicCount }),
          profileGuide: this.buildProfileGuide(stats, draftBasket, publicStatus, reminderPreview),
          reminderPreview,
          reminderAuth: this.buildReminderAuth(this.data.settings),
          draftBasket,
          dataStatus,
          publicStatus,
          privacyNest: this.buildPrivacyNest(dataStatus, publicStatus, cloudReadiness, draftBasket),
          cloudReadiness,
          insight: this.buildInsight(stats, plantIdentity)
        });
        wx.showToast({
          title: "已清空",
          icon: "success"
        });
      }
    });
  },

  toggleBackupPanel() {
    this.setData({
      showBackupPanel: !this.data.showBackupPanel,
      backupError: "",
      importPreview: null,
      importReady: false
    });
  },

  generateShareText() {
    this.setData({
      shareText: shareService.buildShareText(),
      shareCard: shareService.buildShareCard(),
      sharePosterCard: shareService.buildSharePosterCard()
    });
  },

  exportBackup() {
    this.setData({
      backupText: backupService.exportBackupText(),
      backupError: "",
      importPreview: null,
      importReady: false,
      showBackupPanel: true
    });
  },

  onImportInput(event) {
    const importText = event.detail.value;
    const importPreview = importText.trim() ? backupService.buildBackupPreview(importText) : null;
    this.setData({
      importText,
      importPreview,
      importReady: !!(importPreview && importPreview.ok),
      backupError: importPreview && !importPreview.ok ? importPreview.message : ""
    });
  },

  importBackup() {
    const importPreview = backupService.buildBackupPreview(this.data.importText);
    if (!importPreview.ok) {
      this.setData({
        importPreview,
        importReady: false,
        backupError: importPreview.message
      });
      return;
    }
    wx.showModal({
      title: "确认恢复备份？",
      content: `${importPreview.summaryText}\n恢复会覆盖当前本机记录、草稿、花园缓存和设置。`,
      confirmText: "确认恢复",
      confirmColor: "#9c3b2f",
      success: (res) => {
        if (!res.confirm) return;
        this.restoreBackupFromText(this.data.importText);
      }
    });
  },

  restoreBackupFromText(importText) {
    const result = backupService.importBackupText(importText);
    if (!result.ok) {
      this.setData({
        backupError: result.message,
        importReady: false
      });
      return;
    }
    const stats = entryService.getStats();
    const plantIdentity = plantIdentityService.buildPlantIdentity(stats.plant, stats);
    const settings = settingsService.getSettings();
    const publicCount = this.getPublicCount();
    const entries = entryService.getEntries();
    const reminderPreview = this.buildReminderPreview(settings, entries);
    const draftBasket = draftBasketService.buildDraftBasket();
    const publicStatus = this.buildPublicStatus(entries, settings);
    const dataStatus = this.buildDataStatus(entries, settings);
    const cloudReadiness = cloudModeService.buildCloudReadiness();
    this.setData({
      stats,
      plantIdentity,
      settings,
      isPublicDefault: settings.privacyDefault === "public",
      publicCount,
      moodTags: this.buildMoodTags(stats),
      milestones: milestoneService.buildMilestoneOverview(stats, { publicCount }),
      weeklyReview: weeklyReviewService.buildWeeklyReview(entries),
      plantAlbum: plantAlbumService.buildPlantAlbum(entries, stats, { publicCount }),
      potDecoration: potDecorationService.buildPotDecoration(stats, { publicCount }),
      profileGuide: this.buildProfileGuide(stats, draftBasket, publicStatus, reminderPreview),
      reminderPreview,
      reminderAuth: this.buildReminderAuth(settings),
      draftBasket,
      dataStatus,
      publicStatus,
      privacyNest: this.buildPrivacyNest(dataStatus, publicStatus, cloudReadiness, draftBasket),
      cloudReadiness,
      insight: this.buildInsight(stats, plantIdentity),
      importText: "",
      importPreview: null,
      importReady: false,
      backupError: ""
    });
    wx.showToast({
      title: "已恢复",
      icon: "success"
    });
  },

  togglePrivacy(event) {
    const settings = settingsService.updateSettings({
      privacyDefault: event.detail.value ? "public" : "private"
    });
    const publicStatus = this.buildPublicStatus(null, settings);
    const dataStatus = this.buildDataStatus(null, settings);
    this.setData({
      settings,
      isPublicDefault: settings.privacyDefault === "public",
      dataStatus,
      publicStatus,
      privacyNest: this.buildPrivacyNest(dataStatus, publicStatus),
      profileGuide: this.buildProfileGuide(null, null, publicStatus, this.data.reminderPreview)
    });
  },

  onDisplayNameInput(event) {
    const settings = settingsService.updateSettings({
      displayName: event.detail.value
    });
    const publicStatus = this.buildPublicStatus(null, settings);
    const dataStatus = this.buildDataStatus(null, settings);
    this.setData({
      settings,
      dataStatus,
      publicStatus,
      privacyNest: this.buildPrivacyNest(dataStatus, publicStatus),
      profileGuide: this.buildProfileGuide(null, null, publicStatus, this.data.reminderPreview)
    });
  },

  toggleGentleWilt(event) {
    const settings = settingsService.updateSettings({
      gentleWilt: event.detail.value
    });
    this.setData({ settings });
  },

  togglePlantReply(event) {
    const settings = settingsService.updateSettings({
      plantReplyEnabled: event.detail.value
    });
    const dataStatus = this.buildDataStatus(null, settings);
    this.setData({
      settings,
      dataStatus,
      privacyNest: this.buildPrivacyNest(dataStatus)
    });
  },

  toggleReminder(event) {
    const settings = settingsService.updateSettings({
      reminderEnabled: event.detail.value
    });
    const reminderPreview = this.buildReminderPreview(settings);
    this.setData({
      settings,
      reminderPreview,
      reminderAuth: this.buildReminderAuth(settings),
      profileGuide: this.buildProfileGuide(null, null, null, reminderPreview)
    });
  },

  onReminderTimeChange(event) {
    const settings = settingsService.updateSettings({
      reminderTime: event.detail.value
    });
    const reminderPreview = this.buildReminderPreview(settings);
    this.setData({
      settings,
      reminderPreview,
      reminderAuth: this.buildReminderAuth(settings),
      profileGuide: this.buildProfileGuide(null, null, null, reminderPreview)
    });
  }
});
