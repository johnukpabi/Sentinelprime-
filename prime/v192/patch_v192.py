# Sentinel FX Prime v1.9.2 "CRT button + any pair" — CRT Desk gets its own bottom-bar button (9th) and can switch to any of Prime's markets.
# Apply to app/src unpacked from builds/v191.js. Needs prime/v192/crt/* (python3 v192/make_crt_v192.py).
import os, shutil
SRC = '/home/user/prime/app/src'; HERE = '/home/user/prime/v192'
def rd(p): return open(os.path.join(SRC, p), encoding='utf-8').read()
def wr(p, s): open(os.path.join(SRC, p), 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1):
    c = s.count(a); assert c == n, (a[:80], c); return s.replace(a, b)

for f in ['index.html', 'crt-cheat-sheet.pdf', 'crt-practice-journal.xlsx']: shutil.copy(os.path.join(HERE, 'crt', f), os.path.join(SRC, 'public/crt', f))

# server: /api/crt lists every market Prime is running (CRT core first) with name + class
s = rd('server.js')
s = rep(s, "  const list = CRT_SYMS.filter(sym => BY[sym] && S[sym]).map(sym => {", "  const order = [...CRT_SYMS, ...ON().map(a => a.sym).filter(x => !CRT_SYMS.includes(x))];   // v1.9.2 any pair\n  const list = order.filter(sym => BY[sym] && S[sym] && ON().some(a => a.sym === sym)).map(sym => {")
s = rep(s, "    return { sym, dp: a.dp, price: r(price, a.dp),", "    return { sym, name: a.name, cls: a.cls, dp: a.dp, price: r(price, a.dp),")
wr('server.js', s)

w = rd('public/sw.js'); w = rep(w, "const CACHE = 'sentinel-fxprime-v1-9-1-crtlive';", "const CACHE = 'sentinel-fxprime-v1-9-2-crtnav';"); wr('public/sw.js', w)

a = rd('public/app.js')
a = rep(a, "  const NAV = [['home', 'Home'], ['signal', 'Signals'], ['chart', 'Chart'], ['forming', 'Forming'], ['reversal', 'Reversal'], ['flow', 'Flow'], ['news', 'News'], ['guides', 'Guides']];",
          "  ICON.crt = '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 5h18\" stroke-dasharray=\"2.5 2\"/><path d=\"M3 19h18\" stroke-dasharray=\"2.5 2\"/><path d=\"M8 7v10\"/><rect x=\"6.4\" y=\"9\" width=\"3.2\" height=\"5\" rx=\".6\"/><path d=\"M16 3.5v16\"/><rect x=\"14.4\" y=\"8\" width=\"3.2\" height=\"6\" rx=\".6\" fill=\"currentColor\"/></svg>';   // v1.9.2 CRT button\n"
          "  const NAV = [['home', 'Home'], ['signal', 'Signals'], ['chart', 'Chart'], ['forming', 'Forming'], ['reversal', 'Reversal'], ['flow', 'Flow'], ['crt', 'CRT'], ['news', 'News'], ['guides', 'Guides']];")
a = rep(a, "reversal: 'reversal', flow: 'flow', news: 'news', guides: 'guides' };\n  const NAV0", "reversal: 'reversal', flow: 'flow', crt: 'crt', news: 'news', guides: 'guides' };\n  const NAV0")
a = rep(a, "    const k = tab === 'crt' ? '' : (NAVMAP[tab] || 'home');   // v1.9.0 CRT tab (opened from ☰) lights no bottom button", "    const k = NAVMAP[tab] || 'home';   // v1.9.2 CRT has its own bottom button")
a = rep(a, 'src="/crt/index.html?v=191"', 'src="/crt/index.html?v=192"')
# 9 buttons fit: grid 9 columns + slightly smaller labels on phones
a = rep(a, "    const css = document.createElement('style');\n    css.textContent = '#txCrt{", "    const css = document.createElement('style');\n    css.textContent = 'html body.tx nav.gnav{grid-template-columns:repeat(9,minmax(0,1fr))!important;gap:1px}@media(max-width:440px){html body.tx nav.gnav button{font-size:8.8px;letter-spacing:-.35px}html body.tx nav.gnav button svg{width:19px;height:19px}}@media(max-width:380px){html body.tx nav.gnav button{font-size:8px}html body.tx nav.gnav button svg{width:18px;height:18px}}#txCrt{")
wr('public/app.js', a)
print('v1.9.2 patch ok')
