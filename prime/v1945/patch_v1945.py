import os, re
S = '/home/user/prime/app/src/'
CO = open('/home/user/prime/v1945/countries.txt').read().strip()
def rd(p): return open(S + p, encoding='utf8').read()
def wr(p, s): open(S + p, 'w', encoding='utf8').write(s)
def rep(s, a, b, n=1):
    c = s.count(a)
    assert c == n, (c, a[:120])
    return s.replace(a, b)

# ───────── accounts.js
s = rd('lib/accounts.js')
s = rep(s, "  const byEmail = e =>", r"""  if (!D.out145) { for (const x of Object.values(D.list)) { x.tok = null; x.kicked = null; } D.out145 = Date.now(); saveNow(); }   /* v1.9.45: everyone logs in again once (owner asked) */
  const SEEN = new Map(), ONLINE_MS = 3 * 60e3;   /* 🟢 online = app open in the last 3 min (memory only) */
  const clean = (v, n) => String(v == null ? '' : v).replace(/[<>"`\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  function ageOf(dob) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dob || '')); if (!m) return null; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); if (isNaN(d) || d.getUTCDate() !== +m[3]) return null; const n = new Date(); let y = n.getUTCFullYear() - d.getUTCFullYear(); if (n.getUTCMonth() < d.getUTCMonth() || (n.getUTCMonth() === d.getUTCMonth() && n.getUTCDate() < d.getUTCDate())) y--; return y; }
  function checkProf(p) {   /* v1.9.45 standard sign-up details */
    p = p || {}; const first = clean(p.first, 40), last = clean(p.last, 40), country = clean(p.country, 56);
    if (!/\p{L}/u.test(first) || !/\p{L}/u.test(last)) return { error: 'Enter your first name and last name' };
    if (!country) return { error: 'Choose your country' };
    const tel = '+' + String(p.tel || '').replace(/\D/g, '');
    if (!/^\+\d{7,15}$/.test(tel)) return { error: 'Enter a real phone number' };
    const age = ageOf(p.dob); if (age == null || age < 0 || age > 110) return { error: 'Enter your date of birth' };
    if (age < 18) return { error: 'You must be 18 or older to use Sentinel FX Prime' };
    if (p.terms !== true) return { error: 'Tick the box to agree to the Terms and Privacy Policy' };
    return { ok: true, p: { fname: first, lname: last, country, tel, dob: String(p.dob) } };
  }
  const profOf = a => a && a.fname ? { first: a.fname, last: a.lname, name: a.fname + ' ' + a.lname, country: a.country, tel: a.tel, dob: a.dob, age: ageOf(a.dob) } : null;
  function setProfile(a, p) { const r = checkProf(p); if (!r.ok) return r; Object.assign(a, r.p); a.terms = a.terms || Date.now(); save(); return { ok: true }; }
  const byEmail = e =>""")
s = rep(s, "  function signup(email, pw, did, ua) {", "  function signup(email, pw, did, ua, prof) {")
s = rep(s, "    if (byEmail(e)) return { error: 'An account with this email already exists — log in instead' };",
 "    const pr = checkProf(prof); if (!pr.ok) return pr;\n    if (byEmail(e)) return { error: 'An account with this email already exists — log in instead' };")
s = rep(s, "created: Date.now(), code: null };", "created: Date.now(), code: null, ...pr.p, terms: Date.now() };")
s = rep(s, "    if (!a || a.off || !a.tok || a.tok !== H(p.tok)) return null;\n", "    if (!a || a.off || !a.tok || a.tok !== H(p.tok)) return null;\n    SEEN.set(a.id, Date.now());\n")
s = rep(s, "  function logout(a) { if (a) { a.tok = null;", "  function logout(a) { if (a) { SEEN.delete(a.id); a.tok = null;")
s = rep(s, "logins: a.logins || 0, online: !!a.tok });",
 "logins: a.logins || 0, online: !!a.tok, name: a.fname ? a.fname + ' ' + a.lname : '', country: a.country || '', tel: a.tel || '', dob: a.dob || '', age: ageOf(a.dob), seen: SEEN.get(a.id) || a.last || null, on: !!a.tok && Date.now() - (SEEN.get(a.id) || 0) < ONLINE_MS });")
s = rep(s, "    if (op === 'list') return {};\n", "    if (op === 'list') return {};\n    if (op === 'logoutall') { let n = 0; for (const x of Object.values(D.list)) { if (x.tok) n++; x.tok = null; x.kicked = null; SEEN.delete(x.id); } save(); return { out: n }; }\n")
s = rep(s, "  return { newVerify, checkVerify,", "  return { setProfile, profOf, checkProf, newVerify, checkVerify,")
wr('lib/accounts.js', s)

# ───────── mailer.js
s = rd('lib/mailer.js')
s = rep(s, "  function notifyOwner(subject, lines) {", r"""  const sendAccess = (to, name, code, exp, site) => send(to, `Your Sentinel FX Prime access code: ${code}`, `<p style="font-size:15px;line-height:1.5;margin:18px 0 8px">Hi ${esc(name || '')}, your access code is ready:</p>
<div style="font:bold 26px monospace;letter-spacing:3px;color:#fff;background:#05090f;border:1px dashed #8a6210;border-radius:10px;padding:14px;text-align:center">${esc(code)}</div>
<p style="color:#e6edf5;font-size:14px;line-height:1.55">It is already added to your account (${esc(to)}). Just open Prime and log in. Your sections are unlocked.<br>If the app ever asks for a code, type it once in <b>More → Have an access code?</b></p>
<p style="color:#8ea4b8;font-size:13px;line-height:1.5">${exp ? 'Valid until ' + esc(exp) + '. ' : 'No expiry. '}It works on one phone only. Never share it.${site ? '<br>Open Prime: <a href="' + esc(site) + '" style="color:#f6cc4c">' + esc(site) + '</a>' : ''}</p>`, 'user');
  function notifyOwner(subject, lines) {""")
s = rep(s, "  return { ready, send, sendCode, notifyOwner,", "  return { ready, send, sendCode, sendAccess, notifyOwner,")
wr('lib/mailer.js', s)

