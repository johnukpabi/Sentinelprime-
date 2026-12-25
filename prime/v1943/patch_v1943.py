# Prime v1.9.43 👤 email + password accounts (owner Nov 14). Simple:
#  • Anyone: Create account (email + password) → 6-digit email code (Brevo, when the owner set it up) → FREE = 📒 Forming up to 30% formed only.
#  • Access code entered ONCE in the app → unlocks what the code allows; the code stays on that ONE phone. 1 account = 1 phone at a time.
#  • Owner: 🔔 push + ✉️ email on every sign-up · resets passwords · Accounts list · email box (Brevo key never leaves the server).
#  • Old code-only login still works for existing members.
import sys, shutil
R = '/home/user/prime/app/src/'
def rd(f): return open(R + f, encoding='utf-8').read()
def wr(f, s): open(R + f, 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1, f=''):
    c = s.count(a)
    if c != n: sys.exit('COUNT %s %d!=%d: %r' % (f, c, n, a[:100]))
    return s.replace(a, b)
shutil.copy('/home/user/prime/v1943/accounts.js', R + 'lib/accounts.js')
shutil.copy('/home/user/prime/v1943/mailer.js', R + 'lib/mailer.js')

# ── members.js: link a code to an account (code stays on one phone)
M = 'lib/members.js'; m = rd(M)
m = rep(m, "  const setCt = (m, ct) =>", """  /* v1.9.43 accounts: the code is linked to ONE account and stays on ONE phone */
  function linkAcc(code, a) {
    const m = byCode(code);
    if (!m) return { error: 'Wrong access code' };
    if (m.off) return { error: 'This access code is paused by the owner' };
    if (expired(m)) return { error: 'This access code has expired — ask the owner to renew it' };
    if (m.acc && m.acc !== a.id) return { error: 'This code is already used by another account' };
    if (m.did && m.did !== a.did) return { error: 'This code is already used on another phone. Ask the owner to reset it.' };
    const first = !m.did; m.acc = a.id; m.email = a.email;
    if (first) { m.did = a.did; m.boundAt = Date.now(); m.phone = a.phone || null; }
    m.last = Date.now(); save(); return { ok: true, m, first };
  }
  function ofAcc(a) {   // → { m } when the linked code works on this phone, else { why }
    if (!a || !a.code) return {}; const m = byCode(a.code);
    if (!m || m.acc !== a.id) return { why: 'Your access code was removed by the owner.' };
    if (m.off) return { why: 'Your access code is paused by the owner.' };
    if (expired(m)) return { why: 'Your access code has expired — ask the owner to renew it.' };
    if (!m.did) { m.did = a.did; m.boundAt = Date.now(); m.phone = a.phone || null; save(); }
    if (m.did !== a.did) return { why: `Your access code works on your other phone (${m.phone || 'first phone'}). Ask the owner to move it to this phone.` };
    if (Date.now() - (m.last || 0) > 5 * 60e3) { m.last = Date.now(); save(true); }
    return { m };
  }
  function unlinkAcc(code) { const m = byCode(code); if (m) { m.acc = null; m.email = null; save(); } }
  const setCt = (m, ct) =>""", f=M)
m = rep(m, "phone: m.phone || null, boundAt: m.boundAt || null,", "phone: m.phone || null, email: m.email || null, boundAt: m.boundAt || null,", f=M)
m = rep(m, "  return { FEATS, login, fromCookie,", "  return { linkAcc, ofAcc, unlinkAcc, byCode, FEATS, login, fromCookie,", f=M)
wr(M, m)

# ── server.js
S = 'server.js'; t = rd(S)
t = rep(t, "const MB = require('./lib/members').create({ dataDir: DATA });",
  "const MB = require('./lib/members').create({ dataDir: DATA });\n"
  "const ACC = require('./lib/accounts').create({ dataDir: DATA });   /* v1.9.43 email + password accounts */\n"
  "const MAIL = require('./lib/mailer').create({ dataDir: DATA, log: m => console.log(m) });", f=S)
t = rep(t, "const MEM_COOKIE = 'sfx_mem';\n",
  "const MEM_COOKIE = 'sfx_mem', ACC_COOKIE = 'sfx_acc';\n"
  "/* v1.9.43 who is this phone: old code login → account with a working code → FREE account (Forming preview only) */\n"
  "function memOf(req) {\n"
  "  const m = MB.fromCookie(cookieOf(req, MEM_COOKIE)); if (m) return m;\n"
  "  const a = ACC.fromCookie(cookieOf(req, ACC_COOKIE)); if (!a) return null;\n"
  "  const needVer = MAIL.ready() && !a.ver, o = needVer ? {} : MB.ofAcc(a);\n"
  "  if (o.m) { Object.defineProperty(o.m, '_acc', { value: a, configurable: true, writable: true, enumerable: false }); return o.m; }   /* never saved into members.json */\n"
  "  return { id: 'a:' + a.id, free: true, needVer, _acc: a, name: a.email.split('@')[0], email: a.email, code: null, feats: [], endpoints: [], why: o.why || '' };\n"
  "}\n", f=S)
t = rep(t, "  const m = MB.fromCookie(cookieOf(req, MEM_COOKIE)); if (m) { req.who = 'member'; req.member = m; return false; }",
  "  const m = memOf(req); if (m) { req.who = 'member'; req.member = m; return false; }", f=S)
t = rep(t, "  const why = MB.whyInvalid(cookieOf(req, MEM_COOKIE)).replace(/[<>&\"]/g, '');",
  "  const why = (MB.whyInvalid(cookieOf(req, MEM_COOKIE)) || ACC.whyInvalid(cookieOf(req, ACC_COOKIE))).replace(/[<>&\"]/g, '');", f=S)
