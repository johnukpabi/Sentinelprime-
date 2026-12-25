// v1.9.28 🔑 KEY LEVEL AGENTS (owner Nov 14: "run intensive comprehensive advance everything on the 5 levels …
//   create agents in charge of it … I need an act on it").
// Five agents, one per level, + 🧠 the Chief. Research: prime/research/levels/RESULTS.md (19,206 rule versions, 2009-2026).
//   🧱 OB · 🕯 RB · 🕳 FVG agents → NO EDGE after the deep test → they watch and report only (never signal).
//   🔺 OHP · 🔻 OLP agents → run the ONE rule that survived: Daily liquidity sweep + shift (+0.43R/trade on unseen 2019-26),
//      BUT it lost on 22 unseen markets (fragile).
// v1.9.29 owner Nov 14: "It goes live and give signal and forming and put it close to pro" → LIVE: signals + forming + alerts to the owner
//      and members the owner grants 🤖 Agents (feat 'agents', not in Unlock all). NEVER auto-trades. Live record shown, losses never hidden.
// Rule (OLP → BUY · OHP mirror → SELL), Daily, 28 FX + XAU + XAG, closed candles only:
//   1 a Daily wick takes the old 20-day low and the candle closes back above it (the sweep)
//   2 within the next 5 days a Daily candle CLOSES above that sweep candle's high (first shift only)
//   3 at that close: 100-day EMA rising over 20 days · price in the lower half of the 50-day range · 14-day ATR < 0.9 × 100-day ATR
//   4 entry = next Daily open · stop 0.1 ATR beyond the sweep wick · TP 3R · out after 100 Daily candles
'use strict';
const SY = ['EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD','EURGBP','EURJPY','GBPJPY','AUDJPY','CADJPY','CHFJPY','NZDJPY','EURAUD','EURCAD','EURCHF','EURNZD','GBPAUD','GBPCAD','GBPCHF','GBPNZD','AUDCAD','AUDCHF','AUDNZD','NZDCAD','NZDCHF','CADCHF','XAUUSD','XAGUSD'];
const DAY = 864e5, R_TP = 3, MAXB = 100;
function emaA(b, n) { const o = new Array(b.length), k = 2 / (n + 1); let e = b[0].c; for (let i = 0; i < b.length; i++) { e = b[i].c * k + e * (1 - k); o[i] = e; } return o; }
function atrA(b, n) { const o = new Array(b.length).fill(NaN); let a = null; for (let i = 1; i < b.length; i++) { const tr = Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c)); a = a == null ? tr : (a * (n - 1) + tr) / n; o[i] = a; } return o; }

