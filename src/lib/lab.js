/* STRATEGY LAB (v2.3.114, owner order 'build it' after LuxAlgo Quant reel).
   Owner describes an idea in plain words -> deterministic parser maps it to explicit rules ->
   server backtests on REAL historical bars WITH costs. Data: OANDA FIRST (same token/env/base as
   vanelive.js - the app's own FX/gold/oil/crypto feed) wherever OANDA covers the symbol; labelled
   Binance/Yahoo fallback only for symbols OANDA doesn't carry (source shown per symbol in results) ->
   house verdict (PASS only if net>0 after costs in BOTH chronological halves, gross>0 both halves,
   n>=100, breadth across symbols). Nothing here trades or ships rules live: paper proof only.
   Entry rules evaluated on CLOSED bars; entry = signal-bar close; stop-first ties; non-overlapping
   per symbol; timeout exits at close. Declared simplifications: Largo session = 08:00-22:00 Lagos
   for all symbols when session='lagos'; VWAP rule needs volume (absent on Yahoo FX -> may yield 0 trades).
   Jobs run async (fetch-bound); history persists to DATA_DIR/lab-runs.json (cap 60). */
'use strict';
const fs = require('fs'), path = require('path');

const win = {};
try { new Function('window', fs.readFileSync(path.join(__dirname, '..', 'public', 'vane', 'indicators.js'), 'utf8'))(win); } catch (e) { console.error('[LAB] indicators load failed:', e.message); }
const IND = win.VaneIndicators;

