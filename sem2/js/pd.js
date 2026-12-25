/* ============================================================
   相圖引擎：圖解、習題附圖、互動教具共用同一組數據
   曲線讀值對齊課本第 10 版（Cu–Ni 圖 9.3a、Cu–Ag 圖 9.7、Pb–Sn 圖 9.8、Mg–Pb 圖 9.20、Fe–Fe₃C 圖 9.24）
   PD.at(sys, T) 回傳該溫度下由左到右的單相區間；相鄰兩個區間之間就是兩相區
   ============================================================ */
(function () {
  "use strict";
  const lin = (P, T) => { // 曲線 P = [[C,T],…]，溫度單調；由溫度求成分
    for (let i = 0; i < P.length - 1; i++) { const [c1, t1] = P[i], [c2, t2] = P[i + 1]; if ((T - t1) * (T - t2) <= 0 && t1 !== t2) return c1 + (c2 - c1) * (T - t1) / (t2 - t1) }
    return (T - P[0][1]) * (P[P.length - 1][1] - P[0][1]) < 0 ? P[0][0] : P[P.length - 1][0];
  };
  /* 通過所有讀值點的平滑曲線（單調三次內插，以溫度為變數，不會超出讀值點） */
  function smooth(P) {
    const n = P.length; if (n < 3) return P; const t = P.map(p => p[1]), y = P.map(p => p[0]), h = [], d = [], m = [];
    for (let i = 0; i < n - 1; i++) { h[i] = t[i + 1] - t[i]; d[i] = (y[i + 1] - y[i]) / h[i] }
    for (let i = 0; i < n; i++) m[i] = i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
    const o = []; for (let i = 0; i < n - 1; i++) for (let k = 0; k < 8; k++) { const s = k / 8, a = s * s; o.push([(2 * a * s - 3 * a + 1) * y[i] + (a * s - 2 * a + s) * h[i] * m[i] + (3 * a - 2 * a * s) * y[i + 1] + (a * s - a) * h[i] * m[i + 1], t[i] + s * h[i]]) } o.push(P[n - 1]); return o;
  }
  const sm = O => { Object.keys(O).forEach(k => { if (Array.isArray(O[k])) O[k] = smooth(O[k]) }); return O };
  /* 簡單共晶系統：左熔點、右熔點、共晶溫度 */
  const eut = (o, a = "α", b = "β") => T => {
    if (T >= Math.max(o.TA, o.TB)) return [{ p: "L", lo: 0, hi: 100 }];
    if (T >= o.TE) { const R = []; if (T < o.TA) R.push({ p: a, lo: 0, hi: lin(o.as, T) }); R.push({ p: "L", lo: T < o.TA ? lin(o.la, T) : 0, hi: T < o.TB ? lin(o.lb, T) : 100 }); if (T < o.TB) R.push({ p: b, lo: lin(o.bs, T), hi: 100 }); return R }
    return [{ p: a, lo: 0, hi: lin(o.av, T) }, { p: b, lo: lin(o.bv, T), hi: 100 }];
  };
  const cuni = sm({ liq: [[0, 1085], [10, 1147], [20, 1201], [24, 1220], [31.5, 1250], [37, 1270], [50, 1320], [60, 1352], [70, 1381], [80, 1407], [90, 1431], [100, 1453]], sol: [[0, 1085], [10, 1122], [20, 1159], [30, 1197], [35, 1220], [42.5, 1250], [50, 1273], [62, 1320], [70, 1348], [80, 1383], [90, 1418], [100, 1453]] });
  const pbsn = sm({ TA: 327, TB: 232, TE: 183, CE: 61.9, la: [[0, 327], [10, 306], [22.5, 280], [40, 240], [57, 200], [61.9, 183]], lb: [[61.9, 183], [75, 202], [88, 218], [100, 232]], as: [[0, 327], [7.5, 280], [13, 235], [17, 200], [18.3, 183]], bs: [[97.8, 183], [98.8, 208], [100, 232]], av: [[18.3, 183], [11, 150], [5, 100], [2, 50], [1.2, 0]], bv: [[97.8, 183], [98.6, 150], [99, 100], [99.6, 50], [100, 0]] });
  const cuag = sm({ TA: 1085, TB: 962, TE: 779, CE: 71.9, la: [[0, 1085], [20, 995], [40, 903], [55, 845], [67, 800], [71.9, 779]], lb: [[71.9, 779], [80, 829], [90, 896], [100, 962]], as: [[0, 1085], [3, 975], [5.5, 870], [7, 800], [8, 779]], bs: [[91.2, 779], [94, 845], [97, 905], [100, 962]], av: [[8, 779], [4, 690], [2.2, 600], [.8, 450], [.2, 200]], bv: [[91.2, 779], [95, 690], [97, 600], [98.8, 450], [99.8, 200]] });
  const mgpb = sm({ l1: [[0, 650], [20, 632], [40, 588], [54, 540], [67, 465]], s1: [[0, 650], [13, 595], [26, 540], [41, 465]], v1: [[41, 465], [31, 400], [17, 300], [5, 200], [1, 100], [.3, 0]], l2: [[67, 465], [71, 500], [76, 535], [81, 550]], l3: [[81, 550], [87, 497], [94, 350], [97, 250]], l4: [[97, 250], [100, 327]], s4: [[98.6, 250], [100, 327]], v4: [[98.6, 250], [99.4, 150], [99.8, 0]] });
  const fec = sm({ l: [[0, 1538], [.53, 1493], [1.5, 1420], [3, 1290], [4.3, 1147]], ds: [[0, 1538], [.09, 1493]], dv: [[0, 1394], [.09, 1493]], gd: [[0, 1394], [.17, 1493]], gs: [[.17, 1493], [1, 1360], [2.14, 1147]], lc: [[4.3, 1147], [5.4, 1210], [6.7, 1252]], acm: [[.76, 727], [1, 810], [1.5, 955], [2.14, 1147]], a3: [[0, 912], [.15, 860], [.35, 803], [.55, 760], [.76, 727]], a1: [[0, 912], [.012, 820], [.022, 727]], av: [[.022, 727], [.008, 500], [.005, 400]] });

  const SYS = {
    cuni: { n: "Cu–Ni", l: "Cu", r: "Ni", x: "wt% Ni", c: [0, 100], t: [1000, 1500], ct: 20, tt: 100, note: "二元同型", at: T => T >= 1453 ? [{ p: "L", lo: 0, hi: 100 }] : T <= 1085 ? [{ p: "α", lo: 0, hi: 100 }] : [{ p: "L", lo: 0, hi: lin(cuni.liq, T) }, { p: "α", lo: lin(cuni.sol, T), hi: 100 }],
      cv: [cuni.liq, cuni.sol], lab: [[30, 1400, "L"], [70, 1180, "α"], [55, 1306, "α + L"]], tx: [[0, 1085, "1085°C", 1, 18], [100, 1453, "1453°C", -1]] },
    pbsn: { n: "Pb–Sn", l: "Pb", r: "Sn", x: "wt% Sn", c: [0, 100], t: [0, 350], ct: 20, tt: 50, note: "共晶", TE: 183, CE: 61.9, at: eut(pbsn), cv: [pbsn.la, pbsn.lb, pbsn.as, pbsn.bs, pbsn.av, pbsn.bv, [[18.3, 183], [97.8, 183]]], lab: [[65, 290, "L"], [6, 200, "α"], [30, 215, "α + L"], [88, 197, "β + L"], [55, 90, "α + β"]], tx: [[0, 327, "327°C", 1], [100, 232, "232°C", -1], [61.9, 183, "61.9", 0, 16], [18.3, 183, "18.3", 0, 16], [97.8, 183, "97.8", -1, 16], [40, 183, "183°C", 0, 16]] },
    cuag: { n: "Cu–Ag", l: "Cu", r: "Ag", x: "wt% Ag", c: [0, 100], t: [200, 1200], ct: 20, tt: 200, note: "共晶", TE: 779, CE: 71.9, at: eut(cuag), cv: [cuag.la, cuag.lb, cuag.as, cuag.bs, cuag.av, cuag.bv, [[8, 779], [91.2, 779]]], lab: [[60, 1060, "L"], [2.6, 820, "α"], [28, 860, "α + L"], [85, 812, "β + L"], [50, 500, "α + β"]], tx: [[0, 1085, "1085°C", 1], [100, 962, "962°C", -1], [71.9, 779, "71.9", 0, 16], [8, 779, "8.0", 1, 16], [91.2, 779, "91.2", 0, 16], [40, 779, "779°C", 0, 16]] },
    mgpb: { n: "Mg–Pb", l: "Mg", r: "Pb", x: "wt% Pb", c: [0, 100], t: [0, 700], ct: 20, tt: 100, note: "含金屬間化合物 Mg₂Pb", TE: 465, CE: 67,
      at: T => {
        if (T >= 650) return [{ p: "L", lo: 0, hi: 100 }]; const M = { p: "Mg₂Pb", lo: 81, hi: 81 }, R = [];
        if (T >= 465) { R.push({ p: "α", lo: 0, hi: lin(mgpb.s1, T) }); if (T >= 550) { R.push({ p: "L", lo: lin(mgpb.l1, T), hi: 100 }); return R } R.push({ p: "L", lo: lin(mgpb.l1, T), hi: lin(mgpb.l2, T) }) } else R.push({ p: "α", lo: 0, hi: lin(mgpb.v1, T) });
        R.push(M); if (T >= 250) R.push({ p: "L", lo: lin(mgpb.l3, T), hi: T < 327 ? lin(mgpb.l4, T) : 100 }); if (T < 327) R.push({ p: "β", lo: T >= 250 ? lin(mgpb.s4, T) : lin(mgpb.v4, T), hi: 100 }); return R
      },
      cv: [mgpb.l1, mgpb.s1, mgpb.v1, mgpb.l2, mgpb.l3, mgpb.l4, mgpb.s4, mgpb.v4, [[41, 465], [81, 465]], [[81, 0], [81, 550]], [[81, 250], [98.6, 250]]], lab: [[52, 640, "L"], [15, 480, "α"], [36, 545, "α + L"], [45, 230, "α + Mg₂Pb"], [75.4, 474, "L+Mg₂Pb", "sm b"], [87.5, 330, "L+Mg₂Pb"], [90, 120, "β+Mg₂Pb"]], tx: [[67, 465, "67", 0, 16], [41, 465, "41", 0, 16], [81, 20, "81", -1], [55, 465, "465°C", 0, 16]] },
    fec: { n: "Fe–Fe₃C", l: "Fe", r: "Fe₃C", x: "wt% C", c: [0, 6.7], t: [400, 1600], ct: 1, tt: 200, note: "鋼與鑄鐵", at: T => {
        const F = { p: "Fe₃C", lo: 6.7, hi: 6.7 }; if (T >= 1538) return [{ p: "L", lo: 0, hi: 6.7 }];
        if (T >= 1493) return [{ p: "δ", lo: 0, hi: lin(fec.ds, T) }, { p: "L", lo: lin(fec.l, T), hi: 6.7 }];
        if (T >= 1147) { const R = []; if (T > 1394) R.push({ p: "δ", lo: 0, hi: lin(fec.dv, T) }); R.push({ p: "γ", lo: T > 1394 ? lin(fec.gd, T) : 0, hi: lin(fec.gs, T) }, { p: "L", lo: lin(fec.l, T), hi: T < 1252 ? lin(fec.lc, T) : 6.7 }); if (T < 1252) R.push(F); return R }
        if (T >= 912) return [{ p: "γ", lo: 0, hi: lin(fec.acm, T) }, F];
        if (T >= 727) return [{ p: "α", lo: 0, hi: lin(fec.a1, T) }, { p: "γ", lo: lin(fec.a3, T), hi: lin(fec.acm, T) }, F];
        return [{ p: "α", lo: 0, hi: lin(fec.av, T) }, F]
      },
      cv: [fec.l, fec.ds, fec.dv, fec.gd, fec.gs, fec.acm, fec.a3, fec.a1, fec.av, [[.09, 1493], [.53, 1493]], [[2.14, 1147], [6.7, 1147]], [[.022, 727], [6.7, 727]]], dash: [fec.lc], lab: [[3.9, 1430, "L"], [.85, 1080, "γ 沃斯田鐵"], [2.05, 1280, "γ + L"], [4, 940, "γ + Fe₃C"], [3.4, 560, "α + Fe₃C"], [5.7, 1172, "L + Fe₃C"]], tx: [[0, 1538, "1538", 1], [0, 1394, "1394", 1, 14], [0, 912, "912", 1], [.76, 727, "0.76", 0, 16], [2.14, 1147, "2.14", 0, 16], [4.3, 1147, "4.30", 0, 16], [5.9, 727, "727°C", 0, -6], [3.2, 1147, "1147°C", 0, 16], [.05, 690, "0.022", 1, 12]] }
  };

  /* 某成分、某溫度：是哪些相、各相成分、質量分率 */
  function state(k, C, T) {
    const R = SYS[k].at(T), e = 1e-9;
    for (const r of R) if (C >= r.lo - e && C <= r.hi + e) return { ph: [{ p: r.p, C, W: 1 }] };
    for (let i = 0; i < R.length - 1; i++) if (C > R[i].hi && C < R[i + 1].lo) { const a = R[i].hi, b = R[i + 1].lo, W = (b - C) / (b - a); return { ph: [{ p: R[i].p, C: a, W }, { p: R[i + 1].p, C: b, W: 1 - W }], tie: [a, b] } }
    return { ph: [] };
  }
  /* 顯微組成（共晶、共析線以下）：初晶／先共析相＋層狀組織 */
  function micro(k, C, T) {
    const s = SYS[k];
    if (k === "fec") { if (T >= 727 || C <= .022 || C > 2.14) return null; return C < .76 ? { pri: "先共析 α", Wp: (.76 - C) / .738, mat: "波來鐵" } : { pri: "先共析 Fe₃C", Wp: Math.max(0, (C - .76) / 5.94), mat: "波來鐵", net: 1 } }
    if (!s.TE || T >= s.TE) return null; const R = s.at(s.TE - .01), i = R.findIndex((r, j) => R[j + 1] && s.CE > r.hi && s.CE < R[j + 1].lo); if (i < 0) return null; const a = R[i].hi, b = R[i + 1].lo; if (C <= a || C >= b) return null;
    return C < s.CE ? { pri: "初晶 " + R[i].p, Wp: (s.CE - C) / (s.CE - a), mat: "共晶組織" } : { pri: "初晶 " + R[i + 1].p, Wp: (C - s.CE) / (b - s.CE), mat: "共晶組織" };
  }

  /* 畫圖。o = { w, h, c:[C範圍], t:[T範圍], alloy:C, T:溫度, nolab } */
  function draw(k, o) {
    o = o || {}; const s = SYS[k], W = o.w || 620, H = o.h || 360, x0 = 56, y0 = H - 44, x1 = W - 16, y1 = 14, c = o.c || s.c, t = o.t || s.t, X = v => x0 + (v - c[0]) / (c[1] - c[0]) * (x1 - x0), Y = v => y0 - (v - t[0]) / (t[1] - t[0]) * (y0 - y1);
    const tx = (x, y, q, cl, a) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a || "middle"}" class="${cl || ""}">${q}</text>`, ln = (a, b, p, q, cl) => `<line x1="${a.toFixed(1)}" y1="${b.toFixed(1)}" x2="${p.toFixed(1)}" y2="${q.toFixed(1)}" class="${cl}"/>`, id = "pc" + k + Math.round(c[0] * 100) + Math.round(c[1] * 100) + W;
    let b = `<defs><clipPath id="${id}"><rect x="${x0}" y="${y1}" width="${x1 - x0}" height="${y0 - y1}"/></clipPath></defs>`; const ct = o.ct || s.ct, tt = o.tt || s.tt;
    for (let v = Math.ceil(c[0] / ct) * ct; v <= c[1] + 1e-9; v += ct) b += ln(X(v), y0, X(v), y1, "stl") + tx(X(v), y0 + 16, +v.toFixed(2), "sm mut");
    for (let v = Math.ceil(t[0] / tt) * tt; v <= t[1]; v += tt) b += ln(x0, Y(v), x1, Y(v), "stl") + tx(x0 - 6, Y(v) + 4, v, "sm mut", "end");
    const path = (P, cl) => `<path d="${P.map((p, i) => (i ? "L" : "M") + X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1)).join("")}" class="${cl}" clip-path="url(#${id})"/>`;
    b += s.cv.map(P => path(P, "lns")).join("") + (s.dash || []).map(P => path(P, "lns dash")).join("");
    b += `<rect x="${x0}" y="${y1}" width="${x1 - x0}" height="${y0 - y1}" fill="none" class="ln"/>`;
    const inn = (C, T) => C >= c[0] - 1e-9 && C <= c[1] + 1e-9 && T >= t[0] && T <= t[1];
    if (!o.nolab) s.lab.forEach(([C, T, q, cl]) => { if (inn(C, T)) b += tx(X(C), Y(T), q, cl || "b") });
    if (!o.nolab && !o.notx) s.tx.forEach(([C, T, q, d, dy]) => { if (inn(C, T)) b += tx(X(C) + (d || 0) * 5, Y(T) + (dy || -5), q, "sm mut", d > 0 ? "start" : d < 0 ? "end" : "middle") });
    if (o.alloy !== undefined) {
      b += ln(X(o.alloy), y0, X(o.alloy), y1, "lna dash");
      if (o.T !== undefined) { const st = state(k, o.alloy, o.T); if (st.tie) { const [p, q] = st.tie; b += ln(X(p), Y(o.T), Math.min(X(q), x1), Y(o.T), "lna"); [p, q].forEach((v, i) => { if (v > c[1] + 1e-9) return; const near = (v - c[0]) / (c[1] - c[0]); b += ln(X(v), Y(o.T), X(v), y0, "lnm dash") + `<circle cx="${X(v).toFixed(1)}" cy="${Y(o.T).toFixed(1)}" r="4.5" class="fs"/>` + tx(X(v) + ((i ? near <= .93 : near < .07) ? 4 : -4), y0 - 6, (st.ph[i].C).toFixed(k === "fec" ? (st.ph[i].C < .1 ? 3 : 2) : 1), "sm ts b", (i ? near <= .93 : near < .07) ? "start" : "end") }) } b += `<circle cx="${X(o.alloy).toFixed(1)}" cy="${Y(o.T).toFixed(1)}" r="6" class="fa"/>` }
    }
    b += tx((x0 + x1) / 2, H - 8, "成分（" + s.x + "）") + tx(x0, H - 8, "（" + s.l + "）", "sm") + tx(x1, H - 8, "（" + s.r + "）", "sm", "end") + `<text transform="translate(13 ${(y0 + y1) / 2}) rotate(-90)" text-anchor="middle">溫度（°C）</text>`;
    return { body: b, X, Y, inv: (px, py) => [c[0] + (px - x0) / (x1 - x0) * (c[1] - c[0]), t[0] + (y0 - py) / (y0 - y1) * (t[1] - t[0])], W, H };
  }
  const fig = (k, o) => { const d = draw(k, o); return `<svg viewBox="0 0 ${d.W} ${d.H}" role="img" aria-label="${SYS[k].n} 相圖" xmlns="http://www.w3.org/2000/svg">${d.body}</svg>` };
  window.PD = { SYS, state, micro, draw, fig };
})();
