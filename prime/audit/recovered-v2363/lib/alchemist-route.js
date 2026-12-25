// ALCHEMIST signal family — Agent 8 produces its OWN signals, independent of SMC / Trend / HI-WIN.
// It never blocks the other families (separate open-position and daily count), and it still goes through
// the same mandatory 7-agent council, quality ≥ 75 minimum and News Shield as every other signal.
//
// When: right after each 1H candle closes (the Alchemist trigger is a completed 1H candle).
// Direction: the Daily + Weekly storyline (never against it).
// Grade:  A+ = all 4 core checks (storyline, fresh POI, 1H trigger, clear path) + SNR confluence ≥ 2 of 4
//         B+ = storyline + 2 of the other 3 core checks + SNR confluence ≥ 2 of 4
// Stop:   beyond the POI invalidation (distal edge − 0.2 × 1H ATR), kept between 1.5 and 4 × 1H ATR.
// Exits:  TP1 = k × risk (half off, stop to break-even), TP2 = 2k × risk (rest). 24h time stop (engine).
const E = require('./engine'), AL = require('./alchemist');
const H1 = 3600e3, H4 = 4 * H1, D1 = 24 * H1;
const ALC_DEF = { k: 0.5, kind: 'trend', p1: 0.5, slMin: 1.5, slMax: 4 };

function lastIdx(bars, dur, T) {           // index of the last candle closed by time T (binary search)
  let lo = 0, hi = bars.length - 1, r = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (bars[m].t + dur <= T) { r = m; lo = m + 1; } else hi = m - 1; }
  return r;
}
const cut = (bars, dur, T, keep) => { if (!bars) return []; const i = lastIdx(bars, dur, T); return i < 0 ? [] : bars.slice(Math.max(0, i + 1 - keep), i + 1); };

