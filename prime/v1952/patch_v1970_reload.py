# v1.9.70 fix: v1.9.69 bumped the server build but not the page build -> every open page reloaded every few seconds
R='/home/user/prime/app/src/'
def rep(p,a,b,n=1):
    s=open(R+p).read(); c=s.count(a); assert c==n,(p,a[:60],c); s=s.replace(a,b); open(R+p,'w').write(s)
rep('server.js',"const PRIME_BUILD = '1.9.69';","const PRIME_BUILD = '1.9.70';")
rep('public/app.js',"(function () { const MINE = '1.9.49'; let pend = false;","(function () { const MINE = '1.9.70'; let pend = false, nb = '';   /* v1.9.70: reload at most ONCE per server build (no reload loop) */")
rep('public/app.js',"try { toast('⬆️ Updating Prime…'); } catch {} setTimeout(() => location.reload(), 700); } };","try { sessionStorage.setItem('sfx.rl', nb); } catch {} try { toast('⬆️ Updating Prime…'); } catch {} setTimeout(() => location.reload(), 700); } };")
rep('public/app.js',"if (j && j.b && j.b !== MINE) pend = true; } catch {} go(); };","if (j && j.b && j.b !== MINE) { let d = ''; try { d = sessionStorage.getItem('sfx.rl') || ''; } catch {} if (d !== j.b) { nb = j.b; pend = true; } } } catch {} go(); };")
print('ok')
# v1.9.70 Android app background alerts: the app's alert checker (no cookies) got 401 "locked" -> no alerts while the app was closed.
# Fix: remember the login of the Android app (WebView) per phone IP; the checker on that IP is treated as that same login (7 days).
rep('server.js',"""function lockGate(req, res, url) {      // returns true when the request was answered by the lock
  if (!isLocked() || LOCK_OPEN.has(url.pathname)) return false;
  if (isOwnerReq(req)) { req.who = 'owner'; return false; }
  const m = memOf(req); if (m) { req.who = 'member'; req.member = m; return false; }""","""const APKIP = new Map(), apkIp = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
function apkSeen(req) { try { const ua = String(req.headers['user-agent'] || ''); if (!/SentinelFXApp/.test(ua) || !req.headers.cookie) return; const ip = apkIp(req); if (!ip) return; APKIP.delete(ip); APKIP.set(ip, { ck: req.headers.cookie, at: Date.now() }); if (APKIP.size > 800) APKIP.delete(APKIP.keys().next().value); } catch {} }
function lockGate(req, res, url) {      // returns true when the request was answered by the lock
  if (!isLocked() || LOCK_OPEN.has(url.pathname)) return false;
  if (url.pathname === '/api/alerts' && !req.headers.cookie && /SentinelFX-Android/.test(String(req.headers['user-agent'] || ''))) { const e = APKIP.get(apkIp(req)); if (e && Date.now() - e.at < 7 * 864e5) req.headers.cookie = e.ck; }   /* v1.9.70 Android alert checker */
  if (isOwnerReq(req)) { req.who = 'owner'; apkSeen(req); return false; }
  const m = memOf(req); if (m) { req.who = 'member'; req.member = m; apkSeen(req); return false; }""")
print('apk alerts ok')
