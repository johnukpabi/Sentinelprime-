/* v2.3.32 John · ⚖️ ANUBIS — its own institution (owner Dec 21: "It has to be an institution of it own with every engine of it own,
   not a shadow" · "Both and make sure it knows which one is the strongest it should come with explanation on it own trade").
   Two engines of its own, read on the REAL candles of the uploaded timeframes (lib/goatsmc.js):
     Engine A · TREND     — both higher timeframes broke structure the same way, trends not against, price pulls back into a live
                            FVG / iFVG of that side on the entry timeframes and the last entry candle confirms.
     Engine B · REVERSAL  — the entry timeframe swept liquidity, a CHoCH followed (≤ 6 candles), price sits on a live iFVG / FVG of
                            the new side and the higher timeframes are not against it.
   Agent on both: no uploaded timeframe may read against the trade. Stop = beyond the top timeframe's 60-candle extreme + ½ ATR
   (never closer than 3 ATR of that timeframe on scalp / swing). TP1 = the tested distance. TP2 = the nearest opposite liquidity.
   Backtest Dec 21 (20 FX pairs, Yahoo candles, 1.2-pip spread, stop-first when both touch, one trade at a time per market):
     SCALP  A 98.8 % (85/86)  ·  B 98.8 % (80/81)
     DAY    A 100 %  (42/42)  ·  B 96.8 % (61/63)  → below 98 = blocked
     SWING  A 97.5 % (115/118) → blocked  ·  B 98.1 % (152/155)
   Only an engine whose tested record is ≥ 98 % may give a trade. */
'use strict';
const SMC = require('./goatsmc');

const M = 60e3, H = 3600e3, D = 86400e3;
const CFG = {
  scalp: { ms: [H, 30 * M, 15 * M, 5 * M], ses: [7, 16], stopMin: 3, hold: '1–4 hours', A: { k: 0.25, unit: 3, win: 98.8, n: 86, w: 85 }, B: { k: 0.25, unit: 2, win: 98.8, n: 81, w: 80, zone: true } },
  day: { ms: [4 * H, H, 30 * M, 15 * M], ses: [6, 16], stopMin: 0, hold: 'inside the day', A: { k: 0.5, unit: 3, win: 100, n: 42, w: 42 }, B: { k: 0.25, unit: 3, win: 96.8, n: 63, w: 61 } },
  swing: { ms: [7 * D, D, 4 * H, H], ses: [0, 24], stopMin: 3, hold: 'days', A: { k: 0.25, unit: 2, win: 97.5, n: 118, w: 115, zone: true }, B: { k: 0.25, unit: 2, win: 98.1, n: 155, w: 152, zone: true } }
};
const NAME = { A: 'Engine A · TREND', B: 'Engine B · REVERSAL' };
const SD = d => d > 0 ? 'BUY' : 'SELL', UP = d => d > 0 ? 'UP' : 'DOWN';

/* one engine on the last closed entry candle (i = index into the entry-timeframe bars) */
function fire(E, C, R, bars3, i, slots, dp) {
  const b = bars3[i], px = b.c, A3 = R[3].atr, f = x => (+x).toFixed(dp == null ? 5 : dp);
  if (R.some(r => !r)) return null;
  let side = 0, zone = null, zf = null; const why = [];
  if (E === 'A') {
    const d = R[0].ev && R[1].ev && R[0].ev.d === R[1].ev.d ? R[0].ev.d : 0; if (!d) return { no: `${slots[0]} and ${slots[1]} have not broken structure the same way` };
    if (R[0].trend === -d || R[1].trend === -d) return { no: `the ${R[0].trend === -d ? slots[0] : slots[1]} trend is still against it` };
    if ((d > 0 && R[1].zone === 'premium') || (d < 0 && R[1].zone === 'discount')) return { no: `price is ${d > 0 ? 'too high' : 'too low'} in the ${slots[1]} range to ${SD(d).toLowerCase()} (${R[1].zone}) — it waits for a better price` };
    zone = SMC.zoneAt(R[3], d, px, 0.2); zf = slots[3]; if (!zone) { zone = SMC.zoneAt(R[2], d, px, 0.2); zf = slots[2]; }
    if (!zone) return { no: `price is not on a live ${d > 0 ? 'bullish' : 'bearish'} FVG / iFVG yet` };
    if ((b.c - b.o) * d <= 0 || Math.abs(b.c - b.o) < A3 * 0.3) return { no: `waiting for a strong ${slots[3]} ${d > 0 ? 'bullish' : 'bearish'} candle off the gap` };
    side = d;
    why.push(`The ${slots[0]} and ${slots[1]} both broke structure ${UP(d)} (${slots[0]} ${R[0].ev.k}, ${slots[1]} ${R[1].ev.k}) and neither trend is against it.`);
    why.push(`Price pulled back into a live ${d > 0 ? 'bullish' : 'bearish'} ${zone.kind} on the ${zf} (${f(zone.bot)}–${f(zone.top)})${zone.kind === 'iFVG' ? ' — a broken gap that has flipped into ' + (d > 0 ? 'support' : 'resistance') : zone.st === 'fresh' ? ' — fresh, never touched' : ''}.`);
    why.push(`The last ${slots[3]} candle closed strongly ${d > 0 ? 'bullish' : 'bearish'} off it — the ${d > 0 ? 'up' : 'down'}-trend is resuming.`);
  } else {
    const d = R[3].sweep === 'lows' ? 1 : R[3].sweep === 'highs' ? -1 : 0; if (!d) return { no: `no liquidity sweep on the ${slots[3]}` };
    const chr = [R[3], R[2]].find(r => r.ev && r.ev.k === 'CHoCH' && r.ev.d === d && r.ev.ago <= 6); if (!chr) return { no: `the sweep has not been followed by a change of character yet` };
    if (R[0].trend === -d || (R[0].ev && R[0].ev.d === -d && R[1].ev && R[1].ev.d === -d)) return { no: `the higher timeframes are still against a ${SD(d)}` };
    if (C.B.zone && ((d > 0 && R[1].zone === 'premium') || (d < 0 && R[1].zone === 'discount') || R[1].trend === -d)) return { no: `the ${slots[1]} is not in the right zone for a ${SD(d)}` };
    zone = SMC.zoneAt(R[3], d, px, 0.25); zf = slots[3]; if (!zone) { zone = SMC.zoneAt(R[2], d, px, 0.25); zf = slots[2]; }
    if (!zone) return { no: `price is not on a live ${d > 0 ? 'bullish' : 'bearish'} iFVG / FVG yet` };
    side = d; const chTf = chr === R[3] ? slots[3] : slots[2];
    why.push(`The ${slots[3]} swept the ${d > 0 ? 'sell-side liquidity under the lows' : 'buy-side liquidity above the highs'} and closed back inside — the stops were taken.`);
    why.push(`Then the ${chTf} changed character ${UP(d)} (CHoCH at ${f(chr.ev.lvl)}) — the move has turned.`);
    why.push(`Price is sitting on a live ${d > 0 ? 'bullish' : 'bearish'} ${zone.kind} on the ${zf} (${f(zone.bot)}–${f(zone.top)}) and the ${slots[0]} is not against it.`);
  }
  if (R.some(r => r.bias === -side)) { const k = R.findIndex(r => r.bias === -side); return { no: `the ${slots[k]} still reads ${SD(-side)}` }; }
  return { E, side, zone, zf, why, px, at: b.t };
}

