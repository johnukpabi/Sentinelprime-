// Sentinel Crypto engine: 8 agents, 3 signal routes (TREND · SMC · REVERSAL), A+/B+/B grading, trade lifecycle.
const I = require('./indicators');
const { aggregate, TF } = require('./feeds');

const DEFAULTS = { account: 10000, riskPct: 1, qualityBar: 75, aPlus: 80, ictMin: 4, dailyCap: 5, maxOpen: 10, stMult: 3, strictNews: true, guard: true, guardAt: 70, autoBE: false, qMinAll: 75, allAgents: true, slMinH1: 1.5, qHwOnly: true, ladder: [1, 2, 4], slMax: 2, tpMode: 'atr', strict: true, exitMode: 'ladder', maxLossMkt: 1, dayLossPct: 0,
  engine: 'sniper', maxCostPct: 4, synthSignals: false, sniperLadder: [1, 2, 4], gateLevel: 1,
  smcMin: 'B+', trendOn: false, trendMin: 'B+', trendMaxCost: 3, trendDip: 45, trendDipA: 40, trendLook: 6, aOnlyCls: ['crypto'],
  hwOn: true, coolReset: 50, coolMin: 30, hwSlCls: { crypto: 2 }, cryptoWeekend: true, hwCls: ['forex', 'metals', 'crypto'], hwRsiL: 3, hwRsiA: 2, hwTp: 0.2, hwTp2: 0.3, hwPart1: 0.5, hwSl: 3.5, hwCostTp: 0.25,
  mode: 'hw94', smcOn: false };
// desk modes: 94% = HI-WIN only (small target, very wide stop) · balanced = SMC → TREND → HI-WIN (85% win, bigger wins)
const MODES = { hw94: { mode: 'hw94', smcOn: false, trendOn: false, smcMin: 'B+', trendMin: 'B+', hwOn: true, hwTp: 0.2, hwTp2: 0.3, hwPart1: 0.5, hwSl: 3.5, hwRsiL: 3, dailyCap: 5, autoBE: false, qMinAll: 75, allAgents: true, slMinH1: 1.5, qHwOnly: true, coolReset: 50, coolMin: 30, hwCls: ['forex', 'metals', 'crypto'], hwSlCls: { crypto: 2 }, cryptoWeekend: true },
  balanced: { mode: 'balanced', smcOn: true, trendOn: true, smcMin: 'B+', trendMin: 'B+', hwOn: true, hwTp: 0.3, hwTp2: 0.6, hwPart1: 0.5, hwSl: 3.5, hwRsiL: 5, dailyCap: 5, autoBE: false, qMinAll: 75, allAgents: true, slMinH1: 1.5, qHwOnly: true, coolReset: 50, coolMin: 30, hwCls: ['forex', 'metals', 'crypto'], hwSlCls: { crypto: 2 }, cryptoWeekend: true  },
  // strict = HI-WIN (94% settings) + only the strongest SMC (A+ PRIME) and Trend (A+) — every signal Quality 75+ and 7/7 agents
  strict: { mode: 'strict', smcOn: true, trendOn: true, smcMin: 'A+', trendMin: 'A+', hwOn: true, hwTp: 0.2, hwTp2: 0.3, hwPart1: 0.5, hwSl: 3.5, hwRsiL: 3, dailyCap: 5, autoBE: false, qMinAll: 75, allAgents: true, slMinH1: 1.5, qHwOnly: false, coolReset: 50, coolMin: 30, hwCls: ['forex', 'metals', 'crypto'], hwSlCls: { crypto: 2 }, cryptoWeekend: true } };
// estimated round-trip spread as a fraction of price (used by the Spread agent; conservative retail numbers)
const SPREAD = { forex: 0.00012, metals: 0.00015, energy: 0.0004, indices: 0.00012, stocks: 0.0004, crypto: 0.0005, synthetic: 0.0002 };

const utcH = t => { const d = new Date(t); return d.getUTCHours() + d.getUTCMinutes() / 60; };
const killZone = t => { const h = utcH(t); return (h >= 7 && h < 10) ? 'London' : (h >= 12 && h < 15) ? 'New York' : null; };
const sgn = x => (x > 0 ? 1 : x < 0 ? -1 : 0);
// real-world weekend: FX / metals / energy / indices / stocks are shut Fri 21:00 → Sun 23:00 UTC (OKX metal swaps keep trading thin prices — ignore them)
const weekendShut = t => { const d = new Date(t), w = d.getUTCDay(), h = d.getUTCHours(); return w === 6 || (w === 5 && h >= 21) || (w === 0 && h < 23); };

// ── precompute everything for one market
function prepare(asset, m5all, h1, h4, settings = DEFAULTS) {
  const now = Date.now();
  const m5 = m5all.filter(c => c.t + TF.m5 <= now - 2000);           // closed bars only
  const forming = m5all.length && m5all[m5all.length - 1].t + TF.m5 > now - 2000 ? m5all[m5all.length - 1] : null;
  const m15 = aggregate(m5all, TF.m15);
  const P = { asset, m5, forming, settings };
  P.p5 = I.pack(m5); P.p15 = I.pack(m15); P.p1 = I.pack(h1); P.p4 = I.pack(h4);
  P.rsi2 = I.rsiW(m5.map(c => c.c), 2);
  P.st = I.supertrend(m5, P.p5.atr, settings.stMult || 3);
  P.ha = I.heikin(m5);
  P.s = I.smc(m5, P.p5.atr);
  P.map15 = I.htfMap(m5, m15, TF.m15); P.map1 = I.htfMap(m5, h1, TF.h1); P.map4 = I.htfMap(m5, h4, TF.h4);
  const realVol = m5.slice(-50).some(c => c.v > 0) && asset.cls !== 'forex' && asset.cls !== 'synthetic';
  P.realVol = realVol;
  const n = m5.length; P.flow = new Float64Array(n); P.buy = new Float64Array(n); P.vol = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const c = m5[i], r = c.h - c.l || 1e-12, v = realVol ? c.v : r / asset.pt;
    P.vol[i] = v; P.flow[i] = v * ((c.c - c.l) - (c.h - c.c)) / r; P.buy[i] = v * (c.c - c.l) / r;
  }
  return P;
}

const at = (pk, k) => (k >= 0 && k < pk.n ? k : -1);
function regimePct(P, j) {
  const a = P.p5.atr, x = a[j]; let below = 0, cnt = 0;
  for (let k = Math.max(20, j - 287); k <= j; k++) { cnt++; if (a[k] <= x) below++; }
  return cnt ? Math.round(below / cnt * 100) : 50;
}
function flowSum(P, j, n) { let s = 0, b = 0, v = 0; for (let k = Math.max(0, j - n + 1); k <= j; k++) { s += P.flow[k]; b += P.buy[k]; v += P.vol[k]; } return { delta: s, aggr: v ? b / v : 0.5 }; }
const activeF = (P, j) => P.s.fvgs.filter(f => f.i <= j && f.fill > j && j - f.i < 300);
const inverted = (P, j) => P.s.fvgs.filter(f => f.brk <= j && f.ibrk > j && j - f.brk < 200).map(f => ({ ...f, idir: -f.dir }));
const activeOB = (P, j) => P.s.obs.filter(o => o.i <= j && o.brk > j && j - o.i < 300);
const distTo = (z, p) => (p > z.top ? p - z.top : p < z.bot ? z.bot - p : 0);
// Agent 6 Demand/Supply inputs: classify recent, unbroken displacement OBs and apply them in the live 7-agent gate.
function supplyDemandZones(P, j, direction = 0) {
  const price = P.m5[j].c, atr = P.p5.atr[j] || 1e-12;
  const candidates = activeOB(P, j).filter(o => {
    const ev = P.m5[o.i], evAtr = P.p5.atr[o.i] || atr;
    return ev && o.top > o.bot && Math.abs(ev.c - ev.o) >= 0.8 * evAtr && (o.top - o.bot) <= 3 * (P.p5.atr[o.src] || evAtr);
  }).map(o => {
    const src = P.p5.atr[o.src] || atr, inside = price >= o.bot && price <= o.top;
    const distanceAtr = +(distTo(o, price) / atr).toFixed(2), tapped = Number.isFinite(o.tap) && o.tap <= j;
    return { role: o.dir === 1 ? 'DEMAND' : 'SUPPLY', dir: o.dir, top: o.top, bot: o.bot,
      state: inside ? 'IN ZONE' : tapped ? 'TESTED' : 'FRESH', distanceAtr, ageBars: j - o.i,
      impulseAtr: +((Math.abs(P.m5[o.i].c - P.m5[o.i].o)) / (P.p5.atr[o.i] || atr)).toFixed(2),
      widthAtr: +((o.top - o.bot) / src).toFixed(2), tapBar: tapped ? o.tap : null, srcBar: o.src, eventBar: o.i };
  });
  const nearest = dir => candidates.filter(z => z.dir === dir).sort((a, b) => a.distanceAtr - b.distanceAtr || a.ageBars - b.ageBars)[0] || null;
  const demand = nearest(1), supply = nearest(-1), aligned = direction === 1 ? demand : direction === -1 ? supply : null;
  const opposing = direction === 1 ? supply : direction === -1 ? demand : null;
  return { direction: direction === 1 ? 'BUY' : direction === -1 ? 'SELL' : 'NEUTRAL', demand, supply,
    aligned, opposing, alignedNearby: !!aligned && aligned.distanceAtr <= 1.5, opposingNearby: !!opposing && opposing.distanceAtr <= 1.5 };
}
const lastEvent = (P, j, maxAgo, dir, type) => { for (let k = P.s.events.length - 1; k >= 0; k--) { const e = P.s.events[k]; if (e.i > j) continue; if (j - e.i > maxAgo) return null; if ((!dir || e.dir === dir) && (!type || e.type === type)) return e; } return null; };
const lastSweep = (P, j, maxAgo, dir) => { for (let k = P.s.sweeps.length - 1; k >= 0; k--) { const s = P.s.sweeps[k]; if (s.i > j) continue; if (j - s.i > maxAgo) return null; if (!dir || s.dir === dir) return s; } return null; };
function htfTrend(P, pk, map, j) { const k = map[j]; return k >= 0 ? pk.trend[k] : 0; }

