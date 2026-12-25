// v2.0.5 🌊 ORDER FLOW desk (owner Nov 25: LiquidityX picture "Pull up every super advanced ... everything" → Build + test, all markets).
// Layers: Volume · Footprint (volume profile POC/VAH/VAL) · Liquidity pools · Big trades · Delta / CVD · VWAP bands — every market.
// Crypto (BTC ETH SOL XRP BNB): REAL taker buy/sell delta from Binance. FX / metals / oil: OANDA tick volume, delta ESTIMATED from bar shape.
// Signals: ONLY the part that proved an edge in the 2-year test (research/of/OF_TEST.md): 🌊 CRYPTO INITIATIVE —
//   1H bar closes through yesterday's high/low on ≥2x normal volume, bar delta ≥20% of volume with it, day CVD on the same side
//   → limit at the broken level (4h to fill) · stop 1.5x 1H ATR · target 2R · time stop 48h.
//   Test (5 coins, costs x2): Y1 66 trades 52% +27.8R · Y2 63 trades 41% +6.2R. Every textbook FX/metal order-flow setup LOST after costs → view only.
'use strict';
const fs = require('fs'), path = require('path'), OF = require('./oflib');
const M5 = 300e3, H1 = 3600e3, D1 = 864e5;
const CRY = { BTCUSD: 'BTCUSDT', ETHUSD: 'ETHUSDT', SOLUSD: 'SOLUSDT', XRPUSD: 'XRPUSDT', BNBUSD: 'BNBUSDT' };
const FX = ['EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD','EURGBP','EURJPY','GBPJPY','AUDJPY','CADJPY','CHFJPY','NZDJPY','EURAUD','EURCAD','EURCHF','EURNZD','GBPAUD','GBPCAD','GBPCHF','GBPNZD','AUDCAD','AUDCHF','AUDNZD','NZDCAD','NZDCHF','CADCHF','XAUUSD','XAGUSD','USOIL','UKOIL'];
const INST = s => ({ USOIL: 'WTICO_USD', UKOIL: 'BCO_USD' }[s] || s.slice(0, 3) + '_' + s.slice(3));
const RULE = { minRv: 2, minDr: 0.2, stopA: 1.5, k: 2, fillH: 4, tsH: 48 };

