// CRT back-test data: OANDA M5 (mid OHLC + close spread) for Gold, Silver + 7 majors. Scratch data in ~/.cache/crtbt (not snapshotted).
const fs = require('fs'), path = require('path'), https = require('https');
const DIR = '/home/user/.cache/crtbt'; fs.mkdirSync(DIR, { recursive: true });
const TOK = fs.readFileSync('/home/user/prime/.oanda-token', 'utf8').trim();
const SYMS = (process.env.SYMS || 'XAUUSD XAGUSD EURUSD GBPUSD USDJPY AUDUSD USDCAD USDCHF NZDUSD').split(' ');
const FROM = Date.parse(process.env.FROM || '2025-11-01T00:00:00Z'), TO = Date.parse(process.env.TO || new Date().toISOString());
const inst = s => s.slice(0, 3) + '_' + s.slice(3);
function get(url) { return new Promise((res, rej) => { const r = https.get(url, { headers: { Authorization: 'Bearer ' + TOK }, timeout: 40000 }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => s.statusCode === 200 ? res(JSON.parse(d)) : rej(new Error(s.statusCode + ' ' + d.slice(0, 100)))); }); r.on('timeout', () => r.destroy(new Error('timeout'))); r.on('error', rej); }); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function retry(fn, n = 5) { for (let i = 0; ; i++) { try { return await fn(); } catch (e) { if (i >= n) throw e; await sleep(2000 * (i + 1)); } } }
async function candles(sym) {
  const f = path.join(DIR, 'm5_' + sym + '.json'); if (fs.existsSync(f)) return console.log('have', sym);
  const out = []; let t = FROM;
  while (t < TO) {
    const j = await retry(() => get(`https://api-fxpractice.oanda.com/v3/instruments/${inst(sym)}/candles?granularity=M5&price=MBA&count=5000&from=${new Date(t).toISOString()}`));
    const cs = j.candles || []; if (!cs.length) break;
    for (const c of cs) { if (!c.complete) continue; const tt = Date.parse(c.time); if (tt >= TO) break; out.push([tt, +c.mid.o, +c.mid.h, +c.mid.l, +c.mid.c, +(+c.ask.c - +c.bid.c).toPrecision(4)]); }
    const last = Date.parse(cs[cs.length - 1].time); if (last <= t) break; t = last + 1; if (cs.length < 5000) break;
  }
  fs.writeFileSync(f, JSON.stringify(out)); console.log('m5', sym, out.length, new Date(out[0][0]).toISOString(), new Date(out[out.length - 1][0]).toISOString());
}
(async () => { for (const s of SYMS) await candles(s); console.log('ALL DONE'); })();
