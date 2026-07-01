const storage = require("../storage");

const DOCS_VERSION = "wechat-docs-2026-07-01";
const READINESS_VERSION = "cloud-readiness-v1";
const DEFAULT_CONFIG = {
  enabled: false,
  envId: "",
  docsVersion: DOCS_VERSION
};

function normalizeConfig(input) {
  const source = input && typeof input === "object" ? input : {};
  const enabled = source.enabled === true;
  const envId = typeof source.envId === "string" ? source.envId.trim() : "";
  const canUseCloud = enabled && !!envId;
  return {
    enabled,
    envId,
    docsVersion: source.docsVersion || DOCS_VERSION,
    mode: canUseCloud ? "cloud" : "local",
    canUseCloud,
    reason: !enabled ? "cloud_disabled" : envId ? "ready" : "missing_env_id"
  };
}

function getCloudConfig() {
  return normalizeConfig(storage.read("cloudConfig", DEFAULT_CONFIG));
}

function saveCloudConfig(input) {
  return storage.write("cloudConfig", normalizeConfig(input));
}

function hasRequiredWxCloudApi(wxRef) {
  const wxObject = wxRef || (typeof wx !== "undefined" ? wx : null);
  return !!(
    wxObject &&
    wxObject.cloud &&
    typeof wxObject.cloud.init === "function" &&
    typeof wxObject.cloud.callFunction === "function" &&
    typeof wxObject.cloud.database === "function"
  );
}

function getRuntimeStatus(wxRef) {
  const config = getCloudConfig();
  const hasCloudApi = hasRequiredWxCloudApi(wxRef);
  if (!config.canUseCloud) {
    return {
      ...config,
      hasCloudApi,
      ready: false
    };
  }
  if (!hasCloudApi) {
    return {
      ...config,
      hasCloudApi,
      ready: false,
      reason: "missing_wx_cloud_api"
    };
  }
  return {
    ...config,
    hasCloudApi,
    ready: true,
    reason: "ready"
  };
}

function buildUnavailableResult(operation, status) {
  const runtime = status || getRuntimeStatus();
  return {
    ok: false,
    operation,
    mode: "local",
    reason: runtime.reason,
    recoverable: true
  };
}

function buildReadinessCopy(runtime) {
  if (runtime.ready) {
    return {
      title: "云能力预检通过",
      tone: "cloud",
      message: "检测到云环境、envId 和 wx.cloud API 都可用。下一步仍应按迁移计划接入服务适配和权限测试。"
    };
  }
  if (runtime.reason === "missing_env_id") {
    return {
      title: "还缺云环境 ID",
      tone: "warning",
      message: "云模式开关已打开，但还没有配置 envId。当前记录仍只保存在本机。"
    };
  }
  if (runtime.reason === "missing_wx_cloud_api") {
    return {
      title: "运行环境还不能用云能力",
      tone: "warning",
      message: "已经配置 envId，但当前环境没有完整 wx.cloud API。请在微信开发者工具或真机环境继续验证。"
    };
  }
  return {
    title: "当前保持本机原型",
    tone: "local",
    message: "云模式没有开启，记录、草稿和花园缓存都不会上传。正式接云前仍需完成登录、数据库、内容安全和权限验证。"
  };
}

function buildCloudReadiness(status) {
  const runtime = status || getRuntimeStatus();
  const copy = buildReadinessCopy(runtime);
  return {
    version: READINESS_VERSION,
    ready: runtime.ready === true,
    reason: runtime.reason,
    title: copy.title,
    tone: copy.tone,
    message: copy.message,
    chips: [
      { key: "mode", label: "模式", value: runtime.mode === "cloud" ? "云模式" : "本机模式" },
      { key: "env", label: "envId", value: runtime.envId || "未配置" },
      { key: "api", label: "wx.cloud", value: runtime.hasCloudApi ? "可用" : "不可用" },
      { key: "docs", label: "文档", value: runtime.docsVersion || DOCS_VERSION }
    ],
    steps: [
      { key: "docs", label: "官方接口清单", status: "已记录", done: true },
      { key: "env", label: "配置云环境 ID", status: runtime.envId ? "已配置" : "待配置", done: !!runtime.envId },
      { key: "runtime", label: "验证 wx.cloud API", status: runtime.hasCloudApi ? "可用" : "待验证", done: runtime.hasCloudApi },
      { key: "sync", label: "接入同步服务", status: runtime.ready ? "可进入开发" : "暂不接入", done: false }
    ]
  };
}

module.exports = {
  DOCS_VERSION,
  READINESS_VERSION,
  buildCloudReadiness,
  buildUnavailableResult,
  getCloudConfig,
  getRuntimeStatus,
  hasRequiredWxCloudApi,
  normalizeConfig,
  saveCloudConfig
};
