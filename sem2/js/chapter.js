/* ============================================================
   章節頁引擎：觀念區、課本習題、章節小考、表格與工具、自評回饋
   內容來自 chapters/chN.js（window.CHAPTER），作答透過 MS.answer 記錄
   ============================================================ */
(function () {
  "use strict";
  if (window.SEM2_LOCKED) return;
  const CH = window.CHAPTER, C = MS.C, $ = s => document.querySelector(s), esc = UI.esc;
  if (!CH) { document.body.innerHTML = "<p style='padding:2em'>這一章還在製作中，敬請期待。<a href='./'>← 回修煉場</a></p>"; return }
  const KEY = "ch" + CH.ch;
  const XP = { zone: 8, prob: 12, probMc: 8, quizPer: 3, fb: 5 };
  const cfg = (C.chapters || []).find(c => c.ch === CH.ch);

  document.title = "Chapter " + CH.ch + " " + CH.en + "｜" + C.course;
  $("#chnum").textContent = "Chapter " + CH.ch;
  $("#chtitle").textContent = CH.en;
  $("#chzh").textContent = CH.name + "　·　" + C.textbook;
  $("#foot").textContent = C.teacher + "　·　題號依 Callister 第 10 版";

  /* ---------- 題目清單與編號 ---------- */
  const ZQ = [], PQ = [];
  CH.zones.forEach((z, zi) => z.qs.forEach((q, i) => { q.id = "c" + CH.ch + "-" + z.code + "-" + (i + 1); q.kind = "zone"; q.zone = z.code; ZQ.push(q) }));
  const seen = {}; let grp = "";
  CH.probs.forEach(q => { seen[q.ref] = (seen[q.ref] || 0) + 1; q.id = "c" + CH.ch + "-p" + q.ref + (seen[q.ref] > 1 ? "-" + seen[q.ref] : ""); q.kind = "prob"; if (q.grp) grp = q.grp; q.g = grp; PQ.push(q) });
  const ALL = ZQ.concat(PQ), byId = {}; ALL.forEach(q => byId[q.id] = q);

  const M = () => { const m = MS.mod(KEY, () => ({ ans: {}, quiz: { best: null, n: 0, hist: [] }, fb: null })); m.ans = m.ans || {}; m.quiz = m.quiz || { best: null, n: 0, hist: [] }; return m };

  /* ---------- 數值解析：4.1e-3、4.1×10^-3、4.1x10⁻³、138,300 都可以 ---------- */
  function parseNum(s) {
    s = String(s || "").trim().replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/g, c => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c) >= 0 ? String("⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c)) : "-")
      .replace(/[−–]/g, "-").replace(/,/g, "").replace(/\s+/g, "");
    let m = s.match(/^([-+]?\d*\.?\d+)(?:[x×*·]10\^?\(?([-+]?\d+)\)?)$/i);
    if (m) return parseFloat(m[1]) * Math.pow(10, +m[2]);
    m = s.match(/^10\^?\(?([-+]?\d+)\)?$/); if (m) return Math.pow(10, +m[1]);
    const v = Number(s); return s !== "" && isFinite(v) ? v : NaN;
  }
  const fmt = (v, sci) => sci || Math.abs(v) < 1e-3 || Math.abs(v) >= 1e6 ? v.toExponential(2).replace(/e([-+]?)(\d+)/, (_, sg, d) => " × 10" + (sg === "-" ? "⁻" : "") + d.split("").map(c => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]).join("")) : String(+v.toPrecision(4));

  /* ---------- 單題 ---------- */
  function qHTML(q, opt) {
    opt = opt || {}; const a = M().ans[q.id] || {}, solved = !!a.ok, showSol = solved || (a.tries || 0) >= 2;
    const head = q.kind === "prob" ? `<span class="qref">${q.ref}</span>` : "";
    let body = "";
    if (q.t === "mc") body = `<div class="mc">${q.o.map((o, i) => `<button class="opt${solved && i === q.a ? " right" : ""}" data-q="${q.id}" data-o="${i}">${esc(o)}</button>`).join("")}</div>`;
    else body = `<div class="numrow"><input class="ans" data-q="${q.id}" inputmode="decimal" placeholder="${q.sci ? "例：4.1e-3 或 4.1×10^-3" : "輸入數值"}" value="${solved && a.v != null ? esc(a.v) : ""}"><span class="unit">${esc(q.u || "")}</span><button class="btn sm" data-chk="${q.id}">檢查</button></div>`;
    const sol = q.sol || q.e || "";
    return `<div class="q${solved ? " done" : ""}" id="q-${q.id}">
      <div class="qs">${head}${q.fig ? "" : ""}${esc(q.s)}</div>${q.fig ? `<div class="fig" data-fig="${q.fig}"></div>` : ""}
      ${body}<div class="qmsg" id="m-${q.id}">${solved ? "✓ 答對了" : (a.tries ? "還沒答對，已試 " + a.tries + " 次" : "")}</div>
      <div class="qtools">${q.h ? `<button class="lnk" data-hint="${q.id}">💡 提示</button>` : ""}${sol ? `<button class="lnk" data-sol="${q.id}">📖 ${showSol ? "解答" : "答對或試兩次後可看解答"}</button>` : ""}</div>
      <div class="hintbox" id="h-${q.id}" hidden>${esc(q.h || "")}</div>
      <pre class="solbox${showSol ? " can" : ""}" id="s-${q.id}" hidden>${esc(sol)}</pre></div>`;
  }

  function judge(q, val) {
    const a = M().ans[q.id] = M().ans[q.id] || { tries: 0 };
    let ok;
    if (q.t === "mc") ok = +val === q.a;
    else { const v = parseNum(val); if (isNaN(v)) { msg(q.id, "看不懂這個數字，請再檢查格式（例：4.1e-3）", "bad"); return } ok = Math.abs(v - q.a) <= Math.abs(q.a) * (q.tol || 1) / 100; a.v = val }
    const first = !a.ok;
    a.tries++;
    if (ok) a.ok = 1;
    MS.answer({ id: q.id, ch: CH.ch, ok, src: q.kind === "prob" ? "textbook" : "concept", xp: q.kind === "prob" ? (q.t === "mc" ? XP.probMc : XP.prob) : XP.zone, why: (q.kind === "prob" ? "習題 " + q.ref : "觀念題") });
    MS.save();
    const box = $("#q-" + q.id);
    if (box) { box.outerHTML = qHTML(q); drawFigs(); }
    msg(q.id, ok ? (first ? "✓ 答對了" : "✓ 答對了（溫故）") : (q.t === "mc" ? "✗ 不對，再想想" : "✗ 還不對" + ((a.tries || 0) >= 2 ? "，可以看解答" : "")), ok ? "good" : "bad");
    if (ok && q.t === "mc" && box) { const b = document.querySelector(`#q-${q.id} [data-o="${q.a}"]`); b && b.classList.add("right") }
    progress();
  }
  function msg(id, t, cls) { const m = $("#m-" + id); if (m) { m.textContent = t; m.className = "qmsg " + (cls || "") } }

  /* ---------- 版面 ---------- */
  const TABS = [["learn", "📘 觀念與練習"], ["probs", "📝 課本習題"], ["quiz", "⏱️ 章節小考"], ["tools", "🧪 表格與工具"], ["fb", "💬 自評回饋"]];
  let tab = (location.hash || "#learn").slice(1); if (!TABS.some(t => t[0] === tab)) tab = "learn";

  function progress() {
    const m = M(), dz = ZQ.filter(q => (m.ans[q.id] || {}).ok).length, dp = PQ.filter(q => (m.ans[q.id] || {}).ok).length;
    $("#tabs").innerHTML = TABS.map(([k, n]) => `<button class="tab${k === tab ? " on" : ""}" data-tab="${k}">${n}${k === "learn" ? ` <small>${dz}/${ZQ.length}</small>` : k === "probs" ? ` <small>${dp}/${PQ.length}</small>` : k === "quiz" && m.quiz.best != null ? ` <small>最佳 ${m.quiz.best}</small>` : ""}</button>`).join("");
  }

  function viewLearn() {
    let h = `<section class="lead"><p>${esc(CH.lead)}</p><details><summary>🎯 學習目標</summary><ol>${CH.goals.map(g => `<li>${esc(g)}</li>`).join("")}</ol></details></section>`;
    h += `<div class="zjump">${CH.zones.map(z => `<a href="#z-${z.code}" data-jump="z-${z.code}">${z.code} ${esc(z.title)}</a>`).join("")}</div>`;
    CH.zones.forEach(z => {
      h += `<section class="zone" id="z-${z.code}"><div class="zh"><span class="zc">${z.code}</span><div><h2>${esc(z.title)}</h2><div class="zen">${esc(z.en)}　<span>${z.ref}</span></div></div></div>
      ${z.terms ? `<div class="terms">${z.terms.map(t => `<span><b>${esc(t[0])}</b>${esc(t[1])}</span>`).join("")}</div>` : ""}
      ${z.fig ? `<figure><div class="fig" data-fig="${z.fig}"></div>${z.cap ? `<figcaption>${esc(z.cap)}</figcaption>` : ""}</figure>` : ""}
      <div class="points">${z.points.map(p => `<details open><summary>${esc(p[0])}</summary><p>${esc(p[1])}</p></details>`).join("")}</div>
      ${z.formulas && z.formulas.length ? `<div class="formulas">${z.formulas.map(f => `<div><code>${esc(f[0])}</code><span>${esc(f[1])}</span></div>`).join("")}</div>` : ""}
      <h3 class="qh">✍️ 隨堂練習</h3>${z.qs.map(q => qHTML(q)).join("")}</section>`;
    });
    return h;
  }
  function viewProbs() {
    let h = `<section class="lead"><p>課本 Chapter ${CH.ch} 的重點習題（題號依第 10 版）。數值題容許些微誤差；科學記號可以輸入 <code>4.1e-3</code> 或 <code>4.1×10^-3</code>。答對或試過兩次後可以看解答。需要的數據可在「表格與工具」查表 5.1、5.2。</p></section>`, g = "";
    PQ.forEach(q => { if (q.g !== g) { g = q.g; h += `<h3 class="grp">${esc(g)}</h3>` } h += qHTML(q) });
    return h;
  }

  /* ---------- 小考 ---------- */
  let QZ = null;
  function viewQuiz() {
    const m = M();
    if (!QZ) return `<section class="lead"><p>從本章觀念題與課本習題隨機抽 <b>8 題</b>，一次作答完再交卷，沒有提示。分數會記錄在你的學號下，老師以<b>最高分</b>當小考成績；每次交卷也都算做題。</p>
      <p>${m.quiz.best != null ? `目前最佳：<b>${m.quiz.best} / 8</b>　·　已考 ${m.quiz.n} 次` : "還沒考過。"}</p><button class="btn" data-qz="start">開始小考</button></section>
      ${m.quiz.hist && m.quiz.hist.length ? `<section class="lead"><b>最近紀錄</b><ul>${m.quiz.hist.slice(-5).reverse().map(x => `<li>${x.d}　${x.s} / 8</li>`).join("")}</ul></section>` : ""}`;
    if (QZ.done) return `<section class="lead"><h3>小考結果：${QZ.score} / ${QZ.qs.length}</h3><p>${QZ.score === QZ.qs.length ? "全對！" : "對照下面的解答訂正，再挑戰一次。"}</p><button class="btn" data-qz="start">再考一次</button>　<button class="btn ghost" data-qz="close">回小考首頁</button></section>` +
      QZ.qs.map((q, i) => { const r = QZ.res[i]; return `<div class="q ${r ? "done" : "wrong"}"><div class="qs">${i + 1}. ${q.kind === "prob" ? `<span class="qref">${q.ref}</span>` : ""}${esc(q.s)}</div><div class="qmsg ${r ? "good" : "bad"}">${r ? "✓ 正確" : "✗ 你的答案：" + esc(QZ.inp[i] === "" || QZ.inp[i] == null ? "（未作答）" : q.t === "mc" ? q.o[QZ.inp[i]] : QZ.inp[i] + " " + (q.u || ""))}　正確答案：${esc(q.t === "mc" ? q.o[q.a] : fmt(q.a, q.sci) + " " + (q.u || ""))}</div><pre class="solbox can">${esc(q.sol || q.e || "")}</pre></div>` }).join("");
    return `<section class="lead"><b>章節小考</b>　共 ${QZ.qs.length} 題，作答完按最下方「交卷」。</section>` + QZ.qs.map((q, i) => `<div class="q"><div class="qs">${i + 1}. ${q.kind === "prob" ? `<span class="qref">${q.ref}</span>` : ""}${esc(q.s)}</div>${q.fig ? `<div class="fig" data-fig="${q.fig}"></div>` : ""}
      ${q.t === "mc" ? `<div class="mc">${q.o.map((o, j) => `<button class="opt${QZ.inp[i] === j ? " sel" : ""}" data-qi="${i}" data-qo="${j}">${esc(o)}</button>`).join("")}</div>` : `<div class="numrow"><input class="ans" data-qn="${i}" value="${esc(QZ.inp[i] || "")}" placeholder="${q.sci ? "例：4.1e-3" : "輸入數值"}"><span class="unit">${esc(q.u || "")}</span></div>`}</div>`).join("") +
      `<div style="text-align:center;margin:18px 0"><button class="btn" data-qz="submit">交卷</button></div>`;
  }
  function quizStart() {
    const pool = ALL.slice().sort(() => Math.random() - .5);
    const mc = pool.filter(q => q.t === "mc"), num = pool.filter(q => q.t === "num");
    const qs = mc.slice(0, 4).concat(num.slice(0, 4)).sort(() => Math.random() - .5);
    QZ = { qs, inp: qs.map(() => null), done: false, t0: Date.now() }; show();
  }
  function quizSubmit() {
    document.querySelectorAll("[data-qn]").forEach(el => QZ.inp[+el.dataset.qn] = el.value);
    if (QZ.inp.some(v => v === null || v === "") && !confirm("還有題目沒作答，確定交卷？")) return;
    QZ.res = QZ.qs.map((q, i) => { const v = QZ.inp[i]; if (v === null || v === "") return false; if (q.t === "mc") return v === q.a; const x = parseNum(v); return !isNaN(x) && Math.abs(x - q.a) <= Math.abs(q.a) * (q.tol || 1) / 100 });
    QZ.score = QZ.res.filter(Boolean).length; QZ.done = true;
    const m = M(); m.quiz.n++; m.quiz.best = Math.max(m.quiz.best == null ? 0 : m.quiz.best, QZ.score); m.quiz.hist = (m.quiz.hist || []).concat([{ d: MS.today(), s: QZ.score }]).slice(-20);
    MS.act(QZ.qs.length, "quiz");
    MS.log({ kind: "quiz", ch: CH.ch, id: "quiz", ok: QZ.score, src: "quiz", sec: Math.round((Date.now() - QZ.t0) / 1000) });
    MS.gain(QZ.score * XP.quizPer, "章節小考 " + QZ.score + " / 8");
    MS.save(true); show(); scrollTo(0, 0);
  }

  /* ---------- 自評回饋 ---------- */
  function viewFb() {
    const f = M().fb || {};
    return `<section class="lead"><h3>這一章你掌握得如何？</h3><p class="hint">老師會看大家的自評與回饋，調整上課的重點。第一次填寫 +${XP.fb} 修為。</p>
      ${CH.zones.map(z => `<div class="selfrow"><span>${z.code} ${esc(z.title)}</span><span class="stars" data-z="${z.code}">${[1, 2, 3, 4, 5].map(n => `<button class="star${(f.self || {})[z.code] >= n ? " on" : ""}" data-star="${z.code}" data-n="${n}">★</button>`).join("")}</span></div>`).join("")}
      <textarea id="fbtxt" rows="4" placeholder="哪裡最難懂？希望老師多講什麼？（選填）">${esc(f.text || "")}</textarea>
      <div style="text-align:right"><button class="btn" data-fb="send">送出</button></div>${f.at ? `<p class="hint">上次送出：${f.at}</p>` : ""}</section>`;
  }

  /* ---------- 表格與工具 ---------- */
  function viewTools() {
    return `<section class="zone"><h2>🧪 濃度分布模擬（Fick 第二定律）</h2><div class="fig" data-fig="erf"></div></section>
      <section class="zone"><h2>📈 log D 對 1/T（表 5.2）</h2><div class="fig" data-fig="arr"></div></section>
      <section class="zone"><h2>表 5.1　誤差函數 erf(z)</h2><div class="tblwrap"><table class="tbl"><tr><th>z</th><th>erf(z)</th><th>z</th><th>erf(z)</th><th>z</th><th>erf(z)</th></tr>${(() => { const t = CH.erfTable, n = Math.ceil(t.length / 3); let r = ""; for (let i = 0; i < n; i++) { r += "<tr>"; for (let k = 0; k < 3; k++) { const e = t[i + k * n]; r += e ? `<td>${e[0]}</td><td>${e[1].toFixed(4)}</td>` : "<td></td><td></td>" } r += "</tr>" } return r })()}</table></div>
      <div class="calc">內插計算機：已知 <select id="ecalcMode"><option value="z">z → erf(z)</option><option value="e">erf(z) → z</option></select> <input id="ecalcIn" inputmode="decimal" placeholder="輸入數值"> <b id="ecalcOut"></b></div></section>
      <section class="zone"><h2>表 5.2　擴散數據</h2><div class="calc">溫度 <input id="dT" value="900" inputmode="decimal" style="width:5em"> °C 時的 D：</div><div class="tblwrap"><table class="tbl" id="dtbl"></table></div></section>`;
  }

  /* ---------- 圖 ---------- */
  const R = 8.31;
  function erf(x) { const s = x < 0 ? -1 : 1; x = Math.abs(x); const t = 1 / (1 + .3275911 * x); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); return s * y }
  function interp(tab, v, inv) { for (let i = 0; i < tab.length - 1; i++) { const [a, fa] = inv ? [tab[i][1], tab[i][0]] : tab[i], [b, fb] = inv ? [tab[i + 1][1], tab[i + 1][0]] : tab[i + 1]; if (v >= a && v <= b) return fa + (v - a) / (b - a) * (fb - fa) } return NaN }
  function canvas(el, h) {
    const w = Math.min(el.clientWidth || 640, 760), c = document.createElement("canvas"), dpr = window.devicePixelRatio || 1;
    c.width = w * dpr; c.height = h * dpr; c.style.width = w + "px"; c.style.height = h + "px";
    const g = c.getContext("2d"); g.scale(dpr, dpr); el.appendChild(c); return { c, g, w, h };
  }
  function axes(g, x0, y0, x1, y1, o) {
    g.strokeStyle = "#c9bfae"; g.lineWidth = 1; g.font = "12px system-ui"; g.fillStyle = "#5b6875";
    (o.xt || []).forEach(([v, lab]) => { const X = o.X(v); g.globalAlpha = .35; g.beginPath(); g.moveTo(X, y0); g.lineTo(X, y1); g.stroke(); g.globalAlpha = 1; g.textAlign = "center"; g.fillText(lab, X, y0 + 16) });
    (o.yt || []).forEach(([v, lab]) => { const Y = o.Y(v); g.globalAlpha = .35; g.beginPath(); g.moveTo(x0, Y); g.lineTo(x1, Y); g.stroke(); g.globalAlpha = 1; g.textAlign = "right"; g.fillText(lab, x0 - 6, Y + 4) });
    g.strokeStyle = "#1f2a36"; g.globalAlpha = 1; g.beginPath(); g.moveTo(x0, y1); g.lineTo(x0, y0); g.lineTo(x1, y0); g.stroke();
    g.textAlign = "center"; g.fillStyle = "#1f2a36"; g.fillText(o.xl || "", (x0 + x1) / 2, y0 + 34);
    g.save(); g.translate(x0 - 44, (y0 + y1) / 2); g.rotate(-Math.PI / 2); g.fillText(o.yl || "", 0, 0); g.restore();
  }
  let toolT = 0; const toolUse = () => { if (Date.now() - toolT > 20000 && MS.state.sid) { toolT = Date.now(); MS.act(1, "tool") } };

  const FIGS = {
    mech(el) {
      const cell = (ox, inter) => { let s = ""; for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { const x = ox + 30 + c * 44, y = 30 + r * 44, vac = !inter && r === 1 && c === 2, mov = !inter && r === 1 && c === 1; if (!vac) s += `<circle cx="${x}" cy="${y}" r="18" fill="${mov ? "#d9822b" : "#9bb3c9"}" stroke="#56708a"/>`; else s += `<circle cx="${x}" cy="${y}" r="18" fill="none" stroke="#b03a2e" stroke-dasharray="4 3"/><text x="${x}" y="${y + 4}" font-size="10" text-anchor="middle" fill="#b03a2e">空位</text>` }
        if (inter) { s += `<circle cx="${ox + 52}" cy="52" r="8" fill="#2f8a57"/><circle cx="${ox + 96}" cy="52" r="8" fill="none" stroke="#2f8a57" stroke-dasharray="3 2"/><path d="M${ox + 60} 46 Q${ox + 74} 30 ${ox + 88} 46" fill="none" stroke="#2f8a57" stroke-width="2" marker-end="url(#ah2)"/>` }
        else s += `<path d="M${ox + 82} 66 Q${ox + 96} 50 ${ox + 110} 66" fill="none" stroke="#d9822b" stroke-width="2" marker-end="url(#ah1)"/>`;
        return s };
      el.innerHTML = `<svg viewBox="0 0 520 200" class="svgfig"><defs><marker id="ah1" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6" fill="#d9822b"/></marker><marker id="ah2" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6" fill="#2f8a57"/></marker></defs>${cell(0, false)}${cell(270, true)}<text x="118" y="196" text-anchor="middle" font-size="13" fill="#1f2a36">空位擴散</text><text x="388" y="196" text-anchor="middle" font-size="13" fill="#1f2a36">間隙擴散</text></svg>`;
    },
    steady(el) {
      el.innerHTML = `<svg viewBox="0 0 520 190" class="svgfig"><rect x="180" y="20" width="160" height="140" fill="#e9e2d3" stroke="#8a7f6a"/><text x="100" y="60" font-size="13" text-anchor="middle" fill="#1f2a36">高濃度側</text><text x="100" y="80" font-size="13" text-anchor="middle" fill="#b03a2e">C_A</text><text x="420" y="60" font-size="13" text-anchor="middle" fill="#1f2a36">低濃度側</text><text x="420" y="80" font-size="13" text-anchor="middle" fill="#2f6fb3">C_B</text>
        <line x1="180" y1="40" x2="340" y2="140" stroke="#b03a2e" stroke-width="3"/><circle cx="180" cy="40" r="4" fill="#b03a2e"/><circle cx="340" cy="140" r="4" fill="#2f6fb3"/>
        <path d="M210 175 L310 175" stroke="#1f2a36" stroke-width="2" marker-end="url(#ah3)"/><defs><marker id="ah3" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6" fill="#1f2a36"/></marker></defs><text x="260" y="170" font-size="12" text-anchor="middle" fill="#1f2a36">擴散通量 J</text><text x="182" y="16" font-size="11" fill="#5b6875">x_A</text><text x="328" y="16" font-size="11" fill="#5b6875">x_B</text></svg>`;
    },
    erf(el) {
      const SYS = [["C 在 γ-Fe（滲碳）", 2.3e-5, 148000, 0.9, 0.1], ["C 在 α-Fe", 1.1e-6, 87400, 0.02, 0], ["N 在 α-Fe（滲氮）", 5.0e-7, 77000, 0.45, 0.0025], ["N 在 γ-Fe", 9.1e-5, 168000, 0.45, 0]];
      el.innerHTML = `<div class="ctl"><label>系統 <select data-k="s">${SYS.map((s, i) => `<option value="${i}">${s[0]}</option>`).join("")}</select></label>
        <label>溫度 <input type="range" data-k="T" min="500" max="1200" step="10" value="1100"> <b data-v="T"></b> °C</label>
        <label>時間 <input type="range" data-k="t" min="0.5" max="48" step="0.5" value="10"> <b data-v="t"></b> h</label>
        <label>C_s <input data-k="cs" size="5"> wt%</label><label>C₀ <input data-k="c0" size="5"> wt%</label></div><div class="cv"></div><div class="readout"></div>`;
      const q = k => el.querySelector(`[data-k="${k}"]`), cv = el.querySelector(".cv");
      const setSys = () => { const s = SYS[+q("s").value]; q("cs").value = s[3]; q("c0").value = s[4] };
      setSys();
      const draw = () => {
        const s = SYS[+q("s").value], T = +q("T").value, th = +q("t").value, cs = +q("cs").value || 0, c0 = +q("c0").value || 0;
        el.querySelector('[data-v="T"]').textContent = T; el.querySelector('[data-v="t"]').textContent = th;
        const D = s[1] * Math.exp(-s[2] / (R * (T + 273))), L = Math.sqrt(D * th * 3600) * 1e3;
        const xmax = Math.max(1, Math.min(20, Math.ceil(L * 4.5)));
        cv.innerHTML = ""; const { g, w, h } = canvas(cv, 260), x0 = 56, y0 = h - 40, x1 = w - 14, y1 = 12;
        const top = Math.max(cs, c0) * 1.1 || 1, X = v => x0 + v / xmax * (x1 - x0), Y = v => y0 - v / top * (y0 - y1);
        const xt = []; for (let i = 0; i <= 5; i++) xt.push([xmax * i / 5, (xmax * i / 5).toFixed(xmax < 5 ? 1 : 0)]);
        const yt = []; for (let i = 0; i <= 4; i++) yt.push([top * i / 4, (top * i / 4).toFixed(top < 0.1 ? 3 : 2)]);
        axes(g, x0, y0, x1, y1, { X, Y, xt, yt, xl: "距表面 x (mm)", yl: "濃度 (wt%)" });
        [[0.25, "#c9bfae"], [0.5, "#a99f8e"], [1, "#b03a2e"]].forEach(([f, col]) => {
          g.strokeStyle = col; g.lineWidth = f === 1 ? 2.5 : 1.2; g.setLineDash(f === 1 ? [] : [4, 3]); g.beginPath();
          for (let i = 0; i <= 200; i++) { const x = xmax * i / 200, z = (x / 1e3) / (2 * Math.sqrt(D * th * f * 3600)), c = c0 + (cs - c0) * (1 - erf(z)); i ? g.lineTo(X(x), Y(c)) : g.moveTo(X(x), Y(c)) } g.stroke() });
        g.setLineDash([]); g.fillStyle = "#5b6875"; g.font = "11px system-ui"; g.textAlign = "right"; g.fillText("實線：t　虛線：t/2、t/4", x1, y1 + 10);
        el.querySelector(".readout").innerHTML = `D = <b>${fmt(D, true)}</b> m²/s　·　√(Dt) = <b>${L.toFixed(3)}</b> mm　·　(C − C₀) 剩一半的深度 ≈ ${(L * 2 * 0.477).toFixed(3)} mm`;
      };
      el.addEventListener("input", e => { if (e.target.dataset.k === "s") setSys(); draw(); toolUse() }); draw();
    },
    arr(el) {
      const D = CH.diffTable, pick = [0, 1, 4, 5, 6, 17];
      el.innerHTML = `<div class="ctl chk">${D.map((d, i) => `<label><input type="checkbox" data-i="${i}"${pick.includes(i) ? " checked" : ""}> ${d[0]} 在 ${d[1]}</label>`).join("")}</div><div class="cv"></div>`;
      const cv = el.querySelector(".cv"), col = ["#b03a2e", "#2f6fb3", "#2f8a57", "#b8860b", "#7b4fb3", "#d9822b", "#3a8f9e", "#8a5a00"];
      const draw = () => {
        cv.innerHTML = ""; const { g, w, h } = canvas(cv, 300), x0 = 60, y0 = h - 42, x1 = w - 120, y1 = 12;
        const a = 0.5, b = 1.5, lo = -22, hi = -8, X = v => x0 + (v - a) / (b - a) * (x1 - x0), Y = v => y0 - (v - lo) / (hi - lo) * (y0 - y1);
        const xt = [0.5, 0.7, 0.9, 1.1, 1.3, 1.5].map(v => [v, v.toFixed(1)]), yt = []; for (let v = lo; v <= hi; v += 2) yt.push([v, "10^" + v]);
        axes(g, x0, y0, x1, y1, { X, Y, xt, yt, xl: "1000/T (K⁻¹)", yl: "D (m²/s)" });
        let k = 0; const labels = []; el.querySelectorAll("input[data-i]").forEach(cb => { if (!cb.checked) return; const d = D[+cb.dataset.i], c = col[k++ % col.length];
          g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); let started = false, last = null;
          for (let i = 0; i <= 100; i++) { const inv = a + (b - a) * i / 100, v = Math.log10(d[2]) - d[3] / (2.303 * R) * inv / 1000; if (v < lo || v > hi) continue; started ? g.lineTo(X(inv), Y(v)) : g.moveTo(X(inv), Y(v)); started = true; last = [inv, v] }
          g.stroke(); if (last) labels.push([last[0] >= b - 1e-9 ? x1 + 4 : X(last[0]) + 4, Y(last[1]), d[0] + "→" + d[1].split(" ")[0], c]) });
        labels.sort((p, q) => p[1] - q[1]); let prevY = -99; labels.forEach(L => { let y = Math.max(L[1] + 4, prevY + 12); prevY = y; g.fillStyle = L[3]; g.font = "11px system-ui"; g.textAlign = "left"; g.fillText(L[2], L[0], Math.min(y, y0 + 4)) });
        const tt = [500, 700, 900, 1200]; g.fillStyle = "#5b6875"; g.font = "10px system-ui"; g.textAlign = "center"; tt.forEach(T => { const v = 1000 / (T + 273); if (v >= a && v <= b) g.fillText(T + "°C", X(v), y1 + 2 + 8) });
      };
      el.addEventListener("change", () => { draw(); toolUse() }); draw();
    },
    p517(el) {
      const D0 = 2.65e-4, Q = 212200;
      const { g, w, h } = canvas(el, 280), x0 = 70, y0 = h - 44, x1 = w - 20, y1 = 14;
      const a = 0.8, b = 1.2, lo = -17, hi = -12, X = v => x0 + (v - a) / (b - a) * (x1 - x0), Y = v => y0 - (v - lo) / (hi - lo) * (y0 - y1);
      const xt = []; for (let v = 0.8; v <= 1.2001; v += 0.05) xt.push([v, v.toFixed(2)]);
      const yt = []; for (let v = lo; v <= hi; v += 0.5) yt.push([v, v % 1 === 0 ? v.toFixed(0) : ""]);
      axes(g, x0, y0, x1, y1, { X, Y, xt, yt, xl: "1/T (10⁻³ K⁻¹)", yl: "log D (D 單位 m²/s)" });
      g.strokeStyle = "#b03a2e"; g.lineWidth = 2.5; g.beginPath();
      [a, b].forEach((inv, i) => { const v = Math.log10(D0) - Q / (2.303 * R) * inv / 1000; i ? g.lineTo(X(inv), Y(v)) : g.moveTo(X(inv), Y(v)) }); g.stroke();
    }
  };
  function drawFigs() { document.querySelectorAll(".fig[data-fig]").forEach(el => { if (el.dataset.drawn) return; const f = FIGS[el.dataset.fig]; if (f) { el.dataset.drawn = 1; f(el) } }) }

  function toolsWire() {
    const io = () => { const md = $("#ecalcMode"), inp = $("#ecalcIn"), out = $("#ecalcOut"); if (!md) return; const v = parseFloat(inp.value); if (isNaN(v)) { out.textContent = ""; return } const r = interp(CH.erfTable, v, md.value === "e"); out.textContent = isNaN(r) ? "超出表的範圍" : (md.value === "z" ? "erf(" + v + ") ≈ " + r.toFixed(4) : "z ≈ " + r.toFixed(3)); toolUse() };
    const dt = () => { const T = parseFloat(($("#dT") || {}).value), tb = $("#dtbl"); if (!tb) return; tb.innerHTML = `<tr><th>擴散物種</th><th>母材</th><th>D₀ (m²/s)</th><th>Q_d (J/mol)</th><th>類別</th><th>D (m²/s)</th></tr>` + CH.diffTable.map(d => `<tr><td>${d[0]}</td><td>${d[1]}</td><td>${fmt(d[2], true)}</td><td>${d[3].toLocaleString()}</td><td>${d[4]}</td><td>${isNaN(T) ? "" : fmt(d[2] * Math.exp(-d[3] / (R * (T + 273))), true)}</td></tr>`).join("") };
    ["ecalcMode", "ecalcIn"].forEach(id => { const e = $("#" + id); e && e.addEventListener("input", io) });
    const e = $("#dT"); e && e.addEventListener("input", () => { dt(); toolUse() }); dt();
  }

  /* ---------- 顯示 ---------- */
  function show() {
    progress();
    const v = $("#view");
    if (!MS.state.sid) { v.innerHTML = `<section class="lead"><p>請先登入，練習紀錄才會記在你的學號下。</p><button class="btn" data-ui="login">登入</button></section>`; return }
    if (cfg && !MS.chapterOpen(cfg)) { v.innerHTML = `<section class="lead"><p>這一章還沒開放。</p><a href="./">← 回修煉場</a></section>`; return }
    v.innerHTML = tab === "learn" ? viewLearn() : tab === "probs" ? viewProbs() : tab === "quiz" ? viewQuiz() : tab === "tools" ? viewTools() : viewFb();
    drawFigs(); if (tab === "tools") toolsWire();
  }

  document.addEventListener("click", e => {
    const t = e.target.closest("[data-tab]"); if (t) { tab = t.dataset.tab; history.replaceState(null, "", "#" + tab); show(); scrollTo(0, $("#tabs").offsetTop - 8); return }
    const j = e.target.closest("[data-jump]"); if (j) { e.preventDefault(); const z = document.getElementById(j.dataset.jump); z && z.scrollIntoView({ behavior: "smooth" }); return }
    const o = e.target.closest("[data-o]"); if (o) { judge(byId[o.dataset.q], o.dataset.o); return }
    const c = e.target.closest("[data-chk]"); if (c) { const inp = document.querySelector(`input[data-q="${c.dataset.chk}"]`); judge(byId[c.dataset.chk], inp.value); return }
    const hb = e.target.closest("[data-hint]"); if (hb) { const b = $("#h-" + hb.dataset.hint); b.hidden = !b.hidden; return }
    const sb = e.target.closest("[data-sol]"); if (sb) { const b = $("#s-" + sb.dataset.sol); if (b.classList.contains("can") || document.body.classList.contains("showsol")) b.hidden = !b.hidden; else UI.toast("答對或試兩次之後才能看解答"); return }
    const qo = e.target.closest("[data-qo]"); if (qo) { document.querySelectorAll("[data-qn]").forEach(el => QZ.inp[+el.dataset.qn] = el.value); QZ.inp[+qo.dataset.qi] = +qo.dataset.qo; qo.parentNode.querySelectorAll(".opt").forEach(b => b.classList.toggle("sel", b === qo)); return }
    const qz = e.target.closest("[data-qz]"); if (qz) { const k = qz.dataset.qz; if (k === "start") quizStart(); else if (k === "submit") quizSubmit(); else { QZ = null; show() } return }
    const st = e.target.closest("[data-star]"); if (st) { const f = M().fb = M().fb || {}; f.self = f.self || {}; f.self[st.dataset.star] = +st.dataset.n; st.parentNode.querySelectorAll(".star").forEach(b => b.classList.toggle("on", +b.dataset.n <= +st.dataset.n)); MS.save(); return }
    const fb = e.target.closest("[data-fb]"); if (fb) {
      const f = M().fb = M().fb || {}; f.text = $("#fbtxt").value.trim(); const first = !f.at; f.at = MS.today();
      MS.log({ kind: "feedback", ch: CH.ch, id: JSON.stringify(f.self || {}), src: f.text.slice(0, 300) });
      if (first) MS.gain(XP.fb, "填寫自評回饋"); MS.save(true); UI.toast("已送出，謝謝！"); show(); return }
  });
  document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("input[data-q]")) judge(byId[e.target.dataset.q], e.target.value) });

  MS.on("summary", () => { const m = MS.state.mod && MS.state.mod[KEY]; return m && m.quiz && m.quiz.best != null ? { quiz: "Ch" + CH.ch + " 最佳 " + m.quiz.best + "/8（" + m.quiz.n + " 次）" } : null });
  UI.mountBar("#bar"); UI.onRender(progress);
  MS.on("login", show); MS.on("logout", show);
  UI.start(); show();
})();
