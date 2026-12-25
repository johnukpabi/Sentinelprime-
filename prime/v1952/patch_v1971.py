# v1.9.71: 💧 Liquidity on the app's own 32 markets (OANDA + OKX), sweep-only (no forced 21:00 pick) + 🏦 WALL STREET owner-test desk (ws/).
# Apply on a clean v1.9.70 unpack, after extracting v1952/v1971_src.tgz into app/src (ws/ + liq/).
R='/home/user/prime/app/src/'
def rep(p,a,b,n=1):
    s=open(R+p).read(); c=s.count(a); assert c==n,(p,a[:70],c); s=s.replace(a,b); open(R+p,'w').write(s)
# members: owner-only grant
rep('lib/members.js',"  { k: 'liq', label: '💧 LIQUIDITY (one a day)', open: false },","  { k: 'liq', label: '💧 LIQUIDITY (one a day)', open: false },\n  { k: 'ws', label: '🏦 WALL STREET (owner test)', open: false },   // v1.9.71 owner-only grant")
# server: gate, engine, route, build
rep('server.js',"  if (p === '/api/liq' && !MB.has(m, 'liq')) {","  if (p === '/api/ws' && !MB.has(m, 'ws')) { send(res, 403, { error: '🔒 WALL STREET is locked by the owner', locked: 'ws' }); return true; }   // v1.9.71\n  if (p === '/api/liq' && !MB.has(m, 'liq')) {")
rep('server.js',"LIQ = require('./liq/desk')({ dataDir: DATA, onSignal: liqSignal,","LIQ = require('./liq/desk')({ dataDir: DATA, markets: MARKETS, onSignal: liqSignal,")
rep('server.js',"const SP_PAGE = () =>","""function wsSignal(k, s, R) {   /* v1.9.71 🏦 WALL STREET → owner + members the owner unlocked (owner test, never auto-traded) */
  try { const side = s.side > 0 ? '🟢 BUY' : '🔴 SELL', dp = s.dp, rn = (R && R.name) || s.rule; let title, body;
    if (k === 'open') { title = `🏦 WALL STREET · ${side} ${s.sym}`; body = `${rn} · ${s.why} · Entry ${SP_F(s.entry, dp)} · SL ${SP_F(s.sl, dp)}` + (s.tp != null ? ` · TP ${SP_F(s.tp, dp)}` : ' · exit by rule') + ' · owner test'; }
    else { title = `${s.r > 0 ? '✅' : '❌'} WALL STREET · ${s.sym} closed ${s.r >= 0 ? '+' : ''}${(+s.r || 0).toFixed(2)}R`; body = `${rn} · ${s.why2 || ''} · exit ${SP_F(s.exit, dp)}`; }
    const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['ws', 'alerts'])])];
    Push.sendTo({ ws: true, go: 'ws', tag: 'ws', p: k === 'open' ? 4 : 3, id: 'ws-' + s.id + '-' + k, sym: s.sym, title, body }, eps, owner.topic).catch(() => {});
  } catch (e) { console.error('[WS signal]', e.message); } }
let WSD = null; try { WSD = require('./ws/desk')({ dataDir: DATA, data: require('./ws/data')(MARKETS), fx: MARKETS.filter(m => m.cls === 'forex').map(m => m.sym), onSignal: wsSignal, log: m => console.log(m) }); if (process.env.WS_OFF !== '1') WSD.start(); } catch (e) { console.error('[WS] not started', e.message); }
const SP_PAGE = () =>""")
rep('server.js',"    if (url.pathname === '/api/liq') return","    if (url.pathname === '/api/ws') return req.who === 'owner' || req.who === 'member' ? (WSD ? send(res, 200, { ...WSD.payload(req.who === 'owner'), owner: req.who === 'owner' }) : send(res, 503, { error: 'The Wall Street desk is not running' })) : send(res, 403, { error: '🔑 Log in to see WALL STREET', locked: 'code' });   // v1.9.71\n    if (url.pathname === '/api/liq') return")
rep('server.js',"const PRIME_BUILD = '1.9.70';","const PRIME_BUILD = '1.9.71';")
# app.js
rep('public/app.js',"&& (k !== 'liq' || m.feats.includes('liq'))) }","&& (k !== 'liq' || m.feats.includes('liq')) && (k !== 'ws' || m.feats.includes('ws'))) }")
rep('public/app.js',"|| tab === 'nine' || tab === 'liq' ? '' : (NAVMAP[tab] || 'home')","|| tab === 'nine' || tab === 'liq' || tab === 'ws' ? '' : (NAVMAP[tab] || 'home')")
rep('public/app.js',"['liq', '💧 LIQUIDITY · One a day'],","['liq', '💧 LIQUIDITY · One a day'], ['ws', '🏦 WALL STREET · Owner test'],")
rep('public/app.js',"const MINE = '1.9.70';","const MINE = '1.9.71';")
rep('public/app.js',"The engine checks all 17 markets at every hourly close. If there is no clean sweep by <b>21:00 WAT</b>, it picks the strongest trend market with a liquidity target, so there is still one signal today.","The engine checks the app\\u2019s ' + (L.markets || 32) + ' markets (forex, gold, silver, oil, BTC, ETH) at every hourly close. <b>No forced trade:</b> if there is no clean sweep today, there is no signal today.")
rep('public/app.js',"The first clean sweep of the day (WAT). If none by 21:00 WAT, the strongest trend market with a liquidity target.","The first clean sweep of the day (WAT). No sweep = no signal (a forced daily pick lost money in the test).")
rep('public/app.js',"1-year test (owner only · real OKX history, fees paid)","1-year test (owner only · OANDA + OKX history, costs paid)")
rep('public/app.js',"' + (L.ok || 0) + '/' + (L.markets || 17) + ' markets read'","' + (L.ok || 0) + '/' + (L.markets || 32) + ' markets read'")
rep('public/sw.js',"      else if (s && s.liq) {","      else if (s && s.ws) { title = s.title || '🏦 WALL STREET'; body = s.body || ''; tag = s.id || 'ws'; url = '/?tab=ws'; }   // v1.9.71\n      else if (s && s.liq) {")
s=open(R+'public/app.js').read(); s=s.rstrip('\n')+'\n'+open('/home/user/prime/v1952/ws_ui.js').read(); open(R+'public/app.js','w').write(s)
print('v1.9.71 patched')