t = rep(t, "const own = isOwnerReq(req), m = own ? null : MB.fromCookie(cookieOf(req, MEM_COOKIE)), who = own ? 'owner' : m ? 'member' : 'visitor';",
  "const own = isOwnerReq(req), m = own ? null : memOf(req), who = own ? 'owner' : m ? 'member' : 'visitor';", f=S)

# lock page: Log in / Create account (email + password) · old code login and owner login stay as small links
old_form_start = '<p id="sub" style="margin:0 0 16px;color:#8ea4b8;font-size:13.5px;line-height:1.45">Enter the access code you got from the owner. A code works on <b>one phone only</b>.</p>'
t = rep(t, old_form_start,
  '<p id="sub" style="margin:0 0 16px;color:#8ea4b8;font-size:13.5px;line-height:1.45">Log in with your email and password.</p>', f=S)
t = rep(t, '<input id="k" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="GB-XXXX-XXXX" style="box-sizing:border-box;width:100%;padding:12px 14px;border-radius:9px;border:1px solid #2a3a4a;background:#05090f;color:#fff;font-size:17px;letter-spacing:.08em;text-align:center;text-transform:uppercase">',
  '<input id="em" type="email" autocomplete="email" inputmode="email" placeholder="Email" style="box-sizing:border-box;width:100%;padding:12px 14px;border-radius:9px;border:1px solid #2a3a4a;background:#05090f;color:#fff;font-size:16px;margin-bottom:10px">'
  '<input id="pw" type="password" autocomplete="current-password" placeholder="Password" style="box-sizing:border-box;width:100%;padding:12px 14px;border-radius:9px;border:1px solid #2a3a4a;background:#05090f;color:#fff;font-size:16px">'
  '<input id="pw2" type="password" autocomplete="new-password" placeholder="Type the password again" style="display:none;box-sizing:border-box;width:100%;padding:12px 14px;border-radius:9px;border:1px solid #2a3a4a;background:#05090f;color:#fff;font-size:16px;margin-top:10px">'
  '<input id="k" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="GB-XXXX-XXXX" style="display:none;box-sizing:border-box;width:100%;padding:12px 14px;border-radius:9px;border:1px solid #2a3a4a;background:#05090f;color:#fff;font-size:17px;letter-spacing:.08em;text-align:center;text-transform:uppercase">', f=S)
t = rep(t, '<button style="margin-top:12px;width:100%;padding:12px;border:0;border-radius:9px;background:#f6cc4c;color:#1a1300;font-weight:700;font-size:15px;letter-spacing:.04em">LOG IN</button>\n<p id="m"',
  '<button id="go" style="margin-top:12px;width:100%;padding:12px;border:0;border-radius:9px;background:#f6cc4c;color:#1a1300;font-weight:700;font-size:15px;letter-spacing:.04em">LOG IN</button>\n'
  '<button id="sg" type="button" style="margin-top:10px;width:100%;padding:11px;border:1px solid #6b571d;border-radius:9px;background:transparent;color:#f6cc4c;font-weight:700;font-size:14px">Create a free account</button>\n<p id="m"', f=S)
t = rep(t, '<a id="sw" href="#" style="display:inline-block;margin-top:10px;color:#6b7f93;font-size:12px">Owner login</a></form>',
  '<p style="margin:12px 0 0;color:#6b7f93;font-size:11.5px;line-height:1.45">Forgot your password? Message the owner to reset it.</p>'
  '<a id="oc" href="#" style="display:inline-block;margin-top:8px;color:#6b7f93;font-size:12px">I only have an access code</a> · <a id="sw" href="#" style="display:inline-block;margin-top:8px;color:#6b7f93;font-size:12px">Owner login</a></form>', f=S)
# replace the page script's mode switch + go()
t = rep(t, "const f=document.getElementById('f'),k=document.getElementById('k'),m=document.getElementById('m'),sw=document.getElementById('sw'),sub=document.getElementById('sub');let own=false;",
  "const f=document.getElementById('f'),k=document.getElementById('k'),m=document.getElementById('m'),sw=document.getElementById('sw'),sub=document.getElementById('sub'),E=i=>document.getElementById(i);let own=false,mode='login';", f=S)
