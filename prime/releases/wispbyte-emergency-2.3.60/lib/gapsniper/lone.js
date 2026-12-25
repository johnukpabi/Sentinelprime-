// Prime v1.9.16 · 🧪 OWNER-ONLY TEST setups on the Daily chart (owner: "go deeper… draw a long or short drawing with everything needed").
// Both are checked ONLY on closed Daily candles (nothing reads the future). They are a TEST: never shown to members, never auto-traded.
//  ① LONE GAP: candle 2 closes ≥ 0.5 ATR beyond candle 1 (a Daily gap is about to form) while the two currencies' market-wide strength
//     that day points the OTHER way (the move is the pair's own, not the whole market's). Enter at the next Daily open in the gap direction.
//     Stop 1.5 ATR. No fixed TP: exit when a Daily candle CLOSES back beyond candle 1 (inside the gap), or after 30 Daily candles.
//     Back-test 2009–2026, 28 FX + Gold + Silver, spread ×1.3: 384 trades · +0.36R/trade · win 30% (avg win +3.2R, avg loss −0.83R)
//     · older 70% +0.29R · newest 30% +0.61R · still positive with double costs (+0.33R) · worst run 22 losses in a row · drawdown −17.8R.
//  ② DAILY FADE: after a run > 3 ATR in 10 Daily candles, a big candle (close ≥ 0.5 ATR past the one before) that closes OFF its extreme in
//     high volatility → trade AGAINST it at the next open. Stop 1 ATR, TP 2R, out after 11 Daily candles.
//     Back-test: 211 trades · +0.42R · win 51% · BUT the same rule loses on 4H and 1H, so it may be luck.
'use strict';
const DAY = 864e5;
// v1.9.17 (owner approved): stop moves to ENTRY once the trade reaches +1R (from the next Daily candle) → fewer losing trades. ⭐ STRONG = gap ≥ 1 ATR.
const LONE = { n: 368, avg: 0.31, lossPct: 56, train: 0.25, test: 0.50, prevLossPct: 70, prevAvg: 0.36, avgWin: 3.19, perYear: 21,
  strong: { n: 99, avg: 0.71, lossPct: 47, train: 0.43, test: 1.90 } };
