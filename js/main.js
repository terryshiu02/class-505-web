/* ==========================================================================
   505 班級網頁 — 前台互動邏輯 (Public Class Website Controller)
   ========================================================================== */

(function () {
  const state = {
    data: null,
    selectedCategory: "全部",
    selectedContactId: null,
    activeAlbum: null,
    lightboxPhotos: [],
    lightboxIndex: 0,
    countdownTimer: null
  };

  const CATEGORY_BADGE = {
    "重要提醒": "badge-coral",
    "活動通知": "badge-green",
    "校務公告": "badge-sky",
    "表單繳交": "badge-honey",
    "班級活動": "badge-green",
    "戶外教學": "badge-sky",
    "考試評量": "badge-coral",
    "休假停課": "badge-honey"
  };

  function getSubjectClass(subject) {
    const s = (subject || "").trim();
    if (/國語|閱讀|寫作|本土|鄉土/.test(s)) return "subj-chinese";
    if (/數學/.test(s)) return "subj-math";
    if (/英語|英文/.test(s)) return "subj-english";
    if (/自然|資訊|科技/.test(s)) return "subj-science";
    if (/社會/.test(s)) return "subj-social";
    if (/體育|健康/.test(s)) return "subj-pe";
    if (/美術|美勞|音樂|藝術|表演/.test(s)) return "subj-art";
    return "";
  }

  // 安全載入 Google Drive 圖片並提供備援 URL
  function renderImgWithFallback(url, fallbackUrl, alt, className = "") {
    const safeUrl = escapeHtml(url || "");
    const safeFallback = escapeHtml(fallbackUrl || "");
    const safeAlt = escapeHtml(alt || "");
    const onErrorAttr = safeFallback
      ? `onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${safeFallback}';}"`
      : "";
    return `<img src="${safeUrl}" alt="${safeAlt}" class="${className}" loading="lazy" referrerpolicy="no-referrer" ${onErrorAttr}>`;
  }

  // ---------- Init & Load Data ----------
  async function loadPage(forceRefresh = false) {
    renderGalleryLoading();
    try {
      const data = await ClassAPI.getAllData({ forceRefresh, includeHiddenAlbums: false });
      state.data = data;
      renderAll();
      if (forceRefresh) {
        showToast("已重新同步最新資料與相簿！", "success");
      }
    } catch (err) {
      console.error(err);
      showToast("讀取雲端資料失敗：" + err.message, "error");
      const alertBox = document.getElementById("driveErrorAlert");
      if (alertBox) {
        alertBox.style.display = "block";
        alertBox.innerHTML = `<div class="empty-state-icon">☁️</div><p>無法連線至 Google Apps Script：${escapeHtml(err.message)}</p><p style="font-size:0.85rem;margin-top:6px;">請至「教師後台 → 基本設定」確認 GAS 網址是否正確。</p>`;
      }
    }
  }

  function renderAll() {
    const d = state.data;
    if (!d) return;

    renderModeAndSettings(d);
    renderAnnouncements(d.announcements || []);
    renderContactBooks(d.contactBooks || []);
    renderAlbums(d.albums || [], d.driveError);
    renderHonors(d.honors || []);
    renderWorks(d.works || []);
    renderTimetable(d.timetable || []);
    renderCalendar(d.calendar || []);
    renderLinks(d.links || []);
  }

  // ---------- Settings & Hero ----------
  function renderModeAndSettings(d) {
    const s = d.settings || {};
    const school = s.schoolName || "新豐國小";
    const className = s.className || "五年五班";
    const code = s.classCode || "505";
    const year = s.academicYear || "115學年度";
    const driveRootUrl = `https://drive.google.com/drive/folders/${ClassAPI.extractDriveId(s.driveFolderId || CLASS_CONFIG.DEFAULT_DRIVE_FOLDER_ID)}`;

    document.title = `${school} ${code} 班級網頁`;
    document.getElementById("navBrandCode").textContent = code;
    document.getElementById("navSchoolName").textContent = `${school} · ${year}`;
    document.getElementById("navClassName").textContent = `${className} 班級網頁`;

    document.getElementById("heroKicker").innerHTML = `<span>🏫</span><span>${escapeHtml(school)} · ${escapeHtml(year)} ${escapeHtml(className)}</span>`;
    document.getElementById("heroTitle").textContent = s.heroTitle || `歡迎來到 ${code} 班的成長小天地`;
    document.getElementById("heroSubtitle").textContent = s.heroSubtitle || "";

    document.getElementById("teacherName").textContent = s.teacherName || "導師 老師";
    document.getElementById("teacherTitle").textContent = `${s.teacherTitle || code + " 班導師"} · 導師的話`;
    document.getElementById("teacherMessage").textContent = s.teacherMessage || "";

    const avatarEl = document.getElementById("teacherAvatar");
    const avatarVal = (s.teacherAvatar || "🌱").trim();
    if (/^https?:\/\/|^data:image\//.test(avatarVal)) {
      avatarEl.innerHTML = `<img src="${escapeHtml(ClassAPI.normalizeImageUrl(avatarVal, 400))}" alt="導師頭像" referrerpolicy="no-referrer">`;
    } else {
      avatarEl.textContent = avatarVal || "🌱";
    }

    document.getElementById("statAlbums").textContent = (d.albums || []).length;
    document.getElementById("statAnnouncements").textContent = (d.announcements || []).length;
    document.getElementById("statEvents").textContent = (d.calendar || []).length;

    document.getElementById("openDriveRootBtn").href = driveRootUrl;
    document.getElementById("footerDriveLink").href = driveRootUrl;
    document.getElementById("footerTitle").textContent = `${school} ${className}（${code}）班級網頁`;

    const modeBanner = document.getElementById("modeBanner");
    const syncTag = document.getElementById("syncModeTag");
    if (d.mode === "cloud") {
      modeBanner.classList.add("hidden");
      syncTag.className = "badge badge-green";
      syncTag.textContent = "☁️ 雲端即時同步中";
    } else {
      modeBanner.classList.remove("hidden");
      syncTag.className = "badge badge-honey";
      syncTag.textContent = "🌿 本機展示模式";
    }

    renderCountdown(s);
  }

  // ---------- Homepage Countdown Timer ----------
  function parseTaiwanDateTime(raw) {
    const m = String(raw || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{1,2}):(\d{2})/);
    if (!m) return null;
    const hh = String(m[4]).padStart(2, "0");
    const dt = new Date(`${m[1]}-${m[2]}-${m[3]}T${hh}:${m[5]}:00+08:00`);
    return isNaN(dt.getTime()) ? null : { dt, year: Number(m[1]), month: Number(m[2]), day: Number(m[3]), hh, mm: m[5] };
  }

  function renderCountdown(settings) {
    if (state.countdownTimer) {
      clearInterval(state.countdownTimer);
      state.countdownTimer = null;
    }

    const banner = document.getElementById("countdownBanner");
    if (!banner) return;

    const enabled = settings.countdownEnabled !== false;
    const title = (settings.countdownTitle || "期末考").trim();
    const parsed = parseTaiwanDateTime(settings.countdownTarget || "2027-01-13T08:40");

    if (!enabled || !title || !parsed) {
      banner.classList.add("hidden");
      return;
    }

    banner.classList.remove("hidden");
    const weekNames = ["日", "一", "二", "三", "四", "五", "六"];
    // 以台灣時區計算星期幾
    const twDay = new Date(parsed.dt.getTime() + 8 * 3600 * 1000).getUTCDay();
    document.getElementById("cdTitle").textContent = title;
    document.getElementById("cdTargetBadge").textContent = `📅 ${parsed.month}/${parsed.day}（${weekNames[twDay]}）${parsed.hh}:${parsed.mm}`;

    const noteEl = document.getElementById("cdNote");
    const noteText = (settings.countdownNote || "").trim();
    noteEl.textContent = noteText;
    noteEl.style.display = noteText ? "block" : "none";

    const boxesEl = document.getElementById("cdBoxes");
    const doneEl = document.getElementById("cdDoneMsg");
    const daysEl = document.getElementById("cdDays");
    const hoursEl = document.getElementById("cdHours");
    const minsEl = document.getElementById("cdMins");
    const secsEl = document.getElementById("cdSecs");

    function tick() {
      const diffMs = parsed.dt.getTime() - Date.now();
      if (diffMs <= 0) {
        boxesEl.style.display = "none";
        doneEl.style.display = "block";
        doneEl.textContent = `🎉 「${title}」時間到！祝 505 同學們作答順利、發揮最佳實力！`;
        if (state.countdownTimer) {
          clearInterval(state.countdownTimer);
          state.countdownTimer = null;
        }
        return;
      }
      boxesEl.style.display = "flex";
      doneEl.style.display = "none";
      const totalSec = Math.floor(diffMs / 1000);
      const d = Math.floor(totalSec / 86400);
      const h = Math.floor((totalSec % 86400) / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;
      daysEl.textContent = String(d);
      hoursEl.textContent = String(h).padStart(2, "0");
      minsEl.textContent = String(m).padStart(2, "0");
      secsEl.textContent = String(s).padStart(2, "0");
    }

    tick();
    state.countdownTimer = setInterval(tick, 1000);
  }

  // ---------- Announcements ----------
  function renderAnnouncements(list) {
    const categories = ["全部", ...Array.from(new Set(list.map((i) => i.category).filter(Boolean)))];
    const filterEl = document.getElementById("announcementFilters");
    filterEl.innerHTML = categories
      .map(
        (cat) =>
          `<button type="button" class="pill-btn ${state.selectedCategory === cat ? "active" : ""}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
      )
      .join("");

    filterEl.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedCategory = btn.dataset.cat;
        renderAnnouncements(list);
      });
    });

    const filtered = list
      .filter((item) => state.selectedCategory === "全部" || item.category === state.selectedCategory)
      .slice()
      .sort((a, b) => {
        if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
        return String(b.date || "").localeCompare(String(a.date || ""));
      });

    document.getElementById("announcementCount").textContent = `共 ${filtered.length} 則`;
    const listEl = document.getElementById("announcementList");

    if (!filtered.length) {
      listEl.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📭</div><p>此分類目前沒有公告</p></div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map((item) => {
        const badgeCls = CATEGORY_BADGE[item.category] || "badge-neutral";
        return `
          <article class="announcement-item ${item.pinned ? "pinned" : ""}" data-id="${escapeHtml(item.id)}">
            <div class="announcement-meta">
              ${item.pinned ? `<span class="badge badge-honey">📌 置頂</span>` : ""}
              <span class="badge ${badgeCls}">${escapeHtml(item.category || "公告")}</span>
              <span class="announcement-date">${escapeHtml(item.date || "")}</span>
            </div>
            <h4 class="announcement-title">${escapeHtml(item.title)}</h4>
            <p class="announcement-excerpt">${escapeHtml(item.content || "")}</p>
          </article>
        `;
      })
      .join("");

    listEl.querySelectorAll(".announcement-item").forEach((el) => {
      el.addEventListener("click", () => {
        const found = list.find((a) => String(a.id) === el.dataset.id);
        if (found) openAnnouncementModal(found);
      });
    });
  }

  function openAnnouncementModal(item) {
    const badgeCls = CATEGORY_BADGE[item.category] || "badge-neutral";
    document.getElementById("detailModalTitle").textContent = item.title;
    document.getElementById("detailModalBody").innerHTML = `
      <div style="display:flex; gap:8px; align-items:center; margin-bottom:16px; flex-wrap:wrap;">
        ${item.pinned ? `<span class="badge badge-honey">📌 置頂公告</span>` : ""}
        <span class="badge ${badgeCls}">${escapeHtml(item.category || "公告")}</span>
        <span style="font-size:0.85rem; color:var(--ink-muted); margin-left:auto;">發布日期：${escapeHtml(item.date || "")}</span>
      </div>
      <div style="white-space:pre-line; font-size:0.98rem; line-height:1.85; color:var(--ink);">${escapeHtml(item.content || "")}</div>
    `;
    openDetailModal();
  }

  // ---------- Contact Book ----------
  function renderContactBooks(list) {
    const sorted = list.slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    const tabsEl = document.getElementById("contactDateTabs");
    const bodyEl = document.getElementById("contactBookBody");

    if (!sorted.length) {
      tabsEl.innerHTML = "";
      bodyEl.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📒</div><p>尚未發布聯絡簿內容</p></div>`;
      return;
    }

    if (!state.selectedContactId || !sorted.some((c) => c.id === state.selectedContactId)) {
      state.selectedContactId = sorted[0].id;
    }

    tabsEl.innerHTML = sorted
      .slice(0, 7)
      .map(
        (cb) => `
          <button type="button" class="date-tab ${cb.id === state.selectedContactId ? "active" : ""}" data-id="${escapeHtml(cb.id)}">
            ${escapeHtml(cb.date.slice(5))} ${escapeHtml(cb.weekday || "")}
          </button>
        `
      )
      .join("");

    tabsEl.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedContactId = btn.dataset.id;
        renderContactBooks(list);
      });
    });

    const active = sorted.find((c) => c.id === state.selectedContactId) || sorted[0];
    const checkKey = `class505_hw_checks_${active.date}`;
    let checkedMap = {};
    try {
      checkedMap = JSON.parse(localStorage.getItem(checkKey) || "{}");
    } catch (_) {}

    const hwItems = Array.isArray(active.homework) ? active.homework : [];
    const hwHtml = hwItems.length
      ? `<ul class="homework-list">
          ${hwItems
            .map((hw, idx) => {
              const checked = Boolean(checkedMap[idx]);
              return `
                <li class="homework-item ${checked ? "checked" : ""}">
                  <input type="checkbox" data-idx="${idx}" ${checked ? "checked" : ""}>
                  <span>${idx + 1}. ${escapeHtml(hw)}</span>
                </li>
              `;
            })
            .join("")}
        </ul>`
      : `<p style="color:var(--ink-muted); margin-bottom:14px;">今天沒有書面作業，記得多閱讀與運動喔！</p>`;

    bodyEl.innerHTML = `
      <div style="font-size:0.86rem; color:var(--ink-muted); margin-bottom:10px; font-weight:600;">
        📅 ${escapeHtml(active.date)}（${escapeHtml(active.weekday || "")}）回家作業清單
      </div>
      ${hwHtml}
      ${
        active.bringItems
          ? `<div class="contact-note-box sky">
              <div class="contact-note-title">🎒 明日攜帶物品</div>
              <div>${escapeHtml(active.bringItems)}</div>
            </div>`
          : ""
      }
      ${
        active.teacherNote
          ? `<div class="contact-note-box">
              <div class="contact-note-title">💬 導師小叮嚀</div>
              <div>${escapeHtml(active.teacherNote)}</div>
            </div>`
          : ""
      }
    `;

    bodyEl.querySelectorAll('input[type="checkbox"]').forEach((box) => {
      box.addEventListener("change", () => {
        const idx = box.dataset.idx;
        checkedMap[idx] = box.checked;
        localStorage.setItem(checkKey, JSON.stringify(checkedMap));
        box.closest(".homework-item").classList.toggle("checked", box.checked);
      });
    });
  }

  // ---------- Google Drive Photo Gallery ----------
  function renderGalleryLoading() {
    const grid = document.getElementById("albumGrid");
    if (!grid) return;
    grid.innerHTML = [1, 2, 3]
      .map(
        () => `
        <div class="album-card" style="pointer-events:none;">
          <div class="album-cover-wrap skeleton"></div>
          <div class="album-info">
            <div class="skeleton" style="height:22px; width:72%; margin-bottom:8px;"></div>
            <div class="skeleton" style="height:15px; width:95%;"></div>
          </div>
        </div>
      `
      )
      .join("");
  }

  function renderAlbums(albums, driveError) {
    const alertBox = document.getElementById("driveErrorAlert");
    if (driveError) {
      alertBox.style.display = "block";
      alertBox.innerHTML = `<div class="empty-state-icon">⚠️</div><p>Google Drive 同步提醒：${escapeHtml(driveError)}</p>`;
    } else {
      alertBox.style.display = "none";
    }

    const albumGrid = document.getElementById("albumGrid");
    const detailView = document.getElementById("albumDetailView");

    // 若使用者正停留在某本相簿內，同步更新該相簿
    if (state.activeAlbum) {
      const updated = albums.find((a) => a.folderId === state.activeAlbum.folderId);
      if (updated) {
        openAlbumDetail(updated);
        return;
      }
      state.activeAlbum = null;
    }

    albumGrid.style.display = "grid";
    detailView.style.display = "none";

    if (!albums.length) {
      albumGrid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1;">
          <div class="empty-state-icon">📷</div>
          <p>目前還沒有可顯示的相簿。</p>
          <p style="font-size:0.86rem; margin-top:6px;">請在您的 Google Drive 相簿資料夾中建立子資料夾並放入照片，或於教師後台上傳新照片！</p>
        </div>
      `;
      return;
    }

    albumGrid.innerHTML = albums
      .map((alb) => {
        const firstPhoto = alb.photos && alb.photos[0];
        const fallback = firstPhoto ? ClassAPI.getFallbackImageUrl(firstPhoto) : "";
        const coverHtml = alb.coverUrl
          ? renderImgWithFallback(alb.coverUrl, fallback, alb.displayTitle, "album-cover")
          : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:2.4rem;color:var(--ink-muted);">📷</div>`;

        const isRealDriveFolder = !String(alb.folderId || "").startsWith("demo-");
        const countLabel = alb.photoCount > 0
          ? `🖼️ ${alb.photoCount} 張`
          : (isRealDriveFolder ? "☁️ 雲端相簿" : "🖼️ 0 張");

        return `
          <article class="album-card" data-folder="${escapeHtml(alb.folderId)}">
            <div class="album-cover-wrap">
              ${coverHtml}
              <span class="album-count-badge">${countLabel}</span>
            </div>
            <div class="album-info">
              <h3 class="album-title">${escapeHtml(alb.displayTitle)}</h3>
              <p class="album-desc">${escapeHtml(alb.description || "點擊瀏覽本相簿的精彩照片")}</p>
              <div class="album-meta">
                <span>📅 ${escapeHtml(alb.updatedAt || "近期更新")}</span>
                <span style="color:var(--primary); font-weight:700;">瀏覽相簿 →</span>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    albumGrid.querySelectorAll(".album-card").forEach((card) => {
      card.addEventListener("click", () => {
        const found = albums.find((a) => a.folderId === card.dataset.folder);
        if (found) openAlbumDetail(found);
      });
    });
  }

  function openAlbumDetail(album) {
    state.activeAlbum = album;
    document.getElementById("albumGrid").style.display = "none";
    document.getElementById("albumDetailView").style.display = "block";
    document.getElementById("currentAlbumTitle").textContent = album.displayTitle;
    document.getElementById("currentAlbumDesc").textContent = album.description || "";
    const isRealDriveFolder = !String(album.folderId || "").startsWith("demo-");
    document.getElementById("currentAlbumCount").textContent =
      album.photoCount > 0 ? `${album.photoCount} 張照片` : (isRealDriveFolder ? "☁️ 雲端硬碟相簿" : "0 張照片");
    document.getElementById("currentAlbumDriveLink").href = album.driveUrl;

    const editCoverShortcut = document.getElementById("adminEditCoverShortcutBtn");
    if (editCoverShortcut) {
      // 僅在教師已登入後台時於前台相簿內顯示「🖼️ 後台選擇封面」快捷鍵，一般家長訪客不顯示
      editCoverShortcut.style.display = ClassAPI.getToken() ? "inline-flex" : "none";
    }

    const photoGrid = document.getElementById("photoGrid");
    if (!album.photos || !album.photos.length) {
      if (isRealDriveFolder) {
        const embedUrl = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(album.folderId)}#grid`;
        photoGrid.innerHTML = `
          <div style="grid-column:1/-1; background:var(--surface); border:1px solid var(--border); border-radius:var(--radius-lg); overflow:hidden; box-shadow:var(--shadow-sm);">
            <div style="padding:12px 18px; background:var(--primary-light); border-bottom:1px solid var(--primary-border); font-size:0.86rem; color:var(--primary-dark); display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
              <span>☁️ 直接連動顯示 Google Drive 相簿內容（請確認該雲端資料夾已設為「知道連結的任何人可檢視」）</span>
              <a href="${escapeHtml(album.driveUrl)}" target="_blank" rel="noopener noreferrer" style="font-weight:700; text-decoration:underline;">在新分頁開啟完整相簿 ↗</a>
            </div>
            <iframe
              src="${escapeHtml(embedUrl)}"
              title="${escapeHtml(album.displayTitle)}"
              style="width:100%; height:560px; border:0; display:block; background:#FFFFFF;"
              loading="lazy">
            </iframe>
          </div>
        `;
        return;
      }
      photoGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-state-icon">🖼️</div><p>這本相簿還沒有照片，老師可從後台直接上傳喔！</p></div>`;
      return;
    }

    photoGrid.innerHTML = album.photos
      .map((p, idx) => {
        const cleanName = (p.name || `照片 ${idx + 1}`).replace(/\.[^/.]+$/, "");
        const fallback = ClassAPI.getFallbackImageUrl(p);
        return `
          <div class="photo-tile" data-idx="${idx}">
            ${renderImgWithFallback(p.thumbnailUrl, fallback, cleanName)}
            <div class="photo-tile-caption">${escapeHtml(cleanName)}</div>
          </div>
        `;
      })
      .join("");

    photoGrid.querySelectorAll(".photo-tile").forEach((tile) => {
      tile.addEventListener("click", () => {
        openLightbox(album.photos, Number(tile.dataset.idx));
      });
    });
  }

  // ---------- Lightbox ----------
  function openLightbox(photos, startIndex) {
    state.lightboxPhotos = photos;
    state.lightboxIndex = startIndex;
    updateLightbox();
    document.getElementById("lightbox").classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    document.getElementById("lightbox").classList.remove("open");
    document.body.style.overflow = "";
  }

  function stepLightbox(delta) {
    if (!state.lightboxPhotos.length) return;
    state.lightboxIndex = (state.lightboxIndex + delta + state.lightboxPhotos.length) % state.lightboxPhotos.length;
    updateLightbox();
  }

  function updateLightbox() {
    const p = state.lightboxPhotos[state.lightboxIndex];
    if (!p) return;
    const imgEl = document.getElementById("lightboxImg");
    imgEl.dataset.fb = "";
    imgEl.onerror = function () {
      if (!this.dataset.fb && p.id) {
        this.dataset.fb = "1";
        this.src = ClassAPI.getFallbackImageUrl(p);
      }
    };
    imgEl.src = p.fullUrl || p.thumbnailUrl;
    imgEl.alt = p.name || "";

    const cleanName = (p.name || "").replace(/\.[^/.]+$/, "");
    document.getElementById("lightboxCounter").textContent = `${state.lightboxIndex + 1} / ${state.lightboxPhotos.length}`;
    document.getElementById("lightboxCaption").textContent = cleanName + (p.dateCreated ? ` · ${p.dateCreated}` : "");
    document.getElementById("lightboxDriveBtn").href = p.viewUrl || p.fullUrl || "#";

    const setCoverBtn = document.getElementById("lightboxSetCoverBtn");
    if (setCoverBtn) {
      const canSetCover = Boolean(ClassAPI.getToken() && state.activeAlbum && p.thumbnailUrl);
      setCoverBtn.style.display = canSetCover ? "inline-flex" : "none";
    }
  }

  // ---------- Honor Roll & Works ----------
  function renderHonors(list) {
    const grid = document.getElementById("honorGrid");
    if (!list.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-state-icon">🏆</div><p>目前還沒有榮譽榜紀錄</p></div>`;
      return;
    }

    const sorted = list.slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    grid.innerHTML = sorted
      .map(
        (h) => `
          <article class="honor-card">
            <div class="honor-top">
              <div class="honor-medal">${escapeHtml(h.medal || "🏆")}</div>
              <span class="badge badge-honey">${escapeHtml(h.category || "榮譽表揚")}</span>
            </div>
            <div class="honor-student">${escapeHtml(h.student)}</div>
            <div class="honor-award">${escapeHtml(h.award)}</div>
            <div style="margin-top:auto; font-size:0.8rem; color:var(--ink-muted);">📅 ${escapeHtml(h.date || "")}</div>
          </article>
        `
      )
      .join("");
  }

  function renderWorks(list) {
    const grid = document.getElementById("workGrid");
    if (!list.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-state-icon">🎨</div><p>目前還沒有展示作品</p></div>`;
      return;
    }

    grid.innerHTML = list
      .map(
        (w) => `
          <article class="work-card" data-id="${escapeHtml(w.id)}">
            <div class="work-img-wrap">
              <img src="${escapeHtml(ClassAPI.normalizeImageUrl(w.imageUrl, 900))}" alt="${escapeHtml(w.title)}" loading="lazy" referrerpolicy="no-referrer">
            </div>
            <div class="work-body">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
                <span class="badge badge-sky">${escapeHtml(w.subject || "優秀作品")}</span>
                <span style="font-size:0.82rem; color:var(--ink-muted);">作者：${escapeHtml(w.student)}</span>
              </div>
              <h4 style="font-size:1.04rem; margin-bottom:6px;">${escapeHtml(w.title)}</h4>
              <p style="font-size:0.86rem; color:var(--ink-secondary);">${escapeHtml(w.comment || "")}</p>
            </div>
          </article>
        `
      )
      .join("");

    grid.querySelectorAll(".work-card").forEach((card) => {
      card.addEventListener("click", () => {
        const found = list.find((w) => String(w.id) === card.dataset.id);
        if (!found) return;
        document.getElementById("detailModalTitle").textContent = `${found.title}（${found.student}）`;
        document.getElementById("detailModalBody").innerHTML = `
          <img src="${escapeHtml(ClassAPI.normalizeImageUrl(found.imageUrl, 1600))}" alt="${escapeHtml(found.title)}" referrerpolicy="no-referrer" style="width:100%; border-radius:14px; margin-bottom:16px;">
          <div style="display:flex; gap:10px; align-items:center; margin-bottom:10px;">
            <span class="badge badge-sky">${escapeHtml(found.subject || "優秀作品")}</span>
            <span style="font-weight:700;">作者：${escapeHtml(found.student)}</span>
          </div>
          <p style="color:var(--ink-secondary); line-height:1.8;">💬 老師評語：${escapeHtml(found.comment || "表現非常優秀！")}</p>
        `;
        openDetailModal();
      });
    });
  }

  // ---------- Timetable & Calendar ----------
  function renderTimetable(rows) {
    const todayJs = new Date().getDay(); // 1=Mon ... 5=Fri
    const dayKeys = ["mon", "tue", "wed", "thu", "fri"];
    const dayLabels = ["星期一", "星期二", "星期三", "星期四", "星期五"];

    const badge = document.getElementById("todayWeekdayBadge");
    if (todayJs >= 1 && todayJs <= 5) {
      badge.textContent = `今天是${dayLabels[todayJs - 1]}`;
    } else {
      badge.textContent = "週末愉快 ☀️";
    }

    const headHtml = `
      <thead>
        <tr>
          <th>節次</th>
          ${dayLabels
            .map((label, idx) => `<th class="${todayJs === idx + 1 ? "today-col" : ""}">${label}</th>`)
            .join("")}
        </tr>
      </thead>
    `;

    const bodyHtml = `
      <tbody>
        ${rows
          .map(
            (r) => `
              <tr>
                <td class="period-col">
                  <div style="font-weight:700; color:var(--ink);">${escapeHtml(r.period)}</div>
                  <div style="font-size:0.72rem;">${escapeHtml(r.time || "")}</div>
                </td>
                ${dayKeys
                  .map((k, idx) => {
                    const subj = r[k] || "";
                    const cls = [getSubjectClass(subj), todayJs === idx + 1 ? "today-col" : ""].filter(Boolean).join(" ");
                    return `<td class="${cls}">${escapeHtml(subj || "—")}</td>`;
                  })
                  .join("")}
              </tr>
            `
          )
          .join("")}
      </tbody>
    `;

    document.getElementById("timetableTable").innerHTML = headHtml + bodyHtml;
  }

  function renderCalendar(list) {
    const filterVal = document.getElementById("calendarFilter").value;
    const filtered = list
      .filter((e) => filterVal === "all" || e.category === filterVal)
      .slice()
      .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));

    const el = document.getElementById("calendarList");
    if (!filtered.length) {
      el.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📅</div><p>此類別目前沒有排定行程</p></div>`;
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    el.innerHTML = filtered
      .map((ev) => {
        const dt = new Date(ev.date + "T00:00:00");
        const month = isNaN(dt) ? "--" : `${dt.getMonth() + 1}月`;
        const day = isNaN(dt) ? "--" : dt.getDate();
        let countdownHtml = "";
        if (!isNaN(dt)) {
          const diff = Math.round((dt - today) / 86400000);
          if (diff === 0) countdownHtml = `<span class="badge badge-coral">今天！</span>`;
          else if (diff > 0 && diff <= 30) countdownHtml = `<span class="badge badge-green">還有 ${diff} 天</span>`;
          else if (diff > 30) countdownHtml = `<span class="badge badge-sky">${diff} 天後</span>`;
          else countdownHtml = `<span class="badge badge-neutral">已結束</span>`;
        }
        const badgeCls = CATEGORY_BADGE[ev.category] || "badge-neutral";

        return `
          <div class="event-item">
            <div class="event-date-box">
              <span class="event-month">${month}</span>
              <span class="event-day">${day}</span>
            </div>
            <div class="event-info">
              <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:4px;">
                <span class="badge ${badgeCls}">${escapeHtml(ev.category || "活動")}</span>
                ${countdownHtml}
              </div>
              <div class="event-title">${escapeHtml(ev.title)}</div>
              ${ev.description ? `<div class="event-desc">${escapeHtml(ev.description)}</div>` : ""}
            </div>
          </div>
        `;
      })
      .join("");
  }

  // ---------- Learning Links ----------
  function renderLinks(list) {
    const grid = document.getElementById("linksGrid");
    if (!list.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-state-icon">🔗</div><p>尚未加入學習資源連結</p></div>`;
      return;
    }

    grid.innerHTML = list
      .map(
        (lnk) => `
          <a href="${escapeHtml(lnk.url)}" target="_blank" rel="noopener noreferrer" class="link-card">
            <div class="link-icon">${escapeHtml(lnk.icon || "🔗")}</div>
            <div>
              <div class="link-title">
                <span>${escapeHtml(lnk.title)}</span>
                <span style="font-size:0.78rem; color:var(--primary);">↗</span>
              </div>
              <div style="margin-bottom:4px;"><span class="badge badge-neutral" style="font-size:0.72rem;">${escapeHtml(lnk.category || "學習資源")}</span></div>
              <p class="link-desc">${escapeHtml(lnk.description || "")}</p>
            </div>
          </a>
        `
      )
      .join("");
  }

  // ---------- Modal Helpers ----------
  function openDetailModal() {
    document.getElementById("detailModal").classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeDetailModal() {
    document.getElementById("detailModal").classList.remove("open");
    document.body.style.overflow = "";
  }

  // ---------- Event Bindings ----------
  function bindEvents() {
    // Mobile nav
    const navToggle = document.getElementById("navToggle");
    const navLinks = document.getElementById("navLinks");
    navToggle.addEventListener("click", () => navLinks.classList.toggle("open"));
    navLinks.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => navLinks.classList.remove("open"));
    });

    // Hand-Drawn Campus Illustration Switcher & Lightbox
    const campusArtworks = [
      {
        id: "",
        name: "新竹縣新豐國民小學 · 校門晨光手繪插畫",
        thumbnailUrl: "images/campus-gate.jpg",
        fullUrl: "images/campus-gate.jpg",
        viewUrl: "images/campus-gate.jpg",
        dateCreated: "新豐國小校園風景"
      },
      {
        id: "",
        name: "新竹縣新豐國民小學 · 陽光操場與紅跑道手繪插畫",
        thumbnailUrl: "images/campus-track.jpg",
        fullUrl: "images/campus-track.jpg",
        viewUrl: "images/campus-track.jpg",
        dateCreated: "新豐國小校園風景"
      }
    ];
    let activeCampusScene = 0;
    const slides = document.querySelectorAll(".campus-slide");
    const sceneBtns = document.querySelectorAll("[data-scene-btn]");

    function setCampusScene(idx) {
      if (!slides.length) return;
      activeCampusScene = (idx + slides.length) % slides.length;
      slides.forEach((img, i) => img.classList.toggle("active", i === activeCampusScene));
      sceneBtns.forEach((btn, i) => btn.classList.toggle("active", i === activeCampusScene));
    }

    sceneBtns.forEach((btn) => {
      btn.addEventListener("click", () => setCampusScene(Number(btn.dataset.sceneBtn) || 0));
    });

    const showcaseEl = document.getElementById("campusShowcase");
    if (showcaseEl && slides.length > 1) {
      let paused = false;
      showcaseEl.addEventListener("mouseenter", () => { paused = true; });
      showcaseEl.addEventListener("mouseleave", () => { paused = false; });
      setInterval(() => {
        if (!paused && !document.hidden) setCampusScene(activeCampusScene + 1);
      }, 7500);
    }

    const campusZoomBtn = document.getElementById("campusZoomBtn");
    if (campusZoomBtn) {
      campusZoomBtn.addEventListener("click", () => openLightbox(campusArtworks, activeCampusScene));
    }

    document.querySelectorAll(".campus-postcard").forEach((card) => {
      card.addEventListener("click", () => {
        openLightbox(campusArtworks, Number(card.dataset.campusIdx) || 0);
      });
    });

    // Gallery buttons
    document.getElementById("refreshGalleryBtn").addEventListener("click", () => loadPage(true));
    document.getElementById("backToAlbumsBtn").addEventListener("click", () => {
      state.activeAlbum = null;
      renderAlbums(state.data.albums || [], state.data.driveError);
    });

    const editCoverShortcutBtn = document.getElementById("adminEditCoverShortcutBtn");
    if (editCoverShortcutBtn) {
      editCoverShortcutBtn.addEventListener("click", () => {
        if (state.activeAlbum) {
          sessionStorage.setItem("class505_pick_cover_folder", state.activeAlbum.folderId);
        }
        window.location.href = "admin.html#albums";
      });
    }

    const lbSetCoverBtn = document.getElementById("lightboxSetCoverBtn");
    if (lbSetCoverBtn) {
      lbSetCoverBtn.addEventListener("click", async () => {
        const p = state.lightboxPhotos[state.lightboxIndex];
        if (!state.activeAlbum || !p) return;
        try {
          await ClassAPI.updateAlbumCover(state.activeAlbum.folderId, p.thumbnailUrl, state.data);
          showToast(`已將此照片設為「${state.activeAlbum.displayTitle}」封面！`, "success");
          await loadPage(false);
        } catch (err) {
          showToast("設定封面失敗：" + err.message, "error");
        }
      });
    }

    // Honor / Work tabs
    const tabHonorBtn = document.getElementById("tabHonorBtn");
    const tabWorkBtn = document.getElementById("tabWorkBtn");
    tabHonorBtn.addEventListener("click", () => {
      tabHonorBtn.classList.add("active");
      tabWorkBtn.classList.remove("active");
      document.getElementById("honorGrid").style.display = "grid";
      document.getElementById("workGrid").style.display = "none";
    });
    tabWorkBtn.addEventListener("click", () => {
      tabWorkBtn.classList.add("active");
      tabHonorBtn.classList.remove("active");
      document.getElementById("workGrid").style.display = "grid";
      document.getElementById("honorGrid").style.display = "none";
    });

    // Calendar filter
    document.getElementById("calendarFilter").addEventListener("change", () => {
      if (state.data) renderCalendar(state.data.calendar || []);
    });

    // Detail Modal
    document.getElementById("detailModalClose").addEventListener("click", closeDetailModal);
    document.getElementById("detailModal").addEventListener("click", (e) => {
      if (e.target.id === "detailModal") closeDetailModal();
    });

    // Lightbox controls & keyboard / swipe
    document.getElementById("lightboxClose").addEventListener("click", closeLightbox);
    document.getElementById("lightboxPrev").addEventListener("click", () => stepLightbox(-1));
    document.getElementById("lightboxNext").addEventListener("click", () => stepLightbox(1));
    document.getElementById("lightbox").addEventListener("click", (e) => {
      if (e.target.id === "lightbox") closeLightbox();
    });

    let touchStartX = 0;
    const lb = document.getElementById("lightbox");
    lb.addEventListener("touchstart", (e) => {
      touchStartX = e.changedTouches[0].screenX;
    });
    lb.addEventListener("touchend", (e) => {
      const diff = e.changedTouches[0].screenX - touchStartX;
      if (Math.abs(diff) > 45) stepLightbox(diff > 0 ? -1 : 1);
    });

    document.addEventListener("keydown", (e) => {
      if (document.getElementById("lightbox").classList.contains("open")) {
        if (e.key === "Escape") closeLightbox();
        if (e.key === "ArrowLeft") stepLightbox(-1);
        if (e.key === "ArrowRight") stepLightbox(1);
      } else if (e.key === "Escape" && document.getElementById("detailModal").classList.contains("open")) {
        closeDetailModal();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    loadPage(false);
  });
})();
