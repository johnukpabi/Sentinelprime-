const { run, stats } = require('./bt.js');
const SYMS = 'XAUUSD XAGUSD EURUSD GBPUSD USDJPY AUDUSD USDCAD USDCHF NZDUSD'.split(' ');
const SPLIT = Date.parse('2026-07-01'), D_IN = 240, D_OUT = 134, D_ALL = 374;
const base = { htf: 'h1', minRng: 0.8, minSweep: 0.05, trend: false, win: 2, buf: 0.1, tp1f: 1, minRR: 0.5, maxSpr: 0.25, maxDay: 5, hold: 12, sess: null };
const grid = [];
for (const htf of ['h1', 'h4']) for (const trend of [false, true]) for (const minRng of [0.6, 1.0, 1.5]) for (const minSweep of [0.05, 0.2]) for (const minRR of [0.3, 0.8, 1.5]) for (const sess of [null, [6, 17]]) grid.push({ ...base, htf, trend, minRng, minSweep, minRR, sess, hold: htf === 'h4' ? 6 : 12 });
const rows = [];
for (const o of grid) { let all = []; for (const s of SYMS) all = all.concat(run(s, o)); const ins = stats(all.filter(x => x.t < SPLIT), D_IN), out = stats(all.filter(x => x.t >= SPLIT), D_OUT), tot = stats(all, D_ALL); rows.push({ o: `${o.htf} tr${+o.trend} rng${o.minRng} sw${o.minSweep} rr${o.minRR} ${o.sess ? 'sess' : 'all'}`, tot, ins, out }); }
rows.sort((a, b) => b.tot.win - a.tot.win);
console.log('TOP BY WIN%'); rows.slice(0, 12).forEach(r => console.log(r.o.padEnd(36), JSON.stringify(r.tot), '| OUT', JSON.stringify(r.out)));
rows.sort((a, b) => b.ins.net - a.ins.net);
console.log('\nTOP BY IN-SAMPLE NET R (then out-of-sample)'); rows.slice(0, 12).forEach(r => console.log(r.o.padEnd(36), 'IN', JSON.stringify(r.ins), '| OUT', JSON.stringify(r.out)));
const b = rows.find(r => r.o.startsWith('h1 tr0 rng1 sw0.05 rr0.8 all')); console.log('\nPLAIN 1H', JSON.stringify(b.tot)); const b4 = rows.find(r => r.o.startsWith('h4 tr0 rng1 sw0.05 rr0.8 all')); console.log('PLAIN 4H', JSON.stringify(b4.tot));
require('fs').writeFileSync('grid_out.json', JSON.stringify(rows));