const CRYPTO = ['BTC', 'ETH', 'SOL', 'XRP', 'BNB', 'ADA', 'DOGE', 'AVAX', 'LINK', 'LTC', 'DOT', 'ATOM'];
const FXMAJ = ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD', 'GOLD'];
const ALL24 = [...CRYPTO, 'EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD', 'GOLD', 'SPX', 'INDEX', 'NVDA', 'AAPL'];
const BINANCE = { BTC: 'BTCUSDT', ETH: 'ETHUSDT', SOL: 'SOLUSDT', XRP: 'XRPUSDT', BNB: 'BNBUSDT', ADA: 'ADAUSDT', DOGE: 'DOGEUSDT', AVAX: 'AVAXUSDT', LINK: 'LINKUSDT', LTC: 'LTCUSDT', DOT: 'DOTUSDT', ATOM: 'ATOMUSDT' };
const YAHOO = { EURUSD: 'EURUSD=X', GBPUSD: 'GBPUSD=X', USDJPY: 'JPY=X', AUDUSD: 'AUDUSD=X', USDCAD: 'CAD=X', USDCHF: 'CHF=X', NZDUSD: 'NZDUSD=X', GOLD: 'GC=F', SPX: '^GSPC', INDEX: '^NDX', NVDA: 'NVDA', AAPL: 'AAPL' };
const TFMS = { '5m': 300000, '15m': 900000, '1H': 3600000 };
const BARS_CAP = { '5m': 4000, '15m': 8000, '1H': 8000 };
const EXP_DEFAULT = { '5m': 288, '15m': 96, '1H': 24 };   /* ~24h */
const FLOOR = s => CRYPTO.includes(s) ? 0.0005 : 0.0008;
function costOf(s) {
  if (CRYPTO.includes(s)) return 0.0020;
  if (s === 'USDJPY') return 0.0003;
  if (s === 'GOLD') return 0.0003;
  if (s === 'SPX' || s === 'INDEX') return 0.0004;
  if (s === 'NVDA' || s === 'AAPL') return 0.0006;
  return 0.0002;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r4 = x => (x == null || !isFinite(x)) ? null : +(Math.round(x * 10000) / 10000);
const r6 = x => (x == null || !isFinite(x)) ? null : +(Math.round(x * 1000000) / 1000000);

/* ---------------- plain-words parser ---------------- */
const SYM_TOKENS = [
  ['btcusd', 'BTC'], ['bitcoin', 'BTC'], ['btc', 'BTC'],
  ['ethusd', 'ETH'], ['ethereum', 'ETH'], ['eth', 'ETH'],
  ['solusd', 'SOL'], ['solana', 'SOL'], ['sol', 'SOL'],
  ['xrp', 'XRP'], ['bnb', 'BNB'], ['doge', 'DOGE'], ['dogecoin', 'DOGE'],
  ['ada', 'ADA'], ['cardano', 'ADA'], ['avax', 'AVAX'], ['avalanche', 'AVAX'],
  ['link', 'LINK'], ['chainlink', 'LINK'], ['ltc', 'LTC'], ['litecoin', 'LTC'],
  ['dotusd', 'DOT'], ['polkadot', 'DOT'], ['atom', 'ATOM'], ['cosmos', 'ATOM'],
  ['eurusd', 'EURUSD'], ['gbpusd', 'GBPUSD'], ['usdjpy', 'USDJPY'], ['audusd', 'AUDUSD'],
  ['usdcad', 'USDCAD'], ['usdchf', 'USDCHF'], ['nzdusd', 'NZDUSD'],
  ['xauusd', 'GOLD'], ['gold', 'GOLD'],
  ['nas100', 'INDEX'], ['nasdaq', 'INDEX'], ['ndx', 'INDEX'],
  ['spx', 'SPX'], ['s&p', 'SPX'], ['nvda', 'NVDA'], ['aapl', 'AAPL'],
];
function parseIdea(text) {
  const t = String(text || '').toLowerCase();
  const understood = [], warnings = [];
  const P = { universe: 'single', symbols: [], tf: '15m', entry: 'emaCross', direction: 'both', stopMode: 'atr', atrMult: 1.5, swingN: 50, donN: 20, tpMult: 1, expiryBars: null, session: 'lagos', htfFilter: false };
  /* timeframe */
  if (/\b(1h|60m|hour|hourly|1 hour)\b/.test(t)) { P.tf = '1H'; understood.push('timeframe 1H'); }
  else if (/\b15\s*m(in)?\b|15m/.test(t)) { P.tf = '15m'; understood.push('timeframe 15m'); }
  else if (/\b5\s*m(in)?\b|5m/.test(t)) { P.tf = '5m'; understood.push('timeframe 5m'); }
  else understood.push('timeframe default 15m');
  /* universe / symbols */
  if (/all crypto|crypto only|every crypto|all coins/.test(t)) { P.universe = 'crypto'; P.symbols = [...CRYPTO]; understood.push('universe: all 12 crypto'); }
  else if (/fx majors|forex majors|majors only|all majors/.test(t)) { P.universe = 'fxmajors'; P.symbols = [...FXMAJ]; understood.push('universe: FX majors + GOLD (8)'); }
  else if (/everything|all instruments|all 24|whole lab|all symbols/.test(t)) { P.universe = 'all'; P.symbols = [...ALL24]; understood.push('universe: all 24 lab symbols'); }
  else {
    const found = [];
    for (const [tok, id] of SYM_TOKENS) {
      const re = new RegExp('(^|[^a-z0-9])' + tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9]|$)');
      if (re.test(t) && !found.includes(id)) found.push(id);
    }
    if (found.length) { P.symbols = found; if (found.length > 1) { P.universe = 'custom'; understood.push('symbols: ' + found.join(', ')); } else understood.push('symbol(s): ' + found.join(', ')); }
    else { P.symbols = ['BTC']; warnings.push('No recognisable symbol in the idea — defaulted to BTC.'); understood.push('symbol default BTC'); }
  }
  /* entry rule */
  if (/supertrend/.test(t)) { P.entry = 'stFlip'; understood.push('entry: Supertrend flip'); }
  else if (/rsi/.test(t)) { P.entry = 'rsiPullback'; understood.push('entry: RSI 50-cross pullback (trend side of SMA50)'); }
  else if (/donchian|breakout|range break/.test(t)) {
    P.entry = 'donchian';
    const m = t.match(/(?:donchian|breakout)\s*(\d{1,3})/) || t.match(/(\d{1,3})[-\s]bar (?:donchian|breakout)/);
    if (m) P.donN = clamp(parseInt(m[1], 10) || 20, 5, 200);
    understood.push('entry: Donchian ' + P.donN + ' breakout');
  }
  else if (/macd/.test(t)) { P.entry = 'macdCross'; understood.push('entry: MACD histogram zero-cross'); }
  else if (/vwap/.test(t)) {
    P.entry = 'vwapBounce'; understood.push('entry: VWAP cross');
    if (!P.symbols.every(s => CRYPTO.includes(s))) warnings.push('VWAP needs volume — Yahoo FX bars carry none, so FX symbols may produce no signals.');
  }
  else if (/ema|moving average|golden cross|ma cross/.test(t)) { P.entry = 'emaCross'; understood.push('entry: EMA9/21 cross'); }
  else understood.push('entry default: EMA9/21 cross');
  /* direction */
  if (/sell only|short only|shorts only/.test(t)) { P.direction = 'short'; understood.push('direction: SHORT only'); }
  else if (/buy only|long only|longs only/.test(t)) { P.direction = 'long'; understood.push('direction: LONG only'); }
  else if (/both ways|long and short|buy and sell|both directions/.test(t)) { P.direction = 'both'; understood.push('direction: both'); }
  /* stop */
  const swM = t.match(/swing\s*(\d{1,3})/) || t.match(/(\d{1,3})[-\s]bar swing/);
  const atrM = t.match(/atr\s*(?:x|mult(?:iplier)?|stop)?\s*(\d+(?:\.\d+)?)/);
  if (swM) { P.stopMode = 'swing'; P.swingN = clamp(parseInt(swM[1], 10) || 50, 10, 200); understood.push('stop: ' + P.swingN + '-bar swing (+0.25 ATR buffer, cap 2%)'); }
  else if (atrM) { P.stopMode = 'atr'; P.atrMult = clamp(parseFloat(atrM[1]) || 1.5, 0.5, 5); understood.push('stop: ' + P.atrMult + ' x ATR'); }
  else understood.push('stop default: 1.5 x ATR');
  /* take profit */
  const tpM = t.match(/(?:tp|take profit|target)\s*(\d+(?:\.\d+)?)\s*r?\b/) || t.match(/(\d+(?:\.\d+)?)\s*r\b/);
  if (tpM) { P.tpMult = clamp(parseFloat(tpM[1]) || 1, 0.25, 5); understood.push('take profit: ' + P.tpMult + 'R'); }
  /* expiry */
  const expBarsM = t.match(/expir\w*\s*(\d{1,4})\s*bars?/) || t.match(/hold\s*(\d{1,4})\s*bars?/);
  const expHM = t.match(/(\d{1,3})\s*h(?:ours?)?\s*expir/) || t.match(/expir\w*\s*(\d{1,3})\s*h(?:ours?)?\b/);
  if (expBarsM) P.expiryBars = clamp(parseInt(expBarsM[1], 10) || 0, 1, 5000);
  else if (expHM) P.expiryBars = clamp(Math.round((parseInt(expHM[1], 10) || 24) * 3600000 / TFMS[P.tf]), 1, 5000);
  if (P.expiryBars) understood.push('expiry: ' + P.expiryBars + ' bars');
  /* session + htf */
  if (/no session|all hours|24\/?7|without session|any hour/.test(t)) { P.session = 'any'; understood.push('session gate: OFF (24h)'); }
  else if (/lagos|session/.test(t)) { P.session = 'lagos'; understood.push('session gate: Lagos 08:00-22:00'); }
  if (/trend filter|with trend|htf|higher timeframe/.test(t)) { P.htfFilter = true; understood.push('trend filter: only trades with price vs SMA50 side'); }
  if (!P.expiryBars) P.expiryBars = EXP_DEFAULT[P.tf];
  return { params: P, understood, warnings, raw: String(text || '').slice(0, 400) };
}
function cleanParams(p) {
  const P = Object.assign({}, p || {});
  P.tf = ['5m', '15m', '1H'].includes(P.tf) ? P.tf : '15m';
  P.entry = ['emaCross', 'stFlip', 'rsiPullback', 'donchian', 'macdCross', 'vwapBounce'].includes(P.entry) ? P.entry : 'emaCross';
  P.direction = ['long', 'short', 'both'].includes(P.direction) ? P.direction : 'both';
  P.stopMode = P.stopMode === 'swing' ? 'swing' : 'atr';
  P.atrMult = clamp(+P.atrMult || 1.5, 0.5, 5);
  P.swingN = clamp(parseInt(P.swingN, 10) || 50, 10, 200);
  P.donN = clamp(parseInt(P.donN, 10) || 20, 5, 200);
  P.tpMult = clamp(+P.tpMult || 1, 0.25, 5);
  P.expiryBars = clamp(parseInt(P.expiryBars, 10) || EXP_DEFAULT[P.tf], 1, 5000);
  P.session = P.session === 'any' ? 'any' : 'lagos';
  P.htfFilter = !!P.htfFilter;
  let syms = Array.isArray(P.symbols) ? P.symbols.filter(s => ALL24.includes(s)) : [];
  if (P.universe === 'crypto') syms = [...CRYPTO];
  else if (P.universe === 'fxmajors') syms = [...FXMAJ];
  else if (P.universe === 'all') syms = [...ALL24];
  else if (P.universe !== 'custom') P.universe = 'single';
  if (!syms.length) syms = [ALL24.includes(P.symbol) ? P.symbol : 'BTC'];
  if (P.universe === 'single' && P.symbols && P.symbols.length > 1 && !P._fromPage) syms = P.symbols.filter(s2 => ALL24.includes(s2)).slice(0, 24);
  P.symbols = syms.slice(0, 24);
  return P;
}

