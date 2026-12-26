'use strict';
/* SENTINEL PRIME · EYE OF RA — ADVANCED world-class detectors + features (research only).
   Built from professional/TradingView-grade systems research (2026-12-26):
   - ICT/SMC structure: BOS / CHoCH (close-only breaks of confirmed swings,
     displacement-filtered), order-block mitigation touches, equal-high/low
     liquidity raids, premium/discount location.
   - Wyckoff/Turtle-Soup: spring / upthrust false-break reclaim of a confirmed
     swing extreme after a 3-bar thrust, wick <= 0.5 ATR beyond.
   - Geometric patterns off confirmed pivots: double top/bottom neckline break,
     head & shoulders / inverse, converging-triangle breakout.
   - Hidden RSI divergence (continuation), OBV regular divergence (needs volume).
   - Volume climax reversal (range + volume z-score thrust that closes back).
   All causal: events fire only at/after the bar where the pattern is knowable
   (pivot confirm index respected; closes only for breaks).
   features(bars): Kaufman efficiency ratio, choppiness, ATR percentile,
   Bollinger/Keltner squeeze + release, Hull direction, rolling VWAP deviation
   (ATR units), volume z-score, stochastic RSI, CCI, swing-range location.
   Bars may carry v (volume) / tb (taker-buy volume); volume features are null
   when absent. */
const Core = require('./core');
const Ind = require('./indicators');
const PivotsM = require('./pivots');

const fin = (x) => Number.isFinite(x);
const bodyRatio = (b) => { const r = b.h - b.l; return r > 0 ? Math.abs(b.c - b.o) / r : 0; };
const hasVol = (bars) => bars.length > 50 && bars.reduce((n, b) => n + (fin(b.v) ? 1 : 0), 0) >= bars.length * 0.9;

function swingsAll(bars) {
  const { hs, ls } = PivotsM.pivots(bars, 5);
  return [...hs, ...ls].sort((a, b) => a.idx - b.idx);
}