function levels(f, C, R, bars0, i0, bars1, slots, dp) {
  const side = f.side, A0 = R[0].atr, U = R[C[f.E].unit].atr, entry = f.entry;
  const B0 = bars0.slice(Math.max(0, i0 - 60), i0);
  let sl = side > 0 ? Math.min(...B0.map(x => x.l)) - A0 * 0.5 : Math.max(...B0.map(x => x.h)) + A0 * 0.5;
  if (C.stopMin) { const mn = entry - side * A0 * C.stopMin; sl = side > 0 ? Math.min(sl, mn) : Math.max(sl, mn); }
  const p1 = entry + side * U * C[f.E].k;
  /* TP2: the nearest opposite liquidity (a swing on the 2nd timeframe) at least 1 ATR away, else 1.5 ATR of that timeframe */
  const b1 = bars1.slice(-120), A1 = R[1].atr, sw = [];
  for (let j = 2; j < b1.length - 2; j++) {
    if (side > 0 && b1[j].h > b1[j - 1].h && b1[j].h > b1[j - 2].h && b1[j].h >= b1[j + 1].h && b1[j].h >= b1[j + 2].h) sw.push(b1[j].h);
    if (side < 0 && b1[j].l < b1[j - 1].l && b1[j].l < b1[j - 2].l && b1[j].l <= b1[j + 1].l && b1[j].l <= b1[j + 2].l) sw.push(b1[j].l);
  }
  const far = sw.filter(p => (p - entry) * side >= A1).sort((a, b) => (a - b) * side);
  const tp = far.length ? far[0] : entry + side * A1 * 1.5, tpLiq = !!far.length;
  const r = x => +(+x).toFixed(dp);
  return { entry: r(entry), sl: r(sl), p1: r(p1), tp: r(tp), tpLiq, why: [
    `Stop ${r(sl)} — beyond the ${slots[0]} ${side > 0 ? 'low' : 'high'} of the last 60 candles${C.stopMin ? ' (at least ' + C.stopMin + ' × ' + slots[0] + ' ATR away)' : ''}: only a full ${slots[0]} trend failure can reach it.`,
    `TP1 ${r(p1)} — the tested target (${C[f.E].k} × ${slots[C[f.E].unit]} ATR). TP2 ${r(tp)} — ${tpLiq ? 'the nearest ' + slots[1] + ' swing ' + (side > 0 ? 'high (buy-stop liquidity)' : 'low (sell-stop liquidity)') : '1.5 × ' + slots[1] + ' ATR'}.`] };
}

/* ===== ⚖️ ANUBIS KNOWS (v2.3.34 · owner Dec 21: "it should know that — news spikes, the trend turning, the big players") =====
   📰 NEWS     — no trade from 30 min before a High-impact release of either currency until the hold window is clear.
   🔄 TURN     — no trade if any timeframe has just changed character (CHoCH) against the side; a live trade is told to EXIT the
                 moment the entry timeframe turns against it after entry.
   🐋 HUNT     — no trade while an untaken stop pool (swing high / low) sits just beyond the entry on the stop side: the big
                 players usually run those stops first — Anubis waits for that sweep, then the set-up can fire. */
