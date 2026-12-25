# v1.9.69 💧 LIQUIDITY — server wiring (apply on a clean v1.9.68 unpack + liq/ folder present)
import re
R='/home/user/prime/app/src/'
def rep(p,a,b,n=1):
    s=open(R+p).read(); c=s.count(a); assert c==n,(p,a[:60],c); s=s.replace(a,b); open(R+p,'w').write(s)
rep('lib/members.js',"  { k: 'nine', label: '🛡 NINE AGENTS (signals)', open: false },",
    "  { k: 'nine', label: '🛡 NINE AGENTS (signals)', open: false },\n  { k: 'liq', label: '💧 LIQUIDITY (one a day)', open: false },   // v1.9.69 owner-only grant")
rep('server.js',"  if (p === '/api/nine' && !MB.has(m, 'nine')) {",
    "  if (p === '/api/liq' && !MB.has(m, 'liq')) { send(res, 403, { error: '🔒 LIQUIDITY is locked by the owner', locked: 'liq' }); return true; }   // v1.9.69\n  if (p === '/api/nine' && !MB.has(m, 'nine')) {")
rep('server.js',"const SP_PAGE = () =>",
"""function liqSignal(k, s) {   /* v1.9.69 💧 LIQUIDITY → Prime alerts (owner + members the owner unlocked) */
  try { const side = s.side > 0 ? '🟢 BUY' : '🔴 SELL', dp = s.dp, nm = s.name ? s.sym + ' · ' + s.name : s.sym; let title, body;
    if (k === 'open') { title = `💧 LIQUIDITY · ${side} ${nm}`; body = `${s.why} · Entry ${SP_F(s.entry, dp)} · SL ${SP_F(s.sl, dp)} · TP ${SP_F(s.tp, dp)} (${(+s.rr).toFixed(1)}R, liquidity pool) · signal of the day`; }
    else { title = `${s.r > 0 ? '✅' : '❌'} LIQUIDITY · ${nm} closed ${s.r >= 0 ? '+' : ''}${(+s.r || 0).toFixed(2)}R`; body = `${s.why2 || ''} · exit ${SP_F(s.exit, dp)}`; }
    const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['liq', 'alerts'])])];
    Push.sendTo({ liq: true, go: 'liq', tag: 'liq', p: k === 'open' ? 5 : 4, id: 'liq-' + s.id + '-' + k, sym: s.sym, title, body }, eps, owner.topic).catch(() => {});
  } catch (e) { console.error('[LIQ signal]', e.message); } }
let LIQ = null; try { LIQ = require('./liq/desk')({ dataDir: DATA, onSignal: liqSignal, log: m => console.log(m) }); if (process.env.LIQ_OFF !== '1') LIQ.start(); } catch (e) { console.error('[LIQ] not started', e.message); }
const SP_PAGE = () =>""")
rep('server.js',"    if (url.pathname === '/api/nine') return",
    "    if (url.pathname === '/api/liq') return req.who === 'owner' || req.who === 'member' ? (LIQ ? send(res, 200, { ...LIQ.payload(req.who === 'owner'), owner: req.who === 'owner' }) : send(res, 503, { error: 'The Liquidity engine is not running' })) : send(res, 403, { error: '🔑 Log in to see LIQUIDITY', locked: 'code' });   // v1.9.69\n    if (url.pathname === '/api/nine') return")
print('server patched')
