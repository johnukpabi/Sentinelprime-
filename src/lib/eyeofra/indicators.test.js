'use strict';
const assert = require('assert');
const Ind = require('./indicators');
const Core = require('./core');

// 80 bars: uptrend with pullbacks, deterministic
const bars = [];
let c = 100;
for (let i = 0; i < 80; i++) {
  const drift = i < 40 ? 0.4 : -0.25;
  const o = c;
  c = +(c + drift + Math.sin(i / 3) * 0.5).toFixed(4);
  bars.push({ t: i * 14400000, o, h: Math.max(o, c) + 0.3, l: Math.min(o, c) - 0.3, c });
}
const rsi = Ind.rsi(bars, 14);
assert(rsi.slice(14).every((v) => v != null && v >= 0 && v <= 100), 'rsi bounds');
// causality: prefix values never change when future bars are appended
const rsiHead = Ind.rsi(bars.slice(0, 45), 14);
for (let i = 14; i < 45; i++) assert(Math.abs(rsi[i] - rsiHead[i]) < 1e-9, 'rsi causal at ' + i);

const m = Ind.macd(bars);
assert(m.line.slice(26).every((v) => v != null), 'macd line finite');
assert(m.hist.slice(40).every((v) => v != null), 'macd hist finite');

const bb = Ind.bollinger(bars, 20, 2);
for (let i = 19; i < bars.length; i++) {
  assert(bb.upper[i] >= bb.mid[i] && bb.mid[i] >= bb.lower[i], 'bb order at ' + i);
  assert(Number.isFinite(bb.pctb[i]), 'pctb finite');
}
const st = Ind.stochastic(bars, 14, 3);
assert(st.k.slice(16).every((v) => v != null && v >= 0 && v <= 100), 'stochastic bounds');

const adx = Ind.adx(bars, 14);
assert(adx.adx.slice(30).every((v) => v != null && v >= 0 && v <= 100), 'adx bounds');
assert(adx.plusDI.slice(14).every((v) => v != null), 'pdi finite');

const roc = Ind.roc(bars, 10);
assert(roc[10] != null && roc[9] == null, 'roc alignment');

const closes = Ind.closesOf(bars);
const ind = {
  closes, emaSlow: Core.ema(closes, 50), rsi, macdHist: m.hist,
  pctb: bb.pctb, adx: adx.adx, plusDI: adx.plusDI, minusDI: adx.minusDI,
};
const conf = Ind.confluenceAt(ind, 60, 1);
for (const k of ['trend', 'momentum', 'volatility', 'adx', 'trending', 'score', 'pass']) assert(k in conf, 'confluence key ' + k);
assert(conf.score >= 0 && conf.score <= 3, 'confluence score range');

console.log('Eye of Ra causal indicators (RSI/MACD/Bollinger/Stochastic/ADX): PASS');
