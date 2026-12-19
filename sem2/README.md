# sem2：材料科學導論（下）修煉場

網址：https://jivick041-tech.github.io/matsci-intro/sem2/　（上學期仍在 repo 根目錄，網址不變）

> 開發中，開學前才會從上學期首頁連過來。

## 資料夾

```
sem2/                 下學期修煉場
  index.html          首頁：登入、境界列、今日修煉、章節、陸續開放
  ch.html             章節頁（製作中）
  cohorts/active.js   目前使用的屆別（換屆只改這一行）
  cohorts/115-2.js    屆別設定：Sheet 網址、開學日、章節順序與開放日、功能開關、修煉規則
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
