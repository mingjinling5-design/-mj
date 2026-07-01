const plantTools = require("../../utils/plant");
const entryService = require("../../services/entryService");
const gardenService = require("../../services/gardenService");
const settingsService = require("../../services/settingsService");
const draftService = require("../../services/draftService");
const plantIdentityService = require("../../services/plantIdentityService");
const plantReplyService = require("../../services/plantReplyService");
const publicPreviewService = require("../../services/publicPreviewService");
const publicStatusService = require("../../services/publicStatusService");
const draftPreviewService = require("../../services/draftPreviewService");
const carePlanService = require("../../services/carePlanService");
const entryDateContextService = require("../../services/entryDateContextService");
const writingPromptService = require("../../services/writingPromptService");
const ambientSceneService = require("../../services/ambientSceneService");
const potDecorationService = require("../../services/potDecorationService");
const memoryEchoService = require("../../services/memoryEchoService");
const growthMomentService = require("../../services/growthMomentService");
const contentGuard = require("../../utils/contentGuard");

const initialCareSummary = entryService.buildCareSummary([]);
const initialDateContext = entryDateContextService.buildEntryDateContext({
  entryDate: plantTools.todayString(),
  today: plantTools.todayString(),
  careSummary: initialCareSummary
});
const initialPromptDeck = writingPromptService.buildWritingPromptDeck(initialCareSummary, initialDateContext);

