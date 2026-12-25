// SENTINEL FX PRIME · TREND family (4 agents: HTF · Structure · Risk Guardian · News Shield). Built on the Metals ACTIVE STRICT route
// plus the Weekly + Daily HTF agent, 3% spread rule and TP1 = 0.08 x stop. REVERSION family lives in prime-route.js.
// EVERY agent must pass, otherwise no signal:
//   1 Storyline  — 4H + 1H trend (EMA20/50 + close) agree (ACTIVE STRICT: no Daily filter)
//   2 SMC 1H     — latest 1H break of structure (BOS / CHoCH) points the same way
//   3 SMC 4H     — latest 4H break of structure points the same way
//   4 Session    — London open -> New York lunch only: 02:00-11:00 NY (08:00-17:00 WAT in winter)
//   5 FVG / iFVG — first retest of a FRESH 15m zone (<= 4h old), completed 15m candle closes back out of it
//   6 Risk Guardian — spread <= 4% of the stop, stop 5-8 x ATR15, size computable
//   7 News Shield — no high-impact USD news window
// Exit: SL LOCKED (never moves). TP1 = 0.1 x stop and the whole trade closes there. 24h time stop.
const E = require('./engine'), FV0 = require('./fvg'), MA = require('./metals-agents'), PR = require('./prime-route');
const FV = { ...FV0, LIVE: { ...FV0.LIVE, k: PR.OPT.k } };   // Prime: TP1 = 0.08 x stop
const M5 = 5 * 60e3, M15 = FV.M15;
const m15From = m5 => FV.agg(m5, M15).filter(x => x.n === 3);
const spreadOf = a => a.spr || E.SPREAD[a.cls] || 0.0003;
const costAt = (a, px, dist) => a.sprPx != null ? a.sprPx / dist : spreadOf(a) * px / dist;   // spread as a share of the stop

function context(P, j, hist) {
  const m15 = m15From(P.m5.slice(0, j + 1)); if (m15.length < 40) return null;
  return { m15, FP: FV.prepare(m15, hist && hist.h1, hist && hist.h4) };
}
/** SMC + session agents for direction d at 15m close time T. */
function metalsAgents(FP, last, d, T) {
  const k1 = FP.m1[last], k4 = FP.m4[last];
  const s1 = k1 >= 0 ? MA.structure(FP.h1, k1) : { dir: 0 }, s4 = k4 >= 0 ? MA.structure(FP.h4, k4) : { dir: 0 };
  const kz = MA.session(T - 1);
  return { smc1: !!d && s1.dir === d, smc4: !!d && s4.dir === d, kz: !!kz, session: kz, s1: s1.dir, s4: s4.dir, pd: k1 >= 0 ? MA.pdPos(FP.h1, k1, FP.m15[last].c) : null };
}
function council(P, j, d, dist, tpd, cost, nw, a15) {
  const S = P.settings, spread = cost <= (S.maxCostPct || 3) / 100;
  const cn = E.hwCouncil(P, j, d, { dist, tpd, tp2d: 2 * tpd, ch: { spread } }, nw, 'smc');
  const ch = { spread, stop: dist > 0 && dist <= FV.LIVE.slMax * a15 * 1.0001, size: dist > 0 };
  cn.agents.risk = { ...cn.agents.risk, ch, pass: Object.values(ch).every(Boolean) };
  return cn;
}

/** Live / replay signal on 5m bar j (fires only when j closes a 15m candle). */
function fvgRoute(P, j, ctx, hist, opt = FV.LIVE) {
  const x = P.m5[j], T = x.t + M5; if (T % M15 !== 0) return null;
  const c = context(P, j, hist); if (!c) return null;
  const last = c.m15.length - 1; if (c.m15[last].t + M15 !== T) return null;
  const dD = opt.daily ? FV.dailyTrend(hist && hist.d1, T) : 0;
  const s = FV.scan(c.FP, opt, 20).find(z => z.i === last && (!opt.daily || dD === z.d)); if (!s) return null;
  const a = P.asset, nw = ctx && ctx.news ? E.newsContext(a, ctx.news, T) : { bias: 0, block: null };
  const cost = costAt(a, s.entry, s.dist), mg = metalsAgents(c.FP, last, s.d, T), htf = PR.htfTrend(hist && hist.d1, T);
  const cn = council(P, j, s.d, s.dist, opt.k * s.dist, cost, nw, s.atr), q = E.quality(P, j, s.d, { news: nw });
  const pq = PR.primeQuality({ fam: 'TREND', d: s.d, htf, d4: PR.h4Trend(hist && hist.h4, T), ageH: (T - s.zone.born) / 3600e3, cost, news: nw });
  return { council: cn, route: 'PRIME', fam: 'TREND', tier: 'STRICT', d: s.d, q: q.q, grade: s.kind === 'iFVG' ? 'A+' : 'B+', missing: [], entry: s.entry, sl: s.sl,
    tps: [s.tp1, s.tp1, s.tp1], atr: P.p5.atr[j], news: nw, parts: {}, qual: q, j, t: T, cost, noGuard: true, trade: true, tp1Only: true, slLocked: true,
    fvg: { kind: s.kind, top: s.zone.top, bot: s.zone.bot, born: s.zone.born, daily: dD }, metals: mg, htf, pq, prime: { fam: 'TREND', htf, pq } };
}

