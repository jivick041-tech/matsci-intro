/* 章節頁：沿用上學期練習簿的版面與作答流程（由 ../index.html 抽出），學習紀錄改接練習簿帳號 */
(function(){
/* ================= State & helpers ================= */
/* 下學期：作答紀錄存在練習簿帳號裡（MS.mod("wb")），跟著學號同步到雲端 */
let state={q:{},star:{},prog:{ch:{},sub:{}}};
function bindState(){if(!MS.state.sid){state={q:{},star:{},prog:{ch:{},sub:{}}};return}const m=MS.mod("wb",()=>({q:{},star:{},prog:{ch:{},sub:{}}}));m.q=m.q||{};m.star=m.star||{};m.prog=m.prog||{ch:{},sub:{}};m.prog.ch=m.prog.ch||{};m.prog.sub=m.prog.sub||{};state=m;state.prog.sid=MS.state.sid;state.prog.sname=MS.state.name}
const save=()=>{if(MS.state.sid)MS.save()};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const smooth=()=>matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth";
function allQs(ch){const out=[];ch.zones.forEach((z,zi)=>z.qs.forEach((q,qi)=>out.push(["z"+zi+"-"+qi,q])));ch.practice.forEach(q=>out.push([q.pk,q]));(ch.bank||[]).forEach(q=>out.push([q.pk,q]));return out}
const K=(ch,k)=>"c"+ch.num+"-"+k;

function parseNum(raw){
  const sup={"⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9","⁻":"-"};
  let s=String(raw).trim().replace(/[０-９．－＋ｅＥ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/，/g,",").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/g,c=>sup[c]).replace(/[−–—]/g,"-").replace(/[\s,]/g,"").replace(/[()]/g,"");
  s=s.replace(/^([+-]?[\d.]+)[×xX*]10\^?([+-]?\d+)$/,"$1e$2").replace(/^10\^([+-]?\d+)$/,"1e$1");
  if(s===""||!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s))return NaN;
  return Number(s);
}
const within=(x,a,tol)=>tol===0?Math.abs(x-a)<1e-9:Math.abs(x-a)<=Math.abs(a)*tol/100;
function fmtAns(a,sci){if(!sci)return String(a);const e=Math.floor(Math.log10(Math.abs(a)));const m=(a/10**e).toFixed(2);return m+"×10"+String(e).replace("-","⁻").replace(/\d/g,d=>"⁰¹²³⁴⁵⁶⁷⁸⁹"[d])}

/* ================= Questions ================= */
function qHTML(ch,key,no,q){
  const id=K(ch,key),map={mc:"選擇",num:"計算",multi:"計算",open:"問答",match:"配對"};let body="";
  if(q.t==="mc")body=`<div class="opts">${q.o.map((o,oi)=>`<label class="opt" id="o-${id}-${oi}"><input type="radio" name="r-${id}" id="r-${id}-${oi}" value="${oi}"><span>(${"ABCD"[oi]}) ${o}</span></label>`).join("")}</div>`;
  else if(q.t==="num")body=`<div class="rows"><div class="row" id="w-${id}-0"><input id="i-${id}-0" inputmode="decimal" autocomplete="off" aria-label="答案"><span class="unit">${q.u}</span><span class="mk"></span></div></div>${q.sci?'<div class="fmt">科學記號可輸入 1.8e-10 或 1.8×10^-10</div>':""}`;
  else if(q.t==="multi")body=`<div class="rows">${q.parts.map((p,pi)=>`<div class="row" id="w-${id}-${pi}"><span class="lab">${p[0]}</span><input id="i-${id}-${pi}" inputmode="decimal" autocomplete="off" aria-label="${esc(p[0])}"><span class="unit">${p[1]}</span><span class="mk"></span></div>`).join("")}</div>${q.parts.some(p=>p[4])?'<div class="fmt">科學記號可輸入 4.28e-5 或 4.28×10^-5</div>':""}`;
  else if(q.t==="match")body=`<div class="rows">${q.items.map((it,ii)=>`<div class="row" id="w-${id}-${ii}"><span class="lab">${it[0]}</span><select id="i-${id}-${ii}" aria-label="${esc(it[0])}"><option value="">選擇…</option>${q.opts.map((o,oi)=>`<option value="${oi}">${o}</option>`).join("")}</select><span class="mk"></span></div>`).join("")}</div>`;
  else body=`<textarea id="i-${id}-0" placeholder="先寫下你的答案，再按「看參考答案」對照。" aria-label="你的答案"></textarea>`;
  const btns=q.t==="open"?`<button class="b" data-act="reveal">看參考答案</button>${q.h?'<button class="b ghost" data-act="hint">提示</button>':""}`:`<button class="b" data-act="check">檢查答案</button>${q.h?'<button class="b ghost" data-act="hint">提示</button>':""}<button class="b ghost" data-act="show">看詳解</button>`;
  return `<div class="q" id="q-${id}"><div class="qh"><span class="no">${no}</span><p class="stem">${q.s.replace(/\n/g,"<br>")}</p><span class="tags">${q.lv?`<span class="tag lv${q.lv}">${q.lv===1?"基礎":"活用"}</span>${q.z?`<span class="tag">${q.z}</span>`:""}`:""}${q.ref?`<span class="tag book">習題 ${q.ref}</span>`:""}<span class="tag">${map[q.t]}</span></span></div>${q.sfig?`<figure class="fig qfig"><div class="figbox">${FIG[q.sfig]()}</div></figure>`:""}${body}<div class="acts">${btns}</div><div class="fbz" aria-live="polite"></div></div>`;
}
function solText(q){
  if(q.t==="mc")return `正確答案：(${"ABCD"[q.a]}) ${q.o[q.a]}<br>${q.e}`;
  if(q.t==="num")return `正確答案：${fmtAns(q.a,q.sci)} ${q.u}<div class="sol">${esc(q.sol)}</div>`;
  if(q.t==="open")return `<div class="sol">${esc(q.ans)}</div>${q.fig?`<div class="figbox" style="margin-top:10px">${FIG[q.fig]()}</div>`:""}`;
  return `<div class="sol">${esc(q.sol)}</div>`;
}
function act(ch,k,q,a,silent){
  const id=K(ch,k),el=$("q-"+id),fb=el.querySelector(".fbz");
  if(a==="hint"){fb.innerHTML=`<div class="fb hint"><strong>提示</strong>${q.h}</div>`;return}
  if(a==="show"){fb.innerHTML=`<div class="fb hint"><strong>詳解</strong>${solText(q)}</div>`;return}
  const prev=state.q[id]||{};
  if(q.t==="open"){
    if(a!=="reveal")return;
    const v=$(`i-${id}-0`).value;state.q[id]={...prev,v,rev:true};save();
    fb.innerHTML=`<div class="fb hint"><strong>參考答案</strong>${solText(q)}<div class="acts"><button class="b okb" data-self="1">我答對了</button><button class="b ghost" data-self="0">還要再練</button></div><div class="fmt" id="sm-${id}">${prev.ok?"已標記為答對":""}</div></div>`;
    fb.querySelectorAll("[data-self]").forEach(b=>b.onclick=()=>{const good=b.dataset.self==="1";state.q[id]={...state.q[id],v:$(`i-${id}-0`).value,ok:good};save();trRecord(ch,k,good);$(`sm-${id}`).textContent=good?"已標記為答對":"已標記為還要再練";el.classList.toggle("solved",good);updScores(ch)});
    el.classList.toggle("solved",!!prev.ok);return;
  }
  let v,ok,badParse=false,someEmpty=false;
  if(q.t==="mc"){
    const sel=el.querySelector("input:checked");
    if(!sel){if(!silent)fb.innerHTML=`<div class="fb hint">請先選一個選項。</div>`;return}
    v=+sel.value;ok=v===q.a;
    el.querySelectorAll(".opt").forEach((o,oi)=>{o.classList.remove("right","wrong");if(oi===v)o.classList.add(ok?"right":"wrong")});
  }else{
    const n=q.t==="num"?1:(q.t==="multi"?q.parts.length:q.items.length);v=[];let allOk=true;
    for(let i=0;i<n;i++){
      const inp=$(`i-${id}-${i}`),row=$(`w-${id}-${i}`),raw=inp.value;v.push(raw);let good=false;
      if(raw==="")someEmpty=true;
      else if(q.t==="match")good=+raw===q.items[i][1];
      else{const x=parseNum(raw);if(isNaN(x))badParse=true;else{const [a2,tol]=q.t==="num"?[q.a,q.tol]:[q.parts[i][2],q.parts[i][3]];good=within(x,a2,tol)}}
      allOk=allOk&&good;
      row.classList.remove("good","badr");row.querySelector(".mk").textContent="";
      if(raw!==""){row.classList.add(good?"good":"badr");row.querySelector(".mk").textContent=good?"✓":"✗"}
    }
    if(v.every(x=>x==="")){if(!silent)fb.innerHTML=`<div class="fb hint">${q.t==="match"?"請先替每一項選擇答案。":"請先輸入數值。"}</div>`;return}
    ok=allOk;
  }
  const fresh=JSON.stringify(prev.v)!==JSON.stringify(v);state.q[id]={v,ok:ok||!!prev.ok};save();if(!silent)trRecord(ch,k,ok,fresh);
  el.classList.toggle("solved",state.q[id].ok);
  let msg;
  if(ok)msg=`<div class="fb ok"><strong>答對了</strong>${q.t==="mc"?q.e:solText(q)}</div>`;
  else if(badParse)msg=`<div class="fb hint">有一格無法辨識的數字。請輸入像 0.279、-4.58 或 1.8e-10 的格式。</div>`;
  else if(someEmpty)msg=`<div class="fb hint">還有空格沒填，填完再檢查。</div>`;
  else msg=`<div class="fb no"><strong>再想想</strong>${q.t==="mc"?"這個選項不對。可以先看提示，或回到上方重點與圖再讀一次。":q.t==="match"?"標 ✗ 的項目不對，再判斷一次。":"標 ✗ 的數值不在容許誤差內。檢查單位換算、指數與正負號。"}</div>`;
  fb.innerHTML=msg;
  if(!silent)updScores(ch);
}
function restore(ch,k,q){
  const id=K(ch,k),r=state.q[id];if(!r)return;
  if(q.t==="mc"&&r.v!=null){const i=$(`r-${id}-${r.v}`);if(i)i.checked=true}
  if(Array.isArray(r.v))r.v.forEach((v,i)=>{const el=$(`i-${id}-${i}`);if(el)el.value=v});
  if(q.t==="open"){if(r.v)$(`i-${id}-0`).value=r.v;if(r.rev)act(ch,k,q,"reveal",true)}
  else act(ch,k,q,"check",true);
}

/* ================= Page ================= */
function render(ci){
  const ch=CHAPTERS[ci];
  const vTotal=ch.vocab.reduce((s,g)=>s+g[1].length,0);
  const termList=Object.keys(ch.termsMap);
  const zoneOf={};ch.zones.forEach(z=>z.terms.forEach(t=>zoneOf[t]=z.code));
  const steps=[["goals","學習目標","先知道要學會什麼"],["vocab","單字預習",`${vTotal} 個原文用字`],["concepts","觀念講解",`${ch.zones.length} 個觀念區＋觀念驗證`],["practice","實力加強",`${ch.practice.length} 題課本習題`],...(ch.bank&&ch.bank.length?[["bank","題庫練功",`${ch.bank.filter(q=>q.lv===1).length} 基礎＋${ch.bank.filter(q=>q.lv===2).length} 活用`]]:[]),["review","名詞總複習",`${termList.length} 個名詞自我測驗`]];
  let h=`<div class="strip" role="navigation" aria-label="本章段落">${steps.map((s,i)=>i===2?`<button class="chip" data-go="${s[0]}"><b>${i+1}</b>${s[1]}</button>`+ch.zones.map((z,zi)=>`<button class="chip mini" data-go="z${zi}" title="${z.title}">${z.code.split("-")[1]}</button>`).join(""):`<button class="chip" data-go="${s[0]}"><b>${i+1}</b>${s[1]}</button>`).join("")}</div>
   <div class="eyebrow">Chapter ${ch.num}</div><h2>第 ${ch.num} 章　${ch.name}</h2><p class="en">${ch.en}</p>
   <p class="lead">${ch.lead}</p>${ch.exam?`<p><a class="b" href="exam.html?ch=${ch.num}" style="background:var(--accent);border-color:var(--accent)">📝 本章小考與情境闖關</a></p>`:`<p><span class="b ghost" style="cursor:default;opacity:.7">📝 本章小考與情境闖關（開學後開放）</span></p>`}
   <div class="route" style="--nsteps:${steps.length}" aria-label="建議學習順序">${steps.map((s,i)=>`<button data-go="${s[0]}"><span class="n">STEP ${i+1}</span><span class="t">${s[1]}</span><span class="d">${s[2]}</span></button>`).join("")}</div><div class="syncbox" id="syncbox"></div>`;

  h+=`<section class="step" id="sec-goals"><div class="stephead"><span class="sn">STEP 1</span><h3>學習目標</h3><span class="ref">Learning Objectives</span></div>
    <p class="guide" style="margin-top:12px">讀完本章後，你應該能夠：</p><ol class="goals">${ch.goals.map(g=>`<li>${g}</li>`).join("")}</ol></section>`;

  h+=`<section class="step" id="sec-vocab"><div class="stephead"><span class="sn">STEP 2</span><h3>單字預習</h3><span class="ref">共 ${vTotal} 個</span></div>
    <p class="guide" style="margin-top:12px">讀原文課本前先熟悉這些用字。標「必背」的是考試與後續章節一定會用到的單字，請優先記熟；可以切換成「只看必背」。可以遮住中文或英文自我測驗，點一下灰色格子就會顯示答案；記熟的單字按「已熟記」做記號。</p>
    <div class="tools"><div class="seg" role="group" aria-label="顯示範圍"><button data-vf="all" aria-pressed="true">全部單字</button><button data-vf="must" aria-pressed="false">只看必背（${ch.vocab.reduce((s,g)=>s+g[1].filter(w=>w[3]).length,0)}）</button></div><div class="seg" role="group" aria-label="遮蓋模式"><button data-mask="none" aria-pressed="true">全部顯示</button><button data-mask="zh" aria-pressed="false">遮中文</button><button data-mask="en" aria-pressed="false">遮英文</button></div><span class="vcount" id="vcount"></span></div>
    <div class="tscroll"><table class="vocab" id="vtab"><thead><tr><th>English</th><th>詞性</th><th>中文</th><th></th></tr></thead><tbody>
    ${ch.vocab.map(([g,ws])=>`<tr class="grp"><td colspan="4">${g}</td></tr>`+ws.map(([w,p,z,m])=>{const sk="c"+ch.num+"-"+w;return `<tr data-must="${m?1:0}"><td class="w"><span data-col="en">${w}</span>${m?'<span class="must">必背</span>':""}</td><td class="pos">${p}</td><td data-col="zh">${z}</td><td><button class="star" data-star="${esc(sk)}" aria-pressed="${!!state.star[sk]}">${state.star[sk]?"已熟記 ✓":"已熟記"}</button></td></tr>`}).join("")).join("")}
    </tbody></table></div></section>`;

  h+=`<section class="step" id="sec-concepts"><div class="stephead"><span class="sn">STEP 3</span><h3>觀念講解</h3><span class="ref">名詞 → 圖解 → 重點 → 公式 → 觀念驗證</span></div>`;
  ch.zones.forEach((z,zi)=>{
    h+=`<section class="zone" id="sec-z${zi}"><div class="zh"><span class="code">${z.code}</span><h4>${z.title}</h4><span class="ref">課本 ${z.ref}</span><span class="zsc" id="zs-${zi}"></span></div>
     <p class="zen">${z.en}</p>
     <div class="lab-h">本區名詞</div><div class="zterms">${z.terms.map(t=>`<div class="zt"><span class="te">${t}</span><span class="tz">${ch.termsMap[t][0]}</span><p>${ch.termsMap[t][1]}</p></div>`).join("")}</div>
     <div class="lab-h">圖解</div><figure class="fig"><div class="figbox">${FIG[z.fig]()}</div><figcaption><b>圖 ${z.code}</b>${z.cap}</figcaption></figure>${(z.figs||[]).map(([f,c],i)=>`<figure class="fig" style="margin-top:14px"><div class="figbox">${FIG[f]()}</div><figcaption><b>圖 ${z.code}-${i+2}</b>${c}</figcaption></figure>`).join("")}${z.tools?`<div class="toolrow"><span class="tooltxt">動手轉轉看：</span>${z.tools.map(([h,t])=>`<a class="toolbtn" href="${h}" target="_blank" rel="noopener">${t} ↗</a>`).join("")}</div>`:""}
     <div class="lab-h">重點整理</div><div class="points">${z.points.map(([t,p])=>`<div class="pt"><h5>${t}</h5><p>${p}</p></div>`).join("")}</div>
     ${z.formulas?`<div class="lab-h">重要公式</div><div class="formulas">${z.formulas.map(([e,w])=>`<div class="fx"><div class="eq">${e}</div><div class="what">${w}</div></div>`).join("")}</div>`:""}
     ${z.table?`<div class="lab-h">${z.table.cap||"整理表"}</div><div class="tscroll"><table class="data"><thead><tr>${z.table.h.map(x=>`<th>${x}</th>`).join("")}</tr></thead><tbody>${z.table.r.map(r=>`<tr>${r.map((x,i)=>i?`<td>${x}</td>`:`<th scope="row">${x}</th>`).join("")}</tr>`).join("")}</tbody></table></div>`:""}
     <div class="lab-h">觀念驗證</div>${z.qs.map((q,qi)=>qHTML(ch,"z"+zi+"-"+qi,z.code+"."+(qi+1),q)).join("")}${selfHTML(ch,z)}</section>`;
  });
  h+=`</section>`;

  h+=`<section class="step" id="sec-practice"><div class="stephead"><span class="sn">STEP 4</span><h3>實力加強</h3><span class="ref">改寫自課本章末習題</span><span class="zsc" id="zs-p"></span></div>
    <p class="guide" style="margin-top:12px">精選本章最重要的課本習題，完成所有觀念驗證後再做。<b>題號只是練習簿的編號</b>：課本第 10 版有不同版本，題號和數字可能和你手上的課本不同，以這裡的題目為準。計算、選擇與配對題會自動批改；問答與作圖題請先自己寫或畫，再對照參考答案自行評分。想多練習的同學，可以做課本第 ${ch.num} 章章末的其他習題。</p>
    ${ch.practice.map((q,pi)=>(q.grp?`<div class="lab-h">${q.grp}</div>`:"")+qHTML(ch,q.pk,"P"+(pi+1),q)).join("")}</section>`+bankHTML(ch)+feedbackHTML(ch);

  h+=`<section class="step" id="sec-review"><div class="stephead"><span class="sn">STEP ${steps.length}</span><h3>名詞總複習</h3><span class="ref">標「課本」者為課本 Important Terms and Concepts</span></div>
    <p class="guide" style="margin-top:12px">考前把本章名詞集中複習一次。選「遮定義」後先說出每個名詞的意思，再點灰色格子對照；標籤顯示這個名詞出自哪個觀念區。</p>
    <div class="tools"><div class="seg" role="group" aria-label="名詞遮蓋模式"><button data-tmask="none" aria-pressed="true">全部顯示</button><button data-tmask="def" aria-pressed="false">遮定義</button><button data-tmask="zh" aria-pressed="false">遮中文與定義</button></div></div>
    <div class="terms">${termList.map(e=>{const [z,d,b]=ch.termsMap[e];return `<div class="term"><div class="t"><span class="te">${e}</span><span class="tz" data-tcol="zh">${z}</span>${zoneOf[e]?`<span class="zone-tag">${zoneOf[e]}</span>`:""}${b?'<span class="badge">課本</span>':""}</div><p data-tcol="def">${d}</p></div>`}).join("")}</div></section>
    <div class="foot"><span class="guide" style="margin:0">作答紀錄跟著學號存到雲端，換裝置登入就能接續。</span><span id="resetZone"><button class="reset" id="resetBtn">清除本章作答紀錄</button></span></div>`;
  $("main").innerHTML=h;

  document.querySelectorAll("[data-bt],[data-bu]").forEach(b=>b.onclick=()=>{const k=b.dataset.bt!=null?"bt":"bu";document.querySelectorAll("[data-"+k+"]").forEach(x=>x.setAttribute("aria-pressed",x===b));bankFilter()});
  document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{const el=$("sec-"+b.dataset.go);if(el)el.scrollIntoView({behavior:smooth()})});
  allQs(ch).forEach(([k,q])=>{
    const el=$("q-"+K(ch,k));
    el.querySelectorAll("button[data-act]").forEach(b=>b.onclick=()=>act(ch,k,q,b.dataset.act));
    el.querySelectorAll("input:not([type=radio])").forEach(inp=>inp.addEventListener("keydown",e=>{if(e.key==="Enter")act(ch,k,q,"check")}));
    restore(ch,k,q);
  });
  setupMasks();wireFeedback(ch);trBadge();
  $("resetBtn").onclick=()=>askReset(ci);
  updScores(ch);
}

