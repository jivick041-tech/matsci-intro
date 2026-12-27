# sem2：材料科學導論（下）修煉場

網址：https://jivick041-tech.github.io/matsci-intro/sem2/　（上學期仍在 repo 根目錄，網址不變）

> 開發中，開學前才會從上學期首頁連過來。

## 資料夾

```
sem2/                 下學期修煉場
  index.html          練習簿主頁：版面與上學期相同（章節列、STEP 1–6、回饋）；頁首放修煉場功能按鈕
  diffusion.html      第 5 章互動教具（濃度分布模擬、log D 對 1/T、表 5.1/5.2）
  chapters/ch5.js     第 5 章內容（格式與上學期 CH2…CH12 相同）；新章節照這個格式新增，並加進 index.html
  css/wb.css          上學期練習簿的樣式（原樣抽出）
  js/wb.js            上學期練習簿的版面程式（原樣抽出），學習紀錄改接修煉場帳號
  cohorts/active.js   目前使用的屆別（換屆只改這一行）
  cohorts/115-2.js    屆別設定：Sheet 網址、開學日、章節順序與開放日、功能開關、修煉規則
  beast.html          靈蛋（學生只看到五顆蛋；破殼、進化等規則只在老師帳號顯示，學生端一律不說明）
  omen.html           天機籤（今日籤、紀錄、規則）
  daily.html          每日修煉（每天 3 輪、每輪 5 題，錯的題型優先重練）
  encounter.html      奇遇（待處理的奇遇、奇物收藏、紀錄）
  js/beast.js         角色與幼獸模組（每頁都載入；境界列小徽章、Sheet「角色／靈獸」欄）
  js/omen.js          天機籤模組（每天第一次練習自動抽；倍率掛在 beforeGain）
  js/qgen.js          隨機題產生器與作答、批改（每日修煉、奇遇共用）
  js/daily.js         每日修煉模組
  js/encounter.js     奇遇模組（答題後隨機觸發）
  chapters/ch5-gen.js 第 5 章隨機題型；新章節照這個格式寫 chN-gen.js，並在屆別設定的章節加 gen:true
  js/pd.js            相圖引擎（Cu–Ni、Pb–Sn、Cu–Ag、Mg–Pb、Fe–Fe₃C）：圖解、附圖、教具共用
  phase.html          第 9 章互動教具（拖動合金、連結線、槓桿、慢慢冷卻）
  chapters/ch9.js     第 9 章內容；ch9-gen.js 為隨機題型
  js/ttt.js           轉變圖引擎（共析鋼、1.13 與 0.35 wt% C 的 TTT／CCT、顯微組織示意圖）：圖解、附圖、教具共用
  ttt.html            第 10 章互動教具（核生成、Avrami、恆溫熱處理、連續冷卻）
  chapters/ch10.js    第 10 章內容；ch10-gen.js 為隨機題型
  js/beast-art.js     成獸、聖獸（各 10 種）與花紋的繪圖
  js/fetch.js         靈獸叼東西、小布袋、每日修煉的小幫忙；機率在 cohorts 的 fetch 段
  js/cards.js         重點卡（由 tools/build-cards.js 從章節內容產生；新增或修改章節後要重跑 node tools/build-cards.js）
  js/core.js          核心引擎：存檔、每日結算、修為、有練習判定、雲端同步、事件匯流排
  apps-script/Code.gs Google Sheet 後端（每屆一份 Sheet）
```

## 換一屆新生班

1. 開新 Google Sheet，貼上 `sem2/apps-script/Code.gs`，執行 `setup()`，部署成網頁應用程式。
2. 複製 `sem2/cohorts/115-2.js` → 例如 `116-2.js`，改 `id`、`term`、`saveUrl`、`termStart`、章節開放日。
3. `sem2/cohorts/active.js` 改成 `"116-2"`。
   每屆的瀏覽器存檔空間（`ms2:<屆別>`）各自獨立，新生從頭開始，也不會讀到學長姐的紀錄。

## 規則（沿用上學期）

