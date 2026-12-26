'use strict';
const assert = require('assert');
const Harm = require('./harmonics');
const Div = require('./divergence');
const Liq = require('./liquidity');
let T = 1700000000000;
const bar = (o, h, l, c) => ({ t: (T += 14400000), o, h, l, c });
function zig(points, endIdx) {
  const bars = [];
  let prev = points[0][1];
  for (let i = 0; i <= endIdx; i++) {
    let target = points[points.length - 1][1];
    for (let k = 1; k < points.length; k++) {
      if (i <= points[k][0]) {
        const [i0, p0] = points[k - 1], [i1, p1] = points[k];
        target = i1 === i0 ? p1 : p0 + (p1 - p0) * ((i - i0) / (i1 - i0));
        break;
      }
    }
    const c = +target.toFixed(4);
    const up = c >= prev;
    bars.push(bar(prev, (up ? c : prev) + (up ? 0.08 : 0.02), (up ? prev : c) - (up ? 0.02 : 0.08), c));
    prev = c;
  }
  return bars;
}
const names = (evts) => evts.map((e) => e.pattern + ':' + e.side);

// ---- Gartley bullish: X100 A120 B107.64 C123.3605 D104.28 (AB .618, BC 1.272, AD .786) ----
const gBull = zig([[0, 104], [10, 100], [30, 120], [45, 107.64], [60, 123.3605], [75, 104.28], [90, 110]], 90);
const gh = Harm.detectAll(gBull);
assert(names(gh).includes('gartleyBullish:1'), 'gartley bullish: ' + names(gh));
assert(gh.find((e) => e.pattern === 'gartleyBullish').index === 80, 'event at D confirm (75+5)');
// mirror -> bearish
const gBear = zig([[0, 116], [10, 120], [30, 100], [45, 112.36], [60, 96.6395], [75, 115.72], [90, 110]], 90);
assert(names(Harm.detectAll(gBear)).includes('gartleyBearish:-1'), 'gartley bearish: ' + names(Harm.detectAll(gBear)));

// ---- divergence: steep decline to 80, bounce 86, slow grind + final drop to 77 (RSI higher at LL) ----
const divBars = zig([[0, 100], [40, 80], [50, 86], [80, 83], [83, 77], [110, 88]], 110);
const dv = Div.detectAll(divBars);
assert(names(dv).some((n) => n.startsWith('bullishDiv')), 'bullish divergence found: ' + names(dv));

// ---- FVG formation + touch (explicit bars) ----
const fvgBars = [
  bar(100, 100.5, 99.5, 100),   // 0: high 100.5
  bar(100, 106, 99.8, 105.5),   // 1: displacement bull body 5.5/6.2
  bar(105.5, 106, 101, 104),    // 2: low 101 > 100.5 -> bullish FVG [100.5,101]
  bar(104, 104.5, 100.8, 103),  // 3: wick into zone -> touch
  bar(103, 104, 102, 103.5),
];
const lf = Liq.detectAll(fvgBars);
assert(names(lf).includes('fvgFormBullish:1'), 'fvg form: ' + names(lf));
assert(names(lf).includes('fvgTouchBullish:1'), 'fvg touch: ' + names(lf));

// ---- sweep: confirmed low pivot 95, later wick to 94.6 close back above ----
const swBars = zig([[0, 110], [20, 95], [32, 101], [38, 99]], 38);
swBars[35] = { ...swBars[35], h: 100, l: 94.6, c: 98 };
const sw = Liq.detectAll(swBars);
assert(names(sw).includes('sweepBullish:1'), 'sweep bullish: ' + names(sw));

// ---- causality smoke: flat bars produce nothing anywhere ----
const flat = Array.from({ length: 60 }, () => bar(10, 10.01, 9.99, 10));
assert(Harm.detectAll(flat).length === 0, 'flat harmonics');
assert(Div.detectAll(flat).length === 0, 'flat divergence');

console.log('Eye new families (harmonics/divergence/liquidity-FVG): PASS');
