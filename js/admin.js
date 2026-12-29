/* ==========================================================================
   505 班級網頁 — 後台管理系統控制邏輯 (Admin Console Controller)
   ========================================================================== */

(function () {
  const state = {
    data: null,
    uploadQueue: [],
    currentView: "dashboard"
  };

  const VIEW_TITLES = {
    dashboard: "管理總覽",
    announcements: "最新公告管理",
    contact: "班級聯絡簿管理",
    albums: "相簿與 Google Drive 上傳",
    honors: "榮譽榜與優秀作品管理",
    schedule: "班級課表與重要行事曆",
    teacher: "導師的話與學習連結",
    settings: "網站基本設定與連線"
  };

  function uid(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  }

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function weekdayFromDate(dateStr) {
    const map = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
    const d = new Date(dateStr + "T00:00:00");
    return isNaN(d) ? "" : map[d.getDay()];
  }

  // ---------- Modal Helpers ----------
  function openModal(title, html, onReady, { wide = false } = {}) {
    document.getElementById("adminModalTitle").textContent = title;
    const modalEl = document.getElementById("adminModal");
    const cardEl = modalEl.querySelector(".modal-card");
    if (cardEl) cardEl.classList.toggle("modal-wide", Boolean(wide));
    const body = document.getElementById("adminModalBody");
    body.innerHTML = html;
    modalEl.classList.add("open");
    if (typeof onReady === "function") onReady(body);
  }

  function closeModal() {
    document.getElementById("adminModal").classList.remove("open");
  }

  // ---------- Auth & Shell ----------
  function updateLoginUI() {
    const cloud = ClassAPI.isCloudMode();
    document.getElementById("loginGasUrl").value = ClassAPI.getGasUrl();
    const desc = document.getElementById("loginModeDesc");
    const hint = document.getElementById("loginDemoHint");
    if (cloud) {
      desc.textContent = "☁️ 已連接 Google Apps Script 雲端後端";
      hint.innerHTML = "☁️ 雲端模式已啟用（首次部署 GAS 預設密碼為 <code>505admin</code>，建議登入後立即修改）。";
    } else {
      desc.textContent = "🌿 本機展示模式（所有修改儲存在此瀏覽器）";
      hint.innerHTML = "🌿 目前為<strong>本機展示模式</strong>，預設密碼為 <code>505admin</code>。<br>您可直接登入體驗全部管理功能，或於下方貼上已部署的 Google Apps Script 網址切換為雲端正式模式。";
    }
  }

  async function enterAdminApp() {
    document.getElementById("loginScreen").classList.add("hidden");
    document.getElementById("adminShell").classList.remove("hidden");
    await refreshAllData(false);
    const hashView = (location.hash || "").replace("#", "");
    if (VIEW_TITLES[hashView]) {
      switchView(hashView);
    }
  }

  function showLoginScreen() {
    document.getElementById("adminShell").classList.add("hidden");
    document.getElementById("loginScreen").classList.remove("hidden");
    updateLoginUI();
  }

  function switchView(viewName) {
    if (!VIEW_TITLES[viewName]) return;
    state.currentView = viewName;
    document.querySelectorAll(".admin-view").forEach((el) => el.classList.remove("active"));
    const target = document.getElementById("view-" + viewName);
    if (target) target.classList.add("active");

    document.querySelectorAll(".sidebar-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewName);
    });
    document.getElementById("topbarTitle").textContent = VIEW_TITLES[viewName];
    document.getElementById("adminSidebar").classList.remove("open");
  }

  async function refreshAllData(forceRefresh = false) {
    try {
      const data = await ClassAPI.getAllData({ forceRefresh, includeHiddenAlbums: true });
      state.data = data;
      renderAllViews();
      if (forceRefresh) showToast("已重新同步雲端資料與相簿！", "success");
    } catch (err) {
      showToast("載入資料失敗：" + err.message, "error");
    }
  }

  function renderAllViews() {
    const d = state.data;
    if (!d) return;

    const isCloud = d.mode === "cloud";
    document.getElementById("sidebarModeLabel").textContent = isCloud ? "☁️ 雲端同步模式" : "🌿 本機展示模式";
    const badge = document.getElementById("topbarModeBadge");
    badge.className = isCloud ? "badge badge-green" : "badge badge-honey";
    badge.textContent = isCloud ? "☁️ 雲端正式模式" : "🌿 本機展示模式";

    renderDashboard();
    renderAnnouncements();
    renderContactBooks();
    renderAlbumsSection();
    renderHonorsAndWorks();
    renderScheduleSection();
    renderTeacherAndLinks();
    renderSettingsForm();
  }

  // ---------- 1. Dashboard ----------
  function renderDashboard() {
    const d = state.data;
    document.getElementById("dashStatAnn").textContent = (d.announcements || []).length;
    document.getElementById("dashStatCb").textContent = (d.contactBooks || []).length;
    document.getElementById("dashStatAlbums").textContent = (d.albums || []).length;
    document.getElementById("dashStatHonors").textContent = (d.honors || []).length + (d.works || []).length;

    const rootId = ClassAPI.extractDriveId(d.settings.driveFolderId || CLASS_CONFIG.DEFAULT_DRIVE_FOLDER_ID);
    const rootUrl = `https://drive.google.com/drive/folders/${rootId}`;
    const infoEl = document.getElementById("dashConnectionInfo");

    if (d.mode === "cloud") {
      infoEl.innerHTML = `
        <div>✅ <strong>目前狀態：</strong>已成功連動 Google Apps Script 與 Google 試算表。</div>
        <div>📁 <strong>主相簿 Google Drive 資料夾：</strong><a href="${escapeHtml(rootUrl)}" target="_blank" style="color:var(--primary-dark); text-decoration:underline;">${escapeHtml(rootId)} ↗</a></div>
        ${d.driveError ? `<div style="color:var(--coral); margin-top:6px;">⚠️ Drive 同步提示：${escapeHtml(d.driveError)}</div>` : ""}
      `;
    } else {
      infoEl.innerHTML = `
        <div>🌿 <strong>目前狀態：</strong>本機展示模式（所有編輯即時儲存在此電腦的瀏覽器，方便您先設計與試用）。</div>
        <div>📁 <strong>已預設您的 Google Drive 相簿 ID：</strong><a href="${escapeHtml(rootUrl)}" target="_blank" style="color:var(--primary-dark); text-decoration:underline;">${escapeHtml(rootId)} ↗</a></div>
        <div style="margin-top:6px;">👉 依照 <code>部署與設定教學.md</code> 完成 Google Apps Script 部署並貼上網址後，即可自動同步您雲端硬碟的所有相簿並讓全班家長使用！</div>
      `;
    }
  }

  // ---------- 2. Announcements CRUD ----------
  function renderAnnouncements() {
    const list = (state.data.announcements || []).slice().sort((a, b) => {
      if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
      return String(b.date || "").localeCompare(String(a.date || ""));
    });
    const el = document.getElementById("adminAnnList");
    if (!list.length) {
      el.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📢</div><p>目前還沒有公告，點擊右上角「新增公告」開始建立。</p></div>`;
      return;
    }

    el.innerHTML = list
      .map(
        (item) => `
          <div class="admin-row">
            <div class="admin-row-info">
              <div class="admin-row-title">
                ${item.pinned ? `<span class="badge badge-honey">📌 置頂</span>` : ""}
                <span class="badge badge-green">${escapeHtml(item.category || "公告")}</span>
                <span>${escapeHtml(item.title)}</span>
              </div>
              <div class="admin-row-sub">📅 ${escapeHtml(item.date)} · ${escapeHtml((item.content || "").slice(0, 72))}${(item.content || "").length > 72 ? "..." : ""}</div>
            </div>
            <div class="admin-row-actions">
              <button type="button" class="btn btn-outline btn-sm" data-pin="${escapeHtml(item.id)}">${item.pinned ? "取消置頂" : "置頂"}</button>
              <button type="button" class="btn btn-soft btn-sm" data-edit="${escapeHtml(item.id)}">編輯</button>
              <button type="button" class="btn btn-danger btn-sm" data-del="${escapeHtml(item.id)}">刪除</button>
            </div>
          </div>
        `
      )
      .join("");

    el.querySelectorAll("[data-pin]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const items = state.data.announcements.map((a) =>
          a.id === btn.dataset.pin ? Object.assign({}, a, { pinned: !a.pinned }) : a
        );
        await saveAndReload("announcements", items, "已更新置頂狀態");
      });
    });

    el.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = state.data.announcements.find((a) => a.id === btn.dataset.edit);
        if (found) openAnnouncementForm(found);
      });
    });

    el.querySelectorAll("[data-del]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("確定要刪除這則公告嗎？")) return;
        const items = state.data.announcements.filter((a) => a.id !== btn.dataset.del);
        await saveAndReload("announcements", items, "已刪除公告");
      });
    });
  }

  function openAnnouncementForm(existing = null) {
    const isEdit = Boolean(existing);
    openModal(
      isEdit ? "編輯公告" : "新增班級公告",
      `
        <form id="annForm">
          <div class="form-group">
            <label class="form-label">公告標題</label>
            <input name="title" class="form-control" value="${escapeHtml(existing ? existing.title : "")}" required>
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">分類標籤</label>
              <select name="category" class="form-control">
                ${["重要提醒", "活動通知", "校務公告", "表單繳交"]
                  .map((c) => `<option value="${c}" ${existing && existing.category === c ? "selected" : ""}>${c}</option>`)
                  .join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">發布日期</label>
              <input name="date" type="date" class="form-control" value="${escapeHtml(existing ? existing.date : todayIso())}" required>
            </div>
          </div>
          <div class="form-group">
            <label class="switch-wrap">
              <input name="pinned" type="checkbox" ${existing && existing.pinned ? "checked" : ""}>
              <span>📌 設為置頂公告（優先顯示在最上方）</span>
            </label>
          </div>
          <div class="form-group">
            <label class="form-label">公告詳細內容</label>
            <textarea name="content" class="form-control" style="min-height:140px;" required>${escapeHtml(existing ? existing.content : "")}</textarea>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:10px;">
            <button type="button" class="btn btn-outline" id="modalCancelBtn">取消</button>
            <button type="submit" class="btn btn-primary">💾 儲存公告</button>
          </div>
        </form>
      `,
      (body) => {
        body.querySelector("#modalCancelBtn").addEventListener("click", closeModal);
        body.querySelector("#annForm").addEventListener("submit", async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const record = {
            id: existing ? existing.id : uid("ann"),
            title: fd.get("title").trim(),
            category: fd.get("category"),
            date: fd.get("date"),
            pinned: fd.get("pinned") === "on",
            content: fd.get("content").trim()
          };
          const list = isEdit
            ? state.data.announcements.map((a) => (a.id === existing.id ? record : a))
            : [record, ...(state.data.announcements || [])];
          await saveAndReload("announcements", list, isEdit ? "已更新公告" : "已發布新公告");
          closeModal();
        });
      }
    );
  }

  // ---------- 3. Contact Books CRUD ----------
  function renderContactBooks() {
    const list = (state.data.contactBooks || []).slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    const el = document.getElementById("adminContactList");
    if (!list.length) {
      el.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📒</div><p>尚未建立聯絡簿，點擊右上角新增今日作業。</p></div>`;
      return;
    }

    el.innerHTML = list
      .map(
        (cb) => `
          <div class="admin-row">
            <div class="admin-row-info">
              <div class="admin-row-title">
                <span class="badge badge-green">📅 ${escapeHtml(cb.date)} ${escapeHtml(cb.weekday || "")}</span>
                <span>共 ${(cb.homework || []).length} 項作業</span>
              </div>
              <div class="admin-row-sub">${escapeHtml((cb.homework || []).slice(0, 3).join(" ／ "))}</div>
            </div>
            <div class="admin-row-actions">
              <button type="button" class="btn btn-soft btn-sm" data-edit="${escapeHtml(cb.id)}">編輯</button>
              <button type="button" class="btn btn-danger btn-sm" data-del="${escapeHtml(cb.id)}">刪除</button>
            </div>
          </div>
        `
      )
      .join("");

    el.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = state.data.contactBooks.find((c) => c.id === btn.dataset.edit);
        if (found) openContactForm(found, false);
      });
    });

    el.querySelectorAll("[data-del]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("確定要刪除這篇聯絡簿嗎？")) return;
        const items = state.data.contactBooks.filter((c) => c.id !== btn.dataset.del);
        await saveAndReload("contactBooks", items, "已刪除聯絡簿");
      });
    });
  }

  function openContactForm(existing = null, isClone = false) {
    const isEdit = Boolean(existing) && !isClone;
    const defaultDate = isEdit ? existing.date : todayIso();
    const hwText = existing && Array.isArray(existing.homework) ? existing.homework.join("\n") : "";

    openModal(
      isEdit ? "編輯聯絡簿" : isClone ? "複製為新聯絡簿" : "新增每日聯絡簿",
      `
        <form id="cbForm">
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">日期</label>
              <input name="date" type="date" class="form-control" value="${escapeHtml(defaultDate)}" required>
            </div>
            <div class="form-group">
              <label class="form-label">星期（自動帶入）</label>
              <input name="weekday" class="form-control" value="${escapeHtml(isEdit ? existing.weekday : weekdayFromDate(defaultDate))}">
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">回家作業清單（每一行一項作業）</label>
            <textarea name="homework" class="form-control" style="min-height:130px;" placeholder="國語習作第 12 課&#10;數學習作 P.80&#10;閱讀課外書 20 分鐘">${escapeHtml(hwText)}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label">🎒 明日攜帶物品</label>
            <input name="bringItems" class="form-control" value="${escapeHtml(existing ? existing.bringItems || "" : "")}" placeholder="例如：美勞用具、直笛、跳繩">
          </div>
          <div class="form-group">
            <label class="form-label">💬 導師小叮嚀</label>
            <textarea name="teacherNote" class="form-control" style="min-height:80px;">${escapeHtml(existing ? existing.teacherNote || "" : "")}</textarea>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:10px;">
            <button type="button" class="btn btn-outline" id="modalCancelBtn">取消</button>
            <button type="submit" class="btn btn-primary">💾 儲存聯絡簿</button>
          </div>
        </form>
      `,
      (body) => {
        const dateInput = body.querySelector('input[name="date"]');
        const weekInput = body.querySelector('input[name="weekday"]');
        dateInput.addEventListener("change", () => {
          weekInput.value = weekdayFromDate(dateInput.value);
        });
        body.querySelector("#modalCancelBtn").addEventListener("click", closeModal);
        body.querySelector("#cbForm").addEventListener("submit", async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const hwLines = String(fd.get("homework") || "")
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter(Boolean);
          const record = {
            id: isEdit ? existing.id : uid("cb"),
            date: fd.get("date"),
            weekday: fd.get("weekday").trim() || weekdayFromDate(fd.get("date")),
            homework: hwLines,
            bringItems: fd.get("bringItems").trim(),
            teacherNote: fd.get("teacherNote").trim()
          };
          const list = isEdit
            ? state.data.contactBooks.map((c) => (c.id === existing.id ? record : c))
            : [record, ...(state.data.contactBooks || [])];
          await saveAndReload("contactBooks", list, isEdit ? "已更新聯絡簿" : "已發布今日聯絡簿");
          closeModal();
        });
      }
    );
  }

  // ---------- 4. Albums & Google Drive Upload ----------
  function renderAlbumsSection() {
    const d = state.data;
    const albums = d.albums || [];

    // Root & Extra Drive Folder inputs
    document.getElementById("albumRootFolderInput").value = d.settings.driveFolderId || CLASS_CONFIG.DEFAULT_DRIVE_FOLDER_ID;
    document.getElementById("albumExtraFoldersInput").value = d.settings.extraDriveFolderIds || "";

    // Upload target album dropdown
    const select = document.getElementById("uploadTargetAlbum");
    if (albums.length) {
      select.innerHTML = albums
        .map((a) => `<option value="${escapeHtml(a.folderId)}">📁 ${escapeHtml(a.displayTitle)}（${a.photoCount} 張）</option>`)
        .join("");
    } else {
      const rootId = ClassAPI.extractDriveId(d.settings.driveFolderId || CLASS_CONFIG.DEFAULT_DRIVE_FOLDER_ID);
      select.innerHTML = `<option value="${escapeHtml(rootId)}">📁 主相簿根資料夾</option>`;
    }

    // Album metadata editor cards
    const grid = document.getElementById("adminAlbumGrid");
    if (!albums.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-state-icon">📷</div><p>尚未偵測到相簿資料夾，請先建立新相簿資料夾或在 Google Drive 放入照片。</p></div>`;
      return;
    }

    grid.innerHTML = albums
      .map(
        (alb, idx) => {
          const hasCustom = Boolean((alb.customCoverUrl || "").trim());
          return `
          <div class="album-admin-card ${alb.hidden ? "hidden-album" : ""}" data-folder="${escapeHtml(alb.folderId)}">
            <div class="album-admin-cover trigger-cover-picker" title="點擊更換此相簿封面照片">
              ${
                alb.coverUrl
                  ? `<img src="${escapeHtml(alb.coverUrl)}" alt="${escapeHtml(alb.displayTitle)}" referrerpolicy="no-referrer">`
                  : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:2rem;color:var(--ink-muted);">📷</div>`
              }
              <span class="album-cover-status-tag ${hasCustom ? "custom" : ""}">${hasCustom ? "⭐ 已自訂封面" : "自動封面"}</span>
              <div class="album-cover-hover-overlay">
                <span class="album-cover-hover-pill">🖼️ 點擊選擇封面照片</span>
              </div>
              <span class="album-count-badge">🖼️ ${alb.photoCount} 張</span>
            </div>
            <div class="album-admin-body">
              <div style="font-size:0.78rem; color:var(--ink-muted);">原資料夾：${escapeHtml(alb.folderName)}</div>
              <div class="form-group" style="margin-bottom:4px;">
                <label class="form-label" style="font-size:0.8rem;">前台顯示名稱</label>
                <input type="text" class="form-control meta-title" value="${escapeHtml(alb.displayTitle)}">
              </div>
              <div class="form-group" style="margin-bottom:4px;">
                <label class="form-label" style="font-size:0.8rem;">相簿簡介</label>
                <input type="text" class="form-control meta-desc" value="${escapeHtml(alb.description)}" placeholder="輸入一句活動介紹...">
              </div>
              <div class="form-row-2" style="gap:8px;">
                <div class="form-group" style="margin-bottom:4px;">
                  <label class="form-label" style="font-size:0.8rem;">排序（數字小在前）</label>
                  <input type="number" class="form-control meta-order" value="${Number.isFinite(alb.sortOrder) ? alb.sortOrder : idx + 1}">
                </div>
                <div class="form-group" style="margin-bottom:4px; justify-content:flex-end;">
                  <label class="switch-wrap" style="margin-top:18px;">
                    <input type="checkbox" class="meta-hidden" ${alb.hidden ? "checked" : ""}>
                    <span>🙈 隱藏此相簿</span>
                  </label>
                </div>
              </div>
              <input type="hidden" class="meta-cover" value="${escapeHtml(alb.customCoverUrl || "")}">
              <div style="display:flex; gap:8px; margin-top:4px;">
                <button type="button" class="btn btn-primary btn-sm pick-cover-btn" style="flex:1;">🖼️ 選擇封面照片</button>
                <a href="${escapeHtml(alb.driveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-soft btn-sm">Drive ↗</a>
              </div>
            </div>
          </div>
        `;
        }
      )
      .join("");

    grid.querySelectorAll(".meta-hidden").forEach((chk) => {
      chk.addEventListener("change", () => {
        chk.closest(".album-admin-card").classList.toggle("hidden-album", chk.checked);
      });
    });

    grid.querySelectorAll(".pick-cover-btn, .trigger-cover-picker").forEach((el) => {
      el.addEventListener("click", () => {
        const card = el.closest(".album-admin-card");
        const folderId = card.dataset.folder;
        const alb = albums.find((a) => a.folderId === folderId);
        if (!alb) return;
        openCoverPicker(alb);
      });
    });

    // 若從前台點擊「更換相簿封面」帶入指定相簿，自動開啟該相簿的封面選擇器
    const pendingCoverFolder = sessionStorage.getItem("class505_pick_cover_folder");
    if (pendingCoverFolder) {
      sessionStorage.removeItem("class505_pick_cover_folder");
      const targetAlb = albums.find((a) => String(a.folderId) === pendingCoverFolder);
      if (targetAlb) {
        switchView("albums");
        setTimeout(() => openCoverPicker(targetAlb), 80);
      }
    }
  }

  function openCoverPicker(album) {
    const photos = album.photos || [];
    const defaultFirstUrl = photos.length > 0 ? photos[0].thumbnailUrl : "";
    let selectedUrl = (album.customCoverUrl || "").trim();

    function getPreviewSrc(url) {
      const clean = (url || "").trim();
      if (clean) return ClassAPI.normalizeImageUrl(clean, 1000);
      return defaultFirstUrl || album.coverUrl || "";
    }

    openModal(
      `🖼️ 選擇「${album.displayTitle}」的封面照片`,
      `
        <div class="cover-preview-banner">
          <div class="cover-preview-box">
            <img id="coverLivePreviewImg" src="${escapeHtml(getPreviewSrc(selectedUrl))}" alt="封面即時預覽" referrerpolicy="no-referrer">
          </div>
          <div style="flex:1; min-width:210px;">
            <div style="font-weight:700; font-size:0.98rem; margin-bottom:4px;">目前封面預覽</div>
            <div id="coverLiveStatusText" style="font-size:0.84rem; color:var(--ink-secondary); margin-bottom:10px;">
              ${selectedUrl ? "⭐ 已指定自訂封面照片" : "目前使用預設封面（相簿第 1 張照片）"}
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" id="coverResetDefaultBtn" class="btn btn-outline btn-sm">↺ 恢復預設第 1 張</button>
              <button type="button" id="coverUploadLocalBtn" class="btn btn-soft btn-sm">📤 從電腦上傳封面圖</button>
              <input id="coverUploadLocalInput" type="file" accept="image/*" style="display:none;">
            </div>
          </div>
        </div>

        <div class="form-group">
          <div class="cover-picker-toolbar">
            <label class="form-label" style="margin:0;">直接點選相簿內照片作為封面（共 ${photos.length} 張，雙擊照片可直接儲存）</label>
            ${
              photos.length > 12
                ? `<input id="coverSearchInput" type="search" class="form-control" style="width:220px; padding:6px 12px; font-size:0.84rem;" placeholder="🔍 搜尋編號（如 #15）或檔名">`
                : ""
            }
          </div>
          ${
            photos.length
              ? `<div id="coverPickerGrid" class="cover-picker-grid">
                  ${photos
                    .map((p, idx) => {
                      const label = `#${idx + 1} · ${(p.name || "").replace(/\.[^/.]+$/, "")}`;
                      const isSel = selectedUrl ? selectedUrl === p.thumbnailUrl : idx === 0;
                      const fallback = ClassAPI.getFallbackImageUrl(p);
                      return `
                        <div class="cover-option ${isSel ? "selected" : ""}" data-url="${escapeHtml(p.thumbnailUrl)}" data-label="${escapeHtml(label.toLowerCase())}" title="${escapeHtml(label)}">
                          <img src="${escapeHtml(p.thumbnailUrl)}" alt="${escapeHtml(label)}" loading="lazy" referrerpolicy="no-referrer"
                               onerror="if(!this.dataset.fb && '${escapeHtml(fallback)}'){this.dataset.fb='1';this.src='${escapeHtml(fallback)}';}">
                          <span class="cover-option-check">✓ 封面</span>
                          <div class="cover-option-label">${escapeHtml(label)}</div>
                        </div>
                      `;
                    })
                    .join("")}
                </div>`
              : `<div class="empty-state" style="padding:24px;"><p>此相簿尚未載入照片清單，您可使用上方「📤 從電腦上傳封面圖」或於下方貼上 Google Drive 單張照片連結。</p></div>`
          }
        </div>

        <details style="margin-bottom:16px; font-size:0.86rem;">
          <summary style="cursor:pointer; font-weight:600; color:var(--ink-secondary);">🔗 進階：貼上 Google Drive 單張照片分享連結或外部圖片網址</summary>
          <div style="margin-top:8px;">
            <input id="customCoverInput" type="text" class="form-control" value="${escapeHtml(selectedUrl)}" placeholder="貼上 https://drive.google.com/file/d/.../view 或圖片網址">
          </div>
        </details>

        <div style="display:flex; justify-content:flex-end; gap:10px;">
          <button type="button" id="coverCancelBtn" class="btn btn-outline">取消</button>
          <button type="button" id="coverConfirmBtn" class="btn btn-primary">💾 立即儲存為相簿封面</button>
        </div>
      `,
      (body) => {
        const previewImg = body.querySelector("#coverLivePreviewImg");
        const statusText = body.querySelector("#coverLiveStatusText");
        const input = body.querySelector("#customCoverInput");
        const options = body.querySelectorAll(".cover-option");

        function updateSelection(newUrl, statusLabel) {
          selectedUrl = (newUrl || "").trim();
          input.value = selectedUrl;
          const normalized = getPreviewSrc(selectedUrl);
          if (normalized) previewImg.src = normalized;
          statusText.textContent = statusLabel || (selectedUrl ? "⭐ 已選取新封面（點擊右下角立即儲存）" : "已恢復預設封面（相簿第 1 張照片）");
          options.forEach((opt, idx) => {
            const match = selectedUrl ? opt.dataset.url === selectedUrl : idx === 0;
            opt.classList.toggle("selected", match);
          });
        }

        async function saveCoverNow() {
          const btn = body.querySelector("#coverConfirmBtn");
          btn.disabled = true;
          btn.textContent = "儲存中...";
          try {
            // 先一併保留畫面上未儲存的標題/簡介/排序修改，再更新該相簿封面
            const cards = document.querySelectorAll("#adminAlbumGrid .album-admin-card");
            if (cards.length) {
              const metaList = Array.from(cards).map((card, idx) => ({
                folderId: card.dataset.folder,
                customTitle: card.querySelector(".meta-title").value.trim(),
                description: card.querySelector(".meta-desc").value.trim(),
                sortOrder: Number(card.querySelector(".meta-order").value) || idx + 1,
                hidden: card.querySelector(".meta-hidden").checked,
                coverUrl:
                  card.dataset.folder === album.folderId
                    ? (selectedUrl ? ClassAPI.normalizeImageUrl(selectedUrl, 1000) : "")
                    : card.querySelector(".meta-cover").value.trim()
              }));
              await ClassAPI.saveCollection("albumMeta", metaList);
            } else {
              await ClassAPI.updateAlbumCover(album.folderId, selectedUrl, state.data);
            }
            closeModal();
            showToast(`已成功更新「${album.displayTitle}」的封面照片！`, "success");
            await refreshAllData(false);
          } catch (err) {
            showToast("儲存封面失敗：" + err.message, "error");
            btn.disabled = false;
            btn.textContent = "💾 立即儲存為相簿封面";
          }
        }

        options.forEach((opt) => {
          opt.addEventListener("click", () => {
            updateSelection(opt.dataset.url, `⭐ 已選取：${opt.title}`);
          });
          opt.addEventListener("dblclick", () => {
            updateSelection(opt.dataset.url, `⭐ 已選取：${opt.title}`);
            saveCoverNow();
          });
        });

        const searchIn = body.querySelector("#coverSearchInput");
        if (searchIn) {
          searchIn.addEventListener("input", () => {
            const q = searchIn.value.trim().toLowerCase();
            options.forEach((opt) => {
              opt.style.display = !q || (opt.dataset.label || "").includes(q) ? "" : "none";
            });
          });
        }

        body.querySelector("#coverResetDefaultBtn").addEventListener("click", () => {
          updateSelection("", "已切換為預設封面（相簿第 1 張照片）");
        });

        input.addEventListener("input", () => {
          updateSelection(input.value, input.value.trim() ? "🔗 使用自訂圖片連結作為封面" : "");
        });

        const localBtn = body.querySelector("#coverUploadLocalBtn");
        const localIn = body.querySelector("#coverUploadLocalInput");
        localBtn.addEventListener("click", () => localIn.click());
        localIn.addEventListener("change", async () => {
          const f = localIn.files && localIn.files[0];
          if (!f) return;
          try {
            showToast("正在最佳化封面圖片...", "info");
            const comp = await ClassAPI.compressImageFile(f, 1000, 0.85);
            if (ClassAPI.isCloudMode()) {
              const res = await ClassAPI.uploadPhotoToDrive({
                folderId: album.folderId,
                fileName: `封面_${comp.fileName}`,
                mimeType: comp.mimeType,
                base64Data: comp.base64Data,
                dataUrl: comp.dataUrl
              });
              updateSelection((res.photo && res.photo.thumbnailUrl) || comp.dataUrl, "📤 已上傳新封面照片");
            } else {
              updateSelection(comp.dataUrl, "📤 已載入自訂封面照片");
            }
          } catch (err) {
            showToast("處理封面圖片失敗：" + err.message, "error");
          } finally {
            localIn.value = "";
          }
        });

        body.querySelector("#coverCancelBtn").addEventListener("click", closeModal);
        body.querySelector("#coverConfirmBtn").addEventListener("click", saveCoverNow);
      },
      { wide: true }
    );
  }

  function renderUploadQueue() {
    const grid = document.getElementById("uploadPreviewGrid");
    const startBtn = document.getElementById("startUploadBtn");
    startBtn.disabled = state.uploadQueue.length === 0;
    startBtn.textContent = state.uploadQueue.length
      ? `☁️ 開始上傳 ${state.uploadQueue.length} 張照片至 Google Drive`
      : "☁️ 開始上傳至 Google Drive";

    grid.innerHTML = state.uploadQueue
      .map(
        (item, idx) => `
          <div class="upload-thumb">
            <img src="${item.previewUrl}" alt="${escapeHtml(item.file.name)}">
            <button type="button" class="upload-thumb-remove" data-rm="${idx}" title="移除">✕</button>
          </div>
        `
      )
      .join("");

    grid.querySelectorAll("[data-rm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.rm);
        URL.revokeObjectURL(state.uploadQueue[idx].previewUrl);
        state.uploadQueue.splice(idx, 1);
        renderUploadQueue();
      });
    });
  }

  function addFilesToQueue(fileList) {
    Array.from(fileList || []).forEach((file) => {
      if (!file.type.startsWith("image/")) return;
      state.uploadQueue.push({
        file,
        previewUrl: URL.createObjectURL(file)
      });
    });
    renderUploadQueue();
  }

  async function handleStartUpload() {
    if (!state.uploadQueue.length) return;
    const folderId = document.getElementById("uploadTargetAlbum").value;
    const maxDim = Number(document.getElementById("uploadQuality").value) || 1600;
    const btn = document.getElementById("startUploadBtn");
    const wrap = document.getElementById("uploadProgressWrap");
    const text = document.getElementById("uploadProgressText");
    const fill = document.getElementById("uploadProgressFill");

    btn.disabled = true;
    wrap.style.display = "block";
    let successCount = 0;
    const total = state.uploadQueue.length;

    for (let i = 0; i < total; i++) {
      const item = state.uploadQueue[i];
      text.textContent = `正在處理並上傳 (${i + 1} / ${total})：${item.file.name}`;
      fill.style.width = `${Math.round((i / total) * 100)}%`;
      try {
        const compressed = await ClassAPI.compressImageFile(item.file, maxDim, 0.84);
        await ClassAPI.uploadPhotoToDrive({
          folderId,
          fileName: compressed.fileName,
          mimeType: compressed.mimeType,
          base64Data: compressed.base64Data,
          dataUrl: compressed.dataUrl
        });
        successCount++;
      } catch (err) {
        showToast(`上傳 ${item.file.name} 失敗：${err.message}`, "error");
      }
    }

    fill.style.width = "100%";
    text.textContent = `上傳完成！成功 ${successCount} / ${total} 張照片。`;
    state.uploadQueue.forEach((q) => URL.revokeObjectURL(q.previewUrl));
    state.uploadQueue = [];
    renderUploadQueue();
    showToast(`成功上傳 ${successCount} 張照片！`, "success");
    await refreshAllData(true);
    setTimeout(() => {
      wrap.style.display = "none";
      fill.style.width = "0%";
    }, 2200);
  }

  // ---------- 5. Honors & Student Works CRUD ----------
  function renderHonorsAndWorks() {
    const honors = (state.data.honors || []).slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    const hEl = document.getElementById("adminHonorList");
    hEl.innerHTML = honors.length
      ? honors
          .map(
            (h) => `
              <div class="admin-row">
                <div class="admin-row-info">
                  <div class="admin-row-title">
                    <span>${escapeHtml(h.medal || "🏆")}</span>
                    <span>${escapeHtml(h.student)}</span>
                    <span class="badge badge-honey">${escapeHtml(h.category || "榮譽")}</span>
                  </div>
                  <div class="admin-row-sub">${escapeHtml(h.award)} · 📅 ${escapeHtml(h.date || "")}</div>
                </div>
                <div class="admin-row-actions">
                  <button type="button" class="btn btn-soft btn-sm" data-edit-h="${escapeHtml(h.id)}">編輯</button>
                  <button type="button" class="btn btn-danger btn-sm" data-del-h="${escapeHtml(h.id)}">刪除</button>
                </div>
              </div>
            `
          )
          .join("")
      : `<div class="empty-state"><p>目前還沒有榮譽榜紀錄</p></div>`;

    hEl.querySelectorAll("[data-edit-h]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = state.data.honors.find((x) => x.id === btn.dataset.editH);
        if (found) openHonorForm(found);
      });
    });
    hEl.querySelectorAll("[data-del-h]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("確定刪除此筆榮譽紀錄？")) return;
        await saveAndReload("honors", state.data.honors.filter((x) => x.id !== btn.dataset.delH), "已刪除榮譽紀錄");
      });
    });

    const works = state.data.works || [];
    const wEl = document.getElementById("adminWorkList");
    wEl.innerHTML = works.length
      ? works
          .map(
            (w) => `
              <div class="admin-row">
                <div style="display:flex; align-items:center; gap:12px; flex:1; min-width:220px;">
                  <img src="${escapeHtml(ClassAPI.normalizeImageUrl(w.imageUrl, 300))}" alt="" referrerpolicy="no-referrer" style="width:64px; height:48px; object-fit:cover; border-radius:8px; border:1px solid var(--border);">
                  <div>
                    <div class="admin-row-title">
                      <span class="badge badge-sky">${escapeHtml(w.subject || "作品")}</span>
                      <span>${escapeHtml(w.title)}</span>
                    </div>
                    <div class="admin-row-sub">作者：${escapeHtml(w.student)} · ${escapeHtml(w.comment || "")}</div>
                  </div>
                </div>
                <div class="admin-row-actions">
                  <button type="button" class="btn btn-soft btn-sm" data-edit-w="${escapeHtml(w.id)}">編輯</button>
                  <button type="button" class="btn btn-danger btn-sm" data-del-w="${escapeHtml(w.id)}">刪除</button>
                </div>
              </div>
            `
          )
          .join("")
      : `<div class="empty-state"><p>目前還沒有優秀作品展示</p></div>`;

    wEl.querySelectorAll("[data-edit-w]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = state.data.works.find((x) => x.id === btn.dataset.editW);
        if (found) openWorkForm(found);
      });
    });
    wEl.querySelectorAll("[data-del-w]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("確定刪除此件作品展示？")) return;
        await saveAndReload("works", state.data.works.filter((x) => x.id !== btn.dataset.delW), "已刪除作品");
      });
    });
  }

  function openHonorForm(existing = null) {
    const isEdit = Boolean(existing);
    openModal(
      isEdit ? "編輯榮譽紀錄" : "新增榮譽榜紀錄",
      `
        <form id="honorForm">
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">學生姓名（或全體同學）</label>
              <input name="student" class="form-control" value="${escapeHtml(existing ? existing.student : "")}" required>
            </div>
            <div class="form-group">
              <label class="form-label">表揚類別</label>
              <select name="category" class="form-control">
                ${["團隊榮譽", "競賽得獎", "學習楷模", "友善天使", "藝術之星", "運動健將"]
                  .map((c) => `<option value="${c}" ${existing && existing.category === c ? "selected" : ""}>${c}</option>`)
                  .join("")}
              </select>
            </div>
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">獎章圖示 (Emoji)</label>
              <input name="medal" class="form-control" value="${escapeHtml(existing ? existing.medal : "🏆")}">
            </div>
            <div class="form-group">
              <label class="form-label">獲獎日期</label>
              <input name="date" type="date" class="form-control" value="${escapeHtml(existing ? existing.date : todayIso())}" required>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">獲獎事蹟說明</label>
            <input name="award" class="form-control" value="${escapeHtml(existing ? existing.award : "")}" required>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button type="button" class="btn btn-outline" id="modalCancelBtn">取消</button>
            <button type="submit" class="btn btn-primary">💾 儲存</button>
          </div>
        </form>
      `,
      (body) => {
        body.querySelector("#modalCancelBtn").addEventListener("click", closeModal);
        body.querySelector("#honorForm").addEventListener("submit", async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const rec = {
            id: isEdit ? existing.id : uid("hon"),
            student: fd.get("student").trim(),
            category: fd.get("category"),
            medal: fd.get("medal").trim() || "🏆",
            date: fd.get("date"),
            award: fd.get("award").trim()
          };
          const list = isEdit
            ? state.data.honors.map((x) => (x.id === existing.id ? rec : x))
            : [rec, ...(state.data.honors || [])];
          await saveAndReload("honors", list, "已儲存榮譽紀錄");
          closeModal();
        });
      }
    );
  }

  function openWorkForm(existing = null) {
    const isEdit = Boolean(existing);
    openModal(
      isEdit ? "編輯學生作品" : "新增優秀作品展示",
      `
        <form id="workForm">
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">作品名稱</label>
              <input name="title" class="form-control" value="${escapeHtml(existing ? existing.title : "")}" required>
            </div>
            <div class="form-group">
              <label class="form-label">作者姓名</label>
              <input name="student" class="form-control" value="${escapeHtml(existing ? existing.student : "")}" required>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">領域／類別</label>
            <input name="subject" class="form-control" value="${escapeHtml(existing ? existing.subject : "美勞作品")}" placeholder="例如：美勞水彩、創意作文、自然探究">
          </div>
          <div class="form-group">
            <label class="form-label">作品圖片網址（可直接貼 Google Drive 圖片連結，或從電腦上傳）</label>
            <div style="display:flex; gap:8px;">
              <input id="workImageUrlInput" name="imageUrl" class="form-control" value="${escapeHtml(existing ? existing.imageUrl : "")}" required>
              <button type="button" id="workUploadPhotoBtn" class="btn btn-soft btn-sm">📤 上傳圖</button>
              <input id="workUploadFileInput" type="file" accept="image/*" style="display:none;">
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">導師評語</label>
            <textarea name="comment" class="form-control" style="min-height:80px;">${escapeHtml(existing ? existing.comment : "")}</textarea>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button type="button" class="btn btn-outline" id="modalCancelBtn">取消</button>
            <button type="submit" class="btn btn-primary">💾 儲存作品</button>
          </div>
        </form>
      `,
      (body) => {
        body.querySelector("#modalCancelBtn").addEventListener("click", closeModal);
        const fileIn = body.querySelector("#workUploadFileInput");
        const urlIn = body.querySelector("#workImageUrlInput");
        body.querySelector("#workUploadPhotoBtn").addEventListener("click", () => fileIn.click());
        fileIn.addEventListener("change", async () => {
          const f = fileIn.files && fileIn.files[0];
          if (!f) return;
          try {
            showToast("正在處理並上傳作品圖片...", "info");
            const comp = await ClassAPI.compressImageFile(f, 1200, 0.84);
            const rootId = ClassAPI.extractDriveId(state.data.settings.driveFolderId || CLASS_CONFIG.DEFAULT_DRIVE_FOLDER_ID);
            const targetFolder = (state.data.albums[0] && state.data.albums[0].folderId) || rootId;
            const res = await ClassAPI.uploadPhotoToDrive({
              folderId: targetFolder,
              fileName: `作品_${comp.fileName}`,
              mimeType: comp.mimeType,
              base64Data: comp.base64Data,
              dataUrl: comp.dataUrl
            });
            urlIn.value = (res.photo && res.photo.thumbnailUrl) || comp.dataUrl;
            showToast("作品圖片已上傳並帶入網址！", "success");
          } catch (err) {
            showToast("圖片上傳失敗：" + err.message, "error");
          }
        });

        body.querySelector("#workForm").addEventListener("submit", async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const rec = {
            id: isEdit ? existing.id : uid("wrk"),
            title: fd.get("title").trim(),
            student: fd.get("student").trim(),
            subject: fd.get("subject").trim(),
            imageUrl: fd.get("imageUrl").trim(),
            comment: fd.get("comment").trim()
          };
          const list = isEdit
            ? state.data.works.map((x) => (x.id === existing.id ? rec : x))
            : [rec, ...(state.data.works || [])];
          await saveAndReload("works", list, "已儲存學生作品");
          closeModal();
        });
      }
    );
  }

  // ---------- 6. Timetable & Calendar ----------
  function renderScheduleSection() {
    const rows = state.data.timetable || [];
    const table = document.getElementById("adminTimetableEditor");
    table.innerHTML = `
      <thead>
        <tr>
          <th style="width:90px;">節次</th>
          <th style="width:115px;">時間</th>
          <th>星期一</th>
          <th>星期二</th>
          <th>星期三</th>
          <th>星期四</th>
          <th>星期五</th>
          <th style="width:48px;">刪</th>
        </tr>
      </thead>
      <tbody>
        ${rows
          .map(
            (r, idx) => `
              <tr data-row="${idx}">
                <td><input data-field="period" value="${escapeHtml(r.period || "")}"></td>
                <td><input data-field="time" value="${escapeHtml(r.time || "")}"></td>
                <td><input data-field="mon" value="${escapeHtml(r.mon || "")}"></td>
                <td><input data-field="tue" value="${escapeHtml(r.tue || "")}"></td>
                <td><input data-field="wed" value="${escapeHtml(r.wed || "")}"></td>
                <td><input data-field="thu" value="${escapeHtml(r.thu || "")}"></td>
                <td><input data-field="fri" value="${escapeHtml(r.fri || "")}"></td>
                <td style="text-align:center;"><button type="button" class="btn btn-danger btn-sm" style="padding:6px 10px;" data-del-row="${idx}">✕</button></td>
              </tr>
            `
          )
          .join("")}
      </tbody>
    `;

    table.querySelectorAll("[data-del-row]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.delRow);
        state.data.timetable.splice(idx, 1);
        renderScheduleSection();
      });
    });

    const cal = (state.data.calendar || []).slice().sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
    const calEl = document.getElementById("adminCalendarList");
    calEl.innerHTML = cal.length
      ? cal
          .map(
            (ev) => `
              <div class="admin-row">
                <div class="admin-row-info">
                  <div class="admin-row-title">
                    <span class="badge badge-sky">📅 ${escapeHtml(ev.date)}</span>
                    <span class="badge badge-green">${escapeHtml(ev.category || "活動")}</span>
                    <span>${escapeHtml(ev.title)}</span>
                  </div>
                  <div class="admin-row-sub">${escapeHtml(ev.description || "")}</div>
                </div>
                <div class="admin-row-actions">
                  <button type="button" class="btn btn-soft btn-sm" data-edit-c="${escapeHtml(ev.id)}">編輯</button>
                  <button type="button" class="btn btn-danger btn-sm" data-del-c="${escapeHtml(ev.id)}">刪除</button>
                </div>
              </div>
            `
          )
          .join("")
      : `<div class="empty-state"><p>尚未建立行事曆事件</p></div>`;

    calEl.querySelectorAll("[data-edit-c]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = state.data.calendar.find((x) => x.id === btn.dataset.editC);
        if (found) openCalendarForm(found);
      });
    });
    calEl.querySelectorAll("[data-del-c]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("確定刪除此筆行事曆事件？")) return;
        await saveAndReload("calendar", state.data.calendar.filter((x) => x.id !== btn.dataset.delC), "已刪除行事曆事件");
      });
    });
  }

  function openCalendarForm(existing = null) {
    const isEdit = Boolean(existing);
    openModal(
      isEdit ? "編輯行事曆事件" : "新增行事曆事件",
      `
        <form id="calForm">
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">日期</label>
              <input name="date" type="date" class="form-control" value="${escapeHtml(existing ? existing.date : todayIso())}" required>
            </div>
            <div class="form-group">
              <label class="form-label">類別</label>
              <select name="category" class="form-control">
                ${["班級活動", "戶外教學", "考試評量", "休假停課"]
                  .map((c) => `<option value="${c}" ${existing && existing.category === c ? "selected" : ""}>${c}</option>`)
                  .join("")}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">活動標題</label>
            <input name="title" class="form-control" value="${escapeHtml(existing ? existing.title : "")}" required>
          </div>
          <div class="form-group">
            <label class="form-label">補充說明</label>
            <textarea name="description" class="form-control" style="min-height:80px;">${escapeHtml(existing ? existing.description || "" : "")}</textarea>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button type="button" class="btn btn-outline" id="modalCancelBtn">取消</button>
            <button type="submit" class="btn btn-primary">💾 儲存事件</button>
          </div>
        </form>
      `,
      (body) => {
        body.querySelector("#modalCancelBtn").addEventListener("click", closeModal);
        body.querySelector("#calForm").addEventListener("submit", async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const rec = {
            id: isEdit ? existing.id : uid("cal"),
            date: fd.get("date"),
            category: fd.get("category"),
            title: fd.get("title").trim(),
            description: fd.get("description").trim()
          };
          const list = isEdit
            ? state.data.calendar.map((x) => (x.id === existing.id ? rec : x))
            : [...(state.data.calendar || []), rec];
          await saveAndReload("calendar", list, "已儲存行事曆");
          closeModal();
        });
      }
    );
  }

  // ---------- 7. Teacher's Message & Learning Links ----------
  function renderTeacherAndLinks() {
    const s = state.data.settings || {};
    document.getElementById("setTeacherName").value = s.teacherName || "";
    document.getElementById("setTeacherTitle").value = s.teacherTitle || "";
    document.getElementById("setTeacherAvatar").value = s.teacherAvatar || "🌱";
    document.getElementById("setTeacherMessage").value = s.teacherMessage || "";

    const links = state.data.links || [];
    const el = document.getElementById("adminLinkList");
    el.innerHTML = links.length
      ? links
          .map(
            (l) => `
              <div class="admin-row">
                <div class="admin-row-info">
                  <div class="admin-row-title">
                    <span>${escapeHtml(l.icon || "🔗")}</span>
                    <span>${escapeHtml(l.title)}</span>
                    <span class="badge badge-neutral">${escapeHtml(l.category || "學習資源")}</span>
                  </div>
                  <div class="admin-row-sub">${escapeHtml(l.url)} · ${escapeHtml(l.description || "")}</div>
                </div>
                <div class="admin-row-actions">
                  <button type="button" class="btn btn-soft btn-sm" data-edit-l="${escapeHtml(l.id)}">編輯</button>
                  <button type="button" class="btn btn-danger btn-sm" data-del-l="${escapeHtml(l.id)}">刪除</button>
                </div>
              </div>
            `
          )
          .join("")
      : `<div class="empty-state"><p>尚未加入學習資源連結</p></div>`;

    el.querySelectorAll("[data-edit-l]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = state.data.links.find((x) => x.id === btn.dataset.editL);
        if (found) openLinkForm(found);
      });
    });
    el.querySelectorAll("[data-del-l]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("確定刪除此學習連結？")) return;
        await saveAndReload("links", state.data.links.filter((x) => x.id !== btn.dataset.delL), "已刪除學習連結");
      });
    });
  }

  function openLinkForm(existing = null) {
    const isEdit = Boolean(existing);
    openModal(
      isEdit ? "編輯學習連結" : "新增學習網站連結",
      `
        <form id="linkForm">
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">網站名稱</label>
              <input name="title" class="form-control" value="${escapeHtml(existing ? existing.title : "")}" required>
            </div>
            <div class="form-group">
              <label class="form-label">分類</label>
              <input name="category" class="form-control" value="${escapeHtml(existing ? existing.category : "數位學習")}">
            </div>
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">網址 (URL)</label>
              <input name="url" type="url" class="form-control" value="${escapeHtml(existing ? existing.url : "https://")}" required>
            </div>
            <div class="form-group">
              <label class="form-label">圖示 (Emoji)</label>
              <input name="icon" class="form-control" value="${escapeHtml(existing ? existing.icon : "📚")}">
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">簡短介紹</label>
            <input name="description" class="form-control" value="${escapeHtml(existing ? existing.description : "")}">
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button type="button" class="btn btn-outline" id="modalCancelBtn">取消</button>
            <button type="submit" class="btn btn-primary">💾 儲存連結</button>
          </div>
        </form>
      `,
      (body) => {
        body.querySelector("#modalCancelBtn").addEventListener("click", closeModal);
        body.querySelector("#linkForm").addEventListener("submit", async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const rec = {
            id: isEdit ? existing.id : uid("lnk"),
            title: fd.get("title").trim(),
            category: fd.get("category").trim(),
            url: fd.get("url").trim(),
            icon: fd.get("icon").trim() || "🔗",
            description: fd.get("description").trim()
          };
          const list = isEdit
            ? state.data.links.map((x) => (x.id === existing.id ? rec : x))
            : [...(state.data.links || []), rec];
          await saveAndReload("links", list, "已儲存學習連結");
          closeModal();
        });
      }
    );
  }

  // ---------- 8. Settings Form ----------
  function renderSettingsForm() {
    const s = state.data.settings || {};
    document.getElementById("setSchoolName").value = s.schoolName || "";
    document.getElementById("setClassName").value = s.className || "";
    document.getElementById("setClassCode").value = s.classCode || "";
    document.getElementById("setAcademicYear").value = s.academicYear || "";
    document.getElementById("setHeroTitle").value = s.heroTitle || "";
    document.getElementById("setHeroSubtitle").value = s.heroSubtitle || "";
    document.getElementById("setCountdownEnabled").checked = s.countdownEnabled !== false;
    document.getElementById("setCountdownTitle").value = s.countdownTitle || "期末考";
    document.getElementById("setCountdownTarget").value = s.countdownTarget || "2027-01-13T08:40";
    document.getElementById("setCountdownNote").value = s.countdownNote || "";
    document.getElementById("setGasUrl").value = ClassAPI.getGasUrl();
  }

  // ---------- Save Wrapper ----------
  async function saveAndReload(collection, items, successMsg) {
    try {
      await ClassAPI.saveCollection(collection, items);
      state.data[collection] = items;
      renderAllViews();
      showToast(successMsg || "儲存成功！", "success");
    } catch (err) {
      showToast("儲存失敗：" + err.message, "error");
    }
  }

  async function saveSettingsPatch(patch, successMsg, forceRefresh = false) {
    try {
      const merged = Object.assign({}, state.data.settings, patch);
      await ClassAPI.saveSettings(merged);
      state.data.settings = merged;
      if (forceRefresh) {
        await refreshAllData(true);
      } else {
        renderAllViews();
      }
      showToast(successMsg || "設定已儲存！", "success");
    } catch (err) {
      showToast("儲存設定失敗：" + err.message, "error");
    }
  }

  // ---------- Bind All Events ----------
  function bindEvents() {
    // Login form
    document.getElementById("loginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = document.getElementById("loginSubmitBtn");
      const pwd = document.getElementById("loginPassword").value;
      btn.disabled = true;
      btn.textContent = "驗證中...";
      try {
        await ClassAPI.login(pwd);
        document.getElementById("loginPassword").value = "";
        showToast("登入成功！", "success");
        await enterAdminApp();
      } catch (err) {
        showToast(err.message, "error");
      } finally {
        btn.disabled = false;
        btn.textContent = "🔓 登入後台管理";
      }
    });

    document.getElementById("loginSaveGasBtn").addEventListener("click", () => {
      const url = document.getElementById("loginGasUrl").value.trim();
      if (!url) return showToast("請貼上有效的 GAS 網址", "error");
      ClassAPI.setGasUrl(url);
      updateLoginUI();
      showToast("已套用雲端網址，請輸入雲端後台密碼登入！", "success");
    });

    document.getElementById("loginClearGasBtn").addEventListener("click", () => {
      ClassAPI.setGasUrl("");
      updateLoginUI();
      showToast("已切回本機展示模式", "info");
    });

    // Sidebar & navigation
    document.querySelectorAll(".sidebar-item").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });
    document.querySelectorAll("[data-goto]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.goto));
    });
    document.getElementById("mobileMenuBtn").addEventListener("click", () => {
      document.getElementById("adminSidebar").classList.toggle("open");
    });

    document.getElementById("logoutBtn").addEventListener("click", () => {
      ClassAPI.logout();
      showLoginScreen();
      showToast("已安全登出後台", "info");
    });

    document.getElementById("globalSyncBtn").addEventListener("click", () => refreshAllData(true));
    document.getElementById("dashExportBtn").addEventListener("click", () => ClassAPI.exportLocalBackup(state.data));
    document.getElementById("settingsExportBtn").addEventListener("click", () => ClassAPI.exportLocalBackup(state.data));

    // Announcements & Contact Books
    document.getElementById("addAnnBtn").addEventListener("click", () => openAnnouncementForm(null));
    document.getElementById("addContactBtn").addEventListener("click", () => openContactForm(null, false));
    document.getElementById("cloneContactBtn").addEventListener("click", () => {
      const latest = (state.data.contactBooks || []).slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))[0];
      openContactForm(latest || null, true);
    });

    // Albums: Upload Dropzone
    const dz = document.getElementById("uploadDropzone");
    const fileInput = document.getElementById("uploadFileInput");
    dz.addEventListener("click", () => fileInput.click());
    dz.addEventListener("dragover", (e) => {
      e.preventDefault();
      dz.classList.add("dragover");
    });
    dz.addEventListener("dragleave", () => dz.classList.remove("dragover"));
    dz.addEventListener("drop", (e) => {
      e.preventDefault();
      dz.classList.remove("dragover");
      addFilesToQueue(e.dataTransfer.files);
    });
    fileInput.addEventListener("change", () => {
      addFilesToQueue(fileInput.files);
      fileInput.value = "";
    });

    document.getElementById("clearUploadQueueBtn").addEventListener("click", () => {
      state.uploadQueue.forEach((q) => URL.revokeObjectURL(q.previewUrl));
      state.uploadQueue = [];
      renderUploadQueue();
    });
    document.getElementById("startUploadBtn").addEventListener("click", handleStartUpload);

    document.getElementById("linkExistingAlbumBtn").addEventListener("click", () => {
      openModal(
        "連結現有 Google Drive 資料夾為相簿",
        `
          <form id="linkDriveAlbumForm">
            <div class="form-group">
              <label class="form-label">相簿顯示名稱</label>
              <input name="title" class="form-control" placeholder="例如：升上五年級的我" required>
            </div>
            <div class="form-group">
              <label class="form-label">Google Drive 資料夾網址或 ID</label>
              <input name="folderUrl" class="form-control" placeholder="https://drive.google.com/drive/folders/..." required>
              <div class="form-hint">請確認該雲端資料夾已開啟「知道連結的任何人 → 檢視者」權限。</div>
            </div>
            <div class="form-group">
              <label class="form-label">相簿簡介（選填）</label>
              <input name="description" class="form-control" placeholder="輸入一句活動介紹...">
            </div>
            <div style="display:flex; justify-content:flex-end; gap:8px;">
              <button type="button" class="btn btn-outline" id="modalCancelBtn">取消</button>
              <button type="submit" class="btn btn-primary">🔗 建立相簿連結</button>
            </div>
          </form>
        `,
        (body) => {
          body.querySelector("#modalCancelBtn").addEventListener("click", closeModal);
          body.querySelector("#linkDriveAlbumForm").addEventListener("submit", async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            try {
              await ClassAPI.linkExistingDriveAlbum(
                {
                  title: fd.get("title"),
                  folderUrlOrId: fd.get("folderUrl"),
                  description: fd.get("description")
                },
                state.data
              );
              closeModal();
              showToast("已成功加入 Google Drive 相簿！", "success");
              await refreshAllData(true);
            } catch (err) {
              showToast("建立失敗：" + err.message, "error");
            }
          });
        }
      );
    });

    document.getElementById("createAlbumFolderBtn").addEventListener("click", async () => {
      const name = prompt("請輸入要在 Google Drive 建立的新相簿名稱（例如：2026-12 聖誕同樂會）：");
      if (!name || !name.trim()) return;
      try {
        const rootId = state.data.settings.driveFolderId || CLASS_CONFIG.DEFAULT_DRIVE_FOLDER_ID;
        await ClassAPI.createDriveAlbum(name.trim(), rootId);
        showToast(`已建立新相簿資料夾「${name.trim()}」！`, "success");
        await refreshAllData(true);
      } catch (err) {
        showToast("建立相簿失敗：" + err.message, "error");
      }
    });

    document.getElementById("syncAlbumsNowBtn").addEventListener("click", () => refreshAllData(true));

    document.getElementById("saveDriveFoldersBtn").addEventListener("click", async () => {
      const rootId = ClassAPI.extractDriveId(document.getElementById("albumRootFolderInput").value);
      const extraRaw = document.getElementById("albumExtraFoldersInput").value
        .split(/[\n,]+/)
        .map((s) => ClassAPI.extractDriveId(s))
        .filter(Boolean)
        .join(",");
      if (!rootId) return showToast("主相簿資料夾 ID 不可為空", "error");
      await saveSettingsPatch({ driveFolderId: rootId, extraDriveFolderIds: extraRaw }, "已更新 Google Drive 資料夾並重新同步！", true);
    });

    document.getElementById("saveAlbumMetaBtn").addEventListener("click", async () => {
      const cards = document.querySelectorAll("#adminAlbumGrid .album-admin-card");
      const metaList = Array.from(cards).map((card, idx) => ({
        folderId: card.dataset.folder,
        customTitle: card.querySelector(".meta-title").value.trim(),
        description: card.querySelector(".meta-desc").value.trim(),
        sortOrder: Number(card.querySelector(".meta-order").value) || idx + 1,
        hidden: card.querySelector(".meta-hidden").checked,
        coverUrl: card.querySelector(".meta-cover").value.trim()
      }));
      await saveAndReload("albumMeta", metaList, "已儲存相簿名稱、封面與顯示設定！");
      await refreshAllData(false);
    });

    // Honors & Works
    document.getElementById("addHonorBtn").addEventListener("click", () => openHonorForm(null));
    document.getElementById("addWorkBtn").addEventListener("click", () => openWorkForm(null));

    // Timetable & Calendar
    document.getElementById("addPeriodRowBtn").addEventListener("click", () => {
      state.data.timetable.push({ period: `第${state.data.timetable.length + 1}節`, time: "", mon: "", tue: "", wed: "", thu: "", fri: "" });
      renderScheduleSection();
    });

    document.getElementById("saveTimetableBtn").addEventListener("click", async () => {
      const rows = Array.from(document.querySelectorAll("#adminTimetableEditor tbody tr")).map((tr) => {
        const obj = {};
        tr.querySelectorAll("input[data-field]").forEach((inp) => {
          obj[inp.dataset.field] = inp.value.trim();
        });
        return obj;
      });
      await saveAndReload("timetable", rows, "班級課表已儲存！");
    });

    document.getElementById("addCalendarBtn").addEventListener("click", () => openCalendarForm(null));

    // Teacher & Links
    document.getElementById("saveTeacherBtn").addEventListener("click", async () => {
      await saveSettingsPatch(
        {
          teacherName: document.getElementById("setTeacherName").value.trim(),
          teacherTitle: document.getElementById("setTeacherTitle").value.trim(),
          teacherAvatar: document.getElementById("setTeacherAvatar").value.trim() || "🌱",
          teacherMessage: document.getElementById("setTeacherMessage").value.trim()
        },
        "已更新導師的話！"
      );
    });
    document.getElementById("addLinkBtn").addEventListener("click", () => openLinkForm(null));

    // Site settings
    document.getElementById("saveSiteSettingsBtn").addEventListener("click", async () => {
      await saveSettingsPatch(
        {
          schoolName: document.getElementById("setSchoolName").value.trim(),
          className: document.getElementById("setClassName").value.trim(),
          classCode: document.getElementById("setClassCode").value.trim(),
          academicYear: document.getElementById("setAcademicYear").value.trim(),
          heroTitle: document.getElementById("setHeroTitle").value.trim(),
          heroSubtitle: document.getElementById("setHeroSubtitle").value.trim()
        },
        "網站基本設定已儲存！"
      );
    });

    document.getElementById("saveCountdownBtn").addEventListener("click", async () => {
      const title = document.getElementById("setCountdownTitle").value.trim();
      const target = document.getElementById("setCountdownTarget").value.trim();
      if (!title || !target) return showToast("請填寫倒數標題與目標日期時間", "error");
      await saveSettingsPatch(
        {
          countdownEnabled: document.getElementById("setCountdownEnabled").checked,
          countdownTitle: title,
          countdownTarget: target,
          countdownNote: document.getElementById("setCountdownNote").value.trim()
        },
        "首頁倒數計時設定已儲存！"
      );
    });

    // GAS Connection
    document.getElementById("testGasBtn").addEventListener("click", async () => {
      const url = document.getElementById("setGasUrl").value.trim();
      const box = document.getElementById("gasTestResult");
      box.innerHTML = "⏳ 正在測試連線至 Google Apps Script...";
      try {
        const res = await ClassAPI.testConnection(url);
        box.innerHTML = `<span style="color:var(--primary-dark); font-weight:700;">✅ 連線成功！後端版本：${escapeHtml(res.version || "1.0")}，試算表與 Drive 準備就緒。</span>`;
      } catch (err) {
        box.innerHTML = `<span style="color:var(--coral); font-weight:700;">⚠️ 連線失敗：${escapeHtml(err.message)}</span>`;
      }
    });

    document.getElementById("applyGasBtn").addEventListener("click", async () => {
      const url = document.getElementById("setGasUrl").value.trim();
      if (!url) return showToast("請先輸入 GAS 網路應用程式網址", "error");
      try {
        await ClassAPI.testConnection(url);
        ClassAPI.setGasUrl(url);
        ClassAPI.logout();
        showToast("已切換為雲端模式！請重新輸入雲端後台密碼登入。", "success");
        showLoginScreen();
      } catch (err) {
        showToast("連線測試失敗：" + err.message, "error");
      }
    });

    document.getElementById("disconnectGasBtn").addEventListener("click", () => {
      if (!confirm("確定切回本機展示模式嗎？")) return;
      ClassAPI.setGasUrl("");
      ClassAPI.logout();
      showLoginScreen();
      showToast("已切回本機展示模式", "info");
    });

    // Password change
    document.getElementById("changePwdBtn").addEventListener("click", async () => {
      const cur = document.getElementById("pwdCurrent").value;
      const np = document.getElementById("pwdNew").value;
      const cf = document.getElementById("pwdConfirm").value;
      if (np !== cf) return showToast("兩次輸入的新密碼不一致", "error");
      try {
        await ClassAPI.changePassword(cur, np);
        document.getElementById("pwdCurrent").value = "";
        document.getElementById("pwdNew").value = "";
        document.getElementById("pwdConfirm").value = "";
        showToast("後台密碼已成功更新！", "success");
      } catch (err) {
        showToast(err.message, "error");
      }
    });

    // Reset demo data
    document.getElementById("resetDemoBtn").addEventListener("click", async () => {
      if (!confirm("確定要清除本機瀏覽器中的展示資料並回復預設範本嗎？（不會影響 Google 雲端資料）")) return;
      ClassAPI.resetDemoData();
      showToast("已回復預設展示資料！", "success");
      await refreshAllData(false);
    });

    // Modal close
    document.getElementById("adminModalClose").addEventListener("click", closeModal);
    document.getElementById("adminModal").addEventListener("click", (e) => {
      if (e.target.id === "adminModal") closeModal();
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    updateLoginUI();
    if (ClassAPI.getToken()) {
      enterAdminApp();
    } else {
      showLoginScreen();
    }
  });
})();
