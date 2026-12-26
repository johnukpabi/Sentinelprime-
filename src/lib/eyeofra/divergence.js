'use strict';
/* SENTINEL PRIME · EYE OF RA — regular divergence detectors (research only).
   Bullish: price makes a LOWER low while RSI (or MACD histogram) makes a HIGHER low.
   Bearish: price makes a HIGHER high while momentum makes a LOWER high.
   Event index = second pivot's confirmation bar (causal). Zone guard: RSI leg starts
   from the weak side (<50 bullish / >50 bearish); MACD leg starts negative/positive. */
const { pivots } = require('./pivots');
const Ind = require('./indicators');

function detectAll(bars, L = 5) {
  const { hs, ls } = pivots(bars, L);
  const rsi = Ind.rsi(bars, 14);
  const hist = Ind.macd(bars).hist;
  const out = [];
  const scanLows = (series, rsiMode) => {
    for (let k = 1; k < ls.length; k++) {
      const p1 = ls[k - 1], p2 = ls[k];
      if (p2.idx - p1.idx < 8) continue;
      const v1 = series[p1.idx], v2 = series[p2.idx];
      if (v1 == null || v2 == null) continue;
      if (p2.price < p1.price && v2 > v1 && (rsiMode ? v1 < 50 : v1 < 0)) {
        out.push({ pattern: rsiMode ? 'bullishDivRSI' : 'bullishDivMACD', side: 1, index: p2.confirm, t: bars[p2.confirm].t });
      }
    }
  };
  const scanHighs = (series, rsiMode) => {
    for (let k = 1; k < hs.length; k++) {
      const p1 = hs[k - 1], p2 = hs[k];
      if (p2.idx - p1.idx < 8) continue;
      const v1 = series[p1.idx], v2 = series[p2.idx];
      if (v1 == null || v2 == null) continue;
      if (p2.price > p1.price && v2 < v1 && (rsiMode ? v1 > 50 : v1 > 0)) {
        out.push({ pattern: rsiMode ? 'bearishDivRSI' : 'bearishDivMACD', side: -1, index: p2.confirm, t: bars[p2.confirm].t });
      }
    }
  };
  scanLows(rsi, true); scanHighs(rsi, true); scanLows(hist, false); scanHighs(hist, false);
  return out.sort((a, b) => a.index - b.index);
}

module.exports = { detectAll };
