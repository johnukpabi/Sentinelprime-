/* v1.9.87 🧪 REAL DESKS LAB (owner Nov 23 "Do it" — lab card only, no Wall Street II).
   Every real-firm strategy the app did not have was tested strictly (research/ws2/WS2_RESULTS.md: 2010–2026 prices, spreads + swaps paid, no look-ahead).
   NONE beat the current 🏦 Wall Street (incl. the pod risk desk after the realistic re-test). This card shows every result honestly,
   and PAPER-TRACKS the two closest ones (FX carry, month-end London fix) for the OWNER ONLY — never sent as signals, never auto-traded.
   v1.9.89 (owner Nov 24 "Add their strategies" → both): famous TV Wall Street anchors' ideas + trading anchor levels tested (research/anchors/).
   None beats Wall Street; the 2 that stayed positive in never-seen years (Fed-day, monthly open) are paper-tracked here too.
   v1.9.90 (owner Nov 24 "Let it have signal and forming" → "All"): Fed day + monthly open now send ⏳ FORMING heads-ups and
   live signals to EVERY member through 📒 Forming (→ auto-trade). Fed day got a real stop (1× daily ATR; test +26.1R vs +26.9R).
   v1.9.91 (owner Nov 24 "Do it"): ONLY 🗽 Fed day sends signals. 🗓 Monthly open is back to owner paper tracking (thin edge, ~1 a day,
   and its losses would share the 🏦/💧 Forming safety switch, which could pause Wall Street's Forming signals). */
