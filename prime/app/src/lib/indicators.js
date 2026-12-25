// Indicator + Smart-Money primitives. Everything is computed once per series and is look-ahead free:
// every structure carries the bar index at which it became known, so the engine can evaluate any past bar.

function ema(v, n) { const k = 2 / (n + 1), o = new Float64Array(v.length); let e = v[0]; for (let i = 0; i < v.length; i++) { e = i ? v[i] * k + e * (1 - k) : v[0]; o[i] = e; } return o; }
function atrW(b, n = 14) {
  const o = new Float64Array(b.length), tr = new Float64Array(b.length); let a = 0;
  for (let i = 0; i < b.length; i++) {
    const t = i ? Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c)) : b[i].h - b[i].l;
    tr[i] = t; a = i < n ? (a * i + t) / (i + 1) : (a * (n - 1) + t) / n; o[i] = a;
  }
  return { atr: o, tr };
}
function rsiW(c, n = 14) {
  const o = new Float64Array(c.length).fill(50); let g = 0, l = 0;
  for (let i = 1; i < c.length; i++) {
    const d = c[i] - c[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0);
    if (i <= n) { g += up / n; l += dn / n; } else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; }
    o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l);
  }
  return o;
}
function supertrend(b, atr, mult = 3) {
  const n = b.length, line = new Float64Array(n), dir = new Int8Array(n);
  let fu = 0, fl = 0, d = 1;
  for (let i = 0; i < n; i++) {
    const hl2 = (b[i].h + b[i].l) / 2, bu = hl2 + mult * atr[i], bl = hl2 - mult * atr[i];
    if (i === 0) { fu = bu; fl = bl; }
    else {
      fu = (bu < fu || b[i - 1].c > fu) ? bu : fu;
      fl = (bl > fl || b[i - 1].c < fl) ? bl : fl;
      if (d === 1 && b[i].c < fl) d = -1; else if (d === -1 && b[i].c > fu) d = 1;
    }
    dir[i] = d; line[i] = d === 1 ? fl : fu;
  }
  return { line, dir };
}
function heikin(b) {
  const n = b.length, o = new Float64Array(n), c = new Float64Array(n), h = new Float64Array(n), l = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    c[i] = (b[i].o + b[i].h + b[i].l + b[i].c) / 4;
    o[i] = i ? (o[i - 1] + c[i - 1]) / 2 : (b[i].o + b[i].c) / 2;
    h[i] = Math.max(b[i].h, o[i], c[i]); l[i] = Math.min(b[i].l, o[i], c[i]);
  }
  return { o, h, l, c };
}
function trendOf(b, e, k = 5) {
  const t = new Int8Array(b.length);
  for (let i = 0; i < b.length; i++) {
    const s = i >= k ? e[i] - e[i - k] : 0;
    t[i] = b[i].c > e[i] && s > 0 ? 1 : b[i].c < e[i] && s < 0 ? -1 : 0;
  }
  return t;
}

// basic per-timeframe pack
function pack(b) {
  const c = b.map(x => x.c), e = ema(c, 20), { atr, tr } = atrW(b, 14);
  return { b, n: b.length, ema: e, atr, tr, rsi: rsiW(c, 14), trend: trendOf(b, e) };
}

