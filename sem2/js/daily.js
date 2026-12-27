/* ============================================================
   每日修煉：每天 rounds 輪、每輪 per 題，題目隨機換數字
   - 答錯的題型會記下來，下次優先回來重練；重練答對就移除
   - 題目只存種子，做到一半關掉、換裝置都能接續同一輪
   - 做完一輪（至少答 3 題）當天就算「有練習」：提早做完練習簿的同學不吃虧
   ============================================================ */
(function () {
  "use strict";
  const O = Object.assign({ rounds: 3, per: 5, xp: 8, xpRe: 12, maxRe: 2, maxNum: 3 }, MS.C.daily || {});
  const M = () => MS.mod("daily", () => ({ d: "", n: 0, cur: null, days: 0, last: "", correct: 0, total: 0, rounds: 0, wrong: {} }));
  const on = () => !!(MS.state.sid && MS.isOpen("daily"));
  function today() { const m = M(); if (m.d !== MS.today()) { m.d = MS.today(); m.n = 0; m.cur = null } return m }

  function pickRefs() {
    const m = M(), chs = QG.chapters(), R = QG.rng(Math.floor(Math.random() * 4294967296)), out = [], used = {}; let num = 0;
    const put = (c, g, re) => { const k = c + ":" + g.id; if (used[k] || out.length >= O.per) return; if (g.t !== "mc") { if (num >= O.maxNum) return; num++ } used[k] = 1; out.push(Object.assign(QG.newRef(c, g.id), re ? { re: 1 } : {})) };
    R.shuffle(Object.keys(m.wrong)).slice(0, O.maxRe).forEach(k => { const [c, g] = k.split(":"), t = chs.includes(+c) && QG.find({ c, g }); if (t) put(+c, t, 1) });
    let all = []; chs.forEach(c => QG.list(c).forEach(g => all.push([c, g]))); all = R.shuffle(all);
    /* 先湊計算題到 3 題，再用選擇題補滿，避免整輪都是選擇題 */
    all.filter(x => x[1].t !== "mc").forEach(x => put(x[0], x[1])); all.filter(x => x[1].t === "mc").forEach(x => put(x[0], x[1]));
    return out.sort((a, b) => (QG.find(a).t === "mc" ? 0 : 1) - (QG.find(b).t === "mc" ? 0 : 1) || QG.find(a).lv - QG.find(b).lv);
  }
  function start() {
    const m = today(); if (m.cur) return m.cur; if (m.n >= O.rounds) return null;
    const refs = pickRefs(); if (!refs.length) return null;
    m.cur = { id: MS.today() + "-" + (m.n + 1), refs, ans: {} }; MS.save(); return m.cur;
  }
  /* vals：和 refs 同順序的答案（null = 沒作答） */
  function submit(id, vals) {
    const m = M(); if (!m.cur || m.cur.id !== id) return null;
    const refs = m.cur.refs; m.cur = null; m.n++; m.rounds++;               // 先收卷再給分，重複按不會重複算
    let ok = 0, got = 0, done = 0; const mended = [];
    refs.forEach((ref, i) => {
      const q = QG.make(ref), v = vals[i], good = QG.grade(q, v), k = QG.key(ref); m.total++;
      if (good) { ok++; m.correct++; if (m.wrong[k]) { delete m.wrong[k]; const e = { k, ch: ref.c, fresh: [] }; MS.emit("mend", e); if (e.fresh.length) mended.push(i) } } else m.wrong[k] = (m.wrong[k] || 0) + 1;
      if (v == null) return; done++;
      got += MS.answer({ id: k, ch: ref.c, ok: good, src: "daily", fresh: true, silent: true, xp: ref.re ? O.xpRe : O.xp, why: "每日修煉" });
    });
    if (done >= 3) { if (m.last !== MS.today()) { m.last = MS.today(); m.days++ } MS.act(MS.C.rules.activeActs, "daily-round") }
    MS.log({ kind: "daily", id, ok, src: ok + "/" + refs.length }); MS.save(true);
    return { ok, total: refs.length, got, done, mended };
  }

  MS.on("merge", ({ base, other }) => {                                    // 兩台裝置：取日期較新、題數較多的那份
    const a = (base.mod || {}).daily, b = (other.mod || {}).daily; if (!a || !b || a === b) return;
    if ((b.d || "") > (a.d || "") || (b.d === a.d && ((b.n || 0) > (a.n || 0) || (b.total || 0) > (a.total || 0)))) base.mod.daily = Object.assign({}, b);
  });
  MS.on("summary", () => { if (!MS.state.sid) return null; const m = M(); return { daily: m.rounds ? `${m.days} 天・${m.rounds} 輪・答對 ${m.correct}/${m.total}` : "" } });
  window.SEM2_READY = Object.assign(window.SEM2_READY || {}, { daily: true });
  window.DAILY = { M, on, today, start, submit, cfg: O };
})();
