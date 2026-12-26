'use strict';
const assert = require('assert');
const P = require('./patterns');
let T = 1700000000000;
const B = (o, h, l, c) => ({ t: (T += 14400000), o, h, l, c });
const names = (bars, i) => P.detectAt(bars, i).map((d) => d.pattern + ':' + d.side);

// decline then hammer (long lower wick)
const down = [B(12, 12.2, 11.8, 11.8), B(11.8, 12, 11.4, 11.5), B(11.5, 11.7, 11.1, 11.2), B(11.2, 11.4, 10.8, 10.9)];
const hammerBars = [...down, B(10.0, 10.3, 9.0, 10.2)];
assert(names(hammerBars, 4).includes('hammer:1'), 'hammer after decline: ' + names(hammerBars, 4));

// rise then shooting star (long upper wick)
const up = [B(9, 9.4, 8.8, 9.3), B(9.3, 9.7, 9.1, 9.6), B(9.6, 10, 9.4, 9.9), B(9.9, 10.3, 9.7, 10.2)];
const starBars = [...up, B(11.8, 13.0, 11.7, 11.9)];
assert(names(starBars, 4).includes('shootingStar:-1'), 'shooting star after rise: ' + names(starBars, 4));

// bullish engulfing covering prior bearish body
const engBars = [B(10.5, 10.6, 10.4, 10.5), B(10.5, 10.6, 9.9, 10.0), B(9.9, 10.7, 9.8, 10.6)];
assert(names(engBars, 2).includes('bullishEngulfing:1'), 'bullish engulfing: ' + names(engBars, 2));

// morning star: long bear, small middle, bull close above first body midpoint
const msBars = [
  B(11.4, 11.5, 11.2, 11.3), B(11.3, 11.4, 11.0, 11.1), B(11.0, 11.2, 10.7, 10.8),
  B(10.3, 10.9, 10.2, 10.35),   // small middle bar (i=3)
  B(10.3, 10.75, 10.15, 10.6),  // bull close 10.6 > mid of first star bar (11.25)? no -> use bar below
];
// craft exact: star1 bear o=11 c=10.3 (mid 10.65), star2 small, star3 bull close 10.8
const ms2 = [
  B(11.2, 11.3, 11.0, 11.1), B(11.1, 11.2, 10.8, 10.9),
  B(11.0, 11.1, 10.2, 10.3),
  B(10.35, 10.5, 10.25, 10.4),
  B(10.4, 10.9, 10.3, 10.8),
];
assert(names(ms2, 4).includes('morningStar:1'), 'morning star: ' + names(ms2, 4));

// three white soldiers
const tws = [
  B(10.0, 10.2, 9.9, 10.15), B(10.1, 10.7, 10.0, 10.6), B(10.55, 11.2, 10.5, 11.1), B(11.05, 11.7, 11.0, 11.6),
];
assert(names(tws, 3).includes('threeWhiteSoldiers:1'), 'three white soldiers: ' + names(tws, 3));

// dragonfly doji after decline
const dgBars = [...down, B(10.0, 10.05, 9.2, 10.02)];
assert(names(dgBars, 4).includes('dragonflyDoji:1'), 'dragonfly: ' + names(dgBars, 4));

// flat zero-range bars produce nothing
const flat = Array.from({ length: 8 }, () => B(10, 10, 10, 10));
assert(P.detectAll(flat).length === 0, 'flat bars: no patterns');

assert(P.PATTERNS.length >= 18, 'pattern catalog size');
console.log('Eye of Ra named candlestick patterns: PASS (' + P.PATTERNS.length + ' patterns)');