# ───────── server.js
s = rd('server.js')
s = rep(s, "  const m = MB.fromCookie(cookieOf(req, MEM_COOKIE)); if (m) return m;\n", "  /* v1.9.45: code-only login ended — everyone uses an account (old sfx_mem cookies are ignored) */\n")
s = rep(s, "name: a.email.split('@')[0], email: a.email, code: null,", "name: a.fname ? a.fname + ' ' + a.lname : a.email.split('@')[0], email: a.email, code: null,")
s = rep(s, "  const why = (MB.whyInvalid(cookieOf(req, MEM_COOKIE)) || ACC.whyInvalid(cookieOf(req, ACC_COOKIE))).replace(",
 "  const why = (cookieOf(req, MEM_COOKIE) && !cookieOf(req, ACC_COOKIE) ? 'Prime now uses free accounts. Tap Create a free account on this phone, then type your access code once. It joins your account.' : ACC.whyInvalid(cookieOf(req, ACC_COOKIE))).replace(")
s = rep(s, "  if (typeof body.code === 'string' && body.code.trim()) {   // v1.5 member login: the code locks to this phone\n",
 "  if (typeof body.code === 'string' && body.code.trim()) {   // v1.5 member login — v1.9.45: ended, accounts only\n    return send(res, 403, { error: 'Code-only login has ended. Tap Create a free account (or log in), then type your code once. It joins your account.' });\n")
s = rep(s, "ACC.signup(body.email, body.pw, did, ua)", "ACC.signup(body.email, body.pw, did, ua, body.prof)")
old_n = s[s.index("      ownerEvent({ kind: 'member', name: '👤 ' + r.a.email, phone: r.a.phone });"):s.index("They see the free 📒 Forming preview. Send them an access code to unlock more.']);\n") + len("They see the free 📒 Forming preview. Send them an access code to unlock more.']);\n")]
s = rep(s, old_n, """      const P = ACC.profOf(r.a) || {}, who = P.name || r.a.email;
      ownerEvent({ kind: 'member', name: '👤 ' + who + ' · ' + r.a.email, phone: r.a.phone });
      Push.sendOwner({ title: '👤 New sign-up: ' + who, body: `${who} · ${P.country || ''} · ${P.tel || ''} · ${r.a.email} · ${ACC.count()} accounts. Owner → Members → 🎟 Send code to unlock them.`, tag: 'crown', p: 4 }, owner.endpoints, owner.topic).catch(() => {});
      MAIL.notifyOwner('👤 New Prime sign-up: ' + who, ['Name: ' + (P.name || '—'), 'Email: ' + r.a.email, 'Phone number: ' + (P.tel || '—'), 'Country: ' + (P.country || '—'), 'Date of birth: ' + (P.dob ? P.dob + ' (' + P.age + ' years)' : '—'), 'Device: ' + r.a.phone, 'Time: ' + wat, 'Total accounts: ' + ACC.count(), '', 'They see the free 📒 Forming preview.', 'To unlock them: Owner panel → Members → 👤 Accounts → 🎟 Send code. Prime emails them the code and unlocks their account.']);
""")
s = rep(s, "  if (p === '/api/me') { send(res, 200, m.free ? freeMe(m) : { ...mePayload(m), email: m._acc ? m._acc.email : null }); return true; }",
 "  if (p === '/api/me') { const pp = m._acc ? ACC.profOf(m._acc) : null; send(res, 200, m.free ? freeMe(m) : { ...mePayload(m), email: m._acc ? m._acc.email : null, ...(m._acc ? { prof: pp, needProf: !pp, ...(pp ? { name: pp.name } : {}) } : {}) }); return true; }\n  if (m._acc && p === '/api/account/profile' && req.method === 'POST') { const b = await readBody(req), r = ACC.setProfile(m._acc, b); r.ok ? send(res, 200, { ok: true, prof: ACC.profOf(m._acc) }) : send(res, 403, { error: r.error }); return true; }   /* v1.9.45 my details */")
s = rep(s, "phone: m._acc ? m._acc.phone : null, pvLow: PV_LOW,", "phone: m._acc ? m._acc.phone : null, prof: m._acc ? ACC.profOf(m._acc) : null, needProf: !!(m._acc && !m._acc.fname), pvLow: PV_LOW,")
s = rep(s, "function lockGate(req, res, url) {", r"""/* v1.9.45 🎟 owner → "Send code": make a code, link it to the account (unlocks now) and email it */
async function accSendCode(b, site) {
  const a = ACC.byId(String(b.id || '')); if (!a) throw new Error('unknown account');
  let m = a.code ? MB.byCode(a.code) : null; if (m && m.acc !== a.id) m = null; let made = false;
  if (!m) { const P = ACC.profOf(a), r = MB.ownerOp('create', { name: P ? P.name : a.email.split('@')[0], days: +b.days || 0 }); const L = MB.linkAcc(r.made.code, a); if (!L.ok) throw new Error(L.error); ACC.setCode(a, r.made.code); m = L.m; made = true; }
  const exp = m.exp ? new Date(m.exp).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' }) : '';
  let sent = false, mailErr = '';
  if (MAIL.ready()) { try { await MAIL.sendAccess(a.email, (ACC.profOf(a) || {}).first || '', m.code, exp, site); sent = true; } catch (e) { mailErr = e.message; } } else mailErr = 'Email is not set up';
  return { code: m.code, email: a.email, exp, sent, made, mailErr };
}
function lockGate(req, res, url) {""")
s = rep(s, "            if (body.op === 'mail') r = await MAIL.ownerSet(body.mail || {});\n", "            if (body.op === 'mail') r = await MAIL.ownerSet(body.mail || {});\n            else if (body.op === 'sendcode') r = await accSendCode(body, originOf(req));\n")
s = rep(s, "const LOCK_OPEN = new Set(['/privacy', '/privacy/', '/privacy.html',", "const LOCK_OPEN = new Set(['/privacy', '/privacy/', '/privacy.html', '/terms', '/terms/', '/terms.html',")
s = rep(s, r"/^\/privacy\/?$/i.test(url.pathname) ? '/privacy.html' :", r"/^\/privacy\/?$/i.test(url.pathname) ? '/privacy.html' : /^\/terms\/?$/i.test(url.pathname) ? '/terms.html' :")
s = rep(s, "const PRIME_BUILD = '1.9.44';", "const PRIME_BUILD = '1.9.45';")

