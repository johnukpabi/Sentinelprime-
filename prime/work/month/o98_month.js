// OBSIDIAN 98 × monthly + yearly — on every finished set-up, and on the set-ups the LIVE rules still take (4H + 1H, with the daily trend)
const fs = require('fs'), { feats } = require('./mfeat'), H = 36e5, D = 864e5;
const A = Object.values(JSON.parse(fs.readFileSync('/tmp/oe/hist.json', 'utf8'))).filter(x => ['TP', 'T1', 'SL'].includes(x.res) && x.al);
const ld = (s, g) => { try { return JSON.parse(fs.readFileSync(`/tmp/oe/c/${s}_${g}.json`, 'utf8')); } catch (e) { return null; } };
const ema = (v, n) => { if (v.length < n) return null; let e = v.slice(0, n).reduce((a, b) => a + b, 0) / n; const k = 2 / (n + 1); for (let i = n; i < v.length; i++) e = v[i] * k + e * (1 - k); return e; };
const rows = [];
for (const x of A) { const d1 = ld(x.sym, 'D'), h1 = ld(x.sym, 'H1'), mo = ld(x.sym, 'MO'); if (!d1 || !h1 || !mo) continue;
  const D1 = d1.filter(b => b.t + D <= x.al), H1 = h1.filter(b => b.t + H <= x.al); if (D1.length < 60 || !H1.length) continue;
  const px = H1[H1.length - 1].c; if (Math.abs(x.E - px) / px > 0.05) continue;
  const tr = (px - ema(D1.map(b => b.c), 50)) * x.side > 0, tf = String(x.tf).toLowerCase(), live = tr && tf !== '15m';
  const f = feats(mo, x.al, x.side, x.E, x.TP != null ? x.TP : x.P1); if (!f) continue; rows.push({ win: x.res !== 'SL', live, f }); }
for (const [nm, R] of [['ALL finished set-ups', rows], ['what the LIVE rules take now (4H+1H, with the daily trend)', rows.filter(r => r.live)]]) {
  const W = R.filter(r => r.win).length, L = R.length - W; console.log(`\n${nm}: ${W} won / ${L} lost (${(W * 100 / R.length).toFixed(1)}%)`);
  for (const k of Object.keys(R[0].f)) { const K = R.filter(r => r.f[k]), kw = K.filter(r => r.win).length, kl = K.length - kw;
    console.log('  keep only if', k.padEnd(48), `${kw}/${kl}`.padStart(9), (kw * 100 / (K.length || 1)).toFixed(1).padStart(6) + '%', '· wins cut', W - kw, '· losses removed', L - kl); } }