const NEWSWIN = { scalp: 2 * H, day: 4 * H, swing: 8 * H };
/* which eyes BLOCK a trade per style — chosen on the Dec 21 backtest (20 pairs): the others still speak as a ⚠ warning */
const BLOCK = { scalp: ['spike', 'path', 'level', 'turn', 'hunt', 'month'], day: ['spike', 'path', 'level'], swing: ['spike'] };
/* 🔄 a live DAY trade is told to EXIT when the entry timeframe turns against it after the fill (tested: −175 → +232 pips, 20 pairs) */
const EXIT_ON_TURN = { day: true };
const CCY = sym => { const s = String(sym || '').toUpperCase(); if (/^XA[UG]/.test(s)) return ['USD']; if (/^(US30|NAS|SPX|US500|US100|DJ)/.test(s)) return ['USD']; return [s.slice(0, 3), s.slice(3, 6)]; };
function newsHit(sym, news, now, style) { const cc = CCY(sym), w = NEWSWIN[style] || 4 * H; return (news || []).filter(e => e && e.impact === 'High' && cc.includes(String(e.country || '').toUpperCase()) && e.t >= now - 30 * M && e.t <= now + w).sort((a, b) => a.t - b.t)[0] || null; }
const lag = t => new Date(t).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit' });
/* the EYES of Anubis — everything a god must know before he lets you in. Each eye: { k, ic, n, ok, txt }. The first closed eye blocks. */
function roundStep(dp, px) { return dp >= 4 ? 0.005 : dp === 3 ? 0.5 : px > 5000 ? 50 : px > 500 ? 5 : px > 50 ? 0.5 : 0.05; }
function periodHL(bars, ms, now) {   /* previous period high / low (day or week) from closed bars */
  const cur = Math.floor(now / ms), prev = (bars || []).filter(b => Math.floor(b.t / ms) === cur - 1); if (!prev.length) return null;
  return { h: Math.max(...prev.map(b => b.h)), l: Math.min(...prev.map(b => b.l)) };
}
function guard({ side, entry, p1, R, B, slots, dp, style, now, MN }) {
  const f = x => (+x).toFixed(dp == null ? 5 : dp), E = [], A3 = R[3].atr, lo = Math.min(entry, p1), hi = Math.max(entry, p1);
  let no = null; const bl = BLOCK[style] || [], add = (k, ic, n, ok, txt, extra) => { const b = !ok && bl.includes(k); E.push({ k, ic, n, ok, warn: !ok && !b, txt: !ok && !b ? txt.replace(/ — (Anubis|the big players).*$/, '') + ' — Anubis keeps an eye on it' : txt }); if (b && !no) no = Object.assign({ k, no: `${ic} ${txt}`, txt, side }, extra || {}); };
  /* 🔄 the trend turning */
  const tk = [3, 2, 1].find(k => R[k] && R[k].ev && R[k].ev.k === 'CHoCH' && R[k].ev.d === -side && R[k].ev.ago <= (k === 3 ? 6 : 3));
  add('turn', '🔄', 'TREND TURN', tk == null, tk == null ? `no timeframe has turned ${UP(-side)} — the trend is intact` : `the ${slots[tk]} just changed character ${UP(-side)} (CHoCH at ${f(R[tk].ev.lvl)}) — the trend may be turning, Anubis does not ${SD(side).toLowerCase()} into it`, tk == null ? null : { tf: slots[tk], lvl: R[tk].ev.lvl });
  /* 🐋 the big players — untaken stop pools just beyond the entry */
  const pl = [R[3], R[2]].flatMap(r => (r && r.pools) || []).filter(q => q.d === -side && (entry - q.p) * side > 0 && (entry - q.p) * side <= A3 * 0.8).sort((a, b) => (b.p - a.p) * side);
  add('hunt', '🐋', 'BIG PLAYERS', !pl.length, !pl.length ? `no untaken stop pool just ${side > 0 ? 'below' : 'above'} the entry — nothing close for the big players to hunt first` :
    `${side > 0 ? 'sell-stops are resting under the low' : 'buy-stops are resting above the high'} at ${f(pl[0].p)}${pl[0].eq ? ' (equal ' + (side > 0 ? 'lows' : 'highs') + ')' : ''} — the big players usually run those stops first; Anubis waits for that sweep`, pl.length ? { lvl: pl[0].p, eq: !!pl[0].eq } : null);
  /* 🌋 a volatility spike in progress */
  const lb = B[3][B[3].length - 1], rng = lb ? lb.h - lb.l : 0;
  add('spike', '🌋', 'SPIKE', rng <= A3 * 3, rng <= A3 * 3 ? `the last ${slots[3]} candle is normal size — no spike in progress` : `the last ${slots[3]} candle is ${(rng / A3).toFixed(1)}× its normal size — a spike is in progress, Anubis lets it settle`, { x: +(rng / A3).toFixed(1), tf: slots[3] });
  /* 🧱 an opposite gap in the path to TP1 */
  const bk = SMC.blocker(R[3], side, entry, p1) || SMC.blocker(R[2], side, entry, p1);
  add('path', '🧱', 'CLEAR PATH', !bk, !bk ? `no opposite FVG / iFVG between the entry and TP1` : `an opposite ${bk.kind} (${f(bk.bot)}–${f(bk.top)}) sits between the entry and TP1 — price would hit a wall`, bk ? { bk } : null);
  /* 🏛 big levels in the path: previous day / week high-low and round numbers */
  const per = style === 'swing' ? 7 * D : D, ph = periodHL(B[style === 'swing' ? 1 : 0], per, now), pn = style === 'swing' ? 'last week' : 'yesterday';
  const st = roundStep(dp, entry), rn = Math.ceil(lo / st) * st, lvls = [];
  if (ph) { if (ph.h > lo + A3 * 0.05 && ph.h < hi) lvls.push(`${pn}'s high ${f(ph.h)}`); if (ph.l > lo && ph.l < hi - A3 * 0.05) lvls.push(`${pn}'s low ${f(ph.l)}`); }
  if (rn > lo + A3 * 0.05 && rn < hi - A3 * 0.05) lvls.push(`the round number ${f(rn)}`);
  add('level', '🏛', 'BIG LEVELS', !lvls.length, !lvls.length ? `no ${pn} high / low or round number between the entry and TP1` : `${lvls[0]} sits between the entry and TP1 — big money defends it`, lvls.length ? { lv: lvls[0] } : null);
  /* 🌕 the MONTH — v2.3.38 tested Dec 21 (20 pairs, since 2016): scalp only with the monthly trend 97.1 % → 98.2 %, −171 → +108 pips (better in both halves) */
  const mc = (MN || []).filter(b => b.done !== false && b.t < Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), 1)).map(b => b.c);
  if (mc.length >= 14) { let e12 = mc.slice(0, 12).reduce((a, b) => a + b, 0) / 12; for (let i = 12; i < mc.length; i++) e12 = mc[i] * (2 / 13) + e12 * (11 / 13);
    const okM = (entry - e12) * side > 0;
    add('month', '🌕', 'THE MONTH', okM, okM ? `the monthly trend points ${UP(side)} too — price is ${side > 0 ? 'above' : 'below'} its 12-month average (${f(e12)})` : `the monthly trend points ${UP(-side)} — price is ${side > 0 ? 'below' : 'above'} its 12-month average (${f(e12)})`, { e12 }); }
  return { no, eyes: E, why: E.filter(e => e.ok).map(e => `${e.ic} ${e.txt.charAt(0).toUpperCase() + e.txt.slice(1)}.`) };
}
/* 🗣 ANUBIS SPEAKS — every check in plain words (no icons, no "eyes" on screen) */
const strip = t => String(t || '').replace(/^[^A-Za-z0-9(]+/, '').replace(/ — Anubis keeps an eye on it$/, '');
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
function noWhy(g, f, SN) {   /* why a blocked set-up is NOT taken — the danger, in detail */
  const s = g.side, sd = SD(s), x = g;
  switch (g.k) {
    case 'turn': return `Anubis saw a ${sd} set-up, but the ${x.tf} has just changed character ${UP(-s)} at ${f(x.lvl)}. That is the first sign the trend is turning. ${s > 0 ? 'Buying' : 'Selling'} into a turning market is where most losses come from — the move you are hoping for may already be over. Anubis steps aside.`;
    case 'hunt': return `Anubis saw a ${sd} set-up, but ${s > 0 ? 'sell-stops are resting just under the low' : 'buy-stops are resting just above the high'} at ${f(x.lvl)}${x.eq ? ' (equal ' + (s > 0 ? 'lows' : 'highs') + ' — a clear magnet)' : ''}. The big players usually push price ${s > 0 ? 'down' : 'up'} to grab those stops first, before the real move. Entering now means being part of that hunt. Anubis waits for the sweep.`;
    case 'spike': return `Anubis saw a ${sd} set-up, but the last ${x.tf} candle is ${x.x}× its normal size — a spike is running. During a spike prices jump, spreads widen and fills are bad; price often snaps back hard. Anubis lets it settle first.`;
    case 'path': return `Anubis saw a ${sd} set-up, but an opposite ${x.bk.kind} sits between the entry and TP1 at ${f(x.bk.bot)} – ${f(x.bk.top)}. That is a wall — price usually stalls or turns there before reaching the target. Anubis does not take a ${SN} that has to break a wall to win.`;
    case 'month': return `Anubis saw a ${sd} set-up, but the monthly trend points the other way — price is ${s > 0 ? 'below' : 'above'} its 12-month average at ${f(x.e12)}. A quick scalp against the month is fighting the biggest tide in the market; tested on 20 pairs since 2016, scalps against the month lost far more often. Anubis waits for one with the month.`;
    case 'level': return `Anubis saw a ${sd} set-up, but ${x.lv} sits between the entry and TP1. Big money defends levels like that — price often stalls there and turns before the target. Anubis waits.`;
  }
  return cap(strip(g.no)) + '.';
}
function noWait(g, f, slots) {   /* what would make the blocked set-up clean */
  const s = g.side, x = g;
  switch (g.k) {
    case 'turn': return `A fresh ${x.tf} break back ${UP(s)} past ${f(x.lvl)} — proof the ${s > 0 ? 'up' : 'down'}-trend is still alive. Then the ${SD(s)} is clean again.`;
    case 'hunt': return `Price to run ${s > 0 ? 'below' : 'above'} ${f(x.lvl)} (the stops get taken) and close back ${s > 0 ? 'above' : 'below'} it — after the sweep the ${SD(s)} starts from a far better price.`;
    case 'spike': return `The next ${x.tf} candle to close at a normal size — the spike is over and the market is calm again.`;
    case 'path': return `Price to break through the ${x.bk.kind} at ${f(x.bk.bot)} – ${f(x.bk.top)} and close beyond it — then the road to TP1 is open.`;
    case 'month': return `A ${SD(s)} scalp with the month behind it — or price back ${s > 0 ? 'above' : 'below'} ${f(x.e12)}, the 12-month average.`;
    case 'level': return `Price to close beyond ${x.lv.replace(/^.*?(\d[\d.]*)$/, '$1')} — once that level breaks, the road to TP1 is open.`;
  }
  return '';
}
const plainOk = { month: 'The monthly trend points the same way — the biggest tide is behind it.', turn: 'No timeframe is turning against it — the trend is intact.', hunt: 'No pool of stops is resting just behind the entry, so there is nothing close for the big players to hunt first.', spike: 'No spike is running — the candles are normal size.', path: 'Nothing stands between the entry and TP1 — no opposite gap in the way.', level: 'No big level (yesterday\'s or last week\'s high / low, or a round number) stands before TP1.' };
const plainWarn = e => ({ turn: `A smaller timeframe has just flickered the other way (${strip(e.txt).replace(/^.*?\(([^)]*)\).*$/, '$1')}). It is not enough to cancel the trade, but Anubis is watching it — if it becomes a real turn you will be told to exit.`,
  hunt: `${cap(strip(e.txt).replace(/ — the big players.*$/, ''))}. Price may reach there first to grab those stops before going your way — your stop is far beyond it, so stay calm if it happens.`,
  spike: `${cap(strip(e.txt).replace(/ — a spike.*$/, ''))} — expect fast candles.`,
  path: `${cap(strip(e.txt).replace(/ — price would.*$/, ''))} — price may slow down there on the way to TP1.`,
  level: `${cap(strip(e.txt).replace(/ — big money.*$/, ''))} — price may pause there on the way to TP1.` })[e.k] || cap(strip(e.txt)) + '.';

/* a live trade: has the entry timeframe turned against it since entry? (barsSince = closed entry-TF candles since the fill) */
function turned(r, side, barsSince) { return !!(r && r.ev && r.ev.k === 'CHoCH' && r.ev.d === -side && r.ev.ago < barsSince); }

/* bars that are CLOSED at time `now` */
const closed = (bars, ms, now) => (bars || []).filter(b => b.t + ms <= now);


/* ⚖️ WHY NOT NOW — the plain-words explanation every WAIT carries: what the market is doing, the purpose of waiting,
   the exact prices each engine is waiting for, and when to scan again. */
function explain({ style, C, R, B, slots, out, livePx, dp, now }) {
  const f = x => x == null ? '—' : (+x).toFixed(dp == null ? 5 : dp), px = +livePx || R[3].px, SN = { scalp: 'scalp', day: 'day trade', swing: 'swing trade' }[style];
  const pipSz = dp >= 3 ? Math.pow(10, -(dp - 1)) : null, pips = x => pipSz ? Math.round(Math.abs(x) / pipSz) + ' pips' : f(Math.abs(x));
  const lag = t => new Date(t).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit' });
  const d0 = R[0].ev ? R[0].ev.d : 0, d1 = R[1].ev ? R[1].ev.d : 0, dir = d0 && d0 === d1 ? d0 : 0;
  const mkt = [], why = [], watch = [];
  /* 1 · the market in plain words */
  if (dir) mkt.push(`The ${slots[0]} and ${slots[1]} are both moving ${UP(dir)} — the last break of structure on each was ${UP(dir).toLowerCase()}.`);
  else mkt.push(`The ${slots[0]} is ${d0 ? 'moving ' + UP(d0) : 'flat'} but the ${slots[1]} is ${d1 ? 'moving ' + UP(d1) : 'flat'} — the timeframes do not agree, the market is undecided.`);
  const r1 = R[1], posTxt = r1.zone === 'premium' ? 'the TOP part (premium)' : r1.zone === 'discount' ? 'the BOTTOM part (discount)' : 'the MIDDLE';
  if (r1.rH && r1.rL) mkt.push(`Price ${f(px)} is in ${posTxt} of the ${slots[1]} range ${f(r1.rL)} – ${f(r1.rH)}.`);
  if (R[3].sweep !== 'none') mkt.push(`The ${slots[3]} just swept the ${R[3].sweep === 'lows' ? 'lows (sell stops taken)' : 'highs (buy stops taken)'}.`);
  /* 2 · the purpose — why taking it now would be wrong */
  const nA = (out.engines.A || {}).no || '', nB = (out.engines.B || {}).no || '';
  const guarded = ['A', 'B'].map(k => out.engines[k] && out.engines[k].guard).filter(Boolean), keep = [];
  if (out.newsWait) { const n = out.newsWait; why.push(`${n.country} ${String(n.title || 'high-impact news').slice(0, 48)} comes out at ${lag(n.t)} Lagos. Big news moves price 20–60 pips in seconds — it can jump straight over a stop and turn a winning ${SN} into a loss. A set-up is there, but Anubis never opens a trade with big news this close.`); watch.push(`The news to come out and price to settle (after ${lag(n.t + 30 * 60e3)} Lagos) — I will be watching it.`); }
  if (out.newsWait) { }
  else if (out.sesWait) why.push(`It is outside ${C.ses[0] + 1}:00–${C.ses[1] + 1}:00 Lagos. Outside these hours the market is thin — spreads widen and moves fake out. In testing almost every losing ${SN} came from those hours, so Anubis does not ${style === 'scalp' ? 'scalp' : 'trade'} then.`);
  else if (/disagree/.test(out.wait || '')) why.push('Engine A wants one side and Engine B the other. When its own two engines disagree, Anubis stays out — that is how it keeps losses away.');
  else if (/below 98/.test(out.wait || '')) why.push(`One engine sees a set-up, but that engine's tested record on ${SN}s is under 98%. Anubis only lets an engine trade when it has proven 98%+.`);
  else {
    if (/not broken structure the same way/.test(nA)) why.push(`No clear direction. In a choppy market a ${SN}'s small target gets hit on both sides — you get stopped before TP1. Anubis waits until the ${slots[0]} and ${slots[1]} agree.`);
    else if (/trend is still against/.test(nA)) why.push(`The bigger trend is still pointing the other way. Taking it now means trading against the big money — Anubis waits until the trend lines up.`);
    else if (/too (high|low)/.test(nA)) why.push(`${dir < 0 ? 'Selling here = selling at the bottom, after the drop already happened' : 'Buying here = buying at the top, after the rise already happened'} (chasing). From here price usually ${dir < 0 ? 'bounces up' : 'pulls back down'} first — you would sit in a loss and TP1 may never come. Anubis waits for the pullback so the ${SN} starts from a good price.`);
    else if (/not on a live/.test(nA)) why.push(`The direction is right but price is in "no man's land" — there is no gap (FVG / iFVG) under it to lean on, so nothing protects the entry. Anubis waits for price to reach the zone.`);
    else if (/strong .* candle/.test(nA)) why.push(`Price is in the zone, but no strong candle has proven that ${dir > 0 ? 'buyers' : 'sellers'} are defending it yet. Entering before that proof is guessing.`);
    else if (/still reads/.test(nA)) why.push(`${nA.replace(/^the/, 'The')} — one of your timeframes still points the other way, so it is not clean.`);
    else if (/already left/.test(nA)) why.push('It did fire, but price already ran most of the way to TP1 — entering now is chasing with almost nothing left to win.');
    if (/sweep has not/.test(nB)) why.push('Reversal: the stops were taken, but price has not turned yet (no change of character). Catching it before the turn is catching a falling knife.');
    else if (/higher timeframes are still against/.test(nB)) why.push('Reversal: there is a sweep, but the higher timeframes still push the other way — the reversal is too weak to trust.');
    if (!why.length && !guarded.length) why.push('Not every rule of either engine is met yet. Anubis only trades when everything lines up — that is what keeps the record at 98%+.');
  }
  if (!out.newsWait && !out.sesWait) guarded.forEach(g => { why.push(noWhy(g, f, SN)); const w = noWait(g, f, slots); if (w) watch.push(w); });
  /* 3 · what it is waiting for — real prices */
  const gapNear = (d, side) => { const L = [R[3], R[2]].flatMap((r, k) => r.fvg.map(z => Object.assign({ kind: 'FVG', tf: slots[3 - k] }, z)).concat(r.ifvg.map(z => Object.assign({ kind: 'iFVG', tf: slots[3 - k] }, z))));
    return L.filter(z => z.d === d && (side > 0 ? z.bot > px : z.top < px)).sort((a, b) => Math.abs((a.top + a.bot) / 2 - px) - Math.abs((b.top + b.bot) / 2 - px))[0]; };
  if (dir) {
    const rg = r1.rH - r1.rL, thr = rg > 0 ? (dir < 0 ? r1.rL + rg * 0.38 : r1.rL + rg * 0.62) : null;
    const g0 = gapNear(dir, dir < 0 ? 1 : -1), gB = thr != null ? (() => { const L = [R[3], R[2]].flatMap((r, k) => r.fvg.map(z => Object.assign({ kind: 'FVG', tf: slots[3 - k] }, z)).concat(r.ifvg.map(z => Object.assign({ kind: 'iFVG', tf: slots[3 - k] }, z))));
      return L.filter(z => z.d === dir && (dir < 0 ? z.bot >= thr : z.top <= thr)).sort((a, b) => Math.abs(a.bot - thr) - Math.abs(b.bot - thr))[0]; })() : null, g = g0;
    if (/too (high|low)/.test(nA) && thr != null) watch.push(`☀ ${SD(dir)} (trend): wait for price to ${dir < 0 ? 'climb back above' : 'drop back below'} ${f(thr)} (${pips(thr - px)} away) — out of the ${dir < 0 ? 'bottom' : 'top'} part${gB ? `, best into the ${dir < 0 ? 'bearish' : 'bullish'} ${gB.kind} on the ${gB.tf} at ${f(gB.bot)} – ${f(gB.top)}` : ''} — then a strong ${slots[3]} ${dir < 0 ? 'red' : 'green'} candle.`);
    else if (g) watch.push(`☀ ${SD(dir)} (trend): wait for price to reach the ${dir < 0 ? 'bearish' : 'bullish'} ${g.kind} on the ${g.tf} at ${f(g.bot)} – ${f(g.top)} (${pips((g.top + g.bot) / 2 - px)} away), then a strong ${slots[3]} ${dir < 0 ? 'red' : 'green'} candle.`);
    else watch.push(`☀ ${SD(dir)} (trend): a pullback into a fresh ${dir < 0 ? 'bearish' : 'bullish'} gap, then a strong ${slots[3]} ${dir < 0 ? 'red' : 'green'} candle.`);
  } else {
    if (R[1].swH) watch.push(`☀ BUY (trend): only after the ${slots[1]} closes above ${f(R[1].swH)} (${pips(R[1].swH - px)} up) with the ${slots[0]} also up.`);
    if (R[1].swL) watch.push(`☀ SELL (trend): only after the ${slots[1]} closes below ${f(R[1].swL)} (${pips(px - R[1].swL)} down) with the ${slots[0]} also down.`);
  }
  const e = R[3];
  if (e.sweep === 'lows' && e.swH) watch.push(`☥ BUY (reversal): the lows are already swept — a ${slots[3]} close above ${f(e.swH)} (${pips(e.swH - px)} up) turns it.`);
  else if (e.sweep === 'highs' && e.swL) watch.push(`☥ SELL (reversal): the highs are already swept — a ${slots[3]} close below ${f(e.swL)} (${pips(px - e.swL)} down) turns it.`);
  else {
    if (e.swL && e.swH) watch.push(`☥ Reversal: price must first grab the stops — a wick below ${f(e.swL)} that closes back above (BUY), or a wick above ${f(e.swH)} that closes back below (SELL) — and then turn.`);
  }
  /* 3b · the same levels as numbers — the watcher fires a READY alert the moment live price reaches one */
  const lv = [];
  try {
    if (dir) {
      const rg2 = r1.rH - r1.rL, thr2 = rg2 > 0 ? (dir < 0 ? r1.rL + rg2 * 0.38 : r1.rL + rg2 * 0.62) : null, g2 = gapNear(dir, dir < 0 ? 1 : -1);
      if (/too (high|low)/.test(nA) && thr2 != null) lv.push({ side: dir, cross: dir < 0 ? 'above' : 'below', p: +thr2.toFixed(dp), eng: 'A', txt: `price is back ${dir < 0 ? 'above' : 'below'} ${f(thr2)} — the ${SD(dir)} zone` });
      else if (g2) { const pz = dir < 0 ? g2.bot : g2.top; lv.push({ side: dir, cross: dir < 0 ? 'above' : 'below', p: +(+pz).toFixed(dp), eng: 'A', txt: `price reached the ${dir < 0 ? 'bearish' : 'bullish'} ${g2.kind} on the ${g2.tf} (${f(g2.bot)} – ${f(g2.top)})` }); }
    } else {
      if (R[1].swH) lv.push({ side: 1, cross: 'above', p: +(+R[1].swH).toFixed(dp), eng: 'A', txt: `price broke above ${f(R[1].swH)} — the ${slots[1]} turned up` });
      if (R[1].swL) lv.push({ side: -1, cross: 'below', p: +(+R[1].swL).toFixed(dp), eng: 'A', txt: `price broke below ${f(R[1].swL)} — the ${slots[1]} turned down` });
    }
    if (e.sweep === 'lows' && e.swH) lv.push({ side: 1, cross: 'above', p: +(+e.swH).toFixed(dp), eng: 'B', txt: `price closed above ${f(e.swH)} after the sweep — reversal up` });
    else if (e.sweep === 'highs' && e.swL) lv.push({ side: -1, cross: 'below', p: +(+e.swL).toFixed(dp), eng: 'B', txt: `price closed below ${f(e.swL)} after the sweep — reversal down` });
  } catch (x) { }
  /* 4 · when to scan again */
  const ms3 = C.ms[3], nxt = (Math.floor(now / ms3) + 1) * ms3;
  let next;
  if (out.sesWait) { const o = new Date(now); o.setUTCHours(C.ses[0], 0, 0, 0); if (o.getTime() <= now) o.setUTCDate(o.getUTCDate() + 1); next = `You do not need to scan again — I keep this chart under my eye through the night. The tested hours open at ${lag(o.getTime())} Lagos; I will call you the moment it lines up.`; }
  else if (out.newsWait) next = `You do not need to scan again — I keep watching. Once the news is out and price settles (after ${lag(out.newsWait.t + 30 * 60e3)} Lagos) I weigh it again myself and call you if it is clean.`;
  else next = `You do not need to scan again — I keep this chart under my eye and weigh it again at every ${slots[3]} close (next at ${lag(nxt)} Lagos). The moment it is ready, I call you.`;
  return { lv, title: `WHY ANUBIS SAYS NO ${style === 'scalp' ? 'SCALP' : style === 'day' ? 'DAY TRADE' : 'SWING'} RIGHT NOW`, mkt, why, watch, next };
}

function weigh0({ style, slots, get, livePx, dp, now = Date.now(), sym, news, guards = true, month = null }) {
  const C = CFG[style]; if (!C) return { error: 'unknown style' };
  const B = slots.map((s, k) => closed(get(s), C.ms[k], now));
  if (B.some(b => b.length < 60)) return { wait: 'not enough live candles for this market yet', engines: {} };
  const R = B.map(b => SMC.read(b.slice(-320)));
  const hr = new Date(now).getUTCHours(), inSes = hr >= C.ses[0] && hr < C.ses[1];
  const out = { engines: {}, reads: R.map((r, k) => r && { tf: slots[k], bias: r.bias, ev: r.ev, sweep: r.sweep, zone: r.zone, fvg: r.fvg.length, ifvg: r.ifvg.length }) };
  for (const E of ['A', 'B']) {
    let f = null, last = null;
    for (let back = 0; back < 3 && !f; back++) {   /* fired on the last closed candle, or up to 2 candles ago and still valid */
      const i = B[3].length - 1 - back, R3 = back ? SMC.read(B[3].slice(Math.max(0, i - 319), i + 1)) : R[3];
      const x = fire(E, C, [R[0], R[1], R[2], R3], B[3], i, slots, dp); if (x && !x.no) f = x; else if (!back) last = x;
    }
    out.engines[E] = { name: NAME[E], win: C[E].win, n: C[E].n, w: C[E].w, ok: C[E].win >= 98, fired: !!f, no: f ? null : (last && last.no) || 'no set-up' };
    if (!f) continue;
    const px = +livePx || f.px;
    const U = R[C[E].unit].atr; if ((px - f.px) * f.side > U * C[E].k * 0.8) { out.engines[E].fired = false; out.engines[E].no = 'the move already left without it — wait for the next one'; continue; }
    f.entry = px; const L = levels(f, C, R, B[0], B[0].length, B[1], slots, dp);
    const g = guard({ side: f.side, entry: px, p1: L.p1, R, B, slots, dp, style, now, MN: month || (() => { try { return get('MN'); } catch (e) { return null; } })() }); out.engines[E].guard = g.no; out.engines[E].eyes = g.eyes;
    if (g.no && guards) { out.engines[E].fired = false; out.engines[E].no = g.no.no; out.engines[E].guarded = g.no.k; continue; }
    out.engines[E].trade = { side: f.side, ...L, why: f.why.concat(L.why, g.why || []), zone: { tf: f.zf, kind: f.zone.kind, d: f.side, top: f.zone.top, bot: f.zone.bot } };
  }
  /* strongest: only engines with a ≥ 98 % record may trade; if both qualify, the higher record (then more timeframes aligned) wins */
  const live = ['A', 'B'].filter(E => out.engines[E].trade);
  const ok = live.filter(E => out.engines[E].ok).sort((a, b) => out.engines[b].win - out.engines[a].win || out.reads.filter(r => r && r.bias === out.engines[b].trade.side).length - out.reads.filter(r => r && r.bias === out.engines[a].trade.side).length);
  if (live.length === 2 && out.engines.A.trade.side !== out.engines.B.trade.side) { out.wait = 'the two engines disagree on the side — Anubis never trades against itself'; out.explain = explain({ style, C, R, B, slots, out, livePx, dp, now }); return out; }
  const nh = sym && newsHit(sym, news, now, style);
  const eyeN = { k: 'news', ic: '📰', n: 'NEWS', ok: !nh, txt: nh ? `${nh.country} ${String(nh.title || 'high-impact news').slice(0, 40)} at ${lag(nh.t)} Lagos — a spike can run through any stop` : sym ? `no high-impact ${CCY(sym).join(' / ')} news until ${lag(now + (NEWSWIN[style] || 4 * H))} Lagos` : 'news not checked' };
  const eyeS = { k: 'ses', ic: '⏰', n: 'SESSION', ok: inSes || style === 'swing', txt: inSes || style === 'swing' ? 'inside the tested trading hours — the market has volume' : `outside ${C.ses[0] + 1}:00–${C.ses[1] + 1}:00 Lagos — thin market, fake moves` };
  const cand = ['A', 'B'].map(k => out.engines[k]).find(e => e.trade) || ['A', 'B'].map(k => out.engines[k]).find(e => e.eyes);
  out.eyes = [eyeN, eyeS].concat((cand && cand.eyes) || []);
  if (nh && live.length) { out.wait = `📰 ${nh.country} ${String(nh.title || 'high-impact news').slice(0, 48)} at ${lag(nh.t)} Lagos — a news spike can run straight through any stop; Anubis waits until it is over`; out.newsWait = nh; out.explain = explain({ style, C, R, B, slots, out, livePx, dp, now }); return out; }
  if (!inSes && style !== 'swing') { out.wait = `outside the tested session (${C.ses[0] + 1}:00–${C.ses[1] + 1}:00 Lagos)`; out.sesWait = true; out.explain = explain({ style, C, R, B, slots, out, livePx, dp, now }); return out; }
  if (!ok.length) {
    out.wait = live.length ? `${NAME[live[0]]} sees a set-up, but its tested record on ${style} is ${out.engines[live[0]].win}% — below 98%, so Anubis does not take it` :
      `${NAME.A}: ${out.engines.A.no}. ${NAME.B}: ${out.engines.B.no}.`;
    try { out.explain = explain({ style, C, R, B, slots, out, livePx, dp, now }); } catch (e) { }
    return out;
  }
  const E = ok[0], other = E === 'A' ? 'B' : 'A';
  out.best = E;
  out.strong = live.length === 2 ? `Both engines fired ${SD(out.engines[E].trade.side)}. ${NAME[E]} is the strongest here — tested ${out.engines[E].win}% on ${style} vs ${out.engines[other].win}%.` :
    `${NAME[E]} fired (tested ${out.engines[E].win}% · ${out.engines[E].w} of ${out.engines[E].n} won on ${style}). ${NAME[other]}: ${out.engines[other].no}.`;
  out.trade = out.engines[E].trade; out.hold = C.hold;
  { const T = out.trade, G = out.engines[E], ey = G.eyes || [], f2 = x => (+x).toFixed(dp == null ? 5 : dp), SN = { scalp: 'scalp', day: 'day trade', swing: 'swing trade' }[style];
    const lev = T.why.slice(-2 - (G.eyes ? ey.filter(e => e.ok).length : 0)), setup = T.why.slice(0, T.why.length - lev.length);
    const checked = [];
    checked.push(sym ? `No high-impact ${CCY(sym).join(' or ')} news from now until ${lag(now + (NEWSWIN[style] || 4 * H))} Lagos — no news spike can hit it.` : 'News was not checked for this market.');
    if (style !== 'swing') checked.push(`It is inside the tested trading hours (${C.ses[0] + 1}:00–${C.ses[1] + 1}:00 Lagos) — the market has real volume.`);
    ey.filter(e => e.ok).forEach(e => checked.push(plainOk[e.k] || cap(strip(e.txt)) + '.'));
    const watchT = ey.filter(e => e.warn).map(plainWarn);
    const plan = [`Enter at ${f2(T.entry)} with the stop at ${f2(T.stop || T.sl)}. Take profit at TP1 ${f2(T.p1)}${style === 'swing' ? `, and let the rest run to TP2 ${f2(T.tp)}` : ' — close it all there'}.`,
      style === 'day' ? `Day trade: TP1 is the whole target. When TP1 hits, the trade is done — paid in full, nothing left running.` : `When TP1 hits, Anubis tells you to move your stop to the entry — from then on the trade cannot lose.`,
      `If big news for ${sym ? CCY(sym).join(' or ') : 'these currencies'} gets within 30 minutes while you are in, Anubis warns you to protect it.`];
    if (EXIT_ON_TURN[style]) plan.push(`If the ${slots[3]} turns against you before TP1, Anubis tells you to EXIT straight away — you do not wait for the stop.`);
    T.talk = { title: `WHY ANUBIS GIVES THIS ${SN.toUpperCase()}`, strong: out.strong, setup: setup.map(strip).map(cap), checked, watch: watchT, levels: lev.slice(0, 2).map(strip), plan };
    T.why = setup.concat(lev.slice(0, 2)).map(strip);
  }
  if (sym) out.trade.why.push(`No high-impact ${CCY(sym).join(' / ')} news from now until ${lag(now + (NEWSWIN[style] || 4 * H))} Lagos — no spike in the way.`);
  Object.defineProperty(out, '_R', { value: R, enumerable: false });
  return out;
}
/* 🗣 Anubis speaks for himself — first person, and every check he passed, right after the scan */
const ME = [[/\bAnubis never trades\b/g, 'I never trade'], [/\bAnubis never opens\b/g, 'I never open'], [/\bAnubis never\b/g, 'I never'], [/\bAnubis waits\b/g, 'I wait'], [/\bAnubis steps aside\b/g, 'I step aside'], [/\bAnubis tells you\b/g, 'I will tell you'],
  [/\bAnubis warns you\b/g, 'I will warn you'], [/\bAnubis does not\b/g, 'I do not'], [/\bAnubis only lets\b/g, 'I only let'], [/\bAnubis only trades\b/g, 'I only trade'], [/\bAnubis only\b/g, 'I only'], [/\bAnubis lets\b/g, 'I let'], [/\bAnubis stays out\b/g, 'I stay out'],
  [/\bAnubis is watching\b/g, 'I am watching'], [/\bAnubis saw\b/g, 'I saw'], [/\bAnubis found\b/g, 'I found'], [/\bAnubis keeps\b/g, 'I keep'], [/\bAnubis\b/g, 'I'], [/\bits own two engines\b/g, 'my own two engines']];
const me = t => typeof t === 'string' ? ME.reduce((a, [r, b]) => a.replace(r, b), t) : t;
const meAll = o => Array.isArray(o) ? o.map(meAll) : o && typeof o === 'object' ? (Object.keys(o).forEach(k => { if (k !== 'lv') o[k] = meAll(o[k]); }), o) : me(o);
function weigh(a) {
  const out = weigh0(a);
  try {
    if (out.trade && out.trade.talk) { meAll(out.trade.talk); out.trade.talk.title = out.trade.talk.title.replace(/^WHY ANUBIS GIVES THIS/, 'I GIVE YOU THIS'); }
    if (out.explain) {
      const X = out.explain, ey = out.eyes || [];
      X.passed = ey.filter(e => e.ok).map(e => e.k === 'news' || e.k === 'ses' ? cap(strip(e.txt)) + '.' : plainOk[e.k] || cap(strip(e.txt)) + '.');
      X.failed = ey.filter(e => !e.ok && !e.warn && e.k !== 'news' && e.k !== 'ses').map(e => cap(strip(e.txt)) + '.');
      meAll(X); X.title = X.title.replace(/^WHY ANUBIS SAYS NO/, 'WHY I SAY NO');
    }
    if (out.wait) out.wait = me(out.wait);
  } catch (e) { }
  return out;
}
module.exports = { weigh, CFG, NAME, guard, turned, newsHit, CCY, NEWSWIN, BLOCK, EXIT_ON_TURN };
