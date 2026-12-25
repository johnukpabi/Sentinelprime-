# v1.9.1: CRT Desk inside Prime goes LIVE — real OANDA prices, candles and auto CRT levels instead of the screenshot replay.
# Input: prime/v190/crt/index.html (python3 v190/make_crt_assets.py)  →  Output: prime/v191/crt/index.html (+ kit files copied)
import os, shutil
IN = '/home/user/prime/v190/crt'; OUT = '/home/user/prime/v191/crt'; os.makedirs(OUT, exist_ok=True)
for f in ['crt-cheat-sheet.pdf', 'crt-practice-journal.xlsx']: shutil.copy(os.path.join(IN, f), os.path.join(OUT, f))
s = open(os.path.join(IN, 'index.html'), encoding='utf-8').read()
def rep(a, b, n=1):
    global s; c = s.count(a); assert c == n, (a[:90], c); s = s.replace(a, b)

# ---------- CSS
rep("/* APP: phone fit", """/* LIVE (Prime) */
.pair-chip{position:relative;cursor:pointer}
#pairSel{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px}
.pc-caret{color:var(--muted);font-size:10px;margin-left:2px}
.watch-row{cursor:pointer}
.watch-row.on{background:#101c2a;box-shadow:inset 2px 0 0 var(--green)}
.pill.closed i{background:var(--red);box-shadow:0 0 8px var(--red)}
.auto-tag{display:inline-block;margin-left:6px;font-size:8px;letter-spacing:.12em;font-weight:800;padding:2px 6px;border-radius:99px;border:1px solid rgba(0,229,160,.4);color:var(--green);vertical-align:middle}
.auto-tag.man{border-color:var(--line2);color:var(--muted)}
/* APP: phone fit""")
rep("  .pair-chip small{display:none}\n", "  .pair-chip small{display:none}\n  .pc-caret{display:none}\n")

# ---------- HTML
rep("""    <div class="pair-chip">
      <div class="au">Au</div>
      <div><b>XAUUSD</b><small>Gold · Spot</small></div>""", """    <div class="pair-chip" title="Change market">
      <div class="au" id="pairAu">Au</div>
      <div><b id="pairSym">XAUUSD</b><span class="pc-caret">▾</span><small id="pairName">Gold · Spot</small></div>
      <select id="pairSel" aria-label="Market"><option>XAUUSD</option><option>XAGUSD</option><option>EURUSD</option><option>GBPUSD</option><option>USDJPY</option><option>AUDUSD</option><option>USDCAD</option><option>USDCHF</option><option>NZDUSD</option></select>""")
rep('<div class="tick"><label>Change</label><b class="down">-5.270 (-0.13%)</b></div>', '<div class="tick"><label>Today</label><b class="down" id="tickChg">-5.270 (-0.13%)</b></div>')
rep('<span class="pill live"><i></i> Rule Engine</span>', '<span class="pill live" id="livePill"><i></i> <span id="livePillT">Rule Engine</span></span>')
rep("""        <div class="watch-row"><b>XAUUSD</b><span class="down">4,055.06</span></div>
        <div class="watch-row"><b>XAGUSD</b><span class="up">31.42</span></div>
        <div class="watch-row"><b>GBPUSD</b><span>1.2718</span></div>
        <div class="watch-row"><b>EURUSD</b><span class="up">1.0842</span></div>""", """        <div id="watchList">
        <div class="watch-row"><b>XAUUSD</b><span class="down">4,055.06</span></div>
        <div class="watch-row"><b>XAGUSD</b><span class="up">31.42</span></div>
        <div class="watch-row"><b>GBPUSD</b><span>1.2718</span></div>
        <div class="watch-row"><b>EURUSD</b><span class="up">1.0842</span></div>
        </div>""")
rep('<div class="left-foot"><b>MANUAL-FIRST MODE</b><br/>No broker feed. The desk only checks the rules you enter. Screenshot values are reference only.</div>',
    '<div class="left-foot" id="leftFoot"><b>MANUAL-FIRST MODE</b><br/>No broker feed. The desk only checks the rules you enter. Screenshot values are reference only.</div>')
