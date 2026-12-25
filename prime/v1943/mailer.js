// Prime v1.9.43 ✉️ MAILER — Brevo free plan (300 emails/day, no card). The owner pastes the API key in Owner panel → Accounts.
// The key is stored on the server only (data/mail.json, chmod 600) and never sent back to any phone (only its last 4 characters).
'use strict';
const fs = require('fs'), path = require('path'), https = require('https');
const EMAIL = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,120}\.[a-z]{2,24}$/i;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function create({ dataDir, log = () => {} }) {
  const FILE = path.join(dataDir, 'mail.json');
  let C = { key: '', from: '', fromName: 'Sentinel FX Prime', owner: '', notify: true, day: '', sent: 0, lastErr: '', lastOk: 0 };
  try { C = { ...C, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch {}
  const save = () => { try { fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(C), { mode: 0o600 }); } catch (e) { console.error('mail save', e.message); } };
  const ready = () => !!(C.key && EMAIL.test(C.from));
  const today = () => new Date(Date.now() + 3600e3).toISOString().slice(0, 10);   // WAT day
  function post(body) {
    return new Promise((resolve, reject) => {
      const data = Buffer.from(JSON.stringify(body));
      const rq = https.request({ hostname: 'api.brevo.com', path: '/v3/smtp/email', method: 'POST', timeout: 20000,
        headers: { 'api-key': C.key, 'Content-Type': 'application/json', Accept: 'application/json', 'Content-Length': data.length } }, r => {
        let s = ''; r.on('data', d => { if (s.length < 4000) s += d; }); r.on('end', () => {
          if (r.statusCode >= 200 && r.statusCode < 300) return resolve(true);
          let m = s; try { const j = JSON.parse(s); m = j.message || j.code || s; } catch {}
          reject(new Error('Brevo ' + r.statusCode + ': ' + String(m).slice(0, 160)));
        });
      });
      rq.on('timeout', () => rq.destroy(new Error('Brevo timeout'))); rq.on('error', reject); rq.end(data);
    });
  }
  // kind 'user' = verification code (always first in line) · 'owner' = sign-up notice (stops at 250/day so codes always have room)
  async function send(to, subject, html, kind = 'user') {
    if (!ready()) throw new Error('Email is not set up yet');
    if (!EMAIL.test(String(to || ''))) throw new Error('bad email address');
    const d = today(); if (C.day !== d) { C.day = d; C.sent = 0; }
    if (C.sent >= (kind === 'owner' ? 250 : 295)) throw new Error('Daily email limit reached (Brevo free = 300/day)');
    try {
      await post({ sender: { email: C.from, name: C.fromName || 'Sentinel FX Prime' }, to: [{ email: to }], subject: String(subject).slice(0, 150),
        htmlContent: `<div style="font-family:Arial,Helvetica,sans-serif;background:#05090f;padding:24px;color:#e6edf5"><div style="max-width:460px;margin:auto;background:#0b1520;border:1px solid #6b571d;border-radius:14px;padding:24px">
<div style="color:#f6cc4c;font-weight:bold;letter-spacing:2px;font-size:15px">SENTINEL FX PRIME</div>${html}
<p style="color:#6b7f93;font-size:11px;margin-top:22px;line-height:1.5">Sentinel FX Prime by Greg Ballerz (GB_FX). Trading carries a high risk of loss. If you did not ask for this email you can ignore it.</p></div></div>` });
      C.sent++; C.lastOk = Date.now(); C.lastErr = ''; save(); return true;
    } catch (e) { C.lastErr = e.message; save(); log('[mail] ' + e.message); throw e; }
  }
  const sendCode = (to, code) => send(to, `Your Sentinel FX Prime code: ${code}`, `<p style="font-size:15px;line-height:1.5;margin:18px 0 8px">Your email check code is:</p>
<div style="font:bold 34px monospace;letter-spacing:8px;color:#fff;background:#05090f;border:1px dashed #8a6210;border-radius:10px;padding:14px;text-align:center">${esc(code)}</div>
<p style="color:#8ea4b8;font-size:13px;line-height:1.5">Type it in the Prime app. It works for 15 minutes. Never share this code with anyone.</p>`, 'user');
  function notifyOwner(subject, lines) {
    if (!ready() || !C.notify || !EMAIL.test(C.owner)) return Promise.resolve(false);
    return send(C.owner, subject, `<p style="font-size:15px;line-height:1.6;margin:18px 0 0">${lines.map(esc).join('<br>')}</p>`, 'owner').catch(() => false);
  }
  const view = () => ({ ready: ready(), keyTail: C.key ? C.key.slice(-4) : '', from: C.from, fromName: C.fromName, owner: C.owner, notify: !!C.notify, sentToday: C.day === today() ? C.sent : 0, lastErr: C.lastErr, lastOk: C.lastOk || null });
  async function ownerSet(b = {}) {
    if (typeof b.key === 'string' && b.key.trim()) C.key = b.key.trim().slice(0, 200);
    if (b.clearKey === true) C.key = '';
    if (typeof b.from === 'string') { const f = b.from.trim().toLowerCase(); if (f && !EMAIL.test(f)) throw new Error('Sender email is not valid'); C.from = f; }
    if (typeof b.fromName === 'string') C.fromName = b.fromName.trim().slice(0, 60) || 'Sentinel FX Prime';
    if (typeof b.owner === 'string') { const o = b.owner.trim().toLowerCase(); if (o && !EMAIL.test(o)) throw new Error('Your email is not valid'); C.owner = o; }
    if (typeof b.notify === 'boolean') C.notify = b.notify;
    save();
    if (b.test) { const to = EMAIL.test(C.owner) ? C.owner : C.from; await send(to, 'Sentinel FX Prime · test email ✅', '<p style="font-size:15px;line-height:1.5;margin:18px 0 0">Email works. Sign-up codes and your sign-up alerts will come from this address.</p>', 'owner'); return { tested: to }; }
    return {};
  }
  return { ready, send, sendCode, notifyOwner, view, ownerSet };
}
module.exports = { create };
