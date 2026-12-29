/* ==========================================================================
   505 班級網頁 — 全域設定與預設資料 (Config & Demo Data)
   ========================================================================== */

(function () {
  // 產生清爽的內嵌 SVG 預覽圖（本機展示模式使用，離線也不會破圖）
  function makeIllustration(bg1, bg2, emoji, title, subtitle) {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${bg1}"/>
            <stop offset="100%" stop-color="${bg2}"/>
          </linearGradient>
        </defs>
        <rect width="800" height="520" fill="url(#g)"/>
        <circle cx="690" cy="95" r="85" fill="rgba(255,255,255,0.22)"/>
        <circle cx="110" cy="430" r="110" fill="rgba(255,255,255,0.18)"/>
        <rect x="44" y="44" width="712" height="432" rx="28" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-dasharray="8 8"/>
        <text x="400" y="235" text-anchor="middle" font-size="96">${emoji}</text>
        <text x="400" y="325" text-anchor="middle" font-family="Noto Sans TC, Microsoft JhengHei, sans-serif" font-size="34" font-weight="700" fill="#2E3A35">${title}</text>
        <text x="400" y="372" text-anchor="middle" font-family="Noto Sans TC, Microsoft JhengHei, sans-serif" font-size="20" fill="#4B5B54">${subtitle}</text>
      </svg>`;
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg.trim());
  }

  // 建立 Google Drive 真實照片物件（Google 縮圖伺服器會自動將 .HEIC 轉為瀏覽器相容 JPEG）
  function drivePhoto(id, name, dateCreated = "115學年度") {
    return {
      id,
      name,
      thumbnailUrl: `https://drive.google.com/thumbnail?id=${id}&sz=w800`,
      fullUrl: `https://drive.google.com/thumbnail?id=${id}&sz=w2000`,
      viewUrl: `https://drive.google.com/file/d/${id}/view`,
      dateCreated
    };
  }

  window.CLASS_CONFIG = {
    /**
     * 部署完 gas/Code.gs 後，將 Google Apps Script 網路應用程式網址貼到這裡，
     * 就能讓所有家長與學生直接讀取雲端試算表與 Google Drive 相簿！
     * 範例: "https://script.google.com/macros/s/AKfycbxxxxxxxxxxxx/exec"
     */
    GAS_API_URL: "",

    /**
     * 您的預設 Google Drive 相簿主資料夾 ID
     * 對應網址：https://drive.google.com/drive/folders/1D2_pVGxUd02Rmx6_GaTYcm0iuitmzGHT
     */
    DEFAULT_DRIVE_FOLDER_ID: "1D2_pVGxUd02Rmx6_GaTYcm0iuitmzGHT",

    /**
     * 本機展示模式預設後台密碼（正式上線請至後台「基本設定」修改）
     */
    DEFAULT_DEMO_PASSWORD: "505admin",

    /**
     * 預設展示資料（尚未連線 GAS 時使用，也作為首次初始化的範本）
     */
    DEFAULT_DATA: {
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
        teacherMessage:
          "親愛的 505 家長與小朋友們：\n\n歡迎來到我們的班級網頁！這裡會定期更新最新公告、每日聯絡簿、課表行事曆，以及連動 Google 雲端硬碟的班級相簿。\n\n希望透過這個溫馨的小空間，讓親師溝通更即時，也一起收藏孩子們在高年級的珍貴回憶！",
        driveFolderId: "1D2_pVGxUd02Rmx6_GaTYcm0iuitmzGHT",
        extraDriveFolderIds: "1tY4PFRQtNn6L8bxk_f2C7iGdx475T0UC,1UpJKmPuiF56AsIywn1tGsi1NNtnncVMj",
        countdownEnabled: true,
        countdownTitle: "期末考",
        countdownTarget: "2027-01-13T08:40",
        countdownNote: "每天複習一點點，穩扎穩打充滿信心！"
      },

      announcements: [
        {
          id: "ann-1",
          title: "【歡迎】505 班級網頁正式啟用！連動 Google 雲端相簿",
          category: "重要提醒",
          date: "2026-12-23",
          pinned: true,
          content:
            "親愛的家長您好：\n\n本學期 505 班級網頁正式上線！您可以在本網站查看每日聯絡簿、班級行事曆、榮譽榜，並直接瀏覽與 Google 雲端硬碟同步的活動相簿。\n\n建議將本網頁加入手機書籤或主畫面，方便隨時掌握班級最新動態！"
        },
        {
          id: "ann-2",
          title: "校外教學行前通知與注意事項",
          category: "活動通知",
          date: "2026-12-21",
          pinned: true,
          content:
            "下週五將舉辦五年級校外教學，請小朋友當天穿著學校運動服與好走的布鞋，並攜帶水壺、個人藥品、輕便雨衣及筆記本。\n\n預計上午 7:50 於教室集合點名，下午 15:40 返校放學。"
        },
        {
          id: "ann-3",
          title: "期末定期評量日程與複習範圍公告",
          category: "校務公告",
          date: "2026-12-18",
          pinned: false,
          content:
            "期末評量將於 1 月中旬舉行，各科複習進度已張貼於教室公佈欄，請提醒孩子每天安排 30 分鐘複習重點，保持規律作息與充足睡眠。"
        },
        {
          id: "ann-4",
          title: "營養午餐滿意度線上問卷填寫提醒",
          category: "表單繳交",
          date: "2026-12-15",
          pinned: false,
          content:
            "請各位家長協助於本週五前完成學校營養午餐滿意度問卷，讓學校持續提供更健康美味的餐點，感謝您的配合！"
        }
      ],

      contactBooks: [
        {
          id: "cb-20261229",
          syncRev: 2,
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
          syncRev: 2,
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
          award: "榮獲 12 月整潔與秩序競賽雙料優等",
          date: "2026-12-20"
        },
        {
          id: "hon-2",
          student: "林小晴",
          category: "競賽得獎",
          medal: "🎨",
          award: "校內寫生比賽高年級組 特優",
          date: "2026-12-16"
        },
        {
          id: "hon-3",
          student: "陳宇軒",
          category: "學習楷模",
          medal: "⭐",
          award: "閱讀小達人認證累積達 50 本",
          date: "2026-12-12"
        },
        {
          id: "hon-4",
          student: "張品妍",
          category: "友善天使",
          medal: "💛",
          award: "熱心協助同學整理圖書角與課業指導",
          date: "2026-12-09"
        }
      ],

      works: [
        {
          id: "wrk-1",
          title: "秋天的校園操場",
          student: "林小晴",
          subject: "美勞水彩",
          comment: "色彩層次溫暖自然，光影表現非常細膩！",
          imageUrl: makeIllustration("#FDEBD0", "#D5F5E3", "🎨", "秋天的校園操場", "水彩寫生作品範例")
        },
        {
          id: "wrk-2",
          title: "小小生態觀察筆記",
          student: "陳宇軒",
          subject: "自然探究",
          comment: "圖文並茂，詳細記錄校園蝴蝶與植物生長變化。",
          imageUrl: makeIllustration("#E8F8F5", "#D6EAF8", "🦋", "小小生態觀察筆記", "自然觀察紀錄範例")
        },
        {
          id: "wrk-3",
          title: "我的夢想飛行器",
          student: "王柏翰",
          subject: "創意作文",
          comment: "想像力豐富，段落結構清晰生動。",
          imageUrl: makeIllustration("#FEF9E7", "#EBF5FB", "✈️", "我的夢想飛行器", "國語創意寫作範例")
        }
      ],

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
          title: "PaGamO 素養學習",
          url: "https://www.pagamo.org/",
          icon: "🎮",
          category: "趣味練習",
          description: "透過答題佔領土地，快樂複習各科單元"
        },
        {
          id: "lnk-5",
          title: "國語辭典簡編本",
          url: "https://dict.concised.moe.edu.tw/",
          icon: "📖",
          category: "工具查詢",
          description: "教育部線上查生字筆順、部首與造詞好幫手"
        },
        {
          id: "lnk-6",
          title: "班級 Google 雲端相簿",
          url: "https://drive.google.com/drive/folders/1D2_pVGxUd02Rmx6_GaTYcm0iuitmzGHT",
          icon: "📷",
          category: "班級資源",
          description: "直接開啟 505 班專屬 Google Drive 相簿資料夾"
        }
      ],

      albumMeta: [
        {
          folderId: "1tY4PFRQtNn6L8bxk_f2C7iGdx475T0UC",
          syncRev: 1,
          customTitle: "115戶外教育-小人國",
          description: "505 班小人國戶外教育歡樂探索與美好回憶！",
          coverUrl: makeIllustration("#FDF3E1", "#EAF1E4", "🎡", "115戶外教育-小人國", "505 班雲端相簿"),
          hidden: false,
          sortOrder: -1
        },
        {
          folderId: "1UpJKmPuiF56AsIywn1tGsi1NNtnncVMj",
          syncRev: 2,
          customTitle: "升上五年級的我",
          description: "記錄升上五年級的成長點滴與精彩校園生活！",
          coverUrl: "",
          hidden: false,
          sortOrder: 0
        },
        {
          folderId: "demo-album-1",
          customTitle: "2026 秋季運動會精彩花絮",
          description: "大隊接力、趣味競賽與全班加油吶喊的熱血瞬間！（連結 GAS 後將自動顯示您雲端硬碟的真實資料夾）",
          coverUrl: "",
          hidden: false,
          sortOrder: 1
        },
        {
          folderId: "demo-album-2",
          customTitle: "自然課生態觀察與實驗日",
          description: "動手做顯微鏡觀察與校園植物寫生紀錄。",
          coverUrl: "",
          hidden: false,
          sortOrder: 2
        },
        {
          folderId: "demo-album-3",
          customTitle: "班級閱讀角與美勞作品展",
          description: "溫馨的午間共讀時光與創意美術成果分享。",
          coverUrl: "",
          hidden: false,
          sortOrder: 3
        }
      ],

      // 本機展示模式用的相簿（連線 GAS 後會由 Google Drive 即時掃描更新）
      demoAlbums: [
        {
          folderId: "1tY4PFRQtNn6L8bxk_f2C7iGdx475T0UC",
          syncRev: 1,
          folderName: "115戶外教育-小人國",
          driveUrl: "https://drive.google.com/drive/folders/1tY4PFRQtNn6L8bxk_f2C7iGdx475T0UC",
          updatedAt: "2026-12-29",
          photos: []
        },
        {
          folderId: "1UpJKmPuiF56AsIywn1tGsi1NNtnncVMj",
          syncRev: 2,
          folderName: "升上五年級的我",
          driveUrl: "https://drive.google.com/drive/folders/1UpJKmPuiF56AsIywn1tGsi1NNtnncVMj",
          updatedAt: "2026-12-29",
          photos: [
            drivePhoto("1Loep8WbSANsaTXG7iOV6QPY4Wp0FKLIy", "IMG_3629.HEIC"),
            drivePhoto("1WknsbHa7CwQ9quZbg_7HMkfA_5wgG8-3", "IMG_3631.HEIC"),
            drivePhoto("1oGSuEK8nwR6KRcHl7yFIiDYUm6g0D5pa", "IMG_3633.HEIC"),
            drivePhoto("1O6ZjIP5NsWFx5LhHYOc107-iBl1E3Cgu", "IMG_3635.HEIC"),
            drivePhoto("1SmtA43wOXE2LAnwKMlyXk_AFkVbh6B_M", "IMG_3637.HEIC"),
            drivePhoto("1vLRpXF1tjqke0PeDsmrWMJcxKLS5n23e", "IMG_3640.HEIC"),
            drivePhoto("1BMNFa4f7zK2WujU4H7_UAM8Q9fwyAWBd", "IMG_3641.HEIC"),
            drivePhoto("1-4bJruFYXxhMwVEcC0OL0T-7vuhmzkY_", "IMG_3644.HEIC"),
            drivePhoto("1G-DQwMSdFkSKWzD6z_uibNb66yQ8ZKxQ", "IMG_3646.HEIC"),
            drivePhoto("1z_1imNP1x6iw6lyMnvt7VBMsRxyDvvDi", "IMG_3649.HEIC"),
            drivePhoto("1aq1jMcUY_SHtkE5ThfiOSh2fOLTUJoY-", "IMG_3650.HEIC"),
            drivePhoto("1Wnb2myzCbHRo1nL-ndZFJtrmvngkTh0m", "IMG_3651.HEIC"),
            drivePhoto("1RFXWB3FU5cy-j-I3Ixet9LfKcVSAkB50", "IMG_3653.HEIC"),
            drivePhoto("1RWz4N3J-z00q4sP6ieCjxlY1it3A_quY", "IMG_3654.HEIC"),
            drivePhoto("1Aq7UyfJwTETejJA3cqe18Y953oz7Nofo", "IMG_3657.HEIC"),
            drivePhoto("1bBjk2N0yJK7tTFb2a9lmqSD8OMY36XIO", "IMG_3658.HEIC"),
            drivePhoto("1lNlBWCiXg0ksKWw6GZyHqyyX1x1sJVau", "IMG_3661.HEIC"),
            drivePhoto("1cIOVJvONsuK6F7zJqYVimy7A3LwSbpud", "IMG_3665.HEIC"),
            drivePhoto("1xexHnkjEOTt_Nr5lh_Gao0aZsv6--R2J", "IMG_3666.HEIC"),
            drivePhoto("1m-QiT9pususdw1pjrqHrdzA32WT6DmWK", "IMG_3668.HEIC"),
            drivePhoto("1tNH7Pqs-9LY-kKJ7bZTGATvbW2TP7Zrg", "IMG_3671.HEIC"),
            drivePhoto("1hvC4Hw7aoOd13Vs79yR6Aq7eo5gcWlFJ", "IMG_3672.HEIC"),
            drivePhoto("1G0DiheW0jWeCdw-xwMXW1OE0T3chS6OY", "IMG_3674.HEIC"),
            drivePhoto("1PVwQpQItxIEB70mWs3hSDcuRHvSWIahF", "IMG_3677.HEIC"),
            drivePhoto("1dVnDvr1FRDJ5G5s9tBPX9kgeTtbUc0Xy", "IMG_3679.HEIC"),
            drivePhoto("1R3k_7GbilIY-UUu3NenU3oxHzd_BMF3Y", "IMG_3680.HEIC"),
            drivePhoto("1bSLftCBON97RpboIhT-2CNOIV7sPna66", "IMG_3682.HEIC"),
            drivePhoto("12eqA49Lw88pTOXq4V7vV88rkyGX450lP", "IMG_3684.HEIC"),
            drivePhoto("1jJnei3s4Ox9OVmyXEBlooBdn12LGr9p5", "IMG_3686.HEIC"),
            drivePhoto("1kHqhniYSxypVx_RVXwAunYcZqTrz9em1", "IMG_3688.HEIC"),
            drivePhoto("1S0AiB-Cx6-Rc-g8QnwFEPuyUPhLUgYcd", "IMG_3691.HEIC"),
            drivePhoto("1kaFVEuDe4WAk7oJ2beQw61Jb3MCr8w9O", "IMG_3692.HEIC"),
            drivePhoto("1vsaS0qD7bwYQNK5UwCvRlapAeNp3hDhQ", "IMG_3695.HEIC"),
            drivePhoto("1vY6zmQ2JRURlR60_TijjXeP0GeSzhuIQ", "IMG_3696.HEIC"),
            drivePhoto("1ZYYvn1hG69lpf29NG9yJ7s6qwFRRxRqR", "IMG_3699.HEIC"),
            drivePhoto("1QQifqegnTY_tueeXt1PQDnC5-oC0tQOW", "IMG_3702.HEIC"),
            drivePhoto("1he75ioJIr51J_WsAI2dL4I6D8AnILtmW", "IMG_3704.HEIC"),
            drivePhoto("18oaZqqZu97PASRhLl2479-mUSHBGiOTP", "IMG_3708.HEIC"),
            drivePhoto("1lpjkf8Gzmm8lM1qcxnSQuukQnuTZ6cGL", "IMG_3710.HEIC"),
            drivePhoto("1fG631cs_NY5hSUZZoc7y84xDYBHq8E4Y", "IMG_3711.HEIC"),
            drivePhoto("1yT8Qt2X5cekI3I2QVxQdXO6Ou05eP-le", "IMG_3716.HEIC"),
            drivePhoto("1z2wjlBEQjbS1svCewL6mcZOwE5fD5ynq", "IMG_3718.HEIC"),
            drivePhoto("1INM-R7DlfsMvp8txSYTFUs_J6yBmwod9", "IMG_3724.HEIC"),
            drivePhoto("1l1cv5HgXsaP1bpTdDZa6wdg0IGzuXBoz", "IMG_3727.HEIC"),
            drivePhoto("1GMVJ5jGbsxOLGpYXS0QQiEIBDx2gmuWi", "IMG_3729.HEIC"),
            drivePhoto("1EIR16IVHMUp7dPNymwxAIk2tZ9NWTg9U", "IMG_3731.HEIC"),
            drivePhoto("1pYYR6MjNofBdu5AjahZo74DHDEVbD_Oo", "IMG_3733.HEIC"),
            drivePhoto("1bHhKp1PMrZXjnZ9ECOVpIS6zKMCDRgMB", "IMG_3737.HEIC"),
            drivePhoto("1AqepYzG-trLNyon45cuV5iK_Q1oMUzZR", "IMG_4544.JPG"),
            drivePhoto("1hjZAh5Y66v-frBrukpViJrk7X3E52W8j", "IMG_4545.JPG")
          ]
        },
        {
          folderId: "demo-album-1",
          folderName: "2026 秋季運動會精彩花絮",
          driveUrl: "https://drive.google.com/drive/folders/1D2_pVGxUd02Rmx6_GaTYcm0iuitmzGHT",
          updatedAt: "2026-12-20",
          photos: [
            {
              id: "demo-p1",
              name: "大隊接力起跑瞬間.jpg",
              thumbnailUrl: makeIllustration("#E6F3EC", "#D4EBF8", "🏃", "大隊接力起跑瞬間", "展示照片 1 · 連線 GAS 後自動讀取您的 Drive"),
              fullUrl: makeIllustration("#E6F3EC", "#D4EBF8", "🏃", "大隊接力起跑瞬間", "展示照片 1 · 連線 GAS 後自動讀取您的 Drive"),
              viewUrl: "https://drive.google.com/drive/folders/1D2_pVGxUd02Rmx6_GaTYcm0iuitmzGHT",
              dateCreated: "2026-12-20"
            },
            {
              id: "demo-p2",
              name: "趣味競賽合作無間.jpg",
              thumbnailUrl: makeIllustration("#FDF4E3", "#E6F3EC", "🎉", "趣味競賽合作無間", "展示照片 2 · 支援大圖燈箱與鍵盤左右切換"),
              fullUrl: makeIllustration("#FDF4E3", "#E6F3EC", "🎉", "趣味競賽合作無間", "展示照片 2 · 支援大圖燈箱與鍵盤左右切換"),
              viewUrl: "https://drive.google.com/drive/folders/1D2_pVGxUd02Rmx6_GaTYcm0iuitmzGHT",
              dateCreated: "2026-12-20"
            },
            {
              id: "demo-p3",
              name: "505 全班大合照.jpg",
              thumbnailUrl: makeIllustration("#EAF4FC", "#FDF4E3", "📸", "505 全班大合照", "展示照片 3 · 可在後台自訂相簿封面與隱藏相簿"),
              fullUrl: makeIllustration("#EAF4FC", "#FDF4E3", "📸", "505 全班大合照", "展示照片 3 · 可在後台自訂相簿封面與隱藏相簿"),
              viewUrl: "https://drive.google.com/drive/folders/1D2_pVGxUd02Rmx6_GaTYcm0iuitmzGHT",
              dateCreated: "2026-12-20"
            }
          ]
        },
        {
          folderId: "demo-album-2",
          folderName: "自然課生態觀察與實驗日",
          driveUrl: "https://drive.google.com/drive/folders/1D2_pVGxUd02Rmx6_GaTYcm0iuitmzGHT",
          updatedAt: "2026-12-14",
          photos: [
            {
              id: "demo-p4",
              name: "顯微鏡葉片觀察.jpg",
              thumbnailUrl: makeIllustration("#E7F5EE", "#F3EFE6", "🔬", "顯微鏡葉片觀察", "自然探索相簿範例 1"),
              fullUrl: makeIllustration("#E7F5EE", "#F3EFE6", "🔬", "顯微鏡葉片觀察", "自然探索相簿範例 1"),
              viewUrl: "https://drive.google.com/drive/folders/1D2_pVGxUd02Rmx6_GaTYcm0iuitmzGHT",
              dateCreated: "2026-12-14"
            },
            {
              id: "demo-p5",
              name: "校園植物寫生紀錄.jpg",
              thumbnailUrl: makeIllustration("#F2F8E9", "#EBF4FC", "🌿", "校園植物寫生紀錄", "自然探索相簿範例 2"),
              fullUrl: makeIllustration("#F2F8E9", "#EBF4FC", "🌿", "校園植物寫生紀錄", "自然探索相簿範例 2"),
              viewUrl: "https://drive.google.com/drive/folders/1D2_pVGxUd02Rmx6_GaTYcm0iuitmzGHT",
              dateCreated: "2026-12-14"
            }
          ]
        },
        {
          folderId: "demo-album-3",
          folderName: "班級閱讀角與美勞作品展",
          driveUrl: "https://drive.google.com/drive/folders/1D2_pVGxUd02Rmx6_GaTYcm0iuitmzGHT",
          updatedAt: "2026-12-08",
          photos: [
            {
              id: "demo-p6",
              name: "午間靜心閱讀時光.jpg",
              thumbnailUrl: makeIllustration("#FEF6E4", "#FDEEE9", "📖", "午間靜心閱讀時光", "閱讀與美勞相簿範例 1"),
              fullUrl: makeIllustration("#FEF6E4", "#FDEEE9", "📖", "午間靜心閱讀時光", "閱讀與美勞相簿範例 1"),
              viewUrl: "https://drive.google.com/drive/folders/1D2_pVGxUd02Rmx6_GaTYcm0iuitmzGHT",
              dateCreated: "2026-12-08"
            },
            {
              id: "demo-p7",
              name: "冬日彩繪卡片創作.jpg",
              thumbnailUrl: makeIllustration("#F0EFFA", "#EAF4FC", "🖌️", "冬日彩繪卡片創作", "閱讀與美勞相簿範例 2"),
              fullUrl: makeIllustration("#F0EFFA", "#EAF4FC", "🖌️", "冬日彩繪卡片創作", "閱讀與美勞相簿範例 2"),
              viewUrl: "https://drive.google.com/drive/folders/1D2_pVGxUd02Rmx6_GaTYcm0iuitmzGHT",
              dateCreated: "2026-12-08"
            }
          ]
        }
      ]
    }
  };
})();