// ── AGENT 1: Quant ATR volatility
function agent1(P, j) {
  const atr = P.p5.atr[j], pct = regimePct(P, j);
  return { tr: P.p5.tr[j], atr, atrPts: atr / P.asset.pt, pct, regime: pct >= 80 ? 'HIGH' : pct >= 20 ? 'NORMAL' : 'LOW', band: atr * (P.settings.stMult || 3), pass: pct >= 15,
    spark: Array.from(P.p5.atr.slice(Math.max(0, j - 79), j + 1)) };
}
// ── AGENT 2: TrendRider + BreakoutHunter (Supertrend + Heikin-Ashi trigger)
function haChecks(P, j, d) {
  const { o, h, l, c } = P.ha, body = Math.abs(c[j] - o[j]), rng = h[j] - l[j] || 1e-12;
  const wick = d === 1 ? Math.min(o[j], c[j]) - l[j] : h[j] - Math.max(o[j], c[j]);
  return {
    haColor: d === 1 ? c[j] > o[j] : c[j] < o[j],
    noWick: wick <= 0.08 * rng && body > 0,
    breakHA: j > 0 && (d === 1 ? P.m5[j].c > h[j - 1] : P.m5[j].c < l[j - 1]),
    momentum: d === 1 ? P.p5.rsi[j] > 50 && P.p5.rsi[j] >= P.p5.rsi[j - 1] : P.p5.rsi[j] < 50 && P.p5.rsi[j] <= P.p5.rsi[j - 1],
    stAligned: P.st.dir[j] === d,
  };
}
function agent2(P, j) {
  const d = P.st.dir[j], ch = haChecks(P, j, d), all = Object.values(ch).every(Boolean);
  let flipAgo = 0; while (flipAgo < 60 && j - flipAgo - 1 >= 0 && P.st.dir[j - flipAgo - 1] === d) flipAgo++;
  const prevAll = j > 0 && Object.values(haChecks(P, j - 1, d)).every(Boolean);
  return { dir: d, line: P.st.line[j], checks: ch, count: Object.values(ch).filter(Boolean).length, all, trigger: all && (!prevAll || flipAgo <= 2) ? d : 0, flipAgo,
    rsi: P.p5.rsi[j], haClose: P.ha.c[j], distPts: Math.abs(P.m5[j].c - P.st.line[j]) / P.asset.pt };
}
// ── AGENT 3: MTF & order flow (STRONG 8 + SMC 6)
function strongChecks(P, j, d) {
  const c = P.m5[j].c, e = P.p5.ema[j], atr = P.p5.atr[j], f = flowSum(P, j, 12), rsi = P.p5.rsi[j];
  const ch = {
    t15: htfTrend(P, P.p15, P.map15, j) === d, t1h: htfTrend(P, P.p1, P.map1, j) === d, t4h: htfTrend(P, P.p4, P.map4, j) !== -d,
    flow: sgn(f.delta) === d, vol: regimePct(P, j) >= 15, rsi: d === 1 ? rsi > 50 && rsi < 75 : rsi < 50 && rsi > 25,
    slope: j >= 5 && sgn(P.p5.ema[j] - P.p5.ema[j - 5]) === d, ext: Math.abs(c - e) <= 2.5 * atr,
  };
  return { ch, count: Object.values(ch).filter(Boolean).length };
}
function smcChecks(P, j, d) {
  const c = P.m5[j].c, atr = P.p5.atr[j], ev = lastEvent(P, j, 30, d), sw = lastSweep(P, j, 30, d);
  const fv = activeF(P, j).filter(f => f.dir === d && distTo(f, c) <= 1.5 * atr);
  const ifv = inverted(P, j).filter(f => f.idir === d && distTo(f, c) <= 2 * atr);
  const ob = activeOB(P, j).filter(o => o.dir === d && distTo(o, c) <= 2 * atr);
  const tgt = c + d * 2 * atr;
  const opp = [...activeF(P, j).filter(f => f.dir === -d), ...activeOB(P, j).filter(o => o.dir === -d)]
    .some(z => d === 1 ? z.bot > c && z.bot < tgt : z.top < c && z.top > tgt);
  const ch = { bos: !!ev, sweep: !!sw, fvg: fv.length > 0, ifvg: ifv.length > 0, ob: ob.length > 0, clear: !opp };
  // sequence: sweep → CHoCH → FVG retest on this bar
  let seq = false;
  if (sw) {
    const choch = P.s.events.find(e => e.i > sw.i && e.i <= j && e.dir === d && e.type === 'CHoCH');
    if (choch) {
      const x = P.m5[j];
      seq = P.s.fvgs.some(f => f.dir === d && f.i > sw.i && f.i < j && f.fill > j && f.tap >= j - 2 && f.tap <= j &&
        (d === 1 ? x.l <= f.top && x.c > f.top : x.h >= f.bot && x.c < f.bot));
    }
  }
  return { ch, count: Object.values(ch).filter(Boolean).length, seq, evType: ev ? ev.type : null, sweepSide: sw ? sw.side : null, sweepExt: sw ? sw.ext : null };
}
// ── AGENT 6: ICT concepts
function ictChecks(P, j, d) {
  const b = P.m5, atr = P.p5.atr[j];
  let disp = 0; for (let k = Math.max(0, j - 9); k <= j; k++) { const bd = (b[k].c - b[k].o) * d; if (bd > 0) disp = Math.max(disp, bd / (P.p5.atr[k] || atr)); }
  let hi = -Infinity, lo = Infinity; for (let k = Math.max(0, j - 47); k <= j; k++) { hi = Math.max(hi, b[k].h); lo = Math.min(lo, b[k].l); }
  const pos = hi > lo ? (b[j].c - lo) / (hi - lo) : 0.5;
  const k15 = P.map15[j]; let flow15 = false;
  if (k15 >= 1) { const x = P.p15.b; flow15 = P.p15.trend[k15] === d || (sgn(x[k15].c - x[k15].o) === d && sgn(x[k15 - 1].c - x[k15 - 1].o) === d); }
  const kz = killZone(b[j].t + TF.m5);
  const ch = { mss: !!lastEvent(P, j, 20, d, 'CHoCH'), raid: !!lastSweep(P, j, 30, d), disp: disp >= 1.2, fvg: P.s.fvgs.some(f => f.dir === d && f.i <= j && j - f.i <= 20 && f.fill > j),
    pd: d === 1 ? pos < 0.5 : pos > 0.5, kz: !!kz, flow15 };
  return { ch, count: Object.values(ch).filter(Boolean).length, pos, disp, kz };
}
// ── AGENT 7: Money flow · wicks · imbalance (reversal gate)
function revChecks(P, j, d) {
  const b = P.m5, x = b[j], atr = P.p5.atr[j], f12 = flowSum(P, j, 12), f3 = flowSum(P, j, 3);
  let rej = false; for (let k = Math.max(0, j - 2); k <= j; k++) { const y = b[k], body = Math.abs(y.c - y.o) || P.asset.pt, wick = d === 1 ? Math.min(y.o, y.c) - y.l : y.h - Math.max(y.o, y.c); if (wick >= 1.25 * body) rej = true; }
  let avgR = 0; for (let k = Math.max(0, j - 20); k < j; k++) avgR += b[k].h - b[k].l; avgR /= Math.min(20, j) || 1;
  const k1 = P.map1[j], h1 = P.p1.b;
  const near = [...activeF(P, j).filter(z => z.dir === d && j - z.i < 60), ...inverted(P, j).filter(z => z.idir === d), ...activeOB(P, j).filter(o => o.dir === d && o.tap >= j - 3)].some(z => distTo(z, x.c) <= atr);
  const ch = {
    flow12: sgn(f12.delta) === d, flow3: sgn(f3.delta) === d, verified: P.realVol, body: sgn(x.c - x.o) === d && Math.abs(x.c - x.o) >= 0.5 * (x.h - x.l),
    wick: rej, fresh: !!lastEvent(P, j, 11, d), sweep: !!lastSweep(P, j, 12, d), a15: htfTrend(P, P.p15, P.map15, j) === d || (P.map15[j] >= 0 && sgn(P.p15.b[P.map15[j]].c - P.p15.b[P.map15[j]].o) === d),
    a1h: k1 >= 0 && (P.p1.trend[k1] === d || sgn(h1[k1].c - h1[k1].o) === d), zone: near, imb: x.h - x.l >= 1.2 * avgR,
  };
  const count = Object.values(ch).filter(Boolean).length;
  const strict = count >= 9 && ch.flow12 && (ch.verified || ch.flow3) && ch.wick && ch.fresh && ch.sweep && ch.a15 && ch.a1h && ch.zone;
  return { ch, count, strict, f12, f3 };
}
// ── AGENT 4: reversal radar for a position/bias in direction d (score of a move AGAINST d)
function radar(P, j, d) {
  const b = P.m5, { o, c, h, l } = P.ha; let s = 0;
  if (P.st.dir[j] === -d) s += 40; else if (Math.abs(b[j].c - P.st.line[j]) <= 0.5 * P.p5.atr[j]) s += 20;
  for (let k = j; k > j - 2 && k >= 0; k--) {
    const opp = d === 1 ? c[k] < o[k] : c[k] > o[k]; if (!opp) continue; s += 15;
    const rng = h[k] - l[k] || 1e-12, wick = d === 1 ? h[k] - Math.max(o[k], c[k]) : Math.min(o[k], c[k]) - l[k];
    if (wick <= 0.08 * rng) s += 5;
  }
  const r = P.p5.rsi; let crossed = false; for (let k = j; k > j - 3 && k > 0; k--) if (d === 1 ? r[k] < 50 && r[k - 1] >= 50 : r[k] > 50 && r[k - 1] <= 50) crossed = true;
  if (crossed) s += 20; else if (j >= 3 && (d === 1 ? r[j - 3] - r[j] > 5 : r[j] - r[j - 3] > 5)) s += 10;
  return Math.min(100, s);
}
function guardExit(P, j, d) {   // ST flipped + 2 HA candles against with no wick + RSI crossed 50
  const { o, c, h, l } = P.ha;
  const flip = P.st.dir[j] === -d;
  let ha = 0; for (let k = j; k > j - 2 && k >= 0; k--) { const rng = h[k] - l[k] || 1e-12, opp = d === 1 ? c[k] < o[k] : c[k] > o[k], wick = d === 1 ? h[k] - Math.max(o[k], c[k]) : Math.min(o[k], c[k]) - l[k]; if (opp && wick <= 0.08 * rng) ha++; }
  const r = P.p5.rsi[j], rsi = d === 1 ? r < 50 : r > 50;
  return { hit: flip && ha >= 2 && rsi, flip, ha, rsi: r };
}

// ── news context for a market (bias -10..10, blocking calendar events)
function newsContext(asset, news, T) {
  const ent = (news && news.entities) || {}, g = e => (ent[e] ? ent[e].score : 0);
  let bias = 0;
  if (asset.cls === 'forex') bias = g(asset.base) - g(asset.quote);
  else if (asset.cls === 'crypto') bias = 0.6 * g(asset.ent) + 0.4 * g('CRYPTO') - 0.15 * g('USD');
  else if (asset.cls === 'metals') bias = g(asset.ent) + (asset.ent === 'GOLD' ? 0 : 0.5 * g('GOLD')) - 0.5 * g('USD');
  else if (asset.cls === 'energy') bias = g(asset.ent) - 0.3 * g('USD');
  else if (asset.cls === 'indices' || asset.cls === 'stocks') bias = g('STOCKS') + (asset.cls === 'stocks' ? g(asset.sym) : 0);
  bias = Math.round(bias * 10);
  const cal = (news && news.calendar) || [];
  const block = asset.ccy.length ? cal.find(e => e.impact === 'High' && asset.ccy.includes(e.country) && T >= e.t - 15 * 60e3 && T <= e.t + 30 * 60e3) : null;
  return { bias, block };
}

// ── quality score 0..100
function quality(P, j, d, parts) {
  const st = parts.strong || strongChecks(P, j, d), sm = parts.smc || smcChecks(P, j, d), ic = parts.ict || ictChecks(P, j, d), ha = haChecks(P, j, d);
  const nb = parts.news ? parts.news.bias * d : 0;
  const q = st.count * 5 + sm.count * 3 + ic.count * 3 + Object.values(ha).filter(Boolean).length * 2 + (nb > 1 ? 5 : nb < -1 ? 0 : 3) + (htfTrend(P, P.p4, P.map4, j) === d ? 6 : 0);
  return { q: Math.round(q), st, sm, ic, ha };
}

