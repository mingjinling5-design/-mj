const entryService = require("../../services/entryService");
const plantTools = require("../../utils/plant");
const shareService = require("../../services/shareService");
const plantIdentityService = require("../../services/plantIdentityService");
const plantGeneInsightService = require("../../services/plantGeneInsightService");
const plantTimelineService = require("../../services/plantTimelineService");
const potDecorationService = require("../../services/potDecorationService");
const plantAlbumService = require("../../services/plantAlbumService");
const plantNextGrowthService = require("../../services/plantNextGrowthService");
const plantLanguageService = require("../../services/plantLanguageService");

const initialPlant = plantTools.buildPlant([]);
const initialStats = { totalEntries: 0, totalDays: 0, streak: 0, plant: initialPlant };
const initialIdentity = plantIdentityService.buildPlantIdentity(initialPlant, initialStats);

function getShareRuntime() {
  return typeof wx === "undefined" ? null : wx;
}

Page({
  data: {
    entries: [],
    recentEntries: [],
    plant: initialPlant,
    identity: initialIdentity,
    plantLanguage: plantLanguageService.buildPlantLanguage(initialPlant, initialIdentity, initialStats, []),
    geneInsight: plantGeneInsightService.buildPlantGeneInsight(initialPlant, []),
    potDecoration: potDecorationService.buildPotDecoration({ totalEntries: 0, totalDays: 0, streak: 0 }),
    nextGrowth: plantNextGrowthService.buildNextGrowthGuide(
      { totalEntries: 0, totalDays: 0, streak: 0, plant: initialPlant },
      plantAlbumService.buildPlantAlbum([], { totalEntries: 0, totalDays: 0, plant: initialPlant }),
      potDecorationService.buildPotDecoration({ totalEntries: 0, totalDays: 0, streak: 0 })
    ),
    geneRows: [],
    colorRows: [],
    growthTimeline: plantTimelineService.buildPlantTimeline([]),
    shareText: "",
    shareCard: null,
    sharePosterCard: null,
    posterReadiness: null
  },

  onShow() {
    this.loadPlant();
  },

  loadPlant() {
    const today = plantTools.todayString();
    const entries = entryService.getEntries();
    const stats = entryService.getStats(today);
    const plant = stats.plant;
    const identity = plantIdentityService.buildPlantIdentity(plant, stats);
    const potDecoration = potDecorationService.buildPotDecoration(stats);
    const plantAlbum = plantAlbumService.buildPlantAlbum(entries, stats);
    this.setData({
      entries,
      recentEntries: entries.slice().reverse().slice(0, 5),
      plant,
      identity,
      plantLanguage: plantLanguageService.buildPlantLanguage(plant, identity, stats, entries),
      geneInsight: plantGeneInsightService.buildPlantGeneInsight(plant, entries),
      potDecoration,
      nextGrowth: plantNextGrowthService.buildNextGrowthGuide(stats, plantAlbum, potDecoration),
      geneRows: this.buildGeneRows(plant, identity),
      colorRows: this.buildColorRows(plant),
      growthTimeline: plantTimelineService.buildPlantTimeline(entries),
      shareText: shareService.buildShareText(),
      shareCard: shareService.buildShareCard(),
      sharePosterCard: shareService.buildSharePosterCard(),
      posterReadiness: shareService.buildPosterReadiness(getShareRuntime())
    });
  },

  buildGeneRows(plant, identity) {
    return [
      { label: "名字", value: identity.name },
      { label: "编号", value: identity.code },
      { label: "稀有度", value: identity.rarityLabel },
      { label: "性格", value: identity.personality },
      { label: "情绪", value: plant.traits.moodLabel },
      { label: "叶形", value: this.leafName(plant.traits.leafShape) },
      { label: "花形", value: this.flowerName(plant.traits.flowerShape) },
      { label: "阶段", value: `${plant.stage}/5` },
      { label: "算法", value: plant.traits.algorithmVersion || plantTools.ALGORITHM_VERSION }
    ];
  },

  buildColorRows(plant) {
    return plant.traits.colors.map((color, index) => ({
      key: `${index}-${color}`,
      label: ["主枝", "叶片", "花瓣", "点缀"][index] || "颜色",
      color
    }));
  },

  leafName(shape) {
    const names = {
      round: "圆叶",
      long: "长叶",
      heart: "心形叶",
      thin: "细叶",
      fern: "羽状叶"
    };
    return names[shape] || shape;
  },

  flowerName(shape) {
    const names = {
      petal: "花瓣",
      bell: "铃形",
      cup: "杯形",
      bud: "花苞",
      star: "星形"
    };
    return names[shape] || shape;
  },

  goHome() {
    wx.switchTab({
      url: "/pages/home/home"
    });
  }
});
