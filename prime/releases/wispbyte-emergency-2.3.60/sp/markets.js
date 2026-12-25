/* SENTINEL PRIVATE — one market layer for CRYPTO + METALS + FOREX. Own data, shares nothing with Prime.
   crypto: Binance -> Bybit -> OKX perps | metals: OKX XAU/XAG/XPT/XPD perps (fallback: picked exchange) | forex: Yahoo */
const X = require('./exchange'), FX = require('./fx'), E = require('./engine');
const METALS = ['XAUUSDT', 'XAGUSDT', 'XPTUSDT', 'XPDUSDT'];
const STABLE = /^(USDC|FDUSD|TUSD|USDE|DAI|BUSD|USDP|PYUSD|EUR|USD1)USDT$/;
const CRYPTO_TOP = 25;
let ex = null, exInfo = {};
async function exchange() { if (!ex) { const p = await X.pick(); ex = p.ex; exInfo = { using: ex.name, blocked: p.tried }; } return ex; }
function cls(sym) { return METALS.includes(sym) ? 'metal' : FX.PAIRS.includes(sym) ? 'fx' : 'crypto'; }
async function pool(items, n, fn) { const out = new Array(items.length); let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { out[k] = await fn(items[k]); } catch (e) { out[k] = { err: e.message }; } } })); return out; }
async function metalCandles(sym, tf, n) { try { const b = await X.okx.candles(sym, tf, n); if (b.length >= 60) return b; } catch (e) { } const e2 = await exchange(); return e2.name === 'okx' ? [] : e2.candles(sym, tf, n); }
async function candles(sym, tf, n = 200) { const c = cls(sym); if (c === 'fx') return FX.candles(sym, tf, n); if (c === 'metal') return metalCandles(sym, tf, n); return (await exchange()).candles(sym, tf, n); }
async function universe() {
  const e2 = await exchange(); const u = [];
  try { for (const x of await e2.universe(CRYPTO_TOP + 8)) if (!STABLE.test(x.sym) && u.length < CRYPTO_TOP) u.push({ sym: x.sym, cls: 'crypto', qvol: x.qvol, last: x.last, chg: x.chg }); } catch (e) { exInfo.err = e.message; }
  for (const m of METALS) u.push({ sym: m, cls: 'metal' });
  if (FX.open()) for (const p of FX.PAIRS) u.push({ sym: p, cls: 'fx' });
  return u;
}
async function prices(syms) {
  const o = {}, e2 = await exchange(); const want = new Set(syms);
  try { const b = await e2.books(); for (const s in b) if (want.has(s)) o[s] = { bid: b[s].bid, ask: b[s].ask, mid: (b[s].bid + b[s].ask) / 2 }; } catch (e) { }
  const miss = syms.filter(s => cls(s) === 'metal' && !o[s]); if (miss.length) { try { const b = await X.okx.books(); for (const s of miss) if (b[s]) o[s] = { bid: b[s].bid, ask: b[s].ask, mid: (b[s].bid + b[s].ask) / 2 }; } catch (e) { } }
  const fx = [...new Set(syms.filter(s => cls(s) === 'fx'))]; if (fx.length) { const p = await FX.prices(fx); for (const s in p) { const h = FX.SPREAD_PIPS[s] * FX.pip(s) / 2; o[s] = { bid: p[s] - h, ask: p[s] + h, mid: p[s], est: true }; } }
  return o;
}
async function funding(syms) { const e2 = await exchange(), o = {}; const cr = syms.filter(s => cls(s) === 'crypto'), me = syms.filter(s => cls(s) === 'metal');
  try { const f = await e2.fundingAll(cr); for (const s of cr) if (f[s]) o[s] = f[s]; } catch (e) { }
  try { const f = await X.okx.fundingAll(me); Object.assign(o, f); } catch (e) { } return o; }
