/* ============================================================
   屆別設定檔：115 學年度第 2 學期（2027 春）材料科學導論（下）
   換新生班時：複製這個檔案改名（例如 116-2.js），改下面的值，
   再到 cohorts/active.js 把 ACTIVE 改成新檔名即可。
   ============================================================ */
window.COHORT = {
  id: "115-2",                       // 屆別代號，也是瀏覽器存檔的命名空間（不同屆、上下學期互不干擾）
  course: "材料科學導論（下）",
  term: "115 學年度第 2 學期",
  teacher: "明志科大材料系 黃裕清老師",
  textbook: "Callister & Rethwisch, Materials Science and Engineering, 10th ed.",

  /* 這一屆的 Google Sheet 所綁定的 Apps Script 網址（部署為網頁應用程式後取得）。
     留空 = 只存在本機瀏覽器，不上傳（開發測試用）。 */
  saveUrl: "",

  siteOpen: "2027-01-11",             // 修煉場開放日：之前只看得到倒數頁（老師預覽：網址加 ?preview=foem）
  termStart: "2027-02-15",            // 開學日（之前登入可以練習，但不計連續天數）—— 待老師確認
  finalExam: "",                      // 期末考日期，之後會用來排期末限時活動

  /* 章節：照上課順序排列（ch 是 Callister 第 10 版 An Introduction 的章號，卡片上照課本顯示 Chapter N）。
     open = 開放日期（空字串 = 立刻開放；null = 尚未開放）。 */
  chapters: [
    { ch: 5,  name: "擴散", en: "Diffusion",                                   open: "" },
    { ch: 9,  name: "相圖", en: "Phase Diagrams",                               open: null },
    { ch: 10, name: "相變態", en: "Phase Transformations: Development of Microstructure and Alteration of Mechanical Properties",                      open: null },
    { ch: 7,  name: "差排與強化機制", en: "Dislocations and Strengthening Mechanisms", open: null },
    { ch: 11, name: "金屬合金的應用與加工", en: "Applications and Processing of Metal Alloys",     open: null }
  ],

  /* 功能開關。on:true 立刻開放；open:"YYYY-MM-DD" 到日期自動開放；open:null 尚未開放。 */
  features: {
    daily:     { name: "每日修煉", on: true },
    encounter: { name: "奇遇",     on: true },
    omen:      { name: "天機籤",   on: true },
    beast:     { name: "角色與幼獸", on: true },
    adult:     { name: "成獸進化", open: null },
    holy:      { name: "聖獸與隱藏靈獸", open: null },
    sect:      { name: "宗門",     open: null },
    realm:     { name: "宗門秘境", open: null },
    codex:     { name: "材料萬象圖鑑", open: null },
    forge:     { name: "法寶煉製", open: null }
  },

  /* 修煉規則（沿用上學期數值，可依屆別微調） */
  rules: {
    dayCap: 150,        // 每天可得修為上限
    activeXp: 20,       // 一天拿到這麼多新修為就算「有練習」
    activeActs: 10,     // 或當天做題次數（含重做舊題、小考、每日修煉、論道、3D 教具）達到這個數也算
    reviewXp: 2,        // 重做已答對的舊題，每題溫故修為
    reviewCap: 30,      // 溫故修為每天上限
    idleGrace: 2,       // 連續沒練 2 天內不罰
    loginBase: 10       // 每日登入修為（另有連續天數加成）
  },

  /* 老師／助教測試帳號：不受學號格式、章節開放日限制，可用測試工具。第一次登入一樣自設密碼。 */
  teachers: ["TEACHER"],

  /* 學號格式（用來擋打錯字；留空不檢查）。明志學號例：U11xxxxx */
  sidPattern: "^[A-Za-z]?\\d{7,9}$"
};
