// v1.7.2 🇳🇬 Real Nigerian voices for John (Abeo, man) and Jane (Ezinne, woman) — Microsoft Edge read-aloud voices, free, no key.
// Unofficial service: can stop any day → the app falls back to the phone voice by itself (John never goes silent).
'use strict';
const tls = require('tls'), crypto = require('crypto');
const SI=[0x6A09E667,0xBB67AE85,0x3C6EF372,0xA54FF53A,0x510E527F,0x9B05688C,0x1F83D9AB,0x5BE0CD19], SS=[0xFD9FBEA2,0x91243CE7,0xBE499094,0xCD2E1E0A,0x6C006F49,0x04BD35AB,0xFEB0A7E4,0x03EFFBD2], SCH=[0xEB24BF9E,0x1558691F,0xA0C09EE2,0x0CFA32BA,0xA622EE8C,0xD1DD9491,0xC0DD25A0,0xF9E70AB6,0xF0C31573,0x7058CE4E,0x7188E606,0x00E5AB33,0xD258B060,0x72766564], RK=[0x428A2F98,0x71374491,0xB5C0FBCF,0xE9B5DBA5,0x3956C25B,0x59F111F1,0x923F82A4,0xAB1C5ED5,0xD807AA98,0x12835B01,0x243185BE,0x550C7DC3,0x72BE5D74,0x80DEB1FE,0x9BDC06A7,0xC19BF174,0xE49B69C1,0xEFBE4786,0x0FC19DC6,0x240CA1CC,0x2DE92C6F,0x4A7484AA,0x5CB0A9DC,0x76F988DA,0x983E5152,0xA831C66D,0xB00327C8,0xBF597FC7,0xC6E00BF3,0xD5A79147,0x06CA6351,0x14292967,0x27B70A85,0x2E1B2138,0x4D2C6DFC,0x53380D13,0x650A7354,0x766A0ABB,0x81C2C92E,0x92722C85,0xA2BFE8A1,0xA81A664B,0xC24B8B70,0xC76C51A3,0xD192E819,0xD6990624,0xF40E3585,0x106AA070,0x19A4C116,0x1E376C08,0x2748774C,0x34B0BCB5,0x391C0CB3,0x4ED8AA4A,0x5B9CCA4F,0x682E6FF3,0x748F82EE,0x78A5636F,0x84C87814,0x8CC70208,0x90BEFFFA,0xA4506CEB,0xBEF9A3F7,0xC67178F2], ADJ=0xC9DC06A7, S0A=0x059C0B80, S1A=0x000B92C0;
const CSC=[[0xE82E91B1,0xB32700D0],[0x44DE24C6,0x88DFF51D],[0x3BEB65BC,0x29514038],[0xC89C5933,0xB328CBDF],[0x8D1EC211,0xD405B4D5],[0x314EF5D5,0x26E55F3C],[0xE92491B1,0x607801C6],[0xF0A5B9D5,0x82B2C1FB],[0x06064CF3,0xFA51A3DA],[0xDA79FA60,0x207CC464],[0xBED20560,0x3C3C74F3],[0x89F9C9F8,0xD2D14B61],[0x35FA38C6,0xBB04A2C1],[0xCB49E3C6,0xC5626167]], CSF=0x82893933, CSA0=0xF2F90B1A, CSA1=0x0B1A0000;
const TOKEN='6A5AA1D4EAFF4E9FB37E23D68491D6F4', CHV='143.0.3650.75';
const M32 = 0xFFFFFFFF, WIN_EPOCH = 11644473600;
const rotr = (x, n) => ((x >>> n) | (x << (32 - n))) >>> 0, rol16 = v => (((v << 16) | (v >>> 16)) >>> 0);
const sig0 = v => (rotr(v, 7) ^ rotr(v, 18) ^ (v >>> 3)) >>> 0, sig1 = v => (rotr(v, 17) ^ rotr(v, 19) ^ (v >>> 10)) >>> 0;
const BK = RK.slice(0, 14).concat([ADJ], RK.slice(15));
function rounds(st, w, first, K) { let [a, b, c, d, e, f, g, h] = st;
  for (let i = first; i < 64; i++) { const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((g ^ (e & (f ^ g))) >>> 0) + K[i] + w[i]) >>> 0, t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0) + (((a & b) | (c & (a | b))) >>> 0);
    h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0; }
  return [a, b, c, d, e, f, g, h]; }
