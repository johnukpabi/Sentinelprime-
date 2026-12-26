'use strict';
const assert = require('assert');
const LibP = require('./patterns');
const LibI = require('./indicators');
const Ui = require('../../public/eyeofra-core');

let c = 100;
const bars = [];
for (let i = 0; i < 500; i++) {
  const o = c;
  c = +(c + Math.sin(i / 5) * 0.6 + (i > 250 ? 0.3 : -0.2)).toFixed(4);
  bars.push({ t: i * 14400000, o, h: Math.max(o, c) + 0.4, l: Math.min(o, c) - 0.4, c });
}

assert.strictEqual(JSON.stringify(Ui.detectAll(bars)), JSON.stringify(LibP.detectAll(bars)), 'browser core patterns == lib patterns');
assert.strictEqual(Ui.PATTERNS.length, LibP.PATTERNS.length, 'pattern catalog parity');

const r1 = LibI.rsi(bars, 14), r2 = Ui.rsi(bars, 14);
for (let i = 0; i < bars.length; i++) {
  if (r1[i] == null && r2[i] == null) continue;
  assert(Math.abs(r1[i] - r2[i]) < 1e-9, 'rsi parity at ' + i);
}

const closes = Ui.closesOf(bars);
const a = Ui.adx(bars, 14), b = LibI.adx(bars, 14);
for (let i = 0; i < bars.length; i++) {
  if (a.adx[i] == null && b.adx[i] == null) continue;
  assert(Math.abs(a.adx[i] - b.adx[i]) < 1e-9, 'adx parity at ' + i);
  assert(Math.abs(a.plusDI[i] - b.plusDI[i]) < 1e-9, 'plusDI parity at ' + i);
}

const conf = Ui.confluenceAt({
  closes, emaSlow: Ui.ema(closes, 50), rsi: r2, macdHist: Ui.macd(bars).hist,
  pctb: Ui.bollinger(bars, 20, 2).pctb, adx: a.adx, plusDI: a.plusDI, minusDI: a.minusDI,
}, 300, 1);
for (const k of ['trend', 'momentum', 'volatility', 'adx', 'trending', 'score', 'pass']) assert(k in conf, 'ui confluence key ' + k);

console.log('Eye browser core parity (patterns/RSI/ADX/confluence): PASS');
