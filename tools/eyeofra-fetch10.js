'use strict';
/* SENTINEL PRIME · EYE OF RA — Stage 1 arsenal fetcher, 10yr+ scope (research only, sandbox).
 *
 * Owner order 2026-12-26: cover years of backtest and ALL 54 app instruments,
 * 10yrs+ backtest of all 54 and more instruments.
 *
 * Universe = the app's own D98 LIST parsed live from src/d98/desk.js
 * (51 OANDA instruments + BTC/ETH/SOL = 54) PLUS extras:
 *   + 15 Binance coins (XRP BNB ADA LTC BCH TRX ETC XLM LINK DOGE ATOM DOT AVAX UNI NEAR)
 *   + 6 Yahoo tradfi (USDTRY USDHKD GBPSEK ^RUT ^HSI ^AXJO)          => 75 instruments
 *
 * Sources (every span measured into tools/eyeofra-arsenal-manifest.json, nothing invented):
 *   crypto  : Binance vision spot 4H klines, paginated from listing start to now (closed bars only)
 *   tradfi  : Yahoo chart daily bars from 2013-01-01 (10yrs+) — interim long history for the 51
 *   OANDA   : true NY-aligned 4H, 2015->now, paginated 5000/response. Runs ONLY when
 *             OANDA_API_TOKEN is in the environment (owner pastes fresh, use-and-delete;
 *             values are never written to disk, manifest, or logs).
 *
 * Dataset JSON shape matches tools/eyeofra-run.js / eyeofra-hunt.js:
 *   { symbol, timeframe, source, fetchedAt, bars: [{t,o,h,l,c,complete}] }
 *
 * Usage:
 *   node tools/eyeofra-fetch10.js [--crypto|--crypto-extra|--yahoo|--oanda|--all-public]
 *   OANDA_ENV=practice OANDA_API_TOKEN=... node tools/eyeofra-fetch10.js --oanda
 */
const fs = require('fs');
const path = require('path');
const DATA_DIR = path.join(__dirname, 'eyeofra-data');
const MANIFEST = path.join(__dirname, 'eyeofra-arsenal-manifest.json');
const H4MS = 4 * 3600e3, DAYMS = 86400e3;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const has = f => process.argv.includes('--' + f);

/* ---- universe: parsed from the real app desk list, never hand-copied ---- */
function appList() {
  const s = fs.readFileSync(path.join(__dirname, '../src/d98/desk.js'), 'utf8');
  const m = s.match(/const LIST = \(([\s\S]*?)\)\s*\n\s*\.split/);
  if (!m) throw new Error('D98 LIST not found in src/d98/desk.js');
  const txt = m[1].replace(/'/g, '').replace(/\+/g, ' ');
  return txt.trim().split(/\s+/).filter(Boolean).map(x => { const [sym, id] = x.split(':'); return { sym, id }; });
}
const APP = appList();                                   // 51 OANDA {sym,id}
const APP_CRYPTO = ['BTC', 'ETH', 'SOL'].map(c => ({ sym: c + 'USD', pair: c + 'USDT' }));
const EXTRA_CRYPTO = ['XRP', 'BNB', 'ADA', 'LTC', 'BCH', 'TRX', 'ETC', 'XLM', 'LINK', 'DOGE', 'ATOM', 'DOT', 'AVAX', 'UNI', 'NEAR']
  .map(c => ({ sym: c + 'USD', pair: c + 'USDT' }));
const YAHOO_SPECIAL = {  // app sym -> Yahoo ticker (FX defaults to <SYM>=X)
  XAUUSD: 'GC=F', XAGUSD: 'SI=F', XPTUSD: 'PL=F', XPDUSD: 'PA=F', XCUUSD: 'HG=F',
  USOIL: 'CL=F', UKOIL: 'BZ=F', NATGAS: 'NG=F',
  US30: '^DJI', NAS100: '^NDX', SPX500: '^GSPC', GER40: '^GDAXI', UK100: '^FTSE', JP225: '^N225'
};
const TRADFI = APP.map(m => ({ sym: m.sym, oanda: m.id, yh: YAHOO_SPECIAL[m.sym] || (m.sym + '=X') }));
const TRADFI_EXTRA = [
  { sym: 'USDTRY', yh: 'USDTRY=X' }, { sym: 'USDHKD', yh: 'USDHKD=X' }, { sym: 'GBPSEK', yh: 'GBPSEK=X' },
  { sym: 'RUSSELL2000', yh: '^RUT' }, { sym: 'HANGSENG', yh: '^HSI' }, { sym: 'ASX200', yh: '^AXJO' }
];

/* ---- http helpers (no token ever logged) ---- */
async function getJson(url, headers) {
  let last = '';
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(url, { headers: Object.assign({ 'User-Agent': 'Mozilla/5.0 SentinelPrimeEyeOfRa/1.0' }, headers || {}), signal: AbortSignal.timeout(30000) });
      if (r.ok) return await r.json();
      last = 'HTTP ' + r.status;
    } catch (e) { last = e.message; }
    await sleep(600 * (k + 1));
  }
  throw new Error(last);
}