/* ---------- ICT structure: BOS / CHoCH + order-block mitigation ---------- */
function structure(bars) {
  const N = bars.length;
  const sw = swingsAll(bars);
  const highs = [], lows = [];
  let p = 0;
  const events = [];
  let obs = [];
  let lastBreakH = -999, lastBreakL = -999;
  for (let i = 0; i < N; i++) {
    while (p < sw.length && sw[p].confirm <= i) {
      (sw[p].kind === 'H' ? highs : lows).push(sw[p]);
      p++;
    }
    // order-block mitigation / invalidation (bars after creation)
    for (const ob of obs) {
      if (ob.used || ob.dead || i <= ob.born) continue;
      if (i - ob.born > 100) { ob.dead = true; continue; }
      const b = bars[i];
      if (ob.side > 0) {
        if (b.c < ob.lo) { ob.dead = true; continue; }
        if (b.l <= ob.hi && b.h >= ob.lo) { events.push({ pattern: 'obMitigationBullish', index: i, side: 1, family: 'ict' }); ob.used = true; }
      } else {
        if (b.c > ob.hi) { ob.dead = true; continue; }
        if (b.h >= ob.lo && b.l <= ob.hi) { events.push({ pattern: 'obMitigationBearish', index: i, side: -1, family: 'ict' }); ob.used = true; }
      }
    }
    const H = highs[highs.length - 1], L = lows[lows.length - 1];
    if (H && i > 0 && bars[i].c > H.price && bars[i - 1].c <= H.price && bodyRatio(bars[i]) >= 0.4 && H.idx !== lastBreakH) {
      lastBreakH = H.idx;
      const downStruct = lows.length >= 2 && lows[lows.length - 1].price < lows[lows.length - 2].price;
      events.push({ pattern: downStruct ? 'chochBullish' : 'bosBullish', index: i, side: 1, family: 'ict' });
      let ob = -1;
      for (let j = i - 1; j >= Math.max(0, i - 20); j--) {
        if (bars[j].c < bars[j].o && (ob < 0 || bars[j].l < bars[ob].l)) ob = j;
      }
      if (ob >= 0) obs.push({ side: 1, lo: bars[ob].l, hi: bars[ob].h, born: i, used: false, dead: false });
    }
    if (L && i > 0 && bars[i].c < L.price && bars[i - 1].c >= L.price && bodyRatio(bars[i]) >= 0.4 && L.idx !== lastBreakL) {
      lastBreakL = L.idx;
      const upStruct = highs.length >= 2 && highs[highs.length - 1].price > highs[highs.length - 2].price;
      events.push({ pattern: upStruct ? 'chochBearish' : 'bosBearish', index: i, side: -1, family: 'ict' });
      let ob = -1;
      for (let j = i - 1; j >= Math.max(0, i - 20); j--) {
        if (bars[j].c > bars[j].o && (ob < 0 || bars[j].h > bars[ob].h)) ob = j;
      }
      if (ob >= 0) obs.push({ side: -1, lo: bars[ob].l, hi: bars[ob].h, born: i, used: false, dead: false });
    }
    if (obs.length > 40) obs = obs.filter((o) => !o.used && !o.dead);
  }
  return events;
}
/* ---------- equal highs/lows liquidity raids ---------- */
function equalRaids(bars, atr) {
  const N = bars.length;
  const sw = swingsAll(bars);
  const events = [];
  let p = 0;
  const highs = [], lows = [];
  let watches = [];
  for (let i = 0; i < N; i++) {
    while (p < sw.length && sw[p].confirm <= i) {
      const s = sw[p++];
      const a = atr[s.confirm];
      const tol = fin(a) && a > 0 ? 0.15 * a : 0;
      if (s.kind === 'H') {
        const prev = highs[highs.length - 1];
        if (prev && tol > 0 && Math.abs(s.price - prev.price) <= tol) {
          watches.push({ side: -1, hiLvl: Math.max(s.price, prev.price), loLvl: Math.min(s.price, prev.price), born: i, exp: i + 150 });
        }
        highs.push(s);
      } else {
        const prev = lows[lows.length - 1];
        if (prev && tol > 0 && Math.abs(s.price - prev.price) <= tol) {
          watches.push({ side: 1, hiLvl: Math.max(s.price, prev.price), loLvl: Math.min(s.price, prev.price), born: i, exp: i + 150 });
        }
        lows.push(s);
      }
    }
    const b = bars[i];
    let keep = [];
    for (const w of watches) {
      if (i > w.exp) continue;
      if (i <= w.born) { keep.push(w); continue; }
      if (w.side < 0 && b.h > w.hiLvl && b.c < w.loLvl) {
        events.push({ pattern: 'raidEqualHighsBearish', index: i, side: -1, family: 'ict' });
        continue;
      }
      if (w.side > 0 && b.l < w.loLvl && b.c > w.hiLvl) {
        events.push({ pattern: 'raidEqualLowsBullish', index: i, side: 1, family: 'ict' });
        continue;
      }
      keep.push(w);
    }
    watches = keep;
  }
  return events;
}

/* ---------- Wyckoff springs / upthrusts + turtle-soup reclaim ---------- */
function springs(bars, atr) {
  const N = bars.length;
  const sw = swingsAll(bars);
  const events = [];
  let p = 0, lastH = null, lastL = null;
  let usedH = -999, usedL = -999;
  for (let i = 0; i < N; i++) {
    while (p < sw.length && sw[p].confirm <= i) {
      const s = sw[p++];
      if (s.kind === 'H') lastH = s; else lastL = s;
    }
    const b = bars[i], a = atr[i];
    if (!fin(a) || a <= 0) continue;
    if (lastL && lastL.idx !== usedL && i >= 3 && b.l < lastL.price && b.c > lastL.price &&
        b.l >= lastL.price - 0.5 * a && bars[i - 1].c < bars[i - 3].c && bodyRatio(b) >= 0.25) {
      events.push({ pattern: 'springBullish', index: i, side: 1, family: 'wyckoff' });
      usedL = lastL.idx;
    }
    if (lastH && lastH.idx !== usedH && i >= 3 && b.h > lastH.price && b.c < lastH.price &&
        b.h <= lastH.price + 0.5 * a && bars[i - 1].c > bars[i - 3].c && bodyRatio(b) >= 0.25) {
      events.push({ pattern: 'upthrustBearish', index: i, side: -1, family: 'wyckoff' });
      usedH = lastH.idx;
    }
  }
  return events;
}

