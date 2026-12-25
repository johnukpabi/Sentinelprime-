// SENTINEL FX PRIME v1.9.3 — CRT AGENT (Candle Range Theory) · signals + forming alerts · TEST MODE.
// Owner (Nov 2026): "I want CRT to signal signal and also forming to". Rules = the owner's CRT model, exactly as back-tested (crtbt/bt.js "plain"):
//   HTF 1H → LTF 5m and HTF 4H → LTF 15m. Candle 1 = range (CRH/CRL, ≥ 0.8 ATR). Candle 2 wicks beyond CRL/CRH (≥ 0.05 ATR) and CLOSES BACK INSIDE
//   → FORMING alert (provisional plan, TP1 only). Then on the LTF: turtle soup / MSS = an LTF candle closes beyond the last LTF swing (pivot 2-2)
//   within 2 HTF candles, key level not broken → SIGNAL at that close. SL beyond the sweep (+0.1 ATR). TP1 = 50% of the range (close half, SL → entry),
//   TP2 = the opposite CRT extreme. Max 5 per market per day. Red-news window and daily rollover block. Same-candle TP & SL counts as SL.
// v1.9.4 (owner: "It has to be everything like prime"): PRIME's full TREND gate on top — HTF (Weekly + Daily agree) · SMC 1H · SMC 4H ·
//   Session 08:00–17:00 WAT (London open → NY lunch) · Risk Guardian (spread ≤ 3% of the stop) · News Shield. Forming alerts only with HTF agreeing + Prime quality ≥ 60.
//   Back-test with the full gate (Nov 2025–Nov 2026, 9 markets): 1H→5m 7 signals −0.4R, 4H→15m 1 signal +0.2R (crtbt/bt3.js).
// v1.9.5 (owner: "It has to have a forming"): EARLY forming stage while candle 2 is still OPEN — price has swept CRL/CRH and is back inside right now
//   (same size rules, HTF agreeing + Prime quality ≥ 60). Shown live with % of the candle done; alert once per candle. Confirms when the candle CLOSES inside.
// v1.9.7 (owner: "Should add everything on prime strict advanced" → A): every card carries the FULL Prime checklist (✓ / ✗ per agent), the Prime Quality
//   breakdown, the CRT steps and the 3 Advanced reviewers (advisory only, from st.shadow). Display only — no rule changed.
// The 1-year back-test without the gate LOST money (1H→5m −173.7R, 4H→15m −51.6R), so: TEST label, never auto-traded, never counted in Prime's results.
const PR = require('./prime-route'), MA = require('./metals-agents');
module.exports = function makeCrt({ BY, S, F, E, load, save, getNews, getSettings, usdPt, emit, log }) {
  const cfg = () => getSettings() || {};
  const SYMS = ['XAUUSD', 'XAGUSD', 'EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD'];
  const H = 3600e3, M5 = 300e3, M15 = 900e3;
  const TFS = { h1: { ms: H, lms: M5, label: '1H→5m', ltf: '5m', win: 2, hold: 12 }, h4: { ms: 4 * H, lms: M15, label: '4H→15m', ltf: '15m', win: 2, hold: 6 } };
  const RULE = { minRng: 0.8, minSweep: 0.05, buf: 0.1, minRR: 0.3, maxCost: 0.03, formQ: 60, maxDay: 5, freshMs: 20 * 60e3, tfs: ['1H→5m', '4H→15m'], markets: SYMS,
    gate: ['HTF: Weekly + Daily agree', 'SMC 1H structure', 'SMC 4H structure', 'Session 08:00–17:00 WAT', 'Risk Guardian: spread ≤ 3% of stop', 'News Shield'] };
  const say = m => { try { log(m); } catch {} };
  const ST = { list: [], setups: [], why: {}, live: [], sent: [] };
  try { const d = load('crt-sig.json', null); if (d) { ST.list = Array.isArray(d.list) ? d.list : []; ST.setups = Array.isArray(d.setups) ? d.setups : []; ST.sent = Array.isArray(d.sent) ? d.sent : []; } } catch {}
  let saveT = null; const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => { ST.list = ST.list.slice(-300); ST.setups = ST.setups.slice(-80); ST.sent = ST.sent.slice(-120); save('crt-sig.json', { v: 1, list: ST.list, setups: ST.setups, sent: ST.sent }); }, 400); };
  const dayW = t => new Date(t + 3600e3).toISOString().slice(0, 10);   // WAT day
  const rd = (v, a) => +(+v).toFixed(a.dp);
  const atr = (b, n = 14) => { if (!b || b.length < n + 1) return null; let s = 0; for (let i = b.length - n; i < b.length; i++) s += Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c)); return s / n; };
  function lotsFor(a, entry, dist) {
    const riskUSD = (cfg().account || 5000) * (cfg().riskPct || 0.25) / 100, u = usdPt(a, entry), pts = dist / a.pt;
    return { lots: u > 0 && pts > 0 ? Math.max(0.01, Math.floor(riskUSD / (pts * u) * 100) / 100) : null, riskUSD: Math.round(riskUSD * 100) / 100 };
  }
  // completed HTF candles: 1H rebuilt from 5m (fresh), 4H = OANDA H4 fetched after the candle closed
  function htf(st, tf, now) {
    const m5 = st.m5; if (!m5 || m5.length < 100) return null;
    if (tf === 'h1') {
      let ag = F.aggregate(m5, H); if (ag.length && m5[0].t % H !== 0) ag = ag.slice(1); if (!ag.length) return null;
      const base = st.h1 && ag.length ? st.h1.filter(b => b.t < ag[0].t).concat(ag) : ag;
      const have = new Set(m5.map(b => b.t));
      return base.filter(b => b.t + H <= now && (b.t < ag[0].t || have.has(b.t + H - M5)));
    }
    if (!st.h4 || st.h4.length < 20) return null;
    return st.h4.filter(b => b.t + 4 * H <= now && b.t + 4 * H <= (st.htfAt || 0));
  }
  function ltf(st, tf, now) {
    const m5 = (st.m5 || []).filter(b => b.t + M5 <= now); if (tf === 'h1') return m5;
    const have = new Set(m5.map(b => b.t)); return F.aggregate(m5, M15).filter(b => b.t + M15 <= now && have.has(b.t + 2 * M5));
  }
  const nm = d => d === 1 ? 'BUY' : 'SELL';
  const newsOf = (a, now) => { try { const n = getNews && getNews(); return n && E ? E.newsContext(a, n, now) : { block: null }; } catch { return { block: null }; } };
  function lastIdx(arr, len, T) { let k = -1; for (let i = (arr || []).length - 1; i >= 0; i--) if (arr[i].t + len <= T) { k = i; break; } return k; }
  // PRIME gate (same agents as Prime's TREND signals). Returns the list of agents that did NOT pass.
  function primeGate(a, st, d, T, cost) {
    const why = [], htf = PR.htfTrend(st.d1, T);
    if (htf.dir !== d) why.push(`HTF agent: Weekly + Daily do not both point ${nm(d)}`);
    const h1 = htf1(st, T), k1 = lastIdx(h1, H, T), s1 = k1 >= 0 ? MA.structure(h1, k1).dir : 0; if (s1 !== d) why.push('SMC 1H: structure not broken ' + (d === 1 ? 'up' : 'down'));
    const h4 = st.h4 || [], k4 = lastIdx(h4, 4 * H, T), s4 = k4 >= 0 ? MA.structure(h4, k4).dir : 0; if (s4 !== d) why.push('SMC 4H: structure not broken ' + (d === 1 ? 'up' : 'down'));
    if (!MA.session(T - 1)) why.push('Session: outside 08:00–17:00 WAT (London open → New York lunch)');
    if (!(cost <= RULE.maxCost)) why.push(`Risk Guardian: spread ${(100 * cost).toFixed(1)}% of the stop (max 3%)`);
    const nw = newsOf(a, T); if (nw && nw.block) why.push('News Shield: high-impact news window');
    const pq = PR.primeQuality({ fam: 'TREND', d, htf, d4: PR.h4Trend(st.h4, T), ageH: 0, cost, news: nw });
    const ar = v => v === 1 ? '▲' : v === -1 ? '▼' : '–', dn = d === 1 ? 'up' : 'down', ses = !!MA.session(T - 1), cOk = cost <= RULE.maxCost, nOk = !(nw && nw.block);
    const ck = [[`① HTF agent · Weekly ${ar(htf.w)} Daily ${ar(htf.d)}`, htf.dir === d ? 1 : 0],
      [`② SMC 1H · structure ${s1 === d ? 'broken' : 'not broken'} ${dn}`, s1 === d ? 1 : 0],
      [`② SMC 4H · structure ${s4 === d ? 'broken' : 'not broken'} ${dn}`, s4 === d ? 1 : 0],
      [`③ Session · ${ses ? 'inside' : 'outside'} 08:00–17:00 WAT`, ses ? 1 : 0],
      [`④ Risk Guardian · spread ${isFinite(cost) ? (100 * cost).toFixed(1) : '—'}% of stop (max 3%)`, cOk ? 1 : 0],
      [`④ News Shield · ${nOk ? 'no high-impact news' : 'high-impact news window'}`, nOk ? 1 : 0]];
    return { why, pq, htf, s1, s4, ck, pqo: { q: pq.q, band: pq.band, parts: pq.parts } };
  }
  function htf1(st, now) { const m5 = st.m5 || []; let ag = F.aggregate(m5, H); if (ag.length && m5.length && m5[0].t % H !== 0) ag = ag.slice(1); return (st.h1 && ag.length ? st.h1.filter(b => b.t < ag[0].t).concat(ag) : ag).filter(b => b.t + H <= now); }
  const blocked = (a, now) => {
    const u = new Date(now), mm = u.getUTCHours() * 60 + u.getUTCMinutes(); if (mm >= 20 * 60 + 45 && mm <= 22 * 60 + 15) return 'daily rollover (wide spreads)';
    try { const n = getNews && getNews(), nw = n && E ? E.newsContext(a, n, now) : null; if (nw && nw.block) return 'red news window'; } catch {}
    return null;
  };
  // 3 Advanced reviewers (advisory only — Prime's agent-shadow.js output for this market; they never block)
  function adv(st, d) {
    const sh = st && st.shadow; if (!sh) return [['🧪 Data integrity · waiting', null], ['🧪 Market regime · waiting', null], ['🧪 Execution cost · waiting', null]];
    const da = sh.data || {}, rg = sh.regime || {}, ex = sh.execution || {}, lab = String(rg.label || '—');
    return [[`🧪 Data integrity · ${da.state || '—'}`, da.state === 'PASS' ? 1 : da.state === 'WARN' ? 0 : null],
      [`🧪 Market regime · ${lab}`, lab === 'TREND ' + nm(d) ? 1 : /^TREND/.test(lab) ? 0 : null],
      [`🧪 Execution cost · ${ex.state === 'WITHIN MODEL LIMIT' ? 'within limit' : ex.state === 'ABOVE MODEL LIMIT' ? 'above limit' : 'waiting'}`, ex.state === 'WITHIN MODEL LIMIT' ? 1 : ex.state === 'ABOVE MODEL LIMIT' ? 0 : null]];
  }
  const steps = (d, tf, closed, mss) => [['Range candle ≥ 0.8 ATR', 1], [`Sweep of the ${d === 1 ? 'low' : 'high'} ≥ 0.05 ATR`, 1], ['Candle closes back inside', closed ? 1 : null], [`${TFS[tf].ltf} MSS (turtle soup)`, mss ? 1 : null]];
  const full = (s, pg, st, closed, mss) => { s.ck = pg.ck; s.pqo = pg.pqo; s.pq = pg.pq.q; s.band = pg.pq.band; s.wait = pg.why.filter(w => !/^HTF/.test(w)); s.adv = adv(st, s.d); s.crtk = steps(s.d, s.tf, closed, mss); return s; };
  function arm(a, st, tf, now) {
    const T = TFS[tf], B = htf(st, tf, now); if (!B || B.length < 20) return;
    const k = B.length - 1, c1 = B[k - 1], c2 = B[k], close = c2.t + T.ms, id = 'crt' + tf + a.sym + c2.t.toString(36);
    if (now - close > T.win * T.ms || ST.setups.some(x => x.id === id)) return;
    const A = atr(B.slice(0, k)); if (!A) return;
    const why = w => { ST.why[a.sym + tf] = { t: close, w }; };
    if (c1.h - c1.l < RULE.minRng * A) return why('range too small (< 0.8 ATR)');
    let d = 0; if (c2.l < c1.l && c2.c > c1.l && c2.c < c1.h && c2.h <= c1.h) d = 1; else if (c2.h > c1.h && c2.c < c1.h && c2.c > c1.l && c2.l >= c1.l) d = -1;
    if (!d) return why('no sweep + close back inside');
    const key = d === 1 ? c2.l : c2.h, sweep = d === 1 ? c1.l - key : key - c1.h; if (sweep < RULE.minSweep * A) return why('sweep too shallow');
    const sl = key - d * RULE.buf * A, edge = d === 1 ? c1.l : c1.h, mid = (c1.h + c1.l) / 2, lt = lotsFor(a, edge, Math.abs(edge - sl));
    const cost = (a.sprPx || 0) / Math.abs(edge - sl), pg = primeGate(a, st, d, now, cost), htfOk = pg.htf.dir === d;
    const s = { id, sym: a.sym, tf, tfl: T.label, d, side: d === 1 ? 'BUY' : 'SELL', c1t: c1.t, c2t: c2.t, T: close, end: close + T.win * T.ms, t: now,
      crh: rd(c1.h, a), crl: rd(c1.l, a), key: rd(key, a), sl: rd(sl, a), edge: rd(edge, a), tp1: rd(mid, a), atr: A, lots: lt.lots, riskUSD: lt.riskUSD, dp: a.dp,
      pq: pg.pq.q, band: pg.pq.band, wait: pg.why.filter(w => !/^HTF/.test(w)), state: 'FORMING', note: blocked(a, now) };
    if (!htfOk || pg.pq.q < RULE.formQ) { s.state = 'FILTERED'; s.why = !htfOk ? pg.why[0] : `Prime quality ${pg.pq.q}/100 (needs 60)`; ST.setups.push(s); why(`${s.side} sweep — ${s.why}`); persist(); return; }
    full(s, pg, st, true, false); ST.setups.push(s); why('forming'); persist(); say(`CRT FORMING ${a.sym} ${T.label} ${s.side} · Q${s.pq} · CRH ${s.crh} CRL ${s.crl} · key ${s.key}`);
    emit('forming', s, a);
  }
  // EARLY FORMING: candle 2 still open, already swept candle 1's low/high and trading back inside
  function early(a, st, tf, now) {
    const T = TFS[tf], B = htf(st, tf, now); if (!B || B.length < 20) return null;
    const k = B.length - 1, c1 = B[k], start = c1.t + T.ms; if (now >= start + T.ms || now < start) return null;
    const bars = (st.m5 || []).filter(b => b.t >= start && b.t < start + T.ms), lp = F.live && F.live[a.sym] && isFinite(F.live[a.sym].price) ? F.live[a.sym].price : (bars.length ? bars[bars.length - 1].c : null);
    if (lp == null || !bars.length) return null;
    const h = Math.max(lp, ...bars.map(b => b.h)), l = Math.min(lp, ...bars.map(b => b.l)), c = lp, A = atr(B); if (!A || c1.h - c1.l < RULE.minRng * A) return null;
    let d = 0; if (l < c1.l && c > c1.l && c < c1.h && h <= c1.h) d = 1; else if (h > c1.h && c < c1.h && c > c1.l && l >= c1.l) d = -1; if (!d) return null;
    const key = d === 1 ? l : h; if ((d === 1 ? c1.l - key : key - c1.h) < RULE.minSweep * A) return null;
    const sl = key - d * RULE.buf * A, edge = d === 1 ? c1.l : c1.h, mid = (c1.h + c1.l) / 2, cost = (a.sprPx || 0) / Math.abs(edge - sl), pg = primeGate(a, st, d, now, cost);
    if (pg.htf.dir !== d || pg.pq.q < RULE.formQ) { ST.why[a.sym + tf] = { t: now, w: `${nm(d)} sweep in progress — ${pg.htf.dir !== d ? pg.why[0] : 'Prime quality ' + pg.pq.q + '/100 (needs 60)'}` }; return null; }
    const lt = lotsFor(a, edge, Math.abs(edge - sl));
    return { id: 'cl' + tf + a.sym + start.toString(36), sym: a.sym, tf, tfl: T.label, d, side: nm(d), stage: 'SWEEPING', start, closeAt: start + T.ms, pct: Math.round((now - start) / T.ms * 100), t: now,
      crh: rd(c1.h, a), crl: rd(c1.l, a), key: rd(key, a), sl: rd(sl, a), edge: rd(edge, a), tp1: rd(mid, a), px: rd(c, a), lots: lt.lots, riskUSD: lt.riskUSD, dp: a.dp, pq: pg.pq.q, band: pg.pq.band, wait: pg.why.filter(w => !/^HTF/.test(w)), ck: pg.ck, pqo: pg.pqo, adv: adv(st, d), crtk: steps(d, tf, false, false) };
  }
  function confirm(a, st, s, now) {
    const T = TFS[s.tf], L = ltf(st, s.tf, now); let li = L.findIndex(b => b.t >= s.T); if (li < 0) { if (now >= s.end) end(s, 'EXPIRED', 'no MSS in time'); return; }
    let piv = [];
    for (let i = li; i < L.length && L[i].t < s.end; i++) {
      const b = L[i];
      if ((s.d === 1 && b.l <= s.key) || (s.d === -1 && b.h >= s.key)) return end(s, 'CANCELLED', 'key level broken');
      if (i - 2 >= li) { const p = L[i - 2], L1 = L[i - 3] || p, L2 = L[i - 4] || p, R1 = L[i - 1], R2 = b;
        if (s.d === 1 && p.h >= L1.h && p.h >= L2.h && p.h > R1.h && p.h > R2.h) piv.push(p.h);
        if (s.d === -1 && p.l <= L1.l && p.l <= L2.l && p.l < R1.l && p.l < R2.l) piv.push(p.l); }
      const lvl = piv.length ? piv[piv.length - 1] : null;
      if (lvl != null && ((s.d === 1 && b.c > lvl) || (s.d === -1 && b.c < lvl))) return fire(a, s, b, T, lvl, now);
    }
    if (now >= s.end) end(s, 'EXPIRED', 'no MSS in time');
  }
  function end(s, state, why) { s.state = state; s.why = why; s.endedAt = Date.now(); persist(); }
  function fire(a, s, b, T, lvl, now) {
    const tClose = b.t + T.lms;
    if (now - tClose > RULE.freshMs) return end(s, 'MISSED', 'MSS came while the feed was catching up');
    const entry = b.c, risk = Math.abs(entry - s.sl), tp1 = s.tp1, tp2 = s.d === 1 ? s.crh : s.crl;
    if (!(risk > 0) || (tp1 - entry) * s.d <= 0 || (tp2 - entry) * s.d <= 0) return end(s, 'CANCELLED', 'price already past TP1');
    if (Math.abs(tp1 - entry) / risk < RULE.minRR) return end(s, 'CANCELLED', 'TP1 too close to the stop (< 0.3R)');
    const spr = a.sprPx || 0, pg = primeGate(a, S[a.sym], s.d, now, spr / risk);
    if (pg.why.length) { ST.why[a.sym + s.tf] = { t: tClose, w: `${s.side} MSS — ${pg.why[0]}` }; return end(s, 'CANCELLED', pg.why.join(' · ')); }
    const mine = ST.list.filter(x => x.sym === a.sym);
    if (mine.filter(x => dayW(x.t) === dayW(now)).length >= RULE.maxDay) return end(s, 'CANCELLED', '5 CRT signals on this market today');
    if (mine.some(x => x.status === 'OPEN' && x.tf === s.tf)) return end(s, 'CANCELLED', 'one already open on this timeframe');
    const u = new Date(now), mm = u.getUTCHours() * 60 + u.getUTCMinutes(); if (mm >= 20 * 60 + 45 && mm <= 22 * 60 + 15) return end(s, 'CANCELLED', 'daily rollover (wide spreads)');
    const lt = lotsFor(a, entry, risk);
    const g = { id: s.id.replace('crt', 'crs'), setup: s.id, sym: a.sym, tf: s.tf, tfl: s.tfl, d: s.d, side: s.side, t: tClose, entry: rd(entry, a), sl: s.sl, tp1, tp2, risk, mss: rd(lvl, a),
      crh: s.crh, crl: s.crl, key: s.key, rr1: +(Math.abs(tp1 - entry) / risk).toFixed(2), rr2: +(Math.abs(tp2 - entry) / risk).toFixed(2), costR: +(spr / risk).toFixed(3),
      lots: lt.lots, riskUSD: lt.riskUSD, dp: a.dp, status: 'OPEN', half: false, stop: s.sl, hold: tClose + T.hold * T.ms, pq: pg.pq.q, band: pg.pq.band, gate: 'PRIME 6/6', ck: pg.ck, pqo: pg.pqo, adv: adv(S[a.sym], s.d), crtk: steps(s.d, s.tf, true, true) };
    ST.list.push(g); end(s, 'SIGNAL', 'signal given'); say(`CRT SIGNAL ${a.sym} ${s.tfl} ${g.side} @ ${g.entry} · SL ${g.sl} · TP1 ${tp1} · TP2 ${tp2}`);
    emit('signal', g, a);
  }
  function track(now) {
    let ch = false;
    for (const g of ST.list) {
      if (g.status !== 'OPEN') continue; const st = S[g.sym], m5 = st && st.m5; if (!m5 || !m5.length) continue; const a = BY[g.sym];
      const r1 = Math.abs(g.tp1 - g.entry) / g.risk, r2 = Math.abs(g.tp2 - g.entry) / g.risk;
      const close = (st2, res, px, t) => { g.status = st2; g.exitPx = px; g.closed = t; g.r = +(res - g.costR).toFixed(2); ch = true; say(`CRT ${g.sym} ${g.side} ${st2} ${g.r >= 0 ? '+' : ''}${g.r}R`); emit('closed', g, a); };
      for (const b of m5) {
        if (b.t < g.t || b.t + M5 > now || (g.lastB && b.t <= g.lastB)) continue; g.lastB = b.t;
        const hitSL = g.d === 1 ? b.l <= g.stop : b.h >= g.stop, hit1 = g.d === 1 ? b.h >= g.tp1 : b.l <= g.tp1, hit2 = g.d === 1 ? b.h >= g.tp2 : b.l <= g.tp2;
        if (!g.half) {
          if (hitSL) { close('SL', -1, g.stop, b.t + M5); break; }
          if (hit1) { g.half = true; g.stop = g.entry; g.tp1At = b.t + M5; ch = true; if (hit2) { close('TP2', 0.5 * r1 + 0.5 * r2, g.tp2, b.t + M5); break; } emit('tp1', g, a); continue; }
        } else {
          if (hitSL) { close('BE', 0.5 * r1, g.entry, b.t + M5); break; }
          if (hit2) { close('TP2', 0.5 * r1 + 0.5 * r2, g.tp2, b.t + M5); break; }
        }
        if (b.t + M5 >= g.hold) { const r = g.d * (b.c - g.entry) / g.risk; close('TIME', g.half ? 0.5 * r1 + 0.5 * r : r, b.c, b.t + M5); break; }
      }
    }
    if (ch) persist();
  }
  function tick(now = Date.now()) {
    const live = [];
    for (const sym of SYMS) {
      const a = BY[sym], st = S[sym]; if (!a || !st || !st.m5) continue;
      if (F.isLive && !F.isLive(a)) continue;
      for (const tf of ['h1', 'h4']) { try { arm(a, st, tf, now); } catch (e) { say('CRT arm ' + sym + ' ' + e.message); } }
      for (const tf of ['h1', 'h4']) { try { const x = early(a, st, tf, now); if (x) { live.push(x); if (!ST.sent.includes(x.id)) { ST.sent.push(x.id); persist(); say(`CRT FORMING (candle open) ${sym} ${x.tfl} ${x.side} · Q${x.pq} · ${x.pct}%`); emit('sweeping', x, a); } } } catch (e) { say('CRT early ' + sym + ' ' + e.message); } }
      for (const s of ST.setups) if (s.state === 'FORMING' && s.sym === sym) { try { full(s, primeGate(a, st, s.d, now, (a.sprPx || 0) / Math.abs(s.edge - s.sl)), st, true, false); } catch (e) { say('CRT recheck ' + e.message); } try { confirm(a, st, s, now); } catch (e) { say('CRT confirm ' + e.message); } }
    }
    ST.live = live;
    try { track(now); } catch (e) { say('CRT track ' + e.message); }
  }
  function payload() {
    const done = ST.list.filter(g => g.status !== 'OPEN'), w = done.filter(g => g.half || g.status === 'TP2').length;
    return { test: true, rule: RULE, public: !!cfg().crtPublic, since: ST.list.length ? ST.list[0].t : (ST.setups.length ? ST.setups[0].t : null),
      live: ST.live, forming: ST.setups.filter(s => s.state === 'FORMING').slice(-12).reverse(), bt: { h1: { n: 7, netR: -0.4 }, h4: { n: 1, netR: 0.2 }, days: 366 }, setups: ST.setups.slice(-20).reverse(),
      open: ST.list.filter(g => g.status === 'OPEN').reverse(), recent: done.slice(-30).reverse(),
      stats: { n: ST.list.length, done: done.length, wins: w, winRate: done.length ? Math.round(w / done.length * 100) : null, netR: +done.reduce((t, g) => t + (g.r || 0), 0).toFixed(2) }, why: ST.why };
  }
  let started = false;
  function start() { if (started) return; started = true; const go = () => { try { tick(); } catch (e) { say('CRT agent ' + e.message); } setTimeout(go, 60e3); }; setTimeout(go, 90e3); }
  return { start, tick, payload, _st: ST, RULE };
};
