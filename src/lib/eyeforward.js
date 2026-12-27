/* EYE OF RA · forward tracker, live in app (owner order 2026-12-27: "remove
   this from research, it goes live" + strict rule: check from app first).
   The two frozen crypto 100% rules (freeze 2026-12-27T10:18:05.504Z, same
   freeze as tools/eyeofra-forward.js) run LIVE on fresh Binance 4H closes:
   every new signal after the freeze is recorded and replayed with the same
   sealed stop-first plan + triple-cost accounting as the hunts. State is
   rebuilt deterministically from bars on each refresh (no file persistence
   needed — survives redeploys). Demo trades only: this module places NO
   orders; it tracks and reports. Refresh is lazy (on /api/eye/forward),
   cached 15 min, one refresh at a time. */
'use strict';
const Core = require('./eyeofra/core');
const Ind = require('./eyeofra/indicators');
const Patterns = require('./eyeofra/patterns');
const AppInd = require('./indicators');
const Costs = require('./eyeofra/execution-cost');

const DEMO_COST = { spreadATR: 0.05, slippageATR: 0.02, commissionBpsPerSide: 1, multiplier: 1 };
const H4MS = 4 * 3600e3;
const FROZEN_AT = '2026-12-27T10:18:05.504Z';
const FROZEN_AT_MS = Date.parse(FROZEN_AT);
const COINS = ['ADAUSDT', 'ATOMUSDT', 'AVAXUSDT', 'BCHUSDT', 'BNBUSDT', 'BTCUSDT', 'DOGEUSDT', 'DOTUSDT',
  'ETCUSDT', 'ETHUSDT', 'LINKUSDT', 'LTCUSDT', 'NEARUSDT', 'SOLUSDT', 'TRXUSDT', 'UNIUSDT', 'XLMUSDT', 'XRPUSDT'];
