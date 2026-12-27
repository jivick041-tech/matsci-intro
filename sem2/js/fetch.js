/* ============================================================
   靈獸叼東西回來，與五隻的小本事（學生端不說明規則）
   - 有練習的日子，隔天起牠會叼回一份東西；沒領的最多留 max 份，不會因為晚一天看就不見
   - 每份一定有一張重點卡（重點／公式／名詞），優先從每日修煉最近答錯的觀念挑；全部收在「小布袋」，考前可以複習
   - 另有機率附帶：羽毛（每日修煉用一根，得到一次小幫忙）、避雷符、沒用但有趣的小東西
   - 小本事：破殼後，每天在每日修煉可以請牠看一題；只幫忙練習，不加修為、不影響小考
     金：斬掉兩個錯的選項　木：聞一聞，知道目前的答案對不對　水：看穿解題的第一步（代入到數字為止）　火：燒掉換一題　土：掂一掂，知道答案的大概範圍
   ============================================================ */
(function () {
  "use strict";
  const O = Object.assign({ max: 3, feather: 25, featherMax: 3, charm: 6, funny: 40, weak: 60 }, MS.C.fetch || {});
  const M = () => MS.mod("fetch", () => ({ q: [], done: "", got: {}, fun: {}, feather: 0, help: "" }));
  const on = () => !!(window.BEAST && BEAST.has() && MS.isOpen("fetch"));
  const FUN = [["🧦", "一隻襪子", "不是你的。也不是牠的。"], ["🪨", "一顆石頭", "牠非常得意。請表現得驚喜一點。"], ["🥄", "彎掉的湯匙", "已經塑性變形，回不去了。"], ["🍂", "一片葉子", "牠挑了很久，這片最圓。"], ["🔩", "多出來的螺絲", "希望不是從什麼重要的東西上掉下來的。"], ["🧊", "一灘水", "叼的時候還是冰塊。"], ["🗝️", "一把鑰匙", "還沒找到門。"], ["🫧", "一個泡泡", "拿到的那一刻就破了。牠還在找。"], ["🧲", "一塊磁鐵", "叼回來的路上，沿途撿了七根迴紋針。"], ["🍪", "半塊餅乾", "另外半塊的去向，牠不願意多談。"], ["🐚", "一個貝殼", "貼近耳朵，聽得到隔壁教室在考試。"], ["📎", "一根迴紋針", "掰了幾次就斷了。這叫疲勞，牠也有一點。"]];

  /* 有練習 → 記下這一天，隔天才會出現 */
  MS.on("active", () => { if (!window.BEAST || !BEAST.has()) return; const m = M(), t = MS.today(); if (!m.q.includes(t)) m.q.push(t); while (m.q.length > O.max + 1) m.q.shift() });
  const ready = () => on() ? M().q.filter(d => d < MS.today()).sort().slice(-O.max) : [];

  const inZone = (z, k) => { const m = String(z).match(/-([A-Z])(?:～([A-Z]))?/); return !!m && k >= m[1] && k <= (m[2] || m[1]) };
  function pickCard(R) {
    const m = M(), chs = MS.C.chapters.filter(c => window.CARDS[c.ch] && MS.chapterOpen(c)).map(c => c.ch), did = BEAST.M().chs || {};
    let use = chs.filter(c => did[c]); if (!use.length) use = chs.slice(0, 1);
    const all = use.flatMap(c => window.CARDS[c].map(k => ({ id: c + ":" + k[0], c, k }))), fresh = all.filter(x => !m.got[x.id]);
    if (!fresh.length) return null;
    const wrong = Object.keys((window.DAILY ? DAILY.M().wrong : (MS.state.mod.daily || {}).wrong) || {}).map(s => { const [c, g] = s.split(":"), q = window.QG && QG.find({ c, g }); return q && !/～/.test(q.z) ? [+c, q.z] : null }).filter(Boolean);
    const weak = fresh.filter(x => wrong.some(w => w[0] === x.c && inZone(w[1], x.k[2])));
    let L = weak.length && R() * 100 < O.weak ? weak : fresh; const isWeak = L === weak;
    const u = R(), kind = u < .5 ? "p" : u < .75 ? "f" : "t", K = L.filter(x => x.k[1] === kind); if (K.length) L = K;
    return Object.assign({ weak: isWeak }, L[Math.floor(R() * L.length)]);
  }
  /* 領一份：同一人同一天的結果固定 */
  function claim() {
    const d = ready()[0]; if (!d || !window.CARDS) return null;
    const m = M(), R = QG.rng(MS.hash(MS.C.id + "|" + MS.state.sid + "|" + d + "|fetch")).f, g = { d };
    m.q = m.q.filter(x => x > d); if (d > m.done) m.done = d;
    const c = pickCard(R); if (c) { g.card = c; m.got[c.id] = MS.today() }
    if (R() * 100 < O.funny || !c) { const i = Math.floor(R() * FUN.length); g.fun = FUN[i]; m.fun[i] = (m.fun[i] || 0) + 1 }
    if (R() * 100 < O.feather && m.feather < O.featherMax) { m.feather++; g.feather = 1 }
    if (R() * 100 < O.charm && window.OMEN && OMEN.on() && !OMEN.M().charm) { OMEN.M().charm = 1; g.charm = 1 }
    MS.log({ kind: "fetch", id: c ? c.id : "", src: d }); MS.save(true); return g;
  }
  const card = id => { const [c, k] = [id.slice(0, id.indexOf(":")), id.slice(id.indexOf(":") + 1)], x = ((window.CARDS || {})[c] || []).find(y => y[0] === k); return x ? { c: +c, k: x } : null };

  /* ---------- 每日修煉的小幫忙 ---------- */
  const canHelp = () => on() && BEAST.stage().k !== "egg" && M().help !== MS.today();
  const fits = (el, q) => el === "metal" ? q.t === "mc" : el === "water" || el === "earth" ? q.t === "num" : true;
  const cut = (q, n, seed) => QG.rng(seed).shuffle(q.o.map((_, i) => i).filter(i => i !== q.a)).slice(0, n);
  function range(q, seed) { const R = QG.rng(seed).f, lo = q.a * (.55 + .3 * R()), hi = q.a * (1.2 + .5 * R()); return [Math.min(lo, hi), Math.max(lo, hi)].map(x => QG.fmt(+x.toPrecision(2))) }
  /* 解題的第一步：列到代入數字為止，不露出答案 */
  function step(q) {
    const L = String(q.sol || "").split("\n"), p = L[0].split("=");
    if (p.length > 2) return p.slice(0, 2).join("=") + "= ？"; if (L.length > 1) return L[0];
    return p.length === 2 ? L[0].slice(0, L[0].lastIndexOf("=")) + "= ？" : q.h || "";
  }
  /* 回傳 { txt, cut } 或 { swap:1 }；木系要先作答 */
  function help(q, v, seed) {
    const el = BEAST.M().el, n = UI.esc(BEAST.callName());
    if (!canHelp() || !fits(el, q)) return null;
    if (el === "wood" && (v === null || Number.isNaN(v))) return { ask: `${n}聞了聞空白的答案，歪著頭看你。` };
    M().help = MS.today(); MS.log({ kind: "beast", act: "help", el });
    if (el === "metal") return { cut: cut(q, 2, seed), txt: `${n}揮了一爪。有兩個選項不見了。` };
    if (el === "wood") return { txt: QG.grade(q, v) ? `${n}聞了聞你的答案，滿意地趴下來。` : `${n}聞了聞你的答案，打了一個噴嚏。` };
    if (el === "water") return { txt: `水面浮出一行字：${step(q)}` };
    if (el === "earth") { const [a, b] = range(q, seed); return { txt: `${n}掂了掂，在地上畫了兩條線：${a} 和 ${b}${q.u ? " " + q.u : ""}。答案在中間。` } }
    return { swap: 1, txt: `${n}打了個嗝。原本那題燒掉了。` };
  }
  function feather(q, seed) {
    const m = M(); if (!on() || m.feather < 1) return null; m.feather--;
    return q.t === "mc" ? { cut: cut(q, 1, seed), txt: "羽毛輕輕掃過，有一個選項淡掉了。" } : (() => { const [a, b] = range(q, seed); return { txt: `羽毛自己寫起字來：比 ${a} 大，比 ${b} 小。` } })();
  }

  MS.on("merge", ({ base, other }) => {                                    // 兩台裝置：已領的不會再領一次，收藏取聯集
    const a = (base.mod || {}).fetch, b = (other.mod || {}).fetch; if (!a || !b || a === b) return;
    a.got = Object.assign({}, b.got || {}, a.got || {}); Object.entries(b.fun || {}).forEach(([k, v]) => { a.fun[k] = Math.max(a.fun[k] || 0, v) });
    if ((b.done || "") > (a.done || "")) { a.done = b.done; a.feather = b.feather }
    a.q = [...new Set([...(a.q || []), ...(b.q || [])])].filter(d => d > (a.done || "")).sort().slice(-O.max); if ((b.help || "") > (a.help || "")) a.help = b.help;
  });
  MS.on("badge", () => ready().length ? `<a href="beast.html" class="bdg">❗</a>` : "");
  window.FETCH = { M, on, ready, claim, card, FUN, canHelp, fits, help, feather, cfg: O };
})();
