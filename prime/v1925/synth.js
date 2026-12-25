// Prime v1.9.25 🎲 Deriv synthetic indices for GAP SNIPER (owner: "I need synthetics added also" → All).
// WATCH-ONLY: gaps, chart, ghost candles and agents work the same; the % numbers that were measured on FX / metals
// (Future Map, "stays %", gap forecast, candle-pattern stats) are NOT shown, and synthetics never send alerts or join any test.
// Test on Deriv history (1 year Daily + ~1,000 4H candles, 18 markets): the PRIME X rules lose here (−94R Daily, −353R 4H) → no signals.
'use strict';
const WS = require('../ws');
const L = [['V10', 'R_10', 'Volatility 10', 3], ['V25', 'R_25', 'Volatility 25', 3], ['V50', 'R_50', 'Volatility 50', 4], ['V75', 'R_75', 'Volatility 75', 4], ['V100', 'R_100', 'Volatility 100', 2],
  ['V10(1s)', '1HZ10V', 'Volatility 10 (1s)', 2], ['V25(1s)', '1HZ25V', 'Volatility 25 (1s)', 2], ['V50(1s)', '1HZ50V', 'Volatility 50 (1s)', 2], ['V75(1s)', '1HZ75V', 'Volatility 75 (1s)', 2], ['V100(1s)', '1HZ100V', 'Volatility 100 (1s)', 2],
  ['BOOM500', 'BOOM500', 'Boom 500', 3], ['BOOM1000', 'BOOM1000', 'Boom 1000', 3], ['CRASH500', 'CRASH500', 'Crash 500', 3], ['CRASH1000', 'CRASH1000', 'Crash 1000', 3],
  ['JUMP25', 'JD25', 'Jump 25', 2], ['JUMP50', 'JD50', 'Jump 50', 2], ['JUMP75', 'JD75', 'Jump 75', 2], ['STEP', 'stpRNG', 'Step Index', 1]];
const SYN = {}, NAME = {}, DP = {};
for (const [s, id, n, dp] of L) { SYN[s] = id; NAME[s] = n; DP[s] = dp; }
const COUNT = { M15: 600, H1: 500, H4: 450, D: 365 };   // smaller than FX (memory on the free server)
const GRAN = { M15: 900, H1: 3600, H4: 14400, D: 86400 };
const SPREAD = 0.0002;   // same cost as Prime's synthetic setting (share of price)
const URL = 'wss://api.derivws.com/trading/v1/options/ws/public';
let ws = null, isOpen = false, opening = null, rid = 1; const P = new Map();
function conn() {
  if (ws && isOpen) return Promise.resolve();
  if (opening) return opening;
  opening = new Promise((res, rej) => {
    let w, done = false; const fin = (e) => { if (done) return; done = true; opening = null; e ? rej(e) : res(); };
    try { w = WS.connect(URL); } catch (e) { return fin(e); }
    const to = setTimeout(() => { try { w.close(); } catch { } fin(new Error('Deriv connect timeout')); }, 15000);
    w.onopen = () => { clearTimeout(to); ws = w; isOpen = true; fin(); };
    w.onmessage = m => { let j; try { j = JSON.parse(m.data); } catch { return; } const p = j.req_id && P.get(j.req_id); if (!p) return; P.delete(j.req_id); clearTimeout(p.t); j.error ? p.rej(new Error('Deriv ' + j.error.message)) : p.res(j); };
    const down = () => { clearTimeout(to); if (ws === w) { ws = null; isOpen = false; } fin(new Error('Deriv closed')); for (const p of P.values()) { clearTimeout(p.t); p.rej(new Error('Deriv closed')); } P.clear(); };
    w.onclose = down; w.onerror = () => { try { w.close(); } catch { } down(); };
  });
  return opening;
}
async function candles(sym, g, count) {
  await conn(); const k = rid++, gran = GRAN[g];
  const j = await new Promise((res, rej) => { const t = setTimeout(() => { P.delete(k); rej(new Error('Deriv timeout')); }, 20000); P.set(k, { res, rej, t });
    try { ws.send(JSON.stringify({ ticks_history: SYN[sym], style: 'candles', granularity: gran, count, end: 'latest', req_id: k })); } catch (e) { clearTimeout(t); P.delete(k); rej(e); } });
  const now = Date.now(), done = []; let form = null;
  for (const c of j.candles || []) { const b = { t: c.epoch * 1000, o: +c.open, h: +c.high, l: +c.low, c: +c.close, v: 0, sp: 0, spc: 0 }; if (b.t + gran * 1000 <= now) done.push(b); else form = b; }
  return { done, form };
}
function close() { const w = ws; ws = null; isOpen = false; if (w) { try { w.close(); } catch { } } }
module.exports = { SYN, NAME, DP, COUNT, SPREAD, candles, close, is: s => !!SYN[s] };
