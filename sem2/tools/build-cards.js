/* 由各章內容產生靈獸叼回來的重點卡 js/cards.js。新增或修改章節後執行：node tools/build-cards.js */
const fs = require("fs"), vm = require("vm"), path = require("path"), D = path.join(__dirname, "..");
const out = {};
fs.readdirSync(D + "/chapters").filter(f => /^ch\d+\.js$/.test(f)).sort((a, b) => parseInt(a.slice(2)) - parseInt(b.slice(2))).forEach(f => {
  const w = {}, box = { window: w, FIG: {}, console, Math }; vm.createContext(box);
  vm.runInContext(fs.readFileSync(D + "/chapters/" + f, "utf8"), box);
  Object.entries(w.WB_CHAPTERS || {}).forEach(([n, ch]) => {
    const L = [];                                                          // [編號, 類別 p 重點／f 公式／t 名詞, 區, 標題, 內文]
    ch.zones.forEach(z => {
      const k = z.code.split("-")[1];
      (z.points || []).forEach((p, i) => { if (!/[上下左右]圖|圖中/.test(p[1])) L.push([k + "p" + i, "p", k, p[0], p[1]]) });
      (z.formulas || []).forEach((p, i) => L.push([k + "f" + i, "f", k, p[0], p[1]]));
      z.terms.forEach(t => { const m = ch.termsMap[t]; if (m && m[2]) L.push([k + "t" + t, "t", k, t + "　" + m[0], m[1]]) });
    });
    out[n] = L; console.log("第 " + n + " 章", L.length, "張");
  });
});
fs.writeFileSync(D + "/js/cards.js", "/* 由 tools/build-cards.js 產生，請勿手改 */\nwindow.CARDS = " + JSON.stringify(out) + ";\n");
