// Day UPGRADE search (node port of day_up.py) — same Day signal, SNIPER refill at a pullback with a close stop.
const fs = require('fs'), SPLIT = 1780585200000, T = [];
for (const fn of ['/tmp/ab/pathA.jsonl', '/tmp/ab/pathB.jsonl']) for (const ln of fs.readFileSync(fn, 'utf8').split('\n')) { if (!ln) continue; const r = JSON.parse(ln); for (const t of r.T || []) { t.s = r.s; t.cls = r.cls; T.push(t); } }
T.sort((a, b) => a.at - b.at);
function sim(t, pb, s, tg, W, H) { const sd = t.sd, P = t.P; let fl = -1;
  for (let j = 0; j < P.length; j++) { const fa = P[j][0] * sd, aa = P[j][1] * sd, ca = P[j][2] * sd;
    if (fl < 0) { if (j >= W) return null; if (aa >= pb) { fl = j; if (aa >= pb + s) return -1; continue; } if (fa >= tg - pb) return null; continue; }
    if (aa >= pb + s) return -1; if (fa >= tg - pb) return tg / s; if (j - fl >= H) return (ca + pb) / s; }
  if (fl < 0 || !P.length) return null; return (P[P.length - 1][2] * sd + pb) / s; }
function run(k, flt) { const [pb, s, tg, W, H] = k, o = [[], []];
  for (const t of T) { if (flt && !flt(t)) continue; const r = sim(t, pb, s, tg, W, H); if (r == null) continue; o[t.at >= SPLIT ? 1 : 0].push(r); }
  return o.map(L => { let eq = 0, pk = 0, dd = 0, w = 0; for (const r of L) { eq += r; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); if (r > 0) w++; } return [L.length, +(100 * w / (L.length || 1)).toFixed(1), +eq.toFixed(1), +dd.toFixed(1)]; }); }
module.exports = { T, sim, run };
if (require.main === module) {
  const rows = [];
  for (const pb of [0, 0.5, 1, 1.5, 2, 3, 4, 6]) for (const s of [0.5, 1, 1.5, 2, 3]) for (const tg of [0.25, 0.5, 1, 1.5, 2, 3, 4]) for (const W of [8, 16, 32]) for (const H of [32, 96, 400]) {
    const k = [pb, s, tg, W, H], [a, b] = run(k); rows.push({ m: Math.min(a[2], b[2]), k, a, b }); }
  rows.sort((x, y) => y.m - x.m);
  console.log('trades', T.length, '\npb s tg W H | H1 [n win% netR ddR] | H2');
  rows.slice(0, 25).forEach(r => console.log(JSON.stringify(r.k), JSON.stringify(r.a), JSON.stringify(r.b)));
  console.log('--- gaining both halves with win >= 70%');
  rows.filter(r => r.m > 0 && r.a[1] >= 70 && r.b[1] >= 70).slice(0, 20).forEach(r => console.log(JSON.stringify(r.k), JSON.stringify(r.a), JSON.stringify(r.b)));
}
