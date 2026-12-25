const { run, stats } = require('./bt2.js');
const SYMS = (process.env.SYMS||'XAUUSD XAGUSD EURUSD GBPUSD USDJPY AUDUSD USDCAD USDCHF NZDUSD').split(' ');
const base = {"maxSpr":0.25,"maxDay":3,"htf":"h4","entry":"lim","fib":0.3,"exit":"tp1","be":false,"minRng":0.8,"maxRng":4,"minSweep":0.05,"maxSweep":99,"maxCpos":0.5,"c1col":false,"trend":0,"conf":null,"sess":null,"buf":0,"tp1f":0.75,"tp2f":1,"minRR":1.5,"win":3,"hold":16};
const o = { ...base, ...JSON.parse(process.argv[2] || '{}') };
let all = []; for (const s of SYMS) all = all.concat(run(s, o));
const P = [['2025-11-01','2026-03-01',120],['2026-03-01','2026-07-01',122],['2026-07-01','2026-11-15',134]].map(([a,b,dd]) => stats(all.filter(x=>x.t>=Date.parse(a)&&x.t<Date.parse(b)),dd));
const S = P.map(p=>`${p.n}/${p.win}%/${p.net}R`).join('  ');
console.log((process.argv[2]||'{}').padEnd(40), JSON.stringify(stats(all,374)), '| thirds', S);
if (process.env.PER) for (const s of SYMS) console.log('  ', s, JSON.stringify(stats(all.filter(x=>x.sym===s),374)));
