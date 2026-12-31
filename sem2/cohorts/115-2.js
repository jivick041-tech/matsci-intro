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
  saveUrl: "https://script.google.com/macros/s/AKfycbwTAcrtJH9DjcYyOXjzxON_UyqlLGtUXd8r6JuXHhfX1DajTIkAiowEgawS4cV_6HLY/exec",

  siteOpen: "2027-01-11",             // 練習簿開放日：之前只看得到倒數頁（老師預覽：網址加 ?preview=foem）
  termStart: "2027-01-11",            // 開學日（和練習簿開放日同一天）
  finalExam: "",                      // 期末考日期，之後會用來排期末限時活動

  /* 章節：照上課順序排列（ch 是 Callister 第 10 版 An Introduction 的章號，卡片上照課本顯示 Chapter N）。
     open = 開放日期（空字串 = 立刻開放；null = 尚未開放）。
     gen:true = 有隨機題檔 chapters/chN-gen.js（每日修煉、奇遇會出這一章）。 */
  chapters: [
    { ch: 5,  name: "擴散", en: "Diffusion",                                   open: "", gen: true },
    { ch: 9,  name: "相圖", en: "Phase Diagrams",                               open: null, gen: true },
    { ch: 10, name: "相變態", en: "Phase Transformations: Development of Microstructure and Alteration of Mechanical Properties",                      open: null, gen: true },
    { ch: 7,  name: "差排與強化機制", en: "Dislocations and Strengthening Mechanisms", open: null, gen: true },
    { ch: 11, name: "金屬合金的應用與加工", en: "Applications and Processing of Metal Alloys",     open: null, gen: true }
  ],

  /* 功能開關。on:true 立刻開放；open:"YYYY-MM-DD" 到日期自動開放；open:null 尚未開放。 */
  features: {
    daily:     { name: "每日修煉", on: true },
    encounter: { name: "奇遇",     on: true },
    fetch:     { name: "靈獸叼東西與小本事", on: true },
    scroll:    { name: "畫卷", on: true },
    omen:      { name: "天機籤",   on: true },
    beast:     { name: "靈蛋", on: true },
    adult:     { name: "成獸進化", open: null },      // 建議期中考那週：填日期後，境界到的人都能摸牠變成獸
    holy:      { name: "聖獸", open: null },          // 建議最後一堂課當天：全班一起揭曉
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

  /* 五行角色與幼獸 */
  beast: {
    changeDays: 3,      // 選定角色後幾天內可以免費轉修（換角色）；之後要請老師重設
    hatchLv: 4,         // 境界到第幾級（累計 240 修為，約第一週）靈蛋可以破殼（學生自己敲開才看得到是什麼）
    adultLv: 12,        // 成獸門檻（累計 1760 修為，約第 7～8 週）；還要「成獸進化」開放
    holyLv: 18,         // 聖獸門檻（累計 3740 修為，約第 15～16 週）；還要「聖獸」開放
    // 進化分支看練得最多的章節類型：動（動力學）／構（結構與平衡）
    branch: { "動": [5, 10], "構": [9, 7, 11] }
  },

  /* 境界名稱：老師指定的 11 個境界（12/30）：前 10 個各 3 階，第 30 級是最後的 topRealm。改名不影響學生的修為 */
  realms: ["凡境", "聞弦", "鳴骨", "成丹", "點墨", "種蓮", "觀山", "燃燈", "登樓", "執棋"],
  stages: ["初窺", "入微", "圓滿"],
  topRealm: "畫境",
  /* 第 from 級起，每級所需修為乘以 mult（12/31 老師同意調低三成，讓畫卷後段比較走得到）。開學後不要再改，會讓學生的等級跳動 */
  ease: { from: 18, mult: 0.7 },

  /* 畫卷「高樓」裡的信：老師寫給走到「登樓」的學生。留空時，學生看到的是空信封 */
  letter: "",

  /* 靈獸叼回來的東西（學生端不公布）：每份必有一張重點卡；以下是附帶東西的機率 % */
  fetch: {
    max: 3,             // 沒領的最多留幾份
    weak: 60,           // 有答錯的題型時，重點卡從那個觀念挑的機率
    funny: 40, feather: 25, charm: 6,   // 小東西、羽毛、避雷符
    featherMax: 3       // 羽毛最多持有幾根
  },

  /* 天機籤：每天第一次練習時自動抽一支（同一人同一天結果固定，重新整理也一樣） */
  omen: {
    p: { great: 15, good: 50, flat: 25, thunder: 10 },   // 機率（%）
    mult: { great: 1.3, good: 1.1 },                    // 大吉、吉：當天之後得到的修為倍率（仍受每日上限 150）
    thunder: 15,        // 天雷扣的修為（不會變負數、不會掉境界）
    safeFirst: 3,       // 前幾次抽籤不會抽到天雷（新手保護）
    charm: true,        // 抽到大吉附贈避雷符一張（最多持有 1 張，自動替你擋下一次天雷）
    earthWeek: 7        // 土系「厚土守護」：每幾天可自動擋一次天雷
  },

  /* 每日修煉：每天幾輪、每輪幾題；xp = 答對一題的修為，xpRe = 重練答錯過的題型答對（都算在每日上限內） */
  daily: { rounds: 3, per: 5, xp: 8, xpRe: 12 },

  /* 奇遇：每答一題有 p% 機率觸發，每天最多 max 次，每次之間至少隔 gap 題；答錯不扣分 */
  encounter: {
    p: 7, max: 2, gap: 3,
    type: { hermit: 40, boon: 25, demon: 20, funny: 15 },   // 隱士考驗／天降機緣／心魔試煉／搞笑事件的比例
    xp: { hermit: 15, demon: 20, tried: 3, boon: 12 },      // tried = 答錯的安慰修為
    gem: 40,            // 答對考驗時得到珍寶（收藏用）的機率 %
    capped: false       // false = 奇遇修為不占每日上限（一天最多 2 次，影響很小）
  },

  /* 老師／助教測試帳號：不受學號格式、章節開放日限制，可用測試工具。第一次登入一樣自設密碼。 */
  teachers: ["TEACHER"],

  /* 學號格式（用來擋打錯字；留空不檢查）。明志學號例：U11xxxxx */
  sidPattern: "^[A-Za-z]?\\d{7,9}$"
};