- 一天拿到 20 新修為，**或**做題 10 次（含重做舊題、小考、每日修煉、論道、3D 教具）就算「有練習」——提早做完的同學不吃虧。
- 每日修為上限 150；重做已答對的題目每題 +2 溫故修為，每天最多 30。
- 下學期從頭開始，不繼承上學期的修為。

## 玩法模組怎麼接

各模組只透過 `MS.on(事件, fn)` 掛上核心，互不相依：
`dayStart`（每日結算、斷練判定）、`beforeGain`（加成／天機籤調整修為）、`gain`、`lose`、`act`、`answer`、`active`、`levelUp`、`login`、`merge`、`summary`（回傳要寫進 Sheet「學生」表的欄位，例如角色、靈獸、宗門）。
模組資料放在 `MS.mod("模組名")`，會跟著存檔一起同步。

## 帳號與密碼

- 學生第一次登入時自設密碼（至少 4 字，輸入兩次確認）。密碼在瀏覽器裡雜湊後才送出，Sheet「帳號」表只存加鹽後的雜湊，老師也看不到原密碼。
- 別人輸入你的學號，密碼不對就進不去；存檔也要密碼正確才寫得進 Sheet，別人無法覆蓋你的紀錄。
- 學號填錯、忘記密碼：在 Sheet 選單「修煉場管理」→「更改學號」／「重設學生密碼」。改姓名直接改「帳號」表的姓名欄。

## 角色與幼獸、天機籤的數值

都在 `cohorts/115-2.js` 的 `beast`、`omen` 兩段：轉修期限、破殼／成獸門檻、進化分支對應章節、籤的機率、倍率、天雷扣多少、新手保護次數、避雷符、土系守護冷卻天數。
每個修煉場頁面都要依序載入 `js/beast.js`、`js/omen.js`、`js/qgen.js`、`js/daily.js`、`js/encounter.js`（放在 `js/ui.js` 之後），天機籤、奇遇和兩台裝置的紀錄合併才會正常。

## 每日修煉與奇遇

數值在 `cohorts/115-2.js` 的 `daily`、`encounter` 兩段。

- 題目只存「章、題型、種子」，重新整理或換裝置都是同一題；答案由題目上顯示的數字算出。
- 每日修煉：做完一輪、至少作答 3 題，當天算有練習。修為計入每日上限。
- 奇遇：每答一題 7% 機率，每天最多 2 次，至少隔 3 題；答錯不扣分，奇遇修為不占每日上限。奇物只供收藏。

## 雲端存檔

- 同一人最快 25 秒上傳一次，離開頁面時立即上傳；沒送成功會自動重送，後端用批號避免重複記錄。
- Sheet 一格最多 5 萬字，所以「存檔」表的資料自動拆成多格，請勿手動修改。
- 改了 `Code.gs` 之後，要在 Apps Script 用「管理部署作業 → 編輯 → 新版本」更新，網址才不會變。

## 更新網站

推上 GitHub 前先執行 `sem2/stamp.sh`，替檔案加上版本號，避免學生的瀏覽器新舊檔案混用。

## 小考與情境闖關

- `exam.html?ch=5`。出題、批改都在 Apps Script 伺服器端，網頁拿不到答案。
- 題庫、劇情、寶物在 Apps Script 的程式後半段（`Quiz.gs`），**不放在這個公開的 repo**；備份在老師的 Google Drive「材料科學導論」資料夾。
- Sheet「小考設定」：把「開放」改成「是」學生才看得到，可設開始日、截止日、限時、次數。「小考紀錄」每次作答一列，「成績總表」是每人各項最高分。手動改過紀錄後，用選單「修煉場管理 → 重新計算小考成績」。
- 部署的程式 = `apps-script/Code.gs` ＋ `js/qgen.js` 的核心 ＋ `chapters/chN-gen.js` ＋ `Quiz.gs`，改了任何一份都要重新合併、部署新版本。
- 章節觀念區除了主圖 `fig`，可再加 `figs: [[圖名, 說明]]` 放第二張以後的圖。
- 章節檔 `exam: true` 時，章節頁才會出現入口按鈕。
