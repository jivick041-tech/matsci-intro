/** @OnlyCurrentDoc  只要求存取這一份試算表的權限 */
/* ============================================================
   材料科學導論（下）修煉場：Google Sheet 後端
   用法（每一屆做一次）：
   1. 開一份新的 Google Sheet → 擴充功能 → Apps Script，把這個檔案整份貼上。
   2. 執行一次 setup()（第一次會要求授權），自動建立四張工作表。
   3. 部署 → 新增部署作業 → 類型「網頁應用程式」
      執行身分：我；存取權：所有人 → 複製網址。
   4. 把網址貼到 sem2/cohorts/<屆別>.js 的 saveUrl。
   （選用）在「名單」填入修課學生的學號與姓名：有填就只讓名單上的人登入，空白則不檢查。

   帳號與密碼：
   - 學生第一次登入時自己設定密碼，「帳號」表只存密碼的雜湊值，老師也看不到原密碼。
   - 選單「修煉場管理 → 重設學生密碼」：清掉密碼，學生下次登入時重新設定。
   - 選單「修煉場管理 → 更改學號」：學生第一次填錯學號時，把錯的學號改成正確的，修為跟著搬過去。
   - 改姓名：直接在「帳號」表改姓名欄即可。
   ============================================================ */

const SH = {
  acct:   ["帳號", ["學號", "姓名", "密碼雜湊（勿改）", "建立時間", "最後登入", "備註"]],
  roster: ["名單", ["學號", "姓名", "備註"]],
  stu:    ["學生", ["學號", "姓名", "暱稱", "境界", "等級", "修為", "連續天數", "最高連續", "累計練習天數", "角色", "靈獸", "宗門", "首次登入", "最後上線", "身分", "小考", "每日修煉", "奇遇"]],
  log:    ["紀錄", ["時間", "學號", "類型", "章節", "題號", "答對", "來源", "秒數"]],
  save:   ["存檔", ["學號", "屆別", "更新時間", "資料（自動分段，勿改）"]]
};

function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.values(SH).forEach(([name, head]) => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight("bold");
    sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), 3).setNumberFormat("@");             // 學號一律當文字，避免開頭的 0 被吃掉
    if (name === "紀錄") sh.getRange(1, 1, sh.getMaxRows(), 1).setNumberFormat("yyyy-mm-dd hh:mm:ss");
    if (name === "存檔") sh.getRange(1, 3, sh.getMaxRows(), 1).setNumberFormat("yyyy-mm-dd hh:mm:ss");
  });
  const s1 = ss.getSheetByName("工作表1") || ss.getSheetByName("Sheet1");
  if (s1 && s1.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s1);
  const P = PropertiesService.getScriptProperties();
  if (!P.getProperty("SALT")) P.setProperty("SALT", Utilities.getUuid());   // 每份 Sheet 各自一組鹽值
  ss.getSheetByName("帳號").hideColumns(3);
}

/* ---------- 密碼 ---------- */
function seal(h) {
  const salt = PropertiesService.getScriptProperties().getProperty("SALT") || "";
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + "|" + h).map(b => ((b + 256) % 256).toString(16).padStart(2, "0")).join("");
}
function checkPw(sid, h) {                                                // 存檔時驗證：密碼對了才准寫入
  const ac = sheet("acct"), r = findRow(ac, sid);
  return !!(r && h && ac.getRange(r, 3).getValue() === seal(h));
}

