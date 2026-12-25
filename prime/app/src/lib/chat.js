// Sentinel FX Prime v1.5.9 · GROUP CHAT (owner Nov 11: "create a chat box group box to connect the users and interaction with everyone").
// Owner choices: Prime only · everyone who can open the app can read AND post · members pick a nickname once (the owner can rename) ·
// the owner shows as 👑 Greg Ballerz. The owner can delete any message, mute / unmute a member, rename a member and close / open the chat.
// Plain text only (no HTML, links are shown as text, never clickable). Stored in data/chat.json (last 600 messages).
// v1.6.0 NOTIFICATIONS (owner Nov 11: "Your messages + replies to them"): when the owner posts, every member is notified; when someone
// replies to a message, that message's author is notified. Web push (browser / iPhone Home Screen app) + the Android app's alert poll.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const MAX = 600, LEN = 500, GAP = 2000, PAGE = 150;
// v1.7.0 📎 PICTURES + FILES (owner Nov 12: "Make it so l can send pictures files both on John and my app chat box").
// Files live in data/files/<random id> (no extension, never executed). Only people logged in to Prime can open them (/api/file/<id>).
// Safe types only (pictures, PDF, Office, text, audio, short video) checked by their first bytes. Max 6 MB each, 45 MB for the whole chat
// (oldest files are removed first — the message then says "file expired"). Members: 25 files a day. Pictures are shrunk on the phone first.
const FMAX = 6e6, FTOTAL = 45e6, FDAY = 25;
const FT = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', pdf: 'application/pdf', txt: 'text/plain; charset=utf-8', csv: 'text/csv; charset=utf-8',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', opus: 'audio/ogg', wav: 'audio/wav', mp4: 'video/mp4' };
function magicOk(ext, b) {
  const h = b.subarray(0, 12), hex = h.toString('hex'), asc = h.toString('latin1');
  if (ext === 'jpg' || ext === 'jpeg') return hex.startsWith('ffd8ff');
  if (ext === 'png') return hex.startsWith('89504e47');
  if (ext === 'gif') return asc.startsWith('GIF8');
  if (ext === 'webp') return asc.startsWith('RIFF') && asc.slice(8, 12) === 'WEBP';
  if (ext === 'pdf') return asc.startsWith('%PDF');
  if (ext === 'docx' || ext === 'xlsx' || ext === 'pptx') return hex.startsWith('504b0304');
  if (ext === 'doc' || ext === 'xls' || ext === 'ppt') return hex.startsWith('d0cf11e0');
  if (ext === 'txt' || ext === 'csv') return !/<(script|html|svg|iframe)/i.test(b.subarray(0, 4096).toString('utf8'));
  if (ext === 'wav') return asc.startsWith('RIFF');
  if (ext === 'ogg' || ext === 'opus') return asc.startsWith('OggS');
  if (ext === 'mp4' || ext === 'm4a') return asc.slice(4, 8) === 'ftyp';
  if (ext === 'mp3') return asc.startsWith('ID3') || (h[0] === 0xff && (h[1] & 0xe0) === 0xe0);
  if (ext === 'aac') return h[0] === 0xff && (h[1] & 0xf0) === 0xf0;
  return false;
}

