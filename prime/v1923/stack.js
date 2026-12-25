// Prime v1.9.23 💠 PRIME X v2 (owner: "Go more deeper"): Lone Gap only WITH the 150-day trend · held up to 60 Daily candles · max 4 Daily trades open.
//   Chosen on 2009–2019 only, checked on 2020–2026 (research: prime/research/primex/). Window 2025-03→2026-11: v1 +52.5R dd 9.3R → v2 +83.6R dd 6.7R (3.15× Plus).
// Prime v1.9.22 💠 PRIME X · EDGE STACK (owner: "create something greater than Prime, 3x better" → section inside Prime, goal "Both").
// One book of every edge that tested positive after costs (watch-only, never auto-trades):
//   💎 PRIME PLUS (Prime's own routes + Monthly + TP 0.25×stop)           2025-03→2026-11: 1002 trades · 82.9% · +26.5R
//   🧲 LONE GAP  (Daily, live code lib/gapsniper/lone.js, SL→entry at +1R) 2009→2026: 387 trades · +0.235R · newest 30% +0.298R
//   ↩ DAILY FADE (Daily, half risk — may be luck)                          2009→2026: 210 trades · +0.42R · newest 30% +0.47R
//   Same 21 months: Plus +26.5R (drop 7.6R) · STACK (Fade ½) +52.5R (drop 9.3R) = 1.98× Plus profit · main Prime −11.2R. Not 95%: win rate ≈ 80%.
// The Daily part runs on its own small scanner (30 markets × 200 Daily candles every 30 min, freed after each run) so it works even when Gap Sniper sleeps.
'use strict';
const LONE = require('./gapsniper/lone');
const SY = ['EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD','EURGBP','EURJPY','GBPJPY','AUDJPY','CADJPY','CHFJPY','NZDJPY','EURAUD','EURCAD','EURCHF','EURNZD','GBPAUD','GBPCAD','GBPCHF','GBPNZD','AUDCAD','AUDCHF','AUDNZD','NZDCAD','NZDCHF','CADCHF','XAUUSD','XAGUSD'];
const BT = {
  window: '2025-03 → 2026-11 (21 months, same data as the Plus test)',
  rows: [ { k: 'main', name: 'Prime main signals (TP 0.08)', n: 1448, win: 94.1, R: -11.2, dd: 14.1 },
          { k: 'plus', name: '💎 Prime Plus alone', n: 1002, win: 82.9, R: 26.5, dd: 7.6 },
          { k: 'lone', name: '🧲 Lone Gap v2 alone', n: 25, win: 28, R: 56.7, dd: 4.3 },
          { k: 'fade', name: '↩ Daily Fade alone (½ risk)', n: 17, win: 41.2, R: 0.4, dd: 2.6 },
          { k: 'v1', name: 'PRIME X v1 (first version)', n: 1057, win: 79.9, R: 52.5, dd: 9.3 },
          { k: 'stack', name: '💠 PRIME X v2', n: 1044, win: 80.9, R: 83.6, dd: 6.7 } ],
  long: { all: { n: 396, avg: 0.593, train: 0.594, test: 0.592, dd: 10.2, R: 234.9 }, lone: { n: 231, avg: 0.905, train: 0.872, test: 0.974 }, fade: { n: 165, avg: 0.157, train: 0.19, test: 0.094 },
    control: { lone: 0.748, bigCandle: 0.253, anyDay: 0.108 }, costs2: 224.4 },
  x: { profit: 3.15, perDrop: 3.58 },
  v2: ['🧲 Lone Gap only in the direction of the 150-day trend (older years +0.39R vs −0.23R against it)', 'held up to 60 Daily candles instead of 30 (lets the big Gold/Silver runs pay)', 'never more than 4 Daily trades open at once (less risk at the same time)'],
  failed: ['Currency strength momentum / reversal, 8 versions: no edge', 'Gold/Silver 20-day breakout: only works because gold rose — not a new edge', 'Only one Gold/Silver trade per side: worse', 'Dropping Daily Fade: same profit, bigger drops', 'Copying Prime\'s TP 0.25 onto gap setups: 84–87% wins, loses money', 'Lone Gap on 4H: +0.05R, newest 30% ≈ 0 (no edge)', 'Daily Fade on 4H: loses', 'Turtle / EMA trend-following on Daily: −0.13 to −0.15R per trade', '95% win rate + 3× profit: nothing found that passes on new data'],
};
module.exports = function makeEdge({ load, save, oandaCandles, costOf, lotsOf, emit = () => {}, log = () => {} }) {
  const ST = load('edge.json', null) || { start: Date.now(), trades: [] }; if (!ST.trades) ST.trades = []; if (!ST.skip) ST.skip = [];
  const persist = () => { ST.trades = ST.trades.slice(0, 300); ST.skip = ST.skip.slice(0, 60); save('edge.json', ST); };
  let busy = false, lastRun = 0, lastErr = null, spreads = {};
  const dpOf = s => /JPY/.test(s) ? 3 : s === 'XAUUSD' ? 2 : s === 'XAGUSD' ? 4 : 5;
  async function run() {
    if (busy) return; busy = true;
    try {
      const M = {}; let ok = 0;
      for (const s of SY) { try { const bars = await oandaCandles(s.slice(0, 3) + '_' + s.slice(3), 'D', 200, 'M'); const last = bars[bars.length - 1];
          const forming = last && Date.now() < last.t + 864e5 ? last : null; M[s] = { D: (forming ? bars.slice(0, -1) : bars).map(b => ({ t: b.t, o: b.o, h: b.h, l: b.l, c: b.c })), form: { D: forming }, spread: spreads[s] || 0 }; ok++; }
        catch (e) { M[s] = { D: [], form: { D: null } }; } await new Promise(r => setTimeout(r, process.env.EDGE_FAST ? 0 : 120)); }
      if (ok < 20) throw new Error('only ' + ok + '/30 markets loaded');
      for (const t of ST.trades)  /* v1.9.23 close finished trades first (frees slots) */ { if (t.st !== 'open') continue; const was = t.st; LONE.follow(t, M);
        if (t.st !== was && t.r != null) { t.r = +(t.r * (t.riskX || 1)).toFixed(2); emit({ id: 'edge-' + t.id + '-x', sym: t.sym, title: `${t.r > 0 ? '✅' : t.r === 0 ? '🛡' : '⚠️'} PRIME X ${t.sym} ${t.type === 'LONE' ? 'Lone Gap' : 'Daily Fade'} closed · ${t.r >= 0 ? '+' : ''}${t.r}R`, body: t.why || ('exit ' + t.exit) }); } }
      for (const g of LONE.scan(M, SY, dpOf).sort((a, b) => (a.type === 'LONE' ? 0 : 1) - (b.type === 'LONE' ? 0 : 1))) { if (ST.trades.some(t => t.id === g.id) || ST.skip.some(t => t.id === g.id)) continue;
        if (g.type === 'LONE') { const DD = M[g.sym].D, n = DD.length; if (n < 150) continue; let sm = 0; for (let k = n - 150; k < n; k++) sm += DD[k].c; sm /= 150;
          if ((DD[n - 1].c - sm) * g.d <= 0) { ST.skip.unshift({ id: g.id, why: 'against the 150-day trend', at: Date.now() }); continue; }   // v1.9.23 trend filter
          g.maxBars = 60; g.until = g.fillT + 60 * 864e5 * 7 / 5; g.v = 2; }
        if (ST.trades.filter(t => t.st === 'open').length >= 4) { ST.skip.unshift({ id: g.id, why: '4 Daily trades already open', at: Date.now() }); continue; }   // v1.9.23 cap
        const half = g.type === 'FADE', lt = lotsOf(g.sym, g.entry, g.sl, half ? 0.5 : 1);
        const t = { ...g, st: 'open', costPx: costOf(g.sym, 0), seen: Date.now(), riskX: half ? 0.5 : 1, lots: lt ? lt.lots : null, riskUSD: lt ? lt.riskUSD : null };
        ST.trades.unshift(t); log(`EDGE ${t.type} ${t.d > 0 ? 'BUY' : 'SELL'} ${t.sym} @ ${t.entry} SL ${t.sl}`);
        emit({ id: 'edge-' + t.id, sym: t.sym, title: `💠 PRIME X ${t.d > 0 ? '🟢 BUY' : '🔴 SELL'} ${t.sym} · ${t.type === 'LONE' ? '🧲 Lone Gap' + (t.strong ? ' ⭐' : '') : '↩ Daily Fade (½ risk)'}`,
          body: `Entry ${t.entry} (Daily open) · ⛔ SL ${t.sl}${t.type === 'FADE' ? ' · 🎯 TP ' + t.tp : ' · exit on a Daily close back past ' + t.edge + ' · SL to entry at +1R · max 60 Daily candles'}${t.lots ? ` · ${t.lots} lots` : ''}` }); }
      persist(); lastRun = Date.now(); lastErr = null;
    } catch (e) { lastErr = e.message; log('[edge] ' + e.message); } finally { busy = false; }
  }
  function start() { setTimeout(run, 90e3).unref?.(); setInterval(run, 30 * 60e3).unref?.(); }
  function rec(list) { const c = list.filter(t => t.st !== 'open' && t.r != null); return { n: c.length, w: c.filter(t => t.r > 0).length, be: c.filter(t => t.r === 0).length, r: +c.reduce((s, t) => s + t.r, 0).toFixed(2), open: list.filter(t => t.st === 'open').length }; }
  function payload(plusList, priceOf) {
    const plus = (plusList || []).slice(-60).reverse().map(x => ({ src: 'PLUS', id: x.id, sym: x.sym, d: x.d, t: x.t, entry: x.entry, sl: x.sl, tp: x.tp, dp: x.dp, lots: x.lots, riskUSD: x.riskUSD, st: x.status === 'OPEN' ? 'open' : x.status === 'TP' ? 'win' : x.status === 'SL' ? 'loss' : 'time', r: x.r, end: x.closed || null, fam: x.fam, until: x.ts, now: priceOf(x.sym) }));
    const daily = ST.trades.slice(0, 80).map(t => ({ src: t.type, id: t.id, sym: t.sym, d: t.d, t: t.t, fillT: t.fillT, entry: t.entry, sl: t.sl, slNow: t.slNow, tp: t.tp || null, edge: t.edge || null, t1: t.t1 || null, strong: !!t.strong, dp: dpOf(t.sym), lots: t.lots, riskUSD: t.riskUSD, riskX: t.riskX || 1, maxB: t.maxBars || null, st: t.st, r: t.r, end: t.end || null, be: !!t.be, why: t.why || '', until: t.until, now: priceOf(t.sym) || t.now || null }));
    const since = ST.start, pr = rec((plusList || []).filter(x => x.t >= since).map(x => ({ st: x.status === 'OPEN' ? 'open' : 'x', r: x.r }))), dr = rec(ST.trades);
    return { at: Date.now(), since, bt: BT, plus, daily, live: { plus: pr, daily: dr, all: { n: pr.n + dr.n, w: pr.w + dr.w, r: +(pr.r + dr.r).toFixed(2), open: pr.open + dr.open } }, scanner: { lastRun, lastErr, busy, skipped: ST.skip.length, lastSkip: ST.skip[0] || null } };
  }
  return { start, run, payload, BT, _st: ST };
};
