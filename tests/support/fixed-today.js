const path = require("path");

// 核心 smoke test 里所有"今天"都以这个日期为准，断言才不会随运行日期漂移。
const DEFAULT_TODAY = "2026-07-01";

/**
 * 固定 plantTools.todayString() 的返回值。
 * 页面、统计、提醒预览都通过它取"当天"，直接依赖真实时钟会让
 * "gapDays >= 3 就枯萎""补写/更新"这类断言在某个日期之后必然失败。
 */
function freezeToday(today) {
  const plant = require(path.resolve(__dirname, "..", "..", "utils", "plant"));
  plant.setTodayOverride(today || DEFAULT_TODAY);

  return function restore() {
    plant.setTodayOverride(null);
  };
}

module.exports = { DEFAULT_TODAY, freezeToday };
