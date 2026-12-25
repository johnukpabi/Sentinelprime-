# Sentinel FX Prime v1.9.0 "CRT Desk" — puts the CRT DESK terminal (same as the CRT Desk app) inside Prime as its own tab.
# Apply to app/src unpacked from builds/v189.js. Needs prime/v190/crt/* (python3 v190/make_crt_assets.py).
import os, shutil, re
SRC = '/home/user/prime/app/src'; HERE = '/home/user/prime/v190'
def rd(p): return open(os.path.join(SRC, p), encoding='utf-8').read()
def wr(p, s): open(os.path.join(SRC, p), 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1):
    c = s.count(a); assert c == n, (a[:80], c); return s.replace(a, b)

# 0) pack.js must store pdf/xlsx as binary
pk = '/home/user/prime/pack.js'; p = open(pk).read()
if 'pdf|xlsx' not in p:
    p = rep(p, "const BIN = /\\.(png|jpe?g|apk|gif|webp|ico|mp3|mp4|woff2?)$/i", "const BIN = /\\.(png|jpe?g|apk|gif|webp|ico|mp3|mp4|woff2?|pdf|xlsx)$/i"); open(pk, 'w').write(p)

# 1) files: public/crt/
os.makedirs(os.path.join(SRC, 'public/crt'), exist_ok=True)
for f in ['index.html', 'crt-cheat-sheet.pdf', 'crt-practice-journal.xlsx']: shutil.copy(os.path.join(HERE, 'crt', f), os.path.join(SRC, 'public/crt', f))

# 2) server.js
s = rd('server.js')
s = rep(s, "'.woff2': 'font/woff2' };", "'.woff2': 'font/woff2', '.pdf': 'application/pdf', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.csv': 'text/csv; charset=utf-8' };")
s = rep(s, "'/favicon.ico']);", "'/favicon.ico', '/crt/crt-cheat-sheet.pdf', '/crt/crt-practice-journal.xlsx']);   // v1.9.0 CRT kit files (public docs; the Android download manager has no login cookie)")
s = rep(s, "  if (!isLocked() || LOCK_OPEN.has(url.pathname)) return false;", "  if (!isLocked() || LOCK_OPEN.has(url.pathname) || /^\\/crt\\/csv\\/[a-f0-9]{24}$/.test(url.pathname)) return false;   // v1.9.0 one-time CRT journal CSV links")
s = rep(s, "  if (lockGate(req, res, url)) return;\n", """  if (lockGate(req, res, url)) return;
  if (url.pathname === '/crt/csv' && req.method === 'POST') { const b = await readBody(req); const csv = String(b.csv || '').slice(0, 9e4); if (!csv) return send(res, 400, { error: 'empty' }); const id = require('crypto').randomBytes(12).toString('hex'); CRT_CSV.set(id, { csv, t: Date.now() }); for (const [k, v] of CRT_CSV) if (Date.now() - v.t > 6e5 || CRT_CSV.size > 40) CRT_CSV.delete(k); return send(res, 200, { url: '/crt/csv/' + id }); }   // v1.9.0 CRT Desk journal export inside the Android app
  if (url.pathname.startsWith('/crt/csv/') && req.method === 'GET') { const e = CRT_CSV.get(url.pathname.slice(9)); if (!e || Date.now() - e.t > 6e5) return send(res, 404, 'expired — export again', 'text/plain'); res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="crt-review-journal.csv"', 'Cache-Control': 'no-store' }); return res.end('\\ufeff' + e.csv); }
""")
s = rep(s, "const server = http.createServer(async (req, res) => {", "const CRT_CSV = new Map();   // v1.9.0 short-lived CSV exports (10 min)\nconst server = http.createServer(async (req, res) => {")
s = rep(s, "    let f = url.pathname === '/' ? '/index.html' : /^\\/(download|get|install)\\/?$/i.test(url.pathname) ? '/download.html' : url.pathname;",
          "    let f = url.pathname === '/' ? '/index.html' : /^\\/(download|get|install)\\/?$/i.test(url.pathname) ? '/download.html' : /^\\/crt\\/?$/i.test(url.pathname) ? '/crt/index.html' : url.pathname;")
s = rep(s, "    if (/\\.apk$/.test(f)) res.setHeader('Content-Disposition', 'attachment; filename=\"' + path.basename(f) + '\"');",
          "    if (/\\.apk$/.test(f) || /[\\\\/]crt[\\\\/][^\\\\/]+\\.(pdf|xlsx)$/.test(f)) res.setHeader('Content-Disposition', 'attachment; filename=\"' + path.basename(f) + '\"');")
wr('server.js', s)

# 3) app.js — the CRT tab
a = rd('public/app.js')
# ☰ menu grid
a = rep(a, "    const T = [['signal', 'Setups'], ['stats', 'Performance'], ['analysis', 'Analysis'], ['forming', 'Forming'], ['reversal', 'Reversals'], ['flow', 'Money Flow'], ['screener', 'Screener'], ['chart', 'Chart'], ['news', 'News'], ['guides', 'Guides']];",
          "    const T = [['signal', 'Setups'], ['stats', 'Performance'], ['analysis', 'Analysis'], ['forming', 'Forming'], ['reversal', 'Reversals'], ['flow', 'Money Flow'], ['crt', 'CRT Desk'], ['screener', 'Screener'], ['chart', 'Chart'], ['news', 'News'], ['guides', 'Guides']];")
