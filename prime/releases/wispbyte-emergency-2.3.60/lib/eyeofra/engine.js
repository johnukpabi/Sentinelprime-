'use strict';
/*
  SENTINEL PRIME · EYE OF RA
  Native Candle Intelligence orchestration contract — research mode only.

  This is the bridge between Candle DNA evidence and the Sentinel lifecycle.
  It does NOT have a default trading rule. A model must first pass the research
  gate; even then this module runs it only in research mode until an explicit
  future Sentinel integration / John decision is made.
*/
const DNA = require('./features');
const Structure = require('./structure');
const Zones = require('./zones');
const MultiTimeframe = require('./multitimeframe');
const Ledger = require('./ledger');
const Gate = require('./research-gate');
const namedCatalog = require('./named-pattern-catalog.json');

function validateBars(bars) {
  if (!Array.isArray(bars) || bars.length < 81) throw new RangeError('Eye of Ra requires at least 81 closed candles');
  let last = -Infinity;
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    if (!b || !Number.isFinite(b.t) || !Number.isFinite(b.o) || !Number.isFinite(b.h) || !Number.isFinite(b.l) || !Number.isFinite(b.c)) throw new TypeError(`Eye of Ra invalid candle at ${i}`);
    if (b.h < Math.max(b.o,b.c) || b.l > Math.min(b.o,b.c) || b.h < b.l) throw new RangeError(`Eye of Ra invalid OHLC geometry at ${i}`);
    if (b.t <= last) throw new RangeError('Eye of Ra candles must be strictly chronological');
    if (b.complete === false) throw new Error('Eye of Ra accepts closed candles only');
    last = b.t;
  }
}
function frozen(value) { return Object.freeze(value); }
/* Attach confirmed market-structure context without replacing raw Candle DNA.
   Every event here was known at the analysed candle close; no pivot or level can
   be moved later by this enrichment layer. */
function withStructure(dna, state, close) {
  const A = Math.max(Number.EPSILON, dna.atr);
  const eventFlags = {};
  for (const event of state.events) eventFlags[`STRUCT_${event.type}`] = 1;
  const structure = frozen({
    trend: state.trend,
    lastSwingHigh: state.lastHigh ? frozen({ ...state.lastHigh }) : null,
    lastSwingLow: state.lastLow ? frozen({ ...state.lastLow }) : null,
    events: frozen(state.events.map(x => frozen({ ...x }))),
    distanceToHighATR: state.lastHigh ? (state.lastHigh.price - close) / A : NaN,
    distanceToLowATR: state.lastLow ? (close - state.lastLow.price) / A : NaN
  });
  return { ...dna, structure, events: { ...dna.events, ...eventFlags }, vector: { ...dna.vector, structureTrend: state.trend, structureDistanceHighATR: structure.distanceToHighATR, structureDistanceLowATR: structure.distanceToLowATR, ...eventFlags } };
}
function withZones(dna, state) {
  const eventFlags = {};
  for (const event of state.events) eventFlags[`ZONE_${event.type}`] = 1;
  const zones = frozen({
    fresh: frozen(state.freshZones.map(x => frozen({ ...x }))),
    events: frozen(state.events.map(x => frozen({ ...x }))),
    distanceToDemandATR: state.distanceToDemandATR,
    distanceToSupplyATR: state.distanceToSupplyATR
  });
  return { ...dna, zones, events: { ...dna.events, ...eventFlags }, vector: { ...dna.vector, zoneDistanceDemandATR: zones.distanceToDemandATR, zoneDistanceSupplyATR: zones.distanceToSupplyATR, ...eventFlags } };
}
function compactDNA(dna) {
  return frozen({
    schema: DNA.schema().version, t: dna.t, categorical: frozen({ ...dna.categorical }),
    regime: frozen({ ...dna.regime }), events: frozen({ ...dna.events }),
    structure: dna.structure ? frozen({ ...dna.structure }) : null,
    zones: dna.zones ? frozen({ ...dna.zones }) : null,
    // A model may receive the full vector in memory; the immutable trade record stores a readable snapshot.
    vectorHash: require('crypto').createHash('sha256').update(JSON.stringify(dna.vector)).digest('hex')
  });
}
function higherTimeframeContext(lowerBars, lowerTimeframe, higherTimeframes) {
  if (!Array.isArray(higherTimeframes)) throw new TypeError('Eye of Ra higherTimeframes must be an array');
  return frozen(higherTimeframes.map(source => {
    if (!source || typeof source.timeframe !== 'string' || !Array.isArray(source.bars)) throw new TypeError('Eye of Ra higher timeframe needs timeframe and bars');
    const point = MultiTimeframe.align(lowerBars, source.bars, { lowerTimeframe, higherTimeframe:source.timeframe }).at(-1);
    return frozen({ timeframe:source.timeframe, ready:!!point.snapshot, higherIndex:point.higherIndex, higherClosedAt:point.higherClosedAt, snapshot:point.snapshot });
  }));
}
function decideShape(verdict) {
  if (!verdict || typeof verdict !== 'object') throw new TypeError('Eye of Ra rule returned no verdict');
  if (!['FORMING','FINAL','HOLD_WAIT'].includes(verdict.kind)) throw new Error('Eye of Ra rule verdict must be FORMING, FINAL or HOLD_WAIT');
  if (!verdict.reason || typeof verdict.reason !== 'string') throw new Error('Eye of Ra rule verdict needs an exact reason');
  if ((verdict.kind === 'FORMING' || verdict.kind === 'FINAL') && !['buy','sell'].includes(String(verdict.side).toLowerCase())) throw new Error('Eye of Ra directional verdict needs buy or sell side');
  if (verdict.kind === 'FINAL' && !verdict.plan) throw new Error('Eye of Ra FINAL verdict requires an exact plan');
  return verdict;
}