// ── Smart Money structure on the execution timeframe
function smc(b, atr, L = 3) {
  const n = b.length, events = [], sweeps = [], swings = [];
  let sh = null, sl = null, state = 0;
  for (let j = 0; j < n; j++) {
    const p = j - L;                                      // pivot confirmed at j
    if (p >= L) {
      let isH = true, isL = true;
      for (let k = p - L; k <= p + L; k++) { if (k === p) continue; if (b[k].h >= b[p].h) isH = false; if (b[k].l <= b[p].l) isL = false; }
      if (isH) { sh = { i: p, known: j, price: b[p].h, broken: false, swept: false }; swings.push({ ...sh, type: 'H' }); }
      if (isL) { sl = { i: p, known: j, price: b[p].l, broken: false, swept: false }; swings.push({ ...sl, type: 'L' }); }
    }
    const x = b[j];
    if (sh && !sh.broken && x.c > sh.price) { events.push({ i: j, dir: 1, type: state === -1 ? 'CHoCH' : 'BOS', level: sh.price, from: sh.i }); state = 1; sh.broken = true; }
    else if (sl && !sl.broken && x.c < sl.price) { events.push({ i: j, dir: -1, type: state === 1 ? 'CHoCH' : 'BOS', level: sl.price, from: sl.i }); state = -1; sl.broken = true; }
    if (sh && !sh.broken && !sh.swept && x.h > sh.price && x.c < sh.price) { sweeps.push({ i: j, dir: -1, side: 'BSL', level: sh.price, ext: x.h }); sh.swept = true; }
    if (sl && !sl.broken && !sl.swept && x.l < sl.price && x.c > sl.price) { sweeps.push({ i: j, dir: 1, side: 'SSL', level: sl.price, ext: x.l }); sl.swept = true; }
  }
  // fair value gaps (+ inversion)
  const fvgs = [];
  for (let i = 2; i < n; i++) {
    const a = atr[i] || 1e-9;
    if (b[i].l > b[i - 2].h && b[i].l - b[i - 2].h >= 0.1 * a) fvgs.push({ i, dir: 1, top: b[i].l, bot: b[i - 2].h });
    if (b[i].h < b[i - 2].l && b[i - 2].l - b[i].h >= 0.1 * a) fvgs.push({ i, dir: -1, top: b[i - 2].l, bot: b[i].h });
  }
  const FWD = 400;
  for (const f of fvgs) {
    f.tap = f.fill = f.brk = f.ibrk = Infinity;
    for (let k = f.i + 1; k < Math.min(n, f.i + FWD); k++) {
      const x = b[k];
      if (f.dir === 1) {
        if (f.tap === Infinity && x.l <= f.top) f.tap = k;
        if (f.fill === Infinity && x.l <= f.bot) f.fill = k;
        if (f.brk === Infinity && x.c < f.bot) f.brk = k;
        if (f.brk !== Infinity && k > f.brk && x.c > f.top) { f.ibrk = k; break; }
      } else {
        if (f.tap === Infinity && x.h >= f.bot) f.tap = k;
        if (f.fill === Infinity && x.h >= f.top) f.fill = k;
        if (f.brk === Infinity && x.c > f.top) f.brk = k;
        if (f.brk !== Infinity && k > f.brk && x.c < f.bot) { f.ibrk = k; break; }
      }
    }
  }
  // order blocks: last opposite candle before a structure break
  const obs = [];
  for (const e of events) {
    for (let k = e.i - 1; k >= Math.max(0, e.i - 15); k--) {
      const bear = b[k].c < b[k].o, bull = b[k].c > b[k].o;
      if ((e.dir === 1 && bear) || (e.dir === -1 && bull)) {
        const ob = { i: e.i, src: k, dir: e.dir, top: b[k].h, bot: b[k].l, tap: Infinity, brk: Infinity };
        for (let m = e.i + 1; m < Math.min(n, e.i + FWD); m++) {
          if (ob.tap === Infinity && (e.dir === 1 ? b[m].l <= ob.top : b[m].h >= ob.bot)) ob.tap = m;
          if (e.dir === 1 ? b[m].c < ob.bot : b[m].c > ob.top) { ob.brk = m; break; }
        }
        obs.push(ob); break;
      }
    }
  }
  return { events, sweeps, swings, fvgs, obs };
}

// index of the last HTF bar fully closed at time T
function htfMap(m5, htf, dur, step = 300e3) {
  const out = new Int32Array(m5.length).fill(-1); let k = -1;
  for (let j = 0; j < m5.length; j++) {
    const T = m5[j].t + step;
    while (k + 1 < htf.length && htf[k + 1].t + dur <= T) k++;
    out[j] = k;
  }
  return out;
}

module.exports = { ema, atrW, rsiW, supertrend, heikin, trendOf, pack, smc, htfMap };
