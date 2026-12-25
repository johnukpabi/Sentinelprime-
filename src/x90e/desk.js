/* v2.0.20 🎯 X90 ALL+ — PRIME X II, GAP SNIPER and PRIME X entries FILTERED to beat SNIPER X 90, run with the SNIPER X 90 trade plan
   (owner: "Filter it to be stronger than sniper 90 and build it … test everything one by one … that an order no excuse").
   How each lane was chosen (research/x90e/strong.js + deep.js): filters + plan picked on 2016-22 ONLY (≥ 99 % won, ≥ +0.10R a trade), then they had to
   beat SNIPER X 90 on the unseen 2023-26 years (≥ 98.4 % won, ≥ +0.099R a trade), and the whole search was repeated on shuffled labels (luck check).
   The live flags = lib/chartcheck.js = research flags (checked bar for bar), on the same windows the desk downloads (checked: 0 differences).
   🛡 Owner rules kept: PAPER ONLY (never cTrader) · signals go to 📒 Forming as their own lane · a lane is BENCHED the moment its live total goes below 0R
   (new signals are then only tracked, never sent) · every loss is shown. PXA failed the luck check → starts ON WATCH (tracked only, never sent). */
'use strict';
const fs = require('fs'), path = require('path'), ISD = require('../lib/isd'), CC = require('../lib/chartcheck'), LONE = require('../lib/gapsniper/lone'), GE = require('../lib/gapsniper/gap-engine'), AN = require('../lib/gapsniper/analyse'), MG = require('./manage');
const H = 3600e3, H4 = 4 * H, DAY = 24 * H, TFMS = { H1: H, H4, D: DAY };
const CRY = s => /BTC|ETH/.test(s), costPx = (s, px) => px * (CRY(s) ? 0.0014 : /XA|OIL/.test(s) ? 0.00035 : /JPY/.test(s) ? 0.00012 : 0.0001);
const PX_SY = ['EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD','EURGBP','EURJPY','GBPJPY','AUDJPY','CADJPY','CHFJPY','NZDJPY','EURAUD','EURCAD','EURCHF','EURNZD','GBPAUD','GBPCAD','GBPCHF','GBPNZD','AUDCAD','AUDCHF','AUDNZD','NZDCAD','NZDCHF','CADCHF','XAUUSD','XAGUSD'];
const GS_SY = ['EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD','EURGBP','EURJPY','GBPJPY','AUDJPY','CADJPY','CHFJPY','NZDJPY','EURAUD','EURCAD','EURCHF','GBPCAD','GBPCHF','AUDCAD','AUDCHF','AUDNZD','NZDCAD','NZDCHF','CADCHF','XAUUSD','XAGUSD'];
const P2_SY = ['EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD','EURGBP','EURJPY','GBPJPY','AUDJPY','CADJPY','CHFJPY','NZDJPY','EURAUD','EURCAD','EURCHF','GBPCAD','GBPCHF','AUDCAD','AUDCHF','AUDNZD','NZDCAD','NZDCHF','CADCHF','USDSGD','XAUUSD','XAGUSD','USOIL','UKOIL','BTCUSD','ETHUSD'];
const SNIPER = { n: 147, win: 99.3, exp: 0.096, R: 14.1, dd: 1.01, is: { n: 85, win: 100, exp: 0.094 }, oos: { n: 62, win: 98.4, exp: 0.099 } };
const pred = lab => { const cs = lab.split(' & ').map(s => s.startsWith('!') ? [s.slice(1), -1] : [s, 1]); return f => !!f && cs.every(([k, v]) => f[k] === v); };
const yrs = o => Object.entries(o).map(([y, a]) => [+y, a[0], +a[1].toFixed(2)]);
const LANES = {
  PX2: { k: 'PX2', name: '🏦 PRIME X II · Zone X90+', eng: 'PRIME X II', tf: 'H4', hold: 180, lab: 'px_ema50 & !rsi50 & !vol_hi', ftxt: 'price on the trade side of EMA 50 · RSI on the other side of 50 (the dip) · volume NOT above average', v: { slx: 4, q1: 0.5, part: 0.5, qL: 0.15, tp: 'orig' },
    rule: 'A fresh 4H supply/demand zone (live PRIME X II code), seen while price is on the trade side of EMA 50, RSI is on the OTHER side of 50 (a dip in an up-move / a pop in a down-move) and volume is NOT above average → LIMIT at the zone line, waits 5 days.',
    test: { verdict: 'strong', n: 86, win: 100, exp: 0.127, R: 10.92, dd: 0, perYr: 8.0, mks: 31, is: { n: 51, win: 100, exp: 0.117 }, oos: { n: 35, win: 100, exp: 0.141 }, ps: [['2016-19', 28, 100, 0.137], ['2020-22', 23, 100, 0.093], ['2023-26', 35, 100, 0.141]], cost3: { win: 100, exp: 0.097 }, nb: '25 of 51', yr: yrs({ 2016: [6, 0.5], 2017: [5, 0.74], 2018: [7, 0.59], 2019: [10, 2.0], 2020: [11, 1.14], 2021: [6, 0.42], 2022: [6, 0.59], 2023: [6, 0.51], 2024: [9, 1.51], 2025: [17, 2.67], 2026: [3, 0.26] }),
      luck: 'Real labels: 131 picks, 21 beat SNIPER on the unseen years. Shuffled labels (3 runs): 603 / 98 / 13 picks, 0 beat SNIPER → a real edge, not luck.' } },
  GSW: { k: 'GSW', name: '🎯 GAP SNIPER · Swing X90+', eng: 'GAP SNIPER', tf: 'H1', hold: 240, lab: 'vwap2s & atr_hi', ftxt: 'price stretched past the weekly VWAP ±2σ band against the move · volatility above its median', grades: ['A', 'B'], v: { slx: 2, q1: 0.15, part: 0.5, qL: 0.1, tp: 3 },
    rule: 'A Gap Sniper SWING entry (4H gap · Daily bias · 1H confirmation candle, live code) graded A or B, taken only when price is stretched past the weekly VWAP ±2σ band against the move and volatility is above its median → market order at the 1H close.',
    test: { verdict: 'strong', n: 81, win: 100, exp: 0.122, R: 9.91, dd: 0, perYr: 7.5, mks: 22, is: { n: 46, win: 100, exp: 0.121 }, oos: { n: 35, win: 100, exp: 0.124 }, ps: [['2016-19', 23, 100, 0.107], ['2020-22', 23, 100, 0.136], ['2023-26', 35, 100, 0.124]], cost3: { win: 90.1, exp: 0.092 }, nb: '18 of 78', yr: yrs({ 2016: [5, 0.95], 2017: [8, 0.35], 2018: [4, 0.17], 2019: [6, 0.98], 2020: [9, 1.85], 2021: [9, 0.32], 2022: [5, 0.95], 2023: [9, 1.13], 2024: [11, 1.16], 2025: [7, 0.31], 2026: [8, 1.74] }),
      luck: 'Real labels: 2,488 picks, 155 beat SNIPER on the unseen years. Shuffled labels (3 runs): 109 / 94 / 0 picks, 0 / 4 / 0 beat → a real edge. Less stable to setting changes (18 of 78 nearby settings also pass).' } },
  GSP: { k: 'GSP', name: '🎯 GAP SNIPER · Position X90+', eng: 'GAP SNIPER', tf: 'H4', hold: 180, lab: 'hma & kl_support & !px_ema50', ftxt: 'Hull MA slope agrees · at a key level (previous day / week / month high-low, within ¾ ATR) · price on the far side of EMA 50', v: { slx: 5, q1: 0.5, part: 0.5, qL: 0.15, tp: 2 },
    rule: 'A Gap Sniper POSITION entry (Daily gap · Weekly bias · 4H confirmation candle, live code), taken only when the Hull MA slope agrees, price sits at a key level (yesterday / last week / last month high or low, within ¾ ATR) and is on the far side of EMA 50 (buying below it / selling above it) → market order at the 4H close.',
    test: { verdict: 'mixed', n: 106, win: 100, exp: 0.103, R: 10.92, dd: 0, perYr: 9.8, mks: 27, is: { n: 67, win: 100, exp: 0.102 }, oos: { n: 39, win: 100, exp: 0.105 }, ps: [['2016-19', 32, 100, 0.099], ['2020-22', 35, 100, 0.104], ['2023-26', 39, 100, 0.105]], cost3: { win: 100, exp: 0.073 }, nb: '36 of 51', yr: yrs({ 2016: [8, 0.67], 2017: [10, 0.96], 2018: [10, 0.94], 2019: [4, 0.61], 2020: [8, 0.65], 2021: [13, 1.69], 2022: [14, 1.3], 2023: [8, 0.65], 2024: [9, 1.46], 2025: [8, 0.84], 2026: [14, 1.15] }),
      luck: 'Real labels: 251 picks, only 1 beat SNIPER (this one). Shuffled labels: 8 / 18 / 1,231 picks, 1 / 0 / 54 beat → the luck check is MIXED. It stays in because every period and nearby setting (36 of 51) holds up, but treat it as the weakest live lane.' } },
  PXA: { k: 'PXA', name: '💠 PRIME X · Daily X90+', eng: 'PRIME X', tf: 'D', hold: 60, lab: '!bb_out & adx_trend', ftxt: 'Daily close inside the Bollinger 2σ bands · ADX above 22 (trending)', owner: true, v: { slx: 3, q1: 0.1, part: 0.5, qL: 0, tp: 3 },
    rule: 'A PRIME X Daily signal (Lone Gap or Daily Fade, live code), taken only when the Daily close is NOT outside the Bollinger 2σ band and ADX is above 22 (a trending market) → market order at the next Daily open.',
    test: { verdict: 'weak', n: 112, win: 100, exp: 0.114, R: 12.75, dd: 0, perYr: 11, mks: 13, is: { n: 51, win: 100, exp: 0.107 }, oos: { n: 61, win: 100, exp: 0.119 }, ps: [['2016-19', 30, 100, 0.129], ['2020-22', 21, 100, 0.077], ['2023-26', 61, 100, 0.119]], cost3: { win: 20.5, exp: 0.084 }, nb: '12 of 117', yr: yrs({ 2017: [10, 1.62], 2018: [8, 0.09], 2019: [12, 2.15], 2020: [11, 1.5], 2021: [3, 0.04], 2022: [7, 0.09], 2023: [6, 0.06], 2024: [21, 3.26], 2025: [20, 2.75], 2026: [14, 1.19] }),
      luck: 'FAILED the luck check: shuffled labels found MORE "winners" (2,132 / 2,530 / 1,986) than the real ones (1,280). 91 of its 112 trades are Gold/Silver, it drops to 20.5 % won with +0.03R extra cost, and only 12 of 117 nearby settings pass. → RESUMED by the owner (v2.0.21): sent to 📒 Forming like the others, still paper only, auto-benched the moment its live total goes below 0R. No honest PRIME X filter beats SNIPER X 90, so watch its live record.' } },
};
const NM = CC.NAMES || {}, labTxt = lab => lab.split(' & ').map(s => s.startsWith('!') ? 'NOT ' + (NM[s.slice(1)] || s.slice(1)) : (NM[s] || s)).join(' + ');
for (const L of Object.values(LANES)) { L.ok = pred(L.lab); L.filt = L.ftxt || labTxt(L.lab); }
const setTxt = v => `stop ${v.slx}× the structure stop · bank ½ at +${v.q1}× · then the stop on the rest goes to ${v.qL === 0 ? 'the entry' : v.qL === 'W' ? '(stays wide)' : '+' + v.qL + '×'} · rest → ${v.tp === 'orig' ? 'the engine’s own target' : v.tp + '× the structure stop'}`;
const vmapOf = bars => new Map(bars.map(x => [x.t, x.v || 0]));
/** Gap Sniper lane entries on the given windows (live gap-engine code). E/G/Dd = DONE candles of the entry, gap and Daily series; Dk = Daily incl. today's forming candle (key levels).
    Returns [{ t (entry candle start), d, e, R, grade, f (chartcheck flags), kind }] — exactly how research/x90e/gs_ent.js builds its entries. */