a = rep(a, "_ref: ICON.refresh, _dl: ICON.dl, signal: ICON.signal, owner: ICON.owner };",
          "_ref: ICON.refresh, _dl: ICON.dl, signal: ICON.signal, owner: ICON.owner, crt: '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3.5\" y=\"3.5\" width=\"17\" height=\"17\" rx=\"4.5\"/><path d=\"M15.2 9.2a4 4 0 1 0 0 5.6\"/></svg>' };")
# John / PRIME_GO
a = rep(a, "myct: 'myct', owner: 'owner' };", "myct: 'myct', owner: 'owner', crt: 'crt', 'crt desk': 'crt' };")
a = rep(a, "[/^(menu|more)$/, 'more', 'the menu'],", "[/^(menu|more)$/, 'more', 'the menu'], [/^(crt|crt desk|crt strategy|candle range( theory)?)$/, 'crt', 'CRT Desk'],")
# deep link ?tab=crt
a = rep(a, "if (q.get('tab') === 'owner') setTab('owner');", "if (q.get('tab') === 'owner') setTab('owner'); if (q.get('tab') === 'crt') setTimeout(() => { try { setTab('crt'); } catch {} }, 900);")
a += r"""
/* v1.9.0 📐 CRT DESK tab — the CRT DESK terminal (same as the CRT Desk app) inside Prime. Manual rule checker: you enter the levels and tick the
   7 gates; it never sends signals or trades. The page lives at /crt/ and loads in a frame only when the tab is opened. Opens from ☰ → CRT Desk. */
(function () {
  try {
    const css = document.createElement('style');
    css.textContent = '#txCrt{padding:0!important;margin:0!important;background:transparent!important;border:0!important;box-shadow:none!important}#crtFrame{display:block;width:100%;border:0;background:#05080d;border-radius:12px;min-height:460px}#crtLoad{color:#7d93a8;font-size:12px;text-align:center;padding:30px 0}';
    document.head.appendChild(css);
    function sec() {
      let el = document.getElementById('txCrt'); if (el) return el;
      el = document.createElement('section'); el.id = 'txCrt'; el.dataset.tabs = 'crt'; el.className = 'card crt-sec';
      el.style.display = typeof tab !== 'undefined' && tab === 'crt' ? '' : 'none';
      (document.querySelector('main') || document.body).appendChild(el); return el;
    }
    function fit() {
      const f = document.getElementById('crtFrame'); if (!f || typeof tab === 'undefined' || tab !== 'crt') return;
      const top = f.getBoundingClientRect().top + (window.scrollY || 0), nav = document.getElementById('nav');
      const nh = nav && getComputedStyle(nav).display !== 'none' && getComputedStyle(nav).position === 'fixed' ? nav.getBoundingClientRect().height : 0;
      f.style.height = Math.max(460, Math.round(window.innerHeight - top - nh - 8)) + 'px';
    }
    function show() {
      const el = sec();
      if (!document.getElementById('crtFrame')) { el.innerHTML = '<div id="crtLoad">⏳ Loading CRT Desk…</div><iframe id="crtFrame" title="CRT Desk" src="/crt/index.html" allow="clipboard-write"></iframe>'; const f = document.getElementById('crtFrame'); f.onload = () => { const l = document.getElementById('crtLoad'); if (l) l.remove(); fit(); }; }
      requestAnimationFrame(fit); setTimeout(fit, 350);
    }
    window.addEventListener('resize', () => setTimeout(fit, 60));
    const _set = setTab; setTab = function (t) { if (t === 'crt') sec(); const r = _set.apply(this, arguments); try { if (t === 'crt' && tab === 'crt') show(); } catch {} return r; };
    window.PCRT = { open: () => setTab('crt') };
    setTimeout(() => { try { sec(); if (typeof tab !== 'undefined' && tab === 'crt') { setTab('crt'); } } catch {} }, 0);
  } catch (e) { console.warn('crt tab', e); }
})();
"""
wr('public/app.js', a)

# 4) service worker version
w = rd('public/sw.js'); w = rep(w, "const CACHE = 'sentinel-fxprime-v1-8-9-srfix';", "const CACHE = 'sentinel-fxprime-v1-9-0-crt';"); wr('public/sw.js', w)
print('v190 patched')

# 5) FIX (open caveat since v1.8.7): oil auto-trade sizing — USOIL/UKOIL have ccy ['USD'] and no quote, so sym.slice(3) gave 'IL' and every oil trade was skipped ("cannot convert")
c = rd('lib/ctrader.js'); c = rep(c, "    if (a.sym === 'XAUUSD' || a.sym === 'XAGUSD') return dist;\n    const q = a.quote", "    if (a.sym === 'XAUUSD' || a.sym === 'XAGUSD' || a.cls === 'energy') return dist;   // v1.9.0 oil is priced in USD per barrel\n    const q = a.quote"); wr('lib/ctrader.js', c)
# 6) FIX: bottom bar lit "Home" while the CRT tab was open
a = rd('public/app.js'); a = rep(a, "    const k = NAVMAP[tab] || 'home';", "    const k = tab === 'crt' ? '' : (NAVMAP[tab] || 'home');   // v1.9.0 CRT tab (opened from ☰) lights no bottom button"); wr('public/app.js', a)
print('v190 fixes applied')
