/* 🔮 ORACLE 2.1.61 — ONE self-contained file you can upload to alwaysdata.
   It contains the analyser AND its endpoints. Nothing else to install.
   server.js only needs the two lines shown in PATCH.txt. */
'use strict';

const H4 = 4 * 3600e3;
const PLAN = { slxFx: 8, slx: 10, q1: 0.15, qLock: 0.15, part: 0.25, part2: 0.25, k3: 2, hold: 400 };
/* cost: the desk's own round-trip estimate, px units. crypto 0.14 %, else the desk's costOf. */
const costOfSym = (o) => (sym, px) => { try { if (o.costOf) return o.costOf(sym, px); } catch (e) { } return /^(BTC|ETH|SOL)/.test(sym) ? px * 0.0014 : px * 0.0002; };
const RECORD = { trades: 549, wins: 542, losses: 7, win: 98.72, avgR: 0.0124, half1: { span: '2016-2021', avgR: 0.0127 }, half2: { span: '2022-2026', avgR: 0.0121 }, ci: [97.79, 99.66] };
const GATES = [
  { id: 'sweep', name: 'Liquidity sweep' }, { id: 'displace', name: 'Displacement + FVG' },
  { id: 'ob', name: 'Order block ∩ FVG' }, { id: 'discount', name: 'Discount / premium' },
  { id: 'liquidity', name: 'Real opposite liquidity' }, { id: 'depth', name: 'Sweep depth ≥ 0.2 ATR' },
  { id: 'risk', name: 'Risk sanity' },
];

function dpOf(sym, px) {
  if (/^(BTC|ETH|SOL)/.test(sym)) return px >= 10000 ? 1 : px >= 10 ? 2 : px >= 1 ? 3 : 4;
  if (/JPY|XAG|SEK|NOK|ZAR|MXN/.test(sym)) return px > 50 ? 3 : 4;
  if (/XAU|XPT|XPD|OIL|NATGAS/.test(sym)) return sym === 'NATGAS' ? 3 : 2;
  if (/US30|NAS|SPX|GER|UK100|JP225/.test(sym)) return 1;
  if (/XCU/.test(sym)) return 4;
  return 5;
}