function create({ dataDir, ownerName = 'Greg Ballerz', realName = () => null, notify = () => {}, subscribe = () => {} }) {
  const FILE = path.join(dataDir, 'chat.json');
  let D = { msgs: [], nicks: {}, muted: {}, seq: 0, off: false, push: {}, live: null };
  try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); D = { ...D, ...j, nicks: j.nicks || {}, muted: j.muted || {}, push: j.push || {}, msgs: Array.isArray(j.msgs) ? j.msgs : [] }; } catch {}
  let tSave = null;
  const save = () => { clearTimeout(tSave); tSave = setTimeout(() => { try { fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(D), { mode: 0o600 }); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { console.error('chat save', e.message); } }, 300); };
  const seen = new Map(), last = new Map();
  const FDIR = path.join(dataDir, 'files'), fday = { d: '', n: {} };
  const fPath = id => path.join(FDIR, String(id).replace(/[^A-Za-z0-9_-]/g, ''));
  function fDrop(m) { if (m && m.f && !m.f.gone) { try { fs.unlinkSync(fPath(m.f.id)); } catch {} m.f.gone = true; } }
  function fPrune() {   // keep the chat's files under FTOTAL (oldest go first)
    let tot = 0; const live = D.msgs.filter(m => m.f && !m.f.gone); for (const m of live) tot += m.f.sz || 0;
    for (const m of live) { if (tot <= FTOTAL) break; tot -= m.f.sz || 0; fDrop(m); }
  }
  function trim() { if (D.msgs.length > MAX) { for (const m of D.msgs.slice(0, D.msgs.length - MAX)) fDrop(m); D.msgs = D.msgs.slice(-MAX); } }
  const BC = [], IN = {};   // alert items for the Android app poll: BC = owner posts (for every member) · IN[uid] = replies to that person
  const short = (t, n = 140) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  function queue(list, it) { list.push(it); if (list.length > 30) list.splice(0, list.length - 30); }
  function alertItems(req, since) {
    const w = who(req); if (!w || !since) return [];
    const out = (IN[w.uid] || []).filter(x => x.at > since);
    if (!w.owner) for (const x of BC) if (x.at > since) out.push(x);
    return out.map(x => ({ ...x }));
  }
  const endpointsOf = uid => (D.push[uid] || []).slice();
  const pushUids = () => Object.keys(D.push);
  const clean = s => String(s == null ? '' : s).replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\n{3,}/g, '\n\n').trim();
  const RESERVED = /greg|ballerz|owner|admin|gb_?fx|sentinel|prime|support|moderator/i;
  function nickOk(n, byOwner) {
    n = clean(n).replace(/\s+/g, ' ');
    if (n.length < 2 || n.length > 20) return { error: 'Nickname must be 2–20 characters' };
    if (!byOwner && RESERVED.test(n)) return { error: 'That name is reserved — pick another one' };
    const low = n.toLowerCase();
    return { n, low };
  }
  function taken(low, uid) { return Object.entries(D.nicks).some(([u, v]) => u !== uid && String(v).toLowerCase() === low); }

  function who(req) {
    if (req.who === 'owner') return { uid: 'owner', name: ownerName, owner: true };
    const m = req.member; if (!m) return null;
    const uid = 'm:' + m.id; return { uid, name: D.nicks[uid] || null, owner: false };
  }
  function pub(x, forOwner) {
    const o = { id: x.id, t: x.t, uid: x.uid, name: x.uid === 'owner' ? ownerName : (D.nicks[x.uid] || x.name), own: x.uid === 'owner', text: x.del ? '' : x.text, del: !!x.del, re: x.del ? null : (x.re || null), f: x.del || !x.f ? null : (x.f.gone ? { gone: true, n: x.f.n, ty: x.f.ty } : x.f) };
    if (forOwner && x.uid !== 'owner') { o.real = realName(x.uid.slice(2)) || null; o.muted = !!D.muted[x.uid]; }
    return o;
  }
  function onlineN() { const now = Date.now(); let n = 0; for (const [k, t] of seen) { if (now - t < 90e3) n++; else if (now - t > 3600e3) seen.delete(k); } return n; }
  function state(w, since, peek) {
    seen.set(w.uid, Date.now());
    const lastT = D.msgs.length ? D.msgs[D.msgs.length - 1].t : 0;
    const lv = liveNow(), base = { now: Date.now(), last: lastT, online: onlineN(), off: !!D.off, live: lv ? { id: lv.id, url: lv.url, title: lv.title, at: lv.at, kind: lv.kind || 'stream' } : null, me: { uid: w.uid, name: w.name, owner: w.owner, muted: !!D.muted[w.uid], needNick: !w.owner && !w.name } };
    if (peek) return { ...base, unread: since ? D.msgs.filter(x => x.t > since && !x.del && x.uid !== w.uid).length : 0 };
    const msgs = (since ? D.msgs.filter(x => x.t > since || (x.delAt && x.delAt > since)) : D.msgs.slice(-PAGE)).map(x => pub(x, w.owner));
    return { ...base, msgs };
  }
  const E = (code, error) => ({ code, body: { error } });
  // v1.6.1 GO LIVE (owner Nov 11: calls/video → "Live broadcast to everyone"): the owner shares a live-stream link (YouTube / TikTok /
  // Facebook / Instagram / Telegram …). Every member gets a notification + a red LIVE bar that opens the stream. Ends by hand or after 8 h.
  const LIVE_MAX = 8 * 3600e3;
  const liveNow = () => (D.live && Date.now() - D.live.at < LIVE_MAX ? D.live : null);
  // v1.6.3 PRIME LIVE (owner Nov 11: "I thought it will be only on prime" → "Build Prime Live (inside Prime)").
  // The owner's camera + voice go straight to each member's phone (WebRTC peer-to-peer, free). Prime only passes the
  // connection messages (long-poll mailboxes below) — no video ever touches the server. Up to PL_MAX watchers at once
  // (the owner's phone uploads one copy per watcher). Weak / carrier networks need a TURN relay: the owner can paste a free
  // Metered.ca credentials link in a private owner box (stored in data/plive.json, never shown in chat or to members).
  const PL_MAX = 10, PLF = path.join(dataDir, 'plive.json');
  const PL = { boxes: new Map(), waiters: new Map(), V: new Map(), ownerSeen: 0 };
  let PLC = {}; try { PLC = JSON.parse(fs.readFileSync(PLF, 'utf8')) || {}; } catch {}
  let iceCache = null;
  const STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
  async function iceServers() {
    if (!PLC.turn) return STUN;
    if (iceCache && Date.now() - iceCache.at < 30 * 60e3) return iceCache.list;
    try {
      const r = await fetch(PLC.turn, { signal: AbortSignal.timeout(8000) }); const j = await r.json();
      if (Array.isArray(j) && j.length) { iceCache = { at: Date.now(), list: STUN.concat(j.filter(x => x && x.urls).slice(0, 8)) }; return iceCache.list; }
    } catch (e) { console.error('plive turn:', e.message); }
    return STUN;
  }
  function plPut(box, msg) {
    const q = PL.boxes.get(box) || []; q.push({ ...msg, at: Date.now() }); if (q.length > 300) q.splice(0, q.length - 300); PL.boxes.set(box, q);
    const w = PL.waiters.get(box); if (w) { PL.waiters.delete(box); w(); }
  }
  function plTake(box) { const q = (PL.boxes.get(box) || []).filter(m => Date.now() - m.at < 60e3); PL.boxes.delete(box); return q.map(({ at, ...m }) => m); }
  function plWait(box, ms) {
    return new Promise(res => {
      if ((PL.boxes.get(box) || []).length) return res();
      const prev = PL.waiters.get(box); if (prev) prev();
      let t = null; const done = () => { clearTimeout(t); res(); };
      t = setTimeout(() => { if (PL.waiters.get(box) === done) PL.waiters.delete(box); res(); }, ms);
      PL.waiters.set(box, done);
    });
  }
  function plDrop(vid) { if (!PL.V.has(vid)) return; PL.V.delete(vid); plPut('owner', { t: 'leave', vid }); setTimeout(() => { if (!PL.V.has(vid)) PL.boxes.delete(vid); }, 30e3); }
  function plPrune() { const now = Date.now(); for (const [vid, v] of PL.V) if (now - v.seen > 45e3) plDrop(vid); }
  function plEnd() { for (const vid of PL.V.keys()) plPut(vid, { t: 'end' }); PL.V.clear(); PL.boxes.delete('owner'); const w = PL.waiters.get('owner'); if (w) { PL.waiters.delete('owner'); w(); } }
  const plOn = () => { const l = liveNow(); return l && l.kind === 'prime' ? l : null; };
  const plNames = () => [...PL.V.values()].map(v => v.name);
  async function plRoute(op, w, b) {
    plPrune();
    if (op === 'cfg') { if (!w.owner) return E(403, 'Owner only'); let works = null; if (PLC.turn) works = (await iceServers()).some(x => /turns?:/.test(JSON.stringify(x.urls))); return { code: 200, body: { turn: !!PLC.turn, works, max: PL_MAX } }; }   // v1.6.4: also says if Metered answers
    if (op === 'turn') {
      if (!w.owner) return E(403, 'Owner only');
      const link = String(b.link || '').trim();
      if (link && !/^https:\/\/[a-z0-9-]{2,60}\.metered\.live\/api\/v1\/turn\/credentials\?apiKey=[A-Za-z0-9_-]{8,128}$/.test(link)) return E(400, 'Paste the full Metered link: https://YOURNAME.metered.live/api/v1/turn/credentials?apiKey=…');
      PLC.turn = link || null; iceCache = null;
      try { fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(PLF, JSON.stringify(PLC), { mode: 0o600 }); } catch (e) { return E(500, 'Could not save'); }
      let works = null; if (link) { const l = await iceServers(); works = l.some(x => /turns?:/.test(JSON.stringify(x.urls))); if (!works) iceCache = null; }
      return { code: 200, body: { ok: true, turn: !!PLC.turn, works } };
    }
    const lv = plOn();
    if (!lv) return { code: 200, body: { ended: true, msgs: [{ t: 'end' }], n: 0 } };
    const data = b.data && typeof b.data === 'object' && JSON.stringify(b.data).length < 30000 ? b.data : null;
    if (w.owner) {
      if (op === 'host') {   // the owner's camera page (re)starts: every watcher reconnects to it
        PL.boxes.delete('owner'); PL.ownerSeen = Date.now();
        for (const vid of PL.V.keys()) plPut(vid, { t: 'restart' });
        PL.V.clear();
        return { code: 200, body: { ok: true, ice: await iceServers(), live: lv, max: PL_MAX } };
      }
      if (op === 'poll') { PL.ownerSeen = Date.now(); await plWait('owner', 20e3); PL.ownerSeen = Date.now(); return { code: 200, body: { msgs: plTake('owner'), n: PL.V.size, names: plNames() } }; }
      if (op === 'sig') { const to = String(b.to || ''); if (!PL.V.has(to) || !data) return E(404, 'gone'); plPut(to, { t: 'sig', data }); return { code: 200, body: { ok: true } }; }
      return E(404, 'Unknown');
    }
    if (op === 'host') return E(403, 'Owner only');
    if (op === 'join') {
      for (const [vid, v] of PL.V) if (v.uid === w.uid) plDrop(vid);   // same member re-joining → replace the old link
      if (PL.V.size >= PL_MAX) return E(409, 'The live is full right now (' + PL_MAX + ' watching) — try again in a minute');
      const vid = 'v' + crypto.randomBytes(6).toString('hex'), name = w.name || 'Prime member';
      PL.V.set(vid, { uid: w.uid, name, seen: Date.now() }); plPut('owner', { t: 'join', vid, name });
      return { code: 200, body: { vid, ice: await iceServers(), live: lv, host: Date.now() - PL.ownerSeen < 30e3, n: PL.V.size } };
    }
    const vid = String(b.vid || ''), v = PL.V.get(vid);
    if (!v || v.uid !== w.uid) { const q = plTake(vid); return { code: 200, body: { gone: true, msgs: q.length ? q : [{ t: 'gone' }], n: PL.V.size } }; }
    v.seen = Date.now();
    if (op === 'sig') { if (!data) return E(400, 'bad'); plPut('owner', { t: 'sig', vid, data }); return { code: 200, body: { ok: true } }; }
    if (op === 'poll') { await plWait(vid, 20e3); const vv = PL.V.get(vid); if (vv) vv.seen = Date.now(); return { code: 200, body: { msgs: plTake(vid), n: PL.V.size, host: Date.now() - PL.ownerSeen < 30e3 } }; }
    if (op === 'leave') { plDrop(vid); return { code: 200, body: { ok: true } }; }
    return E(404, 'Unknown');
  }

  // v1.7.0 📎 POST /api/chat/up?name=&text=&re=&w=&h=   body = the file bytes
  async function upload(req, w, url) {
    const drain = () => { try { req.resume(); } catch {} };
    if (D.off && !w.owner) { drain(); return E(403, 'The owner has closed the chat for now'); }
    if (!w.owner && !w.name) { drain(); return E(400, 'Pick a nickname first'); }
    if (D.muted[w.uid]) { drain(); return E(403, 'You are muted by the owner'); }
    const name = clean(url.searchParams.get('name') || '').replace(/[\\/:*?"<>|]/g, '_').slice(-80) || 'file', ext = (/\.([a-z0-9]{2,5})$/i.exec(name) || [])[1];
    const e2 = ext && ext.toLowerCase(); if (!e2 || !FT[e2]) { drain(); return E(415, 'This file type can\'t be sent. Pictures, PDF, Word, Excel, PowerPoint, text, audio and short MP4 videos are OK.'); }
    if (+req.headers['content-length'] > FMAX) { drain(); return E(413, 'File too big — max 6 MB'); }
    const now = Date.now(), day = new Date(now + 3600e3).toISOString().slice(0, 10); if (fday.d !== day) { fday.d = day; fday.n = {}; }
    if (!w.owner && (fday.n[w.uid] || 0) >= FDAY) { drain(); return E(429, 'You\'ve sent ' + FDAY + ' files today — more tomorrow'); }
    if (!w.owner && now - (last.get(w.uid) || 0) < GAP) { drain(); return E(429, 'Slow down a little'); }
    const parts = []; let n = 0; for await (const ch of req) { n += ch.length; if (n > FMAX) return E(413, 'File too big — max 6 MB'); parts.push(ch); }
    const buf = Buffer.concat(parts); if (buf.length < 8) return E(400, 'Empty file');
    if (!magicOk(e2, buf)) return E(415, 'That file looks damaged or is not really a .' + e2 + ' file');
    const id = crypto.randomBytes(12).toString('base64url');
    try { fs.mkdirSync(FDIR, { recursive: true }); fs.writeFileSync(fPath(id), buf, { mode: 0o600 }); } catch (e) { return E(500, 'Could not save the file — server storage is full?'); }
    last.set(w.uid, now); fday.n[w.uid] = (fday.n[w.uid] || 0) + 1;
    const text = clean(url.searchParams.get('text') || '').slice(0, LEN), rid = url.searchParams.get('re');
    let re = null; if (rid) { const o = D.msgs.find(x => x.id === rid && !x.del); if (o) re = { id: o.id, name: o.uid === 'owner' ? ownerName : (D.nicks[o.uid] || o.name), text: (o.text || (o.f ? '📎 ' + o.f.n : '')).slice(0, 90) }; }
    const t = Math.max(now, (D.msgs.length ? D.msgs[D.msgs.length - 1].t : 0) + 1), iw = Math.min(10000, Math.max(0, +url.searchParams.get('w') || 0)), ih = Math.min(10000, Math.max(0, +url.searchParams.get('h') || 0));
    const m = { id: 'c' + (++D.seq).toString(36) + t.toString(36).slice(-4), t, uid: w.uid, name: w.name, text, re, f: { id, n: name, ty: FT[e2], sz: buf.length, ...(iw && ih ? { w: iw, h: ih } : {}) } };
    D.msgs.push(m); trim(); fPrune(); save();
    try {
      const nm = w.owner ? ownerName : w.name, what = text || (/^image\//.test(m.f.ty) ? '📷 Photo' : /^video\//.test(m.f.ty) ? '🎬 Video' : /^audio\//.test(m.f.ty) ? '🎵 Audio' : '📎 ' + name);
      if (w.owner) { const it = { id: 'chat-' + m.id, at: t, brief: true, chat: true, tag: 'chat-owner', title: '💬 👑 ' + ownerName + ' · Prime Chat', body: short((text ? '📎 ' : '') + what) }; queue(BC, it); notify('owner', it, null); }
      const o = re && D.msgs.find(x => x.id === re.id);
      if (o && o.uid !== w.uid) { const it = { id: 'chatre-' + m.id, at: t, brief: true, chat: true, tag: 'chat-re-' + o.uid, title: '↩ ' + (w.owner ? '👑 ' : '') + nm + ' replied to you · Prime Chat', body: short(what) }; queue(IN[o.uid] = IN[o.uid] || [], it); notify('reply', it, o.uid); }
    } catch (e) { console.error('chat notify', e.message); }
    return { code: 200, body: { ok: true, msg: pub(m, w.owner) } };
  }
  // GET /api/file/<id>[?dl=1] — members + owner only; served as a download-safe file (never as a web page)
  function serveFile(req, res, url) {
    const w = who(req), out = (code, msg) => { res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(msg); };
    if (!w) return out(401, 'Log in to Prime first');
    const id = url.pathname.slice('/api/file/'.length); if (!/^[A-Za-z0-9_-]{8,24}$/.test(id)) return out(404, 'Not found');
    const m = D.msgs.find(x => x.f && x.f.id === id && !x.del && !x.f.gone); if (!m) return out(404, 'This file was deleted or has expired');
    let st; try { st = fs.statSync(fPath(id)); } catch { return out(404, 'This file has expired'); }
    const f = m.f, inline = /^(image\/(jpeg|png|webp|gif)|application\/pdf|audio\/|video\/)/.test(f.ty) && url.searchParams.get('dl') !== '1';
    const fn = String(f.n || 'file').replace(/["\r\n]/g, '_');
    res.writeHead(200, { 'Content-Type': f.ty, 'Content-Length': st.size, 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; img-src 'self' data:; media-src 'self'; style-src 'unsafe-inline'; sandbox", 'Cache-Control': 'private, max-age=604800', 'Content-Disposition': (inline ? 'inline' : 'attachment') + '; filename="' + fn.replace(/[^\x20-\x7e]/g, '_') + '"; filename*=UTF-8\'\'' + encodeURIComponent(fn) });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(fPath(id)).on('error', () => { try { res.destroy(); } catch {} }).pipe(res);
  }
  /** Handles /api/chat*. Returns { code, body } or null when the path is not a chat path. */
  async function route(req, url, readBody) {
    const p = url.pathname; if (p !== '/api/chat' && !p.startsWith('/api/chat/')) return null;
    const w = who(req); if (!w) return E(401, 'locked');
    if (req.method === 'GET' && p === '/api/chat') return { code: 200, body: state(w, +url.searchParams.get('since') || 0, url.searchParams.get('peek') === '1') };
    if (req.method !== 'POST') return E(405, 'POST only');
    if (p === '/api/chat/up') return upload(req, w, url);
    const b = await readBody(req);
    if (p.startsWith('/api/chat/pl/')) return plRoute(p.slice(13), w, b);   // v1.6.3 Prime Live (members + owner)
    if (p === '/api/chat/nick') {
      if (w.owner) {   // owner renames a member
        const uid = String(b.uid || ''); if (!/^m:/.test(uid)) return E(400, 'Pick a member');
        const r = nickOk(b.name, true); if (r.error) return E(400, r.error); if (taken(r.low, uid)) return E(409, 'Someone already uses that name');
        D.nicks[uid] = r.n; save(); return { code: 200, body: state(w, 0) };
      }
      if (w.name) return E(403, 'Your nickname is set — ask the owner to change it');
      const r = nickOk(b.name, false); if (r.error) return E(400, r.error); if (taken(r.low, w.uid)) return E(409, 'Someone already uses that name — pick another one');
      D.nicks[w.uid] = r.n; save(); w.name = r.n; return { code: 200, body: state(w, 0) };
    }
    if (p === '/api/chat/send') {
      if (D.off && !w.owner) return E(403, 'The owner has closed the chat for now');
      if (!w.owner && !w.name) return E(400, 'Pick a nickname first');
      if (D.muted[w.uid]) return E(403, 'You are muted by the owner');
      const text = clean(b.text).slice(0, LEN); if (!text) return E(400, 'Empty message');
      const now = Date.now(); if (!w.owner && now - (last.get(w.uid) || 0) < GAP) return E(429, 'Slow down a little');
      last.set(w.uid, now);
      let re = null; if (b.re) { const o = D.msgs.find(x => x.id === b.re && !x.del); if (o) re = { id: o.id, name: o.uid === 'owner' ? ownerName : (D.nicks[o.uid] || o.name), text: o.text.slice(0, 90) }; }
      const t = Math.max(now, (D.msgs.length ? D.msgs[D.msgs.length - 1].t : 0) + 1);
      const m = { id: 'c' + (++D.seq).toString(36) + t.toString(36).slice(-4), t, uid: w.uid, name: w.name, text, re };
      D.msgs.push(m); trim(); save();
      try {
        const nm = w.owner ? ownerName : w.name;
        if (w.owner) { const it = { id: 'chat-' + m.id, at: t, brief: true, chat: true, tag: 'chat-owner', title: '💬 👑 ' + ownerName + ' · Prime Chat', body: short(text) }; queue(BC, it); notify('owner', it, null); }
        const o = re && D.msgs.find(x => x.id === re.id);
        if (o && o.uid !== w.uid) { const it = { id: 'chatre-' + m.id, at: t, brief: true, chat: true, tag: 'chat-re-' + o.uid, title: '↩ ' + (w.owner ? '👑 ' : '') + nm + ' replied to you · Prime Chat', body: short(text) }; queue(IN[o.uid] = IN[o.uid] || [], it); notify('reply', it, o.uid); }
      } catch (e) { console.error('chat notify', e.message); }
      return { code: 200, body: { ok: true, msg: pub(m, w.owner) } };
    }
    if (p === '/api/chat/del') {
      const m = D.msgs.find(x => x.id === b.id); if (!m) return E(404, 'Message not found');
      if (!w.owner && m.uid !== w.uid) return E(403, 'You can only delete your own messages');
      m.del = true; m.text = ''; m.re = null; m.delAt = Date.now(); m.delBy = w.owner ? 'owner' : 'self'; fDrop(m); save();
      return { code: 200, body: { ok: true } };
    }
    if (p === '/api/chat/push') {   // v1.6.0: this phone wants chat notifications (works even when signal alerts are locked for a member)
      const sub = b.sub; if (!sub || typeof sub.endpoint !== 'string' || !/^https:\/\//.test(sub.endpoint)) return E(400, 'bad subscription');
      try { subscribe(sub); } catch (e) { return E(400, e.message); }
      D.push[w.uid] = (D.push[w.uid] || []).filter(e => e !== sub.endpoint).concat(sub.endpoint).slice(-3); save();
      return { code: 200, body: { ok: true } };
    }
    if (p === '/api/chat/push/off') { const ep = String(b.endpoint || ''); D.push[w.uid] = (D.push[w.uid] || []).filter(e => e !== ep); save(); return { code: 200, body: { ok: true } }; }
    if (!w.owner) return E(403, 'Owner only');
    if (p === '/api/chat/mute') { const uid = String(b.uid || ''); if (!/^m:/.test(uid)) return E(400, 'Pick a member'); if (b.on) D.muted[uid] = Date.now(); else delete D.muted[uid]; save(); return { code: 200, body: { ok: true, muted: !!b.on } }; }
    if (p === '/api/chat/live') {
      if (b.off) { const was = !!liveNow(); if (plOn()) plEnd(); D.live = null; save(); return { code: 200, body: { ok: true, live: null, ended: was } }; }
      // kind 'room' = INTERACTIVE live room (Jitsi Meet, free, no time limit): everyone can join, talk, use the camera, raise a hand.
      // Prime makes a private, unguessable room name; only people inside Prime get the link.
      const prime = b.kind === 'prime', room = b.kind === 'room', cur = liveNow(), t = Date.now();
      if (room && cur && cur.kind === 'room') return { code: 200, body: { ok: true, live: cur, reused: true } };   // room already open → no 2nd notification
      if (prime && cur && cur.kind === 'prime') return { code: 200, body: { ok: true, live: cur, reused: true } };
      const title = clean(b.title).replace(/\s+/g, ' ').slice(0, 80) || (room ? 'Live trading room' : prime ? 'Live trading' : '');
      const url = prime ? '/?plive=1' : room ? 'https://meet.jit.si/GBFXPrime-' + crypto.randomBytes(6).toString('hex') : clean(b.url).replace(/\s+/g, '');
      if (!prime && !/^https:\/\/[^\s<>"'`]{4,400}$/i.test(url)) return E(400, 'Paste the full live link (starting with https://)');
      if (plOn()) plEnd();
      if (!room && cur && cur.url === url && t - cur.at < 120e3) return E(429, 'You just went live — wait 2 minutes before sending it again');
      D.live = { id: 'L' + t.toString(36), url, title, at: t, kind: prime ? 'prime' : room ? 'room' : 'stream' };
      const text = prime ? '📹 I\'m LIVE in Prime now — ' + title + '. Tap the red LIVE bar to watch and comment.' : room ? '🎥 LIVE ROOM is open — ' + title + '. Tap the red LIVE bar to join: talk, ask questions, camera and screen share optional.' : '🔴 I\'m LIVE now' + (title ? ' — ' + title : '') + '. Tap the red LIVE bar to watch.';
      const m = { id: 'c' + (++D.seq).toString(36) + t.toString(36).slice(-4), t, uid: 'owner', name: ownerName, text, re: null, live: true };
      D.msgs.push(m); trim(); save();
      const it = { id: 'live-' + D.live.id, at: t, brief: true, chat: true, live: true, tag: 'prime-live', title: prime ? '📞 👑 ' + ownerName + ' is LIVE in Prime' : room ? '📞 👑 ' + ownerName + ' is calling · LIVE ROOM' : '📞 👑 ' + ownerName + ' is LIVE now' + (/tiktok\.com/i.test(url) ? ' on TikTok' : /youtu\.?be/i.test(url) ? ' on YouTube' : /facebook\.com|fb\.watch/i.test(url) ? ' on Facebook' : ''), body: short(prime ? title + ' · tap to watch and comment' : room ? title + ' · tap to join, talk, ask questions, share your screen' : (title ? title + ' · tap to watch' : 'Tap to watch the live stream')) };
      it.ring = true; it.room = url;   // v1.6.2 RING: call-style notification (Join / Decline) — rooms AND stream links (owner: "1&2")
      queue(BC, it); try { notify('owner', it, null); } catch {}
      return { code: 200, body: { ok: true, live: D.live, msg: pub(m, true) } };
    }
    if (p === '/api/chat/off') { D.off = !!b.on; save(); return { code: 200, body: { ok: true, off: D.off } }; }
    if (p === '/api/chat/clear') { const n = D.msgs.length; for (const m of D.msgs) { fDrop(m); if (!m.del) { m.del = true; m.text = ''; m.re = null; m.delAt = Date.now(); m.delBy = 'owner'; } } save(); return { code: 200, body: { ok: true, n } }; }
    return E(404, 'Unknown chat action');
  }
  return { route, serveFile, count: () => D.msgs.length, alertItems, endpointsOf, pushUids, dropEndpoint: ep => { let ch = false; for (const u of Object.keys(D.push)) { const n = D.push[u].filter(e => e !== ep); if (n.length !== D.push[u].length) { D.push[u] = n; ch = true; } } if (ch) save(); } };
}
module.exports = { create };