rep('<h2>XAUUSD · CRT Replay</h2><span class="sub">CRH → sweep → reclaim · static reference, not live data</span>',
    '<h2 id="chartTitle">XAUUSD · CRT Replay</h2><span class="sub" id="chartSub">CRH → sweep → reclaim · static reference, not live data</span>')
rep('<button data-tf="1H">1H</button><button data-tf="5m" class="active">5m</button><button data-tf="1m">1m</button>',
    '<button data-tf="4H">4H</button><button data-tf="1H">1H</button><button data-tf="15m">15m</button><button data-tf="5m" class="active">5m</button>')
rep('<span class="lg"><i style="background:#dce5df"></i>Price <b>4,055.060</b></span>', '<span class="lg"><i style="background:#dce5df"></i>Price <b id="lgPx">4,055.060</b></span>')
rep('<button class="btn btn-sm" id="loadReplay">↺ Screenshot values</button>', '<button class="btn btn-sm" id="loadReplay">⚡ Live levels</button>')
rep('<h3><span>A</span> Setup Builder <span class="acts">', '<h3><span>A</span> Setup Builder<i class="auto-tag" id="autoTag">AUTO</i> <span class="acts">')
rep('<label>Units / lot (oz)</label>', '<label id="unitsLbl">Units / lot (oz)</label>')
rep('<span>NO API · NO LIVE FEED</span>', '<span id="sbFeed">NO API · NO LIVE FEED</span>')
rep("This desk has no live feed and places no orders.", "Prices are live from Prime’s OANDA feed; the desk places no orders.", 2)

# ---------- JS: number format follows the market's decimals
rep("const fmt=(v,d=3)=>", "let DP=3;\nconst fmt=(v,d=DP)=>")
# chart uses live candles when Prime is reachable
rep("const d=sets[curTf]; const L=10,R=64,T=14,B=24,pw=W-L-R,ph=H-T-B;", "const L=10,R=64,T=14,B=24,pw=W-L-R,ph=H-T-B; const d=liveSet(pw)||sets[curTf]||sets['5m'];")
rep("ctx.fillText(t.toFixed(0),L+pw+8,yy+3);", "ctx.fillText(d.live?fmtTick(t,d):t.toFixed(0),L+pw+8,yy+3);")
rep("[stop,'#ff4d5e','SL'],[4055.060,'#dce5df','']];", "[stop,'#ff4d5e','SL'],[d.live?curPx():4055.060,'#dce5df','']];")
rep("const step=pw/(d.candles.length+1), cw=Math.max(7,Math.min(16,step*.5));", "const step=pw/(d.candles.length+1), cw=Math.max(d.live?2:7,Math.min(16,step*.6));")
rep("if(i===d.sweep){ctx.fillStyle='#f5b544'; ctx.beginPath();ctx.arc(x,y(l),4,0,7);ctx.fill();\n      ctx.fillStyle='#f5b544'; ctx.font='bold 8px Inter,sans-serif'; ctx.fillText('SWEEP',x+8,Math.min(T+ph-4,y(l)+16));}",
    "if(i===d.sweep){const sy=d.sweepHigh?y(h):y(l); ctx.fillStyle='#f5b544'; ctx.beginPath();ctx.arc(x,sy,4,0,7);ctx.fill();\n      ctx.fillStyle='#f5b544'; ctx.font='bold 8px Inter,sans-serif'; ctx.textAlign=x>L+pw-50?'right':'left'; ctx.fillText('SWEEP',x+(x>L+pw-50?-8:8),d.sweepHigh?Math.max(T+10,sy-8):Math.min(T+ph-4,sy+16)); ctx.textAlign='left';}")
