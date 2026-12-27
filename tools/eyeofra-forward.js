'use strict';
/* SENTINEL PRIME · EYE OF RA — FORWARD (DEMO) TRACKER. Step 2 of the live path.
 * Owner order 2026-12-27: "Go on" — set up live demo tracking of the frozen
 * crypto 100% rules.
 *
 * FREEZE: on first run this script stamps frozenAt=now into the ledger and
 * records ONLY signals whose 4H bar CLOSE is after frozenAt. The two rules
 * below are frozen in code + ledger; changing them after signals exist would
 * invalidate the forward test, so a mismatch with the ledger is a hard error.
 *   A (primary, clean): threeWhiteSoldiers 4H, confSlope (confluence pass +
 *      EMA50 slope up), wideBankL40_h240 (stop 3x structural, bank 1/2 at
 *      +0.3 structural, lock +0.4 structural, runner +2 structural, 240 bars).
 *   B (biggest): threeWhiteSoldiers 4H, confST (confluence pass + Supertrend
 *      agree), wideBankS5_h240 (same but stop 5x structural, lock +0.15).
 * Data: fresh Binance spot 4h klines (public, no key), last ~4000 bars/coin
 * for indicator warmup. Replay machinery is the same stop-first sealed-plan
 * code as the hunts (fastPlan/partialTrade, DEMO_COST BASE/DOUBLE/TRIPLE).
 * Ledger: tools/eyeofra-forward-ledger.json (append/update only).
 * Summary: tools/eyeofra-forward.md. Research/demo only — no orders placed.
 * Run again any time to add new signals and close out finished trades. */
const fs = require('fs');
const path = require('path');
const Hunt = require('./eyeofra-hunt100');
const Core = require('../src/lib/eyeofra/core');
const Ind = require('../src/lib/eyeofra/indicators');
const Patterns = require('../src/lib/eyeofra/patterns');
const AppInd = require('../src/lib/indicators');
const Costs = require('../src/lib/eyeofra/execution-cost');

const TOOLS = __dirname;
const LEDGER_PATH = path.join(TOOLS, 'eyeofra-forward-ledger.json');
const MD_PATH = path.join(TOOLS, 'eyeofra-forward.md');
const DEMO_COST = Hunt.DEMO_COST;
const H4MS = 4 * 3600e3;
const COINS = ['ADAUSDT', 'ATOMUSDT', 'AVAXUSDT', 'BCHUSDT', 'BNBUSDT', 'BTCUSDT', 'DOGEUSDT', 'DOTUSDT',
  'ETCUSDT', 'ETHUSDT', 'LINKUSDT', 'LTCUSDT', 'NEARUSDT', 'SOLUSDT', 'TRXUSDT', 'UNIUSDT', 'XLMUSDT', 'XRPUSDT'];
