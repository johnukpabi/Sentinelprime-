# Prime v1.9.8: REMOVE CRT (owner: "Remove CRT") + 💎 PRIME PLUS tab in its place (owner: "Which one is better do it and it should have it own tab").
# Applies to the v197 source (prime/app/src after unpack_local.sh builds/v197.js).
import os, re, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = '/home/user/prime/app/src'
def rd(p): return open(os.path.join(SRC, p), encoding='utf-8').read()
def wr(p, s): open(os.path.join(SRC, p), 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1):
    c = s.count(a); assert c == n, (a[:80], c); return s.replace(a, b)

# ── files: CRT agent + CRT desk page out, Plus agent in
for p in ['lib/crt-agent.js']:
    if os.path.exists(os.path.join(SRC, p)): os.remove(os.path.join(SRC, p))
if os.path.isdir(os.path.join(SRC, 'public/crt')): shutil.rmtree(os.path.join(SRC, 'public/crt'))
shutil.copy(os.path.join(HERE, 'plus-agent.js'), os.path.join(SRC, 'lib/plus-agent.js'))

# ── server.js
s = rd('server.js')
i = s.index('const CRT_CSV = new Map();'); j = s.index('\n', s.index("const CRT = require('./lib/crt-agent')")) + 1
s = s[:i] + """// v1.9.8 💎 PRIME PLUS — Prime's own routes + Monthly trend (TREND) + TP 0.25 × stop. Own book, own tab. Alerts owner-only unless settings.plusPublic.
function plusEmit(type, g, a) {
  try {
    const f = v => v == null || !isFinite(v) ? '—' : (+v).toFixed(g.dp != null ? g.dp : a.dp), lots = g.lots == null ? '—' : g.lots.toFixed(2);
    let title, body, p = 4;
    if (type === 'signal') { p = 5; title = `💎 PRIME PLUS ${g.d === 1 ? '🟢' : '🔴'} ${g.side} ${g.sym} · ⛔ SL ${f(g.sl)}`; body = `Entry ${f(g.entry)} · 🎯 TP ${f(g.tp)} (0.25× stop — close all) · SL locked\\n${lots} lots ($${g.riskUSD} risk) · ${g.fam === 'REVERSION' ? 'Reversion' : 'Trend + Monthly ✓'}`; }
    else if (type === 'closed') { const w = { TP: 'TP hit', SL: 'stopped', TIME: 'closed (time)' }[g.status] || g.status; title = `${g.r >= 0 ? '✅' : '⚠️'} PRIME PLUS ${g.sym} ${g.side} · ${w} · ${g.r >= 0 ? '+' : ''}${g.r}R`; body = `Exit ${f(g.exitPx)} · entry ${f(g.entry)}${g.usd != null ? ` · ${g.usd >= 0 ? '+' : '−'}$${Math.abs(g.usd).toFixed(2)}` : ''}`; }
    else return;
    const info = { crt: true, go: 'plus', id: g.id + '-' + type, sym: g.sym, title, body, tag: 'gem', p };
    if (settings.plusPublic) Push.sendCrt(info).catch(() => {}); else Push.sendOwner(info, owner.endpoints || [], owner.topic).catch(() => {});
  } catch (e) { console.error('plus emit', e.message); }
}
const PLUS = require('./lib/plus-agent')({ S, load, save, getSettings: () => settings, usdPt: (a, p) => usdPerPtLot(a, p, priceOf), emit: plusEmit, log: m => console.log(m) }); PLUS.start();
""" + s[j:]
# CRT desk routes out
s = re.sub(r"\n  if \(url\.pathname === '/crt/csv' && req\.method === 'POST'\)[^\n]*", '', s, count=1)
s = re.sub(r"\n  if \(url\.pathname\.startsWith\('/crt/csv/'\) && req\.method === 'GET'\)[^\n]*", '', s, count=1)
s = re.sub(r"\n    if \(url\.pathname === '/api/crt'\) return send\(res, 200, crtPayload\(\)\);[^\n]*", '', s, count=1)
s = rep(s, "    if (url.pathname === '/api/crt/sig') return send(res, 200, req.who === 'owner' || settings.crtPublic ? CRT.payload() : { hidden: true, test: true });   // v1.9.3 CRT signals (TEST)",
           "    if (url.pathname === '/api/plus') return send(res, 200, req.who === 'owner' || settings.plusPublic ? PLUS.payload() : { hidden: true, k: PLUS.K });   // v1.9.8 💎 Prime Plus")
s = rep(s, "        if (url.pathname === '/api/owner/crt') { if (typeof body.public === 'boolean') { settings.crtPublic = body.public; save('settings.json', settings); say('SYS', 'CRT alerts → ' + (body.public ? 'everyone' : 'owner only'), null, 'ok'); } return send(res, 200, { ok: true, public: !!settings.crtPublic }); }   // v1.9.3",
           "        if (url.pathname === '/api/owner/plus') { if (typeof body.public === 'boolean') { settings.plusPublic = body.public; save('settings.json', settings); say('SYS', 'Prime Plus alerts → ' + (body.public ? 'everyone' : 'owner only'), null, 'ok'); } return send(res, 200, { ok: true, public: !!settings.plusPublic }); }   // v1.9.8")
