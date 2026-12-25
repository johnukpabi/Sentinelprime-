// Tiny dependency-free WebSocket client (wss only). Uses Node's built-in WebSocket when available.
const tls = require('tls'), crypto = require('crypto');

class MiniWS {
  constructor(url) {
    const u = new URL(url);
    this.readyState = 0; this.onopen = this.onmessage = this.onclose = this.onerror = null;
    this._buf = Buffer.alloc(0); this._frag = []; this._upgraded = false;
    const key = crypto.randomBytes(16).toString('base64');
    this.sock = tls.connect({ host: u.hostname, port: +u.port || 443, servername: u.hostname }, () => {
      this.sock.write(`GET ${u.pathname}${u.search} HTTP/1.1\r\nHost: ${u.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\nOrigin: https://${u.hostname}\r\nUser-Agent: Mozilla/5.0 SentinelFX\r\n\r\n`);
    });
    this.sock.on('data', d => this._data(d));
    this.sock.on('error', e => { this.onerror && this.onerror(e); });
    this.sock.on('close', () => { const was = this.readyState; this.readyState = 3; if (was !== 3) this.onclose && this.onclose({}); });
    this.sock.setTimeout(90e3, () => this.sock.destroy());
  }
  _data(d) {
    this._buf = Buffer.concat([this._buf, d]);
    if (!this._upgraded) {
      const i = this._buf.indexOf('\r\n\r\n');
      if (i < 0) return;
      const head = this._buf.slice(0, i).toString();
      if (!/^HTTP\/1\.1 101/.test(head)) { this.onerror && this.onerror(new Error(head.split('\r\n')[0])); this.sock.destroy(); return; }
      this._upgraded = true; this._buf = this._buf.slice(i + 4); this.readyState = 1;
      this.onopen && this.onopen();
    }
    for (;;) {
      const b = this._buf;
      if (b.length < 2) return;
      const fin = b[0] & 0x80, op = b[0] & 0x0f;
      let len = b[1] & 0x7f, off = 2;
      if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (b.length < 10) return; len = Number(b.readBigUInt64BE(2)); off = 10; }
      if (b.length < off + len) return;
      const payload = b.slice(off, off + len);
      this._buf = b.slice(off + len);
      if (op === 0x8) { this.close(); return; }
      if (op === 0x9) { this._send(0xA, payload); continue; }
      if (op === 0xA) continue;
      if (op === 0x1 || op === 0x2 || op === 0x0) {
        this._frag.push(payload);
        if (fin) { const msg = Buffer.concat(this._frag).toString('utf8'); this._frag = []; this.onmessage && this.onmessage({ data: msg }); }
      }
    }
  }
  _send(op, data) {
    const p = Buffer.isBuffer(data) ? data : Buffer.from(data);
    const mask = crypto.randomBytes(4);
    let head;
    if (p.length < 126) head = Buffer.from([0x80 | op, 0x80 | p.length]);
    else if (p.length < 65536) { head = Buffer.alloc(4); head[0] = 0x80 | op; head[1] = 0x80 | 126; head.writeUInt16BE(p.length, 2); }
    else { head = Buffer.alloc(10); head[0] = 0x80 | op; head[1] = 0x80 | 127; head.writeBigUInt64BE(BigInt(p.length), 2); }
    const m = Buffer.alloc(p.length);
    for (let i = 0; i < p.length; i++) m[i] = p[i] ^ mask[i & 3];
    this.sock.write(Buffer.concat([head, mask, m]));
  }
  send(s) { if (this.readyState === 1) this._send(0x1, s); }
  close() { if (this.readyState === 3) return; try { this._send(0x8, Buffer.alloc(0)); } catch {} this.readyState = 3; this.sock.end(); this.onclose && this.onclose({}); }
}

function connect(url) {
  if (typeof globalThis.WebSocket === 'function') {
    const w = new globalThis.WebSocket(url);
    return w;
  }
  return new MiniWS(url);
}
module.exports = { connect, MiniWS };
