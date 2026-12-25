// GB_FX GAP SNIPER — live OANDA candles for 28 FX + Gold + Silver (mid prices, same as the back-test).
// Keeps closed candles per timeframe plus the candle that is still forming (used by the legal "early peek").
'use strict';
const https = require('https');
const SY = require('./synth'), { bar } = require('./bar');   // v1.9.25 🎲 18 Deriv synthetics (watch-only)
const SYMS = ['EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD','EURGBP','EURJPY','GBPJPY','AUDJPY','CADJPY','CHFJPY','NZDJPY','EURAUD','EURCAD','EURCHF','EURNZD','GBPAUD','GBPCAD','GBPCHF','GBPNZD','AUDCAD','AUDCHF','AUDNZD','NZDCAD','NZDCHF','CADCHF','XAUUSD','XAGUSD', ...Object.keys(SY.SYN)];
const NAME = { XAUUSD: 'Gold', XAGUSD: 'Silver', ...SY.NAME };
const dpOf = s => SY.SYN[s] ? SY.DP[s] : /XAU/.test(s) ? 2 : /XAG/.test(s) ? 3 : /JPY/.test(s) ? 3 : 5;
const inst = s => s.slice(0, 3) + '_' + s.slice(3);
const COUNT = { M15: 1000, H1: 700, H4: 600, D: 450 }, cnt = (s, g) => SY.SYN[s] ? SY.COUNT[g] : COUNT[g];
const host = () => process.env.OANDA_ENV === 'practice' ? 'api-fxpractice.oanda.com' : 'api-fxtrade.oanda.com';   // same rule as Prime's own OANDA feed
const TOKEN = () => process.env.OANDA_API_TOKEN || '';
function get(path, timeout = 20000) {
  return new Promise((res, rej) => {
    const r = https.request({ host: host(), path, method: 'GET', headers: { Authorization: 'Bearer ' + TOKEN(), Accept: 'application/json' }, timeout }, x => {
      let d = ''; x.on('data', c => d += c); x.on('end', () => { if (x.statusCode !== 200) return rej(new Error('OANDA ' + x.statusCode + ' ' + d.slice(0, 120))); try { res(JSON.parse(d)); } catch (e) { rej(e); } });
    });
    r.on('timeout', () => r.destroy(new Error('timeout'))); r.on('error', rej); r.end();
  });
}
const BASE = SYMS.filter(s => !SY.SYN[s]), SYNS = SYMS.filter(s => SY.SYN[s]);   /* v1.9.25 synthetics on demand */
let TICK = null, synAt = 0, synReady = false, synLoading = false;
const M = {};   // sym → { M15:[], H1:[], H4:[], D:[], form:{M15,H1,H4,D}, spread, upd }
SYMS.forEach(s => M[s] = { M15: [], H1: [], H4: [], D: [], form: {}, spread: 0, upd: 0 });
let account = null, ready = false, lastErr = null, run = 0, startedAt = 0, loaded = 0;   // Prime v1.9.12: run id — stop() ends the loop and frees the candles
async function candles(s, g, count) {
  if (SY.SYN[s]) return SY.candles(s, g, count);   /* v1.9.25 Deriv */
  const j = await get(`/v3/instruments/${inst(s)}/candles?granularity=${g}&price=${g === 'M15' ? 'M' : 'MBA'}&count=${count}`);   // v1.9.18: 1H/4H/D also bring volume + bid/ask → fake-candle filter
  const done = [], ba = g !== 'M15'; let form = null;   // one fixed object shape (small memory)
  for (const x of j.candles || []) { const b = bar(Date.parse(x.time), x.mid.o, x.mid.h, x.mid.l, x.mid.c, x.volume | 0, ba && x.ask ? Math.round(Math.max(x.ask.h - x.bid.h, x.ask.l - x.bid.l) * 1e5) : 0, ba && x.ask ? Math.round((x.ask.c - x.bid.c) * 1e5) : 0); /* v1.9.19: spread in 0.00001 units, integers = less memory */ if (x.complete) done.push(b); else form = b; }
  return { done, form };
}
function merge(arr, add, keep) { const last = arr.length ? arr[arr.length - 1].t : -1; for (const b of add) { if (b.t > last) arr.push(b); else { const i = arr.findIndex(x => x.t === b.t); if (i >= 0) arr[i] = b; } } if (arr.length > keep) arr.splice(0, arr.length - keep); }
async function refresh(s, g, count) { const r = await candles(s, g, count); merge(M[s][g], r.done, cnt(s, g)); M[s].form[g] = r.form; M[s].upd = Date.now(); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function spreads() {
  try {
    if (!account) { const a = await get('/v3/accounts'); account = a.accounts && a.accounts[0] && a.accounts[0].id; }
    if (!account) return;
    for (const s of SYMS) if (SY.SYN[s]) { const f = M[s].form.M15; if (f) { M[s].spread = f.c * SY.SPREAD; M[s].bid = f.c - M[s].spread / 2; M[s].ask = f.c + M[s].spread / 2; M[s].ptime = f.t; } }   /* v1.9.25 synthetics: fixed cost */
    const p = await get(`/v3/accounts/${account}/pricing?instruments=${SYMS.filter(s => !SY.SYN[s]).map(inst).join('%2C')}`);
    for (const x of p.prices || []) { const s = x.instrument.replace('_', ''); if (M[s] && x.asks && x.bids) { M[s].spread = +x.asks[0].price - +x.bids[0].price; M[s].bid = +x.bids[0].price; M[s].ask = +x.asks[0].price; M[s].ptime = Date.parse(x.time); } }
  } catch (e) { lastErr = 'pricing: ' + e.message; }
}
async function boot(onTick) {
  TICK = onTick;
  const me = ++run; ready = false; startedAt = Date.now(); const alive = () => run === me;
  loaded = 0;   // v1.9.14: 5 markets at a time (was one by one) → ready in ~30 s instead of ~90 s
  const one = async s => { for (const g of ['D', 'H4', 'H1', 'M15']) { for (let a = 0; a < 3 && alive(); a++) { try { await refresh(s, g, cnt(s, g)); break; } catch (e) { lastErr = s + ' ' + g + ': ' + e.message; await sleep(2000); } } } loaded++; };
  for (let i = 0; i < BASE.length; i += 5) { if (!alive()) return; await Promise.all(BASE.slice(i, i + 5).map(one)); await sleep(60); }
  if (!alive()) return;
  await spreads(); if (!alive()) return; ready = true; onTick && onTick('boot');
  let n = 0;
  while (alive()) {   // every 30 s: 15m + 1H (+ 4H/Daily every 5 min) for all markets, then re-analyse
    await sleep(30000); if (!alive()) return; n++;
    for (const s of (synReady ? SYMS : BASE)) { if (!alive()) return; try { await refresh(s, 'M15', 4); await refresh(s, 'H1', 3); if (n % 10 === 0) { await refresh(s, 'H4', 3); await refresh(s, 'D', 3); } } catch (e) { lastErr = s + ': ' + e.message; } }
    if (synReady && Date.now() - synAt > 30 * 60e3) synFree();   /* nobody looked at synthetics for 30 min → free them */
    if (n % 2 === 0) await spreads();
    try { alive() && onTick && onTick('tick'); } catch (e) { lastErr = 'analyse: ' + e.message; console.error('[gs]', e.message); }
  }
}
function synFree() { for (const s of SYNS) M[s] = { M15: [], H1: [], H4: [], D: [], form: {}, spread: 0, upd: 0 }; synReady = false; SY.close(); }
async function synLoad() { const me = run; synLoading = true;
  try { for (let i = 0; i < SYNS.length; i += 6) { if (run !== me) return; await Promise.all(SYNS.slice(i, i + 6).map(async s => { for (const g of ['D', 'H4', 'H1', 'M15']) for (let a = 0; a < 3 && run === me; a++) { try { await refresh(s, g, cnt(s, g)); break; } catch (e) { lastErr = s + ' ' + g + ': ' + e.message; await sleep(1500); } } })); }
    if (run !== me) return; synReady = true; await spreads(); try { TICK && TICK('syn'); } catch (e) { lastErr = 'analyse: ' + e.message; }
  } finally { synLoading = false; } }
function synTouch() { synAt = Date.now(); if (!_st && ready && !synReady && !synLoading) synLoad(); }
function stop() { run++; ready = false; synReady = false; synAt = 0; SY.close(); for (const s of SYMS) M[s] = { M15: [], H1: [], H4: [], D: [], form: {}, spread: 0, upd: 0 }; }
let _st = true;
module.exports = { SYMS, NAME, dpOf, M, SYN: SY.SYN, synTouch, boot: f => { _st = false; return boot(f); }, stop: () => { _st = true; stop(); }, running: () => !_st, status: () => ({ ready, account: !!account, lastErr, on: !_st, startedAt, loaded, total: BASE.length, syn: { n: SYNS.length, ready: synReady, loading: synLoading } }) };