// Look at the LAST closed candle (index k = b.length-1). Returns { sig: [...fired], watch: [...sweeps waiting for a shift] }
function liqScan(b) {
  const n = b.length, k = n - 1, out = { sig: [], watch: [] }; if (n < 230) return out;
  const A = atrA(b, 14), A100 = atrA(b, 100), E100 = emaA(b, 100), a = A[k], c = b[k].c;
  let lo50 = Infinity, hi50 = -Infinity; for (let q = k - 50; q < k; q++) { lo50 = Math.min(lo50, b[q].l); hi50 = Math.max(hi50, b[q].h); }
  const trend = Math.sign(E100[k] - E100[k - 20]), loc = (c - lo50) / ((hi50 - lo50) || 1), vr = A[k] / A100[k];
  const checks = d => [[`100-day trend ${d > 0 ? 'rising' : 'falling'}`, trend === d], [`price in the ${d > 0 ? 'lower (discount)' : 'upper (premium)'} half of the 50-day range`, d > 0 ? loc < 0.5 : loc > 0.5], ['volatility calm (ATR14 < 0.9 × ATR100)', vr < 0.9]];
  const seen = new Set();
  for (let q = k - 5; q <= k; q++) {
    let l20 = Infinity, h20 = -Infinity; for (let z = q - 20; z < q; z++) { l20 = Math.min(l20, b[z].l); h20 = Math.max(h20, b[z].h); }
    const bq = b[q]; let shifted = false; for (let z = q + 1; z < k; z++) if (b[z].c < bq.l || b[z].c > bq.h) shifted = true; if (shifted) continue;
    for (const d of [1, -1]) {
      const swept = d > 0 ? bq.l < l20 && bq.c > l20 : bq.h > h20 && bq.c < h20; if (!swept) continue;
      const kind = d > 0 ? 'OLP' : 'OHP', sl = d > 0 ? bq.l - 0.1 * a : bq.h + 0.1 * a, trig = d > 0 ? bq.h : bq.l, ck = checks(d);
      if (q < k && (d > 0 ? c > bq.h : c < bq.l)) {   // shift on THIS close → signal if every filter passes
        if ((sl - c) * -d / a >= 3 || seen.has(d)) continue; seen.add(d);
        if (ck.every(x => x[1])) out.sig.push({ kind, d, sweepT: bq.t, sweepPx: d > 0 ? bq.l : bq.h, oldLvl: d > 0 ? l20 : h20, closeT: b[k].t, ref: c, sl, atr: a, checks: ck });
        else out.watch.push({ kind, d, sweepT: bq.t, sweepPx: d > 0 ? bq.l : bq.h, oldLvl: d > 0 ? l20 : h20, trig, sl, checks: ck, state: 'shifted · filters failed', exp: null });
      } else if (q > k - 5 || q === k) out.watch.push({ kind, d, sweepT: bq.t, sweepPx: d > 0 ? bq.l : bq.h, oldLvl: d > 0 ? l20 : h20, trig, sl, checks: ck, state: 'waiting for the shift', exp: bq.t + 6 * DAY });
    }
  }
  return out;
}

