/* v2.0.0 📐 TOP-DOWN ANALYST (owner Nov 25 "Build something technical analysts with it top sorted out").
   Every 30 min, for every real market (forex, metals, oil, BTC/ETH; no synthetics): Monthly → Weekly → Daily → 4H → 1H.
   Each timeframe: trend (price vs EMA 20/50/200 + swing structure HH/HL vs LH/LL), RSI(14), ATR(14).
   Weighted bias score −100…+100 (M1 W2 D3 4H2 1H1), key support / resistance from swing points (W, D, 4H, clustered),
   a pullback plan (entry zone · stop · TP1 / TP2 · R:R · invalidation), a "stretched – don't chase" warning, a grade A+…C,
   and everything SORTED: the best plan on top. ANALYSIS ONLY — never a signal, never in Forming, never auto-traded. */
'use strict';
const fs = require('fs'), path = require('path');
const H = 3600e3, DAY = 864e5;
const TFS = [['M', 'Monthly', 60, 1], ['W', 'Weekly', 80, 2], ['D', 'Daily', 210, 3], ['H4', '4H', 210, 2], ['H1', '1H', 210, 1]];   /* v2.2.86 was 60/150/260/300/300 — EMA200 still has >=200 bars on D/4H/1H so every score is unchanged; ~30% fewer bars to fit the256 MB plan */