// ── AGENT 9: SMC Sniper (research-validated route)
// 1H + 4H trend agree → price pulls back and taps a with-trend 5m Fair Value Gap (discount for buys / premium for sells)
// → a 5m break of structure in the trend direction on this bar. Stop beyond the pullback extreme, targets 1R / 2R / 4R.
function sniperChecks(P, j) {
  const k1 = P.map1[j], k4 = P.map4[j], out = { pass: false, d: 0, ch: { t1h: false, t4h: false, tap: false, bos: false, stop: false, spread: false } };
  if (k1 < 20 || k4 < 5) return out;
  const d = P.p1.trend[k1]; out.d = d; if (!d) return out;
  out.ch.t1h = true; out.ch.t4h = P.p4.trend[k4] === d;
  let ev = null; for (let k = P.s.events.length - 1; k >= 0; k--) if (P.s.events[k].i <= j) { ev = P.s.events[k]; break; }
  out.ch.bos = !!ev && ev.i === j && ev.dir === d;
  const tapped = P.s.fvgs.find(f => f.dir === d && f.tap < j && j - f.tap <= 12 && f.fill > f.tap && f.i < f.tap && j - f.i < 150);
  out.ch.tap = !!tapped;
  if (!(out.ch.t4h && out.ch.bos && tapped)) return out;
  const b = P.m5, atr = P.p5.atr[j], a1 = P.p1.atr[k1] || atr * 3.5;
  let ext = b[j].c; for (let k = tapped.tap; k <= j; k++) ext = d === 1 ? Math.min(ext, b[k].l) : Math.max(ext, b[k].h);
  let dist = (b[j].c - (ext - d * 0.25 * atr)) * d; if (!(dist > 0)) return out;
  dist = Math.max(dist, atr);
  out.ch.stop = dist <= 1.5 * a1; out.dist = dist; out.fvg = tapped;
  out.cost = (SPREAD[P.asset.cls] || 0.0003) * b[j].c / dist;
  out.ch.spread = out.cost <= (P.settings.maxCostPct || 4) / 100;
  out.pass = out.ch.stop && out.ch.spread;
  out.agents = specialists(P, j, d, tapped, dist);
  return out;
}

// ── TREND agent (solid & strict, research-validated): 4H trend → 1H pullback to the EMA with an RSI dip →
// a 1H candle closes back through the prior high/low with RSI crossing 50. Acts only on the first 5m bar after the 1H close.
// Stop beyond the pullback extreme (+0.25 × 1H ATR), targets 1R / 2R / 4R, spread ≤ trendMaxCost % of the stop.
// Grade: A+ when the pullback was deep (RSI ≤ 40 / ≥ 60), B+ otherwise.
function trendChecks(P, j) {
  const S = P.settings, out = { pass: false, d: 0, grade: null, ch: { t4h: false, pull: false, dip: false, cross: false, brk: false, fresh: false, stop: false, spread: false } };
  const k1 = P.map1[j], k4 = P.map4[j]; if (k1 < 30 || k4 < 5) return out;
  const H = P.p1.b, e = P.p1.ema, r = P.p1.rsi, d = P.p4.trend[k4] || 0; out.d = d; if (!d) return out;
  out.ch.t4h = true;
  const look = S.trendLook || 6, dipB = S.trendDip || 45, dipA = S.trendDipA || 40;
  let ext = H[k1].c, deep = false;
  for (let k = k1 - look; k < k1; k++) {
    if (d === 1 ? H[k].l <= e[k] : H[k].h >= e[k]) out.ch.pull = true;
    if (d === 1 ? r[k] <= dipB : r[k] >= 100 - dipB) out.ch.dip = true;
    if (d === 1 ? r[k] <= dipA : r[k] >= 100 - dipA) deep = true;
    ext = d === 1 ? Math.min(ext, H[k].l) : Math.max(ext, H[k].h);
  }
  out.deep = deep; out.rsi1 = Math.round(r[k1]);
  out.ch.cross = d === 1 ? r[k1] > 50 && r[k1 - 1] <= 50 : r[k1] < 50 && r[k1 - 1] >= 50;
  out.ch.brk = d === 1 ? H[k1].c > H[k1 - 1].h : H[k1].c < H[k1 - 1].l;
  out.ch.fresh = (j < 1 || P.map1[j - 1] !== k1) && P.m5[j].t + TF.m5 - (H[k1].t + TF.h1) <= 10 * 60e3;
  if (!(out.ch.pull && out.ch.dip && out.ch.cross && out.ch.brk)) return out;
  const atr = P.p5.atr[j], a1 = P.p1.atr[k1] || atr * 3.5, c = P.m5[j].c;
  let dist = (c - (ext - d * 0.25 * a1)) * d; if (!(dist > 0)) return out;
  dist = Math.max(dist, atr);
  out.ch.stop = dist <= 3 * a1; out.dist = dist;
  out.cost = (SPREAD[P.asset.cls] || 0.0003) * c / dist;
  out.ch.spread = out.cost <= (S.trendMaxCost || 3) / 100;
  out.grade = deep ? 'A+' : 'B+';
  out.pass = out.ch.fresh && out.ch.stop && out.ch.spread;
  return out;
}

// ── HI-WIN agent (research-validated, high win rate): 1H + 4H trend agree → a sharp 5m dip (RSI-2 ≤ 5 / ≥ 95)
// → enter on the close. ONE small target (0.3 × 1H ATR) and a wide, rarely touched stop (4 × 1H ATR). Whole position closes at the target.
// 24h time stop, no new entries after Fri 19:00 UTC, everything flat by Fri 20:45 UTC, exits at the next open if a session gap appears.
// Grade: A+ when the dip is extreme (RSI-2 ≤ 2 / ≥ 98), B+ otherwise. Forex + metals only (indices/stocks/energy/crypto lost after costs).
function hwChecks(P, j) {
  const S = P.settings, a = P.asset, out = { pass: false, d: 0, grade: null, ch: { mkt: false, t1h: false, t4h: false, dip: false, spread: false, time: false } };
  out.ch.mkt = (S.hwCls || ['forex', 'metals']).includes(a.cls);
  const k1 = P.map1[j], k4 = P.map4[j]; if (k1 < 20 || k4 < 5) return out;
  const d = P.p1.trend[k1] || 0; out.d = d; if (!d) return out;
  out.ch.t1h = true; out.ch.t4h = P.p4.trend[k4] === d;
  const r = P.rsi2[j], L = S.hwRsiL || 5, LA = S.hwRsiA || 2;
  out.ch.dip = d === 1 ? r <= L : r >= 100 - L;
  const dt = new Date(P.m5[j].t); out.ch.time = (a.cls === 'crypto' && S.cryptoWeekend) || (!(dt.getUTCDay() === 5 && dt.getUTCHours() >= 19) && !weekendShut(P.m5[j].t));
  const a1 = P.p1.atr[k1], c = P.m5[j].c; if (!a1) return out;
  out.dist = ((S.hwSlCls && S.hwSlCls[a.cls]) || S.hwSl || 4) * a1; out.tpd = (S.hwTp || 0.3) * a1; out.tp2d = (S.hwTp2 || 0) * a1;
  const spr = (SPREAD[a.cls] || 0.0003) * c; out.cost = spr / out.dist;
  out.ch.spread = spr <= (S.hwCostTp || 0.25) * out.tpd;
  out.grade = (d === 1 ? r <= LA : r >= 100 - LA) ? 'A+' : 'B+';
  out.pass = Object.values(out.ch).every(Boolean);
  return out;
}

// ── HI-WIN quality score (0–100), built for dip-in-trend entries (the classic score rewards momentum, which a dip lacks)
function hwQuality(P, j, d, hw, nw) {
  const a = P.asset, k1 = P.map1[j], k4 = P.map4[j], r = P.rsi2[j], x = d === 1 ? r : 100 - r, f = {};
  f.dip = x <= 1 ? 15 : x <= 2 ? 12 : x <= 3 ? 8 : 4;                                          // how extreme the dip is
  const e1 = P.p1.ema, a1 = P.p1.atr[k1] || 1e-12, sl = k1 >= 5 ? (e1[k1] - e1[k1 - 5]) * d / a1 : 0;
  f.slope = sl >= 0.6 ? 15 : sl >= 0.3 ? 10 : sl > 0 ? 5 : 0;                                   // 1H trend strength (EMA-20 slope, in ATR)
  const r4 = P.p4.rsi[k4], z4 = d === 1 ? r4 : 100 - r4;
  f.h4 = z4 >= 50 && z4 <= 72 ? 10 : z4 > 72 ? 4 : 0;                                            // 4H in a healthy trend zone, not stretched
  const t15 = htfTrend(P, P.p15, P.map15, j); f.m15 = t15 === d ? 10 : t15 === 0 ? 5 : 0;      // 15m not against
  const ct = hw.tpd ? (SPREAD[a.cls] || 0.0003) * P.m5[j].c / hw.tpd : 1;
  f.cost = ct <= 0.1 ? 15 : ct <= 0.18 ? 10 : 5;                                                // spread small vs the target
  const h = new Date(P.m5[j].t).getUTCHours();
  f.session = a.cls === 'crypto' ? (h >= 12 && h < 21 ? 10 : 6) : (h >= 7 && h < 17 ? 10 : 4);  // liquid hours
  const nb = nw && nw.bias != null ? nw.bias * d : 0; f.news = nw && nw.block ? 0 : nb >= 0 ? 10 : nb > -2 ? 5 : 0;
  const pct = regimePct(P, j); f.vol = pct >= 20 && pct <= 85 ? 10 : 3;                           // normal volatility
  f.gates = 5;                                                                                   // passed every HI-WIN gate
  return { q: Object.values(f).reduce((t, v) => t + v, 0), f };
}