s = rep(s, " : /^\\/crt\\/?$/i.test(url.pathname) ? '/crt/index.html' : url.pathname;", " : url.pathname;")
s = rep(s, " || /^\\/crt\\/csv\\/[a-f0-9]{24}$/.test(url.pathname)) return false;   // v1.9.0 one-time CRT journal CSV links", ") return false;")
# hook: every Prime route candidate also goes to Prime Plus (own gate + book)
s = rep(s, "    if (r) {\n      const ctx = ctxFor(st, P, false);", "    if (r) {\n      try { PLUS.onRoute(a, st, r, alcHist(st)); } catch (e) { console.error('plus', a.sym, e.message); }   // v1.9.8 💎 Prime Plus\n      const ctx = ctxFor(st, P, false);")
s = rep(s, "setTimeout(() => runCrtTest().catch(() => {}), 60e3); setInterval(() => runCrtTest().catch(() => {}), 6 * 3600e3);", "// v1.9.8 CRT removed (owner): the old Agent 8 CRT history test no longer runs")
assert 'crt-agent' not in s and 'CRT.' not in s, 'CRT left in server'
wr('server.js', s)

# ── sw.js: version + Plus alerts open the Plus tab
w = rd('public/sw.js'); w = rep(w, "sentinel-fxprime-v1-9-7-crtchecks", "sentinel-fxprime-v1-9-8-plus")
w = rep(w, "url = '/?tab=crt'; }   // v1.9.3", "url = '/?tab=' + (s.go || 'plus'); }   // v1.9.3 / v1.9.8 Prime Plus")
wr('public/sw.js', w)
pu = rd('lib/push.js'); pu = rep(pu, "console.log(`[push] CRT ${info.title}", "console.log(`[push] ${info.go === 'plus' ? 'PLUS' : 'CRT'} ${info.title}"); wr('lib/push.js', pu)

# ── app.js
a = rd('public/app.js')
a = rep(a, "if (q.get('tab') === 'crt') setTimeout(() => { try { setTab('crt'); } catch {} }, 900);", "if (q.get('tab') === 'plus' || q.get('tab') === 'crt') setTimeout(() => { try { setTab('plus'); } catch {} }, 900);")
i = a.index("  ICON.crt = '"); j = a.index('\n', i)
a = a[:i] + """  ICON.plus = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h12l3.5 5L12 21 2.5 8.5z"/><path d="M2.5 8.5h19M9 3.5l3 5 3-5M12 21l-3-12.5M12 21l3-12.5"/></svg>';   // v1.9.8 💎 Prime Plus button (CRT removed)""" + a[j:]
a = rep(a, "['flow', 'Flow'], ['crt', 'CRT'], ['news', 'News']", "['flow', 'Flow'], ['plus', 'Plus'], ['news', 'News']")
a = rep(a, "flow: 'flow', crt: 'crt', news: 'news'", "flow: 'flow', plus: 'plus', news: 'news'")
a = rep(a, "// v1.9.2 CRT has its own bottom button", "// v1.9.8 Prime Plus has its own bottom button")
a = rep(a, "['flow', 'Money Flow'], ['crt', 'CRT Desk'], ['screener', 'Screener']", "['flow', 'Money Flow'], ['plus', '💎 Prime Plus'], ['screener', 'Screener']")
i = a.index("crt: '<svg viewBox"); j = a.index("</svg>'", i) + len("</svg>'")
a = a[:i] + """plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h12l3.5 5L12 21 2.5 8.5z"/><path d="M2.5 8.5h19"/></svg>'""" + a[j:]
a = rep(a, "[/^(crt|crt desk|crt strategy|candle range( theory)?)$/, 'crt', 'CRT Desk']", "[/^(plus|prime plus|profit|profit signals?|plus signals?)$/, 'plus', 'Prime Plus']")
a = rep(a, "crt: 'crt', 'crt desk': 'crt' };", "plus: 'plus', 'prime plus': 'plus' };")
a = rep(a, "TAB_FEAT.chart = 'analysis';", "TAB_FEAT.chart = 'analysis'; TAB_FEAT.plus = 'signal';   // v1.9.8 Prime Plus = same lock as Signals")
# CRT desk tab + CRT signals panel (both at the end of app.js) → Prime Plus tab
i = a.index('/* v1.9.0 📐 CRT DESK tab')
a = a[:i].rstrip('\n') + '\n' + open(os.path.join(HERE, 'plus_panel.js'), encoding='utf-8').read().lstrip('\n')
left = [m.start() for m in re.finditer(r"'crt'|crtFrame|txCrt|crt/sig|/api/crt", a) if "q.get('tab') === 'crt'" not in a[m.start()-20:m.start()+10]]
assert not left, ('CRT left in app.js', [a[x-40:x+40] for x in left[:5]])
wr('public/app.js', a)
print('v198 patched')