rep("ctx.fillText('ILLUSTRATIVE '+curTf+' REPLAY · NOT LIVE',L,10);", "ctx.fillText(d.live?('LIVE · OANDA · '+SYM+' · '+curTf+(d.closed?' · MARKET CLOSED':'')):('ILLUSTRATIVE '+curTf+' REPLAY · NOT LIVE'),L,10);")
# sizing: USD-base pairs (USDJPY, USDCAD, USDCHF) — loss in USD = distance × units ÷ price
rep("const lots=Math.floor(budget/(e.riskDist*units)*100)/100;", "const lots=Math.floor(budget/(usdDist(e.riskDist)*units)*100)/100;")
rep("'Stop distance '+fmt(e.riskDist)+' USD/oz · '", "'Stop distance '+fmt(e.riskDist)+(SYM.startsWith('XA')?' USD/oz':' price')+' · '")

# ---------- JS: live module (inside the same closure as update/drawChart)
LIVE_JS = r"""
/* ---------- LIVE (inside Sentinel FX Prime): OANDA prices + candles + auto CRT levels. The gates stay manual. ---------- */
const SYMS=['XAUUSD','XAGUSD','EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD'];
const NAMES={XAUUSD:['Au','Gold · Spot'],XAGUSD:['Ag','Silver · Spot'],EURUSD:['€','Euro / US Dollar'],GBPUSD:['£','Pound / US Dollar'],USDJPY:['¥','US Dollar / Yen'],AUDUSD:['A$','Aussie / US Dollar'],USDCAD:['C$','US Dollar / Canadian'],USDCHF:['Fr','US Dollar / Swiss Franc'],NZDUSD:['N$','Kiwi / US Dollar']};
const TFMS={'4H':144e5,'1H':36e5,'15m':9e5,'5m':3e5}, API_TF={'4H':'4h','1H':'1h','15m':'15m','5m':'5m'};
const LIVE={on:false,list:{},c:{},auto:true,sweepT:null,sweepD:0,key:'',sprUser:false,closed:false};
let SYM=(()=>{try{const v=localStorage.getItem('crt-sym');return SYMS.includes(v)?v:'XAUUSD'}catch(e){return 'XAUUSD'}})();
const jget=async u=>{const r=await fetch(u,{cache:'no-store',credentials:'same-origin'}); if(!r.ok) throw new Error('HTTP '+r.status); return r.json()};
const dpGuess=s=>s==='XAUUSD'?2:s==='XAGUSD'?4:s.includes('JPY')?3:5;
function curPx(){const p=LIVE.list[SYM]; if(p&&Number.isFinite(p.price))return p.price; const c=LIVE.c[curTf]; return c&&c.bars.length?c.bars[c.bars.length-1].c:null}
function usdDist(d){const p=curPx(); return SYM.startsWith('USD')&&p>0?d/p:d}
function fmtTick(t,d){const span=d.max-d.min; const k=span<0.01?5:span<0.1?4:span<1?3:span<10?2:span<100?1:0; return t.toFixed(Math.min(DP,k))}
const tWAT=(t,withDay)=>{try{return new Intl.DateTimeFormat('en-GB',Object.assign({timeZone:'Africa/Lagos',hour:'2-digit',minute:'2-digit',hour12:false},withDay?{day:'2-digit',month:'short'}:{})).format(new Date(t))}catch(e){return ''}};
function niceStep(raw){const p=Math.pow(10,Math.floor(Math.log10(raw))); const f=raw/p; return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*p}
function liveSet(pw){
  const c=LIVE.c[curTf]; if(!LIVE.on||!c||!c.bars.length) return null;
  const n=Math.max(24,Math.min(90,Math.floor((pw||600)/9))), bars=c.bars.slice(-n);
  let lo=Math.min(...bars.map(b=>b.l)), hi=Math.max(...bars.map(b=>b.h));
  const span0=hi-lo||Math.abs(hi)*0.001||1;
  [num('crh'),num('crl'),num('stopPrice'),num('entryPrice')].forEach(v=>{ if(v!==null&&v>lo-span0*1.5&&v<hi+span0*1.5){lo=Math.min(lo,v);hi=Math.max(hi,v)} });
  const pad=(hi-lo)*0.06||span0*0.06; lo-=pad; hi+=pad;
  const st=niceStep((hi-lo)/7), ticks=[]; for(let t=Math.ceil(lo/st)*st;t<=hi;t+=st) ticks.push(+t.toFixed(10)); ticks.reverse();
  const withDay=curTf==='4H', labels=[0,.25,.5,.75,1].map(f=>tWAT(bars[Math.min(bars.length-1,Math.round(f*(bars.length-1)))].t,withDay));
  let sweep=-1; if(LIVE.sweepT){const am=TFMS[$('anchorTf').value]||36e5; let best=null; bars.forEach((b,i)=>{ if(b.t>=LIVE.sweepT&&b.t<LIVE.sweepT+am){ if(best===null||(LIVE.sweepD===1?b.l<bars[best].l:b.h>bars[best].h)) best=i; } }); if(best!==null) sweep=best;}
  return {live:true,min:lo,max:hi,ticks,labels,candles:bars.map(b=>[b.o,b.h,b.l,b.c]),sweep,sweepHigh:LIVE.sweepD===-1,closed:LIVE.closed};
}
function setVal(id,v){ if(v===null||!Number.isFinite(v)) return; $(id).value=v.toFixed(DP); }
function stepFor(){const st=(1/Math.pow(10,DP)).toFixed(DP); ['crh','crl','entryPrice','stopPrice'].forEach(id=>$(id).step=st); $('spread').step=st; $('spreadMax').step=st}
function chipSync(){const nm=NAMES[SYM]; $('pairAu').textContent=nm[0]; $('pairSym').textContent=SYM; $('pairName').textContent=nm[1]+(LIVE.on?' · Live':''); $('pairSel').value=SYM; $('chartTitle').textContent=SYM+' · CRT '+(LIVE.on?'Live':'Replay'); $('unitsLbl').textContent=SYM.startsWith('XA')?'Units / lot (oz)':'Units / lot'}
function autoTag(){const t=$('autoTag'); t.textContent=LIVE.auto?'AUTO':'MANUAL'; t.className='auto-tag'+(LIVE.auto?'':' man'); t.title=LIVE.auto?'Levels follow the live chart. Edit a level to take over.':'You edited the levels. Tap ⚡ Live levels to follow the chart again.'}
function renderPrices(){
  const p=LIVE.list[SYM]; if(!p) return;
  DP=Number.isFinite(p.dp)?p.dp:dpGuess(SYM);
  $('tickPrice').textContent=fmt(p.price); $('lgPx').textContent=fmt(p.price);
  const ch=$('tickChg'); if(p.chg!==null&&p.chgAbs!==null){ch.textContent=(p.chgAbs>=0?'+':'')+fmt(p.chgAbs)+' ('+(p.chg>=0?'+':'')+p.chg.toFixed(2)+'%)'; ch.className=p.chg>=0?'up':'down'; $('tickPrice').className=p.chg>=0?'up':'down'} else {ch.textContent='—'; ch.className=''}
  if(p.spread!==null){$('tickSpread').textContent=p.spread.toFixed(DP>=4?DP:2); if(!LIVE.sprUser) $('spread').value=p.spread.toFixed(Math.max(2,DP));}
  LIVE.closed=!p.live; $('livePill').className='pill '+(p.live?'live':'closed'); $('livePillT').textContent=p.live?'Live · OANDA':'Market closed';
  const wl=$('watchList'); wl.innerHTML=SYMS.filter(s=>LIVE.list[s]).map(s=>{const q=LIVE.list[s], d=Number.isFinite(q.dp)?q.dp:dpGuess(s); return '<div class="watch-row'+(s===SYM?' on':'')+'" data-sym="'+s+'"><b>'+s+'</b><span class="'+(q.chg>0?'up':q.chg<0?'down':'')+'">'+(Number.isFinite(q.price)?q.price.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}):'—')+'</span></div>'}).join('');
}
async function loadPrices(){
  try{const j=await jget('/api/crt'); LIVE.list={}; (j.list||[]).forEach(x=>LIVE.list[x.sym]=x); if(!LIVE.on){LIVE.on=true; liveTexts();} renderPrices(); chipSync(); }catch(e){ if(!LIVE.on) return; }
}
async function loadCandles(tf){
  try{const j=await jget('/api/market?sym='+SYM+'&tf='+API_TF[tf]); if(j.pending||!Array.isArray(j.candles)) return false; if(j.a&&Number.isFinite(j.a.dp)) DP=j.a.dp;
    LIVE.c[tf]={at:Date.now(),sym:SYM,bars:j.candles.map(c=>({t:c[0],o:c[1],h:c[2],l:c[3],c:c[4]}))}; return true;}catch(e){return false}
}
function liveTexts(){
  $('leftFoot').innerHTML='<b>LIVE MODE · SENTINEL FX PRIME</b><br/>Prices and candles come from Prime\'s OANDA feed. CRH / CRL, the sweep and the stop fill in from the last closed '+$('anchorTf').value+' candles. You still verify every gate. The desk places no orders.';
  $('sbFeed').textContent='LIVE OANDA FEED'; chipSync();
}
/* find the newest CRT: candle 1 = range, candle 2 wicks beyond its low/high and CLOSES back inside, and price has not closed beyond the sweep since */
async function autoLevels(force){
  if(!LIVE.on) return;
  const atf=$('anchorTf').value, ms=TFMS[atf];
  if(!LIVE.c[atf]||LIVE.c[atf].sym!==SYM||Date.now()-LIVE.c[atf].at>45e3){ if(!await loadCandles(atf)) return; }
  if(!force&&!LIVE.auto) return;
  const B=LIVE.c[atf].bars.filter(b=>b.t+ms<=Date.now()); if(B.length<3) return;
  let f=null;
  for(let k=B.length-1;k>=Math.max(1,B.length-8)&&!f;k--){const c1=B[k-1],c2=B[k];
    let d=0; if(c2.l<c1.l&&c2.c>c1.l&&c2.c<c1.h&&c2.h<=c1.h) d=1; else if(c2.h>c1.h&&c2.c<c1.h&&c2.c>c1.l&&c2.l>=c1.l) d=-1;
    if(!d) continue; const key=d===1?c2.l:c2.h; if(B.slice(k+1).some(b=>d===1?b.c<key:b.c>key)) continue;
    if(B.slice(k+1).some(b=>d===1?b.h>=c1.h:b.l<=c1.l)) continue;   // already ran to the opposite side (TP2 gone)
    f={c1,c2,d,key,ago:B.length-1-k};}
  const sideBtn=s=>{const b=document.querySelector('[data-side="'+s+'"]'); if(b&&!b.classList.contains('active')) b.click();};
  if(f){
    const sig=SYM+atf+f.c2.t; if(sig!==LIVE.key){ if(LIVE.key) ['keyAtEdge','displacement','mss','ltfConfirmed'].forEach(id=>$(id).checked=false); if(LIVE.key) toast('New '+atf+' CRT on '+SYM+' — re-check the gates.'); LIVE.key=sig; }
    setVal('crh',f.c1.h); setVal('crl',f.c1.l); setVal('stopPrice',f.key); setVal('entryPrice',f.d===1?f.c1.l:f.c1.h);
    $('sweepState').value=f.d===1?'low':'high'; sideBtn(f.d===1?'long':'short'); if(!$('entryModel').value) $('entryModel').value='M#1';
    LIVE.sweepT=f.c2.t; LIVE.sweepD=f.d;
    $('chartSub').textContent=atf+' CRT · range '+tWAT(f.c1.t,atf==='4H')+' WAT · '+(f.d===1?'CRL':'CRH')+' swept '+tWAT(f.c2.t,atf==='4H')+' WAT'+(f.ago?' ('+f.ago+' candle'+(f.ago>1?'s':'')+' ago)':'')+' · entry = reclaimed edge, refine M#1 on '+(atf==='4H'?'15m':'5m');
  } else {
    const c=B[B.length-1]; if(LIVE.key!==SYM+atf+'none'+c.t){LIVE.key=SYM+atf+'none'+c.t;}
    setVal('crh',c.h); setVal('crl',c.l); $('sweepState').value='none'; $('stopPrice').value=''; $('entryPrice').value='';
    LIVE.sweepT=null; LIVE.sweepD=0;
    $('chartSub').textContent='No valid '+atf+' sweep in the last 8 candles · watching the last closed '+atf+' candle ('+tWAT(c.t,atf==='4H')+' WAT) as the range';
  }
  update();
}
async function setSym(s){
  SYM=s; try{localStorage.setItem('crt-sym',s)}catch(e){}
  DP=LIVE.list[s]&&Number.isFinite(LIVE.list[s].dp)?LIVE.list[s].dp:dpGuess(s); stepFor();
  $('units').value=s==='XAUUSD'?100:s==='XAGUSD'?5000:100000;
  $('spreadMax').value=(s==='XAUUSD'?0.35:s==='XAGUSD'?0.035:s.includes('JPY')?0.025:0.00025).toFixed(Math.max(2,DP));
  LIVE.c={}; LIVE.auto=true; LIVE.key=''; LIVE.sprUser=false; autoTag(); chipSync(); renderPrices();
  await loadCandles(curTf); await autoLevels(true); drawChart();
}
const visible=()=>!document.hidden&&(!window.frameElement||window.frameElement.offsetParent!==null);
['crh','crl','entryPrice','stopPrice','sweepState'].forEach(id=>$(id).addEventListener('input',e=>{ if(e.isTrusted&&LIVE.auto){LIVE.auto=false; autoTag();} }));
$('spread').addEventListener('input',e=>{ if(e.isTrusted) LIVE.sprUser=true; });
$('clearBtn').addEventListener('click',()=>{LIVE.auto=false; LIVE.sweepT=null; autoTag(); drawChart()});
$('pairSel').addEventListener('change',()=>setSym($('pairSel').value));
$('watchList').addEventListener('click',e=>{const r=e.target.closest('[data-sym]'); if(r&&r.dataset.sym!==SYM) setSym(r.dataset.sym)});
$('anchorTf').addEventListener('change',()=>{ if(LIVE.on){LIVE.auto=true; autoTag(); liveTexts(); autoLevels(true).then(drawChart);} });
document.querySelectorAll('[data-tf]').forEach(b=>b.addEventListener('click',()=>{ if(LIVE.on) loadCandles(curTf).then(drawChart); }));
(async()=>{
  await loadPrices(); if(!LIVE.on) return;          // opened outside Prime → keep the replay
  await setSym(SYM);
  let n=0; setInterval(async()=>{ if(!visible()) return; n++;
    await loadPrices();
    if(n%4===0){ await loadCandles(curTf); drawChart(); }
    if(n%12===0&&LIVE.auto){ await autoLevels(false); drawChart(); }
  },5000);
  document.addEventListener('visibilitychange',()=>{ if(visible()){ loadPrices(); loadCandles(curTf).then(drawChart); } });
})();
"""
rep("update(); renderJ();\n})();", LIVE_JS + "update(); renderJ(); autoTag();\n})();")
# the old "Screenshot values" button now re-follows the live chart (falls back to the screenshot values outside Prime)
rep("$('loadReplay').addEventListener('click',()=>{", "$('loadReplay').addEventListener('click',()=>{ if(LIVE.on){LIVE.auto=true; autoTag(); autoLevels(true).then(()=>{drawChart(); toast('Levels follow the live '+$('anchorTf').value+' chart. Gates stay manual.')}); return; }")
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(s); print('crt live page ok', len(s))
