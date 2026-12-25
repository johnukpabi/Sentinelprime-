// Prime v1.9.43 👤 ACCOUNTS (owner Nov 14): "users … sign up and log in with email password and my access code".
// Anyone can create a FREE account (email + password). Free = 📒 Forming preview only (setups up to the owner's % limit, default 30%).
// Entering the owner's access code ONCE links it to the account and unlocks what that code allows — the code stays on ONE phone.
// One account = one phone at a time: logging in on a new phone logs the old phone out. Forgot password → the owner resets it.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const H = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const EMAIL = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,120}\.[a-z]{2,24}$/i;
const normE = e => String(e || '').trim().toLowerCase();
const phoneOf = ua => {
  ua = String(ua || '');
  const os = /android/i.test(ua) ? 'Android' : /iphone|ipad|ipod/i.test(ua) ? 'iPhone' : /windows/i.test(ua) ? 'Windows' : /mac os/i.test(ua) ? 'Mac' : /linux|cros/i.test(ua) ? 'Computer' : 'Device';
  let model = ''; const m = ua.match(/Android [\d.]+; ([^;)]+?)(?: Build|\))/i); if (m) model = m[1].replace(/\bwv\b/, '').trim();
  return (os + (model && !/^K$/i.test(model) ? ' · ' + model : '')).slice(0, 60);
};
function pwHash(pw, salt) { return crypto.scryptSync(String(pw), salt, 32, { N: 8192, r: 8, p: 1, maxmem: 32 * 1024 * 1024 }).toString('hex'); }
function create({ dataDir }) {
  const FILE = path.join(dataDir, 'accounts.json');
  let D = { v: 1, list: {}, freePct: 30 };
  try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); D = { ...D, ...j, list: j.list || {} }; } catch {}
  let saveT = null;
  const saveNow = () => { try { fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(D), { mode: 0o600 }); } catch (e) { console.error('accounts save', e.message); } };
  const save = soon => { clearTimeout(saveT); if (soon) { saveT = setTimeout(saveNow, 30e3); saveT.unref?.(); } else saveNow(); };
  if (!D.out145) { for (const x of Object.values(D.list)) { x.tok = null; x.kicked = null; } D.out145 = Date.now(); saveNow(); }   /* v1.9.45: everyone logs in again once (owner asked) */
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
  const byEmail = e => { const n = normE(e); return Object.values(D.list).find(a => a.email === n) || null; };
  const PW_MSG = 'Password needs 8+ characters with all 4: a capital letter (A-Z), a small letter (a-z), a number (0-9) and a symbol (like ! @ # $)';
  const pwStrong = pw => typeof pw === 'string' && pw.length >= 8 && pw.length <= 100 && /[a-z]/.test(pw) && /[A-Z]/.test(pw) && /[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw);   /* v1.9.46 */
  const pwOk = pw => typeof pw === 'string' && pw.length >= 6 && pw.length <= 100;
  function session(a, did, ua) {   // new login → new token; any older phone is logged out
    const tok = crypto.randomBytes(24).toString('hex');
    const ph = phoneOf(ua); if (a.tok && a.did && a.did !== did) a.kicked = { phone: ph, at: Date.now() };
    a.tok = H(tok); a.did = String(did).slice(0, 80); a.phone = ph; a.last = Date.now(); a.logins = (a.logins || 0) + 1; save();
    return a.id + '.' + tok;
  }
  function signup(email, pw, did, ua, prof) {
    const e = normE(email);
    if (!EMAIL.test(e)) return { error: 'Enter a real email address' };
    if (!pwStrong(pw)) return { error: PW_MSG };
    if (!did || String(did).length < 8) return { error: 'This phone could not be identified — allow storage / cookies and try again' };
    const pr = checkProf(prof); if (!pr.ok) return pr;
    if (byEmail(e)) return { error: 'An account with this email already exists — log in instead' };
    if (Object.keys(D.list).length >= 5000) return { error: 'Sign-ups are full right now — contact the owner' };
    const id = 'a' + crypto.randomBytes(6).toString('hex'), salt = crypto.randomBytes(16).toString('hex');
    const a = D.list[id] = { id, email: e, salt, pw: pwHash(pw, salt), created: Date.now(), code: null, ...pr.p, terms: Date.now() };
    return { ok: true, a, cookie: session(a, did, ua) };
  }
  function login(email, pw, did, ua) {
    const a = byEmail(email);
    if (!a || typeof pw !== 'string' || pwHash(pw, a.salt) !== a.pw) return { error: 'Wrong email or password', bad: true };
    if (a.off) return { error: 'This account is paused by the owner' };
    if (!did || String(did).length < 8) return { error: 'This phone could not be identified — allow storage / cookies and try again' };
    return { ok: true, a, cookie: session(a, did, ua) };
  }
  function parse(v) { if (!v) return null; v = decodeURIComponent(v); const i = v.indexOf('.'); if (i < 1) return null; return { id: v.slice(0, i), tok: v.slice(i + 1) }; }
  function fromCookie(v) {
    const p = parse(v); if (!p) return null; const a = D.list[p.id];
    if (!a || a.off || !a.tok || a.tok !== H(p.tok)) return null;
    SEEN.set(a.id, Date.now());
    if (Date.now() - (a.last || 0) > 5 * 60e3) { a.last = Date.now(); save(true); }
    return a;
  }
  function whyInvalid(v) {
    const p = parse(v); if (!p) return ''; const a = D.list[p.id];
    if (!a) return 'This account was deleted by the owner.';
    if (a.off) return 'This account is paused by the owner.';
    if (a.kicked && Date.now() - a.kicked.at < 30 * 864e5) return `You were logged out because this account was opened on another phone (${a.kicked.phone}). One account works on one phone at a time.`;
    return 'You were logged out — log in again.';
  }
  /* ✉️ email check: 6-digit code, 15 min, 5 tries, 1 send per 60 s, 6 sends per day */
  function newVerify(a) {
    const now = Date.now(); a.vs = (a.vs || []).filter(t => now - t < 864e5);
    if (a.vs.length && now - a.vs[a.vs.length - 1] < 60e3) return { error: `Wait ${Math.ceil((60e3 - (now - a.vs[a.vs.length - 1])) / 1000)} s before asking for a new code` };
    if (a.vs.length >= 6) return { error: 'Too many codes today — try again tomorrow or ask the owner' };
    const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
    a.vc = H(code + '|' + a.id); a.vx = now + 15 * 60e3; a.vt = 0; a.vs.push(now); save(); return { code };
  }
  function checkVerify(a, code) {
    code = String(code || '').replace(/\D/g, '');
    if (a.ver) return { ok: true };
    if (!a.vc) return { error: 'Tap “Send code” first' };
    if (Date.now() > a.vx) { a.vc = null; save(); return { error: 'This code expired — tap “Send code” again' }; }
    if (++a.vt > 5) { a.vc = null; save(); return { error: 'Too many wrong tries — tap “Send code” for a new one' }; }
    if (code.length !== 6 || H(code + '|' + a.id) !== a.vc) { save(); return { error: `Wrong code (${5 - a.vt} ${5 - a.vt === 1 ? 'try' : 'tries'} left)` }; }
    a.ver = Date.now(); a.vc = null; a.vx = null; save(); return { ok: true };
  }
  /* v1.9.45 🔑 forgot password: 6-digit code by email, 15 min, 5 tries, 1 per minute, 5 per day */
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
    if (!pwStrong(pw)) return { error: PW_MSG };
    if (a.off) return { error: 'This account is paused by the owner' };
    if (!did || String(did).length < 8) return { error: 'This phone could not be identified — allow storage / cookies and try again' };
    a.rc = null; a.salt = crypto.randomBytes(16).toString('hex'); a.pw = pwHash(pw, a.salt); a.ver = a.ver || Date.now();
    return { ok: true, a, cookie: session(a, did, ua) };
  }
  function logout(a) { if (a) { SEEN.delete(a.id); a.tok = null; a.kicked = null; save(); } }
  const pub = a => ({ id: a.id, email: a.email, created: a.created, last: a.last || null, phone: a.phone || null, code: a.code || null, ver: !!a.ver, off: !!a.off, logins: a.logins || 0, online: !!a.tok, name: a.fname ? a.fname + ' ' + a.lname : '', country: a.country || '', tel: a.tel || '', dob: a.dob || '', age: ageOf(a.dob), seen: SEEN.get(a.id) || a.last || null, on: !!a.tok && Date.now() - (SEEN.get(a.id) || 0) < ONLINE_MS });
  function list() { return Object.values(D.list).sort((x, y) => y.created - x.created).map(pub); }
  function ownerOp(op, b = {}) {
    if (op === 'freepct') { const n = Math.round(+b.pct); if (Number.isFinite(n) && n >= 0 && n <= 100) { D.freePct = n; save(); } return {}; }
    if (op === 'list') return {};
    if (op === 'logoutall') { let n = 0; for (const x of Object.values(D.list)) { if (x.tok) n++; x.tok = null; x.kicked = null; SEEN.delete(x.id); } save(); return { out: n }; }
    const a = b.id && D.list[b.id]; if (!a) throw new Error('unknown account');
    if (op === 'resetpw') {
      let pw = typeof b.pw === 'string' ? b.pw.trim() : '';
      if (!pw) { const A = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.randomBytes(8); pw = ''; for (let i = 0; i < 8; i++) pw += A[r[i] % A.length]; const x = crypto.randomBytes(3); pw = 'ABCDEFGHJKMNPQRSTUVWXYZ'[x[0] % 23] + pw + (x[1] % 8 + 2) + '#@$%&*!?'[x[2] % 8]; }
      if (!pwStrong(pw)) throw new Error(PW_MSG);
      a.salt = crypto.randomBytes(16).toString('hex'); a.pw = pwHash(pw, a.salt); a.tok = null; a.kicked = null; save();
      return { newPw: pw, email: a.email };
    }
    if (op === 'logout') { a.tok = null; a.kicked = null; }
    else if (op === 'verify') { a.ver = a.ver || Date.now(); a.vc = null; }
    else if (op === 'pause') { a.off = !!b.off; if (a.off) a.tok = null; }
    else if (op === 'delete') { delete D.list[a.id]; save(); return { deleted: a.id, code: a.code }; }
    else if (op === 'unlink') { const c = a.code; a.code = null; save(); return { unlinked: c }; }
    save(); return {};
  }
  function setCode(a, code) { a.code = code || null; save(); }
  return { resetStart, resetFinish, setProfile, profOf, checkProf, newVerify, checkVerify, signup, login, fromCookie, whyInvalid, logout, list, ownerOp, setCode, byId: id => D.list[id] || null, freePct: () => D.freePct, count: () => Object.keys(D.list).length, normE };
}
module.exports = { create };