// ── 7-AGENT COUNCIL for HI-WIN signals: every agent must pass before a dip-in-trend signal is published.
// Each agent checks what matters for a dip entry (the SMC/momentum check-lists are built for breakouts, not dips).
function hwCouncil(P, j, d, hw, nw, kind) {   // kind: undefined = HI-WIN dip · 'smc' · 'trend' (breakout / pullback-in-4H-trend)
  const S = P.settings, a = P.asset, b = P.m5, x = b[j], c = x.c, atr = P.p5.atr[j] || 1e-12, k1 = P.map1[j], k4 = P.map4[j];
  const a1 = P.p1.atr[k1] || atr, pct = regimePct(P, j), tp1 = c + d * hw.tpd, tp2 = c + d * (hw.tp2d || hw.tpd);
  // 1 · Market Pulse — trend on 1H + 4H agrees, volatility normal (not dead, not panic)
  const A1 = kind === 'rev' ? { alive: pct >= 10, calm: pct <= 97 } : kind === 'trend' ? { t4h: P.p4.trend[k4] === d, alive: pct >= 10, calm: pct <= 97 } : { t1h: P.p1.trend[k1] === d, t4h: P.p4.trend[k4] === d, alive: pct >= 10, calm: pct <= 97 };
  // 2 · Risk Guardian — spread small vs the target, stop distance sane, position size valid
  const A2 = { spread: !!hw.ch.spread, stop: hw.dist > 0 && hw.dist <= 6 * a1, size: hw.dist > 0 };
  // 3 · News Shield — no high-impact event window, headline tone not against
  const nb = nw && nw.bias != null ? nw.bias * d : 0;
  const A3 = { noEvent: !(nw && nw.block), tone: nb > -3 };
  // 4 · ICT & Reversal — buying in discount / selling in premium, no panic candle, reversal radar not hot
  let hi = -Infinity, lo = Infinity; for (let k = Math.max(0, j - 47); k <= j; k++) { hi = Math.max(hi, b[k].h); lo = Math.min(lo, b[k].l); }
  const pos = hi > lo ? (c - lo) / (hi - lo) : 0.5;
  let panic = 0; for (let k = Math.max(0, j - 5); k <= j; k++) panic = Math.max(panic, (b[k].o - b[k].c) * d / (P.p5.atr[k] || atr));
  const A4 = kind === 'rev' ? { pd: (d === 1 ? pos : 1 - pos) <= 0.5, noPanic: true } : kind ? { noPanic: panic < (S.agPanic || 2), noDiv: true } : { notTop: (d === 1 ? pos : 1 - pos) <= (S.agPos || 0.8), noPanic: panic < (S.agPanic || 2) };
  // 5 · SMC Sniper — the dip is a pullback to value on the 1H (near the 1H EMA, not a collapse through it)
  const e1 = P.p1.ema[k1], dv = (c - e1) * d / a1;
  const A5 = kind === 'rev' ? { belowValue: dv <= -1, hookCandle: (c - x.o) * d > 0 } : kind ? { value: dv >= -(S.agValue != null ? S.agValue : 0.5), setup: true } : { value: dv >= -(S.agValue != null ? S.agValue : 0.5), notChase: dv <= 3 };
  // 6 · Zones (FVG / iFVG / OB + Demand/Supply) — existing opposing-zone checks plus required directional confluence.
  const opp = [...activeF(P, j).filter(f => f.dir === -d), ...activeOB(P, j).filter(o => o.dir === -d)];
  const blocks = opp.filter(z => d === 1 ? z.bot > c && z.bot < tp2 : z.top < c && z.top > tp2);
  const inside = opp.filter(z => c <= z.top && c >= z.bot);
  const blocks1 = opp.filter(z => d === 1 ? z.bot > c && z.bot < tp1 : z.top < c && z.top > tp1);
  const sd = supplyDemandZones(P, j, d); // active, unbroken demand/supply OBs; a prior test does not invalidate the zone
  const A6 = { notInside: inside.length === 0, alignedDS: sd.alignedNearby, clearOpposingDS: !sd.opposingNearby };
  if (S.agPath) A6.pathTp = S.agPath === 2 ? blocks.length === 0 : blocks1.length === 0;
  // 7 · Structure & Liquidity — no fresh decisive break of structure against the trade; 15m structure not flipped hard
  let bosAg = false; for (let k = P.s.events.length - 1; k >= 0; k--) { const e = P.s.events[k]; if (e.i > j) continue; if (j - e.i > 6) break; if (e.dir === -d && e.type === 'BOS') { const eb = b[e.i]; if (Math.abs(eb.c - eb.o) >= 1.2 * (P.p5.atr[e.i] || atr)) bosAg = true; } }
  const t15 = htfTrend(P, P.p15, P.map15, j);
  const A7 = kind === 'rev' ? { flipped: true, m15: S.rev && S.rev.m15 ? t15 !== -d : true } : { noBosAgainst: !bosAg, m15: S.agM15 === false ? true : t15 !== -d };
  const mk = (name, ch) => ({ name, ch, pass: Object.values(ch).every(Boolean) });
  const zoneAgent = mk('Zones FVG/OB', A6); zoneAgent.supplyDemand = sd; // Demand/Supply alignment and opposing-zone proximity are part of the 7-agent vote
  const ag = { pulse: mk('Market Pulse', A1), risk: mk('Risk Guardian', A2), news: mk('News Shield', A3), ict: mk('ICT & Reversal', A4),
    sniper: mk('SMC Sniper', A5), zones: zoneAgent, struct: mk('Structure & Liquidity', A7) };
  return { agents: ag, n: Object.values(ag).filter(v => v.pass).length, pass: Object.values(ag).every(v => v.pass), supplyDemand: sd,
    raw: { pct, pos, panic, dv, blocks: blocks.length, blocks1: blocks1.length, inside: inside.length, bosAg, t15 } };
}

// ── SPECIALIST AGENTS (strict check-lists on top of the Sniper setup). Each returns { ch, pass }.
function specialists(P, j, d, f, dist) {
  const b = P.m5, x = b[j], atr = P.p5.atr[j], w0 = f.tap - 12;
  const pass = ch => Object.values(ch).every(Boolean);
  // A10 · FVG / iFVG agent: a real imbalance — big enough, made by displacement, never filled, never closed through
  const fa = P.p5.atr[f.i] || atr, mid = b[f.i - 1] || b[f.i];
  const fvgCh = { size: f.top - f.bot >= 0.25 * fa, disp: (mid.c - mid.o) * d >= 1.0 * fa, unfilled: f.fill > j, held: f.brk > j };
  const ifvg = P.s.fvgs.some(g => g.dir === -d && g.brk <= j && g.ibrk > j && j - g.brk < 200 &&
    b.slice(Math.max(0, w0), j + 1).some(y => d === 1 ? y.l <= g.top && y.c >= g.bot : y.h >= g.bot && y.c <= g.top));
  const fvg = { ch: fvgCh, ifvg, pass: pass(fvgCh) || (ifvg && fvgCh.held && fvgCh.unfilled) };
  // A11 · Order-block agent: unbroken with-trend OB, first tapped in this pullback, overlapping the FVG, born from a displacement break
  const ob = P.s.obs.find(o => o.dir === d && o.i < j && o.brk > j && o.tap >= w0 && o.tap <= j && j - o.i < 200 &&
    o.top >= f.bot - 0.5 * atr && o.bot <= f.top + 0.5 * atr);
  let obDisp = false; if (ob) { const e = b[ob.i]; obDisp = Math.abs(e.c - e.o) >= 0.8 * (P.p5.atr[ob.i] || atr); }
  const obCh = { exists: !!ob, unbroken: !!ob, firstTap: !!ob, overlapFvg: !!ob, displacement: obDisp };
  const obA = { ch: obCh, pass: pass(obCh), zone: ob ? { top: ob.top, bot: ob.bot } : null };
  // A12 · BOS / CHoCH agent: decisive break — clear margin, strong body, closes near the extreme, 15m not against
  let ev = null; for (let k = P.s.events.length - 1; k >= 0; k--) if (P.s.events[k].i === j) { ev = P.s.events[k]; break; }
  const rng = x.h - x.l || 1e-12, body = (x.c - x.o) * d;
  const bosCh = { brk: !!ev && ev.dir === d, margin: !!ev && (x.c - ev.level) * d >= 0.1 * atr, body: body >= 0.5 * rng && body >= 0.6 * atr,
    closeStrong: d === 1 ? (x.c - x.l) / rng >= 0.7 : (x.h - x.c) / rng >= 0.7, m15: htfTrend(P, P.p15, P.map15, j) !== -d };
  const bos = { ch: bosCh, pass: pass(bosCh), type: ev ? ev.type : null };
  // A13 · Liquidity-sweep agent: the pullback ran stops beyond a prior swing, then closed back — before the break
  const sw = P.s.sweeps.filter(z => z.dir === d && z.i >= w0 && z.i < j).pop();
  const swCh = { swept: !!sw, depth: !!sw && (sw.ext - sw.level) * -d >= 0.05 * atr, beforeBreak: !!sw && sw.i < j, stopBeyond: !!sw && (x.c - d * dist - sw.ext) * d <= 0 };
  const sweep = { ch: swCh, pass: pass(swCh), level: sw ? sw.level : null };
  // A14 · SMC agent: 15m/1H/4H aligned, entry in discount (buy) / premium (sell) of the 1H range, clear path to 2R
  const k1 = P.map1[j], H = P.p1.b; let hi = -Infinity, lo = Infinity; for (let k = Math.max(0, k1 - 23); k <= k1; k++) { hi = Math.max(hi, H[k].h); lo = Math.min(lo, H[k].l); }
  let pbx = x.c; for (let k = f.tap; k <= j; k++) pbx = d === 1 ? Math.min(pbx, b[k].l) : Math.max(pbx, b[k].h);     // the pullback extreme
  const pos = hi > lo ? (pbx - lo) / (hi - lo) : 0.5, tgt = x.c + d * 2 * dist;
  const opp = [...P.s.fvgs.filter(g => g.dir === -d && g.i <= j && g.fill > j && j - g.i < 300), ...P.s.obs.filter(o => o.dir === -d && o.i <= j && o.brk > j && j - o.i < 300)]
    .some(z => d === 1 ? z.bot > x.c && z.bot < tgt : z.top < x.c && z.top > tgt);
  const smcCh = { m15: htfTrend(P, P.p15, P.map15, j) === d, h1: P.p1.trend[k1] === d, h4: P.p4.trend[P.map4[j]] === d, pd: d === 1 ? pos <= 0.5 : pos >= 0.5, clear: !opp };
  const smc = { ch: smcCh, pass: pass(smcCh), pos };
  return { fvg, ob: obA, bos, sweep, smc };
}

// ── evaluate signal routes on closed bar j
function routes(P, j, ctx) {
  if ((P.settings.engine || 'sniper') === 'sniper') return sniperRoute(P, j, ctx);
  const S = P.settings, x = P.m5[j], T = x.t + TF.m5, atr = P.p5.atr[j];
  if (!atr || j < 60) return null;
  const news = ctx.news ? newsContext(P.asset, ctx.news, T) : { bias: 0, block: null };
  let cands = [];
  const a2 = agent2(P, j);
  if (a2.trigger) {
    const d = a2.trigger, st = strongChecks(P, j, d), ic = ictChecks(P, j, d);
    if (st.count >= 8 && ic.count >= Math.max(4, S.ictMin)) cands.push({ route: 'TREND', d, st, ic });   // tightened: all 8 STRONG checks
  }
  const ev = lastEvent(P, j, 24, 0, 'CHoCH');
  if (ev) {
    const d = ev.dir, sm = smcChecks(P, j, d);
    // very strong SMC only: sweep → CHoCH → FVG retest on this bar, with BOS, FVG, clear path, HTF alignment and displacement
    if (sm.seq && sm.count >= 5 && sm.ch.sweep && sm.ch.bos && sm.ch.fvg && sm.ch.clear) {
      const st = strongChecks(P, j, d), ic = ictChecks(P, j, d);
      if (st.count >= 7 && st.ch.t4h && st.ch.t1h && ic.ch.disp && ic.count >= 4) cands.push({ route: 'SMC', d, st, sm, ic });
    }
  }
  {
    const d = -P.st.dir[j], rv = revChecks(P, j, d);
    if (rv.strict) { const ic = ictChecks(P, j, d); if (ic.count >= Math.max(6, S.ictMin)) cands.push({ route: 'REVERSAL', d, rv, ic }); }   // tightened: ICT 6/7
  }
  if (ctx.only) cands = cands.filter(c => c.route === ctx.only);
  if (!cands.length) return null;
  let best = null;
  for (const c of cands) {
    const qq = quality(P, j, c.d, { strong: c.st, smc: c.sm, ict: c.ic, news });
    c.qual = qq; if (!best || qq.q > best.qual.q) best = c;
  }
  const c = best, d = c.d, q = c.qual;
  // stop / targets
  let sl;
  if (c.route === 'REVERSAL') { let ext = x.c; for (let k = Math.max(0, j - 3); k <= j; k++) ext = d === 1 ? Math.min(ext, P.m5[k].l) : Math.max(ext, P.m5[k].h); sl = ext - d * 0.2 * atr; }
  else if (c.route === 'SMC' && q.sm.sweepExt != null && Math.abs(q.sm.sweepExt - x.c) <= 4 * atr) sl = q.sm.sweepExt - d * 0.2 * atr;
  else sl = P.st.line[j] - d * 0.1 * atr;
  let dist = (x.c - sl) * d;
  if (!(dist > 0)) dist = atr; dist = Math.min((S.slMax || 4) * atr, Math.max(0.8 * atr, dist)); sl = x.c - d * dist;
  const unit = S.tpMode === 'r' ? dist : atr;
  // GB_FX board style (exitMode 'gb'): targets at 1/6, 1/3 and 2/3 of the stop distance — copied from the live Sentinel Crypto board
  const tps = S.exitMode === 'gb' ? [1 / 6, 1 / 3, 2 / 3].map(m => x.c + d * m * dist) : S.ladder.map(m => x.c + d * m * unit);
  // grade
  const missing = [];
  let grade;
  if (c.route === 'SMC') {            // SMC is always A+ or B+ (never B)
    const full = q.sm.count === 6 || q.st.count === 8;
    grade = full && q.q >= S.aPlus ? 'A+' : 'B+';
    if (q.q < S.aPlus) missing.push(`quality ${q.q} < ${S.aPlus}`);
    if (!full) missing.push(`SMC ${q.sm.count}/6 or STRONG ${q.st.count}/8 (needs SMC 6/6 or STRONG 8/8)`);
  } else {
    const hard = c.route === 'REVERSAL' ? c.rv.strict : q.st.count === 8;
    grade = q.q >= S.aPlus && hard ? 'A+' : q.q >= S.aPlus ? 'B+' : 'B';
    if (q.q < S.aPlus) missing.push(`quality ${q.q} < ${S.aPlus}`);
    if (!hard) missing.push(c.route === 'REVERSAL' ? 'Agent 7 strict pass' : `STRONG ${q.st.count}/8`);
  }
  return { route: c.route, d, q: q.q, grade, missing, entry: x.c, sl, tps, atr, news, parts: c, qual: q, j, t: T };
}