# lock page (inside a JS template literal: no backticks, no ${, no backslashes)
IS = "box-sizing:border-box;width:100%;padding:12px 14px;border-radius:9px;border:1px solid #2a3a4a;background:#05090f;color:#fff;font-size:16px"
s = rep(s, '<input id="em" type="email" autocomplete="email"',
 f'<div id="pfA" style="display:none;gap:8px;margin-bottom:10px"><input id="fn" autocomplete="given-name" placeholder="First name" style="{IS};min-width:0"><input id="ln" autocomplete="family-name" placeholder="Last name" style="{IS};min-width:0"></div><input id="em" type="email" autocomplete="email"')
s = rep(s, '<input id="pw" type="password" autocomplete="current-password"',
 f'<div id="pfB" style="display:none;text-align:left"><select id="co" style="{IS};margin-bottom:10px"></select><div style="display:flex;gap:8px;margin-bottom:10px"><span id="dc" style="flex:none;display:flex;align-items:center;padding:0 12px;border-radius:9px;border:1px solid #2a3a4a;background:#0b1520;color:#f6cc4c;font-weight:700;font-size:15px">+234</span><input id="tl" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="Phone number" style="{IS};min-width:0"></div><div style="color:#8ea4b8;font-size:12px;margin:0 0 4px 2px">Date of birth</div><input id="db" type="date" style="{IS};margin-bottom:10px;color-scheme:dark"></div><input id="pw" type="password" autocomplete="current-password"')
i = s.index('<input id="pw2" type="password"'); j = s.index('>', i) + 1
s = s[:j] + '<label id="pfC" style="display:none;gap:9px;align-items:flex-start;text-align:left;margin-top:12px;color:#8ea4b8;font-size:12.5px;line-height:1.45"><input id="tc" type="checkbox" style="flex:none;width:18px;height:18px;margin:1px 0 0;accent-color:#f6cc4c"><span>I am 18 or older and I agree to the <a href="/terms" target="_blank" style="color:#f6cc4c">Terms</a> and <a href="/privacy" target="_blank" style="color:#f6cc4c">Privacy Policy</a>.</span></label>' + s[j:]
s = rep(s, '<a id="oc" href="#" style="display:inline-block;margin-top:8px;color:#6b7f93;font-size:12px">I only have an access code</a> · ', '<a id="oc" href="#" style="display:none"></a>')
s = rep(s, "E('pw2').style.display=x==='signup'?'':'none';", "E('pw2').style.display=x==='signup'?'':'none';E('pfA').style.display=x==='signup'?'flex':'none';E('pfB').style.display=x==='signup'?'block':'none';E('pfC').style.display=x==='signup'?'flex':'none';")
s = rep(s, "sub.textContent=x==='signup'?'Create your free account. You get the 📒 Forming preview for free; your access code unlocks the rest.'",
 "sub.textContent=x==='signup'?'Create your free account. You get the 📒 Forming preview for free. Got an access code from the owner? Type it once after you sign up.'")
s = rep(s, "m.style.color='#8ea4b8';m.textContent=mode==='signup'?'Creating your account…':'Checking…';try{const r=await fetch('/api/unlock',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({op:mode,email:em,pw,did})});",
 "let prof=null;if(mode==='signup'){prof=pv();if(typeof prof==='string'){m.style.color='#fca5a5';m.textContent=prof;return}}m.style.color='#8ea4b8';m.textContent=mode==='signup'?'Creating your account…':'Checking…';try{const r=await fetch('/api/unlock',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({op:mode,email:em,pw,did,prof})});")
LOCKJS = ("const CO='" + CO + "'.split('|').map(x=>x.split(':'));\n"
 "function dial(){const o=E('co').selectedOptions[0];const d=o?(o.getAttribute('data-d')||''):'';return d==='0'?'':d}\n"
 "(function(){const s=E('co');s.innerHTML='<option value=\"\">Country</option>'+CO.map(c=>'<option value=\"'+c[0]+'\" data-d=\"'+c[1]+'\">'+c[0]+'</option>').join('');s.value='Nigeria';s.onchange=()=>{E('dc').textContent='+'+dial()};const t=new Date();t.setFullYear(t.getFullYear()-18);E('db').max=t.toISOString().slice(0,10);E('db').min='1910-01-01'})();\n"
 "function pv(){const g=i=>E(i).value.trim(),fn=g('fn'),ln=g('ln'),co=E('co').value,tl=g('tl'),db=E('db').value;if(!fn||!ln)return 'Enter your first name and last name';if(!co)return 'Choose your country';"
 "let d=tl.split('').filter(c=>c>='0'&&c<='9').join('');const dc=dial();if(tl.charAt(0)!=='+'&&dc&&!(d.indexOf(dc)===0&&d.length>=dc.length+8)){while(d.charAt(0)==='0')d=d.slice(1);d=dc+d}"
 "if(d.length<7||d.length>15)return 'Enter a real phone number';if(!db)return 'Enter your date of birth';const b=new Date(db+'T00:00:00'),n=new Date();let a=n.getFullYear()-b.getFullYear();if(n.getMonth()<b.getMonth()||(n.getMonth()===b.getMonth()&&n.getDate()<b.getDate()))a--;"
 "if(!(a>=0&&a<=110))return 'Enter your date of birth';if(a<18)return 'You must be 18 or older to use Sentinel FX Prime';if(!E('tc').checked)return 'Tick the box to agree to the Terms and Privacy Policy';return{first:fn,last:ln,country:co,tel:'+'+d,dob:db,terms:true}}\n")
