# v1.9.2: CRT Desk — pick ANY of Prime's markets (42), correct units / lot sizing / spread defaults per market.
# Input: prime/v191/crt/index.html (python3 v191/make_crt_live.py) → Output: prime/v192/crt/
import os, shutil
IN = '/home/user/prime/v191/crt'; OUT = '/home/user/prime/v192/crt'; os.makedirs(OUT, exist_ok=True)
for f in ['crt-cheat-sheet.pdf', 'crt-practice-journal.xlsx']: shutil.copy(os.path.join(IN, f), os.path.join(OUT, f))
s = open(os.path.join(IN, 'index.html'), encoding='utf-8').read()
def rep(a, b, n=1):
    global s; c = s.count(a); assert c == n, (a[:90], c); s = s.replace(a, b)

rep('.pc-caret{color:var(--muted);font-size:10px;margin-left:2px}', '.pc-caret{color:var(--muted);font-size:10px;margin-left:2px}\n.pair-chip .au{font-size:9px;white-space:nowrap;overflow:hidden}\n.wl-h{color:var(--muted2);font-size:8px;letter-spacing:.12em;padding:8px 8px 3px}')
rep("const SYMS=['XAUUSD','XAGUSD','EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD'];",
    "const CORE=['XAUUSD','XAGUSD','EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD']; let SYMS=CORE.slice();")
rep("let SYM=(()=>{try{const v=localStorage.getItem('crt-sym');return SYMS.includes(v)?v:'XAUUSD'}catch(e){return 'XAUUSD'}})();",
    "let SYM=(()=>{try{const v=localStorage.getItem('crt-sym');return /^[A-Z]{5,7}$/.test(v||'')?v:'XAUUSD'}catch(e){return 'XAUUSD'}})();")
# lot sizing: convert the stop distance (in the quote currency) to USD for every market
rep("function usdDist(d){const p=curPx(); return SYM.startsWith('USD')&&p>0?d/p:d}", r"""function usdPerQuote(sym){const q=LIVE.list[sym]; if(!q||q.cls!=='forex') return 1; const Q=sym.slice(3); if(Q==='USD') return 1;
  if(sym.startsWith('USD')){const p=curPx(); return p>0?1/p:null}
  const a=LIVE.list['USD'+Q], b=LIVE.list[Q+'USD']; if(a&&a.price>0) return 1/a.price; if(b&&b.price>0) return b.price; return null}
function usdDist(d){const k=usdPerQuote(SYM); return k?d*k:d}
const CCY={EUR:'€',GBP:'£',USD:'$',JPY:'¥',AUD:'A$',NZD:'N$',CAD:'C$',CHF:'Fr'};
function nameOf(s){const q=LIVE.list[s]; if(NAMES[s]) return NAMES[s]; const ic=s==='USOIL'||s==='UKOIL'?'Oil':s==='BTCUSD'?'₿':s==='ETHUSD'?'Ξ':(CCY[s.slice(0,3)]||s.slice(0,2)); return [ic,(q&&q.name)||s]}
function unitsFor(s){const q=LIVE.list[s]||{}; return s==='XAUUSD'?100:s==='XAGUSD'?5000:q.cls==='energy'?100:q.cls==='crypto'?1:100000}
function sprMaxFor(s){const q=LIVE.list[s]||{}, base=s==='XAUUSD'?0.35:s==='XAGUSD'?0.035:q.cls==='forex'&&CORE.includes(s)?(s.includes('JPY')?0.025:0.00025):null;
  if(base!==null) return base; if(q.cls==='crypto'&&q.price>0) return q.price*0.0005;   // crypto has no OANDA spread: allow 0.05% of price
  const pt=Math.pow(10,-(Number.isFinite(q.dp)?q.dp:dpGuess(s)));   // other markets: 1.5× the spread right now (min 3 points)
  return Math.max(3*pt,(q.spread||0)*1.5)}
function pickerFill(){const sel=$('pairSel'), have=[...sel.options].map(o=>o.value).join(); if(have===SYMS.join()) return;
  const grp=[['CRT core',s=>CORE.includes(s)],['Forex',s=>(LIVE.list[s]||{}).cls==='forex'&&!CORE.includes(s)],['Metals · Oil · Crypto',s=>!CORE.includes(s)&&(LIVE.list[s]||{}).cls!=='forex']];
  sel.innerHTML=grp.map(([g,f])=>{const l=SYMS.filter(f); return l.length?'<optgroup label="'+g+'">'+l.map(s=>'<option value="'+s+'">'+s+' · '+nameOf(s)[1]+'</option>').join('')+'</optgroup>':''}).join(''); sel.value=SYM}
const recent=()=>{try{return JSON.parse(localStorage.getItem('crt-recent')||'[]').filter(s=>typeof s==='string')}catch(e){return []}};""")
rep("function chipSync(){const nm=NAMES[SYM];", "function chipSync(){const nm=nameOf(SYM);")
rep("$('unitsLbl').textContent=SYM.startsWith('XA')?'Units / lot (oz)':'Units / lot'}",
    "const cl=(LIVE.list[SYM]||{}).cls; $('unitsLbl').textContent=SYM.startsWith('XA')?'Units / lot (oz)':cl==='energy'?'Units / lot (bbl)':cl==='crypto'?'Units / lot (coins)':'Units / lot'}")
# watchlist: your recent picks + the CRT core
rep("wl.innerHTML=SYMS.filter(s=>LIVE.list[s]).map(s=>{", "const wls=[...new Set([SYM,...recent(),...CORE])].filter(s=>LIVE.list[s]).slice(0,12); wl.innerHTML='<div class=\"wl-h\">TAP TO SWITCH · ▾ ON THE CHIP FOR ALL '+SYMS.length+'</div>'+wls.map(s=>{")
rep("LIVE.list={}; (j.list||[]).forEach(x=>LIVE.list[x.sym]=x);", "LIVE.list={}; (j.list||[]).forEach(x=>LIVE.list[x.sym]=x); if((j.list||[]).length) SYMS=j.list.map(x=>x.sym); if(!LIVE.list[SYM]) SYM='XAUUSD'; pickerFill();")
rep("  $('units').value=s==='XAUUSD'?100:s==='XAGUSD'?5000:100000;\n  $('spreadMax').value=(s==='XAUUSD'?0.35:s==='XAGUSD'?0.035:s.includes('JPY')?0.025:0.00025).toFixed(Math.max(2,DP));",
    "  $('units').value=unitsFor(s);\n  $('spreadMax').value=sprMaxFor(s).toFixed(Math.max(2,DP));\n  try{localStorage.setItem('crt-recent',JSON.stringify([s,...recent().filter(x=>x!==s)].slice(0,4)))}catch(e){}")
rep("(SYM.startsWith('XA')?' USD/oz':' price')", "(SYM.startsWith('XA')?' USD/oz':(LIVE.list[SYM]||{}).cls==='energy'?' USD/bbl':' price')")
# original design bug: the Short button had no 'short' class, so it never lit red when chosen
rep('<button data-side="short">↘ Short · TS</button>', '<button class="short" data-side="short">↘ Short · TS</button>')
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(s); print('crt v192 page ok', len(s))