function sniperRoute(P, j, ctx) {
  const S = P.settings, x = P.m5[j], T = x.t + TF.m5, atr = P.p5.atr[j];
  if (!atr || j < 60) return null;
  if (P.asset.cls === 'synthetic' && !S.synthSignals) return null;   // RNG markets: no repeatable structure, watch only
  if (P.asset.cls !== 'crypto' && P.asset.cls !== 'synthetic' && weekendShut(T)) return null;   // market really closed: no signals on weekend quotes
  const news = () => ctx.news ? newsContext(P.asset, ctx.news, T) : { bias: 0, block: null };
  // 1) SMC family first — always ranks above Trend. A+ = PRIME (Sniper + Risk + FVG/iFVG + BOS/CHoCH + one of OB / Sweep / SMC), B+ = Sniper setup
  const sn = S.smcOn === false ? { pass: false } : sniperChecks(P, j);
  if (sn.pass) {
    const ag = sn.agents, nPass = Object.values(ag).filter(a => a.pass).length;
    const prime = ag.fvg.pass && ag.bos.pass && nPass >= 3;
    const L = S.gateLevel || 1;            // legacy floor: 2 = needs FVG + BOS, 3 = PRIME only
    const bOk = !(S.aOnlyCls || []).includes(P.asset.cls);
    const ok = prime || (bOk && (S.smcMin || 'B+') === 'B+' && L < 3 && !(L >= 2 && !(ag.fvg.pass && ag.bos.pass)));
    if (ok) {
      const d = sn.d, nw = news(), q = quality(P, j, d, { news: nw });
      const a1s = P.p1.atr[P.map1[j]] || atr, dS = Math.max(sn.dist, (S.slMinH1 || 0) * a1s), tU = S.slFloorTp === 'keep' ? sn.dist : dS;   // stop never closer than slMinH1 × 1H ATR
      const sl = x.c - d * dS, tps = (S.sniperLadder || [1, 2, 4]).map(m => x.c + d * m * tU);
      const cn = hwCouncil(P, j, d, { dist: sn.dist, tpd: sn.dist, tp2d: 2 * sn.dist, ch: { spread: (sn.cost || 0) <= (S.maxCostPct || 4) / 100 } }, nw, 'smc');
      return { council: cn, route: 'SMC', fam: 'SMC', tier: prime ? 'PRIME' : 'SNIPER', d, q: q.q, grade: prime ? 'A+' : 'B+', missing: prime ? [] : ['PRIME confirmations'], entry: x.c, sl, tps, atr, news: nw, parts: { sn }, qual: q, j, t: T, cost: sn.cost, noGuard: true, trade: true };
    }
  }
  // 2) TREND family second (solid & strict 1H swing)
  const tr = S.trendOn === false ? { pass: false } : trendChecks(P, j);
  if (!tr.pass || (((S.trendMin || 'B+') === 'A+' || (S.aOnlyCls || []).includes(P.asset.cls)) && tr.grade !== 'A+')) {
    // 3) HI-WIN family third (small target, wide stop, high win rate)
    if (S.hwOn === false) return null;
    const hw = hwChecks(P, j); if (!hw.pass) return null;
    if (((S.hwMin || 'B+') === 'A+' || (S.allAgents && (S.aOnlyCls || []).includes(P.asset.cls))) && hw.grade !== 'A+') return null;   // crypto: A+ only
    const d = hw.d, nw = news(), q = quality(P, j, d, { news: nw }), hq = hwQuality(P, j, d, hw, nw), cn = hwCouncil(P, j, d, hw, nw), tp = x.c + d * hw.tpd,
    tp2 = S.hwTp2 ? x.c + d * hw.tp2d : 0;
    return { route: 'HIWIN', fam: 'HIWIN', tier: 'SCALP', d, q: hq.q, qf: hq.f, qOld: q.q, grade: hw.grade, missing: hw.grade === 'A+' ? [] : ['extreme dip'], entry: x.c, sl: x.c - d * hw.dist, tps: tp2 ? [tp, tp2, tp2] : [tp, tp, tp], atr, news: nw, parts: { hw, cn }, council: cn, qual: q, j, t: T, cost: hw.cost, noGuard: true, trade: true, tp1Only: !tp2, hw: true, hw2: !!tp2, p1: S.hwPart1 || 0.5 };
  }
  const d = tr.d, nw = news(), q = quality(P, j, d, { news: nw });
  const cn = hwCouncil(P, j, d, { dist: tr.dist, tpd: tr.dist, tp2d: 2 * tr.dist, ch: { spread: (tr.cost || 0) <= (S.trendMaxCost || 3) / 100 } }, nw, 'trend');
  const a1t = P.p1.atr[P.map1[j]] || atr, dT = Math.max(tr.dist, (S.slMinH1 || 0) * a1t), tT = S.slFloorTp === 'keep' ? tr.dist : dT;   // stop never closer than slMinH1 × 1H ATR
  const sl = x.c - d * dT, tps = (S.sniperLadder || [1, 2, 4]).map(m => x.c + d * m * tT);
  return { council: cn, route: 'TREND', fam: 'TREND', tier: 'SWING', d, q: q.q, grade: tr.grade, missing: tr.grade === 'A+' ? [] : ['deep pullback'], entry: x.c, sl, tps, atr, news: nw, parts: { tr }, qual: q, j, t: T, cost: tr.cost, noGuard: true, trade: true };
}

// ── shared gates + signal object
function gate(P, sig, ctx) {
  const S = P.settings, why = [];
  if (S.strict && !sig.fam && !(sig.grade === 'A+' || (sig.grade === 'B+' && sig.route === 'SMC'))) why.push(`extreme strict: ${sig.grade} ${sig.route} rejected (A+ or SMC B+ only — ${sig.missing.join(', ') || 'not all agents passed'})`);
  const sn = !!sig.fam || sig.route === 'SNIPER' || sig.route === 'PRIME';
  if (!sn && sig.q < S.qualityBar) why.push(`quality ${sig.q} < bar ${S.qualityBar}`);
  if (S.allAgents && sig.council && !sig.council.pass) why.push(`agents ${sig.council.n}/7 — blocked by ${Object.values(sig.council.agents).filter(v => !v.pass).map(v => v.name + ' (' + Object.entries(v.ch).filter(([, ok]) => !ok).map(([k]) => k).join(', ') + ')').join(' · ')}`);
  if (S.qMinAll && sig.q < S.qMinAll && !(S.qHwOnly && sig.fam && sig.fam !== 'HIWIN')) why.push(`quality ${sig.q}/100 < ${S.qMinAll} minimum — every signal must score ${S.qMinAll}+`);
  if (sig.cost != null && sig.cost > (S.maxCostPct || 4) / 100) why.push(`spread ${(sig.cost * 100).toFixed(1)}% of the stop > ${S.maxCostPct}%`);
  if (ctx.todayCount >= S.dailyCap) why.push(`daily cap ${S.dailyCap} reached`);
  if (S.maxLossMkt && ctx.lossesToday >= S.maxLossMkt) why.push(`risk: ${ctx.lossesToday} loss${ctx.lossesToday > 1 ? 'es' : ''} on this market today — paused until tomorrow`);
  if (S.dayLossPct && ctx.dayPnl <= -S.dayLossPct / 100 * S.account) why.push(`risk: desk daily loss limit −${S.dayLossPct}% hit — no new trades today`);
  if (ctx.openOnSym) why.push('position already open');
  if (S.coolReset && ctx.lastClosed && sig.j != null && P.rsi2) {     // fresh setup only: since the last close, RSI-2 must have recovered past the mid-line
    let k = sig.j - 1, reset = false; const lim = S.coolReset;
    while (k > 0 && P.m5[k].t + 3e5 > ctx.lastClosed) { const r = P.rsi2[k]; if (sig.d === 1 ? r >= lim : r <= 100 - lim) { reset = true; break; } k--; }
    if (!reset) why.push('repeat: wait for a fresh dip (market has not reset since the last signal closed)');
  }
  if (S.coolMin && ctx.lastClosed && sig.t - ctx.lastClosed < S.coolMin * 60e3 && (!S.coolSame || ctx.lastDir === sig.d)) why.push(`cooldown: last signal on this market closed ${Math.round((sig.t - ctx.lastClosed) / 60e3)} min ago (wait ${S.coolMin} min — no repeat signals)`);
  if ((sig.grade === 'A+' || sig.trade) && ctx.openCount >= S.maxOpen) why.push('max open positions');
  if (S.strictNews && sig.news.block) why.push(`news: ${sig.news.block.country} ${sig.news.block.title}`);
  if (S.strictNews && sig.news.bias * sig.d <= -3) why.push(`news bias ${sig.news.bias} against`);
  if (!sn && radar(P, sig.j, sig.d) >= S.guardAt) why.push('reversal radar hot');
  return why;
}
function makeSignal(P, sig, ctx) {
  const a = P.asset, S = P.settings;
  const usdPt = ctx.usdPerPtLot;
  const riskUSD = ctx.equity * S.riskPct / 100, slPts = Math.abs(sig.entry - sig.sl) / a.pt;
  const lots = slPts > 0 && usdPt > 0 ? Math.round(riskUSD / (slPts * usdPt) * 100) / 100 : 0;
  const sm = sig.qual.sm, st = sig.qual.st;
  return Object.assign({
    id: `${a.sym}-${sig.t}`, sym: a.sym, cls: a.cls, dp: a.dp, pt: a.pt, unit: a.unit, side: sig.d === 1 ? 'BUY' : 'SELL', d: sig.d, route: sig.route, fam: sig.fam || null, tier: sig.tier || null, grade: sig.grade, traded: sig.trade != null ? !!sig.trade : sig.grade === 'A+',
    q: sig.q, qf: sig.qf || null, qOld: sig.qOld != null ? sig.qOld : null, missing: sig.missing, t: sig.t, barT: P.m5[sig.j].t, entry: sig.entry, sl: sig.sl, sl0: sig.sl, tps: sig.tps, atr: sig.atr, lots, usdPt, riskUSD: Math.round(riskUSD * 100) / 100,
    h4: htfTrend(P, P.p4, P.map4, sig.j), st: { mult: S.stMult, atr: sig.atr },
    strong: { count: st.count, ch: st.ch }, smc: { count: sm.count, ch: sm.ch, seq: sm.seq, evType: sm.evType, sweepSide: sm.sweepSide }, ict: sig.qual.ic.count, tpMode: S.exitMode || 'ladder', feed: a.src || null, tpFeed: ctx.bt ? (a.src || null) : (a.tpSrc || a.src || null),
    a7: sig.parts.rv ? sig.parts.rv.count : null, newsBias: sig.news.bias,
    cost: sig.cost != null ? Math.round(sig.cost * 1000) / 1000 : null, council: sig.council ? Object.fromEntries(Object.entries(sig.council.agents).map(([k, v]) => [k, { name: v.name, pass: v.pass, ch: v.ch }])) : null, agents: sig.parts.sn && sig.parts.sn.agents ? Object.fromEntries(Object.entries(sig.parts.sn.agents).map(([k, v]) => [k, v.pass])) : null, noGuard: !!sig.noGuard, sniper: sig.parts.sn ? sig.parts.sn.ch : null, trend: sig.parts.tr ? sig.parts.tr.ch : null, hwc: sig.parts.hw ? sig.parts.hw.ch : null, tp1Only: !!sig.tp1Only, hw: !!sig.hw, hw2: !!sig.hw2, p1: sig.p1 || 0.5, be1: !!sig.be1, alc: sig.alc || null,
    status: 'OPEN', tpHit: [false, false, false], tpAfter: [false, false, false], closed: 0, exitPx: null, exitWhy: '', pts: 0, pnl: 0, be: false, bt: !!ctx.bt, todayN: ctx.todayCount + 1,
  }, sig.fam === 'FVG' ? { tp1Only: true, slLocked: true, be1: false, noGuard: true, fvg: sig.fvg || null } : {});   // Sentinel Crypto FVG / iFVG: whole trade at TP1, stop LOCKED (never moves)
}

