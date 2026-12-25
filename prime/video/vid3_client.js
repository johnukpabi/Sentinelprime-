/* runs inside the video page: one clock, scenes timed to the voice clips */
function chunks(t){const p=t.match(/[^.!?:]+[.!?:]*/g).map(x=>x.trim()).filter(Boolean),o=[];let c='';for(const x of p){if((c+' '+x).trim().length>70&&c){o.push(c);c=x}else c=(c+' '+x).trim()}if(c)o.push(c);return o}
function candles(id,data,tc,extra){
  const svg=document.getElementById(id);if(!svg)return;const W=640,H=520,P=30;
  let lo=Infinity,hi=-Infinity;data.forEach(d=>{lo=Math.min(lo,d[2]);hi=Math.max(hi,d[1])});lo-=1.2;hi+=1.6;
  const y=v=>P+(hi-v)/(hi-lo)*(H-2*P),st=(W-60)/(data.length),x=i=>40+st*i+st/2,bw=st*0.56;
  let s='';
  data.forEach((d,i)=>{const up=d[3]>=d[0],c=up?'#2ff0a8':'#ff5d7a',t=Math.min(y(d[0]),y(d[3])),h=Math.max(3,Math.abs(y(d[0])-y(d[3])));
    s+=`<g class="cd" data-at="${tc[i]}"><line x1="${x(i)}" x2="${x(i)}" y1="${y(d[1])}" y2="${y(d[2])}" stroke="${c}" stroke-width="3"/><rect x="${x(i)-bw/2}" y="${t}" width="${bw}" height="${h}" rx="3" fill="${c}" style="filter:drop-shadow(0 0 6px ${c})"/></g>`});
  s+=extra({x,y,st,W,H});svg.innerHTML=s;
}
window.go=function(){
  const t0=performance.now();let cur=-1;
  function f(){const t=(performance.now()-t0)/1000;let acc=0,i=0;while(i<SC.length-1&&t>=acc+SC[i].d){acc+=SC[i].d;i++}
    if(i!==cur){if(cur>=0)document.getElementById('s'+cur).classList.remove('on');document.getElementById('s'+i).classList.add('on');cur=i}
    const s=SC[i],lt=t-acc,el=document.getElementById('s'+i),fr=Math.max(0,lt-LEAD)/s.a;
    el.querySelectorAll('[data-at]').forEach(e=>{if(fr>=+e.dataset.at)e.classList.add('on')});
    const im=el.querySelector('.ph img');
    if(im){const k=Math.min(1,Math.max(0,(lt-1.4)/(s.d-2.6))),kk=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,yy=(+im.dataset.y0)+((+im.dataset.y1)-(+im.dataset.y0))*kk;im.style.transform='translateY('+yy+'%)'}
    const C=chunks(s.vo),L=C.reduce((a,c)=>a+c.length,0),at=fr*L;let a2=0,txt=C[C.length-1];for(const c of C){a2+=c.length;if(at<=a2){txt=c;break}}
    const cap=el.querySelector('.cap');const want=lt<LEAD-0.2||fr>1.02?'':txt;if(cap.textContent!==want)cap.textContent=want;
    document.getElementById('pg').style.width=(Math.min(1,t/TOT)*100)+'%';
    if(t<TOT+0.5)requestAnimationFrame(f);else window.done=1}
  requestAnimationFrame(f)};
