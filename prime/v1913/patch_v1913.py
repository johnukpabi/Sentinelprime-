# Prime v1.9.13: 🎯 Gap Sniper button in the TOP BAR, left of the bell (owner screenshot: "Put it up here").
# Applies to the v1912 source (prime/app/src after unpack_local.sh builds/v1912.js).
import os
SRC = '/home/user/prime/app/src'
def rd(p): return open(os.path.join(SRC, p), encoding='utf-8').read()
def wr(p, s): open(os.path.join(SRC, p), 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1):
    c = s.count(a); assert c == n, (a[:90], c); return s.replace(a, b)

h = rd('public/index.html')
h = rep(h, '  <button class="gbtn-ic" id="bBell" title="Alerts">',
           '  <button class="gbtn-ic" id="bGs" title="Gap Sniper" aria-label="Gap Sniper"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.6"/><path d="M12 1.8v4.4M12 17.8v4.4M1.8 12h4.4M17.8 12h4.4"/></svg><span class="gsLk">🔒</span></button>\n  <button class="gbtn-ic" id="bBell" title="Alerts">')
wr('public/index.html', h)

a = rd('public/app.js')
a = rep(a, "    css.textContent = '#txGs{padding:0!important;",
           "    css.textContent = '#bGs{color:#d4af37}#bGs .gsLk{display:none;position:absolute;right:-3px;bottom:-3px;font-size:10px;line-height:1;filter:none}#bGs.lk .gsLk{display:block}#bGs.lk{opacity:.8}' +\n      '#top.gtop #bGs{width:38px;height:38px;border-radius:50%;border:1.5px solid #6b571d;background:#0d1016;margin-right:2px}#top.gtop #bGs svg{width:21px;height:21px;color:#d4af37;filter:drop-shadow(0 0 4px rgba(212,175,55,.45))}#top.gtop #bGs.on{border-color:#d4af37;box-shadow:0 0 10px rgba(212,175,55,.45);background:#17140a}' +\n      '#txGs{padding:0!important;")
a = rep(a, "    window.PGS = { open: () => setTab('gs') };",
           """    // v1.9.13 top-bar button (left of the bell): gold crosshair · 🔒 for members the owner has not granted (tap → the lock page)
    function topSync() { const b = document.getElementById('bGs'); if (!b) return; b.classList.toggle('lk', !!(typeof ME !== 'undefined' && ME && !ME.owner && !(ME.feats || []).includes('gapsniper'))); b.classList.toggle('on', typeof tab !== 'undefined' && tab === 'gs'); }
    const tb = document.getElementById('bGs'); if (tb) tb.addEventListener('click', () => { setTab('gs'); window.scrollTo(0, 0); topSync(); });
    setInterval(topSync, 2000); setTimeout(topSync, 300);
    const _set2 = setTab; setTab = function () { const r = _set2.apply(this, arguments); try { topSync(); } catch {} return r; };
    window.PGS = { open: () => setTab('gs') };""")
wr('public/app.js', a)

w = rd('public/sw.js'); w = rep(w, "const CACHE = 'sentinel-fxprime-v1-9-12-gapsniper';", "const CACHE = 'sentinel-fxprime-v1-9-13-gstop';"); wr('public/sw.js', w)
print('v1913 patched')
