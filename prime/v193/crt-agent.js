// SENTINEL FX PRIME v1.9.3 — CRT AGENT (Candle Range Theory) · signals + forming alerts · TEST MODE.
// Owner (Nov 2026): "I want CRT to signal signal and also forming to". Rules = the owner's CRT model, exactly as back-tested (crtbt/bt.js "plain"):
//   HTF 1H → LTF 5m and HTF 4H → LTF 15m. Candle 1 = range (CRH/CRL, ≥ 0.8 ATR). Candle 2 wicks beyond CRL/CRH (≥ 0.05 ATR) and CLOSES BACK INSIDE
//   → FORMING alert (provisional plan, TP1 only). Then on the LTF: turtle soup / MSS = an LTF candle closes beyond the last LTF swing (pivot 2-2)
//   within 2 HTF candles, key level not broken → SIGNAL at that close. SL beyond the sweep (+0.1 ATR). TP1 = 50% of the range (close half, SL → entry),
//   TP2 = the opposite CRT extreme. Max 5 per market per day. Red-news window and daily rollover block. Same-candle TP & SL counts as SL.
// The 1-year back-test LOST money (1H→5m −173.7R, 4H→15m −51.6R), so: TEST label, never auto-traded, never counted in Prime's results.
module.exports = function makeCrt({ BY, S, F, E, load, save, getNews, getSettings, usdPt, emit, log }) {
  const cfg = () => getSettings() || {};
  const SYMS = ['XAUUSD', 'XAGUSD', 'EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD'];
  const H = 3600e3, M5 = 300e3, M15 = 900e3;
  const TFS = { h1: { ms: H, lms: M5, label: '1H→5m', ltf: '5m', win: 2, hold: 12 }, h4: { ms: 4 * H, lms: M15, label: '4H→15m', ltf: '15m', win: 2, hold: 6 } };
  const RULE = { minRng: 0.8, minSweep: 0.05, buf: 0.1, minRR: 0.3, maxSpr: 0.25, maxDay: 5, freshMs: 20 * 60e3, tfs: ['1H→5m', '4H→15m'], markets: SYMS };
  const say = m => { try { log(m); } catch {} };
  const ST = { list: [], setups: [], why: {} };
  try { const d = load('crt-sig.json', null); if (d) { ST.list = Array.isArray(d.list) ? d.list : []; ST.setups = Array.isArray(d.setups) ? d.setups : []; } } catch {}
  let saveT = null; const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => { ST.list = ST.list.slice(-300); ST.setups = ST.setups.slice(-80); save('crt-sig.json', { v: 1, list: ST.list, setups: ST.setups }); }, 400); };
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
  const blocked = (a, now) => {
    const u = new Date(now), mm = u.getUTCHours() * 60 + u.getUTCMinutes(); if (mm >= 20 * 60 + 45 && mm <= 22 * 60 + 15) return 'daily rollover (wide spreads)';
    try { const n = getNews && getNews(), nw = n && E ? E.newsContext(a, n, now) : null; if (nw && nw.block) return 'red news window'; } catch {}
    return null;
  };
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
    const s = { id, sym: a.sym, tf, tfl: T.label, d, side: d === 1 ? 'BUY' : 'SELL', c1t: c1.t, c2t: c2.t, T: close, end: close + T.win * T.ms, t: now,
      crh: rd(c1.h, a), crl: rd(c1.l, a), key: rd(key, a), sl: rd(sl, a), edge: rd(edge, a), tp1: rd(mid, a), atr: A, lots: lt.lots, riskUSD: lt.riskUSD, dp: a.dp, state: 'FORMING', note: blocked(a, now) };
    ST.setups.push(s); why('forming'); persist(); say(`CRT FORMING ${a.sym} ${T.label} ${s.side} · CRH ${s.crh} CRL ${s.crl} · key ${s.key}`);
    emit('forming', s, a);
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
    const spr = a.sprPx || 0; if (spr / risk > RULE.maxSpr) return end(s, 'CANCELLED', 'spread too big for the stop');
    const mine = ST.list.filter(x => x.sym === a.sym);
    if (mine.filter(x => dayW(x.t) === dayW(now)).length >= RULE.maxDay) return end(s, 'CANCELLED', '5 CRT signals on this market today');
    if (mine.some(x => x.status === 'OPEN' && x.tf === s.tf)) return end(s, 'CANCELLED', 'one already open on this timeframe');
    const bl = blocked(a, now); if (bl) return end(s, 'CANCELLED', bl);
    const lt = lotsFor(a, entry, risk);
    const g = { id: s.id.replace('crt', 'crs'), setup: s.id, sym: a.sym, tf: s.tf, tfl: s.tfl, d: s.d, side: s.side, t: tClose, entry: rd(entry, a), sl: s.sl, tp1, tp2, risk, mss: rd(lvl, a),
      crh: s.crh, crl: s.crl, key: s.key, rr1: +(Math.abs(tp1 - entry) / risk).toFixed(2), rr2: +(Math.abs(tp2 - entry) / risk).toFixed(2), costR: +(spr / risk).toFixed(3),
      lots: lt.lots, riskUSD: lt.riskUSD, dp: a.dp, status: 'OPEN', half: false, stop: s.sl, hold: tClose + T.hold * T.ms };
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
    for (const sym of SYMS) {
      const a = BY[sym], st = S[sym]; if (!a || !st || !st.m5) continue;
      if (F.isLive && !F.isLive(a)) continue;
      for (const tf of ['h1', 'h4']) { try { arm(a, st, tf, now); } catch (e) { say('CRT arm ' + sym + ' ' + e.message); } }
      for (const s of ST.setups) if (s.state === 'FORMING' && s.sym === sym) { try { confirm(a, st, s, now); } catch (e) { say('CRT confirm ' + e.message); } }
    }
    try { track(now); } catch (e) { say('CRT track ' + e.message); }
  }
  function payload() {
    const done = ST.list.filter(g => g.status !== 'OPEN'), w = done.filter(g => g.half || g.status === 'TP2').length;
    return { test: true, rule: RULE, public: !!cfg().crtPublic, since: ST.list.length ? ST.list[0].t : (ST.setups.length ? ST.setups[0].t : null),
      forming: ST.setups.filter(s => s.state === 'FORMING').slice(-12).reverse(), setups: ST.setups.slice(-20).reverse(),
      open: ST.list.filter(g => g.status === 'OPEN').reverse(), recent: done.slice(-30).reverse(),
      stats: { n: ST.list.length, done: done.length, wins: w, winRate: done.length ? Math.round(w / done.length * 100) : null, netR: +done.reduce((t, g) => t + (g.r || 0), 0).toFixed(2) }, why: ST.why };
  }
  let started = false;
  function start() { if (started) return; started = true; const go = () => { try { tick(); } catch (e) { say('CRT agent ' + e.message); } setTimeout(go, 60e3); }; setTimeout(go, 120e3); }
  return { start, tick, payload, _st: ST, RULE };
};
