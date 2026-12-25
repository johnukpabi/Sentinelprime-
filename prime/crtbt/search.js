const { run, stats } = require('./bt2.js');
const SYMS = (process.env.SYMS || 'XAUUSD XAGUSD EURUSD GBPUSD USDJPY AUDUSD USDCAD USDCHF NZDUSD').split(' ');
const SPLIT = Date.parse('2026-07-01');
const pick = a => a[Math.floor(Math.random() * a.length)];
const SP = { htf: ['h1', 'h4'], entry: ['mss', 'lim', 'mkt', 'fib'], fib: [0.3, 0.5, 0.7], exit: ['split', 'tp1', 'tp2'], be: [false, true], minRng: [0.5, 0.8, 1.2, 1.8], maxRng: [2.5, 4, 99], minSweep: [0, 0.05, 0.15, 0.3], maxSweep: [0.3, 0.6, 99], maxCpos: [0.25, 0.5, 1], c1col: [false, true], trend: [0, 1, -1], conf: [null, 'pd', 'sw20'], sess: [null, [6, 17], [7, 12], [12, 17]], buf: [0, 0.05, 0.15, 0.3], tp1f: [0.5, 0.75, 1], tp2f: [0.8, 1], minRR: [0.2, 0.5, 1, 1.5], win: [1, 2, 3], hold: [4, 8, 16] };
const N = +process.argv[2] || 3000, res = [];
for (let it = 0; it < N; it++) {
  const o = { maxSpr: 0.25, maxDay: 3 }; for (const k in SP) o[k] = pick(SP[k]);
  let all = []; for (const s of SYMS) all = all.concat(run(s, o));
  const I = stats(all.filter(x => x.t < SPLIT), 240), O = stats(all.filter(x => x.t >= SPLIT), 134);
  res.push({ o, I, O });
}
require('fs').writeFileSync(`search_${process.argv[3] || 0}.json`, JSON.stringify(res));
const ok = res.filter(r => r.I.n >= (+process.env.MINN || 60) && r.I.avg > 0.05);
console.log('tested', N, 'IN-profitable (n>=60, >0.05R)', ok.length, 'of which OUT also >0:', ok.filter(r => r.O.avg > 0).length);
ok.sort((a, b) => b.I.net - a.I.net).slice(0, 15).forEach(r => console.log(JSON.stringify(r.I), '| OUT', JSON.stringify(r.O), '\n   ', JSON.stringify(r.o)));
const hw = res.filter(r => r.I.n >= 40).sort((a, b) => b.I.win - a.I.win).slice(0, 5); console.log('\nHIGHEST WIN% (IN, n>=40):'); hw.forEach(r => console.log(JSON.stringify(r.I), '| OUT', JSON.stringify(r.O), JSON.stringify(r.o)));
