/* ============================================================
   轉變圖引擎：恆溫轉變圖（TTT）、連續冷卻轉變圖（CCT）
   第 10 章圖解、習題附圖與 ttt.html 教具共用同一組曲線
   曲線讀值對齊課本第 10 版（共析鋼、1.13 wt% C、0.35 wt% C）；每點為 [log₁₀ t(s), T(°C)]，由高溫往低溫
   ============================================================ */
(function () {
  "use strict";
  const eut = {
    n: "共析鋼（0.76 wt% C）恆溫轉變圖", t: [-1, 5], T: [0, 800], Te: 727, nose: 540, M: [221, 165, 130],
    s: [[5, 714], [3.4, 703], [2.2, 686], [1.7, 675], [.93, 652], [.39, 623], [.15, 600], [.01, 574], [-.05, 542], [-.04, 500], [.08, 464], [.35, 425], [.65, 390], [1.21, 347], [1.81, 304], [2.08, 265], [2.26, 221]],
    m: [[2.5, 686], [2, 675], [1.5, 649], [.97, 628], [.6, 600], [.45, 570], [.41, 542], [.55, 500], [1, 450], [1.25, 417], [1.91, 370], [2.53, 315], [2.99, 269], [3.25, 221]],
    f: [[5, 692], [3.4, 684], [2.5, 675], [2.1, 665], [1.6, 643], [1.15, 613], [1, 600], [.87, 578], [.8, 555], [.8, 542], [.88, 519], [1.06, 495], [1.6, 440], [2.22, 385], [3.08, 315], [4, 243], [4.39, 218]]
  };
  const hyp = {
    n: "1.13 wt% C 鋼恆溫轉變圖", t: [-.6, 6], T: [0, 900], Te: 727, nose: 560, M: [200, 135, 82],
    c: [[2.65, 865], [1.98, 858], [1.41, 845], [1, 827], [.56, 798], [.13, 754], [-.01, 729], [-.21, 692], [-.36, 641], [-.44, 588], [-.45, 574]],
    s: [[3.23, 723], [2.33, 722], [1.77, 719], [1.13, 705], [.7, 692], [.28, 665], [-.08, 632], [-.36, 592], [-.45, 570], [-.45, 534], [-.36, 495], [-.2, 460], [0, 431], [.35, 406], [.7, 391], [1.25, 370], [1.9, 341], [2.62, 299], [3.18, 255], [3.66, 200]],
    m: [[1, 686], [.56, 655], [.17, 616], [-.04, 579], [-.09, 561], [-.06, 530], [.1, 495], [.42, 460], [1, 424], [1.52, 400], [2.31, 360], [2.97, 306], [3.6, 255], [4.27, 200]],
    f: [[3.23, 712], [2.33, 706], [1.62, 693], [1, 667], [.56, 632], [.35, 601], [.28, 566], [.35, 543], [.6, 499], [1, 462], [1.62, 429], [2.19, 394], [2.83, 342], [3.6, 279], [4.39, 227], [4.96, 195]]
  };
  /* 連續冷卻：共析鋼。臨界冷卻速率 140°C/s（全部麻田散鐵）與 35°C/s（全部波來鐵） */
  const cct = {
    n: "共析鋼連續冷卻轉變圖", t: [-1, 5], T: [0, 800], Te: 727, M: [221, 165, 130],
    s: [[5, 706], [3.4, 694], [2.35, 676], [1.6, 652], [.95, 620], [.55, 594], [.3, 570], [.13, 543]],
    f: [[5, 688], [3.6, 672], [2.7, 650], [2, 620], [1.45, 586], [1.05, 555], [.78, 516]], bot: 1
  };
  const c35 = {
    n: "0.35 wt% C 鋼連續冷卻轉變圖", t: [-1, 7], T: [0, 1000], M: [400, 332], lines: [800, 722], bot: 1,
    c: [[2.8, 800], [1.93, 786], [1.02, 750], [.3, 699], [-.08, 649], [-.32, 592], [-.41, 528]],
    s: [[4.8, 721], [3.45, 714], [1.71, 687], [.63, 650], [.08, 613], [-.19, 570], [-.24, 530]],
    f: [[4.8, 721], [3.45, 702], [2.36, 675], [1.49, 640], [1.04, 608], [.88, 575], [.84, 549]]
  };
  const D = { eut, hyp, cct, c35 };
  /* 某溫度下曲線的 log t（超出範圍回傳 null） */
  function at(P, T) { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; if (T <= a[1] && T >= b[1]) return a[1] === b[1] ? b[0] : a[0] + (a[1] - T) / (a[1] - b[1]) * (b[0] - a[0]) } return null }
  /* 恆溫 T 保持 t 秒後的轉變分率：開始 = 1%、中間線 = 50%、完成 = 99% */
  function frac(k, T, t) {
    const d = D[k], s = at(d.s, T); let f = at(d.f, T), m = at(d.m, T); if (s === null || t <= 0) return 0; if (f === null) f = s + 1.5; if (m === null) m = (s + f) / 2;
    const l = Math.log10(t); if (l <= s) return 0; if (l >= f) return 1; return l < m ? .5 * Math.pow((l - s) / (m - s), 1.6) : 1 - .5 * Math.pow((f - l) / (f - m), 1.6);
  }
  const prod = (k, T) => T >= D[k].nose ? (T >= 640 ? "粗波來鐵" : "細波來鐵") : "變韌鐵";
  const mart = (k, T) => { const [a, b, c] = D[k].M; return T >= a ? 0 : T >= b ? .5 * (a - T) / (a - b) : T >= c ? .5 + .4 * (b - T) / (b - c) : Math.min(1, .9 + .1 * (c - T) / 60) };
  /* 恆溫程式：steps = [[T, t], …]，最後急冷到室溫。只有還沒轉變的沃斯田鐵才會繼續轉變；每一段重新計時（課本作法） */
  function run(k, steps) {
    let A = 1; const R = [], log = []; let Mm = 0;
    const add = (n, w, T) => { if (w < .004) return; const e = R.find(r => r.n === n); if (e) { e.T = (e.T * e.w + T * w) / (e.w + w); e.w += w } else R.push({ n, w, T }) };
    steps.forEach(([T, t]) => {
      if (T >= D[k].Te) { if (R.length) { A = 1; R.length = 0; Mm = 0 } log.push([T, t, "高於共析溫度：全部是沃斯田鐵"]); return }
      const cand = mart(k, T); if (cand > Mm) { const w = A * (cand - Mm) / (1 - Mm || 1); add("麻田散鐵", w, T); A -= w; Mm = cand; log.push([T, t, `低於 M(start)：立刻生成麻田散鐵 ${(w * 100).toFixed(0)}%，保持再久也不增加`]); return }
      if (T < D[k].M[0]) { log.push([T, t, "溫度沒有再降低，麻田散鐵不再增加"]); return }
      const f = frac(k, T, t), w = A * f; add(prod(k, T), w, T); A -= w; log.push([T, t, w < .004 ? (A < .005 ? "已經沒有沃斯田鐵，不再變化" : "還沒碰到開始線，仍是沃斯田鐵") : `剩下的沃斯田鐵有 ${(f * 100).toFixed(0)}% 變成${prod(k, T)}`]);
    });
    if (A > .004) add("麻田散鐵", A, 25);
    return { R, log };
  }
  /* 共析鋼：連續冷卻速率 → 產物（35 與 140°C/s 之間的比例是示意） */
  function cool(r) { const p = r <= 35 ? 1 : r >= 140 ? 0 : 1 - Math.pow(Math.log(r / 35) / Math.log(4), 1.4), R = []; if (p > .004) R.push({ n: r < 5 ? "粗波來鐵" : "細波來鐵", w: p, T: r < 5 ? 675 : 600, h: r < 5 ? [205, 28] : [270, 20] }); if (p < .996) R.push({ n: "麻田散鐵", w: 1 - p, T: 25 }); return R }
  /* 共析鋼各組織的硬度（HB）與延性（%RA），由課本習題讀值內插 */
  const ip = (P, x) => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return P[i - 1][1] + (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]) * (P[i][1] - P[i - 1][1]); return P[P.length - 1][1] };
  const HBt = [[320, 493], [350, 460], [380, 406], [450, 360], [540, 345], [600, 335], [650, 260], [675, 205]], RAt = [[320, 40], [350, 46], [380, 50], [450, 55], [540, 45], [600, 38], [650, 31], [675, 28]];
  const prop = R => R.reduce((a, r) => { const m = r.n === "麻田散鐵"; if (r.h) return [a[0] + r.w * r.h[0], a[1] + r.w * r.h[1]]; return [a[0] + r.w * (m ? 700 : ip(HBt, r.T)), a[1] + r.w * (m ? 0 : ip(RAt, r.T))] }, [0, 0]);

  /* ---------- 繪圖 ---------- */
  const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹", e10 = n => n === 0 ? "1" : n === 1 ? "10" : "10" + String(n).replace("-", "⁻").replace(/\d/g, d => SUP[d]);
  let uid = 0;
  /* opt：w,h；paths:[{p:[[logt,T]…],l,at}]；lab:0 不寫區名；pt:[logt,T] */
  function draw(k, opt) {
    const d = D[k], o = opt || {}, W = o.w || 600, H = o.h || 400, x0 = 58, x1 = W - 16, y0 = H - 46, y1 = 14, id = "ttc" + (++uid);
    const X = l => x0 + (l - d.t[0]) / (d.t[1] - d.t[0]) * (x1 - x0), Y = T => y0 - (T - d.T[0]) / (d.T[1] - d.T[0]) * (y0 - y1);
    const tx = (x, y, q, cl, a) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a || "middle"}" class="${cl || ""}">${q}</text>`, ln = (a, b, p, q, cl) => `<line x1="${a.toFixed(1)}" y1="${b.toFixed(1)}" x2="${p.toFixed(1)}" y2="${q.toFixed(1)}" class="${cl}"/>`;
    /* 單調平滑曲線（以溫度為參數的 Catmull-Rom） */
    const smooth = P => { let s = `M${X(P[0][0]).toFixed(1)} ${Y(P[0][1]).toFixed(1)}`; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)], q = 6; s += `C${X(b[0] + (c[0] - a[0]) / q).toFixed(1)} ${Y(b[1] + (c[1] - a[1]) / q).toFixed(1)} ${X(c[0] - (e[0] - b[0]) / q).toFixed(1)} ${Y(c[1] - (e[1] - b[1]) / q).toFixed(1)} ${X(c[0]).toFixed(1)} ${Y(c[1]).toFixed(1)}` } return s };
    const cv = (P, cl) => `<path d="${smooth(P)}" class="${cl}"/>`;
    let b = `<defs><clipPath id="${id}"><rect x="${x0}" y="${y1}" width="${x1 - x0}" height="${y0 - y1}"/></clipPath></defs>`;
    if (!d.bot) b += `<g clip-path="url(#${id})"><path d="${smooth(d.s)}L${smooth(d.f.slice().reverse()).slice(1)}Z" class="fss" style="opacity:.75"/></g>`;
    else b += `<path d="${smooth(d.s)}L${smooth(d.f.slice().reverse()).slice(1)}Z" class="fss" style="opacity:.75"/>`;
    for (let l = Math.ceil(d.t[0]); l <= d.t[1]; l++) b += ln(X(l), y0, X(l), y1, "stl") + tx(X(l), y0 + 16, e10(l), "sm mut");
    for (let T = d.T[0]; T <= d.T[1]; T += d.T[1] > 900 ? 200 : 100) b += ln(x0, Y(T), x1, Y(T), "stl") + tx(x0 - 6, Y(T) + 4, T, "sm mut", "end");
    if (d.Te) b += ln(x0, Y(d.Te), x1, Y(d.Te), "lnm dash") + tx(x1 - 4, Y(d.Te) - 5, "共析溫度 727°C", "sm mut", "end");
    (d.lines || []).forEach(T => b += ln(x0, Y(T), x1, Y(T), "lnm dash"));
    d.M.forEach((T, i) => b += ln(x0, Y(T), x1, Y(T), i ? "lnm dash" : "ln") + tx(x1 - 4, Y(T) - 4, "M（" + (d.M.length < 3 && i ? "50%" : ["開始", "50%", "90%"][i]) + "）", "sm mut", "end"));
    b += `<g clip-path="url(#${id})">` + (d.c ? cv(d.c, "ln") : "") + cv(d.s, "lns") + (d.m ? cv(d.m, "lns dash") : "") + cv(d.f, "lns");
    if (d.bot) { const a = (d.c || d.s), p = a[a.length - 1], q = d.f[d.f.length - 1]; b += ln(X(p[0]), Y(p[1]), X(q[0]), Y(q[1]), "lns") }
    b += "</g>";
    if (d.nose) b += ln(X(at(d.s, d.nose)), Y(d.nose), X(at(d.f, d.nose) + 1.1), Y(d.nose), "lnm dash");
    const L = o.lab === 0 ? [] : { eut: [[-.6, 640, "A"], [.31, 588, "A＋P"], [2.6, 600, "P（波來鐵）"], [-.6, 340, "A"], [1.6, 350, "A＋B"], [3, 430, "B（變韌鐵）"], [.2, 190, "M＋A"], [.2, 60, "M（麻田散鐵）"]], hyp: [[-.2, 850, "A"], [1.5, 780, "A＋C"], [2.2, 630, "P"], [2.6, 470, "B"], [-.1, 330, "A"], [.5, 40, "M"]], cct: [[-.5, 600, "A"], [1.72, 634, "A→P"], [3.2, 560, "P（波來鐵）"], [-.5, 340, "A"], [3.2, 60, "M"]], c35: [[1.6, 740, "A→F"], [.66, 606, "A→P"], [4.6, 366, "A→M"], [-.6, 900, "A"]] }[k];
    L.forEach(q => b += tx(X(q[0]), Y(q[1]), q[2], q[2].length < 3 ? "b" : "sm b"));
    b += `<g clip-path="url(#${id})">`; (o.paths || []).forEach(p => b += p.s ? cv(p.p, "lna") : `<path d="${p.p.map((q, i) => (i ? "L" : "M") + X(q[0]).toFixed(1) + " " + Y(q[1]).toFixed(1)).join("")}" class="lna" style="stroke-linejoin:round"/>`); b += "</g>";
    (o.paths || []).forEach(p => { if (p.l) { const q = p.at || p.p[p.p.length - 1]; b += tx(X(q[0]) + (p.dx || 0), Y(q[1]) + (p.dy === undefined ? 12 : p.dy), p.l, "b ta") } });
    if (o.pt) b += `<circle cx="${X(o.pt[0]).toFixed(1)}" cy="${Y(o.pt[1]).toFixed(1)}" r="5" class="fa"/>`;
    b += `<rect x="${x0}" y="${y1}" width="${x1 - x0}" height="${y0 - y1}" fill="none" class="ln"/>` + tx((x0 + x1) / 2, H - 8, "時間（s，對數刻度）") + `<text transform="translate(15 ${(y0 + y1) / 2}) rotate(-90)" text-anchor="middle">溫度（°C）</text>`;
    return { W, H, body: b };
  }
  const fig = (k, o) => { const d = draw(k, o); return `<svg viewBox="0 0 ${d.W} ${d.H}" role="img" aria-label="${D[k].n}" xmlns="http://www.w3.org/2000/svg">${d.body}</svg>` };
  /* 等速冷卻的路徑（起點 T0） */
  const path = (r, T0, Tend) => { const P = [[-1.2, T0]]; for (let T = T0 - 1; T >= (Tend || 25); T -= 4) P.push([Math.log10((T0 - T) / r), T]); return P.filter(p => p[0] > -1.3) };

  /* ---------- 顯微組織示意圖：200×200 的方形圖樣，外面自己加圓框 ---------- */
  function micro(n) {
    const R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(41 + n.length * 7); let b = "";
    const lam = (gap, w) => { const S = [[45, 45, 25], [150, 40, 80], [40, 150, 130], [150, 150, 165], [100, 95, 50]]; b = `<rect width="200" height="200" class="fp"/>`; S.forEach(([x, y, a], i) => { const id = "tm" + (++uid), pg = [0, 1, 2, 3, 4, 5].map(q => (x + 74 * Math.cos(q * 1.047 + .3 + i)).toFixed(0) + "," + (y + 74 * Math.sin(q * 1.047 + .3 + i)).toFixed(0)).join(" "); b += `<defs><clipPath id="${id}"><polygon points="${pg}"/></clipPath></defs><g clip-path="url(#${id})"><rect width="200" height="200" class="fss"/><g transform="translate(${x} ${y}) rotate(${a})">`; for (let v = -90; v < 90; v += gap) b += `<rect x="-90" y="${v}" width="180" height="${w}" fill="currentColor" opacity=".7"/>`; b += `</g></g><polygon points="${pg}" class="ln" style="stroke-width:.8"/>` }) };
    if (n === "粗波來鐵") lam(13, 3.6); else if (n === "細波來鐵") lam(5, 1.6);
    else if (n === "變韌鐵") { b = `<rect width="200" height="200" class="fss"/>`; for (let i = 0; i < 26; i++) { const x = R() * 200, y = R() * 200, a = [20, 80, 140][i % 3] + R() * 14; b += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${a.toFixed(0)})"><path d="M-46 0Q0 -9 46 0Q0 9 -46 0Z" class="fp st" style="stroke-width:.7"/><path d="M-30 0h8M-14 1h9M4 -1h8M20 0h8" stroke="currentColor" stroke-width="2" opacity=".85"/></g>` } }
    else if (n === "麻田散鐵") { b = `<rect width="200" height="200" class="fas"/>`; for (let i = 0; i < 44; i++) { const x = R() * 200, y = R() * 200, a = [15, 75, 135][i % 3] + R() * 18, l = 22 + R() * 34; b += `<path transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${a.toFixed(0)})" d="M${-l} 0L0 -5L${l} 0L0 5Z" fill="var(--accent)" stroke="currentColor" stroke-width=".7" opacity=".8"/>` } }
    else { const fine = n === "回火麻田散鐵", N = fine ? 260 : 60, m = fine ? 9 : 19, P = []; b = `<rect width="200" height="200" class="fss"/>`; for (let i = 0; i < 6000 && P.length < N; i++) { const x = R() * 200, y = R() * 200; if (P.every(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 > m * m)) { P.push([x, y]); const r = fine ? 1.3 + R() * 1.3 : 4 + R() * 4; b += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(r * 1.15).toFixed(1)}" ry="${r.toFixed(1)}" class="fp st" style="stroke-width:${fine ? .8 : 1.2}"/>` } } }
    return b;
  }
  window.TTT = { D, at, frac, run, cool, prod, prop, draw, fig, path, micro };
})();