/* ---------- geometric patterns off confirmed pivots (watch-based) ---------- */
function geomWatches(bars, atr) {
  const N = bars.length;
  const sw = swingsAll(bars);
  const watches = [];
  const atrAt = (i) => { const a = atr[Math.min(i, N - 1)]; return fin(a) && a > 0 ? a : 0; };
  for (let k = 0; k + 2 < sw.length; k++) {
    const a = sw[k], m = sw[k + 1], c = sw[k + 2];
    if (a.kind === 'L' && m.kind === 'H' && c.kind === 'L') {
      const tol = 0.25 * atrAt(c.confirm);
      if (tol > 0 && Math.abs(c.price - a.price) <= tol && m.price > Math.max(a.price, c.price)) {
        watches.push({ pattern: 'doubleBottomBullish', side: 1, level: m.price, born: c.confirm, exp: Math.min(N - 1, c.confirm + 200) });
      }
    }
    if (a.kind === 'H' && m.kind === 'L' && c.kind === 'H') {
      const tol = 0.25 * atrAt(c.confirm);
      if (tol > 0 && Math.abs(c.price - a.price) <= tol && m.price < Math.min(a.price, c.price)) {
        watches.push({ pattern: 'doubleTopBearish', side: -1, level: m.price, born: c.confirm, exp: Math.min(N - 1, c.confirm + 200) });
      }
    }
  }
  for (let k = 0; k + 4 < sw.length; k++) {
    const s1 = sw[k], s2 = sw[k + 1], s3 = sw[k + 2], s4 = sw[k + 3], s5 = sw[k + 4];
    if (s1.kind === 'H' && s2.kind === 'L' && s3.kind === 'H' && s4.kind === 'L' && s5.kind === 'H') {
      const tol = 0.3 * atrAt(s3.confirm);
      if (tol > 0 && s3.price > s1.price + 0.2 * atrAt(s3.confirm) && s3.price > s5.price &&
          Math.abs(s5.price - s1.price) <= tol && Math.abs(s4.price - s2.price) <= 0.5 * atrAt(s3.confirm)) {
        watches.push({ pattern: 'headShouldersBearish', side: -1, level: Math.min(s2.price, s4.price), born: s5.confirm, exp: Math.min(N - 1, s5.confirm + 200) });
      }
    }
    if (s1.kind === 'L' && s2.kind === 'H' && s3.kind === 'L' && s4.kind === 'H' && s5.kind === 'L') {
      const tol = 0.3 * atrAt(s3.confirm);
      if (tol > 0 && s3.price < s1.price - 0.2 * atrAt(s3.confirm) && s3.price < s5.price &&
          Math.abs(s5.price - s1.price) <= tol && Math.abs(s4.price - s2.price) <= 0.5 * atrAt(s3.confirm)) {
        watches.push({ pattern: 'inverseHeadShouldersBullish', side: 1, level: Math.max(s2.price, s4.price), born: s5.confirm, exp: Math.min(N - 1, s5.confirm + 200) });
      }
    }
  }
  watches.sort((x, y) => x.born - y.born);
  const events = [];
  let wi = 0;
  const active = [];
  for (let i = 0; i < N; i++) {
    while (wi < watches.length && watches[wi].born <= i) active.push(watches[wi++]);
    for (let j = active.length - 1; j >= 0; j--) {
      const w = active[j];
      if (i > w.exp) { active.splice(j, 1); continue; }
      const hit = w.side > 0 ? bars[i].c > w.level : bars[i].c < w.level;
      if (hit) {
        events.push({ pattern: w.pattern, index: i, side: w.side, family: 'geom' });
        active.splice(j, 1);
      }
    }
  }
  return events;
}