assert "'" not in CO and '\\' not in LOCKJS and '`' not in LOCKJS and '${' not in LOCKJS
s = rep(s, "sw.onclick=e=>{e.preventDefault();setMode(own?'login':'owner')};", LOCKJS + "sw.onclick=e=>{e.preventDefault();setMode(own?'login':'owner')};")
s = rep(s, "if(so)go(so,true,true);else if(sm&&!document.getElementById('why').textContent)go(sm,true,false);",
 "if(so)go(so,true,true);if(sm)L.s('memCode','');if(document.getElementById('why').textContent.indexOf('free accounts')>=0)setMode('signup');")
wr('server.js', s)

# ───────── app.js
s = rd('public/app.js')
PROF = r"""
/* v1.9.45 📝 my details (first, last, phone, date of birth, country) */
const PF_CO = '%%CO%%'.split('|').map(x => x.split(':'));
function profOverlay(edit) {
  let o = document.getElementById('pfO');
  if (!edit) { if (!(ME && !ME.owner && ME.needProf)) { if (o && !o.dataset.edit) o.remove(); return; } if (o) return; }
  if (o) o.remove();
  const P = (ME && ME.prof) || {}, I = 'box-sizing:border-box;width:100%;padding:11px 12px;border-radius:10px;border:1px solid #2a3a4a;background:#05090f;color:#fff;font-size:15px';
  const mx = new Date(); mx.setFullYear(mx.getFullYear() - 18);
  const cur = P.country || 'Nigeria', dc = (PF_CO.find(c => c[0] === cur) || [0, ''])[1];
  o = document.createElement('div'); o.id = 'pfO'; if (edit) o.dataset.edit = '1';
  o.style.cssText = 'position:fixed;inset:0;z-index:2147477000;background:#05090fee;display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto';
  o.innerHTML = `<div style="width:min(370px,94vw);background:#0b1520;border:1px solid #6b571d;border-radius:14px;padding:20px 18px;text-align:center;margin:auto">
  <div style="font-size:30px">📝</div><h2 style="color:#f6cc4c;font-size:17px;margin:6px 0 4px;letter-spacing:.04em">${edit ? 'MY DETAILS' : 'ADD YOUR DETAILS'}</h2>
  <div class="mut" style="font-size:12.5px;line-height:1.5;margin-bottom:12px">${edit ? 'Change your details below.' : 'Prime now asks every account for these details once.'}</div>
  <div style="display:flex;gap:8px"><input id="pfF" value="${esc(P.first || '')}" placeholder="First name" autocomplete="given-name" style="${I};min-width:0"><input id="pfL" value="${esc(P.last || '')}" placeholder="Last name" autocomplete="family-name" style="${I};min-width:0"></div>
  <select id="pfC" style="${I};margin-top:9px"><option value="">Country</option>${PF_CO.map(c => `<option value="${c[0]}" data-d="${c[1]}"${c[0] === cur ? ' selected' : ''}>${c[0]}</option>`).join('')}</select>
  <div style="display:flex;gap:8px;margin-top:9px"><span id="pfD" style="flex:none;display:flex;align-items:center;padding:0 11px;border-radius:10px;border:1px solid #2a3a4a;color:#f6cc4c;font-weight:700">+${dc === '0' ? '' : dc}</span><input id="pfT" type="tel" inputmode="tel" value="${esc(P.tel || '')}" placeholder="Phone number" style="${I};min-width:0"></div>
  <div style="text-align:left;color:#8ea4b8;font-size:12px;margin:9px 0 4px 2px">Date of birth</div><input id="pfB" type="date" value="${esc(P.dob || '')}" max="${mx.toISOString().slice(0, 10)}" min="1910-01-01" style="${I};color-scheme:dark">
  <label style="display:flex;gap:9px;align-items:flex-start;text-align:left;margin-top:11px;color:#8ea4b8;font-size:12.5px;line-height:1.45"><input id="pfX" type="checkbox" ${edit ? 'checked' : ''} style="flex:none;width:18px;height:18px;margin:1px 0 0;accent-color:#f6cc4c"><span>I am 18 or older and I agree to the <a href="/terms" target="_blank" style="color:#f6cc4c">Terms</a> and <a href="/privacy" target="_blank" style="color:#f6cc4c">Privacy Policy</a>.</span></label>
  <button class="btn gold" id="pfGo" style="width:100%;margin-top:12px">💾 Save my details</button>
  <button class="btn" id="pfNo" style="width:100%;margin-top:8px">${edit ? 'Cancel' : '🚪 Log out'}</button>
  <p id="pfM" style="min-height:18px;margin:10px 0 0;font-size:12.5px;color:#fca5a5"></p></div>`;
  document.body.appendChild(o);
  const g = id => document.getElementById(id), dial = () => { const op = g('pfC').selectedOptions[0], d = op ? op.dataset.d || '' : ''; return d === '0' ? '' : d; };
  g('pfC').onchange = () => { g('pfD').textContent = '+' + dial(); };
  g('pfNo').onclick = () => { if (edit) o.remove(); else fetch('/api/me/logout', { method: 'POST' }).catch(() => {}).finally(() => location.reload()); };
  g('pfGo').onclick = async () => {
    const msg = t => { g('pfM').textContent = t; }, tl = g('pfT').value.trim(), dc = dial();
    let d = tl.replace(/\D/g, ''); if (tl[0] !== '+' && dc && !(d.indexOf(dc) === 0 && d.length >= dc.length + 8)) d = dc + d.replace(/^0+/, '');
    const b = { first: g('pfF').value.trim(), last: g('pfL').value.trim(), country: g('pfC').value, tel: '+' + d, dob: g('pfB').value, terms: g('pfX').checked };
    if (!b.first || !b.last) return msg('Enter your first name and last name'); if (!b.country) return msg('Choose your country');
    if (d.length < 7 || d.length > 15) return msg('Enter a real phone number'); if (!b.dob) return msg('Enter your date of birth'); if (!b.terms) return msg('Tick the box to agree to the Terms and Privacy Policy');
    try { await post('api/account/profile', b); g('pfM').style.color = '#86efac'; msg('✅ Saved'); setTimeout(() => location.reload(), 600); } catch (e) { msg(e.message); }
  };
}
function applyMe() {"""
s = rep(s, "\nfunction applyMe() {", PROF.replace('%%CO%%', CO))
s = rep(s, "  verifyOverlay();\n  if (ME && ME.free) {", "  verifyOverlay(); if (!(ME && ME.free && ME.needVer)) profOverlay(false);\n  try { if (ME && !ME.owner && ME.name && !sessionStorage.getItem('sfx.hi')) { sessionStorage.setItem('sfx.hi', '1'); setTimeout(() => toast('👋 Welcome, ' + String(ME.name).split(' ')[0], 3500), 1500); } } catch {}\n  if (ME && ME.free) {")
s = rep(s, """    <div style="font:800 17px var(--mono);color:#fff;margin-top:6px;word-break:break-all">${esc(ME.email || '')}</div>""",
 """    <div style="font:800 20px var(--mono);color:#fff;margin-top:6px">${esc((ME.prof && ME.prof.name) || ME.name || '')}</div>
    <div class="mut" style="font-size:12.5px;margin-top:3px;line-height:1.5;word-break:break-all">✉️ ${esc(ME.email || '')}${ME.prof ? '<br>📞 ' + esc(ME.prof.tel) + ' · 🌍 ' + esc(ME.prof.country) : ''}</div>
    <button class="chip" id="bPfEd" style="margin-top:8px">✏️ Edit my details</button>""")
