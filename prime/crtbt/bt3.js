// Round 4: CRT + PRIME's full TREND gate (owner: "It has to be everything like prime").
// Gate = HTF (Weekly+Daily agree) · SMC 1H · SMC 4H · Session 08-17 WAT (London→NY lunch) · Risk Guardian spread ≤ 3% of stop · (news not in data).
const fs = require('fs'); const src = fs.readFileSync(__dirname + '/bt.js', 'utf8')
  .replace("if (!(risk > 0)) continue;", "if (!(risk > 0)) continue;\n    if (o.gate) { const g = o.gate(d, dir, entry.t, risk, spr0); if (g) { F[g] = (F[g] || 0) + 1; continue; } }");
const M = {}; new Function('module', 'require', '__dirname', src)(M, require, __dirname); const { prep, run, stats } = M.exports;
const AS = '/home/user/prime/app/src/lib/'; const PR = require(AS + 'prime-route.js'), MA = require(AS + 'metals-agents.js');
const SYMS = 'XAUUSD XAGUSD EURUSD GBPUSD USDJPY AUDUSD USDCAD USDCHF NZDUSD'.split(' ');
const START = Date.parse('2025-11-12T00:00:00Z'), H = 3600e3;
const ob = a => a.map(c => ({ t: c[0], o: c[1], h: c[2], l: c[3], c: c[4] }));
function lastIdx(arr, len, T) { let lo = 0, hi = arr.length - 1, k = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m].t + len <= T) { k = m; lo = m + 1; } else hi = m - 1; } return k; }
function mkGate(d, parts) {
  const h1 = ob(d.h1), h4 = ob(d.h4), d1 = ob(d.d1), sw1 = MA.swings(h1), sw4 = MA.swings(h4);
  return (dd, dir, T, risk, spr) => {
    if (T < START) return 'warmup';
    if (parts.htf) { const ht = PR.htfTrend(d1, T); if (ht.dir !== dir) return 'htf'; }
    if (parts.smc1) { const k = lastIdx(h1, H, T); if (k < 0 || MA.structure(h1, k, sw1).dir !== dir) return 'smc1'; }
    if (parts.smc4) { const k = lastIdx(h4, 4 * H, T); if (k < 0 || MA.structure(h4, k, sw4).dir !== dir) return 'smc4'; }
    if (parts.sess && !MA.session(T - 1)) return 'session';
    if (parts.spr != null && spr / risk > parts.spr) return 'spread';
    return null;
  };
}
const base = { minRng: 0.8, minSweep: 0.05, trend: false, win: 2, buf: 0.1, tp1f: 1, minRR: 0.3, maxSpr: 0.25, maxDay: 5, sess: null, midKill: false };
const days = (Date.parse('2026-11-13') - START) / 864e5;
const V = [['no gate (current)', {}], ['HTF only', { htf: 1 }], ['HTF + SMC 1H + 4H', { htf: 1, smc1: 1, smc4: 1 }], ['+ session', { htf: 1, smc1: 1, smc4: 1, sess: 1 }],
  ['FULL PRIME (+ spread ≤ 3%)', { htf: 1, smc1: 1, smc4: 1, sess: 1, spr: 0.03 }], ['full Prime but spread ≤ 10%', { htf: 1, smc1: 1, smc4: 1, sess: 1, spr: 0.10 }]];
for (const htf of ['h1', 'h4']) {
  console.log(`\n=== ${htf === 'h1' ? '1H→5m' : '4H→15m'} · ${days.toFixed(0)} days · 9 markets ===`);
  for (const [nm, parts] of V) {
    let all = [], fl = {}; for (const s of SYMS) { const d = prep(s); const o = { ...base, htf, hold: htf === 'h1' ? 12 : 6, gate: mkGate(d, parts) }; all = all.concat(run(s, o)); for (const [k, v] of Object.entries(run.F)) fl[k] = (fl[k] || 0) + v; }
    const st = stats(all, days); const half = START + (Date.parse('2026-11-13') - START) / 2, a = stats(all.filter(x => x.t < half), days / 2), b = stats(all.filter(x => x.t >= half), days / 2);
    console.log(nm.padEnd(30), JSON.stringify(st), '| 1st half', a.n, a.net, '| 2nd half', b.n, b.net, '| blocked', JSON.stringify(Object.fromEntries(Object.entries(fl).filter(([k]) => !['entry', 'noEntry', 'rr', 'spr', 'day', 'warmup'].includes(k)))));
  }
}
