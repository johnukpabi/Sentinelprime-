const { run, stats } = require('./bt.js');
const o = JSON.parse(process.argv[2]);
const base = { htf: 'h1', minRng: 0.8, minSweep: 0.05, trend: false, win: 2, buf: 0.1, tp1f: 1, minRR: 0.3, maxSpr: 0.25, maxDay: 5, hold: 12, sess: null, midKill: false, ...o };
let all = [], F = {}; for (const s of 'XAUUSD XAGUSD EURUSD GBPUSD USDJPY AUDUSD USDCAD USDCHF NZDUSD'.split(' ')) { const t = run(s, base); all = all.concat(t); for (const k in run.F) F[k] = (F[k] || 0) + run.F[k]; }
console.log(JSON.stringify(o), JSON.stringify(stats(all, 374)), 'IN', JSON.stringify(stats(all.filter(x=>x.t<Date.parse('2026-07-01')),240)), 'OUT', JSON.stringify(stats(all.filter(x=>x.t>=Date.parse('2026-07-01')),134)), JSON.stringify(F));
