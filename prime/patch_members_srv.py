# Prime v1.5 — server.js: member access codes, 70% locked by default, per-phone unlocks, member cTrader.
def sub(p, old, new, cnt=1):
    t = open(p).read(); assert t.count(old) == cnt, (old[:80], t.count(old)); open(p, 'w').write(t.replace(old, new)); print('ok', old[:50].replace('\n', ' '))
SV = '/home/user/prime/app/src/server.js'
sub(SV, "const CT = require('./lib/ctrader').create({ dataDir: DATA, say:", "const CT_OPT = { dataDir: DATA, say:")
sub(SV, "notifyOwner: (title, body) => Push.sendOwner({ title, body, tag: 'robot', p: 4 }, owner.endpoints, owner.topic).catch(() => {}) });   // v1.2",
 "notifyOwner: (title, body) => Push.sendOwner({ title, body, tag: 'robot', p: 4 }, owner.endpoints, owner.topic).catch(() => {}) };\n"
 "const CT = require('./lib/ctrader').create(CT_OPT);   // v1.2")
# members + member cTrader instances, right after the owner CT
sub(SV, "const originOf = req => process.env.PUBLIC_URL ||",
r"""// ───────── v1.5 MEMBERS (owner request Nov 10): access code per person, 1 code = 1 phone, ≈70% of the app locked until the owner unlocks it for that phone.
const MB = require('./lib/members').create({ dataDir: DATA });
const MCT = new Map();   // member id -> that member's own cTrader account (uses the owner's Open API app; the owner's account is never shared)
function memberCT(m, make) {
  let c = MCT.get(m.id); if (c || !make) return c || null;
  c = require('./lib/ctrader').create({ ...CT_OPT, say: () => {}, file: 'ctrader-' + m.id + '.json', member: true, sharedCreds: () => CT._st().creds,
    notifyOwner: (title, body) => Push.sendOwner({ title, body, tag: 'robot', p: 4 }, m.endpoints || [], null).catch(() => {}) });
  MCT.set(m.id, c); return c;
}
for (const m of MB.all()) { try { if (fs.existsSync(path.join(DATA, 'ctrader-' + m.id + '.json'))) memberCT(m, true); } catch {} }
const memberLive = m => !!m && !m.off && !MB.expired(m) && !!m.did;
function membersOnSignal(s, a) { for (const [id, c] of MCT) { const m = MB.all().find(x => x.id === id); if (memberLive(m) && MB.has(m, 'ctrader')) c.onSignal(s, a).then(() => MB.setCt(m, c.brief())).catch(() => {}); } }
function membersOnClosed(s) { for (const c of MCT.values()) c.onSignalClosed(s).catch(() => {}); }
const originOf = req => process.env.PUBLIC_URL ||""")
sub(SV, "      CT.onSignalClosed(s);", "      CT.onSignalClosed(s); membersOnClosed(s);")
sub(SV, "        CT.onSignal(s, a);   // v1.2", "        CT.onSignal(s, a); membersOnSignal(s, a);   // v1.2 owner · v1.5 members with the cTrader section unlocked")
# push: owner + members with alerts unlocked
sub(SV, "Push.setGate(() => isLocked() ? { endpoints: owner.endpoints || [], topic: owner.topic || null } : null);",
 "Push.setGate(() => isLocked() ? { endpoints: [...(owner.endpoints || []), ...MB.alertEndpoints()], topic: owner.topic || null } : null);   // v1.5: + members with Push alerts unlocked (web push only; the ntfy topic stays the owner's)")
