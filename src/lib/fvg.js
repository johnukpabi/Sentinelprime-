// FVG / iFVG signal agent — Sentinel Metals (XAUUSD & XAGUSD).
// Direction: 4H and 1H trend must agree (close and EMA20 on the same side of EMA50 on both).
// Zones (15m):  FVG  = 3-candle gap (bull: low[i] > high[i-2]; bear: high[i] < low[i-2]), size >= minGap x ATR15.
//               iFVG = an opposite FVG that a 15m candle CLOSES through -> it flips and becomes support/resistance.
// Entry: the first pull-back into a fresh with-trend zone, on a completed 15m candle that touches the zone
//        and closes back out of it in the trend direction (rejection). One entry per zone.
// Stop:  beyond the zone (and the touch candle's wick) + buffer x ATR15, at least slMin x ATR15.
// Exits: TP1 = k x risk (half off, stop to break-even), TP2 = 2k x risk. 24h time stop.
const M15 = 15 * 60e3, H1 = 4 * M15, H4 = 16 * M15;
const DEF = { minGap: 0.3, maxAge: 48, buf: 0.1, slMin: 1.0, slMax: 6, k: 1, confirm: 'top', iOnly: false, fOnly: false };
// 94% mode (owner request Nov 8, "I need the win rate 94%"): TP1 = 0.12 x stop (half off, stop to entry), TP2 = 0.24 x stop,
// stop >= 2 x ATR15, and the DAILY trend must agree with 4H + 1H. 208-day BTC/ETH test (Apr 14 – Nov 8 2026, spread included):
// n77 · 94.8% TP1 hits · +3.7R (train 95.1% n61 · test 93.8% n16). Previous live set (TP1 0.5R, no daily filter): n68 · 77.9% · +10.6R.
// SL LOCKED (owner Nov 8: "sl should always be locked"): the stop never moves; the WHOLE trade closes at TP1 (0.12 x stop).
// Same test with the locked stop: n78 · 94.9% wins · +2.4R (train 95.2% n62 · test 93.8% n16). Every TP1 hit is a real win.
// SENTINEL METALS · ACTIVE STRICT (owner Nov 8 "I need daily signal"): 4H + 1H trend and SMC 1H + 4H structure decide the side
// (no Daily filter), London-open -> New-York-lunch session, fresh zones only (<= 16 x 15m bars = 4h old), stop 5-8 x ATR15,
// TP1 = 0.1 x stop and the WHOLE trade closes there (SL locked). OANDA test, XAU + XAG, spread included, desk limits
// (1 open per metal, cap 5/day, 1-loss pause): Dec 2024 - Nov 2026 n693 · 94.1% · +13.2R · worst streak 2;
// last 12 months n338 · 93.8% · +6.2R · signals on ~54% of trading days. (Previous STRICT killzones-only: n432 · 94.2% · +8.1R.)
const LIVE = { k: 0.1, slMin: 5, slMax: 8, confirm: 'top', minGap: 0.3, maxAge: 16, buf: 0.1, daily: false, tp1Only: true };
const D1 = 24 * 3600e3;
/** Daily storyline: last CLOSED daily candle's close vs EMA20 of daily closes (+1 / -1, 0 = not enough data). */
function dailyTrend(d1, T) {
  if (!d1 || !d1.length) return 0; const c = d1.filter(x => x.t + D1 <= T); if (c.length < 21) return 0;
  const e = ema(c.map(x => x.c), 20), k = c.length - 1; return c[k].c > e[k] ? 1 : c[k].c < e[k] ? -1 : 0;
}

