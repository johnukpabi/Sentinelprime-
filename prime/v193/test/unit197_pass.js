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
  .forEach((b, i) => m5.push({ t: c2t + i * M5, o: b[0], h: b[1], l: b[2], c: b[3] }));
const T = c2t + H;
const ltf = [[103, 104, 102.8, 103.8], [103.8, 104.5, 103.5, 104.2], [104.2, 104.3, 103.2, 103.4], [103.4, 103.6, 102.6, 102.8], [102.8, 105.2, 102.7, 105]];   // pivot high 104.5 at bar 1 → bar 4 closes 105 > 104.5 = MSS
const S = { XAUUSD: { a: null, m5, h1: null, h4: [{ t: 0, o: 1, h: 1, l: 1, c: 1 }], d1: [], htfAt: 0 } };
const BY = { XAUUSD: { sym: 'XAUUSD', dp: 2, pt: 0.01, contract: 100, cls: 'metals', sprPx: 0.1 } };
const ev = []; const F = { aggregate: F0.aggregate, isLive: () => true };
const CRT = require(path + 'crt-agent.js')({ BY, S, F, E: null, load: () => null, save: () => {}, getNews: () => null, getSettings: () => ({ account: 5000, riskPct: 0.25 }), usdPt: a => a.pt * a.contract, emit: (t, g) => ev.push([t, g]), log: () => {} });
let ok = 0, bad = 0; const ck = (c, m, x) => { c ? ok++ : bad++; console.log((c ? 'PASS ' : 'FAIL ') + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')); };
const nowA = T + 60e3; CRT.tick(nowA);
const fm = ev.find(e => e[0] === 'forming');
ck(fm && fm[1].d === 1 && fm[1].crh === 120 && fm[1].crl === 100 && fm[1].key === 98 && fm[1].tp1 === 110 && fm[1].sl < 98 && fm[1].lots > 0, 'forming alert: BUY, CRH 120 / CRL 100, key 98, TP1 110, SL below sweep, lots', fm && fm[1]);
CRT.tick(nowA + 30e3); ck(ev.filter(e => e[0] === 'forming').length === 1, 'forming fires once per candle');
ltf.forEach((b, i) => m5.push({ t: T + i * M5, o: b[0], h: b[1], l: b[2], c: b[3] }));
const nowB = T + 5 * M5 + 30e3; CRT.tick(nowB);
const sg = ev.find(e => e[0] === 'signal');
ck(sg && sg[1].entry === 105 && sg[1].tp1 === 110 && sg[1].tp2 === 120 && sg[1].sl === fm[1].sl && sg[1].mss === 104.5, 'signal on the 5m MSS close: entry 105, TP1 110, TP2 120, same SL', sg && sg[1]);
ck(CRT.payload().forming.length === 0 && CRT.payload().open.length === 1, 'setup moves from forming to live');
// price runs to TP1 then TP2
const run = [[105, 108, 104.8, 107.9], [107.9, 110.4, 107.5, 110], [110, 112, 109.5, 111.5], [111.5, 120.5, 111, 120]];
run.forEach((b, i) => m5.push({ t: T + (5 + i) * M5, o: b[0], h: b[1], l: b[2], c: b[3] }));
CRT.tick(T + 9 * M5 + 30e3);
const t1 = ev.find(e => e[0] === 'tp1'), cl = ev.find(e => e[0] === 'closed');
ck(!!t1 && t1[1].stop === 105, 'TP1 hit → half closed, SL moved to entry');
ck(cl && cl[1].status === 'TP2' && cl[1].r > 1, 'TP2 hit → closed with +R', cl && { st: cl[1].status, r: cl[1].r });
ck(fm[1].ck && fm[1].ck.length === 6 && fm[1].crtk.length === 4 && fm[1].crtk[2][1] === 1 && fm[1].crtk[3][1] == null && fm[1].adv.length === 3 && fm[1].pqo && fm[1].pqo.q > 0, 'v1.9.7 forming card carries 6 Prime checks + CRT steps (closed ✓, MSS …) + 3 advanced reviewers + quality parts', { crtk: fm[1].crtk, adv: fm[1].adv, pqo: fm[1].pqo });
ck(sg[1].ck.every(v => v[1] === 1) && sg[1].crtk.every(v => v[1] === 1), 'v1.9.7 signal card: all 6 Prime checks ✓ + all 4 CRT steps ✓', sg[1].ck);
const p = CRT.payload(); ck(p.stats.n === 1 && p.stats.winRate === 100 && p.stats.netR > 0, 'stats count it', p.stats);
// a second CRT where the key level breaks → cancelled, no signal
const n0 = ev.filter(e => e[0] === 'signal').length;
console.log(`\n${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
