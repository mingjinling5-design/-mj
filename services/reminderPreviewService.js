const plantTools = require("../utils/plant");

const DEFAULT_TIME = "21:30";
const AUTH_VERSION = "reminder-auth-v1";

function normalizeTime(value) {
  const text = typeof value === "string" ? value : "";
  return /^\d{2}:\d{2}$/.test(text) ? text : DEFAULT_TIME;
}

function addDays(dateText, offset) {
  const date = new Date(`${dateText}T00:00:00`);
  date.setDate(date.getDate() + offset);
  return plantTools.todayString(date);
}

function buildNextDate(careSummary, currentDate) {
  const today = currentDate || plantTools.todayString();
  if (careSummary && careSummary.hasTodayEntry) return addDays(today, 1);
  return today;
}

function buildEnabledCopy(careSummary) {
  const care = careSummary || {};
  if (care.tone === "empty") {
    return {
      tone: "empty",
      title: "会轻轻提醒你种下第一片叶",
      message: "还没有记录时，提醒只负责把入口放到眼前，不催促。"
    };
  }
  if (care.tone === "hydrated") {
    return {
      tone: "hydrated",
      title: "今天已经浇过水",
      message: "下一次提醒会放到明天，让小花和你都喘口气。"
    };
  }
  if (care.tone === "warning") {
    return {
      tone: "warning",
      title: "今晚会提醒你补一滴水",
      message: "已经接近枯萎线，写一句小事就能稳稳接住它。"
    };
  }
  if (care.tone === "wilted") {
    return {
      tone: "wilted",
      title: "会温柔提醒你回来看看",
      message: "枯萎不是惩罚，只是提醒这里还有一株小花在等你。"
    };
  }
  return {
    tone: "needsWater",
    title: "今天还没浇水",
    message: "到点后适合写一句很小的事，让今天留下一个颜色。"
  };
}

function buildReminderPreview(settings, careSummary, currentDate) {
  const source = settings || {};
  const nextTime = normalizeTime(source.reminderTime);
  const enabled = !!source.reminderEnabled;
  if (!enabled) {
    return {
      badge: "未开启",
      enabled: false,
      message: "开启后会先显示本地提醒偏好，正式版再请求微信订阅消息授权。",
      nextDate: "",
      nextDateLabel: "未安排",
      nextTime,
      title: "每日提醒未开启",
      tone: "off"
    };
  }

  const copy = buildEnabledCopy(careSummary);
  const nextDate = buildNextDate(careSummary, currentDate);
  return {
    badge: "已开启",
    enabled: true,
    message: copy.message,
    nextDate,
    nextDateLabel: nextDate === (currentDate || plantTools.todayString()) ? "今天" : "明天",
    nextTime,
    title: copy.title,
    tone: copy.tone
  };
}

function buildReminderAuthGuide(settings, runtime, config) {
  const source = settings || {};
  const options = config || {};
  const enabled = !!source.reminderEnabled;
  const nextTime = normalizeTime(source.reminderTime);
  const hasApi = !!(runtime && typeof runtime.requestSubscribeMessage === "function");
  const templateId = options.templateId || "";
  const hasTemplate = !!templateId;
  const canRequest = enabled && hasApi && hasTemplate;
  let reason = "ready";
  let tone = "ready";
  let title = "可以发起订阅授权";
  let message = "正式接入时，需要在用户点击后调用订阅消息授权，并保存授权结果。";

  if (!enabled) {
    reason = "disabled";
    tone = "off";
    title = "每日提醒未开启";
    message = "先打开本机提醒偏好，再继续检查订阅消息授权条件。";
  } else if (!hasApi) {
    reason = "missing_api";
    tone = "local";
    title = "当前只保存提醒偏好";
    message = "本地原型不会调用 wx.requestSubscribeMessage，正式版接入前需要在微信环境中验证 API。";
  } else if (!hasTemplate) {
    reason = "missing_template";
    tone = "warning";
    title = "还缺订阅消息模板";
    message = "检测到订阅消息 API，但还需要确认模板 ID、触发场景和拒绝后的降级文案。";
  }

  return {
    version: AUTH_VERSION,
    canRequest,
    reason,
    tone,
    title,
    message,
    chips: [
      {
        key: "enabled",
        label: "提醒偏好",
        value: enabled ? "已开启" : "未开启",
        tone: enabled ? "ok" : "empty"
      },
      {
        key: "time",
        label: "本机时间",
        value: nextTime,
        tone: "local"
      },
      {
        key: "api",
        label: "订阅 API",
        value: hasApi ? "已检测" : "未检测",
        tone: hasApi ? "ok" : "warning"
      },
      {
        key: "template",
        label: "模板 ID",
        value: hasTemplate ? "已配置" : "待配置",
        tone: hasTemplate ? "ok" : "warning"
      }
    ],
    steps: [
      {
        key: "preference",
        label: "保存本机提醒偏好",
        done: true
      },
      {
        key: "official-docs",
        label: "确认官方订阅消息规则",
        done: false
      },
      {
        key: "template",
        label: "配置订阅消息模板 ID",
        done: hasTemplate
      },
      {
        key: "permission",
        label: "用户点击后请求授权",
        done: false
      }
    ]
  };
}

module.exports = {
  AUTH_VERSION,
  DEFAULT_TIME,
  buildReminderAuthGuide,
  buildReminderPreview,
  normalizeTime
};