/* ---------- converging triangle breakout ---------- */
function triangles(bars) {
  const N = bars.length;
  const sw = swingsAll(bars);
  const highs = [], lows = [];
  let p = 0, lastKey = '';
  const events = [];
  for (let i = 0; i < N; i++) {
    while (p < sw.length && sw[p].confirm <= i) {
      const s = sw[p++];
      (s.kind === 'H' ? highs : lows).push(s);
    }
    if (highs.length < 3 || lows.length < 3 || i < 1) continue;
    const h = highs.slice(-3), l = lows.slice(-3);
    const falling = h[0].price > h[1].price && h[1].price > h[2].price;
    const rising = l[0].price < l[1].price && l[1].price < l[2].price;
    if (!falling || !rising) continue;
    if (!(h[2].price - l[2].price < h[0].price - l[0].price)) continue;
    const key = h[2].idx + ':' + l[2].idx;
    if (bars[i].c > h[2].price && bars[i - 1].c <= h[2].price && bodyRatio(bars[i]) >= 0.5 && key !== lastKey) {
      events.push({ pattern: 'triangleBreakBullish', index: i, side: 1, family: 'geom' });
      lastKey = key;
    } else if (bars[i].c < l[2].price && bars[i - 1].c >= l[2].price && bodyRatio(bars[i]) >= 0.5 && key !== lastKey) {
      events.push({ pattern: 'triangleBreakBearish', index: i, side: -1, family: 'geom' });
      lastKey = key;
    }
  }
  return events;
}

/* ---------- hidden RSI divergence + OBV regular divergence ---------- */
function pivotDivergences(bars) {
  const N = bars.length;
  const sw = swingsAll(bars);
  const events = [];
  const rsi = Ind.rsi(bars, 14);
  const vol = hasVol(bars);
  let obv = null;
  if (vol) {
    obv = new Array(N).fill(0);
    for (let i = 1; i < N; i++) {
      const d = bars[i].c > bars[i - 1].c ? bars[i].v : bars[i].c < bars[i - 1].c ? -bars[i].v : 0;
      obv[i] = obv[i - 1] + (fin(d) ? d : 0);
    }
  }
  const hs = sw.filter((s) => s.kind === 'H');
  const ls = sw.filter((s) => s.kind === 'L');
  for (let k = 1; k < ls.length; k++) {
    const a = ls[k - 1], b = ls[k];
    const ra = rsi[a.idx], rb = rsi[b.idx];
    if (fin(ra) && fin(rb)) {
      if (b.price > a.price && rb < ra && ra > 40) events.push({ pattern: 'hiddenDivBullish', index: b.confirm, side: 1, family: 'divergence' });
      if (obv && b.price < a.price && obv[b.idx] > obv[a.idx]) events.push({ pattern: 'obvDivBullish', index: b.confirm, side: 1, family: 'volume' });
    }
  }
  for (let k = 1; k < hs.length; k++) {
    const a = hs[k - 1], b = hs[k];
    const ra = rsi[a.idx], rb = rsi[b.idx];
    if (fin(ra) && fin(rb)) {
      if (b.price < a.price && rb > ra && ra < 60) events.push({ pattern: 'hiddenDivBearish', index: b.confirm, side: -1, family: 'divergence' });
      if (obv && b.price > a.price && obv[b.idx] < obv[a.idx]) events.push({ pattern: 'obvDivBearish', index: b.confirm, side: -1, family: 'volume' });
    }
  }
  return events.filter((e) => e.index < N);
}

/* ---------- volume climax reversal ---------- */
function volZSeries(bars, w = 50) {
  const N = bars.length;
  const out = new Array(N).fill(null);
  if (!hasVol(bars)) return out;
  let s = 0, s2 = 0;
  for (let i = 0; i < N; i++) {
    const v = fin(bars[i].v) ? bars[i].v : 0;
    s += v; s2 += v * v;
    if (i >= w) { const vo = fin(bars[i - w].v) ? bars[i - w].v : 0; s -= vo; s2 -= vo * vo; }
    if (i >= w - 1) {
      const mean = s / w;
      const sd = Math.sqrt(Math.max(0, s2 / w - mean * mean));
      out[i] = sd > 0 ? (v - mean) / sd : 0;
    }
  }
  return out;
}

function climax(bars, atr, vz) {
  const events = [];
  if (!hasVol(bars)) return events;
  for (let i = 4; i < bars.length; i++) {
    const b = bars[i], a = atr[i], z = vz[i];
    if (!fin(a) || a <= 0 || z == null || z < 2.5) continue;
    const range = b.h - b.l, mid = (b.h + b.l) / 2;
    if (range < 1.8 * a) continue;
    if (bars[i - 1].c < bars[i - 4].c && b.c > b.o && b.c > mid) {
      events.push({ pattern: 'climaxBullish', index: i, side: 1, family: 'volume' });
    } else if (bars[i - 1].c > bars[i - 4].c && b.c < b.o && b.c < mid) {
      events.push({ pattern: 'climaxBearish', index: i, side: -1, family: 'volume' });
    }
  }
  return events;
}

