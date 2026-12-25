// AGENT 8 · ALCHEMIST (top-level). Objective version of the Alchemist SnR framework:
//   1. STORYLINE  — Weekly + Daily market structure sets the bias (no trade against the higher-timeframe story)
//   2. POI        — price is at a fresh, unbroken 4H/1H zone in the bias direction, measured on candle bodies
//                   (order block body, FVG, or a support/resistance flip level)
//   3. TRIGGER    — a completed 1H candle shows the reaction: engulfing, close back out of the POI, or a 1H BOS/CHoCH
//   4. OBSTACLE   — the first target sits before the next opposing 4H zone / Daily swing (clear path)
// Point-in-time: only candles that had CLOSED at the evaluation time are used, so it never looks ahead.
//   + SNR confluences (v2): MSNR fresh A/V/Gap level · Fibonacci discount/premium · Quarterly Theory true open · SMT divergence
// The verdict is advisory (shadow) unless settings.alchemistLive is switched on by the owner.
const I = require('./indicators');

const H1 = 3600e3, H4 = 4 * H1, D1 = 24 * H1;
const closedAt = (bars, dur, t) => { let n = bars ? bars.length : 0; while (n > 0 && bars[n - 1].t + dur > t) n--; return n ? bars.slice(0, n) : []; };
function weekly(daily) {           // ISO week (Monday 00:00 UTC) candles from daily candles
  const out = []; let cur = null;
  for (const c of daily) {
    const d = new Date(c.t), wk = c.t - ((d.getUTCDay() + 6) % 7) * D1 - (c.t % D1);
    if (!cur || cur.t !== wk) { cur = { t: wk, o: c.o, h: c.h, l: c.l, c: c.c }; out.push(cur); }
    else { cur.h = Math.max(cur.h, c.h); cur.l = Math.min(cur.l, c.l); cur.c = c.c; }
  }
  return out;
}
function structure(bars, L) {      // direction of the most recent BOS/CHoCH, plus the analysed SMC object
  if (!bars || bars.length < 2 * L + 4) return { dir: 0, s: null, atr: null };
  const atr = I.atrW(bars, 14).atr, s = I.smc(bars, atr, L), e = s.events[s.events.length - 1];
  return { dir: e ? e.dir : 0, last: e ? { type: e.type, level: e.level, t: bars[e.i].t } : null, s, atr };
}
const body = b => ({ top: Math.max(b.o, b.c), bot: Math.min(b.o, b.c) });

// Fresh POIs in direction d on one timeframe (bars already cut to closed candles)
function pois(bars, st, d, tag) {
  const out = [], n = bars.length, j = n - 1; if (!st.s || n < 30) return out;
  const { s, atr } = st, a = atr[j] || 0;
  for (const o of s.obs) {                        // order block, body-defined, never broken, at most one earlier visit
    if (o.dir !== d || o.brk <= j || j - o.i > 150) continue;
    const bd = body(bars[o.src]); if (bd.top - bd.bot <= 0) continue;
    const visits = countVisits(bars, o.i + 1, j - 3, bd, d);
    if (visits <= 1) out.push({ kind: `${tag} OB`, top: bd.top, bot: bd.bot, t: bars[o.src].t });
  }
  for (const f of s.fvgs) {                       // imbalance not yet filled through
    if (f.dir !== d || f.fill <= j || f.brk <= j || j - f.i > 150) continue;
    const visits = countVisits(bars, f.i + 1, j - 3, f, d);
    if (visits <= 1) out.push({ kind: `${tag} FVG`, top: f.top, bot: f.bot, t: bars[f.i].t });
  }
  for (const e of s.events) {                     // support/resistance flip: broken swing level, retest zone ±0.25 ATR
    if (e.dir !== d || j - e.i > 120 || !a) continue;
    const z = { top: e.level + 0.25 * a, bot: e.level - 0.25 * a };
    let lost = false; for (let k = e.i + 1; k <= j; k++) if (d === 1 ? bars[k].c < z.bot : bars[k].c > z.top) { lost = true; break; }
    if (!lost) out.push({ kind: `${tag} ${d === 1 ? 'R→S' : 'S→R'} flip`, top: z.top, bot: z.bot, t: bars[e.i].t });
  }
  return out;
}
function countVisits(bars, from, to, z, d) {      // separate visits into the zone (a visit = run of touching candles)
  let v = 0, inside = false;
  for (let k = Math.max(0, from); k <= to; k++) {
    const touch = d === 1 ? bars[k].l <= z.top : bars[k].h >= z.bot;
    if (touch && !inside) v++; inside = touch;
  }
  return v;
}

