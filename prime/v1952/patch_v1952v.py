# v1.9.52v — owner Nov 16: "Why am not getting forming signals and signals on my owner account other are getting theirs".
#   Live check: owner phones saved 1 · live 0 (members' phones live 3). All alerts go only to owner.endpoints + members with alerts (isLocked() is
#   always true), but an owner-session /api/push/subscribe (renewed / new phone subscription) was never added to owner.endpoints — only
#   /api/hello with the owner key in that phone's storage did that. Now every owner-session subscribe registers that phone as an owner phone,
#   dead owner endpoints are pruned, and owner phones never count as chat-only. Apply on v1952u.
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a[:80],s.count(a)); return s.replace(a,b)
p='app/src/server.js'; s=open(p).read(); assert 'v1.9.52v' not in s
A="      if (url.pathname === '/api/push/subscribe') { if (Push.subscribe(body) === -1) return send(res, 200, { ok: false, renew: true }); return send(res, 200, { ok: true, phones: Push.count() }); }"
s=rep(s,A,"""      if (url.pathname === '/api/push/subscribe') { if (Push.subscribe(body) === -1) return send(res, 200, { ok: false, renew: true });
        /* v1.9.52v: an owner-session phone is an OWNER phone → it gets every signal / forming alert (alerts go to owner phones + members) */
        if (req.who === 'owner' && body && typeof body.endpoint === 'string' && /^https:\\/\\//.test(body.endpoint)) { const ep = body.endpoint, had = owner.endpoints.includes(ep);
          owner.endpoints = owner.endpoints.filter(e => e !== ep && Push.has(e)).concat(ep).slice(-10); Push.ownerPhone && Push.ownerPhone(ep); if (!had) { say('SYS', '👑 Owner phone registered for alerts (' + owner.endpoints.length + ' owner phone' + (owner.endpoints.length > 1 ? 's' : '') + ')', null, 'ok'); } saveDev(); }
        return send(res, 200, { ok: true, phones: Push.count() }); }""")
open(p,'w').write(s)
q='app/src/lib/push.js'; t=open(q).read(); assert 'ownerPhone' not in t
t=rep(t,"module.exports = { ntStat:","function ownerPhone(ep) { const s = subs.find(x => x.endpoint === ep); if (s && s.chat) { s.chat = undefined; save(); } }   /* v1.9.52v: an owner phone is never chat-only */\nmodule.exports = { ownerPhone, ntStat:")
open(q,'w').write(t); print('v ok')
