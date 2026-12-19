/* 開放日之前只顯示倒數頁。老師／開發預覽：網址加 ?preview=foem（這台裝置會記住；?preview=off 取消） */
(function(){var C=window.COHORT||{},q=new URLSearchParams(location.search).get("preview");
  try{if(q==="foem")localStorage.setItem("ms2-preview","1");if(q==="off")localStorage.removeItem("ms2-preview")}catch(e){}
  var pv=false;try{pv=localStorage.getItem("ms2-preview")==="1"}catch(e){}
  var t=new Date(Date.now()+8*36e5).toISOString().slice(0,10);
  window.SEM2_LOCKED=!!(C.siteOpen&&t<C.siteOpen&&!pv);
  if(window.SEM2_LOCKED){var n=Math.round((new Date(C.siteOpen+"T00:00:00Z")-new Date(t+"T00:00:00Z"))/864e5);
    document.write('<style>main,header,footer,#bar{display:none!important}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;text-align:center;background:linear-gradient(160deg,#1e2a38,#3a2f4f)!important;color:#f3ead2}.l{padding:24px}.l b{font-size:3rem;color:#f0c96a;display:block;margin:10px 0}.l a{color:#f0c96a}</style>');
    addEventListener("DOMContentLoaded",function(){document.body.innerHTML='<div class="l"><div style="font-size:2.4rem">⛰️🔒</div><h1>材料科學導論（下）修煉場</h1><p>山門尚未開啟</p><b>'+n+' 天</b><p>'+C.siteOpen.slice(5).replace("-","/").replace(/^0/,"").replace(/^0/,"")+' 開放，敬請期待</p><p><a href="../">← 回上學期練習簿</a></p></div>'})}})();
