'use strict';
/* Pre-registered cost-aware replay. It is deliberately conservative: if TP and
   SL can both occur inside an OHLC bar, the stop is assumed first. */
const finite = x => Number.isFinite(+x);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
function costPrice(costs, stress) {
  const c = costs || {}, spread = +((c.spreadModel || {}).adversePrice), commission = +((c.commissionModel || {}).roundTripPrice), slip = +((c.slippage || {})[stress]);
  return [spread, commission, slip].every(x => Number.isFinite(x) && x >= 0) ? spread + commission + 2 * slip : NaN;
}
function planFor({ bars, index, atr, match, costs, stress = 'base', targetR = 1, maxHoldBars = 24 }) {
  const next = bars[index + 1], decision = bars[index], patternStart = Math.max(0, index - 2), pattern = bars.slice(patternStart, index + 1);
  if (!next || !decision || !(atr > 0) || !match || !['bullish', 'bearish'].includes(match.bias)) return null;
  const direction = match.bias === 'bullish' ? 1 : -1, patternLow = Math.min(...pattern.map(x => x.l)), patternHigh = Math.max(...pattern.map(x => x.h));
  const buffer = .10 * atr, rawEntry = next.o;
  const entry = direction === 1 ? rawEntry + costPrice(costs, stress) / 2 : rawEntry - costPrice(costs, stress) / 2;
  let stop = direction === 1 ? patternLow - buffer : patternHigh + buffer;
  let risk = Math.abs(entry - stop);
  if (!(risk > 0)) return null;
  // Avoid unrealistically tiny stops when candle geometry compresses.
  const minRisk = .80 * atr;
  if (risk < minRisk) { stop = entry - direction * minRisk; risk = minRisk; }
  const target = entry + direction * risk * targetR;
  return Object.freeze({ decisionAt: decision.t, entryAt: next.t, patternId: match.patternId, patternVersion: match.patternVersion, direction: direction === 1 ? 'long' : 'short', entry, stop, target, risk, targetR, maxHoldBars, stress, costPrice: costPrice(costs, stress), ruleVersion: 'AMUN_RA_REPLAY_V1' });
}
function hit(bar, plan) {
  const stopHit = plan.direction === 'long' ? bar.l <= plan.stop : bar.h >= plan.stop;
  const targetHit = plan.direction === 'long' ? bar.h >= plan.target : bar.l <= plan.target;
  if (stopHit && targetHit) return 'AMBIGUOUS_STOP_FIRST';
  if (stopHit) return 'STOP'; if (targetHit) return 'TARGET'; return null;
}
function replayPlan({ bars, entryIndex, plan }) {
  if (!plan || !Array.isArray(bars) || !Number.isInteger(entryIndex)) return null;
  const finalIndex = Math.min(bars.length - 1, entryIndex + plan.maxHoldBars - 1);
  if (entryIndex >= bars.length) return Object.freeze({ plan, status: 'UNREALISED', exitAt: null, exit: null, grossR: null, netR: null, barsHeld: 0 });
  for (let i = entryIndex; i <= finalIndex; i++) {
    const result = hit(bars[i], plan);
    if (result) {
      const grossR = result === 'TARGET' ? plan.targetR : -1;
      const netR = grossR - plan.costPrice / plan.risk;
      return Object.freeze({ plan, status: result === 'TARGET' ? 'TARGET' : 'STOP', exitAt: bars[i].t, exit: result === 'TARGET' ? plan.target : plan.stop, grossR, netR, barsHeld: i - entryIndex + 1, conservative: result === 'AMBIGUOUS_STOP_FIRST' });
    }
  }
  const last = bars[finalIndex], signed = plan.direction === 'long' ? last.c - plan.entry : plan.entry - last.c;
  const grossR = signed / plan.risk, netR = grossR - plan.costPrice / plan.risk;
  return Object.freeze({ plan, status: 'TIME', exitAt: last.t, exit: last.c, grossR, netR, barsHeld: finalIndex - entryIndex + 1, conservative: false });
}
function replayEvent({ bars, atr, event, dataset, costs, stress = 'base', targetR = 1, maxHoldBars = 24 }) {
  const rows = [];
  for (const match of event.selected || []) {
    if (!['bullish', 'bearish'].includes(match.bias)) { rows.push(Object.freeze({ state: 'ABSTAIN', reason: 'neutral-or-contextual pattern has no registered directional plan', event, match })); continue; }
    const plan = planFor({ bars, index: event.index, atr: atr[event.index], match, costs, stress, targetR, maxHoldBars });
    const outcome = plan ? replayPlan({ bars, entryIndex: event.index + 1, plan }) : null;
    rows.push(Object.freeze({ state: outcome ? 'REPLAYED' : 'ABSTAIN', reason: outcome ? null : 'insufficient next bar or invalid plan', dataset, event, match, plan, outcome }));
  }
  return rows;
}
function metrics(rows) {
  const closed = rows.filter(x => x && x.state === 'REPLAYED' && x.outcome && Number.isFinite(x.outcome.netR));
  let equity = 0, peak = 0, drawdown = 0;
  for (const x of closed) { equity += x.outcome.netR; peak = Math.max(peak, equity); drawdown = Math.min(drawdown, equity - peak); }
  const wins = closed.filter(x => x.outcome.netR > 0).length, losses = closed.filter(x => x.outcome.netR < 0).length;
  const grossWin = closed.filter(x => x.outcome.netR > 0).reduce((s, x) => s + x.outcome.netR, 0), grossLoss = Math.abs(closed.filter(x => x.outcome.netR < 0).reduce((s, x) => s + x.outcome.netR, 0));
  return Object.freeze({ occurrences: rows.length, closed: closed.length, abstained: rows.filter(x => x.state === 'ABSTAIN').length, wins, losses, timeouts: closed.filter(x => x.outcome.status === 'TIME').length, netR: +equity.toFixed(8), expectancyR: closed.length ? +(equity / closed.length).toFixed(8) : null, winRate: closed.length ? +(wins / closed.length).toFixed(8) : null, profitFactor: grossLoss ? +(grossWin / grossLoss).toFixed(8) : grossWin ? null : 0, maxDrawdownR: +drawdown.toFixed(8) });
}
module.exports = { costPrice, planFor, replayPlan, replayEvent, metrics };
