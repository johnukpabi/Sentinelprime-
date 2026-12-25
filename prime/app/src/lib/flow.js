// Sentinel FX Prime v1.6.5 · FLOW agent — MONEY FLOW (owner Nov 11: "real sniper money flow … how much money moving in and out of any market
// and which people backing more sellers or buyers"). Owner choice: DISPLAY ONLY — this file never changes signals, gates, alerts or auto-trades.
// Real, free sources only (nothing invented, every number carries its source + time):
//  1) CFTC Commitments of Traders — weekly US-government report of what hedge funds / big speculators, banks & hedgers and small traders
//     hold on the CME / COMEX / ICE futures (EUR GBP JPY CHF CAD AUD NZD, USD index, gold, silver, bitcoin, ether). Money = contracts × size × live price.
//  2) OANDA position + order books (every 20 min) — % of OANDA traders buying vs selling, how many are trapped in loss, where stop orders pile up.
//  3) OKX (BTC / ETH, hourly) — real dollars bought vs sold by market orders, open interest, long/short accounts.
//  4) Prime's own 5m candles — buying vs selling pressure (volume × where each candle closed). Forex has no central exchange, so this is activity, not dollars.
'use strict';
const COT = { EUR: ['099741', 125000], GBP: ['096742', 62500], JPY: ['097741', 12500000], CHF: ['092741', 125000], CAD: ['090741', 100000], AUD: ['232741', 100000],
  NZD: ['112741', 100000], USD: ['098662', 1000], XAU: ['088691', 100], XAG: ['084691', 5000], BTC: ['133741', 5], ETH: ['146021', 50] };
const COT_NAME = { EUR: 'Euro', GBP: 'Pound', JPY: 'Yen', CHF: 'Franc', CAD: 'Canadian dollar', AUD: 'Aussie dollar', NZD: 'Kiwi dollar', USD: 'US dollar (index)', XAU: 'Gold', XAG: 'Silver', BTC: 'Bitcoin', ETH: 'Ether' };
const clamp = (v, a = -100, b = 100) => Math.max(a, Math.min(b, v));
const r1 = v => v == null || !isFinite(v) ? null : Math.round(v * 10) / 10;