module.exports = function create({ dataDir, feeds, onSignal = () => {}, log = () => {} }) {
  const FILE = path.join(dataDir, 'orderflow.json'); let S = { sig: [], fired: {} };
  try { S = { ...S, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch {}
  let saveT = null; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { fs.writeFileSync(FILE, JSON.stringify(S)); } catch (e) { log('[OF] save ' + e.message); } }, 500); };
  const BARS = {}, VIEW = {}; let lastRun = 0, busy = false, errs = {};
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function getCrypto(s) { const out = []; let start = Date.now() - 22 * D1;   // 22 days: 'normal volume' = same hour, last 20 days (as tested)
    for (let k = 0; k < 8; k++) { const r = await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=${CRY[s]}&interval=5m&limit=1000&startTime=${start}`); if (!r.ok) throw new Error('binance ' + r.status);
      const j = await r.json(); for (const x of j) if (x[6] < Date.now()) out.push([x[0], +x[1], +x[2], +x[3], +x[4], +x[5], +x[9]]); if (j.length < 1000) break; start = j[j.length - 1][0] + 1; } return out; }
  async function getOanda(s) { const b = await feeds.oandaCandles(INST(s), 'M5', 2016, 'M'); const L = Array.isArray(b) ? b : (b && b.bars) || [];
    return L.filter(x => x.t + M5 <= Date.now()).map(x => [x.t, x.o, x.h, x.l, x.c, x.v || 0, null]); }
  function viewOf(s, m5) {   // the iceberg, below the waterline
    const crypto = !!CRY[s], R = OF.build(m5, crypto, 15 * 60e3); if (R.length < 50) return null;
    const r = R[R.length - 1], P = r.prev || {}, day = R.filter(x => x.ds === r.ds);
    const today = m5.filter(b => b[0] >= r.ds), dev = OF.profile(today, 32);
    const wk0 = OF.weekStart(r.t - 1, crypto), pw = m5.filter(b => b[0] >= wk0 - 7 * D1 && b[0] < wk0);
    const pools = []; const add = (n, px) => { if (px > 0 && Number.isFinite(px)) pools.push({ n, px, side: px > r.c ? 'above' : 'below', dA: r.atr ? +((px - r.c) / r.atr).toFixed(1) : null }); };
    add('Yesterday high', P.hi); add('Yesterday low', P.lo); if (r.asH > -Infinity && r.hr >= 8) { add('Asia high', r.asH); add('Asia low', r.asL); }
    if (pw.length > 100) { add('Last week high', Math.max(...pw.map(b => b[2]))); add('Last week low', Math.min(...pw.map(b => b[3]))); }
    const big = R.slice(-96).filter(x => x.rv >= 3).slice(-8).reverse().map(x => ({ t: x.t, rv: +x.rv.toFixed(1), side: x.dl >= 0 ? 'BUY' : 'SELL', px: x.c, dr: x.v ? +(x.dl / x.v).toFixed(2) : 0 }));
    const last = R.slice(-24).map(x => ({ t: x.t, dl: x.v ? +(x.dl / (r.avgV || x.v)).toFixed(2) : 0, rv: x.rv != null ? +x.rv.toFixed(2) : null, up: x.c >= x.o }));
    const cvdS = day.map(x => +(x.sVol ? x.cvd / x.sVol : 0).toFixed(3));
    let sc = 0; const why = [];
    if (r.c > r.vwap) { sc++; why.push('price above VWAP'); } else { sc--; why.push('price below VWAP'); }
    if (r.cvd > 0) { sc++; why.push('day delta positive (buyers hitting the offer)'); } else { sc--; why.push('day delta negative (sellers hitting the bid)'); }
    if (P.poc) { if (r.c > P.vah) { sc++; why.push('accepted above yesterday\'s value'); } else if (r.c < P.val) { sc--; why.push('accepted below yesterday\'s value'); } else why.push('inside yesterday\'s value (balance)'); }
    const lastDl = R.slice(-4).reduce((a, x) => a + x.dl, 0); if (lastDl > 0) { sc += 0.5; why.push('last hour delta +'); } else { sc -= 0.5; why.push('last hour delta −'); }
    const read = sc >= 2 ? '🟢 BUYERS IN CONTROL' : sc <= -2 ? '🔴 SELLERS IN CONTROL' : '⚪ BALANCED / TWO-SIDED';
    return { sym: s, real: crypto, px: r.c, t: r.t, vwap: r.vwap, sd: r.sd, b1: [r.vwap - r.sd, r.vwap + r.sd], b2: [r.vwap - 2 * r.sd, r.vwap + 2 * r.sd], cvd: r.sVol ? +(r.cvd / r.sVol).toFixed(3) : 0, cvdS,
      rv: r.rv != null ? +r.rv.toFixed(2) : null, atr: r.atr, prev: P.poc ? { poc: P.poc, vah: P.vah, val: P.val, hi: P.hi, lo: P.lo } : null, dev: dev ? { poc: dev.poc, vah: dev.vah, val: dev.val } : null,
      pools: pools.sort((a, b) => Math.abs(a.px - r.c) - Math.abs(b.px - r.c)), big, last, sc, read, why };
  }
  function checkSignal(s, m5, now) {   // 🌊 CRYPTO INITIATIVE on closed 1H bars
    const R = OF.build(m5, true, H1); if (R.length < 30) return; const k = R.length - 1, r = R[k], p = R[k - 1];
    if (!r.prev || !r.atr || r.rv == null || now - r.t > 2 * H1) return;
    for (const d of [-1, 1]) { const L = d === 1 ? r.prev.hi : r.prev.lo, key = `${s}${d}${r.ds}`; if (S.fired[key]) continue;
      if (!(d === 1 ? r.c > L && p.c <= L : r.c < L && p.c >= L)) continue; S.fired[key] = r.t; save();
      if (!(r.rv >= RULE.minRv && r.dl * d > RULE.minDr * r.v && r.cvd * d > 0)) { log(`[OF] ${s} broke ${d > 0 ? 'high' : 'low'} without real participation (vol ${r.rv.toFixed(1)}x, delta ${(100 * r.dl / r.v).toFixed(0)}%) → no trade`); continue; }
      if (S.sig.some(x => x.sym === s && (x.st === 'pending' || x.st === 'open'))) continue;
      const risk = RULE.stopA * r.atr, x = { id: 'OF' + s + r.t.toString(36), sym: s, d, side: d === 1 ? 'BUY' : 'SELL', st: 'pending', at: now, bar: r.t, entry: L, sl: L - d * risk, tp: L + d * RULE.k * risk, risk,
        exp: r.t + RULE.fillH * H1, rv: +r.rv.toFixed(1), dr: +(r.dl / r.v).toFixed(2), why: `1H closed through yesterday's ${d === 1 ? 'high' : 'low'} on ${r.rv.toFixed(1)}x volume · real delta ${(100 * r.dl / r.v * d).toFixed(0)}% with it · day CVD ${d === 1 ? 'positive' : 'negative'}` };
      S.sig.push(x); if (S.sig.length > 300) S.sig = S.sig.slice(-300); save(); log(`[OF] 🌊 ${s} ${x.side} LIMIT ${L} · SL ${x.sl} · TP ${x.tp}`); try { onSignal('new', x); } catch (e) { } }
  }
  function track(s, m5, now) {
    for (const x of S.sig.filter(z => z.sym === s && (z.st === 'pending' || z.st === 'open'))) {
      for (const b of m5) { if (b[0] < x.bar) continue;
        if (x.st === 'pending') { if (b[0] >= x.exp) { x.st = 'expired'; x.end = b[0]; save(); try { onSignal('expired', x); } catch (e) { } break; }
          if (x.d === 1 ? b[3] <= x.entry : b[2] >= x.entry) { x.st = 'open'; x.fill = b[0]; x.ts = b[0] + RULE.tsH * H1; save(); try { onSignal('fill', x); } catch (e) { }
            if (x.d === 1 ? b[3] <= x.sl : b[2] >= x.sl) { done(x, x.sl, 'SL', b[0]); break; } continue; } continue; }
        if (b[0] <= x.fill) continue;
        if (x.d === 1 ? b[3] <= x.sl : b[2] >= x.sl) { done(x, x.sl, 'SL', b[0]); break; }
        if (x.d === 1 ? b[2] >= x.tp : b[3] <= x.tp) { done(x, x.tp, 'TP', b[0]); break; }
        if (b[0] >= x.ts) { done(x, b[4], 'time stop', b[0]); break; } }
    }
  }
  function done(x, px, why, t) { const cost = (CRY[x.sym] && { BTCUSD: .0005, ETHUSD: .0006 }[x.sym] || .0009) * x.entry; x.st = 'closed'; x.exit = px; x.why = why; x.end = t; x.R = +(((px - x.entry) * x.d - cost) / x.risk).toFixed(3); save(); try { onSignal('close', x); } catch (e) { } }
  async function run() { if (busy) return; busy = true; const now = Date.now();
    try { for (const s of [...Object.keys(CRY), ...FX]) { try { const m5 = CRY[s] ? await getCrypto(s) : await getOanda(s); if (m5.length < 600) throw new Error('only ' + m5.length + ' bars');
          BARS[s] = m5; VIEW[s] = viewOf(s, m5); delete errs[s]; if (CRY[s]) { track(s, m5, now); checkSignal(s, m5, now); track(s, m5, now); } } catch (e) { errs[s] = String(e.message).slice(0, 80); } await sleep(CRY[s] ? 150 : 250); }
      for (const k of Object.keys(S.fired)) if (now - S.fired[k] > 3 * D1) delete S.fired[k]; lastRun = now; } finally { busy = false; } }
  function summary() { const c = S.sig.filter(x => x.st === 'closed'), w = c.filter(x => x.R > 0), tot = c.reduce((a, x) => a + x.R, 0);
    return { n: c.length, wins: w.length, win: c.length ? +(100 * w.length / c.length).toFixed(1) : null, total: +tot.toFixed(2) }; }
  function payload(sym) { const list = Object.values(VIEW).filter(Boolean);
    return { at: lastRun, rule: RULE, test: { y1: '66 trades · 52% · +27.8R', y2: '63 trades · 41% · +6.2R', note: 'costs x2 · 5 coins · 2y Binance 5m data' },
      markets: list.map(v => ({ sym: v.sym, real: v.real, px: v.px, read: v.read, sc: v.sc, cvd: v.cvd, rv: v.rv })), view: sym && VIEW[sym] ? VIEW[sym] : null, errs: Object.keys(errs).length,
      sig: S.sig.slice().sort((a, b) => b.at - a.at).slice(0, 40), rec: summary() }; }
  let timer = null; function start() { setTimeout(run, 20e3); timer = setInterval(run, 5 * 60e3); }
  return { start, run, payload, _S: () => S, _viewOf: viewOf, _check: checkSignal, _track: track };
};
