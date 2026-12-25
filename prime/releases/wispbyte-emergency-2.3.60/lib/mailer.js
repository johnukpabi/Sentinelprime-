// Prime v1.9.44 ✉️ MAILER — owner's own Gmail (App password, ≈500 emails/day, free). Brevo closed the owner's account on Nov 15 → Gmail only.
// The App password is stored on the server only (data/mail.json, chmod 600) and never sent back to any phone (only its last 4 characters).
// Plain SMTP over TLS (smtp.gmail.com:465) with Node's built-in tls module — no extra packages.
'use strict';
const fs = require('fs'), path = require('path'), tls = require('tls'), crypto = require('crypto');
const EMAIL = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,120}\.[a-z]{2,24}$/i;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const b64 = s => Buffer.from(String(s), 'utf8').toString('base64');
const SMTP_HOST = process.env.MAIL_SMTP_HOST || 'smtp.gmail.com', SMTP_PORT = +process.env.MAIL_SMTP_PORT || 465;

function smtpSend({ user, pass, from, fromName, to, subject, html }) {
  return new Promise((resolve, reject) => {
    let buf = '', step = 0, done = false;
    const sock = tls.connect({ host: SMTP_HOST, port: SMTP_PORT, servername: SMTP_HOST, rejectUnauthorized: !process.env.MAIL_SMTP_INSECURE });
    const fail = e => { if (done) return; done = true; try { sock.destroy(); } catch {} reject(e instanceof Error ? e : new Error(String(e))); };
    const t = setTimeout(() => fail(new Error('Gmail did not answer (timeout)')), 25000);
    const w = s => sock.write(s + '\r\n');
    const body = b64(html).replace(/.{1,76}/g, '$&\r\n');
    const msg = [`From: =?UTF-8?B?${b64(fromName)}?= <${from}>`, `To: <${to}>`, `Subject: =?UTF-8?B?${b64(subject)}?=`, `Date: ${new Date().toUTCString()}`,
      `Message-ID: <${crypto.randomBytes(12).toString('hex')}@${from.split('@')[1]}>`, 'MIME-Version: 1.0', 'Content-Type: text/html; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', body].join('\r\n');
    // each step: expected reply code → what to send next
    const steps = [
      ['220', () => w('EHLO sentinel-fx-prime')],
      ['250', () => w('AUTH LOGIN')],
      ['334', () => w(b64(user))],
      ['334', () => w(b64(pass))],
      ['235', () => w(`MAIL FROM:<${from}>`)],
      ['250', () => w(`RCPT TO:<${to}>`)],
      ['250', () => w('DATA')],
      ['354', () => sock.write(msg.replace(/\r\n\./g, '\r\n..') + '\r\n.\r\n')],
      ['250', () => { w('QUIT'); done = true; clearTimeout(t); resolve(true); setTimeout(() => { try { sock.end(); } catch {} }, 300); }],
    ];
    sock.setEncoding('utf8');
    sock.on('data', d => {
      buf += d; let i;
      while ((i = buf.indexOf('\r\n')) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 2);
        if (done) continue;
        if (!/^\d{3} /.test(line)) continue;   // multi-line reply ("250-…") → wait for the last line
        const code = line.slice(0, 3), [want, next] = steps[step] || [];
        if (!want) continue;
        if (code !== want) {
          clearTimeout(t);
          if (step === 3 || /^535/.test(line)) return fail(new Error('Gmail refused the login — check the Gmail address and the 16-letter App password'));
          if (/^55[04]/.test(line) && /limit/i.test(line)) return fail(new Error('Gmail daily sending limit reached — try again tomorrow'));
          return fail(new Error('Gmail: ' + line.slice(0, 140)));
        }
        step++; next();
      }
    });
    sock.on('error', e => { clearTimeout(t); fail(new Error(/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|EHOSTUNREACH/.test(e.code || '') ? 'Could not reach Gmail from the server (' + e.code + ')' : 'Gmail connection error: ' + e.message)); });
    sock.on('close', () => { clearTimeout(t); if (!done) fail(new Error('Gmail closed the connection')); });
  });
}

