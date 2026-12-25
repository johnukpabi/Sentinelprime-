// unit test: synthetic 1H CRT → forming → 5m MSS signal → TP1 (half, BE) → TP2
const path = '/home/user/prime/app/src/lib/';
const Mod = require('module'); const L = '/home/user/prime/app/src/lib/';
const GATE = { htf: 1, smc: 1, sess: true };
require.cache[require.resolve(L + 'prime-route.js')] = { id: 'pr', filename: L + 'prime-route.js', loaded: true, exports: { htfTrend: () => ({ w: GATE.htf, d: GATE.htf, dir: GATE.htf }), h4Trend: () => GATE.htf, primeQuality: o => ({ q: o.d === GATE.htf ? 80 : 30, band: 'ELITE' }) } };
require.cache[require.resolve(L + 'metals-agents.js')] = { id: 'ma', filename: L + 'metals-agents.js', loaded: true, exports: { structure: () => ({ dir: GATE.smc }), session: () => GATE.sess ? 'London' : null } };

const F0 = require(path + 'feeds.js');
const H = 3600e3, M5 = 300e3;
const t0 = Date.UTC(2026, 9, 20, 0, 0, 0);
const m5 = []; let px = 100;
function hourBars(t, o, h, l, c) { // 12 bars that make the hour o/h/l/c
  const pts = [o, (o + h) / 2, h, (h + l) / 2, l, (l + c) / 2, c, c, c, c, c, c];
  for (let i = 0; i < 12; i++) { const a = pts[i], b = pts[Math.min(11, i + 1)]; m5.push({ t: t + i * M5, o: a, h: Math.max(a, b), l: Math.min(a, b), c: b }); }
}
for (let k = 0; k < 30; k++) hourBars(t0 + k * H, 105, 111, 99, 105);          // background: 12-pt hourly ranges
const c1t = t0 + 30 * H; hourBars(c1t, 101, 120, 100, 118);                      // candle 1: range 100–120
const c2t = c1t + H;                                                              // candle 2: sweeps to 98, closes back inside at 103
[[118, 118, 110, 110], [110, 110, 104, 104], [104, 104, 99, 99], [99, 99, 98, 98.5], [98.5, 101, 98.5, 101], [101, 103, 101, 103], [103, 103.5, 102.5, 103], [103, 103.4, 102.8, 103], [103, 103.2, 102.9, 103], [103, 103.1, 102.9, 103], [103, 103.1, 102.9, 103], [103, 103.1, 102.9, 103]]
  .slice(0, 6).forEach((b, i) => m5.push({ t: c2t + i * M5, o: b[0], h: b[1], l: b[2], c: b[3] }));
const T = c2t + H;
const ltf = [[103, 104, 102.8, 103.8], [103.8, 104.5, 103.5, 104.2], [104.2, 104.3, 103.2, 103.4], [103.4, 103.6, 102.6, 102.8], [102.8, 105.2, 102.7, 105]];   // pivot high 104.5 at bar 1 → bar 4 closes 105 > 104.5 = MSS
const S = { XAUUSD: { a: null, m5, h1: null, h4: [{ t: 0, o: 1, h: 1, l: 1, c: 1 }], d1: [], htfAt: 0 } };
const BY = { XAUUSD: { sym: 'XAUUSD', dp: 2, pt: 0.01, contract: 100, cls: 'metals', sprPx: 0.1 } };
const ev = []; const F = { aggregate: F0.aggregate, isLive: () => true, live: { XAUUSD: { price: 103 } } };
const CRT = require(path + 'crt-agent.js')({ BY, S, F, E: null, load: () => null, save: () => {}, getNews: () => null, getSettings: () => ({ account: 5000, riskPct: 0.25 }), usdPt: a => a.pt * a.contract, emit: (t, g) => ev.push([t, g]), log: () => {} });
let ok = 0, bad = 0; const ck = (c, m, x) => { c ? ok++ : bad++; console.log((c ? 'PASS ' : 'FAIL ') + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')); };
const now = c2t + 6 * M5 + 30e3; CRT.tick(now);
const sw = ev.find(e => e[0] === 'sweeping'), lv = CRT.payload().live;
ck(sw && sw[1].stage === 'SWEEPING' && sw[1].d === 1 && sw[1].key === 98 && sw[1].crl === 100 && sw[1].tp1 === 110 && sw[1].pct === 51 && sw[1].lots > 0, 'early forming while candle 2 is open: BUY, swept 98, back inside, 51% done, plan + lots', sw && sw[1]);
ck(sw[1].ck && sw[1].ck.length === 6 && sw[1].ck[0][1] === 1 && sw[1].crtk[2][1] == null && sw[1].adv.length === 3, 'v1.9.7 early card carries the full checklist (HTF ✓, candle close …)', sw[1].ck);
ck(lv.length === 1 && lv[0].px === 103, 'shown in the live forming list');
CRT.tick(now + 60e3); ck(ev.filter(e => e[0] === 'sweeping').length === 1, 'alert only once per candle');
F.live.XAUUSD.price = 97.5; CRT.tick(now + 120e3); ck(CRT.payload().live.length === 0, 'price falls back below the low → disappears from forming');
console.log(`\n${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
