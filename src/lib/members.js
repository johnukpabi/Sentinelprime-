// Sentinel FX Prime v1.5 · member access codes (owner request Nov 10).
// The owner makes a code for each person. The first phone that logs in with it owns it (1 code = 1 phone).
// About 70% of the app is locked for members; the owner unlocks sections per phone. Owner keeps full access.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');

// 9 sections. OPEN = given to every member; the other 6 (≈70%) stay locked until the owner unlocks them for that phone.
// v1.5.1: open = full for everyone · pv = LITE until unlocked (1 strong setup + low scores, other strong setups 🔒) · neither = fully locked
const FEATS = [
  { k: 'signal', label: 'Live signals', open: false, pv: true },
  { k: 'forming', label: 'Forming plans', open: false, pv: true },
  { k: 'reversal', label: 'Reversal plans', open: false, pv: true },
  { k: 'flow', label: 'Money Flow', open: false },   // v1.6.5 FLOW agent
  { k: 'analysis', label: 'Analysis & agents', open: false, pv: true },
  { k: 'screener', label: 'Screener & charts', open: false, pv: true },
  { k: 'stats', label: 'Stats & results', open: true },
  { k: 'news', label: 'AI News', open: true },
  { k: 'alerts', label: 'Push alerts', open: false },
  { k: 'ctrader', label: 'cTrader auto-trade', open: false },
  { k: 'ai', label: '🤖 John AI helper', open: true },   // v1.6.9
  { k: 'gapsniper', label: '🎯 Gap Sniper (advanced)', open: false },   // v1.9.12 owner-only grant
  { k: 'edge', label: '💠 PRIME X Edge Stack', open: false },
  { k: 'keys', label: '🔑 Key Levels', open: false },   // v1.9.27 display-only levels (in "Unlock all")   // v1.9.22 owner-only grant (not in "Unlock all")
  { k: 'agents', label: '🤖 Key Level Agents (signals)', open: false },
  { k: 'isd', label: '🏦 PRIME X II (Institutional S&D)', open: false },
  { k: 'super', label: '🏆 SUPER SIGNAL', open: false },
  { k: 'nine', label: '🛡 NINE AGENTS (signals)', open: false },
  { k: 'liq', label: '💧 LIQUIDITY (up to 3 a day)', open: false },
  { k: 'ws', label: '🏦 WALL STREET (owner test)', open: false },
  { k: 'ob', label: '🧱 ORDER BLOCKS (owner test)', open: false },   // v1.9.80 owner-only grant
  { k: 'sniper', label: '🎯 SNIPER + 📐 TOP-DOWN (owner test)', open: false },   // v2.0.0 owner-only grant
  { k: 'p98', label: '💳 OBSIDIAN 98 (🖤 Obsidian 98 + 🖤 OBSIDIAN · ₿ BTC·ETH + their Forming + push)', open: false },   // v2.0.33 paid package
  { k: 'fvgx', label: '🧲 FVG · iFVG ELITE (owner test)', open: false },
  /* v2.0.68 👁 OWNER VIEWER (owner: "a duplicate of my owner panel … unable to change anything … me giving access codes") — view only; the owner ticks which parts */
  { k: 'oview', label: '👁 OWNER VIEWER — sees your Owner panel (view only, can never change anything)', open: false },
  { k: 'ov_desks', label: '👁 Viewer · your owner-only desks (VeloPerps, owner test data)', open: false },
  { k: 'ov_alerts', label: '👁 Viewer · your owner alerts (middle-screen cards + owner app)', open: false },
  { k: 'ov_settings', label: '👁 Viewer · Owner panel: settings, engines, Forming log', open: false },
  { k: 'ov_members', label: '👁 Viewer · Owner panel: members + devices (codes, emails, phones hidden)', open: false },
  { k: 'ov_pay', label: '👁 Viewer · Owner panel: payments (keys + bank details hidden)', open: false },
  { k: 'ov_ct', label: '👁 Viewer · Owner panel: cTrader auto-trade (account numbers hidden)', open: false },   // v1.9.76 owner-only grant   // v1.9.71 owner-only grant   // v1.9.69 owner-only grant   // v1.9.66 owner-only grant (not in "Unlock all")   // v1.9.55 owner-only grant   // v1.9.48 owner-only grant (not in "Unlock all")   // v1.9.29 owner-only grant (not in "Unlock all")
];
const FK = new Set(FEATS.map(f => f.k));
const DEF_FEATS = FEATS.filter(f => f.open).map(f => f.k);
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no 0/O/1/I
const newCode = () => { let s = String(crypto.randomInt(1, 10)); for (let i = 1; i < 8; i++) s += crypto.randomInt(0, 10); return s.slice(0, 4) + '-' + s.slice(4); };   /* v2.3.40 John: "Code should be numbers" — 8 digits; old GB- codes still work */
const norm = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const phoneOf = ua => {
  ua = String(ua || '');
  const os = /android/i.test(ua) ? 'Android' : /iphone|ipad|ipod/i.test(ua) ? 'iPhone' : /windows/i.test(ua) ? 'Windows' : /mac os/i.test(ua) ? 'Mac' : /linux|cros/i.test(ua) ? 'Computer' : 'Device';
  let model = ''; const m = ua.match(/Android [\d.]+; ([^;)]+?)(?: Build|\))/i); if (m) model = m[1].replace(/\bwv\b/, '').trim();
  return (os + (model && !/^K$/i.test(model) ? ' · ' + model : '')).slice(0, 60);
};