function create({ dataDir, log = () => {} }) {
  const FILE = path.join(dataDir, 'mail.json');
  let C = { mode: 'gmail', user: '', pass: '', fromName: 'Sentinel FX Prime', owner: '', notify: true, day: '', sent: 0, lastErr: '', lastOk: 0 };
  try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); C = { ...C, ...j }; if (j.mode !== 'gmail') { C.mode = 'gmail'; C.user = C.user || ''; C.pass = C.pass || ''; delete C.key; delete C.from; } } catch {}   // old Brevo settings → dropped (account closed)
  const save = () => { try { fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(C), { mode: 0o600 }); } catch (e) { console.error('mail save', e.message); } };
  const ready = () => !!(EMAIL.test(C.user) && C.pass && C.pass.length >= 16);
  const today = () => new Date(Date.now() + 3600e3).toISOString().slice(0, 10);   // WAT day
  // kind 'user' = verification code (always first) · 'owner' = sign-up notice (stops at 400/day so codes always have room)
  async function send(to, subject, html, kind = 'user') {
    if (!ready()) throw new Error('Email is not set up yet');
    if (!EMAIL.test(String(to || ''))) throw new Error('bad email address');
    const d = today(); if (C.day !== d) { C.day = d; C.sent = 0; }
    if (C.sent >= (kind === 'owner' ? 400 : 480)) throw new Error('Daily email limit reached (Gmail ≈ 500/day)');
    const full = `<div style="font-family:Arial,Helvetica,sans-serif;background:#05090f;padding:24px;color:#e6edf5"><div style="max-width:460px;margin:auto;background:#0b1520;border:1px solid #6b571d;border-radius:14px;padding:24px">
<div style="color:#f6cc4c;font-weight:bold;letter-spacing:2px;font-size:15px">SENTINEL FX PRIME</div>${html}
<p style="color:#6b7f93;font-size:11px;margin-top:22px;line-height:1.5">Sentinel FX Prime by Greg Ballerz (GB_FX). Trading carries a high risk of loss. If you did not ask for this email you can ignore it.</p></div></div>`;
    try { await smtpSend({ user: C.user, pass: C.pass, from: C.user, fromName: C.fromName || 'Sentinel FX Prime', to, subject: String(subject).slice(0, 150), html: full });
      C.sent++; C.lastOk = Date.now(); C.lastErr = ''; save(); return true;
    } catch (e) { C.lastErr = e.message; save(); log('[mail] ' + e.message); throw e; }
  }
  const sendCode = (to, code) => send(to, `Your Sentinel FX Prime code: ${code}`, `<p style="font-size:15px;line-height:1.5;margin:18px 0 8px">Your email check code is:</p>
<div style="font:bold 34px monospace;letter-spacing:8px;color:#fff;background:#05090f;border:1px dashed #8a6210;border-radius:10px;padding:14px;text-align:center">${esc(code)}</div>
<p style="color:#8ea4b8;font-size:13px;line-height:1.5">Type it in the Prime app. It works for 15 minutes. Never share this code with anyone.</p>`, 'user');
  const sendAccess = (to, name, code, exp, site) => send(to, `Your Sentinel FX Prime access code: ${code}`, `<p style="font-size:15px;line-height:1.5;margin:18px 0 8px">Hi ${esc(name || '')}, your access code is ready:</p>
<div style="font:bold 26px monospace;letter-spacing:3px;color:#fff;background:#05090f;border:1px dashed #8a6210;border-radius:10px;padding:14px;text-align:center">${esc(code)}</div>
<p style="color:#e6edf5;font-size:14px;line-height:1.55">It is already added to your account (${esc(to)}). Just open Prime and log in. Your sections are unlocked.<br>If the app ever asks for a code, type it once in <b>More → Have an access code?</b></p>
<p style="color:#8ea4b8;font-size:13px;line-height:1.5">${exp ? 'Valid until ' + esc(exp) + '. ' : 'No expiry. '}It works on one phone only. Never share it.${site ? '<br>Open Prime: <a href="' + esc(site) + '" style="color:#f6cc4c">' + esc(site) + '</a>' : ''}</p>`, 'user');
  const sendReset = (to, code) => send(to, `Your Sentinel FX Prime password reset code: ${code}`, `<p style="font-size:15px;line-height:1.5;margin:18px 0 8px">You asked to reset your Prime password. Your reset code is:</p>
<div style="font:bold 34px monospace;letter-spacing:8px;color:#fff;background:#05090f;border:1px dashed #8a6210;border-radius:10px;padding:14px;text-align:center">${esc(code)}</div>
<p style="color:#8ea4b8;font-size:13px;line-height:1.5">Type it on the Prime log-in page with your new password. It works for 15 minutes. If you did not ask for this, ignore this email. Your password stays the same.</p>`, 'user');
  function notifyOwner(subject, lines) {
    if (!ready() || !C.notify) return Promise.resolve(false);
    const to = EMAIL.test(C.owner) ? C.owner : C.user;
    return send(to, subject, `<p style="font-size:15px;line-height:1.6;margin:18px 0 0">${lines.map(esc).join('<br>')}</p>`, 'owner').catch(() => false);
  }
  const view = () => ({ ready: ready(), mode: 'gmail', passTail: C.pass ? C.pass.slice(-4) : '', user: C.user, fromName: C.fromName, owner: C.owner, notify: !!C.notify, sentToday: C.day === today() ? C.sent : 0, lastErr: C.lastErr, lastOk: C.lastOk || null });
  async function ownerSet(b = {}) {
    if (typeof b.user === 'string') { const u = b.user.trim().toLowerCase(); if (u && !EMAIL.test(u)) throw new Error('Gmail address is not valid'); C.user = u; }
    if (typeof b.pass === 'string' && b.pass.trim()) { const p = b.pass.replace(/\s+/g, ''); if (p.length < 16) throw new Error('The App password has 16 letters — copy all of it'); C.pass = p.slice(0, 64); }
    if (b.clear === true) { C.pass = ''; }
    if (typeof b.owner === 'string') { const o = b.owner.trim().toLowerCase(); if (o && !EMAIL.test(o)) throw new Error('Your email is not valid'); C.owner = o; }
    if (typeof b.notify === 'boolean') C.notify = b.notify;
    save();
    if (b.test) { if (!ready()) throw new Error('Fill in the Gmail address and the App password first'); const to = EMAIL.test(C.owner) ? C.owner : C.user; await send(to, 'Sentinel FX Prime · test email ✅', '<p style="font-size:15px;line-height:1.5;margin:18px 0 0">Email works. Sign-up codes and your sign-up alerts will come from this Gmail.</p>', 'owner'); return { tested: to }; }
    return {};
  }
  return { ready, send, sendCode, sendAccess, sendReset, notifyOwner, view, ownerSet };
}
module.exports = { create, smtpSend };