i0 = t.find("sw.onclick=e=>{e.preventDefault();own=!own;")
i1 = t.find("\n", i0)
assert i0 > 0
t = t[:i0] + ("function setMode(x){mode=x;own=x==='owner';const acc=x==='login'||x==='signup';E('em').style.display=acc?'':'none';E('pw').style.display=acc?'':'none';E('pw2').style.display=x==='signup'?'':'none';"
  "E('pw').autocomplete=x==='signup'?'new-password':'current-password';k.style.display=acc?'none':'';k.value='';k.type=own?'password':'text';k.placeholder=own?'Owner password':'GB-XXXX-XXXX';k.style.textTransform=own?'none':'uppercase';k.style.letterSpacing=own?'0':'.08em';"
  "sub.textContent=x==='signup'?'Create your free account. You get the 📒 Forming preview for free; your access code unlocks the rest.':x==='login'?'Log in with your email and password.':own?'Owner access.':'Enter the access code you got from the owner. A code works on one phone only.';"
  "E('go').textContent=x==='signup'?'CREATE ACCOUNT':'LOG IN';E('sg').textContent=x==='login'?'Create a free account':'Back to log in';sw.textContent=own?'Member login':'Owner login';m.textContent=''}\n"
  "sw.onclick=e=>{e.preventDefault();setMode(own?'login':'owner')};E('oc').onclick=e=>{e.preventDefault();setMode(mode==='code'?'login':'code')};E('sg').onclick=()=>setMode(mode==='login'?'signup':'login');\n"
  "async function goAcc(){const em=E('em').value.trim(),pw=E('pw').value;if(!em||!pw){m.style.color='#fca5a5';m.textContent='Enter your email and password';return}if(mode==='signup'&&pw!==E('pw2').value){m.style.color='#fca5a5';m.textContent='The two passwords are not the same';return}"
  "m.style.color='#8ea4b8';m.textContent=mode==='signup'?'Creating your account…':'Checking…';try{const r=await fetch('/api/unlock',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({op:mode,email:em,pw,did})});const j=await r.json().catch(()=>({}));"
  "if(r.ok&&j.ok){L.s('memCode','');m.style.color='#86efac';m.textContent=mode==='signup'?'Account created.':'Welcome back.';location.replace(location.pathname+location.search);return}m.style.color='#fca5a5';m.textContent=j.error||'Try again';}catch(e){m.style.color='#fca5a5';m.textContent='No connection — try again';}}"
  ) + t[i1:]
t = rep(t, "f.onsubmit=e=>{e.preventDefault();const v=k.value.trim();if(v)go(v,false,own)};",
  "f.onsubmit=e=>{e.preventDefault();if(mode==='login'||mode==='signup')return goAcc();const v=k.value.trim();if(v)go(v,false,own)};", f=S)

# /api/unlock: account sign-up + log-in
t = rep(t, "  if (typeof body.code === 'string' && body.code.trim()) {   // v1.5 member login: the code locks to this phone",
  """  if (body.op === 'signup' || body.op === 'login') {   // v1.9.43 email + password
    const did = String(body.did || ''), ua = req.headers['user-agent'];
    if (body.op === 'signup') { const k = 'su|' + ip, s = lockFails.get(k) || { n: 0, until: Date.now() + 864e5 }; if (s.until < Date.now()) { s.n = 0; s.until = Date.now() + 864e5; } if (s.n >= 5) return send(res, 429, { error: 'Too many new accounts from this network today' }); }
    const r = body.op === 'signup' ? ACC.signup(body.email, body.pw, did, ua) : ACC.login(body.email, body.pw, did, ua);
    if (!r.ok) { if (r.bad) { f.n++; if (f.n >= 8) { f.until = Date.now() + 15 * 60e3; f.n = 0; } lockFails.set(ip, f); } return send(res, 403, { error: r.error }); }
    lockFails.delete(ip);
    if (body.op === 'signup') { const k = 'su|' + ip, s = lockFails.get(k) || { n: 0, until: Date.now() + 864e5 }; s.n++; lockFails.set(k, s);
      if (MAIL.ready()) { const v = ACC.newVerify(r.a); if (v.code) MAIL.sendCode(r.a.email, v.code).catch(() => {}); }
      const wat = new Date(Date.now() + 3600e3).toISOString().slice(0, 16).replace('T', ' ') + ' WAT';
      ownerEvent({ kind: 'member', name: '👤 ' + r.a.email, phone: r.a.phone });
      Push.sendOwner({ title: '👤 New sign-up', body: `${r.a.email} · ${r.a.phone} · ${ACC.count()} accounts. Free = Forming preview. Give them an access code to unlock more.`, tag: 'crown', p: 4 }, owner.endpoints, owner.topic).catch(() => {});
      MAIL.notifyOwner('👤 New Prime sign-up: ' + r.a.email, ['New account: ' + r.a.email, 'Phone: ' + r.a.phone, 'Time: ' + wat, 'Total accounts: ' + ACC.count(), '', 'They see the free 📒 Forming preview. Send them an access code to unlock more.']);
    }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Set-Cookie': [`${ACC_COOKIE}=${encodeURIComponent(r.cookie)}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`, `${MEM_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`] });
    return res.end(JSON.stringify({ ok: true, verify: MAIL.ready() && !r.a.ver }));
  }
  if (typeof body.code === 'string' && body.code.trim()) {   // v1.5 member login: the code locks to this phone""", f=S)

