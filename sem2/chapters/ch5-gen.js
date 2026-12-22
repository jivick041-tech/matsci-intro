/* 第 5 章 擴散：隨機題型（每日修煉、奇遇用）。數字先取好「題目上看得到的值」，再由這些值算答案。 */
(function () {
  "use strict";
  const { fmt, comma, erf, erfinv } = QG, R = 8.31;
  /* 課本表 5.2（節錄，和 ch5.js 的表一致）：名稱、D₀、Q_d、適合出題的溫度範圍 °C */
  const SYS = [
    ["C 在 α-Fe 中", 1.1e-6, 87400, 400, 850], ["C 在 γ-Fe 中", 2.3e-5, 148000, 950, 1200],
    ["N 在 α-Fe 中", 5.0e-7, 77000, 400, 850], ["N 在 γ-Fe 中", 9.1e-5, 168000, 950, 1200],
    ["Fe 在 α-Fe 中", 2.8e-4, 251000, 600, 850], ["Fe 在 γ-Fe 中", 5.0e-5, 284000, 950, 1200],
    ["Cu 在 Cu 中", 2.5e-5, 200000, 600, 1000], ["Al 在 Al 中", 2.3e-4, 144000, 350, 600],
    ["Zn 在 Cu 中", 2.4e-5, 189000, 600, 1000], ["Cu 在 Al 中", 6.5e-5, 136000, 350, 600],
    ["Cu 在 Ni 中", 2.7e-5, 256000, 800, 1200], ["Ni 在 Cu 中", 1.9e-4, 230000, 600, 1000]];
  const D = (s, C) => s[1] * Math.exp(-s[2] / (R * (C + 273)));
  const data = s => `D₀ = ${fmt(s[1], 2)} m²/s、Q_d = ${comma(s[2])} J/mol`;
  const r3 = x => +x.toPrecision(3), r2 = x => +x.toPrecision(2);

  /* 觀念敘述庫：[敘述, 對錯, 說明] */
  const ST = [
    ["間隙擴散通常比空位擴散快", 1, "間隙原子小，相鄰的間隙位置又幾乎都是空的。"],
    ["自擴散發生在純金屬中，不造成成分改變", 1, "交換位置的都是同一種原子。"],
    ["空位擴散時，原子移動的方向和空位移動的方向相反", 1, "原子跳進空位，空位就移到原子原來的位置。"],
    ["穩態擴散的驅動力是濃度梯度", 1, "J = −D dC/dx。"],
    ["非穩態擴散時，某一點的濃度會隨時間改變", 1, "這正是 Fick 第二定律描述的情況。"],
    ["溫度越高，擴散係數越大", 1, "D = D₀ exp(−Q_d/RT)。"],
    ["Q_d 越大的系統，溫度改變時 D 的變化越劇烈", 1, "log D 對 1/T 的直線斜率是 −Q_d/2.3R。"],
    ["900°C 時，碳在 BCC 的 α-Fe 中擴散得比在 FCC 的 γ-Fe 中快", 1, "BCC 的原子堆積因子較小（0.68 對 0.74），結構比較開放。"],
    ["驅入擴散時雜質總量不變，分布往深處攤開", 1, "雜質來源已移除，Q₀ 固定。"],
    ["沿晶界擴散比晶格內擴散快，但晶界占的截面積很小", 1, "所以多數情況下總物質傳輸仍以晶格內擴散為主。"],
    ["同一溫度下要達到相同濃度，深度加倍時時間要變成四倍", 1, "x²/Dt 為常數。"],
    ["自擴散要靠濃度梯度才能發生", 0, "純金屬沒有濃度梯度，原子一樣會跳動換位。"],
    ["碳在鐵中主要靠空位機制擴散", 0, "碳原子很小，走間隙機制。"],
    ["間隙擴散不需要活化能", 0, "一樣要越過能障，只是活化能通常比較低。"],
    ["穩態擴散時，薄板內的濃度分布是誤差函數曲線", 0, "D 為定值時是一條直線。"],
    ["Fick 第一定律的負號表示擴散係數是負的", 0, "負號表示物質由高濃度往低濃度流。"],
    ["溫度升高會使擴散變慢，因為原子振動更劇烈", 0, "振動越劇烈，越容易跳過能障，擴散變快。"],
    ["log D 對 T 作圖會得到一條直線", 0, "要對 1/T 作圖才是直線。"],
    ["預沉積階段，矽表面的雜質濃度會一直下降", 0, "預沉積時表面濃度保持固定；下降的是驅入階段。"],
    ["驅入擴散時持續通入含雜質的氣體", 0, "驅入時雜質來源已移除。"],
    ["同一溫度下要達到相同濃度，深度加倍時時間也只要加倍", 0, "x²/Dt 為常數，時間要四倍。"],
    ["鎳在銅中靠間隙機制擴散", 0, "Ni 與 Cu 原子大小相近，是置換型，靠空位機制。"],
    ["擴散係數 D 的單位是 kg/m²·s", 0, "D 的單位是 m²/s；kg/m²·s 是通量 J 的單位。"]];
  const TERMS = [
    ["self-diffusion", "純金屬中同種原子互相交換位置"], ["interdiffusion", "一種金屬的原子擴散進另一種金屬"], ["vacancy diffusion", "原子從晶格位置跳進相鄰的空位"],
    ["interstitial diffusion", "小原子從一個間隙位置跳到相鄰的間隙位置"], ["diffusion flux", "單位時間通過單位截面積的質量或原子數"], ["steady-state diffusion", "擴散通量不隨時間改變的擴散"],
    ["concentration gradient", "濃度分布曲線在某一點的斜率"], ["driving force", "促使反應發生的因素"], ["carburizing", "在富碳氣氛中加熱鋼件，讓碳擴散進表層"],
    ["activation energy", "原子完成一次擴散跳躍所需越過的能障"], ["predeposition", "半導體摻雜的第一階段，表面濃度固定"], ["drive-in diffusion", "半導體摻雜的第二階段，移除雜質來源後推到更深處"]];

  QG.add(5, [
    { id: "state", z: "5-A～E", lv: 1, t: "mc", make(r) {
      const want = r.pick([1, 0]), A = r.pick(ST.filter(x => x[1] === want)), W = r.shuffle(ST.filter(x => x[1] !== want)).slice(0, 3), O = r.opts(A[0], W.map(x => x[0]));
      return { s: `下列敘述何者${want ? "正確" : "錯誤"}？`, o: O.o, a: O.a, sol: `「${A[0]}」${want ? "正確" : "是錯的"}：${A[2]}\n` + W.map(w => `・「${w[0]}」${w[1] ? "是對的" : "是錯的"}：${w[2]}`).join("\n") } } },
    { id: "term", z: "5-A～E", lv: 1, t: "mc", make(r) {
      const A = r.pick(TERMS), W = r.shuffle(TERMS.filter(t => t !== A)), en = r.pick([0, 1]), O = en ? r.opts(A[1], W.map(t => t[1])) : r.opts(A[0], W.map(t => t[0]));
      return { s: en ? `「${A[0]}」是什麼意思？` : `「${A[1]}」的英文是哪一個？`, o: O.o, a: O.a, sol: `${A[0]}：${A[1]}。` } } },
    { id: "mech", z: "5-A", lv: 1, t: "mc", make(r) {
      const I = ["碳在鐵中", "氮在鐵中", "氫在鈀中", "氫在鐵中"], V = ["鎳在銅中", "鋅在銅中", "銅在鎳中", "銅在鋁中", "鐵在鐵中（自擴散）", "銅在銅中（自擴散）"], w = r.pick([0, 1]), O = r.opts(r.pick(w ? I : V), w ? V : I);
      return { s: `下列哪一個主要以「${w ? "間隙" : "空位"}機制」擴散？`, o: O.o, a: O.a, h: "看擴散的原子比母材原子小很多，還是差不多大。", sol: "H、C、N 這類小原子走間隙機制；大小相近的置換型原子與自擴散走空位機制。" } } },
    { id: "scale", z: "5-B", lv: 1, t: "mc", make(r) {
      const thick = r.pick([["減半", 2], ["加倍", .5], ["變成三倍", 1 / 3], ["變成四分之一", 4]]), dc = r.pick([["不變", 1], ["加倍", 2], ["變成三倍", 3]]), x = thick[1] * dc[1];
      const nm = v => Math.abs(v - 1) < 1e-9 ? "不變" : v > 1 ? `變成 ${+v.toFixed(2)} 倍` : `變成 ${({ "0.5": "1/2", "0.333": "1/3", "0.667": "2/3", "0.25": "1/4", "0.167": "1/6", "0.75": "3/4" })[String(+v.toFixed(3))] || +v.toFixed(3)} 倍`;
      const right = nm(x), W = [1 / x, x * 2, x / 2, x * 4, 1, 3, 1 / 3].map(nm).filter((v, i, L) => v !== right && L.indexOf(v) === i), O = r.opts(right, W);
      return { s: `穩態擴散通過金屬薄板，D 不變。若板厚${thick[0]}、兩側濃度差${dc[0]}，擴散通量 J 會：`, o: O.o, a: O.a, h: "J = −D ΔC/Δx。", sol: `J ∝ ΔC/Δx：濃度差的倍數 × 板厚倍數的倒數 → J ${right}。` } } },
    { id: "maxQ", z: "5-D", lv: 1, t: "mc", make(r) {
      const L = r.shuffle(SYS).slice(0, 4), up = r.pick([1, 0]), A = L.slice().sort((a, b) => up ? b[2] - a[2] : a[2] - b[2])[0], nm = s => `${s[0].replace(" 中", "").trim()}（${+(s[2] / 1000).toFixed(1)} kJ/mol）`, O = r.opts(nm(A), L.filter(s => s !== A).map(nm)), T = r.pick([700, 750, 800]);
      return { s: `溫度從 ${T} K 升到 ${T + 200} K，下列哪一個系統的 D 增加的倍數最${up ? "大" : "小"}？（括號內為 Q_d）`, o: O.o, a: O.a, h: "D₂/D₁ = exp[(Q_d/R)(1/T₁ − 1/T₂)]，和 D₀ 無關。", sol: `倍數只由 Q_d 決定，Q_d 越大倍數越大，所以是 ${nm(A)}。` } } },
    { id: "flux", z: "5-B", lv: 1, t: "num", make(r) {
      const d = r.step(1, 8, .5), cb = r.step(.2, 1, .1), ca = +(cb + r.step(.4, 1.6, .1)).toFixed(1), DD = r.step(1.5, 9, .5) * r.pick([1e-11, 1e-10]), D_ = r2(DD), g = (ca - cb) / (d * 1e-3), a = D_ * g;
      return { s: `鋼板厚 ${d} mm，兩側碳濃度維持在 ${ca} 與 ${cb} kg/m³，已達穩態。D = ${fmt(D_, 2)} m²/s，擴散通量的大小是多少？`, u: "kg/m²·s", a, tol: 3, sci: true, h: "先算濃度梯度 ΔC/Δx，mm 換成 m。", sol: `ΔC/Δx = (${ca} − ${cb}) / (${d} × 10⁻³) = ${fmt(g)} kg/m⁴\nJ = D · ΔC/Δx = ${fmt(a)} kg/m²·s` } } },
    { id: "mass", z: "5-B", lv: 1, t: "num", make(r) {
      const d = r.step(2, 8, 1), A = r.step(.1, .5, .05), cb = r.step(.2, .8, .1), ca = +(cb + r.step(1, 2.4, .2)).toFixed(1), D_ = r2(r.step(1, 3, .1) * 1e-8), J = D_ * (ca - cb) / (d * 1e-3), a = J * A * 3600;
      return { s: `用鈀薄板純化氫氣：板厚 ${d} mm、面積 ${A} m²，兩側氫濃度 ${ca} 與 ${cb} kg/m³，D = ${fmt(D_, 2)} m²/s，穩態。每小時通過多少公斤氫？`, u: "kg/h", a, tol: 3, sci: true, h: "M = J A t，t = 3600 s。", sol: `J = ${fmt(D_, 2)} × (${ca} − ${cb}) / (${d} × 10⁻³) = ${fmt(J)} kg/m²·s\nM = J × ${A} × 3600 = ${fmt(a)} kg/h` } } },
    { id: "where", z: "5-B", lv: 2, t: "num", make(r) {
      const D_ = r2(r.step(4, 9, .5) * 1e-11), ca = r.step(3, 5, .5), cx = r.step(1, 2.5, .5), a0 = r.step(.4, 1.6, .1), J = r3(D_ * (ca - cx) / (a0 * 1e-3)), a = D_ * (ca - cx) / J * 1e3;
      return { s: `鋼板內氮的擴散已達穩態，通量 ${fmt(J)} kg/m²·s，D = ${fmt(D_, 2)} m²/s，高壓側表面氮濃度 ${ca} kg/m³。從高壓側往內多深處，濃度降到 ${cx} kg/m³？`, u: "mm", a, tol: 3, h: "穩態時濃度分布是直線：J = D (C_A − C)/x。", sol: `x = D (C_A − C)/J = ${fmt(D_, 2)} × ${+(ca - cx).toFixed(1)} / ${fmt(J)} = ${fmt(a * 1e-3)} m = ${fmt(a)} mm` } } },
    { id: "t2", z: "5-C", lv: 1, t: "num", make(r) {
      const x1 = r.pick([.5, .8, 1, 1.2, 2]), k = r.pick([1.5, 2, 2.5, 3]), t1 = r.pick([2, 4, 5, 6, 8, 10, 12]), x2 = +(x1 * k).toFixed(2), a = t1 * (x2 / x1) ** 2;
      return { s: `某鋼件滲碳 ${t1} h 後，${x1} mm 深處達到 0.45 wt% C。同一溫度下，要在 ${x2} mm 深處達到同樣濃度，需要幾小時？`, u: "h", a, tol: 2, h: "溫度相同，D 相同，所以 x²/t 為常數。", sol: `t₂ = ${t1} × (${x2}/${x1})² = ${fmt(a)} h` } } },
    { id: "x2", z: "5-C", lv: 1, t: "num", make(r) {
      const x1 = r.pick([.4, .5, .8, 1, 1.5]), t1 = r.pick([4, 5, 8, 10]), t2 = +(t1 * r.pick([1.5, 2, 3, 4, 6])).toFixed(1), a = x1 * Math.sqrt(t2 / t1);
      return { s: `金屬 Y 擴散進金屬 Z，${t1} h 後 ${x1} mm 深處濃度為 2.0 wt% Y。同一溫度共處理 ${t2} h 後，2.0 wt% Y 的位置在多深？`, u: "mm", a, tol: 2, h: "x²/t 為常數。", sol: `x₂ = ${x1} × √(${t2}/${t1}) = ${fmt(a)} mm` } } },
    { id: "interp", z: "5-C", lv: 1, t: "num", make(r) {
      const T = [[.2, .2227], [.3, .3286], [.4, .4284], [.45, .4755], [.5, .5205], [.55, .5633], [.6, .6039], [.65, .642], [.7, .6778], [.75, .7112], [.8, .7421], [.85, .7707], [.9, .797]], i = Math.floor(r.f() * (T.length - 1)), [z1, e1] = T[i], [z2, e2] = T[i + 1], y = +(e1 + (e2 - e1) * r.step(.2, .8, .1)).toFixed(4), a = z1 + (z2 - z1) * (y - e1) / (e2 - e1);
      return { s: `查表得 erf(${z1.toFixed(2)}) = ${e1.toFixed(4)}、erf(${z2.toFixed(2)}) = ${e2.toFixed(4)}。若 erf(z) = ${y.toFixed(4)}，用線性內插求 z（取三位小數）。`, u: "", a, tol: .5, h: "(z − z₁)/(z₂ − z₁) = (erf(z) − erf(z₁))/(erf(z₂) − erf(z₁))", sol: `z = ${z1.toFixed(2)} + ${+(z2 - z1).toFixed(2)} × (${y.toFixed(4)} − ${e1.toFixed(4)})/(${e2.toFixed(4)} − ${e1.toFixed(4)}) = ${a.toFixed(3)}` } } },
    { id: "carbC", z: "5-C", lv: 2, t: "num", make(r) {
      const D_ = r2(r.step(1.5, 4, .5) * 1e-11), t = r.pick([5, 8, 10, 12, 15]), z0 = r.step(.3, 1, .05), x = +(2 * z0 * Math.sqrt(D_ * t * 3600) * 1e3).toFixed(1), z = x * 1e-3 / (2 * Math.sqrt(D_ * t * 3600)), c0 = r.pick([.1, .15, .2, .25]), cs = r.pick([.9, 1, 1.1, 1.2]), a = cs - (cs - c0) * erf(z);
      return { s: `鋼原含 ${c0} wt% C，滲碳時表面維持 ${cs} wt% C，D = ${fmt(D_, 2)} m²/s。${t} h 後，${x} mm 深處的碳濃度是多少？（查表 5.1）`, u: "wt% C", a, tol: 3, h: "z = x / 2√(Dt)，查 erf(z)，再代入 (C_x − C₀)/(C_s − C₀) = 1 − erf(z)。", sol: `z = ${x} × 10⁻³ / [2√(${fmt(D_, 2)} × ${comma(t * 3600)})] = ${z.toFixed(3)}\nerf(z) = ${erf(z).toFixed(4)}\nC_x = ${c0} + (${cs} − ${c0})(1 − ${erf(z).toFixed(4)}) = ${fmt(a)} wt% C` } } },
    { id: "carbT", z: "5-C", lv: 2, t: "num", make(r) {
      const D_ = r2(r.step(1.5, 5, .5) * 1e-11), c0 = r.pick([.1, .15, .2, .25]), cs = r.pick([1, 1.1, 1.2, 1.3]), cx = +(c0 + (cs - c0) * r.pick([.25, .3, .35, .4, .45, .5])).toFixed(2), x = r.pick([.5, .8, 1, 1.5, 2]), y = 1 - (cx - c0) / (cs - c0), z = erfinv(y), a = (x * 1e-3) ** 2 / (4 * z * z * D_) / 3600;
      return { s: `鋼原含 ${c0} wt% C，滲碳時表面維持 ${cs} wt% C，D = ${fmt(D_, 2)} m²/s。要在 ${x} mm 深處達到 ${cx} wt% C，需要多久？（查表 5.1）`, u: "h", a, tol: 4, h: "先求 erf(z) = 1 − (C_x − C₀)/(C_s − C₀)，反查 z，再由 z = x/2√(Dt) 求 t。", sol: `erf(z) = 1 − (${cx} − ${c0})/(${cs} − ${c0}) = ${y.toFixed(4)} → z ≈ ${z.toFixed(3)}\nt = x²/(4z²D) = ${fmt(a * 3600)} s = ${fmt(a)} h` } } },
    { id: "Dat", z: "5-D", lv: 1, t: "num", make(r) {
      const s = r.pick(SYS), C = r.step(s[3], s[4], 25), a = D(s, C);
      return { s: `計算 ${s[0]}、${C}°C 時的擴散係數。（${data(s)}）`, u: "m²/s", a, tol: 4, sci: true, h: "D = D₀ exp(−Q_d/RT)，R = 8.31 J/mol·K，T 要用 K。", sol: `T = ${C} + 273 = ${C + 273} K\nQ_d/RT = ${comma(s[2])} / (8.31 × ${C + 273}) = ${(s[2] / R / (C + 273)).toFixed(2)}\nD = ${fmt(s[1], 2)} × e^(−${(s[2] / R / (C + 273)).toFixed(2)}) = ${fmt(a)} m²/s` } } },
    { id: "Tof", z: "5-D", lv: 2, t: "num", make(r) {
      const s = r.pick(SYS), C = r.step(s[3], s[4], 20), d = r2(D(s, C)), T = -s[2] / (R * Math.log(d / s[1]));
      return { s: `${s[0]}的擴散係數在幾度會等於 ${fmt(d, 2)} m²/s？（${data(s)}）`, u: "°C", a: T - 273, tol: 1.5, h: "T = −Q_d / [R ln(D/D₀)]，算出來是 K，要換成 °C。", sol: `T = −${comma(s[2])} / [8.31 × ln(${fmt(d, 2)} / ${fmt(s[1], 2)})] = ${Math.round(T)} K = ${Math.round(T - 273)}°C` } } },
    { id: "Qd", z: "5-D", lv: 2, t: "num", make(r) {
      const s = r.pick(SYS), T1 = Math.ceil((s[3] + 273) / 50) * 50, T2 = T1 + r.pick([100, 150, 200]), d1 = r3(D(s, T1 - 273)), d2 = r3(D(s, T2 - 273)), a = -R * (Math.log(d1) - Math.log(d2)) / (1 / T1 - 1 / T2);
      return { s: `某系統的擴散係數在 ${T1} K 為 ${fmt(d1)} m²/s，在 ${T2} K 為 ${fmt(d2)} m²/s。活化能 Q_d 是多少？`, u: "J/mol", a, tol: 3, sci: true, h: "Q_d = −R (ln D₁ − ln D₂)/(1/T₁ − 1/T₂)。", sol: `ln(D₂/D₁) = ${Math.log(d2 / d1).toFixed(3)}\n1/T₁ − 1/T₂ = ${fmt(1 / T1 - 1 / T2)} K⁻¹\nQ_d = 8.31 × ${Math.log(d2 / d1).toFixed(3)} / ${fmt(1 / T1 - 1 / T2)} = ${comma(r3(a))} J/mol` } } },
    { id: "Dt", z: "5-D", lv: 2, t: "num", make(r) {
      const s = SYS[1], C1 = r.pick([950, 1000, 1050]), C2 = C1 + r.pick([50, 100, 150]), t1 = r.pick([8, 10, 12, 15, 20]), up = r.pick([1, 0]), [a1, a2] = up ? [C1, C2] : [C2, C1], a = t1 * D(s, a1) / D(s, a2);
      return { s: `C 在 γ-Fe 中（${data(s)}）。${a1}°C 滲碳 ${t1} h 得到某濃度分布，改在 ${a2}°C 進行，要多久才能得到相同結果？`, u: "h", a, tol: 4, h: "相同結果 → D₁t₁ = D₂t₂。", sol: `D(${a1 + 273} K) = ${fmt(D(s, a1))} m²/s；D(${a2 + 273} K) = ${fmt(D(s, a2))} m²/s\nt₂ = ${t1} × D₁/D₂ = ${fmt(a)} h` } } },
    { id: "len", z: "5-C", lv: 1, t: "num", make(r) {
      const D_ = r2(r.step(1, 9, .5) * r.pick([1e-11, 1e-12])), t = r.pick([1, 2, 4, 5, 8, 10]), a = Math.sqrt(D_ * t * 3600) * 1e3;
      return { s: `D = ${fmt(D_, 2)} m²/s、時間 ${t} h，擴散的特徵長度 √(Dt) 是多少 mm？`, u: "mm", a, tol: 3, h: "t 換成秒，結果由 m 換成 mm。", sol: `√(${fmt(D_, 2)} × ${comma(t * 3600)}) = ${fmt(a * 1e-3)} m = ${fmt(a)} mm` } } },
    { id: "Q0", z: "5-E", lv: 2, t: "num", make(r) {
      const cs = r2(r.step(1, 5, .5) * 1e26), D_ = r2(r.step(2, 9, .5) * 1e-20), t = r.pick([.5, 1, 1.5, 2]), a = 2 * cs * Math.sqrt(D_ * t * 3600 / Math.PI);
      return { s: `矽晶圓預沉積：表面雜質濃度固定為 ${fmt(cs, 2)} atoms/m³，D_p = ${fmt(D_, 2)} m²/s，時間 ${t} h。進入矽的雜質總量 Q₀ 是多少？`, u: "atoms/m²", a, tol: 3, sci: true, h: "Q₀ = 2C_s √(D_p t_p / π)，時間換成秒。", sol: `Q₀ = 2 × ${fmt(cs, 2)} × √(${fmt(D_, 2)} × ${comma(t * 3600)} / π) = ${fmt(a)} atoms/m²` } } }
  ]);
})();
