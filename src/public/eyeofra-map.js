/* SENTINEL PRIME · EYE OF RA
   Immutable final-call chart map. Not yet wired into live pages.
   It renders only levels provided by the server-sealed Candle DNA ledger payload. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.EyeOfRaMap=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const finite=(n,label)=>{if(!Number.isFinite(n))throw new TypeError('Eye of Ra map: '+label+' must be finite');return n;};
  function normalise(map){
    if(!map||typeof map!=='object')throw new TypeError('Eye of Ra map: sealed map required');
    const side=String(map.side||'').toLowerCase(),entry=finite(map.entry,'entry'),stop=finite(map.stop,'stop'),targets=(map.targets||[map.tp1,map.tp2,map.tp3].filter(x=>x!=null)).map((x,i)=>finite(x,'TP'+(i+1)));
    if(!map.planSeal||typeof map.planSeal!=='string')throw new Error('Eye of Ra map: sealed plan identity missing');
    if(side!=='buy'&&side!=='sell')throw new Error('Eye of Ra map: side must be buy or sell');if(!targets.length||targets.length>3)throw new Error('Eye of Ra map: one to three targets required');
    const d=side==='buy'?1:-1;if((entry-stop)*d<=0||targets.some((x,i)=>(x-entry)*d<=0||(i&&(x-targets[i-1])*d<=0)))throw new Error('Eye of Ra map: locked levels are on invalid sides');
    return { ...map,side,entry,stop,targets };
  }
  function renderSvg(candles,map,{width=1000,height=570,decimals=5,title='EYE OF RA · CLASSIFIED CANDLE INTELLIGENCE'}={}){
    const p=normalise(map),bars=(candles||[]).slice(-70);if(!bars.length)throw new TypeError('Eye of Ra map: candles required');
    for(const b of bars)for(const k of ['t','o','h','l','c'])finite(b&&b[k],'candle '+k);
    const W=Math.max(390,width),H=Math.max(300,height),pad={l:12,r:124,t:49,b:28},L=pad.l,R=W-pad.r,T=pad.t,B=H-pad.b;
    const prices=bars.flatMap(b=>[b.h,b.l]).concat([p.entry,p.stop,...p.targets]);if(Number.isFinite(p.currentPrice))prices.push(p.currentPrice);
    let lo=Math.min(...prices),hi=Math.max(...prices),room=Math.max((hi-lo)*.09,Math.abs(p.entry-p.stop)*.35,1e-10);lo-=room;hi+=room;
    const y=v=>T+(hi-v)/(hi-lo)*(B-T),step=(R-L)/Math.max(1,bars.length+12),x=i=>L+(i+.5)*step,bodyW=Math.max(2,step*.62);
    let signalIndex=bars.findIndex(b=>Number.isFinite(p.signalAt)&&b.t>=+new Date(p.signalAt));if(signalIndex<0)signalIndex=Math.max(0,bars.length-1);const zx=x(signalIndex),zoneW=R-zx;
    const fmt=v=>Number(v).toFixed(decimals),label=(name,price,colour,dash)=>{const yy=y(price),safeY=Math.max(T+10,Math.min(B-3,yy));return `<g class="eor-level eor-${name.toLowerCase()}"><line x1="${zx}" x2="${R}" y1="${yy}" y2="${yy}" stroke="${colour}" stroke-width="${name==='ENTRY'?2:1.35}" ${dash?'stroke-dasharray="7 5"':''}/><rect x="${R+5}" y="${safeY-12}" width="${Math.max(73,Math.min(114,(name+' '+fmt(price)).length*6.6+12))}" height="21" rx="4" fill="#101925" stroke="${colour}"/><text x="${R+10}" y="${safeY+2}" fill="${colour}" font-size="10.5" font-weight="800">${esc(name)} ${esc(fmt(price))}</text></g>`;};
    const out=[];out.push(`<svg class="eyeofra-map" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(p.instrument||'')} ${esc(p.side)} locked risk reward map"><defs><linearGradient id="eorBg" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#101925"/><stop offset="1" stop-color="#070c13"/></linearGradient><filter id="eorGlow"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><rect width="${W}" height="${H}" fill="url(#eorBg)" rx="13"/>`);
    for(let q=0;q<6;q++){const yy=T+(B-T)*q/5;out.push(`<line x1="${L}" x2="${R}" y1="${yy}" y2="${yy}" stroke="#27364a" stroke-opacity=".46" stroke-width="1"/>`);}
    // Reward / risk are drawn from the exact decision candle to the right edge and never recalculated from price.
    const top=Math.min(y(p.entry),y(p.targets.at(-1))),bottom=Math.max(y(p.entry),y(p.targets.at(-1)));out.push(`<rect class="eor-reward" x="${zx}" y="${top}" width="${zoneW}" height="${bottom-top}" fill="#12b76a" fill-opacity=".20" stroke="#21e28d" stroke-opacity=".55"/>`);const rtop=Math.min(y(p.entry),y(p.stop)),rbottom=Math.max(y(p.entry),y(p.stop));out.push(`<rect class="eor-risk" x="${zx}" y="${rtop}" width="${zoneW}" height="${rbottom-rtop}" fill="#ef3b55" fill-opacity=".20" stroke="#ff526a" stroke-opacity=".62"/>`);
    bars.forEach((b,i)=>{const xx=x(i),up=b.c>=b.o,colour=up?'#2be882':'#f04d65',top=Math.min(y(b.o),y(b.c)),bh=Math.max(1,Math.abs(y(b.o)-y(b.c)));out.push(`<line x1="${xx}" x2="${xx}" y1="${y(b.h)}" y2="${y(b.l)}" stroke="${colour}" stroke-width="1.2"/><rect x="${xx-bodyW/2}" y="${top}" width="${bodyW}" height="${bh}" fill="${colour}" rx=".8"/>`);});
    out.push(`<line x1="${zx}" x2="${zx}" y1="${T}" y2="${B}" stroke="#e8bc4c" stroke-opacity=".85" stroke-dasharray="3 5"/><circle cx="${zx}" cy="${y(p.entry)}" r="4" fill="#ffd75e" filter="url(#eorGlow)"/>`);
    out.push(label('ENTRY',p.entry,'#ffd75e',false),label('STOP',p.stop,'#ff526a',false));p.targets.forEach((v,i)=>out.push(label('TP'+(i+1),v,'#2be882',true)));
    if(Number.isFinite(p.currentPrice)){const yy=y(p.currentPrice);out.push(`<line x1="${L}" x2="${R}" y1="${yy}" y2="${yy}" stroke="#94b8ff" stroke-width="1" stroke-dasharray="2 4"/><text x="${L+4}" y="${Math.max(T+12,yy-5)}" fill="#b9ceff" font-size="10" font-weight="700">LIVE ${esc(fmt(p.currentPrice))}</text>`);}
    const sideColour=p.side==='buy'?'#2be882':'#ff526a';out.push(`<text x="${L}" y="25" fill="#e7edf7" font-size="12" font-weight="800">${esc(title)}</text><text x="${L}" y="41" fill="${sideColour}" font-size="11" font-weight="800">${esc(p.instrument||'')} · ${esc(p.side.toUpperCase())} NOW · LOCKED PLAN</text><text x="${R}" y="25" text-anchor="end" fill="#9ab0c8" font-size="9">${esc(String(p.state||''))} · ${esc(String(p.tradeId||''))}</text><text x="${R}" y="41" text-anchor="end" fill="#70869e" font-size="8.5">🔒 ${esc(String(p.planSeal).slice(0,12))}</text></svg>`);
    return out.join('');
  }
  function mount(node,candles,map,options){if(!node)throw new TypeError('Eye of Ra map: mount node required');node.innerHTML=renderSvg(candles,map,options);return node.querySelector('svg');}
  return {normalise,renderSvg,mount};
});