'use strict';
const fs = require('fs'), path = require('path');
const H = 3600e3, DAY = 864e5;
const CCY = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD'];
const FRED = { USD: 'DFF', EUR: 'ECBDFR', GBP: 'IUDSOIA', JPY: 'IR3TIB01JPM156N', CHF: 'IR3TIB01CHM156N', CAD: 'IR3TIB01CAM156N', AUD: 'IR3TIB01AUM156N', NZD: 'IR3TIB01NZM156N' };
const TEST = {
  pod: { n: 1706, base: 262.3, R: 222.0, ddBase: -27.9, dd: -22.6, note: 'Realistic re-test (sizes fixed at the open, many trades open together): keeps 85% of the profit, worst drop 19% smaller — about the same as simply trading 0.85× size. Not a real edge.' },
  levels: [
    ['📏 Previous-day high / low breakout', 'Day-trading desks', '12,529 trades · −1,493R · PF 0.67 (even with zero costs PF 0.96 = no edge)', 'fail'],
    ['🧹 Previous-day high / low sweep (liquidity grab)', 'Prop / ICT style', '11,800 trades · −2,394R · PF 0.70', 'fail'],
    ['📅 Weekly open pullback', 'Bank FX desks', '4,061 trades · −350R · PF 0.83 · wider stops −86R', 'fail'],
    ['📊 Weekly anchored VWAP pullback', 'Institutional execution desks', '5,028 trades · −664R · PF 0.76', 'fail'],
    ['💯 Round numbers (rejection / break)', 'Option & order-flow desks', '−472R (PF 0.74) / −386R (PF 0.69)', 'fail'],
    ['🔔 Opening-range breakout', 'Day-trading desks', 'Failed in the earlier 🏦 Wall Street tests', 'fail'],
    ['🗓 Monthly open pullback (wide stop)', 'Bank FX desks', '2024–26: 767 trades +52.8R (PF 1.13) · never-seen 2022–24: +47.5R (PF 1.09) · very thin edge · 90%-win versions lost', 'watch']],
  tv: [
    ['📺 Jim Cramer · CNBC Mad Money', 'Buys what already ran', 'Follow: −391R (hold 5 days) / −493R (20 days) · Inverse: −155R / −93R · the real Inverse Cramer ETF closed in Feb 2024', 'fail'],
    ['📺 Rick Santelli · CNBC bonds', '"Follow the 10-year yield"', 'USDJPY best +8.5R in 16 years (8 of 17 years up) · gold −6R · EURUSD −17R · AUDJPY −14R', 'fail'],
    ['📺 Steve Liesman · CNBC Fed', 'Pre-Fed drift: buy gold + sell USD 25 h → 2 h before the decision', '118 Fed decisions 2011–26 · 236 trades · PF 1.33 · 9 of 15 years up (2025 lost) · with the 1× ATR stop: +13.1R in stop-sized R (drop −4.5R)', 'signal'],
    ['📺 Same Fed idea on USDJPY / AUDJPY', 'Sell USDJPY · buy AUDJPY', 'USDJPY: +6.7R (2022–26) but −11R (2011–20) · AUDJPY: −5.1R / +0.5R', 'fail'],
    ['📺 Larry Kudlow · "King Dollar"', 'Buy USD strength', 'Failed in the earlier 🏦 Wall Street tests (USD strength)', 'fail'],
    ['📺 Brian Sullivan · oil', 'Oil-stock (EIA) calls', 'Failed: see EIA oil-stock surprise below', 'fail'],
    ['📺 Bartiromo · Quick · Payne · Ferro · Keene', 'News & interviews', 'No fixed trading rules to test', 'none']],
  lab: [
    ['🌍 Macro surprise (NFP, CPI, rate decisions)', 'Banks · macro funds', '362 trades · −40.4R holding 4 h, −31.3R holding 24 h · the move is over before we can enter', false],
    ['🛢 EIA oil-stock surprise', 'Commodity desks', '66 trades · +0.4R holding 4 h · +8.5R holding 24 h, but the 2nd half lost (−3.8R)', false],
    ['🕓 Month-end London 4 pm fix flow', 'Bank FX flow desks', '2022–26: +32.2R (PF 1.73) · 2010–21 never-seen years: −52.3R (PF 0.66)', false],
    ['💰 FX carry (high vs low interest)', 'AQR · bank carry indexes', '2011–26: −15.5R with stops, −18R without · 5 of 16 years up', false],
    ['💰 Carry + 3-month trend', 'Carry funds', '2011–26: −19.5R · last 2 years +12R (PF 1.81)', false],
    ['🚀 Currency momentum (12 m / 3 m)', 'AQR style premia', '−57.3R / −76.6R', false],
    ['⚖️ Currency value (5-year)', 'AQR style premia', '−19.9R', false],
    ['🧩 AQR combo (carry + momentum + value)', 'AQR', '−24.9R · −33.1R without stops', false],
    ['📈 CTA 12-month trend, all 30 markets', 'Man AHL · Winton', '5,670 trades · −291R (forex −315R)', false],
    ['🛡 Pod risk desk on the Wall Street signals', 'Millennium · Citadel · Point72', 'Realistic test: +222R vs +262R · drop −22.6R vs −27.9R = same as just trading smaller', false]] };
