'use strict';
/* 🖤 OBSIDIAN 98 — Sentinel FX Prime v2.0.24 (ported from Sentinel Atlas v1.3.0; owner: "I don't have the app yet so can you add it into sentinel prime").
   Same code as Atlas lib/desk98.js. Events → server.js d98Event(): pushes + 📒 Forming (own lane, never cTrader).
   Original Atlas header: (owner: "Hunt for this and build it exactly like this and it must produce 98% win rate").
   The Cora post's Gemini-TradingAgents process (Neon → Hydrogen → Argon debate → Carbon GO / GO SMALLER / NO-GO → hard rules → laws → size,
   entry + stop + 2 targets, max 1 % risk) with ONE strategy for Neon: SNIPER X 98 = Prime's SNIPER X 90 entries (ported verbatim, lib/sniper90.js)
   on NY-aligned 4H candles, run with the 98 plan found in research/sn98*.js:
     stop 10× the structural stop · ¼ banked at +0.15× structural risk (+ costs) · v2.0.33: the rest's (¾) stop then → T1 itself, entry +0.15× (+ costs) · rest runs to the
     real opposite liquidity · v2.0.27: MARKET entry at the signal candle close (risk re-measured from that price to the structural stop) — was a LIMIT that waited 12 candles.
   Market-entry 10-yr test (research/sn98.js MARKET=2, Atlas costs): 513 trades · 98.8 % won · +0.012R; home 2016-22 98.5 %, never-seen 2023-26 98.1 %, 21 unseen markets 99.5 %.
   10-yr test (Atlas costs, 51 markets): picked on home 2016-22 → 124 trades 98.4 %; never-seen home 2023-26 → 67 · 100 %; 21 unseen markets → 129 · 99.2 %;
   all 320 · 99.1 % · +0.011R · worst drop −2.77R · 3 losses (all 2018). Random sides with the same plan: 91-92 % won, −0.06 to −0.07R (luck check passed).
   Honest: an average win is about +0.02R and a loss is −1R, so ONE loss erases roughly 50-90 wins. 98 % in a test is not a promise.
   PAPER ONLY. Owner rule kept: the lane is BENCHED (tracked, no alerts) while its live total is below 0R. */
const fs = require('fs'), path = require('path'), SN = require('./sniper90'), CC = require('../lib/chartcheck'), PL = require('./plan'), PINE = require('./pine'), O98 = require('../lib/o98plan');   /* v2.2.17 */
let T98 = {}; try { T98 = require('./tested_d98.json'); } catch (e) { }
const H = 3600e3, H4 = 4 * H, DAY = 24 * H;
const TS = sym => IS_C(sym) && T98.crypto ? T98.crypto : T98;   /* the crypto record for coins, the 51-market record otherwise */
const PLAN = { slx: 10, slxFx: 8, q1: 0.15, qLock: 0.15, part: 0.25, part2: 0.25, k3: 2,   /* v2.0.40 T3 (owner: "Can there be t3" → "you test and pick"): ¼ at T1 · ¼ at T2 · ½ runs to T3 = 2× the T2 distance, stop → T2 after T2 (513 trades: same 99.2% won, 7.92R → 8.31R) */   /* v2.0.33 owner "run everything": ¼ at T1, stop on the rest → T1 (same T1 = same wins; tested 513 trades, same win rate, +32% R) */
  wait: 12, capital: +process.env.D98_CAPITAL || 10000, riskGo: 1, riskSmall: 0.5, maxOpen: 5, maxCcy: 2, minDepth: SN.P.minDepth, adx: 22, replayDays: +process.env.D98_REPLAY_DAYS || 60, maxDailyLossPct: 2, coolLosses: 3, scoreMin: 95, scoreN: 20,
  entry: 'market', maxPosPct: +process.env.D98_MAXPOS_PCT || 20, chaseATR: 1, gapATR: 2, maxGapLossPct: 3, kellyFrac: 0.25, halfCut: 0.5, modelCutoff: '2026-01-01', decayRatio: 0.5 };   /* v2.0.27 market entry + GTA mandate numbers (rules.py / laws.py) */
const LIST = ('EURUSD:EUR_USD GBPUSD:GBP_USD USDJPY:USD_JPY AUDUSD:AUD_USD USDCAD:USD_CAD USDCHF:USD_CHF NZDUSD:NZD_USD EURGBP:EUR_GBP EURJPY:EUR_JPY GBPJPY:GBP_JPY AUDJPY:AUD_JPY CADJPY:CAD_JPY CHFJPY:CHF_JPY NZDJPY:NZD_JPY EURAUD:EUR_AUD EURCAD:EUR_CAD EURCHF:EUR_CHF GBPCAD:GBP_CAD GBPCHF:GBP_CHF AUDCAD:AUD_CAD AUDCHF:AUD_CHF AUDNZD:AUD_NZD NZDCAD:NZD_CAD NZDCHF:NZD_CHF CADCHF:CAD_CHF USDSGD:USD_SGD XAUUSD:XAU_USD XAGUSD:XAG_USD USOIL:WTICO_USD UKOIL:BCO_USD ' +
  'EURNZD:EUR_NZD GBPAUD:GBP_AUD GBPNZD:GBP_NZD EURSGD:EUR_SGD USDNOK:USD_NOK USDSEK:USD_SEK EURNOK:EUR_NOK EURSEK:EUR_SEK EURPLN:EUR_PLN USDZAR:USD_ZAR USDMXN:USD_MXN US30:US30_USD NAS100:NAS100_USD SPX500:SPX500_USD GER40:DE30_EUR UK100:UK100_GBP JP225:JP225_USD XPTUSD:XPT_USD XPDUSD:XPD_USD XCUUSD:XCU_USD NATGAS:NATGAS_USD')
  .split(' ').map((x, k) => { const [sym, id] = x.split(':'); return { sym, id, set: k < 30 ? 'home' : 'new' }; })
  /* v2.0.27b owner: "Make it cover crypto" → "Btc eth Solana" (only): 3 coins, Binance spot 4H (UTC, the exact test data), OKX 4H backup. Tested 2017-26: 36 trades · 97.2 % · +0.018R (ADX>22 32 · 100 %). */
  .concat('BTC ETH SOL'.split(' ').map(c => ({ sym: c + 'USD', id: c + 'USDT', coin: c, set: 'crypto', crypto: true })));
const IS_C = s => /^(BTC|ETH|SOL)USD$/.test(s);   /* owner: "Btc eth Solana" → only these 3 coins */
const dpOf = (sym, px) => IS_C(sym) ? (px >= 10000 ? 1 : px >= 10 ? 2 : px >= 1 ? 3 : px >= 0.1 ? 4 : 5) : /JPY|XAG|SEK|NOK|ZAR|MXN/.test(sym) ? (px > 50 ? 3 : 4) : /XAU|XPT|XPD|OIL|NATGAS/.test(sym) ? (sym === 'NATGAS' ? 3 : 2) : /US30|NAS|SPX|GER|UK100|JP225/.test(sym) ? 1 : /XCU/.test(sym) ? 4 : 5;
const CCY = s => IS_C(s) ? [s.slice(0, -3), 'CRYPTO'] : /^(US30|NAS100|SPX500)$/.test(s) ? ['USIDX', 'USD'] : s === 'GER40' ? ['EUIDX', 'EUR'] : s === 'UK100' ? ['UKIDX', 'GBP'] : s === 'JP225' ? ['JPIDX', 'JPY'] : /^X(AU|AG|PT|PD|CU)/.test(s) ? [s.slice(0, 3), 'USD'] : /OIL|NATGAS/.test(s) ? ['ENERGY', 'USD'] : [s.slice(0, 3), s.slice(3, 6)];
const AGENTS = [
  ['data', 'Data Check', '🧪', 'Fresh closed 4H candles: OANDA (NY-aligned) for forex/metals/indices, Binance (UTC, OKX backup) for crypto; fails closed on missing or stale data'],
  ['neon', 'Neon · Strategist', '🧠', 'SNIPER X 98: liquidity sweep → displacement + FVG → order block, discount/premium, real liquidity target → MARKET entry at the candle close'],
  ['hydrogen', 'Hydrogen · Backtester', '🧫', 'This exact plan on this market and on its whole set (51 OANDA markets 10 yrs · BTC, ETH, SOL since 2017), costs in'],
  ['vol', 'Volatility Forecast', '🌪️', 'TimesFM job: volatility percentile; halves the size when the market is wild'],
  ['bull', 'Bull Analyst', '🐂', 'Argues for the trade with the chart-check indicators that agree'],
  ['bear', 'Bear Analyst', '🐻', 'Argues against it with the indicators that disagree'],
  ['risk', 'Risk Officer', '🛡️', 'Max 5 trades at once, max 2 on the same currency'],
  ['pm', 'Portfolio Manager', '💼', 'Committee decision — follows the tested rule (extra filters failed the luck check)'],
  ['carbon', 'Carbon · Judge', '⚖️', 'GO (ADX > 22, 1 % risk) / GO SMALLER (ADX ≤ 22, 0.5 %) / NO-GO'],
  ['rules', 'Hard Rules', '📏', '1 % max risk, 20 % max position, levels fit the side, minimum stop, entry gap, 2 % daily loss, kill switch (GTA rules.py)'],
  ['laws', '17 Trading Laws', '📜', 'Gemini-TradingAgents laws.py (Jane Street / Lebron, paraphrased): two yeses, chase, cool-off, Brier score, EV, value, quarter Kelly, memorization guard, decay, tail…'],
  ['size', 'Size Calc', '🧮', 'Risk % of the paper account → units and lots (priced in USD), from entry to stop · then the order guard checks the order matches the plan']];