const RULES = [
  { id: 'FWD-A-CONFSLOPE-L40', label: 'A', detector: 'threeWhiteSoldiers', side: 1, mode: 'confSlope',
    plan: { name: 'wideBankL40_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.4, slx: 3 } },
  { id: 'FWD-B-CONFST-S5', label: 'B', detector: 'threeWhiteSoldiers', side: 1, mode: 'confST',
    plan: { name: 'wideBankS5_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 5 } },
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r4 = (x) => (x == null || !Number.isFinite(x) ? null : +(+x).toFixed(4));
const iso = (t) => new Date(t).toISOString().slice(0, 16).replace('T', ' ') + 'Z';

/* --- replay machinery (identical to tools/eyeofra-forward.js) --- */
function fastPlan(bars, i, sideWord, atrAtI, targetR) {
  if (!(atrAtI > 0) || !Number.isFinite(atrAtI)) return null;
  const side = sideWord === 'buy' ? 1 : -1;
  const from = Math.max(0, i - 4), b = bars[i];
  let extreme = side > 0 ? Infinity : -Infinity;
  for (let x = from; x <= i; x++) extreme = side > 0 ? Math.min(extreme, bars[x].l) : Math.max(extreme, bars[x].h);
  const entry = b.c;
  const stop = side > 0 ? extreme - 0.12 * atrAtI : extreme + 0.12 * atrAtI;
  const risk = Math.abs(entry - stop);
  if (!(risk > 0)) return null;
  return { side, entry, stop, risk, target: entry + side * risk * targetR };
}
function partialTrade(bars, i, sideWord, atrAtI, plan, cache) {
  const key = i + '|' + sideWord + '|' + plan.name;
  if (cache.has(key)) return cache.get(key);
  let out = null;
  if (i + 1 < bars.length) {
    const plan0 = fastPlan(bars, i, sideWord, atrAtI, plan.targetR);
    if (plan0) {
      const side = sideWord === 'buy' ? 1 : -1;
      const entry = plan0.entry;
      const structRisk = Math.abs(entry - plan0.stop);
      const Runit = plan.slx * structRisk;
      const stop0 = entry - side * Runit;
      const stress = Costs.stress({ entry, stop: stop0 }, { atr: atrAtI, assumption: DEMO_COST });
      const bankDist = Math.max(plan.bankR * structRisk, 2 * stress[0].totalPoints);
      const bankPx = entry + side * bankDist;
      const lockPx = entry + side * plan.lockR * structRisk;
      const runnerPx = entry + side * plan.targetR * structRisk;
      let stopCur = stop0, banked = false, grossR = null, exitI = null, why = null;
      const lastK = Math.min(bars.length - 1, i + plan.horizon);
      for (let k = i + 1; k <= lastK; k++) {
        const b = bars[k];
        const stopHit = side > 0 ? b.l <= stopCur : b.h >= stopCur;
        const bankHit = !banked && (side > 0 ? b.h >= bankPx : b.l <= bankPx);
        const runnerHit = side > 0 ? b.h >= runnerPx : b.l <= runnerPx;
        if (stopHit) {
          grossR = banked ? plan.part * bankDist / Runit + (1 - plan.part) * (stopCur - entry) * side / Runit : (stop0 - entry) * side / Runit;
          exitI = k; why = banked ? 'lock-stop' : 'initial-stop'; break;
        }
        if (bankHit && runnerHit) {
          grossR = plan.part * bankDist / Runit + (1 - plan.part) * plan.targetR * structRisk / Runit;
          exitI = k; why = 'bank+runner-same-bar'; banked = true; break;
        }
        if (bankHit) { banked = true; stopCur = lockPx; continue; }
        if (runnerHit) {
          grossR = banked ? plan.part * bankDist / Runit + (1 - plan.part) * plan.targetR * structRisk / Runit : plan.targetR * structRisk / Runit;
          exitI = k; why = banked ? 'runner-after-bank' : 'runner'; break;
        }
      }
      if (grossR === null) {
        if (i + plan.horizon >= bars.length) { out = { outcome: 'OPEN', grossR: null, net: {}, exitI: bars.length - 1 }; cache.set(key, out); return out; }
        const px = bars[lastK].c;
        grossR = banked ? plan.part * bankDist / Runit + (1 - plan.part) * (px - entry) * side / Runit : (px - entry) * side / Runit;
        exitI = lastK; why = banked ? 'time-after-bank' : 'time';
      }
      const net = {};
      for (const c of stress) net[c.condition] = grossR - c.costR;
      out = { outcome: grossR > 0 ? 'WIN' : 'LOSS', grossR, net, exitI, why, banked };
    }
  }
  cache.set(key, out);
  return out;
}

async function fetchBars(sym) {
  let end = Date.now();
  const pages = [];
  for (let p = 0; p < 3; p++) {
    const url = `https://data-api.binance.vision/api/v3/klines?symbol=${sym}&interval=4h&limit=1500&endTime=${end}`;
    let page = null, last = '';
    for (let k = 0; k < 3 && !page; k++) {
      try {
        const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        page = await r.json();
      } catch (e) { last = e.message; await sleep(800 * (k + 1)); }
    }
    if (!page) throw new Error(last || 'no page');
    if (!page.length) break;
    pages.unshift(page);
    end = +page[0][0] - 1;
    if (page.length < 1000) break;   /* Binance caps limit at 1000 */
    await sleep(150);
  }
  const seen = new Set();
  return pages.flat().map((k) => ({ t: +k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], complete: +k[6] < Date.now() }))
    .filter((b) => b.complete && !seen.has(b.t) && seen.add(b.t)).sort((a, b) => a.t - b.t);
}

function modePassFor(rule, ctx) {
  if (!ctx.conf || !ctx.conf.pass) return false;
  if (rule.mode === 'confST') return !!ctx.stAgree;
  if (rule.mode === 'confSlope') return !!ctx.slopeAgree;
  return false;
}

async function buildState(log) {
  const signals = [];
  for (const sym of COINS) {
    let bars;
    try { bars = await fetchBars(sym); }
    catch (e) { if (log) log('[EYEFORWARD] ' + sym + ' fetch failed: ' + e.message); continue; }
    const N = bars.length;
    if (N < 400) continue;
    const atrArr = Core.atr(bars, 14);
    const closes = Ind.closesOf(bars);
    const adxObj = Ind.adx(bars, 14);
    const ind = { closes, emaSlow: Core.ema(closes, 50), rsi: Ind.rsi(bars, 14), macdHist: Ind.macd(bars).hist,
      pctb: Ind.bollinger(bars, 20, 2).pctb, adx: adxObj.adx, plusDI: adxObj.plusDI, minusDI: adxObj.minusDI };
    const atrFilled = atrArr.slice();
    const ff = atrFilled.findIndex((v) => Number.isFinite(v));
    for (let i2 = 0; i2 < atrFilled.length; i2++) if (!Number.isFinite(atrFilled[i2])) atrFilled[i2] = ff >= 0 ? atrFilled[ff] : 0;
    const stDir = AppInd.supertrend(bars, atrFilled, 3).dir;
    const evs = Patterns.detectAll(bars).filter((d) => d.pattern === 'threeWhiteSoldiers' && d.side > 0);
    const cache = new Map();
    for (const d of evs) {
      const i = d.index;
      const signalCloseT = bars[i].t + H4MS;
      if (signalCloseT <= FROZEN_AT_MS) continue;   /* frozen: only post-freeze signals */
      const conf = Ind.confluenceAt(ind, i, 1);
      const slope = i >= 5 && ind.emaSlow[i] != null && ind.emaSlow[i - 5] != null ? ind.emaSlow[i] - ind.emaSlow[i - 5] : null;
      const ctx = { conf, stAgree: stDir[i] === 1, slopeAgree: slope != null && slope > 0 };
      for (const rule of RULES) {
        if (!modePassFor(rule, ctx)) continue;
        const tr = partialTrade(bars, i, 'buy', atrArr[i], rule.plan, cache);
        if (!tr) continue;
        const p0 = fastPlan(bars, i, 'buy', atrArr[i], rule.plan.targetR);
        const unit = rule.plan.slx * p0.risk;
        signals.push({
          id: `${sym}|${bars[i].t}|${rule.id}`, ruleId: rule.id, label: rule.label, mode: rule.mode,
          symbol: sym, side: 'BUY', pattern: 'threeWhiteSoldiers',
          signalBarT: bars[i].t, signalTime: iso(signalCloseT),
          entry: r4(p0.entry), structStop: r4(p0.stop), wideStop: r4(p0.entry - unit),
          status: tr.grossR === null ? 'OPEN' : 'CLOSED', outcome: tr.outcome, why: tr.why || null,
          exitTime: tr.exitI != null ? iso(bars[tr.exitI].t + H4MS) : null, barsHeld: tr.exitI != null ? tr.exitI - i : null,
          grossR: r4(tr.grossR), netBASE: r4(tr.net && tr.net.BASE), netDOUBLE: r4(tr.net && tr.net.DOUBLE), netTRIPLE: r4(tr.net && tr.net.TRIPLE),
          lastCloseSeen: r4(bars[N - 1].c),
        });
      }
    }
  }
  signals.sort((a, b) => (a.label < b.label ? -1 : 1) || (a.signalBarT - b.signalBarT));
  const rules = RULES.map((rule) => {
    const sigs = signals.filter((s) => s.ruleId === rule.id);
    const closed = sigs.filter((s) => s.status === 'CLOSED');
    const winsT = closed.filter((s) => s.netTRIPLE > 0).length;
    const avg = (k) => (closed.length ? +(closed.reduce((a, s) => a + (s[k] || 0), 0) / closed.length).toFixed(4) : null);
    return { id: rule.id, label: rule.label, detector: rule.detector, mode: rule.mode, plan: rule.plan.name,
      signals: sigs.length, closed: closed.length, winsTriple: winsT,
      winRateTriple: closed.length ? +(winsT / closed.length).toFixed(4) : null,
      expBASE: avg('netBASE'), expDOUBLE: avg('netDOUBLE'), expTRIPLE: avg('netTRIPLE'),
      open: sigs.length - closed.length };
  });
  return { ok: true, live: true, demo: true, frozenAt: FROZEN_AT, updatedAt: Date.now(), signals, rules };
}

function create(opts) {
  const log = opts && opts.log ? opts.log : null;
  let cache = null, busy = false, lastTry = 0;
  function kick() {
    if (busy) return;
    busy = true; lastTry = Date.now();
    buildState(log).then((st) => { cache = st; }).catch((e) => { if (log) log('[EYEFORWARD] build failed: ' + e.message); })
      .finally(() => { busy = false; });
  }
  return {
    getState() {
      if (!cache && !busy) kick();
      else if (cache && Date.now() - lastTry > 15 * 60e3) kick();
      if (cache) return cache;
      return { ok: true, live: true, demo: true, refreshing: true, frozenAt: FROZEN_AT, updatedAt: null,
        rules: RULES.map((r) => ({ id: r.id, label: r.label, detector: r.detector, mode: r.mode, plan: r.plan.name,
          signals: 0, closed: 0, winsTriple: 0, winRateTriple: null, expBASE: null, expDOUBLE: null, expTRIPLE: null, open: 0 })),
        signals: [] };
    },
  };
}

module.exports = { create, RULES, COINS, FROZEN_AT };