class EyeOfRaResearchEngine {
  constructor() { this.rules = new Map(); }
  registerRule({ id, evidence, decide }) {
    if (!id || typeof id !== 'string') throw new TypeError('Eye of Ra rule id is required');
    if (typeof decide !== 'function') throw new TypeError('Eye of Ra rule decide function is required');
    const promotion = Gate.promotion(evidence);
    if (!promotion.pass) throw new Error(`Eye of Ra rule ${id} failed the research gate: ${promotion.errors.join('; ')}`);
    this.rules.set(id, frozen({ id, evidence, decide, promotion }));
    return promotion;
  }
  assess({ mode = 'research', instrument, timeframe, bars, higherTimeframes = [], namedAnnotations = [] }) {
    if (mode !== 'research') throw new Error('Eye of Ra is not enabled for live Sentinel Prime use');
    if (!instrument || typeof instrument !== 'string') throw new TypeError('Eye of Ra instrument is required');
    if (!timeframe || typeof timeframe !== 'string') throw new TypeError('Eye of Ra timeframe is required');
    validateBars(bars);
    const prepared = DNA.prepare(bars), i = bars.length - 1, rawDNA = DNA.contextualDNA(bars,i,prepared);
    if (!rawDNA) throw new Error('Eye of Ra needs more stable history for this candle');
    const structure = Structure.analyse(bars).at(-1);
    const zoneState = Zones.analyse(bars).at(-1);
    const dna = withZones(withStructure(rawDNA, structure, bars[i].c), zoneState);
    const higherContext = higherTimeframeContext(bars, timeframe, higherTimeframes);
    const common = frozen({ instrument, timeframe, observedAt:bars[i].t, dna, higherContext, namedAnnotations:Object.freeze([...namedAnnotations]), namedPatternReference:namedCatalog.canonicalCount });
    const outputs=[];
    for (const rule of this.rules.values()) {
      const verdict=decideShape(rule.decide(common));
      outputs.push(frozen({ ruleId:rule.id, verdict, evidenceGate:rule.promotion.stage }));
    }
    const finals=outputs.filter(x=>x.verdict.kind==='FINAL'), forming=outputs.filter(x=>x.verdict.kind==='FORMING');
    // Conflicting final directions are not arbitrated by a score: Sentinel waits.
    if (new Set(finals.map(x=>x.verdict.side)).size>1) return frozen({ engine:'EYE_OF_RA', state:Ledger.STATE.HOLD_WAIT, instrument,timeframe,observedAt:bars[i].t, dna:compactDNA(dna), higherContext, reason:'Independent validated Candle DNA rules conflict in direction; no trade is permitted.', outputs });
    if (finals.length) {
      const selected=finals[0], v=selected.verdict;
      const record=Ledger.confirm({ instrument, observedAt:bars[i].t, plan:v.plan, evidence:{ ruleId:selected.ruleId, reason:v.reason, dna:compactDNA(dna), higherContext, namedAnnotations:[...namedAnnotations] } });
      return frozen({ engine:'EYE_OF_RA', state:record.state, ruleId:selected.ruleId, record, chart:Ledger.chartMap(record), outputs });
    }
    if (forming.length) {
      const selected=forming[0], v=selected.verdict;
      const watch=v.watch ? { ...v.watch } : null;
      const record=Ledger.makeForming({ instrument, side:v.side, observedAt:bars[i].t, evidence:{ ruleId:selected.ruleId, reason:v.reason, dna:compactDNA(dna), higherContext, namedAnnotations:[...namedAnnotations] }, watch });
      return frozen({ engine:'EYE_OF_RA', state:record.state, ruleId:selected.ruleId, record, outputs });
    }
    const reason=outputs[0] && outputs[0].verdict.reason || 'No validated Candle DNA rule has produced a qualified direction.';
    return frozen({ engine:'EYE_OF_RA', state:Ledger.STATE.HOLD_WAIT, instrument,timeframe,observedAt:bars[i].t, dna:compactDNA(dna), higherContext, reason, outputs });
  }
}
module.exports={ EyeOfRaResearchEngine, validateBars, withStructure, higherTimeframeContext };