s = rep(s, '<div class="acts2" style="margin-top:14px"><button class="btn gold" id="bInstall">📲 Install app</button><button class="btn" id="bMemOut">🚪 Log out</button></div>', '<div class="acts2" style="margin-top:14px"><button class="btn gold" id="bInstall">📲 Install app</button><button class="btn" id="bMemOut">🚪 Log out</button><button id="bAlerts" style="display:none"></button></div>')   # v1.9.43 bug: free More crashed in pwaButtons (no #bAlerts)
s = rep(s, "    pwaButtons(); $('#bMemOut').onclick = () => { if (!confirm('Log out? You will need your email and password to log back in.'))",
 "    pwaButtons(); if ($('#bPfEd')) $('#bPfEd').onclick = () => profOverlay(true); $('#bMemOut').onclick = () => { if (!confirm('Log out? You will need your email and password to log back in.'))")
s = rep(s, """    <div style="font:800 20px var(--mono);color:#fff;margin-top:6px">${esc(ME.name || 'Member')}</div>
    <div class="mut" style="font-size:12px;margin-top:4px;line-height:1.5">${ME.email ? '👤 ' + esc(ME.email) + '<br>' : ''}""",
 """    <div style="font:800 20px var(--mono);color:#fff;margin-top:6px">${esc(ME.name || 'Member')}</div>
    <div class="mut" style="font-size:12px;margin-top:4px;line-height:1.5">${ME.email ? '✉️ ' + esc(ME.email) + '<br>' : ''}${ME.prof ? '📞 ' + esc(ME.prof.tel) + ' · 🌍 ' + esc(ME.prof.country) + '<br>' : ''}""")
s = rep(s, "  pwaButtons();\n  const ba = $('#bAlerts');",
 "  pwaButtons(); if (ME.prof) { const h = $('#memberMore') || el; const bx = document.createElement('button'); bx.className = 'chip'; bx.textContent = '✏️ Edit my details'; bx.style.marginTop = '8px'; bx.onclick = () => profOverlay(true); const c = el.firstElementChild; if (c) c.appendChild(bx); }\n  const ba = $('#bAlerts');")
s = rep(s, "if (a) a.textContent = ME && !ME.owner ? 'M' : 'G'; }", "if (a) a.textContent = ME && !ME.owner ? (String(ME.name || '').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'M') : 'G'; }")
# owner accounts card
s = rep(s, "list = L.filter(x => !q || x.email.includes(q)).slice(0, 80);", "list = L.filter(x => !q || (x.email + ' ' + (x.name || '') + ' ' + (x.tel || '')).toLowerCase().includes(q)).slice(0, 80), nOn = L.filter(x => x.on).length, nWait = L.filter(x => !x.code).length;\n  const ago = t => { if (!t) return '—'; const m = Math.round((Date.now() - t) / 60e3); return m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };")
a0 = s.index("  const rows = list.map(x => `<div style=\"border:1px solid #12313d;")
a1 = s.index("Joined ${d8(x.created)} · last seen ${d8(x.last)}</div>\n", a0) + len("Joined ${d8(x.created)} · last seen ${d8(x.last)}</div>\n")
s = s[:a0] + """  const rows = list.map(x => `<div style="border:1px solid ${x.on ? '#1d6b3a' : '#12313d'};border-radius:10px;padding:9px 10px;margin-top:8px;background:#04090e">
    <div style="display:flex;gap:8px;align-items:center"><span title="${x.on ? 'Online' : 'Offline'}" style="flex:none;width:9px;height:9px;border-radius:50%;background:${x.on ? '#27ed60;box-shadow:0 0 8px #27ed60' : '#4b5563'}"></span><b style="flex:1;min-width:0;color:#fff;word-break:break-word;font-size:13.5px">${esc(x.name || x.email)}</b><span style="font:800 11px var(--mono);color:${x.code ? '#27ed60' : '#f6cc4c'}">${x.code ? '🔓 ' + esc(x.code) : '🆓 FREE'}</span></div>
    <div class="mut" style="font-size:11.5px;margin-top:3px;line-height:1.55">${x.name ? '✉️ ' + esc(x.email) + '<br>' : ''}${x.tel ? `📞 <a href="tel:${esc(x.tel)}" style="color:#5fd4ff">${esc(x.tel)}</a> · <a href="https://wa.me/${esc(x.tel.replace('+', ''))}" target="_blank" style="color:#27ed60">WhatsApp</a><br>` : ''}${x.country ? '🌍 ' + esc(x.country) : ''}${x.age != null ? ' · 🎂 ' + x.age + ' yrs (' + esc(x.dob) + ')' : ''}${x.name ? '<br>' : '📝 details not added yet<br>'}${x.on ? '<b style="color:#27ed60">🟢 Online now</b>' : '⚪ Offline · last seen ' + ago(x.seen)}${x.online ? '' : ' · logged out'} · ${x.ver ? '✅ email checked' : '✉️ email not checked'}${x.phone ? ' · ' + esc(x.phone) : ''}<br>Joined ${d8(x.created)}</div>
    <div data-acch="${x.id}" style="display:none;margin-top:8px;padding:8px;border-radius:10px;border:1px dashed #8a6210;background:#0d0a03"><div style="color:#f6cc4c;font-size:12px;font-weight:700;margin-bottom:6px">🎟 Code lasts:</div><div style="display:flex;gap:6px;flex-wrap:wrap">${[[7, '7 days'], [30, '30 days'], [90, '90 days'], [0, 'Never expires']].map(([d, l]) => `<button class="chip" data-acgo="${x.id}" data-days="${d}">${l}</button>`).join('')}<button class="chip" data-acsend="${x.id}">✖</button></div><div class="mut" style="font-size:11px;margin-top:6px">Prime makes the code, unlocks their account and emails it to ${esc(x.email)}.</div></div>
""" + s[a1:]
s = rep(s, """<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px"><button class="chip" data-acop="resetpw" data-aid="${x.id}">🔑 New password</button>""",
 """<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px">${x.code ? `<button class="chip" data-acop="sendcode" data-aid="${x.id}">📨 Email code again</button>` : `<button class="chip" data-acsend="${x.id}" style="background:#f6cc4c;border-color:#f6cc4c;color:#1a1300;font-weight:800">🎟 Send code</button>`}<button class="chip" data-acop="resetpw" data-aid="${x.id}">🔑 New password</button>""")