/* ---------------- indicators (arrays) ---------------- */
function atrSMA(bars) {
  const n = bars.length, out = new Array(n).fill(null);
  for (let i = 14; i < n; i++) {
    let s = 0;
    for (let j = i - 13; j <= i; j++) {
      const b = bars[j], pc = bars[j - 1].c;
      s += Math.max(b.h - b.l, Math.abs(b.h - pc), Math.abs(b.l - pc));
    }
    out[i] = s / 14;
  }
  return out;
}
function supertrendDir(bars) {
  const n = bars.length, dir = new Array(n).fill(0), line = new Array(n).fill(NaN);
  /* Wilder ATR14 */
  const tr = [], atr = new Array(n).fill(NaN);
  for (let i = 0; i < n; i++) {
    const b = bars[i];
    tr.push(i === 0 ? b.h - b.l : Math.max(b.h - b.l, Math.abs(b.h - bars[i - 1].c), Math.abs(b.l - bars[i - 1].c)));
  }
  if (n >= 14) {
    let seed = 0; for (let i = 0; i < 14; i++) seed += tr[i];
    atr[13] = seed / 14;
    for (let i = 14; i < n; i++) atr[i] = (atr[i - 1] * 13 + tr[i]) / 14;
  }
  let prevU = NaN, prevL = NaN, prevDir = 0;
  for (let i = 0; i < n; i++) {
    const a = atr[i]; if (!isFinite(a)) continue;
    const b = bars[i], hl2 = (b.h + b.l) / 2;
    let bu = hl2 + 3 * a, bl = hl2 - 3 * a;
    const prevClose = i > 0 ? bars[i - 1].c : b.c;
    if (isFinite(prevU) && isFinite(prevL)) {
      bu = (bu < prevU || prevClose > prevU) ? bu : prevU;
      bl = (bl > prevL || prevClose < prevL) ? bl : prevL;
    }
    let d;
    if (prevDir === 1) d = b.c < bl ? -1 : 1;
    else if (prevDir === -1) d = b.c > bu ? 1 : -1;
    else d = b.c >= hl2 ? 1 : -1;
    dir[i] = d; line[i] = d === 1 ? bl : bu;
    prevU = bu; prevL = bl; prevDir = d;
  }
  return { dir, line };
}

