/**
 * ============================================================================
 * 新豐國小 505 班級網頁 — Google Apps Script 後端 API (Code.gs)
 * ============================================================================
 * 功能包含：
 * 1. 自動串接 Google Drive 相簿資料夾（支援子資料夾自動分類、額外資料夾掛載）
 * 2. 後台直接建立新相簿資料夾、上傳照片至 Google Drive 並自動開啟檢視權限
 * 3. 使用 Google 試算表 (ClassDB) 儲存公告、聯絡簿、榮譽榜、作品、課表、行事曆、連結與設定
 * 4. 雜湊密碼驗證與 Session Token 機制（預設密碼：505admin，登入後請立即修改）
 *
 * 部署方式：
 * 1. 建立一份新的 Google 試算表 → 點選上方「擴充功能」→「Apps Script」
 * 2. 將此檔案內容完整貼上取代原有程式碼 → 按 Ctrl+S 儲存
 * 3. 點選右上角「部署」→「新增部署作業」→ 類型選「網路應用程式」
 *    - 執行身分：「我」(Me)
 *    - 誰可以存取：「所有人」(Anyone)
 * 4. 完成授權後複製「網路應用程式網址」，貼入 js/config.js 的 GAS_API_URL 或後台設定即可！
 */

var API_VERSION = "1.0.0";
var DEFAULT_DRIVE_FOLDER_ID = "1D2_pVGxUd02Rmx6_GaTYcm0iuitmzGHT";
var DEFAULT_ADMIN_PASSWORD = "505admin";
var DB_SHEET_NAME = "ClassDB";
var ALBUM_CACHE_KEY = "CLASS505_ALBUMS_CACHE_V1";
var ALBUM_CACHE_TTL_SEC = 300; // 相簿快取 5 分鐘，加快前台載入
var TOKEN_TTL_SEC = 21600;     // 後台登入有效時間 6 小時

var ALLOWED_COLLECTIONS = [
  "announcements",
  "contactBooks",
  "honors",
  "works",
  "timetable",
  "calendar",
  "links",
  "albumMeta"
];

/* --------------------------------------------------------------------------
 * HTTP Entrypoints
 * -------------------------------------------------------------------------- */

function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    var action = params.action || "getAll";

    if (action === "ping") {
      getOrCreateDbSheet();
      return jsonResponse({
        ok: true,
        version: API_VERSION,
        timestamp: new Date().toISOString()
      });
    }

    if (action === "getAll") {
      var forceRefresh = params.refresh === "1";
      return jsonResponse({
        ok: true,
        data: buildFullPayload(forceRefresh)
      });
    }

    return jsonResponse({ ok: false, error: "不支援的 GET 指令：" + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || String(err) });
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: "缺少 POST 資料內容" });
    }
    var body = JSON.parse(e.postData.contents);
    var action = body.action || "";

    // 登入驗證（不需 token）
    if (action === "login") {
      return handleLogin(body.password || "");
    }

    // 其餘寫入操作均需驗證管理者 token
    if (!verifyToken(body.token)) {
      return jsonResponse({
        ok: false,
        code: "UNAUTHORIZED",
        error: "登入已逾時或未授權，請重新登入後台"
      });
    }

    if (action === "saveCollection") {
      var col = body.collection;
      if (ALLOWED_COLLECTIONS.indexOf(col) === -1) {
        return jsonResponse({ ok: false, error: "無效的資料集合名稱：" + col });
      }
      writeDbValue(col, body.items || []);
      return jsonResponse({ ok: true });
    }

    if (action === "saveSettings") {
      var settings = body.settings || {};
      writeDbValue("settings", settings);
      clearAlbumCache();
      return jsonResponse({ ok: true });
    }

    if (action === "changePassword") {
      return handleChangePassword(body.currentPassword || "", body.newPassword || "");
    }

    if (action === "createAlbumFolder") {
      return handleCreateAlbumFolder(body.folderName || "", body.parentFolderId || "");
    }

    if (action === "uploadPhoto") {
      return handleUploadPhoto(body);
    }

    return jsonResponse({ ok: false, error: "不支援的 POST 指令：" + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || String(err) });
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/* --------------------------------------------------------------------------
 * Authentication (SHA-256 Salted Hash + CacheService Token)
 * -------------------------------------------------------------------------- */