/** Evaluate an Alchemist signal on 5m bar j. hist = { h1, h4, d1, peer }. Returns a route object for E.gate / E.makeSignal, or null. */
function alcRoute(P, j, ctx, hist, opt = {}) {
  const o = { ...ALC_DEF, ...(P.settings.alc || {}), ...opt }, S = P.settings, x = P.m5[j], T = x.t + 5 * 60e3, a = P.asset;
  if (T % H1 !== 0) return null;                                                      // only at a 1H close
  if (a.cls === 'synthetic' || (a.cls !== 'crypto' && E.weekendShut(T))) return null;
  const a1 = P.p1.atr[P.map1[j]]; if (!a1) return null;
  const h = { h1: cut(hist.h1, H1, T, 600), h4: cut(hist.h4, H4, T, 400), d1: cut(hist.d1, D1, T, 400) };
  const peer = hist.peer && hist.peer.h1 ? { ...hist.peer, h1: cut(hist.peer.h1, H1, T, 60) } : null;
  const base = { entry: x.c, t: T, ...h, d1: hist.d1 && cut(hist.d1, D1, T, 400), peer, peerSym: hist.peer && hist.peer.sym };
  let v;
  if (opt.memo && opt.memo.T === T) v = opt.memo.v;              // same 1H close already evaluated (variant testing)
  else {
    v = AL.evaluate({ ...base, d: 1, sl: x.c - 1.5 * a1, tp1: x.c + 0.5 * a1 });
    if (!v.wait && v.bias === -1) v = AL.evaluate({ ...base, d: -1, sl: x.c + 1.5 * a1, tp1: x.c - 0.5 * a1 });
    if (opt.memo) { opt.memo.T = T; opt.memo.v = v; }
  }
  if (!v || v.wait || !v.bias) return null;
  const d = v.bias;
  if (!v.ch.story || !v.snr || v.snr.score < (o.snrMin || 2)) return null;
  // stop beyond the POI invalidation (or a 1.5 × 1H ATR floor), capped at 4 × 1H ATR
  let dist = v.invalidation != null ? (x.c - v.invalidation) * d : 0;
  dist = Math.min(o.slMax * a1, Math.max(o.slMin * a1, dist || 0));
  const sl = x.c - d * dist, tp1 = x.c + d * o.k * dist, tp2 = x.c + d * 2 * o.k * dist;
  const path = v.obstacle == null || (d === 1 ? tp1 <= v.obstacle : tp1 >= v.obstacle);
  const core = (v.ch.story ? 1 : 0) + (v.ch.poi ? 1 : 0) + (v.ch.trigger ? 1 : 0) + (path ? 1 : 0);
  if (core < 3) return null;
  const grade = core === 4 ? 'A+' : 'B+';
  const nw = ctx.news ? E.newsContext(a, ctx.news, T) : { bias: 0, block: null };
  const q = E.quality(P, j, d, { news: nw });
  const cost = (E.SPREAD[a.cls] || 0.0003) * x.c / dist;
  const cn = E.hwCouncil(P, j, d, { dist, tpd: o.k * dist, tp2d: 2 * o.k * dist, ch: { spread: cost <= (S.maxCostPct || 4) / 100 } }, nw, o.kind);
  const missing = [];
  if (!v.ch.poi) missing.push('fresh POI'); if (!v.ch.trigger) missing.push('1H trigger'); if (!path) missing.push('clear path');
  const alc = { score: core, snr: v.snr.score, snrAvail: v.snr.avail, ch: { ...v.ch, path }, snrCh: v.snr.ch, poi: v.poi ? v.poi.kind : null, trigger: v.trigger || null,
    msnr: v.snr.msnr ? v.snr.msnr.kind : null, fib: v.snr.fib ? v.snr.fib.r : null, qt: v.snr.qt || null, smt: v.snr.smt && v.snr.smt.note || null, story: v.story ? { daily: v.story.daily, weekly: v.story.weekly } : null };
  return { council: cn, route: 'ALCHEMIST', fam: 'ALC', tier: 'ALCHEMIST', d, q: q.q, grade, missing, entry: x.c, sl, tps: [tp1, tp2, tp2], atr: P.p5.atr[j], news: nw,
    parts: {}, qual: q, j, t: T, cost, noGuard: true, trade: true, hw2: true, p1: o.p1, be1: true, alc, verdict: v };
}

/**
 * PROVISIONAL Alchemist setup (display only — never publishes a signal).
 * Evaluated on the latest closed 5m bar using only CLOSED 1H/4H/Daily candles. The real Alchemist signal can
 * only confirm at the next 1H close, through alcRoute + the Alchemist gate.
 * Stages:  watch   = storyline + core ≥ 2/4 + SNR ≥ 2
 *          forming = core ≥ 3 with SNR ≥ 2, or core ≥ 2 with SNR ≥ snrMin
 *          ready   = core ≥ 3 and SNR ≥ snrMin → confirms at the next 1H close if it still holds and the gate passes
 */