# member gate: FREE accounts get a whitelist; accounts can verify / add a code; log out clears the account too
t = rep(t, "  const m = req.member, p = url.pathname;\n  if (p === '/api/me') { send(res, 200, mePayload(m)); return true; }\n  if (p === '/api/me/logout') { res.writeHead(200, { 'Content-Type': 'application/json', 'Set-Cookie': `${MEM_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` }); res.end('{\"ok\":true}'); return true; }",
  """  const m = req.member, p = url.pathname;
  if (p === '/api/me') { send(res, 200, m.free ? freeMe(m) : { ...mePayload(m), email: m._acc ? m._acc.email : null }); return true; }
  if (p === '/api/me/logout') { if (m._acc) ACC.logout(m._acc); res.writeHead(200, { 'Content-Type': 'application/json', 'Set-Cookie': [`${MEM_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`, `${ACC_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`] }); res.end('{"ok":true}'); return true; }
  if (m._acc && p === '/api/account/verify' && req.method === 'POST') {   // ✉️ 6-digit email code
    const b = await readBody(req), a = m._acc;
    if (b.op === 'send') { if (!MAIL.ready()) { send(res, 200, { ok: true, skip: true }); return true; } const v = ACC.newVerify(a); if (v.error) { send(res, 429, { error: v.error }); return true; }
      try { await MAIL.sendCode(a.email, v.code); send(res, 200, { ok: true, sent: a.email }); } catch (e) { send(res, 503, { error: 'Could not send the email right now — try again later' }); } return true; }
    const r = ACC.checkVerify(a, b.code); r.ok ? send(res, 200, { ok: true }) : send(res, 403, { error: r.error }); return true;
  }
  const isApi = p.startsWith('/api/') || p.startsWith('/gs/');   /* pages, scripts and icons always load */
  if (m.free && m.needVer && isApi) { send(res, 403, { error: '✉️ Check your email first', locked: 'verify' }); return true; }
  if (m._acc && p === '/api/account/code' && req.method === 'POST') {   // 🔑 access code ONCE → unlock (stays on this phone)
    const b = await readBody(req), a = m._acc, ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(), f = lockFails.get('ac|' + ip) || { n: 0, until: 0 };
    if (f.until > Date.now()) { send(res, 429, { error: 'Too many wrong codes — try again in 15 min' }); return true; }
    if (!m.free) { send(res, 200, { ok: true, already: true }); return true; }
    if (a.code) { const old = MB.byCode(a.code); if (old && old.acc === a.id) { send(res, 403, { error: m.why || 'Your account already has a code — ask the owner' }); return true; } }
    const r = MB.linkAcc(String(b.code || ''), a);
    if (!r.ok) { if (/Wrong/.test(r.error)) { f.n++; if (f.n >= 6) { f.until = Date.now() + 15 * 60e3; f.n = 0; } lockFails.set('ac|' + ip, f); } send(res, 403, { error: r.error }); return true; }
    lockFails.delete('ac|' + ip); ACC.setCode(a, r.m.code);
    ownerEvent({ kind: 'member', name: r.m.name + ' · ' + a.email, phone: a.phone });
    Push.sendOwner({ title: '🎟 Access code used', body: `${a.email} unlocked with ${r.m.code} (${r.m.name}) · ${a.phone}. Change sections in Owner panel → Member access.`, tag: 'crown', p: 4 }, owner.endpoints, owner.topic).catch(() => {});
    MAIL.notifyOwner('🎟 Access code used: ' + a.email, ['Account: ' + a.email, 'Code: ' + r.m.code + ' (' + r.m.name + ')', 'Phone: ' + a.phone]);
    send(res, 200, { ok: true, name: r.m.name }); return true;
  }
  if (m.free && isApi) {   // FREE = 📒 Forming preview only
    if (p === '/api/forming' && req.method === 'GET') { send(res, 200, freeForming(formingPayload())); return true; }
    if (p === '/api/desk') { send(res, 200, freeDesk(m)); return true; }
    if (p === '/api/market') { const mp = marketPayload(url.searchParams.get('sym') || 'EURUSD', url.searchParams.get('tf') || '5m'); if (!mp || mp.pending) { mp ? send(res, 200, mp) : send(res, 404, { error: 'unknown market' }); return true; } send(res, 200, { ...mp, plans: [], sigs: [], mlock: { q: null, band: '', pct: null, free: true } }); return true; }
    send(res, 403, { error: '🔑 Enter your access code to unlock this', locked: 'code' }); return true;
  }""", f=S)
t = rep(t, "async function memberGate(req, res, url) {",
  """/* v1.9.43 FREE accounts: only setups still early (under the owner's % limit, default 30%) are shown; everything else is a 🔒 card */
function freeMe(m) { return { owner: false, free: true, needVer: !!m.needVer, mailOn: MAIL.ready(), email: m.email, name: m.name, code: null, exp: null, feats: [], all: MB.FEATS, phone: m._acc ? m._acc.phone : null, pvLow: PV_LOW, freePct: ACC.freePct(), why: m.why || '' }; }
function freeForming(p) {
  const lim = ACC.freePct(); let n = 0;
  const markets = p.markets.map(x => { const o = { ...x, rv: null, open: null, block: null, af: null }, f = x.f, pc = f && f.pct != null ? Math.round(+f.pct) : null;
    if (f && f.d && !['closed', 'off'].includes(f.stage) && (pc == null || pc >= lim)) { n++; return { ...lockStub(x, { q: null, band: '', pct: pc }, `Forming setup · ${pc == null ? '?' : pc}% formed`), at: x.at, today: x.today, open: null, block: null, f: null, rv: null, af: null }; }
    return o; });
  return { ...p, markets, preview: { strongLocked: n, low: PV_LOW, free: true, freePct: lim } };
}
function freeDesk(m) {
  const d = memberDesk({ feats: [] });
  return { ...d, free: true, signals: [], lockedSigs: [], stats: { live: stats([]), bt: stats([]) }, curve: [], td: null, console: [], equity: 0, openCount: 0, openTraded: 0, markets: d.markets.map(x => ({ ...x, q: null, rev: null, mlock: null })) };
}
async function memberGate(req, res, url) {""", f=S)
# owner: accounts + email
t = rep(t, "        if (url.pathname === '/api/owner/formlog') {",
  """        if (url.pathname === '/api/owner/accounts') {   // v1.9.43 👤 accounts + ✉️ email
          let r = {}; try {
            if (body.op === 'mail') r = await MAIL.ownerSet(body.mail || {});
            else { r = ACC.ownerOp(String(body.op || 'list'), body); if (r.code && (body.op === 'delete' || body.op === 'unlink')) MB.unlinkAcc(r.code); if (r.unlinked) MB.unlinkAcc(r.unlinked); }
          } catch (e) { r = { error: e.message }; }
          return send(res, 200, { ...r, accounts: ACC.list(), freePct: ACC.freePct(), mail: MAIL.view() });
        }
        if (url.pathname === '/api/owner/formlog') {""", f=S)
