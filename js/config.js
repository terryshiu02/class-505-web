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
        teacherMessageSyncRev: 2,
        teacherMessage:
          "親愛的家長您好：\n\n歡迎來到505班級網頁！這裡記錄了孩子們在校學習與成長的點滴。相簿中的照片皆是珍貴回憶，歡迎家長自行下載收藏，與家人分享精彩時刻。\n\n同時也溫馨提醒，為保護孩子的隱私與肖像權，照片僅供家庭留念，請勿隨意外流轉傳，更不可作為任何非法或不當用途。感謝您的配合，讓我們一起守護孩子健康快樂成長！",
        driveFolderId: "1D2_pVGxUd02Rmx6_GaTYcm0iuitmzGHT",
        extraDriveFolderIds: "1Cluai2H0FXHlrGvhpPyB0iOsAEE-5TCB,1tY4PFRQtNn6L8bxk_f2C7iGdx475T0UC,1UpJKmPuiF56AsIywn1tGsi1NNtnncVMj",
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
          id: "cb-20261230",
          syncRev: 1,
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
          folderId: "1Cluai2H0FXHlrGvhpPyB0iOsAEE-5TCB",
          syncRev: 1,
          customTitle: "115-12月個人照",
          description: "505 班 12 月同學個人風采與笑容紀錄！",
          coverUrl: "",
          hidden: false,
          sortOrder: -2
        },
        {
          folderId: "1tY4PFRQtNn6L8bxk_f2C7iGdx475T0UC",
          syncRev: 2,
          customTitle: "115戶外教育-小人國",
          description: "505 班小人國戶外教育歡樂探索與美好回憶！",
          coverUrl: "",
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
        }
      ],

      // 本機展示模式用的相簿（連線 GAS 後會由 Google Drive 即時掃描更新）
      demoAlbums: [
        {
          folderId: "1Cluai2H0FXHlrGvhpPyB0iOsAEE-5TCB",
          syncRev: 1,
          folderName: "115-12月個人照",
          driveUrl: "https://drive.google.com/drive/folders/1Cluai2H0FXHlrGvhpPyB0iOsAEE-5TCB",
          updatedAt: "2026-12-29",
          photos: [
            drivePhoto("1XR0noK_xlwxAHr5NQdShZX5EoFdo60IQ", "IMG_5207.jpg"),
            drivePhoto("1NjR6PCO73GdSjqYBWoXRcSHR4RmFkSOC", "IMG_5208.jpg"),
            drivePhoto("169dAixiWlKtsZwZOcxXtQ-an4-UMIoXp", "IMG_5211.jpg"),
            drivePhoto("1gWcJVLEuhiFmzCfSI9yzSg5Ni-07Jk62", "IMG_5213.jpg"),
            drivePhoto("1yRATNPodBcIPHa7XxsHscyKf64EjL6DC", "IMG_5217.jpg"),
            drivePhoto("1p16OcClaR-DisHSas7Xo1RNPrZbMwSo9", "IMG_5218.jpg"),
            drivePhoto("1z0WTWxJ4NvGYBZG67E9Ksgdu1QFK8c_v", "IMG_5221.jpg"),
            drivePhoto("144dnNyblm-GeHFtzykBWeklbsiziea2W", "IMG_5223.jpg"),
            drivePhoto("1ikk4b72EQWFtwOZCK4ye7SCOHwPumYPa", "IMG_5224.jpg"),
            drivePhoto("1N6DYzTEzmmeEgYjqvM8nq8QJhhzo7HrA", "IMG_5227.jpg"),
            drivePhoto("1Yg9J5IMfWDYarnEuZjtD4N7zztrgdjrs", "IMG_5230.jpg"),
            drivePhoto("17XCy0yrDCyHS1dDs_vcTAOuC5jIETEZp", "IMG_5231.jpg"),
            drivePhoto("1npyMZapDANTz4RDcABjgqq_b93N2Gol5", "IMG_5234.jpg"),
            drivePhoto("1Rv8GYindG68CZsUwy4FCZruB5HgNzMsc", "IMG_5236.jpg"),
            drivePhoto("1Uv_70EaMsCPxq2wcJiIuo-20e-G4_A-I", "IMG_5240.jpg"),
            drivePhoto("1lQdMuGJq11P1Z1m3vc__UDlXOr7Fa_Nj", "IMG_5241.jpg"),
            drivePhoto("1XVtn74dvw8ebus2OngIpj5biHk5bTWB-", "IMG_5245.jpg"),
            drivePhoto("1OvBlv9Jv16TQdk65mgiJmu8-0aBGwfCR", "IMG_5246.jpg"),
            drivePhoto("1ac2D7XiYgOPVsdzftPwfB_m64nVrpsnZ", "IMG_5249.jpg"),
            drivePhoto("1djX4HM3ZdG3XbZrVP6fB_lDtHp0CG05w", "IMG_5252.jpg"),
            drivePhoto("1lOMIpSGX1eF8bAkKuMVDytziXinvhWEm", "IMG_5254.jpg"),
            drivePhoto("1tsTKPNRcWhgqqwj4EtDoUCFXifGLoxDc", "IMG_5256.jpg"),
            drivePhoto("1guN3NBK2qnMDXoBpRMUjyD_G5COc5wOH", "IMG_5258.jpg"),
            drivePhoto("1EgOHCbF7aGvml85SEBloDCFQapEMdLo2", "IMG_5260.jpg"),
            drivePhoto("1kNZb48FMBinPZ6aAlTANVdkxc5buBIKZ", "IMG_5263.jpg"),
            drivePhoto("1LZ7ZZ2LAU_ezxIfT9bEc_VJAQPvT61k2", "IMG_5267.jpg"),
            drivePhoto("12UR6gZV6xsNWIuMig4jMyeUzQVUsH-Nl", "IMG_5273.jpg"),
            drivePhoto("1tDxbIAER-t8RR7yrszpCRYbXlpwb_RGS", "IMG_5274.jpg"),
            drivePhoto("1sMJLV90A25XH0v6C5JyuksclH0heUZJT", "IMG_5276.jpg"),
            drivePhoto("1Fwi0n2_XD0AIMKeCxPDTodjWdv2a4AIx", "IMG_5278.jpg"),
            drivePhoto("1hgUNtwidyN6mZUhVJCxtPT4213C9RJA5", "IMG_5280.jpg"),
            drivePhoto("19RyjIFI9W_CePKsOt8MpXevHwwxzAgga", "IMG_5283.jpg"),
            drivePhoto("1WE7hvuq8sWmAoz0XEd_IP7cCkeVTSipd", "IMG_5285.jpg"),
            drivePhoto("1C1ce4SzcXlyD8IfvkztPTAUtGIibjIW5", "IMG_5288.jpg"),
            drivePhoto("1BQJCUll11eHsp71LMfkRC0HF86-eHjTj", "IMG_5291.jpg"),
            drivePhoto("1hNgJ1hCIAF7p3xI_ZtwlIJfK0kCprLT5", "IMG_5294.jpg"),
            drivePhoto("1hWKxNWiPELPp2NiNcvd0Yexhj26dcHcC", "IMG_5296.jpg"),
            drivePhoto("1NpWEo1orekBELcs7gO5XXgaYDGCWWHX6", "IMG_5301.jpg"),
            drivePhoto("1_K57C9fpOFmCV7Ln5t5aCrL75_2Ao7Ze", "IMG_5304.jpg"),
            drivePhoto("1v7Q5d8J1YSu9-jRTYlP-YEB6QkmCyky-", "IMG_5308.jpg"),
            drivePhoto("1K4TAgq88ZltqtgkYL15pRBFC3ZqYRv7o", "IMG_5309.jpg"),
            drivePhoto("1zTNtuStSmRNcS0oXR5U68L9e7Qk2UO77", "IMG_5312.jpg"),
            drivePhoto("1ZQ6k_nH-CIlxB8bgbCnS_Dlm8KipZRHr", "IMG_5314.jpg"),
            drivePhoto("1N_cK0VOoxTw6kCEI_iq2lOP5wjypSoYq", "IMG_5317.jpg"),
            drivePhoto("1au5HmLLhu0BZsi8d-lR5wG9xNgOrJ3ID", "IMG_5326.jpg"),
            drivePhoto("16zBeZbOyfgoBJizXAu3qiUrahpj6A5IR", "IMG_5328.jpg"),
            drivePhoto("1mbIN4GhNaP6Ku2tATruy8tOzPKzDkbq4", "IMG_5330.jpg"),
            drivePhoto("1-kg3M7jUJNGwu0bWeeoxAuqVWDvpx8UE", "IMG_5334.jpg"),
            drivePhoto("1_PSM6DE7IfYGQT8_Ve0JAEmV4hY6GBnh", "IMG_5336.jpg"),
            drivePhoto("1G6cz1USQaeYdtWVBeHdVtBvJIbw-vT4-", "IMG_5339.jpg"),
            drivePhoto("1mNU0AjXl8moWZzBregd2Y7sJ9oyWV-FJ", "IMG_5341.jpg"),
            drivePhoto("1VyQX96-8BpV7JyC45f2Y4wbewUruKH20", "IMG_5344.jpg")
          ]
        },
        {
          folderId: "1tY4PFRQtNn6L8bxk_f2C7iGdx475T0UC",
          syncRev: 2,
          folderName: "115戶外教育-小人國",
          driveUrl: "https://drive.google.com/drive/folders/1tY4PFRQtNn6L8bxk_f2C7iGdx475T0UC",
          updatedAt: "2026-12-29",
          photos: [
            drivePhoto("12YeGZYasNIHhnUI4KrCZD3eykqQZhy0N", "20261110_095627.jpg"),
            drivePhoto("1eKNhn0V20e_bzMjdQzCuQS89ErPMfy49", "20261110_142737.jpg"),
            drivePhoto("1Lflb_2QCAviP4qvAmA4NO-MVlH7w0Bie", "20261110_142808.jpg"),
            drivePhoto("1Jb-wjaoJOTz_6Y4h39Dmu1JZcKpzF72T", "20261110_142827.jpg"),
            drivePhoto("1_-mi0LgtHiWY1BOJVc392q7Md2Ie_HTI", "20261110_142852.jpg"),
            drivePhoto("1auWoBMlKfSVsGFKFniLja28T0Fc7Ye1m", "IMG_4204.JPG"),
            drivePhoto("13ImSWvvN30_TFP1psGenYiojrgQ1SYcp", "IMG_4205.JPG"),
            drivePhoto("19RFrW7UBXcTZC5R7MOUvUg5yPXVT5fq3", "IMG_4206.JPG"),
            drivePhoto("1-xxryHN94p7iroehmeJs3vJvK-zJsLTq", "IMG_4209.JPG"),
            drivePhoto("1ssSzECU9s2XhepfrkjNGZkSBLBndcbSP", "IMG_4214.JPG"),
            drivePhoto("1Y7ZKn5wTmKoQMRRbUU-FmvkRq1cR2O6l", "IMG_4216.PNG"),
            drivePhoto("1g9fZQxCBep60c9NmFdNUfj7ztooauJke", "IMG_4219.JPG"),
            drivePhoto("1njyLVL2ZC-SnSW_S_zu4eZtouqQl5zsW", "IMG_4220.JPG"),
            drivePhoto("1joyOD7XUGixSgGd3QkdR-QvPMl6rfXLD", "IMG_4222.JPG"),
            drivePhoto("1QWNDM5wVssSX96E0AiQFe8VDJLDlAtoC", "IMG_4225.JPG"),
            drivePhoto("1_aRWvz6_w93sY00xTXf8mybFvc03Smag", "IMG_4226.JPG"),
            drivePhoto("1Xx7P01fiL7tUIkBO2WxJiJFDxGGTvH4b", "IMG_4231.JPG"),
            drivePhoto("1rOl69URtRjZ5sYcePHt9Wmjjm78PWmmH", "IMG_4232.JPG"),
            drivePhoto("116whEFgYg3N5TWEMu_OruN6tUhwRAYP8", "IMG_4233.JPG"),
            drivePhoto("1rolpsEbkzF8jsPHDGDzWVGawiiuXregS", "IMG_4241.JPG"),
            drivePhoto("1SC-p3y6s3QQIoKUcyQ7oyxAG9InRiaKl", "IMG_4243.JPG"),
            drivePhoto("1CXgZ-ZpfcxWkXWpJ7rrr1rwfNB4BFw9-", "IMG_4247.JPG"),
            drivePhoto("1U0VMMBngA_0Xf-Mqv74nBhz_78lkgpt4", "IMG_4250.JPG"),
            drivePhoto("1iMBENG24GKsnrLpXG3L0_RR9Zp4aFlld", "IMG_4251.JPG"),
            drivePhoto("1npXUrHEXSv7ly2HXTn4Zqn2pYbQTOO_N", "IMG_4258.JPG"),
            drivePhoto("1SAjIx3JpKN-8XIEIOHejuy98SAOSsVFV", "IMG_4262.JPG"),
            drivePhoto("1iSglh30L11UvHX4W08zbpDVkPiSSwJKx", "IMG_4263.JPG"),
            drivePhoto("1VUn8v6E_7oI7J4pkkXRReJwHfNRMBOrG", "IMG_4264.JPG"),
            drivePhoto("13ORD82EP5Ut0IZB2mzKvgk46NJ-WcLah", "IMG_4265.JPG"),
            drivePhoto("1wG-3XFf3V3eU_-xU0ZoQnrDctWBQmpbS", "IMG_4269.JPG"),
            drivePhoto("14DyijJd3MBOHp7_HVHyfqMCtpE8tTthH", "IMG_4270.JPG"),
            drivePhoto("1TkGcL1l3Jo3V9AHgCbcWfReCtMz-hUVR", "IMG_4271.JPG"),
            drivePhoto("1izKg46n8q_7x-f0TJDyhymYe4tDnfgs3", "IMG_4272.JPG"),
            drivePhoto("1zwFN6krqctl4Iort--SC_UXcLK6yZqPz", "IMG_4273.JPG"),
            drivePhoto("1PUJGaz0QjdBQRHHYPMTvLxGXp91IG8kC", "IMG_4274.JPG"),
            drivePhoto("1muvYJohd5UsFkWBip5lUNIJ2mg8SchsW", "IMG_4275.JPG"),
            drivePhoto("1_hatcdhhaKkQ-cf8fchi1v4AesrLh93q", "IMG_4278.JPG"),
            drivePhoto("1aNNtiTOyqawfWxLGuZtaxt6pNbZku0vt", "IMG_4280.JPG"),
            drivePhoto("1lQrAyP8JBj_fiZw1wX4luqyZZEYWWrwh", "IMG_4281.JPG"),
            drivePhoto("1jMjcxf0OgExrv_RQnJoOBuSvsZvDWeG1", "IMG_4282.JPG"),
            drivePhoto("1JNouomyK2Ro_8ZyBKl85_tRYGcvUR1fH", "IMG_4286.JPG"),
            drivePhoto("1gpjlU9JsmeotpY9XEKcPsYUWLLjjE9s0", "IMG_4288.JPG"),
            drivePhoto("1xlcqXdeT563b3jmMxmZwjKudpGBzbSdZ", "IMG_4289.JPG"),
            drivePhoto("1sqaQL7ZD5Q08o96biX-IYQouZl4lpwWT", "IMG_4293.JPG"),
            drivePhoto("1p-hADO84XXAEe8rgPnSs8wmY_7L7ilzM", "IMG_4298.JPG"),
            drivePhoto("1LKgKbS68_tfX_4T-9mbd7wPqy8x965XJ", "IMG_4299.JPG"),
            drivePhoto("1Wte865EkSzfHgGseRr7iss3Lbm83ZiXL", "IMG_4301.JPG"),
            drivePhoto("1HTlT58e1go9Nv8Euv30r-TGKHCVXDZK9", "IMG_4302.JPG"),
            drivePhoto("1G6KaHoC4x2WxCoAVV62HafPE4EylU290", "IMG_4306.JPG"),
            drivePhoto("1kHw6EE5_BHbjhVehILMn4XJtwx_cH58K", "IMG_4309.JPG"),
            drivePhoto("1hW36yywHimkQvmFNDEu-Lj5Lnn41gRpP", "IMG_4311.JPG"),
            drivePhoto("1d55BmoOqiE3J2cs7zBtg22V54R3sD_TQ", "IMG_4315.JPG"),
            drivePhoto("1TO3kcGGOgLoRie28w5WG4C19isfwBFWP", "IMG_4318.JPG"),
            drivePhoto("1165RrsVbUloA55yv-a0sAONu5ZSbPNTO", "IMG_4320.JPG"),
            drivePhoto("1zhm064CNLFOM4fAjh_s79NKqmNKFepm1", "IMG_4321.JPG"),
            drivePhoto("19-iCwn4Sf3V3QJWZnsjqhFjIKvqRmKPG", "IMG_4325.JPG"),
            drivePhoto("1ENgcGP-2bl-nHljCE8New0_Lr-DkHHB4", "IMG_4328.JPG"),
            drivePhoto("1nVFwmZrELhupZs21hBqbBIb8XCbBcaoF", "IMG_4329.JPG"),
            drivePhoto("1N7eVc0UXeOeL-IYsK7u129BS4vX5P0YK", "IMG_4330.JPG"),
            drivePhoto("1-F86pGbsJiuhfBA8jqQWNO3uCeuon1x3", "IMG_4332.JPG"),
            drivePhoto("1Nt5eycwln0RWBkSWd7moXVjhPsJXm4dl", "IMG_4333.JPG"),
            drivePhoto("1tp3o1eU6DUz7XfIyrF9dH-r0vI9MIX6x", "IMG_4334.JPG"),
            drivePhoto("1ejL3GpE_2jQ-LGIOqFCj4Rp1HczY8C0x", "IMG_4338.JPG"),
            drivePhoto("1ePXTOYnun9boaqpUTZiSi0u1fqhCmeg5", "IMG_4341.JPG"),
            drivePhoto("1asiW4820xy0SqkLxNHdXdzwJpU8r8pCa", "IMG_4342.JPG"),
            drivePhoto("1FKm0Ty71KsoTFDFzdGr-Li57Yis1D-At", "IMG_4343.JPG"),
            drivePhoto("1hnxulV20ZrjpvJqes3VkCU7NfvG1KjhU", "IMG_4344.JPG"),
            drivePhoto("1d29-LoMplWImHFOzW99Ws8txMYyMMMh5", "IMG_4347.JPG"),
            drivePhoto("1b_Msnvl4yQXBNVnVhL4RIDNhhdrBoEM6", "IMG_4350.JPG"),
            drivePhoto("1slZZlIFWXMLX7XllV0HRpz5tfZPs61dl", "IMG_4351.JPG"),
            drivePhoto("1JUQNSHDCOoe095EDtkIOWVFZcD-5X4mB", "IMG_4354.JPG"),
            drivePhoto("1oR0Zdj5VbEYYyqm3hqdmQ7eBJcy3H2ql", "IMG_4360.JPG"),
            drivePhoto("1DPpfKywBJQCmWUQ8QZm-x1gjPXijCypf", "IMG_4361.JPG"),
            drivePhoto("1vRlY7VVEiZQrqkIgXEwuIS5p9EzlJqGQ", "IMG_4364.JPG"),
            drivePhoto("1laweDJNo6M1wD7QXYfzC0tskOFjKs_Mr", "IMG_4365.JPG"),
            drivePhoto("1oNOcvH00gPcklg6fA_jw5H2atYatrkrx", "IMG_4370.JPG"),
            drivePhoto("1Eh8tU4q0BLizTG2HFbvnjtLBSrgM3dXK", "IMG_4371.JPG"),
            drivePhoto("1cWliopMKlX6DBvkB2o7E20I1UiMOUZNj", "IMG_4376.JPG"),
            drivePhoto("1JbkssrjY7V314mqytRQ3jxJ1t4OZbK-v", "IMG_4378.JPG"),
            drivePhoto("1BFjCnyRKbWv4OueiUSWq14ed3-kxr3YJ", "IMG_4379.JPG"),
            drivePhoto("1llu7RsdF72m3pZkhAMJJAoJdDWQZaKz4", "IMG_4381.JPG"),
            drivePhoto("1LvWrRK9a3sCZFjzLXd9A5aLFMYNVEdOH", "IMG_4382.JPG"),
            drivePhoto("1pW_hUvGtTtH_soGezWfp7DjrF9L0pu8t", "IMG_4383.JPG"),
            drivePhoto("1Gdp-G_joTOvaLpVdykAp1ssiAjg49Etb", "IMG_4384.JPG"),
            drivePhoto("1E-shmso4mfSWS0aV3eHNmWbqJhEWj4QH", "IMG_4387.JPG"),
            drivePhoto("1XYDSyhHSr-Qb_Anh4H0hSlDUIBjAVlSF", "IMG_4394.JPG"),
            drivePhoto("1IIMhSEj54NhqjmwDts_aeF5urBGKdXmP", "IMG_4396.JPG"),
            drivePhoto("1eFdurVJJ3lNn8Hk_QWktQGByKSLwsJBs", "IMG_4398.JPG"),
            drivePhoto("13_jGByD7lb4Z2RBdPQ8lkHS0ZNc41iam", "IMG_4406.JPG"),
            drivePhoto("1TEyV_7MBbpb_9YGNfmZwP61UaPnV_twA", "IMG_4407.JPG"),
            drivePhoto("1ev411NHXb75Iy-SS6KLO6gJEDobmDqU8", "IMG_4413.JPG"),
            drivePhoto("1l4XLUFVK-AvXPRb9gTmtyfJv1_UMIwUs", "IMG_4414.JPG"),
            drivePhoto("1056AwO1ggHzoQa4tL7-UklzIBTYJol06", "IMG_4415.JPG"),
            drivePhoto("1Zovp5QGWTWJa-7CQ2Tu6D3XX4HMQt1Xy", "IMG_4416.JPG"),
            drivePhoto("1WI69tQhA7AdTtXmSfQ6AUE_QQgp31_SL", "IMG_4417.JPG"),
            drivePhoto("1GNZksrVRGJqBkPWMB5LNxQ8aa1PC0i4L", "IMG_4419.JPG"),
            drivePhoto("1P3rxKA4ZaNe_x3DAjqyjQxXa40VZxQ0W", "IMG_4422.JPG"),
            drivePhoto("1fpIXCZ-Gu-kS4SCp0GeUtRme9KyyhtOt", "IMG_4423.JPG"),
            drivePhoto("1kRLfCeecBhyKSfJ-cEPwIlBdhiL4pRV3", "IMG_4427.JPG"),
            drivePhoto("1nMGkjysqAOryop7sCHxzWWl1KIoiaCbM", "IMG_4429.JPG"),
            drivePhoto("1Uh9fxCU9tQjTC5hjAqXQC9uZgit3CMaG", "IMG_4430.JPG"),
            drivePhoto("1YLlRsvD-zKJn_h8nt-NsobSXMmmz-NKD", "IMG_4431.JPG"),
            drivePhoto("14TIU4UHuouWKJacZrbbmyZOx6weqeL9F", "IMG_4432.JPG"),
            drivePhoto("1TMRvPWxYukFXxnDcG7lMt4Noj5kZNMLD", "IMG_4433.JPG"),
            drivePhoto("1CEww8wmp7VygB-qXhM5kCZPBFDsysBvD", "IMG_4434.JPG"),
            drivePhoto("1bWEbPoah_Vz0iCQUz6dgfhB6MhYl6LJL", "IMG_4437.JPG"),
            drivePhoto("1Ojq9xUufM1hOOK-B4tL8gG9WYog_TwhR", "IMG_4440.JPG"),
            drivePhoto("1-bjfc1ZMUULCBToiUcQc23MCCm2PJzyT", "IMG_4441.JPG"),
            drivePhoto("1NIwxvoWKqtbV214LhloSjv2upv5qxDM8", "IMG_4442.JPG"),
            drivePhoto("1OfFeHGGWlvWu03F2N2mebrNBDhHy5vC3", "IMG_4444.JPG"),
            drivePhoto("1UlQ194HieGkTv9vrvYtOLT3xQXKRqfRl", "IMG_4446.JPG"),
            drivePhoto("18UuZvZ9GvgbhCSGc_GC-t5MFnhiwFwil", "IMG_4448.JPG"),
            drivePhoto("1oZkywZaVbAME4mu5Vkpf-azNLtMvz1Jp", "IMG_4450.JPG"),
            drivePhoto("1sA8_k2ec9GG6dgR4Fz572ewmK1Nwpjr8", "IMG_4452.JPG"),
            drivePhoto("1LT08P10jsKDWKEFnH2gi3v9UA-z0KI8f", "IMG_4454.JPG"),
            drivePhoto("1kVtWkbdnEYRzug3z11b3V0Ap6hUxQSNm", "IMG_4455.JPG"),
            drivePhoto("1TIRGdxgHN8B92rD7uHPSX-IVy5Wlyr5o", "IMG_4457.JPG"),
            drivePhoto("12gGnk50VMqOkOlF-pY5hUr91VjR9CJbn", "IMG_4458.JPG"),
            drivePhoto("1UlPGI4FyOo2XCocT1ex7WkOifZ0DpDWB", "IMG_4462.JPG"),
            drivePhoto("1GIiB6qmMZIQcENvZo_ts3VTOzRR-VXNg", "IMG_4466.JPG"),
            drivePhoto("1PtxQURmxVZyL5mP8mD8JByISoCAHZK6g", "IMG_4469.JPG"),
            drivePhoto("1iEuTsdiMy1qNyg2AqdlG-TuxWStgWU4U", "IMG_4471.JPG"),
            drivePhoto("17xdp74u9s9W0y7MQl7whiXnr2FDqayny", "IMG_4475.JPG"),
            drivePhoto("1QbW7K7SLxlmd6FBFwdue5EsW3EjP2LKG", "IMG_4479.JPG"),
            drivePhoto("1UkVg2s9lUCaKPpEPb3jjKUUd9FNtIwhs", "IMG_4481.JPG"),
            drivePhoto("1VH7-3Y7bqNjXi2ZphwzqzJ_iYFHKSuRm", "IMG_4485.JPG"),
            drivePhoto("1PsQnfdCbHIg_NdB72E8XoDyIx0RnqN8_", "IMG_4486.JPG"),
            drivePhoto("1zOBcRW6lZB2tycBJKq3DaRKnmbC7bSqM", "IMG_4492.JPG"),
            drivePhoto("1RlsRP1X5ot8tNW5zuTLm5W5od9xymglO", "IMG_4495.JPG"),
            drivePhoto("1KjNaQ_-br0y54k-tOZv13SXPKmeZWPJy", "IMG_4496.JPG"),
            drivePhoto("19Zk2GDeTeADjNS7doxCRo7MFUeHYjv9l", "IMG_4498.JPG"),
            drivePhoto("1xjyN0vZ4LfxLUIprTYd7xSvxQnavxBGn", "IMG_4499.JPG"),
            drivePhoto("1asvd00OLOh-IzPPdv__YqAb8RjxH7l7K", "IMG_4500.JPG"),
            drivePhoto("1SG1WfolB-r3AgDU3sLewmX4rGl6lJt-m", "IMG_4501.JPG"),
            drivePhoto("1m7QOkniiaRCYJXhd3UNqYAEoWgTiQXCo", "IMG_4502.JPG")
          ]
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
        }
      ]
    }
  };
})();