s = rep(s, """${M.ready ? '✉️ EMAIL ON' : '✉️ EMAIL OFF'}</span></div>
  <div class="mut" style="font-size:12px;margin-top:6px;line-height:1.5">People sign up with email + password. Free = 📒 Forming preview. They type your access code once to unlock. You get 🔔 + ✉️ on every sign-up.</div>""",
 """${M.ready ? '✉️ EMAIL ON' : '✉️ EMAIL OFF'}</span></div>
  <div id="acOn" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px">${[[nOn, '🟢 Online', '#27ed60', '#1d6b3a'], [L.length - nOn, '⚪ Offline', '#cbd5e1', '#334155'], [L.length, '👥 Total', '#5fd4ff', '#1f6f8b'], [nWait, '🆓 No code', '#f6cc4c', '#8a6210']].map(([n, l, c, b]) => `<div style="text-align:center;padding:8px 2px;border-radius:10px;border:1px solid ${b};background:#04090e"><div style="font:800 19px var(--mono);color:${c}">${n}</div><div class="mut" style="font-size:10.5px;margin-top:1px">${l}</div></div>`).join('')}</div>
  <div class="mut" style="font-size:12px;margin-top:8px;line-height:1.5">People sign up with their name, phone, date of birth and country. Free = 📒 Forming preview. Tap <b style="color:#f6cc4c">🎟 Send code</b> on a person: Prime makes a code, unlocks their account and emails it to them. 🟢 Online = app open in the last 3 min.</div>""")
s = rep(s, """placeholder="🔎 Search email" """, """placeholder="🔎 Search name, email or phone" """)
s = rep(s, """  ${rows || '<div class="mut" style="font-size:12px;margin-top:10px">No accounts yet.</div>'}`);""",
 """  ${rows || '<div class="mut" style="font-size:12px;margin-top:10px">No accounts yet.</div>'}
  ${L.length ? '<button class="chip" id="acOutAll" style="margin-top:12px;color:#ff8a8a">🚪 Log out everyone</button>' : ''}`);""")
s = rep(s, "  el.querySelectorAll('[data-acop]').forEach(b => (b.onclick = async () => {\n    const op = b.dataset.acop, id = b.dataset.aid, x = (OWA.accounts || []).find(y => y.id === id) || {};\n",
 """  const codeDone = r => { if (!r || r.error) return; if (r.sent) toast('📨 Code ' + r.code + ' emailed to ' + r.email + (r.made ? ' — account unlocked' : ''), 6000); else prompt('⚠️ ' + (r.mailErr || 'Email failed') + '. The account is unlocked — send this yourself:', 'Your Sentinel FX Prime access code: ' + r.code + ' (already added to your account ' + r.email + '. Open ' + location.origin + ' and log in.)'); };
  el.querySelectorAll('[data-acsend]').forEach(b => (b.onclick = () => { const c = el.querySelector(`[data-acch="${b.dataset.acsend}"]`); if (c) c.style.display = c.style.display === 'none' ? 'block' : 'none'; }));
  el.querySelectorAll('[data-acgo]').forEach(b => (b.onclick = async () => { b.disabled = true; toast('🎟 Making the code and sending the email…', 9000); codeDone(await run('sendcode', { id: b.dataset.acgo, days: +b.dataset.days })); }));
  if (document.getElementById('acOutAll')) document.getElementById('acOutAll').onclick = () => { if (!confirm('Log out EVERY account? They all need their email + password to come back in. You stay logged in.')) return; run('logoutall', {}, r => '🚪 Logged out ' + (r.out || 0) + ' accounts'); };
  el.querySelectorAll('[data-acop]').forEach(b => (b.onclick = async () => {
    const op = b.dataset.acop, id = b.dataset.aid, x = (OWA.accounts || []).find(y => y.id === id) || {};
    if (op === 'sendcode') { toast('📨 Sending…', 9000); codeDone(await run('sendcode', { id })); return; }
""")
s = rep(s, "var OWA = null, owaAt = 0;", "var OWA = null, owaAt = 0;\nsetInterval(() => { try { const ae = document.activeElement, busy = ae && /INPUT|SELECT|TEXTAREA/.test(ae.tagName), open = [...document.querySelectorAll('[data-acch]')].some(c => c.style.display !== 'none'); if (tab === 'owner' && owKey && document.getElementById('acOn') && !busy && !open && !document.hidden) accCall('list').then(() => renderOwner()).catch(() => {}); } catch {} }, 30000);   /* v1.9.45 🟢 online counts stay fresh */")
s = rep(s, "2. Enter your access code: ${m.code}\\n\\nThis code works on ONE phone only — the first phone that logs in keeps it.",
 "2. Create a free account (or log in)\\n3. Type your access code once: ${m.code}\\n\\nThis code works on ONE phone only.")