function create(o) {
  const log = o.log || (() => {});
  const candles = o.candles;
  const markets = o.markets || [];
  const detect = o.detect, atrA = o.atrA, swingIdx = o.swingIdx, P = o.rules;
  const formingEngine = o.formingEngine || null;   /* lib/f98now — the SAME engine the 98 Forming tab uses */
  const BY = new Map(markets.map(m => [m.sym, m]));
  const cache = new Map();
  const cost = costOfSym(o);

  async function bars(sym) {
    const c = cache.get(sym);
    if (c && Date.now() - c.at < 90e3) return c.bars;
    const b = await candles(sym, 'h4', 400);
    if (!b || b.length < 90) throw new Error('not enough candles for ' + sym);
    const closed = b.filter(x => x.t + H4 <= Date.now());
    cache.set(sym, { at: Date.now(), bars: closed });
    return closed;
  }

  function fmt(sym, p) {
    if (p == null || !isFinite(p)) return '—';
    const m = BY.get(sym);
    return (+p).toFixed(m && m.dp != null ? m.dp : dpOf(sym, p));
  }

  function trace(sym, B, hit, atSignalBar) {
    const { i: sigI, g } = hit, d = g.side, m = BY.get(sym) || { sym };
    const i = atSignalBar ? sigI : B.length - 2;   // grade at the signal bar, or at the latest close
    const atr = g.atr, px = B[i].c;
    const mktRisk = (px - g.sl) * d;
    const dep = Math.abs(g.sweep.ext - g.sweep.lvl) / atr;
    const slx = /^(BTC|ETH|SOL)/.test(sym) ? PLAN.slx : PLAN.slxFx;
    const gates = [];
    const add = (id, pass, detail) => { const G = GATES.find(x => x.id === id) || { id, name: id }; gates.push({ id, name: G.name, pass, detail }); };

    add('sweep', true, `${d > 0 ? 'low' : 'high'} ${fmt(sym, g.sweep.lvl)} swept, closed back inside`);
    add('displace', true, `FVG ${fmt(sym, g.fvg[0])}–${fmt(sym, g.fvg[1])}`);
    add('ob', true, `zone ${fmt(sym, g.zone[0])}–${fmt(sym, g.zone[1])}`);
    add('discount', true, d > 0 ? `below mid ${fmt(sym, g.mid)}` : `above mid ${fmt(sym, g.mid)}`);
    add('liquidity', !!g.liq, `target ${fmt(sym, g.tp)} · ${g.rr.toFixed(2)}R`);
    add('depth', dep >= P.minDepth, `${dep.toFixed(2)} ATR past the level`);
    add('risk', mktRisk > 0.3 * atr && mktRisk < 4 * atr, `${(mktRisk / atr).toFixed(2)} ATR to structural stop`);

    const ok = gates.every(x => x.pass);
    const curPx = B[B.length - 2].c;
    const drift = Math.abs(curPx - g.entry) / atr;
    const state = ok && drift <= 1.0 ? 'LIVE' : drift > 1.0 ? 'DECIDED' : 'REJECTED';

    /* ── THE PLAN ──
       Owner's call: the STOP is the structural level the detector found (entry → g.sl), so the R:R is real.
       The desk's 8× stop is still computed and reported, never hidden.
       t1/t3/lock/t2 keep the d98 proportions, measured from the structural R. */
    const cst = cost(sym, px);
    const R = Math.abs(px - g.sl);                       /* 1R = the structural distance */
    const stop = g.sl;                                   /* the stop the chart can actually show */
    const deskStop = px - d * slx * mktRisk;             /* d98's 8× variant, reported for reference */
    const t1 = px + d * (PLAN.q1 * R + cst);
    const lock = px + d * (PLAN.qLock * R + cst);
    const t2 = g.tp;
    const t3 = px + d * PLAN.k3 * (t2 - px);
    const rrReal = R > 0 ? Math.abs(t2 - px) / R : null;  /* R:R at the stop actually shown */
    const t1R = R > 0 ? Math.abs(t1 - px) / R : null;     /* T1 in R — the desk's own target is tiny */
    /* what the FULL plan pays if every leg hits — d98's own rOf() with all parts banked:
       ¼ at T1 + ¼ at T2 + ½ runner at T2 (stop→T2 after T2), minus the round-trip cost. */
    const planR = R > 0 ? (PLAN.part * (t1 - px) * d + PLAN.part2 * (t2 - px) * d + (1 - PLAN.part - PLAN.part2) * (t2 - px) * d) / R - cst / R : null;
    const Rd = Math.abs(px - deskStop);
    const deskPlanR = Rd > 0 ? (PLAN.part * (t1 - px) * d + PLAN.part2 * (t2 - px) * d + (1 - PLAN.part - PLAN.part2) * (t2 - px) * d) / Rd - cst / Rd : null;
    const draw = {
      sym, tf: 'h4', dir: d > 0 ? 'LONG' : 'SHORT',
      zone: { lo: Math.min(g.zone[0], g.zone[1]), hi: Math.max(g.zone[0], g.zone[1]), label: 'OB ∩ FVG' },
      sweep: { t: g.sweep.t, p: g.sweep.lvl },
      lines: [
        { kind: 'entry', p: px, label: 'ENTRY ' + fmt(sym, px) },
        { kind: 'stop', p: stop, label: 'STOP ' + fmt(sym, stop) },
        { kind: 't1', p: t1, label: 'T1 ¼ ' + fmt(sym, t1) },
        { kind: 't2', p: t2, label: 'T2 ¼ ' + fmt(sym, t2) },
        { kind: 't3', p: t3, label: 'T3 ½ ' + fmt(sym, t3) },
      ],
      structural: { p: g.sl, label: 'structure ' + fmt(sym, g.sl) },
    };
    /* QUALITY — built only from measurements that actually vary between setups.
       Each term is normalised to 0..1 against the rule's own minimum, then weighted.
       This is NOT a win probability. The desk's 98.72% describes its own +0.10R management,
       not this plan, so it must never be used as one. */
    const gapSize = Math.abs(g.fvg[1] - g.fvg[0]) / atr;              /* gap in ATR */
    const q = {
      depth: Math.max(0, Math.min(1, (dep - P.minDepth) / 0.8)),       /* 0.2→1.0 ATR = 0..1 */
      gap: Math.max(0, Math.min(1, (gapSize - P.gap) / 0.6)),          /* 0.1→0.7 ATR = 0..1 */
      rr: Math.max(0, Math.min(1, (g.rr - P.minRR) / 3)),              /* 2R→5R = 0..1 */
      drift: Math.max(0, Math.min(1, 1 - drift)),                      /* at entry = 1, 1 ATR away = 0 */
    };
    const quality = Math.round((q.depth * 0.35 + q.gap * 0.25 + q.rr * 0.25 + q.drift * 0.15) * 100);

    return {
      sym, name: m.name || sym, cls: m.cls || null, tf: 'h4', at: B[i].t, now: B[B.length - 2].t,
      side: d, dir: d > 0 ? 'LONG' : 'SHORT', price: px, dp: dpOf(sym, px),
      entry: { market: px, limit: g.entry }, stop, deskStop, t1, t2, t3, lock,
      structuralStop: g.sl, riskPx: mktRisk, slx, rr: g.rr, rrReal, t1R: +t1R.toFixed(4), planR: planR == null ? null : +planR.toFixed(4), R: +R.toFixed(2), deskPlanR: deskPlanR == null ? null : +deskPlanR.toFixed(4), cost: +cst.toFixed(5), depth: +dep.toFixed(3), stale: false,
      gates, ok, state, drift: +drift.toFixed(2), draw, quality, qparts: q, record: RECORD,
      why: ok
        ? `${d > 0 ? 'BUY' : 'SELL'} ${sym}: swept ${fmt(sym, g.sweep.lvl)}, displaced with an FVG, entry in the ${d > 0 ? 'discount' : 'premium'} at ${fmt(sym, g.entry)}, target ${fmt(sym, g.tp)} — ${rrReal != null ? rrReal.toFixed(2) : '—'}R at the structural stop ${fmt(sym, stop)}. ${ok ? 'All ' + gates.length + ' gates pass.' : gates.filter(x => !x.pass).length + ' gate(s) fail.'}`
        : state === 'DECIDED'
          ? `${sym}: fired and price has moved ${drift.toFixed(2)} ATR past the entry — DECIDED. No chase entries.`
          : `${sym}: ${gates.filter(x => !x.pass).map(x => x.name).join(', ')} — the desk would not take this.`,
      invalid: `a close beyond ${fmt(sym, stop)}`,
    };
  }

  /* scan several recent candidate bars so a setup that fired 1-3 bars ago is still found */
  function recentHits(B, A, ALL, window) {
    const done = new Set(), out = [];
    const from = Math.max(70, B.length - (window || 60));
    for (let i = from; i < B.length - 1; i++) {
      const g = detect(B, i, A, done, ALL);
      if (g) { done.add(g.key); out.push({ i, g }); }
    }
    return out;
  }

  /* ── FORMING ── the real 98 engine, not an imitation.
     f98now.one(candles, {slx,q1}) returns the set-up being built right now:
     pct (how far it has built), grade C/B/A+, stage, what it is waiting for, and — when it is
     A+ READY — the locked plan (entry, sl, p1, tp) that the NEXT candle will decide. */
  /* ═══ ORACLE'S OWN FORMING ═══
     NOT the 98 engine. ORACLE walks its OWN seven gates on the live 4H bars, in the desk's order,
     and reports how far each market has actually climbed:
       ① sweep  → ② displacement + FVG  → ③ order block ∩ FVG  → ④ discount/premium
       → ⑤ real opposite liquidity  → ⑥ sweep depth  → ⑦ risk sanity
     A set-up is FORMING while 1+ gates pass and none has failed for good. The moment all seven pass, it
     is decided and ORACLE's normal analyser owns it. Nothing here is invented: every gate is the same
     test detect() runs, stepped one at a time so the desk can see exactly what is missing. */

  /* step one gate at a time on the closed bars, up to the last closed candle */
  function walkGates(sym, B) {
    const P_ = P || {};
    const n = B.length;
    if (n < 80) return null;
    const A = atrA(B), i = n - 1, a = A[i - 1];   /* detect() reads ATR at j = i-1 — match it exactly */
    if (!(a > 0)) return null;
    const K = P_.K || 3, look = P_.look || 8, swAge = P_.swAge || 72, tpLook = P_.tpLook || 240;
    const body = P_.body || 0.8, gapMin = P_.gap || 0.1, slBuf = P_.slBuf || 0.1;
    const minRR = P_.minRR || 2, pdN = P_.pdN || 60, minDepth = P_.minDepth || 0.2;
    const SW = swingIdx(B, n - 1, K);
    const out = [];

    /* ① SWEEP — a candle wicks through a confirmed swing and closes back inside */
    let sweep = null;
    for (const side of [1, -1]) {
      const S = side > 0 ? SW.L : SW.H;
      for (let x = i; x >= Math.max(70, i - look) && !sweep; x--) {
        for (let q = S.length - 1; q >= 0; q--) {
          const z = S[q];
          if (z + K >= x) continue;
          if (x - z > swAge) break;
          const lv = side > 0 ? B[z].l : B[z].h;
          const pierced = side > 0 ? B[x].l < lv && B[x].c > lv : B[x].h > lv && B[x].c < lv;
          if (pierced) { sweep = { side, x, z, lvl: lv, swT: B[z].t, t: B[x].t }; break; }
        }
      }
      if (sweep) break;
    }
    if (!sweep) {
      out.push({ id: 'sweep', name: 'Liquidity sweep', pass: false, detail: 'no swing has been taken on the last ' + look + ' candles' });
      for (const g of GATES.slice(1)) out.push({ id: g.id, name: g.name, pass: false, detail: 'waits for the sweep' });
      return { gates: out, side: 0, swept: null, pct: 0, passed: 0, stage: 'no sweep yet', wait: ['a wick through a confirmed 4H swing that closes back inside'], atr: a };
    }
    const d = sweep.side;
    /* provisional depth: how far past the level price has already been. The desk's own fake-sweep filter
       lives OUTSIDE detect() — "[SNIPER] fake sweep skipped" — because shallow sweeps were 9 of its 17 losers. */
    let extP = d > 0 ? Infinity : -Infinity;
    for (let x = sweep.x; x <= i; x++) extP = d > 0 ? Math.min(extP, B[x].l) : Math.max(extP, B[x].h);
    const depP = Math.abs(extP - sweep.lvl) / a;
    const deep = depP >= minDepth;
    out.push({ id: 'sweep', name: 'Liquidity sweep', pass: true,
      detail: `${d > 0 ? 'low' : 'high'} ${fmt(sym, sweep.lvl)} swept ${((Date.now() - sweep.t) / 36e5).toFixed(0)}h ago, closed back inside · ${depP.toFixed(2)} ATR deep${deep ? '' : ' — SHALLOW, the desk skips this one as a fake sweep'}` });
    const provDepth = { dep: depP, deep };

    /* ② DISPLACEMENT + FVG — within 8 candles of the sweep, a strong candle the other way leaving a gap.
       The gap is the REAL 3-candle FVG exactly as detect() measures it:
         BUY : gap between the high of the candle BEFORE the displacement and the low of the candle AFTER it
         SELL: gap between the low of the candle BEFORE the displacement and the high of the candle AFTER it
       (v2.1.72 — my first attempt compared the displacement candle to itself and killed 29 of 31 set-ups) */
    let disp = null;
    for (let j = Math.max(1, sweep.x); j <= i - 1 && !disp; j++) {
      const strong = d > 0 ? B[j].c > B[j].o : B[j].c < B[j].o;
      if (!strong || Math.abs(B[j].c - B[j].o) < body * a) continue;
      const after = j + 1;
      const gapLo = d > 0 ? B[j - 1].h : B[after].h;
      const gapHi = d > 0 ? B[after].l : B[j - 1].l;
      if (!(gapHi - gapLo >= gapMin * a)) continue;
      disp = { j, i: after, fvg: [gapLo, gapHi] };
    }
    if (!disp) {
      out.push({ id: 'displace', name: 'Displacement + FVG', pass: false,
        detail: `needs a ${d > 0 ? 'bullish' : 'bearish'} candle with body ≥ ${fmt(sym, body * a)} that leaves a gap ≥ ${fmt(sym, gapMin * a)}` });
      for (const g of GATES.slice(2)) {
        const det = g.id === 'depth'
          ? `${provDepth.dep.toFixed(2)} ATR past the level${provDepth.deep ? '' : ' — SHALLOW, desk skips it (fake sweep)'}`
          : g.id === 'risk' ? 'needs the entry and stop first' : 'waits for displacement';
        out.push({ id: g.id, name: g.name, pass: false, detail: det });
      }
      return { gates: out, side: d, swept: sweep.lvl, pct: 20, passed: 1, depth: depP, stage: 'sweep ✓ — waiting for displacement', wait: out.filter(g => !g.pass).map(g => g.detail), atr: a, sweepT: sweep.t };
    }
    out.push({ id: 'displace', name: 'Displacement + FVG', pass: true, detail: `strong candle ${fmt(sym, B[disp.j].o)}→${fmt(sym, B[disp.j].c)} left FVG ${fmt(sym, disp.fvg[0])}–${fmt(sym, disp.fvg[1])}` });

    /* ③ ORDER BLOCK ∩ FVG — the last opposite candle between sweep and displacement, overlapping the gap */
    let obI = -1;
    for (let x = disp.j - 1; x >= sweep.x; x--) if (d > 0 ? B[x].c < B[x].o : B[x].c > B[x].o) { obI = x; break; }
    if (obI < 0) {
      out.push({ id: 'ob', name: 'Order block ∩ FVG', pass: false, detail: 'no opposite candle between the sweep and the displacement to act as the block' });
      for (const g of GATES.slice(3)) out.push({ id: g.id, name: g.name, pass: false, detail: 'waits for the order block' });
      return { gates: out, side: d, swept: sweep.lvl, pct: 40, passed: 2, depth: depP, stage: 'sweep ✓ · displacement ✓ — waiting for the block', wait: out.filter(g => !g.pass).map(g => g.detail), atr: a, sweepT: sweep.t };
    }
    const lo = Math.max(B[obI].l, disp.fvg[0]), hi = Math.min(B[obI].h, disp.fvg[1]);
    if (!(hi > lo)) {
      out.push({ id: 'ob', name: 'Order block ∩ FVG', pass: false, detail: `the block ${fmt(sym, B[obI].l)}–${fmt(sym, B[obI].h)} does not overlap the gap` });
      for (const g of GATES.slice(3)) out.push({ id: g.id, name: g.name, pass: false, detail: 'waits for a real overlap' });
      return { gates: out, side: d, swept: sweep.lvl, pct: 45, passed: 2, depth: depP, stage: 'sweep ✓ · displacement ✓ — block does not overlap', wait: out.filter(g => !g.pass).map(g => g.detail), atr: a, sweepT: sweep.t };
    }
    const entry = (lo + hi) / 2;
    out.push({ id: 'ob', name: 'Order block ∩ FVG', pass: true, detail: `entry zone ${fmt(sym, lo)}–${fmt(sym, hi)}, mid ${fmt(sym, entry)}` });

    /* ④ DISCOUNT / PREMIUM — BUY only below the mid of the last 60 candles, SELL only above */
    let rh = -Infinity, rl = Infinity;
    for (let x = Math.max(0, i - pdN); x <= i; x++) { rh = Math.max(rh, B[x].h); rl = Math.min(rl, B[x].l); }
    const mid = (rh + rl) / 2;
    const discOK = d > 0 ? entry <= mid : entry >= mid;
    out.push({ id: 'discount', name: 'Discount / premium', pass: discOK,
      detail: discOK ? `entry ${fmt(sym, entry)} is in the ${d > 0 ? 'discount' : 'premium'} (mid ${fmt(sym, mid)})`
                     : `entry ${fmt(sym, entry)} sits the wrong side of mid ${fmt(sym, mid)} — needs to come back` });

    /* ⑤ REAL OPPOSITE LIQUIDITY — a swing the other way at ≥ 2R */
    let ext = d > 0 ? Infinity : -Infinity;
    for (let x = sweep.x; x <= disp.i; x++) ext = d > 0 ? Math.min(ext, B[x].l) : Math.max(ext, B[x].h);
    const sl = ext - d * slBuf * a;
    const risk = Math.abs(entry - sl);
    const OP = d > 0 ? SW.H : SW.L;
    let tp = null;
    for (let q = OP.length - 1; q >= 0 && i - OP[q] <= tpLook; q--) {
      const p = d > 0 ? B[OP[q]].h : B[OP[q]].l;
      if ((p - entry) * d >= minRR * risk && (tp == null || (p - tp) * d < 0)) tp = p;
    }
    out.push({ id: 'liquidity', name: 'Real opposite liquidity', pass: !!tp,
      detail: tp != null ? `target ${fmt(sym, tp)} · ${(Math.abs(tp - entry) / risk).toFixed(2)}R` : 'no swing ≥ 2R opposite yet' });

    /* ⑥ SWEEP DEPTH ≥ 0.2 ATR — fake sweeps were the losers */
    const dep = Math.abs(sweep.lvl - ext) / a;
    out.push({ id: 'depth', name: 'Sweep depth ≥ 0.2 ATR', pass: dep >= minDepth,
      detail: `${dep.toFixed(2)} ATR past the level${dep < minDepth ? ' — too shallow, needs ≥ 0.20' : ''}` });

    /* ⑦ RISK SANITY — the structural stop must be 0.3–4 ATR away */
    const riskATR = risk / a;
    out.push({ id: 'risk', name: 'Risk sanity', pass: riskATR > 0.3 && riskATR < 4,
      detail: `${riskATR.toFixed(2)} ATR to the structural stop${riskATR <= 0.3 ? ' — too tight' : riskATR >= 4 ? ' — too wide' : ''}` });

    const passed = out.filter(g => g.pass).length;
    const all = passed === out.length;
    return {
      gates: out, side: d, swept: sweep.lvl, atr: a, sweepT: sweep.t,
      entry, sl, tp, risk, rr: tp != null ? Math.abs(tp - entry) / risk : null,
      fvg: disp.fvg, zone: [lo, hi], mid, depth: dep,
      passed, pct: Math.round(passed / out.length * 100),
      stage: out.every(g => g.pass) ? 'all 7 gates ✓' : out.filter(g => g.pass).map(g => g.name).join(' ✓ ') + ' — waiting for ' + out.filter(g => !g.pass)[0].name,
      all,
    };
  }

  /* grade ORACLE's own way: how far up its 7-gate ladder, and whether the last blocker is trivial */
  function oracleGrade(w) {
    if (w.all) return 'A+';
    if (w.passed >= 6) return 'A+';          // one gate from firing = as close as forming gets
    if (w.passed >= 4) return 'B';
    if (w.passed >= 2) return 'C';
    return 'C';
  }

  async function formingOne(sym) {
    if (!BY.has(sym)) return { ok: false, error: 'unknown market ' + sym };
    let B;
    try { B = await bars(sym); } catch (e) { return { ok: false, error: e.message }; }
    const m = BY.get(sym) || { sym };
    const w = walkGates(sym, B);
    const at = B[B.length - 1].t, px = B[B.length - 1].c;
    if (!w || w.passed === 0) return { ok: true, found: false, sym, name: m.name || sym, cls: m.cls || null, at, readAt: Date.now(),
      message: `Nothing forming on ${sym} — no confirmed 4H swing has been taken yet. ORACLE will not invent one.` };
    const g = oracleGrade(w);
    const R = w.risk;
    return {
      ok: true, found: true, sym, name: m.name || sym, cls: m.cls || null, tf: 'h4', dp: m.dp != null ? m.dp : dpOf(sym, px),
      at, readAt: Date.now(), price: px, side: w.side, dir: w.side > 0 ? 'LONG' : 'SHORT',
      pct: w.pct, grade: g, stage: w.stage,
      gates: w.gates, passed: w.passed, gatesTotal: w.gates.length,
      wait: w.gates.filter(x => !x.pass).map(x => x.name + ' — ' + x.detail),
      aPlus: g === 'A+' && w.all,
      plan: w.all ? { entry: w.entry, stop: w.sl, t1: px + w.side * (PLAN.q1 * R + cost(sym, px)), t2: w.tp, rr: w.rr } : null,
      R: R == null ? null : +R.toFixed(5), rrReal: w.rr == null ? null : +w.rr.toFixed(2),
      swept: w.swept, depth: w.depth == null ? null : +w.depth.toFixed(2),
      series: B.slice(-90).map(b => [b.t, b.o, b.h, b.l, b.c]),
      message: w.all ? `${sym}: ⭐ A+ READY — all ${w.gates.length} ORACLE gates pass. The next closed candle decides.`
                     : `${sym}: ${w.pct}% up ORACLE's ladder — ${w.passed}/${w.gates.length} gates. Waiting for: ${w.gates.filter(x => !x.pass).map(x => x.name).join(', ')}`,
    };
  }

  async function analyseOne(sym) {
    if (!BY.has(sym)) return { ok: false, error: 'unknown market ' + sym };
    let B;
    try { B = await bars(sym); } catch (e) { return { ok: false, error: e.message }; }
    const A = atrA(B), ALL = swingIdx(B, B.length - 1, P.K);
    const hits = recentHits(B, A, ALL, 60);
    if (!hits.length) {
      const last = B[B.length - 1];
      return { ok: true, found: false, sym, tf: 'h4', at: last.t, price: last.c,
        message: `No setup on ${sym} in the last 60 candles. The desk is not forcing a trade — that is the correct answer.`,
        gates: GATES.map(g => ({ ...g, pass: false, detail: 'not reached' })), record: RECORD };
    }
    /* grade every recent hit at its OWN signal bar — that is where d98 would have entered.
       if one is still tradeable (price has not run away) it is LIVE; else the newest is DECIDED. */
    let liveT = null, newest = null;
    for (let k = hits.length - 1; k >= 0; k--) {
      const tr = trace(sym, B, hits[k], true);
      tr.at = B[hits[k].i].t;
      if (!newest) newest = tr;
      if (tr.state === 'LIVE') { liveT = tr; break; }
    }
    const t = liveT || newest;
    t.ok = true; t.found = true;
    t.candle = { t: B[hits[hits.length - 1].i].t, o: B[hits[hits.length - 1].i].o, h: B[hits[hits.length - 1].i].h, l: B[hits[hits.length - 1].i].l, c: B[hits[hits.length - 1].i].c };
    t.series = B.slice(-90).map(b => [b.t, b.o, b.h, b.l, b.c]);
    return t;
  }

  async function scanAll(opts) {
    opts = opts || {};
    const list = (opts.syms && opts.syms.length ? opts.syms : markets.map(m => m.sym)).slice(0, opts.max || 40);
    const out = [], errors = [];
    for (const sym of list) {
      try {
        let B;
        try { B = await bars(sym); } catch (e) { errors.push(sym + ': ' + e.message); continue; }
        const A = atrA(B), ALL = swingIdx(B, B.length - 1, P.K);
        const hits = recentHits(B, A, ALL, 60);
        if (!hits.length) { out.push({ sym, found: false }); continue; }
        let liveT = null, newest = null;
        for (let k = hits.length - 1; k >= 0; k--) {
          const tr = trace(sym, B, hits[k], true);
          tr.at = B[hits[k].i].t;
          if (!newest) newest = tr;
          if (tr.state === 'LIVE') { liveT = tr; break; }
        }
        const t = liveT || newest; t.found = true; delete t.series; out.push(t);
      } catch (e) { errors.push(sym + ': ' + e.message); }
    }
    const live = out.filter(x => x.found && x.state === 'LIVE').sort((a, b) => (b.quality - a.quality) || (b.rr - a.rr));
    const decided = out.filter(x => x.found && x.state === 'DECIDED');
    return {
      at: Date.now(), scanned: out.length, errors: errors.slice(0, 10),
      sets: live.slice(0, 12),
      decided: decided.slice(0, 8).map(x => ({ sym: x.sym, dir: x.dir, at: x.at, drift: x.drift, why: x.why })),
      none: out.filter(x => !x.found).map(x => x.sym), record: RECORD,
      summary: live.length
        ? `${live.length} live setup(s) · ${decided.length} already decided · ${out.length} markets scanned. Best: ${live[0].dir} ${live[0].sym} (${live[0].rr.toFixed(2)}R).`
        : decided.length
          ? `No live setup. ${decided.length} setup(s) already fired and decided — no chase entries.`
          : `No setup in ${out.length} markets. Standing aside is the correct action.`,
    };
  }

  async function formingAll(opts) {
    const o = opts || {}, max = Math.min(80, +o.max || 50);
    const list = [], errors = [];
    const want = markets.slice(0, max);
    let done = 0;
    const worker = async () => {
      while (want.length) {
        const m = want.shift();
        try {
          const r = await formingOne(m.sym);
          if (r.ok && r.found) list.push(r);
        } catch (e) { errors.push(m.sym + ': ' + e.message); }
        done++;
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    const G = { 'A+': 3, 'B': 2, 'C': 1 };
    list.sort((a, b) => (G[b.grade] - G[a.grade]) || (b.pct - a.pct) || (b.passed - a.passed));
    const ready = list.filter(x => x.plan).length;
    const building = list.length;
    const best = list[0];
    return {
      ok: true, at: Date.now(), scanned: markets.slice(0, max).length, building, ready, list, errors,
      summary: building
        ? `${building} set-up(s) climbing ORACLE's ladder across ${markets.slice(0, max).length} markets.` + (ready ? ` ${ready} at A+ READY.` : ` Deepest: ${best.sym} ${best.dir}, ${best.passed}/${best.gatesTotal} gates — nothing past gate 2 yet.`)
        : `Nothing forming across ${markets.slice(0, max).length} markets — no 4H swing has been taken anywhere yet.`,
      engine: 'oracle-gates',
    };
  }

  function payload() {
    return { at: Date.now(), tf: 'H4', plan: PLAN, gates: GATES, record: RECORD, forming: true, formingEngine: 'oracle-gates', formingGrades: ['A+', 'B', 'C'],
      markets: markets.map(m => ({ sym: m.sym, name: m.name || m.sym, cls: m.cls || null })).slice(0, 90),
      honesty: { edgePerTrade: 0.0124, costShare: 0.5,
        note: 'Measured on the desk\'s own 549-trade record. Half the gross edge is paid in spread.',
        cannot: 'No filter tested improved this edge beyond noise. The analyst reports the setup; it does not claim to beat the desk.' } };
  }

  log('🔮 ORACLE ready · ' + markets.length + ' markets · on-demand only');
  return { analyseOne, scanAll, formingOne, formingAll, payload, clearCache: () => cache.clear() };
}

module.exports = { create, PLAN, GATES, RECORD };