t = rep(t, "PRIME_BUILD = '1.9.42';", "PRIME_BUILD = '1.9.43';", f=S)
wr(S, t)
print('server ok')

# ── app.js
A = 'public/app.js'; a = rd(A)
a = rep(a, "  if (ME && !ME.owner) { if (t === 'owner') t = 'more';",
  "  if (ME && ME.free && !['forming', 'more', 'locked'].includes(t)) { freeLocked(t); t = 'locked'; }   /* v1.9.43 FREE account */\n"
  "  if (ME && !ME.owner) { if (t === 'owner') t = 'more';", f=A)
a = rep(a, "  <div class=\"lk-cta\">🔑 Direction, entry, stop loss and TP are locked. Ask the owner to unlock <b>FULL access</b>${ME && ME.code ? ` · your code <b>${esc(ME.code)}</b>` : ''}</div></div>`;",
  "  <div class=\"lk-cta\">${ME && ME.free ? '🔑 Direction, entry, stop loss and TP are locked. <b>Enter your access code</b> (More tab) to unlock.' : `🔑 Direction, entry, stop loss and TP are locked. Ask the owner to unlock <b>FULL access</b>${ME && ME.code ? ` · your code <b>${esc(ME.code)}</b>` : ''}`}</div></div>`;", f=A)
a = rep(a, "  ${FM.preview && ME && !ME.owner ? liteBanner('setup', FM.preview.strongLocked, FM.preview.band) : ''}",
  "  ${FM.preview && ME && ME.free ? freeBanner(FM.preview) : FM.preview && ME && !ME.owner ? liteBanner('setup', FM.preview.strongLocked, FM.preview.band) : ''}", f=A)
a = rep(a, "function applyMe() {\n  const mem = !!(ME && !ME.owner); document.body.classList.toggle('member', mem);",
  """/* ───────── v1.9.43 👤 FREE accounts: Forming preview only · access code box · ✉️ email check */
const FREE_OK = new Set(['forming', 'more', 'locked']);
function codeBox(id) { return `<div class="fcode"><input id="${id}" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="GB-XXXX-XXXX" style="flex:1;min-width:0;padding:12px;border-radius:10px;border:1.5px solid #c9a54a;background:#0b0b0c;color:#fff;font:800 16px var(--mono);letter-spacing:.06em;text-align:center;text-transform:uppercase"><button class="btn gold" data-fcgo="${id}">🔓 Unlock</button></div>`; }
function freeBanner(pv) { return `<div class="lkban"><div class="t">🆓 FREE ACCOUNT</div><div class="d">You see forming setups while they are <b>under ${pv.freePct}% formed</b>. ${pv.strongLocked ? `<b>${pv.strongLocked} more ${pv.strongLocked === 1 ? 'is' : 'are'} locked</b> 🔒.` : ''} Enter your access code to unlock everything.</div>${codeBox('fcF')}</div>`; }
async function useCode(id) {
  const el = document.getElementById(id), v = el ? el.value.trim() : ''; if (!v) return toast('Type your access code');
  try { const r = await post('api/account/code', { code: v }); toast('✅ Unlocked' + (r.name ? ' · ' + r.name : '') + '!'); setTimeout(() => location.reload(), 900); } catch (e) { toast(e.message, 4200); }
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-fcgo]'); if (b) useCode(b.dataset.fcgo); });
function freeLocked(from) {
  LS.set('lkFrom', from); const el = $('#lockedTab'); if (!el) return;
  el.innerHTML = `<div class="lkpage"><div class="big">🔒</div><div class="lk-vip" style="display:inline-block;margin:16px 0 0">🔑 ACCESS CODE NEEDED</div>
  <div style="position:relative;font-size:13.5px;line-height:1.55;color:#d8c48a;margin-top:12px">Your free account shows the <b>📒 Forming</b> preview.<br>Enter the access code from the owner to unlock the rest.</div>
  <div style="position:relative;margin:14px auto 0;max-width:320px">${codeBox('fcL')}</div>
  ${ME && ME.why ? `<div style="position:relative;margin-top:10px;color:#ff9b9b;font-size:12.5px">${esc(ME.why)}</div>` : ''}
  <button class="btn" id="lkBack" style="position:relative;margin-top:16px">← Back to Forming</button></div>`;
  const b = $('#lkBack'); if (b) b.onclick = () => setTab('forming');
}
function verifyOverlay() {
  let o = document.getElementById('vfO'); if (!(ME && ME.free && ME.needVer)) { if (o) o.remove(); return; } if (o) return;
  o = document.createElement('div'); o.id = 'vfO';
  o.style.cssText = 'position:fixed;inset:0;z-index:2147478000;background:#05090f;display:flex;align-items:center;justify-content:center;padding:20px';
  o.innerHTML = `<div style="width:min(360px,92vw);background:#0b1520;border:1px solid #6b571d;border-radius:14px;padding:24px 20px;text-align:center">
  <div style="font-size:34px">✉️</div><h2 style="color:#f6cc4c;font-size:18px;margin:8px 0 6px;letter-spacing:.04em">CHECK YOUR EMAIL</h2>
  <div class="mut" style="font-size:13px;line-height:1.5">We sent a 6-digit code to<br><b style="color:#fff">${esc(ME.email || '')}</b><br>Look in <b>Spam</b> too.</div>
  <input id="vfC" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" style="box-sizing:border-box;width:100%;margin-top:14px;padding:12px;border-radius:10px;border:1.5px solid #c9a54a;background:#05090f;color:#fff;font:800 24px var(--mono);letter-spacing:.4em;text-align:center">
  <button class="btn gold" id="vfGo" style="width:100%;margin-top:12px">✅ Verify</button>
  <div style="display:flex;gap:8px;margin-top:10px"><button class="btn" id="vfRe" style="flex:1">📨 Send code again</button><button class="btn" id="vfOut" style="flex:1">🚪 Log out</button></div>
  <p id="vfM" style="min-height:18px;margin:10px 0 0;font-size:12.5px;color:#fca5a5"></p></div>`;
  document.body.appendChild(o);
  const msg = (t, ok) => { const m = document.getElementById('vfM'); m.style.color = ok ? '#86efac' : '#fca5a5'; m.textContent = t; };
  document.getElementById('vfGo').onclick = async () => { const c = document.getElementById('vfC').value.replace(/\\D/g, ''); if (c.length !== 6) return msg('Type the 6 numbers from the email');
    try { await post('api/account/verify', { code: c }); msg('✅ Email checked!', true); setTimeout(() => location.reload(), 700); } catch (e) { msg(e.message); } };
  document.getElementById('vfRe').onclick = async () => { try { const r = await post('api/account/verify', { op: 'send' }); msg(r.skip ? 'Done' : '📨 New code sent to ' + (r.sent || 'your email'), true); } catch (e) { msg(e.message); } };
  document.getElementById('vfOut').onclick = () => fetch('/api/me/logout', { method: 'POST' }).catch(() => {}).finally(() => location.reload());
}
function applyMe() {
  const mem = !!(ME && !ME.owner); document.body.classList.toggle('member', mem); document.body.classList.toggle('freeacc', !!(ME && ME.free));
  verifyOverlay();
  if (ME && ME.free) { document.querySelectorAll('#nav button').forEach(b => { const ok = FREE_OK.has(b.dataset.t); b.classList.toggle('lk', !ok); b.classList.toggle('lite', b.dataset.t === 'forming'); }); if (!FREE_OK.has(tab)) setTab('forming'); else if (tab === 'more') renderMore(true); return; }""", f=A)