module.exports = function (o) {
  const FILE = path.join(o.dataDir, 'wslab-state.json'), log = o.log || (() => {}), M = o.data;
  let S = { v: 1, start: Date.now(), ev: [], lab: { carry: { open: [], closed: [], month: null }, fix: { open: [], closed: [], day: null }, fed: { open: [], closed: [], done: {}, warn: {} }, mo: { open: [], closed: [], done: {}, warn: {}, hour: 0 } } };
  try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (j && j.v === 1) { const base = S.lab; S = Object.assign(S, j); S.lab = Object.assign(base, j.lab || {}); S.lab.fed.warn = S.lab.fed.warn || {}; S.lab.mo.warn = S.lab.mo.warn || {}; } } catch (e) { }
  const RX = w => !/stop loss|^SL$|target|^TP|break.?even|stopped at entry/i.test(w || '');   /* v1.9.99 owner 25 Nov: a signal that drops by an EXIT RULE (time / candle / event, not SL or TP) is DELETED from the board + record */
  { let n = 0; for (const B of Object.values(S.lab || {})) if (B && Array.isArray(B.closed)) { const n0 = B.closed.length; B.closed = B.closed.filter(x => !RX(x.why2)); n += n0 - B.closed.length; } if (n) { try { fs.writeFileSync(FILE, JSON.stringify(S)); } catch (e) { } (o.log || console.log)('[LAB] 🗑 deleted ' + n + ' rule-exit signals'); } }
  let saveT = null; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(S)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { log('[LAB] save ' + e.message); } }, 500); };
  const note = (txt, lvl) => { S.ev.unshift({ t: Date.now(), txt, lvl: lvl || 'info' }); S.ev = S.ev.slice(0, 40); };
  // ---------------- 🧪 LAB (owner only, paper): carry monthly · month-end London fix
  const rates = {}; let ratesAt = 0;
  async function loadRates() { if (Date.now() - ratesAt < 20 * H) return; const cosd = new Date(Date.now() - 200 * DAY).toISOString().slice(0, 10);
    for (const [c, id] of Object.entries(FRED)) { try { const r = await fetch(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${cosd}`, { signal: AbortSignal.timeout(20000) }); if (!r.ok) continue;
        const A = (await r.text()).trim().split('\n').slice(1).map(l => l.split(',')).filter(x => x[1] && x[1] !== '.'); if (A.length) rates[c] = { v: +(+A[A.length - 1][1]).toFixed(2), d: A[A.length - 1][0] }; } catch (e) { } }
    ratesAt = Date.now(); }
  const atr = (B, n = 20) => { let v = 0; B.forEach((b, i) => { const tr = i ? Math.max(b.h - b.l, Math.abs(b.h - B[i - 1].c), Math.abs(b.l - B[i - 1].c)) : b.h - b.l; v = i < n ? (v * i + tr) / (i + 1) : v + (tr - v) / n; }); return v; };
  const pairOf = (a, b) => { const all = o.syms || []; return all.includes(a + b) ? [a + b, 1] : all.includes(b + a) ? [b + a, -1] : null; };
  const rOf = (x, px) => +((x.side * (px - x.entry) - (M.costOf ? M.costOf(x.sym, x.entry) : 0)) / x.risk).toFixed(2);
  async function walkStops(L) { for (const x of L.open.slice()) { try { const B = await M.candles(x.sym, x.tf === 'h1' ? 'h1' : 'd1', 60); for (const b of B) { if (b.t < x.t) continue; if (x.side > 0 ? b.l <= x.sl : b.h >= x.sl) { closeLab(L, x, x.sl, 'stop loss', b.t + (x.tf === 'h1' ? H : DAY)); break; } } } catch (e) { } } }
  const NAME = { FED: '🗽 Fed day (Liesman)', MOPEN: '🗓 Monthly open' }, SIG = () => o.signals !== false && typeof o.onSignal === 'function', LIVE = new Set(['FED']);   /* v1.9.91 Fed day only */
  const emit = (k, x) => { if (!SIG() || !LIVE.has(x.rule)) return null; try { return o.onSignal(k, x, { name: NAME[x.rule] || x.rule }); } catch (e) { log('[LAB] signal ' + e.message); return null; } };   /* v1.9.90 */
  function closeLab(L, x, px, why, t) { const i = L.open.indexOf(x); if (i < 0) return; L.open.splice(i, 1); const c = { ...x, exit: px, why2: why, end: t || Date.now(), r: rOf(x, px) }; if (RX(why)) c.del = true; else { L.closed.unshift(c); L.closed = L.closed.slice(0, 200); } if (x.rule) emit('close', c); }
  async function carry(now) { const C = S.lab.carry, d = new Date(now), mk = d.getUTCFullYear() * 12 + d.getUTCMonth(); if (C.month === mk || d.getUTCDate() > 7) return;   // first days of a new month: close last basket, open the new one
    await loadRates(); const sc = CCY.filter(c => rates[c]).map(c => ({ c, v: rates[c].v })).sort((a, b) => b.v - a.v); if (sc.length < 7) return; C.month = mk;
    for (const x of C.open.slice()) { const B = await M.candles(x.sym, 'd1', 5); if (B.length) closeLab(C, x, B[B.length - 1].c, 'month end'); }
    const longs = sc.slice(0, 2).map(x => x.c), shorts = sc.slice(-2).map(x => x.c);
    for (const a of longs) for (const b of shorts) { const p = pairOf(a, b); if (!p) continue; try { const B = await M.candles(p[0], 'd1', 60); if (B.length < 25) continue; const e = B[B.length - 1].c, rk = 3 * atr(B, 20);
        C.open.push({ id: 'C' + mk + p[0], sym: p[0], side: p[1], entry: e, sl: e - p[1] * rk, risk: rk, t: B[B.length - 1].t + DAY, tf: 'd1', why: `Buy ${a} (${rates[a].v}%) vs sell ${b} (${rates[b].v}%) · interest gap ${(rates[a].v - rates[b].v).toFixed(2)}%`, dp: e >= 50 ? 3 : 5 }); } catch (e) { } }
    note('🧪 Lab · carry basket rebalanced (paper): ' + C.open.map(x => (x.side > 0 ? 'BUY ' : 'SELL ') + x.sym).join(', ')); save(); }
  const londonOff = t => { const d = new Date(t), y = d.getUTCFullYear(), ls = m => { const x = new Date(Date.UTC(y, m + 1, 0)); x.setUTCDate(x.getUTCDate() - x.getUTCDay()); return x.getTime() + H; }; return t >= ls(2) && t < ls(9) ? 1 : 0; };
  const lastBiz = t => { const d = new Date(t), y = d.getUTCFullYear(), m = d.getUTCMonth(); let x = new Date(Date.UTC(y, m + 1, 0)); while (x.getUTCDay() === 0 || x.getUTCDay() === 6) x = new Date(x.getTime() - DAY); return x.getTime(); };
  async function fix(now) { const F = S.lab.fix, day = Math.floor(now / DAY) * DAY, off = londonOff(now), hr = (now - day) / H;
    if (F.open.length && hr >= 16 - off) { for (const x of F.open.slice()) { try { const px = await M.price(x.sym); const B = await M.candles(x.sym, 'h1', 12); let hit = false; for (const b of B) if (b.t >= x.t && (x.side > 0 ? b.l <= x.sl : b.h >= x.sl)) { closeLab(F, x, x.sl, 'stop loss', b.t + H); hit = true; break; } if (!hit && isFinite(px)) closeLab(F, x, px, '4 pm London fix'); } catch (e) { } } save(); }
    if (day !== lastBiz(now) || F.day === day || hr < 10 - off || hr > 11 - off) return; F.day = day;
    try { const j = await (await fetch('https://query1.finance.yahoo.com/v8/finance/chart/%5EGSPC?interval=1d&range=3mo', { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(20000) })).json();
      const r = j.chart.result[0], P = r.timestamp.map((t, i) => [t * 1000, r.indicators.quote[0].close[i]]).filter(x => x[1] != null && x[0] < day);
      const last = P[P.length - 1], mStart = day - (new Date(day).getUTCDate() - 1) * DAY, prev = P.filter(x => x[0] < mStart).pop(); if (!last || !prev) return; const mtd = last[1] / prev[1] - 1;
      if (Math.abs(mtd) < 0.02) { note(`🧪 Lab · month-end fix: S&P ${(mtd * 100).toFixed(1)}% this month (needs ±2%) → no paper trade`); save(); return; } const usd = mtd > 0 ? -1 : 1;
      for (const s of ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD']) { const px = await M.price(s), B = await M.candles(s, 'd1', 30); if (!isFinite(px) || B.length < 21) continue; const side = s.startsWith('USD') ? usd : -usd, rk = 0.5 * atr(B, 20);
        F.open.push({ id: 'F' + day + s, sym: s, side, entry: px, sl: px - side * rk, risk: rk, t: now, tf: 'h1', why: `S&P 500 ${mtd > 0 ? '+' : ''}${(mtd * 100).toFixed(1)}% this month → funds ${usd < 0 ? 'sell' : 'buy'} USD into the 4 pm London fix`, dp: px >= 50 ? 3 : 5 }); }
      note('🧪 Lab · month-end fix paper trades opened (' + F.open.length + ')'); save(); } catch (e) { } }
  // ---------------- 📺 FED DAY (Liesman / Lucca & Moench pre-FOMC drift): buy gold + buy EURUSD 25 h before the 2 pm ET decision, close 2 h before it
  const usDst = t => { const d = new Date(t), y = d.getUTCFullYear(), m2 = new Date(Date.UTC(y, 2, 1)), s2 = Date.UTC(y, 2, 1 + ((7 - m2.getUTCDay()) % 7) + 7, 7), n1 = new Date(Date.UTC(y, 10, 1)), e1 = Date.UTC(y, 10, 1 + ((7 - n1.getUTCDay()) % 7), 6); return t >= s2 && t < e1; };
  const atET2 = d => { const t0 = Date.parse(d + 'T00:00:00Z'); return t0 + (usDst(t0 + 12 * H) ? 18 : 19) * H; };
  let FED = ['2026-12-09', '2027-01-27', '2027-03-17', '2027-04-28', '2027-06-09', '2027-07-28', '2027-09-15', '2027-10-27', '2027-11-17'].map(atET2), fedAt = 0;   // federalreserve.gov schedule (fallback)
  const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  async function loadFed() { if (Date.now() - fedAt < 24 * H) return; fedAt = Date.now();
    try { const h = await (await fetch('https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm', { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(20000) })).text(), out = [];
      const parts = h.split(/(\d{4}) FOMC Meetings/); for (let i = 1; i + 1 < parts.length; i += 2) { const y = +parts[i];
        for (const m of parts[i + 1].matchAll(/fomc-meeting__month[^>]*>\s*<strong>([^<]+)<\/strong>[\s\S]*?fomc-meeting__date[^>]*>([^<]+)</g)) { if (/unscheduled|notation/i.test(m[2])) continue;
          const mo = m[1].trim().split('/').pop().slice(0, 3).toLowerCase(), dd = +(m[2].match(/(\d+)\D*$/) || [])[1]; if (MON[mo] == null || !dd) continue;
          out.push(atET2(new Date(Date.UTC(y, MON[mo], dd)).toISOString().slice(0, 10))); } }
      const fut = [...new Set(out)].filter(t => t > Date.now() - 2 * DAY).sort((a, b) => a - b); if (fut.length) FED = fut; } catch (e) { } }
  async function fedDay(now) { const F = S.lab.fed; await loadFed();
    for (const x of F.open.slice()) if (x.sl != null) { try { const B = await M.candles(x.sym, 'h1', 30); for (const b of B) if (b.t >= Math.floor(x.t / H) * H && b.l <= x.sl) { closeLab(F, x, x.sl, 'stop loss', b.t + H); break; } } catch (e) { } }   /* v1.9.90 real stop */
    for (const x of F.open.slice()) if (now >= x.T - 2 * H) { try { const px = await M.price(x.sym); if (isFinite(px)) closeLab(F, x, px, 'closed 2 h before the Fed decision'); } catch (e) { } }
    const W = FED.find(t => now >= t - 26.5 * H && now < t - 25 * H); if (W && !F.warn[W]) { F.warn[W] = 1; const wk = Object.keys(F.warn).sort(); if (wk.length > 30) delete F.warn[wk[0]];
      emit('forming', { id: 'D' + W, rule: 'FED', sym: 'XAUUSD', side: 1, T: W, txt: 'Fed decision in about 26 h · BUY XAUUSD + BUY EURUSD signals open 25 h before it' }); save(); }
    const T = FED.find(t => now >= t - 25 * H && now < t - 20 * H); if (!T || F.done[T]) return; F.done[T] = 1; const keys = Object.keys(F.done).sort(); if (keys.length > 30) delete F.done[keys[0]];
    for (const s of ['XAUUSD', 'EURUSD']) { try { const px = await M.price(s), B = await M.candles(s, 'd1', 30); if (!isFinite(px) || B.length < 21) continue; const rk = atr(B, 20), x = { id: 'D' + T + s, rule: 'FED', sym: s, side: 1, entry: px, sl: px - rk, tp: null, risk: rk, t: now, T, tf: 'h1', dp: px >= 50 ? 2 : 5, why: (s === 'XAUUSD' ? 'Buy gold' : 'Sell USD (buy EURUSD)') + ' before the Fed decision of ' + new Date(T).toISOString().slice(0, 10) + ' · stop 1× daily ATR · closes 2 h before it' };
        F.open.push(x); x.form = !!emit('open', x); } catch (e) { } }
    note('🧪 Lab · Fed-day paper trades opened (' + F.open.length + ')'); save(); }
  // ---------------- 🗓 MONTHLY OPEN pullback (anchor level): month already moved ≥1 daily ATR one way, price comes back to the month's open and closes on the right side
  const MO_SYMS = o.moSyms || [];
  async function monthOpen(now) { const P = S.lab.mo, hs = Math.floor(now / H) * H; if (P.hour === hs || now - hs < 2 * 60e3) return; P.hour = hs;
    for (const x of P.open.slice()) { try { const B = await M.candles(x.sym, 'h1', 30); for (const b of B) { if (b.t <= (x.seen || x.bar)) continue; x.seen = b.t;
          if (x.side > 0 ? b.l <= x.sl : b.h >= x.sl) { closeLab(P, x, x.sl, 'stop loss', b.t + H); break; } if (x.side > 0 ? b.h >= x.tp : b.l <= x.tp) { closeLab(P, x, x.tp, 'target hit', b.t + H); break; }
          if (b.t - x.bar >= 480 * H) { closeLab(P, x, b.c, '20-day time limit', b.t + H); break; } } } catch (e) { } }
    const bt = hs - H, d = new Date(bt), hr = d.getUTCHours(), wd = d.getUTCDay(); if (hr < 7 || hr > 19 || wd < 1 || wd > 5) { save(); return; }
    const dayT = Math.floor(bt / DAY) * DAY, mStart = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
    for (const s of MO_SYMS) { if (P.open.some(x => x.sym === s)) continue; try {
        const B = await M.candles(s, 'h1', 30), b = B[B.length - 1]; if (!b || b.t !== bt) continue; const Dd = (await M.candles(s, 'd1', 45)).filter(x => x.t < dayT); if (Dd.length < 20) continue;
        const ad = atr(Dd.slice(-30), 14), dm = Dd.filter(x => x.t >= mStart), hm = B.filter(x => x.t >= Math.max(mStart, dayT) && x.t < bt), first = dm[0] || B.find(x => x.t >= mStart); if (!first) continue;
        const mo = first.o, all = dm.concat(hm), mHi = Math.max(...all.map(x => x.h), -1e18), mLo = Math.min(...all.map(x => x.l), 1e18); let side = 0;
        if (mHi - mo >= ad && b.l <= mo && b.c > mo) side = 1; else if (mo - mLo >= ad && b.h >= mo && b.c < mo) side = -1;
        if (!side) { const ws = mHi - mo >= ad && b.l > mo && b.c - mo <= 0.3 * ad ? 1 : mo - mLo >= ad && b.h < mo && mo - b.c <= 0.3 * ad ? -1 : 0, wkey = s + dayT + ws;   /* v1.9.90 ⏳ heads-up: price is close to the month's open */
          if (ws && !P.warn[wkey] && !P.done[s + dayT + ws]) { P.warn[wkey] = 1; emit('forming', { id: 'M' + bt + s, rule: 'MOPEN', sym: s, side: ws, dp: b.c >= 50 ? 3 : 5, txt: `month already moved ${ws > 0 ? 'up' : 'down'} 1+ daily ATR · price is ${(Math.abs(b.c - mo) / ad).toFixed(2)} ATR from the month's open ${mo.toFixed(b.c >= 50 ? 3 : 5)} · signal if it touches it and closes ${ws > 0 ? 'above' : 'below'}` }); }
          continue; }
        const key = s + dayT + side; if (P.done[key]) continue; const e = b.c, sl = mo - side * 1.5 * ad, risk = Math.abs(e - sl); if (!(risk > 3 * (M.costOf ? M.costOf(s, e) : 0))) continue; P.done[key] = 1;
        const x = { id: 'M' + bt + s, rule: 'MOPEN', sym: s, side, entry: e, sl, tp: e + side * 1.5 * risk, risk, t: now, bar: bt, tf: 'h1', dp: e >= 50 ? 3 : 5, why: `Month opened at ${mo.toFixed(e >= 50 ? 3 : 5)} · price came back to it and closed ${side > 0 ? 'above' : 'below'} · target 1.5× the stop · max 20 days` };
        P.open.push(x); x.form = !!emit('open', x);
        note('🧪 Lab · monthly-open paper trade: ' + (side > 0 ? 'BUY ' : 'SELL ') + s); } catch (e) { } }
    const ks = Object.keys(P.done); if (ks.length > 400) ks.slice(0, ks.length - 300).forEach(k => delete P.done[k]); const kw = Object.keys(P.warn); if (kw.length > 400) kw.slice(0, kw.length - 300).forEach(k => delete P.warn[k]); save(); }
  let busy = false; async function tick() { if (busy) return; busy = true; const now = Date.now(); try { await carry(now); await fix(now); await fedDay(now); await monthOpen(now); if (now - (S.walkAt || 0) > 3 * H) { S.walkAt = now; await walkStops(S.lab.carry); save(); } } catch (e) { log('[LAB] lab ' + e.message); } busy = false; }
  const timers = []; function start() { const a = setInterval(tick, 10 * 60e3), b = setTimeout(tick, 90e3); [a, b].forEach(x => x.unref && x.unref()); timers.push(a, b); log('[LAB] 🧪 Real Desks lab started (paper only)'); }
  const stat = (L, k) => { const n = L.length, w = L.filter(x => x[k] > 0).length, r = L.reduce((a, x) => a + (+x[k] || 0), 0); return { n, w, win: n ? +(100 * w / n).toFixed(1) : null, r: +r.toFixed(2) }; };
  function payload() { return { at: Date.now(), start: S.start, test: TEST, ev: S.ev.slice(0, 15), rates,
      carry: { open: S.lab.carry.open, closed: S.lab.carry.closed.slice(0, 40), stats: stat(S.lab.carry.closed, 'r') },
      fix: { open: S.lab.fix.open, closed: S.lab.fix.closed.slice(0, 40), stats: stat(S.lab.fix.closed, 'r') },
      fed: { open: S.lab.fed.open, closed: S.lab.fed.closed.slice(0, 40), stats: stat(S.lab.fed.closed, 'r'), next: FED.find(t => t > Date.now() - 2 * H) || null },
      mo: { open: S.lab.mo.open, closed: S.lab.mo.closed.slice(0, 40), stats: stat(S.lab.mo.closed, 'r') } }; }
  return { start, payload, _S: () => S, _tick: tick };
};