module.exports = function makeKeyAgents({ load, save, oandaCandles, costOf, lotsOf, detect, emit = () => {}, emitOwner = () => {}, log = () => {}, priceOf = () => null }) {
  const ST = load('keyagents.json', null) || { start: Date.now(), trades: [], skip: [] }; if (!ST.trades) ST.trades = []; if (!ST.skip) ST.skip = [];
  const persist = () => { ST.trades = ST.trades.slice(0, 300); ST.skip = ST.skip.slice(0, 60); save('keyagents.json', ST); };
  let busy = false, lastRun = 0, lastErr = null, WATCH = [], LEV = { at: 0, rows: {} };
  const dpOf = s => /JPY/.test(s) ? 3 : s === 'XAUUSD' ? 2 : s === 'XAGUSD' ? 4 : 5;
  const fx = (v, s) => v == null ? '—' : (+v).toFixed(dpOf(s));
  function follow(t, bars) {   // settle on CLOSED Daily candles (research rules), then the live price
    if (t.st !== 'open') return;
    const fi = bars.findIndex(x => x.t > t.closeT); if (fi < 0) return;   // next Daily candle not started yet → still pending
    if (!t.filled) { t.entry = bars[fi].o; t.filled = true; t.fillT = bars[fi].t; const risk = (t.entry - t.sl) * t.d; if (!(risk > 0)) { t.st = 'void'; t.r = 0; t.why = 'opened beyond the stop (gap)'; return; } t.tp = t.entry + t.d * R_TP * risk; const lt = lotsOf(t.sym, t.entry, t.sl, 1); if (lt) { t.lots = lt.lots; t.riskUSD = lt.riskUSD; } }
    const risk = (t.entry - t.sl) * t.d, cost = (t.costPx || 0) / risk;
    for (let j = fi; j < bars.length; j++) { const x = bars[j], closed = x.t + DAY <= Date.now();
      if (t.d > 0 ? x.l <= t.sl : x.h >= t.sl) { t.st = 'loss'; t.r = +(-1 - cost).toFixed(2); t.end = Math.max(x.t, Date.now() - (closed ? 0 : 0)); return; }
      if (j > fi && (t.d > 0 ? x.h >= t.tp : x.l <= t.tp)) { t.st = 'win'; t.r = +(R_TP - cost).toFixed(2); t.end = x.t; return; }
      if (closed && j - fi + 1 >= MAXB) { t.st = 'time'; t.r = +((x.c - t.entry) * t.d / risk - cost).toFixed(2); t.end = x.t + DAY; return; } }
    const px = priceOf(t.sym); if (px != null && bars.length - 1 > fi) { if (t.d > 0 ? px <= t.sl : px >= t.sl) { t.st = 'loss'; t.r = +(-1 - cost).toFixed(2); t.end = Date.now(); } else if (t.d > 0 ? px >= t.tp : px <= t.tp) { t.st = 'win'; t.r = +(R_TP - cost).toFixed(2); t.end = Date.now(); } }
  }
  async function run() {
    if (busy) return; busy = true;
    try {
      if (!String(process.env.OANDA_API_TOKEN || '').trim()) { lastErr = 'waiting for OANDA_API_TOKEN on server'; log('KEYAGENTS ' + lastErr); return; }
      const W = [], lev = {}; let ok = 0, firstErr = '';
      for (const s of SY) {
        let bars; try { bars = (await oandaCandles(s.slice(0, 3) + '_' + s.slice(3), 'D', 400, 'M')).map(b => ({ t: b.t, o: b.o, h: b.h, l: b.l, c: b.c })); ok++; } catch (e) { if (!firstErr) firstErr = e.message || String(e); continue; }
        await new Promise(r => setTimeout(r, process.env.EDGE_FAST ? 0 : 120));
        const closed = bars.filter(b => b.t + DAY <= Date.now());
        const closedMsg = t => { log(`KEYAGENTS ${t.sym} ${t.kind} ${t.st} ${t.r}R`); emit({ id: 'ka-' + t.id + '-x', sym: t.sym, title: `${t.r > 0 ? '✅' : t.st === 'void' ? '⚪' : '⚠️'} 🤖 KEY AGENT ${t.kind} · ${t.sym} ${t.d > 0 ? 'BUY' : 'SELL'} closed ${t.r >= 0 ? '+' : ''}${t.r}R`, body: t.st === 'win' ? 'Target 3R reached.' : t.st === 'loss' ? 'Stopped out. Losses are counted, never hidden.' : t.st === 'time' ? '100 Daily candles passed: closed at the Daily close.' : (t.why || '') }); };
        for (const t of ST.trades) if (t.sym === s && t.st === 'open') { follow(t, bars); if (t.st !== 'open') closedMsg(t); }
        const sc = liqScan(closed);
        for (const g of sc.sig) { const id = s + '|' + g.kind + '|' + g.closeT; if (ST.trades.some(t => t.id === id)) continue;
          if (ST.trades.some(t => t.sym === s && t.st === 'open')) { if (!ST.skip.some(x => x.id === id)) ST.skip.unshift({ id, why: 'a trade on ' + s + ' is already open', at: Date.now() }); continue; }
          if (Date.now() - (g.closeT + DAY) > 2 * DAY) continue;   // never fire an old setup after a restart
          const t = { id, sym: s, dp: dpOf(s), kind: g.kind, d: g.d, t: Date.now(), closeT: g.closeT, ref: g.ref, sl: g.sl, sweepPx: g.sweepPx, oldLvl: g.oldLvl, st: 'open', filled: false, live: true, costPx: costOf(s) || 0, checks: g.checks };
          const lt = lotsOf(s, g.ref, g.sl, 1); if (lt) { t.lots = lt.lots; t.riskUSD = lt.riskUSD; }
          ST.trades.unshift(t); follow(t, bars); log(`KEYAGENTS fire ${s} ${g.kind} ${g.d > 0 ? 'BUY' : 'SELL'}`);
          emit({ id: 'ka-' + id, sym: s, title: `🤖 KEY AGENT ${g.kind} · ${g.d > 0 ? '🟢 BUY' : '🔴 SELL'} ${s} · ⛔ SL ${fx(g.sl, s)}`, body: `Daily sweep + shift. Entry = next Daily open (≈ ${fx(g.ref, s)}) · 🎯 TP 3R · ${t.lots != null ? t.lots + ' lots' : ''}. You place it yourself: never auto-traded. Small risk: about 1 win in 3, long losing runs happen.` }); if (t.st !== 'open') closedMsg(t); }
        for (const w of sc.watch) W.push({ sym: s, dp: dpOf(s), ...w });
        try { const r = detect(bars, 'D', Date.now(), priceOf(s)); if (r) lev[s] = r.levels; } catch (e) { }
      }
      if (ok < 20) throw new Error('only ' + ok + '/30 markets loaded' + (firstErr ? ' — ' + firstErr : ''));
      if (!ST.fa) ST.fa = [];
      for (const w of W) { if (w.state !== 'waiting for the shift' || !w.checks.every(x => x[1]) || Date.now() - (w.sweepT + DAY) > 2 * DAY) continue; const fid = w.sym + '|' + w.kind + '|' + w.sweepT, fk = w.sym + '|' + w.kind; if (ST.fa.some(x => x && (x.id === fid || (x.k === fk && Date.now() - x.t < 6 * DAY)))) continue; ST.fa = [{ id: fid, k: fk, t: Date.now() }, ...ST.fa.filter(x => x && typeof x === 'object')].slice(0, 80);   /* one forming alert per market + side per 6 days */
        emit({ id: 'kaf-' + fid, sym: w.sym, title: `🧩 FORMING · 🤖 ${w.kind} Agent · ${w.d > 0 ? '▲ BUY' : '▼ SELL'} ${w.sym}`, body: `Old ${w.d > 0 ? 'low' : 'high'} ${fx(w.oldLvl, w.sym)} was swept. Becomes a signal only if a Daily candle CLOSES ${w.d > 0 ? 'above' : 'below'} ${fx(w.trig, w.sym)} within 5 days (SL ≈ ${fx(w.sl, w.sym)}). Not a signal yet.` }); }
      { const sd = new Set(); WATCH = W.sort((a, b) => b.sweepT - a.sweepT).filter(w => { const k = w.sym + w.d; if (sd.has(k)) return false; sd.add(k); return true; }); }   /* latest sweep per market + side */ LEV = { at: Date.now(), rows: lev }; lastRun = Date.now(); lastErr = null; persist();
    } catch (e) { lastErr = e.message; log('KEYAGENTS error ' + e.message); } finally { busy = false; }
  }
  function start() { setTimeout(() => run().catch(() => {}), 150e3).unref?.(); setInterval(() => run().catch(() => {}), 20 * 60e3).unref?.(); }
  const AG = [
    { k: 'OB', ic: '🧱', name: 'Order Block Agent', role: 'Finds the last opposite candle before a move that breaks structure.', verdict: 'NO EDGE', mode: 'watch', mnote: 'Shows live Order Blocks. The long test found no edge in trading them alone, so this agent never gives signals.', note: '3,000+ rule versions on D/H4/H1: lost on H1/H4; best Daily rule (+0.10R) is no better than luck and lost on unseen markets (−0.06R).' },
    { k: 'RB', ic: '🕯', name: 'Rejection Block Agent', role: 'Finds long wicks that took an old high/low and closed back inside.', verdict: 'NO EDGE', mode: 'watch', mnote: 'Shows live Rejection Blocks. The long test found no edge in trading them alone, so this agent never gives signals.', note: 'Lost on H1/H4; best Daily rule (+0.10R) is no better than luck and lost on unseen markets (−0.11R).' },
    { k: 'FVG', ic: '🕳', name: 'Fair Value Gap Agent', role: 'Finds 3-candle gaps (imbalances) of at least 0.3 ATR.', verdict: 'NO EXTRA EDGE', mode: 'watch', mnote: 'Shows live Fair Value Gaps. Extra filters did not help, so this agent never gives signals (💠 PRIME X uses the best gap rule).', note: 'Filters did not help (best filtered rule failed on 2019-26). Raw Daily FVG is only slightly positive; PRIME X Lone Gap already uses the best version.' },
    { k: 'OHP', ic: '🔺', name: 'OHP Agent · old high purged', role: 'Watches old 20-day highs. When one is swept and price shifts back down in a falling, calm market → SELL signal.', verdict: '🟢 LIVE', mode: 'live', note: 'Sweep + shift: +0.43R/trade on unseen 2019-26 (SELLs did best, +0.47R), but lost on 22 unseen markets. Live since v1.9.29: the live record decides.', mnote: 'Gives SELL signals after an old high is swept and price shifts back down. About 1 win in 3 with 3R wins: long losing runs happen. Use small risk.' },
    { k: 'OLP', ic: '🔻', name: 'OLP Agent · old low purged', role: 'Watches old 20-day lows. When one is swept and price shifts back up in a rising, calm market → BUY signal.', verdict: '🟢 LIVE', mode: 'live', note: 'Same rule as OHP, buy side (+0.09R/trade over 17 years: weaker than sells). Live since v1.9.29.', mnote: 'Gives BUY signals after an old low is swept and price shifts back up. About 1 win in 3 with 3R wins: long losing runs happen. Use small risk.' },
  ];
  function payload(own) {
    const cnt = k => Object.values(LEV.rows).reduce((a, ls) => a + ls.filter(z => z.k === k).length, 0), at = k => Object.entries(LEV.rows).filter(([, ls]) => ls.some(z => z.k === k && z.st === 'in')).map(([s]) => s);
    const closed = ST.trades.filter(t => t.st !== 'open' && t.st !== 'void' && t.r != null), open = ST.trades.filter(t => t.st === 'open');
    const rec = { n: closed.length, w: closed.filter(t => t.r > 0).length, r: +closed.reduce((a, t) => a + t.r, 0).toFixed(2), open: open.length };
    return { at: lastRun, err: lastErr, start: ST.start,
      agents: AG.map(a => ({ k: a.k, ic: a.ic, name: a.name, role: a.role, verdict: a.verdict, mode: a.mode, note: own ? a.note : a.mnote, live: cnt(a.k), inside: at(a.k).slice(0, 12), watch: a.mode === 'live' ? WATCH.filter(w => w.kind === a.k && w.state === 'waiting for the shift').slice(0, 8) : [] })),
      chief: { rec, open, closed: closed.slice(0, 30), skip: own ? ST.skip.slice(0, 5) : [],
        research: !own ? null : { versions: 19206, holdout: '+0.43R/trade · 213 trades · 37% win (2019-26, never seen by the search)', train: '+0.19R/trade · 307 trades (2009-18)', oos: '−0.08R on 22 unseen markets (exotic FX −0.11R on 2019-26, commodities −0.23R, indices −0.40R)', perYear: 'about 29 trades a year on 30 markets · worst drop 28R · longest losing run 19 · 5 of 18 years lost' } } };
  }
  function brief(own) {   /* v1.9.29 for John */
    const p = payload(own), f = (v, s) => fx(v, s);
    const op = p.chief.open.map(t => `${t.sym} ${t.d > 0 ? 'BUY' : 'SELL'} (${t.kind} agent) · entry ${t.filled ? f(t.entry, t.sym) : 'next Daily open ≈ ' + f(t.ref, t.sym)} · SL ${f(t.sl, t.sym)} · TP ${t.tp != null ? f(t.tp, t.sym) : '3R'} · lots ${t.lots ?? '—'}`);
    const fm = WATCH.filter(w => w.state === 'waiting for the shift').slice(0, 8).map(w => `${w.sym} ${w.d > 0 ? 'BUY' : 'SELL'} (${w.kind}) swept ${f(w.sweepPx, w.sym)} · fires if a Daily candle closes ${w.d > 0 ? 'above' : 'below'} ${f(w.trig, w.sym)} · filters ${w.checks.filter(x => x[1]).length}/3`);
    const r = p.chief.rec;
    return `🤖 KEY LEVEL AGENTS (Daily sweep + shift, live since v1.9.29; never auto-trades): live record ${r.r >= 0 ? '+' : ''}${r.r}R · ${r.n} closed · ${r.w} won · ${r.open} open.\nOPEN agent signals: ${op.length ? op.join(' | ') : 'none'}\nFORMING (not signals yet): ${fm.length ? fm.join(' | ') : 'none'}`;
  }
  return { start, run, payload, brief, _st: ST, liqScan };
};
module.exports.liqScan = liqScan;