/* ---- Binance spot 4H, full listing history ---- */
async function binanceFull(pair) {
  let start = Date.UTC(2015, 0, 1);
  const out = [];
  for (;;) {
    const j = await getJson(`https://data-api.binance.vision/api/v3/klines?symbol=${pair}&interval=4h&limit=1000&startTime=${start}`);
    if (!Array.isArray(j) || !j.length) break;
    for (const k of j) out.push({ t: +k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], complete: +k[6] < Date.now() });
    if (j.length < 1000) break;
    start = out[out.length - 1].t + H4MS;
    await sleep(50);
  }
  const seen = new Set();
  return out.filter(b => b.complete && !seen.has(b.t) && seen.add(b.t)).sort((a, b) => a.t - b.t);
}

/* ---- Yahoo daily bars (2013 -> now) ---- */
async function yahooDaily(yh) {
  const p1 = Math.floor(Date.UTC(2013, 0, 1) / 1000), p2 = Math.floor(Date.now() / 1000);
  const j = await getJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yh)}?period1=${p1}&period2=${p2}&interval=1d`);
  const res = j && j.chart && j.chart.result && j.chart.result[0];
  if (!res) throw new Error('yahoo: no result');
  const ts = res.timestamp || [], q = (res.indicators.quote[0] || {});
  const bars = [];
  for (let i = 0; i < ts.length; i++) {
    const o = q.open[i], h = q.high[i], l = q.low[i], c = q.close[i];
    if ([o, h, l, c].every(Number.isFinite)) {
      // Yahoo FX daily prints occasionally sit a hair outside h/l (session-boundary
      // aggregation quirk, fractions of a pip). Envelope-clamp h/l to include o/c —
      // the app's structure validation (assertBars) requires a true containing range.
      bars.push({ t: ts[i] * 1000, o, h: Math.max(h, o, c), l: Math.min(l, o, c), c, complete: true });
    }
  }
  bars.sort((a, b) => a.t - b.t);
  // drop today's still-forming daily bar
  while (bars.length && bars[bars.length - 1].t + DAYMS > Date.now()) bars.pop();
  return bars;
}

/* ---- OANDA 4H true history (token from env only, never persisted) ---- */
async function oandaFull(id) {
  const token = String(process.env.OANDA_API_TOKEN || '').trim();
  if (!token) throw new Error('OANDA_API_TOKEN not set (owner paste, use-and-delete)');
  const host = process.env.OANDA_ENV === 'practice' ? 'https://api-fxpractice.oanda.com' : 'https://api-fxtrade.oanda.com';
  const H = { Authorization: 'Bearer ' + token };
  const from = new Date(Date.UTC(2015, 0, 1)).toISOString();
  const out = [];
  let cursor = from;
  for (;;) {
    const j = await getJson(`${host}/v3/instruments/${id}/candles?granularity=H4&price=M&count=5000&from=${encodeURIComponent(cursor)}`, H);
    const candles = (j && j.candles) || [];
    if (!candles.length) break;
    for (const c of candles) if (c.complete) out.push({ t: Date.parse(c.time), o: +c.mid.o, h: +c.mid.h, l: +c.mid.l, c: +c.mid.c, complete: true });
    if (candles.length < 5000) break;
    cursor = new Date(Date.parse(candles[candles.length - 1].time) + H4MS).toISOString();
    await sleep(80);
  }
  const seen = new Set();
  return out.filter(b => !seen.has(b.t) && seen.add(b.t)).sort((a, b) => a.t - b.t);
}

/* ---- writers + manifest ---- */
function loadManifest() { try { return JSON.parse(fs.readFileSync(MANIFEST, 'utf8')); } catch (e) { return {}; } }
function saveManifest(m) { fs.writeFileSync(MANIFEST, JSON.stringify(m, null, 2)); }
function writeDataset(name, symbol, timeframe, source, appSym, bars, manifest) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const file = path.join(DATA_DIR, name);
  fs.writeFileSync(file, JSON.stringify({ symbol, timeframe, source, fetchedAt: new Date().toISOString(), bars }));
  const yrs = bars.length > 1 ? +(((bars[bars.length - 1].t - bars[0].t) / (365.25 * DAYMS)).toFixed(2)) : 0;
  manifest[symbol] = { appSym: appSym || symbol, timeframe, source, bars: bars.length, years: yrs,
    from: bars.length ? new Date(bars[0].t).toISOString().slice(0, 10) : null,
    to: bars.length ? new Date(bars[bars.length - 1].t).toISOString().slice(0, 10) : null, file: name };
  console.log(`${symbol} [${timeframe}/${source}] bars=${bars.length} years=${yrs} ${manifest[symbol].from} -> ${manifest[symbol].to}`);
}

async function main() {
  const mode = has('oanda') ? 'oanda' : has('crypto') ? 'crypto' : has('crypto-extra') ? 'crypto-extra' : has('yahoo') ? 'yahoo' : 'all-public';
  console.log(`[fetch10] mode=${mode} app51=${APP.length} appCrypto=${APP_CRYPTO.length} extraCrypto=${EXTRA_CRYPTO.length} tradfiExtra=${TRADFI_EXTRA.length}`);
  const manifest = loadManifest();
  const runCrypto = async list => {
    for (const m of list) {
      try { const bars = await binanceFull(m.pair); writeDataset(m.pair + '-4H.json', m.pair, '4H', 'binance-spot', m.sym, bars, manifest); }
      catch (e) { console.log(`${m.pair} FAILED: ${e.message}`); manifest[m.pair] = { appSym: m.sym, error: String(e.message).slice(0, 160) }; }
      saveManifest(manifest);
    }
  };
  const runYahoo = async list => {
    for (const m of list) {
      try { const bars = await yahooDaily(m.yh); writeDataset(m.sym + '-1D.json', m.sym, '1D', 'yahoo-' + m.yh, m.sym, bars, manifest); }
      catch (e) { console.log(`${m.sym} FAILED: ${e.message}`); manifest[m.sym] = { appSym: m.sym, error: String(e.message).slice(0, 160) }; }
      saveManifest(manifest);
      await sleep(120);
    }
  };
  if (mode === 'crypto' || mode === 'all-public') await runCrypto(APP_CRYPTO);
  if (mode === 'crypto-extra' || mode === 'all-public') await runCrypto(EXTRA_CRYPTO);
  if (mode === 'yahoo' || mode === 'all-public') { await runYahoo(TRADFI); await runYahoo(TRADFI_EXTRA); }
  if (mode === 'oanda') {
    for (const m of APP) {
      try { const bars = await oandaFull(m.id); writeDataset(m.id.replace('_', '') + '-4H.json', m.sym, '4H', 'oanda-' + m.id, m.sym, bars, manifest); }
      catch (e) { console.log(`${m.sym} FAILED: ${e.message}`); manifest[m.sym] = { appSym: m.sym, error: String(e.message).slice(0, 160) }; }
      saveManifest(manifest);
      await sleep(80);
    }
  }
  const ok = Object.values(manifest).filter(v => v.bars).length;
  console.log(`[fetch10] manifest instruments with data: ${ok}/${Object.keys(manifest).length} -> ${MANIFEST}`);
}
main();