# lock gate: owner OR member
sub(SV, """function lockGate(req, res, url) {      // returns true when the request was answered by the lock
  if (!isLocked() || LOCK_OPEN.has(url.pathname) || isOwnerReq(req)) return false;
  if (url.pathname.startsWith('/api/')) { send(res, 401, { error: 'locked', locked: true }); return true; }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(LOCK_PAGE); return true;
}""", r"""const MEM_COOKIE = 'sfx_mem';
function lockGate(req, res, url) {      // returns true when the request was answered by the lock
  if (!isLocked() || LOCK_OPEN.has(url.pathname)) return false;
  if (isOwnerReq(req)) { req.who = 'owner'; return false; }
  const m = MB.fromCookie(cookieOf(req, MEM_COOKIE)); if (m) { req.who = 'member'; req.member = m; return false; }
  if (url.pathname.startsWith('/api/')) { send(res, 401, { error: 'locked', locked: true }); return true; }
  const why = MB.whyInvalid(cookieOf(req, MEM_COOKIE)).replace(/[<>&"]/g, '');
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(LOCK_PAGE2.replace('%%WHY%%', why)); return true;
}
// v1.5 lock page: members log in with the access code the owner gave them (locks to this phone); the owner uses the password.
const LOCK_PAGE2 = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#05090f"><title>Sentinel FX Prime · Login</title><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icon-192.png"></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#05090f;color:#e6edf5;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif">
<form id="f" style="width:min(350px,88vw);background:#0b1520;border:1px solid #6b571d;border-radius:14px;padding:26px 22px;text-align:center;box-shadow:0 10px 40px #0008">
<div style="font-size:34px">🔐</div><h1 style="font-size:19px;letter-spacing:.06em;margin:8px 0 4px;color:#f6cc4c">SENTINEL FX PRIME</h1>
<p id="sub" style="margin:0 0 16px;color:#8ea4b8;font-size:13.5px;line-height:1.45">Enter the access code you got from the owner. A code works on <b>one phone only</b>.</p>
<p id="why" style="margin:0 0 12px;color:#fca5a5;font-size:13px">%%WHY%%</p>
<input id="k" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="GB-XXXX-XXXX" style="box-sizing:border-box;width:100%;padding:12px 14px;border-radius:9px;border:1px solid #2a3a4a;background:#05090f;color:#fff;font-size:17px;letter-spacing:.08em;text-align:center;text-transform:uppercase">
<button style="margin-top:12px;width:100%;padding:12px;border:0;border-radius:9px;background:#f6cc4c;color:#1a1300;font-weight:700;font-size:15px;letter-spacing:.04em">LOG IN</button>
<p id="m" style="min-height:18px;margin:12px 0 0;color:#fca5a5;font-size:13px"></p>
<a id="sw" href="#" style="display:inline-block;margin-top:10px;color:#6b7f93;font-size:12px">Owner login</a></form>
<script>
const f=document.getElementById('f'),k=document.getElementById('k'),m=document.getElementById('m'),sw=document.getElementById('sw'),sub=document.getElementById('sub');let own=false;
const L={g:(x,d)=>{try{const v=localStorage.getItem('sfx.'+x);return v==null?d:JSON.parse(v)}catch(e){return d}},s:(x,v)=>{try{localStorage.setItem('sfx.'+x,JSON.stringify(v))}catch(e){}}};
let did=L.g('did','');if(!did){const a=new Uint8Array(12);(self.crypto||{}).getRandomValues?crypto.getRandomValues(a):a.forEach((_,i)=>a[i]=Math.random()*256|0);did='d'+Array.from(a,b=>b.toString(16).padStart(2,'0')).join('');L.s('did',did);L.s('didFirst',Date.now())}
sw.onclick=e=>{e.preventDefault();own=!own;k.value='';k.type=own?'password':'text';k.placeholder=own?'Owner password':'GB-XXXX-XXXX';k.style.textTransform=own?'none':'uppercase';k.style.letterSpacing=own?'0':'.08em';sub.textContent=own?'Owner access.':'Enter the access code you got from the owner. A code works on one phone only.';sw.textContent=own?'I have an access code':'Owner login';m.textContent=''};
async function go(v,auto,isOwn){m.style.color='#8ea4b8';m.textContent='Checking…';
 try{const r=await fetch('/api/unlock',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(isOwn?{key:v}:{code:v,did})});const j=await r.json().catch(()=>({}));
  if(r.ok&&j.ok){L.s(isOwn?'owKey':'memCode',v);m.style.color='#86efac';m.textContent=isOwn?'Welcome back.':'Welcome'+(j.name?', '+j.name:'')+'.';location.replace(location.pathname+location.search);return}
  if(auto&&!isOwn&&r.status===403)L.s('memCode','');m.style.color='#fca5a5';m.textContent=auto&&isOwn?'':(j.error||'Wrong code');}catch(e){m.style.color='#fca5a5';m.textContent='No connection — try again';}}
f.onsubmit=e=>{e.preventDefault();const v=k.value.trim();if(v)go(v,false,own)};
const so=L.g('owKey',''),sm=L.g('memCode','');if(so)go(so,true,true);else if(sm&&!document.getElementById('why').textContent)go(sm,true,false);
</script></body></html>`;""")
# unlock: member code path
sub(SV, "  const body = await readBody(req), key = typeof body.key === 'string' ? body.key.trim() : '';\n",
r"""  const body = await readBody(req), key = typeof body.key === 'string' ? body.key.trim() : '';
  if (typeof body.code === 'string' && body.code.trim()) {   // v1.5 member login: the code locks to this phone
    const r = MB.login(body.code, String(body.did || ''), req.headers['user-agent']);
    if (!r.ok) { if (/Wrong/.test(r.error)) { f.n++; if (f.n >= 6) { f.until = Date.now() + 15 * 60e3; f.n = 0; } lockFails.set(ip, f); } return send(res, 403, { error: r.error }); }
    lockFails.delete(ip);
    if (r.first) { ownerEvent({ kind: 'member', name: r.m.name, phone: r.m.phone }); Push.sendOwner({ title: '🎟 New phone logged in', body: `${r.m.name} · ${r.m.phone} · code ${r.m.code}. Unlock more sections in Owner panel → Member access.`, tag: 'crown', p: 4 }, owner.endpoints, owner.topic).catch(() => {}); }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Set-Cookie': `${MEM_COOKIE}=${encodeURIComponent(r.m.code + '|' + r.m.did)}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax` });
    return res.end(JSON.stringify({ ok: true, name: r.m.name }));
  }
""")
# route: member gate right after the lock gate
sub(SV, "  if (lockGate(req, res, url)) return;\n", "  if (lockGate(req, res, url)) return;\n  if (req.who === 'member' && await memberGate(req, res, url)) return;\n")
sub(SV, "const server = http.createServer(async (req, res) => {",
r"""// v1.5 member gate: locked sections are refused by the SERVER (not just hidden in the app); owner-only actions are blocked.
const FEAT_GET = { '/api/forming': 'forming', '/api/reversals': 'reversal', '/api/news': 'news', '/api/alchemist': 'analysis', '/api/fvg': 'analysis', '/api/topdown': 'analysis', '/api/signals': 'signal', '/api/alerts': 'signal', '/api/push/latest': 'signal' };
const OWNER_ONLY = new Set(['/api/settings', '/api/markets', '/api/star', '/api/scanall', '/api/retry', '/api/signal/be', '/api/signal/close', '/api/push/test', '/api/restore']);
const mePayload = m => ({ owner: false, name: m.name, code: m.code, exp: m.exp || null, feats: m.feats || [], all: MB.FEATS, phone: m.phone || null });
function memberDesk(m) {
  const d = desk(), H = k => MB.has(m, k);
  const o = { ...d, member: true, console: (d.console || []).filter(l => l.tag !== 'CT' && !/cTrader|owner/i.test(String(l.text || ''))), push: { phones: 0, ntfy: null } };
  if (!H('signal')) { o.signals = []; o.openCount = 0; o.openTraded = 0; }
  if (!H('stats')) { o.stats = { live: stats([]), bt: stats([]) }; o.curve = []; }
  if (!H('analysis')) o.td = null;
  return o;
}
function memberMarket(m, p) {
  if (!p || p.pending) return p; const o = { ...p };
  if (!MB.has(m, 'forming')) { o.plans = (o.plans || []).filter(x => !x.provisional); o.planNote = '🔒 Forming plans are locked by the owner.'; }
  if (!MB.has(m, 'signal')) { o.sigs = []; o.plans = (o.plans || []).filter(x => x.provisional); }
  return o;
}
async function memberGate(req, res, url) {
  const m = req.member, p = url.pathname;
  if (p === '/api/me') { send(res, 200, mePayload(m)); return true; }
  if (req.method === 'GET' && FEAT_GET[p] && !MB.has(m, FEAT_GET[p])) { send(res, 403, { error: '🔒 Locked by the owner', locked: FEAT_GET[p] }); return true; }
  if (req.method === 'POST' && (OWNER_ONLY.has(p) || p.startsWith('/api/owner/'))) { send(res, 403, { error: 'Owner only' }); return true; }
  if (p === '/api/desk') { send(res, 200, memberDesk(m)); return true; }
  if (p === '/api/market') { const mp = marketPayload(url.searchParams.get('sym') || 'EURUSD', url.searchParams.get('tf') || '5m'); mp ? send(res, 200, memberMarket(m, mp)) : send(res, 404, { error: 'unknown market' }); return true; }
  if (p === '/api/push/subscribe' && req.method === 'POST') {
    if (!MB.has(m, 'alerts')) { send(res, 403, { error: '🔒 Push alerts are locked by the owner', locked: 'alerts' }); return true; }
    const body = await readBody(req); try { Push.subscribe(body); MB.addEndpoint(m, body.endpoint); send(res, 200, { ok: true, phones: 1 }); } catch (e) { send(res, 400, { error: e.message }); } return true;
  }
  if (p.startsWith('/api/me/ctrader') && req.method === 'POST') {
    if (!MB.has(m, 'ctrader')) { send(res, 403, { error: '🔒 cTrader auto-trade is locked by the owner', locked: 'ctrader' }); return true; }
    const body = await readBody(req), c = memberCT(m, true);
    const r = await c.ownerApi(p.replace('/api/me/ctrader', '/api/owner/ctrader'), body, null); MB.setCt(m, c.brief());
    send(res, 200, { ct: { ...r, bk: null } }); return true;
  }
  return false;
}

const server = http.createServer(async (req, res) => {""")
# owner /api/me + callback routing
sub(SV, "    if (url.pathname === '/api/desk') return send(res, 200, desk());",
 "    if (url.pathname === '/api/me') return send(res, 200, { owner: req.who === 'owner', all: MB.FEATS });\n    if (url.pathname === '/api/desk') return send(res, 200, desk());")