a = rep(a, "function renderMemberMore(el) {\n",
  """function renderMemberMore(el) {
  if (ME && ME.free) {
    el.innerHTML = `<div style="background:linear-gradient(135deg,#1c1505,#0c0a06);border:1.5px solid #8a6210;border-radius:14px;padding:14px">
    <div style="color:#f6cc4c;font-weight:800;font-size:12.5px;letter-spacing:1px">👤 MY ACCOUNT</div>
    <div style="font:800 17px var(--mono);color:#fff;margin-top:6px;word-break:break-all">${esc(ME.email || '')}</div>
    <div class="mut" style="font-size:12.5px;margin-top:4px;line-height:1.5">🆓 Free account · 📒 Forming preview (setups under ${ME.freePct}% formed)${ME.phone ? '<br>Phone: ' + esc(ME.phone) : ''}</div>
    <div class="hdr" style="margin-top:14px"><span class="lbl">🔑 Have an access code?</span></div>
    <div class="mut" style="font-size:12px;line-height:1.45;margin:4px 0 8px">Enter it once. It unlocks everything the owner gave you, on <b>this phone</b>.</div>${codeBox('fcM')}
    ${ME.why ? `<div style="margin-top:8px;color:#ff9b9b;font-size:12.5px">${esc(ME.why)}</div>` : ''}</div>
    <div class="acts2" style="margin-top:14px"><button class="btn gold" id="bInstall">📲 Install app</button><button class="btn" id="bMemOut">🚪 Log out</button></div>
    <div class="note n" style="margin-top:16px;font-size:11.5px;line-height:1.45">Forgot your password? Message the owner to reset it. Sentinel FX Prime by Greg Ballerz (GB_FX). Signals are analysis, not financial advice. Trading carries a high risk of loss.</div>`;
    pwaButtons(); $('#bMemOut').onclick = () => { if (!confirm('Log out? You will need your email and password to log back in.')) return; fetch('/api/me/logout', { method: 'POST' }).catch(() => {}).finally(() => location.reload()); };
    return;
  }
""", f=A)
a = rep(a, "    <div class=\"mut\" style=\"font-size:12px;margin-top:4px;line-height:1.5\">Code <b style=\"color:#fff;user-select:all\">${esc(ME.code || '')}</b> · locked to this phone",
  "    <div class=\"mut\" style=\"font-size:12px;margin-top:4px;line-height:1.5\">${ME.email ? '👤 ' + esc(ME.email) + '<br>' : ''}Code <b style=\"color:#fff;user-select:all\">${esc(ME.code || '')}</b> · locked to this phone", f=A)
a = rep(a, "$('#bMemOut').onclick = () => { if (!confirm('Log out? You will need your access code to log back in (same phone only).')) return;",
  "$('#bMemOut').onclick = () => { if (!confirm(ME.email ? 'Log out? You will need your email and password to log back in.' : 'Log out? You will need your access code to log back in (same phone only).')) return;", f=A)

