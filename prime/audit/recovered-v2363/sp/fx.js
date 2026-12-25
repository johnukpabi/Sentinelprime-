/* SENTINEL PRIVATE — forex feed (Yahoo Finance public chart API, no key). Own feed: NOT Prime's OANDA.
   FX has no volume / funding / liquidations / order book on free feeds — the engine treats volume as neutral. */
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) SentinelPrivate/1.0' };
const PAIRS = ['EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF', 'AUDUSD', 'NZDUSD', 'USDCAD', 'EURJPY', 'GBPJPY', 'EURGBP', 'AUDJPY', 'EURAUD', 'EURCHF', 'CADJPY', 'CHFJPY', 'AUDNZD', 'AUDCAD', 'GBPCHF', 'NZDJPY', 'EURCAD', 'GBPCAD'];
/* typical retail spread in pips — used only for paper-trade cost (no free live FX spread exists) */
const SPREAD_PIPS = { EURUSD: 0.8, GBPUSD: 1.2, USDJPY: 1.0, USDCHF: 1.5, AUDUSD: 1.0, NZDUSD: 1.6, USDCAD: 1.5, EURJPY: 1.6, GBPJPY: 2.5, EURGBP: 1.2, AUDJPY: 1.8, EURAUD: 2.2, EURCHF: 1.8, CADJPY: 2.2, CHFJPY: 2.5, AUDNZD: 2.5, AUDCAD: 2.2, GBPCHF: 2.8, NZDJPY: 2.2, EURCAD: 2.5, GBPCAD: 3.2 };
const pip = s => s.endsWith('JPY') ? 0.01 : 0.0001;
const MS = { '5m': 300e3, '15m': 900e3, '1h': 3600e3, '4h': 14400e3, '1d': 86400e3 };
const RANGE = { '5m': ['5m', '5d'], '15m': ['15m', '20d'], '1h': ['60m', '60d'], '4h': ['60m', '90d'], '1d': ['1d', '2y'] };
let calls = 0, host = 0; const HOSTS = ['https://query1.finance.yahoo.com', 'https://query2.finance.yahoo.com'];
async function chart(sym, iv, rg) {
  let last = '';
  for (let k = 0; k < 4; k++) {
    const h = HOSTS[(host + k) % 2];
    try { calls++; const r = await fetch(`${h}/v8/finance/chart/${sym}?interval=${iv}&range=${rg}`, { headers: UA, signal: AbortSignal.timeout(12000) });
      if (r.ok) { const j = await r.json(), x = j.chart && j.chart.result && j.chart.result[0]; if (x && x.timestamp) { host = (host + k) % 2; return x; } last = 'empty'; } else last = 'HTTP ' + r.status; }
    catch (e) { last = e.message; }
    await new Promise(r => setTimeout(r, 600 * (k + 1)));
  }
  throw new Error('yahoo ' + sym + ' ' + last);
}
/* closed candles [t,o,h,l,c,v] oldest first */
async function candles(pair, tf, n) {
  const [iv, rg] = RANGE[tf], x = await chart(pair + '=X', iv, rg), q = x.indicators.quote[0], now = Date.now(), step = iv === '60m' ? 3600e3 : MS[tf];
  let b = [];
  for (let i = 0; i < x.timestamp.length; i++) { const t = x.timestamp[i] * 1000; if (q.open[i] == null || q.high[i] == null || q.low[i] == null || q.close[i] == null) continue; if (t % step !== 0 && tf !== '1d') continue; if (t + step > now) continue; b.push([t, q.open[i], q.high[i], q.low[i], q.close[i], 0]); }
  if (tf === '4h') { const m = new Map(); for (const r of b) { const k = Math.floor(r[0] / 14400e3) * 14400e3; const a = m.get(k); if (!a) m.set(k, [k, r[1], r[2], r[3], r[4], 0, 1]); else { a[2] = Math.max(a[2], r[2]); a[3] = Math.min(a[3], r[3]); a[4] = r[4]; a[6]++; } }
    b = [...m.values()].filter(a => a[0] + 14400e3 <= now && a[6] >= 2).map(a => a.slice(0, 6)); }
  return b.slice(-n);
}
/* live prices for many pairs in 1-2 calls */
async function prices(pairs = PAIRS) { const o = {};
  for (let i = 0; i < pairs.length; i += 15) { const part = pairs.slice(i, i + 15).map(p => p + '=X').join(',');
    try { calls++; const r = await fetch(`${HOSTS[host]}/v8/finance/spark?symbols=${part}&range=1d&interval=5m`, { headers: UA, signal: AbortSignal.timeout(12000) }); if (!r.ok) continue; const j = await r.json();
      for (const k in j) { const c = (j[k].close || []).filter(x => x != null); if (c.length) o[k.replace('=X', '')] = c[c.length - 1]; } } catch (e) { } }
  return o; }
/* forex is shut from Fri 22:00 UTC to Sun 22:00 UTC */
function open(d = new Date()) { const w = d.getUTCDay(), h = d.getUTCHours(); if (w === 6) return false; if (w === 5 && h >= 22) return false; if (w === 0 && h < 22) return false; return true; }
module.exports = { prices, PAIRS, SPREAD_PIPS, pip, candles, open, calls: () => calls };
