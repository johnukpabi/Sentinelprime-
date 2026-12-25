# v1.9.53b LIGHT MODE (alwaysdata suspended the free account for CPU, Nov 17) + 🧲 Wyckoff early warnings wiring.
import shutil
B='/home/user/prime/app/src/'
def rep(f,a,b,n=1):
    p=B+f; s=open(p).read(); c=s.count(a); assert c==n,(f,a[:70],c); s=s.replace(a,b); open(p,'w').write(s)
assert 'v1.9.53b' not in open(B+'lib/feeds.js').read()
assert 'v1.9.53a' in open(B+'public/app.js').read()
# 1) keep-alive: no new TLS handshake for every request
rep('lib/feeds.js',"'User-Agent': 'Mozilla/5.0 (Linux; Android 14) SentinelFX', Connection: 'close', ...extraHeaders","'User-Agent': 'Mozilla/5.0 (Linux; Android 14) SentinelFX', ...extraHeaders   /* v1.9.53b keep-alive (was Connection: close = a new TLS handshake every request) */")
# 2) OANDA live prices: ONE pricing request for all markets instead of one candle request per market every 5 s
rep('lib/feeds.js',"""  await Promise.all(list.map(async a => {
    try {
      const bars = await oandaCandles(a.id, 'M1', 2)""","""  try {   /* v1.9.53b light mode: one /pricing call for every OANDA market */
    const token = String(process.env.OANDA_API_TOKEN || '').trim(), H = { Authorization: `Bearer ${token}`, Accept: 'application/json' };
    if (!oaAcct) { const j = JSON.parse(await fetchText(`${oandaBase()}/v3/accounts`, 15000, H)); oaAcct = j.accounts && j.accounts[0] && j.accounts[0].id; }
    if (oaAcct && list.length) {
      const j = JSON.parse(await fetchText(`${oandaBase()}/v3/accounts/${oaAcct}/pricing?instruments=${list.map(a => encodeURIComponent(a.id)).join(',')}`, 15000, H)), by = {};
      for (const p of j.prices || []) { const b = +(p.bids && p.bids[0] && p.bids[0].price), k = +(p.asks && p.asks[0] && p.asks[0].price); if (b > 0 && k > 0) by[p.instrument] = { px: (b + k) / 2, t: Date.parse(p.time) || Date.now() }; }
      let n = 0; for (const a of list) { const q = by[a.id]; if (!q) continue; live[a.sym] = { price: q.px, t: q.t, at: Date.now(), src: 'OANDA', ref: null }; n++; }
      if (n >= Math.max(1, list.length * 0.8)) { liveStatus.oanda = { at: Date.now(), err: null, configured: true }; return; }
    }
  } catch (e) { if (/40[13]/.test(String(e.message))) oaAcct = null; }
  await Promise.all(list.map(async a => {
    try {
      const bars = await oandaCandles(a.id, 'M1', 2)""")
rep('lib/feeds.js',"async function pollOanda() {","let oaAcct = null;\nasync function pollOanda() {")
rep('lib/feeds.js',"  loop(pollOKX, 3000);","  loop(pollOKX, 8000);   /* v1.9.53b light mode (was 3 s) */")
rep('lib/feeds.js',"  loop(pollYahoo, 6000);","  loop(pollYahoo, 12000);   /* v1.9.53b light mode (was 6 s) */")
# 3) New-York clock: cached per minute (Intl was called ~2,000 times per market check)
rep('lib/metals-agents.js',"function nyTime(t) { const p =","const nyC = new Map();\nfunction nyTime(t) { const m = Math.floor(t / 60e3), c = nyC.get(m); if (c) return c; if (nyC.size > 20000) nyC.clear(); const v = nyTime0(t); nyC.set(m, v); return v; }   /* v1.9.53b light mode */\nfunction nyTime0(t) { const p =")
# 4) live-view rotation: each market's live view every 3 min instead of every 1 min (signals still run on every closed 5m bar)
rep('server.js',"""  // rotating cursor: one batch every 5 s keeps every market's live view fresh
  batch = (batch + 1) % BATCHES;""","""  // rotating cursor: one batch every 15 s keeps every market's live view fresh (v1.9.53b light mode: was every 5 s)
  if ((tickN = (tickN + 1) % 3) !== 0) return;
  batch = (batch + 1) % BATCHES;""")