function maskable(sel,attr,attrMode){
  let mode="none";
  const cells=()=>document.querySelectorAll(sel);
  const apply=()=>cells().forEach(td=>{const c=td.dataset[attr];const m=attrMode(mode,c);td.classList.toggle("mask",m);m?td.setAttribute("tabindex","0"):td.removeAttribute("tabindex")});
  return {set(m){mode=m;apply()}};
}
function setupMasks(){
  const reveal=td=>{if(td.classList.contains("mask")){td.classList.remove("mask");td.removeAttribute("tabindex")}};
  const v=maskable("[data-col]","col",(m,c)=>m===c);
  document.querySelectorAll("[data-mask]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-mask]").forEach(x=>x.setAttribute("aria-pressed",x===b));v.set(b.dataset.mask)});
  const t=maskable("[data-tcol]","tcol",(m,c)=>m==="def"?c==="def":m==="zh");
  document.querySelectorAll("[data-tmask]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-tmask]").forEach(x=>x.setAttribute("aria-pressed",x===b));t.set(b.dataset.tmask)});
  document.querySelectorAll("[data-col],[data-tcol]").forEach(td=>{td.onclick=()=>reveal(td);td.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();reveal(td)}}});
  document.querySelectorAll("[data-vf]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-vf]").forEach(x=>x.setAttribute("aria-pressed",x===b));$("vtab").classList.toggle("onlymust",b.dataset.vf==="must")});
  const cnt=()=>{const all=[...document.querySelectorAll("[data-star]")];const mu=all.filter(b=>b.closest("tr").dataset.must==="1");$("vcount").textContent=`必背已熟記 ${mu.filter(b=>state.star[b.dataset.star]).length} / ${mu.length}・全部 ${all.filter(b=>state.star[b.dataset.star]).length} / ${all.length}`};
  document.querySelectorAll("[data-star]").forEach(b=>b.onclick=()=>{const k=b.dataset.star;state.star[k]=!state.star[k];save();if(state.star[k]&&window.GAME&&state.prog.sid)GAME.vocab();b.setAttribute("aria-pressed",state.star[k]);b.textContent=state.star[k]?"已熟記 ✓":"已熟記";cnt()});
  cnt();
}

