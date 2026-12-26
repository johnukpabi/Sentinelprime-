'use strict';
/* Unit tests for advanced.js (ICT/SMC structure, raids, Wyckoff springs,
   geometric patterns, advanced features). Synthetic ramps with directional
   padding so pivots are strict; events must respect confirm causality. */
const assert = require('assert');
const A = require('./advanced');

function barsFromCloses(closes) {
  return closes.map((c, i) => {
    const o = i ? closes[i - 1] : c;
    const up = c >= o;
    return {
      t: i * 3600000, o,
      h: Math.max(o, c) + (up ? 0.08 : 0.02),
      l: Math.min(o, c) - (up ? 0.02 : 0.08),
      c, complete: true,
    };
  });
}
function seg(arr, to, steps) {
  const from = arr[arr.length - 1];
  for (let k = 1; k <= steps; k++) arr.push(from + (to - from) * (k / steps));
  return arr;
}

// 1) flat market: no events at all
{
  const bars = barsFromCloses(new Array(140).fill(100));
  assert.strictEqual(A.detectAll(bars).length, 0, 'flat bars must produce no advanced events');
  console.log('flat clean OK');
}

// 2) structure break: confirmed swing high taken out with displacement
{
  const cl = [100];
  seg(cl, 99, 6); seg(cl, 103, 10); seg(cl, 101, 6); seg(cl, 108, 10);
  const ev = A.detectAll(barsFromCloses(cl));
  const hit = ev.find((e) => (e.pattern === 'bosBullish' || e.pattern === 'chochBullish') && e.side === 1);
  assert(hit, 'expected bullish BOS/CHoCH, got: ' + ev.map((e) => e.pattern).join(','));
  console.log('structure break OK:', hit.pattern, '@' + hit.index);
}

// 3) double bottom: equal lows, neckline break after 2nd-low confirm (causal)
{
  const cl = [110];
  seg(cl, 90, 12); seg(cl, 101, 10); seg(cl, 90.2, 10); seg(cl, 112, 14);
  const ev = A.detectAll(barsFromCloses(cl));
  const hit = ev.find((e) => e.pattern === 'doubleBottomBullish');
  assert(hit, 'expected doubleBottomBullish, got: ' + ev.map((e) => e.pattern).join(','));
  assert(hit.index >= 37, 'double-bottom event must be causal (>=2nd low confirm idx37), got ' + hit.index);
  console.log('double bottom OK @' + hit.index);
}

// 4) equal-highs raid: spike above both equal highs after confirm, close back below
{
  const cl = [100];
  seg(cl, 110, 12); seg(cl, 102, 8); seg(cl, 110.1, 8); seg(cl, 109, 5); seg(cl, 105, 6);
  const bars = barsFromCloses(cl);
  bars[34] = { ...bars[34], o: 109, h: 113, l: 107.5, c: 108 };
  const ev = A.detectAll(bars);
  const hit = ev.find((e) => e.pattern === 'raidEqualHighsBearish');
  assert(hit, 'expected raidEqualHighsBearish, got: ' + ev.map((e) => e.pattern).join(','));
  assert.strictEqual(hit.index, 34, 'raid must fire on the spike bar, got ' + hit.index);
  console.log('equal-highs raid OK @' + hit.index);
}

// 5) features: shapes, bounds, location in [0,1]
{
  const cl = [110];
  seg(cl, 90, 12); seg(cl, 101, 10); seg(cl, 90.2, 10); seg(cl, 112, 14);
  const bars = barsFromCloses(cl);
  const f = A.features(bars);
  assert.strictEqual(f.er20.length, bars.length);
  assert.strictEqual(f.loc.length, bars.length);
  for (const x of f.loc) assert(x == null || (x >= 0 && x <= 1), 'loc out of bounds: ' + x);
  for (const x of f.er20) assert(x == null || (x >= 0 && x <= 1), 'er20 out of bounds: ' + x);
  console.log('features OK (er20 last=' + f.er20[f.er20.length - 1] + ', loc last=' + f.loc[f.loc.length - 1] + ')');
}

console.log('advanced.test PASS');
