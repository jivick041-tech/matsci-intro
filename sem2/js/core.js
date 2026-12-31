/* ============================================================
   材料科學導論（下）練習簿：核心引擎
   負責：屆別設定、存檔（本機＋Google Sheet）、每日結算、修為、
        「有練習」判定、連續天數、事件匯流排（給角色、奇遇、天機籤等模組掛上來）
   各玩法模組只透過 MS.on(...) / MS.gain(...) / MS.state 溝通，互不直接相依。
   ============================================================ */
(function () {
  "use strict";
  const C = window.COHORT;
  if (!C) { document.write("<p style='padding:2em'>找不到屆別設定檔，請檢查 cohorts/active.js。</p>"); return; }
  const R = C.rules;
  const KEY = "ms2:" + C.id;                       // 每屆、每學期各自一個存檔空間：下學期從頭開始，不繼承上學期
  const ONLINE = /^https?:$/.test(location.protocol) && !!C.saveUrl;

  /* ---------- 日期工具（以台灣時間計） ---------- */
  const ymd = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const dayOff = () => { try { return +localStorage.getItem("ms2-dayoff") || 0 } catch (e) { return 0 } };   // 老師測試用：模擬往後幾天
  const today = () => ymd(new Date(Date.now() + dayOff() * 864e5));
  const dayDiff = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);

  /* ---------- 境界（名稱由屆別設定 realms／stages／topRealm 決定） ---------- */
  const MAXLV = 30, EASE = C.ease || {}, need = L => Math.round((40 + 20 * L) * (L >= (EASE.from || 99) ? EASE.mult : 1));   // ease：後段降低升級所需修為
  const REALMS = C.realms || ["凡境", "聞弦", "鳴骨", "成丹", "點墨", "種蓮", "觀山", "燃燈", "登樓", "執棋"], STAGES = C.stages || ["初窺", "入微", "圓滿"], TOP = C.topRealm || "畫境";
  function lvOf(xp) { let L = 1, r = xp; while (L < MAXLV && r >= need(L)) { r -= need(L); L++ } return { lv: L, into: r, next: L < MAXLV ? need(L) : 0 } }
  const titleOf = lv => lv >= MAXLV ? TOP : REALMS[Math.floor((lv - 1) / 3)] + "・" + STAGES[(lv - 1) % 3];

  /* ---------- 事件匯流排 ---------- */
  const H = {};
  const on = (ev, fn) => { (H[ev] = H[ev] || []).push(fn) };
  const emit = (ev, data) => (H[ev] || []).map(fn => { try { return fn(data) } catch (e) { console.error(ev, e) } });

  /* ---------- 狀態 ---------- */
  function blank() {
    return {
      v: 1, cohort: C.id, sid: "", name: "", nick: "",
      xp: 0, streak: 0, best: 0, lastActive: "", activeDays: 0, settled: "",
      aw: {},          // 已領過獎勵的題目／事件（防重複刷修為）
      day: null,       // 今天的紀錄
      mod: {},         // 各玩法模組自己的資料：mod.beast、mod.omen、mod.encounter……
      ver: 0
    };
  }
  let S = blank();

  function readAll() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {} } catch (e) { return {} } }
  function store() { S.at = Math.max(Date.now(), (S.at || 0) + 1); try { const all = readAll(); all.last = S.sid; all[S.sid || ""] = S; localStorage.setItem(KEY, JSON.stringify(all)) } catch (e) { } }
  function loadLocal(sid) { const all = readAll(); S = Object.assign(blank(), all[sid] || {}); S.mod = S.mod || {}; S.aw = S.aw || {} }

  /* ---------- 功能開關 ---------- */
  const norm0 = x => String(x || "").trim().toUpperCase();
  function isTeacher() { return !!S.sid && (C.teachers || []).map(norm0).includes(S.sid) }
  function isOpen(k) { const f = C.features[k]; if (!f) return false; if (f.on || isTeacher()) return true; return !!(f.open && today() >= f.open) }
  function chapterOpen(c) { return isTeacher() || c.open === "" || !!(c.open && today() >= c.open) }

  /* ---------- 每日結算 ---------- */
  function ensureDay() {
    const t = today();
    if (S.day && S.day.d === t) return;
    let missed = 0;
    if (S.lastActive && S.lastActive < t) {
      missed = Math.max(0, dayDiff(S.lastActive, t) - 1);
      if (missed > 0) S.streak = 0;
    }
    S.day = { d: t, xp: 0, cap: 0, loginX: 0, acts: 0, rv: 0, active: false, login: false };
    emit("dayStart", { date: t, missed, idle: missed > R.idleGrace });   // 斷練軟懲罰、天機籤重置等由模組處理
    store();
  }

  /* ---------- 修為 ---------- */
  function gain(x, why, opt) {
    opt = opt || {}; ensureDay(); x = Math.round(x); if (x <= 0) return 0;
    emit("beforeGain", { x, why, opt, set: v => { x = v } });               // 宗門加成、天機籤吉凶等可在此調整
    if (opt.capped !== false) { const room = R.dayCap - S.day.cap; if (room <= 0) { emit("capReached"); return 0 } x = Math.min(x, room); S.day.cap += x }
    const before = lvOf(S.xp).lv;
    S.xp += x; S.day.xp += x; S.ver++;
    if (!S.day.active && (S.day.cap - S.day.loginX) >= R.activeXp) markActive();
    emit("gain", { x, why, silent: !!opt.silent });
    const after = lvOf(S.xp).lv; for (let L = before + 1; L <= after; L++) emit("levelUp", { lv: L, title: titleOf(L) });
    save(); return x;
  }
  function lose(x, why) {                                                   // 只用在天雷這類小懲罰：不會變負數、不會掉境界
    ensureDay(); const floor = (() => { const L = lvOf(S.xp).lv; let c = 0; for (let k = 1; k < L; k++) c += need(k); return c })();
    const real = Math.max(0, Math.min(Math.round(x), S.xp - floor)); if (!real) return 0;
    S.xp -= real; S.ver++; emit("lose", { x: real, why }); save(); return real;
  }

  /* ---------- 「有練習」判定（上學期規則：做題就算，不只看新修為） ---------- */
  function act(n, kind) {
    ensureDay(); S.day.acts += (n || 1);
    emit("act", { n: n || 1, kind });                                       // 奇遇觸發等掛在這裡
    if (!S.day.active && S.day.acts >= R.activeActs) markActive();
    save();
  }
  function markActive() {
    const t = today(); S.day.active = true; if (S.lastActive === t) return;
    const gap = S.lastActive ? dayDiff(S.lastActive, t) : 99;
    S.streak = gap === 1 ? S.streak + 1 : 1; S.best = Math.max(S.best, S.streak);
    S.lastActive = t; S.activeDays++;
    emit("active", { streak: S.streak });
  }

  /* ---------- 作答入口（章節頁、每日修煉、奇遇都呼叫這個） ---------- */
  // a = { id:"ch5-q12", ch:5, ok:true, src:"chapter"|"daily"|"quiz"|"encounter", sec:35 }
  function answer(a) {
    ensureDay(); act(1, a.src);
    log({ kind: "answer", ch: a.ch || "", id: a.id || "", ok: a.ok ? 1 : 0, src: a.src || "", sec: a.sec || 0 });
    let x = 0;
    if (a.ok) {
      if (a.fresh) x = gain(a.xp || 8, a.why || "答對", { silent: a.silent, capped: a.capped });   // 隨機題：每次都是新題，不記入 aw
      else if (a.id && !S.aw[a.id]) { S.aw[a.id] = 1; x = gain(a.xp || 8, a.why || "答對"); S.aw[a.id] = Math.max(1, x) }   // 記下實得修為，兩台裝置合併時才補得回來
      else if (S.day.rv < R.reviewCap) { const g = Math.min(R.reviewXp, R.reviewCap - S.day.rv); S.day.rv += g; x = gain(g, "溫故", { silent: true }) }
    }
    emit("answer", Object.assign({ gained: x }, a));
    return x;
  }

  /* ---------- 雲端（Google Sheet / Apps Script） ---------- */
  function jsonp(params, cb) {
    if (!ONLINE) { cb(null); return }
    const nm = "__ms" + Math.random().toString(36).slice(2), s = document.createElement("script"); let done = false;
    const fin = v => { if (done) return; done = true; try { delete window[nm] } catch (e) { } s.remove(); cb(v) };
    window[nm] = fin; s.onerror = () => fin(null); setTimeout(() => fin(null), 15000);
    s.src = C.saveUrl + "?" + Object.entries(params).map(([k, v]) => k + "=" + encodeURIComponent(v)).join("&") + "&cb=" + nm;
    document.head.appendChild(s);
  }
  let syncT = null, logQ = [], loadedFor = null, dirty = false, lastPush = 0;
  const failed = [];                                                        // 沒送成功的紀錄批次；用同一個 bid 重送，後端不會重複記
  /* 寄件匣：還沒確認送達的紀錄先存在這台裝置，換頁或斷線都不會遺失；送達後刪除。
     後端記得批號 6 小時，所以「不確定有沒有送到」的只在 5 小時內重送，「確定沒送到」的（fail）保留到送出為止 */
  const OUT = KEY + ":out";
  const outbox = f => { let a = []; try { a = JSON.parse(localStorage.getItem(OUT) || "[]") } catch (e) { } if (f) { a = f(a).slice(-20); try { a.length ? localStorage.setItem(OUT, JSON.stringify(a)) : localStorage.removeItem(OUT) } catch (e) { } } return a };
  function refill() { const now = Date.now(); outbox(a => a.filter(b => b.fail || now - b.at < 18e6)).filter(b => b.sid === S.sid && !failed.some(f => f.bid === b.bid)).forEach(b => failed.push(b)); if (failed.length) save() }
  /* 離開頁面時還沒送出的紀錄（例如一開頁就斷線），也收進寄件匣 */
  function stash() { if (!ONLINE || !S.sid || !logQ.length) return; const b = { sid: S.sid, bid: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), logs: logQ.splice(0), at: Date.now(), fail: 1 }; outbox(a => a.concat(b)); failed.push(b); dirty = true }
  function log(ev) { if (!S.sid) return; ev.t = new Date().toISOString(); logQ.push(ev); if (logQ.length > 200) logQ.shift() }
  const GAP = 25000;                                                        // 全班同時練習時，同一人至少隔 25 秒才上傳一次（離開頁面時立即上傳）
  let gapNow = GAP;                                                         // 後端變慢（全班同時在線）時自動拉長間隔，讓出時間給小考
  function save(now) {
    store(); dirty = true; if (syncT && !now) return; clearTimeout(syncT);
    syncT = setTimeout(push, now ? 50 : Math.max(4000, gapNow - (Date.now() - lastPush)));
  }
  function push() {
    clearTimeout(syncT); syncT = null;
    if (!ONLINE || !S.sid || !H_ || loadedFor !== S.sid || !dirty || pulling) return;   // 合併完成後 pull() 會再呼叫 save()
    const L = lvOf(S.xp).lv, sum = emit("summary", {}).filter(Boolean).reduce((o, x) => Object.assign(o, x), {});
    const sid = S.sid, batch = failed.length ? failed.shift() : { sid, bid: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), logs: logQ.splice(0) };
    if (batch.sid !== sid) return push();                                  // 換人登入：丟掉前一位沒送出的批次，不混在一起
    const body = JSON.stringify(Object.assign({ cohort: C.id, sid, h: H_, bid: batch.bid, role: isTeacher() ? "老師" : "學生", name: S.name, nick: S.nick, lv: L, title: titleOf(L), xp: S.xp, streak: S.streak, best: S.best, days: S.activeDays, data: JSON.stringify(S), logs: batch.logs }, sum));
    dirty = false; lastPush = Date.now();
    if (batch.logs.length) outbox(a => a.filter(x => x.bid !== batch.bid).concat({ sid, bid: batch.bid, logs: batch.logs, at: batch.at || Date.now() }));
    const retry = () => { outbox(a => { a.forEach(x => { if (x.bid === batch.bid) x.fail = 1 }); return a }); if (S.sid !== sid) return; failed.push(batch); dirty = true; gapNow = Math.min(180000, gapNow * 2); if (!syncT) syncT = setTimeout(push, gapNow * (.7 + Math.random() * .6)) };
    fetch(C.saveUrl, { method: "POST", keepalive: new Blob([body]).size < 60000, credentials: "omit", headers: { "Content-Type": "text/plain;charset=utf-8" }, body })   // keepalive 上限 64 KB
      .then(r => r.json()).then(r => {
        gapNow = Math.min(180000, Math.max(GAP, (Date.now() - lastPush) * 15)); if (r.ok) outbox(a => a.filter(x => x.bid !== batch.bid)); if (S.sid !== sid) return;
        if (r.err === "auth") { authSet(sid, ""); H_ = ""; S = blank(); emit("logout", { reason: "密碼已變更，請重新登入" }) }
        else if (r.err) retry();
        else if (failed.length || logQ.length) save();
      }).catch(retry);
  }
  /* 小考、闖關：伺服器出題與批改。回傳 Promise，結果一定是物件（失敗時有 err） */
  function api(o) {
    if (!ONLINE) return Promise.resolve({ err: "小考需要連上雲端" }); if (!S.sid || !H_) return Promise.resolve({ err: "請先登入" });
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 40000);
    return fetch(C.saveUrl, { method: "POST", credentials: "omit", signal: ctl.signal, headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ op: "quiz", sid: S.sid, h: H_ }, o)) })
      .then(r => r.json()).then(r => r.err === "auth" ? { err: "密碼已變更，請重新登入" } : r).catch(() => ({ err: "連線失敗，請檢查網路後再試", net: 1 })).finally(() => clearTimeout(t));
  }
  /* 同一台裝置開了好幾個分頁（練習簿、教具、每日修煉）：以最新的本機存檔為準，避免舊分頁蓋掉新紀錄 */
  function adopt() {
    if (!S.sid || !H_) return; const l = readAll()[S.sid];
    if (l && l.cohort === C.id && (l.at || 0) > (S.at || 0)) { S = Object.assign(blank(), l); emit("sync") }
  }
  addEventListener("storage", e => { if (e.key === KEY) adopt() });
  addEventListener("pageshow", adopt);
  addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { push(); stash() } else { adopt(); pull() } });
  addEventListener("pagehide", stash);

  /* 章節作答紀錄：兩台裝置取聯集，答對過就算答對。放在核心，因為在任何一頁登入都可能合併 */
  function mergeWb(base, other) {
    const a = (base.mod || {}).wb, b = (other.mod || {}).wb; if (!a || !b || a === b) return;
    a.q = a.q || {}; Object.entries(b.q || {}).forEach(([k, r]) => { const m = a.q[k]; if (!m || (r.ok && !m.ok)) a.q[k] = r });
    a.star = Object.assign({}, b.star, a.star);
    const pa = (a.prog = a.prog || {}).ch = (a.prog || {}).ch || {}, pb = (b.prog || {}).ch || {};
    Object.entries(pb).forEach(([n, c]) => {
      const m = pa[n]; if (!m) { pa[n] = c; return } m.qs = m.qs || {};
      Object.entries(c.qs || {}).forEach(([k, r]) => { const x = m.qs[k]; if (!x) m.qs[k] = r; else { x.ok = !!(x.ok || r.ok); x.tries = Math.max(x.tries || 0, r.tries || 0) } });
      m.time = Math.max(m.time || 0, c.time || 0); m.self = Object.assign({}, c.self, m.self); m.rating = m.rating || c.rating || 0;
      if ((c.changed || 0) > (m.changed || 0) && c.comment) m.comment = c.comment; m.changed = Math.max(m.changed || 0, c.changed || 0);
    });
  }
  /* 換到別台裝置練完再回來：先把雲端較新的紀錄拿回來合併，再繼續上傳，避免舊分頁蓋掉新紀錄 */
  let pulling = false, lastPull = 0, lastUse = Date.now();
  function pull() {
    if (!ONLINE || pulling || !S.sid || !H_ || loadedFor !== S.sid || Date.now() - lastPull < 60000) return;
    const sid = S.sid; pulling = true;
    jsonp({ action: "login", cohort: C.id, u: sid, n: S.name, h: H_, set: 0 }, txt => {
      pulling = false; lastPull = Date.now(); if (S.sid !== sid) return;
      let r = null; try { r = JSON.parse(txt) } catch (e) { }
      if (r && r.data) try { const d = JSON.parse(r.data); if ((d.ver || 0) !== (S.ver || 0) || d.xp !== S.xp) { merge(d); store(); dirty = true; emit("sync") } } catch (e) { }
      if (dirty) save();
    });
  }
  ["pointerdown", "keydown"].forEach(ev => addEventListener(ev, () => { const t = Date.now(); if (t - lastUse > 3e5) pull(); lastUse = t }, { passive: true, capture: true }));

  function merge(r) {                                                       // 手機、電腦兩邊都有紀錄時，取修為較高的一份，其他欄位取聯集／較大值
    if (!r || typeof r !== "object" || r.cohort !== C.id) return;
    const base = (r.xp || 0) > S.xp ? Object.assign(blank(), r) : S, other = base === S ? r : S;
    /* 只在另一台裝置答對過的題目：把當時拿到的修為補進來（已合併過的不會重複加） */
    const A = base.aw || {}, add = Object.entries(other.aw || {}).reduce((t, [k, v]) => t + (!A[k] && v > 1 ? v : 0), 0); base.xp = (base.xp || 0) + add;
    base.aw = Object.assign({}, other.aw || {}, A);
    const da = base.day, db = other.day;                                    // 今天的紀錄：取日期較新的；同一天取較大值
    if (db && (!da || db.d > da.d)) base.day = Object.assign({}, db);
    else if (da && db && da.d === db.d) ["xp", "cap", "loginX", "acts", "rv"].forEach(k => { da[k] = Math.max(da[k] || 0, db[k] || 0) }), da.active = da.active || db.active, da.login = da.login || db.login;
    mergeWb(base, other);
    base.best = Math.max(base.best || 0, other.best || 0); base.activeDays = Math.max(base.activeDays || 0, other.activeDays || 0);
    if ((other.lastActive || "") > (base.lastActive || "")) { base.lastActive = other.lastActive; base.streak = other.streak }
    base.mod = Object.assign({}, other.mod || {}, base.mod || {});
    emit("merge", { base, other });
    base.sid = S.sid; base.name = S.name || base.name; S = base;
  }

  /* ---------- 登入（學號＋姓名＋自設密碼） ----------
     密碼只在瀏覽器裡做雜湊（SHA-256），雲端與本機都只存雜湊值，看不到原密碼。
     第一次登入：伺服器回 need:"set" → 介面請學生再輸入一次確認 → 帶 set:1 建立帳號。
     之後別人拿同一個學號登入，密碼不對就進不去；忘記密碼或學號填錯，由老師在 Sheet 處理。 */
  let H_ = "";                                                              // 目前登入者的密碼雜湊（只放記憶體與本機 _auth，不進存檔資料）
  async function pwHash(sid, pw) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("matsci2|" + sid + "|" + pw));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
  }
  const norm = sid => String(sid || "").trim().toUpperCase();
  function authGet(sid) { return (readAll()._auth || {})[sid] || "" }
  function authSet(sid, h) { try { const all = readAll(); all._auth = all._auth || {}; if (h) all._auth[sid] = h; else delete all._auth[sid]; localStorage.setItem(KEY, JSON.stringify(all)) } catch (e) { } }

  // o = { sid, name, pw, set }；cb(err, info)　info.need==="set" 表示第一次登入，要請學生確認密碼
  async function login(o, cb) {
    cb = cb || (() => { });
    const sid = norm(o.sid), name = String(o.name || "").trim();
    if (!sid || !name) return cb("請輸入學號和姓名");
    if (C.sidPattern && !(C.teachers || []).map(norm0).includes(sid) && !new RegExp(C.sidPattern).test(sid)) return cb("學號格式不對，請再檢查一次");
    let h = o.h || "";
    if (!h) { const pw = String(o.pw || ""); if (pw.length < 4) return cb("密碼至少 4 個字"); h = await pwHash(sid, pw) }
    const finish = () => { loadedFor = sid; lastPull = Date.now(); H_ = h; authSet(sid, h); ensureDay(); dailyLogin(); store(); emit("login", S); refill(); save(true); cb(null) };

    if (!ONLINE) {                                                          // 沒設定雲端（開發測試）：改在本機比對
      const reg = readAll()._reg || {}, old = reg[sid];
      if (!old && !o.set) return cb(null, { need: "set" });
      if (old && old !== h) return cb("密碼不對。忘記密碼請找老師重設。");
      if (!old) { try { const all = readAll(); all._reg = Object.assign(all._reg || {}, { [sid]: h }); localStorage.setItem(KEY, JSON.stringify(all)) } catch (e) { } }
      loadLocal(sid); S.sid = sid; S.name = S.name || name; return finish();
    }
    jsonp({ action: "login", cohort: C.id, u: sid, n: name, h, set: o.set ? 1 : 0 }, txt => {
      let r = null; try { r = JSON.parse(txt) } catch (e) { }
      if (!r) {                                                             // 連不上雲端：以前在這台裝置登入過、密碼相同才放行
        if (authGet(sid) === h) { loadLocal(sid); S.sid = sid; S.name = S.name || name; return finish() }
        return cb("連不上伺服器，請稍後再試");
      }
      if (r.err) { if (o.h) authSet(sid, ""); return cb(r.err) }          // 老師重設過密碼時，記住的舊雜湊會失效
      if (r.need === "set") return cb(null, { need: "set" });
      loadLocal(sid); S.sid = sid; S.name = r.name || name;
      if (r.data) { try { merge(JSON.parse(r.data)) } catch (e) { } }
      finish();
    });
  }
  function logout() { push(); authSet(S.sid, ""); H_ = ""; const all = readAll(); all.last = ""; try { localStorage.setItem(KEY, JSON.stringify(all)) } catch (e) { } S = blank(); emit("logout") }
  function dailyLogin() { if (S.day.login) return; S.day.login = true; const x = R.loginBase + Math.min(20, 2 * (S.streak || 0)); S.day.loginX = x; S.day.loginX = gain(x, "今日上山修煉") }   // 先記下登入修為再給，光登入不算「有練習」
  function resume() {
    const all = readAll(), sid = all.last, h = sid && authGet(sid); if (!h) return false;
    loadLocal(sid); if (!S.name) return false;
    login({ sid, name: S.name, h }, err => { if (err) { S = blank(); emit("logout", { reason: err }) } });
    return true;
  }

  /* ---------- 對外介面 ---------- */
  window.MS = {
    C, get state() { return S }, on, emit, today, dayDiff, hash: s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 },
    lvOf, titleOf, MAXLV, isOpen, chapterOpen, isTeacher,
    setDayOffset(n) { try { n ? localStorage.setItem("ms2-dayoff", n) : localStorage.removeItem("ms2-dayoff") } catch (e) { } }, get dayOffset() { return dayOff() },
    resetMe() { const sid = S.sid, name = S.name; const all = readAll(); delete all[sid]; try { localStorage.setItem(KEY, JSON.stringify(all)) } catch (e) { } const keepH = H_; S = blank(); S.sid = sid; S.name = name; H_ = keepH; ensureDay(); store(); save(true); emit("login", S) },
    gain, lose, act, answer, log, api, save, store, login, logout, resume, ensureDay,
    mod(name, init) { S.mod[name] = S.mod[name] || (init ? init() : {}); return S.mod[name] },
    online: ONLINE
  };
})();