function bankHTML(ch){
  const B=ch.bank||[];if(!B.length)return "";
  const tier=(lv,name,desc)=>{const L=B.filter(q=>q.lv===lv);return `<div class="tier" data-tier="${lv}"><div class="tierh"><span class="tier-badge lv${lv}">${lv===1?"◆":"◆◆"} ${name}</span><span class="guide" style="margin:0">${desc}</span><span class="zsc" id="zs-b${lv}"></span></div>${L.map((q,i)=>qHTML(ch,q.pk,(lv===1?"基":"活")+(i+1),q)).join("")}</div>`};
  return `<section class="step" id="sec-bank"><div class="stephead"><span class="sn">STEP 5</span><h3>題庫練功</h3><span class="ref">分級練習：基礎題 → 活用題</span><span class="zsc" id="zs-b"></span></div>
    <p class="guide" style="margin-top:12px">和前面的觀念驗證、課本習題不重複的新題目。<b>基礎題</b>確認觀念與公式會用；<b>活用題</b>要把兩三個觀念串起來，或把公式反過來用。每題都標了對應的觀念區，卡住時可以回去複習。</p>
    <div class="tools"><div class="seg" role="group" aria-label="題目等級"><button data-bt="0" aria-pressed="true">全部</button><button data-bt="1" aria-pressed="false">只看基礎題</button><button data-bt="2" aria-pressed="false">只看活用題</button></div><div class="seg" role="group" aria-label="顯示範圍"><button data-bu="0" aria-pressed="true">全部題目</button><button data-bu="1" aria-pressed="false">只看還沒答對的</button></div></div>
    ${tier(1,"基礎題","一個觀念、一個公式就能解")}${tier(2,"活用題","需要串連觀念或反推")}</section>`;
}
function bankFilter(){const t=document.querySelector("[data-bt][aria-pressed=true]"),u=document.querySelector("[data-bu][aria-pressed=true]");if(!t)return;
  document.querySelectorAll("#sec-bank .tier").forEach(d=>d.hidden=t.dataset.bt!=="0"&&d.dataset.tier!==t.dataset.bt);
  document.querySelectorAll("#sec-bank .q").forEach(q=>{const r=state.q[q.id.slice(2)];q.hidden=u.dataset.bu==="1"&&!!(r&&r.ok)})}