const FADE = { n: 211, avg: 0.42, win: 51, train: 0.45, test: 0.54, h4: -0.17, h1: -0.09 };
function atrs(b) { const o = new Array(b.length).fill(NaN); let a = null; for (let i = 1; i < b.length; i++) { const tr = Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c)); a = a == null ? tr : (a * 13 + tr) / 14; o[i] = a; } return o; }
// market-wide strength of each currency on the last closed Daily candle (mean signed body/ATR over the 28 FX pairs)
function strength(M, syms) {
  let T = 0; for (const s of syms) { if (/BTC/.test(s)) continue; const D = M[s].D; if (D.length) T = Math.max(T, D[D.length - 1].t); }   // v1.9.26 BTC never sets the day
  const acc = {}, AT = {};
  for (const s of syms) { const D = M[s].D; if (D.length < 40) continue; const a = atrs(D); AT[s] = a; if (/XA|BTC/.test(s)) continue; const j = D.length - 1; if (D[j].t !== T) continue;
    const v = (D[j].c - D[j].o) / a[j], bc = s.slice(0, 3), qc = s.slice(3); (acc[bc] = acc[bc] || [0, 0]); acc[bc][0] += v; acc[bc][1]++; (acc[qc] = acc[qc] || [0, 0]); acc[qc][0] -= v; acc[qc][1]++; }
  const S = {}; for (const [c, [x, n]] of Object.entries(acc)) if (n >= 4) S[c] = x / n;
  return { T, S, AT };
}
// signals on the last closed Daily candle of every market (entry = the open of the Daily candle that is forming now)
function scan(M, syms, dpOf) {
  const { T, S, AT } = strength(M, syms), out = [];
  for (const s of syms) {
    const D = M[s].D, a = AT[s], fb = M[s].form.D; if (!a || D.length < 130) continue; const j = D.length - 1; if (D[j].t !== T) continue;
    if (!fb || fb.t <= D[j].t || fb.t - D[j].t > 4 * DAY) continue;   // the next Daily candle must be the one forming now
    const A = a[j], c1 = D[j - 1], c2 = D[j], dp = dpOf(s), r = v => +v.toFixed(dp);
    const xu = (c2.c - c1.h) / A, xd = (c1.l - c2.c) / A, x = Math.max(xu, xd), d = xu >= xd ? 1 : -1; if (x < 0.5) continue;
    const en = fb.o, base = { sym: s, t: c2.t, fillT: fb.t, atr: r(A), x: +x.toFixed(2), entry: r(en) };
    // ① LONE GAP
    const sB = /XA|BTC/.test(s) ? 0 : S[s.slice(0, 3)], sQ = S[s.slice(3)];
    if (sB != null && sQ != null) { const brd = (sB - sQ) * d;
      if (brd < 0) { const edge = d > 0 ? c1.h : c1.l, sl = en - d * 1.5 * A;
        out.push({ ...base, id: `${s}|LONE|${c2.t}`, type: 'LONE', strong: x >= 1, be: false, d, sl: r(sl), edge: r(edge), t1: r(en + d * 1.5 * A * 2), t2: r(en + d * 1.5 * A * 3), breadth: +brd.toFixed(2), sB: sB == null ? null : +sB.toFixed(2), sQ: +sQ.toFixed(2), until: fb.t + 30 * DAY * 7 / 5, maxBars: 30 }); } }
    // ② DAILY FADE
    const rg = c2.h - c2.l || 1e-12, loc = d > 0 ? (c2.c - c2.l) / rg : (c2.h - c2.c) / rg;
    let avg = 0, n = 0; for (let k = j - 99; k <= j; k++) if (a[k] > 0) { avg += a[k]; n++; } const vol = n ? A / (avg / n) : 0;
    let run = 0; for (let k = j - 9; k <= j; k++) run += (D[k].c - D[k].o) * d; run /= A;
    if (loc < 0.8 && vol > 1.3 && run > 3) { const f = -d, sl = en - f * A, tp = en + f * 2 * A;
      out.push({ ...base, id: `${s}|FADE|${c2.t}`, type: 'FADE', d: f, sl: r(sl), tp: r(tp), run: +run.toFixed(1), vol: +vol.toFixed(2), until: fb.t + 11 * DAY * 7 / 5, maxBars: 11 }); }
  }
  return out;
}
// follow a recorded test trade on the Daily candles (stop first if a candle touches both) · costs = live spread
function follow(t, M) {
  if (t.st !== 'open') return t; const D = M[t.sym] && M[t.sym].D; if (!D || !D.length) return t;
  const risk = Math.abs(t.entry - t.sl); if (!(risk > 0)) { t.st = 'void'; return t; }
  let k0 = D.findIndex(b => b.t >= t.fillT); if (k0 < 0) return t; let bars = 0, slNow = t.sl, be = false;
  for (let k = k0; k < D.length; k++) { const b = D[k]; bars++;
    const hitS = t.d > 0 ? b.l <= slNow : b.h >= slNow;
    if (hitS) { t.r = be ? 0 : -1; t.st = be ? 'be' : 'loss'; t.end = b.t + DAY; t.exit = slNow; if (be) t.why = 'stopped at entry (break-even)'; break; }
    if (t.type === 'LONE' && !be && ((t.d > 0 ? b.h : b.l) - t.entry) * t.d >= risk) { be = true; slNow = t.entry; }   // +1R reached → stop to entry from the next candle
    if (t.type === 'FADE' && (t.d > 0 ? b.h >= t.tp : b.l <= t.tp)) { t.st = 'win'; t.r = 2; t.end = b.t + DAY; t.exit = t.tp; break; }
    if (t.type === 'LONE' && (b.c - t.edge) * t.d < 0) { t.r = (b.c - t.entry) * t.d / risk; t.st = t.r > 0 ? 'win' : 'loss'; t.end = b.t + DAY; t.exit = b.c; t.why = 'closed back in the gap'; break; }
    if (bars >= t.maxBars) { t.r = (b.c - t.entry) * t.d / risk; t.st = 'time'; t.end = b.t + DAY; t.exit = b.c; break; } }
  if (t.st !== 'open') t.r = +(t.r - (t.costPx || 0) / risk).toFixed(2);
  else { const last = D[D.length - 1]; t.bars = bars; t.now = last.c; }
  t.be = be; t.slNow = slNow;
  return t;
}
module.exports = { scan, follow, LONE, FADE };