/* candle stories */
const A=[[100,102,99,101.5],[101.5,103,101,102.5],[102.5,103,100.5,101],[101,102,100,101.8],[101.8,104,101.5,103.6],[103.6,104.5,102.8,103.2],[103.2,103.5,102,102.4],[102.4,103.4,102.2,103.2],[103.2,108,103.1,107.6],[107.6,108.8,106.2,108.4],[108.4,109,107.5,107.8],[107.8,108,106.5,106.8],[106.8,107,105,105.4],[105.4,105.8,104.2,105.6],[105.6,107.5,105.4,107.3],[107.3,109.5,107,109.2],[109.2,111,108.8,110.6],[110.6,112.5,110.2,112.2]];
const TA=[.06,.09,.12,.15,.18,.22,.26,.30,.40,.44,.56,.60,.64,.70,.86,.89,.92,.95];
const B=[[110,110.5,108,108.5],[108.5,109.5,107.5,109],[109,109.2,106,106.4],[106.4,107.8,106,107.5],[107.5,108.5,107,108.2],[108.2,108.3,105.5,105.9],[105.9,106.2,104,104.4],[104.4,106,104.2,105.6],[105.6,106.4,105,105.2],[105.2,105.5,104.3,104.6],[104.6,104.8,102.2,104.9],[104.9,107.2,104.7,106.9],[106.9,109.4,106.5,109.1],[109.1,109.6,107.9,108.2],[108.2,110.5,108,110.2],[110.2,112,110,111.7]];
const TB=[.03,.06,.09,.12,.15,.18,.21,.24,.27,.30,.47,.66,.70,.86,.90,.94];
const NUM=(n,cx,cy,at)=>`<g class="an" data-at="${at}"><circle cx="${cx}" cy="${cy}" r="17" fill="#f2c94c" stroke="#fff3c4" stroke-width="2" style="filter:drop-shadow(0 0 8px rgba(242,201,76,.9))"/><text x="${cx}" y="${cy+7}" text-anchor="middle" class="nm">${n}</text></g>`;
document.addEventListener('DOMContentLoaded',()=>{
  candles('cA',A,TA,({x,y,st,W})=>{const gx=x(7)-st*0.5;return `
   <g class="an" data-at=".16"><polyline points="${x(2)},${y(100.5)+14} ${x(6)},${y(102)+14}" fill="none" stroke="#f2c94c" stroke-width="3" stroke-dasharray="8 6"/><polyline points="${x(1)},${y(103)-14} ${x(5)},${y(104.5)-14}" fill="none" stroke="#f2c94c" stroke-width="3" stroke-dasharray="8 6"/></g>${NUM(1,x(4),y(100.6)+34,.16)}
   <g class="an" data-at=".47"><rect x="${gx}" y="${y(106.2)}" width="${W-gx-14}" height="${y(103.4)-y(106.2)}" fill="rgba(31,224,207,.22)" stroke="#1fe0cf" stroke-width="2" stroke-dasharray="6 5" rx="6"/></g>${NUM(2,x(6)-6,y(104.8),.47)}
   <g class="an" data-at=".72"><circle cx="${x(13)}" cy="${y(104.4)}" r="24" fill="none" stroke="#ffe9a8" stroke-width="3"/></g>${NUM(3,x(13),y(104.2)+44,.72)}
   <g class="an" data-at=".80"><line x1="${x(12)}" x2="${W-14}" y1="${y(105.4)}" y2="${y(105.4)}" stroke="#f2c94c" stroke-width="3"/><rect x="${x(15)-14}" y="${y(105.4)-18}" width="104" height="36" rx="18" fill="#f2c94c"/><text x="${x(15)+38}" y="${y(105.4)+7}" text-anchor="middle" class="bt">④ BUY</text></g>`});
  candles('cB',B,TB,({x,y,st,W})=>`
   <g class="an" data-at=".14"><line x1="${x(5)}" x2="${W-14}" y1="${y(104)}" y2="${y(104)}" stroke="#ffe9a8" stroke-width="2.5" stroke-dasharray="8 6"/></g>${NUM(1,x(5)-26,y(104),.14)}
   <g class="an" data-at=".22">${[6,7,8,9].map(i=>`<rect x="${x(i)-15}" y="${y(103.5)}" width="30" height="20" rx="10" fill="#ff5d7a"/><text x="${x(i)}" y="${y(103.5)+15}" text-anchor="middle" class="tn">SL</text>`).join('')}</g>${NUM(2,x(6)-36,y(103.5)+10,.22)}
   <g class="an" data-at=".50"><circle cx="${x(10)}" cy="${y(102.6)}" r="26" fill="rgba(255,93,122,.18)" stroke="#ff5d7a" stroke-width="3"/></g>${NUM(3,x(10)+40,y(102.4)+8,.50)}
   <g class="an" data-at=".68"><line x1="${x(8)}" x2="${W-14}" y1="${y(106.4)}" y2="${y(106.4)}" stroke="#a66bff" stroke-width="3"/></g>${NUM(4,W-34,y(106.4)+26,.68)}
   <g class="an" data-at=".84"><rect x="${x(2)}" y="${y(112.4)-18}" width="104" height="36" rx="18" fill="#f2c94c"/><text x="${x(2)+52}" y="${y(112.4)+7}" text-anchor="middle" class="bt">⑤ BUY</text></g>`);
});