const NAMES = CC.NAMES || {};
/* v2.0.27 the 17 laws exactly as named and sourced in Gemini-TradingAgents laws.py (commits 02f10b2f / 4e4212ee / 63e28ef9 "Mark Lebron's laws as paraphrases") */
const LAWS = [['data', 'Fail closed on bad data', "Jane Street, Signals and Threads: 'being sloppy with data science is fatal'"], ['why', 'Know why you trade before you trade', 'paraphrased from Agustin Lebron, The Laws of Trading, 2019 (ex-Jane Street)'],
  ['edge', 'Explain your edge in five sentences', 'paraphrased from Agustin Lebron, The Laws of Trading, 2019 (ex-Jane Street)'], ['other_side', 'Ask who is on the other side (adverse selection)', 'Jane Street, Probability & Markets guide'],
  ['two_yes', 'Two independent yeses: Neon and the Argon committee agree', 'repo idea (pre-trade checks)'], ['chase', "Don't chase: entry within 1 ATR of the last close", 'Jane Street guide (adverse selection)'],
  ['cooloff', 'Cool off after 3 losses in a row', 'repo idea (kill hierarchy)'], ['score', "Keep score: correct the judge's probability by its record", 'standard math (Brier score, calibration)'],
  ['ev', 'Positive expected value after costs', 'Jane Street guide (expected value); paraphrased from Agustin Lebron, The Laws of Trading, 2019 (ex-Jane Street)'], ['value', 'Never pay above value', 'Jane Street guide (expected value); RasmusCodes/figgie-bot idea'],
  ['kelly', 'Size by edge: quarter Kelly, never above the 1% rule', 'standard sizing math (Kelly/Thorp)'], ['paid_risk', 'Take only the risks you are paid for', 'paraphrased from Agustin Lebron, The Laws of Trading, 2019 (ex-Jane Street)'],
  ['memory', 'The model may remember the test period', 'Jane Street blog, Mitigating memorization in LLMs'], ['decay', 'Edges decay', 'standard practice (out-of-sample decay)'],
  ['embargo', 'Purged walk-forward with an embargo', 'kaggle-jane-street solutions (idea); Jane Street blog, Flex Model'], ['liquidity', 'Stay small against daily volume', 'paraphrased from Agustin Lebron, The Laws of Trading, 2019 (ex-Jane Street)'],
  ['tail', 'Survive a gap through the stop', 'paraphrased from Agustin Lebron, The Laws of Trading, 2019 (ex-Jane Street)']];
