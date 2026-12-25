// GB_FX GAP SNIPER — live OANDA candles for 28 FX + Gold + Silver (mid prices, same as the back-test).
// Keeps closed candles per timeframe plus the candle that is still forming (used by the legal "early peek").
'use strict';
const https = require('https');
const SYMS = ['EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD','EURGBP','EURJPY','GBPJPY','AUDJPY','CADJPY','CHFJPY','NZDJPY','EURAUD','EURCAD','EURCHF','EURNZD','GBPAUD','GBPCAD','GBPCHF','GBPNZD','AUDCAD','AUDCHF','AUDNZD','NZDCAD','NZDCHF','CADCHF','XAUUSD','XAGUSD'];
const NAME = { XAUUSD: 'Gold', XAGUSD: 'Silver' };
const dpOf = s => /XAU/.test(s) ? 2 : /XAG/.test(s) ? 3 : /JPY/.test(s) ? 3 : 5;
const inst = s => s.slice(0, 3) + '_' + s.slice(3);
const COUNT = { M15: 1000, H1: 700, H4: 600, D: 450 };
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
const M = {};   // sym → { M15:[], H1:[], H4:[], D:[], form:{M15,H1,H4,D}, spread, upd }
SYMS.forEach(s => M[s] = { M15: [], H1: [], H4: [], D: [], form: {}, spread: 0, upd: 0 });
let account = null, ready = false, lastErr = null, run = 0, startedAt = 0, loaded = 0;   // Prime v1.9.12: run id — stop() ends the loop and frees the candles
async function candles(s, g, count) {
  const j = await get(`/v3/instruments/${inst(s)}/candles?granularity=${g}&price=M&count=${count}`);
  const all = (j.candles || []).map(x => ({ t: Date.parse(x.time), o: +x.mid.o, h: +x.mid.h, l: +x.mid.l, c: +x.mid.c, done: x.complete }));
  return { done: all.filter(x => x.done).map(({ done, ...b }) => b), form: all.filter(x => !x.done).map(({ done, ...b }) => b).pop() || null };
}
function merge(arr, add, keep) { const last = arr.length ? arr[arr.length - 1].t : -1; for (const b of add) { if (b.t > last) arr.push(b); else { const i = arr.findIndex(x => x.t === b.t); if (i >= 0) arr[i] = b; } } if (arr.length > keep) arr.splice(0, arr.length - keep); }
async function refresh(s, g, count) { const r = await candles(s, g, count); merge(M[s][g], r.done, COUNT[g]); M[s].form[g] = r.form; M[s].upd = Date.now(); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function spreads() {
  try {
    if (!account) { const a = await get('/v3/accounts'); account = a.accounts && a.accounts[0] && a.accounts[0].id; }
    if (!account) return;
    const p = await get(`/v3/accounts/${account}/pricing?instruments=${SYMS.map(inst).join('%2C')}`);
    for (const x of p.prices || []) { const s = x.instrument.replace('_', ''); if (M[s] && x.asks && x.bids) { M[s].spread = +x.asks[0].price - +x.bids[0].price; M[s].bid = +x.bids[0].price; M[s].ask = +x.asks[0].price; M[s].ptime = Date.parse(x.time); } }
  } catch (e) { lastErr = 'pricing: ' + e.message; }
}
async function boot(onTick) {
  const me = ++run; ready = false; startedAt = Date.now(); const alive = () => run === me;
  loaded = 0;   // v1.9.14: 5 markets at a time (was one by one) → ready in ~30 s instead of ~90 s
  const one = async s => { for (const g of ['D', 'H4', 'H1', 'M15']) { for (let a = 0; a < 3 && alive(); a++) { try { await refresh(s, g, COUNT[g]); break; } catch (e) { lastErr = s + ' ' + g + ': ' + e.message; await sleep(2000); } } } loaded++; };
  for (let i = 0; i < SYMS.length; i += 5) { if (!alive()) return; await Promise.all(SYMS.slice(i, i + 5).map(one)); await sleep(60); }
  if (!alive()) return;
  await spreads(); if (!alive()) return; ready = true; onTick && onTick('boot');
  let n = 0;
  while (alive()) {   // every 30 s: 15m + 1H (+ 4H/Daily every 5 min) for all markets, then re-analyse
    await sleep(30000); if (!alive()) return; n++;
    for (const s of SYMS) { if (!alive()) return; try { await refresh(s, 'M15', 4); await refresh(s, 'H1', 3); if (n % 10 === 0) { await refresh(s, 'H4', 3); await refresh(s, 'D', 3); } } catch (e) { lastErr = s + ': ' + e.message; } }
    if (n % 2 === 0) await spreads();
    try { alive() && onTick && onTick('tick'); } catch (e) { lastErr = 'analyse: ' + e.message; console.error('[gs]', e.message); }
  }
}
function stop() { run++; ready = false; for (const s of SYMS) M[s] = { M15: [], H1: [], H4: [], D: [], form: {}, spread: 0, upd: 0 }; }
let _st = true;
module.exports = { SYMS, NAME, dpOf, M, boot: f => { _st = false; return boot(f); }, stop: () => { _st = true; stop(); }, running: () => !_st, status: () => ({ ready, account: !!account, lastErr, on: !_st, startedAt, loaded, total: SYMS.length }) };
