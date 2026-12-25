# v1.9.64 — ACTIVE 51 step 4: "After your broker's costs" line on every record + costs-paid total (R) where the server knows it.
import sys
B='app/src/'
def rep(f,a,b,n=1):
    s=open(B+f,encoding='utf-8').read(); c=s.count(a)
    if c!=n: sys.exit(f'{f}: expected {n} got {c} for: {a[:90]}')
    open(B+f,'w',encoding='utf-8').write(s.replace(a,b))
# forming-log: summary() adds cost (R) of closed trades
rep('lib/forming-log.js',"return { n: done.length, wins: w.length, losses: done.length - w.length, win: done.length ? +(100 * w.length / done.length).toFixed(1) : null, total: +tot.toFixed(2), dd: +dd.toFixed(2) };",
"return { n: done.length, wins: w.length, losses: done.length - w.length, win: done.length ? +(100 * w.length / done.length).toFixed(1) : null, total: +tot.toFixed(2), dd: +dd.toFixed(2), cost: +done.reduce((a, t) => a + (t.cost > 0 && t.risk > 0 ? t.cost / t.risk : 0), 0).toFixed(2) };   /* v1.9.64 costs paid (R) */")
# edge-stack: cost per record (Plus costR, Daily costPx / stop distance)
rep('lib/edge-stack.js',"function rec(list) { const c = list.filter(t => t.st !== 'open' && t.r != null); return { n: c.length, w: c.filter(t => t.r > 0).length, be: c.filter(t => t.r === 0).length, r: +c.reduce((s, t) => s + t.r, 0).toFixed(2), open: list.filter(t => t.st === 'open').length }; }",
"function rec(list) { const c = list.filter(t => t.st !== 'open' && t.r != null); return { n: c.length, w: c.filter(t => t.r > 0).length, be: c.filter(t => t.r === 0).length, r: +c.reduce((s, t) => s + t.r, 0).toFixed(2), open: list.filter(t => t.st === 'open').length,\n    cost: +c.reduce((s, t) => s + (t.c != null ? +t.c || 0 : t.costPx > 0 && t.entry != null && t.sl != null && t.entry !== t.sl ? t.costPx / Math.abs(t.entry - t.sl) : 0), 0).toFixed(2) }; }   /* v1.9.64 costs paid (R) */")
rep('lib/edge-stack.js',".map(x => ({ st: x.status === 'OPEN' ? 'open' : 'x', r: x.r }))),",".map(x => ({ st: x.status === 'OPEN' ? 'open' : 'x', r: x.r, c: x.costR || 0 }))),")
rep('lib/edge-stack.js',"all: { n: pr.n + dr.n, w: pr.w + dr.w, r: +(pr.r + dr.r).toFixed(2), open: pr.open + dr.open }","all: { n: pr.n + dr.n, w: pr.w + dr.w, r: +(pr.r + dr.r).toFixed(2), open: pr.open + dr.open, cost: +((pr.cost || 0) + (dr.cost || 0)).toFixed(2) }")
# super: plan keeps its cost in R; rec sums it
rep('lib/super.js',"Object.assign(p, { st: R > 0 ? 'won' : 'lost', end: now, exit: px, R: +R.toFixed(3), why });","Object.assign(p, { st: R > 0 ? 'won' : 'lost', end: now, exit: px, R: +R.toFixed(3), why, costR: +((s.cost || 0) / risk).toFixed(3) });")
rep('lib/super.js',"return { n: d.length, wins: w, win: d.length ? +(100 * w / d.length).toFixed(1) : null, R: +R.toFixed(2), open: L.filter(x => !x.end).length }; };",
"return { n: d.length, wins: w, win: d.length ? +(100 * w / d.length).toFixed(1) : null, R: +R.toFixed(2), open: L.filter(x => !x.end).length,\n    cost: +d.reduce((a, x) => a + (x.costR != null ? +x.costR || 0 : (x.plans || []).reduce((b, p) => b + (+p.costR || 0), 0)), 0).toFixed(2) }; };   /* v1.9.64 */")
# app.js: one shared line
rep('public/app.js',"${open.length} open now. Losses are counted, never hidden.</div></div>","${open.length} open now. Losses are counted, never hidden.</div>${window.costLn ? costLn((L.all.cost || 0) + ((EF && EF.rec && EF.rec.cost) || 0)) : ''}</div>")
rep('public/app.js',"<div class=\"fsS\">Record of this rule since ${hm(FS.since)} WAT (every trade counted, losses never hidden)</div>","<div class=\"fsS\">Record of this rule since ${hm(FS.since)} WAT (every trade counted, losses never hidden)</div>${window.costLn ? costLn(FS.rec && FS.rec.cost) : ''}")
rep('public/app.js',"' WAT · every trade counted, losses never hidden</div>' +","' WAT · every trade counted, losses never hidden</div>' + (window.costLn ? costLn(F && F.rec && F.rec.cost) : '') +")
rep('public/app.js',"losses counted, never hidden · judge a lane after about 20 closed trades.</div></div>`; }","losses counted, never hidden · judge a lane after about 20 closed trades.</div>${window.costLn ? costLn(null) : ''}</div>`; }")
rep('public/app.js',"el.innerHTML = hero + '<h3>🔴 LIVE SUPER SIGNALS</h3>'","el.innerHTML = hero + (window.costLn ? costLn(r.cost) : '') + '<h3>🔴 LIVE SUPER SIGNALS</h3>'")
s=open(B+'public/app.js',encoding='utf-8').read()
s+="\n/* v1.9.64 After-your-broker-costs line (ACTIVE 51 step 4) */\nwindow.costLn = function (c) { c = +c; return '<div class=\"costln\" style=\"font-size:11.5px;line-height:1.5;color:#b8c0cc;margin:8px 0 2px;padding:7px 9px;border:1px dashed #3a3320;border-radius:9px;background:#0d0b06\">💸 <b style=\"color:#d4af37\">After costs:</b> every result here already pays the live OANDA spread (plus a little for slippage)' + (c > 0 ? ' · costs paid so far: <b style=\"color:#ff9a9a\">−' + c.toFixed(2) + 'R</b>' : '') + '. If your broker’s spread is wider than OANDA’s, your result will be lower — check your spread before you copy a trade.</div>'; };\n"
open(B+'public/app.js','w',encoding='utf-8').write(s)
print('patched OK')
