const fs = require('fs'), { feats } = require('./mfeat');
const load = s => { const j = JSON.parse(fs.readFileSync(`/tmp/xd/${s}_1d.json`)).chart.result[0], q = j.indicators.quote[0]; return j.timestamp.map((t, i) => ({ t: t * 1000, o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i] })).filter(x => x.o != null && x.c != null); };
const mon = d => { const o = []; let cur = null; for (const c of d) { const dt = new Date(c.t), b = Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), 1); if (!cur || cur.t !== b) { cur = { t: b, o: c.o, h: c.h, l: c.l, c: c.c }; o.push(cur); } else { cur.h = Math.max(cur.h, c.h); cur.l = Math.min(cur.l, c.l); cur.c = c.c; } } return o; };
const MC = {};
for (const [st, keys] of [['swing', [['no last-month high/low before the target', 'no year open before the target']]], ['scalp', [['monthly EMA12 with the trade'], ['monthly EMA12 with the trade', 'this year moving with the trade (vs year open)']]]]) {
  const T = JSON.parse(fs.readFileSync('/tmp/al/mt_' + st + '.json', 'utf8')), rows = [];
  for (const x of T) { const M = MC[x.sym] = MC[x.sym] || mon(load(x.sym)); const f = feats(M, x.t, x.side, x.entry, x.p1); if (f) rows.push({ t: x.t, win: x.res === 'W', pips: x.res === 'W' ? x.pw : -x.pl, f }); }
  const mid = rows.map(r => r.t).sort((a, b) => a - b)[rows.length >> 1];
  const rep = (R, nm) => { const w = R.filter(r => r.win).length, l = R.length - w, p = R.reduce((a, r) => a + r.pips, 0); return `${nm} ${w}/${l} ${(w * 100 / (R.length || 1)).toFixed(1)}% ${p.toFixed(0)}p`; };
  for (const ks of keys) { const K = rows.filter(r => ks.every(k => r.f[k]));
    console.log(st, '|', ks.join(' + '), '\n   ', rep(rows, 'before:'), '→', rep(K, 'after:'), '| 1st half', rep(rows.filter(r => r.t < mid), ''), '→', rep(K.filter(r => r.t < mid), ''), '| 2nd half', rep(rows.filter(r => r.t >= mid), ''), '→', rep(K.filter(r => r.t >= mid), '')); } }
