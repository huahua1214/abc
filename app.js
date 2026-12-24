(() => {
  "use strict";

  const STORAGE_KEY = "autumn-anime-tracker-v1";
  const STATUS_LABELS = {
    watching: "追番中",
    completed: "已看完",
    backlog: "待補",
    dropped: "棄番"
  };
  const SEED_ANIME = [
    {
      id: "seed-apothecary-2026",
      title: "藥師少女的獨語 第三季",
      release: "10/02・週五 23:00",
      status: "watching",
      currentEpisodes: 3,
      totalEpisodes: 24,
      rating: 9,
      image: "",
      notes: "示範資料；集數為暫定值，可依官方公告修改。",
      seed: true
    },
    {
      id: "seed-black-clover-2026",
      title: "黑色五葉草 第二季",
      release: "10/03・週六",
      status: "backlog",
      currentEpisodes: 0,
      totalEpisodes: 12,
      rating: null,
      image: "",
      notes: "示範資料；集數為暫定值，可依官方公告修改。",
      seed: true
    },
    {
      id: "seed-blue-box-2026",
      title: "青春之箱 第二季",
      release: "10/04・週日",
      status: "watching",
      currentEpisodes: 1,
      totalEpisodes: 12,
      rating: 8.5,
      image: "",
      notes: "示範資料；集數為暫定值，可依官方公告修改。",
      seed: true
    }
  ];
  const SEED_COVER_SEARCH = {
    "seed-apothecary-2026": "The Apothecary Diaries",
    "seed-black-clover-2026": "Black Clover",
    "seed-blue-box-2026": "Blue Box"
  };

  const $ = (selector) => document.querySelector(selector);
  const grid = $("#anime-grid");
  const form = $("#anime-form");
  const toast = $("#toast");
  let anime = loadAnime();
  let currentFilter = "all";
  let toastTimer;

  function loadAnime() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === null) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_ANIME));
        return SEED_ANIME.map((item) => ({ ...item }));
      }
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) throw new Error("Saved anime list is not an array.");
      return parsed.map((item) =>
        item && item.seed && typeof item.image === "string" && item.image.includes("placehold.co")
          ? { ...item, image: "" }
          : item
      );
    } catch (error) {
      console.error("Could not load the saved anime list.", error);
      return SEED_ANIME.map((item) => ({ ...item }));
    }
  }

  function saveAnime() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(anime));
    } catch (error) {
      console.error("Could not save the anime list.", error);
      showToast("儲存失敗，請確認瀏覽器儲存空間設定。");
      return false;
    }
    return true;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  }

  function safeImageUrl(value) {
    if (!value) return "";
    try {
      const url = new URL(value, window.location.href);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch {
      return "";
    }
  }

  function initialFor(title) {
    return escapeHtml(Array.from(title || "秋")[0]);
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
  }

  function renderDashboard() {
    const filtered = currentFilter === "all" ? anime : anime.filter((item) => item.status === currentFilter);
    $("#stat-total").textContent = anime.length;
    $("#stat-completed").textContent = anime.filter((item) => item.status === "completed").length;
    $("#stat-episodes").textContent = anime.reduce((sum, item) => sum + Number(item.currentEpisodes || 0), 0);
    $("#filter-count-all").textContent = anime.length;
    grid.innerHTML = filtered.map((item) => {
      const total = Math.max(1, Number(item.totalEpisodes) || 1);
      const current = Math.min(total, Math.max(0, Number(item.currentEpisodes) || 0));
      const percent = Math.round((current / total) * 100);
      const image = safeImageUrl(item.image);
      const cover = image
        ? `<img class="cover-backdrop" src="${escapeHtml(image)}" alt="" aria-hidden="true" loading="lazy"><img class="cover-poster" src="${escapeHtml(image)}" alt="${escapeHtml(item.title)} 封面" loading="lazy" onerror="this.hidden=true;this.previousElementSibling.hidden=true;this.nextElementSibling.hidden=false"><div class="cover-placeholder" hidden>${initialFor(item.title)}</div>`
        : `<div class="cover-placeholder">${initialFor(item.title)}</div>`;
      const rating = item.rating === null || item.rating === "" || item.rating === undefined
        ? ""
        : `<span class="card-rating">★ ${escapeHtml(item.rating)}</span>`;
      return `
        <article class="anime-card">
          <div class="card-cover">
            ${cover}
            <span class="status-badge ${escapeHtml(item.status)}">${escapeHtml(STATUS_LABELS[item.status] || "追番中")}</span>
            ${rating}
            <span class="cover-number">AUTUMN 2026 / ${String(anime.indexOf(item) + 1).padStart(2, "0")}</span>
          </div>
          <div class="card-body">
            <div class="card-title-row">
              <h3 class="card-title">${escapeHtml(item.title)}</h3>
              <span class="release-label">${escapeHtml(item.release || "播出時間未設定")}</span>
            </div>
            <p class="card-notes">${escapeHtml(item.notes || "還沒有留下心得。")}</p>
            <div class="progress-label">
              <span>觀看進度 <strong>${current} / ${total} 集</strong></span>
              <span>${percent}%</span>
            </div>
            <div class="progress-track" role="progressbar" aria-label="${escapeHtml(item.title)} 觀看進度" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100">
              <div class="progress-fill" style="width:${percent}%"></div>
            </div>
            <div class="card-footer">
              <div class="episode-controls">
                <button class="step-button" type="button" data-action="decrement" data-id="${escapeHtml(item.id)}" aria-label="減少一集" ${current === 0 ? "disabled" : ""}>−</button>
                <span class="episode-current">${current}</span><span class="episode-unit">集</span>
                <button class="step-button" type="button" data-action="increment" data-id="${escapeHtml(item.id)}" aria-label="增加一集" ${current >= total ? "disabled" : ""}>＋</button>
              </div>
              <button class="card-edit" type="button" data-action="edit" data-id="${escapeHtml(item.id)}">編輯　↗</button>
            </div>
          </div>
        </article>`;
    }).join("");
    $("#empty-state").hidden = filtered.length !== 0;
    grid.hidden = filtered.length === 0;
    renderManageList();
  }

  function renderManageList() {
    const list = $("#manage-list");
    $("#manage-count").textContent = `${anime.length} 部`;
    $("#manage-empty").hidden = anime.length !== 0;
    list.innerHTML = anime.map((item) => {
      const image = safeImageUrl(item.image);
      const thumb = image
        ? `<img src="${escapeHtml(image)}" alt="" loading="lazy" onerror="this.remove()">`
        : initialFor(item.title);
      return `
        <div class="manage-row">
          <div class="manage-thumb">${thumb}</div>
          <div>
            <p class="manage-row-title">${escapeHtml(item.title)}</p>
            <span class="manage-row-meta">${escapeHtml(STATUS_LABELS[item.status] || "追番中")}・${Number(item.currentEpisodes) || 0} / ${Number(item.totalEpisodes) || 0} 集</span>
          </div>
          <div class="manage-row-actions">
            <button class="mini-action" type="button" data-action="edit" data-id="${escapeHtml(item.id)}">編輯</button>
            <button class="mini-action delete" type="button" data-action="delete" data-id="${escapeHtml(item.id)}">刪除</button>
          </div>
        </div>`;
    }).join("");
  }

  async function loadSeedCovers() {
    const candidates = anime.filter((item) =>
      SEED_COVER_SEARCH[item.id] && (!item.image || item.image.includes("placehold.co"))
    );
    if (!candidates.length) return;

    const results = await Promise.all(candidates.map(async (item) => {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 12000);
      try {
        const query = encodeURIComponent(SEED_COVER_SEARCH[item.id]);
        const response = await fetch(`https://api.jikan.moe/v4/anime?q=${query}&limit=1`, {
          signal: controller.signal
        });
        if (!response.ok) throw new Error(`Jikan API responded with ${response.status}.`);
        const result = await response.json();
        const image = safeImageUrl(result.data && result.data[0] &&
          result.data[0].images && result.data[0].images.jpg &&
          result.data[0].images.jpg.large_image_url);
        if (!image) throw new Error("Jikan did not return an anime cover image.");
        return { id: item.id, image };
      } catch (error) {
        console.error(`Could not load the cover for ${item.title}.`, error);
        return null;
      } finally {
        window.clearTimeout(timeoutId);
      }
    }));

    const covers = results.filter(Boolean);
    if (!covers.length) {
      showToast("目前無法連線取得動畫封面，請稍後重試或自行填入圖片網址。");
      return;
    }
    anime = anime.map((item) => {
      const cover = covers.find((result) => result.id === item.id);
      return cover ? { ...item, image: cover.image } : item;
    });
    if (saveAnime()) renderDashboard();
  }

  function setPage(page) {
    const dashboard = page === "dashboard";
    $("#dashboard-page").hidden = !dashboard;
    $("#manage-page").hidden = dashboard;
    $("#manage-nav").hidden = !dashboard;
    if (dashboard) renderDashboard();
  }

  function clearForm() {
    form.reset();
    $("#anime-id").value = "";
    $("#anime-status").value = "watching";
    $("#anime-current").value = "0";
    $("#anime-total").value = "12";
    $("#form-title").textContent = "新增動畫";
    $("#save-button").innerHTML = '儲存作品 <span aria-hidden="true">↗</span>';
    $("#cancel-edit").hidden = true;
    setApiMessage("使用 Jikan API 搜尋作品資訊，不需要 API 金鑰。");
  }

  function setApiMessage(message, type = "") {
    const element = $("#api-message");
    element.textContent = message;
    element.className = `api-note${type ? ` is-${type}` : ""}`;
  }

  function editAnime(id) {
    const item = anime.find((entry) => entry.id === id);
    if (!item) return;
    setPage("manage");
    $("#anime-id").value = item.id;
    $("#anime-title").value = item.title;
    $("#anime-release").value = item.release || "";
    $("#anime-status").value = item.status;
    $("#anime-current").value = item.currentEpisodes;
    $("#anime-total").value = item.totalEpisodes;
    $("#anime-rating").value = item.rating ?? "";
    $("#anime-image").value = item.image || "";
    $("#anime-notes").value = item.notes || "";
    $("#form-title").textContent = "編輯動畫";
    $("#save-button").innerHTML = '更新作品 <span aria-hidden="true">↗</span>';
    $("#cancel-edit").hidden = false;
    $("#anime-title").focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function autofillFromJikan() {
    const query = $("#anime-title").value.trim();
    if (!query) {
      setApiMessage("請先輸入作品名稱再搜尋。", "error");
      $("#anime-title").focus();
      return;
    }
    const button = $("#autofill-button");
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);
    button.disabled = true;
    button.textContent = "搜尋中…";
    setApiMessage("正在連線至 Jikan API…");
    try {
      const response = await fetch(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&limit=1`, {
        signal: controller.signal
      });
      if (!response.ok) throw new Error(`Jikan API 回應 ${response.status}`);
      const result = await response.json();
      const item = result.data && result.data[0];
      if (!item) {
        setApiMessage("找不到符合的動畫，請試試英文名稱或其他關鍵字。", "error");
        return;
      }
      const title = item.title_english || item.title || query;
      const season = item.season ? `${item.season}季` : "";
      const year = item.year || (item.aired && item.aired.prop && item.aired.prop.from && item.aired.prop.from.year);
      const broadcast = item.broadcast && item.broadcast.day
        ? `・${item.broadcast.day}${item.broadcast.time ? ` ${item.broadcast.time}` : ""}`
        : "";
      $("#anime-title").value = title;
      if (season || year || broadcast) {
        $("#anime-release").value = [year, season].filter(Boolean).join(" ") + broadcast;
      }
      if (Number.isInteger(item.episodes) && item.episodes > 0) $("#anime-total").value = item.episodes;
      if (item.images && item.images.jpg && item.images.jpg.large_image_url) {
        $("#anime-image").value = item.images.jpg.large_image_url;
      }
      if (item.synopsis) {
        const existing = $("#anime-notes").value.trim();
        $("#anime-notes").value = existing ? `${existing}\n\n動畫簡介：${item.synopsis}` : item.synopsis;
      }
      setApiMessage(`已填入「${title}」的 Jikan 資料，可再自行調整。`, "success");
    } catch (error) {
      console.error("Jikan API lookup failed.", error);
      setApiMessage(error.name === "AbortError"
        ? "搜尋逾時，請稍後重試，或手動填寫資料。"
        : "自動填入失敗，請檢查網路後重試，或手動填寫資料。", "error");
    } finally {
      window.clearTimeout(timeoutId);
      button.disabled = false;
      button.textContent = "自動填入";
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const id = $("#anime-id").value;
    const title = $("#anime-title").value.trim();
    const totalEpisodes = Number($("#anime-total").value);
    const currentEpisodes = Number($("#anime-current").value);
    const ratingInput = $("#anime-rating").value;
    if (!title || !Number.isInteger(totalEpisodes) || totalEpisodes < 1 ||
        !Number.isInteger(currentEpisodes) || currentEpisodes < 0 || currentEpisodes > totalEpisodes) {
      showToast("請確認作品名稱與集數範圍正確。");
      return;
    }
    const existing = anime.find((item) => item.id === id);
    const status = currentEpisodes >= totalEpisodes ? "completed" : $("#anime-status").value;
    const updated = {
      id: id || (window.crypto && crypto.randomUUID ? crypto.randomUUID() : `anime-${Date.now()}`),
      title,
      release: $("#anime-release").value.trim(),
      status,
      currentEpisodes,
      totalEpisodes,
      rating: ratingInput === "" ? null : Number(ratingInput),
      image: $("#anime-image").value.trim(),
      notes: $("#anime-notes").value.trim(),
      seed: existing ? Boolean(existing.seed) : false
    };
    if (existing) anime = anime.map((item) => item.id === id ? updated : item);
    else anime.unshift(updated);
    if (!saveAnime()) return;
    clearForm();
    renderDashboard();
    showToast(existing ? "作品資訊已更新。" : "作品已加入片單。");
  });

  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const { action, id } = target.dataset;
    const item = anime.find((entry) => entry.id === id);
    if (!item) return;
    if (action === "edit") editAnime(id);
    if (action === "delete") {
      if (!window.confirm(`確定要刪除「${item.title}」嗎？`)) return;
      anime = anime.filter((entry) => entry.id !== id);
      if (saveAnime()) {
        renderDashboard();
        showToast("作品已刪除。");
      }
    }
    if (action === "increment" || action === "decrement") {
      const max = Math.max(1, Number(item.totalEpisodes) || 1);
      const delta = action === "increment" ? 1 : -1;
      item.currentEpisodes = Math.min(max, Math.max(0, Number(item.currentEpisodes) + delta));
      if (item.currentEpisodes >= max) item.status = "completed";
      else if (item.status === "completed" && delta < 0) item.status = "watching";
      if (saveAnime()) renderDashboard();
    }
  });

  document.querySelectorAll(".filter-button").forEach((button) => {
    button.addEventListener("click", () => {
      currentFilter = button.dataset.filter;
      document.querySelectorAll(".filter-button").forEach((filter) => filter.classList.toggle("is-active", filter === button));
      renderDashboard();
    });
  });

  $("#manage-nav").addEventListener("click", () => {
    clearForm();
    setPage("manage");
  });
  $("#back-to-board").addEventListener("click", () => setPage("dashboard"));
  $("#empty-add").addEventListener("click", () => {
    clearForm();
    setPage("manage");
  });
  $("#cancel-edit").addEventListener("click", clearForm);
  $("#autofill-button").addEventListener("click", autofillFromJikan);
  document.querySelectorAll("[data-page-link='dashboard']").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      setPage("dashboard");
    });
  });

  renderDashboard();
  loadSeedCovers();
})();