function updScores(ch){
  const qs=allQs(ch),isOk=k=>state.q[K(ch,k)]&&state.q[K(ch,k)].ok;
  const ok=qs.filter(([k])=>isOk(k)).length;
  $("ovNum").textContent=ok;$("ovTot").textContent=qs.length;$("ovBar").style.width=(ok/qs.length*100)+"%";
  const cq=chp(ch.num).qs||{};ch.zones.forEach((z,zi)=>{const n=z.qs.filter((_,qi)=>isOk("z"+zi+"-"+qi)).length;const f=z.qs.filter((_,qi)=>{const r=cq["z"+zi+"-"+qi];return r&&r.ok&&r.tries===1}).length;const el=$("zs-"+zi);if(el){el.innerHTML=`${n} / ${z.qs.length}`+(window.GAME?`<span class="gstars" title="熟練度：全部答對且三分之二以上第一次就答對可得三顆星">${GAME.stars(n,f,z.qs.length)}</span>`:"");el.classList.toggle("full",n===z.qs.length)}});
  const pn=ch.practice.filter(q=>isOk(q.pk)).length;const pe=$("zs-p");if(pe){pe.textContent=`${pn} / ${ch.practice.length}`;pe.classList.toggle("full",pn===ch.practice.length)}
  [[0,"zs-b"],[1,"zs-b1"],[2,"zs-b2"]].forEach(([lv,id])=>{const L=(ch.bank||[]).filter(q=>!lv||q.lv===lv),n=L.filter(q=>isOk(q.pk)).length,el=$(id);if(el){el.textContent=`${n} / ${L.length}`;el.classList.toggle("full",n===L.length)}});
  renderRail();
}
let cur=0;
function chapterScore(c){const qs=allQs(c);return [qs.filter(([k])=>state.q[K(c,k)]&&state.q[K(c,k)].ok).length,qs.length]}
function renderRail(){
  $("rail").innerHTML=CHAPTERS.map((c,i)=>{const [o,t]=chapterScore(c);return `<button class="cell" data-ch="${i}" aria-current="${i===cur}"><span class="z">${c.num}</span><span class="sc">${o}/${t}</span><span class="sym">${c.sym}</span><span class="nm">${c.name}</span></button>`}).join("")+LOCKED.map(c=>`<button class="cell locked" disabled title="${MS.isTeacher()?"內容製作中":"尚未開放"}"><span class="z">${c.ch}</span><span class="sc">🔒</span><span class="sym">${c.sym||"··"}</span><span class="nm">${c.name}</span></button>`).join("")+(TR.owner?`<button class="cell tcell" id="tcell" aria-current="${cur===-1}"><span class="z">T</span><span class="sym">師</span><span class="nm">教師後台</span></button>`:"");
  if($("tcell"))$("tcell").onclick=()=>openDash();
  document.querySelectorAll("[data-ch]").forEach(b=>b.onclick=()=>{if(+b.dataset.ch!==cur||TR.dash)go(+b.dataset.ch)});
}
function go(i){TR.dash=false;cur=i;try{history.replaceState(null,"","#ch"+CHAPTERS[i].num)}catch(e){}render(i);window.scrollTo({top:0,behavior:"auto"})}
function askReset(ci){
  const ch=CHAPTERS[ci],z=$("resetZone");
  z.innerHTML=`<span class="confirm">確定清除本章所有作答與單字記號？<button class="b" id="yes">清除</button><button class="b ghost" id="no">取消</button></span>`;
  $("yes").onclick=()=>{const p="c"+ch.num+"-";Object.keys(state.q).forEach(k=>{if(k.startsWith(p))delete state.q[k]});Object.keys(state.star).forEach(k=>{if(k.startsWith(p))delete state.star[k]});save();render(ci)};
  $("no").onclick=()=>{z.innerHTML='<button class="reset" id="resetBtn">清除本章作答紀錄</button>';$("resetBtn").onclick=()=>askReset(ci)};
}
/* ================= Practice selection (精選重點題) ================= */
function pickPractice(all,plan){
  const out=[],used={};
  plan.forEach(([ref,grp,nth])=>{const cands=all.filter(q=>q.ref===ref);const q={...cands[nth||0]};delete q.grp;if(grp)q.grp=grp;used[ref]=(used[ref]||0)+1;q.pk="p_"+ref.replace(/\./g,"_")+(nth?"_"+nth:"");out.push(q)});
  return out;
}
/* ================= 下學期：學習紀錄接到練習簿帳號 ================= */
const XPV={zone:8,prac:12,bank1:6,bank2:10,self:3,rate:5};
const TR={owner:false,dash:false,lastAct:Date.now()};
function openDash(){}
function chp(n){const k=String(n);const c=state.prog.ch[k]=state.prog.ch[k]||{time:0,qs:{},self:{},rating:0,comment:"",first:Date.now(),changed:0};return c}
function trSummary(ch){const c=chp(ch.num),qs=allQs(ch);c.total=qs.length;c.done=qs.filter(([k])=>c.qs[k]).length;c.correct=qs.filter(([k])=>c.qs[k]&&c.qs[k].ok).length}
function trChanged(n){const c=chp(n);c.changed=Date.now();save();updSubmit()}
function xpOf(key){return key.startsWith("p_")?XPV.prac:key.startsWith("b1_")?XPV.bank1:key.startsWith("b2_")?XPV.bank2:XPV.zone}
function srcOf(key){return key.startsWith("p_")?"textbook":key.startsWith("b")?"bank":"concept"}
function trRecord(ch,key,ok,fresh){
  if(!MS.state.sid){showLogin();return}
  const c=chp(ch.num),r=c.qs[key]||{ok:false,tries:0};const wasOk=!!r.ok;r.tries=(r.tries||0)+1;r.ok=!!(r.ok||ok);c.qs[key]=r;trSummary(ch);
  const id=K(ch,key),q=(allQs(ch).find(x=>x[0]===key)||[])[1]||{};
  if(ok&&!wasOk)MS.answer({id,ch:ch.num,ok:true,src:srcOf(key),xp:xpOf(key),why:key.startsWith("p_")?"課本習題 "+(q.ref||""):key.startsWith("b")?"題庫練功":"觀念驗證"});
  else if(ok&&wasOk&&fresh)MS.answer({id,ch:ch.num,ok:true,src:srcOf(key)});
  else if(!ok)MS.answer({id,ch:ch.num,ok:false,src:srcOf(key)});
  else MS.act(1,"recheck");
  trChanged(ch.num);
}
function weakZone(){return null}
setInterval(()=>{const ch=CHAPTERS[cur];if(MS.state.sid&&ch&&document.visibilityState==="visible"&&Date.now()-TR.lastAct<120000){chp(ch.num).time=(chp(ch.num).time||0)+5;if(Math.random()<0.2){save();updSubmit()}}},5000);
["pointerdown","keydown","scroll","input"].forEach(ev=>addEventListener(ev,()=>{TR.lastAct=Date.now()},{passive:true}));

