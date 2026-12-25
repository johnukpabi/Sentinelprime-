# v1.4.4 MOVED: Prime now runs on alwaysdata (https://gbfxprime.alwaysdata.net). When this same code starts on Render
# (Render sets RENDER=true), it does NOT scan, push or trade — it only shows a "moved" page, so the two copies can never
# send double signals or double cTrader orders when Render's free month resets. Override: env PRIME_STAY_ON_RENDER=1.
import sys
SRC = sys.argv[1] if len(sys.argv) > 1 else '/home/user/prime/app/src'
p = f'{SRC}/server.js'; s = open(p).read()
old = "const http = require('http'), fs = require('fs'), path = require('path');\n"
new = old + r"""const MOVED_TO = 'https://gbfxprime.alwaysdata.net';
if (process.env.RENDER && !process.env.PRIME_STAY_ON_RENDER) {   // v1.4.4: the Render copy is retired — never scan / push / trade here
  const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#05090f"><title>Sentinel FX Prime has moved</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#05090f;color:#e8e8e8;font:16px/1.5 system-ui,sans-serif;text-align:center}.b{max-width:360px;padding:26px}.g{font:italic 900 42px/1 system-ui,sans-serif;color:#f6cc4c}a{display:block;margin:14px 0;padding:13px 18px;border-radius:14px;border:2px solid #f6cc4c;color:#fff;text-decoration:none;font-weight:700;background:#1a1405}a.s{border-color:#555;background:#111}small{color:#999}</style></head>
<body><div class="b"><div class="g">GB_FX</div><h2>Sentinel FX Prime has moved</h2><p>Prime now runs at<br><b>${MOVED_TO.replace('https://', '')}</b></p>
<a href="${MOVED_TO}/SentinelFXPrime.apk">⬇ Download the new Prime app</a><a class="s" href="${MOVED_TO}/">Open Prime in the browser</a>
<small>Install the new app over the old one — nothing is lost. Your owner password stays the same.</small></div></body></html>`;
  http.createServer((req, res) => {
    const u = String(req.url || '/');
    if (/\.apk(\?|$)/i.test(u)) { res.writeHead(302, { Location: MOVED_TO + '/SentinelFXPrime.apk' }); return res.end(); }
    if (u.startsWith('/api/')) { res.writeHead(410, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ moved: MOVED_TO, items: [], now: Date.now() })); }
    if (u === '/sw.js') { res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' }); return res.end("self.addEventListener('install',e=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.map(x=>caches.delete(x)))).then(()=>self.clients.claim())));"); }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(page);
  }).listen(process.env.PORT || 3000, '0.0.0.0', () => console.log('SENTINEL FX PRIME: moved to ' + MOVED_TO + ' — Render copy shows the moved page only (no scanning, no alerts, no trading).'));
  return;
}
"""
assert s.count(old) == 1; s = s.replace(old, new, 1); open(p, 'w').write(s); print('moved page OK')