function expand(w, from) { for (let i = from; i < 64; i++) w[i] = (sig1(w[i - 2]) + w[i - 7] + sig0(w[i - 15]) + w[i - 16]) >>> 0; }
let initK = '', initV = null;
function shaInit(d7) { const k = d7.toString('hex'); if (k === initK) return initV;
  const w = new Array(14).fill(0); w.push(d7.readUIntBE(0, 3)); w.push(d7.readUInt32BE(3));
  for (let i = 16; i < 30; i++) { let v = SCH[i - 16]; if (i - 2 >= 14) v += i === 16 ? ((sig1(w[i - 2]) ^ S1A) >>> 0) : sig1(w[i - 2]); if (i - 7 >= 14) v += w[i - 7]; if (i - 15 >= 14) v += i === 29 ? ((sig0(w[i - 15]) ^ S0A) >>> 0) : sig0(w[i - 15]); w.push(v >>> 0); }
  w.push((sig1(w[28]) + w[23] + sig0(w[15]) + w[14] + ADJ - RK[14]) >>> 0); expand(w, 31);
  const r = rounds(SS, w, 14, BK); initK = k; initV = SI.map((x, i) => (x + r[i]) >>> 0); return initV; }
function shaDigest(data) { const len = 57 + data.length, pad = ((55 - len) % 64 + 64) % 64, L = Buffer.alloc(8); L.writeBigUInt64BE(BigInt(len * 8));
  const p = Buffer.concat([data.subarray(7), Buffer.from([0x80]), Buffer.alloc(pad), L]); let st = shaInit(data.subarray(0, 7));
  for (let o = 0; o < p.length; o += 64) { const w = []; for (let i = 0; i < 16; i++) w.push(p.readUInt32BE(o + i * 4)); expand(w, 16); const r = rounds(st, w, 0, RK); st = st.map((x, i) => (x + r[i]) >>> 0); }
  const out = Buffer.alloc(32); st.forEach((x, i) => out.writeUInt32BE(x, i * 4)); return out; }
const mul = (a, b) => Math.imul(a, b) >>> 0;
function cs64(data, dg) { let ka = dg.readUInt32LE(0) | 1, kb = dg.readUInt32LE(4) | 1; ka >>>= 0; kb >>>= 0;
  const fac = [mul(ka, CSF), mul(kb, CSF)], terms = CSC.map((c, i) => mul(c[0], fac[i % 2])), offs = CSC.map(c => c[1]);
  let b = Buffer.concat([Buffer.from([0]), data]); b = Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)]); const words = []; for (let o = 0; o < b.length; o += 4) words.push(b.readUInt32LE(o)); if (words.length % 2) words.push(0);
  words.forEach((wd, i) => { let t = mul(wd, i % 2 === 0 ? ka : kb), of = mul(rol16(wd), i % 2 === 0 ? 0xEF0569FB : 0xC31713DB); if (i === 0) { t = (t + mul(CSA0, fac[0])) >>> 0; of = (of + CSA1) >>> 0; } terms.push(t); offs.push(of); });
  let sa = 0, sl = 0, st = 0, acc = 0;
  for (let i = 0; i < terms.length; i += 2) { const x = terms[i], y = terms[i + 1];
    let t = rol16((offs[i] + x) >>> 0), q = mul(t, 0x76F50F34); sa = (sa + ((mul(rol16(q), 0xC3EFEA97) + q) >>> 0)); 
    t = rol16((offs[i + 1] + y) >>> 0); q = mul(t, 0x1881CE3C); sl = (mul(rol16(q), 0x35BD1EC9) + q) >>> 0; sa = (sa + sl) >>> 0;
    st = (mul(st, ka) + x) >>> 0; st = mul(rol16(st), 0xCF98B111); st = mul(rol16(st), 0x87085B9F); st = mul(rol16(st), 0x12CEB96D); st = mul(rol16(st), 0x257E1D83); acc = acc + st;
    t = (mul(st, kb) + y) >>> 0; t = mul(rol16(t), 0xA27416F5); t = mul(rol16(t), 0xD38396FF); st = mul(rol16(mul(rol16(t), 0x7C932B89)), 0xBFA49F69); acc = (acc + st) >>> 0; }
  return [(sl ^ st) >>> 0, (sa ^ acc) >>> 0]; }