// ── SNR confluences (Alchemist + SNR framework: MSNR + QT + SMT + Fibonacci) ─────────────────────────────
// SMT peers: correlated markets compared at the same time. inv = inversely correlated (highs ↔ lows).
const PEER = { EURUSD: ['GBPUSD'], GBPUSD: ['EURUSD'], AUDUSD: ['NZDUSD'], NZDUSD: ['AUDUSD'], USDCHF: ['EURUSD', 1], USDJPY: ['USDCHF'], USDCAD: ['USDCHF'],
  EURJPY: ['GBPJPY'], GBPJPY: ['EURJPY'], AUDJPY: ['NZDJPY'], NZDJPY: ['AUDJPY'], CADJPY: ['CHFJPY'], CHFJPY: ['CADJPY'],
  EURAUD: ['EURNZD'], EURNZD: ['EURAUD'], GBPAUD: ['GBPNZD'], GBPNZD: ['GBPAUD'], AUDCAD: ['NZDCAD'], NZDCAD: ['AUDCAD'], AUDCHF: ['NZDCHF'], NZDCHF: ['AUDCHF'],
  EURCAD: ['GBPCAD'], GBPCAD: ['EURCAD'], EURCHF: ['GBPCHF'], GBPCHF: ['EURCHF'], XAUUSD: ['XAGUSD'], XAGUSD: ['XAUUSD'], BTCUSD: ['ETHUSD'], ETHUSD: ['BTCUSD'],
  SOLUSD: ['BTCUSD'], XRPUSD: ['BTCUSD'], BNBUSD: ['BTCUSD'], DOGEUSD: ['BTCUSD'], ADAUSD: ['BTCUSD'], AVAXUSD: ['BTCUSD'], LINKUSD: ['BTCUSD'], LTCUSD: ['BTCUSD'],
  US500: ['NAS100'], NAS100: ['US500'], US30: ['US500'] };
const peerOf = sym => { const p = PEER[sym]; return p ? { sym: p[0], inv: !!p[1] } : null; };