/* ---------- 老師用的選單 ---------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu("修煉場管理")
    .addItem("重設學生密碼", "menuReset").addItem("更改學號", "menuRename").addItem("重新計算小考成績", "menuRegrade").addToUi();
}
function ask(t) { const ui = SpreadsheetApp.getUi(), r = ui.prompt(t, ui.ButtonSet.OK_CANCEL); return r.getSelectedButton() === ui.Button.OK ? r.getResponseText().trim().toUpperCase() : "" }
function menuReset() {
  const sid = ask("要重設密碼的學號"); if (!sid) return;
  const ac = sheet("acct"), r = findRow(ac, sid), ui = SpreadsheetApp.getUi();
  if (!r) { ui.alert("帳號表裡找不到 " + sid); return }
  ac.getRange(r, 3).setValue(""); ac.getRange(r, 6).setValue("密碼已於 " + new Date().toLocaleString() + " 重設");
  ui.alert(sid + " 的密碼已清除。請學生用原本的學號、姓名登入，重新設定密碼。");
}
function menuRename() {
  const ui = SpreadsheetApp.getUi(), from = ask("填錯的學號（目前帳號表上的）"); if (!from) return;
  const to = ask("正確的學號"); if (!to) return;
  const ac = sheet("acct");
  if (!findRow(ac, from)) { ui.alert("帳號表裡找不到 " + from); return }
  if (findRow(ac, to)) { ui.alert(to + " 已經有帳號了。請先確認哪一個才是本人，必要時手動刪掉其中一列再改。"); return }
  ["acct", "stu", "save"].forEach(k => { const sh = sheet(k), r = findRow(sh, from); if (r) sh.getRange(r, 1).setValue(to) });
  ["qlog", "grade"].forEach(k => { const sh = SH[k] && sheet(k), n = sh ? sh.getLastRow() : 0, c = k === "qlog" ? 2 : 1; for (let i = 2; i <= n; i++) if (String(sh.getRange(i, c).getValue()).toUpperCase() === from) sh.getRange(i, c).setValue(to) });
  const sv = sheet("save"), r = findRow(sv, to);
  if (r) { try { const d = JSON.parse(readSave(sv, r)); d.sid = to; writeSave(sv, r, JSON.stringify(d)) } catch (e) { } }
  ac.getRange(findRow(ac, to), 6).setValue("學號由 " + from + " 更正，" + new Date().toLocaleString());
  ui.alert("已把 " + from + " 改成 " + to + "。注意：學生的密碼和學號綁在一起，請再用「重設學生密碼」清掉 " + to + " 的密碼，讓學生用正確學號重新設定。");
}

/* ---------- 存檔分段：一格最多 5 萬字，整學期的紀錄會超過，所以拆成好幾格 ---------- */
const CHUNK = 45000, MAXCH = 12;
function readSave(sv, r) { return sv.getRange(r, 4, 1, Math.max(1, Math.min(MAXCH, sv.getLastColumn() - 3))).getValues()[0].map(x => String(x).replace(/^~/, "")).join("") }
function writeSave(sv, r, txt) {
  txt = String(txt || ""); if (txt.length > CHUNK * MAXCH) throw new Error("存檔太大");
  if (sv.getMaxColumns() < 3 + MAXCH) sv.insertColumnsAfter(sv.getMaxColumns(), 3 + MAXCH - sv.getMaxColumns());
  const a = []; for (let i = 0; i < MAXCH; i++) { const s = txt.slice(i * CHUNK, (i + 1) * CHUNK); a.push(s ? "~" + s : "") }   // 前面加 ~，避免片段被當成數字或公式
  sv.getRange(r, 4, 1, MAXCH).setValues([a]);
}
/* 學生可自訂的文字（姓名、靈獸名…）以 = + - @ 開頭時加上 '，不讓試算表當公式執行 */
const safe = (x, n) => { const s = String(x == null ? "" : x).slice(0, n || 120); return /^[=+\-@\t\r]/.test(s) ? "'" + s : s };
const num = x => Number(x) || 0;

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
      const sid = String(p.u || "").trim().toUpperCase(), name = String(p.n || "").trim(), h = String(p.h || "");
      if (!sid || !name || !/^[0-9a-f]{64}$/.test(h)) return out({ err: "登入資料不完整" }, cb);
      const ro = sheet("roster");
      if (ro && ro.getLastRow() > 1 && !/^TEACHER/.test(sid)) {            // 老師測試帳號不檢查名單
        const r = findRow(ro, sid);
        if (!r) return out({ err: "名單上找不到這個學號，請確認或洽老師" }, cb);
        const rn = String(ro.getRange(r, 2).getValue()).trim();
        if (rn && rn !== name) return out({ err: "學號與姓名不符，請再確認" }, cb);
      }
      const ac = sheet("acct"); let r = findRow(ac, sid);
      const stored = r ? String(ac.getRange(r, 3).getValue()) : "";
      if (r && stored) {                                                   // 已有帳號：比對密碼
        if (stored !== seal(h)) return out({ err: "密碼不對。忘記密碼，或這不是你註冊的帳號，請找老師處理。" }, cb);
        const an = String(ac.getRange(r, 2).getValue()).trim();
        if (an && an !== name) return out({ err: "姓名和註冊時填的不一樣（" + an.slice(0, 1) + "○○）。若是當初填錯，請找老師更正。" }, cb);
      } else {                                                             // 第一次登入，或老師剛重設過密碼
        if (p.set !== "1") return out({ need: "set" }, cb);
        const lock = LockService.getScriptLock(); lock.waitLock(20000);
        try {
          r = findRow(ac, sid);
          if (r && ac.getRange(r, 3).getValue()) return out({ err: "這個學號剛剛被註冊了。如果這是你的學號，請告訴老師。" }, cb);
          const an = r ? String(ac.getRange(r, 2).getValue()).trim() : "";
          if (an && an !== name) return out({ err: "姓名和帳號上的不一樣，請找老師確認。" }, cb);
          if (!r) { r = ac.getLastRow() + 1; ac.getRange(r, 1, 1, 4).setValues([[safe(sid, 20), safe(name, 30), "", new Date()]]) }
          ac.getRange(r, 3).setValue(seal(h));
          if (!ac.getRange(r, 2).getValue()) ac.getRange(r, 2).setValue(name);
        } finally { lock.releaseLock() }
      }
      ac.getRange(r, 5).setValue(new Date());
      const sv = sheet("save"), k = findRow(sv, sid);
      return out({ ok: 1, name: String(ac.getRange(r, 2).getValue()), data: k ? readSave(sv, k) : "" }, cb);
    }
    if (p.action === "ping") return out({ ok: 1, t: new Date().toISOString() }, cb);
    return out({ err: "unknown action" }, cb);
  } catch (err) { return out({ err: String(err) }, cb) }
}