function getPasswordSalt() {
  var props = PropertiesService.getScriptProperties();
  var salt = props.getProperty("ADMIN_PWD_SALT");
  if (!salt) {
    salt = Utilities.getUuid();
    props.setProperty("ADMIN_PWD_SALT", salt);
  }
  return salt;
}

function hashPassword(plainText) {
  var salt = getPasswordSalt();
  var rawBytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    salt + "::" + String(plainText),
    Utilities.Charset.UTF_8
  );
  return rawBytes.map(function (b) {
    var v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? "0" + v : v;
  }).join("");
}

function getStoredPasswordHash() {
  var props = PropertiesService.getScriptProperties();
  var stored = props.getProperty("ADMIN_PWD_HASH");
  if (!stored) {
    stored = hashPassword(DEFAULT_ADMIN_PASSWORD);
    props.setProperty("ADMIN_PWD_HASH", stored);
  }
  return stored;
}

function handleLogin(password) {
  if (hashPassword(password) !== getStoredPasswordHash()) {
    return jsonResponse({ ok: false, error: "後台管理密碼不正確" });
  }
  var token = Utilities.getUuid() + "-" + Date.now();
  CacheService.getScriptCache().put("TOKEN_" + token, "1", TOKEN_TTL_SEC);
  return jsonResponse({ ok: true, token: token });
}

function verifyToken(token) {
  if (!token) return false;
  return CacheService.getScriptCache().get("TOKEN_" + token) === "1";
}

function handleChangePassword(currentPassword, newPassword) {
  if (hashPassword(currentPassword) !== getStoredPasswordHash()) {
    return jsonResponse({ ok: false, error: "目前密碼不正確" });
  }
  if (!newPassword || String(newPassword).length < 4) {
    return jsonResponse({ ok: false, error: "新密碼至少需要 4 個字元" });
  }
  PropertiesService.getScriptProperties().setProperty("ADMIN_PWD_HASH", hashPassword(newPassword));
  return jsonResponse({ ok: true });
}

/* --------------------------------------------------------------------------
 * Google Sheets Database (Auto-initialized)
 * -------------------------------------------------------------------------- */

function getSpreadsheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss) return ss;

  // 若是獨立建立的 Apps Script，自動建立並綁定一份試算表
  var props = PropertiesService.getScriptProperties();
  var ssId = props.getProperty("DB_SPREADSHEET_ID");
  if (ssId) {
    try {
      return SpreadsheetApp.openById(ssId);
    } catch (e) {}
  }
  ss = SpreadsheetApp.create("505班級網頁資料庫");
  props.setProperty("DB_SPREADSHEET_ID", ss.getId());
  return ss;
}

function getOrCreateDbSheet() {
  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName(DB_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(DB_SHEET_NAME);
    sheet.appendRow(["Key", "JsonData", "UpdatedAt"]);
    seedDefaultDatabase(sheet);
  }
  return sheet;
}

function seedDefaultDatabase(sheet) {
  var defaults = getDefaultSeedData();
  var now = new Date().toISOString();
  Object.keys(defaults).forEach(function (key) {
    sheet.appendRow([key, JSON.stringify(defaults[key]), now]);
  });
}

function readAllDbValues() {
  var sheet = getOrCreateDbSheet();
  var lastRow = sheet.getLastRow();
  var map = {};
  if (lastRow >= 2) {
    var rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
    rows.forEach(function (row) {
      var key = String(row[0] || "").trim();
      var raw = String(row[1] || "").trim();
      if (key && raw) {
        try {
          map[key] = JSON.parse(raw);
        } catch (e) {}
      }
    });
  }
  var defaults = getDefaultSeedData();
  Object.keys(defaults).forEach(function (k) {
    if (map[k] === undefined) {
      map[k] = defaults[k];
    }
  });
  return map;
}