/** Strict gate: all agents above + daily cap, one open trade per metal, 1-loss pause, cooldown. */
function fvgGate(P, r, ctx) {
  const why = E.gate({ ...P, settings: { ...P.settings, allAgents: false, qMinAll: 0, strict: false, coolReset: 0 } }, r, ctx);
  const ag = r.council.agents, m = r.metals || {};
  if ((ctx.openAll || 0) >= 8) why.push('Risk Guardian: 8 trades already open (max)');
  if (r.fam === 'REVERSION') {
    if (!ag.risk.pass) why.push('Risk Guardian: ' + Object.entries(ag.risk.ch).filter(([, ok]) => !ok).map(([k]) => k === 'spread' ? `spread ${(100 * r.cost).toFixed(1)}% of stop > 3%` : k).join(', '));
    if (!ag.news.pass) why.push('News Shield: high-impact news window');
    return why;
  }
  if (!r.htf || r.htf.dir !== r.d) why.push('HTF agent: Weekly + Daily do not both point the trade direction');
  if (!m.smc1) why.push('SMC 1H: structure not broken in the trade direction');
  if (!m.smc4) why.push('SMC 4H: structure not broken in the trade direction');
  if (!m.kz) why.push('Session: outside London open → New York lunch (08:00–17:00 WAT)');
  if (!ag.risk.pass) why.push('Risk Guardian: ' + Object.entries(ag.risk.ch).filter(([, ok]) => !ok).map(([k]) => k).join(', '));
  if (!ag.news.pass) why.push('News Shield: high-impact news window');
  return why;
}