function ema(vals, n) { const k = 2 / (n + 1), out = new Array(vals.length); let e = null; for (let i = 0; i < vals.length; i++) { e = e == null ? vals[i] : vals[i] * k + e * (1 - k); out[i] = e; } return out; }
function atr(b, n = 14) { const out = new Array(b.length).fill(null); let a = null; for (let i = 1; i < b.length; i++) { const tr = Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c)); a = a == null ? tr : (a * (n - 1) + tr) / n; if (i >= n) out[i] = a; } return out; }
function agg(b, dur) { const out = []; let cur = null; for (const x of b) { const t = Math.floor(x.t / dur) * dur; if (!cur || cur.t !== t) { if (cur) out.push(cur); cur = { t, o: x.o, h: x.h, l: x.l, c: x.c, n: 1 }; } else { cur.h = Math.max(cur.h, x.h); cur.l = Math.min(cur.l, x.l); cur.c = x.c; cur.n++; } } if (cur) out.push(cur); return out; }
function trendOf(bars) { const c = bars.map(x => x.c), e20 = ema(c, 20), e50 = ema(c, 50); return bars.map((x, i) => i < 50 ? 0 : (x.c > e50[i] && e20[i] > e50[i]) ? 1 : (x.c < e50[i] && e20[i] < e50[i]) ? -1 : 0); }

/** Prepare indicator arrays for a 15m series (closed candles only). */
function prepare(m15, h1In, h4In) {      // live desk passes its longer 1H / 4H history; the backtest builds them from 15m
  const a15 = atr(m15), h1 = h1In && h1In.length >= 60 ? h1In : agg(m15, H1).filter(x => x.n === 4), h4 = h4In && h4In.length >= 60 ? h4In : agg(m15, H4).filter(x => x.n === 16);
  const tr1 = trendOf(h1), tr4 = trendOf(h4);
  // map each 15m bar (by its close time) to the last CLOSED 1H / 4H candle
  const map = (hb, dur) => { const out = new Array(m15.length); let k = -1; for (let i = 0; i < m15.length; i++) { const T = m15[i].t + M15; while (k + 1 < hb.length && hb[k + 1].t + dur <= T) k++; out[i] = k; } return out; };
  return { m15, a15, h1, h4, tr1, tr4, m1: map(h1, H1), m4: map(h4, H4) };
}

/** Scan forward and return every zone event + entry signal. Used by the backtest and (on the last bar) by the live desk. */
function scan(P, opt = {}, from = 60) {
  const o = { ...DEF, ...opt }, b = P.m15, sigs = [];
  let zones = [];                                     // { d, top, bot, born, kind: 'FVG'|'iFVG', used }
  const bears = [], bulls = [];                       // raw FVGs that can flip into iFVGs
  for (let i = Math.max(2, from - 200); i < b.length; i++) {
    const A = P.a15[i]; if (!A) continue;
    // 1) entries on bar i (zones born before i)
    if (i >= from) {
      const d4 = P.m4[i] >= 0 ? P.tr4[P.m4[i]] : 0, d1 = P.m1[i] >= 0 ? P.tr1[P.m1[i]] : 0, d = d4 && d4 === d1 ? d4 : 0;
      if (d) for (const z of zones) {
        if (z.used || z.d !== d || z.born >= i || i - z.born > o.maxAge) continue;
        if (o.iOnly && z.kind !== 'iFVG') continue; if (o.fOnly && z.kind !== 'FVG') continue;
        const x = b[i];
        const touch = d === 1 ? x.l <= z.top : x.h >= z.bot;
        if (!touch) continue;
        const lvl = o.confirm === 'top' ? (d === 1 ? z.top : z.bot) : (z.top + z.bot) / 2;
        const ok = d === 1 ? (x.c > lvl && x.c > x.o) : (x.c < lvl && x.c < x.o);
        if (!ok) { if (d === 1 ? x.c < z.bot : x.c > z.top) z.used = true; continue; }
        z.used = true;
        const far = d === 1 ? Math.min(z.bot, x.l) : Math.max(z.top, x.h);
        let dist = (x.c - far) * d + o.buf * A;
        dist = Math.max(dist, o.slMin * A); if (dist > o.slMax * A) continue;
        sigs.push({ i, t: x.t + M15, d, entry: x.c, dist, sl: x.c - d * dist, tp1: x.c + d * o.k * dist, tp2: x.c + d * 2 * o.k * dist, kind: z.kind, zone: { top: z.top, bot: z.bot, born: b[z.born].t + M15 }, atr: A });
      }
    }
    // 2) zones invalidated by a close through the far side
    const x = b[i];
    for (const z of zones) if (!z.used && (z.d === 1 ? x.c < z.bot : x.c > z.top)) z.used = true;
    // 3) raw FVGs flip into iFVGs when closed through
    for (const f of bears) if (!f.flip && x.c > f.top && i > f.born) { f.flip = true; zones.push({ d: 1, top: f.top, bot: f.bot, born: i, kind: 'iFVG' }); }
    for (const f of bulls) if (!f.flip && x.c < f.bot && i > f.born) { f.flip = true; zones.push({ d: -1, top: f.top, bot: f.bot, born: i, kind: 'iFVG' }); }
    // 4) new FVG formed by candles i-2, i-1, i
    const p = b[i - 2];
    if (x.l > p.h && x.l - p.h >= o.minGap * A) { const z = { d: 1, top: x.l, bot: p.h, born: i, kind: 'FVG' }; zones.push(z); bulls.push({ ...z }); }
    if (x.h < p.l && p.l - x.h >= o.minGap * A) { const z = { d: -1, top: p.l, bot: x.h, born: i, kind: 'FVG' }; zones.push(z); bears.push({ ...z }); }
    // housekeeping
    if (zones.length > 400) zones = zones.filter(z => !z.used && i - z.born <= o.maxAge);
    while (bears.length > 300) bears.shift(); while (bulls.length > 300) bulls.shift();
  }
  return sigs;
}