let skew = 0;
function gec(ts) { let t = (ts == null ? Date.now() / 1000 + skew : ts) + WIN_EPOCH; t -= t % 300; const s = BigInt(Math.round(t * 1e7)).toString() + TOKEN, data = Buffer.from(s, 'ascii');
  const dg = shaDigest(data), c = cs64(data, dg), cb = Buffer.alloc(8); cb.writeUInt32LE(c[0], 0); cb.writeUInt32LE(c[1], 4); return cb.toString('hex').toUpperCase() + '-' + dg.toString('hex').toUpperCase(); }

// ── tiny WebSocket client (no packages)
function wsSynth(ssmlText, timeoutMs) { return new Promise((resolve, reject) => {
  const host = 'speech.platform.bing.com', cid = crypto.randomUUID().replace(/-/g, ''), key = crypto.randomBytes(16).toString('base64'), maj = CHV.split('.')[0];
  const path = `/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${TOKEN}&ConnectionId=${cid}&Sec-MS-GEC=${gec()}&Sec-MS-GEC-Version=2-${CHV}`;
  const sock = tls.connect({ host, port: 443, servername: host, ALPNProtocols: ['http/1.1'] }); let buf = Buffer.alloc(0), up = false, done = false, frag = [], fragOp = 0; const audio = [];
  const fin = (err, val) => { if (done) return; done = true; clearTimeout(tm); try { sock.destroy(); } catch {} err ? reject(err) : resolve(val); };
  const tm = setTimeout(() => fin(new Error('timeout')), timeoutMs || 20000);
  const sendFrame = (op, payload) => { const p = Buffer.isBuffer(payload) ? payload : Buffer.from(payload, 'utf8'), m = crypto.randomBytes(4); let h;
    if (p.length < 126) { h = Buffer.from([0x80 | op, 0x80 | p.length]); } else if (p.length < 65536) { h = Buffer.alloc(4); h[0] = 0x80 | op; h[1] = 0x80 | 126; h.writeUInt16BE(p.length, 2); } else { h = Buffer.alloc(10); h[0] = 0x80 | op; h[1] = 0x80 | 127; h.writeBigUInt64BE(BigInt(p.length), 2); }
    const x = Buffer.alloc(p.length); for (let i = 0; i < p.length; i++) x[i] = p[i] ^ m[i & 3]; sock.write(Buffer.concat([h, m, x])); };
  const ts = () => new Date().toUTCString().replace(/^(\w+), (\d+) (\w+) (\d+) /, '$1 $3 $2 $4 ').replace('GMT', 'GMT+0000 (Coordinated Universal Time)');
  const onMsg = (op, data) => {
    if (op === 1) { const s = data.toString('utf8'), m = /Path:([\w.]+)/.exec(s); if (m && m[1] === 'turn.end') fin(null, Buffer.concat(audio)); }
    else if (op === 2) { if (data.length < 2) return; const hl = data.readUInt16BE(0), head = data.subarray(2, 2 + hl).toString('utf8'); if (/Path:audio/.test(head) && /Content-Type:audio\/mpeg/.test(head)) audio.push(data.subarray(2 + hl)); }
    else if (op === 8) fin(audio.length ? null : new Error('closed by server ' + (data.length >= 2 ? data.readUInt16BE(0) : '')), Buffer.concat(audio));
    else if (op === 9) sendFrame(10, data); };
  sock.on('secureConnect', () => {
    sock.write([`GET ${path} HTTP/1.1`, `Host: ${host}`, 'Upgrade: websocket', 'Connection: Upgrade', `Sec-WebSocket-Key: ${key}`, 'Sec-WebSocket-Version: 13', 'Pragma: no-cache', 'Cache-Control: no-cache', 'Origin: chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
      `User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${maj}.0.0.0 Safari/537.36 Edg/${maj}.0.0.0`, 'Accept-Encoding: gzip, deflate, br, zstd', 'Accept-Language: en-US,en;q=0.9', `Cookie: muid=${crypto.randomBytes(16).toString('hex').toUpperCase()};`, '', ''].join('\r\n')); });
  sock.on('data', ch => { buf = Buffer.concat([buf, ch]);
    if (!up) { const i = buf.indexOf('\r\n\r\n'); if (i < 0) return; const head = buf.subarray(0, i).toString('latin1'); buf = buf.subarray(i + 4);
      if (!/^HTTP\/1\.1 101/.test(head)) { const dt = /\r\ndate: ([^\r]+)/i.exec(head); if (dt && /^HTTP\/1\.1 403/.test(head)) { const sv = Date.parse(dt[1]) / 1000; if (sv) skew += sv - (Date.now() / 1000 + skew); } return fin(new Error('handshake ' + head.split('\r\n')[0])); }
      up = true;
      sendFrame(1, `X-Timestamp:${ts()}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}\r\n`);
      sendFrame(1, `X-RequestId:${crypto.randomUUID().replace(/-/g, '')}\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:${ts()}Z\r\nPath:ssml\r\n\r\n${ssmlText}`); }
    while (buf.length >= 2) { const b0 = buf[0], b1 = buf[1], op = b0 & 15, fin_ = !!(b0 & 0x80); let len = b1 & 127, o = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); o = 4; } else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); o = 10; }
      if (b1 & 0x80) o += 4; if (buf.length < o + len) return; const data = buf.subarray(o, o + len); buf = buf.subarray(o + len);
      if (op === 0) { frag.push(data); if (fin_) { const d = Buffer.concat(frag); frag = []; onMsg(fragOp, d); } }
      else if (op >= 8) onMsg(op, data); else if (!fin_) { fragOp = op; frag = [data]; } else onMsg(op, data); } });
  sock.on('error', e => fin(e)); sock.on('close', () => fin(new Error('socket closed'))); }); }

