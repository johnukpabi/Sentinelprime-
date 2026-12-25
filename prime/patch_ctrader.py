# Sentinel FX Prime v1.2: cTrader Open API auto-execution (owner-only, OFF by default). Idempotent-ish: asserts each anchor once.
import re
P='/home/user/prime/app/src/server.js'; s=open(P).read()
def rep(old,new,cnt=1):
    global s
    assert s.count(old)==cnt, (old[:80], s.count(old))
    s=s.replace(old,new)
# 1) create connector after the owner registry helpers
rep("function ownerEvent(ev) {",
"""const CT = require('./lib/ctrader').create({ dataDir: DATA, say: (tag, text, sym, lvl) => say(tag, text, sym, lvl), priceOf: sym => priceOf(sym), usdPerPtLot, BY,
  notifyOwner: (title, body) => Push.sendOwner({ title, body, tag: 'robot', p: 4 }, owner.endpoints, owner.topic).catch(() => {}) });   // v1.2 cTrader auto-execution (owner switch, OFF by default)
const originOf = req => process.env.PUBLIC_URL || (/^(localhost|127\\.)/.test(String(req.headers.host || '')) ? 'http://' : 'https://') + (req.headers['x-forwarded-host'] || req.headers.host || 'sentinel-fx-prime.onrender.com');
function ownerEvent(ev) {""")
# 2) new published live signal -> cTrader
rep("""        signals.push(s); saveSignals();
        say('SIG', `${s.grade === 'A+' ? '🔒' : s.grade === 'B+' ? '⭐' : '👁'} ${s.grade} ${s.route}""",
"""        signals.push(s); saveSignals();
        CT.onSignal(s, a);   // v1.2: copy the published signal to cTrader (only when the owner switched auto-trade ON)
        say('SIG', `${s.grade === 'A+' ? '🔒' : s.grade === 'B+' ? '⭐' : '👁'} ${s.grade} ${s.route}""")
# 3) Prime exit -> close broker position (non SL/TP exits only)
rep("""      if (s.traded) Push.sendAll({ id: s.id + '-x', sym: a.sym, dir: s.side, exit: true,""",
"""      CT.onSignalClosed(s);
      if (s.traded) Push.sendAll({ id: s.id + '-x', sym: a.sym, dir: s.side, exit: true,""")
# 4) owner API
rep("""        if (url.pathname === '/api/owner/settings') { if (typeof body.notifyNew""",
"""        if (url.pathname.startsWith('/api/owner/ctrader')) { saveDev(); return send(res, 200, { ct: await CT.ownerApi(url.pathname, body, body.key, originOf(req)) }); }
        if (url.pathname === '/api/owner/settings') { if (typeof body.notifyNew""")
rep("""        saveDev(); return send(res, 200, ownerPayload());
      }""","""        saveDev(); return send(res, 200, { ...ownerPayload(), ct: CT.status(body.key) });
      }""")
# 5) hello: restore from the owner's phone backup + hand back the fresh backup
rep("""        const d = deviceHello(body); return send(res, 200, { ok: !!d, owner: isOwner });""",
"""        if (isOwner && typeof body.ctBk === 'string') CT.restore(body.ctBk, body.okey);
        const d = deviceHello(body); return send(res, 200, { ok: !!d, owner: isOwner, ctBk: isOwner ? CT.backupBlob(body.okey) : undefined });""")
# 6) OAuth callback page (open while locked; protected by the one-time state)
rep("const LOCK_OPEN = new Set(['/SentinelFXPrime.apk',", "const LOCK_OPEN = new Set(['/ctrader/callback', '/SentinelFXPrime.apk',")
rep("""    if (url.pathname === '/api/health') return send(res, 200,""",
"""    if (url.pathname === '/ctrader/callback') {
      let ok = true, msg = '';
      try { await CT.oauthCallback(url.searchParams, originOf(req)); msg = 'cTrader is connected to Sentinel FX Prime. Auto-trade stays <b>OFF</b> until you switch it on in the owner panel.'; } catch (e) { ok = false; msg = 'Could not connect: ' + String(e.message).replace(/[<>&]/g, ''); }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>cTrader · Sentinel FX Prime</title><body style="background:#0b0b0c;color:#eee;font:16px system-ui;padding:28px;text-align:center"><div style="font-size:54px">${ok ? '✅' : '⚠️'}</div><h2 style="color:#f6cc4c">${ok ? 'Connected' : 'Not connected'}</h2><p style="line-height:1.5">${msg}</p><a href="/" style="display:inline-block;margin-top:14px;padding:12px 22px;border-radius:12px;background:#f6cc4c;color:#000;font-weight:700;text-decoration:none">Back to Sentinel FX Prime</a></body>`);
    }
    if (url.pathname === '/api/health') return send(res, 200,""")
open(P,'w').write(s); print('server.js patched')