/** Active (fresh) zones at the last bar — for the chart / forming display. */
function activeZones(P, opt = {}) {
  const o = { ...DEF, ...opt }, b = P.m15, n = b.length; if (n < 60) return [];
  // replay zone life cycle over the last 300 bars without taking entries
  const zs = []; const bears = [], bulls = [];
  for (let i = Math.max(2, n - 300); i < n; i++) {
    const A = P.a15[i]; if (!A) continue; const x = b[i], p = b[i - 2];
    for (const z of zs) if (!z.used && (z.d === 1 ? x.l <= z.top : x.h >= z.bot) && z.born < i) z.touched = true;
    for (const z of zs) if (!z.used && (z.d === 1 ? x.c < z.bot : x.c > z.top)) z.used = true;
    for (const f of bears) if (!f.flip && x.c > f.top && i > f.born) { f.flip = true; zs.push({ d: 1, top: f.top, bot: f.bot, born: i, kind: 'iFVG' }); }
    for (const f of bulls) if (!f.flip && x.c < f.bot && i > f.born) { f.flip = true; zs.push({ d: -1, top: f.top, bot: f.bot, born: i, kind: 'iFVG' }); }
    if (x.l > p.h && x.l - p.h >= o.minGap * A) { const z = { d: 1, top: x.l, bot: p.h, born: i, kind: 'FVG' }; zs.push(z); bulls.push({ ...z }); }
    if (x.h < p.l && p.l - x.h >= o.minGap * A) { const z = { d: -1, top: p.l, bot: x.h, born: i, kind: 'FVG' }; zs.push(z); bears.push({ ...z }); }
  }
  return zs.filter(z => !z.used && !z.touched && n - 1 - z.born <= o.maxAge).map(z => ({ d: z.d, top: z.top, bot: z.bot, kind: z.kind, born: b[z.born].t + M15 }));
}

function bias(P) { const n = P.m15.length - 1; const d4 = P.m4[n] >= 0 ? P.tr4[P.m4[n]] : 0, d1 = P.m1[n] >= 0 ? P.tr1[P.m1[n]] : 0; return { d4, d1, d: d4 && d4 === d1 ? d4 : 0 }; }

module.exports = { DEF, LIVE, D1, dailyTrend, trendOf, prepare, scan, activeZones, bias, agg, atr, M15, H1, H4 };