// ── trade lifecycle on one closed bar (bar index k of P)
function step(sig, P, k) {
  const b = P.m5[k], d = sig.d, a = P.asset;
  if (b.t < sig.barT + TF.m5) return;
  const S = P.settings;
  const ptsOf = px => (px - sig.entry) * d / a.pt;
  if (sig.status !== 'OPEN' && sig.status !== 'TP1' && sig.status !== 'TP2') {          // closed: just note targets touched after exit
    if (b.t - sig.closed > 24 * 3600e3) return;
    sig.tps.forEach((tp, i) => { if (!sig.tpHit[i] && !sig.tpAfter[i] && (d === 1 ? b.h >= tp : b.l <= tp)) sig.tpAfter[i] = true; });
    return;
  }
  const quick = S.exitMode === 'tp1' || !!sig.tp1Only, PARTS = quick ? [1, 0, 0] : sig.hw2 ? [sig.p1 || 0.5, 1 - (sig.p1 || 0.5), 0] : [1 / 3, 1 / 3, 1 / 3];
  const close = (px, status, why) => {
    const parts = PARTS; let pts = 0;
    sig.tpHit.forEach((h, i) => { if (h) pts += parts[i] * ptsOf(sig.tps[i]); });
    const rest = sig.tpHit.reduce((r, h, i) => r - (h ? parts[i] : 0), 1);
    pts += rest * ptsOf(px);
    sig.pts = Math.round(pts * 10) / 10; sig.pnl = Math.round(sig.lots * pts * sig.usdPt * 100) / 100;
    sig.status = status; sig.exitPx = px; sig.exitWhy = why; sig.closed = b.t + TF.m5;
  };
  if (sig.hw && k > 0 && b.t - P.m5[k - 1].t > 3 * 3600e3) {     // HI-WIN held through a session gap → out at the new open
    const ti = sig.hw2 && sig.tpHit[0] ? 1 : 0, o = b.o, beyondSL = d === 1 ? o <= sig.sl : o >= sig.sl, beyondTP = d === 1 ? o >= sig.tps[ti] : o <= sig.tps[ti];
    if (beyondTP) { sig.tpHit[ti] = true; if (ti) sig.tpHit[2] = true; close(sig.tps[ti], ti ? 'TP2 WIN' : 'TP1 WIN', 'target reached at the session open'); }
    else close(o, beyondSL ? (sig.tpHit[0] ? (sig.be ? 'TP1 · BE' : 'TP1 · rest SL') : 'STOPPED') : sig.tpHit[0] ? 'TP1 · SESSION EXIT' : 'SESSION EXIT', beyondSL ? 'gapped through the stop at the open' : 'closed at the session open (market had closed)');
    return;
  }
  const slHit = d === 1 ? b.l <= sig.sl : b.h >= sig.sl;
  if (slHit) { close(sig.sl, sig.be ? (sig.tpHit[1] ? 'TP2 · BE' : sig.hw2 ? 'TP1 · BE' : 'BREAK-EVEN') : sig.tpHit[0] ? `TP${sig.tpHit.filter(Boolean).length} · rest SL` : 'STOPPED', sig.be ? 'stop at break-even' : sig.tpHit[0] ? 'stop-loss hit on the rest' : 'stop-loss hit'); return; }
  const gb = S.exitMode === 'gb';     // GB_FX: a TP counts only on a completed 5m close beyond it, and the SL never moves
  for (let i = 0; i < 3; i++) if (!sig.tpHit[i] && (gb ? (d === 1 ? b.c >= sig.tps[i] : b.c <= sig.tps[i]) : (d === 1 ? b.h >= sig.tps[i] : b.l <= sig.tps[i]))) {
    sig.tpHit[i] = true; sig.tpT = sig.tpT || []; sig.tpT[i] = b.t + TF.m5;
    if (!gb && !sig.slLocked && i === 0 && (S.autoBE || sig.be1)) { sig.sl = sig.entry; sig.be = true; }   // be1: Alchemist signals move to break-even after TP1
    if (!gb && !sig.slLocked && i === 1 && S.autoBE && !sig.hw2) sig.sl = sig.tps[0];
  }
  if (quick && sig.tpHit[0]) { close(sig.tps[0], 'TP1 WIN', sig.hw ? 'HI-WIN target hit — whole position closed' : 'high win-rate mode: whole position closed at TP1'); return; }
  if (sig.hw2 && sig.tpHit[1]) { close(sig.tps[1], 'TP2 WIN', 'both targets hit'); return; }
  if (sig.hw && !(sig.cls === 'crypto' && S.cryptoWeekend)) { const dt = new Date(b.t); if (dt.getUTCDay() === 5 && dt.getUTCHours() * 60 + dt.getUTCMinutes() >= 20 * 60 + 40) { close(b.c, 'WEEKEND CLOSE', 'flat before the weekend'); return; } }
  if (sig.tpHit[2]) { close(sig.tps[2], 'TP3 WIN', 'all targets hit'); return; }
  sig.status = sig.tpHit[1] ? 'TP2' : sig.tpHit[0] ? 'TP1' : 'OPEN';
  if (S.guard && !sig.noGuard) {
    const g = guardExit(P, k, d);
    if (g.hit) { close(b.c, 'REVERSAL EXIT', `Supertrend flipped ${d === 1 ? '▼' : '▲'} + ${g.ha} HA ${d === 1 ? 'bear' : 'bull'} candles, no ${d === 1 ? 'upper' : 'lower'} wick + RSI crossed ${d === 1 ? 'below' : 'above'} 50`); return; }
  }
  if (b.t + TF.m5 - sig.t > (sig.tsH || 24) * 3600e3) { close(b.c, 'EXPIRED', `${sig.tsH && sig.tsH !== 24 ? sig.tsH / 24 + '-day' : '24h'} time stop`); return; }
  const open = ptsOf(b.c), parts = PARTS;
  let pts = 0; sig.tpHit.forEach((h, i) => { pts += parts[i] * (h ? ptsOf(sig.tps[i]) : open); });
  sig.pts = Math.round(pts * 10) / 10; sig.pnl = Math.round(sig.lots * pts * sig.usdPt * 100) / 100;
}

// ── full display snapshot of all agents for the latest closed bar
function snapshot(P, ctx) {
  const j = P.m5.length - 1; if (j < 60) return null;
  const a = P.asset, x = P.m5[j], T = x.t + TF.m5;
  const a1 = agent1(P, j), a2 = agent2(P, j);
  const h4t = htfTrend(P, P.p4, P.map4, j), h1t = htfTrend(P, P.p1, P.map1, j), m15t = htfTrend(P, P.p15, P.map15, j);
  const d3 = h4t || h1t || a2.dir;
  const st3 = strongChecks(P, j, d3), sm3 = smcChecks(P, j, d3);
  const best = fn => { const u = fn(P, j, 1), dn = fn(P, j, -1); return u.count > dn.count ? { ...u, d: 1 } : dn.count > u.count ? { ...dn, d: -1 } : { ...(d3 === 1 ? u : dn), d: d3 }; };
  const ic = best(ictChecks), rv = best(revChecks);
  const f12 = flowSum(P, j, 12), news = newsContext(a, ctx.news, T);
  const rad = radar(P, j, a2.dir);
  // forming bar (Agent 2 live view)
  let forming = null;
  if (P.forming) {
    const f = P.forming, haO = (P.ha.o[j] + P.ha.c[j]) / 2, haC = (f.o + f.h + f.l + f.c) / 4, haH = Math.max(f.h, haO, haC), haL = Math.min(f.l, haO, haC);
    const bull = haC > haO, rng = haH - haL || 1e-12;
    forming = { bull, haC, noWick: (bull ? Math.min(haO, haC) - haL : haH - Math.max(haO, haC)) <= 0.08 * rng, breakHA: bull ? f.c > P.ha.h[j] : f.c < P.ha.l[j], vsST: (f.c - P.st.line[j]) / a.pt };
  }
  const q = quality(P, j, d3, { strong: st3, smc: sm3, news });
  return {
    sym: a.sym, t: T, price: x.c, a1: { ...a1, spark: a1.spark.map(v => +v.toPrecision(5)) }, a2, forming,
    a3: { d: d3, tiles: { m5: a2.dir === 1 && P.p5.trend[j] === 1 ? 1 : P.p5.trend[j], m15: m15t, h1: h1t, h4: h4t }, strong: st3, smc: sm3, delta: f12.delta, aggr: f12.aggr, realVol: P.realVol,
      flowSpark: Array.from({ length: 60 }, (_, i) => { const k = j - 59 + i; return k >= 12 ? +flowSum(P, k, 12).delta.toPrecision(4) : 0; }) },
    a4: { radar: rad, radarDir: -a2.dir },
    a5: news,
    a6: ic, a7: { ...rv, f12: undefined, f3: undefined },
    quality: q.q, kz: killZone(T), atr: a1.atr,
    a9: (() => { const z = sniperChecks(P, j); return { d: z.d, ch: z.ch, pass: z.pass, cost: z.cost, dist: z.dist, fvg: z.fvg ? { top: z.fvg.top, bot: z.fvg.bot } : null, agents: z.agents || null, gateLevel: P.settings.gateLevel || 1,
      hw: (() => { const z = hwChecks(P, j); return { d: z.d, ch: z.ch, pass: z.pass, grade: z.grade, on: P.settings.hwOn !== false, tp: z.tpd, sl: z.dist }; })(),
      synth: a.cls === 'synthetic', synthOn: !!P.settings.synthSignals, maxCost: P.settings.maxCostPct || 4, engine: P.settings.engine || 'sniper', smcMin: P.settings.smcMin || 'B+',
      supplyDemand: supplyDemandZones(P, j, z.d || d3),
      prime: !!(z.agents && z.agents.fvg.pass && z.agents.bos.pass && Object.values(z.agents).filter(v => v.pass).length >= 3) }; })(),
    tr: (() => { const z = trendChecks(P, j); return { d: z.d, ch: z.ch, pass: z.pass, grade: z.grade, cost: z.cost, on: P.settings.trendOn !== false, maxCost: P.settings.trendMaxCost || 3 }; })(),
  };
}

