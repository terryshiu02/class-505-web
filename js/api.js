/* ==========================================================================
   505 班級網頁 — 資料與雲端串接層 (GAS Cloud Mode + Local Demo Mode)
   ========================================================================== */

(function () {
  const LS_DATA_KEY = "class505_local_data_v1";
  const LS_PWD_KEY = "class505_demo_password_v1";
  const LS_GAS_URL_KEY = "class505_gas_api_url_v1";
  const SS_TOKEN_KEY = "class505_admin_token_v1";

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getGasUrl() {
    const override = (localStorage.getItem(LS_GAS_URL_KEY) || "").trim();
    if (override) return override;
    return (window.CLASS_CONFIG && window.CLASS_CONFIG.GAS_API_URL || "").trim();
  }

  function setGasUrl(url) {
    const clean = (url || "").trim();
    if (clean) {
      localStorage.setItem(LS_GAS_URL_KEY, clean);
    } else {
      localStorage.removeItem(LS_GAS_URL_KEY);
    }
  }

  function isCloudMode() {
    return Boolean(getGasUrl());
  }

  function getToken() {
    return sessionStorage.getItem(SS_TOKEN_KEY) || "";
  }

  function setToken(token) {
    if (token) sessionStorage.setItem(SS_TOKEN_KEY, token);
    else sessionStorage.removeItem(SS_TOKEN_KEY);
  }

  // 解析各種 Google Drive 網址或純資料夾 ID，抽出正確 ID
  function extractDriveId(input) {
    const str = (input || "").trim();
    if (!str) return "";
    const folderMatch = str.match(/\/folders\/([a-zA-Z0-9_-]+)/);
    if (folderMatch) return folderMatch[1];
    const fileMatch = str.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch) return fileMatch[1];
    const idParam = str.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (idParam) return idParam[1];
    return str;
  }

  // 將 Google Drive 檔案連結轉成可嵌入網頁的縮圖網址
  function normalizeImageUrl(url, size = 1200) {
    const str = (url || "").trim();
    if (!str) return "";
    if (str.startsWith("data:") || str.startsWith("blob:")) return str;
    if (str.includes("drive.google.com/file/d/") || str.includes("drive.google.com/open?")) {
      const id = extractDriveId(str);
      if (id) return `https://drive.google.com/thumbnail?id=${id}&sz=w${size}`;
    }
    return str;
  }

  // 圖片載入失敗時，自動在 drive thumbnail 與 lh3.googleusercontent 之間切換備援
  function getFallbackImageUrl(photo) {
    if (!photo || !photo.id) return "";
    return `https://lh3.googleusercontent.com/d/${photo.id}=w1200`;
  }

  // ---------- Local Demo Store ----------
  const LEGACY_DRIVE_IDS = ["1gT_cqaFtMIncm5S-7OHKWUH0q6wu1z88"];

  function loadLocalStore() {
    try {
      const raw = localStorage.getItem(LS_DATA_KEY);
      if (raw) {
        let migratedRaw = raw;
        const currentDefaultId = window.CLASS_CONFIG.DEFAULT_DRIVE_FOLDER_ID;
        LEGACY_DRIVE_IDS.forEach((oldId) => {
          if (oldId && oldId !== currentDefaultId && migratedRaw.includes(oldId)) {
            migratedRaw = migratedRaw.split(oldId).join(currentDefaultId);
          }
        });
        migratedRaw = migratedRaw.split("drive.google.com/drive/u/0/folders/").join("drive.google.com/drive/folders/");
        const parsed = JSON.parse(migratedRaw);
        let dirty = migratedRaw !== raw;
        // 確保 settings 自動補齊新增的預設欄位（例如首頁倒數計時器），並同步最新預設導師的話版本
        if (parsed.settings) {
          const defSettings = deepClone(window.CLASS_CONFIG.DEFAULT_DATA.settings);
          Object.keys(defSettings).forEach((k) => {
            if (parsed.settings[k] === undefined) {
              parsed.settings[k] = defSettings[k];
              dirty = true;
            }
          });
          if (
            defSettings.teacherMessageSyncRev &&
            parsed._syncedTeacherMsgRev !== defSettings.teacherMessageSyncRev
          ) {
            parsed.settings.teacherMessage = defSettings.teacherMessage;
            parsed.settings.teacherMessageSyncRev = defSettings.teacherMessageSyncRev;
            parsed._syncedTeacherMsgRev = defSettings.teacherMessageSyncRev;
            dirty = true;
          }
        }
        // 自動將舊版範例課表升級為 115 學年度五信正式課表
        if (
          Array.isArray(parsed.timetable) &&
          parsed.timetable[0] &&
          parsed.timetable[0].mon === "國語" &&
          parsed.timetable[4] &&
          parsed.timetable[4].time === "13:30-14:10"
        ) {
          parsed.timetable = deepClone(window.CLASS_CONFIG.DEFAULT_DATA.timetable);
          dirty = true;
        }
        // 自動將舊版範例行事曆升級為新豐國小 115 學年度第一學期正式行事曆
        if (
          Array.isArray(parsed.calendar) &&
          parsed.calendar[0] &&
          parsed.calendar[0].id === "cal-1" &&
          parsed.calendar[0].title === "班級歲末感恩同樂會"
        ) {
          parsed.calendar = deepClone(window.CLASS_CONFIG.DEFAULT_DATA.calendar);
          dirty = true;
        }
        // 自動移除 2026-12-23（含）以前的舊展示聯絡簿，並同步新增/更新的正式聯絡簿項目
        if (Array.isArray(parsed.contactBooks)) {
          const beforeLen = parsed.contactBooks.length;
          parsed.contactBooks = parsed.contactBooks.filter(
            (c) => c && !["cb-1", "cb-2", "cb-3"].includes(c.id) && String(c.date || "") > "2026-12-23"
          );
          if (parsed.contactBooks.length !== beforeLen) {
            dirty = true;
          }
          const synced = new Set(parsed._syncedContactIds || []);
          const defaultCbs = window.CLASS_CONFIG.DEFAULT_DATA.contactBooks || [];
          defaultCbs.forEach((defCb) => {
            if (!defCb || !defCb.id) return;
            const syncKey = defCb.syncRev ? `${defCb.id}@${defCb.syncRev}` : defCb.id;
            if (!synced.has(syncKey)) {
              const existIdx = parsed.contactBooks.findIndex((c) => c.id === defCb.id || c.date === defCb.date);
              if (existIdx >= 0) {
                parsed.contactBooks[existIdx] = deepClone(defCb);
              } else {
                parsed.contactBooks.unshift(deepClone(defCb));
              }
              synced.add(syncKey);
              dirty = true;
            }
          });
          parsed._syncedContactIds = Array.from(synced);
        }
        // 自動移除最初的 3 本範例相簿，並同步新加入的真實雲端相簿
        if (Array.isArray(parsed.demoAlbums) && Array.isArray(parsed.albumMeta)) {
          const sampleIds = new Set(["demo-album-1", "demo-album-2", "demo-album-3"]);
          const beforeAlbLen = parsed.demoAlbums.length;
          const beforeMetaLen = parsed.albumMeta.length;
          parsed.demoAlbums = parsed.demoAlbums.filter((a) => a && !sampleIds.has(a.folderId));
          parsed.albumMeta = parsed.albumMeta.filter((m) => m && !sampleIds.has(m.folderId));
          if (parsed.demoAlbums.length !== beforeAlbLen || parsed.albumMeta.length !== beforeMetaLen) {
            dirty = true;
          }
          const syncedAlbums = new Set(parsed._syncedAlbumIds || []);
          const defAlbums = window.CLASS_CONFIG.DEFAULT_DATA.demoAlbums || [];
          const defMeta = window.CLASS_CONFIG.DEFAULT_DATA.albumMeta || [];
          defAlbums.forEach((da) => {
            if (!da || !da.folderId) return;
            const syncKey = da.syncRev ? `${da.folderId}@${da.syncRev}` : da.folderId;
            if (!syncedAlbums.has(syncKey)) {
              const existIdx = parsed.demoAlbums.findIndex((a) => a.folderId === da.folderId);
              if (existIdx >= 0) {
                parsed.demoAlbums[existIdx] = deepClone(da);
              } else {
                parsed.demoAlbums.unshift(deepClone(da));
              }
              const dm = defMeta.find((m) => m.folderId === da.folderId);
              if (dm) {
                const mIdx = parsed.albumMeta.findIndex((m) => m.folderId === da.folderId);
                if (mIdx >= 0) {
                  const prev = parsed.albumMeta[mIdx];
                  const prevCover = String(prev.coverUrl || "");
                  // 保留老師在後台手動指定的真實封面（僅清除舊版內嵌 SVG 佔位封面）
                  const keepCover = prevCover && !prevCover.startsWith("data:image/svg+xml") ? prevCover : (dm.coverUrl || "");
                  parsed.albumMeta[mIdx] = Object.assign({}, deepClone(dm), prev, { coverUrl: keepCover });
                } else {
                  parsed.albumMeta.unshift(deepClone(dm));
                }
              }
              if (parsed.settings && !String(da.folderId).startsWith("demo-")) {
                const curExtra = String(parsed.settings.extraDriveFolderIds || "")
                  .split(/[\n,]+/)
                  .map((s) => s.trim())
                  .filter(Boolean);
                if (!curExtra.includes(da.folderId)) {
                  curExtra.push(da.folderId);
                  parsed.settings.extraDriveFolderIds = curExtra.join(",");
                }
              }
              syncedAlbums.add(syncKey);
              dirty = true;
            }
          });
          parsed._syncedAlbumIds = Array.from(syncedAlbums);
        }
        if (dirty) {
          saveLocalStore(parsed);
        }
        return Object.assign(deepClone(window.CLASS_CONFIG.DEFAULT_DATA), parsed);
      }
    } catch (e) {
      console.warn("讀取本機資料失敗，回復預設值：", e);
    }
    const init = deepClone(window.CLASS_CONFIG.DEFAULT_DATA);
    if (init.settings && init.settings.teacherMessageSyncRev) {
      init._syncedTeacherMsgRev = init.settings.teacherMessageSyncRev;
    }
    saveLocalStore(init);
    return init;
  }

  function saveLocalStore(data) {
    localStorage.setItem(LS_DATA_KEY, JSON.stringify(data));
  }

  // 合併相簿原始資料與後台自訂設定 (albumMeta)
  function mergeAlbumsWithMeta(rawAlbums, albumMetaList, includeHidden = false) {
    const metaMap = new Map();
    (albumMetaList || []).forEach((m) => {
      if (m && m.folderId) metaMap.set(String(m.folderId), m);
    });

    const merged = (rawAlbums || []).map((alb, idx) => {
      const meta = metaMap.get(String(alb.folderId)) || {};
      const photos = alb.photos || [];
      const defaultCover = photos.length > 0 ? photos[0].thumbnailUrl : "";
      return {
        folderId: alb.folderId,
        folderName: alb.folderName || "未命名相簿",
        displayTitle: (meta.customTitle || "").trim() || alb.folderName || "未命名相簿",
        description: (meta.description || "").trim(),
        coverUrl: normalizeImageUrl(meta.coverUrl, 900) || defaultCover,
        customCoverUrl: meta.coverUrl || "",
        hidden: Boolean(meta.hidden),
        sortOrder: Number.isFinite(Number(meta.sortOrder)) ? Number(meta.sortOrder) : idx + 10,
        driveUrl: alb.driveUrl || `https://drive.google.com/drive/folders/${alb.folderId}`,
        updatedAt: alb.updatedAt || "",
        photoCount: photos.length,
        photos
      };
    });

    merged.sort((a, b) => a.sortOrder - b.sortOrder);
    return includeHidden ? merged : merged.filter((a) => !a.hidden);
  }

  // ---------- GAS Network Helpers ----------
  async function gasGet(params = {}) {
    const base = getGasUrl();
    const qs = new URLSearchParams(params).toString();
    const url = qs ? `${base}${base.includes("?") ? "&" : "?"}${qs}` : base;
    const res = await fetch(url, { method: "GET", redirect: "follow" });
    if (!res.ok) throw new Error(`HTTP 錯誤 (${res.status})`);
    const json = await res.json();
    if (json && json.ok === false) {
      throw new Error(json.error || "雲端 API 回傳錯誤");
    }
    return json;
  }

  async function gasPost(payload) {
    const base = getGasUrl();
    const body = Object.assign({ token: getToken() }, payload);
    // 使用 text/plain 避免觸發 GAS 不支援的 CORS Preflight OPTIONS
    const res = await fetch(base, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error(`HTTP 錯誤 (${res.status})`);
    const json = await res.json();
    if (json && json.ok === false) {
      if (json.code === "UNAUTHORIZED") {
        setToken("");
      }
      throw new Error(json.error || "雲端寫入失敗");
    }
    return json;
  }

  // ---------- Client-side Image Compression for Fast Drive Upload ----------
  function compressImageFile(file, maxDimension = 1600, quality = 0.84) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("無法讀取圖片檔案"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("不支援的圖片格式"));
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width >= height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          const mimeType = file.type === "image/png" ? "image/png" : "image/jpeg";
          const dataUrl = canvas.toDataURL(mimeType, quality);
          const base64Data = dataUrl.split(",")[1];
          resolve({
            dataUrl,
            base64Data,
            mimeType,
            width,
            height,
            fileName: file.name
          });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // ---------- Public Unified API ----------
  const ClassAPI = {
    isCloudMode,
    getGasUrl,
    setGasUrl,
    getToken,
    setToken,
    extractDriveId,
    normalizeImageUrl,
    getFallbackImageUrl,
    compressImageFile,

    async testConnection(customUrl) {
      const url = (customUrl || getGasUrl()).trim();
      if (!url) throw new Error("請先輸入 Google Apps Script 網路應用程式網址");
      const sep = url.includes("?") ? "&" : "?";
      const res = await fetch(`${url}${sep}action=ping`, { method: "GET", redirect: "follow" });
      if (!res.ok) throw new Error(`連線失敗 (HTTP ${res.status})`);
      const json = await res.json();
      if (!json || json.ok !== true) {
        throw new Error(json && json.error ? json.error : "回應格式不正確，請確認部署權限設為「所有人」");
      }
      return json;
    },

    async getAllData({ forceRefresh = false, includeHiddenAlbums = false } = {}) {
      if (isCloudMode()) {
        const res = await gasGet({
          action: "getAll",
          refresh: forceRefresh ? "1" : "0"
        });
        const data = res.data || {};
        const albums = mergeAlbumsWithMeta(data.albums || [], data.albumMeta || [], includeHiddenAlbums);
        return {
          mode: "cloud",
          settings: Object.assign(deepClone(window.CLASS_CONFIG.DEFAULT_DATA.settings), data.settings || {}),
          announcements: data.announcements || [],
          contactBooks: data.contactBooks || [],
          honors: data.honors || [],
          works: data.works || [],
          timetable: (data.timetable && data.timetable.length) ? data.timetable : deepClone(window.CLASS_CONFIG.DEFAULT_DATA.timetable),
          calendar: data.calendar || [],
          links: data.links || [],
          albumMeta: data.albumMeta || [],
          albums,
          rawAlbums: data.albums || [],
          driveError: data.driveError || ""
        };
      }

      const local = loadLocalStore();
      const albums = mergeAlbumsWithMeta(local.demoAlbums || [], local.albumMeta || [], includeHiddenAlbums);
      return {
        mode: "demo",
        settings: local.settings,
        announcements: local.announcements,
        contactBooks: local.contactBooks,
        honors: local.honors,
        works: local.works,
        timetable: local.timetable,
        calendar: local.calendar,
        links: local.links,
        albumMeta: local.albumMeta,
        albums,
        rawAlbums: local.demoAlbums || [],
        driveError: ""
      };
    },

    async login(password) {
      if (isCloudMode()) {
        const res = await gasPost({ action: "login", password });
        setToken(res.token);
        return { ok: true, mode: "cloud" };
      }
      const savedPwd = localStorage.getItem(LS_PWD_KEY) || window.CLASS_CONFIG.DEFAULT_DEMO_PASSWORD;
      if (password !== savedPwd) {
        throw new Error("密碼不正確（展示模式預設密碼為 505admin）");
      }
      setToken("demo-token-" + Date.now());
      return { ok: true, mode: "demo" };
    },

    logout() {
      setToken("");
    },

    async saveCollection(collectionName, items) {
      if (isCloudMode()) {
        return gasPost({
          action: "saveCollection",
          collection: collectionName,
          items
        });
      }
      const local = loadLocalStore();
      local[collectionName] = items;
      saveLocalStore(local);
      return { ok: true };
    },

    async saveSettings(settings) {
      if (isCloudMode()) {
        return gasPost({
          action: "saveSettings",
          settings
        });
      }
      const local = loadLocalStore();
      local.settings = settings;
      saveLocalStore(local);
      return { ok: true };
    },

    async changePassword(currentPassword, newPassword) {
      if (!newPassword || newPassword.length < 4) {
        throw new Error("新密碼至少需要 4 個字元");
      }
      if (isCloudMode()) {
        return gasPost({
          action: "changePassword",
          currentPassword,
          newPassword
        });
      }
      const savedPwd = localStorage.getItem(LS_PWD_KEY) || window.CLASS_CONFIG.DEFAULT_DEMO_PASSWORD;
      if (currentPassword !== savedPwd) {
        throw new Error("目前的密碼輸入不正確");
      }
      localStorage.setItem(LS_PWD_KEY, newPassword);
      return { ok: true };
    },

    async createDriveAlbum(folderName, parentFolderId) {
      const cleanName = (folderName || "").trim();
      if (!cleanName) throw new Error("請輸入新相簿名稱");

      if (isCloudMode()) {
        return gasPost({
          action: "createAlbumFolder",
          folderName: cleanName,
          parentFolderId: extractDriveId(parentFolderId)
        });
      }

      const local = loadLocalStore();
      const newFolder = {
        folderId: "demo-album-" + Date.now(),
        folderName: cleanName,
        driveUrl: `https://drive.google.com/drive/folders/${local.settings.driveFolderId}`,
        updatedAt: new Date().toISOString().slice(0, 10),
        photos: []
      };
      local.demoAlbums = [newFolder, ...(local.demoAlbums || [])];
      saveLocalStore(local);
      return { ok: true, folder: newFolder };
    },

    async linkExistingDriveAlbum({ title, folderUrlOrId, description = "" }, currentData) {
      const cleanTitle = (title || "").trim();
      const folderId = extractDriveId(folderUrlOrId);
      if (!cleanTitle) throw new Error("請輸入相簿名稱");
      if (!folderId) throw new Error("請輸入有效的 Google Drive 資料夾網址或 ID");

      if (isCloudMode()) {
        const s = Object.assign({}, (currentData && currentData.settings) || {});
        const extra = String(s.extraDriveFolderIds || "")
          .split(/[\n,]+/)
          .map((x) => extractDriveId(x))
          .filter(Boolean);
        if (!extra.includes(folderId)) extra.push(folderId);
        s.extraDriveFolderIds = extra.join(",");
        await gasPost({ action: "saveSettings", settings: s });

        const metaList = ((currentData && currentData.albumMeta) || []).slice();
        const existIdx = metaList.findIndex((m) => m.folderId === folderId);
        const metaItem = {
          folderId,
          customTitle: cleanTitle,
          description: (description || "").trim(),
          coverUrl: existIdx >= 0 ? (metaList[existIdx].coverUrl || "") : "",
          hidden: false,
          sortOrder: 0
        };
        if (existIdx >= 0) metaList[existIdx] = metaItem;
        else metaList.unshift(metaItem);
        await gasPost({ action: "saveCollection", collection: "albumMeta", items: metaList });
        return { ok: true, folderId };
      }

      const local = loadLocalStore();
      const newFolder = {
        folderId,
        folderName: cleanTitle,
        driveUrl: `https://drive.google.com/drive/folders/${folderId}`,
        updatedAt: new Date().toISOString().slice(0, 10),
        photos: []
      };
      const existAlb = (local.demoAlbums || []).findIndex((a) => a.folderId === folderId);
      if (existAlb >= 0) local.demoAlbums[existAlb] = Object.assign({}, local.demoAlbums[existAlb], newFolder);
      else local.demoAlbums = [newFolder, ...(local.demoAlbums || [])];

      const existMeta = (local.albumMeta || []).findIndex((m) => m.folderId === folderId);
      const metaObj = {
        folderId,
        customTitle: cleanTitle,
        description: (description || "").trim(),
        coverUrl: existMeta >= 0 ? (local.albumMeta[existMeta].coverUrl || "") : "",
        hidden: false,
        sortOrder: 0
      };
      if (existMeta >= 0) local.albumMeta[existMeta] = metaObj;
      else local.albumMeta = [metaObj, ...(local.albumMeta || [])];

      const extra = String((local.settings && local.settings.extraDriveFolderIds) || "")
        .split(/[\n,]+/)
        .map((x) => extractDriveId(x))
        .filter(Boolean);
      if (!extra.includes(folderId)) extra.push(folderId);
      if (local.settings) local.settings.extraDriveFolderIds = extra.join(",");

      saveLocalStore(local);
      return { ok: true, folderId };
    },

    async updateAlbumCover(folderId, coverUrl, currentData) {
      const targetId = String(folderId || "").trim();
      if (!targetId) throw new Error("缺少相簿資料夾 ID");
      const normalizedCover = (coverUrl || "").trim() ? normalizeImageUrl(coverUrl, 1000) : "";

      const baseMeta = (currentData && Array.isArray(currentData.albumMeta))
        ? deepClone(currentData.albumMeta)
        : (isCloudMode() ? [] : deepClone(loadLocalStore().albumMeta || []));

      const idx = baseMeta.findIndex((m) => String(m.folderId) === targetId);
      if (idx >= 0) {
        baseMeta[idx].coverUrl = normalizedCover;
      } else {
        const alb = ((currentData && currentData.albums) || []).find((a) => String(a.folderId) === targetId);
        baseMeta.push({
          folderId: targetId,
          customTitle: alb ? alb.displayTitle : "",
          description: alb ? alb.description : "",
          coverUrl: normalizedCover,
          hidden: false,
          sortOrder: 0
        });
      }

      await this.saveCollection("albumMeta", baseMeta);
      return { ok: true, coverUrl: normalizedCover, albumMeta: baseMeta };
    },

    async uploadPhotoToDrive({ folderId, fileName, mimeType, base64Data, dataUrl }) {
      if (isCloudMode()) {
        return gasPost({
          action: "uploadPhoto",
          folderId: extractDriveId(folderId),
          fileName,
          mimeType,
          base64Data
        });
      }

      const local = loadLocalStore();
      const target = (local.demoAlbums || []).find((a) => a.folderId === folderId) || local.demoAlbums[0];
      if (!target) throw new Error("找不到目標相簿");
      const newPhoto = {
        id: "demo-photo-" + Date.now() + Math.random().toString(36).slice(2, 6),
        name: fileName,
        thumbnailUrl: dataUrl,
        fullUrl: dataUrl,
        viewUrl: target.driveUrl,
        dateCreated: new Date().toISOString().slice(0, 10)
      };
      target.photos.unshift(newPhoto);
      target.updatedAt = newPhoto.dateCreated;
      saveLocalStore(local);
      return { ok: true, photo: newPhoto };
    },

    resetDemoData() {
      localStorage.removeItem(LS_DATA_KEY);
      localStorage.removeItem(LS_PWD_KEY);
    },

    exportLocalBackup(data) {
      const payload = {
        exportedAt: new Date().toISOString(),
        settings: data.settings,
        announcements: data.announcements,
        contactBooks: data.contactBooks,
        honors: data.honors,
        works: data.works,
        timetable: data.timetable,
        calendar: data.calendar,
        links: data.links,
        albumMeta: data.albumMeta
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `505班級網頁備份_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  // 共用 Toast 通知工具
  window.showToast = function (message, type = "info") {
    let container = document.getElementById("toastContainer");
    if (!container) {
      container = document.createElement("div");
      container.id = "toastContainer";
      container.className = "toast-container";
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    const icon = type === "success" ? "✅" : type === "error" ? "⚠️" : "💬";
    toast.innerHTML = `<span>${icon}</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(8px)";
      toast.style.transition = "0.2s ease";
      setTimeout(() => toast.remove(), 220);
    }, 3200);
  };

  window.escapeHtml = function (str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  window.ClassAPI = ClassAPI;
})();