module.exports = function (o) {
  const FILE = path.join(o.dataDir, 'td-state.json'), log = o.log || (() => {});
  const MK = (o.markets || []).filter(m => m.cls !== 'synthetic' && (m.src === 'oanda' || /^(BTC|ETH)USD$/.test(m.sym)));
  let S = { at: 0, rows: [], err: null, ms: 0 };
  try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (j && Array.isArray(j.rows)) S = Object.assign(S, j); } catch (e) { }
  const save = () => { try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(S)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { } };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const base = () => process.env.OANDA_ENV === 'practice' ? 'https://api-fxpractice.oanda.com' : 'https://api-fxtrade.oanda.com';
  async function getJ(u, h) { let last = ''; for (let k = 0; k < 3; k++) { try { const r = await fetch(u, { headers: h, signal: AbortSignal.timeout(15000) }); if (r.ok) return await r.json(); last = 'HTTP ' + r.status; } catch (e) { last = e.message; } await sleep(600 * (k + 1)); } throw new Error(last); }
  async function bars(m, tf, n) {
    if (m.src === 'oanda') { const j = await getJ(`${base()}/v3/instruments/${m.id}/candles?granularity=${tf}&price=M&count=${n}`, { Authorization: 'Bearer ' + String(process.env.OANDA_API_TOKEN || '').trim() });
      return (j.candles || []).map(x => ({ t: Date.parse(x.time), o: +x.mid.o, h: +x.mid.h, l: +x.mid.l, c: +x.mid.c })).filter(b => [b.o, b.h, b.l, b.c].every(Number.isFinite)); }
    const bar = { M: '1Mutc', W: '1Wutc', D: '1Dutc', H4: '4H', H1: '1H' }[tf], s = m.sym.replace('USD', '');
    const j = await getJ(`https://www.okx.com/api/v5/market/candles?instId=${s}-USDT-SWAP&bar=${bar}&limit=${Math.min(300, n)}`, { 'User-Agent': 'Mozilla/5.0 SentinelPrimeTD/1.0' });
    return (j.data || []).map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4] })).sort((a, b) => a.t - b.t);
  }
  // ---------- indicators ----------
  const ema = (a, p) => { const k = 2 / (p + 1); let e = a[0]; return a.map(v => (e = v * k + e * (1 - k))); };
  function rsi(c, p = 14) { if (c.length < p + 2) return null; let g = 0, l = 0; for (let i = 1; i <= p; i++) { const d = c[i] - c[i - 1]; d > 0 ? (g += d) : (l -= d); } g /= p; l /= p;
    for (let i = p + 1; i < c.length; i++) { const d = c[i] - c[i - 1]; g = (g * (p - 1) + Math.max(d, 0)) / p; l = (l * (p - 1) + Math.max(-d, 0)) / p; } return 100 - 100 / (1 + g / (l || 1e-12)); }
  function atr(b, p = 14) { if (b.length < p + 2) return null; let a = 0; for (let i = b.length - p; i < b.length; i++) a += Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c)); return a / p; }
  function swings(b, k) { const Hs = [], Ls = []; for (let i = k; i < b.length - k; i++) { let hi = true, lo = true; for (let j = i - k; j <= i + k; j++) { if (b[j].h > b[i].h) hi = false; if (b[j].l < b[i].l) lo = false; } if (hi) Hs.push({ t: b[i].t, p: b[i].h }); if (lo) Ls.push({ t: b[i].t, p: b[i].l }); } return { H: Hs, L: Ls }; }
  // ---------- one timeframe ----------
  function frame(b, tf) {
    const c = b.map(x => x.c), px = c[c.length - 1], e20 = ema(c, 20), e50 = ema(c, 50), n = c.length;
    const E20 = e20[n - 1], E50 = e50[n - 1], E200 = n >= 200 ? ema(c, 200)[n - 1] : null, slope = n > 6 ? (e50[n - 1] - e50[n - 6]) : 0;
    const sw = swings(b, tf === 'M' || tf === 'W' ? 2 : 3), h2 = sw.H.slice(-2), l2 = sw.L.slice(-2);
    let struct = 0; if (h2.length === 2 && l2.length === 2) { if (h2[1].p > h2[0].p && l2[1].p > l2[0].p) struct = 1; else if (h2[1].p < h2[0].p && l2[1].p < l2[0].p) struct = -1; }
    if (struct === 1 && l2.length && px < l2[l2.length - 1].p) struct = -0.5;   // last higher low already broken
    if (struct === -1 && h2.length && px > h2[h2.length - 1].p) struct = 0.5;   // last lower high already broken
    const parts = [px > E20 ? 1 : -1, E20 > E50 ? 1 : -1, slope > 0 ? 1 : -1, struct]; if (E200 != null) parts.push(px > E200 ? 1 : -1);
    const s = parts.reduce((a, x) => a + x, 0) / parts.length, A = atr(b), R = rsi(c);
    const why = []; why.push(px > E20 ? 'above EMA20' : 'below EMA20'); why.push(E20 > E50 ? 'EMA20 > EMA50' : 'EMA20 < EMA50'); if (E200 != null) why.push(px > E200 ? 'above EMA200' : 'below EMA200');
    why.push(struct >= 1 ? 'higher highs + higher lows' : struct <= -1 ? 'lower highs + lower lows' : struct === -0.5 ? 'uptrend broke its last low' : struct === 0.5 ? 'downtrend broke its last high' : 'no clear structure');
    return { tf, s: +s.toFixed(2), dir: s >= 0.35 ? 1 : s <= -0.35 ? -1 : 0, px, e20: E20, e50: E50, e200: E200, rsi: R == null ? null : +R.toFixed(1), atr: A, why, sw };
  }
  // ---------- levels: swing points from W / D / 4H, clustered ----------
  function levels(F, px, aD) {
    const pts = []; const add = (f, w, lb) => { if (!f) return; for (const x of f.sw.H.slice(-12)) pts.push({ p: x.p, w, lb, t: x.t, k: 'H' }); for (const x of f.sw.L.slice(-12)) pts.push({ p: x.p, w, lb, t: x.t, k: 'L' }); };
    add(F.W, 3, 'W'); add(F.D, 2, 'D'); add(F.H4, 1, '4H');
    pts.sort((a, b) => a.p - b.p); const cl = [];
    for (const x of pts) { const g = cl[cl.length - 1]; if (g && x.p - g.hi <= 0.25 * aD) { g.hi = x.p; g.n += x.w; g.src.add(x.lb); g.ps.push(x.p); } else cl.push({ lo: x.p, hi: x.p, n: x.w, src: new Set([x.lb]), ps: [x.p] }); }
    const L = cl.map(g => ({ p: g.ps.reduce((a, v) => a + v, 0) / g.ps.length, lo: g.lo, hi: g.hi, str: g.n, src: [...g.src].join('+') }));
    return { res: L.filter(x => x.p > px).sort((a, b) => a.p - b.p).slice(0, 4), sup: L.filter(x => x.p < px).sort((a, b) => b.p - a.p).slice(0, 4) };
  }
  // ---------- full market ----------
  function analyse(m, F) {
    const px = F.H1.px, aD = F.D.atr, a4 = F.H4.atr, dp = m.dp, r = v => v == null ? null : +(+v).toFixed(dp);
    const W = Object.fromEntries(TFS.map(t => [t[0], t[3]])), score = Math.round(100 * TFS.reduce((a, t) => a + W[t[0]] * F[t[0]].s, 0) / TFS.reduce((a, t) => a + t[3], 0));
    const bias = score >= 35 ? 1 : score <= -35 ? -1 : 0, align = TFS.filter(t => F[t[0]].dir === (bias || 9)).length;
    const lv = levels(F, px, aD), out = { sym: m.sym, name: m.name, cls: m.cls, dp, px: r(px), score, bias, align, atrD: r(aD), atr4: r(a4), rsiD: F.D.rsi, rsiW: F.W.rsi, rsi4: F.H4.rsi,
      tf: TFS.map(t => ({ k: t[0], n: t[1], s: F[t[0]].s, dir: F[t[0]].dir, rsi: F[t[0]].rsi, e20: r(F[t[0]].e20), e50: r(F[t[0]].e50), e200: r(F[t[0]].e200), why: F[t[0]].why })),
      res: lv.res.map(x => ({ p: r(x.p), str: x.str, src: x.src })), sup: lv.sup.map(x => ({ p: r(x.p), str: x.str, src: x.src })) };
    const ext = (px - F.D.e20) / aD;   // distance from the Daily EMA20 in Daily ATRs
    out.ext = +ext.toFixed(2);
    out.stretched = bias > 0 ? (F.D.rsi >= 72 || ext >= 2.5 || F.H4.rsi >= 78) : bias < 0 ? (F.D.rsi <= 28 || ext <= -2.5 || F.H4.rsi <= 22) : false;
    if (!bias) { out.grade = 'C'; out.status = 'MIXED'; out.rank = Math.abs(score) / 4; out.plan = null; out.say = 'Timeframes disagree (score ' + score + '). Stand aside until Daily and 4H point the same way.'; return out; }
    // pullback plan
    const side = bias, far = side < 0 ? lv.res : lv.sup, near = side < 0 ? lv.sup : lv.res;
    let z = far.find(x => Math.abs(x.p - px) >= 0.3 * a4 && Math.abs(x.p - px) <= 2.2 * aD);
    let edge = z ? z.p : px + side * -1 * Math.max(0.6 * aD, 1.5 * a4);       // SELL: zone top above price · BUY: zone bottom below price
    const e4 = F.H4.e20; if (!z && ((side < 0 && e4 > px) || (side > 0 && e4 < px))) edge = side < 0 ? Math.max(e4, px + 0.5 * a4) : Math.min(e4, px - 0.5 * a4);
    const inner = side < 0 ? edge - 0.3 * aD : edge + 0.3 * aD;   // zone = the level and 0.3 Daily ATR in front of it
    const zone = side < 0 ? [inner, edge] : [edge, inner], entry = (zone[0] + zone[1]) / 2;
    const sl = side < 0 ? zone[1] + 0.35 * aD : zone[0] - 0.35 * aD, risk = Math.abs(entry - sl);
    const tgt = near.filter(x => (entry - x.p) * side < 0 && Math.abs(x.p - entry) >= 0.6 * risk);
    const tp1 = tgt[0] ? tgt[0].p : entry + side * 1.5 * risk, tp2 = tgt[1] ? tgt[1].p : entry + side * Math.max(3 * risk, Math.abs(tp1 - entry) * 1.8);
    const rr1 = Math.abs(tp1 - entry) / risk, rr2 = Math.abs(tp2 - entry) / risk;
    const inZone = px >= zone[0] && px <= zone[1], awayAtr = inZone ? 0 : +(Math.min(Math.abs(px - zone[0]), Math.abs(px - zone[1])) / a4).toFixed(1);
    out.plan = { side, zone: zone.map(r), entry: r(entry), sl: r(sl), tp1: r(tp1), tp2: r(tp2), rr1: +rr1.toFixed(2), rr2: +rr2.toFixed(2), inv: r(side < 0 ? zone[1] : zone[0]), inZone, awayAtr, zoneFrom: z ? z.src + ' swing level' : '4H EMA20 / 1 ATR pullback' };
    // grade + rank
    const A = Math.abs(score); let g = 'C';
    if (A >= 70 && align >= 4 && rr1 >= 1.5 && !out.stretched) g = 'A+'; else if (A >= 55 && align >= 4 && rr1 >= 1.2) g = 'A'; else if (A >= 40 && align >= 3 && rr1 >= 1) g = 'B';
    out.grade = g; out.status = out.stretched ? 'STRETCHED' : inZone ? 'IN ZONE' : 'WAIT';

    out.rank = +(A * (0.5 + align / 10) + Math.min(rr1, 3) * 10 + (inZone && !out.stretched ? 12 : 0) - (out.stretched ? 18 : 0) - Math.min(awayAtr, 6) * 1.5).toFixed(1);
    const w = side < 0 ? 'SELL' : 'BUY', f = v => (+v).toFixed(dp);
    out.say = `${align}/5 timeframes ${side < 0 ? 'down' : 'up'} (score ${score}). ` + (out.stretched ? `Very stretched (Daily RSI ${F.D.rsi}, ${Math.abs(ext).toFixed(1)} ATR from the Daily EMA20): don't chase — wait for a bounce into ${f(zone[0])}–${f(zone[1])}. ` : inZone ? `Price is IN the ${w} zone now. ` : `Wait for price to come back to ${f(zone[0])}–${f(zone[1])} (${awayAtr} × 4H ATR away). `) + `${w} there · SL ${f(sl)} · TP1 ${f(tp1)} (${rr1.toFixed(1)}R) · TP2 ${f(tp2)} (${rr2.toFixed(1)}R). Wrong if a Daily candle closes ${side < 0 ? 'above' : 'below'} ${f(out.plan.inv)}.`;
    return out;
  }
  let busy = false;
  async function run() {
    if (busy) return; busy = true; const t0 = Date.now(), rows = [], errs = [];
    try { fs.writeFileSync(path.join(o.dataDir, 'td-probe.json'), JSON.stringify({ ev: 'run-begin', t: Date.now() })); } catch (e) { }
    for (const m of MK) { try { const F = {}, K = {}; let tH4 = null; for (const [k, , n] of TFS) { const b = await bars(m, k, n); if (b.length < 30) throw new Error(k + ' only ' + b.length + ' candles'); if (k === 'H4') tH4 = b[b.length - 1].t; F[k] = frame(b, k); K[k] = b.slice(-40).map(x => [x.o, x.h, x.l, x.c].map(v => +(+v).toPrecision(7))); await sleep(process.env.TD_FAST ? 0 : 90); } const row = analyse(m, F); row.k = K; row.t = tH4 || S.at || Date.now(); rows.push(row); }   /* v2.0.101 owner: "time stamp on set-up" — the 4H bar this row was read from */   /* v2.0.50 candles for the premium Top-Down chart */
      catch (e) { errs.push(m.sym + ': ' + e.message); } }
    if (rows.length) { rows.sort((a, b) => b.rank - a.rank); S = { at: Date.now(), rows, err: errs.length ? errs.slice(0, 4).join(' · ') : null, ms: Date.now() - t0 }; save(); log('[TD] 📐 top-down: ' + rows.length + ' markets · top ' + rows.slice(0, 3).map(x => x.sym + ' ' + x.grade).join(', ')); }
    else { S.err = errs.slice(0, 4).join(' · ') || 'no data'; save(); log('[TD] ⚠️ no rows — state saved with the error: ' + S.err); }   /* v2.2.86 never freeze silently: a total failure is saved so the table's age and err always show */
    try { fs.writeFileSync(path.join(o.dataDir, 'td-probe.json'), JSON.stringify({ ev: 'run-end', t: Date.now(), rows: rows.length, errs: errs.length, ms: Date.now() - t0, sAt: S.at || 0, err: S.err || null })); } catch (e) { }
    try { if (global.gc) global.gc(); } catch (e) { }   /* v2.2.86 give the bars back to the box before the next desk asks for memory */
    busy = false;
  }
  const timers = [];
  function start() { try { fs.writeFileSync(path.join(o.dataDir, 'td-probe.json'), JSON.stringify({ ev: 'start', t: Date.now(), delayMs: String(process.env.TD_DELAY_MS || ''), primeLite: String(process.env.PRIME_LITE || ''), tdOff: String(process.env.TD_OFF || '') })); } catch (e) { } const a = setTimeout(run, 150e3 /* v2.2.88 env TD_DELAY_MS ignored — the box recycles every ~8-30 min, so the first scan must land inside ONE cycle */), b = setInterval(run, 30 * 60e3); [a, b].forEach(x => x.unref && x.unref()); timers.push(a, b); log('[TD] 📐 Top-Down Analyst started (' + MK.length + ' markets · every 30 min)'); }
  function payload() { const rows = S.rows || []; return { at: S.at, err: S.err, n: rows.length, top: rows.filter(x => x.grade === 'A+' || x.grade === 'A').slice(0, 5).map(x => x.sym), rows: rows.map((x, i) => { const { k, ...r } = x; r.k4 = k && k.H4 ? k.H4.slice(-14) : null; if (k && i < 10) r.k = k; return r; }),   /* v2.0.50 mini chart for every row, full charts for the top 10 */
    count: { 'A+': rows.filter(x => x.grade === 'A+').length, A: rows.filter(x => x.grade === 'A').length, B: rows.filter(x => x.grade === 'B').length, C: rows.filter(x => x.grade === 'C').length, inZone: rows.filter(x => x.status === 'IN ZONE').length } }; }
  return { start, run, payload, _S: () => S, analyse, frame };
};
