# Prime v1.9.12: 🎯 GAP SNIPER inside Prime — its own page (☰ → Gap Sniper), locked for every member until the owner switches
# "🎯 Gap Sniper (advanced)" on for that access code (owner: "add it on sentinel prime separate and lock it from users · only I can grant it").
# Applies to the v1911 source (prime/app/src after unpack_local.sh builds/v1911.js).
import os, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = '/home/user/prime/app/src'
def rd(p): return open(os.path.join(SRC, p), encoding='utf-8').read()
def wr(p, s): open(os.path.join(SRC, p), 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1):
    c = s.count(a); assert c == n, (a[:90], c); return s.replace(a, b)

# ── files
d = os.path.join(SRC, 'lib/gapsniper'); os.makedirs(d, exist_ok=True)
for f in ['core.js', 'live.js', 'analyse.js', 'gap-engine.js', 'future-table.json', 'peek-table.json']: shutil.copy(os.path.join(HERE, 'gs', f), os.path.join(d, f))
d = os.path.join(SRC, 'public/gs'); os.makedirs(d, exist_ok=True)
for f in ['index.html', 'app.js']: shutil.copy(os.path.join(HERE, 'public_gs', f), os.path.join(d, f))

# ── members.js: new switch, OFF for everyone (not open, no LITE preview)
m = rd('lib/members.js')
m = rep(m, "  { k: 'ai', label: '🤖 John AI helper', open: true },   // v1.6.9\n",
           "  { k: 'ai', label: '🤖 John AI helper', open: true },   // v1.6.9\n  { k: 'gapsniper', label: '🎯 Gap Sniper (advanced)', open: false },   // v1.9.12 owner-only grant\n")
wr('lib/members.js', m)

# ── server.js
s = rd('server.js')
s = rep(s, "const PLUS = require('./lib/plus-agent')(", """// v1.9.12 🎯 GAP SNIPER (watch-only). Alerts: owner phones + private ntfy, plus members the owner gave Gap Sniper AND push alerts.
function gsEmit(x) {
  try { const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['gapsniper', 'alerts'])])];
    Push.sendTo({ gs: true, go: 'gs', tag: 'dart', p: 4, ...x }, eps, owner.topic).catch(() => {}); } catch (e) { console.error('gs emit', e.message); }
}
const GS = require('./lib/gapsniper/core')({ dataDir: DATA, emit: gsEmit, log: m => console.log(m) });
const PLUS = require('./lib/plus-agent')(""")
# lock gate: Gap Sniper API answers 401 JSON (not the HTML login page)
s = rep(s, "  if (url.pathname.startsWith('/api/')) { send(res, 401, { error: 'locked', locked: true }); return true; }",
           "  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/gs/api/')) { send(res, 401, { error: 'locked', locked: true }); return true; }")
# member gate: server refuses Gap Sniper data unless the owner switched it on for this code
s = rep(s, "  if (req.method === 'GET' && FEAT_GET[p] && !MB.has(m, FEAT_GET[p])) {",
           "  if (p.startsWith('/gs/api/') && !MB.has(m, 'gapsniper')) { send(res, 403, { error: '🔒 Gap Sniper is locked by the owner', locked: 'gapsniper' }); return true; }   // v1.9.12\n  if (req.method === 'GET' && FEAT_GET[p] && !MB.has(m, FEAT_GET[p])) {")
s = rep(s, "    if (url.pathname === '/api/plus') return send(res, 200,",
           "    if (url.pathname.startsWith('/gs/api/')) { const b = req.method === 'POST' ? await readBody(req) : {}; const r = GS.route(url.pathname, url.searchParams, req.who, req.method, b || {}); return r ? send(res, r.code, r.body) : send(res, 404, { error: 'unknown' }); }   // v1.9.12 🎯 Gap Sniper\n    if (url.pathname === '/api/plus') return send(res, 200,")
