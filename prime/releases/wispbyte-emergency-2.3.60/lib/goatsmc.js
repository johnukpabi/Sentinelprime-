/* v2.3.30 John · OBSIDIAN X-RAY 98 — the real-candle reader that sits beside the AI vision.
   For the market the screenshots show, it reads that timeframe's REAL candles and finds:
   swing structure (BOS / CHoCH), advanced FVGs (displacement-only, ≥ 0.15 ATR, fresh / tested, filled ones dropped),
   iFVGs (a gap price CLOSED through — it flips role: a broken bull gap becomes bearish resistance and the reverse; an iFVG
   dies when price closes back through it), liquidity sweeps, premium / discount, EMA 50/200 trend, and the side it supports. */
'use strict';

function atrOf(b, n) {
  const tr = []; for (let i = 1; i < b.length; i++) tr.push(Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c)));
  const s = tr.slice(-n); return s.length ? s.reduce((a, x) => a + x, 0) / s.length : 0;
}
function ema(b, n) { if (b.length < n) return null; let e = b.slice(0, n).reduce((a, x) => a + x.c, 0) / n; const k = 2 / (n + 1); for (let i = n; i < b.length; i++) e = b[i].c * k + e * (1 - k); return e; }

function read(bars) {
  if (!Array.isArray(bars) || bars.length < 40) return null;
  const b = bars.slice(-320), N = b.length, last = b[N - 1], px = last.c, A = atrOf(b, 14) || Math.abs(px) * 1e-4;
  const avgBody = b.slice(-60).reduce((a, x) => a + Math.abs(x.c - x.o), 0) / Math.min(60, N) || A * 0.5;

  /* swings (2-bar fractal) + structure: close beyond the last swing = BOS; against the running trend = CHoCH */
  const sh = [], sl = [];
  for (let i = 2; i < N - 2; i++) {
    if (b[i].h > b[i - 1].h && b[i].h > b[i - 2].h && b[i].h >= b[i + 1].h && b[i].h >= b[i + 2].h) sh.push({ i, p: b[i].h });
    if (b[i].l < b[i - 1].l && b[i].l < b[i - 2].l && b[i].l <= b[i + 1].l && b[i].l <= b[i + 2].l) sl.push({ i, p: b[i].l });
  }
  let dir = 0, ev = null, hi = null, lo = null, si = 0, li = 0;
  for (let i = 0; i < N; i++) {
    while (si < sh.length && sh[si].i + 2 <= i) { hi = sh[si]; si++; }
    while (li < sl.length && sl[li].i + 2 <= i) { lo = sl[li]; li++; }
    if (hi && b[i].c > hi.p) { ev = { k: dir < 0 ? 'CHoCH' : 'BOS', d: 1, i, lvl: hi.p }; dir = 1; hi = null; }
    else if (lo && b[i].c < lo.p) { ev = { k: dir > 0 ? 'CHoCH' : 'BOS', d: -1, i, lvl: lo.p }; dir = -1; lo = null; }
  }

  /* advanced FVG + iFVG */
  const gaps = [];
  for (let i = 2; i < N; i++) {
    const a = b[i - 2], m = b[i - 1], c = b[i], body = Math.abs(m.c - m.o), disp = body >= Math.max(avgBody * 1.3, (m.h - m.l) * 0.55);
    if (c.l > a.h && c.l - a.h >= A * 0.15 && disp && m.c > m.o) gaps.push({ d: 1, bot: a.h, top: c.l, i });
    if (c.h < a.l && a.l - c.h >= A * 0.15 && disp && m.c < m.o) gaps.push({ d: -1, bot: c.h, top: a.l, i });
  }
  const fvg = [], ifvg = [];
  for (const g of gaps) {
    let st = 'fresh', inv = null, dead = false;
    for (let j = g.i + 1; j < N; j++) {
      const x = b[j];
      if (!inv) {
        if (g.d > 0) { if (x.c < g.bot) inv = j; else if (x.l <= g.top) st = 'tested'; }
        else { if (x.c > g.top) inv = j; else if (x.h >= g.bot) st = 'tested'; }
      } else {   /* now an iFVG with the opposite role — it dies if price closes back through it */
        if (g.d > 0 && x.c > g.top) { dead = true; break; }
        if (g.d < 0 && x.c < g.bot) { dead = true; break; }
      }
    }
    if (!inv) fvg.push({ d: g.d, bot: g.bot, top: g.top, st, age: N - 1 - g.i });
    else if (!dead) ifvg.push({ d: -g.d, bot: g.bot, top: g.top, age: N - 1 - inv });
  }
  const near = z => Math.abs((z.top + z.bot) / 2 - px);
  const keep = L => L.filter(z => near(z) <= A * 6).sort((p, q) => near(p) - near(q)).slice(0, 4);
  const F = keep(fvg), I = keep(ifvg);

  /* liquidity sweep in the last 6 candles */
  let sweep = 'none';
  const prevH = sh.filter(s => s.i < N - 6).slice(-3), prevL = sl.filter(s => s.i < N - 6).slice(-3);
  for (let j = N - 6; j < N; j++) {
    if (j < 0) continue;
    if (prevL.some(s => b[j].l < s.p && b[j].c > s.p)) sweep = 'lows';
    if (prevH.some(s => b[j].h > s.p && b[j].c < s.p)) sweep = 'highs';
  }
  const w = b.slice(-60), rH = Math.max(...w.map(x => x.h)), rL = Math.min(...w.map(x => x.l)), pos = rH > rL ? (px - rL) / (rH - rL) : 0.5;
  const zone = pos > 0.62 ? 'premium' : pos < 0.38 ? 'discount' : 'mid';
  const e50 = ema(b, 50), e200 = ema(b, 200), trend = e50 && e200 ? (px > e50 && e50 > e200 ? 1 : px < e50 && e50 < e200 ? -1 : 0) : e50 ? Math.sign(px - e50) : 0;

  /* the side this timeframe supports */
  const inZ = z => px >= z.bot - A * 0.25 && px <= z.top + A * 0.25;
  const supU = F.some(z => z.d > 0 && inZ(z)) || I.some(z => z.d > 0 && inZ(z)), supD = F.some(z => z.d < 0 && inZ(z)) || I.some(z => z.d < 0 && inZ(z));
  let sc = (ev ? ev.d * (ev.k === 'CHoCH' ? 1.5 : 2) : 0) + trend + (supU ? 1 : 0) - (supD ? 1 : 0) + (sweep === 'lows' ? 1 : sweep === 'highs' ? -1 : 0) + (zone === 'discount' ? 0.5 : zone === 'premium' ? -0.5 : 0);
  const bias = sc >= 2.5 ? 1 : sc <= -2.5 ? -1 : 0;
  /* 🐋 resting liquidity — swing highs / lows of the last 80 candles that price has NOT taken yet (stop pools the big players hunt) */
  const pools = [];
  for (const [L, d] of [[sh, 1], [sl, -1]]) for (const q of L) { if (q.i < N - 80) continue; let taken = false; for (let j = q.i + 1; j < N; j++) { if (d > 0 ? b[j].h > q.p : b[j].l < q.p) { taken = true; break; } } if (!taken && Math.abs(q.p - px) <= A * 4) pools.push({ d, p: q.p, i: q.i }); }
  pools.forEach(q => { q.eq = pools.some(o => o !== q && o.d === q.d && Math.abs(o.p - q.p) <= A * 0.12); });
  return { pools, px, atr: A, ev: ev ? { k: ev.k, d: ev.d, lvl: ev.lvl, ago: N - 1 - ev.i } : null, trend, sweep, zone, fvg: F, ifvg: I, bias, score: +sc.toFixed(1), n: N, last: last.t, rH, rL, swH: hi ? hi.p : null, swL: lo ? lo.p : null };
}

/* is there a live FVG / iFVG of side `d` holding this level? */
function zoneAt(r, d, lvl, pad) {
  if (!r) return null; const p = r.atr * (pad == null ? 0.35 : pad);
  const z = r.fvg.find(z => z.d === d && lvl >= z.bot - p && lvl <= z.top + p) || r.ifvg.find(z => z.d === d && lvl >= z.bot - p && lvl <= z.top + p);
  return z ? Object.assign({ kind: r.ifvg.includes(z) ? 'iFVG' : 'FVG' }, z) : null;
}
/* an opposite live gap sitting between entry and target blocks the path */
function blocker(r, d, entry, target) {
  if (!r || !(target > 0) || !(entry > 0)) return null; const lo = Math.min(entry, target), hi = Math.max(entry, target);
  const z = r.fvg.concat(r.ifvg).find(z => z.d === -d && z.bot > lo && z.top < hi);
  return z ? Object.assign({ kind: r.ifvg.includes(z) ? 'iFVG' : 'FVG' }, z) : null;
}
module.exports = { read, zoneAt, blocker };