/* ---------- 寫入：存檔＋練習紀錄 ---------- */
function doPost(e) {
  try { const q = JSON.parse(e.postData.contents); if (q.op === "quiz") return out(typeof quizApi === "function" ? quizApi(q) : { err: "小考功能尚未安裝" }) } catch (err) { return out({ err: String(err) }) }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return out({ err: "busy" });                    // 前端收到錯誤會稍後重送
  try {
    const b = JSON.parse(e.postData.contents), sid = String(b.sid || "").trim().toUpperCase(), now = new Date();
    if (!sid) return out({ err: "no sid" });
    if (!checkPw(sid, b.h)) return out({ err: "auth" });                    // 密碼不對就不寫入，別人無法覆蓋你的紀錄

    const sv = sheet("save"); let r = findRow(sv, sid);
    if (!r) { r = sv.getLastRow() + 1; sv.getRange(r, 1).setValue(sid) }
    sv.getRange(r, 2, 1, 2).setValues([[safe(b.cohort), now]]); writeSave(sv, r, b.data);

    const st = sheet("stu"); let k = findRow(st, sid);
    const first = k ? st.getRange(k, 13).getValue() : now, quiz = k ? st.getRange(k, 16).getValue() : "";   // 小考欄由伺服器寫，不接受前端送來的值
    if (!k) k = st.getLastRow() + 1;
    st.getRange(k, 1, 1, 18).setValues([[sid, safe(b.name, 30), safe(b.nick, 30), safe(b.title), num(b.lv) || 1, num(b.xp), num(b.streak), num(b.best), num(b.days),
      safe(b.char), safe(b.beast), safe(b.sect), first, now, /^TEACHER/.test(sid) ? "老師" : "學生", quiz, safe(b.daily), safe(b.enc)]]);

    const cache = CacheService.getScriptCache(), bid = /^\w{1,40}$/.test(b.bid || "") ? "b:" + b.bid : "";
    if (!(bid && cache.get(bid))) {                                         // 同一批紀錄重送時不重複記
      const logs = (b.logs || []).slice(0, 300).map(l => [l.t ? new Date(l.t) : now, sid, safe(l.kind), safe(l.ch), safe(l.id), l.ok === undefined ? "" : num(l.ok), safe(l.src || l.r || l.act || "", 300), num(l.sec) || ""]);
      if (logs.length) { const lg = sheet("log"), at = lg.getLastRow() + 1; if (lg.getMaxRows() < at + logs.length) lg.insertRowsAfter(lg.getMaxRows(), Math.max(1000, logs.length)); lg.getRange(at, 1, logs.length, 8).setValues(logs) }
      if (bid) cache.put(bid, "1", 21600);
    }
    return out({ ok: 1 });
  } catch (err) { return out({ err: String(err) }) } finally { lock.releaseLock() }
}
