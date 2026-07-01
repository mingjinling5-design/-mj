const gardenService = require("../../services/gardenService");
const communitySafetyService = require("../../services/communitySafetyService");
const commentPreviewService = require("../../services/commentPreviewService");
const commentCareService = require("../../services/commentCareService");
const gardenVibeService = require("../../services/gardenVibeService");
const themeGardenService = require("../../services/themeGardenService");
const gardenInteractionService = require("../../services/gardenInteractionService");
const gardenSortService = require("../../services/gardenSortService");
const contentSafetyService = require("../../services/contentSafetyService");
const contentGuard = require("../../utils/contentGuard");

Page({
  data: {
    blooms: [],
    visibleBlooms: [],
    filterMode: "all",
    moodFilter: "all",
    moodFilters: [],
    sortMode: "recent",
    sortGuide: gardenSortService.buildGardenSortGuide("recent"),
    activeCommentId: "",
    commentDraft: "",
    commentPreview: commentPreviewService.buildCommentPreview(""),
    commentCare: commentCareService.buildCommentCareGuide(null, commentPreviewService.buildCommentPreview("")),
    gardenSummary: "",
    gardenVibe: gardenVibeService.buildGardenVibe([]),
    themeGarden: themeGardenService.buildThemeGarden([]),
    interactionGuide: gardenInteractionService.buildGardenInteractionGuide([]),
    gardenEmpty: null,
    safetySummary: communitySafetyService.buildCommunitySafetySummary([]),
    moderationQueue: communitySafetyService.buildModerationQueuePreview([]),
    commentPrompts: gardenInteractionService.buildGardenInteractionGuide([]).prompts
  },

  onLoad() {
    this.loadGarden();
  },

  onShow() {
    this.loadGarden();
  },

  loadGarden() {
    this.refreshGarden(gardenService.getBlooms());
  },

  refreshGarden(blooms) {
    const filterMode = this.data.filterMode;
    const moodFilter = this.data.moodFilter;
    const baseBlooms = blooms.filter((item) => {
      if (filterMode === "mine") return item.id === "mine";
      if (filterMode === "reported") return item.status === contentSafetyService.STATUS.REPORTED || this.hasModeratedComment(item);
      return item.status !== contentSafetyService.STATUS.REJECTED;
    });
    const filteredBlooms = moodFilter === "all"
      ? baseBlooms
      : baseBlooms.filter((item) => this.getBloomMoodLabel(item) === moodFilter);
    const visibleBlooms = this.sortBlooms(filteredBlooms, this.data.sortMode);
    const sortGuide = gardenSortService.buildGardenSortGuide(this.data.sortMode);
    const activeCommentBloom = this.data.activeCommentId
      ? blooms.find((item) => item.id === this.data.activeCommentId)
      : null;
    const interactionGuide = gardenInteractionService.buildGardenInteractionGuide(visibleBlooms, {
      filterMode,
      moodFilter,
      sortMode: this.data.sortMode
    });
    this.setData({
      blooms,
      visibleBlooms,
      moodFilters: this.buildMoodFilters(baseBlooms),
      gardenSummary: this.buildGardenSummary(visibleBlooms, filterMode, sortGuide, moodFilter),
      sortGuide,
      gardenVibe: gardenVibeService.buildGardenVibe(visibleBlooms, { filterMode, moodFilter, sortMode: this.data.sortMode }),
      themeGarden: themeGardenService.buildThemeGarden(visibleBlooms),
      interactionGuide,
      commentCare: commentCareService.buildCommentCareGuide(activeCommentBloom, this.data.commentPreview, {
        filterMode,
        moodFilter,
        sortMode: this.data.sortMode
      }),
      gardenEmpty: this.buildGardenEmptyState(visibleBlooms, filterMode, moodFilter, baseBlooms.length),
      safetySummary: communitySafetyService.buildCommunitySafetySummary(blooms),
      moderationQueue: communitySafetyService.buildModerationQueuePreview(blooms),
      commentPrompts: interactionGuide.prompts
    });
  },

  hasModeratedComment(item) {
    return (item.comments || []).some((comment) => {
      return comment.status === contentSafetyService.STATUS.REPORTED || comment.status === contentSafetyService.STATUS.REJECTED;
    });
  },

  getBloomMoodLabel(item) {
    return item && item.plant && item.plant.traits && item.plant.traits.moodLabel ? item.plant.traits.moodLabel : "等待";
  },

  buildMoodFilters(blooms) {
    const counts = {};
    blooms.forEach((item) => {
      const label = this.getBloomMoodLabel(item);
      counts[label] = (counts[label] || 0) + 1;
    });
    return [{ label: "all", count: blooms.length, text: "全部心情" }].concat(Object.keys(counts).sort((a, b) => counts[b] - counts[a]).map((label) => ({
      label,
      count: counts[label],
      text: `${label} ${counts[label]}`
    })));
  },

  sortBlooms(blooms, sortMode) {
    return blooms.slice().sort((a, b) => {
      if (sortMode === "popular") {
        const scoreA = (Number(a.likes) || 0) * 3 + ((a.comments || []).length);
        const scoreB = (Number(b.likes) || 0) * 3 + ((b.comments || []).length);
        if (scoreA !== scoreB) return scoreB - scoreA;
      }
      return (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0);
    });
  },

  buildGardenSummary(blooms, filterMode, sortGuide, moodFilter) {
    const filterName = filterMode === "mine" ? "我的小花" : filterMode === "reported" ? "已标记内容" : "公开小花";
    const sortName = sortGuide && sortGuide.summaryText ? sortGuide.summaryText : "最新优先";
    const moodName = moodFilter && moodFilter !== "all" ? `${moodFilter} · ` : "";
    const likeCount = blooms.reduce((sum, item) => sum + (Number(item.likes) || 0), 0);
    const commentCount = blooms.reduce((sum, item) => sum + ((item.comments || []).length), 0);
    return `${moodName}${filterName} ${blooms.length} 朵 · ${sortName} · ${likeCount} 个赞 · ${commentCount} 条评论`;
  },

  buildGardenEmptyState(blooms, filterMode, moodFilter, baseCount) {
    if (blooms.length) return null;
    if (moodFilter && moodFilter !== "all") {
      return {
        title: `暂时没有「${moodFilter}」的小花`,
        message: baseCount ? "换一个心情颜色看看，花园里可能藏着别的温柔。" : "当前视图还没有小花，先回到全部花园看看。",
        actionLabel: baseCount ? "查看全部心情" : "查看全部花园",
        action: baseCount ? "clearMood" : "viewAll"
      };
    }
    if (filterMode === "mine") {
      return {
        title: "你的小花还没有公开",
        message: "先回花盆写下一件小事，等它长出一点颜色后，再主动放进公开花园。",
        actionLabel: "去浇水",
        action: "goHome"
      };
    }
    if (filterMode === "reported") {
      return {
        title: "现在没有被标记的内容",
        message: "花园暂时很安静。正式版会把举报和审核交给云端流程处理。",
        actionLabel: "回到全部",
        action: "viewAll"
      };
    }
    return {
      title: "花园还在等第一批小花",
      message: "可以先换一批本地示例，或者从花盆公开自己的小花。",
      actionLabel: "换一批示例",
      action: "seedDemo"
    };
  },

  handleEmptyAction(event) {
    const action = event.currentTarget.dataset.action;
    if (action === "clearMood") {
      this.setData({ moodFilter: "all" });
      this.refreshGarden(this.data.blooms);
      return;
    }
    if (action === "viewAll") {
      this.setData({
        filterMode: "all",
        moodFilter: "all"
      });
      this.refreshGarden(this.data.blooms);
      return;
    }
    if (action === "goHome") {
      wx.switchTab({
        url: "/pages/home/home"
      });
      return;
    }
    this.seedDemo();
  },

  persist(blooms) {
    gardenService.setBlooms(blooms);
    this.refreshGarden(blooms);
  },

  switchFilter(event) {
    this.setData({
      filterMode: event.currentTarget.dataset.mode,
      moodFilter: "all"
    });
    this.refreshGarden(this.data.blooms);
  },

  switchMoodFilter(event) {
    this.setData({
      moodFilter: event.currentTarget.dataset.mood || "all"
    });
    this.refreshGarden(this.data.blooms);
  },

  switchSort(event) {
    this.setData({
      sortMode: event.currentTarget.dataset.mode
    });
    this.refreshGarden(this.data.blooms);
  },

  seedDemo() {
    const blooms = gardenService.createDemoBlooms();
    this.persist(blooms);
  },

  likeBloom(event) {
    const id = event.currentTarget.dataset.id;
    this.refreshGarden(gardenService.likeBloom(id));
  },

  getCommentBloom(id) {
    return this.data.blooms.find((item) => item.id === id) || null;
  },

  focusComment(event) {
    const id = event.currentTarget.dataset.id;
    const commentPreview = commentPreviewService.buildCommentPreview("");
    this.setData({
      activeCommentId: id,
      commentDraft: "",
      commentPreview,
      commentCare: commentCareService.buildCommentCareGuide(this.getCommentBloom(id), commentPreview, {
        filterMode: this.data.filterMode,
        moodFilter: this.data.moodFilter,
        sortMode: this.data.sortMode
      })
    });
  },

  onCommentInput(event) {
    const commentDraft = event.detail.value;
    const commentPreview = commentPreviewService.buildCommentPreview(commentDraft);
    this.setData({
      commentDraft,
      commentPreview,
      commentCare: commentCareService.buildCommentCareGuide(this.getCommentBloom(this.data.activeCommentId), commentPreview, {
        filterMode: this.data.filterMode,
        moodFilter: this.data.moodFilter,
        sortMode: this.data.sortMode
      })
    });
  },

  applyCommentPrompt(event) {
    const commentDraft = event.currentTarget.dataset.prompt || "";
    const commentPreview = commentPreviewService.buildCommentPreview(commentDraft);
    this.setData({
      commentDraft,
      commentPreview,
      commentCare: commentCareService.buildCommentCareGuide(this.getCommentBloom(this.data.activeCommentId), commentPreview, {
        filterMode: this.data.filterMode,
        moodFilter: this.data.moodFilter,
        sortMode: this.data.sortMode
      })
    });
  },

  sendComment(event) {
    const validation = contentGuard.validateCommentText(this.data.commentDraft);
    if (!validation.ok) {
      wx.showToast({
        title: validation.message,
        icon: "none"
      });
      return;
    }
    const id = event.currentTarget.dataset.id;
    const blooms = gardenService.addComment(id, validation.text);
    this.refreshGarden(blooms);
    const commentPreview = commentPreviewService.buildCommentPreview("");
    this.setData({
      activeCommentId: "",
      commentDraft: "",
      commentPreview,
      commentCare: commentCareService.buildCommentCareGuide(null, commentPreview)
    });
  },

  deleteComment(event) {
    const bloomId = event.currentTarget.dataset.bloomId;
    const commentId = event.currentTarget.dataset.commentId;
    this.refreshGarden(gardenService.deleteComment(bloomId, commentId));
  },

  reportComment(event) {
    const bloomId = event.currentTarget.dataset.bloomId;
    const commentId = event.currentTarget.dataset.commentId;
    wx.showModal({
      title: "标记这条评论？",
      content: "当前只会在本机加入复查队列。正式版仍需要云端举报和审核流程。",
      confirmText: "标记",
      confirmColor: "#9c3b2f",
      success: (res) => {
        if (!res.confirm) return;
        this.refreshGarden(gardenService.reportComment(bloomId, commentId));
        wx.showToast({
          title: "已标记",
          icon: "success"
        });
      }
    });
  },

  reportBloom(event) {
    const id = event.currentTarget.dataset.id;
    wx.showModal({
      title: "标记这朵小花？",
      content: "当前会先在本机标记。正式版会接举报和审核流程。",
      confirmText: "标记",
      confirmColor: "#9c3b2f",
      success: (res) => {
        if (!res.confirm) return;
        this.refreshGarden(gardenService.reportBloom(id));
        wx.showToast({
          title: "已标记",
          icon: "success"
        });
      }
    });
  },

  unpublishMine() {
    wx.showModal({
      title: "收回这朵小花？",
      content: "只会把它从本地公开花园移除，不会删除你的私密记录。之后仍然可以从首页再次公开。",
      confirmText: "收回",
      confirmColor: "#9c3b2f",
      success: (res) => {
        if (!res.confirm) return;
        this.refreshGarden(gardenService.unpublishMine());
        wx.showToast({
          title: "已收回",
          icon: "success"
        });
      }
    });
  }
});
