const entryService = require("../../services/entryService");
const monthlyReviewService = require("../../services/monthlyReviewService");
const monthlyRhythmService = require("../../services/monthlyRhythmService");
const memoryCapsuleService = require("../../services/memoryCapsuleService");
const monthlyLetterService = require("../../services/monthlyLetterService");
const draftService = require("../../services/draftService");
const gardenService = require("../../services/gardenService");
const publicTraceService = require("../../services/publicTraceService");
const historyActionService = require("../../services/historyActionService");
const plantTools = require("../../utils/plant");

Page({
  data: {
    entries: [],
    visibleEntries: [],
    calendar: entryService.getCalendarMonth(),
    monthlyReview: monthlyReviewService.buildMonthlyReview([], entryService.getCalendarMonth().month),
    monthlyRhythm: monthlyRhythmService.buildMonthlyRhythm([], entryService.getCalendarMonth().month),
    memoryCapsule: memoryCapsuleService.buildMemoryCapsule([], entryService.getCalendarMonth().month),
    monthlyLetter: monthlyLetterService.buildMonthlyLetter(
      monthlyReviewService.buildMonthlyReview([], entryService.getCalendarMonth().month),
      monthlyRhythmService.buildMonthlyRhythm([], entryService.getCalendarMonth().month),
      memoryCapsuleService.buildMemoryCapsule([], entryService.getCalendarMonth().month)
    ),
    publicTrace: publicTraceService.buildPublicTrace([], gardenService.getStoredBlooms()),
    selectedMonth: entryService.getCalendarMonth().month,
    viewMode: "month",
    searchQuery: "",
    activeMood: "all",
    historyEmpty: null,
    moodFilters: [],
    resultSummary: "",
    weekdays: ["日", "一", "二", "三", "四", "五", "六"]
  },

  onShow() {
    this.loadEntries();
  },

  loadEntries() {
    const entries = entryService.getEntries().slice().reverse();
    const filterResult = this.applyFilters(entries, this.data.selectedMonth, this.data.viewMode, this.data.searchQuery, this.data.activeMood);
    const publicTrace = this.buildPublicTrace(entries);
    const monthlyReview = monthlyReviewService.buildMonthlyReview(entries, this.data.selectedMonth);
    const monthlyRhythm = monthlyRhythmService.buildMonthlyRhythm(entries, this.data.selectedMonth);
    const memoryCapsule = memoryCapsuleService.buildMemoryCapsule(entries, this.data.selectedMonth);
    this.setData({
      entries,
      visibleEntries: this.decorateVisibleEntries(filterResult.entries, publicTrace),
      historyEmpty: this.buildHistoryEmpty(filterResult, entries),
      moodFilters: entryService.getMoodFilters(entries),
      resultSummary: this.buildResultSummary(filterResult),
      monthlyReview,
      monthlyRhythm,
      memoryCapsule,
      monthlyLetter: monthlyLetterService.buildMonthlyLetter(monthlyReview, monthlyRhythm, memoryCapsule, {
        currentMonth: entryService.getCalendarMonth().month
      }),
      publicTrace,
      calendar: entryService.getCalendarMonth(this.data.selectedMonth)
    });
  },

  applyFilters(entries, month, viewMode, query, activeMood) {
    return entryService.searchEntries(entries, {
      month,
      viewMode,
      query,
      moodLabel: activeMood
    });
  },

  buildResultSummary(result) {
    if (!result.hasActiveFilters) return `${result.total} 条记录`;
    const parts = [];
    if (result.query) parts.push(`包含“${result.query}”`);
    if (result.moodLabel) parts.push(`心情 ${result.moodLabel}`);
    return `${parts.join(" · ")} · ${result.total} 条`;
  },

  buildPublicTrace(entries) {
    return publicTraceService.buildPublicTrace(entries || entryService.getEntries().slice().reverse(), gardenService.getStoredBlooms());
  },

  decorateVisibleEntries(entries, publicTrace) {
    return publicTraceService.decorateEntries(entries, publicTrace || this.data.publicTrace);
  },

  buildHistoryEmpty(result, entries) {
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

    const currentMonth = entryService.getCalendarMonth().month;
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
  },

  refreshMonth(selectedMonth) {
    const entries = entryService.getEntries().slice().reverse();
    const filterResult = this.applyFilters(entries, selectedMonth, this.data.viewMode, this.data.searchQuery, this.data.activeMood);
    const publicTrace = this.buildPublicTrace(entries);
    const monthlyReview = monthlyReviewService.buildMonthlyReview(entries, selectedMonth);
    const monthlyRhythm = monthlyRhythmService.buildMonthlyRhythm(entries, selectedMonth);
    const memoryCapsule = memoryCapsuleService.buildMemoryCapsule(entries, selectedMonth);
    this.setData({
      selectedMonth,
      entries,
      visibleEntries: this.decorateVisibleEntries(filterResult.entries, publicTrace),
      historyEmpty: this.buildHistoryEmpty(filterResult, entries),
      moodFilters: entryService.getMoodFilters(entries),
      resultSummary: this.buildResultSummary(filterResult),
      monthlyReview,
      monthlyRhythm,
      memoryCapsule,
      monthlyLetter: monthlyLetterService.buildMonthlyLetter(monthlyReview, monthlyRhythm, memoryCapsule, {
        currentMonth: entryService.getCalendarMonth().month
      }),
      publicTrace,
      calendar: entryService.getCalendarMonth(selectedMonth)
    });
  },

  changeMonth(event) {
    const offset = Number(event.currentTarget.dataset.offset || 0);
    const selectedMonth = entryService.shiftMonth(this.data.selectedMonth, offset);
    this.refreshMonth(selectedMonth);
  },

  jumpCurrentMonth() {
    const selectedMonth = entryService.getCalendarMonth().month;
    this.refreshMonth(selectedMonth);
  },

  switchViewMode(event) {
    const viewMode = event.currentTarget.dataset.mode;
    const entries = entryService.getEntries().slice().reverse();
    const filterResult = this.applyFilters(entries, this.data.selectedMonth, viewMode, this.data.searchQuery, this.data.activeMood);
    this.setData({
      viewMode,
      entries,
      visibleEntries: this.decorateVisibleEntries(filterResult.entries),
      historyEmpty: this.buildHistoryEmpty(filterResult, entries),
      resultSummary: this.buildResultSummary(filterResult)
    });
  },

  onSearchInput(event) {
    const searchQuery = event.detail.value;
    const filterResult = this.applyFilters(this.data.entries, this.data.selectedMonth, this.data.viewMode, searchQuery, this.data.activeMood);
    this.setData({
      searchQuery,
      visibleEntries: this.decorateVisibleEntries(filterResult.entries),
      historyEmpty: this.buildHistoryEmpty(filterResult, this.data.entries),
      resultSummary: this.buildResultSummary(filterResult)
    });
  },

  clearSearch() {
    const filterResult = this.applyFilters(this.data.entries, this.data.selectedMonth, this.data.viewMode, "", this.data.activeMood);
    this.setData({
      searchQuery: "",
      visibleEntries: this.decorateVisibleEntries(filterResult.entries),
      historyEmpty: this.buildHistoryEmpty(filterResult, this.data.entries),
      resultSummary: this.buildResultSummary(filterResult)
    });
  },

  switchMood(event) {
    const activeMood = event.currentTarget.dataset.mood || "all";
    const filterResult = this.applyFilters(this.data.entries, this.data.selectedMonth, this.data.viewMode, this.data.searchQuery, activeMood);
    this.setData({
      activeMood,
      visibleEntries: this.decorateVisibleEntries(filterResult.entries),
      historyEmpty: this.buildHistoryEmpty(filterResult, this.data.entries),
      resultSummary: this.buildResultSummary(filterResult)
    });
  },

  handleEmptyAction(event) {
    const action = event.currentTarget.dataset.action;
    if (action === "clearFilters") {
      const filterResult = this.applyFilters(this.data.entries, this.data.selectedMonth, this.data.viewMode, "", "all");
      this.setData({
        searchQuery: "",
        activeMood: "all",
        visibleEntries: this.decorateVisibleEntries(filterResult.entries),
        historyEmpty: this.buildHistoryEmpty(filterResult, this.data.entries),
        resultSummary: this.buildResultSummary(filterResult)
      });
      return;
    }

    if (action === "viewAll") {
      const filterResult = this.applyFilters(this.data.entries, this.data.selectedMonth, "all", "", "all");
      this.setData({
        viewMode: "all",
        searchQuery: "",
        activeMood: "all",
        visibleEntries: this.decorateVisibleEntries(filterResult.entries),
        historyEmpty: this.buildHistoryEmpty(filterResult, this.data.entries),
        resultSummary: this.buildResultSummary(filterResult)
      });
      return;
    }

    if (action === "currentMonth") {
      const selectedMonth = entryService.getCalendarMonth().month;
      const filterResult = this.applyFilters(this.data.entries, selectedMonth, "month", "", "all");
      const monthlyReview = monthlyReviewService.buildMonthlyReview(this.data.entries, selectedMonth);
      const monthlyRhythm = monthlyRhythmService.buildMonthlyRhythm(this.data.entries, selectedMonth);
      const memoryCapsule = memoryCapsuleService.buildMemoryCapsule(this.data.entries, selectedMonth);
      this.setData({
        selectedMonth,
        viewMode: "month",
        searchQuery: "",
        activeMood: "all",
        visibleEntries: this.decorateVisibleEntries(filterResult.entries),
        historyEmpty: this.buildHistoryEmpty(filterResult, this.data.entries),
        resultSummary: this.buildResultSummary(filterResult),
        monthlyReview,
        monthlyRhythm,
        memoryCapsule,
        monthlyLetter: monthlyLetterService.buildMonthlyLetter(monthlyReview, monthlyRhythm, memoryCapsule, {
          currentMonth: selectedMonth
        }),
        calendar: entryService.getCalendarMonth(selectedMonth)
      });
      return;
    }

    if (action === "goHome") {
      this.goHome();
    }
  },

  goHome() {
    wx.switchTab({
      url: "/pages/home/home"
    });
  },

  goGarden() {
    wx.switchTab({
      url: "/pages/garden/garden"
    });
  },

  handlePublicTraceAction(event) {
    const action = event.currentTarget.dataset.action;
    if (action === "goGarden") {
      this.goGarden();
      return;
    }
    this.goHome();
  },

  handleMonthlyLetterAction(event) {
    const action = event.currentTarget.dataset.action;
    if (action === "goHome") {
      this.goHome();
      return;
    }

    if (action === "currentMonth") {
      this.handleEmptyAction({
        currentTarget: {
          dataset: {
            action: "currentMonth"
          }
        }
      });
      return;
    }

    if (action === "viewMonth") {
      const filterResult = this.applyFilters(
        this.data.entries,
        this.data.selectedMonth,
        "month",
        this.data.searchQuery,
        this.data.activeMood
      );
      this.setData({
        viewMode: "month",
        visibleEntries: this.decorateVisibleEntries(filterResult.entries),
        historyEmpty: this.buildHistoryEmpty(filterResult, this.data.entries),
        resultSummary: this.buildResultSummary(filterResult)
      });
    }
  },

  borrowMonthlyLetterStarter() {
    const starterText = this.data.monthlyLetter && this.data.monthlyLetter.starterText;
    if (!starterText) return;
    const today = plantTools.todayString();
    draftService.saveDraft(today, starterText);
    entryService.setPendingEditDate(today);
    wx.switchTab({
      url: "/pages/home/home"
    });
  },

  editEntry(event) {
    entryService.setPendingEditDate(event.currentTarget.dataset.date);
    wx.switchTab({
      url: "/pages/home/home"
    });
  },

  tapCalendarDay(event) {
    const date = event.currentTarget.dataset.date;
    const hasEntry = event.currentTarget.dataset.hasEntry;
    if (!date || !hasEntry) return;
    entryService.setPendingEditDate(date);
    wx.switchTab({
      url: "/pages/home/home"
    });
  },

  confirmDelete(event) {
    const id = event.currentTarget.dataset.id;
    const entry = this.data.visibleEntries.find((item) => item.id === id) || this.data.entries.find((item) => item.id === id);
    const deleteCopy = historyActionService.buildDeleteEntryCopy(entry);
    wx.showModal({
      title: deleteCopy.title,
      content: deleteCopy.content,
      confirmText: deleteCopy.confirmText,
      confirmColor: deleteCopy.confirmColor,
      success: (res) => {
        if (!res.confirm) return;
        entryService.deleteEntry(id);
        this.loadEntries();
        wx.showToast({
          title: "已删除",
          icon: "success"
        });
      }
    });
  }
});