const SELF=[["ok","懂了"],["part","大概懂"],["no","還不懂"]];
function pending(){return false}
function submitHTML(){return MS.state.sid?"":`<button class="b" data-needid="1">登入後自動儲存</button>`}
function wireSubmit(root){(root||document).querySelectorAll("[data-needid]").forEach(b=>b.onclick=()=>showLogin())}
function updSubmit(){
  const bar=$("subbar"),ch=CHAPTERS[cur];if(!bar||!ch)return;
  trSummary(ch);const c=chp(ch.num);
  const st=!MS.state.sid?`<span class="pill warn">● 尚未登入，紀錄不會傳給老師</span>`:MS.online?`<span class="pill ok">● 紀錄會自動儲存給老師</span>`:`<span class="pill">● 開發測試中：紀錄只存在這台裝置</span>`;
  bar.innerHTML=`<div class="subin"><div class="subinfo"><b>第 ${ch.num} 章</b>　已作答 ${c.done||0}/${c.total||0}・答對 ${c.correct||0}・練習 ${Math.round((c.time||0)/60)} 分鐘　${st}</div>${submitHTML()}</div>`;
  wireSubmit(bar);
}
function trBadge(){const el=$("syncbox");if(el)el.innerHTML=""}
function refreshInline(){document.querySelectorAll(".subslot").forEach(s=>{s.innerHTML=submitHTML();wireSubmit(s)})}
function showLogin(){if(!document.querySelector(".ov"))UI.loginDlg()}