s = rep(s, "/^\\/(download|get|install)\\/?$/i.test(url.pathname) ? '/download.html' : url.pathname;",
           "/^\\/(download|get|install)\\/?$/i.test(url.pathname) ? '/download.html' : /^\\/gs\\/?$/.test(url.pathname) ? '/gs/index.html' : url.pathname;")
wr('server.js', s)

# ── push: ntfy text + click for Gap Sniper alerts
pu = rd('lib/push.js')
pu = rep(pu, "  if (i.plus) return { t: i.title, b: i.body, tags: 'gem', p: i.p || 4 };   // v1.9.8 Prime Plus",
             "  if (i.plus) return { t: i.title, b: i.body, tags: 'gem', p: i.p || 4 };   // v1.9.8 Prime Plus\n  if (i.gs) return { t: i.title, b: i.body, tags: 'dart', p: i.p || 4 };   // v1.9.12 Gap Sniper")
pu = rep(pu, "    if (origin) body.click = origin + (info.sym ? '/?sym=' + encodeURIComponent(info.sym) : '/');",
             "    if (origin) body.click = origin + (info.gs ? '/?tab=gs' : info.sym ? '/?sym=' + encodeURIComponent(info.sym) : '/');", 2)
pu = rep(pu, "console.log(`[push] ${info.chat ? 'CHAT ' + (info.tag || '') : `FORMING",
             "console.log(`[push] ${info.gs ? 'GAP SNIPER ' + info.title : info.chat ? 'CHAT ' + (info.tag || '') : `FORMING")
wr('lib/push.js', pu)

# ── sw.js
w = rd('public/sw.js')
w = rep(w, "const CACHE = 'sentinel-fxprime-v1-9-11-plusq';", "const CACHE = 'sentinel-fxprime-v1-9-12-gapsniper';")
w = rep(w, "  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') ||",
           "  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/gs/api/') ||")
w = rep(w, "      else if (s && s.owner) {", "      else if (s && s.gs) { title = s.title || '🎯 Gap Sniper'; body = s.body || ''; tag = s.id || 'gs'; url = '/?tab=gs'; }   // v1.9.12\n      else if (s && s.owner) {")
wr('public/sw.js', w)

# ── app.js
a = rd('public/app.js')
a = rep(a, "if (q.get('tab') === 'plus') setTimeout(() => { try { setTab('plus'); } catch {} }, 900);",
           "if (q.get('tab') === 'plus') setTimeout(() => { try { setTab('plus'); } catch {} }, 900); if (q.get('tab') === 'gs') setTimeout(() => { try { setTab('gs'); } catch {} }, 900);")
a = rep(a, "['plus', '💎 Prime Plus'], ['screener', 'Screener'], ['chart', 'Chart'], ['news', 'News'], ['guides', 'Guides']];",
           "['plus', '💎 Prime Plus'], ['gs', '🎯 Gap Sniper'], ['screener', 'Screener'], ['chart', 'Chart'], ['news', 'News'], ['guides', 'Guides']];")
a = rep(a, "    const k = NAVMAP[tab] || 'home';   // v1.9.8 Prime Plus has its own bottom button",
           "    const k = tab === 'gs' ? '' : (NAVMAP[tab] || 'home');   // v1.9.8 Prime Plus has its own bottom button · v1.9.12 Gap Sniper (from ☰) lights none")
a = rep(a, "plus: 'plus', 'prime plus': 'plus' };", "plus: 'plus', 'prime plus': 'plus', gs: 'gs', 'gap sniper': 'gs', sniper: 'gs' };")
a = rep(a, "[/^(plus|prime plus|profit|profit signals?|plus signals?)$/, 'plus', 'Prime Plus']",
           "[/^(plus|prime plus|profit|profit signals?|plus signals?)$/, 'plus', 'Prime Plus'], [/^(gap sniper|sniper|gaps?|fvg gaps?)$/, 'gs', 'Gap Sniper']")
