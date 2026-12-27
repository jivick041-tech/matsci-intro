/* ============================================================
   天機籤：每天第一次練習時自動抽一支
   - 大吉／吉：當天之後得到的修為乘上倍率（仍受每日上限）
   - 平：沒事
   - 天雷：扣少量修為（不會變負數、不會掉境界），避雷符或土系守護可以擋下
   - 同一人同一天的結果固定（用學號＋日期算），重新整理、換裝置都一樣
   ============================================================ */
(function () {
  "use strict";
  const C = MS.C, O = Object.assign({ p: { great: 15, good: 50, flat: 25, thunder: 10 }, mult: { great: 1.3, good: 1.1 }, thunder: 15, safeFirst: 3, charm: true, earthWeek: 7 }, C.omen || {});

  const LOTS = {
    great: { n: "大吉", cls: "great", v: [
      ["原子逢空位，一躍到天涯。", "今天就像高溫下的擴散，讀什麼都吸收得特別快。"],
      ["晶界無阻礙，捷徑快如風。", "沿晶界擴散比晶格內快得多，今天你也走捷徑。"],
      ["爐火正旺時，D 值節節高。", "D 隨溫度指數上升，今天你的學習速率也是。"],
      ["固溶強化身如鐵，百事順遂。", "異質原子卡住差排，今天沒有什麼擋得住你。"]] },
    good: { n: "吉", cls: "good", v: [
      ["梯度推著走，不急自有成。", "Fick 第一定律：有濃度差就會流動，有練習就會進步。"],
      ["退火消內應，心平好讀書。", "消除殘留應力的最好方法：慢慢加熱、慢慢冷。"],
      ["相圖雖繁複，槓桿自分明。", "兩相各佔多少，用槓桿定律一算就清楚。"],
      ["間隙原子小，鑽縫步步高。", "碳在鐵裡擴散得比鎳快，小個子也有小個子的路。"],
      ["順著滑移面，小力推大山。", "沿最密排面滑移最省力，今天找對方向就好。"]] },
    flat: { n: "平", cls: "flat", v: [
      ["室溫擴散慢，靜待加熱時。", "今天平平，適合把做過的題目再練一次。"],
      ["平衡無變化，宜溫故知新。", "沒有驅動力就不會變態，今天給自己一點驅動力。"],
      ["共晶兩相持，不偏也不倚。", "不好不壞的一天，照常修煉就好。"]] },
    thunder: { n: "天雷", cls: "thunder", v: [
      ["淬火太急生裂紋，天雷一擊。", "別慌，只少一點修為，境界不會掉。今天多練幾題就補回來。"],
      ["麻田散鐵硬而脆，雷劫要挺住。", "硬不等於強韌，回火一下就好。去做幾題吧。"],
      ["差排纏結難動彈，一雷驚醒。", "加工硬化到極限了？休息夠了就該動起來。"]] }
  };

  const M = () => MS.mod("omen", () => ({ d: "", r: "", i: 0, hist: [], charm: 0, earth: "", blocked: "" }));
  const on = () => !!(MS.state.sid && MS.isOpen("omen"));
  const todayLot = () => { const m = M(); return m.d === MS.today() ? m.r : "" };

  function roll() {
    const S = MS.state, t = MS.today(), h = MS.hash(C.id + "|" + S.sid + "|" + t + "|omen");
    const u = (h % 10000) / 100, P = O.p; let r = "flat", acc = 0;
    for (const k of ["great", "good", "flat", "thunder"]) { acc += P[k] || 0; if (u < acc) { r = k; break } }
    if (r === "thunder" && M().hist.length < O.safeFirst) r = "flat";
    return { r, i: (h >>> 7) % LOTS[r].v.length };
  }

  function draw(show) {
    if (!on()) return null;
    const m = M(), t = MS.today(); if (m.d === t) { if (show) popup(); return m.r }
    const { r, i } = roll(); m.d = t; m.r = r; m.i = i; m.blocked = "";
    if (r === "great" && O.charm && !m.charm) { m.charm = 1; m.gotCharm = t } else m.gotCharm = "";
    let lost = 0;
    if (r === "thunder") {
      const el = window.BEAST && BEAST.has() ? BEAST.M().el : "";
      if (m.charm) { m.charm = 0; m.blocked = "charm" }
      else if (el === "earth" && (!m.earth || MS.dayDiff(m.earth, t) >= O.earthWeek)) { m.earth = t; m.blocked = "earth" }
      else lost = MS.lose(O.thunder, "天雷");
    }
    m.lost = lost;
    m.hist.push({ d: t, r, b: m.blocked || "", x: lost }); if (m.hist.length > 120) m.hist.shift();
    MS.log({ kind: "omen", r, blocked: m.blocked || "", lost });
    MS.save(); setTimeout(popup, 50);
    return r;
  }

  /* ---------- 掛上核心 ---------- */
  MS.on("act", () => { if (on() && M().d !== MS.today()) draw() });        // 每天第一次練習（含教具、重做舊題）自動抽
  MS.on("beforeGain", e => {
    if (!on() || /今日上山|老師測試/.test(e.why || "")) return;
    const r = todayLot(), k = O.mult[r]; if (k && k > 1) e.set(Math.round(e.x * k));
  });
  MS.on("merge", ({ base, other }) => {                                    // 兩台裝置：抽籤紀錄取較新的那份
    const a = (base.mod || {}).omen, b = (other.mod || {}).omen; if (!a || !b) return;
    if ((b.d || "") > (a.d || "")) Object.assign(a, b);
  });
  MS.on("badge", () => { const r = on() && todayLot(); return r ? `<a href="omen.html" class="bdg lot ${LOTS[r].cls}">🎋 ${LOTS[r].n}</a>` : "" });
  window.SEM2_READY = Object.assign(window.SEM2_READY || {}, { omen: true });

  /* ---------- 抽籤動畫 ---------- */
  function card(m) {
    const L = LOTS[m.r], v = L.v[m.i % L.v.length], mult = O.mult[m.r];
    let eff = mult ? `今天接下來得到的修為 ×${mult}` : m.r === "flat" ? "今天沒有加成，也沒有懲罰" : "";
    if (m.r === "thunder") eff = m.blocked === "charm" ? "🧧 避雷符化作青煙，天雷落空！" : m.blocked === "earth" ? (window.BEAST && BEAST.has() && BEAST.stage().k === "egg" ? "🥚 懷裡的蛋忽然變得很重。雷打在殼上，連一道痕都沒有。" : "⛰️ 牠張開岩甲，替你擋下天雷！") : `修為 −${m.lost || 0}（不會掉境界）`;
    return `<div class="lotcard ${L.cls}"><div class="lotn">${L.n}</div><div class="lotv">${v[0]}</div><div class="lotx">${v[1]}</div>
      <div class="lote">${eff}</div>${m.gotCharm === m.d ? `<div class="lote">🧧 附贈避雷符一張（自動替你擋下一次天雷）</div>` : ""}</div>`;
  }
  function popup() {
    const m = M(); if (!m.r || document.querySelector(".lotov")) return;
    const ov = document.createElement("div"); ov.className = "ov lotov";
    ov.innerHTML = `<div class="lotbox"><div class="tube">🎋</div><div class="lotin" hidden>${card(m)}<button class="btn" style="margin-top:14px">收下</button></div></div>`;
    document.body.appendChild(ov);
    setTimeout(() => { ov.querySelector(".tube").remove(); ov.querySelector(".lotin").hidden = false }, 1100);
    ov.onclick = e => { if (e.target === ov || e.target.tagName === "BUTTON") ov.remove() };
    if (window.UI) UI.render();
  }

  window.OMEN = { LOTS, M, draw, todayLot, card, cfg: O, on };
})();
