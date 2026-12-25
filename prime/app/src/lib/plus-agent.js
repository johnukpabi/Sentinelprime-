// SENTINEL FX PRIME v1.9.8 — 💎 PRIME PLUS (own tab). Owner Nov 13 2026: "Test take profits" → "Which one is better do it and it should have it own tab".
// Same Prime signal engine (TREND + REVERSION routes, same agents and gates) with the two changes that tested best on 2 years of OANDA data
// (research/TP_TEST.md, MONTHLY_TEST.md):
//   ① TREND signals also need the MONTHLY trend to agree (monthly closes vs EMA6 + its 2-month slope — same style as Prime's weekly rule)
//   ② TP = 0.25 × stop and the whole trade closes there. SL locked (never moves). Time stop 24h trend / 120h reversion.
// Own book (like the back-test): 1 open per market, max 8 open, a market rests for the day after a loss, max 5 per market per day.
// Back-test (Mar 2025 → Nov 2026, 28 FX + XAU + XAG, spread + commission): 899 signals, 83.3% win, +30.0R, worst run −10.9R (year 1 +20.8R, year 2 +9.1R).
// Main Prime signals are NOT changed. Never auto-trades. Alerts: owner only unless the owner picks "Everyone" (settings.plusPublic).
module.exports = function makePlus({ S, load, save, getSettings, usdPt, emit, log }) {
  const H = 3600e3, M5 = 300e3, D1 = 864e5, K = 0.25, MAXOPEN = 8, MAXDAY = 5;
  const BT = { n: 784, win: 82.9, R: 28.9, dd: 9.0, y1: 20.8, y2: 8.1, from: '2025-03-10', to: '2026-11-12', markets: 30, noJpyRev: true, base: { n: 1255, win: 93.7, R: -14.3 } };   // v1.9.76 re-test without JPY reversion (with it: 1,616 · 81.8% · +17.4R · drop 18.1R)
  const cfg = () => getSettings() || {};
  const say = m => { try { log(m); } catch {} };
  const ST = { list: [], why: {} };
  try { const d = load('plus-sig.json', null); if (d && Array.isArray(d.list)) ST.list = d.list; } catch {}
  /* v1.9.52x owner deleted: AUDJPY Friday 13 Nov 21:00 WAT signal (owner's choice, told the record changes) */
  { const DEL = new Set(['plAUDJPYmwfei680']), n0 = ST.list.length; ST.list = ST.list.filter(x => !DEL.has(x.id)); if (ST.list.length !== n0) { try { save('plus-sig.json', { v: 1, list: ST.list }); } catch (e) { } try { log && log('💎 Plus: owner-deleted AUDJPY Friday signal removed'); } catch (e) { } } }
  let saveT = null; const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => { ST.list = ST.list.slice(-400); save('plus-sig.json', { v: 1, list: ST.list }); }, 400); };
  const dayW = t => new Date(t + H).toISOString().slice(0, 10);   // WAT day
  const ar = v => v === 1 ? '▲' : v === -1 ? '▼' : '–';
  const nm = d => d === 1 ? 'BUY' : 'SELL';
  function ema(v, n) { const k = 2 / (n + 1), o = new Array(v.length).fill(NaN); let e = null; for (let i = 0; i < v.length; i++) { e = e == null ? v[i] : v[i] * k + e * (1 - k); if (i >= n - 1) o[i] = e; } return o; }
  function monthly(d1, T, n = 6) {
    if (!Array.isArray(d1) || !d1.length) return 0;
    const D = d1.filter((x, i) => (i + 1 < d1.length ? d1[i + 1].t : x.t + D1) <= T), M = []; let key = null;
    for (const x of D) { const u = new Date(x.t + 6 * H), k = u.getUTCFullYear() * 12 + u.getUTCMonth(); if (k !== key) { M.push(x.c); key = k; } else M[M.length - 1] = x.c; }
    const e = ema(M, n), m = M.length - 1; if (m < n + 2) return 0;
    return M[m] > e[m] && e[m] > e[m - 2] ? 1 : M[m] < e[m] && e[m] < e[m - 2] ? -1 : 0;
  }
  function lotsFor(a, entry, dist) {
    const riskUSD = (cfg().account || 5000) * (cfg().riskPct || 0.25) / 100, u = usdPt(a, entry), pts = dist / a.pt;
    return { lots: u > 0 && pts > 0 ? Math.max(0.01, Math.floor(riskUSD / (pts * u) * 100) / 100) : null, riskUSD: Math.round(riskUSD * 100) / 100 };
  }
  // checklist for a Prime route r (same agents as fvgGate) + the Monthly agent for TREND
  function checks(r, hist) {
    const ag = (r.council && r.council.agents) || {}, risk = !!(ag.risk && ag.risk.pass), news = !!(ag.news && ag.news.pass), d = r.d;
    const sp = isFinite(r.cost) ? (100 * r.cost).toFixed(1) + '%' : '—';
    if (r.fam === 'REVERSION') return { m: null, ck: [['Reversion · 1H stretch ≥ 3 ATR from EMA50', 1], [`④ Risk Guardian · spread ${sp} of stop (max 3%)`, risk ? 1 : 0], ['④ News Shield', news ? 1 : 0]] };
    const m = monthly(hist && hist.d1, r.t), h = r.htf || {}, mg = r.metals || {};
    return { m, ck: [[`① Monthly ${ar(m)} (new)`, m === d ? 1 : 0], [`① Weekly ${ar(h.w)} Daily ${ar(h.d)}`, h.dir === d ? 1 : 0], ['② SMC 1H', mg.smc1 ? 1 : 0], ['② SMC 4H', mg.smc4 ? 1 : 0],
      ['③ Session 08:00–17:00 WAT', mg.kz ? 1 : 0], [`④ Risk Guardian · spread ${sp} of stop (max 3%)`, risk ? 1 : 0], ['④ News Shield', news ? 1 : 0]] };
  }
  /* v1.9.63 SAME-CURRENCY CAP (owner OK Nov 18): max 1 traded Plus trade per currency per direction. 2-year test: worst drop 17.0R -> 11.0R, total +9.1R -> +10.0R.
     Extra signals are still shown (tag), but NOT copied to cTrader, NOT sent to Super/PX II and NOT counted in the record. */
  const legs = (sym, d) => /^[A-Z]{6}$/.test(sym) && !/XAU|XAG|BTC|ETH|OIL/.test(sym) ? [[sym.slice(0, 3), d], [sym.slice(3), -d]] : /^X(AU|AG)USD$/.test(sym) ? [['USD', -d], [sym.slice(0, 3), d]] : [[sym, d]];
  function capOf(sym, d) { const open = ST.list.filter(x => x.status === 'OPEN' && !x.cap);
    for (const [c, dir] of legs(sym, d)) { const o = open.find(x => legs(x.sym, x.d).some(([c2, d2]) => c2 === c && d2 === dir)); if (o) return { cur: c, dir, by: o.sym, side: nm(o.d), id: o.id }; } return null; }
  /* v1.9.63 OWNER TEST LANE (records only): is price within 1 std of today's session VWAP (tick volume, day starts 22:00 UTC)? 2-year test on Plus: +1.2R / +6.5R, small sample. */
  function vwapOf(sym, now = Date.now()) { try { const m5 = S[sym] && S[sym].m5; if (!m5 || !m5.length) return null; const day = Math.floor((now + 2 * H) / D1);
    let pv = 0, v = 0, p2 = 0, last = null; for (const b of m5) { if (b.t + M5 > now || Math.floor((b.t + 2 * H) / D1) !== day) continue; const tp = (b.h + b.l + b.c) / 3, vo = Math.max(+b.v || 0, 1); pv += tp * vo; v += vo; p2 += tp * tp * vo; last = b; }
    if (!last || v < 3) return null; const vw = pv / v, sd = Math.sqrt(Math.max(p2 / v - vw * vw, 0)); if (!(sd > 0)) return null; const z = (last.c - vw) / sd; return { z: +z.toFixed(2), in: Math.abs(z) <= 1 }; } catch (e) { return null; } }
  /** Called by the server for every Prime route candidate (before the main gate), once per closed bar. */
  function onRoute(a, st, r, hist) {
    if (!r || !a || !(r.d === 1 || r.d === -1) || !isFinite(r.entry) || !isFinite(r.sl)) return null;
    const T = r.t, d = r.d, fam = r.fam || 'TREND', id = 'pl' + a.sym + T.toString(36);
    if (ST.list.some(x => x.id === id)) return null;
    const why = w => { ST.why[a.sym] = { t: T, w: `${nm(d)} ${fam} — ${w}` }; return null; };
    if (fam === 'REVERSION' && /JPY/.test(a.sym)) return why('Reversion on JPY crosses is OFF in Plus (v1.9.76: lost −11.5R over 832 test trades; −11.1R in the last 6 months)');
    const c = checks(r, hist), miss = c.ck.filter(x => !x[1]);
    if (miss.length) return why(miss.map(x => x[0]).join(' · '));
    const mine = ST.list.filter(x => x.sym === a.sym), day = dayW(T);
    if (mine.some(x => x.status === 'OPEN')) return why('one Plus trade already open on this market');
    if (ST.list.filter(x => x.status === 'OPEN' && !x.cap).length >= MAXOPEN) return why('8 Plus trades already open (max)');
    if (mine.some(x => x.status === 'SL' && x.closed && dayW(x.closed) === day)) return why('market rests for the day after a loss');
    if (mine.filter(x => dayW(x.t) === day).length >= MAXDAY) return why('5 Plus signals on this market today (max)');
    const entry = r.entry, sl = r.sl, dist = Math.abs(entry - sl); if (!(dist > 0)) return why('no stop distance');
    const tp = entry + d * K * dist, lt = lotsFor(a, entry, dist), rd = v => +(+v).toFixed(a.dp);
    const g = { id, sym: a.sym, fam, d, side: nm(d), t: T, entry: rd(entry), sl: rd(sl), tp: rd(tp), k: K, dist, costR: isFinite(r.cost) ? +r.cost.toFixed(4) : 0,
      ts: T + (fam === 'REVERSION' ? 120 : 24) * H, lots: lt.lots, riskUSD: lt.riskUSD, dp: a.dp, status: 'OPEN', grade: r.grade, q: r.q, pq: r.pq ? r.pq.q : null, band: r.pq ? r.pq.band : null, pqo: r.pq ? { q: r.pq.q, band: r.pq.band, parts: r.pq.parts } : null,
      monthly: c.m, ck: c.ck, kind: r.fvg ? r.fvg.kind : null, cap: capOf(a.sym, d), vw: vwapOf(a.sym) };
    ST.list.push(g); persist(); ST.why[a.sym] = { t: T, w: g.cap ? `signal shown, NOT traded — ${g.cap.cur} ${g.cap.dir > 0 ? 'BUY' : 'SELL'} already open (${g.cap.by})` : 'signal' };
    say(`PLUS ${g.side} ${a.sym} ${fam} @ ${g.entry} · SL ${g.sl} · TP ${g.tp} (0.25x)${g.cap ? ' · CAP not traded (' + g.cap.cur + ' via ' + g.cap.by + ')' : ''}`);
    try { emit('signal', g, a); } catch {}
    return g;
  }
  function track(now) {
    let ch = false;
    for (const g of ST.list) {
      if (g.status !== 'OPEN') continue; const st = S[g.sym], m5 = st && st.m5; if (!m5 || !m5.length) continue;
      const close = (status, res, px, t) => { g.status = status; g.exitPx = px; g.closed = t; g.r = +(res - (g.costR || 0)).toFixed(2); g.usd = g.riskUSD != null ? Math.round(g.r * g.riskUSD * 100) / 100 : null; ch = true;
        say(`PLUS ${g.sym} ${g.side} ${status} ${g.r >= 0 ? '+' : ''}${g.r}R`); try { emit('closed', g, st.a || { dp: g.dp, sym: g.sym }); } catch {} };
      for (const b of m5) {
        if (b.t < g.t || b.t + M5 > now || (g.lastB && b.t <= g.lastB)) continue; g.lastB = b.t; ch = true;
        const hitSL = g.d === 1 ? b.l <= g.sl : b.h >= g.sl, hitTP = g.d === 1 ? b.h >= g.tp : b.l <= g.tp;
        if (hitSL) { close('SL', -1, g.sl, b.t + M5); break; }            // same bar SL + TP counts as SL (like the back-test)
        if (hitTP) { close('TP', g.k, g.tp, b.t + M5); break; }
        if (b.t + M5 >= g.ts) { close('TIME', g.d * (b.c - g.entry) / g.dist, b.c, b.t + M5); break; }
      }
    }
    if (ch) persist();
  }
  function tick(now = Date.now()) { try { track(now); } catch (e) { say('PLUS track ' + e.message); } }
  function payload(rows) {
    const done = ST.list.filter(g => g.status !== 'OPEN' && !g.cap), w = done.filter(g => g.r > 0).length, today = dayW(Date.now());
    return { k: K, monthly: 'EMA6', public: !!cfg().plusPublic, bt: BT, since: ST.list.length ? ST.list[0].t : null,
      open: ST.list.filter(g => g.status === 'OPEN').reverse(), recent: done.slice(-40).reverse(),
      stats: { n: ST.list.filter(g => !g.cap).length, done: done.length, wins: w, winRate: done.length ? Math.round(w / done.length * 100) : null, netR: +done.reduce((t, g) => t + (g.r || 0), 0).toFixed(2),
        usd: Math.round(done.reduce((t, g) => t + (g.usd || 0), 0) * 100) / 100, today: ST.list.filter(g => dayW(g.t) === today && !g.cap).length },
      capped: (() => { const c = ST.list.filter(g => g.cap), cd = c.filter(g => g.status !== 'OPEN'); return { n: c.length, open: c.length - cd.length, done: cd.length, wins: cd.filter(g => g.r > 0).length, netR: +cd.reduce((t, g) => t + (g.r || 0), 0).toFixed(2) }; })(),
      shadow: (() => { const q = done.filter(g => g.vw), rc = L => ({ n: L.length, wins: L.filter(g => g.r > 0).length, netR: +L.reduce((t, g) => t + (g.r || 0), 0).toFixed(2) }), f = ST.list.find(g => g.vw);
        return { vwap: { since: f ? f.t : null, near: rc(q.filter(g => g.vw.in)), far: rc(q.filter(g => !g.vw.in)), open: ST.list.filter(g => g.status === 'OPEN' && !g.cap && g.vw).map(g => ({ sym: g.sym, side: g.side, in: g.vw.in, z: g.vw.z })) } }; })(),
      why: ST.why, forming: rows ? forming(rows) : [] };
  }
  // v1.9.9b FORMING: Prime's provisional setups re-priced with Plus rules (TP 0.25 × stop, Monthly check on trend). Display only — NOT signals, no alerts.
  const MW = { w1d1: 'Weekly + Daily trend', t4h: '4H trend', t1h: '1H trend', smc1h: 'SMC 1H break', smc4h: 'SMC 4H break', session: 'session 08:00–17:00', zone: 'FVG zone',
    retest: 'price to retest the zone', spread: 'spread ≤ 3% of stop', news: 'news window to clear', stretch: '1H stretch ≥ 3 ATR at a 1H close', close1h: '1H candle to close', risk: 'Risk Guardian' };
  let fCache = null, fAt = 0;
  function forming(rows, now = Date.now()) {
    if (fCache && now - fAt < 10e3) return fCache;
    const out = [];
    for (const m of rows || []) {
      const st = S[m.sym]; if (!st || !m.live) continue;
      const fromF = !!(m.f && m.f.plan), pl = fromF ? m.f.plan : (m.rv && m.rv.plan), pqs = fromF ? m.f.pq : m.rv && m.rv.pq; if (!pl || !(pl.d === 1 || pl.d === -1) || !isFinite(pl.entry) || !isFinite(pl.sl)) continue;
      if (ST.list.some(x => x.sym === m.sym && x.status === 'OPEN')) continue;
      const fam = pl.fam === 'REVERSION' ? 'REVERSION' : 'TREND', d = pl.d, dist = Math.abs(pl.entry - pl.sl); if (!(dist > 0)) continue;
      if (fam === 'REVERSION' && /JPY/.test(m.sym || '')) continue;   // v1.9.76 JPY reversion off in Plus
      const mo = fam === 'TREND' ? monthly(st.d1, now) : null, a = st.a || { sym: m.sym, dp: m.dp, pt: m.pt };
      const miss = [...new Set((pl.missing || []).map(k => String(k).trim()).filter(Boolean))].map(k => MW[k] || k);
      if (fam === 'TREND' && mo !== d) miss.unshift(`Monthly trend (now ${ar(mo)})`);
      const lt = lotsFor(a, pl.entry, dist), dp = m.dp, rd = v => +(+v).toFixed(dp);
      out.push({ sym: m.sym, formedAt: Number.isFinite(+pl.formedAt) ? +pl.formedAt : null, fam, d, side: nm(d), entry: rd(pl.entry), sl: rd(pl.sl), tp: rd(pl.entry + d * K * dist), lots: lt.lots, riskUSD: lt.riskUSD, dp,
        pct: Math.max(0, Math.min(99, Math.round(pl.progress || (m.f && m.f.pct) || 0))), stage: pl.stage || 'forming', monthly: mo, monthOk: fam === 'REVERSION' || mo === d,
        miss, price: m.price, pqo: pqs && pqs.q != null ? { q: pqs.q, band: pqs.band, parts: pqs.parts } : null, kind: /iFVG/.test(pl.label || '') ? 'iFVG' : fam === 'TREND' ? 'FVG' : 'Reversion' });
    }
    out.sort((x, y) => (y.monthOk - x.monthOk) || (y.pct - x.pct) || (((y.pqo && y.pqo.q) || 0) - ((x.pqo && x.pqo.q) || 0)));
    fCache = out.slice(0, 14); fAt = now; return fCache;
  }
  let started = false;
  function start() { if (started) return; started = true; const go = () => { tick(); setTimeout(go, 60e3); }; setTimeout(go, 30e3); }
  return { start, tick, onRoute, payload, forming, monthly, checks, _st: ST, K };
};