a = rep(a, "    if (a === 'all') return run('feats', { id, feats: (OWM.feats || []).map(f => f.k) }, '🔓 Everything unlocked for ' + m.name);",
           "    if (a === 'all') return run('feats', { id, feats: (OWM.feats || []).map(f => f.k).filter(k => k !== 'gapsniper' || m.feats.includes('gapsniper')) }, '🔓 Everything unlocked for ' + m.name + (m.feats.includes('gapsniper') ? '' : ' · 🎯 Gap Sniper stays locked — tap its own switch to grant it'));   // v1.9.12")
i = a.index("  ICON.plus = '"); j = a.index('\n', i)
a = a[:j] + """
  ICON.gs = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/></svg>';   // v1.9.12 🎯 Gap Sniper""" + a[j:]
a = a.rstrip('\n') + '\n' + r"""
/* v1.9.12 🎯 GAP SNIPER tab — the GB_FX Gap Sniper desk (HTF FVG + iFVG, 4 agents, early gap peek with live survival %, Future Map) inside Prime.
   Opens from ☰ → Gap Sniper. LOCKED for members until the owner switches "🎯 Gap Sniper (advanced)" on for their code (server refuses the data too).
   Watch-only: it never sends trades. The page lives at /gs/ and loads in a frame only when the tab is opened. */
(function () {
  try {
    TAB_FEAT.gs = 'gapsniper';
    const css = document.createElement('style');
    css.textContent = '#txGs{padding:0!important;margin:0!important;background:transparent!important;border:0!important;box-shadow:none!important}#gsFrame{display:block;width:100%;border:0;background:#000;border-radius:12px;min-height:460px}#gsLoad{color:#8b8b94;font-size:12px;text-align:center;padding:30px 0}body.gsOn #bChat{display:none!important}';   // the chat bubble covered Gap Sniper\'s Results button (chat stays in ☰)
    document.head.appendChild(css);
    function sec() {
      let el = document.getElementById('txGs'); if (el) return el;
      el = document.createElement('section'); el.id = 'txGs'; el.dataset.tabs = 'gs'; el.className = 'card gs-sec';
      el.style.display = typeof tab !== 'undefined' && tab === 'gs' ? '' : 'none';
      (document.querySelector('main') || document.body).appendChild(el); return el;
    }
    function fit() {
      const f = document.getElementById('gsFrame'); if (!f || typeof tab === 'undefined' || tab !== 'gs') return;
      const top = f.getBoundingClientRect().top + (window.scrollY || 0), nav = document.getElementById('nav');
      const nh = nav && getComputedStyle(nav).display !== 'none' && getComputedStyle(nav).position === 'fixed' ? nav.getBoundingClientRect().height : 0;
      f.style.height = Math.max(460, Math.round(window.innerHeight - top - nh - 16)) + 'px';
    }
    function show() {
      const el = sec();
      if (!document.getElementById('gsFrame')) { el.innerHTML = '<div id="gsLoad">⏳ Loading Gap Sniper…</div><iframe id="gsFrame" title="Gap Sniper" src="/gs/index.html"></iframe>'; const f = document.getElementById('gsFrame'); f.onload = () => { const l = document.getElementById('gsLoad'); if (l) l.remove(); fit(); }; }
      requestAnimationFrame(fit); setTimeout(fit, 350);
    }
    window.addEventListener('resize', () => setTimeout(fit, 60));
    const _set = setTab; setTab = function (t) { if (t === 'gs') sec(); const r = _set.apply(this, arguments); try { document.body.classList.toggle('gsOn', tab === 'gs'); if (t === 'gs' && tab === 'gs') show(); } catch {} return r; };
    window.PGS = { open: () => setTab('gs') };
    setTimeout(() => { try { sec(); if (typeof tab !== 'undefined' && tab === 'gs') setTab('gs'); } catch {} }, 0);
  } catch (e) { console.warn('gap sniper tab', e); }
})();
"""
wr('public/app.js', a)
print('v1912 patched')
