/* ============================================================
   五行角色與幼獸
   - 學生選一個五行角色（金木水火土），各自養一隻幼獸
   - 一開始只看得到蛋：破殼前，畫面上任何地方都不寫蛋裡是什麼、門檻、技能與進化（完整說明只在老師帳號顯示）
   - 修為（境界）決定成長：靈蛋 → 學生自己點開蛋殼 → 幼獸 → 成獸（之後開放）
   - 練了哪些章節決定之後的進化分支（動／構）
   - 心情看最近有沒有練習：連續沒練超過寬限天數就「萎靡」
   - 靈獸不直接加修為、不影響小考；秘境技能等宗門秘境開放後生效
     （唯一例外：土系「厚土守護」可擋天機籤的天雷，設計文件就是這樣定的）
   ============================================================ */
(function () {
  "use strict";
  const C = MS.C, B = Object.assign({ changeDays: 3, hatchLv: 4, adultLv: 12, holyLv: 18, branch: { "動": [5, 10], "構": [9, 7, 11] } }, C.beast || {});

  const ROLES = {
    metal: { hint: "蛋殼很涼。貼近耳朵，好像有極輕的一聲鳴響。",
      el: "金", sect: "鍛金堂", cls: "劍修", color: "#c9a227", beast: "白虎", cub: "小白虎",
      lore: "以金屬為劍。強度、硬度、差排滑移，都是你的劍意。", skill: "金鋒｜秘境中造成爆發傷害",
      adult: { "動": "疾風白虎", "構": "金剛白虎" } },
    wood: { hint: "放在窗邊的第二天，蛋殼上多了一點點綠。",
      el: "木", sect: "青木谷", cls: "丹修", color: "#3f9b62", beast: "青龍", cub: "小青龍",
      lore: "高分子與生醫材料如草木生長，擅長調和與修復。", skill: "回春｜秘境中治癒同門",
      adult: { "動": "流雲青龍", "構": "古木青龍" } },
    water: { hint: "它從來不滾動。可是每次回頭，位置都不太一樣。",
      el: "水", sect: "玄水宮", cls: "陣修", color: "#2f6f9f", beast: "玄武", cub: "小玄武",
      lore: "溶液、擴散與相平衡，看穿濃度往哪裡流。", skill: "洞察｜秘境中看穿 Boss 弱點",
      adult: { "動": "潮汐玄武", "構": "冰晶玄武" } },
    fire: { hint: "有點燙手。夜裡，它自己會亮一下。",
      el: "火", sect: "赤焰峰", cls: "器修", color: "#d9482b", beast: "朱雀", cub: "小朱雀",
      lore: "熱處理、相變態、淬火回火，以火煉器。", skill: "疾火｜秘境中延長作答時限",
      adult: { "動": "流焰朱雀", "構": "熔晶朱雀" } },
    earth: { hint: "比看起來重很多。你搬它的時候，它好像嘆了口氣。",
      el: "土", sect: "厚土門", cls: "體修", color: "#b07a1e", beast: "麒麟", cub: "小麒麟",
      lore: "陶瓷與耐火材料，厚重堅實，不畏高溫。", skill: "守護｜秘境中替同門擋傷害；平時每 " + ((C.omen || {}).earthWeek || 7) + " 天可擋一次天雷",
      adult: { "動": "奔雷麒麟", "構": "岩甲麒麟" } }
  };
  const HOLY = { metal: { "動": "裂空聖虎", "構": "不壞聖虎" }, wood: { "動": "乘雲聖龍", "構": "長生聖龍" }, water: { "動": "滄溟聖龜", "構": "玄冰聖龜" }, fire: { "動": "焚天聖凰", "構": "琉璃聖凰" }, earth: { "動": "鳴雷聖麟", "構": "鎮岳聖麟" } };
  const ORDER = ["metal", "wood", "water", "fire", "earth"];

  /* ---------- 模組資料 ---------- */
  const M = () => MS.mod("beast", () => ({ el: "", since: "", name: "", chs: {}, bond: 0, hatched: false, form: "", holy: false, marks: [], pets: 0 }));
  const has = () => !!(MS.state.sid && MS.isOpen("beast") && M().el);

  function stage() {
    const lv = MS.lvOf(MS.state.xp).lv;
    if (lv < B.hatchLv) return { k: "egg", n: "靈蛋", lv };
    if (!M().hatched) return { k: "egg", n: "靈蛋", lv, ready: true };          // 可以破殼了，等學生自己點開
    /* ready＝可以變化了，等學生自己摸牠；wait＝境界到了，但老師還沒開放（到時全班一起） */
    const m = M(), step = (k, n, need, f) => ({ k, n, lv, ready: lv >= need && MS.isOpen(f), wait: lv >= need && !MS.isOpen(f) });
    if (!m.form) return step("cub", "幼獸", B.adultLv, "adult");
    if (!m.holy) return step("adult", "成獸", B.holyLv, "holy");
    return { k: "holy", n: "聖獸", lv };
  }
  /* 對學生顯示的名字：破殼前不洩漏蛋裡是什麼（舊紀錄的預設名字也當成還沒取名） */
  const defaults = new Set(Object.keys(ROLES).flatMap(k => [ROLES[k].cub, ...Object.values(ROLES[k].adult), ...Object.values(HOLY[k])]));
  const kindName = () => { const m = M(), k = stage().k; return k === "egg" ? "靈蛋" : k === "holy" ? HOLY[m.el][m.form] : k === "adult" ? ROLES[m.el].adult[m.form] : ROLES[m.el].cub };
  const named = () => { const m = M(); return m.name && m.name !== "靈蛋" && !defaults.has(m.name) ? m.name : "" };
  const callName = () => named() || kindName();
  /* 破殼、成獸、聖獸都由學生自己點開；進化方向在變成獸的那一刻決定，一樣多時用學號決定 */
  function evolve() {
    const m = M(), st = stage(); if (!m.el || !st.ready) return "";
    if (st.k === "egg") m.hatched = true; else if (st.k === "cub") { const b = branch(); m.form = b.lead || b.names[MS.hash(MS.state.sid + "form") % 2] } else m.holy = true;
    MS.log({ kind: "beast", act: st.k === "egg" ? "hatch" : st.k === "cub" ? "adult" : "holy", el: m.el }); MS.save(true); return st.k; }
  function mood() {
    const S = MS.state;
    if (S.day && S.day.active) return { k: "happy", n: "活潑" };
    const missed = S.lastActive ? Math.max(0, MS.dayDiff(S.lastActive, MS.today()) - 1) : 0;
    if (S.lastActive && missed > ((C.rules || {}).idleGrace || 2)) return { k: "weak", n: "萎靡" };
    return { k: "calm", n: "平靜" };
  }
  function branch() {
    const chs = M().chs || {}, sum = ks => ks.reduce((a, c) => a + (chs[c] || 0), 0);
    const names = Object.keys(B.branch), a = sum(B.branch[names[0]]), b = sum(B.branch[names[1]]);
    return { names, a, b, lead: a === b ? "" : (a > b ? names[0] : names[1]) };
  }
  const canChange = () => { const m = M(); return !m.el || MS.isTeacher() || (m.since && MS.dayDiff(m.since, MS.today()) < B.changeDays) };
  function choose(k) {
    if (!ROLES[k] || !canChange()) return false;
    const m = M(), first = !m.el; m.el = k; if (first) m.since = MS.today(); m.name = named(); m.hatched = false; m.form = ""; m.holy = false;
    MS.log({ kind: "beast", act: "choose", el: k }); MS.save(true); return true;
  }

  /* ---------- 事件 ---------- */
  MS.on("answer", a => { if (!has() || !a.ch) return; const c = M().chs; c[a.ch] = (c[a.ch] || 0) + 1; MS.store() });
  MS.on("active", () => { if (has()) M().bond++ });
  /* 練對一種曾經答錯的題型：身上多一道花紋（同一題型只算一次） */
  MS.on("mend", e => { if (!has()) return; const m = M(); m.marks = m.marks || []; if (!m.marks.includes(e.k)) { m.marks.push(e.k); e.fresh.push(e.k) } });
  MS.on("levelUp", e => {
    if (!has() || !window.UI) return; const st = stage(), t = e.lv === B.hatchLv ? "🥚 蛋殼傳來敲擊聲……" : (e.lv === B.adultLv && st.k === "cub") || (e.lv === B.holyLv && st.k === "adult") ? (st.ready ? "牠今天不太一樣，好像在等你。" : "牠望著遠方，坐了很久。") : "";
    if (t) setTimeout(() => UI.toast(t), 900);
  });
  MS.on("merge", ({ base, other }) => {                      // 兩台裝置的章節練習次數取較大值
    const a = (base.mod || {}).beast, b = (other.mod || {}).beast; if (!a || !b) return;
    if (!a.el && b.el) Object.assign(a, b);
    a.chs = a.chs || {}; Object.entries(b.chs || {}).forEach(([k, v]) => { a.chs[k] = Math.max(a.chs[k] || 0, v) });
    a.bond = Math.max(a.bond || 0, b.bond || 0); if (a.el === b.el) { a.hatched = a.hatched || b.hatched; a.form = a.form || b.form || ""; a.holy = a.holy || b.holy || false }
    a.marks = [...new Set([...(a.marks || []), ...(b.marks || [])])];
  });
  MS.on("summary", () => {
    if (!MS.state.sid) return null; const m = M(); if (!m.el) return { char: "", beast: "" };
    const r = ROLES[m.el], st = stage(), br = branch();
    return { char: r.el + "・" + r.sect + r.cls, beast: callName() + "（" + r.beast + "・" + st.n + (m.form ? "・" + m.form : br.lead ? "・傾向" + br.lead : "") + ((m.marks || []).length ? "・花紋 " + m.marks.length : "") + (window.SCROLL && SCROLL.full() ? "・畫卷 " + SCROLL.full() : "") + "）" };
  });
  MS.on("badge", () => {
    if (!has()) return MS.state.sid && MS.isOpen("beast") ? `<a href="beast.html" class="bdg">🥚 選一顆蛋</a>` : "";
    const m = M(); return `<a href="beast.html" class="bdg" title="${UI.esc(callName())}">${art(m.el, stage().k, mood().k, 26)}</a>`;
  });
  window.SEM2_READY = Object.assign(window.SEM2_READY || {}, { beast: true });

  /* ============================================================
     繪圖：五隻幼獸＋靈蛋（原創可愛造型，SVG 200×200）
     ============================================================ */
  function eyes(md, x1, x2, y, s) {
    s = s || 1; const ink = "#2a2320";
    if (md === "happy") return [x1, x2].map(x => `<path d="M${x - 7 * s} ${y + 2} q${7 * s} ${-9 * s} ${14 * s} 0" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>`).join("");
    if (md === "weak") return [x1, x2].map(x => `<path d="M${x - 7 * s} ${y} h${14 * s}" stroke="${ink}" stroke-width="3" stroke-linecap="round"/><path d="M${x - 6 * s} ${y + 4} q${6 * s} 4 ${12 * s} 0" fill="none" stroke="${ink}" stroke-width="1.6" opacity=".5"/>`).join("");
    return [x1, x2].map(x => `<circle cx="${x}" cy="${y}" r="${6.5 * s}" fill="${ink}"/><circle cx="${x + 2.2 * s}" cy="${y - 2.4 * s}" r="${2.2 * s}" fill="#fff"/>`).join("");
  }
  const blush = (x1, x2, y) => `<ellipse cx="${x1}" cy="${y}" rx="8" ry="4.5" fill="#f28b8b" opacity=".55"/><ellipse cx="${x2}" cy="${y}" rx="8" ry="4.5" fill="#f28b8b" opacity=".55"/>`;
  const fx = md => md === "happy" ? `<g fill="#ffd34d"><path d="M168 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path d="M30 64l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>`
    : md === "weak" ? `<path d="M156 66 q6 10 0 14 q-6-4 0-14z" fill="#8cc7ee"/><text x="150" y="44" font-size="18" fill="#8a96a0" font-family="sans-serif">z z</text>` : "";

  const CUB = {
    metal(md) {
      const B_ = "#f6f2e8", S_ = "#c9a227", L = "#7c6a46";
      return `<path d="M136 160 q40 -6 34 -40 q-2 -10 -10 -8" fill="none" stroke="${B_}" stroke-width="13" stroke-linecap="round"/><path d="M136 160 q40 -6 34 -40 q-2 -10 -10 -8" fill="none" stroke="${L}" stroke-width="2" stroke-linecap="round" opacity=".35"/>
        <path d="M162 132 l9 3 M166 120 l9 -1" stroke="${S_}" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="100" cy="152" rx="42" ry="34" fill="${B_}" stroke="${L}" stroke-width="2.5"/><ellipse cx="100" cy="160" rx="22" ry="20" fill="#fffdf7"/>
        <path d="M66 140 l12 4 M134 140 l-12 4" stroke="${S_}" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="80" cy="184" rx="14" ry="9" fill="${B_}" stroke="${L}" stroke-width="2.5"/><ellipse cx="120" cy="184" rx="14" ry="9" fill="${B_}" stroke="${L}" stroke-width="2.5"/>
        <circle cx="58" cy="56" r="17" fill="${B_}" stroke="${L}" stroke-width="2.5"/><circle cx="58" cy="56" r="8" fill="#f2b8b0"/><circle cx="142" cy="56" r="17" fill="${B_}" stroke="${L}" stroke-width="2.5"/><circle cx="142" cy="56" r="8" fill="#f2b8b0"/>
        <ellipse cx="100" cy="94" rx="56" ry="46" fill="${B_}" stroke="${L}" stroke-width="2.5"/>
        <g stroke="${S_}" stroke-width="4" stroke-linecap="round"><path d="M88 58h24M90 67h20M86 76h28M100 58v18"/><path d="M45 92h14M47 104h12M155 92h-14M153 104h-12"/></g>
        ${eyes(md, 80, 120, 95)}<ellipse cx="100" cy="113" rx="17" ry="12" fill="#fff"/><path d="M94 106h12l-6 7z" fill="#e58a8a"/><path d="M100 113v4M100 117q-5 4-9 1M100 117q5 4 9 1" fill="none" stroke="${L}" stroke-width="2" stroke-linecap="round"/>${blush(66, 134, 110)}`;
    },
    wood(md) {
      const B_ = "#4fae74", D = "#2f7a4c", P = "#dff3c9";
      return `<path d="M132 166 q44 4 40 -30 q-3 -16 -18 -10" fill="none" stroke="${B_}" stroke-width="14" stroke-linecap="round"/><ellipse cx="152" cy="122" rx="10" ry="6" fill="#9fdc7a" transform="rotate(-30 152 122)"/>
        <ellipse cx="100" cy="152" rx="40" ry="34" fill="${B_}" stroke="${D}" stroke-width="2.5"/><ellipse cx="100" cy="158" rx="22" ry="24" fill="${P}"/><path d="M84 146h32M82 158h36M84 170h32" stroke="#b9dca0" stroke-width="2"/>
        <ellipse cx="78" cy="184" rx="13" ry="8" fill="${B_}" stroke="${D}" stroke-width="2.5"/><ellipse cx="122" cy="184" rx="13" ry="8" fill="${B_}" stroke="${D}" stroke-width="2.5"/>
        <g fill="none" stroke="#8a6a3a" stroke-width="5" stroke-linecap="round"><path d="M74 58 q-6 -20 -16 -30M66 40 q-10 -2 -16 4"/><path d="M126 58 q6 -20 16 -30M134 40 q10 -2 16 4"/></g>
        <g fill="#9fdc7a" stroke="${D}" stroke-width="1.5"><ellipse cx="56" cy="26" rx="8" ry="5" transform="rotate(-40 56 26)"/><ellipse cx="144" cy="26" rx="8" ry="5" transform="rotate(40 144 26)"/><ellipse cx="48" cy="44" rx="7" ry="4"/><ellipse cx="152" cy="44" rx="7" ry="4"/></g>
        <ellipse cx="100" cy="92" rx="54" ry="44" fill="${B_}" stroke="${D}" stroke-width="2.5"/><path d="M80 52 q20 -12 40 0" fill="#9fdc7a" stroke="${D}" stroke-width="2"/>
        ${eyes(md, 78, 122, 88)}<ellipse cx="100" cy="112" rx="26" ry="15" fill="${P}" stroke="${D}" stroke-width="2"/><circle cx="92" cy="108" r="2.5" fill="${D}"/><circle cx="108" cy="108" r="2.5" fill="${D}"/><path d="M92 118q8 5 16 0" fill="none" stroke="${D}" stroke-width="2" stroke-linecap="round"/>
        <path d="M74 112 q-18 0 -26 10M126 112 q18 0 26 10" fill="none" stroke="${D}" stroke-width="2" stroke-linecap="round"/>${blush(64, 136, 102)}`;
    },
    water(md) {
      const SH = "#2f5f86", SL = "#4f86b0", SK = "#8fc3df", D = "#1f3f5c";
      return `<ellipse cx="58" cy="176" rx="13" ry="9" fill="${SK}" stroke="${D}" stroke-width="2.5"/><ellipse cx="142" cy="176" rx="13" ry="9" fill="${SK}" stroke="${D}" stroke-width="2.5"/>
        <path d="M38 164 q0 -66 62 -66 q62 0 62 66 z" fill="${SH}" stroke="${D}" stroke-width="2.5"/><path d="M34 164 h132 q0 12 -10 12 h-112 q-10 0 -10 -12z" fill="${SL}" stroke="${D}" stroke-width="2.5"/>
        <g fill="none" stroke="#7fb0d6" stroke-width="2.5"><path d="M86 112l14-8 14 8v16l-14 8-14-8z"/><path d="M86 128l-16 8v20M114 128l16 8v20M100 136v28M72 118l-14-4M128 118l14-4"/></g>
        <path d="M140 108 q24 -20 10 -40 q-10 -12 -22 -4" fill="none" stroke="#6fbf9a" stroke-width="9" stroke-linecap="round"/><circle cx="128" cy="62" r="11" fill="#6fbf9a" stroke="#2f7a5a" stroke-width="2"/><circle cx="124" cy="60" r="2.2" fill="#2a2320"/><path d="M118 66 l-6 2 l6 1" fill="none" stroke="#e05a5a" stroke-width="1.6"/>
        <circle cx="86" cy="80" r="36" fill="${SK}" stroke="${D}" stroke-width="2.5"/>
        ${eyes(md, 72, 100, 78, .9)}<path d="M80 94q6 5 12 0" fill="none" stroke="${D}" stroke-width="2.2" stroke-linecap="round"/>${blush(62, 110, 90)}
        <path d="M66 50 q20 -10 40 0" fill="none" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/>`;
    },
    fire(md) {
      const B_ = "#e65a3a", D = "#9e2f1c", P = "#ffd28a", Y = "#ffb547";
      return `<g fill="${Y}" stroke="${D}" stroke-width="2"><path d="M128 166 q38 6 46 -18 q-14 10 -26 4 q20 -6 18 -26 q-12 16 -32 14z"/><path d="M72 166 q-38 6 -46 -18 q14 10 26 4 q-20 -6 -18 -26 q12 16 32 14z"/></g>
        <g fill="${Y}" stroke="${D}" stroke-width="2"><path d="M100 46 q-12 -20 0 -36 q14 18 0 36z"/><path d="M86 52 q-20 -12 -16 -30 q16 8 16 30z"/><path d="M114 52 q20 -12 16 -30 q-16 8 -16 30z"/></g>
        <circle cx="100" cy="114" r="62" fill="${B_}" stroke="${D}" stroke-width="2.5"/><ellipse cx="100" cy="140" rx="36" ry="30" fill="${P}"/>
        <path d="M40 116 q-16 18 -4 36 q10 -6 14 -20z" fill="#ff8a5a" stroke="${D}" stroke-width="2"/><path d="M160 116 q16 18 4 36 q-10 -6 -14 -20z" fill="#ff8a5a" stroke="${D}" stroke-width="2"/>
        <g stroke="#e8902a" stroke-width="4" stroke-linecap="round"><path d="M86 176v10M80 186h12M114 176v10M108 186h12"/></g>
        ${eyes(md, 80, 120, 100)}<path d="M92 112 h16 l-8 11z" fill="#ffc23d" stroke="${D}" stroke-width="2" stroke-linejoin="round"/>${blush(66, 134, 116)}`;
    },
    earth(md) {
      const B_ = "#e2aa4a", D = "#8a5a12", P = "#f6e3b4", M_ = "#7a8fd6";
      return `<path d="M136 150 q30 -4 30 -26" fill="none" stroke="${B_}" stroke-width="10" stroke-linecap="round"/><circle cx="166" cy="118" r="10" fill="${M_}"/>
        <ellipse cx="100" cy="148" rx="44" ry="34" fill="${B_}" stroke="${D}" stroke-width="2.5"/><ellipse cx="100" cy="156" rx="24" ry="22" fill="${P}"/>
        <g fill="#c98a2a" opacity=".7"><circle cx="72" cy="140" r="5"/><circle cx="128" cy="140" r="5"/><circle cx="78" cy="160" r="4"/><circle cx="122" cy="160" r="4"/></g>
        <g fill="#fff" stroke="${D}" stroke-width="2"><path d="M64 180 a8 8 0 0 1 16 -4 a7 7 0 0 1 10 8 h-28z"/><path d="M110 184 a7 7 0 0 1 10 -8 a8 8 0 0 1 16 4 z"/></g>
        <path d="M60 46 l-12 -18 l22 10z" fill="${B_}" stroke="${D}" stroke-width="2.5"/><path d="M140 46 l12 -18 l-22 10z" fill="${B_}" stroke="${D}" stroke-width="2.5"/>
        <g fill="${M_}" stroke="#4a5ea8" stroke-width="2"><circle cx="62" cy="62" r="12"/><circle cx="138" cy="62" r="12"/><circle cx="76" cy="50" r="12"/><circle cx="124" cy="50" r="12"/></g>
        <ellipse cx="100" cy="92" rx="52" ry="44" fill="${B_}" stroke="${D}" stroke-width="2.5"/>
        <path d="M100 52 q-8 -16 0 -34 q8 6 4 14 q-6 -2 -4 6 q4 8 0 14z" fill="#ffd34d" stroke="${D}" stroke-width="2"/>
        ${eyes(md, 80, 120, 90)}<ellipse cx="100" cy="112" rx="20" ry="13" fill="${P}" stroke="${D}" stroke-width="2"/><circle cx="93" cy="110" r="2.4" fill="${D}"/><circle cx="107" cy="110" r="2.4" fill="${D}"/><path d="M93 118q7 4 14 0" fill="none" stroke="${D}" stroke-width="2" stroke-linecap="round"/>${blush(66, 134, 108)}`;
    }
  };
  function egg(k, lv) {
    const r = ROLES[k], crack = lv === B.hatchLv - 1;
    return `<ellipse cx="100" cy="186" rx="46" ry="8" fill="#000" opacity=".08"/>
      <path d="M100 26 C142 26 160 98 160 130 C160 168 134 186 100 186 C66 186 40 168 40 130 C40 98 58 26 100 26z" fill="#fbf7ec" stroke="${r.color}" stroke-width="3"/>
      <g fill="${r.color}" opacity=".75"><circle cx="78" cy="96" r="9"/><circle cx="124" cy="78" r="7"/><circle cx="118" cy="138" r="11"/><circle cx="72" cy="148" r="6"/></g>
      ${lv >= B.hatchLv ? `<path d="M46 108 l16 -12 l14 16 l16 -18 l14 18 l16 -14 l14 14 l16 -10" fill="none" stroke="#6b5a3a" stroke-width="3.5" stroke-linejoin="round"/><path d="M92 94 l-6 -18 M122 98 l8 -16" fill="none" stroke="#6b5a3a" stroke-width="2.5" stroke-linecap="round"/>` : ""}
      ${crack ? `<path d="M64 92 l12 8 l8 -10 l10 12 l10 -8" fill="none" stroke="#6b5a3a" stroke-width="2.5" stroke-linejoin="round"/>` : ""}
      <path d="M80 44 q-10 12 -12 28" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`;
  }
  /* o：{ form, marks }；不給就用自己的靈獸 */
  function art(k, st, md, size, lv, o) {
    const m = MS.state.sid ? M() : {}; o = o || (m.el === k && !lv ? { form: m.form, marks: m.marks } : {});
    const inner = st === "egg" ? egg(k, lv || MS.lvOf(MS.state.xp).lv) : st === "adult" || st === "holy" ? BEAST_ART[st](k, o.form, md) + (md === "weak" ? fx(md) : "") : CUB[k](md) + fx(md);
    return `<svg viewBox="0 0 200 200" width="${size || 200}" height="${size || 200}" class="beast b-${md}" role="img" aria-label="${st === "egg" ? "靈蛋" : ROLES[k].beast}">${inner}${window.BEAST_ART ? BEAST_ART.marks(k, st, o.marks) : ""}</svg>`;
  }

  window.BEAST = { ROLES, HOLY, ORDER, M, has, stage, mood, branch, canChange, choose, evolve, kindName, callName, art, cfg: B };
})();