function selfHTML(ch,z){const v=chp(ch.num).self[z.code]||"";return `<div class="selfbox" data-zone="${z.code}"><span class="sl">讀完這一區，你覺得自己：</span>${SELF.map(([k,l])=>`<button class="sb sb-${k}" data-self="${k}" aria-pressed="${v===k}">${l}</button>`).join("")}</div>`}
function feedbackHTML(ch){const c=chp(ch.num);return `<section class="step" id="sec-feedback"><div class="stephead"><span class="sn">回饋</span><h3>本章學習回饋</h3><span class="ref">老師會看到你的回饋</span></div>
  <p class="guide" style="margin-top:12px">整體來說，你對第 ${ch.num} 章的理解程度：</p>
  <div class="rate" role="group" aria-label="理解程度">${[1,2,3,4,5].map(n=>`<button data-rate="${n}" aria-pressed="${c.rating===n}">${n}<small>${["","很不懂","不太懂","普通","大致了解","完全了解"][n]}</small></button>`).join("")}</div>
  <label class="guide" for="fbtext" style="display:block;margin-top:14px">還有哪些地方不清楚，或想請老師上課再講一次？</label>
  <textarea id="fbtext" maxlength="500" placeholder="例如：誤差函數的內插還不太會">${esc(c.comment||"")}</textarea>
  <div class="remind"><b>你的回饋會跟著學號自動傳給老師。</b>不需要另外按提交。<div class="acts subslot" data-ch="${ch.num}">${submitHTML()}</div></div></section>`}