/* ---------------- data fetching ---------------- */
const fetchCache = new Map();
async function fetchJSON(url, opts) {
  const r = await fetch(url, { headers: Object.assign({ 'User-Agent': 'SentinelFXPrime-Lab/1.0' }, (opts && opts.headers) || {}) });
  if (!r.ok) throw new Error('upstream ' + r.status);
  return r.json();
}
const OA_MAP = { EURUSD: 'EUR_USD', GBPUSD: 'GBP_USD', USDJPY: 'USD_JPY', AUDUSD: 'AUD_USD', USDCAD: 'USD_CAD', USDCHF: 'USD_CHF', NZDUSD: 'NZD_USD', GOLD: 'XAU_USD', SPX: 'SPX500_USD', INDEX: 'NAS100_USD', BTC: 'BTC_USD', ETH: 'ETH_USD', SOL: 'SOL_USD', XRP: 'XRP_USD', BNB: 'BNB_USD', ADA: 'ADA_USD', DOGE: 'DOGE_USD', AVAX: 'AVAX_USD', LINK: 'LINK_USD', LTC: 'LTC_USD', DOT: 'DOT_USD', ATOM: 'ATOM_USD' };
const OA_TF = { '5m': 'M5', '15m': 'M15', '1H': 'H1' };
const oaBase = () => process.env.OANDA_ENV === 'live' ? 'https://api-fxtrade.oanda.com' : 'https://api-fxpractice.oanda.com';
const oaToken = () => String(process.env.OANDA_API_TOKEN || '').trim();
let oaAcct = null;
async function oandaAccount(tok) {
  if (oaAcct) return oaAcct;
  const j = await fetchJSON(oaBase() + '/v3/accounts', { headers: { Authorization: 'Bearer ' + tok } });
  const id = j && j.accounts && j.accounts[0] && j.accounts[0].id;
  if (!id) throw new Error('OANDA account discovery empty');
  oaAcct = id; return id;
}
async function fetchOanda(sym, tf) {
  const inst = OA_MAP[sym]; if (!inst) return null;
  const tok = oaToken(); if (!tok) return null;
  const acct = await oandaAccount(tok);
  const cap = BARS_CAP[tf];
  let to = Date.now(); const collected = [];
  while (collected.length < cap) {
    const url = `${oaBase()}/v3/accounts/${acct}/instruments/${inst}/candles?granularity=${OA_TF[tf]}&price=M&count=5000&to=${new Date(to).toISOString()}`;
    const j = await fetchJSON(url, { headers: { Authorization: 'Bearer ' + tok } });
    const cs = (j.candles || []).filter(c => c.complete !== false).map(c => ({ t: Date.parse(c.time), o: +c.mid.o, h: +c.mid.h, l: +c.mid.l, c: +c.mid.c, v: +c.volume || 0 }));
    if (!cs.length) break;
    collected.unshift(...cs);
    if (cs.length < 5000) break;
    const firstT = cs[0].t;
    if (!(firstT < to)) break;
    to = firstT - 1000;
  }
  return collected.filter((b, i) => i === 0 || b.t > collected[i - 1].t).slice(-cap);
}
async function fetchBars(sym, tf) {
  const key = sym + '|' + tf, hit = fetchCache.get(key);
  if (hit && Date.now() - hit.at < 600000) return hit.obj;
  const cap = BARS_CAP[tf], tfms = TFMS[tf];
  let bars = null, source = null;
  try {
    const oa = await fetchOanda(sym, tf);
    if (oa && oa.length >= 200) { bars = oa; source = 'OANDA'; }
  } catch (e) { /* fall through to labelled fallbacks */ }
  if (!bars) {
    bars = [];
    if (BINANCE[sym]) {
      source = 'Binance fallback';
      const pair = BINANCE[sym], iv = tf === '1H' ? '1h' : tf;
      let start = Date.now() - cap * tfms * 1.2;
      while (bars.length < cap) {
        const rows = await fetchJSON(`https://data-api.binance.vision/api/v3/klines?symbol=${pair}&interval=${iv}&startTime=${Math.floor(start)}&limit=1000`);
        if (!rows || !rows.length) break;
        for (const r of rows) bars.push({ t: +r[0], o: +r[1], h: +r[2], l: +r[3], c: +r[4], v: +r[5] || 0 });
        start = +rows[rows.length - 1][0] + tfms;
        if (rows.length < 1000) break;
      }
    } else {
      source = 'Yahoo fallback';
      const y = YAHOO[sym];
      if (y) {
        const iv = tf === '1H' ? '60m' : tf, range = tf === '1H' ? '2y' : '60d';
        const d = await fetchJSON('https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(y) + `?interval=${iv}&range=${range}`);
        const res = d && d.chart && d.chart.result && d.chart.result[0];
        if (res && res.timestamp) {
          const q = res.indicators.quote[0];
          for (let i = 0; i < res.timestamp.length; i++) {
            const o = q.open[i], h = q.high[i], l = q.low[i], c = q.close[i];
            if (o == null || h == null || l == null || c == null) continue;
            bars.push({ t: res.timestamp[i] * 1000, o, h, l, c, v: q.volume[i] || 0 });
          }
        }
      }
    }
  }
  bars = bars.filter((b, i) => i === 0 || b.t > bars[i - 1].t).slice(-cap);
  const obj = { bars, source: source || 'fallback' };
  fetchCache.set(key, { obj, at: Date.now() });
  return obj;
}

/* ---------------- backtest ---------------- */
function backtestSymbol(bars, sym, P) {
  const n = bars.length, trades = [];
  if (n < 200 || !IND) return trades;
  const ind = IND.compute(bars);
  const atr = atrSMA(bars);
  const st = P.entry === 'stFlip' ? supertrendDir(bars) : null;
  const tfms = TFMS[P.tf], floor = FLOOR(sym), cost = costOf(sym);
  const V = (arr, i) => (arr && i >= 0 && i < n) ? arr[i] : null;
  let nextAllowed = 60;
  for (let i = 60; i < n - 1; i++) {
    if (i < nextAllowed) continue;
    const b = bars[i], pb = bars[i - 1];
    let dirn = 0;
    if (P.entry === 'emaCross') {
      const e9 = V(ind.ema9, i), e21 = V(ind.ema21, i), pe9 = V(ind.ema9, i - 1), pe21 = V(ind.ema21, i - 1);
      if (e9 == null || e21 == null || pe9 == null || pe21 == null) continue;
      if (pe9 <= pe21 && e9 > e21) dirn = 1; else if (pe9 >= pe21 && e9 < e21) dirn = -1;
    } else if (P.entry === 'stFlip') {
      if (!st.dir[i] || !st.dir[i - 1] || st.dir[i] === st.dir[i - 1]) continue;
      dirn = st.dir[i];
    } else if (P.entry === 'rsiPullback') {
      const r = V(ind.rsi, i), pr = V(ind.rsi, i - 1), s50 = V(ind.sma50, i);
      if (r == null || pr == null || s50 == null) continue;
      if (pr < 50 && r >= 50 && b.c > s50) dirn = 1;
      else if (pr > 50 && r <= 50 && b.c < s50) dirn = -1;
    } else if (P.entry === 'donchian') {
      const N = P.donN, seg = bars.slice(i - N, i);
      if (seg.length < N) continue;
      if (b.c > Math.max(...seg.map(x => x.h))) dirn = 1;
      else if (b.c < Math.min(...seg.map(x => x.l))) dirn = -1;
    } else if (P.entry === 'macdCross') {
      const h0 = V(ind.hist, i), h1 = V(ind.hist, i - 1);
      if (h0 == null || h1 == null) continue;
      if (h1 <= 0 && h0 > 0) dirn = 1; else if (h1 >= 0 && h0 < 0) dirn = -1;
    } else if (P.entry === 'vwapBounce') {
      const vw = V(ind.vwap, i), pw = V(ind.vwap, i - 1);
      if (vw == null || pw == null) continue;
      if (pb.c <= pw && b.c > vw) dirn = 1; else if (pb.c >= pw && b.c < vw) dirn = -1;
    }
    if (!dirn) continue;
    if (P.direction === 'long' && dirn < 0) continue;
    if (P.direction === 'short' && dirn > 0) continue;
    if (P.session === 'lagos') {
      const m = ((Math.floor((b.t + tfms) / 60000)) + 60) % 1440;
      if (!(m >= 480 && m < 1320)) continue;
    }
    if (P.htfFilter) {
      const s50 = V(ind.sma50, i);
      if (s50 == null) continue;
      if (dirn > 0 && !(b.c > s50)) continue;
      if (dirn < 0 && !(b.c < s50)) continue;
    }
    const a = atr[i]; if (!a || !(a > 0)) continue;
    const entry = b.c;
    let risk;
    if (P.stopMode === 'swing') {
      const seg = bars.slice(Math.max(0, i - P.swingN + 1), i + 1);
      const raw = dirn > 0 ? entry - (Math.min(...seg.map(x => x.l)) - 0.25 * a) : (Math.max(...seg.map(x => x.h)) + 0.25 * a) - entry;
      risk = Math.min(Math.max(raw, 1.5 * a, entry * floor), entry * 0.02);
    } else {
      risk = Math.max(P.atrMult * a, entry * floor);
    }
    if (!(risk > 0)) continue;
    const stop = entry - dirn * risk, tp = entry + dirn * risk * P.tpMult;
    const exitJ = Math.min(i + P.expiryBars, n - 1);
    let gross = null, tpHit = false, doneJ = exitJ;
    for (let j = i + 1; j <= exitJ; j++) {
      const bj = bars[j];
      if ((dirn > 0 && bj.l <= stop) || (dirn < 0 && bj.h >= stop)) { gross = -1; doneJ = j; break; }
      if ((dirn > 0 && bj.h >= tp) || (dirn < 0 && bj.l <= tp)) { gross = P.tpMult; tpHit = true; doneJ = j; break; }
    }
    if (gross == null) gross = clamp((bars[exitJ].c - entry) * dirn / risk, -1, P.tpMult);
    const costR = entry * cost / risk;
    trades.push({ t: b.t, i0: i, i1: doneJ, entry: r6(entry), stop: r6(stop), tp: r6(tp), sym, dir: dirn > 0 ? 'LONG' : 'SHORT', grossR: r4(gross), netR: r4(gross - costR), costR: r4(costR), tp: tpHit });
    nextAllowed = doneJ + 1;
  }
  return trades;
}

function aggregate(trades, perSym) {
  const n = trades.length;
  if (!n) return { n: 0 };
  const srt = [...trades].sort((x, y) => x.t - y.t), mid = Math.floor(n / 2);
  const avg = (ts, k) => ts.length ? r4(ts.reduce((s, x) => s + x[k], 0) / ts.length) : null;
  let cum = 0; const eqAll = srt.map(x => cum += x.netR);
  const step = Math.max(1, Math.floor(n / 200)), equity = [];
  for (let i = 0; i < n; i += step) equity.push(r4(eqAll[i]));
  if (equity[equity.length - 1] !== r4(eqAll[n - 1])) equity.push(r4(eqAll[n - 1]));
  return {
    n, tpPct: r4(100 * trades.filter(x => x.tp).length / n),
    grossAvgR: avg(trades, 'grossR'), netAvgR: avg(trades, 'netR'), avgCostR: avg(trades, 'costR'),
    netH1: avg(srt.slice(0, mid), 'netR'), netH2: avg(srt.slice(mid), 'netR'),
    grossH1: avg(srt.slice(0, mid), 'grossR'), grossH2: avg(srt.slice(mid), 'grossR'),
    perSym, equity,
  };
}

async function runBacktest(params) {
  const P = cleanParams(params);
  const all = []; const perSym = []; const barsInfo = [];
  for (const sym of P.symbols) {
    let bars = [], src = '\u2014';
    try { const r = await fetchBars(sym, P.tf); bars = r.bars || []; src = r.source || '\u2014'; } catch (e) { perSym.push({ sym, n: 0, error: e.message }); continue; }
    if (bars.length) barsInfo.push({ sym, bars: bars.length, from: bars[0].t, to: bars[bars.length - 1].t, source: src });
    const tr = backtestSymbol(bars, sym, P);
    all.push(...tr);
    perSym.push(tr.length ? { sym, n: tr.length, netAvgR: r4(tr.reduce((s, x) => s + x.netR, 0) / tr.length), grossAvgR: r4(tr.reduce((s, x) => s + x.grossR, 0) / tr.length) } : { sym, n: 0 });
  }
  const agg = aggregate(all, perSym);
  const reasons = [];
  const pass = (() => {
    if (!agg.n || agg.n < 100) { reasons.push('too few trades (n=' + (agg.n || 0) + ', need >=100)'); return false; }
    let ok = true;
    if (!(agg.netAvgR > 0)) { reasons.push('net avgR not positive after costs (' + agg.netAvgR + 'R)'); ok = false; }
    if (!(agg.netH1 > 0 && agg.netH2 > 0)) { reasons.push('halves disagree after costs (H1 ' + agg.netH1 + 'R / H2 ' + agg.netH2 + 'R)'); ok = false; }
    if (!(agg.grossH1 > 0 && agg.grossH2 > 0)) { reasons.push('gross not positive in both halves (H1 ' + agg.grossH1 + ' / H2 ' + agg.grossH2 + ')'); ok = false; }
    const ran = perSym.filter(x => x.n > 0);
    if (ran.length > 1) {
      const pos = ran.filter(x => x.netAvgR > 0).length;
      if (pos < Math.ceil(ran.length / 2)) { reasons.push('breadth fails: only ' + pos + '/' + ran.length + ' symbols net-positive'); ok = false; }
    }
    return ok;
  })();
  const minBars = barsInfo.length ? Math.min(...barsInfo.map(x => x.bars)) : 0;
  const sampleNote = minBars < 2000 ? 'SHORT SAMPLE — only ~' + minBars + ' bars/symbol; treat verdict as indicative, not proof.' : null;
  return { params: P, agg, verdict: { pass, reasons }, barsInfo, sampleNote, generatedAt: new Date().toISOString() };
}


/* ---------------- DUEL (v2.3.115): two rule engines, same bars, replay race ----------------
   Annotations are computed from the bars themselves (closed-bar pivots, sweeps, breaks,
   order blocks, FVGs, fib legs) - the same SMC vocabulary shown in the reference reel,
   but every label is a deterministic function of the price data, not a drawing. */
function annotate(bars) {
  const n = bars.length, ev = [];
  if (n < 60) return ev;
  const pivH = [], pivL = []; /* {i,px,seen} */
  for (let i = 2; i < n - 2; i++) {
    const b = bars[i];
    if (b.h > bars[i-1].h && b.h > bars[i-2].h && b.h > bars[i+1].h && b.h > bars[i+2].h) {
      const prev = pivH[pivH.length - 1];
      pivH.push({ i, px: b.h, seen: i + 2 });
      ev.push({ kind: 'pivot', i, seen: i + 2, px: r6(b.h), label: prev ? (b.h > prev.px ? 'HH' : 'LH') : 'H' });
    }
    if (b.l < bars[i-1].l && b.l < bars[i-2].l && b.l < bars[i+1].l && b.l < bars[i+2].l) {
      const prev = pivL[pivL.length - 1];
      pivL.push({ i, px: b.l, seen: i + 2 });
      ev.push({ kind: 'pivot', i, seen: i + 2, px: r6(b.l), label: prev ? (b.l < prev.px ? 'LL' : 'HL') : 'L' });
    }
  }
  const lastSeen = (arr, j) => { for (let k = arr.length - 1; k >= 0; k--) if (arr[k].seen <= j) return arr[k]; return null; };
  let prevBreakDir = 0, fibN = 0, obN = 0;
  for (let j = 3; j < n; j++) {
    const b = bars[j], pb = bars[j - 1];
    const lh = lastSeen(pivH, j), ll = lastSeen(pivL, j);
    /* liquidity sweeps: wick raids a confirmed pool, close back inside */
    if (ll && b.l < ll.px && b.c > ll.px && pb.c >= ll.px) ev.push({ kind: 'sweep', i: j, seen: j, side: 'sell', px: r6(ll.px) });
    if (lh && b.h > lh.px && b.c < lh.px && pb.c <= lh.px) ev.push({ kind: 'sweep', i: j, seen: j, side: 'buy', px: r6(lh.px) });
    /* structure breaks */
    let brk = 0;
    if (lh && pb.c <= lh.px && b.c > lh.px) brk = 1;
    else if (ll && pb.c >= ll.px && b.c < ll.px) brk = -1;
    if (brk) {
      const label = (prevBreakDir && prevBreakDir !== brk) ? 'CHoCH' : 'BOS';
      ev.push({ kind: 'break', i: j, seen: j, dir: brk, label, px: r6(brk > 0 ? lh.px : ll.px) });
      prevBreakDir = brk;
      if (obN < 10) {
        for (let k = j - 1; k >= Math.max(0, j - 20); k--) {
          const cnd = brk > 0 ? (bars[k].c < bars[k].o) : (bars[k].c > bars[k].o);
          if (cnd) { ev.push({ kind: 'ob', i0: k, i1: Math.min(n - 1, k + 16), seen: j, dir: brk, top: r6(bars[k].h), bot: r6(bars[k].l) }); obN++; break; }
        }
      }
      if (fibN < 5) {
        const base = brk > 0 ? ll : lh;
        if (base) {
          let ext = base.px;
          for (let k = base.i; k <= j; k++) ext = brk > 0 ? Math.max(ext, bars[k].h) : Math.min(ext, bars[k].l);
          const span = Math.abs(ext - base.px);
          if (span > 0) {
            const lv = [0.5, 0.618, 0.786].map(f => ({ label: String(f), px: r6(brk > 0 ? ext - f * span : ext + f * span) }));
            ev.push({ kind: 'fib', i0: base.i, i1: Math.min(n - 1, j + 14), seen: j, dir: brk, levels: lv });
            fibN++;
          }
        }
      }
    }
    /* fair value gaps */
    if (b.l > bars[j - 2].h) ev.push({ kind: 'fvg', i0: j - 2, i1: Math.min(n - 1, j + 10), seen: j, dir: 1, top: r6(b.l), bot: r6(bars[j - 2].h) });
    else if (b.h < bars[j - 2].l) ev.push({ kind: 'fvg', i0: j - 2, i1: Math.min(n - 1, j + 10), seen: j, dir: -1, top: r6(bars[j - 2].l), bot: r6(b.h) });
  }
  if (IND) {
    const ind = IND.compute(bars);
    for (let j = 22; j < n; j++) {
      const a = ind.ema9 && ind.ema9[j], b2 = ind.ema21 && ind.ema21[j], pa = ind.ema9 && ind.ema9[j - 1], pb2 = ind.ema21 && ind.ema21[j - 1];
      if (a == null || b2 == null || pa == null || pb2 == null) continue;
      if ((pa <= pb2 && a > b2) || (pa >= pb2 && a < b2)) { ev.push({ kind: 'emaX', i: j, seen: j }); break; }
    }
  }
  return ev.filter(e => (e.seen != null ? e.seen : e.i) < n).slice(0, 600);
}

function duelStats(trades, ms) {
  const n = trades.length;
  const net = trades.reduce((s, x) => s + (x.netR || 0), 0);
  return {
    n, netR: r4(net), grossR: r4(trades.reduce((s, x) => s + (x.grossR || 0), 0)),
    avgNetR: n ? r4(net / n) : 0, tpN: trades.filter(x => x.tp).length,
    winN: trades.filter(x => (x.netR || 0) > 0).length, engineMs: ms,
  };
}

async function runDuel(cfg) {
  const sym = String((cfg && cfg.sym) || 'BTC').toUpperCase();
  const tf = ['5m', '15m', '1H'].includes(cfg && cfg.tf) ? cfg.tf : '1H';
  const winN = clamp(Math.round((cfg && cfg.win) || 400), 200, 1200);
  const r = await fetchBars(sym, tf);
  const all = r.bars || [];
  if (all.length < 200) throw new Error('not enough bars for duel (' + all.length + ')');
  const bars = all.slice(-winN);
  const mk = who => {
    const P = cleanParams(Object.assign({}, (cfg[who] && cfg[who].params) || {}, { symbols: [sym], tf }));
    const t0 = Date.now();
    const trades = backtestSymbol(bars, sym, P);
    return { name: String((cfg[who] && cfg[who].name) || who).slice(0, 40), params: P, trades, stats: duelStats(trades, Date.now() - t0) };
  };
  const A = mk('a'), B = mk('b');
  let winner = 'DRAW';
  if (Math.abs(A.stats.netR - B.stats.netR) > 1e-9) winner = A.stats.netR > B.stats.netR ? 'A' : 'B';
  else if (A.stats.tpN !== B.stats.tpN) winner = A.stats.tpN > B.stats.tpN ? 'A' : 'B';
  return {
    sym, tf, source: r.source, barsTotal: all.length, win: bars.length,
    from: bars[0].t, to: bars[bars.length - 1].t,
    bars: bars.map(b => ({ t: b.t, o: r6(b.o), h: r6(b.h), l: r6(b.l), c: r6(b.c) })),
    ann: annotate(bars), A, B, winner,
    marginR: r4(Math.abs(A.stats.netR - B.stats.netR)),
    generatedAt: new Date().toISOString(),
  };
}


async function runTournament(cfg) {
  const sym = String((cfg && cfg.sym) || 'BTC').toUpperCase();
  const tf = ['5m', '15m', '1H'].includes(cfg && cfg.tf) ? cfg.tf : '1H';
  const winN = clamp(Math.round((cfg && cfg.win) || 400), 200, 1200);
  const list = (Array.isArray(cfg && cfg.agents) ? cfg.agents : []).slice(0, 8);
  if (list.length < 2) throw new Error('tournament needs at least 2 agents');
  const r = await fetchBars(sym, tf);
  const all = r.bars || [];
  if (all.length < 200) throw new Error('not enough bars for tournament (' + all.length + ')');
  const bars = all.slice(-winN);
  const agents = list.map((a, i) => {
    const P = cleanParams(Object.assign({}, a.params || {}, { symbols: [sym], tf }));
    const t0 = Date.now();
    const trades = backtestSymbol(bars, sym, P);
    return { name: String(a.name || ('Agent ' + (i + 1))).slice(0, 40), params: P, trades, stats: duelStats(trades, Date.now() - t0) };
  });
  const standings = agents.map((a, i) => i).sort((x, y) => (agents[y].stats.netR - agents[x].stats.netR) || (agents[y].stats.tpN - agents[x].stats.tpN));
  const matrix = {};
  for (let i = 0; i < agents.length; i++) for (let j = 0; j < agents.length; j++) {
    if (i === j) continue;
    const d = agents[i].stats.netR - agents[j].stats.netR;
    matrix[i + '_' + j] = Math.abs(d) > 1e-9 ? (d > 0 ? i : j) : (agents[i].stats.tpN !== agents[j].stats.tpN ? (agents[i].stats.tpN > agents[j].stats.tpN ? i : j) : 'DRAW');
  }
  return {
    sym, tf, source: r.source, barsTotal: all.length, win: bars.length,
    from: bars[0].t, to: bars[bars.length - 1].t,
    bars: bars.map(b => ({ t: b.t, o: r6(b.o), h: r6(b.h), l: r6(b.l), c: r6(b.c) })),
    ann: annotate(bars), agents, standings, matrix,
    generatedAt: new Date().toISOString(),
  };
}

/* ---------------- jobs + history ---------------- */
function create(opts) {
  const dataDir = (opts && opts.dataDir) || __dirname;
  const log = (opts && opts.log) || (() => {});
  const histFile = path.join(dataDir, 'lab-runs.json');
  let history = [];
  try { if (fs.existsSync(histFile)) { const d = JSON.parse(fs.readFileSync(histFile, 'utf8')); if (Array.isArray(d)) history = d; } } catch (e) { log('[LAB] history load failed: ' + e.message); }
  const jobs = new Map();
  function saveHistory(entry) {
    history.unshift(entry);
    history = history.slice(0, 60);
    try { fs.writeFileSync(histFile + '.tmp', JSON.stringify(history)); fs.renameSync(histFile + '.tmp', histFile); } catch (e) { log('[LAB] history save failed: ' + e.message); }
  }
  function startJob(params, idea) {
    const id = 'lab-' + Date.now().toString(36) + Math.floor(Math.random() * 1e4);
    const job = { id, status: 'running', startedAt: Date.now(), idea: String(idea || '').slice(0, 400), params: cleanParams(params), result: null, error: null };
    jobs.set(id, job);
    if (jobs.size > 12) jobs.delete(jobs.keys().next().value);
    runBacktest(job.params).then(res => {
      res.idea = job.idea;
      job.status = 'done'; job.result = res; job.finishedAt = Date.now();
      saveHistory({ at: Date.now(), idea: job.idea, params: job.params, verdict: res.verdict, aggN: res.agg.n || 0, netAvgR: res.agg.netAvgR, netH1: res.agg.netH1, netH2: res.agg.netH2, result: res });
      log('[LAB] job ' + id + ' done n=' + (res.agg.n || 0) + ' verdict=' + (res.verdict.pass ? 'PASS' : 'FAIL'));
    }).catch(e => { job.status = 'error'; job.error = e.message; log('[LAB] job ' + id + ' failed: ' + e.message); });
    return job;
  }
  const duelJobs = new Map();
  function startDuelJob(cfg) {
    const id = 'duel-' + Date.now().toString(36) + Math.floor(Math.random() * 1e4);
    const job = { id, status: 'running', startedAt: Date.now(), cfg: { sym: cfg && cfg.sym, tf: cfg && cfg.tf, win: cfg && cfg.win }, result: null, error: null };
    duelJobs.set(id, job);
    if (duelJobs.size > 12) duelJobs.delete(duelJobs.keys().next().value);
    runDuel(cfg || {}).then(res => {
      job.status = 'done'; job.result = res; job.finishedAt = Date.now();
      log('[LAB] duel ' + id + ' done ' + res.A.name + ' ' + res.A.stats.netR + 'R vs ' + res.B.name + ' ' + res.B.stats.netR + 'R winner=' + res.winner);
    }).catch(e => { job.status = 'error'; job.error = e.message; log('[LAB] duel ' + id + ' failed: ' + e.message); });
    return job;
  }
  const tourJobs = new Map();
  function startTournamentJob(cfg) {
    const id = 'tour-' + Date.now().toString(36) + Math.floor(Math.random() * 1e4);
    const job = { id, status: 'running', startedAt: Date.now(), cfg: { sym: cfg && cfg.sym, tf: cfg && cfg.tf, win: cfg && cfg.win, n: cfg && Array.isArray(cfg.agents) ? cfg.agents.length : 0 }, result: null, error: null };
    tourJobs.set(id, job);
    if (tourJobs.size > 8) tourJobs.delete(tourJobs.keys().next().value);
    runTournament(cfg || {}).then(res => {
      job.status = 'done'; job.result = res; job.finishedAt = Date.now();
      const champ = res.agents[res.standings[0]];
      log('[LAB] tournament ' + id + ' done champion=' + champ.name + ' netR=' + champ.stats.netR + ' (' + res.agents.length + ' agents, ' + res.sym + ' ' + res.tf + ')');
    }).catch(e => { job.status = 'error'; job.error = e.message; log('[LAB] tournament ' + id + ' failed: ' + e.message); });
    return job;
  }
  return {
    parseIdea, cleanParams, startJob, startDuelJob, startTournamentJob,
    getTournamentJob: id => tourJobs.get(id) || null,
    getDuelJob: id => duelJobs.get(id) || null,
    getJob: id => jobs.get(id) || null,
    getHistory: () => history,
    universes: { crypto: CRYPTO, fxmajors: FXMAJ, all: ALL24 },
  };
}

module.exports = { create, parseIdea, cleanParams, runBacktest };
