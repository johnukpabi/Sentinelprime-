// OBSIDIAN 98 — where the losses come from, and management rules that remove them (same entries, same far stop, same targets).
// node fix_bt.js   (candles /tmp/oe/c, records /tmp/oe/hist.json)
const fs = require('fs'), M = 60e3, H = 36e5, D = 864e5;
const A = Object.values(JSON.parse(fs.readFileSync('/tmp/oe/hist.json', 'utf8'))).filter(x => ['TP', 'T1', 'SL'].includes(x.res) && x.al && x.TP != null);
const ld = (s, g) => { try { return JSON.parse(fs.readFileSync(`/tmp/oe/c/${s}_${g}.json`, 'utf8')); } catch (e) { return null; } };
const agg = (cs, ms) => { const o = []; let cur = null; for (const c of cs) { const b = Math.floor(c.t / ms) * ms; if (!cur || cur.t !== b) { cur = { t: b, o: c.o, h: c.h, l: c.l, c: c.c }; o.push(cur); } else { cur.h = Math.max(cur.h, c.h); cur.l = Math.min(cur.l, c.l); cur.c = c.c; } } return o; };
const C = {}; const bars = (s, tf) => { const k = s + tf; if (C[k] !== undefined) return C[k]; const h1 = ld(s, 'H1'), m15 = ld(s, 'M15');
  return (C[k] = tf === '15m' ? (m15 || null) : tf === '1h' ? h1 : h1 ? agg(h1, 4 * H) : null); };
const MS = { '15m': 15 * M, '1h': H, '4h': 4 * H };
/* one record under a rule → { r (in stop units, full size to T2), kind: TP | SL | X (exit) | BE } */
function run(x, B, ms, rule) {
  const s = x.side, risk = Math.abs(x.E - x.SL), T2 = x.TP; let sl = x.SL, t1 = false, be = false;
  const i0 = B.findIndex(b => b.t + ms > x.al); if (i0 < 0) return null;
  for (let i = i0; i < B.length; i++) { const b = B[i], end = b.t + ms, age = (end - x.al) / H, adv = s > 0 ? b.l : b.h, fav = s > 0 ? b.h : b.l;
    if (s > 0 ? adv <= sl : adv >= sl) return { r: (sl - x.E) * s / risk, kind: be ? 'BE' : 'SL', age };
    if (s > 0 ? fav >= T2 : fav <= T2) return { r: (T2 - x.E) * s / risk, kind: 'TP', age };
    if (!t1 && (s > 0 ? fav >= x.P1 : fav <= x.P1)) t1 = true;
    const pr = (b.c - x.E) * s / risk;   // where the close is, in stop units
    if (rule.lockAt != null && !be && (fav - x.E) * s >= rule.lockAt * (T2 - x.E) * s) { sl = x.E + s * risk * (rule.lockTo || 0); be = true; }
    if (rule.hours != null && age >= rule.hours) { if (rule.mode === 'exit' || (rule.mode === 'smart' && pr < 0)) return { r: pr, kind: 'X', age }; if (rule.mode === 'smart' && !be) { sl = x.E + s * risk * Math.min(pr, 0.0); be = true; } }
    if (rule.cut != null && pr <= -rule.cut) return { r: pr, kind: 'X', age };
  }
  return { r: null, kind: 'open' };
}
const RULES = {
  'as it is': {},
  'stop→entry when ½ way to T2': { lockAt: 0.5 },
  'stop→entry when ¾ way to T2': { lockAt: 0.75 },
  'exit after 24 h': { hours: 24, mode: 'exit' },
  'exit after 48 h': { hours: 48, mode: 'exit' },
  'exit after 72 h': { hours: 72, mode: 'exit' },
  '24 h: in profit→stop to entry, in loss→exit': { hours: 24, mode: 'smart' },
  '48 h: in profit→stop to entry, in loss→exit': { hours: 48, mode: 'smart' },
  'cut at −0.25 of the stop': { cut: 0.25 },
  'cut at −0.35 of the stop': { cut: 0.35 },
  'cut −0.35 + ½-way lock': { cut: 0.35, lockAt: 0.5 },
  'cut −0.25 + ½-way lock': { cut: 0.25, lockAt: 0.5 },
};
const OUT = {}; let used = 0, agree = 0;
for (const x of A) { const tf = String(x.tf).toLowerCase(), B = bars(x.sym, tf), ms = MS[tf]; if (!B || !ms) continue;
  const base = run(x, B, ms, {}); if (!base || base.kind === 'open') continue;
  /* the feed must agree with the desk's own record (same TP / stop verdict), else this market's prices differ */
  if ((base.kind === 'SL') !== (x.res === 'SL')) continue; used++;
  for (const [n, rule] of Object.entries(RULES)) { const o = OUT[n] = OUT[n] || { n: 0, tp: 0, loss: 0, flat: 0, R: 0, lossR: 0, worst: 0 }; const z = run(x, B, ms, rule); if (!z || z.r == null) continue;
    o.n++; o.R += z.r; if (z.kind === 'TP') o.tp++; else if (z.r < -0.02) { o.loss++; o.lossR += z.r; o.worst = Math.min(o.worst, z.r); } else o.flat++; } }
console.log('records replayed', used, 'of', A.length, '(feed agrees with the desk record)');
console.log('rule'.padEnd(46), 'trades  TP-won  break-even/+  LOSSES  no-loss%   net R   lost R  worst');
for (const [n, o] of Object.entries(OUT)) console.log(n.padEnd(46), String(o.n).padStart(6), String(o.tp).padStart(7), String(o.flat).padStart(13), String(o.loss).padStart(7), ((o.n - o.loss) * 100 / o.n).toFixed(1).padStart(9), o.R.toFixed(1).padStart(7), o.lossR.toFixed(1).padStart(8), o.worst.toFixed(2).padStart(6));