// ── REVERSAL agent (separate list, own stats): liquidity sweep → change of character (CHoCH) the other way.
// Entry on the CHoCH close, stop beyond the sweep extreme (never closer than revSlMin × 1H ATR), two targets in R, SL locked.
// R = S.rev settings: { sw: max bars sweep→CHoCH, ctx: 'any'|'against'|'ext', ext: 1H RSI stretch, slMin, slMax (1H ATR), tp1, tp2 (R), council: bool }
// Research (40 days, 63 markets): classic sweep→CHoCH reversals LOST (≈45% win). The validated reversal is an exhaustion snap-back:
// price ≥ 4 × 1H ATR away from the 1H EMA + 1H RSI ≤ 30 (≥ 70) in the last 6 hours + RSI-2 hooks back with a candle in the new direction,
// all 7 agents pass, stop 3.5 × 1H ATR (locked), TP1 0.3 / TP2 0.5 × 1H ATR → 54 trades · 92.6% · PF 3.70 · 1 stop; unseen 10 days 24 · 95.8%.
const REV_DEF = { trig: 'hook', hookL: 10, noSweep: true, sw: 12, ctx: 'ext', ext: 30, stretch: 4, slMin: 0.5, slFix: 3.5, slMax: 5, tpA1: 0.3, tpA2: 0.5, buf: 0.2, council: true, cap: 3, cool: 60, minQ: 0, disp: 0, kz: false, h4: 'any', aPlus: 5 };
function revChecks2(P, j, d) {
  const R = { ...REV_DEF, ...(P.settings.rev || {}) }, b = P.m5, x = b[j], atr = P.p5.atr[j], k1 = P.map1[j], k4 = P.map4[j];
  const out = { d, pass: false, ch: { sweep: false, choch: false, ctx: false, stop: false, spread: false } };
  if (!atr || k1 < 20 || k4 < 5) return out;
  const ev = P.s.events.length ? (() => { for (let k = P.s.events.length - 1; k >= 0; k--) { const e = P.s.events[k]; if (e.i <= j) return e; } return null; })() : null;
  const trig = R.trig || 'choch', r2 = P.rsi2 ? P.rsi2 : null;
  out.ch.choch = trig === 'choch' ? !!ev && ev.i === j && ev.dir === d && ev.type === 'CHoCH'
    : trig === 'flip' ? !!ev && ev.i === j && ev.dir === d
    : trig === 'sweep' ? true
    : trig === 'hook' ? !!r2 && j > 1 && (d === 1 ? r2[j - 1] <= (R.hookL || 10) && r2[j] > r2[j - 1] && x.c > x.o : r2[j - 1] >= 100 - (R.hookL || 10) && r2[j] < r2[j - 1] && x.c < x.o) : false;
  let sw = null; for (let k = P.s.sweeps.length - 1; k >= 0; k--) { const z = P.s.sweeps[k]; if (z.i > j) continue; if (j - z.i > R.sw) break; if (z.dir === d) { sw = z; break; } }
  if (trig === 'sweep') sw = sw && sw.i === j ? sw : null;
  if (R.noSweep) sw = sw || { i: j, ext: d === 1 ? x.l : x.h, side: d === 1 ? 'SSL' : 'BSL', level: x.c };
  out.ch.sweep = !!sw; out.sw = sw;
  const a1 = P.p1.atr[k1] || atr * 3.5, t1 = P.p1.trend[k1], t4 = P.p4.trend[k4];
  let ext = false; for (let k = Math.max(0, k1 - 6); k <= k1; k++) { const r = P.p1.rsi[k]; if (d === 1 ? r <= R.ext : r >= 100 - R.ext) ext = true; }
  out.ch.ctx = R.ctx === 'any' ? true : R.ctx === 'against' ? t1 === -d : R.ctx === 'ext' ? ext : R.ctx === 'both' ? t1 === -d && ext : R.ctx === 'either' ? t1 === -d || ext : true;
  if (R.h4 === 'with') out.ch.ctx = out.ch.ctx && t4 === d; else if (R.h4 === 'notAgainst') out.ch.ctx = out.ch.ctx && t4 !== -d;
  if (R.disp) { const bd = (x.c - x.o) * d; out.ch.disp = bd >= R.disp * atr; }
  if (R.kz) out.ch.kz = !!killZone(x.t + TF.m5);
  if (R.stretch) { const dv = (x.c - P.p1.ema[k1]) * d / a1; out.stretch = -dv; out.ch.stretch = -dv >= R.stretch; }
  out.ext = ext; out.t1 = t1; out.t4 = t4;
  if (!sw) return out;
  let lo = sw.ext; for (let k = sw.i; k <= j; k++) lo = d === 1 ? Math.min(lo, b[k].l) : Math.max(lo, b[k].h);
  let dist = (x.c - (lo - d * R.buf * atr)) * d; if (!(dist > 0)) return out;
  dist = Math.max(dist, R.slMin * a1); if (R.slFix) dist = R.slFix * a1; out.dist = dist; out.a1 = a1;
  out.ch.stop = dist <= R.slMax * a1;
  out.cost = (SPREAD[P.asset.cls] || 0.0003) * x.c / dist;
  out.ch.spread = out.cost <= (P.settings.maxCostPct || 4) / 100 && (SPREAD[P.asset.cls] || 0.0003) * x.c <= 0.25 * (R.tpA1 ? R.tpA1 * a1 : R.tp1 * dist);
  out.pass = Object.values(out.ch).every(Boolean);
  return out;
}
function revRoute(P, j, ctx) {
  const S = P.settings, R = { ...REV_DEF, ...(S.rev || {}) }, x = P.m5[j], T = x.t + TF.m5, atr = P.p5.atr[j];
  if (!atr || j < 60) return null;
  if (P.asset.cls === 'synthetic' && !S.synthSignals) return null;
  if (P.asset.cls !== 'crypto' && P.asset.cls !== 'synthetic' && weekendShut(T)) return null;
  { const dt = new Date(T); if (P.asset.cls !== 'crypto' && dt.getUTCDay() === 5 && dt.getUTCHours() >= 19) return null; }
  if (R.cls && !R.cls.includes(P.asset.cls)) return null;
  for (const d of [1, -1]) {
    const z = revChecks2(P, j, d); if (!z.pass) continue;
    const nw = ctx.news ? newsContext(P.asset, ctx.news, T) : { bias: 0, block: null }, q = quality(P, j, d, { news: nw });
    const u1 = R.tpA1 ? R.tpA1 * z.a1 : R.tp1 * z.dist, u2 = R.tpA2 ? R.tpA2 * z.a1 : R.tp2 * z.dist;
    const sl = x.c - d * z.dist, tp1 = x.c + d * u1, tp2 = x.c + d * u2;
    const cn = hwCouncil(P, j, d, { dist: z.dist, tpd: u1, tp2d: u2, ch: { spread: z.ch.spread } }, nw, 'rev');
    const grade = z.stretch != null && z.stretch >= (R.aPlus || 5) ? 'A+' : 'B+';
    let swept = null; for (let k = P.s.sweeps.length - 1; k >= 0; k--) { const w = P.s.sweeps[k]; if (w.i > j) continue; if (j - w.i > 24) break; if (w.dir === d) { swept = w; break; } }
    return { route: 'REVERSAL', fam: 'REV', tier: 'REVERSAL', d, q: q.q, grade, missing: [], entry: x.c, sl, tps: [tp1, tp2, tp2], atr, news: nw, parts: { rv2: z }, council: cn, qual: q, j, t: T, cost: z.cost,
      noGuard: true, trade: true, hw: true, hw2: true, p1: 0.5, rev: true, stretch: z.stretch, sweep: swept ? { side: swept.side, level: swept.level } : null };
  }
  return null;
}
function revGate(P, sig, ctx) {
  const S = P.settings, R = { ...REV_DEF, ...(S.rev || {}) }, why = [];
  if (R.council && sig.council && !sig.council.pass) why.push(`agents ${sig.council.n}/7 — blocked by ${Object.values(sig.council.agents).filter(v => !v.pass).map(v => v.name + ' (' + Object.entries(v.ch).filter(([, ok]) => !ok).map(([k]) => k).join(', ') + ')').join(' · ')}`);
  if (R.minQ && sig.q < R.minQ) why.push(`quality ${sig.q} < ${R.minQ}`);
  if (R.aOnly && sig.grade !== 'A+') why.push('A+ reversals only');
  if (ctx.todayCount >= R.cap) why.push(`reversal daily cap ${R.cap} reached`);
  if (ctx.openOnSym) why.push('reversal already open on this market');
  if (ctx.lastClosed && sig.t - ctx.lastClosed < R.cool * 60e3) why.push(`cooldown ${R.cool} min after the last reversal`);
  if (S.strictNews && sig.news.block) why.push(`news: ${sig.news.block.country} ${sig.news.block.title}`);
  if (S.strictNews && sig.news.bias * sig.d <= -3) why.push(`news bias ${sig.news.bias} against`);
  return why;
}

// ── REVERSAL WATCH (read-only): how close each market is to a validated reversal, for the Reversal tab
function revWatch(P) {
  const S = P.settings, R = { ...REV_DEF, ...(S.rev || {}) }, a = P.asset, j = P.m5.length - 1; if (j < 60) return null;
  const x = P.m5[j], k1 = P.map1[j], a1 = P.p1.atr[k1]; if (!a1 || k1 < 20) return null;
  const dv = (x.c - P.p1.ema[k1]) / a1, d = dv > 0 ? -1 : 1, stretch = Math.abs(dv);      // far above value → possible SELL reversal
  let ext = false, rx = 50; for (let k = Math.max(0, k1 - 6); k <= k1; k++) { const r = P.p1.rsi[k]; rx = d === 1 ? Math.min(rx, r) : Math.max(rx, r); if (d === 1 ? r <= R.ext : r >= 100 - R.ext) ext = true; }
  const z = revChecks2(P, j, d), r2 = P.rsi2[j];
  let sw = null; for (let k = P.s.sweeps.length - 1; k >= 0; k--) { const w = P.s.sweeps[k]; if (w.i > j) continue; if (j - w.i > 24) break; if (w.dir === d) { sw = w; break; } }
  let ch = null; for (let k = P.s.events.length - 1; k >= 0; k--) { const e = P.s.events[k]; if (e.i > j) continue; if (j - e.i > 12) break; if (e.dir === d) { ch = e; break; } }
  const rad = radar(P, j, -d);
  const T = x.t + TF.m5, closed = a.cls !== 'crypto' && a.cls !== 'synthetic' && weekendShut(T), off = a.cls === 'synthetic' && !S.synthSignals;
  const pct = Math.round(Math.min(1, stretch / R.stretch) * 45 + (ext ? 25 : Math.max(0, 25 * (1 - Math.abs(rx - (d === 1 ? R.ext : 100 - R.ext)) / 20))) + (z.ch.choch ? 20 : 0) + (sw ? 5 : 0) + (ch ? 5 : 0));
  return { d, stretch: +stretch.toFixed(2), need: R.stretch, rsi1: Math.round(rx), ext, extL: d === 1 ? R.ext : 100 - R.ext, r2: r2 == null ? null : Math.round(r2), hook: !!z.ch.choch,
    sweep: sw ? sw.side : null, choch: ch ? ch.type : null, radar: rad, ready: z.pass, pct: Math.min(z.pass ? 100 : 95, pct), closed, off };
}

// ── PROVISIONAL REVERSAL PLAN (owner Nov 9: "provisional signals TP1 only also for reversals, all the Sentinel"). DISPLAY ONLY —
// never a signal, never an alert. Built from the reversal radar when it is at least 60% along; uses the same stop as a real
// reversal (slFix x 1H ATR) and shows TP1 ONLY (tpA1 x 1H ATR). The server locks the levels for at least 15 minutes.
function revPlan(P, w) {
  if (!w || w.closed || w.off || !(w.pct >= 60)) return null;
  const R = { ...REV_DEF, ...(P.settings.rev || {}) }, j = P.m5.length - 1, x = P.m5[j], k1 = P.map1[j], a1 = P.p1 && P.p1.atr[k1]; if (!a1 || !x) return null;
  const d = w.d, dist = (R.slFix || 3.5) * a1, tp = (R.tpA1 || 0.3) * a1, sp = SPREAD[P.asset.cls] || 0.0003, cost = sp * x.c / dist;
  const spreadOk = cost <= (P.settings.maxCostPct || 4) / 100 && sp * x.c <= 0.25 * tp;
  const miss = [w.stretch < w.need ? `stretch ${w.stretch}/${w.need}` : null, !w.ext ? 'RSI extreme' : null, !w.hook ? 'RSI-2 hook candle' : null].filter(Boolean);
  return { provisional: true, rev: true, fam: 'REVERSAL', d, side: d === 1 ? 'BUY' : 'SELL', entry: x.c, sl: x.c - d * dist, tps: [x.c + d * tp], risk: dist, progress: w.pct, spreadOk, missing: miss,
    label: `PROVISIONAL REVERSAL · price ${w.stretch}× ATR ${d === 1 ? 'below' : 'above'} the 1H average · waiting for ${miss.join(' + ') || 'the trigger candle'} · TP1 only · NOT A SIGNAL${spreadOk ? '' : ' · Risk Guardian: spread too big — not held'}` };
}

