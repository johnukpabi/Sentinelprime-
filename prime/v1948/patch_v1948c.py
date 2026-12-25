# v1.9.48 part C: 🧠 PRIME X II SIGNALS (everything PRIME X has + Daily-with-trend + ⭐ Strong Forming). Run after patch a + b on a fresh unpack.
import shutil, os
B = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(B, '..', 'app', 'src')
shutil.copy(os.path.join(B, 'px2.js'), os.path.join(A, 'lib', 'px2.js'))
p = os.path.join(A, 'server.js'); s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)
rep("}); EDGE.start();", "}); EDGE.start();\nconst PX2 = require('./lib/px2')({ load, save, S, EDGE, FL, PLUS, isdOne, council: () => COUNCIL, priceOf, sendOwner: x => { try { Push.sendOwner(x); } catch (e) { } }, log: m => console.log(m) }); PX2.start();   // v1.9.48 🧠 PRIME X II signals (owner TEST)")
rep("  if (p.startsWith('/api/isd') && !MB.has(m, 'isd')) {", "  if (p.startsWith('/api/px2') && !MB.has(m, 'isd')) { send(res, 403, { error: '🔒 PRIME X II is locked by the owner', locked: 'isd' }); return true; }   // v1.9.48\n  if (p.startsWith('/api/isd') && !MB.has(m, 'isd')) {")
rep("    if (url.pathname === '/api/isd' || url.pathname === '/api/isd/scan') return", "    if (url.pathname === '/api/px2') return req.who === 'owner' || req.who === 'member' ? send(res, 200, PX2.payload(req.who === 'owner')) : send(res, 403, { error: 'Locked', locked: 'isd' });   // v1.9.48 🧠 PRIME X II signals\n    if (url.pathname === '/api/isd' || url.pathname === '/api/isd/scan') return")
open(p, 'w').write(s); print('PATCHED C OK')
