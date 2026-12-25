/* ============================================================
   隨機題產生器（每日修煉、奇遇共用）
   - 各章題型寫在 chapters/chN-gen.js，用 QG.add(章號, [題型…]) 登記；屆別設定檔該章加 gen:true 就會載入
   - 每題只存 { c:章, g:題型, s:種子 }，用種子就能重現同一題（重新整理、換裝置都一樣）
   題型格式：{ id, z:"5-B", lv:1|2, t:"num"|"mc", make(r) → { s, u, a, tol, sci, h, sol } 或 { s, o, a, h, sol } }
   ============================================================ */
(function () {
  "use strict";
  const G = {};
  const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  const sup = n => String(n).replace("-", "⁻").replace(/\d/g, d => SUP[d]);
  /* 1.36e-12 → 「1.36 × 10⁻¹²」；0.01–9999 之間直接寫 */
  function fmt(x, n) {
    n = n || 3; if (x === 0) return "0";
    const ax = Math.abs(x); if (ax >= 0.01 && ax < 1e4) return String(+x.toPrecision(n));
    const [m, e] = x.toExponential(n - 1).split("e"); return m + " × 10" + sup(+e);
  }
  const comma = x => String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g, ",");
  function rng(seed) {
    let a = seed >>> 0; const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
    return {
      f, pick: L => L[Math.floor(f() * L.length)],
      step: (lo, hi, st) => +(lo + Math.floor(f() * (Math.round((hi - lo) / st) + 1)) * st).toPrecision(8),
      shuffle: L => { const o = L.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [o[i], o[j]] = [o[j], o[i]] } return o },
      /* 正確答案＋誘答 → 打散後的選項 */
      opts(right, wrong) { const o = this.shuffle([right].concat(this.shuffle(wrong).slice(0, 3))); return { o, a: o.indexOf(right) } }
    };
  }
  function erf(x) { // 級數展開，精度遠高於課本表
    if (x < 0) return -erf(-x); if (x > 5) return 1; let s = x, t = x; for (let n = 1; n < 120; n++) { t *= -x * x / n; s += t / (2 * n + 1) } return 2 / Math.sqrt(Math.PI) * s;
  }
  function erfinv(y) { let a = 0, b = 4; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; erf(m) < y ? a = m : b = m } return (a + b) / 2 }

  const find = ref => (G[ref.c] || []).find(g => g.id === ref.g);
  function make(ref) { const g = find(ref); if (!g) return null; return Object.assign({ t: g.t, z: g.z, lv: g.lv, ch: +ref.c, ref }, g.make(rng(ref.s))) }
  const key = ref => ref.c + ":" + ref.g;
  const newRef = (c, g) => ({ c: +c, g, s: Math.floor(Math.random() * 4294967296) });

  function parseNum(raw) {
    let s = String(raw).trim().replace(/[０-９．－]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/[，,\s()]/g, "").replace(/[−–—]/g, "-").replace(/⁻/g, "-").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, c => SUP.indexOf(c));
    s = s.replace(/^([+-]?[\d.]+)[×xX*]10\^?([+-]?\d+)$/, "$1e$2").replace(/^10\^([+-]?\d+)$/, "1e$1");
    return /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s) ? Number(s) : NaN;
  }
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  /* 題目 HTML；k 是頁面上唯一的代號 */
  function html(q, k, no, tag) {
    return `<div class="gq" id="gq-${k}"><p class="gs">${no ? `<b class="gno">${no}</b>` : ""}${tag || ""}<span class="gtag">${q.z}</span>${esc(q.s).replace(/\n/g, "<br>")}</p>` + (q.t === "mc"
      ? q.o.map((o, i) => `<label class="gopt"><input type="radio" name="gr-${k}" value="${i}"><span>(${"ABCD"[i]}) ${esc(o)}</span></label>`).join("")
      : `<div class="grow"><input id="gi-${k}" inputmode="text" autocomplete="off" aria-label="答案"><span>${esc(q.u)}</span></div>${q.sci ? '<div class="gfmt">科學記號可輸入 1.8e-10 或 1.8×10^-10</div>' : ""}`) +
      `${q.h ? `<details class="gh"><summary>提示</summary>${esc(q.h)}</details>` : ""}<div class="gout" aria-live="polite"></div></div>`;
  }
  /* 讀答案：null = 沒作答；NaN = 看不懂的數字 */
  function read(q, k) {
    if (q.t === "mc") { const c = document.querySelector(`input[name="gr-${k}"]:checked`); return c ? +c.value : null }
    const v = document.getElementById("gi-" + k).value.trim(); return v === "" ? null : parseNum(v);
  }
  const raw = (q, k) => q.t === "mc" ? read(q, k) : document.getElementById("gi-" + k).value;
  function fill(q, k, v) { if (v == null || v === "") return; if (q.t === "mc") { const c = document.querySelector(`input[name="gr-${k}"][value="${v}"]`); if (c) c.checked = true } else document.getElementById("gi-" + k).value = v }
  const grade = (q, v) => v != null && (q.t === "mc" ? v === q.a : Math.abs(v - q.a) <= Math.max(Math.abs(q.a) * (q.tol || 3) / 100, q.abs || 0) + 1e-12);
  const ansText = q => q.t === "mc" ? `(${"ABCD"[q.a]}) ${q.o[q.a]}` : fmt(q.a, 3) + (q.u ? " " + q.u : "");
  function mark(q, k, v) {
    const ok = grade(q, v), box = document.getElementById("gq-" + k);
    box.querySelectorAll("input").forEach(i => i.disabled = true);
    box.querySelector(".gout").innerHTML = `<div class="gres ${ok ? "ok" : "bad"}"><b>${ok ? "✓ 答對" : v == null ? "未作答" : "✗ 答錯"}　正確答案：${esc(ansText(q))}</b>${q.sol ? "\n" + esc(q.sol) : ""}</div>`;
    return ok;
  }

  window.QG = {
    add(ch, L) { G[ch] = (G[ch] || []).concat(L) }, list: ch => G[ch] || [], find, make, key, newRef, rng, fmt, comma, erf, erfinv,
    /* 目前可以出題的章：有題型、而且已開放 */
    chapters: () => (MS.C.chapters || []).filter(c => G[c.ch] && MS.chapterOpen(c)).map(c => c.ch),
    html, read, raw, fill, grade, mark, ansText, parseNum
  };
  (MS.C.chapters || []).filter(c => c.gen).forEach(c => document.write('<script src="chapters/ch' + (+c.ch) + '-gen.js?v=' + (window.MSV || 0) + '"><\/script>'));
})();