function writeDbValue(key, value) {
  var sheet = getOrCreateDbSheet();
  var lastRow = sheet.getLastRow();
  var jsonStr = JSON.stringify(value);
  var now = new Date().toISOString();

  if (lastRow >= 2) {
    var keys = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < keys.length; i++) {
      if (String(keys[i][0]).trim() === key) {
        sheet.getRange(i + 2, 2, 1, 2).setValues([[jsonStr, now]]);
        return;
      }
    }
  }
  sheet.appendRow([key, jsonStr, now]);
}

/* --------------------------------------------------------------------------
 * Google Drive Album Reader, Folder Creator & Photo Uploader
 * -------------------------------------------------------------------------- */

function clearAlbumCache() {
  try {
    CacheService.getScriptCache().remove(ALBUM_CACHE_KEY);
  } catch (e) {}
}

function buildFullPayload(forceRefresh) {
  var db = readAllDbValues();
  var settings = db.settings || {};
  var rootFolderId = extractDriveId(settings.driveFolderId || DEFAULT_DRIVE_FOLDER_ID);
  var extraIds = String(settings.extraDriveFolderIds || "")
    .split(/[\n,]+/)
    .map(extractDriveId)
    .filter(function (id) { return Boolean(id); });

  var driveResult = loadDriveAlbums(rootFolderId, extraIds, forceRefresh);

  return {
    settings: settings,
    announcements: db.announcements || [],
    contactBooks: db.contactBooks || [],
    honors: db.honors || [],
    works: db.works || [],
    timetable: db.timetable || [],
    calendar: db.calendar || [],
    links: db.links || [],
    albumMeta: db.albumMeta || [],
    albums: driveResult.albums,
    driveError: driveResult.error || ""
  };
}

function extractDriveId(input) {
  var s = String(input || "").trim();
  if (!s) return "";
  var m = s.match(/\/folders\/([a-zA-Z0-9_-]+)/) || s.match(/\/d\/([a-zA-Z0-9_-]+)/) || s.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return m ? m[1] : s;
}