# owner panel: 👤 Accounts card (under Member access)
a = rep(a, "async function memCall(op, extra) {",
  """var OWA = null, owaAt = 0;
async function accCall(op, extra) { const r = await post('api/owner/accounts', { key: owKey, did: DID, op, ...(extra || {}) }); OWA = r; owaAt = Date.now(); if (r.error) toast(r.error, 4200); return r; }
function accCard() {
  const R = OWA, box = s => `<div data-jtno="1" style="background:#060d14;border:1.5px solid #1f6f8b;border-radius:14px;padding:14px;margin-top:12px">${s}</div>`;
  if (!R || !R.accounts) return box('<span style="color:#5fd4ff;font-weight:800;font-size:12.5px;letter-spacing:1px">👤 ACCOUNTS</span><div class="mut" style="font-size:12px;margin-top:6px">Loading…</div>');
  const M = R.mail || {}, L = R.accounts, d8 = t => t ? new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' }) : '—';
  const inp = (id, v, ph, ty) => `<input id="${id}" type="${ty || 'text'}" value="${esc(v || '')}" placeholder="${esc(ph)}" autocomplete="off" style="width:100%;box-sizing:border-box;margin-top:6px;padding:10px;border-radius:10px;border:1.5px solid #1f6f8b;background:#0b0b0c;color:#fff;font-size:14px">`;
  const q = (LS.get('accQ', '') || '').toLowerCase(), list = L.filter(x => !q || x.email.includes(q)).slice(0, 80);
  const rows = list.map(x => `<div style="border:1px solid #12313d;border-radius:10px;padding:9px 10px;margin-top:8px;background:#04090e">
    <div style="display:flex;gap:8px;align-items:center"><b style="flex:1;min-width:0;color:#fff;word-break:break-all;font-size:13px">${esc(x.email)}</b><span style="font:800 11px var(--mono);color:${x.code ? '#27ed60' : '#f6cc4c'}">${x.code ? '🔓 ' + esc(x.code) : '🆓 FREE'}</span></div>
    <div class="mut" style="font-size:11.5px;margin-top:3px;line-height:1.45">${x.ver ? '✅ email checked' : '✉️ email not checked'} · ${x.online ? '🟢 logged in' : '⚪ logged out'}${x.phone ? ' · ' + esc(x.phone) : ''}<br>Joined ${d8(x.created)} · last seen ${d8(x.last)}</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px"><button class="chip" data-acop="resetpw" data-aid="${x.id}">🔑 New password</button><button class="chip" data-acop="logout" data-aid="${x.id}">🚪 Log out</button>${x.ver ? '' : `<button class="chip" data-acop="verify" data-aid="${x.id}">✅ Mark checked</button>`}${x.code ? `<button class="chip" data-acop="unlink" data-aid="${x.id}">✂️ Remove code</button>` : ''}<button class="chip" data-acop="delete" data-aid="${x.id}" style="color:#ff8a8a">🗑 Delete</button></div></div>`).join('');
  return box(`<div style="display:flex;justify-content:space-between;align-items:center"><span style="color:#5fd4ff;font-weight:800;font-size:12.5px;letter-spacing:1px">👤 ACCOUNTS · ${L.length}</span><span style="font:700 11px var(--mono);color:${M.ready ? '#27ed60' : '#f6cc4c'}">${M.ready ? '✉️ EMAIL ON' : '✉️ EMAIL OFF'}</span></div>
  <div class="mut" style="font-size:12px;margin-top:6px;line-height:1.5">People sign up with email + password. Free = 📒 Forming preview. They type your access code once to unlock. You get 🔔 + ✉️ on every sign-up.</div>
  <details style="margin-top:10px" ${M.ready ? '' : 'open'}><summary style="cursor:pointer;color:#5fd4ff;font-weight:700;font-size:13px">✉️ Email setup (Brevo · free)${M.ready ? ` · ${M.sentToday}/300 today` : ''}</summary>
    <div class="mut" style="font-size:11.5px;line-height:1.55;margin-top:6px">1. brevo.com → free sign-up (no card).<br>2. Senders → add your email and confirm it.<br>3. SMTP &amp; API → API keys → Generate → copy.<br>4. Paste below → Save → Send test.</div>
    ${inp('maKey', '', M.keyTail ? 'Brevo API key (saved ••••' + M.keyTail + ')' : 'Brevo API key', 'password')}${inp('maFrom', M.from, 'Sender email (the one you confirmed in Brevo)', 'email')}${inp('maOwn', M.owner, 'Your email for sign-up alerts', 'email')}
    <div class="tg-row" style="margin-top:8px"><span>Email me on every sign-up</span><button class="sw ${M.notify ? 'on' : ''}" id="maNot"></button></div>
    <div style="display:flex;gap:8px;margin-top:8px"><button class="btn gold" id="maSave" style="flex:1">💾 Save</button><button class="btn" id="maTest" style="flex:1">📨 Send test</button></div>
    ${M.lastErr ? `<div style="color:#ff9b9b;font-size:11.5px;margin-top:6px">Last error: ${esc(M.lastErr)}</div>` : ''}${M.ready ? '' : '<div style="color:#f6cc4c;font-size:11.5px;margin-top:6px">Until email is set up, new accounts are NOT email-checked.</div>'}</details>
  <div class="tg-row" style="margin-top:10px"><span>🆓 Free sees Forming under</span><span style="display:flex;gap:6px;align-items:center"><input id="acPct" type="number" min="0" max="100" step="5" value="${R.freePct}" style="width:64px;padding:8px;border-radius:10px;border:1.5px solid #1f6f8b;background:#0b0b0c;color:#fff;font:800 14px var(--mono);text-align:right">%<button class="chip" id="acPctSave">Save</button></span></div>
  ${L.length > 5 ? `<input id="acQ" value="${esc(LS.get('accQ', ''))}" placeholder="🔎 Search email" style="width:100%;box-sizing:border-box;margin-top:10px;padding:9px;border-radius:10px;border:1.5px solid #12313d;background:#0b0b0c;color:#fff;font-size:13.5px">` : ''}
  ${rows || '<div class="mut" style="font-size:12px;margin-top:10px">No accounts yet.</div>'}`);
}
function accBind() {
  const el = $('#ownerTab'); if (!el || !OWA) return;
  const run = async (op, x, msg) => { try { const r = await accCall(op, x); if (!r.error && msg) toast(typeof msg === 'function' ? msg(r) : msg, 4200); return r; } catch (e) { toast(e.message, 4200); } finally { renderOwner(); } };
  el.querySelectorAll('[data-acop]').forEach(b => (b.onclick = async () => {
    const op = b.dataset.acop, id = b.dataset.aid, x = (OWA.accounts || []).find(y => y.id === id) || {};
    if (op === 'resetpw') { const pw = prompt('New password for ' + x.email + '\\n(leave empty = Prime makes one)', ''); if (pw === null) return; const r = await run('resetpw', { id, pw }); if (r && r.newPw) prompt('✅ Done. Send this to ' + r.email + ':', 'Email: ' + r.email + '  Password: ' + r.newPw); return; }
    if (op === 'delete' && !confirm('Delete ' + x.email + '? Their code (if any) becomes free again.')) return;
    if (op === 'unlink' && !confirm('Remove the access code from ' + x.email + '? They go back to FREE.')) return;
    run(op, { id }, { logout: 'Logged out', verify: 'Marked as checked', unlink: 'Code removed', delete: 'Deleted' }[op]);
  }));
  const g = id => document.getElementById(id);
  if (g('maSave')) g('maSave').onclick = () => run('mail', { mail: { key: g('maKey').value.trim() || undefined, from: g('maFrom').value.trim(), owner: g('maOwn').value.trim() } }, 'Email settings saved');
  if (g('maTest')) g('maTest').onclick = () => run('mail', { mail: { key: g('maKey').value.trim() || undefined, from: g('maFrom').value.trim(), owner: g('maOwn').value.trim(), test: true } }, r => '📨 Test email sent to ' + (r.tested || 'you') + ' — check Spam too');
  if (g('maNot')) g('maNot').onclick = () => run('mail', { mail: { notify: !g('maNot').classList.contains('on') } });
  if (g('acPctSave')) g('acPctSave').onclick = () => run('freepct', { pct: +g('acPct').value }, 'Saved');
  if (g('acQ')) g('acQ').onchange = () => { LS.set('accQ', g('acQ').value.trim()); renderOwner(); };
}
async function memCall(op, extra) {""", f=A)
a = rep(a, "if (Date.now() - owmAt > 12e3) await memCall('list'); }",
  "if (Date.now() - owmAt > 12e3) await memCall('list'); if (Date.now() - owaAt > 12e3) await accCall('list'); }", f=A)