rep('server.js',"const BATCHES = 12;","const BATCHES = 12; let tickN = 0;")
# 5) 🧲 Wyckoff early warnings
shutil.copy('/home/user/prime/v1952/src53/wy-warn.js', B+'lib/wy-warn.js')
rep('server.js',"// v1.9.48 🛰 JARVIS WATCH — every open signal and building Forming plan, checked by itself every 2 minutes","""// v1.9.53b 🧲 WYCKOFF EARLY WARNINGS — Wyckoff is no longer watch-only: Phase C (Spring / UTAD) and Phase D (SOS / SOW) warnings by themselves (warning, not a trade)
const WYW = require('./lib/wy-warn')({ load, save, isdOne, priceOf, log: m => console.log(m),
  markets: () => ON().filter(a => a.cls !== 'synthetic' && a.src !== 'deriv' && S[a.sym] && S[a.sym].snap),
  send: x => { const r = v => (+v).toFixed(x.dp), buy = x.d > 0;
    const title = `🧲 WYCKOFF EARLY WARNING · ${buy ? '🟢 BUY side' : '🔴 SELL side'} · ${x.sym} ${x.tf}`;
    const body = (x.kind === 'C' ? (buy ? `Phase C SPRING: stops under support ${r(x.sup)} were taken and price came back in.` : `Phase C UTAD: stops above resistance ${r(x.res)} were taken and price came back in.`)
      : (buy ? `Phase D SIGN OF STRENGTH: price broke out above the range ${r(x.res)}.` : `Phase D SIGN OF WEAKNESS: price broke out below the range ${r(x.sup)}.`))
      + ` Get ready · level to watch ${r(x.goal)} · cancelled if price goes back past ${r(x.inval)}. ⚠️ Early warning, NOT a trade: no entry, nothing auto-traded.\\n🕒 ${watHM(x.at)} WAT`;
    try { const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['isd', 'alerts'])])]; Push.sendTo({ wyw: true, id: x.id, sym: x.sym, title, body, tag: 'magnet', p: 3 }, eps, owner.topic || null).catch(e => console.error('[wyw push]', e.message)); } catch (e) { console.error('[wyw]', e.message); } },
  ai: async x => { const ctx = px2AiCtx(x.sym, 'owner', true); const q = `A 🧲 Wyckoff early warning just fired: ${x.sym} ${x.tf} ${x.type === 'ACC' ? 'ACCUMULATION' : 'DISTRIBUTION'} Phase ${x.kind} (${x.kind === 'C' ? (x.d > 0 ? 'Spring' : 'UTAD') : (x.d > 0 ? 'Sign of Strength' : 'Sign of Weakness')}). Range ${x.sup}–${x.res}, level to watch ${x.goal}, cancelled past ${x.inval}.\\nIn under 90 words: what this means, what to wait for before any trade, and the main risk. It is a warning, not a trade.\\n\\nLIVE DATA:\\n${ctx}`;
    const r = await COUNCIL.ask(SAI_SYS, q, false); return r && r.answer ? r.answer.name + ': ' + r.answer.text : null; } });
setTimeout(() => { try { WYW.scan(); } catch (e) { } setInterval(() => { try { WYW.scan(); } catch (e) { console.error('[wyw]', e.message); } }, 20 * 60e3).unref?.(); }, 6 * 60e3).unref?.();
setInterval(() => { try { WYW.track(); } catch (e) { } }, 120e3).unref?.();
// v1.9.48 🛰 JARVIS WATCH — every open signal and building Forming plan, checked by itself every 2 minutes""")
rep('server.js',"watch: WATCH.payload(req.who === 'owner'), brief:","watch: WATCH.payload(req.who === 'owner'), wyw: (() => { try { return WYW.payload(); } catch (e) { return null; } })(), brief:")
rep('lib/push.js',"  if (i.ka) return { t: i.title, b: i.body, tags: 'robot', p: i.p || 4 };","  if (i.wyw) return { t: i.title, b: i.body, tags: 'magnet', p: i.p || 3 };   // v1.9.53b Wyckoff early warning\n  if (i.ka) return { t: i.title, b: i.body, tags: 'robot', p: i.p || 4 };")
rep('public/sw.js',"      else if (s && s.ka) {","      else if (s && s.wyw) { title = s.title || '🧲 Wyckoff early warning'; body = s.body || ''; tag = s.id || 'wyw'; url = '/?tab=isd'; }   // v1.9.53b\n      else if (s && s.ka) {")
# app: 🧲 early-warnings fold on PRIME X II
rep('public/app.js',"""        ${sec2('px2', '🔬 PRIME X II · every lane in detail', () => px2Html())}""","""        ${sec2('wyw', `🧲 WYCKOFF EARLY WARNINGS · ${(PX && PX.wyw && PX.wyw.rec && PX.wyw.rec.open) || 0} live`, () => wywHtml())}
        ${sec2('px2', '🔬 PRIME X II · every lane in detail', () => px2Html())}""")
rep('public/app.js',"    function watchHtml() {","""    function wywHtml() {   /* v1.9.53b */
      const W = PX && PX.wyw; if (!W) return '<div class="sm mut">Loading…</div>'; const R = W.rec || {}, L = W.list || [];
      const st = x => x.st === 'reached' ? '✅ reached its level' : x.st === 'failed' ? '❌ cancelled' : x.st === 'expired' ? '⏱ expired' : '👀 watching';
      return `<div class="sm mut" style="margin:4px 0 8px">Wyckoff now works by itself: every 20 minutes it checks every market on H4 and H1 and warns you when a <b>Spring / UTAD</b> (Phase C) or a <b>Sign of Strength / Weakness</b> breakout (Phase D) appears. <b>Early warning, not a trade</b>: no entry is given and nothing is auto-traded. Wyckoff signals come only if the past-price test passes.</div>
        <div class="sm"><b>Live record</b> · ${R.n || 0} finished · ✅ ${R.reached || 0} reached · ❌ ${R.failed || 0} cancelled · ⏱ ${R.expired || 0} expired · 👀 ${R.open || 0} watching</div>
        ${L.map(x => `<div class="ownx" style="padding:8px;margin:6px 0;border-radius:10px"><div class="sm"><b>${x.d > 0 ? '🟢 BUY side' : '🔴 SELL side'} ${e2(x.sym)} ${e2(x.tf)}</b> · Phase ${e2(x.kind)} ${x.kind === 'C' ? (x.d > 0 ? 'Spring' : 'UTAD') : (x.d > 0 ? 'Sign of Strength' : 'Sign of Weakness')} · ${st(x)}</div>
          <div class="sm mut">${new Date(x.at).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })} WAT · range ${(+x.sup).toFixed(x.dp)}–${(+x.res).toFixed(x.dp)} · watch ${(+x.goal).toFixed(x.dp)} · cancelled past ${(+x.inval).toFixed(x.dp)}</div>${x.ai ? `<div class="sm" style="margin-top:4px">🧠 ${e2(x.ai)}</div>` : ''}</div>`).join('') || '<div class="sm mut">No warning yet. The first check runs 6 minutes after a restart.</div>'}`;
    }
    function watchHtml() {""")
print('53b ok')