function loadDriveAlbums(rootFolderId, extraFolderIds, forceRefresh) {
  var cache = CacheService.getScriptCache();
  if (!forceRefresh) {
    try {
      var cached = cache.get(ALBUM_CACHE_KEY);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (e) {}
  }

  var albums = [];
  var errors = [];
  var seenFolderIds = {};

  function collectImagesFromFolder(folder) {
    var photos = [];
    var files = folder.getFiles();
    while (files.hasNext()) {
      var file = files.next();
      if (file.isTrashed()) continue;
      var mime = file.getMimeType() || "";
      if (mime.indexOf("image/") !== 0) continue;

      var fid = file.getId();
      var created = file.getDateCreated();
      photos.push({
        id: fid,
        name: file.getName(),
        mimeType: mime,
        thumbnailUrl: "https://drive.google.com/thumbnail?id=" + fid + "&sz=w800",
        fullUrl: "https://drive.google.com/thumbnail?id=" + fid + "&sz=w2000",
        viewUrl: "https://drive.google.com/file/d/" + fid + "/view",
        dateCreated: Utilities.formatDate(created, "Asia/Taipei", "yyyy-MM-dd"),
        _ts: created.getTime()
      });
    }
    photos.sort(function (a, b) { return b._ts - a._ts; });
    return photos.map(function (p) {
      delete p._ts;
      return p;
    });
  }

  function appendFolderAsAlbum(folder, includeEmpty) {
    var fid = folder.getId();
    if (seenFolderIds[fid]) return;
    seenFolderIds[fid] = true;

    var photos = collectImagesFromFolder(folder);
    if (!includeEmpty && photos.length === 0) return;

    var updated = folder.getLastUpdated();
    albums.push({
      folderId: fid,
      folderName: folder.getName(),
      driveUrl: "https://drive.google.com/drive/folders/" + fid,
      updatedAt: Utilities.formatDate(updated, "Asia/Taipei", "yyyy-MM-dd"),
      photos: photos
    });
  }

  // 1. 掃描主根資料夾：子資料夾各成為一本相簿；根目錄若有直接放照片也整理為一本相簿
  if (rootFolderId) {
    try {
      var rootFolder = DriveApp.getFolderById(rootFolderId);

      // 子資料夾（每一個子資料夾 = 一本相簿，即使是新建空資料夾也顯示方便後台上傳）
      var subFolders = rootFolder.getFolders();
      var subList = [];
      while (subFolders.hasNext()) {
        var sf = subFolders.next();
        if (!sf.isTrashed()) subList.push(sf);
      }
      subList.sort(function (a, b) {
        return b.getLastUpdated().getTime() - a.getLastUpdated().getTime();
      });
      subList.forEach(function (sf) {
        appendFolderAsAlbum(sf, true);
      });

      // 根資料夾直屬照片（有照片才顯示，避免空相簿重複）
      appendFolderAsAlbum(rootFolder, false);
    } catch (err) {
      errors.push("無法讀取主資料夾 (" + rootFolderId + ")：" + err.message);
    }
  }

  // 2. 掃描額外掛載的資料夾
  (extraFolderIds || []).forEach(function (eid) {
    try {
      var ef = DriveApp.getFolderById(eid);
      appendFolderAsAlbum(ef, true);
    } catch (err) {
      errors.push("無法讀取額外資料夾 (" + eid + ")：" + err.message);
    }
  });

  var result = {
    albums: albums,
    error: errors.join("；")
  };

  try {
    cache.put(ALBUM_CACHE_KEY, JSON.stringify(result), ALBUM_CACHE_TTL_SEC);
  } catch (e) {
    // 超過 CacheService 單筆 100KB 上限時自動略過快取
  }

  return result;
}

function handleCreateAlbumFolder(folderName, parentFolderId) {
  var name = String(folderName || "").trim();
  if (!name) return jsonResponse({ ok: false, error: "相簿名稱不可為空" });

  var db = readAllDbValues();
  var rootId = extractDriveId(parentFolderId || (db.settings && db.settings.driveFolderId) || DEFAULT_DRIVE_FOLDER_ID);
  var parent = DriveApp.getFolderById(rootId);
  var newFolder = parent.createFolder(name);

  try {
    newFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {
    // 若學校網域限制公開分享，仍保留資料夾建立成功
  }

  clearAlbumCache();
  return jsonResponse({
    ok: true,
    folder: {
      folderId: newFolder.getId(),
      folderName: newFolder.getName(),
      driveUrl: "https://drive.google.com/drive/folders/" + newFolder.getId()
    }
  });
}

function handleUploadPhoto(body) {
  var folderId = extractDriveId(body.folderId || DEFAULT_DRIVE_FOLDER_ID);
  var fileName = String(body.fileName || ("photo_" + Date.now() + ".jpg")).trim();
  var mimeType = body.mimeType || "image/jpeg";
  var base64Data = body.base64Data || "";

  if (!base64Data) {
    return jsonResponse({ ok: false, error: "缺少圖片資料" });
  }

  var folder = DriveApp.getFolderById(folderId);
  var bytes = Utilities.base64Decode(base64Data);
  var blob = Utilities.newBlob(bytes, mimeType, fileName);
  var file = folder.createFile(blob);

  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {
    // 忽略部分教育網域共用權限限制
  }

  clearAlbumCache();
  var fid = file.getId();
  return jsonResponse({
    ok: true,
    photo: {
      id: fid,
      name: file.getName(),
      thumbnailUrl: "https://drive.google.com/thumbnail?id=" + fid + "&sz=w800",
      fullUrl: "https://drive.google.com/thumbnail?id=" + fid + "&sz=w2000",
      viewUrl: "https://drive.google.com/file/d/" + fid + "/view",
      dateCreated: Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd")
    }
  });
}

/* --------------------------------------------------------------------------
 * Default Seed Data (首次執行自動寫入試算表)
 * -------------------------------------------------------------------------- */

function getDefaultSeedData() {
  return {
    settings: {
      schoolName: "新豐國小",
      className: "五年五班",
      classCode: "505",
      academicYear: "115學年度",
      heroTitle: "歡迎來到 505 班的成長小天地",
      heroSubtitle: "記錄每一天的學習足跡、班級點滴與孩子們最燦爛的笑容。一起快樂學習、溫暖成長！",
      teacherName: "導師 老師",
      teacherTitle: "505 班導師",
      teacherAvatar: "🌱",
      teacherMessage: "親愛的家長您好：\n\n歡迎來到505班級網頁！這裡記錄了孩子們在校學習與成長的點滴。相簿中的照片皆是珍貴回憶，歡迎家長自行下載收藏，與家人分享精彩時刻。\n\n同時也溫馨提醒，為保護孩子的隱私與肖像權，照片僅供家庭留念，請勿隨意外流轉傳，更不可作為任何非法或不當用途。感謝您的配合，讓我們一起守護孩子健康快樂成長！",
      driveFolderId: DEFAULT_DRIVE_FOLDER_ID,
      extraDriveFolderIds: "1Cluai2H0FXHlrGvhpPyB0iOsAEE-5TCB,1tY4PFRQtNn6L8bxk_f2C7iGdx475T0UC,1UpJKmPuiF56AsIywn1tGsi1NNtnncVMj",
      countdownEnabled: true,
      countdownTitle: "期末考",
      countdownTarget: "2027-01-13T08:40",
      countdownNote: "每天複習一點點，穩扎穩打充滿信心！"
    },
    announcements: [
      {
        id: "ann-1",
        title: "【歡迎】505 班級網頁正式上線！",
        category: "重要提醒",
        date: Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd"),
        pinned: true,
        content: "親愛的家長您好：\n\n505 班級網頁正式啟用！您可以在這裡查看最新公告、每日聯絡簿、課表行事曆，以及與 Google 雲端硬碟同步的活動相簿。老師可由右上角登入後台隨時更新內容！"
      }
    ],
    contactBooks: [
      {
        id: "cb-20261230",
        date: "2026-12-30",
        weekday: "星期三",
        homework: [
          "數作(20)",
          "國L11成語甲上x3、甲x5、甲下x6",
          "聽寫訂簽x6 +簽名",
          "W4考國L10"
        ],
        bringItems: "",
        teacherNote: ""
      },
      {
        id: "cb-20261229",
        date: "2026-12-29",
        weekday: "星期二",
        homework: [
          "數習 102、103",
          "國習86-88",
          "日記：2026印象最深的事"
        ],
        bringItems: "",
        teacherNote: ""
      },
      {
        id: "cb-20261228",
        date: "2026-12-28",
        weekday: "星期一",
        homework: [
          "數習100、101",
          "乙本68-70",
          "(1)週二考國L12生字。(2)考數L9"
        ],
        bringItems: "",
        teacherNote: ""
      }
    ],
    honors: [
      {
        id: "hon-1",
        student: "505 全體同學",
        category: "團隊榮譽",
        medal: "🏆",
        award: "班級常規與整潔表現優良",
        date: Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd")
      }
    ],
    works: [],
    timetable: [
      { period: "第一節", time: "08:40-09:20", mon: "社會", tue: "體育", wed: "國語", thu: "自然", fri: "社會" },
      { period: "第二節", time: "09:30-10:10", mon: "數學", tue: "國語", wed: "數學", thu: "英語", fri: "國語" },
      { period: "第三節", time: "10:30-11:10", mon: "國語", tue: "數學", wed: "英語", thu: "數學", fri: "音樂" },
      { period: "第四節", time: "11:20-12:00", mon: "美術", tue: "數學", wed: "社會", thu: "國語", fri: "英語" },
      { period: "第五節", time: "13:20-14:00", mon: "自然", tue: "綜合", wed: "", thu: "鄉土", fri: "數學" },
      { period: "第六節", time: "14:10-14:50", mon: "自然", tue: "綜合", wed: "", thu: "資訊", fri: "體育" },
      { period: "第七節", time: "15:05-15:45", mon: "健康", tue: "音樂", wed: "", thu: "主題", fri: "閱讀" }
    ],
    calendar: [
      {
        id: "cal-115-1",
        date: "2026-12-21",
        title: "班際拔河競賽（三至六年級）",
        category: "班級活動",
        description: "12/21（一）～ 12/28（一）三至六年級班際拔河競賽"
      },
      {
        id: "cal-115-2",
        date: "2026-12-25",
        title: "行憲紀念日放假",
        category: "休假停課",
        description: "國定紀念日放假一天（星期五）"
      },
      {
        id: "cal-115-3",
        date: "2027-01-01",
        title: "元旦放假",
        category: "休假停課",
        description: "開國紀念日，全校放假一天（星期五）"
      },
      {
        id: "cal-115-4",
        date: "2027-01-06",
        title: "查閱作文簿",
        category: "班級活動",
        description: "學校定期查閱學生作文簿（星期三）"
      },
      {
        id: "cal-115-5",
        date: "2027-01-13",
        title: "第二次學習效果評量",
        category: "考試評量",
        description: "1/13（三）～ 1/14（四）第一學期第二次定期評量"
      },
      {
        id: "cal-115-6",
        date: "2027-01-20",
        title: "休業式（中午 12:00 放學）",
        category: "班級活動",
        description: "115學年度第一學期休業式，中午 12:00 放學（星期三）"
      }
    ],
    links: [
      {
        id: "lnk-1",
        title: "教育部因材網",
        url: "https://adl.edu.tw/",
        icon: "📚",
        category: "數位學習",
        description: "國語、數學、自然診斷與自主學習任務平台"
      },
      {
        id: "lnk-2",
        title: "均一教育平台",
        url: "https://www.junyiacademy.org/",
        icon: "🌱",
        category: "數位學習",
        description: "免費國小各科教學影片與互動練習題"
      },
      {
        id: "lnk-3",
        title: "Cool English 酷英網",
        url: "https://www.coolenglish.edu.tw/",
        icon: "🎧",
        category: "英語學習",
        description: "教育部英語聽說讀寫與遊戲化學習資源"
      },
      {
        id: "lnk-4",
        title: "班級 Google 雲端相簿",
        url: "https://drive.google.com/drive/folders/" + DEFAULT_DRIVE_FOLDER_ID,
        icon: "📷",
        category: "班級資源",
        description: "直接開啟 505 班專屬 Google Drive 相簿資料夾"
      }
    ],
    albumMeta: [
      {
        folderId: "1Cluai2H0FXHlrGvhpPyB0iOsAEE-5TCB",
        customTitle: "115-12月個人照",
        description: "505 班 12 月同學個人風采與笑容紀錄！",
        coverUrl: "",
        hidden: false,
        sortOrder: -2
      },
      {
        folderId: "1tY4PFRQtNn6L8bxk_f2C7iGdx475T0UC",
        customTitle: "115戶外教育-小人國",
        description: "505 班小人國戶外教育歡樂探索與美好回憶！",
        coverUrl: "",
        hidden: false,
        sortOrder: -1
      },
      {
        folderId: "1UpJKmPuiF56AsIywn1tGsi1NNtnncVMj",
        customTitle: "升上五年級的我",
        description: "記錄升上五年級的成長點滴與精彩校園生活！",
        coverUrl: "",
        hidden: false,
        sortOrder: 0
      }
    ]
  };
}