const VOICES = { m: 'en-NG-AbeoNeural', f: 'en-NG-EzinneNeural' };
const STY = { nat: ['+0Hz', '+0%'], deep: ['-6Hz', '-4%'], xdeep: ['-14Hz', '-8%'], calm: ['-2Hz', '-14%'], fast: ['+0Hz', '+15%'], bright: ['+10Hz', '+4%'] };
const xml = s => s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ' ').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
function create({ log } = {}) {
  const cache = new Map(); let busy = 0, fails = 0, downUntil = 0, ok = 0, bad = 0, lastErr = '';
  async function say(text, sex, style) {
    const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 1200); if (!t) throw new Error('empty');
    if (Date.now() < downUntil) throw new Error('nigerian voice resting');
    const v = VOICES[sex === 'f' ? 'f' : 'm'], st = STY[style] || STY.nat, ck = v + '|' + (style || '') + '|' + t;
    if (cache.has(ck)) return cache.get(ck);
    const t0 = Date.now(); while (busy >= 4) { if (Date.now() - t0 > 15000) throw new Error('busy'); await new Promise(r => setTimeout(r, 120)); }
    busy++;
    try {
      const ssml = `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'><voice name='${v}'><prosody pitch='${st[0]}' rate='${st[1]}' volume='+0%'>${xml(t)}</prosody></voice></speak>`;
      let mp3; try { mp3 = await wsSynth(ssml, 20000); } catch (e) { if (/handshake .*403/.test(e.message)) mp3 = await wsSynth(ssml, 20000); else throw e; }   // 403 → clock fixed from the server date, try once more
      if (!mp3 || mp3.length < 400) throw new Error('no audio');
      fails = 0; ok++; if (t.length <= 90) { cache.set(ck, mp3); if (cache.size > 40) cache.delete(cache.keys().next().value); }
      return mp3;
    } catch (e) { fails++; bad++; lastErr = String(e.message || e).slice(0, 140); if (fails >= 3) { downUntil = Date.now() + 10 * 60e3; fails = 0; log && log('🇳🇬 Nigerian voice failing (' + lastErr + ') — phone voice for 10 min'); } throw e; }
    finally { busy--; }
  }
  return { say, status: () => ({ ok, bad, lastErr, down: Date.now() < downUntil }), _gec: gec };
}
module.exports = { create, gec };
