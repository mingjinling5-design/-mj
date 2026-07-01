let snapshot = null;
let activeView = "home";
let selectedDate = "";
let draftTimer = null;
let liveDraftPreview = null;
let gardenFilterMode = "all";
let gardenSortMode = "recent";
let gardenMoodFilter = "all";
let historyMonth = "";
let historyViewMode = "month";
let historySearchQuery = "";
let historyMoodFilter = "all";
let historyState = null;
let historyTimer = null;
let backupText = "";
let importText = "";
let importPreview = null;
let backupError = "";
let feedbackExportText = "";
let toastTimer = null;

const app = document.getElementById("app");
const runtimeNote = document.getElementById("runtimeNote");

function clearToast() {
  if (toastTimer) {
    window.clearTimeout(toastTimer);
    toastTimer = null;
  }
  document.querySelectorAll(".toast").forEach((toast) => toast.remove());
}

function escapeHtml(value) {
  return String(value === undefined || value === null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function toCss(style) {
  return String(style || "").replace(/rpx/g, "px");
}

function chipList(items) {
  return `<div class="chip-row">${(items || []).map((item) => `
    <span class="chip chip-${escapeHtml(item.tone || "soft")}">
      <span>${escapeHtml(item.label)}</span>
      <strong>${escapeHtml(item.value)}</strong>
    </span>
  `).join("")}</div>`;
}

function renderDraftPreview(preview) {
  const source = preview || {};
  const colors = source.colors || [];
  return `
    <div class="draft-preview-card draft-preview-${escapeHtml(source.state || "empty")}">
      <div>
        <p class="eyebrow">草稿预览</p>
        <h3>${escapeHtml(source.title || "等一句小事发芽")}</h3>
        <p>${escapeHtml(source.message || "输入时会自动保存本机草稿。")}</p>
      </div>
      <div class="swatch-row" aria-label="预览颜色">
        ${colors.map((color) => `<span class="swatch" style="background:${escapeHtml(color)}"></span>`).join("")}
      </div>
      ${chipList([
        { label: "心情", value: source.moodLabel || "等待", tone: source.canSave ? "mood" : "soft" },
        { label: "字数", value: `${Number(source.length) || 0}/120`, tone: source.length > 120 ? "warning" : "local" },
        { label: "状态", value: source.canSave ? "可保存" : "继续写", tone: source.canSave ? "ok" : "soft" }
      ])}
      <p class="fine-print">${escapeHtml(source.helperText || "这是本地规则预览，不调用 AI。")}</p>
    </div>
  `;
}

function renderPublicPreview(preview) {
  const source = preview || {};
  const fields = source.visibleFields || [];
  const stateLabel = source.canPublish ? "可公开" : (source.state === "blocked" ? "先修改" : "等待记录");
  return `
    <section class="panel public-preview-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">公开前预览</p>
          <h2>${escapeHtml(source.title || "还不能公开展示")}</h2>
        </div>
        <span class="status-pill status-${escapeHtml(source.state || "empty")}">${escapeHtml(stateLabel)}</span>
      </div>
      <p>${escapeHtml(source.warningText || "记录默认留在本机，公开展示需要你主动点击。")}</p>
      ${fields.length ? `
        <div class="public-field-grid">
          ${fields.map((field) => `
            <div class="public-field">
              <span>${escapeHtml(field.label)}</span>
              <strong>${escapeHtml(field.value)}</strong>
            </div>
          `).join("")}
        </div>
      ` : '<p class="empty-text">写下第一件小事后，这里会列出公开花园能看到的字段。</p>'}
      ${chipList([
        { label: "本地检查", value: source.reviewLabel || "等待记录", tone: source.canPublish ? "ok" : "soft" },
        { label: "展示名", value: source.displayName || "我", tone: "share" },
        { label: "默认", value: source.isPublicDefault ? "公开" : "私密", tone: source.isPublicDefault ? "warning" : "local" }
      ])}
      <p class="fine-print">${escapeHtml(source.reviewMessage || "当前没有可公开的小花。")} 正式版仍需接入微信内容安全审核。</p>
    </section>
  `;
}

function renderProgressItems(items, emptyText) {
  const source = (items || []).filter(Boolean);
  if (!source.length) return `<p class="empty-text">${escapeHtml(emptyText)}</p>`;
  return `
    <div class="progress-list">
      ${source.map((item) => {
        const percent = Math.max(0, Math.min(100, Number(item.percent) || 0));
        return `
          <div class="progress-item ${item.done ? "is-done" : ""}">
            <div class="progress-copy">
              <strong>${escapeHtml(item.title)}</strong>
              <span>${escapeHtml(item.progressText || item.description || "")}</span>
            </div>
            <div class="progress-track" aria-label="${escapeHtml(item.title)} ${percent}%">
              <span class="progress-fill" style="width:${percent}%"></span>
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function renderNextGrowth(nextGrowth) {
  const source = nextGrowth || {};
  const prompts = source.prompts || [];
  return `
    <section class="panel next-growth-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">下一次生长</p>
          <h2>${escapeHtml(source.title || "再写一句，小花会继续长")}</h2>
        </div>
        <span class="status-pill status-${escapeHtml(source.state || "empty")}">${escapeHtml(source.badge || "本地提示")}</span>
      </div>
      <p>${escapeHtml(source.message || "提示只根据本地记录、图鉴和装饰进度生成。")}</p>
      ${chipList(source.chips)}
      ${prompts.length ? `
        <div class="prompt-row">
          ${prompts.map((prompt) => `<span>${escapeHtml(prompt)}</span>`).join("")}
        </div>
      ` : ""}
      <p class="fine-print">${escapeHtml(source.note || "不调用 AI，也不制造连续打卡压力。")}</p>
    </section>
  `;
}

function renderGeneInsight(geneInsight) {
  const source = geneInsight || {};
  return `
    <section class="panel">
      <p class="eyebrow">为什么这样长</p>
      <h2>${escapeHtml(source.title || "小花还在等第一条记录")}</h2>
      <p>${escapeHtml(source.message || "叶形、颜色和花形会由本地文字规则生成。")}</p>
      ${chipList(source.chips)}
      ${(source.notes || []).map((note) => `<p class="fine-print">${escapeHtml(note)}</p>`).join("")}
    </section>
  `;
}

function renderCollectionProgress(album, decoration) {
  const albumSource = album || {};
  const decorationSource = decoration || {};
  const albumItems = [
    albumSource.featuredItem,
    albumSource.nextItem
  ].filter((item, index, items) => item && items.findIndex((candidate) => candidate && candidate.key === item.key) === index);
  const decorationItems = (decorationSource.visibleItems || []).concat(decorationSource.nextItem ? [decorationSource.nextItem] : []).slice(0, 4);

  return `
    <section class="panel soft-panel collection-panel">
      <div class="collection-head">
        <div>
          <p class="eyebrow">图鉴和花盆</p>
          <h2>${escapeHtml(albumSource.completionText || "0/0")} 个图鉴印记</h2>
        </div>
        <span class="status-pill">${escapeHtml(decorationSource.completionText || "0/0")} 装饰</span>
      </div>
      <p>${escapeHtml(albumSource.summaryText || "图鉴还在等第一片叶子。")}</p>
      <div class="collection-grid">
        <div>
          <h3>图鉴</h3>
          ${renderProgressItems(albumItems, "写下第一件小事后，图鉴会亮起第一枚标本。")}
        </div>
        <div>
          <h3>花盆装饰</h3>
          <p class="mini-copy">${escapeHtml(decorationSource.message || "装饰只来自本地记录和主动公开状态。")}</p>
          ${renderProgressItems(decorationItems, "花盆还在等第一枚小印记。")}
        </div>
      </div>
    </section>
  `;
}

function renderGrowthTimeline(timeline) {
  const source = timeline || {};
  const items = source.items || [];
  return `
    <section class="panel timeline-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">成长时间线</p>
          <h2>${escapeHtml(source.title || "时间线还在等第一滴水")}</h2>
        </div>
        <span class="status-pill">${escapeHtml(source.total || 0)} 次</span>
      </div>
      <p>${escapeHtml(source.message || "每次记录都会留下当时的颜色、叶形和阶段。")}</p>
      ${items.length ? `
        <div class="timeline-list">
          ${items.map((item) => `
            <article class="timeline-item ${item.isLatest ? "is-latest" : ""}">
              <span class="timeline-dot" style="background:${escapeHtml(item.color || "#72845f")}"></span>
              <div>
                <p class="entry-date">${escapeHtml(item.date)} · ${escapeHtml(item.stageText)} · ${escapeHtml(item.moodLabel)}</p>
                <h3>${escapeHtml(item.title)}</h3>
                <p>${escapeHtml(item.text)}</p>
                <div class="mini-chip-row">
                  <span>${escapeHtml(item.leafLabel)}</span>
                  <span>${escapeHtml(item.flowerLabel)}</span>
                </div>
              </div>
            </article>
          `).join("")}
        </div>
      ` : '<p class="empty-text">写下第一件小事后，这里会出现第一条成长记录。</p>'}
    </section>
  `;
}

function renderSharePreview(data) {
  const card = data.shareCard || {};
  const poster = data.sharePosterCard || {};
  const readiness = data.posterReadiness || {};
  const metrics = poster.metrics || [];
  const tags = card.tags || [];
  const chips = readiness.chips || [];
  const steps = readiness.steps || [];
  const palette = poster.palette || {};
  return `
    <section class="panel share-preview-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">分享预览</p>
          <h2>${escapeHtml(card.title || poster.title || "第一朵小花还在等风来")}</h2>
        </div>
        <span class="status-pill status-${readiness.ready ? "ready" : "local"}">${readiness.ready ? "Ready" : "本地预检"}</span>
      </div>
      <div class="share-preview-grid">
        <article class="poster-preview-card" style="background:${escapeHtml(palette.surface || "#f1f8ed")}; color:${escapeHtml(palette.ink || "#2b2925")}">
          <span class="poster-preview-ribbon" style="background:${escapeHtml(palette.primary || "#53785f")}"></span>
          <div class="poster-preview-head">
            <div>
              <p>${escapeHtml(poster.footer || "每日小花 · 把生活小事养成一株植物")}</p>
              <h3>${escapeHtml(poster.title || card.title || "准备种下第一朵小花")}</h3>
            </div>
            <strong>${escapeHtml(poster.statusLabel || (data.plant && data.plant.state ? data.plant.state.label : "空花盆"))}</strong>
          </div>
          <div class="poster-preview-plant" aria-label="${escapeHtml(poster.imageAlt || "每日小花分享卡片")}">
            <span class="poster-preview-stem" style="background:${escapeHtml(palette.primary || "#53785f")}"></span>
            <span class="poster-preview-leaf left" style="background:${escapeHtml(palette.secondary || "#7ca66f")}"></span>
            <span class="poster-preview-leaf right" style="background:${escapeHtml(palette.accent || "#d7b66b")}"></span>
            <span class="poster-preview-bloom" style="background:${escapeHtml(palette.bloom || "#e8a6a2")}"></span>
            <span class="poster-preview-pot" style="background:${escapeHtml(data.plant && data.plant.potTone ? data.plant.potTone : "#b8754d")}"></span>
          </div>
          <p class="poster-preview-copy">${escapeHtml(poster.subtitle || card.subtitle || data.shareText || "先写下一件小事，分享卡片会跟着长出来。")}</p>
          <div class="poster-metric-row">
            ${metrics.map((item) => `
              <span>
                <strong>${escapeHtml(item.value)}</strong>
                ${escapeHtml(item.label)}
              </span>
            `).join("")}
          </div>
          <p class="poster-preview-state">${escapeHtml(poster.state && poster.state.text ? poster.state.text : "本地分享卡片数据已生成。")}</p>
        </article>
        <article class="share-readiness-card">
          <p class="eyebrow">海报能力预检</p>
          <h3>${escapeHtml(readiness.title || "当前只展示本地分享预览")}</h3>
          <p>${escapeHtml(readiness.message || "浏览器预览不会发起真实系统分享。")}</p>
          ${chipList(chips)}
          <div class="readiness-step-list">
            ${steps.map((step) => `
              <span class="${step.done ? "is-done" : ""}">${escapeHtml(step.label)}</span>
            `).join("")}
          </div>
          <p class="starter-text">${escapeHtml(data.shareText || card.text || "我在每日小花准备种下第一件小事，等它发芽。")}</p>
          <div class="mini-chip-row">
            ${tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join("")}
          </div>
        </article>
      </div>
    </section>
  `;
}

function renderPlant(plant, compact) {
  const source = plant || {};
  const state = source.state || {};
  const stems = source.stems || [];
  const sceneClass = compact ? "plant-scene plant-scene-compact" : "plant-scene";
  const wiltedClass = state.isWilted ? " is-wilted" : "";
  const emptyClass = state.isEmpty || !stems.length ? " is-empty" : "";
  return `
    <div class="${sceneClass}${wiltedClass}${emptyClass}" data-plant-preview="true" role="button" tabindex="0" aria-label="轻触小花预览：${escapeHtml(state.label || "植物预览")}">
      <span class="plant-touch-bubble" aria-live="polite"></span>
      <div class="plant-bed">
        ${stems.map((stem) => `
          <div class="stem" style="${escapeHtml(toCss(stem.style))}">
            ${(stem.leaves || []).map((leaf) => `
              <span class="${escapeHtml(leaf.className)}" style="${escapeHtml(toCss(leaf.style))}"></span>
            `).join("")}
            ${(stem.flowers || []).map((flower) => `
              <span class="${escapeHtml(flower.className)}" style="${escapeHtml(toCss(flower.style))}">
                <span class="flower-calyx" style="${escapeHtml(toCss(flower.calyxStyle || ""))}"></span>
                ${(flower.petals || []).map((petal) => `
                  <span class="${escapeHtml(petal.className)}" style="${escapeHtml(toCss(petal.style))}"></span>
                `).join("")}
                <span class="flower-center" style="${escapeHtml(toCss(flower.centerStyle || ""))}"></span>
              </span>
            `).join("")}
          </div>
        `).join("")}
        ${stems.length ? "" : '<div class="empty-seed">等待第一句话</div>'}
      </div>
      <div class="pot">
        <div class="soil" style="background-color:${escapeHtml(source.soilTone || "#594231")}"></div>
        <div class="pot-body" style="background-color:${escapeHtml(source.potTone || "#b8754d")}"></div>
      </div>
    </div>
  `;
}

function getPlantTouchText(target) {
  if (target.classList.contains("is-empty")) return "小盆听见啦，等你写下第一句。";
  if (target.classList.contains("is-wilted")) return "小花轻轻动了一下，补写后会慢慢舒展。";
  return "叶子轻轻晃了一下。";
}

function showPlantTouchFeedback(target) {
  if (!target) return;
  const bubble = target.querySelector(".plant-touch-bubble");
  if (!bubble) return;
  bubble.textContent = getPlantTouchText(target);
  target.classList.remove("is-awake");
  window.requestAnimationFrame(() => target.classList.add("is-awake"));
  window.clearTimeout(target.touchTimer);
  target.touchTimer = window.setTimeout(() => {
    target.classList.remove("is-awake");
    bubble.textContent = "";
  }, 1600);
}

function formatEntries(entries) {
  if (!entries || !entries.length) {
    return '<p class="empty-text">还没有记录。写下一件很小的事，日历会亮起第一点颜色。</p>';
  }
  return `<div class="entry-list">${entries.map((entry) => `
    <article class="entry-item">
      <div>
        <p class="entry-date">${escapeHtml(entry.date)} · ${escapeHtml(entry.traits && entry.traits.moodLabel ? entry.traits.moodLabel : "等待")}</p>
        <p>${escapeHtml(entry.text)}</p>
      </div>
    </article>
  `).join("")}</div>`;
}

function hasModeratedComment(bloom) {
  return (bloom.comments || []).some((comment) => comment.status === "reported" || comment.status === "rejected");
}

function getBloomMoodLabel(bloom) {
  return bloom && bloom.plant && bloom.plant.traits && bloom.plant.traits.moodLabel
    ? bloom.plant.traits.moodLabel
    : "等待";
}

function buildMoodFilters(blooms) {
  const source = Array.isArray(blooms) ? blooms : [];
  const counts = source.reduce((next, bloom) => {
    const label = getBloomMoodLabel(bloom);
    next[label] = (next[label] || 0) + 1;
    return next;
  }, {});
  return [{ label: "all", text: `全部心情 ${source.length}` }].concat(Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b)).map((label) => ({
    label,
    text: `${label} ${counts[label]}`
  })));
}

function filterBlooms(blooms) {
  const source = Array.isArray(blooms) ? blooms : [];
  return source.filter((bloom) => {
    if (gardenFilterMode === "mine") return bloom.id === "mine";
    if (gardenFilterMode === "reported") return bloom.status === "reported" || bloom.status === "rejected" || hasModeratedComment(bloom);
    return bloom.status !== "rejected";
  }).filter((bloom) => {
    if (gardenMoodFilter === "all") return true;
    return getBloomMoodLabel(bloom) === gardenMoodFilter;
  });
}

function sortBlooms(blooms) {
  return blooms.slice().sort((a, b) => {
    if (gardenSortMode === "popular") {
      const scoreA = (Number(a.likes) || 0) * 3 + ((a.comments || []).length);
      const scoreB = (Number(b.likes) || 0) * 3 + ((b.comments || []).length);
      if (scoreA !== scoreB) return scoreB - scoreA;
    }
    return (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0);
  });
}

function renderEmptyGarden() {
  const copy = gardenFilterMode === "mine"
    ? {
      title: "你的小花还没有公开",
      message: "先回花盆写下一件小事，等它长出一点颜色后，再主动放进公开花园。"
    }
    : gardenFilterMode === "reported"
      ? {
        title: "现在没有被标记的内容",
        message: "花园暂时很安静。正式版会把举报和审核交给云端流程处理。"
      }
      : {
        title: "花园还在等第一朵小花",
        message: "写下一件小事后，可以把它主动放进这里。"
      };
  return `<section class="panel soft-panel"><h2>${escapeHtml(copy.title)}</h2><p>${escapeHtml(copy.message)}</p></section>`;
}

function renderThemeGarden(themeGarden) {
  const source = themeGarden || {};
  const palette = source.palette || [];
  return `
    <article class="panel soft-panel theme-garden-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">本地主题花园</p>
          <h2>${escapeHtml(source.title || "今日主题还在等小花")}</h2>
        </div>
        <span class="status-pill">${escapeHtml(source.badge || "本地主题")}</span>
      </div>
      <p>${escapeHtml(source.message || source.prompt || "主题只按本地关键词和心情颜色匹配。")}</p>
      <div class="swatch-row" aria-label="主题色">
        ${palette.map((color) => `<span class="swatch" style="background:${escapeHtml(color)}"></span>`).join("")}
      </div>
      ${chipList(source.chips)}
      ${(source.featuredBlooms || []).length ? `
        <div class="theme-match-list">
          ${(source.featuredBlooms || []).map((item) => `<span>${escapeHtml(item.owner)} · ${escapeHtml(item.name)} · ${escapeHtml(item.moodLabel)}</span>`).join("")}
        </div>
      ` : ""}
    </article>
  `;
}

function renderInteractionGuide(interactionGuide) {
  const source = interactionGuide || {};
  return `
    <article class="panel interaction-panel">
      <p class="eyebrow">互动小纸条</p>
      <h2>${escapeHtml(source.title || "可以只留一句很短的话")}</h2>
      <p>${escapeHtml(source.message || "短句只按当前本地花园视图生成，不代表推荐。")}</p>
      ${chipList(source.chips)}
      <div class="prompt-row">
        ${(source.prompts || []).map((prompt) => `<span>${escapeHtml(prompt)}</span>`).join("")}
      </div>
      <p class="fine-print">${escapeHtml(source.note || "这里不做真实社交热度或排行榜。")}</p>
    </article>
  `;
}

async function api(path, payload) {
  const result = await window.DailyBloomApi.request(path, payload);
  const data = result.data;
  if (!result.ok) {
    showToast(data.message || "操作没有成功。");
    if (data.snapshot) setSnapshot(data.snapshot);
    return data;
  }
  if (data.snapshot) setSnapshot(data.snapshot);
  return data;
}

async function applyEntryText(text) {
  const value = String(text || "");
  const date = selectedDate || (snapshot && snapshot.today) || "";
  const input = document.getElementById("entryText");
  if (input) input.value = value;
  const status = document.getElementById("draftStatus");
  if (status) status.textContent = "草稿保存中。";
  await api("/api/draft", { date, text: value });
  if (snapshot && date === snapshot.today) snapshot.currentDraft = value;
  const previewResult = await api("/api/draft-preview", { text: value });
  if (previewResult.ok) {
    liveDraftPreview = previewResult.preview;
    const mount = document.getElementById("draftPreviewMount");
    if (mount) mount.innerHTML = renderDraftPreview(liveDraftPreview);
  }
  const nextStatus = document.getElementById("draftStatus");
  if (nextStatus) nextStatus.textContent = "草稿已保存在预览本机状态。";
}

function showToast(message) {
  clearToast();
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  document.body.appendChild(toast);
  toastTimer = window.setTimeout(() => {
    toast.remove();
    toastTimer = null;
  }, 1800);
}

function setSnapshot(next) {
  snapshot = next;
  liveDraftPreview = snapshot.draftPreview || null;
  selectedDate = selectedDate || snapshot.today;
  if (!historyState && snapshot.history) {
    historyState = snapshot.history;
    historyMonth = snapshot.history.month || snapshot.month;
    historyViewMode = snapshot.history.filter ? snapshot.history.filter.viewMode : "month";
    historySearchQuery = snapshot.history.filter ? snapshot.history.filter.query : "";
    historyMoodFilter = snapshot.history.filter ? snapshot.history.filter.moodLabel : "all";
  }
  runtimeNote.textContent = snapshot.runtime.note;
  if (snapshot.meta && snapshot.meta.message) showToast(snapshot.meta.message);
  render();
}

function findDraftByDate(date) {
  const items = snapshot && snapshot.draftBasket && Array.isArray(snapshot.draftBasket.visibleItems)
    ? snapshot.draftBasket.visibleItems
    : [];
  return items.find((item) => item.date === date) || null;
}

function focusProfileSection(id) {
  window.requestAnimationFrame(() => {
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function renderTaskList(tasks) {
  const source = tasks || [];
  if (!source.length) return "";
  return `
    <div class="task-list">
      ${source.map((task) => `
        <div class="task-item ${task.done ? "is-done" : ""}">
          <span>${task.done ? "已完成" : "待照看"}</span>
          <strong>${escapeHtml(task.label)}</strong>
        </div>
      `).join("")}
    </div>
  `;
}

function renderAmbientScene(scene) {
  const source = scene || {};
  const palette = source.palette || [];
  return `
    <section class="panel soft-panel ambient-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">本地小天气</p>
          <h2>${escapeHtml(source.title || "花盆在等一点生活声")}</h2>
        </div>
        <span class="status-pill">${escapeHtml(source.badge || source.seasonLabel || "本地")}</span>
      </div>
      <p>${escapeHtml(source.message || "氛围只根据日期、记录和照看状态生成。")}</p>
      <div class="swatch-row" aria-label="氛围色">
        ${palette.map((color) => `<span class="swatch" style="background:${escapeHtml(color)}"></span>`).join("")}
      </div>
      ${chipList(source.chips)}
    </section>
  `;
}

function renderCarePlan(carePlan) {
  const source = carePlan || {};
  return `
    <section class="panel care-plan-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">今日照看</p>
          <h2>${escapeHtml(source.title || "今日照看计划")}</h2>
        </div>
        <span class="status-pill status-${escapeHtml(source.tone || "empty")}">${escapeHtml(source.primaryAction || "写一件小事")}</span>
      </div>
      <p>${escapeHtml(source.message || "不用写很多，一句真实的小事就够了。")}</p>
      ${renderTaskList(source.tasks)}
    </section>
  `;
}

function renderGrowthMoment(moment) {
  const source = moment || {};
  const colors = source.colors || [];
  return `
    <section class="panel growth-moment-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">成长瞬间</p>
          <h2>${escapeHtml(source.title || "还在等第一滴水")}</h2>
        </div>
        <span class="status-pill">${escapeHtml(source.badge || "等待")}</span>
      </div>
      <p>${escapeHtml(source.message || "保存后这里会解释这句话让小花长出了什么。")}</p>
      ${colors.length ? `
        <div class="swatch-row" aria-label="成长颜色">
          ${colors.map((color) => `<span class="swatch" style="background:${escapeHtml(color)}"></span>`).join("")}
        </div>
      ` : ""}
      ${chipList(source.chips)}
      <p class="fine-print">${escapeHtml(source.note || "成长瞬间只解释本地植物规则，不调用 AI。")}</p>
    </section>
  `;
}

function renderPlantReply(reply) {
  const source = reply || {};
  if (!reply) {
    return `
      <section class="panel soft-panel">
        <p class="eyebrow">小花回信</p>
        <h2>小花回信已关闭</h2>
        <p>可以在“我的”页重新打开；记录和植物生成不会受影响。</p>
      </section>
    `;
  }
  return `
    <section class="panel soft-panel plant-reply-panel">
      <p class="eyebrow">小花回信</p>
      <h2>${escapeHtml(source.title || "它在等你")}</h2>
      <blockquote>${escapeHtml(source.text || "写下第一件小事后，它会有第一封本地回信。")}</blockquote>
      <p class="fine-print">${escapeHtml(source.meta || "本地规则生成，不调用 AI。")}</p>
      <div class="mini-chip-row">
        ${(source.chips || []).map((chip) => `<span>${escapeHtml(chip)}</span>`).join("")}
      </div>
    </section>
  `;
}

function renderMemoryEcho(memoryEcho) {
  const source = memoryEcho || {};
  return `
    <section class="panel memory-echo-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">旧日小回声</p>
          <h2>${escapeHtml(source.title || "旧日小回声")}</h2>
        </div>
        ${source.starterText ? `<button class="ghost-button" type="button" data-prompt-text="${escapeHtml(source.starterText)}">${escapeHtml(source.actionLabel || "借这句开头")}</button>` : ""}
      </div>
      <p>${escapeHtml(source.message || "有两条以上记录后，这里会轻轻捡起一条旧记录。")}</p>
      <p class="starter-text">${escapeHtml(source.prompt || "写下第一件小事后，这里会出现回看提示。")}</p>
      ${chipList(source.chips)}
      <p class="fine-print">${escapeHtml(source.note || "只读取本机记录，不调用 AI。")}</p>
    </section>
  `;
}

function renderDateContext(dateContext) {
  const source = dateContext || {};
  return `
    <div class="date-context-panel">
      <div>
        <p class="eyebrow">写作状态</p>
        <h3>${escapeHtml(source.title || "今天可以只写一点点")}</h3>
        <p>${escapeHtml(source.message || "保存后小花会把这句话变成今天的颜色。")}</p>
      </div>
      ${chipList(source.chips)}
    </div>
  `;
}

function renderPromptDeck(promptDeck) {
  const source = promptDeck || {};
  const prompts = source.prompts || [];
  return `
    <div class="prompt-deck">
      <div>
        <p class="eyebrow">写作灵感</p>
        <h3>${escapeHtml(source.title || "给今天一点颜色")}</h3>
        <p>${escapeHtml(source.message || "可以直接点一句开头，再改成自己的话。")}</p>
      </div>
      <div class="prompt-button-row">
        ${prompts.slice(0, 5).map((prompt) => `<button class="prompt-button" type="button" data-prompt-text="${escapeHtml(prompt)}">${escapeHtml(prompt)}</button>`).join("")}
      </div>
    </div>
  `;
}

function renderHome(data) {
  const care = data.care;
  const selectedEntry = (data.entries || []).find((entry) => entry.date === selectedDate);
  const selectedDraft = findDraftByDate(selectedDate);
  const draft = selectedEntry
    ? selectedEntry.text
    : (selectedDraft ? selectedDraft.text : (selectedDate === data.today ? data.currentDraft : ""));
  const draftPreview = liveDraftPreview || data.draftPreview;
  const publicAction = data.publicStatus.state === "synced" || data.publicStatus.state === "reported" || data.publicStatus.state === "rejected"
    ? "go-garden"
    : (data.publicPreview.canPublish ? "publish" : "focus-write");
  return `
    <section class="hero-grid">
      <div class="panel write-panel home-write-panel">
        <div class="section-heading">
          <div>
            <p class="eyebrow">${escapeHtml(data.today)} · 今日浇水</p>
            <h2>写下一件小事</h2>
          </div>
          <div class="heading-actions">
            <button class="ghost-button" type="button" data-action="seed">种下示例</button>
            <button class="ghost-button" type="button" data-action="seed-wilted">等你回来示例</button>
          </div>
        </div>
        <p>${escapeHtml(care.message)}</p>
        ${chipList([
          { label: "记录", value: `${data.stats.totalEntries} 条`, tone: "ok" },
          { label: "连续", value: `${data.stats.streak} 天`, tone: "stage" },
          { label: "状态", value: data.plant.state.label, tone: data.plant.state.isWilted ? "warning" : "local" }
        ])}
        <form id="entryForm" class="entry-form">
          <label class="field-label" for="entryDate">日期</label>
          <input id="entryDate" class="date-input" type="date" value="${escapeHtml(selectedDate || data.today)}" max="${escapeHtml(data.today)}">
          <label class="field-label" for="entryText">今天发生了什么</label>
          <textarea id="entryText" maxlength="120" placeholder="比如：喝了一杯好喝的咖啡，看到了一只很肥的小猫。">${escapeHtml(draft)}</textarea>
          <div id="draftPreviewMount">${renderDraftPreview(draftPreview)}</div>
          <div class="form-row">
            <p class="helper-text" id="draftStatus">草稿会保存到预览本机状态，不上传。</p>
            <button class="primary-button" type="submit">${escapeHtml(care.actionLabel)}</button>
          </div>
        </form>
        ${renderDateContext(data.dateContext)}
        ${renderPromptDeck(data.promptDeck)}
      </div>
      <div class="panel plant-panel">
        ${renderPlant(data.plant)}
      </div>
    </section>

    ${data.settings && data.settings.welcomeAcknowledged === false ? `
    <section class="panel welcome-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">第一次照看前</p>
          <h2>这里先是一只只属于你的空花盆</h2>
        </div>
        <button class="ghost-button" type="button" data-action="dismiss-welcome">我知道了</button>
      </div>
      <p>当前浏览器预览里的记录、草稿和花园互动都保存在本机；只有你主动点击公开展示，才会把小花放进本地模拟花园。</p>
      ${chipList([
        { label: "记录", value: "默认私密", tone: "local" },
        { label: "公开", value: "主动触发", tone: "share" },
        { label: "云同步", value: "尚未启用", tone: "warning" }
      ])}
    </section>
    ` : ""}

    <section class="home-detail-grid">
      ${renderAmbientScene(data.ambientScene)}
      ${renderCarePlan(data.carePlan)}
    </section>

    <section class="home-detail-grid">
      ${renderGrowthMoment(data.growthMoment)}
      ${renderPlantReply(data.plantReply)}
    </section>

    ${renderMemoryEcho(data.memoryEcho)}

    ${renderPublicPreview(data.publicPreview)}

    <section class="panel soft-panel">
      <p class="eyebrow">公开边界</p>
      <h2>${escapeHtml(data.publicStatus.title)}</h2>
      <p>${escapeHtml(data.publicStatus.message)}</p>
      ${chipList(data.publicStatus.chips)}
      <div class="action-row">
        <button class="secondary-button" type="button" data-action="${publicAction}">${escapeHtml(data.publicStatus.actionHint)}</button>
      </div>
      <p class="fine-print">${escapeHtml(data.publicStatus.note)}</p>
    </section>
  `;
}

function renderPlantPage(data) {
  return `
    <section class="hero-grid">
      <div class="panel plant-panel">
        ${renderPlant(data.plant)}
      </div>
      <div class="panel">
        <p class="eyebrow">小花身份</p>
        <h2>${escapeHtml(data.identity.name)}</h2>
        <p>${escapeHtml(data.identity.discoveryText)}</p>
        ${chipList([
          { label: "编号", value: data.identity.code, tone: "local" },
          { label: "稀有度", value: data.identity.rarityLabel, tone: "stage" },
          { label: "性格", value: data.identity.personality, tone: "soft" }
        ])}
      </div>
    </section>
    <section class="panel soft-panel">
      <p class="eyebrow">花语便签</p>
      <h2>${escapeHtml(data.plantLanguage.title)}</h2>
      <blockquote>${escapeHtml(data.plantLanguage.quote)}</blockquote>
      <p>${escapeHtml(data.plantLanguage.message)}</p>
      ${chipList(data.plantLanguage.chips)}
      <p class="fine-print">${escapeHtml(data.plantLanguage.note)}</p>
    </section>
    ${renderNextGrowth(data.nextGrowth)}
    <section class="plant-detail-grid">
      ${renderGeneInsight(data.geneInsight)}
      ${renderCollectionProgress(data.plantAlbum, data.potDecoration)}
    </section>
    ${renderGrowthTimeline(data.growthTimeline)}
    ${renderSharePreview(data)}
  `;
}

function capPercent(value) {
  return Math.max(0, Math.min(100, Number(value) || 0));
}

function shiftHistoryMonth(month, offset) {
  const base = month || (snapshot && snapshot.month) || "";
  if (!/^\d{4}-\d{2}$/.test(base)) return base;
  const date = new Date(`${base}-01T00:00:00`);
  date.setMonth(date.getMonth() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function getHistoryData(data) {
  return historyState || data.history || {
    version: "history-preview-v1",
    month: data.month,
    currentMonth: data.month,
    filter: { query: "", moodLabel: "all", viewMode: "month" },
    totalEntries: data.entries ? data.entries.length : 0,
    resultSummary: `${data.entries ? data.entries.length : 0} 条记录`,
    calendar: { month: data.month, cells: [], entryDays: 0 },
    monthNav: { previous: data.month, current: data.month, next: data.month },
    moodFilters: [{ label: "all", count: data.entries ? data.entries.length : 0 }],
    monthlyReview: data.monthlyReview,
    monthlyRhythm: data.monthlyRhythm,
    memoryCapsule: data.memoryCapsule,
    monthlyLetter: data.monthlyLetter,
    publicTrace: null,
    entries: data.entries || [],
    note: "历史页预览只读取浏览器本地状态。"
  };
}

async function refreshHistoryState(patch) {
  if (!snapshot) return null;
  const next = Object.assign({
    month: historyMonth || (historyState && historyState.month) || snapshot.month,
    viewMode: historyViewMode,
    query: historySearchQuery,
    moodLabel: historyMoodFilter
  }, patch || {});

  historyMonth = next.month;
  historyViewMode = next.viewMode === "all" ? "all" : "month";
  historySearchQuery = String(next.query || "");
  historyMoodFilter = next.moodLabel && next.moodLabel !== "all" ? String(next.moodLabel) : "all";

  const data = await api("/api/history", {
    month: historyMonth,
    viewMode: historyViewMode,
    query: historySearchQuery,
    moodLabel: historyMoodFilter
  });
  if (data.ok && data.history) {
    historyState = data.history;
    historyMonth = data.history.month;
    historyViewMode = data.history.filter ? data.history.filter.viewMode : historyViewMode;
    historySearchQuery = data.history.filter ? data.history.filter.query : historySearchQuery;
    historyMoodFilter = data.history.filter ? data.history.filter.moodLabel : historyMoodFilter;
    render();
  }
  return data;
}

function renderHistoryCalendar(history) {
  const calendar = history.calendar || { cells: [], month: history.month, entryDays: 0 };
  const weekdays = ["日", "一", "二", "三", "四", "五", "六"];
  return `
    <section class="panel history-calendar-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">${escapeHtml(calendar.month || history.month)} 小花日历</p>
          <h2>${escapeHtml(calendar.entryDays || 0)} 天有记录</h2>
        </div>
        <div class="segmented-row">
          <button class="segment-button" type="button" data-history-month="-1">上月</button>
          <button class="segment-button ${history.month === history.currentMonth ? "is-active" : ""}" type="button" data-history-current-month="true">本月</button>
          <button class="segment-button" type="button" data-history-month="1">下月</button>
        </div>
      </div>
      <div class="weekday-row">
        ${weekdays.map((day) => `<span>${day}</span>`).join("")}
      </div>
      <div class="calendar-grid">
        ${(calendar.cells || []).map((cell) => `
          <button
            class="calendar-cell ${cell.hasEntry ? "has-entry" : ""} ${cell.isToday ? "is-today" : ""}"
            type="button"
            data-history-date="${escapeHtml(cell.date || "")}"
            ${cell.hasEntry ? "" : "disabled"}
          >
            <span>${escapeHtml(cell.day || "")}</span>
            ${cell.moodLabel ? `<strong>${escapeHtml(cell.moodLabel)}</strong>` : ""}
          </button>
        `).join("")}
      </div>
    </section>
  `;
}

function renderHistoryRhythm(history) {
  const rhythm = history.monthlyRhythm || {};
  const rhythmDays = (rhythm.days || []).map((day) => `
    <span class="day-dot ${day.hasEntry ? "has-entry" : ""} ${day.isToday ? "is-today" : ""}" title="${escapeHtml(day.date)}">${escapeHtml(day.day)}</span>
  `).join("");
  return `
    <section class="panel soft-panel history-rhythm-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">本月记录节奏</p>
          <h2>${escapeHtml(rhythm.message || "这个月还在等第一点颜色。")}</h2>
        </div>
        <span class="status-pill">${escapeHtml(rhythm.completionText || "0/0")}</span>
      </div>
      <div class="history-progress">
        <span style="width:${capPercent(rhythm.completionPercent)}%"></span>
      </div>
      ${chipList([
        { label: "最长", value: rhythm.longestRunText || "等待", tone: "stage" },
        { label: "片段", value: rhythm.featuredRunText || "还没有", tone: "soft" },
        { label: "安静", value: `${Number(rhythm.quietDays) || 0} 天`, tone: "local" }
      ])}
      <div class="rhythm-grid">${rhythmDays}</div>
    </section>
  `;
}

function renderMonthlyReview(history) {
  const review = history.monthlyReview || {};
  const bars = review.moodBars || [];
  const highlights = review.highlights || [];
  return `
    <section class="panel history-review-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">${escapeHtml(review.monthLabel || history.month)}</p>
          <h2>${escapeHtml(review.message || "这个月还没有被种下小事。")}</h2>
        </div>
        <span class="status-pill">${escapeHtml(review.completionText || "0/0")}</span>
      </div>
      <div class="history-progress">
        <span style="width:${capPercent(review.completionPercent)}%"></span>
      </div>
      ${chipList([
        { label: "小事", value: `${Number(review.totalEntries) || 0} 条`, tone: "ok" },
        { label: "主色", value: review.topMoodLabel || "等待", tone: "mood" },
        { label: "亮起", value: `${Number(review.completedDays) || 0} 天`, tone: "stage" }
      ])}
      ${bars.length ? `
        <div class="mood-bars">
          ${bars.map((bar) => `
            <div class="mood-bar-row">
              <span>${escapeHtml(bar.text)}</span>
              <div class="mood-bar-track">
                <span style="width:${capPercent(bar.percent)}%; background:${escapeHtml(bar.color || "#d7b66b")}"></span>
              </div>
            </div>
          `).join("")}
        </div>
      ` : ""}
      ${highlights.length ? `
        <div class="history-highlight-list">
          ${highlights.map((item) => `
            <p><strong>${escapeHtml(item.date)} · ${escapeHtml(item.moodLabel)}</strong>${escapeHtml(item.text)}</p>
          `).join("")}
        </div>
      ` : ""}
    </section>
  `;
}

function renderMemoryCapsule(history) {
  const capsule = history.memoryCapsule || {};
  return `
    <section class="panel soft-panel memory-capsule-panel memory-${escapeHtml(capsule.tone || "empty")}">
      <div class="section-heading">
        <div>
          <p class="eyebrow">${escapeHtml(capsule.monthLabel || history.month)}</p>
          <h2>${escapeHtml(capsule.title || "记忆胶囊等第一件小事")}</h2>
        </div>
        <span class="status-pill">${Number(capsule.completedDays) || 0} 天</span>
      </div>
      <p>${escapeHtml(capsule.message || "写下一件小事后，这里会收集这个月的气味和颜色。")}</p>
      ${capsule.featuredEntry ? `
        <blockquote class="memory-feature">
          <strong>${escapeHtml(capsule.featuredEntry.date)} · ${escapeHtml(capsule.featuredEntry.moodLabel)}</strong>
          ${escapeHtml(capsule.featuredEntry.text)}
        </blockquote>
      ` : ""}
      ${(capsule.keywordTags || []).length ? `
        <div class="mini-chip-row">
          ${(capsule.keywordTags || []).map((tag) => `<span>${escapeHtml(tag)}</span>`).join("")}
        </div>
      ` : ""}
      ${chipList(capsule.chips)}
      <p class="fine-print">${escapeHtml(capsule.note || "只基于本机记录生成，不调用 AI。")}</p>
    </section>
  `;
}

function renderMonthlyLetter(history) {
  const letter = history.monthlyLetter || {};
  return `
    <section class="panel monthly-letter-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">月度小札</p>
          <h2>${escapeHtml(letter.title || "给空白月份留一个入口")}</h2>
        </div>
        <span class="status-pill">${letter.state === "ready" ? "已写" : "空白"}</span>
      </div>
      <p>${escapeHtml(letter.message || "可以从一句很小的话开始，不需要补成完整作业。")}</p>
      <div class="starter-text">
        <strong>可借开头</strong>
        <span>${escapeHtml(letter.starterText || "")}</span>
        ${letter.starterText ? `<button class="ghost-button" type="button" data-prompt-text="${escapeHtml(letter.starterText)}" data-prompt-today="true">${escapeHtml(letter.starterActionLabel || "借到今天写")}</button>` : ""}
      </div>
      ${chipList(letter.chips)}
      <p class="fine-print">${escapeHtml(letter.note || "月度小札只基于本机记录生成。")}</p>
      ${letter.action ? `<button class="secondary-button" type="button" data-history-letter-action="${escapeHtml(letter.action)}">${escapeHtml(letter.actionLabel || "继续")}</button>` : ""}
    </section>
  `;
}

function renderPublicTrace(history) {
  const trace = history.publicTrace || {};
  return `
    <section class="panel public-trace-panel public-trace-${escapeHtml(trace.tone || "empty")}">
      <div class="section-heading">
        <div>
          <p class="eyebrow">公开线索</p>
          <h2>${escapeHtml(trace.title || "还没有公开线索")}</h2>
        </div>
        <span class="status-pill">${trace.state === "matched" ? "1 条" : "本机"}</span>
      </div>
      <p>${escapeHtml(trace.message || "公开花园只展示你主动发布的小花快照。")}</p>
      ${chipList(trace.chips)}
      <p class="fine-print">${escapeHtml(trace.note || "记录默认留在本机，公开需要主动操作。")}</p>
      ${(trace.actions || []).length ? `
        <div class="action-row">
          ${(trace.actions || []).map((item) => `
            <button class="${item.tone === "primary" ? "secondary-button" : "ghost-button"}" type="button" data-history-public-action="${escapeHtml(item.key)}">${escapeHtml(item.label)}</button>
          `).join("")}
        </div>
      ` : ""}
    </section>
  `;
}

function renderHistoryTools(history) {
  if (!history.totalEntries) return "";
  const filters = history.moodFilters || [];
  const query = history.filter ? history.filter.query : "";
  const activeMood = history.filter ? history.filter.moodLabel : "all";
  const activeViewMode = history.filter ? history.filter.viewMode : "month";
  return `
    <section class="panel history-tools-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">找一件小事</p>
          <h2>${escapeHtml(history.resultSummary || "0 条记录")}</h2>
        </div>
        <div class="segmented-row">
          <button class="segment-button ${activeViewMode === "month" ? "is-active" : ""}" type="button" data-history-view="month">本月</button>
          <button class="segment-button ${activeViewMode === "all" ? "is-active" : ""}" type="button" data-history-view="all">全部</button>
        </div>
      </div>
      <div class="history-search-row">
        <input id="historySearch" class="history-search-input" type="search" value="${escapeHtml(query)}" placeholder="搜咖啡、小猫、下雨，或某个心情">
        ${query ? '<button class="ghost-button" type="button" data-history-clear-search="true">清空</button>' : ""}
      </div>
      <div class="segmented-row history-mood-row">
        ${filters.map((item) => `
          <button class="segment-button ${activeMood === item.label || (!activeMood && item.label === "all") ? "is-active" : ""}" type="button" data-history-mood="${escapeHtml(item.label)}">
            ${escapeHtml(item.label === "all" ? "全部心情" : item.label)} ${Number(item.count) || 0}
          </button>
        `).join("")}
      </div>
      <p class="fine-print">${escapeHtml(history.note || "历史页预览只读取浏览器本地状态。")}</p>
    </section>
  `;
}

function renderHistoryEmpty(history) {
  const empty = history.historyEmpty;
  if (!empty) return "";
  return `
    <section class="panel soft-panel history-empty-panel">
      <h2>${escapeHtml(empty.title)}</h2>
      <p>${escapeHtml(empty.message)}</p>
      <div class="action-row">
        ${(empty.actions || []).map((item) => `
          <button class="${item.tone === "primary" ? "secondary-button" : "ghost-button"}" type="button" data-history-empty-action="${escapeHtml(item.key)}">${escapeHtml(item.label)}</button>
        `).join("")}
      </div>
    </section>
  `;
}

function renderHistoryEntries(history) {
  const entries = history.entries || [];
  if (!history.totalEntries) {
    return `
      <section class="panel soft-panel history-empty-panel">
        <p class="eyebrow">还没有记录</p>
        <h2>花盆还在等第一滴水</h2>
        <p>今天写下一件小事，日历、植物和记忆胶囊都会亮起第一点颜色。</p>
        <button class="secondary-button" type="button" data-action="focus-write">去浇水</button>
      </section>
    `;
  }
  if (!entries.length) return "";
  return `
    <section class="history-entry-list">
      ${entries.map((entry) => {
        const mood = entry.traits && entry.traits.moodLabel ? entry.traits.moodLabel : "等待";
        const colors = entry.traits && entry.traits.colors ? entry.traits.colors : [];
        return `
          <article class="panel entry-item history-entry-card">
            <div class="entry-card-head">
              <div>
                <p class="entry-date">${escapeHtml(entry.date)} · ${escapeHtml(mood)}</p>
                ${entry.publicTrace ? `<span class="entry-public-mark entry-public-${escapeHtml(entry.publicTrace.tone)}">${escapeHtml(entry.publicTrace.label)}</span>` : ""}
              </div>
              <div class="entry-actions">
                <button class="ghost-button" type="button" data-history-edit="${escapeHtml(entry.date)}">编辑</button>
                <button class="ghost-button danger-button" type="button" data-history-delete="${escapeHtml(entry.id)}">删除</button>
              </div>
            </div>
            <p>${escapeHtml(entry.text)}</p>
            <div class="swatch-row">
              ${colors.map((color) => `<span class="swatch" style="background:${escapeHtml(color)}"></span>`).join("")}
            </div>
          </article>
        `;
      }).join("")}
    </section>
  `;
}

function renderHistory(data) {
  const history = getHistoryData(data);
  return `
    <section class="panel history-hero-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Memory Soil</p>
          <h2>记录土壤</h2>
        </div>
        <span class="status-pill">${Number(history.totalEntries) || 0} 条</span>
      </div>
      <p>${escapeHtml((history.monthlyReview && history.monthlyReview.message) || "写下一件小事，土壤就会亮起第一点颜色。")}</p>
      ${chipList([
        { label: "月份", value: history.month || data.month, tone: "local" },
        { label: "亮起", value: history.monthlyReview ? history.monthlyReview.completionText : "0/0", tone: "ok" },
        { label: "主色", value: history.monthlyReview ? history.monthlyReview.topMoodLabel : "等待", tone: "mood" }
      ])}
    </section>
    <section class="history-dashboard-grid">
      ${renderHistoryCalendar(history)}
      ${renderHistoryRhythm(history)}
    </section>
    <section class="history-dashboard-grid">
      ${renderMonthlyReview(history)}
      ${renderMemoryCapsule(history)}
    </section>
    <section class="history-dashboard-grid">
      ${renderMonthlyLetter(history)}
      ${renderPublicTrace(history)}
    </section>
    ${renderHistoryTools(history)}
    ${renderHistoryEmpty(history)}
    ${renderHistoryEntries(history)}
  `;
}

function findHistoryEntryById(id) {
  const sources = [
    historyState && historyState.entries,
    snapshot && snapshot.history && snapshot.history.entries,
    snapshot && snapshot.entries
  ].filter(Array.isArray);
  for (const source of sources) {
    const found = source.find((entry) => entry.id === id);
    if (found) return found;
  }
  return null;
}

function resetHistoryState() {
  historyState = null;
  historyMonth = "";
  historyViewMode = "month";
  historySearchQuery = "";
  historyMoodFilter = "all";
}

function renderGarden(data) {
  const visibleBlooms = sortBlooms(filterBlooms(data.blooms));
  const moodPool = (data.blooms || []).filter((bloom) => {
    if (gardenFilterMode === "mine") return bloom.id === "mine";
    if (gardenFilterMode === "reported") return bloom.status === "reported" || bloom.status === "rejected" || hasModeratedComment(bloom);
    return bloom.status !== "rejected";
  });
  const moodFilters = buildMoodFilters(moodPool);
  const commentPrompts = data.interactionGuide && data.interactionGuide.prompts ? data.interactionGuide.prompts : [];
  const filterLabels = {
    all: "全部",
    mine: "我的",
    reported: "已标记"
  };
  const sortGuide = data.sortGuide || {};
  const currentSort = (sortGuide.options || []).find((item) => item.mode === gardenSortMode) || { label: gardenSortMode === "popular" ? "互动多" : "最新" };
  return `
    <section class="panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">公开花园</p>
          <h2>低压力看看大家的小花</h2>
        </div>
        <button class="secondary-button" type="button" data-action="publish">公开我的小花</button>
      </div>
      <p class="fine-print">当前是本地模拟花园，示例小花和互动只保存在预览状态里。</p>
    </section>
    <section class="garden-info-grid">
      <article class="panel soft-panel">
        <p class="eyebrow">花园氛围</p>
        <h2>${escapeHtml(data.gardenVibe && data.gardenVibe.title ? data.gardenVibe.title : "花园还很安静")}</h2>
        <p>${escapeHtml(data.gardenVibe && data.gardenVibe.message ? data.gardenVibe.message : "这里不做排行压力。")}</p>
        ${chipList(data.gardenVibe ? data.gardenVibe.chips : [])}
        ${(data.gardenVibe && data.gardenVibe.notes || []).map((note) => `<p class="fine-print">${escapeHtml(note)}</p>`).join("")}
      </article>
      <article class="panel">
        <p class="eyebrow">社区守护</p>
        <h2>${escapeHtml(data.safetySummary && data.safetySummary.title ? data.safetySummary.title : "本地检查中")}</h2>
        <p>${escapeHtml(data.safetySummary && data.safetySummary.message ? data.safetySummary.message : "正式版仍需微信内容安全复核。")}</p>
        ${chipList(data.safetySummary ? data.safetySummary.chips : [])}
        <p class="fine-print">${escapeHtml(data.moderationQueue && data.moderationQueue.message ? data.moderationQueue.message : "当前没有本机复查队列。")}</p>
      </article>
    </section>
    <section class="garden-info-grid">
      ${renderThemeGarden(data.themeGarden)}
      ${renderInteractionGuide(data.interactionGuide)}
    </section>
    <section class="panel garden-controls">
      <div>
        <p class="eyebrow">浏览视图</p>
        <div class="segmented-row">
          ${Object.keys(filterLabels).map((mode) => `
            <button class="segment-button ${gardenFilterMode === mode ? "is-active" : ""}" type="button" data-garden-filter="${mode}">${filterLabels[mode]}</button>
          `).join("")}
        </div>
      </div>
      <div>
        <p class="eyebrow">心情颜色</p>
        <div class="segmented-row">
          ${moodFilters.map((option) => `
            <button class="segment-button ${gardenMoodFilter === option.label ? "is-active" : ""}" type="button" data-garden-mood="${escapeHtml(option.label)}">${escapeHtml(option.text)}</button>
          `).join("")}
        </div>
      </div>
      <div>
        <p class="eyebrow">排序</p>
        <div class="segmented-row">
          ${(sortGuide.options || [{ mode: "recent", label: "最新" }, { mode: "popular", label: "互动多" }]).map((option) => `
            <button class="segment-button ${gardenSortMode === option.mode ? "is-active" : ""}" type="button" data-garden-sort="${escapeHtml(option.mode)}">${escapeHtml(option.label)}</button>
          `).join("")}
        </div>
      </div>
      <p class="fine-print">${escapeHtml(gardenSortMode === "popular" ? "互动多只是浏览辅助，不做排行榜。" : (sortGuide.note || "最新优先，方便先看新出现的小花。"))}</p>
      <p class="fine-print">当前视图：${escapeHtml(filterLabels[gardenFilterMode])} · ${escapeHtml(gardenMoodFilter === "all" ? "全部心情" : gardenMoodFilter)} · ${escapeHtml(currentSort.label)} · ${visibleBlooms.length} 朵</p>
    </section>
    ${visibleBlooms.length ? `
    <section class="garden-grid">
      ${visibleBlooms.map((bloom) => `
        <article class="panel bloom-card">
          ${renderPlant(bloom.plant, true)}
          <div class="bloom-copy">
            <p class="eyebrow">${escapeHtml(bloom.owner)} · ${escapeHtml(bloom.date)}</p>
            <h3>${escapeHtml(bloom.identity && bloom.identity.name ? bloom.identity.name : "未名小花")}</h3>
            <p>${escapeHtml(bloom.note)}</p>
            <div class="action-row">
              <button class="ghost-button" type="button" data-action="like" data-id="${escapeHtml(bloom.id)}">
                ${bloom.likedByMe ? "已喜欢" : "喜欢"} · ${escapeHtml(bloom.likes)}
              </button>
            </div>
            <form class="comment-form" data-id="${escapeHtml(bloom.id)}">
              <input type="text" name="comment" maxlength="60" placeholder="留一句温柔评论">
              <button type="submit">发送</button>
            </form>
            <div class="comment-prompt-row">
              ${commentPrompts.slice(0, 3).map((prompt) => `<button class="comment-prompt" type="button" data-comment-prompt="${escapeHtml(prompt)}" data-id="${escapeHtml(bloom.id)}">${escapeHtml(prompt)}</button>`).join("")}
            </div>
            <div class="comment-list">
              ${(bloom.comments || []).slice(-2).map((comment) => `<p>${escapeHtml(comment.text)}</p>`).join("")}
            </div>
          </div>
        </article>
      `).join("")}
    </section>
    ` : renderEmptyGarden()}
  `;
}

function renderProfileGuide(guide) {
  const source = guide || {};
  return `
    <section class="panel profile-guide-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">今日小路标</p>
          <h2>${escapeHtml(source.title || "给今天留一个轻轻的下一步")}</h2>
        </div>
        <span class="status-pill">${escapeHtml(source.badge || "本地")}</span>
      </div>
      <p>${escapeHtml(source.message || "可以回到花盆写一句，也可以看看最近的小花状态。")}</p>
      ${chipList(source.chips)}
      <div class="action-row profile-action-row">
        ${source.primaryAction ? `<button class="primary-button" type="button" data-profile-action="${escapeHtml(source.primaryAction.action)}" data-date="${escapeHtml(source.primaryAction.date || "")}">${escapeHtml(source.primaryAction.label)}</button>` : ""}
        ${source.secondaryAction ? `<button class="secondary-button" type="button" data-profile-action="${escapeHtml(source.secondaryAction.action)}" data-date="${escapeHtml(source.secondaryAction.date || "")}">${escapeHtml(source.secondaryAction.label)}</button>` : ""}
      </div>
      <p class="fine-print">${escapeHtml(source.note || "只基于本机记录、草稿和公开快照生成。")}</p>
    </section>
  `;
}

function renderWeeklyReview(weeklyReview) {
  const source = weeklyReview || {};
  const petals = source.petals || [];
  const highlights = source.highlights || [];
  return `
    <section class="panel soft-panel weekly-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">本周花束</p>
          <h2>${escapeHtml(source.message || "这周还在等第一件小事")}</h2>
        </div>
        <span class="status-pill">${escapeHtml(source.completionText || "0/7")}</span>
      </div>
      <p class="fine-print">${escapeHtml(source.rangeText || "")}</p>
      ${petals.length ? `
        <div class="petal-row">
          ${petals.map((petal) => `
            <span class="petal-chip">
              <span class="petal-dot" style="background:${escapeHtml(petal.color)}"></span>
              ${escapeHtml(petal.text)}
            </span>
          `).join("")}
        </div>
      ` : ""}
      ${highlights.length ? `
        <div class="weekly-highlight-list">
          ${highlights.map((item) => `
            <p><strong>${escapeHtml(item.date)} · ${escapeHtml(item.moodLabel)}</strong>${escapeHtml(item.text)}</p>
          `).join("")}
        </div>
      ` : '<p class="empty-text">写下本周第一件小事后，这里会收成一束小花。</p>'}
    </section>
  `;
}

function renderMilestones(milestones) {
  const source = milestones || {};
  const items = source.items || [];
  return `
    <section class="panel milestone-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">成长徽章</p>
          <h2>${escapeHtml(source.encouragement || "第一枚徽章还在等你")}</h2>
        </div>
        <span class="status-pill">${escapeHtml(source.completionText || "0/0")}</span>
      </div>
      ${renderProgressItems(source.nextMilestone ? [source.nextMilestone] : [], "基础徽章已经全部点亮。")}
      <div class="mini-chip-row milestone-chip-row">
        ${items.slice(0, 6).map((item) => `<span>${escapeHtml(item.code)} · ${escapeHtml(item.title)} · ${escapeHtml(item.progressText)}</span>`).join("")}
      </div>
    </section>
  `;
}

function renderReminderPreview(reminderPreview, reminderAuth) {
  const reminder = reminderPreview || {};
  const auth = reminderAuth || {};
  return `
    <section class="panel reminder-preview-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">提醒预览</p>
          <h2>${escapeHtml(reminder.title || "每日提醒未开启")}</h2>
        </div>
        <span class="status-pill status-${escapeHtml(reminder.tone || "off")}">${escapeHtml(reminder.badge || "未开启")}</span>
      </div>
      <p>${escapeHtml(reminder.message || "这里只保存本地提醒偏好，正式版再接微信订阅消息。")}</p>
      <p class="starter-text">${escapeHtml(reminder.nextDateLabel || "未安排")} ${escapeHtml(reminder.nextTime || "21:30")}</p>
      <h3 class="mini-heading">${escapeHtml(auth.title || "订阅授权待接入")}</h3>
      <p>${escapeHtml(auth.message || "当前浏览器预览不会调用微信订阅消息 API。")}</p>
      ${chipList(auth.chips)}
    </section>
  `;
}

function renderDraftBasket(draftBasket) {
  const source = draftBasket || {};
  const items = source.visibleItems || [];
  return `
    <section class="panel draft-basket-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">本机草稿篮</p>
          <h2>${escapeHtml(source.title || "草稿篮是空的")}</h2>
        </div>
        <span class="status-pill">${escapeHtml(source.total || 0)} 份</span>
      </div>
      <p>${escapeHtml(source.message || "写到一半的内容会自动留在本机，方便之后继续。")}</p>
      ${items.length ? `
        <div class="draft-basket-list">
          ${items.map((item) => `
            <article class="draft-basket-item">
              <div>
                <p class="entry-date">${escapeHtml(item.date)} · ${escapeHtml(item.lengthText)} · ${escapeHtml(item.updatedLabel)}</p>
                <h3>${escapeHtml(item.preview || "还没有预览文字")}</h3>
              </div>
              <div class="entry-actions">
                <button class="secondary-button" type="button" data-profile-action="continueDraft" data-date="${escapeHtml(item.date)}">继续写</button>
                <button class="ghost-button danger-button" type="button" data-draft-delete="${escapeHtml(item.date)}">删除</button>
              </div>
            </article>
          `).join("")}
        </div>
      ` : '<p class="empty-text">写到一半的小事会只保存在浏览器本机，不会进入公开花园。</p>'}
      ${source.hiddenCount ? `<p class="fine-print">还有 ${escapeHtml(source.hiddenCount)} 份草稿没有展示。</p>` : ""}
    </section>
  `;
}

function renderPrivacyNest(privacyNest) {
  const source = privacyNest || {};
  const action = source.primaryAction || { action: "goHome", label: "写第一件小事" };
  return `
    <section class="panel privacy-nest-panel privacy-nest-${escapeHtml(source.tone || "local")}">
      <div class="section-heading">
        <div>
          <p class="eyebrow">安心小窝</p>
          <h2>${escapeHtml(source.title || "记录正在本机好好待着")}</h2>
        </div>
        <span class="status-pill status-${escapeHtml(source.state || "local")}">${escapeHtml(source.state === "public" ? "公开" : source.state === "attention" ? "检查" : source.state === "empty" ? "空盆" : "本机")}</span>
      </div>
      <p>${escapeHtml(source.message || "当前仍是本地原型，记录、草稿和花园缓存不会自动上传。")}</p>
      ${chipList(source.chips)}
      <div class="action-row profile-action-row">
        <button class="${action.action === "goHome" ? "primary-button" : "secondary-button"}" type="button" data-profile-action="${escapeHtml(action.action)}">${escapeHtml(action.label)}</button>
      </div>
      <p class="fine-print">${escapeHtml(source.note || "这里只汇总浏览器本机状态，不代表真实云同步。")}</p>
    </section>
  `;
}

function renderDataStatus(dataStatus) {
  const source = dataStatus || {};
  return `
    <section class="panel data-status-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">数据与隐私</p>
          <h2>${escapeHtml(source.summaryText || "0 条记录 · 0 份草稿 · 0 朵公开小花")}</h2>
        </div>
        <span class="status-pill status-${escapeHtml(source.modeTone || "local")}">${escapeHtml(source.modeLabel || "本机原型")}</span>
      </div>
      <p>${escapeHtml(source.modeText || "当前记录、草稿和花园缓存都保留在本机，没有上传到云端。")}</p>
      ${chipList(source.chips)}
      <div class="data-note-list">
        ${(source.notes || []).map((note) => `<p>${escapeHtml(note)}</p>`).join("")}
      </div>
    </section>
  `;
}

function renderPublicSnapshot(publicStatus) {
  const source = publicStatus || {};
  const state = source.state || "empty";
  const withdrawable = ["synced", "outdated", "reported", "rejected"].indexOf(state) >= 0;
  const primaryTarget = state === "synced" || state === "reported" || state === "rejected"
    ? "goGarden"
    : "goHome";
  return `
    <section class="panel public-snapshot-panel public-snapshot-${escapeHtml(source.tone || "empty")}">
      <div class="section-heading">
        <div>
          <p class="eyebrow">公开快照</p>
          <h2>${escapeHtml(source.title || "还没有可以公开的小花")}</h2>
        </div>
        <span class="status-pill status-${escapeHtml(state)}">${escapeHtml(source.badge || "未公开")}</span>
      </div>
      <p>${escapeHtml(source.message || "公开展示必须由你主动点击。")}</p>
      ${chipList(source.chips)}
      <div class="action-row profile-action-row">
        <button class="secondary-button" type="button" data-profile-action="${primaryTarget}">${escapeHtml(source.actionHint || "开始记录")}</button>
        ${withdrawable ? '<button class="ghost-button danger-button" type="button" data-public-unpublish="true">收回公开快照</button>' : ""}
      </div>
      <p class="fine-print">${escapeHtml(source.note || "公开快照只保存在本机模拟花园。")}</p>
    </section>
  `;
}

function renderCloudReadiness(cloudReadiness) {
  const source = cloudReadiness || {};
  const steps = source.steps || [];
  return `
    <section class="panel cloud-readiness-panel cloud-readiness-${escapeHtml(source.tone || "local")}">
      <div class="section-heading">
        <div>
          <p class="eyebrow">云端预检</p>
          <h2>${escapeHtml(source.title || "当前保持本机原型")}</h2>
        </div>
        <span class="status-pill status-${source.ready ? "ready" : "local"}">${source.ready ? "Ready" : "Local"}</span>
      </div>
      <p>${escapeHtml(source.message || "云模式没有开启，记录、草稿和花园缓存都不会上传。")}</p>
      ${chipList(source.chips)}
      <div class="cloud-step-list">
        ${steps.map((step) => `
          <div class="cloud-step ${step.done ? "is-done" : ""}">
            <span></span>
            <div>
              <strong>${escapeHtml(step.label)}</strong>
              <p>${escapeHtml(step.status || (step.done ? "已完成" : "待确认"))}</p>
            </div>
          </div>
        `).join("")}
      </div>
    </section>
  `;
}

function renderProfileShare(data) {
  const card = data.shareCard || {};
  const poster = data.sharePosterCard || {};
  const readiness = data.posterReadiness || {};
  const palette = poster.palette || {};
  const metrics = poster.metrics || [];
  const tags = card.tags || [];
  return `
    <section id="profileSharePanel" class="panel profile-share-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">分享小纸条</p>
          <h2>${escapeHtml(card.title || poster.title || "第一朵小花还在等风来")}</h2>
        </div>
        <span class="status-pill status-${readiness.ready ? "ready" : "local"}">${readiness.ready ? "Ready" : "本地预览"}</span>
      </div>
      <p class="starter-text">${escapeHtml(data.shareText || card.text || "我在每日小花准备种下第一件小事，等它发芽。")}</p>
      <div class="profile-share-surface" style="background:${escapeHtml(palette.surface || "#f1f8ed")}; color:${escapeHtml(palette.ink || "#2b2925")}">
        <div>
          <p>${escapeHtml(poster.footer || "每日小花 · 把生活小事养成一株植物")}</p>
          <h3>${escapeHtml(poster.title || card.title || "准备种下第一朵小花")}</h3>
        </div>
        <div class="poster-metric-row">
          ${metrics.map((item) => `
            <span>
              <strong>${escapeHtml(item.value)}</strong>
              ${escapeHtml(item.label)}
            </span>
          `).join("")}
        </div>
      </div>
      <div class="mini-chip-row">
        ${tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join("")}
      </div>
      <p class="fine-print">${escapeHtml(readiness.message || "浏览器预览不会发起真实系统分享、canvas 海报或保存相册。")}</p>
    </section>
  `;
}

function renderFeedbackCenter(feedbackCenter) {
  const source = feedbackCenter || {};
  const severityOptions = source.severityOptions || [];
  const pageOptions = source.pageOptions || [];
  const items = source.items || [];
  return `
    <section id="feedbackPanel" class="panel feedback-panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">内测反馈盒子</p>
          <h2>${escapeHtml(source.summaryText || "还没有收到内测反馈")}</h2>
        </div>
        <span class="status-pill status-local">本机反馈</span>
      </div>
      <p>${escapeHtml(source.boundary || "反馈只保存在浏览器本地预览，不会上传云端。")}</p>
      ${chipList(source.chips)}
      <form id="feedbackForm" class="feedback-form">
        <div class="feedback-form-grid">
          <label class="field-label" for="feedbackPage">页面</label>
          <select id="feedbackPage" name="page">
            ${pageOptions.map((item) => `<option value="${escapeHtml(item.value)}">${escapeHtml(item.label)}</option>`).join("")}
          </select>
          <label class="field-label" for="feedbackSeverity">严重程度</label>
          <select id="feedbackSeverity" name="severity">
            ${severityOptions.map((item) => `<option value="${escapeHtml(item.value)}">${escapeHtml(item.label)}</option>`).join("")}
          </select>
        </div>
        <label class="field-label" for="feedbackMessage">最想说的问题或感受</label>
        <textarea id="feedbackMessage" name="message" maxlength="500" placeholder="例如：花园页点赞后反馈很清楚，但评论输入框有点靠下。"></textarea>
        <div class="feedback-form-grid">
          <label class="field-label" for="feedbackTester">测试人</label>
          <input id="feedbackTester" name="tester" maxlength="24" placeholder="内测同学">
          <label class="field-label" for="feedbackDevice">设备/浏览器</label>
          <input id="feedbackDevice" name="device" maxlength="60" placeholder="例如 Edge / iPhone 15">
        </div>
        <label class="field-label" for="feedbackSteps">复现操作</label>
        <textarea id="feedbackSteps" name="steps" maxlength="500" placeholder="从哪个页面开始，点了什么，看到什么。"></textarea>
        <div class="feedback-form-grid">
          <label class="field-label" for="feedbackExpected">期望</label>
          <textarea id="feedbackExpected" name="expected" maxlength="500" placeholder="希望它怎么表现。"></textarea>
          <label class="field-label" for="feedbackActual">实际</label>
          <textarea id="feedbackActual" name="actual" maxlength="500" placeholder="现在实际发生了什么。"></textarea>
        </div>
        <label class="field-label" for="feedbackContact">联系方式或备注</label>
        <input id="feedbackContact" name="contact" maxlength="80" placeholder="可选，方便回访。">
        <div class="form-row">
          <button class="ghost-button" type="button" data-action="export-feedback">导出反馈 JSON</button>
          <button class="ghost-button danger-button" type="button" data-action="clear-feedback">清空反馈</button>
          <button class="primary-button" type="submit">提交到本机反馈盒子</button>
        </div>
      </form>
      ${feedbackExportText ? `
        <textarea class="backup-textarea feedback-export-textarea" readonly>${escapeHtml(feedbackExportText)}</textarea>
      ` : ""}
      <div class="feedback-list">
        ${items.length ? items.map((item) => `
          <article class="feedback-item feedback-${escapeHtml(item.severityTone || "soft")}">
            <div class="feedback-item-head">
              <strong>${escapeHtml(item.pageLabel)} · ${escapeHtml(item.severityLabel)}</strong>
              <span>${escapeHtml(item.createdAt ? item.createdAt.slice(0, 16).replace("T", " ") : "")}</span>
            </div>
            <p>${escapeHtml(item.message)}</p>
            ${item.steps ? `<p class="fine-print">操作：${escapeHtml(item.steps)}</p>` : ""}
            ${item.actual || item.expected ? `<p class="fine-print">实际：${escapeHtml(item.actual || "未填写")} · 期望：${escapeHtml(item.expected || "未填写")}</p>` : ""}
            <div class="mini-chip-row">
              <span>${escapeHtml(item.tester || "内测同学")}</span>
              ${item.device ? `<span>${escapeHtml(item.device)}</span>` : ""}
              <span>${escapeHtml(item.context && item.context.plantState ? item.context.plantState : "本机预览")}</span>
            </div>
          </article>
        `).join("") : `<p class="empty-text">${escapeHtml(source.exportHint || "内测时可以直接在这里写反馈。")}</p>`}
      </div>
    </section>
  `;
}

function renderProfileActions() {
  return `
    <section class="panel soft-panel profile-actions-panel">
      <p class="eyebrow">常用动作</p>
      <h2>把小花照看流程放在手边</h2>
      <div class="profile-command-row">
        <button class="primary-button" type="button" data-profile-action="goHome">写今天的小事</button>
        <button class="secondary-button" type="button" data-profile-action="goPlant">查看小花基因</button>
        <button class="secondary-button" type="button" data-profile-action="goHistory">查看记录土壤</button>
        <button class="secondary-button" type="button" data-profile-action="goGarden">去公开花园</button>
        <button class="ghost-button" type="button" data-profile-action="openShare">查看分享预览</button>
        <button class="ghost-button" type="button" data-profile-action="openBackup">备份和恢复</button>
        <button class="ghost-button" type="button" data-profile-action="openFeedback">内测反馈</button>
        <button class="ghost-button danger-button" type="button" data-action="reset">清空预览数据</button>
      </div>
      <p class="fine-print">这些动作只操作浏览器本地预览，不会调用微信登录、云同步或系统分享。</p>
    </section>
  `;
}

function renderProfile(data) {
  return `
    ${renderProfileGuide(data.profileGuide)}
    <section class="profile-detail-grid">
      ${renderWeeklyReview(data.weeklyReview)}
      ${renderMilestones(data.milestones)}
    </section>
    ${renderCollectionProgress(data.plantAlbum, data.potDecoration)}
    <section class="profile-detail-grid">
      ${renderReminderPreview(data.reminderPreview, data.reminderAuth)}
      <section class="panel">
        <p class="eyebrow">小花档案</p>
        <h2>${escapeHtml(data.identity.name)}</h2>
        <p>${escapeHtml(data.identity.discoveryText)}</p>
        ${chipList([
          { label: "编号", value: data.identity.code, tone: "local" },
          { label: "稀有度", value: data.identity.rarityLabel, tone: "stage" },
          { label: "性格", value: data.identity.personality, tone: "soft" }
        ])}
      </section>
    </section>
    ${renderProfileActions()}
    ${renderPrivacyNest(data.privacyNest)}
    <section class="profile-detail-grid">
      ${renderDraftBasket(data.draftBasket)}
      ${renderPublicSnapshot(data.publicStatus)}
    </section>
    <section class="profile-detail-grid">
      ${renderDataStatus(data.dataStatus)}
      ${renderCloudReadiness(data.cloudReadiness)}
    </section>
    ${renderProfileShare(data)}
    ${renderFeedbackCenter(data.feedbackCenter)}
    <section class="panel soft-panel">
      <p class="eyebrow">本机设置</p>
      <h2>花园展示名、公开和提醒</h2>
      <form id="settingsForm" class="settings-form">
        <label class="field-label" for="displayName">展示名</label>
        <input id="displayName" name="displayName" maxlength="12" value="${escapeHtml(data.settings.displayName)}">
        <label class="field-label" for="privacyDefault">公开默认值</label>
        <select id="privacyDefault" name="privacyDefault">
          <option value="private" ${data.settings.privacyDefault === "private" ? "selected" : ""}>默认私密</option>
          <option value="public" ${data.settings.privacyDefault === "public" ? "selected" : ""}>默认公开</option>
        </select>
        <label class="check-row">
          <input name="plantReplyEnabled" type="checkbox" ${data.settings.plantReplyEnabled === false ? "" : "checked"}>
          <span>开启本地小花回信</span>
        </label>
        <label class="check-row">
          <input name="gentleWilt" type="checkbox" ${data.settings.gentleWilt === false ? "" : "checked"}>
          <span>使用温柔枯萎提醒</span>
        </label>
        <label class="check-row">
          <input name="reminderEnabled" type="checkbox" ${data.settings.reminderEnabled ? "checked" : ""}>
          <span>开启每日提醒预览</span>
        </label>
        <label class="field-label" for="reminderTime">提醒时间</label>
        <input id="reminderTime" name="reminderTime" type="time" value="${escapeHtml(data.settings.reminderTime || "21:30")}">
        <p class="fine-print">提醒只保存本机偏好并刷新上方预览，当前不会调用微信订阅消息。</p>
        <div class="form-row">
          <button class="ghost-button" type="button" data-action="reset">清空预览数据</button>
          <button class="primary-button" type="submit">保存设置</button>
        </div>
      </form>
    </section>
    <section id="backupPanel" class="panel">
      <div class="section-heading">
        <div>
          <p class="eyebrow">本机备份</p>
          <h2>把预览数据收进一段文本</h2>
        </div>
        <button class="secondary-button" type="button" data-action="export-backup">生成备份文本</button>
      </div>
      <p class="fine-print">备份包含记录、草稿、花园缓存和设置。这里只覆盖浏览器预览数据，不会触碰微信开发者工具里的本机存储。</p>
      <div class="backup-grid">
        <label class="field-label" for="backupText">导出的备份</label>
        <textarea id="backupText" class="backup-textarea" readonly placeholder="点击生成备份文本后会出现在这里。">${escapeHtml(backupText)}</textarea>
        <label class="field-label" for="importText">恢复备份</label>
        <textarea id="importText" class="backup-textarea" placeholder="把备份 JSON 粘贴到这里。">${escapeHtml(importText)}</textarea>
        ${importPreview ? `
          <div class="backup-preview ${importPreview.ok ? "is-ready" : "is-blocked"}">
            <strong>${importPreview.ok ? "恢复前预览" : "暂时不能恢复"}</strong>
            <p>${escapeHtml(importPreview.ok ? importPreview.summaryText : importPreview.message)}</p>
            ${chipList(importPreview.chips)}
            ${importPreview.ok ? `<p class="fine-print">${escapeHtml(importPreview.message)}</p>` : ""}
          </div>
        ` : ""}
        ${backupError ? `<p class="backup-error">${escapeHtml(backupError)}</p>` : ""}
        <div class="form-row">
          <button class="ghost-button" type="button" data-action="preview-backup">预览备份</button>
          <button class="primary-button" type="button" data-action="import-backup">恢复到预览</button>
        </div>
      </div>
    </section>
  `;
}

function render() {
  if (!snapshot) return;
  document.querySelectorAll(".tab-button").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.view === activeView);
  });
  if (activeView === "plant") app.innerHTML = renderPlantPage(snapshot);
  else if (activeView === "history") app.innerHTML = renderHistory(snapshot);
  else if (activeView === "garden") app.innerHTML = renderGarden(snapshot);
  else if (activeView === "profile") app.innerHTML = renderProfile(snapshot);
  else app.innerHTML = renderHome(snapshot);
}

document.addEventListener("click", async (event) => {
  const plantPreview = event.target.closest("[data-plant-preview]");
  if (plantPreview) {
    showPlantTouchFeedback(plantPreview);
    return;
  }

  const tab = event.target.closest("[data-view]");
  if (tab) {
    clearToast();
    activeView = tab.dataset.view;
    render();
    return;
  }

  const gardenFilter = event.target.closest("[data-garden-filter]");
  if (gardenFilter) {
    gardenFilterMode = gardenFilter.dataset.gardenFilter;
    gardenMoodFilter = "all";
    render();
    return;
  }

  const gardenMood = event.target.closest("[data-garden-mood]");
  if (gardenMood) {
    gardenMoodFilter = gardenMood.dataset.gardenMood || "all";
    render();
    return;
  }

  const gardenSort = event.target.closest("[data-garden-sort]");
  if (gardenSort) {
    gardenSortMode = gardenSort.dataset.gardenSort;
    render();
    return;
  }

  const promptButton = event.target.closest("[data-prompt-text]");
  if (promptButton) {
    if (promptButton.dataset.promptToday === "true" && snapshot) {
      selectedDate = snapshot.today;
    }
    if (activeView !== "home") {
      activeView = "home";
      render();
    }
    await applyEntryText(promptButton.dataset.promptText || "");
    return;
  }

  const profileAction = event.target.closest("[data-profile-action]");
  if (profileAction) {
    const target = profileAction.dataset.profileAction;
    if (target === "continueDraft" && profileAction.dataset.date) {
      selectedDate = profileAction.dataset.date;
      const draft = findDraftByDate(selectedDate);
      if (draft && draft.text) {
        const previewResult = await api("/api/draft-preview", { text: draft.text });
        if (previewResult.ok) liveDraftPreview = previewResult.preview;
      }
      activeView = "home";
      render();
      showToast("草稿已经放回输入框，可以慢慢接着写。");
      return;
    }
    if (target === "openBackup") {
      activeView = "profile";
      render();
      focusProfileSection("backupPanel");
      return;
    }
    if (target === "openFeedback") {
      activeView = "profile";
      render();
      focusProfileSection("feedbackPanel");
      return;
    }
    if (target === "openShare") {
      activeView = "profile";
      render();
      focusProfileSection("profileSharePanel");
      return;
    }
    if (target === "goHistory") activeView = "history";
    else if (target === "goPlant") activeView = "plant";
    else if (target === "goGarden") activeView = "garden";
    else activeView = "home";
    render();
    return;
  }

  const historyMonthButton = event.target.closest("[data-history-month]");
  if (historyMonthButton) {
    const offset = Number(historyMonthButton.dataset.historyMonth || 0);
    const nextMonth = shiftHistoryMonth(historyMonth || (historyState && historyState.month) || (snapshot && snapshot.month), offset);
    await refreshHistoryState({ month: nextMonth });
    return;
  }

  const historyCurrentMonth = event.target.closest("[data-history-current-month]");
  if (historyCurrentMonth) {
    await refreshHistoryState({ month: snapshot.month });
    return;
  }

  const historyDate = event.target.closest("[data-history-date]");
  if (historyDate && historyDate.dataset.historyDate) {
    selectedDate = historyDate.dataset.historyDate;
    activeView = "home";
    liveDraftPreview = null;
    render();
    return;
  }

  const historyView = event.target.closest("[data-history-view]");
  if (historyView) {
    await refreshHistoryState({ viewMode: historyView.dataset.historyView });
    return;
  }

  const historyMood = event.target.closest("[data-history-mood]");
  if (historyMood) {
    await refreshHistoryState({ moodLabel: historyMood.dataset.historyMood || "all" });
    return;
  }

  const historyClearSearch = event.target.closest("[data-history-clear-search]");
  if (historyClearSearch) {
    await refreshHistoryState({ query: "" });
    return;
  }

  const historyEmptyAction = event.target.closest("[data-history-empty-action]");
  if (historyEmptyAction) {
    const target = historyEmptyAction.dataset.historyEmptyAction;
    if (target === "clearFilters") {
      await refreshHistoryState({ query: "", moodLabel: "all" });
    } else if (target === "viewAll") {
      await refreshHistoryState({ viewMode: "all", query: "", moodLabel: "all" });
    } else if (target === "currentMonth") {
      await refreshHistoryState({ month: snapshot.month, viewMode: "month", query: "", moodLabel: "all" });
    } else {
      activeView = "home";
      render();
    }
    return;
  }

  const historyPublicAction = event.target.closest("[data-history-public-action]");
  if (historyPublicAction) {
    const target = historyPublicAction.dataset.historyPublicAction;
    activeView = target === "goGarden" ? "garden" : "home";
    render();
    return;
  }

  const historyLetterAction = event.target.closest("[data-history-letter-action]");
  if (historyLetterAction) {
    const target = historyLetterAction.dataset.historyLetterAction;
    if (target === "currentMonth") {
      await refreshHistoryState({ month: snapshot.month, viewMode: "month", query: "", moodLabel: "all" });
    } else if (target === "viewMonth") {
      await refreshHistoryState({ viewMode: "month" });
    } else {
      activeView = "home";
      render();
    }
    return;
  }

  const historyEdit = event.target.closest("[data-history-edit]");
  if (historyEdit) {
    selectedDate = historyEdit.dataset.historyEdit || (snapshot && snapshot.today) || "";
    activeView = "home";
    liveDraftPreview = null;
    render();
    showToast("这天的小事已经放回输入框，可以直接修改。");
    return;
  }

  const historyDelete = event.target.closest("[data-history-delete]");
  if (historyDelete) {
    const id = historyDelete.dataset.historyDelete;
    const entry = findHistoryEntryById(id);
    const copy = entry && entry.deleteCopy ? entry.deleteCopy : {
      title: "删除这条记录？",
      content: "删除后植物会按剩下的本机记录重新生长。",
      confirmText: "删除"
    };
    if (!window.confirm(`${copy.title}\n\n${copy.content}\n\n确认：${copy.confirmText}`)) return;
    const keepHistory = {
      month: historyMonth || (historyState && historyState.month) || (snapshot && snapshot.month),
      viewMode: historyViewMode,
      query: historySearchQuery,
      moodLabel: historyMoodFilter
    };
    historyState = null;
    const deleted = await api("/api/entry/delete", { id });
    if (deleted.ok) await refreshHistoryState(keepHistory);
    return;
  }

  const draftDelete = event.target.closest("[data-draft-delete]");
  if (draftDelete) {
    const date = draftDelete.dataset.draftDelete;
    if (!window.confirm("删除这份本机草稿？\n\n只会删除未保存草稿，不会影响已经正式保存的记录。")) return;
    const deleted = await api("/api/draft/delete", { date });
    if (deleted.ok && selectedDate === date) {
      selectedDate = snapshot.today;
      liveDraftPreview = snapshot.draftPreview || null;
      render();
    }
    return;
  }

  const publicUnpublish = event.target.closest("[data-public-unpublish]");
  if (publicUnpublish) {
    if (!window.confirm("收回公开快照？\n\n只会把自己的小花从本地公开花园移除，不会删除本机记录、草稿或植物成长数据。")) return;
    resetHistoryState();
    await api("/api/unpublish", {});
    return;
  }

  const commentPrompt = event.target.closest("[data-comment-prompt]");
  if (commentPrompt) {
    const forms = Array.from(document.querySelectorAll(".comment-form"));
    const form = forms.find((item) => item.dataset.id === commentPrompt.dataset.id);
    const input = form ? form.querySelector("input[name='comment']") : null;
    if (input) {
      input.value = commentPrompt.dataset.commentPrompt || "";
      input.focus();
    }
    return;
  }

  const action = event.target.closest("[data-action]");
  if (!action) return;
  const type = action.dataset.action;
  if (type === "seed") {
    resetHistoryState();
    await api("/api/seed", {});
  }
  if (type === "seed-wilted") {
    resetHistoryState();
    await api("/api/seed-wilted", {});
  }
  if (type === "publish") {
    resetHistoryState();
    await api("/api/publish", {});
  }
  if (type === "dismiss-welcome") {
    await api("/api/settings", { welcomeAcknowledged: true });
  }
  if (type === "like") await api("/api/like", { id: action.dataset.id });
  if (type === "go-garden") {
    activeView = "garden";
    render();
  }
  if (type === "focus-write") {
    activeView = "home";
    render();
    const input = document.getElementById("entryText");
    if (input) input.focus();
  }
  if (type === "reset" && window.confirm("只清空浏览器预览数据，不影响微信开发者工具里的运行。继续吗？")) {
    selectedDate = "";
    backupText = "";
    importText = "";
    importPreview = null;
    backupError = "";
    feedbackExportText = "";
    resetHistoryState();
    await api("/api/reset", {});
  }
  if (type === "export-feedback") {
    const data = await api("/api/feedback/export");
    if (data.ok) {
      feedbackExportText = data.feedbackText || "";
      render();
      focusProfileSection("feedbackPanel");
    }
  }
  if (type === "clear-feedback" && window.confirm("清空这台电脑上的内测反馈？\n\n只会删除浏览器预览反馈，不会影响日记、草稿或花园数据。")) {
    feedbackExportText = "";
    await api("/api/feedback/clear", {});
  }
  if (type === "export-backup") {
    const data = await api("/api/backup");
    if (data.ok) {
      backupText = data.backupText || "";
      importPreview = data.preview || null;
      backupError = "";
      render();
    }
  }
  if (type === "preview-backup") {
    const input = document.getElementById("importText");
    importText = input ? input.value : "";
    const data = await api("/api/backup/preview", { text: importText });
    if (data.ok) {
      importPreview = data.preview || null;
      backupError = importPreview && !importPreview.ok ? importPreview.message : "";
      render();
    }
  }
  if (type === "import-backup") {
    const input = document.getElementById("importText");
    importText = input ? input.value : "";
    const preview = await api("/api/backup/preview", { text: importText });
    importPreview = preview.preview || null;
    backupError = importPreview && !importPreview.ok ? importPreview.message : "";
    if (!importPreview || !importPreview.ok) {
      render();
      return;
    }
    if (!window.confirm(`${importPreview.summaryText}\n恢复会覆盖当前浏览器预览数据。继续吗？`)) {
      render();
      return;
    }
    const restored = await api("/api/backup/import", { text: importText });
    if (restored.ok) {
      backupText = "";
      importText = "";
      importPreview = null;
      backupError = "";
      resetHistoryState();
      activeView = "profile";
      render();
    }
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const plantPreview = event.target.closest("[data-plant-preview]");
  if (!plantPreview) return;
  event.preventDefault();
  showPlantTouchFeedback(plantPreview);
});

document.addEventListener("input", (event) => {
  if (event.target.id === "historySearch") {
    historySearchQuery = event.target.value || "";
    window.clearTimeout(historyTimer);
    historyTimer = window.setTimeout(() => {
      refreshHistoryState({ query: historySearchQuery });
    }, 280);
    return;
  }

  if (event.target.id === "entryDate") {
    selectedDate = event.target.value || (snapshot && snapshot.today) || "";
  }
  if (event.target.id === "entryText") {
    const status = document.getElementById("draftStatus");
    if (status) status.textContent = "草稿保存中。";
    window.clearTimeout(draftTimer);
    draftTimer = window.setTimeout(async () => {
      await api("/api/draft", { date: selectedDate || snapshot.today, text: event.target.value });
      const previewResult = await api("/api/draft-preview", { text: event.target.value });
      if (previewResult.ok) {
        liveDraftPreview = previewResult.preview;
        const mount = document.getElementById("draftPreviewMount");
        if (mount) mount.innerHTML = renderDraftPreview(liveDraftPreview);
      }
      const nextStatus = document.getElementById("draftStatus");
      if (nextStatus) nextStatus.textContent = "草稿已保存在预览本机状态。";
    }, 350);
  }
});

document.addEventListener("submit", async (event) => {
  if (event.target.id === "entryForm") {
    event.preventDefault();
    const text = document.getElementById("entryText").value;
    const date = document.getElementById("entryDate").value;
    selectedDate = date;
    resetHistoryState();
    await api("/api/entry", { text, date });
    return;
  }

  if (event.target.id === "settingsForm") {
    event.preventDefault();
    const form = new FormData(event.target);
    await api("/api/settings", {
      displayName: form.get("displayName"),
      privacyDefault: form.get("privacyDefault"),
      plantReplyEnabled: form.get("plantReplyEnabled") === "on",
      gentleWilt: form.get("gentleWilt") === "on",
      reminderEnabled: form.get("reminderEnabled") === "on",
      reminderTime: form.get("reminderTime")
    });
    return;
  }

  if (event.target.id === "feedbackForm") {
    event.preventDefault();
    const form = new FormData(event.target);
    const submitted = await api("/api/feedback/submit", {
      activeView,
      page: form.get("page"),
      severity: form.get("severity"),
      tester: form.get("tester"),
      device: form.get("device"),
      message: form.get("message"),
      steps: form.get("steps"),
      expected: form.get("expected"),
      actual: form.get("actual"),
      contact: form.get("contact")
    });
    if (submitted.ok) {
      feedbackExportText = "";
      activeView = "profile";
      render();
      focusProfileSection("feedbackPanel");
    }
    return;
  }

  if (event.target.classList.contains("comment-form")) {
    event.preventDefault();
    const input = event.target.querySelector("input[name='comment']");
    await api("/api/comment", { id: event.target.dataset.id, text: input.value });
  }
});

fetch("/api/state")
  .then((response) => response.json())
  .then((data) => setSnapshot(data.snapshot))
  .catch((error) => {
    app.innerHTML = `<section class="panel"><h2>预览启动失败</h2><p>${escapeHtml(error.message)}</p></section>`;
  });
