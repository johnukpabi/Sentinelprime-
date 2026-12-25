'use strict';
/*
  CANDLE DNA HUNTER · CLASSIFIED
  Immutable final-call ledger and lifecycle contract.

  This is intentionally separate from the detector. A detector may be revised;
  a confirmed trade may not. Once confirmed, this module seals the exact
  entry/stop/target map and refuses any later level substitution.
*/
const crypto = require('crypto');

const STATE = Object.freeze({
  FORMING_BUY: 'FORMING_BUY',
  FORMING_SELL: 'FORMING_SELL',
  BUY_NOW: 'BUY_NOW',
  SELL_NOW: 'SELL_NOW',
  GOING_WELL: 'GOING_WELL',
  HOLD_WAIT: 'HOLD_WAIT',
  INVALID_NO_TRADE: 'INVALID_NO_TRADE',
  WON: 'WON',
  CLOSED: 'CLOSED'
});
const FORMING = new Set([STATE.FORMING_BUY, STATE.FORMING_SELL]);
const NOW = new Set([STATE.BUY_NOW, STATE.SELL_NOW]);
const TERMINAL = new Set([STATE.INVALID_NO_TRADE, STATE.WON, STATE.CLOSED]);
const NEXT = Object.freeze({
  [STATE.BUY_NOW]: new Set([STATE.GOING_WELL, STATE.HOLD_WAIT, STATE.INVALID_NO_TRADE, STATE.WON, STATE.CLOSED]),
  [STATE.SELL_NOW]: new Set([STATE.GOING_WELL, STATE.HOLD_WAIT, STATE.INVALID_NO_TRADE, STATE.WON, STATE.CLOSED]),
  [STATE.GOING_WELL]: new Set([STATE.GOING_WELL, STATE.HOLD_WAIT, STATE.INVALID_NO_TRADE, STATE.WON, STATE.CLOSED]),
  [STATE.HOLD_WAIT]: new Set([STATE.GOING_WELL, STATE.HOLD_WAIT, STATE.INVALID_NO_TRADE, STATE.WON, STATE.CLOSED])
});

function stable(value) {
  if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + stable(value[k])).join(',') + '}';
  return JSON.stringify(value);
}
function hash(value) { return crypto.createHash('sha256').update(stable(value)).digest('hex'); }
function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value)) deepFreeze(v);
  }
  return value;
}
function finite(n, label) {
  if (!Number.isFinite(n)) throw new TypeError(`Candle DNA ledger: ${label} must be a finite number`);
  return n;
}
function iso(t) {
  const d = t == null ? new Date() : new Date(t);
  if (Number.isNaN(+d)) throw new TypeError('Candle DNA ledger: timestamp is invalid');
  return d.toISOString();
}

/* Normalises one final plan. There is deliberately no update function. */
function normalizePlan(input) {
  if (!input || typeof input !== 'object') throw new TypeError('Candle DNA ledger: final plan is required');
  const side = String(input.side || '').toLowerCase();
  if (side !== 'buy' && side !== 'sell') throw new TypeError("Candle DNA ledger: final plan side must be 'buy' or 'sell'");
  const entry = finite(input.entry, 'entry');
  const stop = finite(input.stop, 'stop');
  const raw = input.targets || [input.tp1, input.tp2, input.tp3].filter(v => v != null);
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 3) throw new RangeError('Candle DNA ledger: final plan needs one to three targets');
  const targets = raw.map((x, i) => finite(x, `TP${i + 1}`));
  const dir = side === 'buy' ? 1 : -1;
  if ((entry - stop) * dir <= 0) throw new RangeError(`Candle DNA ledger: a ${side} stop must be on the risk side of entry`);
  let last = entry;
  for (let i = 0; i < targets.length; i++) {
    if ((targets[i] - entry) * dir <= 0) throw new RangeError(`Candle DNA ledger: TP${i + 1} must be on the reward side of entry`);
    if ((targets[i] - last) * dir <= 0) throw new RangeError('Candle DNA ledger: targets must progress outward from entry');
    last = targets[i];
  }
  const risk = Math.abs(entry - stop);
  const plan = {
    side, entry, stop, targets,
    tp1: targets[0],
    ...(targets[1] == null ? {} : { tp2: targets[1] }),
    ...(targets[2] == null ? {} : { tp3: targets[2] }),
    risk,
    rewardR: targets.map(x => +((Math.abs(x - entry) / risk).toFixed(8))),
    timeframe: String(input.timeframe || 'UNSPECIFIED'),
    method: String(input.method || 'CANDLE_DNA')
  };
  return deepFreeze(plan);
}