module.exports = function makeFlow({ MARKETS, S, F, load, save, log, E, getNews }) {
  const st = { cot: null, cotAt: 0, cotErr: null, crowd: {}, hist: {}, crowdAt: 0, crowdErr: null, okx: {}, okxAt: 0, okxErr: null, started: false };
  try { const d = load('flow.json', null); if (d && d.v === 1) { st.cot = d.cot || null; st.cotAt = d.cotAt || 0; st.crowd = d.crowd || {}; st.hist = d.hist || {}; st.crowdAt = d.crowdAt || 0; st.okx = d.okx || {}; st.okxAt = d.okxAt || 0; } } catch {}
  const persist = () => save('flow.json', { v: 1, cot: st.cot, cotAt: st.cotAt, crowd: st.crowd, hist: st.hist, crowdAt: st.crowdAt, okx: st.okx, okxAt: st.okxAt });
  const say = m => { try { log(m); } catch {} };
  const NEWX = new Set(['USDZAR', 'USDMXN', 'USDSEK', 'USDNOK', 'EURNOK', 'EURSEK', 'USDSGD', 'USDPLN']);   // v1.8.7: Flow test keeps its original 32 markets
  const MK = () => MARKETS.filter(a => F.on(a) && ['forex', 'metals', 'crypto'].includes(a.cls) && !NEWX.has(a.sym));
  const px = sym => { const l = F.live[sym]; if (l && isFinite(l.price)) return +l.price; const m = S[sym] && S[sym].m5; return m && m.length ? m[m.length - 1].c : null; };
  const usdPer = c => { const g = px; switch (c) {
    case 'EUR': return g('EURUSD'); case 'GBP': return g('GBPUSD'); case 'AUD': return g('AUDUSD'); case 'NZD': return g('NZDUSD');
    case 'JPY': { const v = g('USDJPY'); return v ? 1 / v : null; } case 'CHF': { const v = g('USDCHF'); return v ? 1 / v : null; } case 'CAD': { const v = g('USDCAD'); return v ? 1 / v : null; }
    case 'XAU': return g('XAUUSD'); case 'XAG': return g('XAGUSD'); case 'BTC': return g('BTCUSD'); case 'ETH': return g('ETHUSD'); default: return null; } };
  const dxy = () => { const e = px('EURUSD'), j = px('USDJPY'), g = px('GBPUSD'), ca = px('USDCAD'), ch = px('USDCHF'), se = st.sek;
    return e && j && g && ca && ch && se ? 50.14348112 * e ** -0.576 * j ** 0.136 * g ** -0.119 * ca ** 0.091 * se ** 0.042 * ch ** 0.036 : null; };
  const usdPerC = c => c === 'USD' ? dxy() : usdPer(c);   // USD index contract = $1000 × index
  async function pullSek() { try { const b = await F.oandaCandles('USD_SEK', 'M5', 3); if (b && b.length) st.sek = b[b.length - 1].c; } catch {} }
  const ccyOf = a => a.cls === 'forex' ? [a.sym.slice(0, 3), a.sym.slice(3, 6)] : a.cls === 'metals' ? [a.sym.slice(0, 3), 'USD'] : a.cls === 'crypto' ? [a.sym.replace(/USD$/, ''), 'USD'] : [];

  /* ── 1 · CFTC weekly (big money) */
  async function pullCot() {
    const codes = Object.values(COT).map(x => `'${x[0]}'`).join(','), since = new Date(Date.now() - 380 * 864e5).toISOString().slice(0, 10);
    const q = { $select: 'cftc_contract_market_code,report_date_as_yyyy_mm_dd,open_interest_all,noncomm_positions_long_all,noncomm_positions_short_all,comm_positions_long_all,comm_positions_short_all,nonrept_positions_long_all,nonrept_positions_short_all',
      $where: `cftc_contract_market_code in(${codes}) AND report_date_as_yyyy_mm_dd > '${since}T00:00:00'`, $order: 'report_date_as_yyyy_mm_dd DESC', $limit: '1000' };
    const url = 'https://publicreporting.cftc.gov/resource/6dca-aqww.json?' + Object.entries(q).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
    const rows = JSON.parse(await F.fetchText(url, 30000));
    if (!Array.isArray(rows) || !rows.length) throw new Error('CFTC returned no rows');
    const by = {}; for (const r of rows) (by[r.cftc_contract_market_code] = by[r.cftc_contract_market_code] || []).push(r);
    const cur = {}; let date = null;
    for (const [c, [code, size]] of Object.entries(COT)) {
      const R = (by[code] || []).sort((x, y) => String(y.report_date_as_yyyy_mm_dd).localeCompare(String(x.report_date_as_yyyy_mm_dd))); if (!R.length) continue;
      const n = k => +R[0][k] || 0, net = R.map(x => (+x.noncomm_positions_long_all || 0) - (+x.noncomm_positions_short_all || 0)).slice(0, 52);
      const mn = Math.min(...net), mx = Math.max(...net), chg = R.length > 1 ? net[0] - net[1] : null;
      const chs = net.slice(0, -1).map((v, i) => Math.abs(v - net[i + 1])), bigChg = chs.length ? Math.max(...chs) : 0;
      const d = String(R[0].report_date_as_yyyy_mm_dd).slice(0, 10); if (!date || d > date) date = d;
      cur[c] = { name: COT_NAME[c], code, size, date: d, oi: n('open_interest_all'), wk: net.length,
        hf: [n('noncomm_positions_long_all'), n('noncomm_positions_short_all')], bk: [n('comm_positions_long_all'), n('comm_positions_short_all')], sm: [n('nonrept_positions_long_all'), n('nonrept_positions_short_all')],
        net: net[0], chg, idx: mx > mn ? Math.round((net[0] - mn) / (mx - mn) * 100) : 50, chgSc: chg == null || !bigChg ? 0 : clamp(Math.round(chg / bigChg * 100)) };
    }
    if (!Object.keys(cur).length) throw new Error('CFTC: no matching markets');
    st.cot = { date, cur }; st.cotAt = Date.now(); st.cotErr = null; persist();
    say(`FLOW agent: CFTC big-money report ${date} loaded (${Object.keys(cur).length} markets)`);
  }

  /* ── 2 · OANDA crowd books (every 20 min) */
  const oBase = () => process.env.OANDA_ENV === 'practice' ? 'https://api-fxpractice.oanda.com' : 'https://api-fxtrade.oanda.com';
  async function book(inst, kind) {
    const tok = String(process.env.OANDA_API_TOKEN || '').trim(); if (!tok) throw new Error('OANDA token missing');
    const j = JSON.parse(await F.fetchText(`${oBase()}/v3/instruments/${inst}/${kind}`, 20000, { Authorization: 'Bearer ' + tok, Accept: 'application/json' }));
    if (!j[kind] || !Array.isArray(j[kind].buckets)) throw new Error('OANDA ' + kind + ': ' + String(j.errorMessage || 'no data').slice(0, 80));
    return j[kind];
  }
  async function pullCrowd() {
    let ok = 0, err = null; await pullSek();
    for (const a of MK()) {
      const inst = a.cls === 'crypto' ? a.sym.replace(/USD$/, '') + '_USD' : a.sym.slice(0, 3) + '_' + a.sym.slice(3, 6);
      try {
        const pb = await book(inst, 'positionBook'), p = +pb.price; let L = 0, Sh = 0, tL = 0, tS = 0;
        for (const b of pb.buckets) { const bp = +b.price, l = +b.longCountPercent || 0, s = +b.shortCountPercent || 0; L += l; Sh += s; if (bp > p) tL += l; if (bp < p) tS += s; }
        if (!(L + Sh > 0)) throw new Error('empty book');
        const o = { at: Date.parse(pb.time) || Date.now(), price: p, buy: r1(L / (L + Sh) * 100), trapL: L ? Math.round(tL / L * 100) : null, trapS: Sh ? Math.round(tS / Sh * 100) : null, up: null, dn: null };
        await new Promise(r => setTimeout(r, 700));
        try {
          const ob = await book(inst, 'orderBook'), q = +ob.price || p; let up = null, dn = null;
          for (const b of ob.buckets) { const bp = +b.price; if (!(bp > 0) || Math.abs(bp / q - 1) > 0.02) continue; const l = +b.longCountPercent || 0, s = +b.shortCountPercent || 0;
            if (bp > q && (!up || l > up.pct)) up = { px: bp, pct: l }; if (bp < q && (!dn || s > dn.pct)) dn = { px: bp, pct: s }; }
          o.up = up && up.pct > 0 ? { px: up.px, pct: r1(up.pct) } : null; o.dn = dn && dn.pct > 0 ? { px: dn.px, pct: r1(dn.pct) } : null;
        } catch {}
        st.crowd[a.sym] = o; const h = st.hist[a.sym] = (st.hist[a.sym] || []).filter(x => x.t !== o.at); h.push({ t: o.at, b: o.buy }); while (h.length > 80) h.shift(); ok++;
      } catch (e) { err = a.sym + ': ' + e.message; }
      await new Promise(r => setTimeout(r, 700));
    }
    if (ok) { st.crowdAt = Date.now(); persist(); } st.crowdErr = ok ? null : err;
    return ok;
  }

  /* ── 3 · OKX dollars (BTC / ETH) */
  async function pullOkx() {
    for (const a of MK().filter(x => x.cls === 'crypto')) {
      const c = a.sym.replace(/USD$/, ''), g = async p => { const j = JSON.parse(await F.fetchText('https://www.okx.com/api/v5/rubik/stat/' + p, 15000)); if (j.code !== '0' || !Array.isArray(j.data)) throw new Error('OKX ' + p.split('?')[0] + ' ' + (j.msg || '')); return j.data; };
      try {
        const fut = await g(`taker-volume?ccy=${c}&instType=CONTRACTS&period=1H`), spot = await g(`taker-volume?ccy=${c}&instType=SPOT&period=1H`).catch(() => []);
        const oi = await g(`contracts/open-interest-volume?ccy=${c}&period=1H`).catch(() => []), ls = await g(`contracts/long-short-account-ratio?ccy=${c}&period=1H`).catch(() => []);
        const p = px(a.sym) || 0, sum = (arr, n, k, mul = 1) => arr.slice(0, n).reduce((t, r) => t + (+r[k] || 0) * mul, 0);
        const buy24 = sum(fut, 24, 2) + sum(spot, 24, 2, p), sell24 = sum(fut, 24, 1) + sum(spot, 24, 1, p), buy4 = sum(fut, 4, 2) + sum(spot, 4, 2, p), sell4 = sum(fut, 4, 1) + sum(spot, 4, 1, p);
        const oi0 = oi[0] ? +oi[0][1] : null, oi24 = oi[24] ? +oi[24][1] : oi.length ? +oi[oi.length - 1][1] : null, r = ls[0] ? +ls[0][1] : null;
        st.okx[a.sym] = { at: fut[0] ? +fut[0][0] : Date.now(), buy24: Math.round(buy24), sell24: Math.round(sell24), net24: Math.round(buy24 - sell24), net4: Math.round(buy4 - sell4),
          oi: oi0 ? Math.round(oi0) : null, oiChg: oi0 && oi24 ? r1((oi0 / oi24 - 1) * 100) : null, longAcc: r ? Math.round(r / (1 + r) * 100) : null };
      } catch (e) { st.okxErr = e.message; }
    }
    st.okxAt = Date.now(); persist();
  }

  /* ── 4 · pressure from Prime's own 5m candles */
  function press(sym, n) {
    const m = S[sym] && S[sym].m5; if (!m || m.length < 30) return null;
    let b = 0, t = 0; for (let i = Math.max(0, m.length - n); i < m.length; i++) { const k = m[i], r = k.h - k.l, v = k.v > 0 ? k.v : 1, clv = r > 0 ? ((k.c - k.l) - (k.h - k.c)) / r : 0; b += v * (1 + clv) / 2; t += v; }
    return t ? Math.round(b / t * 100) : null;
  }


  /* ── 5 · FLOW SIGNALS — TEST MODE (owner Nov 11: "Money flow give a signal" → chose: own signals, HIDDEN (owner only), tested 2–3 weeks first).
     Never sent to members, never pushed, never traded, never counted in Prime's results. The owner decides after the test. */
  const RULE = { flowMin: 35, partMin: 15, atrMin: 0.6, atrMax: 2.0, tpR: 1.0, swing: 8, maxDay: 2, coolMs: 4 * 3600e3, expireMs: 24 * 3600e3, costMax: 0.15 };
  const SG = { list: [], last: {}, why: {} };
  try { const d = load('flowsig.json', null); if (d && Array.isArray(d.list)) { SG.list = d.list; SG.last = d.last || {}; } } catch {}
  const saveSg = () => { if (SG.list.length > 500) SG.list = SG.list.slice(-500); save('flowsig.json', { list: SG.list, last: SG.last }); };
  const dayW = t => new Date(t + 3600e3).toISOString().slice(0, 10);   // WAT day
  const atr = (b, n = 14) => { if (!b || b.length < n + 1) return null; let s = 0; for (let i = b.length - n; i < b.length; i++) s += Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c)); return s / n; };
  const ema = (v, n) => { const k = 2 / (n + 1); let e = v[0]; for (let i = 1; i < v.length; i++) e = v[i] * k + e * (1 - k); return e; };
  const nm = d => d === 1 ? 'BUY' : 'SELL';
  function scan(now = Date.now()) {
    for (const a of MK()) {
      const m5 = S[a.sym] && S[a.sym].m5, h1all = S[a.sym] && S[a.sym].h1; if (!m5 || m5.length < 60 || !h1all || h1all.length < 60) continue;
      const m15 = F.aggregate(m5, F.TF.m15).filter(b => b.t + F.TF.m15 <= now); if (m15.length < 12) continue;
      const cur = m15[m15.length - 1], prev = m15[m15.length - 2], tClose = cur.t + F.TF.m15;
      if (now - tClose > 20 * 60e3 || (SG.last[a.sym] || 0) >= cur.t) continue;   // only a fresh, completed 15m candle — once
      if (!m5.some(b => b.t === cur.t + 2 * F.TF.m5)) continue;   // all three 5m parts must be in
      SG.last[a.sym] = cur.t; const no = w => { SG.why[a.sym] = { t: tClose, w }; };
      const r = read(a); if (r.flow == null || Math.abs(r.flow) < RULE.flowMin) { no('money flow not strong (needs ±' + RULE.flowMin + ')'); continue; }
      const d = Math.sign(r.flow), sc = r.sc;
      if (sc.big == null || sc.crowd == null || sc.big * d < RULE.partMin || sc.crowd * d < RULE.partMin) { no('big money and crowd do not both agree'); continue; }   // big money AND the crowd (opposite) must agree
      if ((sc.press != null && sc.press * d <= -RULE.partMin) || (sc.taker != null && sc.taker * d <= -RULE.partMin)) { no('live pressure is against the money'); continue; }   // live pressure / dollars not against
      const h1 = h1all.filter(b => b.t + F.TF.h1 <= now), hc = h1.map(b => b.c), e50 = ema(hc.slice(-150), 50);
      if (d === 1 ? hc[hc.length - 1] <= e50 : hc[hc.length - 1] >= e50) { no('1H trend is against the money'); continue; }   // 1H trend on the flow side
      const pb = d === 1 ? prev.c < prev.o : prev.c > prev.o, go = d === 1 ? cur.c > cur.o && cur.c > prev.o : cur.c < cur.o && cur.c < prev.o;
      if (!pb || !go) { no('waiting for the sniper entry candle'); continue; }   // sniper entry: pullback candle, then a candle closing back with the money
      const mine = SG.list.filter(s => s.sym === a.sym);
      if (mine.some(s => s.status === 'OPEN') || mine.filter(s => dayW(s.t) === dayW(now)).length >= RULE.maxDay) { no('one already open / 2 today'); continue; }
      const lc = mine.filter(s => s.closed).sort((x, y) => y.closed - x.closed)[0]; if (lc && now - lc.closed < RULE.coolMs) { no('resting 4h after the last one'); continue; }
      if (a.cls !== 'crypto') { const u = new Date(now), mm = u.getUTCHours() * 60 + u.getUTCMinutes(); if (mm >= 20 * 60 + 45 && mm <= 22 * 60 + 15) { no('daily rollover (wide spreads)'); continue; } }   // daily rollover: wide spreads
      try { const n = getNews && getNews(), nw = n && E ? E.newsContext(a, n, now) : null; if (nw && nw.block) { no('red news window'); continue; } } catch {}
      const A1 = atr(h1); if (!A1) continue;
      const sw = m15.slice(-RULE.swing), entry = cur.c;
      let sl = d === 1 ? Math.min(...sw.map(b => b.l)) - 0.1 * A1 : Math.max(...sw.map(b => b.h)) + 0.1 * A1, risk = Math.abs(entry - sl);
      if (risk > RULE.atrMax * A1) { no('stop would be too wide'); continue; }
      if (risk < RULE.atrMin * A1) { risk = RULE.atrMin * A1; sl = entry - d * risk; }
      const costR = (a.sprPx || 0) / risk; if (costR > RULE.costMax) { no('spread too big for the stop'); continue; }   // spread must be small next to the stop
      const s = { id: 'fl' + tClose.toString(36) + a.sym, sym: a.sym, d, side: nm(d), t: tClose, entry, sl, tp1: entry + d * RULE.tpR * risk, risk, costR: +costR.toFixed(3), dp: a.dp,
        flow: r.flow, sc: { ...sc }, verdict: r.verdict, all: !!r.all, status: 'OPEN' };
      SG.list.push(s); no('signal given'); saveSg(); say(`FLOW TEST signal ${a.sym} ${nm(d)} @ ${entry} · SL ${sl.toFixed(a.dp)} · TP1 ${s.tp1.toFixed(a.dp)} · flow ${r.flow}`);
    }
  }
  function closeSg(s, why, px, rr, t) { s.status = why; s.exitPx = px; s.closed = t; s.r = +(rr - s.costR).toFixed(2); say(`FLOW TEST ${s.sym} ${s.side} closed ${why} ${s.r >= 0 ? '+' : ''}${s.r}R`); }
  function track(now = Date.now()) {
    let ch = false;
    for (const s of SG.list) {
      if (s.status !== 'OPEN') continue; const m5 = S[s.sym] && S[s.sym].m5; if (!m5 || !m5.length) continue;
      for (const b of m5) {
        if (b.t < s.t || b.t + F.TF.m5 > now) continue;   // completed 5m candles after the entry
        const hitSL = s.d === 1 ? b.l <= s.sl : b.h >= s.sl, hitTP = s.d === 1 ? b.h >= s.tp1 : b.l <= s.tp1;
        if (hitSL) { closeSg(s, 'SL', s.sl, -1, b.t + F.TF.m5); ch = true; break; }   // both in one candle → counted as a LOSS (strict)
        if (hitTP) { closeSg(s, 'TP1', s.tp1, RULE.tpR, b.t + F.TF.m5); ch = true; break; }
      }
      if (s.status === 'OPEN' && now - s.t > RULE.expireMs) { const c = m5[m5.length - 1].c; closeSg(s, 'EXPIRED', c, (c - s.entry) * s.d / s.risk, now); ch = true; }
    }
    if (ch) saveSg();
  }
  function sigPayload() {
    const done = SG.list.filter(s => s.status !== 'OPEN'), w = done.filter(s => s.r > 0).length;
    return { test: true, since: SG.list.length ? SG.list[0].t : null, rule: RULE, n: SG.list.length, open: SG.list.filter(s => s.status === 'OPEN').length, done: done.length, wins: w, losses: done.length - w,
      winRate: done.length ? Math.round(w / done.length * 100) : null, why: SG.why, netR: +done.reduce((t, s) => t + (s.r || 0), 0).toFixed(2), list: SG.list.slice(-40).reverse() };
  }

  /* ── the read */
  const cotSc = c => { const x = st.cot && st.cot.cur[c]; return x ? Math.round(0.6 * (x.idx - 50) * 2 + 0.4 * x.chgSc) : null; };
  function read(a) {
    const [b, q] = ccyOf(a), sb = cotSc(b), sq = q === 'USD' && a.cls !== 'forex' ? null : cotSc(q);
    const big = sb == null && sq == null ? null : Math.round(clamp(sb != null && sq != null ? (sb - sq) / 2 : sb != null ? sb : -sq));
    const cr = st.crowd[a.sym], fresh = cr && Date.now() - cr.at < 6 * 3600e3, crowd = cr && fresh ? Math.round(clamp(-(cr.buy - 50) * 2.5)) : null;
    const m5 = S[a.sym] && S[a.sym].m5, live = m5 && m5.length && Date.now() - m5[m5.length - 1].t < 2 * 3600e3;
    const b4 = press(a.sym, 48), b24 = press(a.sym, 288), pr = live && b4 != null && b24 != null ? Math.round(clamp(((b4 + b24) / 2 - 50) * 4)) : null;
    const ok = st.okx[a.sym], tk = ok && ok.buy24 + ok.sell24 > 0 ? Math.round(clamp(ok.net24 / (ok.buy24 + ok.sell24) * 1000)) : null;
    const parts = [['big', big, a.cls === 'crypto' ? 0.3 : 0.4], ['crowd', crowd, a.cls === 'crypto' ? 0.2 : 0.3], ['press', pr, a.cls === 'crypto' ? 0.2 : 0.3], ['taker', tk, 0.3]].filter(x => x[1] != null);
    const W = parts.reduce((t, x) => t + x[2], 0), flow = W ? Math.round(parts.reduce((t, x) => t + x[1] * x[2], 0) / W) : null;
    const strong = parts.filter(x => Math.abs(x[1]) >= 15), all = parts.length >= 3 && strong.length === parts.length && strong.every(x => Math.sign(x[1]) === Math.sign(flow));
    const verdict = flow == null ? 'No data yet' : flow >= 35 ? 'BUYERS IN CONTROL' : flow <= -35 ? 'SELLERS IN CONTROL' : flow >= 15 ? 'Leaning to buyers' : flow <= -15 ? 'Leaning to sellers' : 'Balanced';
    return { sym: a.sym, name: a.name, cls: a.cls, ccy: [b, q], flow, verdict, all, sc: { big, crowd, press: pr, taker: tk },
      crowd: cr ? { ...cr, fresh, d24: (() => { const h = st.hist[a.sym] || [], old = h.filter(x => cr.at - x.t >= 23 * 3600e3).pop(); return old ? r1(cr.buy - old.b) : null; })() } : null,
      press: { b4, b24, live: !!live }, okx: ok || null, price: px(a.sym) };
  }
  let cache = null, cacheAt = 0;
  function payload(own) { const p = basePayload(); return own ? { ...p, sg: sigPayload() } : p; }   // test signals: owner only
  function basePayload() {
    if (cache && Date.now() - cacheAt < 30e3) return cache;
    const cur = {}; if (st.cot) for (const [c, x] of Object.entries(st.cot.cur)) { const u = usdPerC(c), $ = v => Math.round(v * x.size * u);
      cur[c] = { ...x, usd: u ? $(x.net) : null, usdChg: u && x.chg != null ? $(x.chg) : null, amt: u ? { hf: x.hf.map($), bk: x.bk.map($), sm: x.sm.map($), oi: $(x.oi) } : null }; }   // v1.6.7: $ amount for every buyer / seller group
    cache = { now: Date.now(), displayOnly: true, src: { cot: st.cot ? { date: st.cot.date, at: st.cotAt, err: st.cotErr } : { err: st.cotErr || 'loading' }, crowd: { at: st.crowdAt, err: st.crowdErr }, okx: { at: st.okxAt, err: st.okxErr } },
      cur, mk: MK().map(read) };
    cacheAt = Date.now(); return cache;
  }
  function start() {
    if (st.started) return; st.started = true;
    const loop = (fn, every, first, name) => { const go = async () => { try { await fn(); } catch (e) { if (name === 'cot') st.cotErr = e.message; else if (name === 'crowd') st.crowdErr = e.message; else st.okxErr = e.message; say(`FLOW agent: ${name} — ${String(e.message).slice(0, 100)}`); } cache = null; setTimeout(go, every); }; setTimeout(go, first); };
    loop(pullCot, 6 * 3600e3, Date.now() - st.cotAt < 6 * 3600e3 ? 6 * 3600e3 - (Date.now() - st.cotAt) : 45e3, 'cot');
    loop(pullCrowd, 20 * 60e3, Date.now() - st.crowdAt < 20 * 60e3 ? 20 * 60e3 - (Date.now() - st.crowdAt) : 75e3, 'crowd');
    loop(pullOkx, 10 * 60e3, 30e3, 'okx');
    const tick = () => { try { track(); scan(); } catch (e) { say('FLOW test: ' + e.message); } setTimeout(tick, 60e3); }; setTimeout(tick, 150e3);
  }
  return { start, payload, _st: st, _sg: SG, _scan: scan, _track: track, _pull: { pullCot, pullCrowd, pullOkx } };
};
