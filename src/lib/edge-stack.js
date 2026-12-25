// Prime v1.9.24 🧩 FORMING (owner: "how will it look and forming"): Daily Lone Gap / Fade setups building on TODAY's Daily candle (live price),
//   with each check ✅/⏳, % of the 0.5-ATR size reached, the Daily close time and the planned entry/SL/lots. Display only — NOT a signal, no alerts.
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
const SY = ['EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD','EURGBP','EURJPY','GBPJPY','AUDJPY','CADJPY','CHFJPY','NZDJPY','EURAUD','EURCAD','EURCHF','EURNZD','GBPAUD','GBPCAD','GBPCHF','GBPNZD','AUDCAD','AUDCHF','AUDNZD','NZDCAD','NZDCHF','CADCHF','XAUUSD','XAGUSD','BTCUSD'];   // v1.9.26 BTCUSD = owner-only TEST (Lone Gap only)
const TEST = s => s === 'BTCUSD';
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
module.exports = function makeEdge({ load, save, oandaCandles, costOf, lotsOf, emit = () => {}, emitOwner = () => {}, log = () => {}, onEv = () => {} }) {
  const ST = load('edge.json', null) || { start: Date.now(), trades: [] }; if (!ST.trades) ST.trades = []; if (!ST.skip) ST.skip = [];
  const RXE = t => t.st === 'time' || t.why === 'closed back in the gap' || t.st === 'void';   /* v1.9.99 rule exit (Daily close back in the gap / 60-candle time) → deleted */
  { const n0 = ST.trades.length; ST.trades = ST.trades.filter(t => t.st === 'open' || !RXE(t)); if (ST.trades.length < n0) { save('edge.json', ST); log('[edge] 🗑 deleted ' + (n0 - ST.trades.length) + ' rule-exit trades'); } }
  const persist = () => { ST.trades = ST.trades.slice(0, 300); ST.skip = ST.skip.slice(0, 60); save('edge.json', ST); };
  let busy = false, lastRun = 0, lastErr = null, spreads = {}, LAST = null, fCache = null, fAt = 0;
  const dpOf = s => /JPY/.test(s) ? 3 : s === 'XAUUSD' ? 2 : s === 'XAGUSD' ? 4 : s === 'BTCUSD' ? 1 : 5;
  async function run() {
    if (busy) return; busy = true;
    try {
      if (!String(process.env.OANDA_API_TOKEN || '').trim()) { lastErr = 'waiting for OANDA_API_TOKEN on server'; log('[edge] ' + lastErr); return; }
      const M = {}; let ok = 0, firstErr = '';
      for (const s of SY) { try { const bars = await oandaCandles(s.slice(0, 3) + '_' + s.slice(3), 'D', 200, 'M'); const last = bars[bars.length - 1];
          const forming = last && Date.now() < last.t + 864e5 ? last : null; M[s] = { D: (forming ? bars.slice(0, -1) : bars).map(b => ({ t: b.t, o: b.o, h: b.h, l: b.l, c: b.c })), form: { D: forming }, spread: spreads[s] || 0 }; ok++; }
        catch (e) { if (!firstErr) firstErr = e.message || String(e); M[s] = { D: [], form: { D: null } }; } await new Promise(r => setTimeout(r, process.env.EDGE_FAST ? 0 : 120)); }
      if (ok < 20) throw new Error('only ' + ok + '/30 markets loaded' + (firstErr ? ' — ' + firstErr : ''));
      LAST = { M, at: Date.now() }; fCache = null;   // v1.9.24 kept for FORMING (≈30×200 small bars)
      for (const t of ST.trades)  /* v1.9.23 close finished trades first (frees slots) */ { if (t.st !== 'open') continue; const was = t.st, wasBe = !!t.be; LONE.follow(t, M);
        if (!t.test) { try { if (t.st === 'open' && t.be && !wasBe) onEv('be', t); if (t.st !== was) onEv('close', t); } catch (er) { log('[edge] onEv ' + er.message); } }   /* v1.9.42 cTrader copies follow the book */
        if (t.st !== was && t.r != null && RXE(t)) { t.del = true; (t.test ? emitOwner : emit)({ id: 'edge-' + t.id + '-x', sym: t.sym, title: `🗑 ${t.test ? '🧪 TEST ' : ''}PRIME X ${t.sym} ${t.type === 'LONE' ? 'Lone Gap' : 'Daily Fade'} signal removed`, body: `Closed by its exit rule (${t.why || (t.st === 'time' ? '60-candle time limit' : 'rule')}) at ${t.exit} · close it now if you are in · deleted from the board, not counted` }); continue; }
        if (t.st !== was && t.r != null) { t.r = +(t.r * (t.riskX || 1)).toFixed(2); (t.test ? emitOwner : emit)({ id: 'edge-' + t.id + '-x', sym: t.sym, title: `${t.r > 0 ? '✅' : t.r === 0 ? '🛡' : '⚠️'} ${t.test ? '🧪 TEST ' : ''}PRIME X ${t.sym} ${t.type === 'LONE' ? 'Lone Gap' : 'Daily Fade'} closed · ${t.r >= 0 ? '+' : ''}${t.r}R`, body: t.why || ('exit ' + t.exit) }); } }
      for (const g of LONE.scan(M, SY, dpOf).sort((a, b) => (a.type === 'LONE' ? 0 : 1) - (b.type === 'LONE' ? 0 : 1))) { if (ST.trades.some(t => t.id === g.id) || ST.skip.some(t => t.id === g.id)) continue;
        if (TEST(g.sym)) { if (g.type !== 'LONE') continue; g.test = true; if (ST.trades.some(t => t.test && t.st === 'open')) { ST.skip.unshift({ id: g.id, why: 'BTC test trade already open', at: Date.now() }); continue; } }   // v1.9.26 BTC: Lone Gap only (Fade failed on crypto), 1 at a time
        if (g.type === 'LONE') { const DD = M[g.sym].D, n = DD.length; if (n < 150) continue; let sm = 0; for (let k = n - 150; k < n; k++) sm += DD[k].c; sm /= 150;
          if ((DD[n - 1].c - sm) * g.d <= 0) { ST.skip.unshift({ id: g.id, why: 'against the 150-day trend', at: Date.now() }); continue; }   // v1.9.23 trend filter
          g.maxBars = 60; g.until = g.fillT + 60 * 864e5 * 7 / 5; g.v = 2; }
        if (!g.test && ST.trades.filter(t => t.st === 'open' && !t.test).length >= 4) { ST.skip.unshift({ id: g.id, why: '4 Daily trades already open', at: Date.now() }); continue; }   // v1.9.23 cap
        const half = g.type === 'FADE', lt = lotsOf(g.sym, g.entry, g.sl, half ? 0.5 : 1);
        const t = { ...g, st: 'open', costPx: costOf(g.sym, 0) || (g.test ? g.entry * 0.00065 : 0), seen: Date.now(), riskX: half ? 0.5 : 1, lots: lt ? lt.lots : null, riskUSD: lt ? lt.riskUSD : null };
        ST.trades.unshift(t); log(`EDGE ${t.type} ${t.d > 0 ? 'BUY' : 'SELL'} ${t.sym} @ ${t.entry} SL ${t.sl}`);
        if (!t.test) { try { onEv('open', t); } catch (er) { log('[edge] onEv ' + er.message); } }
        (t.test ? emitOwner : emit)({ id: 'edge-' + t.id, sym: t.sym, title: `${t.test ? '🧪 TEST · ' : ''}💠 PRIME X ${t.d > 0 ? '🟢 BUY' : '🔴 SELL'} ${t.sym} · ${t.type === 'LONE' ? '🧲 Lone Gap' + (t.strong ? ' ⭐' : '') : '↩ Daily Fade (½ risk)'}`,
          body: `Entry ${t.entry} (Daily open) · ⛔ SL ${t.sl}${t.type === 'FADE' ? ' · 🎯 TP ' + t.tp : ' · exit on a Daily close back past ' + t.edge + ' · SL to entry at +1R · max 60 Daily candles'}${t.lots ? ` · ${t.lots} lots` : ''}` }); }
      ST.trades = ST.trades.filter(t => !t.del); persist(); lastRun = Date.now(); lastErr = null;
    } catch (e) { lastErr = e.message; log('[edge] ' + e.message); } finally { busy = false; }
  }
  function atrA(b) { const o = new Array(b.length).fill(NaN); let a = null; for (let i = 1; i < b.length; i++) { const tr = Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c)); a = a == null ? tr : (a * 13 + tr) / 14; o[i] = a; } return o; }
  // v1.9.24 🧩 FORMING: "if today's Daily candle closed at the price now, would a setup fire?" — same rules as the scan, on the live candle
  function forming(priceOf, now = Date.now()) {
    if (!LAST) return []; if (fCache && now - fAt < 60e3) return fCache;
    const W = {}, acc = {};
    for (const s of SY) { const m = LAST.M[s]; if (!m || !m.D || m.D.length < 151 || !m.form.D) continue; const fb = m.form.D; if (now > fb.t + 864e5 + 3600e3) continue;
      const px = (priceOf && priceOf(s)) || fb.c, cur = { t: fb.t, o: fb.o, h: Math.max(fb.h, px), l: Math.min(fb.l, px), c: px }, b = [...m.D.slice(-160), cur], a = atrA(b), j = b.length - 1;
      W[s] = { b, a, j, cur }; if (/XA|BTC/.test(s)) continue; const v = (cur.c - cur.o) / a[j], bc = s.slice(0, 3), qc = s.slice(3); (acc[bc] = acc[bc] || [0, 0]); acc[bc][0] += v; acc[bc][1]++; (acc[qc] = acc[qc] || [0, 0]); acc[qc][0] -= v; acc[qc][1]++; }
    const S = {}; for (const [c, [x, n]] of Object.entries(acc)) if (n >= 4) S[c] = x / n;
    const openN = ST.trades.filter(t => t.st === 'open' && !t.test).length, out = [];
    for (const s in W) { const { b, a, j, cur } = W[s], A = a[j], c1 = b[j - 1], dp = dpOf(s), r = v => +v.toFixed(dp);
      const xu = (cur.c - c1.h) / A, xd = (c1.l - cur.c) / A, x = Math.max(xu, xd), d = xu >= xd ? 1 : -1; if (x < 0.25) continue;
      const pct = Math.min(100, Math.round(x / 0.5 * 100)), closeAt = cur.t + 864e5, sizeLbl = `Daily candle closes ≥ 0.5 ATR ${d > 0 ? 'above' : 'below'} ${r(d > 0 ? c1.h : c1.l)} (now ${x.toFixed(2)} ATR)`;
      if (ST.trades.some(t => t.sym === s && t.st === 'open')) continue;
      const sB = /XA|BTC/.test(s) ? 0 : S[s.slice(0, 3)], sQ = S[s.slice(3)];
      let sm = 0; for (let k = j - 149; k <= j; k++) sm += b[k].c; sm /= 150; const trendOk = (cur.c - sm) * d > 0;
      if (sB != null && sQ != null && (sB - sQ) * d < 0 && trendOk) { const en = cur.c, sl = en - d * 1.5 * A, lt = lotsOf(s, en, sl, 1);
        out.push({ type: 'LONE', test: TEST(s), sym: s, d, dp, pct, ready: x >= 0.5, x: +x.toFixed(2), strong: x >= 1, now: r(cur.c), entry: r(en), sl: r(sl), t1: r(en + d * 3 * A), edge: r(d > 0 ? c1.h : c1.l), closeAt, lots: lt ? lt.lots : null, riskUSD: lt ? lt.riskUSD : null, full: openN >= 4,
          checks: [[sizeLbl, x >= 0.5], [/XA|BTC/.test(s) ? `${s.slice(0, 3)} ${d > 0 ? 'rising' : 'falling'} while the US dollar is also ${d > 0 ? 'strong' : 'weak'} (its own move)` : `${s} moving against both currencies' strength in the rest of the market (its own move)`, true], ['with the 150-day trend', true]] }); }
      const rg = cur.h - cur.l || 1e-12, loc = d > 0 ? (cur.c - cur.l) / rg : (cur.h - cur.c) / rg; let av = 0, n = 0; for (let k = j - 99; k <= j; k++) if (a[k] > 0) { av += a[k]; n++; } const vol = n ? A / (av / n) : 0;
      let run = 0; for (let k = j - 9; k <= j; k++) run += (b[k].c - b[k].o) * d; run /= A;
      if (!TEST(s) && vol > 1.3 && run > 3) { const f = -d, en = cur.c, sl = en - f * A, tp = en + f * 2 * A, lt = lotsOf(s, en, sl, 0.5);
        out.push({ type: 'FADE', sym: s, d: f, dp, pct, ready: x >= 0.5 && loc < 0.8, x: +x.toFixed(2), now: r(cur.c), entry: r(en), sl: r(sl), tp: r(tp), closeAt, lots: lt ? lt.lots : null, riskUSD: lt ? lt.riskUSD : null, full: openN >= 4,
          checks: [[sizeLbl, x >= 0.5], [`run of ${run.toFixed(1)} ATR in 10 days (needs > 3)`, true], [`big volatility ×${vol.toFixed(2)} (needs > 1.3)`, true], [`candle closes OFF its ${d > 0 ? 'high' : 'low'} (now ${Math.round(loc * 100)}% of the range, needs < 80%)`, loc < 0.8]] }); } }
    const keep = out.filter(f => !(f.type === 'FADE' && !f.ready && out.some(g => g.type === 'LONE' && g.sym === f.sym)));   // no confusing opposite card
    keep.sort((p, q) => (q.ready - p.ready) || (q.pct - p.pct)); fCache = keep.slice(0, 10); fAt = now; return fCache;
  }
  function start() { setTimeout(run, 90e3).unref?.(); setInterval(run, 30 * 60e3).unref?.(); }
  function rec(list) { const c = list.filter(t => t.st !== 'open' && t.r != null); return { n: c.length, w: c.filter(t => t.r > 0).length, be: c.filter(t => t.r === 0).length, r: +c.reduce((s, t) => s + t.r, 0).toFixed(2), open: list.filter(t => t.st === 'open').length,
    cost: +c.reduce((s, t) => s + (t.c != null ? +t.c || 0 : t.costPx > 0 && t.entry != null && t.sl != null && t.entry !== t.sl ? t.costPx / Math.abs(t.entry - t.sl) : 0), 0).toFixed(2) }; }   /* v1.9.64 costs paid (R) */
  function payload(plusList, priceOf, plusForming, own) {
    const TR = own ? ST.trades : ST.trades.filter(t => !t.test);   // v1.9.26
    const plus = (plusList || []).slice(-60).reverse().map(x => ({ src: 'PLUS', id: x.id, sym: x.sym, d: x.d, t: x.t, entry: x.entry, sl: x.sl, tp: x.tp, dp: x.dp, lots: x.lots, riskUSD: x.riskUSD, st: x.status === 'OPEN' ? 'open' : x.status === 'TP' ? 'win' : x.status === 'SL' ? 'loss' : 'time', r: x.r, end: x.closed || null, exitPx: x.exitPx != null ? x.exitPx : null, fam: x.fam, until: x.ts, now: priceOf(x.sym), cap: x.cap ? { cur: x.cap.cur, dir: x.cap.dir, by: x.cap.by } : null }));
    const daily = TR.slice(0, 80).map(t => ({ src: t.type, test: !!t.test, id: t.id, sym: t.sym, d: t.d, t: t.t, fillT: t.fillT, entry: t.entry, sl: t.sl, slNow: t.slNow, tp: t.tp || null, edge: t.edge || null, t1: t.t1 || null, strong: !!t.strong, dp: dpOf(t.sym), lots: t.lots, riskUSD: t.riskUSD, riskX: t.riskX || 1, maxB: t.maxBars || null, st: t.st, r: t.r, end: t.end || null, exitPx: t.exitPx != null ? t.exitPx : t.exit != null ? t.exit : null, be: !!t.be, why: t.why || '', until: t.until, now: priceOf(t.sym) || t.now || null }));
    const since = ST.start, pr = rec((plusList || []).filter(x => x.t >= since && !x.cap).map(x => ({ st: x.status === 'OPEN' ? 'open' : 'x', r: x.r, c: x.costR || 0 }))), dr = rec(ST.trades.filter(t => !t.test)), btc = own ? rec(ST.trades.filter(t => t.test)) : null;
    return { at: Date.now(), since, bt: BT, plus, daily, btc, forming: { daily: (() => { try { const f = forming(priceOf); return own ? f : f.filter(x => !x.test); } catch (e) { return []; } })(), plus: (plusForming || []).slice(0, 8).map(f => ({ sym: f.sym, formedAt: f.formedAt || null, fam: f.fam, kind: f.kind, d: f.d, entry: f.entry, sl: f.sl, tp: f.tp, lots: f.lots, riskUSD: f.riskUSD, dp: f.dp, pct: f.pct, monthOk: f.monthOk, miss: (f.miss || []).slice(0, 4), now: f.price != null ? f.price : priceOf(f.sym), q: f.pqo ? f.pqo.q : null })) }, live: { plus: pr, daily: dr, all: { n: pr.n + dr.n, w: pr.w + dr.w, r: +(pr.r + dr.r).toFixed(2), open: pr.open + dr.open, cost: +((pr.cost || 0) + (dr.cost || 0)).toFixed(2) } }, scanner: { lastRun, lastErr, busy, skipped: ST.skip.length, lastSkip: ST.skip[0] || null } };
  }
  return { start, run, payload, forming, BT, _st: ST };
};
