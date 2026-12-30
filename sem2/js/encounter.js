/* ============================================================
   奇遇：答題後隨機觸發，每天最多 max 次
   隱士考驗（答一題）、天降機緣（直接得好處）、心魔試煉（重練答錯過的題型）、搞笑事件
   - 題目只從自己練過的章節出；答錯不扣分
   - 觸發後先存起來，關掉視窗或重新整理都不會消失，也不能靠重新整理換題
   ============================================================ */
(function () {
  "use strict";
  const O = Object.assign({ p: 7, max: 2, gap: 3, type: { hermit: 40, boon: 25, demon: 20, funny: 15 }, xp: { hermit: 15, demon: 20, tried: 3, boon: 12 }, gem: 40, capped: false }, MS.C.encounter || {});

  const TYPES = {
    hermit: { n: "隱士考驗", ic: "🧙", v: ["山腰茅屋裡走出一位白鬍子隱士：「小友留步，答得出老夫這一題，便送你一段機緣。」", "溪邊垂釣的老人頭也不回：「魚還沒上鉤，先考你一題解悶。」", "藏經閣角落的掃地僧停下掃帚：「施主看起來練得不錯，這題可會？」"] },
    demon: { n: "心魔試煉", ic: "👹", v: ["黑霧裡浮出一個跟你長得一模一樣的影子：「這種題你不是最怕嗎？」", "耳邊傳來低語：「上次這裡就卡住了吧……」跨過去，心魔就散了。"] },
    boon: { n: "天降機緣", ic: "🌠", v: ["一顆流星落在腳邊，還冒著煙。", "你在石縫裡踢到一個發光的小玉瓶。", "路過的仙鶴掉下一個包裹，收件人居然寫著你的名字。"] },
    funny: { n: "怪事一樁", ic: "🤪", v: ["宗門廚房爆炸了，長老說是「非穩態擴散」，飯菜香味已經飄到三座山外。", "你對著一塊石頭打坐一小時，後來發現那是師兄。", "一隻碳原子跑來問路：「請問間隙位置怎麼走？」你指了路，它塞給你一樣東西。", "煉丹爐今天罷工，理由是「活化能不足」。", "你不小心把書包放進滲碳爐，現在它表面特別硬。"] }
  };
  /* 還沒遇過時只給一句線索，遇過才顯示名字；都不說明規則 */
  const LORE = {
    hermit: ["山裡好像有人，一直在看你練功。", "他說下次會出難一點的。不知道是不是說真的。"],
    demon: ["你答錯的那一題，似乎沒有真的離開。", "它記得你每一次猶豫。"],
    boon: ["昨晚的星星，好像少了一顆。", "撿到的東西，最好別問是誰掉的。"],
    funny: ["有人在門縫塞了張紙條：「別問，收下就對了。」", "宗門至今沒有人能解釋這件事。"]
  };
  /* 不是考驗的奇遇，打開之前看不出是好運還是怪事 */
  const VEIL = ["草叢裡有東西在發光。要不要碰碰看？", "你的影子忽然停下來，指了指右邊的石縫。", "四周安靜得不太對勁，腳邊多了一個布包。", "遠處傳來一聲悶響，接著有什麼東西滾到你面前。", "有人拍了拍你的肩膀。回頭，沒有人，但地上多了一個盒子。"];
  /* 奇物：gem = 珍寶（隱士、心魔答對才有機會），junk = 廢寶（怪事送的）。純收藏，不影響成績 */
  const ITEMS = {
    g1: ["💎", "無差排單晶", "完美到不真實，連空位都找不到幾個。", 1], g2: ["🔥", "不滅爐心", "D₀ 再小的系統，放在它旁邊都動得起來。", 1], g3: ["🗡️", "滲碳玄鐵劍", "外硬內韌，表面 0.9 wt% C。", 1], g4: ["📜", "誤差函數真經", "表 5.1 完整版，據說背得出來的人都飛升了。", 1],
    g5: ["🧿", "鈀金濾心", "只讓氫原子通過，其他雜念一律擋下。", 1], g6: ["🌙", "玄月晶圓", "預沉積與驅入都恰到好處的一片矽。", 1], g7: ["⚗️", "煉虛同位素", "唯一看得見自擴散的眼睛。", 1], g8: ["🪽", "晶界疾行靴", "走捷徑專用，可惜路很窄。", 1],
    j1: ["🧦", "單隻擴散襪", "另一隻已經擴散到別人的衣櫃。", 0], j2: ["🥚", "室溫滷蛋", "滷了三百年還沒入味，因為溫度太低。", 0], j3: ["🪨", "普通的石頭", "真的就只是石頭。鑑定費不退。", 0], j4: ["🧻", "只會說「大概」的占卜籤", "問它答案，它說大概是 C。", 0],
    j5: ["🥄", "沒有槓桿的槓桿定律", "只剩定律，槓桿被借走了。", 0], j6: ["🧋", "未達平衡的珍奶", "珍珠全在底部，濃度梯度非常明顯。", 0], j7: ["🐌", "自擴散蝸牛", "它一直在動，只是看起來一模一樣。", 0], j8: ["🔋", "活化能耗盡的電池", "差一點點就能越過能障，就差一點點。", 0]
  };

  const M = () => MS.mod("encounter", () => ({ d: "", n: 0, since: 0, pend: null, chs: {}, items: {}, hist: [], total: 0 }));
  const on = () => !!(MS.state.sid && MS.isOpen("encounter"));
  const pickW = w => { let u = Math.random() * Object.values(w).reduce((a, b) => a + b, 0); for (const k in w) { u -= w[k]; if (u < 0) return k } return Object.keys(w)[0] };
  const any = L => L[Math.floor(Math.random() * L.length)];
  const wrongMap = () => (window.DAILY ? DAILY.M().wrong : {}) || {};

  function question(type) {                                                // 只從練過、而且有題型的章節出題
    const chs = QG.chapters().filter(c => M().chs[c]); if (!chs.length) return null;
    if (type === "demon") { const w = Object.keys(wrongMap()).map(k => k.split(":")).filter(([c, g]) => chs.includes(+c) && QG.find({ c, g })); if (w.length) { const [c, g] = any(w); return QG.newRef(c, g) } }
    const c = any(chs), L = QG.list(c).filter(g => type === "demon" ? g.lv === 2 : g.lv === 1); return L.length ? QG.newRef(c, any(L).id) : null;
  }
  function trigger(type) {
    const m = M(); if (m.pend) return m.pend;
    type = type || pickW(O.type); let ref = null;
    if (type === "hermit" || type === "demon") { ref = question(type); if (!ref) type = "boon" }
    m.pend = { type, i: Math.floor(Math.random() * TYPES[type].v.length), ref };
    if (type === "boon") m.pend.gift = any(["xp", "xp", "charm", "bond"]);
    if (type === "funny") { const L = Object.keys(ITEMS).filter(k => !ITEMS[k][3]), un = L.filter(k => !m.items[k]); m.pend.item = any(un.length ? un : L) }
    MS.log({ kind: "encounter", id: type, src: "觸發" }); MS.save(); popSoon(); return m.pend;
  }
  MS.on("answer", a => {
    if (!on() || !a.ch || a.src === "encounter") return;
    const m = M(), t = MS.today(); m.chs[a.ch] = (m.chs[a.ch] || 0) + 1;
    if (m.d !== t) { m.d = t; m.n = 0; m.since = 0 }
    m.since++; if (m.pend || m.n >= O.max || m.since <= O.gap) return;
    if (Math.random() * 100 < O.p) { m.n++; m.since = 0; trigger() }
  });

  /* ---------- 結算 ---------- */
  function give(k) { const m = M(); m.items[k] = (m.items[k] || 0) + 1 }
  function done(txt, ok) { const m = M(); m.hist.push({ d: MS.today(), t: m.pend.type, r: txt, ok: ok ? 1 : 0 }); if (m.hist.length > 60) m.hist.shift(); m.total++; (m.seen = m.seen || {})[m.pend.type] = 1; m.pend = null; MS.save(true) }
  function resolve(val) {
    const m = M(), p = m.pend; if (!p) return null; const type = p.type;
    if (p.ref) {
      const q = QG.make(p.ref), ok = QG.grade(q, val); let x = MS.answer({ id: QG.key(p.ref), ch: p.ref.c, ok, src: "encounter", fresh: true, silent: true, capped: O.capped, xp: O.xp[type], why: TYPES[type].n });
      if (!ok) x = MS.gain(O.xp.tried, TYPES[type].n, { capped: O.capped, silent: true });
      let txt = `修為 +${x}`, item = "";
      if (ok) { if (type === "demon") { const k = QG.key(p.ref), had = wrongMap()[k]; delete wrongMap()[k]; if (had) MS.emit("mend", { k, ch: p.ref.c, fresh: [] }) } if (Math.random() * 100 < O.gem) { const L = Object.keys(ITEMS).filter(k => ITEMS[k][3]), un = L.filter(k => !m.items[k]); item = any(un.length ? un : L); give(item); txt += `，獲得「${ITEMS[item][1]}」` } }
      done(txt, ok); return { ok, item, txt, say: ok ? (type === "demon" ? "黑影哀號一聲，化成一縷青煙。心魔已除！" : "「不錯，後生可畏。」") : (type === "demon" ? "黑影得意地笑了笑，慢慢退去。看完詳解，下次再戰。答錯不扣修為。" : "「無妨，看看老夫怎麼解。」答錯不扣修為。") };
    }
    let txt = "", item = "", g = p.gift;
    if (type === "funny") { item = p.item; give(item); const x = MS.gain(1 + Math.floor(Math.random() * 5), "怪事", { capped: O.capped, silent: true }); txt = `獲得「${ITEMS[item][1]}」，修為 +${x}` }
    else {
      if (g === "charm" && window.OMEN && OMEN.on() && !OMEN.M().charm) { OMEN.M().charm = 1; txt = "獲得避雷符一張（自動替你擋下一次天雷）" }
      else if (g === "bond" && window.BEAST && BEAST.has()) { BEAST.M().bond = (BEAST.M().bond || 0) + 2; txt = `包裹裡是一份小點心，${BEAST.callName()} 好像很喜歡` }
      else txt = `修為 +${MS.gain(O.xp.boon, "天降機緣", { capped: O.capped, silent: true })}`;
    }
    done(txt, true); return { ok: true, item, txt, say: "" };
  }

  /* ---------- 視窗 ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const itemHTML = k => `<div class="encitem ${ITEMS[k][3] ? "gem" : ""}"><span>${ITEMS[k][0]}</span><div><b>${ITEMS[k][1]}</b><small>${ITEMS[k][2]}</small></div></div>`;
  function popup() {
    const m = M(), p = m.pend; if (!p || !on() || document.querySelector(".ov")) return false;
    const T = TYPES[p.type], q = p.ref && QG.make(p.ref); if (p.ref && !q) { m.pend = null; MS.save(); return false }
    const ov = document.createElement("div"); ov.className = "ov encov";
    ov.innerHTML = `<div class="encbox ${q ? p.type : ""}" role="dialog" aria-modal="true" aria-label="奇遇"><div class="ench"><span class="encic">${q ? T.ic : "❔"}</span><div><small>奇遇</small><h3>${q ? T.n : "……？"}</h3></div></div>
      <p class="encst">${esc(q ? T.v[p.i % T.v.length] : VEIL[(p.i + m.total) % VEIL.length])}</p>${q ? QG.html(q, "enc") : ""}<div class="encr" aria-live="polite"></div>
      <div class="encb"><span class="encmsg"></span><button class="btn ghost" data-e="later">稍後再說</button><button class="btn" data-e="go">${q ? "作答" : "碰碰看"}</button></div></div>`;
    document.body.appendChild(ov); const $ = s => ov.querySelector(s); let over = false;
    const close = () => { ov.remove(); if (window.UI) UI.render() };
    $("[data-e=later]").onclick = close;
    const go = () => {
      if (over) return close();
      let v; if (q) { v = QG.read(q, "enc"); if (v === null) { $(".encmsg").textContent = "請先作答"; return } if (q.t !== "mc" && isNaN(v)) { $(".encmsg").textContent = "看不懂這個數字，請再檢查"; return } }
      if (M().pend !== p) return close();                                  // 已在另一個分頁處理過
      over = true; $(".encmsg").textContent = ""; if (q) QG.mark(q, "enc", v); else { $(".encic").textContent = T.ic; $("h3").textContent = T.n; $(".encst").textContent = T.v[p.i % T.v.length]; $(".encbox").classList.add(p.type) }
      const r = resolve(v); $(".encr").innerHTML = `${r.say ? `<p>${esc(r.say)}</p>` : ""}<p class="encgain">${esc(r.txt)}</p>${r.item ? itemHTML(r.item) : ""}`;
      $("[data-e=later]").remove(); $("[data-e=go]").textContent = "繼續修煉"; $("[data-e=go]").focus(); $(".encr").scrollIntoView({ block: "nearest" });
    };
    $("[data-e=go]").onclick = go; const inp = $("input:not([type=radio])"); if (inp) inp.onkeydown = e => { if (e.key === "Enter") go() };
    return true;
  }
  let pt = null;
  function popSoon() { clearInterval(pt); let n = 0; pt = setInterval(() => { if (!M().pend || ++n > 60) { clearInterval(pt); return } if (n > 1 && popup()) clearInterval(pt) }, 700) }   // 等天機籤等其他視窗關掉再出現

  MS.on("merge", ({ base, other }) => {
    const a = (base.mod || {}).encounter, b = (other.mod || {}).encounter; if (!a || !b || a === b) return;
    const items = Object.assign({}, a.items), seen = a.seen || {}; Object.entries(b.items || {}).forEach(([k, v]) => { items[k] = Math.max(items[k] || 0, v) });
    if ((b.d || "") > (a.d || "") || (b.total || 0) > (a.total || 0)) Object.assign(a, b); a.items = items; a.seen = Object.assign({}, b.seen, seen);
  });
  MS.on("badge", () => on() && M().pend ? `<a href="encounter.html" class="bdg lot great" data-enc="1">✨ 奇遇等你</a>` : "");
  document.addEventListener("click", e => { if (e.target.closest("[data-enc]") && popup()) e.preventDefault() });
  MS.on("summary", () => { if (!MS.state.sid) return null; const m = M(); return { enc: m.total ? `${m.total} 次・奇物 ${Object.keys(m.items).length}/${Object.keys(ITEMS).length}` : "" } });
  window.SEM2_READY = Object.assign(window.SEM2_READY || {}, { encounter: true });
  window.ENC = { TYPES, ITEMS, LORE, M, on, trigger, popup, resolve, itemHTML, cfg: O };
})();