s = rep(s, "const MINE = '1.9.44';", "const MINE = '1.9.45';")
wr('public/app.js', s)

s = rd('public/sw.js'); s = rep(s, "sentinel-fxprime-v1-9-44-gmail", "sentinel-fxprime-v1-9-45-details"); wr('public/sw.js', s)

# ───────── privacy + terms
s = rd('public/privacy.html')
s = rep(s, "Last updated 14 November 2026", "Last updated 15 November 2026")
s = rep(s, "<h2>1. Information we keep</h2><ul>\n", """<h2>1. Information we keep</h2><ul>
<li><b>Your account.</b> When you sign up we keep your first and last name, email address, phone number, date of birth and country, plus your password in scrambled (hashed) form — we can't read it. The owner can see these details (not the password) to manage accounts and to contact you. Your date of birth is used to check you are 18 or older. We send you emails (your sign-up check code and your access code) from the owner's Gmail.</li>
<li><b>Online status.</b> The owner can see whether your account is online (the app was open in the last few minutes) and when it was last used.</li>
""")
s = rep(s, "Your code, phone link and notification address are kept while your code is active. To delete them, ask the owner to delete your code.",
 "Your account details, code, phone link and notification address are kept while your account is active. To delete them, ask the owner to delete your account.")
wr('public/privacy.html', s)
head = s[:s.index('<main')] if '<main' in s else None
assert head
wr('public/terms.html', head.replace('Privacy Policy · Sentinel FX Prime', 'Terms of Use · Sentinel FX Prime') + """<main>
<h1>Terms of Use — Sentinel FX Prime</h1><small>App by Greg Ballerz (GB_FX) · Last updated 15 November 2026</small>
<h2>1. Who can use Prime</h2><p>You must be 18 or older. The details you give when you sign up (name, email, phone number, date of birth and country) must be true and your own.</p>
<h2>2. Your account</h2><ul><li>One account per person. One account works on one phone at a time.</li><li>Keep your password private. If you forget it, message the owner to reset it.</li><li>The owner may pause or delete accounts that share access, give false details or misuse the app.</li></ul>
<h2>3. Access codes</h2><ul><li>A free account sees the 📒 Forming preview. Other sections open only with an access code from the owner.</li><li>A code is linked to one account and one phone. Don't share or sell it.</li><li>The owner chooses which sections a code opens and when it expires, and can change, move or remove it.</li></ul>
<h2>4. Not financial advice</h2><div class="box">Trading forex, gold, silver and crypto is high risk and you can lose money. Prime's signals, alerts, auto-trade tools and John's answers are information and education, not financial advice and not a promise of profit. Past results don't guarantee future results. Every trade is your own decision and your own risk. Never trade money you can't afford to lose.</div>
<h2>5. The service</h2><p>Prime runs on free hosting and free data services. It may be slow, stop for a while or change without notice. Prices and data can be late or wrong. Check prices with your broker before you trade.</p>
<h2>6. Privacy</h2><p>How we use your information is explained in the <a href="/privacy">Privacy Policy</a>.</p>
<h2>7. Changes</h2><p>If these terms change, the new version will be posted on this page with a new date. Using Prime after a change means you accept the new terms.</p>
<h2>8. Contact</h2><p>Contact the owner, Greg Ballerz (GB_FX), through the same channel where you got your access code.</p>
</main></body></html>
""")
print('v1.9.45 patched')

# ═════════ part 2: 🔑 Forgot password (email code) ═════════
s = rd('lib/accounts.js')
s = rep(s, "  function logout(a) {", r"""  /* v1.9.45 🔑 forgot password: 6-digit code by email, 15 min, 5 tries, 1 per minute, 5 per day */
  function resetStart(email) {
    const a = byEmail(email); if (!a || a.off) return {};
    const now = Date.now(); a.rs = (a.rs || []).filter(t => now - t < 864e5);
    if (a.rc && now - a.rc.at < 60e3) return { wait: 'Wait a minute before asking for another code' };
    if (a.rs.length >= 5) return { wait: 'Too many reset codes today — try again tomorrow' };
    const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0'); a.rc = { h: H(code), at: now, n: 0 }; a.rs.push(now); save(); return { a, code };
  }
  function resetFinish(email, code, pw, did, ua) {
    const a = byEmail(email), bad = { error: 'Wrong code — check the email and try again' };
    if (!a || !a.rc) return { error: 'Ask for a reset code first' };
    if (Date.now() - a.rc.at > 15 * 60e3 || a.rc.n >= 5) { a.rc = null; save(); return { error: 'This code has expired — ask for a new one' }; }
    if (H(String(code || '').replace(/\D/g, '')) !== a.rc.h) { a.rc.n++; save(); return bad; }
    if (!pwOk(pw)) return { error: 'Password must be 6 to 100 characters' };
    if (a.off) return { error: 'This account is paused by the owner' };
    if (!did || String(did).length < 8) return { error: 'This phone could not be identified — allow storage / cookies and try again' };
    a.rc = null; a.salt = crypto.randomBytes(16).toString('hex'); a.pw = pwHash(pw, a.salt); a.ver = a.ver || Date.now();
    return { ok: true, a, cookie: session(a, did, ua) };
  }
  function logout(a) {""")
s = rep(s, "  return { setProfile,", "  return { resetStart, resetFinish, setProfile,")
wr('lib/accounts.js', s)

