/* ============================================================
   材料科學導論（下）修煉場：Google Sheet 後端
   用法（每一屆做一次）：
   1. 開一份新的 Google Sheet → 擴充功能 → Apps Script，把這個檔案整份貼上。
   2. 執行一次 setup()（第一次會要求授權），自動建立四張工作表。
   3. 部署 → 新增部署作業 → 類型「網頁應用程式」
      執行身分：我；存取權：所有人 → 複製網址。
   4. 把網址貼到 part2/cohorts/<屆別>.js 的 saveUrl。
   （選用）在「名單」填入修課學生的學號與姓名：有填就只讓名單上的人登入，空白則不檢查。
   ============================================================ */

const SH = {
  roster: ["名單", ["學號", "姓名", "備註"]],
  stu:    ["學生", ["學號", "姓名", "暱稱", "境界", "等級", "修為", "連續天數", "最高連續", "累計練習天數", "角色", "靈獸", "宗門", "首次登入", "最後上線"]],
  log:    ["紀錄", ["時間", "學號", "類型", "章節", "題號", "答對", "來源", "秒數"]],
  save:   ["存檔", ["學號", "屆別", "更新時間", "資料"]]
};

function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.values(SH).forEach(([name, head]) => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight("bold");
    sh.setFrozenRows(1);
  });
  const s1 = ss.getSheetByName("工作表1") || ss.getSheetByName("Sheet1");
  if (s1 && s1.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s1);
}

const sheet = k => SpreadsheetApp.getActive().getSheetByName(SH[k][0]);
function findRow(sh, sid) {
  const n = sh.getLastRow(); if (n < 2) return 0;
  const ids = sh.getRange(2, 1, n - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]).trim().toUpperCase() === sid) return i + 2;
  return 0;
}
function out(obj, cb) {
  const txt = JSON.stringify(JSON.stringify(obj));          // 前端收到的是字串，再自行 JSON.parse
  return cb ? ContentService.createTextOutput(cb + "(" + txt + ")").setMimeType(ContentService.MimeType.JAVASCRIPT)
            : ContentService.createTextOutput(JSON.parse(txt)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- 讀取：登入、取回存檔 ---------- */
function doGet(e) {
  const p = e.parameter || {}, cb = /^[\w$]+$/.test(p.cb || "") ? p.cb : "";
  try {
    if (p.action === "login") {
      const sid = String(p.u || "").trim().toUpperCase(), name = String(p.n || "").trim();
      const ro = sheet("roster");
      if (ro && ro.getLastRow() > 1) {
        const r = findRow(ro, sid);
        if (!r) return out({ err: "名單上找不到這個學號，請確認或洽老師" }, cb);
        const rn = String(ro.getRange(r, 2).getValue()).trim();
        if (rn && name && rn !== name) return out({ err: "學號與姓名不符，請再確認" }, cb);
      }
      const sv = sheet("save"), r = findRow(sv, sid);
      return out({ ok: 1, data: r ? sv.getRange(r, 4).getValue() : "" }, cb);
    }
    if (p.action === "ping") return out({ ok: 1, t: new Date().toISOString() }, cb);
    return out({ err: "unknown action" }, cb);
  } catch (err) { return out({ err: String(err) }, cb) }
}

/* ---------- 寫入：存檔＋練習紀錄 ---------- */
function doPost(e) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const b = JSON.parse(e.postData.contents), sid = String(b.sid || "").trim().toUpperCase(), now = new Date();
    if (!sid) return out({ err: "no sid" });

    const sv = sheet("save"); let r = findRow(sv, sid);
    if (!r) { r = sv.getLastRow() + 1; sv.getRange(r, 1).setValue(sid) }
    sv.getRange(r, 2, 1, 3).setValues([[b.cohort || "", now, b.data || ""]]);

    const st = sheet("stu"); let k = findRow(st, sid);
    const first = k ? st.getRange(k, 13).getValue() : now;
    if (!k) k = st.getLastRow() + 1;
    st.getRange(k, 1, 1, 14).setValues([[sid, b.name || "", b.nick || "", b.title || "", b.lv || 1, b.xp || 0, b.streak || 0, b.best || 0, b.days || 0,
      b.role || "", b.beast || "", b.sect || "", first, now]]);

    const logs = (b.logs || []).map(l => [l.t ? new Date(l.t) : now, sid, l.kind || "", l.ch || "", l.id || "", l.ok === undefined ? "" : l.ok, l.src || "", l.sec || ""]);
    if (logs.length) { const lg = sheet("log"); lg.getRange(lg.getLastRow() + 1, 1, logs.length, 8).setValues(logs) }
    return out({ ok: 1 });
  } finally { lock.releaseLock() }
}