a = rep(a, "  <div data-owg=\"mem\">${memCard()}</div>", "  <div data-owg=\"mem\">${memCard()}${accCard()}</div>", f=A)
a = rep(a, "  CTX = CTX_OWNER; ctBind(); memBind(); flBind();", "  CTX = CTX_OWNER; ctBind(); memBind(); accBind(); flBind();", f=A)
a = rep(a, "MINE = '1.9.42'", "MINE = '1.9.43'", f=A)
wr(A, a)
W = 'public/sw.js'; w = rd(W); w = rep(w, 'sentinel-fxprime-v1-9-42-pxtrade', 'sentinel-fxprime-v1-9-43-accounts', f=W); wr(W, w)
print('app ok')
I = 'public/index.html'; h = rd(I)
h = rep(h, ".lkban .k{position:relative;", ".fcode{position:relative;display:flex;gap:8px;margin-top:10px}.fcode .btn{flex:none}\n.lkban .k{position:relative;", f=I)
wr(I, h); print('css ok')
a = rd(A)
a = rep(a, "  const sig = fmAt + '|' + fmF + '|' + fmOpen; if (sig === fmSig && el.childElementCount) return; fmSig = sig;",
  "  const sig = fmAt + '|' + fmF + '|' + fmOpen + '|' + (ME ? (ME.free ? 'f' : ME.owner ? 'o' : 'm') : '-'); if (sig === fmSig && el.childElementCount) return; fmSig = sig;   /* v1.9.43 redraw once we know who */", f=A)
wr(A, a); print('fm ok')
a = rd(A)
a = rep(a, "if (!FREE_OK.has(tab)) setTab('forming'); else if (tab === 'more') renderMore(true); return; }",
  "if (!FREE_OK.has(tab)) setTab('forming'); else if (tab === 'more') renderMore(true); else if (tab === 'forming') { fmSig = ''; try { renderForming(); } catch (e) {} } return; }", f=A)
a = rep(a, "  const mem = !!(ME && !ME.owner); document.body.classList.toggle('member', mem); document.body.classList.toggle('freeacc', !!(ME && ME.free));",
  "  const mem = !!(ME && !ME.owner); document.body.classList.toggle('member', mem); document.body.classList.toggle('freeacc', !!(ME && ME.free)); if (mem && tab === 'forming') fmSig = '';", f=A)
wr(A, a); print('fm2 ok')
t = rd(S)
t = rep(t, '<button id="jb" type="button" style="position:fixed;right:10px;top:58%;', '<button id="jb" type="button" style="position:fixed;right:10px;bottom:calc(14px + env(safe-area-inset-bottom));', f=S)
wr(S, t); print('john btn ok')