// New York clock (handles daylight saving). Quarterly Theory anchors every cycle to New York time.
const NYF = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
function nyOffset(t) { const p = Object.fromEntries(NYF.formatToParts(new Date(t)).filter(x => x.type !== 'literal').map(x => [x.type, +x.value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(t / 60e3) * 60e3; }
const nyMs = t => t + nyOffset(t);                       // "wall clock" ms in New York
const Q6 = 6 * H1;
const dayQuarter = t => Math.floor((nyMs(t) + Q6) / Q6);  // 6-hour quarters from 18:00 NY: Asia, London, NY-AM, NY-PM

// MSNR levels from candle BODIES (close→open): A = resistance (bull close → bear open), V = support, Gap = same-colour gap.
// Fresh = no wick has touched it since it formed; Broken = a body closed through it.
function msnrLevels(bars, tag, upto) {
  const out = [], j = upto;
  for (let k = Math.max(1, j - 250); k <= j; k++) {
    const p = bars[k - 1], c = bars[k], pu = p.c > p.o, pd = p.c < p.o, cu = c.c > c.o, cd = c.c < c.o;
    let lv = null, side = 0, kind = '';
    if (pu && cd) { lv = Math.max(p.c, c.o); side = -1; kind = 'A'; }
    else if (pd && cu) { lv = Math.min(p.c, c.o); side = 1; kind = 'V'; }
    else if (pu && cu && c.o > p.c) { lv = p.c; side = 1; kind = 'Gap'; }
    else if (pd && cd && c.o < p.c) { lv = p.c; side = -1; kind = 'Gap'; }
    if (lv == null) continue;
    out.push({ tag, kind, side, price: lv, k, t: c.t });
  }
  return out;
}
function levelState(bars, L, from, to) {                // touches / broken between bars[from..to]
  let touches = 0, broken = false;
  for (let i = from; i <= to; i++) { const b = bars[i];
    if (L.side === 1 ? Math.min(b.o, b.c) < L.price : Math.max(b.o, b.c) > L.price) { broken = true; break; }
    if (L.side === 1 ? b.l <= L.price : b.h >= L.price) touches++; }
  return { touches, broken };
}

function snrConfluence(x, ctx) {
  const { d, px, h1, h4, d1, a1, t } = ctx, ch = { msnr: false, fib: false, qt: false, smt: null }, info = {}, why = [];
  // 1. MSNR — price is at a FRESH Daily or 4H A/V/Gap level on the right side (V/support for buys, A/resistance for sells).
  //    The current approach may wick it (first touch must be a wick), but no body may close through it.
  {
    const cands = [];
    for (const [bars, tag, recent] of [[d1, 'D', 1], [h4, '4H', 2]]) {
      const j = bars.length - 1; if (j < 20) continue;
      for (const L of msnrLevels(bars, tag, j - recent - 1)) {
        if (L.side !== d || Math.abs(px - L.price) > 0.6 * a1) continue;
        if (d === 1 ? px < L.price - 0.6 * a1 : px > L.price + 0.6 * a1) continue;
        const before = levelState(bars, L, L.k + 1, j - recent); if (before.broken || before.touches > 0) continue;   // fresh until this approach
        const now = levelState(bars, L, j - recent + 1, j); if (now.broken) continue;
        cands.push({ ...L, dist: Math.abs(px - L.price) });
      }
    }
    cands.sort((p, q) => (p.tag === 'D' ? 0 : 1) - (q.tag === 'D' ? 0 : 1) || p.dist - q.dist);
    const L = cands[0]; ch.msnr = !!L;
    info.msnr = L ? { level: L.price, kind: `${L.tag} ${L.kind}-level (fresh)` } : null;
    if (!L) why.push(`not at a fresh Daily/4H MSNR ${d === 1 ? 'V (support)' : 'A (resistance)'} level`);
  }
  // 2. FIBONACCI — on the latest 4H swing leg, a buy must be in the discount half (≥ 50% retracement, ideally 61.8–78.6% OTE),
  //    a sell in the premium half; beyond the 88.6% the leg is considered failing.
  {
    const s4 = structure(h4, 3), j = h4.length - 1;
    const sw = s4.s ? s4.s.swings.filter(w => w.known <= j) : [];
    const endT = d === 1 ? 'H' : 'L', startT = d === 1 ? 'L' : 'H';
    const end = [...sw].reverse().find(w => w.type === endT), start = end && [...sw].reverse().find(w => w.type === startT && w.i < end.i);
    if (end && start && end.price !== start.price) {
      const r = d === 1 ? (end.price - px) / (end.price - start.price) : (px - end.price) / (start.price - end.price);
      info.fib = { r: Math.round(r * 1000) / 1000, from: start.price, to: end.price, ote: r >= 0.618 && r <= 0.786 };
      ch.fib = r >= 0.5 && r <= 0.886;
      if (!ch.fib) why.push(r < 0.5 ? `only ${Math.round(r * 100)}% retraced — still in ${d === 1 ? 'premium' : 'discount'}` : `retraced ${Math.round(r * 100)}% — beyond the 88.6% level`);
    } else { info.fib = null; why.push('no clear 4H swing leg for Fibonacci'); }
  }
  // 3. QUARTERLY THEORY — the daily true open (00:00 New York, start of the London quarter). Buy below it (discount),
  //    sell above it (premium). During the Asia quarter (18:00–00:00 NY) the new day's true open has not printed yet.
  {
    const w = nyMs(t), hr = Math.floor((w % D1) / H1), m90 = Math.floor(((w + Q6) % Q6) / (90 * 60e3)) + 1;
    const sess = ['Asia', 'London', 'NY-AM', 'NY-PM'][Math.floor(((hr + 6) % 24) / 6)];
    info.qt = { session: sess, quarter: 'Q' + m90 };
    if (sess === 'Asia') { ch.qt = false; why.push('Asia quarter — today\'s true open (00:00 New York) not set yet'); }
    else {
      const mid = w - (w % D1), t0 = mid - nyOffset(mid);   // 00:00 NY today in real ms (approx. offset at that instant)
      const bar = h1.find(b => b.t >= t0 - 60e3 && b.t < t0 + H1);
      if (!bar) { ch.qt = false; why.push('no 1H candle at the true open'); }
      else { info.qt.trueOpen = bar.o; info.qt.side = px < bar.o ? 'discount' : 'premium';
        ch.qt = d === 1 ? px < bar.o : px > bar.o;
        if (!ch.qt) why.push(`price is in ${info.qt.side} vs today's true open — ${d === 1 ? 'buys' : 'sells'} want ${d === 1 ? 'discount' : 'premium'}`); }
    }
  }
  // 4. SMT — sequential divergence with a correlated market across the 6-hour quarters: one swept the previous quarter's
  //    low (buys) / high (sells) while the other refused. No peer available → not counted.
  {
    const pr = x.peer && x.peer.h1 ? x.peer : null;
    if (!pr) { ch.smt = null; info.smt = { na: true, peer: x.peerSym || null }; }
    else {
      const ph = closedAt(pr.h1, H1, t), pm = new Map(ph.map(b => [b.t, b])), Q = new Map();
      for (const b of h1.slice(-40)) { const o = pm.get(b.t); if (!o) continue;
        const q = dayQuarter(b.t); let e = Q.get(q); if (!e) Q.set(q, e = { sh: -Infinity, sl: Infinity, ph: -Infinity, pl: Infinity });
        e.sh = Math.max(e.sh, b.h); e.sl = Math.min(e.sl, b.l);
        const oh = pr.inv ? -o.l : o.h, ol = pr.inv ? -o.h : o.l; e.ph = Math.max(e.ph, oh); e.pl = Math.min(e.pl, ol); }
      const ks = [...Q.keys()].sort((a, b) => a - b).slice(-3); let hit = null;
      for (let i = ks.length - 1; i >= 1 && !hit; i--) {
        const A = Q.get(ks[i - 1]), B = Q.get(ks[i]);
        const selfSwept = d === 1 ? B.sl < A.sl : B.sh > A.sh, peerSwept = d === 1 ? B.pl < A.pl : B.ph > A.ph;
        if (selfSwept !== peerSwept) hit = selfSwept ? `${d === 1 ? 'swept the low' : 'swept the high'}, ${pr.sym} refused` : `${pr.sym} ${d === 1 ? 'swept the low' : 'swept the high'}, this market held (stronger)`;
      }
      ch.smt = !!hit; info.smt = { peer: pr.sym, inv: !!pr.inv, note: hit };
      if (!hit) why.push(`no SMT divergence with ${pr.sym} over the last quarters`);
    }
  }
  const avail = Object.values(ch).filter(v => v !== null).length, score = Object.values(ch).filter(v => v === true).length;
  return { ch, info, why, score, avail };
}

/**
 * evaluate({ d, entry, sl, tp1, t, h1, h4, d1 })  — d: 1 BUY / -1 SELL; t: evaluation time (ms);
 * h1/h4/d1: candle arrays {t,o,h,l,c}. Returns a verdict object; never throws on thin data.
 */
function evaluate(x) {
  const out = { agent: 'Alchemist', v: 2, pass: false, score: 0, ch: { story: false, poi: false, trigger: false, path: false }, why: [], bias: 0 };
  try {
    const t = x.t || Date.now(), d = x.d;
    const d1 = closedAt(x.d1, D1, t), w1 = closedAt(weekly(x.d1 || []), 7 * D1, t), h4 = closedAt(x.h4, H4, t), h1 = closedAt(x.h1, H1, t);
    if (d1.length < 30 || h4.length < 40 || h1.length < 60) { out.why.push('not enough Daily/4H/1H history'); out.wait = true; return out; }
    const sd = structure(d1, 3), sw = structure(w1, 2);
    out.bias = sw.dir && sd.dir && sw.dir !== sd.dir ? 0 : (sd.dir || sw.dir);
    out.story = { daily: sd.dir, weekly: sw.dir, dailyLast: sd.last, weeklyLast: sw.last };
    out.ch.story = !!d && out.bias === d;
    if (!out.ch.story) out.why.push(out.bias === 0 ? 'Daily and Weekly storyline disagree / no structure' : `storyline is ${out.bias === 1 ? 'bullish' : 'bearish'}`);

    const s4 = structure(h4, 3), s1 = structure(h1, 3), j1 = h1.length - 1, a1 = s1.atr[j1] || 0;
    const px = Number.isFinite(x.entry) ? x.entry : h1[j1].c;
    const zones = [...pois(h4, s4, d, '4H'), ...pois(h1, s1, d, '1H')];
    const near = zones.filter(z => d === 1 ? px <= z.top + 0.25 * a1 && px >= z.bot - 0.1 * a1 : px >= z.bot - 0.25 * a1 && px <= z.top + 0.1 * a1);
    near.sort((p, q) => (p.kind.startsWith('4H') ? 0 : 1) - (q.kind.startsWith('4H') ? 0 : 1));
    out.poi = near[0] || null; out.ch.poi = !!out.poi;
    if (!out.ch.poi) out.why.push('price is not at a fresh 4H/1H point of interest');

    // trigger on the last three completed 1H candles
    let trig = null;
    for (let k = j1; k >= Math.max(1, j1 - 2) && !trig; k--) {
      const c = h1[k], p = h1[k - 1];
      if (d === 1 && c.c > c.o && p.c < p.o && c.c >= p.o && c.o <= p.c) trig = '1H bullish engulfing';
      else if (d === -1 && c.c < c.o && p.c > p.o && c.c <= p.o && c.o >= p.c) trig = '1H bearish engulfing';
      else if (out.poi && (d === 1 ? c.l <= out.poi.top && c.c > out.poi.top : c.h >= out.poi.bot && c.c < out.poi.bot)) trig = '1H close back out of POI';
    }
    if (!trig) { const e = s1.s && s1.s.events.filter(e => e.dir === d && j1 - e.i <= 5).pop(); if (e) trig = `1H ${e.type}`; }
    out.trigger = trig; out.ch.trigger = !!trig;
    if (!trig) out.why.push('no completed 1H trigger candle yet');

    // obstacle: nearest opposing 4H zone or Daily swing in the trade direction
    const opp = [...pois(h4, s4, -d, '4H').map(z => d === 1 ? z.bot : z.top),
      ...(sd.s ? sd.s.swings.filter(w => w.known <= d1.length - 1 && (d === 1 ? w.type === 'H' : w.type === 'L')).slice(-6).map(w => w.price) : [])]
      .filter(v => d === 1 ? v > px : v < px);
    const obstacle = opp.length ? (d === 1 ? Math.min(...opp) : Math.max(...opp)) : null;
    out.obstacle = obstacle;
    const tp1 = x.tp1, risk = Number.isFinite(x.sl) ? Math.abs(px - x.sl) : null;
    out.room = obstacle != null && risk ? Math.round(Math.abs(obstacle - px) / risk * 100) / 100 : null;
    out.ch.path = obstacle == null || !Number.isFinite(tp1) || (d === 1 ? tp1 <= obstacle : tp1 >= obstacle);
    if (!out.ch.path) out.why.push('first target is beyond the next obstacle');

    // invalidation (informative): beyond the POI distal edge
    if (out.poi) out.invalidation = d === 1 ? out.poi.bot - 0.2 * a1 : out.poi.top + 0.2 * a1;
    out.slBeyondInvalidation = out.invalidation != null && Number.isFinite(x.sl) ? (d === 1 ? x.sl <= out.invalidation : x.sl >= out.invalidation) : null;

    out.score = Object.values(out.ch).filter(Boolean).length;
    out.pass = out.score === 4;
    // SNR confluences (advisory, scored separately so the core 4-check verdict stays comparable)
    const sn = snrConfluence(x, { d, px, h1, h4, d1, a1, t });
    out.snr = { ch: sn.ch, score: sn.score, avail: sn.avail, why: sn.why, ...sn.info };
    out.full = out.score >= 3 && sn.score >= 2;     // pre-registered "full Alchemist + SNR" grade
  } catch (e) { out.why.push('error: ' + e.message); out.err = true; }
  return out;
}

module.exports = { evaluate, weekly, closedAt, peerOf, PEER, dayQuarter, nyMs };