function makeForming({ instrument, side, observedAt, evidence, watch }) {
  side = String(side || '').toLowerCase();
  if (side !== 'buy' && side !== 'sell') throw new TypeError("Candle DNA ledger: forming side must be 'buy' or 'sell'");
  if (!instrument || typeof instrument !== 'string') throw new TypeError('Candle DNA ledger: instrument is required');
  if (!evidence || typeof evidence !== 'object') throw new TypeError('Candle DNA ledger: forming evidence is required');
  if (watch && watch.plan) throw new Error('Candle DNA ledger: forming may carry watch levels, never a final plan');
  return deepFreeze({
    kind: 'CANDLE_DNA_FORMING', version: 1, instrument, side,
    state: side === 'buy' ? STATE.FORMING_BUY : STATE.FORMING_SELL,
    observedAt: iso(observedAt),
    evidence: deepFreeze({ ...evidence }),
    watch: watch ? deepFreeze({ ...watch }) : null
  });
}

/* Turns a separate Forming thesis or direct verified evidence into a permanent call.
   It snapshots the exact inference evidence, but only the plan is used to draw levels. */
function confirm({ instrument, observedAt, plan, evidence, formingId = null, decisionAt = null }) {
  if (!instrument || typeof instrument !== 'string') throw new TypeError('Candle DNA ledger: instrument is required');
  if (!evidence || typeof evidence !== 'object') throw new TypeError('Candle DNA ledger: confirmation evidence is required');
  const fixed = normalizePlan(plan), sealedAt = iso(decisionAt);
  const state = fixed.side === 'buy' ? STATE.BUY_NOW : STATE.SELL_NOW;
  const evidenceSnapshot = deepFreeze({ ...evidence });
  const fingerprint = hash({ instrument, observedAt: iso(observedAt), side: fixed.side, plan: fixed, evidence: evidenceSnapshot, formingId });
  const tradeId = `CDNA-${fingerprint.slice(0, 20).toUpperCase()}`;
  const opened = {
    kind: 'CANDLE_DNA_FINAL', version: 1, tradeId, instrument,
    observedAt: iso(observedAt), confirmedAt: sealedAt, state,
    plan: fixed, planSeal: hash(fixed), evidence: evidenceSnapshot, formingId,
    history: deepFreeze([{ at: sealedAt, state, reason: 'Candle DNA confirmation sealed the final plan.' }])
  };
  return deepFreeze(opened);
}

function assertFinal(record) {
  if (!record || record.kind !== 'CANDLE_DNA_FINAL') throw new TypeError('Candle DNA ledger: a final trade record is required');
  const fixed = normalizePlan(record.plan);
  if (hash(fixed) !== record.planSeal) throw new Error('Candle DNA ledger: locked plan mismatch — changing entry, stop or targets is forbidden');
  if (!NOW.has(record.history[0].state)) throw new Error('Candle DNA ledger: malformed final record');
  return record;
}

/* All live health changes retain exactly the same sealed plan. */
function transition(record, { state, at = null, reason, price = null, details = null }) {
  assertFinal(record);
  if (TERMINAL.has(record.state)) throw new Error('Candle DNA ledger: a terminal trade cannot transition');
  if (!Object.values(STATE).includes(state) || FORMING.has(state) || NOW.has(state)) throw new Error('Candle DNA ledger: target must be a post-confirmation lifecycle state');
  if (!NEXT[record.state] || !NEXT[record.state].has(state)) throw new Error(`Candle DNA ledger: ${record.state} cannot transition to ${state}`);
  if (!reason || typeof reason !== 'string') throw new TypeError('Candle DNA ledger: every lifecycle transition needs an exact reason');
  if (price != null) finite(price, 'price');
  const event = deepFreeze({ at: iso(at), state, reason, ...(price == null ? {} : { price }), ...(details == null ? {} : { details: deepFreeze({ ...details }) }) });
  const next = { ...record, state, history: deepFreeze([...record.history, event]) };
  if (next.plan !== record.plan || next.planSeal !== record.planSeal) throw new Error('Candle DNA ledger: immutable-plan invariant failed');
  return deepFreeze(next);
}

/* Renderer input: price may change; locked levels never do. */
function chartMap(record, { currentPrice = null, asOf = null } = {}) {
  assertFinal(record);
  if (currentPrice != null) finite(currentPrice, 'currentPrice');
  const p = record.plan;
  return deepFreeze({
    tradeId: record.tradeId, instrument: record.instrument, state: record.state,
    side: p.side, entry: p.entry, stop: p.stop, tp1: p.tp1,
    ...(p.tp2 == null ? {} : { tp2: p.tp2 }), ...(p.tp3 == null ? {} : { tp3: p.tp3 }),
    targets: p.targets, risk: p.risk, rewardR: p.rewardR,
    zones: deepFreeze({ risk: [p.entry, p.stop], reward: [p.entry, p.targets[p.targets.length - 1]] }),
    signalAt: record.observedAt, lockedAt: record.confirmedAt, planSeal: record.planSeal,
    ...(currentPrice == null ? {} : { currentPrice, asOf: iso(asOf) })
  });
}

module.exports = { STATE, makeForming, normalizePlan, confirm, assertFinal, transition, chartMap };
