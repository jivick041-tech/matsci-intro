/* ============================================================
   共用介面：提示訊息、登入視窗、境界列、老師測試工具
   各頁面：UI.mountBar("#bar")，再用 UI.onRender(fn) 加上自己的重繪
   ============================================================ */
(function () {
  "use strict";
  const $ = s => document.querySelector(s);
  const renders = [];
  let tb = null, barSel = null;

  function toast(m) {
    if (!tb) { tb = document.createElement("div"); tb.className = "toast"; document.body.appendChild(tb) }
    while (tb.children.length >= 3) tb.firstChild.remove();
    const d = document.createElement("div"); d.textContent = m; tb.appendChild(d); setTimeout(() => d.remove(), 2600);
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function loginDlg() {
    const ov = document.createElement("div"); ov.className = "ov";
    ov.innerHTML = `<div class="dlg"><h3>登入修煉場</h3><div class="hint" id="hint">請用學校學號。第一次登入時自己設定一組密碼，之後別人就無法用你的學號登入。</div>
      <input id="sid" placeholder="學號" autocomplete="username"><input id="sn" placeholder="姓名" autocomplete="name">
      <input id="pw" type="password" placeholder="密碼（至少 4 個字）" autocomplete="current-password">
      <input id="pw2" type="password" placeholder="再輸入一次密碼" autocomplete="new-password" hidden>
      <div class="err" id="er"></div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn ghost" id="cx">取消</button><button class="btn" id="ok">登入</button></div>
      <div class="hint" style="margin-top:10px">學號填錯、忘記密碼，或發現學號被別人註冊了，請告訴老師，由老師幫你更正或重設。</div></div>`;
    document.body.appendChild(ov); const q = s => ov.querySelector(s); q("#sid").focus();
    let setting = false; const b = q("#ok"), busy = t => { b.disabled = !!t; b.textContent = t || (setting ? "設定密碼並登入" : "登入") };
    const go = () => {
      q("#er").textContent = "";
      if (setting && q("#pw").value !== q("#pw2").value) { q("#er").textContent = "兩次輸入的密碼不一樣"; return }
      busy("登入中…");
      MS.login({ sid: q("#sid").value, name: q("#sn").value, pw: q("#pw").value, set: setting }, (err, info) => {
        if (err) { q("#er").textContent = err; busy(); return }
        if (info && info.need === "set") {
          setting = true; q("#pw2").hidden = false; q("#pw2").focus(); q("#sid").readOnly = q("#sn").readOnly = true;
          q("#hint").innerHTML = "<b>第一次登入</b>：請再輸入一次剛才的密碼確認。請記好這組密碼，之後換手機、換電腦都要用它登入。"; busy(); return
        }
        ov.remove();
      });
    };
    b.onclick = go; ["#pw", "#pw2"].forEach(k => q(k).onkeydown = e => { if (e.key === "Enter") go() }); q("#cx").onclick = () => ov.remove();
  }

  function barHTML() {
    const S = MS.state;
    if (!S.sid) return `<div class="who"><div class="t">尚未登入</div><div class="s">用學號登入，修為會跟著學號在手機與電腦間同步。下學期從頭開始修煉。</div></div><button class="btn" data-ui="login">登入</button>`;
    const L = MS.lvOf(S.xp), pct = L.next ? Math.round(L.into / L.next * 100) : 100, act = S.day && S.day.active;
    return `<div class="who"><div class="t">${esc(S.name)}　<span style="color:var(--gold)">${MS.titleOf(L.lv)}</span>${MS.isTeacher() ? ' <span class="pill tch">教師模式</span>' : ""}</div>
      <div class="s">修為 ${S.xp}　·　連續 ${S.streak} 天（最高 ${S.best}）　·　累計 ${S.activeDays} 天${S.day ? "　·　今日做題 " + S.day.acts + " 次" : ""}</div>
      <div class="xpbar"><i style="width:${pct}%"></i></div></div>
      <div><span class="pill ${act ? "ok" : ""}">${act ? "✓ 今日已練習" : "今日尚未練習"}</span><button class="btn ghost" data-ui="logout">登出</button></div>`;
  }

  /* 老師測試工具：只有老師帳號看得到 */
  function teacherHTML() {
    if (!MS.isTeacher()) return "";
    const off = MS.dayOffset;
    return `<div class="tpanel"><b>🧑‍🏫 老師測試工具</b>
      <button class="btn ghost sm" data-ui="xp">＋100 修為</button>
      <button class="btn ghost sm" data-ui="next">模擬到下一天</button>
      ${off ? `<button class="btn ghost sm" data-ui="today">回到今天（目前 +${off} 天）</button>` : ""}
      <button class="btn ghost sm" data-ui="sol">${document.body.classList.contains("showsol") ? "隱藏" : "顯示"}所有解答</button>
      <button class="btn ghost sm" data-ui="reset">清除我的紀錄</button>
      <span class="hint">老師帳號不受章節開放日限制；紀錄在 Sheet 標為「老師」。</span></div>`;
  }

  function render() {
    if (barSel) { const b = $(barSel); if (b) b.innerHTML = barHTML() + teacherHTML() }
    renders.forEach(fn => { try { fn() } catch (e) { console.error(e) } });
  }

  document.addEventListener("click", e => {
    const x = e.target.closest("[data-ui]"); if (!x) return;
    const k = x.dataset.ui;
    if (k === "login") loginDlg();
    else if (k === "logout") MS.logout();
    else if (k === "xp") MS.gain(100, "老師測試", { capped: false });
    else if (k === "next") { MS.setDayOffset(MS.dayOffset + 1); location.reload() }
    else if (k === "today") { MS.setDayOffset(0); location.reload() }
    else if (k === "sol") { document.body.classList.toggle("showsol"); render() }
    else if (k === "reset") { if (confirm("清除這個老師帳號在這台裝置與雲端的修煉紀錄？")) { MS.resetMe(); toast("已清除") } }
  });

  MS.on("gain", e => { if (!e.silent) toast("+" + e.x + " 修為" + (e.why ? "　" + e.why : "")); render() });
  MS.on("lose", e => { toast("−" + e.x + " 修為　" + (e.why || "")); render() });
  MS.on("levelUp", e => toast("🎉 突破至「" + e.title + "」"));
  MS.on("active", e => { toast("✓ 今日修煉完成，連續 " + e.streak + " 天"); render() });
  MS.on("capReached", () => toast("🌙 今日修為已達上限，明天再來"));
  MS.on("act", () => setTimeout(render, 0));
  MS.on("login", render);
  MS.on("logout", e => { render(); if (e && e.reason) toast(e.reason) });

  window.UI = {
    toast, loginDlg, render, esc,
    mountBar(sel) { barSel = sel },
    onRender(fn) { renders.push(fn) },
    start() { render(); MS.resume() }
  };
})();
