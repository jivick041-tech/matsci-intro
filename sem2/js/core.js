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
  const today = () => ymd(new Date());
  const dayDiff = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);

  /* ---------- 境界（沿用上學期，學生熟悉） ---------- */
  const MAXLV = 30, need = L => 40 + 20 * L;
  const REALMS = ["練氣期", "築基期", "金丹期", "元嬰期", "化神期", "煉虛期", "合體期", "大乘期", "渡劫期", "真仙境"], STAGES = ["初期", "中期", "後期"];
  function lvOf(xp) { let L = 1, r = xp; while (L < MAXLV && r >= need(L)) { r -= need(L); L++ } return { lv: L, into: r, next: L < MAXLV ? need(L) : 0 } }
  const titleOf = lv => lv >= MAXLV ? "飛升真仙" : REALMS[Math.floor((lv - 1) / 3)] + "・" + STAGES[(lv - 1) % 3];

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
  function store() { try { const all = readAll(); all.last = S.sid; all[S.sid || ""] = S; localStorage.setItem(KEY, JSON.stringify(all)) } catch (e) { } }
  function loadLocal(sid) { const all = readAll(); S = Object.assign(blank(), all[sid] || {}); S.mod = S.mod || {}; S.aw = S.aw || {} }

  /* ---------- 功能開關 ---------- */
  function isOpen(k) { const f = C.features[k]; if (!f) return false; if (f.on) return true; return !!(f.open && today() >= f.open) }
  function chapterOpen(c) { return c.open === "" || !!(c.open && today() >= c.open) }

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
      if (a.id && !S.aw[a.id]) { S.aw[a.id] = 1; x = gain(a.xp || 8, a.why || "答對") }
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
  let syncT = null, logQ = [], loadedFor = null;
  function log(ev) { if (!S.sid) return; ev.t = new Date().toISOString(); logQ.push(ev); if (logQ.length > 200) logQ.shift() }
  function save(now) { store(); clearTimeout(syncT); syncT = setTimeout(push, now ? 50 : 4000) }
  function push() {
    if (!ONLINE || !S.sid || loadedFor !== S.sid) return;
    const L = lvOf(S.xp).lv, sum = emit("summary", {}).filter(Boolean).reduce((o, x) => Object.assign(o, x), {});
    const body = Object.assign({ cohort: C.id, sid: S.sid, name: S.name, nick: S.nick, lv: L, title: titleOf(L), xp: S.xp, streak: S.streak, best: S.best, days: S.activeDays, data: JSON.stringify(S), logs: logQ.splice(0) }, sum);
    fetch(C.saveUrl, { method: "POST", mode: "no-cors", keepalive: true, credentials: "omit", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) })
      .catch(() => { logQ = body.logs.concat(logQ); save() });
  }
  addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") push() });

  function merge(r) {                                                       // 手機、電腦兩邊都有紀錄時，取修為較高的一份，其他欄位取聯集／較大值
    if (!r || typeof r !== "object" || r.cohort !== C.id) return;
    const base = (r.xp || 0) > S.xp ? Object.assign(blank(), r) : S, other = base === S ? r : S;
    base.aw = Object.assign({}, other.aw || {}, base.aw || {});
    base.best = Math.max(base.best || 0, other.best || 0); base.activeDays = Math.max(base.activeDays || 0, other.activeDays || 0);
    if ((other.lastActive || "") > (base.lastActive || "")) { base.lastActive = other.lastActive; base.streak = other.streak }
    base.mod = Object.assign({}, other.mod || {}, base.mod || {});
    emit("merge", { base, other });
    base.sid = S.sid; base.name = S.name || base.name; S = base;
  }

  /* ---------- 登入 ---------- */
  function login(sid, name, cb) {
    sid = String(sid || "").trim().toUpperCase(); name = String(name || "").trim();
    if (!sid || !name) { cb && cb("請輸入學號和姓名"); return }
    if (C.sidPattern && !new RegExp(C.sidPattern).test(sid)) { cb && cb("學號格式不對，請再檢查一次"); return }
    loadLocal(sid); S.sid = sid; S.name = name;
    const finish = err => { loadedFor = sid; ensureDay(); dailyLogin(); store(); emit("login", S); save(true); cb && cb(err || null) };
    if (!ONLINE) { finish(); return }
    jsonp({ action: "login", cohort: C.id, u: sid, n: name }, txt => {
      let r = null; try { r = JSON.parse(txt) } catch (e) { }
      if (r && r.err) { cb && cb(r.err); return }                          // 例如：不在修課名單
      if (r && r.data) { try { merge(JSON.parse(r.data)) } catch (e) { } }
      finish();   // 連不上雲端也先用本機紀錄，下次存檔再補傳
    });
  }
  function logout() { push(); const all = readAll(); all.last = ""; try { localStorage.setItem(KEY, JSON.stringify(all)) } catch (e) { } S = blank(); emit("logout") }
  function dailyLogin() { if (S.day.login) return; S.day.login = true; S.day.loginX = gain(R.loginBase + Math.min(20, 2 * (S.streak || 0)), "今日上山修煉") }
  function resume() { const all = readAll(); if (all.last) { loadLocal(all.last); if (S.sid && S.name) { login(S.sid, S.name); return true } } return false }

  /* ---------- 對外介面 ---------- */
  window.MS = {
    C, get state() { return S }, on, emit, today, dayDiff, hash: s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 },
    lvOf, titleOf, MAXLV, isOpen, chapterOpen,
    gain, lose, act, answer, log, save, store, login, logout, resume, ensureDay,
    mod(name, init) { S.mod[name] = S.mod[name] || (init ? init() : {}); return S.mod[name] },
    online: ONLINE
  };
})();