function create({ dataDir, onChange = () => {} }) {
  const FILE = path.join(dataDir, 'members.json');
  let D = { v: 2, list: {}, defFeats: DEF_FEATS.slice() };
  let fileV = 2; try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); fileV = j.v || 1; D = { ...D, ...j, list: j.list || {} }; } catch {}
  if (fileV !== 2) {   // v1.5.1: signals/forming/reversal/analysis/screener became LITE by default (old default had signals fully open)
    const old = 'news,signal,stats'; if (D.defFeats.slice().sort().join() === old) D.defFeats = DEF_FEATS.slice();
    for (const m of Object.values(D.list)) if ((m.feats || []).slice().sort().join() === old) m.feats = DEF_FEATS.slice();
    D.v = 2; try { fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(D), { mode: 0o600 }); } catch {}
  }
  if (!D.aiMig) {   // v1.6.9: John is for everyone — give it to existing members once (the owner can still lock it per member)
    D.aiMig = 1; if (!D.defFeats.includes('ai')) D.defFeats.push('ai'); for (const x of Object.values(D.list)) { x.feats = x.feats || []; if (!x.feats.includes('ai')) x.feats.push('ai'); }
    try { fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(D), { mode: 0o600 }); } catch {}
  }
  let saveT = null;
  const saveNow = () => { try { fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(D), { mode: 0o600 }); } catch (e) { console.error('members save', e.message); } };
  const save = soon => { if (soon) { clearTimeout(saveT); saveT = setTimeout(saveNow, 30e3); saveT.unref?.(); } else { clearTimeout(saveT); saveNow(); } onChange(); };
  // Permanent Assistant seed (owner order): Railway env ASSISTANT_CODE survives redeploys,
  // unlike members.json which resets to the committed snapshot. The value lives only in
  // Railway Variables + the assistant brain box - never in the repo (repo is public).
  // A paused (off) member is respected; deleting it resurrects on next boot by design.
  try {
    const seedCode = String(process.env.ASSISTANT_CODE || '').trim();
    if (seedCode.length >= 8 && !Object.values(D.list).some(x => norm(x.code) === norm(seedCode))) {
      D.list.massistantseed1 = { id: 'massistantseed1', code: seedCode, name: '\u{1F441} Assistant', created: Date.now(), exp: null, feats: FEATS.map(f => f.k), did: 'arenacheckrail1', boundAt: Date.now(), phone: 'Arena assistant check', endpoints: [] };
      saveNow();
    }
  } catch (e) { console.error('assistant seed', e.message); }
  // Second unique Assistant PANEL code (owner order): view-only owner-panel access on the
  // assistant's second phone (arenacheckrail2). The code is high-entropy, generated by the
  // assistant and stored ONLY in its brain box; this public repo carries just a salted
  // SHA-256 hash (below). Viewer feats mirror the app's own viewer-code maker: every feat
  // except ov_settings (personal owner settings stay owner's). Owner switch-off = pause or
  // delete the 'Assistant Panel' row in the panel members list (pause sticks per deployment).
  try {
    if (!D.list.massistantpanel1) {
      D.list.massistantpanel1 = { id: 'massistantpanel1', code: 'PANEL-HASH', name: '\u{1F441} Assistant Panel', created: Date.now(), exp: null, feats: FEATS.map(f => f.k).filter(k => k !== 'ov_settings'), did: 'arenacheckrail2', boundAt: Date.now(), phone: 'Arena assistant panel check', endpoints: [] };
      saveNow();
    }
  } catch (e) { console.error('assistant panel seed', e.message); }
  const PANEL_HASH = 'fd2339d446ed320db23479f4015760aded8689edb20fdce06ad454c8efa16266';
  const panelOk = c => { try { const h = crypto.createHash('sha256').update('sfx-assistant-panel-v1|' + norm(c)).digest('hex'); const a = Buffer.from(h, 'hex'), b = Buffer.from(PANEL_HASH, 'hex'); return a.length === b.length && crypto.timingSafeEqual(a, b); } catch (e) { return false; } };
  const byCode = c => { const n = norm(c); return Object.values(D.list).find(m => m.id === 'massistantpanel1' ? panelOk(c) : norm(m.code) === n) || null; };
  const expired = m => m.exp && Date.now() > m.exp;
  const valid = (m, did) => !!m && !m.off && !expired(m) && !!m.did && m.did === did;
  const has = (m, k) => !!m && (m.feats || []).includes(k);

  // phone login with a code: binds the code to this phone the first time
  function login(code, did, ua) {
    const m = byCode(code);
    if (!m) return { error: 'Wrong access code' };
    if (m.off) return { error: 'This access code is paused by the owner' };
    if (expired(m)) return { error: 'This access code expired on ' + new Date(m.exp).toLocaleDateString('en-GB', { timeZone: 'Africa/Lagos' }) + ' — ask the owner to renew it' };
    if (!did || String(did).length < 8) return { error: 'This phone could not be identified — allow storage / cookies and try again' };
    if (m.did && m.did !== did) return { error: 'This code is already used on another phone. Ask the owner to reset it.' };
    const first = !m.did;
    if (first) { m.did = String(did).slice(0, 80); m.boundAt = Date.now(); m.phone = phoneOf(ua); }
    if (m.id === 'massistantpanel1') m.code = String(code); // session cookie carries the presented panel code; persists only in runtime members.json, never in the repo
    m.last = Date.now(); save();
    return { ok: true, m, first };
  }
  // every request: cookie "code|did"
  function fromCookie(v) {
    if (!v) return null; const i = v.lastIndexOf('|'); if (i < 0) return null;
    const m = byCode(v.slice(0, i)), did = v.slice(i + 1);
    if (!valid(m, did)) return null;
    if (Date.now() - (m.last || 0) > 5 * 60e3) { m.last = Date.now(); save(true); }
    return m;
  }
  function whyInvalid(v) {   // for the lock page message
    if (!v) return ''; const i = v.lastIndexOf('|'); const m = i > 0 ? byCode(v.slice(0, i)) : null;
    if (!m) return 'Your access was removed by the owner.';
    if (m.off) return 'Your access is paused by the owner.';
    if (expired(m)) return 'Your access code has expired — ask the owner to renew it.';
    if (m.did !== v.slice(i + 1)) return 'Your access was moved to another phone. Ask the owner.';
    return '';
  }
  const pub = m => ({ id: m.id, code: m.code, name: m.name, created: m.created, exp: m.exp || null, expired: !!expired(m), off: !!m.off, feats: m.feats || [], did: m.did ? m.did.slice(-6) : null,
    phone: m.phone || null, email: m.email || null, boundAt: m.boundAt || null, last: m.last || null, ct: m.ct || null, alerts: (m.endpoints || []).length });
  function list() { return Object.values(D.list).sort((a, b) => b.created - a.created).map(pub); }

  function ownerOp(op, b = {}) {
    const m = b.id && D.list[b.id];
    const feats = x => Array.isArray(x) ? [...new Set(x.filter(k => FK.has(k)))] : null;
    const days = x => { const d = +x; return d > 0 ? Math.min(3650, Math.round(d)) : 0; };
    if (op === 'create') {
      const n = Object.keys(D.list).length; if (n >= 300) throw new Error('300 codes is the limit — delete old ones first');
      const name = String(b.name || '').trim().slice(0, 40) || 'Member ' + (n + 1);
      let code; do code = newCode(); while (byCode(code));
      const id = 'm' + crypto.randomBytes(5).toString('hex'), d = days(b.days);
      D.list[id] = { id, code, name, created: Date.now(), exp: d ? Date.now() + d * 864e5 : null, feats: feats(b.feats) || D.defFeats.slice(), did: null, endpoints: [] };
      save(); return { made: pub(D.list[id]) };
    }
    if (op === 'defaults') { const f = feats(b.feats); if (f) { D.defFeats = f; save(); } return {}; }
    if (!m) { if (op === 'list') return {}; throw new Error('unknown code'); }
    if (op === 'feats') { const f = feats(b.feats); if (f) m.feats = f; }
    else if (op === 'name') m.name = String(b.name || '').trim().slice(0, 40) || m.name;
    else if (op === 'extend') { const d = days(b.days); m.exp = d ? Math.max(Date.now(), m.exp || Date.now()) + d * 864e5 : null; }
    else if (op === 'pause') m.off = !!b.off;
    else if (op === 'reset') { m.did = null; m.boundAt = null; m.phone = null; m.endpoints = []; }
    else if (op === 'delete') { delete D.list[m.id]; save(); return { deleted: m.id }; }
    save(); return {};
  }
  function addEndpoint(m, ep) { if (!m || typeof ep !== 'string' || !/^https:\/\//.test(ep)) return; m.endpoints = (m.endpoints || []).filter(e => e !== ep).concat(ep).slice(-3); save(); }
  function dropEndpoint(ep) { let ch = false; for (const m of Object.values(D.list)) if ((m.endpoints || []).includes(ep)) { m.endpoints = m.endpoints.filter(e => e !== ep); ch = true; } if (ch) save(); }
  function alertEndpoints() { const out = []; for (const m of Object.values(D.list)) if (!m.off && !expired(m) && m.did && has(m, 'alerts') && has(m, 'signal')) out.push(...(m.endpoints || [])); return out; }
  function endpointsWith(ks) { const out = []; for (const m of Object.values(D.list)) if (!m.off && !expired(m) && m.did && ks.every(k => has(m, k))) out.push(...(m.endpoints || [])); return out; }
  /* v1.9.43 accounts: the code is linked to ONE account and stays on ONE phone */
  function linkAcc(code, a) {
    const m = byCode(code);
    if (!m) return { error: 'Wrong access code' };
    if (m.off) return { error: 'This access code is paused by the owner' };
    if (expired(m)) return { error: 'This access code has expired — ask the owner to renew it' };
    if (m.acc && m.acc !== a.id) return { error: 'This code is already used by another account' };
    if (m.did && m.did !== a.did) return { error: 'This code is already used on another phone. Ask the owner to reset it.' };
    const first = !m.did; m.acc = a.id; m.email = a.email; if (m.id === 'massistantpanel1') m.code = String(code);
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
  const setCt = (m, ct) => { if (!m) return; const s = JSON.stringify(ct || null); if (JSON.stringify(m.ct || null) !== s) { m.ct = ct; save(true); } };
  return { linkAcc, ofAcc, unlinkAcc, byCode, FEATS, login, fromCookie, whyInvalid, has, list, ownerOp, pub, addEndpoint, dropEndpoint, alertEndpoints, endpointsWith, setCt, all: () => Object.values(D.list), defFeats: () => D.defFeats, expired };
}
module.exports = { create, FEATS, norm };
