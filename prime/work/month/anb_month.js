// ANUBIS × monthly + yearly — every trade the live rules take (guards ON; day with the turn-EXIT), re-checked against the monthly / yearly reads
const fs = require('fs'), { feats } = require('./mfeat'), D = 864e5;
const st = process.argv[2] || 'day', T = JSON.parse(fs.readFileSync('/tmp/al/mt_' + st + '.json', 'utf8'));
const load = s => { const j = JSON.parse(fs.readFileSync(`/tmp/xd/${s}_1d.json`)).chart.result[0], q = j.indicators.quote[0]; return j.timestamp.map((t, i) => ({ t: t * 1000, o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i] })).filter(x => x.o != null && x.c != null); };
const mon = d => { const o = []; let cur = null; for (const c of d) { const dt = new Date(c.t), b = Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), 1); if (!cur || cur.t !== b) { cur = { t: b, o: c.o, h: c.h, l: c.l, c: c.c }; o.push(cur); } else { cur.h = Math.max(cur.h, c.h); cur.l = Math.min(cur.l, c.l); cur.c = c.c; } } return o; };
const MC = {}, rows = [], EX = st === 'day';
for (const x of T) { const M = MC[x.sym] = MC[x.sym] || mon(load(x.sym)); const f = feats(M, x.t, x.side, x.entry, x.p1); if (!f) continue;
  const exited = EX && x.x != null, win = exited ? x.x >= 0 : x.res === 'W', pips = exited ? x.x : x.res === 'W' ? x.pw : -x.pl; rows.push({ win: exited ? null : x.res === 'W', pips, f }); }
const W = rows.filter(r => r.win === true).length, L = rows.filter(r => r.win === false).length, X = rows.filter(r => r.win === null).length, P = rows.reduce((a, r) => a + r.pips, 0);
console.log(`ANUBIS ${st.toUpperCase()} as live: ${W} won / ${L} lost (${(W * 100 / (W + L)).toFixed(1)}%)${X ? ' · ' + X + ' early exits' : ''} · ${P.toFixed(0)} pips`);
for (const k of Object.keys(rows[0].f)) { const K = rows.filter(r => r.f[k]), kw = K.filter(r => r.win === true).length, kl = K.filter(r => r.win === false).length, kp = K.reduce((a, r) => a + r.pips, 0);
  console.log('  keep only if', k.padEnd(48), `${kw}/${kl}`.padStart(9), (kw * 100 / ((kw + kl) || 1)).toFixed(1).padStart(6) + '%', '· pips', kp.toFixed(0).padStart(6), '· wins cut', W - kw, '· losses removed', L - kl); }