const RULES = [
  { id: 'FWD-A-CONFSLOPE-L40', detector: 'threeWhiteSoldiers', side: 1, mode: 'confSlope',
    plan: { name: 'wideBankL40_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.4, slx: 3 } },
  { id: 'FWD-B-CONFST-S5', detector: 'threeWhiteSoldiers', side: 1, mode: 'confST',
    plan: { name: 'wideBankS5_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 5 } },
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r4 = (x) => (x == null || !Number.isFinite(x) ? null : +(+x).toFixed(4));
const iso = (t) => new Date(t).toISOString().slice(0, 16).replace('T', ' ') + 'Z';

/* --- replay machinery (identical copies from eyeofra-huntgate4.js) --- */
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

/* --- fresh Binance 4h bars (closed only), ~4000 bars back --- */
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
  const { conf, stAgree, slopeAgree } = ctx;
  if (!conf || !conf.pass) return false;
  if (rule.mode === 'confST') return !!stAgree;
  if (rule.mode === 'confSlope') return !!slopeAgree;
  throw new Error('unknown frozen mode ' + rule.mode);
}

async function main() {
  let ledger;
  if (fs.existsSync(LEDGER_PATH)) {
    ledger = JSON.parse(fs.readFileSync(LEDGER_PATH, 'utf8'));
    const frozen = JSON.stringify(ledger.rules.map((r) => r.id + '|' + r.mode + '|' + JSON.stringify(r.plan)));
    const now = JSON.stringify(RULES.map((r) => r.id + '|' + r.mode + '|' + JSON.stringify(r.plan)));
    if (frozen !== now) { console.error('[forward] FROZEN RULE MISMATCH — refusing to run. Restore ledger/rules.'); process.exit(2); }
  } else {
    ledger = { tool: 'tools/eyeofra-forward.js', frozenAt: new Date().toISOString(), frozenAtMs: Date.now(),
      rules: RULES.map((r) => ({ id: r.id, detector: r.detector, side: r.side, mode: r.mode, plan: r.plan, tf: '4H', universe: COINS })),
      note: 'Forward demo ledger. Rules frozen at frozenAt; only signals closing after frozenAt are recorded. No orders placed.',
      signals: [] };
    console.log(`[forward] FREEZING rules at ${ledger.frozenAt}`);
  }
  const frozenAtMs = ledger.frozenAtMs;
  const byId = new Map(ledger.signals.map((s) => [s.id, s]));
  let added = 0, updated = 0;

  for (const sym of COINS) {
    let bars;
    try { bars = await fetchBars(sym); }
    catch (e) { console.log(`[forward] ${sym} FETCH FAILED: ${e.message}`); continue; }
    const N = bars.length;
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
      if (signalCloseT <= frozenAtMs) continue;   /* frozen: only future signals count */
      const conf = Ind.confluenceAt(ind, i, 1);
      const slope = i >= 5 && ind.emaSlow[i] != null && ind.emaSlow[i - 5] != null ? ind.emaSlow[i] - ind.emaSlow[i - 5] : null;
      const ctx = { conf, stAgree: stDir[i] === 1, slopeAgree: slope != null && slope > 0 };
      for (const rule of RULES) {
        if (!modePassFor(rule, ctx)) continue;
        const tr = partialTrade(bars, i, 'buy', atrArr[i], rule.plan, cache);
        if (!tr) continue;
        const p0 = fastPlan(bars, i, 'buy', atrArr[i], rule.plan.targetR);
        const id = `${sym}|${bars[i].t}|${rule.id}`;
        const unit = rule.plan.slx * p0.risk;
        const rec = {
          id, ruleId: rule.id, symbol: sym, side: 'BUY',
          signalBarT: bars[i].t, signalTime: iso(signalCloseT),
          entry: r4(p0.entry), structStop: r4(p0.stop), structRisk: r4(p0.risk),
          wideStop: r4(p0.entry - unit), atr: r4(atrArr[i]),
          status: tr.grossR === null ? 'OPEN' : 'CLOSED',
          outcome: tr.outcome, why: tr.why || null,
          exitBarT: tr.exitI != null ? bars[tr.exitI].t : null,
          exitTime: tr.exitI != null ? iso(bars[tr.exitI].t + H4MS) : null,
          barsHeld: tr.exitI != null ? tr.exitI - i : null,
          grossR: r4(tr.grossR),
          netBASE: r4(tr.net && tr.net.BASE), netDOUBLE: r4(tr.net && tr.net.DOUBLE), netTRIPLE: r4(tr.net && tr.net.TRIPLE),
          lastCloseSeen: r4(bars[N - 1].c),
          updatedAt: new Date().toISOString(),
        };
        if (byId.has(id)) { Object.assign(byId.get(id), rec); updated++; }
        else { ledger.signals.push(rec); byId.set(id, rec); added++; }
      }
    }
    console.log(`[forward] ${sym} bars=${N} to=${iso(bars[N - 1].t + H4MS)}`);
    if (global.gc) global.gc();
  }

  ledger.signals.sort((a, b) => (a.ruleId < b.ruleId ? -1 : 1) || (a.signalBarT - b.signalBarT));
  fs.writeFileSync(LEDGER_PATH, JSON.stringify(ledger, null, 1));

  const L = [];
  L.push('# Eye of Ra — Forward Demo Tracker (Step 2)');
  L.push('');
  L.push(`- Frozen at: **${ledger.frozenAt}**. Only signals closing after this moment count. Rules never change after freezing.`);
  L.push('- Demo only. No orders placed. This is the proof test for live money.');
  for (const rule of RULES) {
    const sigs = ledger.signals.filter((s) => s.ruleId === rule.id);
    const closed = sigs.filter((s) => s.status === 'CLOSED');
    const winsT = closed.filter((s) => s.netTRIPLE > 0).length;
    const expT = closed.length ? closed.reduce((a, s) => a + (s.netTRIPLE || 0), 0) / closed.length : null;
    L.push('');
    L.push(`## ${rule.id} — ${rule.detector} 4H ${rule.mode} ${rule.plan.name}`);
    L.push(`- Signals recorded: ${sigs.length} · Closed: ${closed.length} · Wins after triple cost: ${closed.length ? winsT + '/' + closed.length + ' (' + (winsT / closed.length * 100).toFixed(1) + '%)' : '—'} · Avg profit TRIPLE: ${expT == null ? '—' : (expT >= 0 ? '+' : '') + expT.toFixed(4) + 'R'} · Still open: ${sigs.length - closed.length}`);
    for (const s of sigs) {
      L.push(`- ${s.status === 'CLOSED' ? (s.netTRIPLE > 0 ? 'WIN' : 'LOSS') : 'OPEN'} ${s.symbol} signal ${s.signalTime} entry ${s.entry}` +
        (s.status === 'CLOSED' ? ` exit ${s.exitTime} (${s.why}) netTRIPLE ${s.netTRIPLE >= 0 ? '+' : ''}${s.netTRIPLE}R` : ` lastClose ${s.lastCloseSeen}`));
    }
  }
  L.push('');
  L.push('_Ledger: tools/eyeofra-forward-ledger.json · Runner: tools/eyeofra-forward.js — run it again any day to add new signals and close finished trades._');
  fs.writeFileSync(MD_PATH, L.join('\n') + '\n');

  console.log(`\n[forward] frozenAt=${ledger.frozenAt} signals=${ledger.signals.length} added=${added} updated=${updated}`);
  for (const rule of RULES) {
    const sigs = ledger.signals.filter((s) => s.ruleId === rule.id);
    const closed = sigs.filter((s) => s.status === 'CLOSED');
    console.log(`  ${rule.id}: recorded=${sigs.length} closed=${closed.length} open=${sigs.length - closed.length}`);
    for (const s of sigs) console.log(`    ${s.status === 'CLOSED' ? (s.netTRIPLE > 0 ? 'WIN' : 'LOSS') : 'OPEN'} ${s.symbol} ${s.signalTime} entry=${s.entry}${s.status === 'CLOSED' ? ' netT=' + s.netTRIPLE + 'R (' + s.why + ')' : ' last=' + s.lastCloseSeen}`);
  }
}
if (require.main === module) main().catch((e) => { console.error('forward failed:', e.message); process.exit(1); });