sub(SV, "try { await CT.oauthCallback(url.searchParams, originOf(req)); msg = 'cTrader is connected to Sentinel FX Prime. Auto-trade stays <b>OFF</b> until you switch it on in the owner panel.'; }",
 "try { const inst = await require('./lib/ctrader').routeCallback(url.searchParams); for (const [id, c] of MCT) if (c === inst) { const mm = MB.all().find(x => x.id === id); if (mm) MB.setCt(mm, c.brief()); } msg = 'cTrader is connected to Sentinel FX Prime. Auto-trade stays <b>OFF</b> until you switch it on in the app.'; }")
# owner members API
sub(SV, "        if (url.pathname === '/api/owner/settings') {",
r"""        if (url.pathname === '/api/owner/members') {   // v1.5 access codes
          let r = {}; try { r = MB.ownerOp(String(body.op || 'list'), body); } catch (e) { r = { error: e.message }; }
          if (r.deleted) { const c = MCT.get(r.deleted); if (c) { c.destroy(true); MCT.delete(r.deleted); } }
          return send(res, 200, { ...r, members: MB.list().map(x => { const c = MCT.get(x.id); return { ...x, ct: c ? c.brief() : null }; }), feats: MB.FEATS, defFeats: MB.defFeats() });
        }
        if (url.pathname === '/api/owner/settings') {""")
sub(SV, "      if (url.pathname === '/api/push/unsubscribe') { Push.unsubscribe(body);", "      if (url.pathname === '/api/push/unsubscribe') { Push.unsubscribe(body); MB.dropEndpoint(body.endpoint);")
P = '/home/user/prime/app/src/lib/push.js'
sub(P, "subs = subs.slice(-50);", "subs = subs.slice(-400);   // v1.5 members")
