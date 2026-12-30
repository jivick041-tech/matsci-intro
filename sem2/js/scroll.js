/* ============================================================
   畫卷：從「點墨」起，每個境界一卷，共 7 卷；每升一階展開三分之一，完全展開才有驚喜
   學生端不預告：第一次升到點墨，靈蛋頁的牆角才會多出一卷畫
   不給修為、不影響成績；內容跟著學生自己的練習紀錄變化
   ============================================================ */
(function () {
  "use strict";
  const FIRST = 4, N = 7;                                                   // realms 的第 4 個（點墨）開始
  const M = () => MS.mod("scroll", () => ({ s: {}, ink: [], base: 0, stone: "" }));
  const lv = () => MS.lvOf(MS.state.xp).lv, on = () => !!MS.state.sid && MS.isOpen("scroll");
  const can = i => i === N - 1 ? (lv() >= MS.MAXLV ? 3 : 0) : Math.max(0, Math.min(3, lv() - (FIRST + i) * 3));     // 這一卷最多能展開幾段
  const seen = i => M().s[i] || 0;
  const has = () => on() && can(0) > 0, fresh = () => on() && Array.from({ length: N }, (_, i) => i).some(i => can(i) > seen(i));
  const full = () => Array.from({ length: N }, (_, i) => i).filter(i => seen(i) >= 3).length;
  function unroll(i) {
    const m = M(); if (!on() || can(i) <= seen(i)) return false; m.s[i] = can(i);
    if (i === 1 && m.s[i] === 3 && !m.base) m.base = MS.state.activeDays || 1;   // 種蓮那天，之後每練幾天多長一株
    MS.log({ kind: "scroll", id: i + 1, src: m.s[i] + "/3" }); MS.save(true); return true;
  }
  /* 執棋：黑、白只能選一次 */
  function stone(c) { const m = M(); if (m.stone || seen(5) < 3) return ""; m.stone = c; if (c === "黑" && window.FETCH) FETCH.M().feather = FETCH.cfg.featherMax; if (c === "白" && window.OMEN) OMEN.M().charm = 1; MS.save(true); return c }
  MS.on("levelUp", e => { if (on() && window.UI && Array.from({ length: N }, (_, i) => i).some(i => can(i) > seen(i))) setTimeout(() => UI.toast(e.lv === FIRST * 3 + 1 ? "📜 牆角不知道什麼時候，多了一卷畫。" : "📜 畫卷自己動了一下。"), 1500) });
  MS.on("badge", () => fresh() ? `<a href="scroll.html" class="bdg">📜</a>` : "");
  MS.on("merge", ({ base, other }) => { const a = (base.mod || {}).scroll, b = (other.mod || {}).scroll; if (!a || !b || a === b) return; Object.entries(b.s || {}).forEach(([k, v]) => a.s[k] = Math.max(a.s[k] || 0, v)); if ((b.ink || []).length > (a.ink || []).length) a.ink = b.ink; a.base = Math.min(a.base || 1e9, b.base || 1e9) % 1e9; a.stone = a.stone || b.stone || "" });
  window.SCROLL = { M, N, FIRST, can, seen, has, fresh, full, unroll, stone, on };
})();