s = rd('lib/mailer.js')
s = rep(s, "  function notifyOwner(subject, lines) {", r"""  const sendReset = (to, code) => send(to, `Your Sentinel FX Prime password reset code: ${code}`, `<p style="font-size:15px;line-height:1.5;margin:18px 0 8px">You asked to reset your Prime password. Your reset code is:</p>
<div style="font:bold 34px monospace;letter-spacing:8px;color:#fff;background:#05090f;border:1px dashed #8a6210;border-radius:10px;padding:14px;text-align:center">${esc(code)}</div>
<p style="color:#8ea4b8;font-size:13px;line-height:1.5">Type it on the Prime log-in page with your new password. It works for 15 minutes. If you did not ask for this, ignore this email. Your password stays the same.</p>`, 'user');
  function notifyOwner(subject, lines) {""")
s = rep(s, "  return { ready, send, sendCode, sendAccess,", "  return { ready, send, sendCode, sendAccess, sendReset,")
wr('lib/mailer.js', s)

s = rd('server.js')
s = rep(s, "  if (body.op === 'signup' || body.op === 'login') {   // v1.9.43 email + password\n", r"""  if (body.op === 'forgot' || body.op === 'reset') {   // v1.9.45 🔑 forgot password → code by email
    if (!MAIL.ready()) return send(res, 503, { error: 'Password reset by email is not switched on yet. Message the owner to reset it.' });
    if (body.op === 'forgot') {
      const k = 'fp|' + ip, s = lockFails.get(k) || { n: 0, until: Date.now() + 3600e3 }; if (s.until < Date.now()) { s.n = 0; s.until = Date.now() + 3600e3; }
      if (s.n >= 8) return send(res, 429, { error: 'Too many reset requests — try again in an hour' }); s.n++; lockFails.set(k, s);
      const r = ACC.resetStart(body.email); if (r.wait) return send(res, 429, { error: r.wait });
      if (r.code) { try { await MAIL.sendReset(r.a.email, r.code); } catch (e) { return send(res, 503, { error: 'Could not send the email right now — try again later' }); } }
      return send(res, 200, { ok: true });
    }
    const r = ACC.resetFinish(body.email, body.code, body.pw, String(body.did || ''), req.headers['user-agent']);
    if (!r.ok) { f.n++; if (f.n >= 8) { f.until = Date.now() + 15 * 60e3; f.n = 0; } lockFails.set(ip, f); return send(res, 403, { error: r.error }); }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Set-Cookie': [`${ACC_COOKIE}=${encodeURIComponent(r.cookie)}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`, `${MEM_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`] });
    return res.end(JSON.stringify({ ok: true }));
  }
  if (body.op === 'signup' || body.op === 'login') {   // v1.9.43 email + password
""")
# lock page (template literal rules: no backticks, no ${, no backslashes)
s = rep(s, '<p style="margin:12px 0 0;color:#6b7f93;font-size:11.5px;line-height:1.45">Forgot your password? Message the owner to reset it.</p>',
 '<a id="fp" href="#" style="display:inline-block;margin-top:12px;color:#f6cc4c;font-size:13.5px;font-weight:700;text-decoration:none">🔑 Forgot password?</a><br>')
s = rep(s, '<div id="pfB" style="display:none;text-align:left">',
 f'<input id="rc" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6-digit code from the email" style="display:none;{IS};margin-bottom:10px;text-align:center;letter-spacing:.2em"><div id="pfB" style="display:none;text-align:left">')
s = rep(s, "sw.textContent=own?'Member login':'Owner login';m.textContent=''}",
 "sw.textContent=own?'Member login':'Owner login';m.textContent='';const fg=x==='forgot'||x==='reset';E('rc').style.display=x==='reset'?'':'none';E('fp').style.display=fg||own?'none':'';E('pw').placeholder=x==='reset'?'New password':'Password';if(fg){E('em').style.display='';E('pw').style.display=x==='reset'?'':'none';E('pw2').style.display=x==='reset'?'':'none';E('pw').autocomplete='new-password';k.style.display='none';sub.textContent=x==='forgot'?'Type your account email. We will email you a 6-digit reset code.':'Type the 6-digit code from the email and your new password.';E('go').textContent=x==='forgot'?'SEND RESET CODE':'SET NEW PASSWORD';E('sg').textContent='Back to log in'}}")
FG = ("E('fp').onclick=e=>{e.preventDefault();setMode('forgot')};\n"
 "async function goFg(){const em=E('em').value.trim(),bad=t=>{m.style.color='#fca5a5';m.textContent=t};if(!em)return bad('Enter your email');let b={op:'forgot',email:em};"
 "if(mode==='reset'){const c=E('rc').value.trim(),pw=E('pw').value;if(c.length!==6)return bad('Type the 6 numbers from the email');if(pw.length<6)return bad('Password must be at least 6 characters');if(pw!==E('pw2').value)return bad('The two passwords are not the same');b={op:'reset',email:em,code:c,pw,did}}"
 "m.style.color='#8ea4b8';m.textContent='Please wait…';try{const r=await fetch('/api/unlock',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(b)});const j=await r.json().catch(()=>({}));"
 "if(r.ok&&j.ok){if(mode==='forgot'){setMode('reset');m.style.color='#86efac';m.textContent='📨 If '+em+' has an account, the code is on its way. Look in Spam too.';return}m.style.color='#86efac';m.textContent='✅ Password changed. Logging you in…';location.replace(location.pathname+location.search);return}"
 "bad(j.error||'Try again')}catch(e){bad('No connection — try again')}}\n")
assert '\\' not in FG and '`' not in FG and '${' not in FG
s = rep(s, "sw.onclick=e=>{e.preventDefault();setMode(own?'login':'owner')};", FG + "sw.onclick=e=>{e.preventDefault();setMode(own?'login':'owner')};")
s = rep(s, "f.onsubmit=e=>{e.preventDefault();if(mode==='login'||mode==='signup')return goAcc();", "f.onsubmit=e=>{e.preventDefault();if(mode==='forgot'||mode==='reset')return goFg();if(mode==='login'||mode==='signup')return goAcc();")
wr('server.js', s)

s = rd('public/app.js')
s = rep(s, "Forgot your password? Message the owner to reset it. Sentinel FX Prime", "Forgot your password? Log out, then tap 🔑 Forgot password? on the log-in page. Sentinel FX Prime")
wr('public/app.js', s)
print('part 2 (forgot password) patched')
