'use strict';
// Trade plan used by the desk and the test: enter at the signal candle close, stop 1.5 × ATR(14), target 2 × risk (1:2), give up after 48 candles.
const SPR = { EURUSD: .00012, GBPUSD: .00016, USDJPY: .014, AUDUSD: .00014, USDCAD: .00018, USDCHF: .00018, NZDUSD: .00018, EURGBP: .00015, EURJPY: .02, GBPJPY: .03, AUDJPY: .02, CADJPY: .025, CHFJPY: .03, NZDJPY: .025, EURAUD: .0003, EURCAD: .0003, EURCHF: .0002, EURNZD: .0004, GBPAUD: .0004, GBPCAD: .0004, GBPCHF: .0004, GBPNZD: .0005, AUDCAD: .00025, AUDCHF: .00025, AUDNZD: .0003, NZDCAD: .0003, NZDCHF: .0003, CADCHF: .00025, USDSGD: .00019, XAUUSD: .40, XAGUSD: .035, USOIL: .05, UKOIL: .05 };
const PLAN = { stopATR: 1.5, rr: 2, maxBars: 48 };
const cost = (sym, p) => (SPR[sym] != null ? SPR[sym] : p * 0.0003) + p * 0.0001;   // spread + slippage, round trip
function levels(entry, d, atr) { const risk = PLAN.stopATR * atr; return { entry, sl: entry - d * risk, tp: entry + d * PLAN.rr * risk, risk }; }
function simulate(B, i, d, atr, sym) { const L = levels(B[i].c, d, atr), c = cost(sym, L.entry); if (!(L.risk > 2 * c)) return null; let ex = null, k = i + 1, how = 'time';
  for (; k < Math.min(B.length, i + 1 + PLAN.maxBars); k++) { const b = B[k]; if (d > 0 ? b.l <= L.sl : b.h >= L.sl) { ex = L.sl; how = 'stop'; break; } if (d > 0 ? b.h >= L.tp : b.l <= L.tp) { ex = L.tp; how = 'target'; break; } }
  if (ex == null) { if (k >= B.length && k < i + 1 + PLAN.maxBars) return { open: true, ...L }; k = Math.min(B.length - 1, i + PLAN.maxBars); ex = B[k].c; }
  return { ...L, exit: ex, exitI: k, how, R: (ex - L.entry) * d / L.risk - c / L.risk, R0: (ex - L.entry) * d / L.risk }; }
module.exports = { PLAN, levels, simulate, cost };