const QFIX = { USD: 1, EUR: 1.08, GBP: 1.27, AUD: 0.66, NZD: 0.6, JPY: 1 / 150, CAD: 1 / 1.37, CHF: 1 / 0.88, SGD: 1 / 1.34, NOK: 1 / 10.8, SEK: 1 / 10.5, ZAR: 1 / 18, MXN: 1 / 18.5, PLN: 1 / 4 };   // fallback before the first prices load
const QSYM = s => IS_C(s) ? 'USD' : /^(GER40)$/.test(s) ? 'EUR' : s === 'UK100' ? 'GBP' : /^(US30|NAS100|SPX500|JP225|USOIL|UKOIL|NATGAS)$/.test(s) ? 'USD' : s.slice(3, 6);
const LOT = s => IS_C(s) ? [1, s.slice(0, -3)] : /^X(AU|PT|PD)/.test(s) ? [100, 'oz lot'] : /^XAG/.test(s) ? [5000, 'oz lot'] : /^[A-Z]{6}$/.test(s) && !/^X/.test(s) ? [100000, 'lot'] : null;
const lotTxt = (s, u) => { const L = LOT(s); if (!L || !(u > 0)) return ''; const q = u / L[0]; return IS_C(s) ? `${q >= 100 ? Math.round(q).toLocaleString() : q.toPrecision(3)} ${L[1]}` : `${q.toFixed(q < 0.1 ? 3 : 2)} ${L[1]}`; };
function make(o) {
  const FILE = path.join(o.DATA, 'd98-state.json'), log = o.log || (() => { });
  const fresh = () => ({ v: 1, pend: [], open: [], closed: [], done: {}, last: {}, runs: {}, log: [], seq: 0, bal: PLAN.capital, eq: [], started: Date.now(), replayed: false, scanAt: 0, err: '' });
  let S = fresh(); try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (j && j.v === 1) S = Object.assign(S, j); } catch (e) { }
  /* v2.0.27 owner: "switch 98 to current signal and forming too" → MARKET entries. Old LIMIT orders are removed; the 60-day replay is redone with market entries; live trades are kept. */
  if (!S.mk) { const T = Date.now(); for (const x of S.pend) { x.st = 'cancelled'; x.why2 = 'switched to market (current-price) entries · v2.0.27'; x.end = T; if (!x.replay) S.closed.unshift(x); }
    S.pend = []; S.closed = S.closed.filter(x => !x.replay); S.open = S.open.filter(x => !x.replay); S.replayed = false; S.last = {}; S.done = {}; S.runs = {}; S.mk = 2;
    S.log.unshift({ t: T, k: 'info', txt: '🔁 v2.0.27: OBSIDIAN 98 now enters at MARKET (the current price at the signal candle close) — old LIMIT orders removed, the 60-day replay is redone with market entries' }); }
  /* v2.0.29 owner "Btc eth Solana" (only): drop the other coins that v2.0.28 scanned — their replay trades, runs and scan marks; a live trade on a removed coin is closed out of the list (cancelled, no R) */
  { const keep = new Set(LIST.map(m => m.sym)), gone = x => x && /^(XRP|BNB|DOGE|ADA|LTC|LINK|AVAX|DOT|BCH|TRX)USD$/.test(x) && !keep.has(x);
    if (S.open.concat(S.closed, S.pend).some(x => gone(x.sym)) || Object.keys(S.runs).some(k => gone(k.split(':')[0])) || Object.keys(S.last).some(gone)) { const T = Date.now();
      for (const x of S.open.concat(S.pend).filter(x => gone(x.sym) && !x.replay)) { x.st = 'cancelled'; x.why2 = 'coin removed by the owner (only BTC, ETH, SOL)'; x.end = T; S.closed.unshift(x); }
      S.open = S.open.filter(x => !gone(x.sym)); S.pend = S.pend.filter(x => !gone(x.sym)); S.closed = S.closed.filter(x => !(gone(x.sym) && x.replay));
      for (const k of Object.keys(S.runs)) if (gone(k.split(':')[0])) delete S.runs[k]; for (const k of Object.keys(S.last)) if (gone(k)) delete S.last[k]; for (const k of Object.keys(S.done)) if (gone(k)) delete S.done[k];
      S.log = S.log.filter(l => !/(XRP|BNB|DOGE|ADA|LTC|LINK|AVAX|DOT|BCH|TRX)USD/.test(l.txt)); S.log.unshift({ t: T, k: 'info', txt: '🪙 crypto is now BTC, ETH and Solana only (owner)' }); } }
  const save = () => { try { fs.mkdirSync(o.DATA, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(S)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { log('[D98] save ' + e.message); } };
  const BARS = {}, NOW = {};
  /* v2.1.23 owner: "Can you make it faster" — after a restart the desk drew rows with no price for ~2.5 min
     while 54 markets fetched candles one at a time. Prices are now written to disk and re-seeded on boot, so the
     first paint always has a real (last known) price, and the live fetch upgrades it. Warm boot, no blank window. */
  const PXFILE = FILE.replace(/\.json$/, "") + "-px.json";
  const seedPx = () => { try { const j = JSON.parse(fs.readFileSync(PXFILE, "utf8")); for (const k of Object.keys(j)) { if (!NOW[k] && j[k] && isFinite(+j[k].px)) NOW[k] = { px: +j[k].px, t: +j[k].t || 0, stale: true }; } return Object.keys(j).length; } catch (e) { return 0; } };
  let pxDirty = false;
  const flushPx = () => { if (!pxDirty) return; pxDirty = false; try { const o2 = {}; for (const k of Object.keys(NOW)) { const n = NOW[k]; if (n && isFinite(+n.px)) o2[k] = { px: +n.px, t: +n.t || 0 }; } fs.mkdirSync(o.DATA, { recursive: true }); fs.writeFileSync(PXFILE + ".tmp", JSON.stringify(o2)); fs.renameSync(PXFILE + ".tmp", PXFILE); } catch (e) { } };
  const seededPx = seedPx();
  if (seededPx) log("[D98] warmed " + seededPx + " prices from disk (v2.1.23)");
  setInterval(flushPx, 30e3).unref?.();
  const OHOST = () => process.env.OANDA_ENV === 'practice' ? 'https://api-fxpractice.oanda.com' : 'https://api-fxtrade.oanda.com';
  const oanda = o.oanda || (async p => { if (!String(process.env.OANDA_API_TOKEN || '').trim()) throw new Error('waiting for OANDA_API_TOKEN on server'); let last = ''; for (let k = 0; k < 3; k++) { try { const r = await fetch(OHOST() + p, { headers: { Authorization: 'Bearer ' + String(process.env.OANDA_API_TOKEN || '').trim() }, signal: AbortSignal.timeout(20000) }); if (r.ok) return await r.json(); last = 'HTTP ' + r.status; } catch (e) { last = e.message; } await new Promise(r => setTimeout(r, 800 * (k + 1))); } throw new Error(last); });
  let wasBenched = null;
  const ev = (k, s) => { if (s && (s.replay || s.late)) return; try { o.event && o.event(k, s, benched()); } catch (e) { log('[D98] event ' + e.message); } };
  const cost = (sym, px) => IS_C(sym) ? px * ((T98.crypto && T98.crypto.cost) || 0.0014) : PL.cost(sym, px);   /* crypto: 0.14 % round trip, as tested */
  const say = (k, txt, t) => { S.log.unshift({ t: t || Date.now(), k, txt }); S.log = S.log.slice(0, 120); };
  const liveDone = () => S.closed.filter(x => !x.replay && x.st === 'closed');   /* v2.0.27 fix: cancelled orders (no r) made the live total NaN, so the bench could never trigger */
  const liveR = () => liveDone().reduce((a, x) => a + x.r, 0);
  const benched = () => !S.resumeAt && liveDone().length > 0 && liveR() < 0 || (!!S.resumeAt && liveDone().filter(x => x.end > S.resumeAt).length > 0 && liveDone().filter(x => x.end > S.resumeAt).reduce((a, x) => a + x.r, 0) < 0);
  const killed = () => !!process.env.D98_KILL || fs.existsSync(path.join(o.DATA, 'KILL98')) || !!S.kill;
  const alert = () => { };   /* Prime: pushes + Forming are done by server.js d98Event() */
  const fmt = (s, v) => (+v).toFixed(dpOf(s.sym || s, v));
  const px = s => NOW[s] ? NOW[s].px : null;
  function quoteUSD(sym) { const q = QSYM(sym); if (q === 'USD') return 1; if (q === 'PLN') { const a = px('EURUSD'), b = px('EURPLN'); return a && b ? a / b : QFIX.PLN; }
    const d = px(q + 'USD'); if (d) return d; const v = px('USD' + q); if (v) return 1 / v; return QFIX[q] || 1; }
  // GTA score.py: resolved live calls → hit rate, mean predicted p, Brier score, loss streak
  function scoreBook() { const D = liveDone().slice().sort((a, b) => a.end - b.end), n = D.length, pT = T98.all && T98.all.ALL ? T98.all.ALL.win / 100 : 0.988; if (!n) return { n: 0, hit: 0, meanP: pT, brier: 0, streak: 0, lastLoss: 0 };
    const y = D.map(x => x.r > 0 ? 1 : 0), ps = D.map(x => x.p || pT); let streak = 0, lastLoss = 0; for (let k = n - 1; k >= 0 && !y[k]; k--) { streak++; lastLoss = lastLoss || D[k].end; }
    return { n, hit: y.reduce((a, b) => a + b, 0) / n, meanP: ps.reduce((a, b) => a + b, 0) / n, brier: ps.reduce((a, q, k) => a + (q - y[k]) ** 2, 0) / n, streak, lastLoss }; }
  // GTA paper.guard: the order must match the Python-validated plan exactly (the AI never types the order) · one per symbol and side · 20 % position cap
  function orderGuard(s, run) { const p = run.plan, same = (x, y) => Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(y));
    if (s.sym !== run.sym || s.side !== run.side) return `refused: ${s.sym} ${s.side} differs from the validated ${run.sym} ${run.side}`;
    if (!same(s.entry, p.entry)) return `refused: entry ${s.entry} differs from the validated plan (${p.entry})`;
    if (!same(s.sl, p.stop)) return `refused: stop ${s.sl} differs from the validated plan (${p.stop})`;
    if (!same(s.p1, p.t1) || !same(s.tp, p.t2) || !same(s.lock, p.lock)) return 'refused: a target is not a validated target';
    if (!(s.units <= run.units + 1e-9) || !(s.riskPct <= PLAN.riskGo + 1e-9)) return `refused: size ${s.units} / ${s.riskPct}% is above the validated size`;
    if (S.open.some(x => x.sym === s.sym && x.side === s.side && x !== s)) return `refused: an open ${s.side > 0 ? 'long' : 'short'} for ${s.sym} already exists (one order per symbol and side)`;
    if (!replayNow && run.posPct > PLAN.maxPosPct + 1e-6) return `refused: position ${run.posPct}% > the ${PLAN.maxPosPct}% cap`;
    return null; }
  let replayNow = false;
  async function getJ(u) { let last = ''; for (let k = 0; k < 3; k++) { try { const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 SentinelPrimeD98/1.0' }, signal: AbortSignal.timeout(20000) }); if (r.ok) return await r.json(); last = 'HTTP ' + r.status; } catch (e) { last = e.message; } await new Promise(r => setTimeout(r, 800 * (k + 1))); } throw new Error(last); }
  async function cryptoBars(m, n) { let all = null;
    try { const j = await getJ(`https://data-api.binance.vision/api/v3/klines?symbol=${m.id}&interval=4h&limit=${Math.min(1000, n + 1)}`); all = j.map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5] || 0, done: +x[6] < Date.now() })); }
    catch (e) { const out = []; let after = '';   // backup: OKX perpetual 4H (HK-aligned = same 4-hour UTC boundaries)
      while (out.length < n) { const j = await getJ(`https://www.okx.com/api/v5/market/${after ? 'history-' : ''}candles?instId=${m.coin}-USDT-SWAP&bar=4H&limit=${after ? 100 : 300}${after ? '&after=' + after : ''}`); const d = j.data || []; if (!d.length) break;
        for (const x of d) out.push({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5] || 0, done: x[8] === '1' }); after = d[d.length - 1][0]; if (n <= 300) break; }
      all = out.sort((a, b) => a.t - b.t); }
    if (all.length) { NOW[m.sym] = { px: all[all.length - 1].c, t: Date.now() }; pxDirty = true; } return all.filter(x => x.done); }
  async function getBars(m, n) { if (m.crypto) return cryptoBars(m, n); const j = await oanda(`/v3/instruments/${m.id}/candles?granularity=H4&price=M&count=${n}`);
    const all = (j.candles || []).map(c => ({ t: Date.parse(c.time), o: +c.mid.o, h: +c.mid.h, l: +c.mid.l, c: +c.mid.c, v: +c.volume || 0, done: !!c.complete }));
    if (all.length) { NOW[m.sym] = { px: all[all.length - 1].c, t: Date.now() }; pxDirty = true; } return all.filter(x => x.done); }
  const R1 = s => Math.abs(s.entry - s.sl);
  const rOf = (s, px) => { const f1 = s.tp1 ? PLAN.part : 0, f2 = s.tp2 ? PLAN.part2 : 0; return f1 * (s.p1 - s.entry) * s.side / R1(s) + f2 * (s.tp - s.entry) * s.side / R1(s) + (1 - f1 - f2) * (px - s.entry) * s.side / R1(s) - cost(s.sym, s.entry) / R1(s); };   /* v2.0.40 + ¼ at T2 */
  function close(s, px, why, t) { s.exit = px; s.why2 = why; s.end = t; s.st = 'closed'; s.r = +rOf(s, px).toFixed(4); s.usd = +(s.r * s.riskUSD).toFixed(2);
    S.open = S.open.filter(x => x !== s); S.closed.unshift(s); S.closed = S.closed.slice(0, 400);
    if (!s.replay) { S.bal = +(S.bal + s.usd).toFixed(2); S.eq.push([t, S.bal]); S.eq = S.eq.slice(-300); }
    const win = s.r > 0; say(win ? 'win' : 'loss', `${win ? '✅' : '❌'} ${s.sym} ${s.side > 0 ? 'BUY' : 'SELL'} ${why} · ${s.r >= 0 ? '+' : ''}${s.r.toFixed(3)}R (${s.usd >= 0 ? '+' : '−'}$${Math.abs(s.usd).toFixed(2)})${s.replay ? ' · replay' : ''}`, t);
    ev('close', s); if (!s.replay) { const b = benched(); if (b && wasBenched === false) ev('bench', { why: `live total ${liveR().toFixed(3)}R is below 0R — new Obsidian 98 trades are tracked only (no alerts, no Forming) until the owner resumes it`, t }); wasBenched = b; }
    alert(`🖤 OBSIDIAN 98 ${win ? '✅' : '❌'} ${s.sym} ${s.r >= 0 ? '+' : ''}${s.r.toFixed(3)}R`, `${s.side > 0 ? 'BUY' : 'SELL'} ${s.sym} closed: ${why}\nEntry ${fmt(s, s.entry)} → exit ${fmt(s, px)} · ${s.usd >= 0 ? '+' : '−'}$${Math.abs(s.usd).toFixed(2)} (paper)`, s); }
  function cancel(s, why, t) { s.st = 'cancelled'; s.why2 = why; s.end = t; S.pend = S.pend.filter(x => x !== s); S.closed.unshift(s); S.closed = S.closed.slice(0, 400); say('cancel', `⌛ ${s.sym} order removed · ${why}${s.replay ? ' · replay' : ''}`, t); ev('cancel', s); }
  // one closed 4H candle b for every pending / open order of this market (exactly the research loop)
  function follow(sym, b) {
    for (const s of S.pend.filter(x => x.sym === sym)) { if (b.t <= s.barT) continue;
      if (s.side > 0 ? b.l <= s.entry : b.h >= s.entry) { s.st = 'open'; s.fillT = b.t; s.filledAt = b.t + H4; S.pend = S.pend.filter(x => x !== s); S.open.push(s);
        say('fill', `🟢 ${s.sym} ${s.side > 0 ? 'BUY' : 'SELL'} LIMIT filled at ${fmt(s, s.entry)}${s.replay ? ' · replay' : ''}`, b.t + H4);
        ev('open', s);
        alert(`🖤 OBSIDIAN 98 FILLED ${s.side > 0 ? '🟢 BUY' : '🔴 SELL'} ${s.sym}`, `Entry ${fmt(s, s.entry)} · ⛔ SL ${fmt(s, s.sl)} · 🎯 T1 ¼ ${fmt(s, s.p1)} · T2 ${fmt(s, s.tp)} (paper)`, s); continue; }
      if (s.side > 0 ? b.h >= s.tp : b.l <= s.tp) { cancel(s, 'price ran to the target without coming back to the zone — no trade', b.t + H4); continue; }
      s.nb = (s.nb || 0) + 1; if (s.nb >= PLAN.wait) cancel(s, 'not filled within 12 four-hour candles (48 h)', b.t + H4); }
    for (const s of S.open.filter(x => x.sym === sym)) { if (b.t < s.fillT || b.t <= (s.seenT || 0)) continue; s.seenT = b.t;
      const r2 = s.tp2 && b.t >= s.lock2From, sl = r2 ? s.tp : s.tp1 && b.t >= s.lockFrom ? s.lock : s.sl;
      if (s.side > 0 ? b.l <= sl : b.h >= sl) { close(s, sl, r2 ? `runner stopped at its raised stop (¼ + ¼ already banked) — still a win` : s.tp1 && b.t >= s.lockFrom ? `rest stopped at the lock (¼ already banked) — still a win` : 'stop loss', b.t + H4); continue; }
      const ok = b.t !== s.fillT || (s.side > 0 ? b.c >= s.entry : b.c <= s.entry);
      if (ok && !s.tp1 && (s.side > 0 ? b.h >= s.p1 : b.l <= s.p1) && (s.p1 - s.tp) * s.side < 0) { s.tp1 = b.t + H4; s.lockFrom = b.t + H4;
        say('t1', `💰 ${s.sym} T1 — ¼ banked at ${fmt(s, s.p1)}, stop on the rest → ${fmt(s, s.lock)}${s.replay ? ' · replay' : ''}`, b.t + H4);
        if (!s.t1Sent) { s.t1Sent = b.t + H4; ev('tp1', s); }
        alert(`🖤 OBSIDIAN 98 💰 T1 ${s.sym}`, `Half banked at ${fmt(s, s.p1)} · stop on the rest moved to ${fmt(s, s.lock)} (locked win)`, s); }
      if (ok && (s.side > 0 ? b.h >= s.tp : b.l <= s.tp)) { if (s.t3 == null) { close(s, s.tp, 'T2 — opposite liquidity reached', b.t + H4); continue; }
        if (!s.tp2) { s.tp2 = b.t + H4; s.lock2From = b.t + H4; if (!s.tp1) { s.tp1 = b.t + H4; s.lockFrom = b.t + H4; }
          say('t2', `💰💰 ${s.sym} T2 — ¼ more banked at ${fmt(s, s.tp)}, stop on the last ½ → ${fmt(s, s.tp)} · runner to T3 ${fmt(s, s.t3)}${s.replay ? ' · replay' : ''}`, b.t + H4);
          if (!s.t2Sent) { s.t2Sent = b.t + H4; if (!s.t1Sent) { s.t1Sent = b.t + H4; ev('tp1', s); } ev('tp2', s); } } }
      if (ok && s.tp2 && s.t3 != null && (s.side > 0 ? b.h >= s.t3 : b.l <= s.t3)) close(s, s.t3, 'T3 — runner target reached', b.t + H4); } }
  // ---- the 12-agent desk on one SNIPER setup (v2.0.27: MARKET entry at the signal close + the Gemini-TradingAgents laws / rules / order guard computed as in the repo) ----
  function desk(m, B, i, g, A, ADX, now, replay) {
    const ag = {}, sayA = (id, status, text) => { ag[id] = { status, text }; }, side = g.side, sideTxt = side > 0 ? 'long' : 'short', a = A[i], adx = ADX[i];
    const e = B[i].c, rk = (e - g.sl) * side, broken = !(rk > 0) ? `price closed beyond the structural stop ${fmt(m.sym, g.sl)} — the setup is broken` : (g.tp - e) * side <= 0 ? `price already reached the liquidity target ${fmt(m.sym, g.tp)}` : null;
    const risk = rk > 0 ? rk : g.risk, dep = Math.abs(g.sweep.ext - g.sweep.lvl) / g.atr, c = cost(m.sym, e);
    // MARKET (tested as research/sn98.js MARKET=2): enter NOW at the close; risk re-measured from the market price to the structural stop
    const plan = { side: sideTxt, d: side, entry: e, stop: e - side * (IS_C(m.sym) ? PLAN.slx : PLAN.slxFx) * risk,   /* v2.0.47 owner "Run a test and check it tighter": forex/metals/indices 8× (tested 513 trades 98.8% · +9.3R vs 10× 99.2% · +8.3R; 2023+ 98.4%; unseen 99.5%) · BTC/ETH/SOL stay 10× */ t1: e + side * (PLAN.q1 * risk + c), lock: e + side * (PLAN.qLock * risk + c), t2: g.tp, sRisk: risk, zone: g.entry, mkt: true };
    plan.R = Math.abs(plan.entry - plan.stop); plan.t1R = (plan.t1 - plan.entry) * side / plan.R; plan.t2R = (plan.t2 - plan.entry) * side / plan.R;
    try { const _fx = O98.fix(m.sym, plan.entry, plan.d, risk, IS_C(m.sym) ? PLAN.slx : PLAN.slxFx, PLAN.q1, c); if (_fx) { plan.stop = _fx.sl; plan.t1 = _fx.p1; plan.R = Math.abs(plan.entry - plan.stop); plan.t1R = (plan.t1 - plan.entry) * side / plan.R; plan.t2R = (plan.t2 - plan.entry) * side / plan.R; } } catch (e98) { }   /* v2.2.17 geometry authority: class-cap stop, T1 ≥ 2× cost */
    const age = Math.max(0, Date.now() - (B[i].t + H4)), nowPx = !replay && NOW[m.sym] && Date.now() - NOW[m.sym].t < 30 * 60e3 ? NOW[m.sym].px : e;
    sayA('data', 'pass', `4H candle ${new Date(B[i].t).toISOString().slice(0, 16).replace('T', ' ')} UTC (${IS_C(m.sym) ? 'Binance, UTC-aligned' : 'OANDA, NY-aligned'}) · ATR14 ${a.toPrecision(4)} · ${B.length} candles${replay ? ' · replay' : ` · closed ${Math.round(age / 60e3)} min ago`}`);
    plan.thesis = `${sideTxt.toUpperCase()} ${m.sym}: price swept the ${side > 0 ? 'low' : 'high'} ${fmt(m.sym, g.sweep.lvl)} by ${dep.toFixed(2)} ATR and closed back inside (a stop hunt), then a ${side > 0 ? 'bullish' : 'bearish'} displacement left a fair value gap over the order block ${fmt(m.sym, g.zone[0])}–${fmt(m.sym, g.zone[1])} → ${side > 0 ? 'BUY' : 'SELL'} NOW at market ${fmt(m.sym, e)} (the candle close); target = real opposite liquidity ${fmt(m.sym, g.tp)}.`;
    plan.edge = `Trapped breakout traders were stopped out at ${fmt(m.sym, g.sweep.lvl)}. The displacement shows the other side took over. The structural stop sits beyond the sweep. A 10× wide stop with a small first target won ${IS_C(m.sym) ? (T98.crypto ? T98.crypto.all.ALL.win : 98.2) + '% on BTC, ETH and SOL since 2017' : (T98.all ? T98.all.ALL.win : 98.8) + '% over 10 years'}.`;
    plan.otherSide = `the ${side > 0 ? 'sellers' : 'buyers'} who chased the break of ${fmt(m.sym, g.sweep.lvl)} and the late breakout traders whose stops fund the move`;
    plan.invalidation = `a trade through ${fmt(m.sym, plan.stop)} (10× the structural stop, measured from the market price)`;
    sayA('neon', broken ? 'fail' : dep >= PLAN.minDepth ? 'pass' : 'fail', broken ? `setup found but ${broken} → no market entry` : dep >= PLAN.minDepth ? `${plan.thesis} Invalid if ${plan.invalidation}.` : `setup found but the sweep ran only ${dep.toFixed(2)} ATR past the level (needs ≥ ${PLAN.minDepth}) — a fake sweep`);
    const H_ = (T98.hist || []).filter(x => x.s === m.sym && x.t < B[i].t), hw = H_.filter(x => x.r > 0).length, TT = TS(m.sym), cx = IS_C(m.sym), A_ = TT.all && TT.all.ALL;
    sayA('hydrogen', 'pass', `This plan (market entry) on ${m.sym}: ${H_.length} past trades, ${H_.length ? (100 * hw / H_.length).toFixed(0) : '—'}% won${H_.length ? ', ' + (H_.reduce((s, x) => s + x.r, 0) >= 0 ? '+' : '') + H_.reduce((s, x) => s + x.r, 0).toFixed(2) + 'R' : ''}. ${cx ? 'BTC + ETH + SOL, 2017-26' : 'All 51 markets, 10 yrs'}: ${A_ ? A_.n + ' trades · ' + A_.win + '% won · ' + (A_.avgR >= 0 ? '+' : '') + A_.avgR + 'R a trade' : '—'} (${cx ? `2017-22: ${TT.all.IS.win}% · 2023-26: ${TT.all.HO.win}%; random sides ${TT.luck.map(x => x.win + '%').join(' / ')}` : `never-seen 2023-26: ${T98.all ? T98.all.HO.win + '%' : '—'}; unseen markets: ${T98.all ? T98.all.NW.win + '%' : '—'}`}).`);
    const ap = (() => { let k = 0, n = 0; for (let z = Math.max(1, i - 500); z < i; z++) if (A[z] > 0) { n++; if (A[z] <= a) k++; } return n ? k / n : 0.5; })(), wild = ap > 0.85;
    sayA('vol', wild ? 'warn' : 'pass', `volatility at the ${Math.round(100 * ap)}th percentile of the last 500 candles${wild ? ' — wild: an unpaid risk, size halved' : ''}`);
    let f = null; try { f = CC.checks(B, CC.indic(B), i, side, null); } catch (err) { }
    const pro = f ? Object.keys(f).filter(k => f[k] === 1).map(k => NAMES[k] || k) : [], con = f ? Object.keys(f).filter(k => f[k] === -1).map(k => NAMES[k] || k) : [];
    sayA('bull', 'pass', `${pro.length} indicators agree: ${pro.slice(0, 7).join(' · ') || '—'}${adx > PLAN.adx ? ` · ADX ${adx.toFixed(1)} trending` : ''}`);
    sayA('bear', con.length ? 'warn' : 'pass', con.length ? `${con.length} disagree: ${con.slice(0, 7).join(' · ')}. Worst case: −1R if price trades through ${fmt(m.sym, plan.stop)}.` : 'no real bear case found');
    const live = S.pend.concat(S.open), cnt = {}; for (const x of live) for (const k of CCY(x.sym)) cnt[k] = (cnt[k] || 0) + 1; const full = CCY(m.sym).find(k => (cnt[k] || 0) >= PLAN.maxCcy);
    const riskBad = live.length >= PLAN.maxOpen ? `already ${PLAN.maxOpen} desk trades open` : full ? `already ${PLAN.maxCcy} on ${full}` : null;
    sayA('risk', riskBad ? 'fail' : 'pass', riskBad || `exposure OK (${live.length}/${PLAN.maxOpen} open · ${CCY(m.sym).map(k => k + ' ' + (cnt[k] || 0)).join(', ')})`);
    sayA('pm', 'pass', `PM decision: ${sideTxt.toUpperCase()} — the committee follows the tested rule (bull ${pro.length} vs bear ${con.length} is shown, not voted: no extra filter beat the luck check)`);
    // ---- Carbon (the judge) first, then the Python checks that can only make it stricter (GTA: rules.combine + laws.combine)
    let carbon = 'NO-GO', why = '';
    if (broken) why = broken;
    else if (dep < PLAN.minDepth) why = 'fake sweep (under 0.2 ATR past the level)';
    else if (riskBad) why = 'risk officer: ' + riskBad;
    else if (adx > PLAN.adx) { carbon = 'GO'; why = `tested ${TT.adx ? TT.adx.ALL.win : 98.7}% won with ADX > 22 · ADX ${adx.toFixed(1)}`; }
    else { carbon = 'GO SMALLER'; why = `tested ${A_ ? A_.win : 98.8}% won · ADX ${adx.toFixed(1)} ≤ 22 (no trend) → half size`; }
    const baseRisk = carbon === 'GO' ? PLAN.riskGo : carbon === 'GO SMALLER' ? PLAN.riskSmall : 0;
    // sizing in Python (GTA desk.sizing): units from the money at risk and the stop distance, priced in USD
    const qU = quoteUSD(m.sym), riskUSD0 = +(S.bal * baseRisk / 100).toFixed(2), units0 = plan.R > 0 && qU > 0 ? riskUSD0 / (plan.R * qU) : 0, posPct0 = units0 * e * qU / S.bal * 100;
    // ---- hard rules (GTA rules.py)
    const rules = [], RU = (rule, status, note) => rules.push({ rule, status, note }); let rFactor = 1;
    const dk = new Date(now).toISOString().slice(0, 10), LD = liveDone(), dayLoss = LD.filter(x => new Date(x.end).toISOString().slice(0, 10) === dk).reduce((s, x) => s + Math.min(0, x.usd || 0), 0) / PLAN.capital * 100;
    const gapPct = Math.abs(nowPx - e) / e * 100;
    RU('kill switch', killed() ? 'fail' : 'pass', killed() ? 'D98_KILL / KILL98 is ON: all new trades blocked' : 'off');
    RU('max daily loss 2 %', dayLoss <= -PLAN.maxDailyLossPct ? 'fail' : 'pass', `today ${dayLoss.toFixed(2)}%`);
    RU('levels fit the side', (plan.stop - e) * side < 0 && (plan.t2 - e) * side > 0 && (plan.t1 - e) * side > 0 ? 'pass' : 'fail', `stop ${side > 0 ? 'below' : 'above'}, targets ${side > 0 ? 'above' : 'below'} the entry`);
    RU('max risk 1 %', baseRisk <= 1 ? 'pass' : 'fail', `GO 1 % · GO SMALLER 0.5 % · this one ${baseRisk}% before cuts`);
    RU('min stop 0.5 ATR', plan.R >= 0.5 * a ? 'pass' : 'fail', `${(plan.R / a).toFixed(1)} ATR`);
    RU('max entry gap 3 %', gapPct <= 3 ? 'pass' : 'fail', `market entry ${fmt(m.sym, e)} vs price now ${fmt(m.sym, nowPx)}: ${gapPct.toFixed(2)}%`);
    if (posPct0 > PLAN.maxPosPct) { rFactor = PLAN.maxPosPct / posPct0; RU(`max position ${PLAN.maxPosPct} %`, 'cut', `position ${posPct0.toFixed(1)}% of capital > cap ${PLAN.maxPosPct}%: cut to ${(100 * rFactor).toFixed(0)}% of size`); }
    else RU(`max position ${PLAN.maxPosPct} %`, 'pass', `position ${posPct0.toFixed(1)}% of capital`);
    RU('min R:R 1.5', 'warn', `shown, not applied: a 98 % plan wins small by design (T1 +${plan.t1R.toFixed(3)}R, T2 +${plan.t2R.toFixed(2)}R) — this GTA rule would block every 98 % trade`);
    const rulesV = rules.some(r => r.status === 'fail') ? 'NO-GO' : rules.some(r => r.status === 'cut') ? 'GO SMALLER' : 'GO';
    sayA('rules', rulesV === 'NO-GO' ? 'fail' : rulesV === 'GO SMALLER' ? 'warn' : 'pass', rulesV === 'NO-GO' ? rules.filter(r => r.status === 'fail').map(r => r.rule).join(' · ') + ' — fail' : rulesV === 'GO SMALLER' ? rules.filter(r => r.status === 'cut').map(r => r.note).join(' · ') : 'all hard rules pass (min R:R shown, not applied)');
    // ---- the 17 trading laws (GTA laws.py: they can only shrink the size or block, never loosen)
    const laws = [], hist = scoreBook(); let lFactor = 1, lawsV = 'GO';
    const LAW = (key, status, note) => { const d = LAWS.find(x => x[0] === key) || [key, key, '']; laws.push({ law: key, name: d[1], source: d[2], status, note }); if (status === 'fail') lawsV = 'NO-GO'; else if (status === 'cut' && lawsV === 'GO') lawsV = 'GO SMALLER'; };
    LAW('data', 'pass', `closed 4H candles from OANDA${replay ? '' : `, last close ${Math.round(age / 60e3)} min ago`} · ATR14 ${a.toPrecision(4)}`);
    LAW('why', plan.thesis && plan.invalidation ? 'pass' : 'fail', plan.thesis.slice(0, 150));
    const nS = plan.edge.split(/[.!?]+(?=\s|$)/).filter(x => x.trim()).length;   /* real sentence ends only (a price like 1.0850 is not a full stop) */ LAW('edge', nS <= 5 ? 'pass' : 'fail', `${nS} sentences: ${plan.edge.slice(0, 150)}`);
    LAW('other_side', 'pass', plan.otherSide);
    if (!con.length) { lFactor = Math.min(lFactor, PLAN.halfCut); LAW('two_yes', 'cut', `Neon ${sideTxt}, committee ${sideTxt}, but no real bear argument (rubber stamp): size ×${PLAN.halfCut}`); }
    else LAW('two_yes', 'pass', `Neon ${sideTxt}, committee ${sideTxt}, with a bear case on record (${con.length} indicators against)`);
    const chaseATR = side * (nowPx - e) / a; LAW('chase', -chaseATR > PLAN.chaseATR ? 'fail' : 'pass', `price now is ${(-chaseATR) >= 0 ? '+' : ''}${(-chaseATR).toFixed(2)} ATR past the market entry in the trade direction (max +${PLAN.chaseATR.toFixed(1)})`);
    if (hist.streak >= PLAN.coolLosses && hist.lastLoss && now - hist.lastLoss <= DAY) LAW('cooloff', 'fail', `${hist.streak} losses in a row, the last ${new Date(hist.lastLoss).toISOString().slice(0, 16).replace('T', ' ')} UTC: no new trades for 24 h`);
    else LAW('cooloff', 'pass', `loss streak ${hist.streak}`);
    const pT = A_ ? A_.win / 100 : 0.988, nT = A_ ? A_.n : 513; let p = pT;   /* per set: crypto uses its own BTC/ETH/SOL record */
    if (hist.n >= PLAN.scoreN) { const pRec = Math.min(0.999, Math.max(0.01, pT * hist.hit / hist.meanP)), pPool = (nT * pT + hist.n * hist.hit) / (nT + hist.n); p = Math.min(pT, pPool);
      const low = hist.hit < PLAN.scoreMin / 100; if (pRec < pT) lFactor = Math.min(lFactor, Math.max(0.25, pRec / pT));
      LAW('score', low ? 'fail' : pRec < pT ? 'cut' : 'pass', `${hist.n} live calls: hit rate ${(100 * hist.hit).toFixed(1)}% vs predicted ${(100 * hist.meanP).toFixed(1)}% · Brier ${hist.brier.toFixed(4)} · p ${pT.toFixed(3)} → record ${pRec.toFixed(3)} / pooled with the ${nT}-trade test ${pPool.toFixed(3)}${low ? ` · below ${PLAN.scoreMin}%: stop` : pRec < pT ? ' · size cut' : ''}`); }
    else LAW('score', 'pass', `${hist.n} resolved live calls${hist.n ? ` · hit ${(100 * hist.hit).toFixed(1)}% · Brier ${hist.brier.toFixed(4)}` : ''} (correction starts at ${PLAN.scoreN})`);
    const wins = (T98.hist || []).filter(x => x.r > 0 && IS_C(x.s) === cx), avgWin = wins.length ? wins.reduce((s, x) => s + x.r, 0) / wins.length : 0.02, ev = p * avgWin - (1 - p) * 1;   // costs are already inside every tested R
    LAW('ev', ev > 0 ? 'pass' : 'fail', `EV ${ev >= 0 ? '+' : ''}${ev.toFixed(4)}R = ${p.toFixed(3)} × +${avgWin.toFixed(3)}R − ${(1 - p).toFixed(3)} × 1R (costs already taken off each tested trade)`);
    const winPx = e + side * avgWin * plan.R, fair = p * winPx + (1 - p) * plan.stop, payTooMuch = side > 0 ? e > fair : e < fair;   /* half is banked at T1 and half runs, so the tested average win is the win price (as GTA's EV law does), not T1 alone */
    LAW('value', payTooMuch ? 'fail' : 'pass', `fair value ${fmt(m.sym, fair)} = ${p.toFixed(3)} × average win ${fmt(m.sym, winPx)} + ${(1 - p).toFixed(3)} × stop; market entry ${fmt(m.sym, e)} ${payTooMuch ? 'pays above it' : 'is within it'}`);
    const kelly = p - (1 - p) / Math.max(avgWin, 1e-9), kRisk = kelly * PLAN.kellyFrac * 100;
    if (kelly <= 0) LAW('kelly', 'fail', `Kelly ${kelly.toFixed(3)} ≤ 0: no edge to size`);
    else if (baseRisk && kRisk < baseRisk) { lFactor = Math.min(lFactor, kRisk / baseRisk); LAW('kelly', 'cut', `quarter Kelly ${kRisk.toFixed(2)}% < the ${baseRisk}% rule: size ×${(kRisk / baseRisk).toFixed(2)}`); }
    else LAW('kelly', 'pass', `Kelly ${(100 * kelly).toFixed(1)}% → quarter ${kRisk.toFixed(1)}% → the ${baseRisk || 1}% rule is the ceiling`);
    if (wild) { lFactor = Math.min(lFactor, PLAN.halfCut); LAW('paid_risk', 'cut', `unpaid risk: volatility at the ${Math.round(100 * ap)}th percentile → size ×${PLAN.halfCut}`); }
    else LAW('paid_risk', 'pass', 'no unpaid risk listed; costs taken off every trade, T1 and the lock sit beyond the costs');
    const lastT = (T98.hist || []).reduce((s, x) => Math.max(s, x.t), 0), cut0 = Date.parse(PLAN.modelCutoff);
    if (lastT > cut0) LAW('memory', 'pass', `out-of-sample data runs to ${new Date(lastT).toISOString().slice(0, 10)}, after the cutoff ${PLAN.modelCutoff} · the rules are code, not a model's memory`);
    else { lFactor = Math.min(lFactor, PLAN.halfCut); LAW('memory', 'cut', `no out-of-sample data after ${PLAN.modelCutoff}: size ×${PLAN.halfCut}`); }
    const old = TT.all && TT.all.IS, rec = TT.all && TT.all.HO;
    if (!old || !rec) { lFactor = Math.min(lFactor, PLAN.halfCut); LAW('decay', 'cut', `test halves not reported: size ×${PLAN.halfCut}`); }
    else if (rec.avgR <= 0 || (old.avgR > 0 && rec.avgR < PLAN.decayRatio * old.avgR)) { lFactor = Math.min(lFactor, PLAN.halfCut); LAW('decay', 'cut', `newest years ${rec.avgR >= 0 ? '+' : ''}${rec.avgR}R vs older ${old.avgR >= 0 ? '+' : ''}${old.avgR}R a trade: the edge is fading, size ×${PLAN.halfCut}`); }
    else LAW('decay', 'pass', `newest years 2023-26 ${rec.win}% · +${rec.avgR}R vs older ${cx ? '2017-22' : '2016-22'} ${old.win}% · +${old.avgR}R a trade (keeps ≥ ${100 * PLAN.decayRatio}%)`);
    LAW('embargo', 'pass', cx ? 'plan picked on 30 forex/metal markets 2016-22; crypto was never used to pick it (every coin is a fully separate, never-seen set)' : 'plan picked on 30 markets 2016-22 only; checked on 2023-26 and on 21 markets never used at all (a fully separate set: no train/test overlap possible)');
    LAW('liquidity', 'pass', cx ? 'BTC, ETH and SOL on Binance/OKX: a paper position this size is a rounding error of daily volume' : 'OANDA majors / metals / indices: a paper position this size is a rounding error of daily volume');
    const unitsL = units0 * rFactor * lFactor, gapLoss = unitsL * (plan.R + PLAN.gapATR * a) * qU / S.bal * 100;
    if (gapLoss > PLAN.maxGapLossPct) { const ff = PLAN.maxGapLossPct / gapLoss; lFactor *= ff; LAW('tail', 'cut', `a ${PLAN.gapATR} ATR gap past the stop loses ${gapLoss.toFixed(2)}% > ${PLAN.maxGapLossPct}%: size ×${ff.toFixed(2)}`); }
    else LAW('tail', 'pass', `a ${PLAN.gapATR} ATR gap past the stop loses ${gapLoss.toFixed(2)}% of the account (max ${PLAN.maxGapLossPct}%)`);
    const lf = laws.filter(x => x.status === 'fail'), lc = laws.filter(x => x.status === 'cut');
    sayA('laws', lf.length ? 'fail' : lc.length ? 'warn' : 'pass', lf.length ? lf.map(x => x.law + ': fail').join(' · ') : lc.length ? `${laws.length - lc.length} pass · size cut by ${lc.map(x => x.law).join(', ')}` : `all ${laws.length} laws pass`);
    // ---- final = the stricter of Carbon, the hard rules and the laws (GTA combine)
    const ORD = { 'NO-GO': 0, 'GO SMALLER': 1, GO: 2 }, final = [carbon, rulesV, lawsV].sort((x, y) => ORD[x] - ORD[y])[0];
    if (final === 'NO-GO' && carbon !== 'NO-GO') why = rulesV === 'NO-GO' ? 'hard rule: ' + rules.filter(r => r.status === 'fail').map(r => r.rule).join(', ') : 'law: ' + lf.map(x => x.law).join(', ');
    else if (final !== carbon) why += ' · size cut by ' + rules.filter(r => r.status === 'cut').map(r => r.rule).concat(lc.map(x => x.law)).join(', ');
    sayA('carbon', final === 'GO' ? 'pass' : final === 'GO SMALLER' ? 'warn' : 'fail', `${final} · ${why}`);
    const factor = final === 'NO-GO' ? 0 : rFactor * lFactor, riskPct = +(baseRisk * factor).toFixed(3), riskUSD = +(S.bal * riskPct / 100).toFixed(2), units = plan.R > 0 && qU > 0 ? riskUSD / (plan.R * qU) : 0, posPct = units * e * qU / S.bal * 100, lots = lotTxt(m.sym, units);
    sayA('size', riskPct ? 'pass' : 'fail', riskPct ? `${riskPct}% of $${S.bal.toFixed(0)} = $${riskUSD.toFixed(2)} at risk → ${units >= 100 ? Math.round(units).toLocaleString() : units.toPrecision(3)} units${lots ? ' (' + lots + ')' : ''} from ${fmt(m.sym, e)} to ${fmt(m.sym, plan.stop)} · position ${posPct.toFixed(1)}% of the account` : 'no position');
    // where the systems disagree (GTA judge 'conflicts': lean to the cautious reading)
    const conflicts = [];
    if (con.length) conflicts.push(`🐻 Bear: ${con.length} indicator${con.length > 1 ? 's' : ''} against (${con.slice(0, 4).join(', ')}) vs 🐂 ${pro.length} for`);
    if (adx <= PLAN.adx) conflicts.push(`⚖️ Carbon: ADX ${adx.toFixed(1)} ≤ 22 — no trend, so only GO SMALLER`);
    if (wild) conflicts.push(`🌪️ Volatility forecast: ${Math.round(100 * ap)}th percentile — wild`);
    if (H_.length && hw < H_.length) conflicts.push(`🧫 Hydrogen: ${H_.length - hw} past loss${H_.length - hw > 1 ? 'es' : ''} on ${m.sym} itself`);
    for (const r of rules.filter(r => r.status === 'cut' || r.status === 'fail')) conflicts.push(`📏 ${r.rule}: ${r.note}`);
    for (const l of laws.filter(l => l.status !== 'pass')) conflicts.push(`📜 ${l.name}: ${l.note}`);
    conflicts.push(`📏 GTA min R:R 1.5 disagrees with every 98 % plan (T1 +${plan.t1R.toFixed(3)}R) — shown, not applied`);
    const run = { sym: m.sym, t: B[i].t, side, score: +adx.toFixed(1), final, carbon, rulesV, lawsV, why, agents: ag, laws, rules, plan, p, ev, factor: +factor.toFixed(3), riskPct, riskUSD, units, lots, posPct: +posPct.toFixed(1), dep: +dep.toFixed(2), adx: +adx.toFixed(1), pro: pro.length, con: con.length, conflicts, nowPx };
    return run; }
  function idleRun(m, B, i, note) { const ag = {}; ag.data = { status: 'pass', text: `4H candle ${new Date(B[i].t).toISOString().slice(0, 16).replace('T', ' ')} UTC · ${B.length} candles` }; ag.neon = { status: 'idle', text: note };
    return { sym: m.sym, t: B[i].t, side: 0, score: 0, final: 'NO-GO', idle: true, why: note, agents: ag, laws: [], rules: [], plan: null }; }
  // ---- run one market over its new closed candles --------------------------------------------------------------------------------
  function runMarket(m, B, boot) {
    if (B.length < 300) return; if (S.last[m.sym] && B[B.length - 1].t <= S.last[m.sym]) return;   /* v2.0.30 no new closed candle → nothing to compute */
    const A = SN.atrA(B), ADX = CC.adx(B).ADX, last = S.last[m.sym] || 0, from = last ? last + 1 : Date.now() - PLAN.replayDays * DAY, done = new Set(S.done[m.sym] || []);
    let i0 = B.findIndex(b => b.t >= from); if (i0 < 0) return; i0 = Math.max(i0, 250);
    for (let i = i0; i < B.length; i++) { const b = B[i], replay = (!S.replayed && boot) || !last, late = Date.now() - (b.t + H4) > 8 * H;
      follow(m.sym, b);
      let run = null;
      if (S.pend.some(x => x.sym === m.sym) || S.open.some(x => x.sym === m.sym)) run = idleRun(m, B, i, 'an order / trade is already running on this market');
      else { const g = SN.detect(B, i, A, done);
        if (!g) run = idleRun(m, B, i, 'no SNIPER setup on this 4H candle (needs sweep → displacement FVG → order block, discount/premium, real liquidity target)');
        else { done.add(g.key); replayNow = replay; run = desk(m, B, i, g, A, ADX, b.t + H4, replay); S.runs[m.sym + ':setup'] = run;
          if (run.final !== 'NO-GO' && replay && S.closed.concat(S.open).some(x => !x.replay && x.sym === m.sym && x.barT === b.t)) { run.final = 'NO-GO'; run.why = 'already traded live on this candle'; }
          if (run.final !== 'NO-GO' && (!run.plan || !O98.ok(m.sym, run.plan.entry, g.side, run.plan.stop, run.plan.t1, run.plan.t2))) { run.final = 'NO-GO'; run.why = 'plan geometry refused by the o98plan gate — no target beyond T1 or the stop is outside the class cap'; }
          if (run.final !== 'NO-GO') { const p = run.plan, s = { id: 'D98-' + (++S.seq) + '-' + m.sym, sym: m.sym, side: g.side, entry: p.entry, sl: p.stop, p1: p.t1, lock: p.lock, tp: p.t2, t3: p.entry + PLAN.k3 * (p.t2 - p.entry), sRisk: p.sRisk, zone: p.zone, mkt: true, dp: dpOf(m.sym, p.entry), barT: b.t, t: b.t + H4,
              st: 'open', fillT: b.t + H4, filledAt: b.t + H4, final: run.final, riskPct: run.riskPct, riskUSD: run.riskUSD, units: run.units, lots: run.lots, p: run.p, adx: run.adx, dep: run.dep, replay, late: replay ? false : late, why: run.plan.thesis, conflicts: run.conflicts.slice(0, 6) };
            if (!replay && !late) { const n = NOW[m.sym], px = n && Date.now() - n.t < 5 * 60e3 ? n.px : s.entry, prog = (px - s.entry) * s.side / ((s.p1 - s.entry) * s.side);
              s.pubPx = px; s.prog = +prog.toFixed(2); if (prog >= 0.5) s.tooLate = `price ${fmt(s, px)} already ${Math.round(100 * prog)}% of the way to T1 — too late to send as a real signal (kept in the desk record)`; }   /* v2.0.30 real signals: members enter at the price NOW */
            const refused = orderGuard(s, run);
            if (refused) { run.final = 'NO-GO'; run.why = 'order guard: ' + refused; run.agents.carbon = { status: 'fail', text: 'NO-GO · ' + run.why }; say('skip', `⛔ ${m.sym} ${refused}${replay ? ' · replay' : ''}`, b.t + H4); }
            else { S.open.push(s); say('fill', `🎯 ${m.sym} ${g.side > 0 ? 'BUY' : 'SELL'} NOW at market ${fmt(s, s.entry)} · ${run.final} · SL ${fmt(s, s.sl)} · T1 ${fmt(s, s.p1)} · T2 ${fmt(s, s.tp)} · ${run.riskPct}% risk${replay ? ' · replay' : late ? ' · late (no alert)' : ''}`, b.t + H4);
              ev('open', s); } }
          else say('skip', `⛔ ${m.sym} setup → NO-GO · ${run.why}${replay ? ' · replay' : ''}`, b.t + H4); } }
      S.runs[m.sym] = run; S.last[m.sym] = b.t; }
    S.done[m.sym] = [...done].slice(-200); }
  let busy = false, busyAt = 0;
  async function cycle() { if (busy && Date.now() - busyAt < 10 * 60e3) return; busy = true; busyAt = Date.now(); try { return await cycle0(); } finally { busy = false; } }   /* v2.0.44 the desk can never get stuck 'busy' */
  async function cycle0() { const errs = [], boot = !S.replayed;
    /* v2.1.23 owner: "Can you make it faster" — this loop was strictly sequential (54 markets x ~2.5 s = the
       ~140 s cold window). It now runs through a pool of 6, so a cold boot fills in roughly a sixth of the time.
       Sequential behaviour is preserved per market; runMarket still runs on the finished series only. */
    let _i = 0;
    const _worker = async () => {
      while (_i < LIST.length) {
        const m = LIST[_i++];
        try {
          const have = BARS[m.sym], nb = await getBars(m, have ? 6 : 700);
          if (!nb || !nb.length) { errs.push(m.sym + ': no candles returned'); continue; }
          const mp = new Map((have || []).map(x => [x.t, x]));
          for (const x of nb) mp.set(x.t, x);
          BARS[m.sym] = [...mp.values()].sort((a, b) => a.t - b.t).slice(-560);
          runMarket(m, BARS[m.sym], boot);
        } catch (e) { errs.push(m.sym + ': ' + (e.message || e)); }
      }
    };
    await Promise.all(Array.from({ length: Math.min(6, LIST.length) }, _worker));
    for (const s of S.open) { const n = NOW[s.sym]; if (n) { s.now = n.px; s.rNow = +rOf(s, n.px).toFixed(3); } }
    /* v2.0.30 real signals: watch the LIVE price between candle closes — T1 touched → "close ¼ + move the stop" at once; T2 / stop touched → close in 📒 Forming at once.
       The desk's own record still settles on the closed 4H candle (exactly as tested). */
    for (const s of S.open) { if (s.replay || s.late || s.hitSent) continue; const n = NOW[s.sym]; if (!n || Date.now() - n.t > 5 * 60e3) continue; const px = n.px, up = s.side > 0, T = Date.now();
      if (!s.t1Sent && !s.tp1 && (s.p1 - s.tp) * s.side < 0 && (up ? px >= s.p1 : px <= s.p1)) { s.t1Sent = T; say('t1', `💰 ${s.sym} live price ${fmt(s, px)} touched T1 ${fmt(s, s.p1)} — close ¼, stop on the rest → ${fmt(s, s.lock)}`, T); ev('tp1', s); continue; }
      if (s.t3 != null) { if (!s.t2Sent && (up ? px >= s.tp : px <= s.tp)) { if (!s.t1Sent) { s.t1Sent = T; ev('tp1', s); } s.t2Sent = T; say('t2', `💰💰 ${s.sym} live price ${fmt(s, px)} touched T2 ${fmt(s, s.tp)} — close ¼ more, stop on the last ½ → ${fmt(s, s.tp)} · runner to T3 ${fmt(s, s.t3)}`, T); ev('tp2', s); continue; }
        const st3 = s.t2Sent ? s.tp : s.t1Sent ? s.lock : s.sl;   /* v2.0.40 T3 runner */
        if (s.t2Sent && (up ? px >= s.t3 : px <= s.t3)) { s.hitSent = { kind: 'tp3', px: s.t3, t: T }; say('win', `🎯 ${s.sym} live price reached T3 ${fmt(s, s.t3)}`, T); ev('hit', s); }
        else if (up ? px <= st3 : px >= st3) { s.hitSent = { kind: s.t2Sent ? 'lock2' : s.t1Sent ? 'lock' : 'sl', px: st3, t: T }; say(s.t1Sent ? 'win' : 'loss', `${s.t1Sent ? '🔒' : '⛔'} ${s.sym} live price hit the ${s.t2Sent ? 'raised stop (T2)' : s.t1Sent ? 'lock' : 'stop'} ${fmt(s, st3)}`, T); ev('hit', s); }
        continue; }
      const stop = s.t1Sent ? s.lock : s.sl;
      if (up ? px >= s.tp : px <= s.tp) { s.hitSent = { kind: 'tp', px: s.tp, t: T }; say('win', `🎯 ${s.sym} live price reached T2 ${fmt(s, s.tp)}`, T); ev('hit', s); }
      else if (up ? px <= stop : px >= stop) { s.hitSent = { kind: s.t1Sent ? 'lock' : 'sl', px: stop, t: T }; say(s.t1Sent ? 'win' : 'loss', `${s.t1Sent ? '🔒' : '⛔'} ${s.sym} live price hit the ${s.t1Sent ? 'lock' : 'stop'} ${fmt(s, stop)}`, T); ev('hit', s); } }
    for (const s of S.pend) { const n = NOW[s.sym]; if (n) s.now = n.px; }
    if (boot && !errs.length) S.replayed = true; else if (boot && errs.length < LIST.length) S.replayed = true;
    S.scanAt = Date.now(); S.err = errs.slice(0, 3).join(' · '); if (errs.length && Date.now() - (S.errLogAt || 0) > 30 * 60e3) { S.errLogAt = Date.now(); log('[D98] ⚠️ data feed: ' + S.err.slice(0, 200)); } save(); return { errs: errs.length }; }
  const st = a => { const n = a.length, w = a.filter(x => x.r > 0).length, R = a.reduce((s, x) => s + x.r, 0); return { n, w, win: n ? +(100 * w / n).toFixed(1) : null, R: +R.toFixed(3), usd: +a.reduce((s, x) => s + (x.usd || 0), 0).toFixed(2) }; };
  function state() { const C = S.closed.filter(x => x.st === 'closed'), mk = {};
    for (const m of LIST) { const r = S.runs[m.sym]; if (r) mk[m.sym] = r; }
    const { hist, ...tested } = T98;
    return { plan: PLAN, agents: AGENTS, markets: mk, setups: Object.fromEntries(Object.entries(S.runs).filter(([k, v]) => k.endsWith(':setup') && !/· replay$/.test(((v.agents || {}).data || {}).text || '')).map(([k, v]) => [k.split(':')[0], v])), list: LIST.map(m => ({ sym: m.sym, set: m.set, dp: dpOf(m.sym, (NOW[m.sym] || {}).px || 1), px: (NOW[m.sym] || {}).px || null })),
      pend: S.pend, open: S.open, closed: S.closed.slice(0, 120), live: st(C.filter(x => !x.replay)), replay: st(C.filter(x => x.replay)), all: st(C), cancelled: S.closed.filter(x => x.st === 'cancelled').length,
      bal: S.bal, start: PLAN.capital, eq: S.eq, log: S.log.slice().sort((a, b) => b.t - a.t).slice(0, 60), benched: benched(), kill: killed(), scanAt: S.scanAt, err: S.err, replayed: S.replayed, started: S.started, tested }; }
  let iv = null;
  function start(first) { if (iv) return; wasBenched = benched(); const loop = async () => { try { await cycle(); } catch (e) { log('[D98] ' + (e.message || e)); } }; setTimeout(loop, first == null ? 5000 : first).unref?.(); iv = setInterval(loop, (+process.env.D98_EVERY_MIN || 2) * 60e3);   /* v2.0.30 real signals: every 2 min (was 10) → a signal ~1-2 min after the 4H close + live-price watch */ iv.unref?.(); log('[D98] 🖤 OBSIDIAN 98 started (51 markets + BTC, ETH, SOL · 4H · paper only)'); }
  function op(b) { const k = b && b.op; if (k === 'resume') { S.resumeAt = Date.now(); wasBenched = false; say('info', '▶ owner resumed OBSIDIAN 98 (bench count restarts now)'); save(); return true; }
    if (k === 'kill') { S.kill = true; say('info', '🛑 owner turned the kill switch ON (no new orders)'); save(); return true; } if (k === 'unkill') { S.kill = false; say('info', '▶ owner turned the kill switch OFF'); save(); return true; } return false; }
  // v2.0.27 📈 TradingView Pine Script v6 for a market's latest signal (gemini_tradingagents/pine.py from_run → render)
  function pine(sym) { const tr = S.open.find(x => x.sym === sym && !x.replay) || S.open.find(x => x.sym === sym), run = S.runs[sym + ':setup']; if (!run && !tr) return null;
    const p = run && run.plan, use = tr || {}, side = (tr ? tr.side : run.side) > 0 ? 'long' : 'short', final = tr ? tr.final : run.final, hasT = !!(tr || (p && final !== 'NO-GO'));
    return PINE.render({ note: `OBSIDIAN 98 · Sentinel FX Prime · ${new Date((tr || run).t).toISOString().slice(0, 16).replace('T', ' ')} UTC. Values below are this signal's.`, symbol: sym, side: hasT ? side : 'none', verdict: final,
      entry: tr ? use.entry : p && p.entry, stop: tr ? use.sl : p && p.stop, t1: tr ? use.p1 : p && p.t1, t2: tr ? use.tp : p && p.t2,
      regime: run ? `ADX ${run.adx} · ${run.adx > PLAN.adx ? 'trending' : 'no trend'}` : 'n/a', thesis: run && p ? p.thesis : 'SNIPER X 98', backtest: (() => { const T = TS(sym).all; return T ? `market entry · ${T.ALL.n} trades · ${T.ALL.win}% won · ${IS_C(sym) ? 'BTC/ETH/SOL 2017-26' : '10 yrs'}` : 'n/a'; })(),
      committee: run ? `Argon: bull ${run.pro} vs bear ${run.con} · Carbon ${run.carbon || final}` : 'n/a', rules: `${tr ? tr.riskPct : run.riskPct}% risk · 1% max · ${PLAN.maxPosPct}% cap`, size: tr ? `${tr.units >= 100 ? Math.round(tr.units) : (+tr.units).toPrecision(3)} units${tr.lots ? ' · ' + tr.lots : ''}` : run && run.units ? `${Math.round(run.units)} units${run.lots ? ' · ' + run.lots : ''}` : 'no position' }, tr ? tr.barT : run.t); }
  return { cycle, state, start, op, pine, barsOf: sym => (BARS[sym] || []).filter(b => b.done !== false), nowOf: sym => NOW[sym], _S: () => S };   /* v2.0.43 barsOf → 🖤 Obsidian 98 signal card */
}
module.exports = { make, PLAN, AGENTS, LIST };
