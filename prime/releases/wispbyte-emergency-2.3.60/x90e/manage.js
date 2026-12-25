/* v2.0.20 🎯 X90 trade management, candle by candle (the live twin of research/x90e/x90.js sim() — validated trade for trade).
   All levels are multiples of the engine's own structure risk R = |entry − structure stop|:
   wide stop = slx·R · bank `part` at +q1·R · from the NEXT candle the stop on the rest moves to +qL·R ('W' = stays wide) · rest → target · time stop after `hold` candles.
   r is measured in WIDE-stop units (what is really risked) with costs paid. Stop first when one candle touches both.
   A LIMIT fill (mk = 0) only counts a target on the fill candle if that candle closed past the entry. */
'use strict';
function make(t, v, costPx) { const d = t.d, e = t.e, R = t.R, R1 = v.slx * R, W = e - d * R1, p1 = e + d * v.q1 * R, lock = v.qL === 'W' ? W : e + d * v.qL * R;
  let TP = v.part === 1 ? p1 : v.tp === 'orig' ? t.tp0 : e + d * v.tp * R; if (TP == null || !((TP - e) * d > 0)) TP = e + d * 2 * R;
  const full = v.part === 1 || (TP - p1) * d <= 0; if (full && v.part !== 1) TP = d > 0 ? Math.min(TP, p1) : Math.max(TP, p1);
  return { R1, W, p1, lock, TP, full, part: v.part, bank: false, lockOn: false, n: 0, costR: (costPx || 0) / R1 }; }
const rOf = (t, m, px) => (m.full || !m.bank ? (px - t.e) * t.d / m.R1 : m.part * (m.p1 - t.e) * t.d / m.R1 + (1 - m.part) * (px - t.e) * t.d / m.R1) - m.costR;
/** one closed candle x for trade t (management state m). isFill = this is the fill candle. Returns [] | [['tp1']] | [['close', px, why]] (tp1 may come first) */
function bar(t, m, x, isFill, hold) { const d = t.d, ev = []; m.n++; const sl = m.lockOn ? m.lock : m.W;
  if (d > 0 ? x.l <= sl : x.h >= sl) { ev.push(['close', sl, m.bank ? (m.lockOn && m.lock !== m.W ? 'rest stopped in profit (½ banked earlier)' : 'stop loss (½ banked earlier)') : 'stop loss']); return ev; }
  const ok = t.mk || !isFill || (d > 0 ? x.c >= t.e : x.c <= t.e);
  if (ok && !m.full && !m.bank && (d > 0 ? x.h >= m.p1 : x.l <= m.p1)) { m.bank = true; ev.push(['tp1']); }
  if (ok && (d > 0 ? x.h >= m.TP : x.l <= m.TP)) { ev.push(['close', m.TP, m.full ? 'quick target (all closed)' : 'target']); return ev; }
  if (m.n >= hold) { ev.push(['close', x.c, 'time stop']); return ev; }
  if (m.bank) m.lockOn = true; return ev; }
module.exports = { make, bar, rOf };