/** Forming view (display only): every agent's status + the nearest fresh with-trend zone with a provisional plan. */
function fvgForming(P, hist, ctx, opt = FV.LIVE) {
  const S = P.settings, a = P.asset, j = P.m5.length - 1; if (j < 60) return null;
  const x = P.m5[j], T = x.t + M5, c = context(P, j, hist); if (!c) return null;
  const last = c.m15.length - 1;
  const b = FV.bias(c.FP), zones = FV.activeZones(c.FP, opt), A = c.FP.a15[last] || P.p5.atr[j];
  b.dD = FV.dailyTrend(hist && hist.d1, T); if (opt.daily && b.d && b.dD !== b.d) b.d = 0;
  const px = x.c, d = b.d, mg = metalsAgents(c.FP, last, d, T + 1);
  const mine = d ? zones.filter(z => z.d === d && (d === 1 ? z.top <= px : z.bot >= px)).sort((p, q) => Math.abs((d === 1 ? p.top : p.bot) - px) - Math.abs((d === 1 ? q.top : q.bot) - px)) : [];
  const z = mine[0] || null;
  const nw = ctx && ctx.news ? E.newsContext(a, ctx.news, T) : { bias: 0, block: null };
  const st = (k, ok) => [k, ok == null ? null : ok ? 1 : 0];
  let plan = null, cn = null, cost = null;
  if (d && z) {
    const edge = d === 1 ? z.top : z.bot, far = d === 1 ? z.bot : z.top;
    const dist = Math.min(opt.slMax * A, Math.max((edge - far) * d + opt.buf * A, opt.slMin * A));
    cost = costAt(a, edge, dist);
    cn = council(P, j, d, dist, opt.k * dist, cost, nw, A);
    plan = { provisional: true, fam: 'FVG', d, side: d === 1 ? 'BUY' : 'SELL', entry: edge, sl: edge - d * dist, risk: dist, tps: [edge + d * opt.k * dist], barT: x.t };
  }
  const htf = PR.htfTrend(hist && hist.d1, T), rv = PR.reversionForming(P, hist);
  const s = [st('w1d1', d ? htf.dir === d : null), st('t4h', !!b.d4), st('t1h', !!b.d1 && b.d1 === b.d4), st('smc1h', d ? mg.smc1 : null), st('smc4h', d ? mg.smc4 : null),
    st('session', mg.kz), st('zone', d ? !!z : null), st('retest', d && z ? false : null), st('spread', cost == null ? null : cost <= (S.maxCostPct || 3) / 100), st('news', !(nw && nw.block))];
  const ok = s.filter(v => v[1] === 1).length, n = s.length, sr = ok / n;
  const nk = MA.nextSession(Date.now());
  const out = { t: T, closed: false, off: false, setups: [{ fam: 'FVG', d, s, ok, n }], best: 'FVG', d, trend: !!d, zones: zones.slice(-8), bias: b,
    metals: { smc1: mg.s1, smc4: mg.s4, session: mg.session, nextKz: nk, pd: mg.pd }, htf, rev: rv };
  const htfOk = !!d && htf.dir === d, strOk = !!(mg.smc1 && mg.smc4 && mg.kz && z);
  const ag = [['① HTF agent · Weekly ' + (htf.w > 0 ? '▲' : htf.w < 0 ? '▼' : '—') + ' Daily ' + (htf.d > 0 ? '▲' : htf.d < 0 ? '▼' : '—') + ' 4H/1H ' + (d > 0 ? '▲' : d < 0 ? '▼' : '—'), htfOk ? 1 : 0, htfOk ? '' : 'trend', null],
    ['② Structure agent · SMC 1H ' + (mg.smc1 ? '✓' : '✗') + ' · SMC 4H ' + (mg.smc4 ? '✓' : '✗') + ' · session ' + (mg.kz ? '✓' : '✗') + ' · FVG ' + (z ? '✓' : '✗'), strOk ? 1 : 0, strOk ? '' : 'structure', null]];
  if (rv) ag.push(['② Structure agent · REVERSION (cross) · 1H stretch ' + (rv.z > 0 ? '+' : '') + rv.z + ' / ±' + rv.need + ' ATR', Math.abs(rv.z) >= rv.need ? 1 : 0, Math.abs(rv.z) >= rv.need ? '' : 'stretch', null]);
  if (cn) ag.push(['③ Risk Guardian', cn.agents.risk.pass ? 1 : 0, Object.entries(cn.agents.risk.ch).filter(([, v]) => !v).map(([k]) => k).join(','), null], ['④ News Shield', cn.agents.news.pass ? 1 : 0, Object.entries(cn.agents.news.ch).filter(([, v]) => !v).map(([k]) => k).join(','), null]);
  else ag.push(rv ? ['③ Risk Guardian · spread ' + (100 * rv.cost).toFixed(1) + '% of stop (max 3%) · max 8 open', rv.spreadOk ? 1 : 0, rv.spreadOk ? '' : 'spread', null]
    : ['③ Risk Guardian · checks spread ≤ 3% of stop, stop 5–8 × ATR15, max 8 open — waits for a setup', 0, 'waiting', null],
    ['④ News Shield', nw && nw.block ? 0 : 1, nw && nw.block ? 'news' : '', null]);
  out.agents = ag; out.nAg = ag.filter(g => g[1]).length;
  const d4 = PR.h4Trend(hist && hist.h4, T);
  out.pq = d && z ? PR.primeQuality({ fam: 'TREND', d, htf, d4, ageH: (T - (c.m15[z.born] ? c.m15[z.born].t + M15 : T)) / 3600e3, cost, news: nw }) : null;
  out.q = out.pq ? out.pq.q : null; out.qMin = 0;
  out.pct = Math.min(95, Math.round(100 * sr));
  out.stage = !d ? 'scan' : !z ? 'watch' : 'forming';
  if (plan) { plan.progress = out.pct; plan.setupChecks = Math.round(100 * sr); plan.missing = s.filter(v => v[1] === 0).map(v => v[0]); plan.stage = out.stage;
    plan.label = `PROVISIONAL · ${z.kind} ${d === 1 ? 'support' : 'resistance'} ${z.bot.toFixed(a.dp)}–${z.top.toFixed(a.dp)} · waiting for ${plan.missing.join(', ') || 'retest'} · NOT A SIGNAL`; plan.zone = z; out.plan = plan; }
  if (!out.plan && rv && rv.plan) {   // REVERSION card: show only the checks this family uses (HTF trend + session are not part of it)
    const stOk = Math.abs(rv.z) >= rv.need ? 1 : 0, nOk = nw && nw.block ? 0 : 1;
    const rs = [['stretch', stOk], ['close1h', 0], ['spread', rv.spreadOk ? 1 : 0], ['news', nOk]];
    out.setups = [{ fam: 'REVERSION', d: rv.d, s: rs, ok: rs.filter(v => v[1]).length, n: rs.length }]; out.best = 'REVERSION';
    out.agents = [['① HTF agent · not used by REVERSION (it fades a stretch)', 1, '', null],
      ['② Structure agent · REVERSION · 1H stretch ' + (rv.z > 0 ? '+' : '') + rv.z + ' / ±' + rv.need + ' ATR from EMA50 · fires only at a 1H close', stOk, stOk ? '' : 'stretch', null],
      ['③ Risk Guardian · spread ' + (100 * rv.cost).toFixed(1) + '% of stop (max 3%) · max 8 open', rv.spreadOk ? 1 : 0, rv.spreadOk ? '' : 'spread', null],
      ['④ News Shield', nOk, nOk ? '' : 'news', null]];
    out.nAg = out.agents.filter(g => g[1]).length;
    rv.plan.missing = rs.filter(v => !v[1]).map(v => v[0]);
    out.pq = PR.primeQuality({ fam: 'REVERSION', d: rv.d, htf, d4, z: rv.z, cost: rv.cost, news: nw }); out.q = out.pq.q;
    out.plan = rv.plan; out.stage = stOk && rv.spreadOk && nOk ? 'agents' : 'forming'; out.pct = stOk && !rv.spreadOk ? Math.min(rv.pct, 80) : rv.pct; out.d = rv.d; }
  return out;
}

module.exports = { fvgRoute, fvgGate, fvgForming, m15From };