function wireFeedback(ch){
  document.querySelectorAll(".selfbox").forEach(box=>box.querySelectorAll("[data-self]").forEach(b=>b.onclick=()=>{if(!MS.state.sid){showLogin();return}const c=chp(ch.num),zk=box.dataset.zone,first=!c.self[zk];c.self[zk]=b.dataset.self;MS.log({kind:"self",ch:ch.num,id:zk,src:b.dataset.self});if(first)MS.gain(XPV.self,"自我評估",{silent:false});box.querySelectorAll("[data-self]").forEach(x=>x.setAttribute("aria-pressed",x===b));trChanged(ch.num)}));
  document.querySelectorAll("[data-rate]").forEach(b=>b.onclick=()=>{if(!MS.state.sid){showLogin();return}const c=chp(ch.num),first=!c.rating;c.rating=+b.dataset.rate;MS.log({kind:"rate",ch:ch.num,id:"rating",ok:c.rating});if(first)MS.gain(XPV.rate,"填寫學習回饋");document.querySelectorAll("[data-rate]").forEach(x=>x.setAttribute("aria-pressed",x===b));trChanged(ch.num)});
  if($("fbtext")){$("fbtext").addEventListener("input",()=>{chp(ch.num).comment=$("fbtext").value.trim().slice(0,500);trChanged(ch.num)});$("fbtext").addEventListener("change",()=>{MS.log({kind:"comment",ch:ch.num,id:"comment",src:chp(ch.num).comment.slice(0,300)});save()})}
  wireSubmit();
  if(!$("subbar")){const b=document.createElement("div");b.id="subbar";b.className="subbar";document.body.appendChild(b)}
  updSubmit();
}

