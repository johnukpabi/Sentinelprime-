import re,sys
B='/home/user/prime/app/src/'
def rep(f,a,b,n=1):
    s=open(B+f).read(); c=s.count(a)
    if c!=n: sys.exit(f'FAIL {f}: {c}x {a[:70]!r}')
    open(B+f,'w').write(s.replace(a,b))
# 1) ntfy: retry with back-off (shared host IP gets rate-limited) + stats
rep('lib/push.js',"function ntfyText(i) {",
"""/* v1.9.52c: ntfy retry — the host shares its IP, so ntfy.sh sometimes answers 429; try again (0s, 4s, 15s, 45s, 120s) */
const ntSt = { ok: 0, fail: 0, retried: 0, last: null, lastErr: null };
async function ntPost(body) {
  const waits = [0, 4000, 15000, 45000, 120000];
  for (let k = 0; k < waits.length; k++) {
    if (waits[k]) { ntSt.retried++; await new Promise(r => setTimeout(r, waits[k])); }
    try { const r = await fetch('https://ntfy.sh/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
      if (r.ok) { ntSt.ok++; ntSt.last = Date.now(); return true; }
      ntSt.lastErr = 'HTTP ' + r.status + ' @' + new Date().toISOString().slice(11, 16); if (r.status >= 400 && r.status < 500 && r.status !== 429) break;
    } catch (e) { ntSt.lastErr = String(e.message || e).slice(0, 60) + ' @' + new Date().toISOString().slice(11, 16); }
  }
  ntSt.fail++; console.log('[ntfy] gave up: ' + ntSt.lastErr); return false;
}
/* v1.9.52c: endpoints the push service said are dead (404/410) — a phone that sends one again is told to renew */
const dead = new Set();
function ntfyText(i) {""")
rep('lib/push.js',"""    const r = await fetch('https://ntfy.sh/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return r.ok;""","""    return await ntPost(body);""",2)
s=open(B+'lib/push.js').read()
a="if (topic) { try { const r = await fetch('https://ntfy.sh/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic, title: info.title, message: info.body, priority: info.p || 4, tags: [info.tag || 'crown'], click: ORIGIN ? ORIGIN + '/?tab=owner' : undefined }) }); nt = r.ok; } catch {} }"
assert s.count(a)==1, 'sendOwner ntfy'
s=s.replace(a,"if (topic) nt = await ntPost({ topic, title: info.title, message: info.body, priority: info.p || 4, tags: [info.tag || 'crown'], click: ORIGIN ? ORIGIN + '/?tab=owner' : undefined });")
# dead endpoints
a="function unsubscribe(endpoint) { subs = subs.filter(s => s.endpoint !== endpoint); save(); }"
assert s.count(a)==1
s=s.replace(a,"function unsubscribe(endpoint) { subs = subs.filter(s => s.endpoint !== endpoint); save(); }\nfunction gone(endpoint) { dead.add(endpoint); if (dead.size > 500) dead.delete(dead.values().next().value); unsubscribe(endpoint); }")
c=s.count("if (r.status === 404 || r.status === 410) unsubscribe(s.endpoint);"); assert c==4, c
s=s.replace("if (r.status === 404 || r.status === 410) unsubscribe(s.endpoint);","if (r.status === 404 || r.status === 410) gone(s.endpoint);")
a="function subscribe(sub, chatOnly) {\n  if (!sub || !sub.endpoint || !/^https:\\/\\//.test(sub.endpoint)) throw new Error('bad subscription');"
assert s.count(a)==1, 'subscribe head'
s=s.replace(a,a+"\n  if (dead.has(sub.endpoint)) return -1;   // v1.9.52c: dead subscription — the phone must make a new one")
a="module.exports = { setGate,"
s=s.replace(a,"module.exports = { ntStat: () => ({ ...ntSt }), has: ep => subs.some(s => s.endpoint === ep && s.key === keys.pub), setGate,",1)
open(B+'lib/push.js','w').write(s)
# 2) server: subscribe routes tell the phone to renew; owner payload shows push health; hello says if this phone is registered
rep('server.js',"if (url.pathname === '/api/push/subscribe') { Push.subscribe(body); return send(res, 200, { ok: true, phones: Push.count() }); }",
"if (url.pathname === '/api/push/subscribe') { if (Push.subscribe(body) === -1) return send(res, 200, { ok: false, renew: true }); return send(res, 200, { ok: true, phones: Push.count() }); }")
rep('server.js',"const body = await readBody(req); try { Push.subscribe(body); MB.addEndpoint(m, body.endpoint); send(res, 200, { ok: true, phones: 1 }); }",
"const body = await readBody(req); try { if (Push.subscribe(body) === -1) { send(res, 200, { ok: false, renew: true }); return true; } MB.addEndpoint(m, body.endpoint); send(res, 200, { ok: true, phones: 1 }); }")
rep('server.js',"topic: owner.topic, phones: owner.endpoints.length, pushOk: Push.count(),",
"topic: owner.topic, phones: owner.endpoints.length, pushOk: Push.count(), ownerLive: owner.endpoints.filter(e => Push.has(e)).length, ntfy: Push.ntStat(),")
rep('server.js',"const d = deviceHello(body); return send(res, 200, { ok: !!d, owner: isOwner, ctBk: isOwner ? CT.backupBlob(body.okey) : undefined });",
"const d = deviceHello(body); return send(res, 200, { ok: !!d, owner: isOwner, sub: isOwner && typeof body.endpoint === 'string' ? Push.has(body.endpoint) : undefined, ctBk: isOwner ? CT.backupBlob(body.okey) : undefined });")
# 3) app: renew a dead subscription automatically
rep('public/app.js',"  await post('api/push/subscribe', sub.toJSON()); LS.set('pushKey', key);\n",
"""  let sr = await post('api/push/subscribe', sub.toJSON());
  if (sr && sr.renew) { try { await sub.unsubscribe(); } catch {} sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(key) }); sr = await post('api/push/subscribe', sub.toJSON()); }   /* v1.9.52c: dead → new */
  LS.set('pushKey', key);
""")
rep('public/app.js',"const hr = await post('api/hello', b); if (owKey && hr && typeof hr.ctBk === 'string' && hr.ctBk) LS.set('ctBk', hr.ctBk);",
"const hr = await post('api/hello', b); if (owKey && hr && typeof hr.ctBk === 'string' && hr.ctBk) LS.set('ctBk', hr.ctBk); if (owKey && hr && hr.sub === false && b.endpoint && typeof Notification !== 'undefined' && Notification.permission === 'granted') ensureSubscribed(false).then(ok => { if (ok) setTimeout(hello, 1500); }).catch(() => {});   /* v1.9.52c: owner phone missing on server → register it again */")
# sw.js resubscribe: same renew handling
s=open(B+'public/sw.js').read(); print('sw subscribe lines:', s.count("fetch('/api/push/subscribe'"))
print('patched OK')
