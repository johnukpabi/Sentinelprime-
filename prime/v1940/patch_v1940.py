# Prime v1.9.40 — owner Nov 14: "Prime X is the best of everything I build, make it unique, it is a pro pro"
# Owner choice: "Only make PRIME X look more PRO" — NOTHING removed: every PRIME X section/trade stays exactly as before.
# Adds a gold PRO header (PRO badge · PRO slots in use · next Daily close countdown · live record) + PRO styling.
import sys
R = '/home/user/prime/app/src/'
def rd(f): return open(R + f, encoding='utf-8').read()
def wr(f, s): open(R + f, 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1, f=''):
    c = s.count(a)
    if c != n: sys.exit('COUNT %s %d!=%d: %r' % (f, c, n, a[:90]))
    return s.replace(a, b)
A = 'public/app.js'; a = rd(A)
OLDH = '<div class="exh">💠 PRIME X · EDGE STACK <span style="font-size:11px;color:#8b8b94">v2</span></div><div class="exs">Every edge that passed an honest test, in one book: 💎 Prime Plus + 🧲 Lone Gap + ↩ Daily Fade. Watch-only: it never trades for you.</div>'
NEWH = ('<div class="pxh"><div class="pxt">💠 PRIME X <span class="pxpro">PRO</span></div>'
        '<div class="pxs">The best of everything in Prime. Every edge that passed an honest test, in one book: 💎 Prime Plus + 🧲 Lone Gap + ↩ Daily Fade. Watch-only: it never trades for you.</div>'
        '<div class="pxk"><div><b>${pxD}/4</b><small>🧲↩ PRO slots in use</small></div>'
        "<div>${pxW ? '<b>Sun 23:00</b><small>market opens (WAT)</small>' : `<b>${pxN ? wt(pxN).slice(6) : '—'}</b><small>next Daily close (WAT)${pxN ? ' · in ' + cdn(pxN - Date.now()) : ''}</small>`}</div>"
        '<div><b class="${L.all.r >= 0 ? \'up\' : \'dn\'}">${sgn(L.all.r)}R</b><small>live record · ${L.all.n} closed</small></div></div></div>')
a = rep(a, OLDH, NEWH, f=A)
a = rep(a, "      const all = [...ED.plus, ...ED.daily], open = all.filter(x => x.st === 'open')",
        "      const pxD = (ED.daily || []).filter(x => x.st === 'open').length, pxF = ED.forming && ED.forming.daily && ED.forming.daily[0], pxN = pxF && pxF.closeAt ? pxF.closeAt : nyClose(), pxW = wkend();\n"
        "      const all = [...ED.plus, ...ED.daily], open = all.filter(x => x.st === 'open')", f=A)
a = rep(a, "    function render() {\n      const el = sec(); if (!ED) return; const B = ED.bt",
        "    const nyClose = () => { const fm = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23', weekday: 'short' }); const t0 = Math.ceil(Date.now() / 3600e3) * 3600e3;\n"
        "      for (let h = 0; h < 80; h++) { const t = t0 + h * 3600e3, p = fm.formatToParts(new Date(t)), hh = +p.find(x => x.type === 'hour').value % 24, wd = p.find(x => x.type === 'weekday').value; if (hh === 17 && wd !== 'Sat' && wd !== 'Sun') return t; } return null; };\n"
        "    const cdn = ms => { const m = Math.max(0, Math.round(ms / 60e3)); return m >= 1440 ? Math.floor(m / 1440) + 'd ' + Math.floor(m % 1440 / 60) + 'h' : m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + 'm'; };\n"
        "    const wkend = () => { const d = new Date(), u = d.getUTCDay(), h = d.getUTCHours(); return (u === 5 && h >= 22) || u === 6 || (u === 0 && h < 22); };\n"
        "    function render() {\n      const el = sec(); if (!ED) return; const B = ED.bt", f=A)
a = rep(a, "      '#txEdge .kp{display:grid;",
        "      '#txEdge .pxh{position:relative;border-radius:16px;padding:14px;margin-bottom:4px;background:radial-gradient(120% 80% at 100% 0%,rgba(212,175,55,.30),transparent 60%),linear-gradient(160deg,#18130a,#08080a);border:1.5px solid #d4af37;box-shadow:0 0 22px rgba(212,175,55,.20)}#txEdge .pxt{font:900 22px/1.15 Orbitron,Inter,sans-serif;color:#f3d77a;letter-spacing:.6px;display:flex;align-items:center;gap:8px}#txEdge .pxpro{font:900 11px/1 Orbitron,Inter,sans-serif;letter-spacing:1px;padding:4px 7px 3px;border-radius:6px;background:linear-gradient(180deg,#f3d77a,#c9a227);color:#0b0b0b;box-shadow:0 0 10px rgba(212,175,55,.6)}#txEdge .pxs{color:#d7cfb3;font-size:12.5px;line-height:1.45;margin:7px 0 10px}#txEdge .pxk{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#txEdge .pxk div{background:rgba(0,0,0,.4);border:1px solid #3a2f12;border-radius:10px;padding:8px 4px;text-align:center}#txEdge .pxk b{display:block;font:800 16px Inter,sans-serif;color:#fff}#txEdge .pxk small{color:#b3a477;font-size:10px;line-height:1.25;display:block;margin-top:2px}' +\n"
        "      '#txEdge .exc{border-color:#3a2f12;background:linear-gradient(180deg,#100e08,#0b0b0e)}#txEdge .exc h4{color:#f3d77a}#txEdge .tr.open{box-shadow:0 0 10px rgba(212,175,55,.12)}' +\n"
        "      '#txEdge .kp{display:grid;", f=A)
a = rep(a, "MINE = '1.9.39'", "MINE = '1.9.40'", f=A)
wr(A, a)
S = 'server.js'; t = rd(S); t = rep(t, "PRIME_BUILD = '1.9.39';", "PRIME_BUILD = '1.9.40';", f=S); wr(S, t)
W = 'public/sw.js'; w = rd(W); w = rep(w, 'sentinel-fxprime-v1-9-39-grid', 'sentinel-fxprime-v1-9-40-pro', f=W); wr(W, w)
print('v1.9.40 patched')