/* 上學期的 GAME 介面，在這裡改接到練習簿 */
window.GAME={stars(n,f,t){if(!t)return"";const s=n<t?(n>0?1:0):(f>=Math.ceil(t*2/3)?3:2);return " "+"★".repeat(s)+"☆".repeat(3-s)},vocab(){MS.act(1,"vocab")},self(){},rate(){},time(){},answer(){},review(){},wrong(){},setWeak(){},refreshUser(){}};

/* ================= 啟動 ================= */
const CHAPTERS=[],LOCKED=[];
/* 選擇題選項打散：同一題每次順序都一樣（用題號算），避免正確答案集中在某個位置。數字選項、「做不到」這類選項保持原順序 */
function mixOpts(ch){if(ch.mixed)return;ch.mixed=1;allQs(ch).forEach(([k,q])=>{
  if(q.t!=="mc"||q.o.every(o=>/^[約−-]?\s*[\d.]/.test(o))||q.o.some(o=>/^(做不到|可以|不可以|以上|都)/.test(o)))return;
  let h=MS.hash("mc|"+K(ch,k));const ix=q.o.map((_,i)=>i);for(let i=ix.length-1;i>0;i--){h=Math.imul(h^(h>>>15),2246822519)>>>0;const j=h%(i+1);[ix[i],ix[j]]=[ix[j],ix[i]]}
  const o=q.o,a=q.a;q.o=ix.map(i=>o[i]);q.a=ix.indexOf(a)})}
/* 老師登入後可看未開放的章節，所以登入、登出時要重新整理清單；回傳清單是否有變 */
function listChapters(){const was=CHAPTERS.map(c=>c.num).join(),keep=CHAPTERS[cur];CHAPTERS.length=LOCKED.length=0;(MS.C.chapters||[]).forEach(c=>{const d=(window.WB_CHAPTERS||{})[c.ch];if(d)mixOpts(d);if(d&&MS.chapterOpen(c))CHAPTERS.push(d);else LOCKED.push(Object.assign({sym:d&&d.sym},c))});
  const m=location.hash.match(/^#ch(\d+)$/),i=CHAPTERS.findIndex(c=>m&&c.num===+m[1]);if(was!==CHAPTERS.map(c=>c.num).join())cur=i>=0?i:Math.max(0,CHAPTERS.indexOf(keep));return was!==CHAPTERS.map(c=>c.num).join()}
listChapters();
function boot(){
  bindState();
  if(!CHAPTERS.length){$("main").innerHTML=`<p class="lead">目前還沒有開放的章節。<a href="../">← 上學期練習簿</a></p>`;return}
  const m=location.hash.match(/^#ch(\d+)$/);let qch="";try{qch=new URLSearchParams(location.search).get("ch")||""}catch(e){}
  const want=qch?+qch:(m?+m[1]:0);const i=want?CHAPTERS.findIndex(c=>c.num===want):-1;cur=i>=0?i:0;render(cur);
  if(!MS.state.sid&&!resuming)setTimeout(showLogin,300);
}
UI.mountBar("#msbar");
MS.on("login",()=>{const was=state,ch=listChapters();bindState();if(ch||was!==state)render(cur)});
MS.on("sync",()=>{bindState();if(CHAPTERS[cur])updScores(CHAPTERS[cur])});
MS.on("logout",()=>{listChapters();bindState();render(cur)});
const resuming=UI.start();
if(!window.SEM2_LOCKED)boot();

})();