const AL_NEED = { story: 'Daily+Weekly storyline', poi: 'fresh 4H/1H POI', trigger: '1H trigger candle', path: 'clear path to TP1', msnr: 'fresh MSNR level', fib: 'Fibonacci discount/premium', qt: 'QT true open', smt: 'SMT divergence' };
function alcProvisional(P, j, hist, opt = {}) {
  const o = { ...ALC_DEF, ...(P.settings.alc || {}), ...opt }, S = P.settings, a = P.asset, x = P.m5[j]; if (!x) return null;
  const T = Math.min(x.t + 5 * 60e3, o.now || Infinity), snrMin = o.snrMin || 3;
  if (a.cls === 'synthetic') return null;
  if (a.cls !== 'crypto' && E.weekendShut(T)) return { stage: 'closed' };
  const a1 = P.p1.atr[P.map1[j]]; if (!a1) return null;
  const h = { h1: cut(hist.h1, H1, T, 600), h4: cut(hist.h4, H4, T, 400), d1: cut(hist.d1, D1, T, 400) };
  const peer = hist.peer && hist.peer.h1 ? { ...hist.peer, h1: cut(hist.peer.h1, H1, T, 60) } : null;
  const base = { entry: x.c, t: T, ...h, peer, peerSym: hist.peer && hist.peer.sym };
  let v = AL.evaluate({ ...base, d: 1, sl: x.c - 1.5 * a1, tp1: x.c + 0.5 * a1 });
  if (!v.wait && v.bias === -1) v = AL.evaluate({ ...base, d: -1, sl: x.c + 1.5 * a1, tp1: x.c - 0.5 * a1 });
  if (v.wait) return { stage: 'wait' };
  if (!v.bias) return { stage: 'scan', why: 'Daily and Weekly storyline disagree' };
  const d = v.bias;
  let dist = v.invalidation != null ? (x.c - v.invalidation) * d : 0;
  dist = Math.min(o.slMax * a1, Math.max(o.slMin * a1, dist || 0));
  const sl = x.c - d * dist, tp1 = x.c + d * o.k * dist, tp2 = x.c + d * 2 * o.k * dist;
  const path = v.obstacle == null || (d === 1 ? tp1 <= v.obstacle : tp1 >= v.obstacle);
  const ch = { story: !!v.ch.story, poi: !!v.ch.poi, trigger: !!v.ch.trigger, path };
  const core = Object.values(ch).filter(Boolean).length, snr = v.snr ? v.snr.score : 0, snrCh = v.snr ? v.snr.ch : {};
  const stage = !ch.story || core < 2 || snr < 2 ? 'scan' : core >= 3 && snr >= snrMin ? 'ready' : (core >= 3 || snr >= snrMin) ? 'forming' : 'watch';
  const pct = Math.min(95, Math.round(100 * (0.5 * core / 4 + 0.5 * Math.min(snr, snrMin) / snrMin)));
  const missing = [...Object.entries(ch).filter(([, ok]) => !ok).map(([k]) => k), ...Object.entries(snrCh).filter(([, ok]) => ok === false).map(([k]) => k)];
  // safety agents that the real Alchemist signal must also pass
  const cost = (E.SPREAD[a.cls] || 0.0003) * x.c / dist, nw = o.news ? E.newsContext(a, o.news, T) : { block: null };
  const veto = nw.block ? 'News Shield' : cost > (S.maxCostPct || 4) / 100 ? `Risk Guardian (spread ${(cost * 100).toFixed(1)}% of stop, max ${S.maxCostPct || 4}%)` : null;
  const nextClose = Math.floor(T / H1) * H1 + H1;
  const out = { stage, pct, d, core, snr, snrAvail: v.snr ? v.snr.avail : 0, snrMin, ch, snrCh, missing, grade: core === 4 ? 'A+' : 'B+', veto, nextClose,
    poi: v.poi ? v.poi.kind : null, trigger: v.trigger || null, msnr: v.snr && v.snr.msnr ? v.snr.msnr.kind : null, fib: v.snr && v.snr.fib ? v.snr.fib.r : null,
    qt: v.snr && v.snr.qt ? v.snr.qt : null, smt: v.snr && v.snr.smt ? (v.snr.smt.note || null) : null };
  if (stage !== 'scan') {
    const label = stage === 'ready' ? 'ALCHEMIST · READY · CONFIRMS AT THE 1H CLOSE' : stage === 'forming' ? 'ALCHEMIST · FORMING · PROVISIONAL' : 'ALCHEMIST · WATCH · NOT A SIGNAL';
    out.plan = { provisional: true, fam: 'ALC', d, side: d === 1 ? 'BUY' : 'SELL', entry: x.c, sl, risk: dist, tps: [tp1, tp2], barT: x.t, progress: pct,
      missing, stage: stage === 'ready' ? 'forming' : stage, alcStage: stage, label, grade: out.grade, nextClose, unheld: veto || null };
  }
  return out;
}
module.exports = { alcRoute, alcProvisional, AL_NEED, ALC_DEF, cut };
