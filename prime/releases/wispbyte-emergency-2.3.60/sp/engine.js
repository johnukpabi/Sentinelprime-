/* SENTINEL PRIVATE — runs Summy's C++ scanner engine (scanner.cpp). Compiles it once on the server if g++ exists;
   otherwise uses the identical maths below (same formulas, line for line). Shares nothing with Prime. */
const fs = require('fs'), path = require('path'), { execFile, spawn } = require('child_process');
let BIN = null, mode = 'js', why = 'not built yet';
function build(dataDir) {
  return new Promise(res => {
    const src = path.join(__dirname, 'scanner.cpp'), out = path.join(dataDir, 'sp-scanner');
    let h = ''; try { h = require('crypto').createHash('md5').update(fs.readFileSync(src)).digest('hex'); if (fs.existsSync(out) && fs.readFileSync(out + '.md5', 'utf8') === h) { BIN = out; mode = 'cpp'; why = 'C++ engine ready'; return res(mode); } } catch (e) { }   /* v1.9.69 no rebuild on every restart */
    execFile('nice', ['-n', '19', 'g++', '-O2', '-std=c++17', '-o', out, src], { timeout: 180000 }, err => {
      if (err) { mode = 'js'; why = 'no C++ compiler on this server — same maths in JavaScript'; }
      else { BIN = out; mode = 'cpp'; why = 'C++ engine compiled'; try { fs.writeFileSync(out + '.md5', h); } catch (e) { } }
      res(mode);
    });
  });
}
function ema(x, n) { const o = new Array(x.length).fill(0); if (!x.length) return o; const k = 2 / (n + 1); o[0] = x[0]; for (let i = 1; i < x.length; i++) o[i] = x[i] * k + o[i - 1] * (1 - k); return o; }
function rsiW(c, n) { const o = new Array(c.length).fill(50); let g = 0, l = 0; for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1], u = d > 0 ? d : 0, w = d < 0 ? -d : 0; if (i <= n) { g += u / n; l += w / n; } else { g = (g * (n - 1) + u) / n; l = (l * (n - 1) + w) / n; } o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } return o; }
function zs(c, n) { if (c.length < n) return 0; let s = 0, q = 0; for (let i = c.length - n; i < c.length; i++) { s += c[i]; q += c[i] * c[i]; } const m = s / n, sd = Math.sqrt(Math.max(q / n - m * m, 0)); return sd > 0 ? (c[c.length - 1] - m) / sd : 0; }
function analyseJS(sym, tf, B) {
  const n = B.length; if (n < 60) return { sym, tf, err: 'need 60 bars' };
  const c = B.map(b => b[4]), h = B.map(b => b[2]), l = B.map(b => b[3]), v = B.map(b => b[5]);
  let atr = 0, trS = 0, pS = 0, mS = 0, adx = 0;
  for (let i = 1; i < n; i++) { const tr = Math.max(h[i] - l[i], Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1])); atr = i < 15 ? (atr * (i - 1) + tr) / i : (atr * 13 + tr) / 14;
    const up = h[i] - h[i - 1], dn = l[i - 1] - l[i], pdm = up > dn && up > 0 ? up : 0, mdm = dn > up && dn > 0 ? dn : 0; trS = trS - trS / 14 + tr; pS = pS - pS / 14 + pdm; mS = mS - mS / 14 + mdm;
    const pdi = trS ? 100 * pS / trS : 0, mdi = trS ? 100 * mS / trS : 0, dx = pdi + mdi ? 100 * Math.abs(pdi - mdi) / (pdi + mdi) : 0; adx = adx + (dx - adx) / 14; }
  const r = rsiW(c, 14), e8 = ema(c, 8), e21 = ema(c, 21), e55 = ema(c, 55), L = n - 1;
  const align = e8[L] > e21[L] && e21[L] > e55[L] ? 1 : e8[L] < e21[L] && e21[L] < e55[L] ? -1 : 0;
  let hi20 = -1e300, lo20 = 1e300; for (let i = n - 21; i < L; i++) { hi20 = Math.max(hi20, h[i]); lo20 = Math.min(lo20, l[i]); }
  let va = 0; for (let i = n - 21; i < L; i++) va += v[i]; va /= 20; const vr = va > 0 ? v[L] / va : 1;
  const roc = atr > 0 ? (c[L] - c[L - 6]) / atr : 0, dir = roc > 0 ? 1 : roc < 0 ? -1 : 0;
  let s = Math.min(3, Math.abs(roc) * 0.75) + Math.min(2, Math.max(0, (adx - 15) / 10)) + (align === dir && dir !== 0 ? 2 : 0) + Math.min(1.5, Math.max(0, vr - 1));
  const brk = dir > 0 ? c[L] > hi20 : dir < 0 ? c[L] < lo20 : false; s += brk ? 1 : 0; const rr = dir > 0 ? r[L] : 100 - r[L]; s += rr >= 55 && rr <= 78 ? 0.5 : 0; s = Math.min(10, s);
  let div = 0; const ph = [], pl = [];
  for (let i = n - 40; i + 3 < n; i++) { let isH = true, isL = true; for (let k = 1; k <= 3; k++) { if (h[i] <= h[i - k] || h[i] < h[i + k]) isH = false; if (l[i] >= l[i - k] || l[i] > l[i + k]) isL = false; } if (isH) ph.push(i); if (isL) pl.push(i); }
  if (ph.length >= 2) { const a = ph[ph.length - 2], b = ph[ph.length - 1]; if (h[b] > h[a] && r[b] < r[a] - 2) div = -1; }
  if (pl.length >= 2) { const a = pl[pl.length - 2], b = pl[pl.length - 1]; if (l[b] < l[a] && r[b] > r[a] + 2 && (div === 0 || !ph.length || b > ph[ph.length - 1])) div = 1; }
  let sm = 0, sq = 0; for (let i = n - 20; i < n; i++) { sm += c[i]; sq += c[i] * c[i]; } const mu = sm / 20, sd = Math.sqrt(Math.max(sq / 20 - mu * mu, 0)), bbw = mu > 0 ? 400 * sd / mu : 0;
  const R = (x, d) => +(+x).toFixed(d); let m48 = 0, s48 = 0; { let a = 0, q = 0; for (let i = n - 48; i < n; i++) { a += c[i]; q += c[i] * c[i]; } m48 = a / 48; s48 = Math.sqrt(Math.max(q / 48 - m48 * m48, 0)); }
  return { sym, tf, t: B[L][0], close: c[L], atr, atr_pct: R(c[L] > 0 ? 100 * atr / c[L] : 0, 4), rsi: R(r[L], 2), adx: R(adx, 2), z20: R(zs(c, 20), 3), z48: R(zs(c, 48), 3), ema_align: align, mom_score: R(s, 2), mom_dir: dir, div, vol_ratio: R(vr, 3), bb_width: R(bbw, 4), hi20, lo20, ema21: e21[L], ema55: e55[L], m48, sd48: s48 };
}
/* series: [{sym, tf, bars:[[t,o,h,l,c,v],...]}] -> results in the same order */
function scan(series) {
  if (mode !== 'cpp' || !BIN) return Promise.resolve(series.map(s => analyseJS(s.sym, s.tf, s.bars)));
  return new Promise(res => {
    let out = '', done = false; const p = spawn(BIN, [], { stdio: ['pipe', 'pipe', 'ignore'] });
    const fall = () => { if (done) return; done = true; res(series.map(s => analyseJS(s.sym, s.tf, s.bars))); };
    const t = setTimeout(() => { try { p.kill(); } catch (e) { } fall(); }, 20000);
    p.stdout.on('data', d => { out += d; }); p.on('error', () => { clearTimeout(t); fall(); });
    p.on('close', () => { clearTimeout(t); if (done) return; done = true; try { const L = out.trim().split('\n').map(x => JSON.parse(x)); res(L.length === series.length ? L : series.map(s => analyseJS(s.sym, s.tf, s.bars))); } catch (e) { res(series.map(s => analyseJS(s.sym, s.tf, s.bars))); } });
    p.stdin.on('error', () => {});
    for (const s of series) { p.stdin.write(`S ${s.sym} ${s.tf} ${s.bars.length}\n`); for (const b of s.bars) p.stdin.write(`${b[0]} ${b[1]} ${b[2]} ${b[3]} ${b[4]} ${b[5]}\n`); }
    p.stdin.end();
  });
}
module.exports = { build, scan, analyseJS, status: () => ({ mode, why }) };
