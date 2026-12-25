# v1.4.2 DATA SAVER (Render free plan = 5 GB of outgoing data per month; it ran out on Nov 10 and Render suspended every app).
# No signal / rule / setting changes. Only how often the screen asks the server for data, plus ETag (304 "not changed") replies.
#  - prices 2 s -> 5 s, desk + chart 5 s -> 15 s, forming/voice + alchemist 5 s -> 15 s, FVG 15 s -> 30 s
#  - after 10 minutes without a touch the screen refreshes once a minute (small banner says so); any tap = live again
#  - server answers 304 (a few bytes) when the data is the same as what the phone already has
import sys
SRC = sys.argv[1] if len(sys.argv) > 1 else '/home/user/prime/app/src'

def rep(s, old, new, label):
    assert s.count(old) == 1, (label, s.count(old)); return s.replace(old, new)

# ── front end
p = f'{SRC}/public/app.js'; s = open(p).read()
HELP = r"""'use strict';
// v1.4.2 data saver (Render free plan: 5 GB a month). Slower refresh, and once a minute after 10 min without a touch.
var __lastTouch = Date.now(), __slow = new Map();
function __idle() { return Date.now() - __lastTouch > 10 * 60e3; }
function __live(key) { if (document.hidden) return false; if (__idle()) { const t = __slow.get(key) || 0; if (Date.now() - t < 60e3) return false; __slow.set(key, Date.now()); } return true; }
function __idleBar(on) { let b = document.getElementById('__idleBar');
  if (on && !b && document.body) { b = document.createElement('div'); b.id = '__idleBar'; b.textContent = '💤 Data saver: refreshing once a minute · tap anywhere for live prices';
    b.style.cssText = 'position:fixed;left:50%;bottom:76px;transform:translateX(-50%);z-index:9999;background:#141c28;color:#f6cc4c;border:1px solid rgba(246,204,76,.35);border-radius:16px;padding:6px 12px;font:600 12px system-ui,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.5);pointer-events:none;max-width:92vw;text-align:center';
    document.body.appendChild(b); }
  if (!on && b) b.remove(); }
setInterval(() => __idleBar(!document.hidden && __idle()), 15e3);
['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(ev => addEventListener(ev, () => { const was = __idle(); __lastTouch = Date.now();
  if (was) { __idleBar(false); __slow.clear(); try { window.dispatchEvent(new Event('sfx-wake')); } catch {} } }, { passive: true, capture: true }));
"""
s = rep(s, "'use strict';\n", HELP, 'strict')
s = rep(s, "setInterval(() => { if (!document.hidden && tab === 'alchemist') loadAlc(); }, 5000);",
           "setInterval(() => { if (tab === 'alchemist' && __live('alc')) loadAlc(); }, 15000);", 'alc')
s = rep(s, "setInterval(() => { if (document.hidden) return; if (tab === 'forming' || voiceOn()) loadForming(); if (tab === 'reversal') loadRev(); }, 5000);",
           "setInterval(() => { if (!(tab === 'forming' || voiceOn() || tab === 'reversal') || !__live('fm')) return; if (tab === 'forming' || voiceOn()) loadForming(); if (tab === 'reversal') loadRev(); }, 15000);", 'fm')
s = rep(s, "const fg = f => () => { if (!document.hidden) f(); };", "const fg = f => () => { if (__live(f)) f(); };", 'fg')
s = rep(s, "setInterval(fg(loadDesk), 5000); setInterval(fg(loadMarket), 5000); setInterval(fg(loadPrices), 2000); setInterval(fg(loadNews), 90e3);",
           "setInterval(fg(loadDesk), 15000); setInterval(fg(loadMarket), 15000); setInterval(fg(loadPrices), 5000); setInterval(fg(loadNews), 90e3);\n"
           "  addEventListener('sfx-wake', () => { if (document.hidden) return; loadDesk(); loadMarket(); loadPrices(); if (tab === 'forming' || voiceOn()) loadForming(); });", 'main')
s = rep(s, "setInterval(() => { if (!document.hidden && (tab === 'analysis' || tab === 'screener')) loadFVG(); }, 15000);",
           "setInterval(() => { if ((tab === 'analysis' || tab === 'screener') && __live('fvg')) loadFVG(); }, 30000);", 'fvg')
open(p, 'w').write(s)

# ── server: ETag + 304 for unchanged replies; let the phone revalidate instead of re-downloading app.js / index.html
p = f'{SRC}/server.js'; s = open(p).read()
old = """  const h = { 'Content-Type': type, 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*', 'Vary': 'Accept-Encoding' };
  const ae = (res.req && res.req.headers['accept-encoding']) || '';"""
new = """  const h = { 'Content-Type': type, 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*', 'Vary': 'Accept-Encoding' };
  const ae = (res.req && res.req.headers['accept-encoding']) || '';
  if (code === 200 && !/android/.test(type) && res.req && res.req.method === 'GET') {   // v1.4.2 data saver: same data -> 304 (a few bytes)
    const et = 'W/"' + require('crypto').createHash('md5').update(buf).digest('base64').slice(0, 22) + '"';
    h['ETag'] = et; h['Cache-Control'] = 'no-cache';
    if (res.req.headers['if-none-match'] === et) { res.writeHead(304, { 'ETag': et, 'Cache-Control': 'no-cache', 'Vary': 'Accept-Encoding' }); res.end(); return; }
  }"""
s = rep(s, old, new, 'send'); open(p, 'w').write(s)
print('data saver OK')