function detectAll(bars) {
  const atr = Core.atr(bars, 14);
  const vz = volZSeries(bars);
  const ev = [
    ...structure(bars),
    ...equalRaids(bars, atr),
    ...springs(bars, atr),
    ...geomWatches(bars, atr),
    ...triangles(bars),
    ...pivotDivergences(bars),
    ...climax(bars, atr, vz),
  ];
  return ev.filter((e) => e.index >= 0 && e.index < bars.length).sort((x, y) => x.index - y.index);
}

/* ---------- advanced causal features ---------- */
function emaSimple(series, n) {
  const out = new Array(series.length).fill(null);
  const a = 2 / (n + 1);
  let prev = null;
  for (let i = 0; i < series.length; i++) {
    const x = series[i];
    if (!fin(x)) { out[i] = prev; continue; }
    prev = prev == null ? x : x * a + prev * (1 - a);
    out[i] = prev;
  }
  return out;
}

function features(bars) {
  const N = bars.length;
  const closes = bars.map((b) => b.c);
  const atr = Core.atr(bars, 14);
  const rsi = Ind.rsi(bars, 14);
  const vol = hasVol(bars);

  // Kaufman efficiency ratio (20)
  const er20 = new Array(N).fill(null);
  {
    const pref = [0];
    for (let i = 1; i < N; i++) pref.push(pref[i - 1] + Math.abs(closes[i] - closes[i - 1]));
    pref.push(pref[N - 1] + 0);
    for (let i = 20; i < N; i++) {
      const volSum = pref[i] - pref[i - 20];
      er20[i] = volSum > 0 ? Math.abs(closes[i] - closes[i - 20]) / volSum : null;
    }
  }
  // Choppiness index (14)
  const chop14 = new Array(N).fill(null);
  {
    const tr = new Array(N).fill(0);
    for (let i = 1; i < N; i++) tr[i] = Math.max(bars[i].h - bars[i].l, Math.abs(bars[i].h - closes[i - 1]), Math.abs(bars[i].l - closes[i - 1]));
    const pref = [0];
    for (let i = 0; i < N; i++) pref.push(pref[i] + tr[i]);
    for (let i = 14; i < N; i++) {
      let hi = -Infinity, lo = Infinity;
      for (let j = i - 13; j <= i; j++) { hi = Math.max(hi, bars[j].h); lo = Math.min(lo, bars[j].l); }
      const sumTR = pref[i + 1] - pref[i - 13];
      const range = hi - lo;
      chop14[i] = range > 0 && sumTR > 0 ? 100 * Math.log10(sumTR / range) / Math.log10(14) : null;
    }
  }
  // ATR percentile (100)
  const atrPct = new Array(N).fill(null);
  for (let i = 0; i < N; i++) {
    if (!fin(atr[i])) continue;
    const a0 = Math.max(0, i - 99);
    let below = 0, tot = 0;
    for (let j = a0; j <= i; j++) { if (!fin(atr[j])) continue; tot++; if (atr[j] < atr[i]) below++; }
    atrPct[i] = tot > 20 ? below / tot : null;
  }
  // Bollinger/Keltner squeeze + release (manual BB20 vs KC 1.5*ATR)
  const squeeze = new Array(N).fill(null);
  const squeezeRelease = new Array(N).fill(false);
  const bbWidth = new Array(N).fill(null);
  {
    const prefS = [0], prefS2 = [0];
    for (let i = 0; i < N; i++) { prefS.push(prefS[i] + closes[i]); prefS2.push(prefS2[i] + closes[i] * closes[i]); }
    for (let i = 19; i < N; i++) {
      const mean = (prefS[i + 1] - prefS[i - 19]) / 20;
      const sd = Math.sqrt(Math.max(0, (prefS2[i + 1] - prefS2[i - 19]) / 20 - mean * mean));
      bbWidth[i] = 4 * sd;
      squeeze[i] = fin(atr[i]) && atr[i] > 0 ? bbWidth[i] < 3 * atr[i] : null;
    }
    for (let i = 20; i < N; i++) {
      let was = false;
      for (let j = i - 10; j < i; j++) if (squeeze[j]) { was = true; break; }
      squeezeRelease[i] = was && squeeze[i] === false && bbWidth[i] != null && bbWidth[i - 1] != null && bbWidth[i] > bbWidth[i - 1];
    }
  }
  // Hull direction (55)
  const hullDir = new Array(N).fill(0);
  {
    const e1 = emaSimple(closes, 28), e2 = emaSimple(closes, 55);
    const tmp = closes.map((c, i) => (e1[i] != null && e2[i] != null ? 2 * e1[i] - e2[i] : null));
    const hull = emaSimple(tmp, 7);
    for (let i = 3; i < N; i++) {
      if (hull[i] == null || hull[i - 3] == null) continue;
      hullDir[i] = hull[i] > hull[i - 3] ? 1 : hull[i] < hull[i - 3] ? -1 : 0;
    }
  }
  // rolling VWAP deviation (50 bars, ATR units) + volume z
  const vz = volZSeries(bars);
  const vwapDev = new Array(N).fill(null);
  if (vol) {
    let sv = 0, svp = 0;
    for (let i = 0; i < N; i++) {
      const v = fin(bars[i].v) ? bars[i].v : 0;
      const tp = (bars[i].h + bars[i].l + bars[i].c) / 3;
      sv += v; svp += v * tp;
      if (i >= 50) { const vo = fin(bars[i - 50].v) ? bars[i - 50].v : 0; const tpo = (bars[i - 50].h + bars[i - 50].l + bars[i - 50].c) / 3; sv -= vo; svp -= vo * tpo; }
      if (i >= 49 && sv > 0 && fin(atr[i]) && atr[i] > 0) vwapDev[i] = (closes[i] - svp / sv) / atr[i];
    }
  }
  // stochastic RSI (14,3)
  const stochRSI = new Array(N).fill(null);
  for (let i = 13; i < N; i++) {
    let mn = Infinity, mx = -Infinity, ok = true;
    for (let j = i - 13; j <= i; j++) { if (!fin(rsi[j])) { ok = false; break; } mn = Math.min(mn, rsi[j]); mx = Math.max(mx, rsi[j]); }
    if (ok && mx > mn) {
      let s = 0, cnt = 0;
      for (let j = Math.max(13, i - 2); j <= i; j++) {
        let mn2 = Infinity, mx2 = -Infinity;
        for (let k = j - 13; k <= j; k++) { mn2 = Math.min(mn2, rsi[k]); mx2 = Math.max(mx2, rsi[k]); }
        if (mx2 > mn2) { s += (rsi[j] - mn2) / (mx2 - mn2); cnt++; }
      }
      stochRSI[i] = cnt ? s / cnt : null;
    }
  }
  // CCI (20)
  const cci = new Array(N).fill(null);
  {
    const tp = bars.map((b) => (b.h + b.l + b.c) / 3);
    for (let i = 19; i < N; i++) {
      let m = 0;
      for (let j = i - 19; j <= i; j++) m += tp[j];
      m /= 20;
      let md = 0;
      for (let j = i - 19; j <= i; j++) md += Math.abs(tp[j] - m);
      md /= 20;
      cci[i] = md > 0 ? (tp[i] - m) / (0.015 * md) : null;
    }
  }
  // swing-range location (premium/discount), causal by confirm
  const loc = new Array(N).fill(null);
  {
    const sw = swingsAll(bars).slice().sort((a, b) => a.confirm - b.confirm);
    let p = 0, lastH = null, lastL = null;
    for (let i = 0; i < N; i++) {
      while (p < sw.length && sw[p].confirm <= i) {
        const s = sw[p++];
        if (s.kind === 'H') lastH = s.price; else lastL = s.price;
      }
      if (lastH != null && lastL != null && lastH > lastL) {
        loc[i] = Math.max(0, Math.min(1, (closes[i] - lastL) / (lastH - lastL)));
      }
    }
  }
  return { er20, chop14, atrPct, squeeze, squeezeRelease, bbWidth, hullDir, vwapDev, volZ: vz, stochRSI, cci, loc, atr };
}

module.exports = { detectAll, features, structure, equalRaids, springs, geomWatches, triangles, pivotDivergences, climax, swingsAll, hasVol, volZSeries };
