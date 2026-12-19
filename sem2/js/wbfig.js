/* ================= Figures (hand-built inline SVG) ================= */
const T=(x,y,s,cls="",a="middle")=>`<text x="${x}" y="${y}" text-anchor="${a}" class="${cls}">${s}</text>`;
const C=(x,y,r,cls)=>`<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`;
const L=(x1,y1,x2,y2,cls)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`;
function rng(seed){let s=seed;return()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648}}
function nucleus(cx,cy,p,n,r=5){
  const N=p+n,kinds=[];let pi=0,ni=0;
  for(let k=0;k<N;k++){if((pi/p)<=(ni/n)&&pi<p){kinds.push("p");pi++}else if(ni<n){kinds.push("n");ni++}else{kinds.push("p");pi++}}
  let out="";for(let k=N-1;k>=0;k--){const ang=k*2.39996,rad=r*1.05*Math.sqrt(k);out+=C((cx+rad*Math.cos(ang)).toFixed(1),(cy+rad*Math.sin(ang)).toFixed(1),r,kinds[k]==="p"?"fa":"fss st")}
  return out;
}
const ARROW=id=>`<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>`;
const svg=(w,h,label,body)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

const FIG={};