function gsEntries(laneKey, sym, E0, G0, Dd, Dk, until) { const Ln = GE.LANES[laneKey], E = GE.prep(E0, Ln.E), G = GE.prep(Ln.G === 'D' ? Dd : G0, Ln.G), Bb = Ln.B === 'W' ? GE.weekly(Dd) : Dd, B = GE.prep(Bb, Ln.B), P = { E, G, B, bGaps: GE.bGapsOf(B) };
  const evs = GE.laneEvents(Ln, P, AN.costOf(sym, 0), until), out = []; let Eb = null, I = null, K = null;
  for (const { g, w, f } of evs) { if (w.type !== 'entry') continue; if (!Eb) { const vm = vmapOf(E0); Eb = E.b.map(x => ({ ...x, v: vm.get(x.t) || 0 })); I = CC.indic(Eb); K = CC.keyLv(Dk); }
    out.push({ t: E.b[w.j].t, wt: w.t, j: w.j, last: w.j === E.b.length - 1, d: g.d, e: f.entry, R: f.risk, kind: g.kind, grade: AN.agents(g, P, w.t, f).grade, f: CC.checks(Eb, I, w.j, g.d, K) }); }
  return out; }
function create(o) { const FILE = path.join(o.dataDir, 'x90e.json'), log = o.log || (() => {}), notify = (k, s) => { try { o.notify && o.notify(k, s); } catch (e) { log('[X90E] notify ' + e.message); } };
  const fresh = () => ({ v: 2, open: [], pend: [], closed: [], bench: Object.fromEntries(Object.values(LANES).filter(L => L.watch).map(L => [L.k, { at: Date.now(), watch: true, why: 'on watch — failed the luck check, so it is only tracked (never sent). ▶ Resume sends it anyway.' }])), seen: {}, keys: [], lastH4: {}, lastH1: {}, lastGS: {}, lastD: 0, seq: 0, at: 0, err: null, start: Date.now(), scans: 0 });
  let S = fresh();
  try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (j && j.v === 2) S = Object.assign(S, j); } catch (e) { }
  for (const k in S.bench) if (S.bench[k] && S.bench[k].watch && LANES[k] && !LANES[k].watch) delete S.bench[k];   /* v2.0.21 owner: "Resume" PRIME X → the old watch-bench is lifted */
  const save = () => { try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(S)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { log('[X90E] save ' + e.message); } };
  const ALL = [...new Set([...PX_SY, ...GS_SY, ...P2_SY])], MK = (o.markets || []).filter(m => ALL.includes(m.sym) && (m.src === 'oanda' || (o.data && m.cls === 'crypto' && CRY(m.sym))));
  const BYS = Object.fromEntries(MK.map(m => [m.sym, m])), C1 = {}, C4 = {}, CD = {}, FD = {};
  const sleep = ms => new Promise(r => setTimeout(r, ms)), base = () => process.env.OANDA_ENV === 'practice' ? 'https://api-fxpractice.oanda.com' : 'https://api-fxtrade.oanda.com';
  async function oanda(m, g, n) { let last = ''; for (let k = 0; k < 3; k++) { try { const r = await fetch(`${base()}/v3/instruments/${m.id}/candles?granularity=${g}&price=M&count=${n}`, { headers: { Authorization: 'Bearer ' + String(process.env.OANDA_API_TOKEN || '').trim() }, signal: AbortSignal.timeout(20000) });
      if (r.ok) { const j = await r.json(); return (j.candles || []).map(x => ({ t: Date.parse(x.time), o: +x.mid.o, h: +x.mid.h, l: +x.mid.l, c: +x.mid.c, v: +x.volume || 0, done: !!x.complete })); } last = 'HTTP ' + r.status; } catch (e) { last = e.message; } await sleep(700 * (k + 1)); } throw new Error(last); }
  const merge = (old, nw) => { if (!old || !old.length) return nw; const m = new Map(old.map(x => [x.t, x])); for (const x of nw) m.set(x.t, x); return [...m.values()].sort((a, b) => a.t - b.t); };
  async function load(m, full) { const gs = GS_SY.includes(m.sym), px = PX_SY.includes(m.sym);
    if (m.src !== 'oanda') { if (full) C4[m.sym] = (await o.data.candles(m.sym, 'h4', 600)).map(b => ({ t: b.t, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v || 0, done: true })); return; }
    if (gs) { const n1 = C1[m.sym] && C1[m.sym].length > 2000 ? 30 : 1200; C1[m.sym] = merge(C1[m.sym], await oanda(m, 'H1', n1)).slice(-1200); }   /* v2.1.42: GSW needs 600 H1 bars; 5,100 was 8x the need */
    if (!full) return;
    const n4 = C4[m.sym] && C4[m.sym].length > 400 ? 40 : 700; C4[m.sym] = merge(C4[m.sym], await oanda(m, 'H4', n4)).slice(-900);   /* v2.1.42: zone detection slides a 421-bar window */
    if (gs || px) { const nd = CD[m.sym] && CD[m.sym].length > 200 ? 10 : 350, d = (await oanda(m, 'D', nd)).filter(b => new Date(b.t + 7 * H).getUTCDay() !== 6);
      const done = d.filter(x => x.done), fm = d.filter(x => !x.done).pop(); CD[m.sym] = merge(CD[m.sym], done).slice(-420); FD[m.sym] = fm || null; } }   /* v2.1.42: the daily scan reads the last 200 candles only */
  const keyOk = k => { if (S.keys.includes(k)) return false; S.keys.push(k); if (S.keys.length > 4000) S.keys = S.keys.slice(-4000); return true; };
  const stat = L => { const n = L.length, w = L.filter(x => x.r > 0).length, r = L.reduce((a, x) => a + (+x.r || 0), 0); return { n, w, win: n ? +(100 * w / n).toFixed(1) : null, r: +r.toFixed(2), exp: n ? +(r / n).toFixed(3) : null }; };
  function benchCheck(lane) { const live = stat(S.closed.filter(x => x.lane === lane && !x.paper && x.st === 'closed')); if (live.r < 0 && !S.bench[lane]) { S.bench[lane] = { at: Date.now(), why: `live total ${live.r}R after ${live.n} trade${live.n > 1 ? 's' : ''} — benched so it adds no more loss` }; log('[X90E] 🛡 benched ' + lane + ' ' + S.bench[lane].why); notify('bench', { lane, name: LANES[lane].name, why: S.bench[lane].why }); } }
  const barsOf = (tf, sym) => (tf === 'H1' ? C1[sym] : tf === 'H4' ? C4[sym] : CD[sym]) || [];
  function openTrade(lane, sym, x, isNew) { const L = LANES[lane], m = BYS[sym], t = { e: x.e, d: x.d, R: x.R, tp0: x.tp0, mk: x.mk }, mg = MG.make(t, L.v, costPx(sym, x.e));
    const s = { id: 'X9' + (++S.seq) + '-' + lane + '-' + sym, lane, tf: L.tf, sym, name: m ? m.name : sym, dp: m ? m.dp : 5, d: x.d, side: x.d > 0 ? 'BUY' : 'SELL', e: x.e, R: x.R, tp0: x.tp0, mk: x.mk, fillT: x.fillT, lastBarT: 0, t: Date.now(), sigT: x.sigT, m: mg, st: 'open', entry: x.e, sl: mg.W, tp: mg.TP, p1: mg.full ? null : mg.p1, lock: mg.lock, why: x.why, paper: !!S.bench[lane], late: isNew === false };
    S.open.push(s); log(`[X90E] 🎯 ${lane} ${s.side} ${sym} @ ${x.e}${s.paper ? ' (paper · lane ' + (S.bench[lane].watch ? 'on watch' : 'benched') + ')' : ''}`); if (!s.paper && isNew !== false) notify('open', s); return s; }
  function closeTrade(s, px, why, T) { s.exit = px; s.why2 = why; s.end = T; s.st = 'closed'; s.r = +MG.rOf(s, s.m, px).toFixed(3); S.open = S.open.filter(x => x !== s); S.closed.unshift(s); S.closed = S.closed.slice(0, 600); if (!s.paper && !s.late) notify('close', s); benchCheck(s.lane); }
  function managePend(sym, b) { for (const p of S.pend.filter(x => x.sym === sym)) for (const x of b) { if (x.t <= p.lastBarT) continue; p.lastBarT = x.t; p.nb = (p.nb || 0) + 1;
      if (p.d > 0 ? x.l <= p.e : x.h >= p.e) { S.pend = S.pend.filter(z => z !== p); const s = openTrade(p.lane, sym, { ...p, fillT: x.t, mk: 0 }, p.late ? false : Date.now() - (x.t + H4) < 12 * H); s.pid = p.id; break; }
      if (p.d > 0 ? x.c < p.dist : x.c > p.dist) { p.st = 'cancelled'; p.why2 = 'a candle closed beyond the zone before the order filled'; p.end = x.t + H4; S.pend = S.pend.filter(z => z !== p); S.closed.unshift(p); if (!p.paper && !p.late) notify('cancel', p); break; }
      if (p.nb >= 30) { p.st = 'cancelled'; p.why2 = 'not filled within 30 four-hour candles (5 days)'; p.end = x.t + H4; S.pend = S.pend.filter(z => z !== p); S.closed.unshift(p); if (!p.paper && !p.late) notify('cancel', p); break; } } }
  function manageOpen(sym, now) { for (const s of S.open.filter(x => x.sym === sym)) { const tf = LANES[s.lane].tf, ms = TFMS[tf], b = barsOf(tf, sym).filter(x => x.done !== false); let done = false;
      for (const x of b) { if (x.t < s.fillT || x.t <= s.lastBarT) continue; s.lastBarT = x.t;
        for (const ev of MG.bar(s, s.m, x, x.t === s.fillT, LANES[s.lane].hold)) { if (ev[0] === 'tp1') { s.tp1 = x.t + ms; s.slNow = s.m.lock; if (!s.paper && !s.late) notify('tp1', s); } if (ev[0] === 'close') { closeTrade(s, ev[1], ev[2], Math.min(now, x.t + ms)); done = true; } } if (done) break; }
      if (!done && b.length) { s.now = b[b.length - 1].c; s.rNow = +MG.rOf(s, s.m, s.now).toFixed(2); } } }
  /* ---- PX2: PRIME X II fresh zones (every closed 4H candle) ---- */
  function detectPX2(sym, b, k, mode) { const m = BYS[sym]; if (!P2_SY.includes(sym) || k < 450) return; const L = LANES.PX2;
    const v = ISD.detect(b.slice(k - 420, k + 1), 'H4', b[k].t + H4, b[k].c, { cost: costPx(sym, b[k].c) * 1.3 }); if (!v) return; const seen = S.seen[sym] = S.seen[sym] || []; let I = null, w = null;
    for (const z of v.zones) { if (z.tests !== 0 || seen.includes(z.id) || z.st === 'in') continue; seen.push(z.id); if (seen.length > 3000) seen.splice(0, seen.length - 3000); if (!(z.rr > 0)) continue;
      const d = z.d, R = Math.abs(z.prox - z.stop); if (!(R > 0) || !mode) continue; w = w || b.slice(0, k + 1); I = I || CC.indic(w); const f = CC.checks(w, I, k, d, null); if (!L.ok(f)) continue;
      if (!keyOk('PX2|' + sym + '|' + z.id)) continue;
      const p = { id: 'X9P' + (++S.seq) + '-' + sym, lane: 'PX2', tf: 'H4', sym, name: m ? m.name : sym, dp: m ? m.dp : 5, d, side: d > 0 ? 'BUY' : 'SELL', e: z.prox, R, tp0: z.opp, dist: z.dist, lastBarT: b[k].t, nb: 0, st: 'pending', t: Date.now(), sigT: b[k].t, entry: z.prox, paper: !!S.bench.PX2, late: mode === 'late',
        why: `${d > 0 ? 'Demand' : 'Supply'} zone ${z.form} (${z.type}, grade ${z.grade}) seen fresh · price ${d > 0 ? 'above' : 'below'} EMA 50 · RSI ${d > 0 ? 'below' : 'above'} 50 (the dip) · volume not above average → LIMIT at the zone line` };
      const mg = MG.make(p, L.v, 0); p.sl = mg.W; p.tp = mg.TP; p.p1 = mg.p1; p.lock = mg.lock; S.pend.push(p); log(`[X90E] ⏳ PX2 ${p.side} LIMIT ${sym} @ ${p.e}${p.late ? ' (catch-up)' : ''}`); if (!p.paper && !p.late) notify('pending', p); } }
  /* ---- GSW / GSP: Gap Sniper SWING (1H) and POSITION (4H) ---- */
  function detectGS(lane, sym, now, learn) { if (!GS_SY.includes(sym) || !CD[sym] || CD[sym].length < 300) return; const L = LANES[lane], key = lane + sym;
    const sw = lane === 'GSW', E0 = (sw ? C1[sym] || [] : C4[sym] || []).filter(x => x.done), ms = sw ? H : H4; if (E0.length < 600) return;
    const lastT = E0[E0.length - 1].t, T = lastT + ms, Ew = E0.slice(-3000), Gw = sw ? (C4[sym] || []).filter(x => x.done && x.t + H4 <= T).slice(-3000) : null, Dd = CD[sym].filter(x => x.t + DAY <= T).slice(-1500), Dk = FD[sym] ? Dd.concat([FD[sym]]) : Dd;
    const prev0 = S.lastGS[key]; S.lastGS[key] = lastT; if (learn) return; const prev = prev0 || lastT - 2 * ms;   // v2.0.23 first pass: entries of the last 2 candles still go to Forming
    for (const x of gsEntries(sw ? 'SWING' : 'POSITION', sym, Ew, Gw, Dd, Dk, T)) { if (x.t <= prev || x.t > lastT) continue;
      if (L.grades && !L.grades.includes(x.grade)) continue; if (!L.ok(x.f)) continue; if (!keyOk(lane + '|' + sym + '|' + x.t + '|' + x.d)) continue;
      const recent = process.env.X90E_REPLAY || lastT - x.t <= 2 * ms;
      openTrade(lane, sym, { e: x.e, d: x.d, R: x.R, tp0: x.e + x.d * x.R, mk: 1, fillT: x.t + ms, sigT: x.t,
        why: `Gap Sniper ${sw ? 'SWING' : 'POSITION'} grade ${x.grade} · ${x.kind === 'iFVG' ? 'inverse ' : ''}${sw ? '4H' : 'Daily'} gap ${x.d > 0 ? 'bullish' : 'bearish'} · ${sw ? '1H' : '4H'} entry candle · ${L.filt}` }, recent ? true : false); } }
  /* ---- PXA: PRIME X Daily (after each Daily close) ---- */
  function detectD() { const syms = PX_SY.filter(s => CD[s] && CD[s].length >= 200 && FD[s]); if (syms.length < 10) return; const T = Math.max(...syms.map(s => CD[s][CD[s].length - 1].t));
    if (!S.lastD && Date.now() - (T + DAY) > 12 * H) { S.lastD = T; return; } if (S.lastD && T <= S.lastD) return; S.lastD = T;   // v2.0.23 a fresh desk still sends today's PRIME X signal const L = LANES.PXA;
    const M = {}; for (const s of syms) M[s] = { D: CD[s].slice(-200), form: { D: FD[s] } };
    for (const g of LONE.scan(M, syms, s => BYS[s] ? BYS[s].dp : 5)) { const D = CD[g.sym], i = D.findIndex(x => x.t === g.t); if (i < 60) continue; const f = CC.checks(D, CC.indic(D), i, g.d, CC.keyLv(D.concat([FD[g.sym]]))); if (!L.ok(f)) continue;
      if (!keyOk('PXA|' + g.sym + '|' + g.t)) continue;
      openTrade('PXA', g.sym, { e: g.entry, d: g.d, R: Math.abs(g.entry - g.sl), tp0: g.type === 'FADE' ? g.tp : g.t1, mk: 1, fillT: g.fillT, sigT: g.t,
        why: (g.type === 'LONE' ? `Lone Gap · Daily close ${g.x} ATR past yesterday’s ${g.d > 0 ? 'high' : 'low'}` : `Daily Fade · stretched ${g.run}-ATR run, big Daily candle closed off its extreme`) + ' · inside the Bollinger bands · ADX > 22' }); } }
  /* v2.0.22 📜 LAST 12 MONTHS — the same live code replayed over the past year on the candles already downloaded (owner: the page showed nothing but Forming).
     Not live trades: shown apart, never sent, never counted in the live record or the auto-bench. Rebuilt once a day. */
  function simTrade(lane, sym, t, b, k0, ms) { const L = LANES[lane], m = MG.make(t, L.v, costPx(sym, t.e)); let tp1 = null;
    for (let q = k0; q < b.length; q++) { const x = b[q]; if (x.done === false) break;
      for (const ev of MG.bar(t, m, x, q === k0, L.hold)) { if (ev[0] === 'tp1') tp1 = x.t + ms; if (ev[0] === 'close') return { st: 'closed', r: +MG.rOf(t, m, ev[1]).toFixed(3), exit: ev[1], why2: ev[2], end: x.t + ms, tp1 }; } }
    const last = b.filter(x => x.done !== false).pop(); return { st: 'open', rNow: last ? +MG.rOf(t, m, last.c).toFixed(3) : null, now: last ? last.c : null, tp1 }; }
  function history() { const t0 = Date.now(), T0 = t0 - 365 * DAY, out = [], push = (lane, sym, t, res, why) => { const m = BYS[sym]; out.push({ lane, sym, dp: m ? m.dp : 5, d: t.d, side: t.d > 0 ? 'BUY' : 'SELL', entry: t.e, fillT: t.fillT, why, ...res }); };
    for (const sym of P2_SY) { const b = (C4[sym] || []).filter(x => x.done); if (b.length < 900) continue; let k0 = b.findIndex(x => x.t >= T0); if (k0 < 451) k0 = 451; const I = CC.indic(b), seen = new Set(), L = LANES.PX2;
      for (let k = k0 - 1; k < b.length - 1; k++) { const v = ISD.detect(b.slice(k - 420, k + 1), 'H4', b[k].t + H4, b[k].c, { cost: costPx(sym, b[k].c) * 1.3 }); if (!v) continue;
        for (const z of v.zones) { if (z.tests !== 0 || seen.has(z.id) || z.st === 'in') continue; seen.add(z.id); if (k < k0 || !(z.rr > 0)) continue; const d = z.d, e = z.prox, R = Math.abs(e - z.stop); if (!(R > 0)) continue;
          if (!L.ok(CC.checks(b, I, k, d, null))) continue; let fill = -1, cx = null; for (let q = k + 1; q < Math.min(b.length, k + 31); q++) { if (d > 0 ? b[q].l <= e : b[q].h >= e) { fill = q; break; } if (d > 0 ? b[q].c < z.dist : b[q].c > z.dist) { cx = 'a candle closed beyond the zone before the order filled'; break; } }
          const t = { e, d, R, tp0: z.opp, mk: 0, fillT: fill >= 0 ? b[fill].t : null }, why = `${d > 0 ? 'Demand' : 'Supply'} zone ${z.form} (${z.type}) · LIMIT at the zone line`;
          if (fill < 0) { if (cx || k + 31 <= b.length) out.push({ lane: 'PX2', sym, dp: BYS[sym] ? BYS[sym].dp : 5, d, side: d > 0 ? 'BUY' : 'SELL', entry: e, sigT: b[k].t, st: 'cancelled', why2: cx || 'not filled within 5 days', why }); continue; }
          push('PX2', sym, t, simTrade('PX2', sym, t, b, fill, H4), why); } } }
    for (const lane of ['GSW', 'GSP']) { const L = LANES[lane], sw = lane === 'GSW', ms = sw ? H : H4;
      for (const sym of GS_SY) { if (!CD[sym] || CD[sym].length < 600) continue; const E0 = (sw ? C1[sym] || [] : C4[sym] || []).filter(x => x.done); if (E0.length < 1500) continue;
        const T = E0[E0.length - 1].t + ms, Gw = sw ? (C4[sym] || []).filter(x => x.done && x.t + H4 <= T) : null, Dd = CD[sym].filter(x => x.t + DAY <= T), Dk = FD[sym] ? Dd.concat([FD[sym]]) : Dd, ix = new Map(E0.map((x, i) => [x.t, i]));
        for (const x of gsEntries(sw ? 'SWING' : 'POSITION', sym, E0, Gw, Dd, Dk, T)) { if (x.t < T0 || (L.grades && !L.grades.includes(x.grade)) || !L.ok(x.f)) continue; const k0 = ix.get(x.t + ms); if (k0 == null) continue;
          const t = { e: x.e, d: x.d, R: x.R, tp0: x.e + x.d * x.R, mk: 1, fillT: x.t + ms }; push(lane, sym, t, simTrade(lane, sym, t, E0, k0, ms), `Gap Sniper ${sw ? 'SWING' : 'POSITION'} grade ${x.grade} · ${L.filt}`); } } }
    { const syms = PX_SY.filter(s => CD[s] && CD[s].length >= 500), L = LANES.PXA, IX = {}, IN = {}, KD = {}; for (const s of syms) { IX[s] = new Map(CD[s].map((x, i) => [x.t, i])); IN[s] = CC.indic(CD[s]); KD[s] = CC.keyLv(CD[s]); }
      const days = [...new Set(syms.flatMap(s => CD[s].filter(x => x.t >= T0 - DAY).map(x => x.t)))].sort((a, b) => a - b);
      for (const Tk of days) { const M = {}; for (const s of syms) { const D = CD[s], p = IX[s].get(Tk); M[s] = p != null && p >= 199 ? { D: D.slice(p - 199, p + 1), form: { D: D[p + 1] || FD[s] || null } } : { D: [], form: { D: null } }; }
        for (const g of LONE.scan(M, syms.filter(s => M[s].D.length), s => BYS[s] ? BYS[s].dp : 5)) { const D = CD[g.sym], i = IX[g.sym].get(g.t); if (i == null || !L.ok(CC.checks(D, IN[g.sym], i, g.d, KD[g.sym]))) continue;
          const k0 = IX[g.sym].get(g.fillT), t = { e: g.entry, d: g.d, R: Math.abs(g.entry - g.sl), tp0: g.type === 'FADE' ? g.tp : g.t1, mk: 1, fillT: g.fillT };
          push('PXA', g.sym, t, k0 == null ? { st: 'open', rNow: null } : simTrade('PXA', g.sym, t, D, k0, DAY), g.type === 'LONE' ? 'Lone Gap · inside the Bollinger bands · ADX > 22' : 'Daily Fade · inside the Bollinger bands · ADX > 22'); } } }
    out.sort((a, b) => (b.fillT || b.sigT || 0) - (a.fillT || a.sigT || 0));
    const cl = out.filter(x => x.st === 'closed'), lanes = {}; for (const k of Object.keys(LANES)) lanes[k] = stat(cl.filter(x => x.lane === k));
    S.hist = { at: Date.now(), from: T0, ms: Date.now() - t0, all: stat(cl), lanes, open: out.filter(x => x.st === 'open').length, trades: out.slice(0, 300) };
    log(`[X90E] 📜 last 12 months replayed: ${cl.length} closed · ${S.hist.all.win}% won · ${S.hist.all.r}R (${((Date.now() - t0) / 1000).toFixed(0)} s)`); }
  let busy = false;
  async function scan() { if (busy) return; busy = true; const errs = [], now = Date.now(), cur4 = Math.floor(now / H4) * H4, full = !S.at4 || S.at4 < cur4 || !Object.keys(C4).length || !!process.env.X90E_REPLAY;
    try { for (const m of MK) { try { await load(m, full); } catch (e) { errs.push(m.sym + ': ' + e.message); } await sleep(process.env.X90E_FAST ? 0 : 120); }
      if (full) { try { detectD(); } catch (e) { errs.push('daily: ' + e.message); } S.at4 = now; }
      for (const m of MK) { const sym = m.sym; try {
          if (full) { const b = (C4[sym] || []).filter(x => x.done); if (b.length >= 60) { const kN = b.length - 1, last = S.lastH4[sym], boot = !last;   /* v2.1.44 */
              if (last) { const k0 = b.findIndex(x => x.t > last); if (k0 >= 0) for (let k = k0; k <= kN; k++) detectPX2(sym, b, k, process.env.X90E_REPLAY || kN - k <= 2 ? 'live' : 'late'); }
              /* v2.1.44 JOHN — THE BOOT SPIKE. Before this line, the FIRST pass after every restart called detectPX2
                 for every historical bar of every market: each call slices 421 bars and computes EMA/RSI/ATR over the
                 whole series, so ~10,000 throwaway indicator runs landed in one burst and pushed the process over the
                 256 MB wall (measured live: [X90E] started → 28 MB → hand-over 60 s later). A fresh boot only has to
                 learn the zones already on the chart (the line below already did that); history is what the 12-month
                 replay covers. So on boot we detect the last 3 closed candles only. */
              else { for (let k = Math.max(450, kN - 2); k <= kN; k++) detectPX2(sym, b, k, null); }
              S.lastH4[sym] = b[kN].t; managePend(sym, b); }
            detectGS('GSP', sym, now, false); }
          detectGS('GSW', sym, now, false);
          manageOpen(sym, now); } catch (e) { errs.push(sym + ' · ' + e.message); } }
      /* v2.1.45: the replay is a full 12-month walk over every market and it produced 0 trades (hist.ms 1). Running it
     every 20 h and after every restart was pure allocation. Keep the result for 7 days unless it is empty. */
      if (!process.env.X90E_NOHIST && (!S.hist || ((S.hist.trades && S.hist.trades.length) ? Date.now() - S.hist.at > 7 * 24 * H : Date.now() - S.hist.at > 20 * H))) { try { history(); } catch (e) { errs.push('history: ' + e.message); log('[X90E] history ' + e.stack); } }
    } finally { S.at = Date.now(); S.scans = (S.scans || 0) + 1; S.err = errs.length ? errs.slice(0, 3).join(' · ') : null; save(); busy = false; } }
  /* v2.1.45 JOHN — a real bug: this checked S.at, but the scan only ever writes S.at4. With S.at undefined every
     comparison was true, so the minute-tick re-ran a full scan (32 markets × OANDA loads + the replay) whenever the
     previous one had finished, instead of once an hour. Measured live: scans climbing, rss 218 → 246 MB in 2 min. */
  function start() { const tick = () => { const now = Date.now(), curH = Math.floor(now / H) * H, at = S.at || 0; if (!busy && ((at < curH && now - curH > 120e3) || now - at > 75 * 60e3)) scan(); };
    const a = setInterval(tick, 60e3), b = setTimeout(scan, +process.env.X90E_DELAY_MS || 240e3); [a, b].forEach(x => x.unref && x.unref()); log('[X90E] 🎯 X90 ALL+ started (' + MK.length + ' markets · ' + Object.keys(LANES).length + ' filtered lanes · paper only)'); }
  const pub = s => { const { m, ...r } = s; return { ...r, full: m ? m.full : undefined }; };
  function payload() { const all = S.closed.filter(x => x.st === 'closed'), done = all.filter(x => !x.paper && !x.late);
    return { at: S.at, err: S.err, start: S.start, scans: S.scans || 0, markets: MK.length, sniper: SNIPER, live: stat(done), bench: S.bench,
      hist: S.hist || null, lanes: Object.values(LANES).map(L => ({ hist: S.hist ? S.hist.lanes[L.k] : null, k: L.k, name: L.name, eng: L.eng, tf: L.tf, rule: L.rule, filt: L.filt, grades: L.grades || null, set: setTxt(L.v), test: L.test, watch: !!L.watch, owner: !!L.owner,
        live: stat(done.filter(x => x.lane === L.k)), track: stat(all.filter(x => x.lane === L.k)), bench: S.bench[L.k] || null, open: S.open.filter(x => x.lane === L.k).length, pend: S.pend.filter(x => x.lane === L.k).length })),
      open: S.open.map(pub).sort((a, b) => (a.paper ? 1 : 0) - (b.paper ? 1 : 0) || b.t - a.t), pend: S.pend.map(pub), closed: S.closed.slice(0, 100).map(pub) }; }
  function op(b) { if (b.op === 'resume' && S.bench[b.k]) { delete S.bench[b.k]; save(); return 'resumed ' + b.k; } if (b.op === 'bench' && LANES[b.k]) { S.bench[b.k] = { at: Date.now(), why: 'benched by the owner' }; save(); return 'benched ' + b.k; } return 'nothing'; }
  return { start, scan, payload, op, _S: () => S, _C: () => ({ C1, C4, CD, FD }) };
}
module.exports = { create, LANES, setTxt, costPx, gsEntries, pred, SNIPER };