Page({
  data: {
    today: plantTools.todayString(),
    entryDate: plantTools.todayString(),
    draft: "",
    entries: [],
    recentEntries: [],
    plant: plantTools.buildPlant([]),
    potDecoration: potDecorationService.buildPotDecoration({ totalEntries: 0, totalDays: 0, streak: 0 }),
    plantReply: plantReplyService.buildReplyForEntry(null),
    showPlantReply: settingsService.isPlantReplyEnabled(),
    careSummary: initialCareSummary,
    carePlan: carePlanService.buildCarePlan(initialCareSummary, []),
    ambientScene: ambientSceneService.buildAmbientScene({
      today: plantTools.todayString(),
      entries: [],
      careSummary: initialCareSummary
    }),
    growthMoment: growthMomentService.buildGrowthMoment(null, plantTools.buildPlant([])),
    memoryEcho: memoryEchoService.buildMemoryEcho([], { entryDate: plantTools.todayString(), today: plantTools.todayString() }),
    dateContext: initialDateContext,
    publicPreview: publicPreviewService.buildPublicPreview([]),
    publicStatus: publicStatusService.buildPublicStatus([], []),
    publicActionDisabled: true,
    draftPreview: draftPreviewService.buildDraftPreview(""),
    hasEntryForDate: false,
    saveButtonLabel: "开始记录",
    promptDeck: initialPromptDeck,
    prompts: initialPromptDeck.prompts,
    careNote: "",
    draftStatus: "",
    error: "",
    showWelcomeCard: false
  },

  onLoad() {
    this.loadEntries();
  },

  onShow() {
    this.loadEntries();
  },

  loadEntries() {
    const entries = entryService.getEntries();
    const pendingEditDate = entryService.consumePendingEditDate();
    this.refresh(entries, pendingEditDate || this.data.entryDate, !!pendingEditDate);
  },

  refresh(entries, entryDate, resetWhenMissing) {
    const ordered = entries.slice().sort((a, b) => a.date.localeCompare(b.date));
    const existing = ordered.find((entry) => entry.date === entryDate);
    const today = plantTools.todayString();
    const plant = plantTools.buildPlant(ordered, today);
    const careSummary = entryService.buildCareSummary(ordered, today);
    const stats = entryService.getStats(today);
    const identity = plantIdentityService.buildPlantIdentity(stats.plant, stats);
    const settings = settingsService.getSettings();
    const showPlantReply = settingsService.isPlantReplyEnabled(settings);
    const plantReply = showPlantReply ? plantReplyService.buildLatestReply(ordered, plant, identity) : null;
    const publicPreview = publicPreviewService.buildPublicPreview(ordered, settings);
    const publicStatus = publicStatusService.buildPublicStatus(ordered, gardenService.getStoredBlooms(), settings);
    const savedDraft = draftService.getDraftText(entryDate);
    const nextDraft = savedDraft || (existing ? existing.text : resetWhenMissing ? "" : this.data.draft);
    const dateContext = entryDateContextService.buildEntryDateContext({
      entryDate,
      today,
      existingEntry: existing,
      draftText: savedDraft,
      careSummary
    });
    const promptDeck = writingPromptService.buildWritingPromptDeck(careSummary, dateContext);
    const momentEntry = existing || ordered[ordered.length - 1] || null;
    this.setData({
      today,
      entryDate,
      entries: ordered,
      recentEntries: ordered.slice().reverse().slice(0, 4),
      plant,
      potDecoration: potDecorationService.buildPotDecoration(stats),
      plantReply,
      showPlantReply,
      careSummary,
      carePlan: carePlanService.buildCarePlan(careSummary, ordered),
      ambientScene: ambientSceneService.buildAmbientScene({
        today,
        entries: ordered,
        careSummary
      }),
      growthMoment: growthMomentService.buildGrowthMoment(momentEntry, plant, {
        isBackfill: !!(momentEntry && momentEntry.date !== today && momentEntry.date === entryDate)
      }),
      memoryEcho: memoryEchoService.buildMemoryEcho(ordered, { entryDate, today }),
      dateContext,
      promptDeck,
      prompts: promptDeck.prompts,
      publicPreview,
      publicStatus,
      publicActionDisabled: this.buildPublicActionDisabled(ordered, plant, publicPreview, publicStatus),
      draft: nextDraft,
      draftPreview: draftPreviewService.buildDraftPreview(nextDraft),
      draftStatus: savedDraft ? "已恢复本机草稿" : "",
      hasEntryForDate: !!existing,
      saveButtonLabel: this.buildSaveButtonLabel(!!existing, entryDate, today, careSummary),
      careNote: this.buildCareNote(plant, settings),
      showWelcomeCard: !settings.welcomeAcknowledged
    });
  },

  buildSaveButtonLabel(hasEntry, entryDate, today, careSummary) {
    if (hasEntry) return "更新这天";
    if (entryDate !== today) return "补写这天";
    return careSummary.actionLabel;
  },

  buildCareNote(plant, settings) {
    if (!plant.state.isWilted) return "";
    if (settings.gentleWilt) {
      return `它只是有点累，已经 ${plant.state.gapDays} 天没被看见了。补写一件小事，它会慢慢舒展开。`;
    }
    return `已经 ${plant.state.gapDays} 天没有浇水，补写一件小事就会恢复。`;
  },

  buildPublicActionDisabled(entries, plant, publicPreview, publicStatus) {
    const status = publicStatus || {};
    const canViewGarden = status.state === "synced" || status.state === "reported" || status.state === "rejected";
    if (canViewGarden) return false;
    if (!entries || !entries.length) return true;
    if (!plant || plant.stage === 0) return true;
    return !(publicPreview && publicPreview.canPublish);
  },

  onInput(event) {
    const draft = event.detail.value;
    draftService.saveDraft(this.data.entryDate, draft);
    this.setData({
      draft,
      draftPreview: draftPreviewService.buildDraftPreview(draft),
      draftStatus: draft.trim() ? "草稿已保存" : "",
      error: ""
    });
  },

  applyPrompt(event) {
    const prompt = event.currentTarget.dataset.prompt;
    draftService.saveDraft(this.data.entryDate, prompt);
    this.setData({
      draft: prompt,
      draftPreview: draftPreviewService.buildDraftPreview(prompt),
      draftStatus: "草稿已保存",
      error: ""
    });
  },

  onDateChange(event) {
    const entryDate = event.detail.value;
    const existing = this.data.entries.find((entry) => entry.date === entryDate);
    const savedDraft = draftService.getDraftText(entryDate);
    const nextDraft = savedDraft || (existing ? existing.text : "");
    const dateContext = entryDateContextService.buildEntryDateContext({
      entryDate,
      today: this.data.today,
      existingEntry: existing,
      draftText: savedDraft,
      careSummary: this.data.careSummary
    });
    const promptDeck = writingPromptService.buildWritingPromptDeck(this.data.careSummary, dateContext);
    const momentEntry = existing || this.data.entries[this.data.entries.length - 1] || null;
    this.setData({
      entryDate,
      draft: nextDraft,
      draftPreview: draftPreviewService.buildDraftPreview(nextDraft),
      growthMoment: growthMomentService.buildGrowthMoment(momentEntry, this.data.plant, {
        isBackfill: !!(momentEntry && momentEntry.date !== this.data.today && momentEntry.date === entryDate)
      }),
      memoryEcho: memoryEchoService.buildMemoryEcho(this.data.entries, { entryDate, today: this.data.today }),
      dateContext,
      promptDeck,
      prompts: promptDeck.prompts,
      draftStatus: savedDraft ? "已恢复本机草稿" : "",
      hasEntryForDate: !!existing,
      saveButtonLabel: this.buildSaveButtonLabel(!!existing, entryDate, this.data.today, this.data.careSummary),
      error: ""
    });
  },

  applyMemoryEchoPrompt() {
    const starterText = this.data.memoryEcho && this.data.memoryEcho.starterText;
    if (!starterText) return;
    draftService.saveDraft(this.data.entryDate, starterText);
    this.setData({
      draft: starterText,
      draftPreview: draftPreviewService.buildDraftPreview(starterText),
      draftStatus: "已借用旧日回声",
      error: ""
    });
  },

  saveEntry() {
    const validation = contentGuard.validateEntryText(this.data.draft);
    if (!validation.ok) {
      this.setData({ error: validation.message });
      return;
    }
    const entryDate = this.data.entryDate;
    const wasWilted = this.data.plant.state.isWilted;
    const wasExisting = this.data.hasEntryForDate;
    const entries = entryService.saveEntry(validation.text, entryDate);
    draftService.clearDraft(entryDate);
    this.refresh(entries, entryDate);
    const savedEntry = entries.find((entry) => entry.date === entryDate);
    const stats = entryService.getStats(this.data.today);
    const identity = plantIdentityService.buildPlantIdentity(stats.plant, stats);
    if (settingsService.isPlantReplyEnabled()) {
      this.setData({
        growthMoment: growthMomentService.buildGrowthMoment(savedEntry, stats.plant, {
          wasWilted,
          isBackfill: entryDate !== this.data.today,
          isUpdate: wasExisting
        }),
        plantReply: plantReplyService.buildReplyForEntry(savedEntry, stats.plant, identity, {
          wasWilted,
          isBackfill: entryDate !== this.data.today
        }),
        showPlantReply: true
      });
    } else {
      this.setData({
        growthMoment: growthMomentService.buildGrowthMoment(savedEntry, stats.plant, {
          wasWilted,
          isBackfill: entryDate !== this.data.today,
          isUpdate: wasExisting
        }),
        plantReply: null,
        showPlantReply: false
      });
    }
    wx.showToast({
      title: wasWilted ? "已经恢复" : "长出来了",
      icon: "success"
    });
  },

  dismissWelcomeCard() {
    settingsService.acknowledgeWelcome();
    this.setData({ showWelcomeCard: false });
  },

  publishPlant() {
    if (!this.data.entries.length) return;
    const publicPreview = publicPreviewService.buildPublicPreview(this.data.entries, settingsService.getSettings());
    if (!publicPreview.canPublish) {
      this.setData({ error: publicPreview.reviewMessage });
      return;
    }
    if (!settingsService.isPublicByDefault()) {
      wx.showModal({
        title: "公开这株小花？",
        content: publicPreview.modalContent,
        confirmText: "公开",
        confirmColor: "#2f6b4f",
        success: (res) => {
          if (res.confirm) this.doPublishPlant();
        }
      });
      return;
    }
    this.doPublishPlant();
  },

  handlePublicStatusAction() {
    const status = this.data.publicStatus || {};
    if (status.state === "synced" || status.state === "reported" || status.state === "rejected") {
      wx.switchTab({
        url: "/pages/garden/garden"
      });
      return;
    }
    this.publishPlant();
  },

  doPublishPlant() {
    gardenService.publishMine(this.data.entries, {
      ownerName: settingsService.getDisplayName()
    });
    wx.showToast({
      title: "已放进花园",
      icon: "success"
    });
    wx.switchTab({
      url: "/pages/garden/garden"
    });
  },

  goPlantDetail() {
    wx.navigateTo({
      url: "/pages/plant/plant"
    });
  }
});