// ── FORMING VIEW (read-only): how far each market is along the road to a signal. Changes no rules — it reuses the same
// checks the scanner uses and reports which steps pass, the 7-agent council and the quality score for the closest setup.
function forming(P, ctx) {
  const S = P.settings, a = P.asset, j = P.m5.length - 1; if (j < 60) return null;
  const x = P.m5[j], T = x.t + TF.m5, k1 = P.map1[j], a1 = P.p1.atr[k1] || P.p5.atr[j];
  const nw = ctx && ctx.news ? newsContext(a, ctx.news, T) : { bias: 0, block: null };
  const out = { t: T, closed: a.cls !== 'crypto' && a.cls !== 'synthetic' && weekendShut(T), off: a.cls === 'synthetic' && !S.synthSignals, setups: [] };
  const st = (k, ok, v) => (v == null ? [k, ok == null ? null : ok ? 1 : 0] : [k, ok == null ? null : ok ? 1 : 0, v]);
  if (S.smcOn !== false) {
    const z = sniperChecks(P, j), ag = z.agents, nP = ag ? Object.values(ag).filter(v => v.pass).length : 0, got = z.dist != null;
    const s = [st('t1h', z.ch.t1h), st('t4h', z.ch.t4h), st('tap', z.ch.tap), st('bos', z.ch.bos), st('stop', got ? z.ch.stop : null), st('spread', got ? z.ch.spread : null)];
    if ((S.smcMin || 'B+') === 'A+') s.push(st('prime', ag ? ag.fvg.pass && ag.bos.pass && nP >= 3 : null));
    out.setups.push({ fam: 'SMC', d: z.d, s, z });
  }
  if (S.trendOn !== false) {
    const z = trendChecks(P, j), got = z.dist != null;
    const s = [st('t4h', z.ch.t4h), st('pull', z.ch.pull), st('dip', z.ch.dip), st('cross', z.ch.cross, z.rsi1), st('brk', z.ch.brk), st('fresh', z.ch.fresh), st('stop', got ? z.ch.stop : null), st('spread', got ? z.ch.spread : null)];
    if ((S.trendMin || 'B+') === 'A+') s.push(st('deep', z.d ? !!z.deep : null));
    out.setups.push({ fam: 'TREND', d: z.d, s, z });
  }
  if (S.hwOn !== false) {
    const z = hwChecks(P, j), L = S.hwRsiL || 5, r2 = P.rsi2[j];
    if (z.ch.mkt) {
      const s = [st('t1h', z.ch.t1h), st('t4h', z.ch.t4h), st('time', z.ch.time), st('spread', z.ch.spread), st('dip', z.ch.dip, r2 == null ? null : Math.round(r2) + '|' + (z.d === -1 ? '≥ ' + (100 - L) : '≤ ' + L))];
      if ((S.hwMin || 'B+') === 'A+') s.push(st('xdip', z.pass ? z.grade === 'A+' : null));
      out.setups.push({ fam: 'HIWIN', d: z.d, s, z });
    }
  }
  const rank = { SMC: 3, TREND: 2, HIWIN: 1 };
  for (const u of out.setups) { u.ok = u.s.filter(v => v[1] === 1).length; u.n = u.s.length; u.all = u.ok === u.n; }
  const best = out.setups.slice().sort((p, q) => (q.ok / q.n - p.ok / p.n) || (rank[q.fam] - rank[p.fam]))[0];
  if (best && best.d) {
    const d = best.d, z = best.z; let cn, q;
    if (best.fam === 'HIWIN') { cn = hwCouncil(P, j, d, z, nw); q = hwQuality(P, j, d, z, nw).q; }
    else {
      const dist = z.dist || 1.5 * a1, cost = z.cost != null ? z.cost : (SPREAD[a.cls] || 0.0003) * x.c / dist;
      cn = hwCouncil(P, j, d, { dist, tpd: dist, tp2d: 2 * dist, ch: { spread: cost <= (best.fam === 'SMC' ? (S.maxCostPct || 4) : (S.trendMaxCost || 3)) / 100 } }, nw, best.fam === 'SMC' ? 'smc' : 'trend');
      q = quality(P, j, d, { news: nw }).q;
    }
    out.agents = Object.values(cn.agents).map(g => [g.name, g.pass ? 1 : 0, Object.entries(g.ch).filter(([, ok]) => !ok).map(([k]) => k).join(','), g.supplyDemand || null]);
    out.nAg = cn.n; out.q = q; out.qMin = S.qMinAll || 0;
  }
  out.best = best ? best.fam : null; out.d = best ? best.d : 0;
  const sr = best ? best.ok / best.n : 0, qr = out.q == null ? 0 : Math.min(1, out.q / (out.qMin || 75));
  out.pct = Math.round(100 * (0.6 * sr + 0.3 * (out.nAg || 0) / 7 + 0.1 * qr));
  out.trend = out.setups.some(u => { const g = k => (u.s.find(v => v[0] === k) || [k, 1])[1]; return g('t4h') === 1 && g('t1h') === 1; });
  out.stage = out.off ? 'off' : out.closed ? 'closed' : !best || !best.d ? 'scan' : best.all && out.nAg === 7 && out.q >= out.qMin ? 'go' : best.all ? 'agents' : sr >= 0.6 ? 'forming' : 'watch';
  if (out.stage !== 'go') out.pct = Math.min(out.pct, 95);
  // Show a provisional scenario once a directional route reaches at least 40% of its checklist and has a computed stop distance.
  // Below 60% it is explicitly a WATCH scenario, not a forming/confirmed signal. Display-only; never approves or publishes a signal.
  if (!out.off && !out.closed && best && best.d && sr >= 0.4 && best.z && Number.isFinite(best.z.dist) && best.z.dist > 0) {
    const d = best.d, z = best.z, entry = x.c; let stopDist = z.dist, targetDists = [];
    if (best.fam === 'HIWIN') targetDists = [z.tpd, z.tp2d].filter(v => Number.isFinite(v) && v > 0);
    else {
      const rawA1 = P.p1.atr[k1] || P.p5.atr[j] || stopDist;
      stopDist = Math.max(stopDist, (S.slMinH1 || 0) * rawA1);
      const targetUnit = S.slFloorTp === 'keep' ? z.dist : stopDist;
      targetDists = (S.sniperLadder || [1, 2, 4]).map(m => m * targetUnit);
    }
    const label = out.stage === 'watch' ? 'WATCH SCENARIO · NOT A SIGNAL' : out.stage === 'agents' ? 'AT 7-AGENT GATE · NOT CONFIRMED' : out.stage === 'go' ? 'READY · AWAITING SIGNAL SCAN' : 'FORMING · PROVISIONAL';
    out.plan = { provisional: true, fam: best.fam, d, side: d === 1 ? 'BUY' : 'SELL', entry,
      sl: entry - d * stopDist, risk: stopDist, tps: targetDists.map(v => entry + d * v), barT: x.t,
      progress: out.pct, setupChecks: Math.round(100 * sr), missing: best.s.filter(v => v[1] !== 1).map(v => v[0]), stage: out.stage, label };
  }
  out.setups = out.setups.map(({ fam, d, s, ok, n }) => ({ fam, d, s, ok, n }));
  return out;
}

// chart overlays for the UI
function overlays(P, bars = 160) {
  const n = P.m5.length, j = n - 1, from = Math.max(0, n - bars);
  const zones = [];
  activeF(P, j).filter(f => f.i >= from - 100).slice(-8).forEach(f => zones.push({ k: f.dir === 1 ? 'Bull FVG' : 'Bear FVG', dir: f.dir, top: f.top, bot: f.bot, t: P.m5[f.i - 2].t }));
  inverted(P, j).slice(-3).forEach(f => zones.push({ k: f.idir === 1 ? 'Bull iFVG' : 'Bear iFVG', dir: f.idir, top: f.top, bot: f.bot, t: P.m5[f.brk].t, inv: true }));
  activeOB(P, j).filter(o => o.src >= from - 100).slice(-5).forEach(o => zones.push({ k: o.dir === 1 ? 'DEMAND · 5m OB' : 'SUPPLY · 5m OB', dir: o.dir, top: o.top, bot: o.bot, t: P.m5[o.src].t, ob: true }));
  const events = P.s.events.filter(e => e.i >= from).slice(-6).map(e => ({ type: e.type, dir: e.dir, level: e.level, t0: P.m5[e.from].t, t1: P.m5[e.i].t }));
  const sweeps = P.s.sweeps.filter(s => s.i >= from).slice(-6).map(s => ({ dir: s.dir, t: P.m5[s.i].t, ext: s.ext }));
  return { zones, events, sweeps };
}

// Display-only SMC overlays built from a higher timeframe's own closed candles (15m / 1H / 4H).
// Never used by routes(), gate(), forming() or the agents — chart drawing only.
function overlaysTF(bars, atr, tag, keep = 140) {
  const n = bars.length; if (n < 10) return { zones: [], events: [], sweeps: [], tf: tag };
  const s = I.smc(bars, atr), j = n - 1, from = Math.max(0, n - keep), zones = [];
  s.fvgs.filter(f => f.i <= j && f.fill > j && j - f.i < 300 && f.i >= from - 60).slice(-8)
    .forEach(f => zones.push({ k: `${f.dir === 1 ? 'Bull' : 'Bear'} FVG · ${tag}`, dir: f.dir, top: f.top, bot: f.bot, t: bars[Math.max(0, f.i - 2)].t }));
  s.fvgs.filter(f => f.brk <= j && f.ibrk > j && j - f.brk < 200).slice(-3)
    .forEach(f => zones.push({ k: `${-f.dir === 1 ? 'Bull' : 'Bear'} iFVG · ${tag}`, dir: -f.dir, top: f.top, bot: f.bot, t: bars[f.brk].t, inv: true }));
  s.obs.filter(o => o.i <= j && o.brk > j && j - o.i < 300 && o.src >= from - 60).slice(-5)
    .forEach(o => zones.push({ k: `${o.dir === 1 ? 'DEMAND' : 'SUPPLY'} · ${tag} OB`, dir: o.dir, top: o.top, bot: o.bot, t: bars[o.src].t, ob: true }));
  const events = s.events.filter(e => e.i >= from).slice(-6).map(e => ({ type: e.type, dir: e.dir, level: e.level, t0: bars[e.from].t, t1: bars[e.i].t }));
  const sweeps = s.sweeps.filter(w => w.i >= from).slice(-6).map(w => ({ dir: w.dir, t: bars[w.i].t, ext: w.ext }));
  return { zones, events, sweeps, tf: tag };
}

module.exports = { revPlan, quality, hwCouncil, weekendShut, revWatch, REV_DEF, revChecks2, revRoute, revGate, forming, MODES, SPREAD, sniperChecks, trendChecks, hwChecks, DEFAULTS, prepare, routes, gate, makeSignal, step, snapshot, overlays, overlaysTF, radar, killZone, newsContext, agent2, htfTrend, supplyDemandZones };