async function liquidations(sym, min = 15) { if (cls(sym) === 'fx') return null; return X.okx.liquidations(sym, min); }
async function book(sym, d = 20) { const c = cls(sym); if (c === 'fx') return null; if (c === 'metal') { try { return await X.okx.book(sym, d); } catch (e) { } } return (await exchange()).book(sym, d); }
function rets(b) { const r = []; for (let i = 1; i < b.length; i++) r.push(Math.log(b[i][4] / b[i - 1][4])); return r; }
function beta(a, m) { const n = Math.min(a.length, m.length, 100); if (n < 30) return null; a = a.slice(-n); m = m.slice(-n); const ma = a.reduce((x, y) => x + y) / n, mm = m.reduce((x, y) => x + y) / n; let cv = 0, vm = 0, va = 0; for (let i = 0; i < n; i++) { cv += (a[i] - ma) * (m[i] - mm); vm += (m[i] - mm) ** 2; va += (a[i] - ma) ** 2; } return { beta: vm ? cv / vm : 0, corr: vm && va ? cv / Math.sqrt(vm * va) : 0 }; }
/* own USD basket for forex beta: + when USD strong */
const USDLEG = { EURUSD: -1, GBPUSD: -1, AUDUSD: -1, NZDUSD: -1, USDJPY: 1, USDCHF: 1, USDCAD: 1 };
async function scanAll() {
  const t0 = Date.now(), u = await universe(), tfs = ['4h', '1h', '15m'], jobs = [];
  for (const a of u) for (const tf of tfs) jobs.push({ sym: a.sym, tf });
  const bars = await pool(jobs, 4, j => candles(j.sym, j.tf, 200));
  const series = [], h1 = {}; jobs.forEach((j, i) => { const b = bars[i]; if (Array.isArray(b) && b.length >= 60) { series.push({ sym: j.sym, tf: j.tf, bars: b }); if (j.tf === '1h') h1[j.sym] = b; } });
  const res = await E.scan(series), by = {}; res.forEach(r => { if (r && !r.err) (by[r.sym] = by[r.sym] || {})[r.tf] = r; });
  const R = {}; for (const s in h1) R[s] = { r: rets(h1[s]), t: h1[s].map(b => b[0]) };
  const align = (a, m) => { const mt = new Map(R[m].t.map((t, i) => [t, i])); const x = [], y = []; R[a].t.forEach((t, i) => { const k = mt.get(t); if (i > 0 && k > 0) { x.push(R[a].r[i - 1]); y.push(R[m].r[k - 1]); } }); return beta(x, y); };
  let usd = null; { const ts = new Map(); for (const p in USDLEG) if (R[p]) R[p].t.forEach((t, i) => { if (i) { const o = ts.get(t) || [0, 0]; o[0] += USDLEG[p] * R[p].r[i - 1]; o[1]++; ts.set(t, o); } }); if (ts.size > 30) { const k = [...ts.keys()].sort((a, b) => a - b); usd = { t: k, r: k.map(t => ts.get(t)[0] / ts.get(t)[1]) }; } }
  const fund = await funding(u.map(a => a.sym)); const now = Date.now();
  const out = u.filter(a => by[a.sym] && by[a.sym]['4h'] && by[a.sym]['1h']).map(a => {
    const o = { ...a, tf: by[a.sym], fund: fund[a.sym] || null };
    o.open = !(now - by[a.sym]['1h'].t > 3 * 3600e3);
    if (a.cls === 'crypto' && R[a.sym]) { if (R.BTCUSDT && a.sym !== 'BTCUSDT') o.vsBTC = align(a.sym, 'BTCUSDT'); if (R.ETHUSDT && a.sym !== 'ETHUSDT') o.vsETH = align(a.sym, 'ETHUSDT'); }
    if (a.cls === 'metal' && R.XAUUSDT && a.sym !== 'XAUUSDT' && R[a.sym]) o.vsXAU = align(a.sym, 'XAUUSDT');
    if (a.cls === 'fx' && usd && R[a.sym]) { const mt = new Map(usd.t.map((t, i) => [t, i])); const x = [], y = []; R[a.sym].t.forEach((t, i) => { const k = mt.get(t); if (i > 0 && k != null) { x.push(R[a.sym].r[i - 1]); y.push(usd.r[k]); } }); o.vsUSD = beta(x, y); }
    return o; });
  return { at: now, ms: now - t0, engine: E.status(), feeds: { crypto: exInfo, metals: 'okx', fx: 'yahoo', fxOpen: FX.open() }, assets: out, rets: R };
}
module.exports = { scanAll, prices, funding, liquidations, book, candles, cls, METALS, FX_PAIRS: FX.PAIRS, fxOpen: FX.open, info: () => exInfo, calls: () => X.calls() + FX.calls() };
