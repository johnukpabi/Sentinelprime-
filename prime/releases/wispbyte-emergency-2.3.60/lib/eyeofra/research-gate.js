'use strict';
/*
  EYE OF RA · CANDLE DNA HUNTER · CLASSIFIED
  Research promotion gate.

  A motif may be interesting; it may NOT become a Sentinel Prime signal simply
  because an in-sample backtest looks exceptional. This gate accepts an audit
  record only when the complete research protocol has been carried out.
  Passing this gate does not deploy anything: a separate explicit John decision
  is required before any live integration.
*/
const POLICY = Object.freeze({
  version: 'EYE_OF_RA_RESEARCH_GATE_v1',
  requiredUniverseLanes: Object.freeze(['forex', 'metals', 'energy', 'indices', 'crypto']),
  requiredCosts: Object.freeze(['base', 'double', 'triple']),
  minTradesPerPrimaryResult: 40,
  minYears: 4,
  minOosWinRate: 0.98,
  minOosExpectancyR: 0,
  maxProbabilityOfBacktestOverfitting: 0.05,
  maxSpaConsistentPValue: 0.05,
  requiredReplayAssertions: Object.freeze([
    'closed_candle_only', 'next_decision_availability', 'no_future_feature_change',
    'higher_timeframe_close_alignment', 'spread_commission_slippage',
    'conservative_same_bar_stop_first', 'locked_plan_non_repaint',
    'lifecycle_state_replay'
  ])
});
const truth = (x, path, errors) => { if (x !== true) errors.push(`${path} must be true`); };
const finite = (x, path, errors) => { if (!Number.isFinite(x)) errors.push(`${path} must be a finite number`); };
const inUnit = (x, path, errors) => { finite(x,path,errors); if (Number.isFinite(x)&&(x<0||x>1))errors.push(`${path} must be between 0 and 1`); };
const list = (x, path, errors) => { if (!Array.isArray(x)||!x.length) errors.push(`${path} must be a non-empty array`); return Array.isArray(x)?x:[]; };

function coverage(rows, key) { return new Set(rows.map(x=>x[key])).size; }
function audit(evidence, policy = POLICY) {
  const errors=[], warnings=[];
  if (!evidence || typeof evidence !== 'object') return { pass:false, errors:['evidence must be an object'], warnings, policy:policy.version };
  // Immutable research identity: records exactly what was searched, on which data and code.
  if (!evidence.rule || typeof evidence.rule.id !== 'string' || !evidence.rule.id) errors.push('rule.id is required');
  if (!evidence.rule || typeof evidence.rule.version !== 'string' || !evidence.rule.version) errors.push('rule.version is required');
  if (!evidence.research || typeof evidence.research.codeHash !== 'string' || evidence.research.codeHash.length < 12) errors.push('research.codeHash is required');
  if (!evidence.research || typeof evidence.research.candidateLedgerHash !== 'string' || evidence.research.candidateLedgerHash.length < 12) errors.push('research.candidateLedgerHash is required');
  if (!evidence.data || typeof evidence.data.sourceManifestHash !== 'string' || evidence.data.sourceManifestHash.length < 12) errors.push('data.sourceManifestHash is required');
  truth(evidence.data && evidence.data.completeBarsOnly,'data.completeBarsOnly',errors);
  truth(evidence.data && evidence.data.duplicateGapAuditPassed,'data.duplicateGapAuditPassed',errors);
  truth(evidence.data && evidence.data.pointInTimeAvailabilityAudited,'data.pointInTimeAvailabilityAudited',errors);
  const lanes=list(evidence.data && evidence.data.lanes,'data.lanes',errors);
  for(const lane of policy.requiredUniverseLanes)if(!lanes.includes(lane))errors.push(`data.lanes must include ${lane}`);
  // Bias and causal-replay gates.
  const replay=evidence.replay || {};
  for(const key of policy.requiredReplayAssertions)truth(replay[key],`replay.${key}`,errors);
  finite(replay.totalClosedDecisions,'replay.totalClosedDecisions',errors);
  if(Number.isFinite(replay.totalClosedDecisions)&&replay.totalClosedDecisions<policy.minTradesPerPrimaryResult)errors.push(`replay.totalClosedDecisions must be at least ${policy.minTradesPerPrimaryResult}`);
  // Chronology must include frozen OOS and walk-forward, not a single lucky split.
  const oos=evidence.oos || {};
  truth(oos.frozenAfterSelection,'oos.frozenAfterSelection',errors);
  if(typeof oos.selectionManifestHash!=='string'||oos.selectionManifestHash.length<12)errors.push('oos.selectionManifestHash is required');
  truth(oos.noUnselectedCandidateEvaluated,'oos.noUnselectedCandidateEvaluated',errors);
  inUnit(oos.winRate,'oos.winRate',errors); finite(oos.expectancyR,'oos.expectancyR',errors); finite(oos.tradeCount,'oos.tradeCount',errors);
  if(Number.isFinite(oos.tradeCount)&&oos.tradeCount<policy.minTradesPerPrimaryResult)errors.push(`oos.tradeCount must be at least ${policy.minTradesPerPrimaryResult}`);
  if(Number.isFinite(oos.winRate)&&oos.winRate<policy.minOosWinRate)errors.push(`oos.winRate is below ${policy.minOosWinRate}`);
  if(Number.isFinite(oos.expectancyR)&&oos.expectancyR<=policy.minOosExpectancyR)errors.push('oos.expectancyR must be positive');
  const walk=list(evidence.walkForward,'walkForward',errors);
  if(walk.length && walk.some((x,i)=>x && (x.trainEnd>=x.testStart || x.testStart>=x.testEnd)))errors.push('walkForward contains a non-chronological fold');
  if(walk.length && walk.some(x=>!x.parametersFrozenBeforeTest))errors.push('every walkForward fold must freeze selection before its test window');
  if(walk.length && walk.some(x=>!x.purgedTrainingLabelOverlapExcluded))errors.push('every walkForward fold must purge training labels that overlap its test window');
  if(walk.length && walk.some(x=>!x.testLabelsFullyContained))errors.push('every walkForward fold must exclude outcomes that realise after its test window');
  if(walk.length && walk.some(x=>!Number.isFinite(x.netExpectancyR)))errors.push('every walkForward fold requires netExpectancyR');
  if(walk.length && walk.filter(x=>x.netExpectancyR>0).length/walk.length<.6)warnings.push('fewer than 60% of walk-forward folds have positive net expectancy');
  // Validation distribution: no hiding weak years/lane/regime pockets.
  const yearly=list(evidence.breakdowns && evidence.breakdowns.years,'breakdowns.years',errors);
  if(yearly.length && coverage(yearly,'year')<policy.minYears)errors.push(`breakdowns.years must cover at least ${policy.minYears} years`);
  if(yearly.length && yearly.some(x=>!Number.isFinite(x.tradeCount)||!Number.isFinite(x.expectancyR)))errors.push('every yearly row needs tradeCount and expectancyR');
  const laneRows=list(evidence.breakdowns && evidence.breakdowns.lanes,'breakdowns.lanes',errors);
  for(const lane of policy.requiredUniverseLanes)if(!laneRows.some(x=>x.lane===lane))errors.push(`breakdowns.lanes must include ${lane}`);
  const regimes=list(evidence.breakdowns && evidence.breakdowns.regimes,'breakdowns.regimes',errors);
  if(regimes.length && regimes.some(x=>!x.regime||!Number.isFinite(x.tradeCount)||!Number.isFinite(x.expectancyR)))errors.push('every regime row needs regime, tradeCount and expectancyR');
  // Costs must be adverse and resilient; zero-cost is not a valid claim.
  const costs=list(evidence.costSensitivity,'costSensitivity',errors);
  for(const condition of policy.requiredCosts) {
    const row=costs.find(x=>x.condition===condition);
    if(!row)errors.push(`costSensitivity must include ${condition}`);
    else { finite(row.netExpectancyR,`costSensitivity.${condition}.netExpectancyR`,errors); if(condition!=='base'&&Number.isFinite(row.netExpectancyR)&&row.netExpectancyR<=0)errors.push(`costSensitivity.${condition}.netExpectancyR must remain positive`); }
  }
  // Search-wide multiple-testing control, not winner-only statistics.
  const stats=evidence.statistics || {};
  finite(stats.candidateCount,'statistics.candidateCount',errors); if(Number.isFinite(stats.candidateCount)&&stats.candidateCount<1)errors.push('statistics.candidateCount must be positive');
  inUnit(stats.pbo,'statistics.pbo',errors); if(Number.isFinite(stats.pbo)&&stats.pbo>policy.maxProbabilityOfBacktestOverfitting)errors.push(`statistics.pbo exceeds ${policy.maxProbabilityOfBacktestOverfitting}`);
  inUnit(stats.spaConsistentPValue,'statistics.spaConsistentPValue',errors); if(Number.isFinite(stats.spaConsistentPValue)&&stats.spaConsistentPValue>policy.maxSpaConsistentPValue)errors.push(`statistics.spaConsistentPValue exceeds ${policy.maxSpaConsistentPValue}`);
  truth(stats.searchFamilyTestedJointly,'statistics.searchFamilyTestedJointly',errors);
  truth(stats.bootstrapSeedFrozen,'statistics.bootstrapSeedFrozen',errors);
  // Product acceptance: operational decision and permanent map must be replay-validated.
  truth(evidence.product && evidence.product.formingSeparateFromFinal,'product.formingSeparateFromFinal',errors);
  truth(evidence.product && evidence.product.finalPlanImmutable,'product.finalPlanImmutable',errors);
  truth(evidence.product && evidence.product.tpLabelsValidated,'product.tpLabelsValidated',errors);
  truth(evidence.product && evidence.product.noAutoDeployment,'product.noAutoDeployment',errors);
  return Object.freeze({ pass:errors.length===0, errors:Object.freeze(errors), warnings:Object.freeze(warnings), policy:policy.version, candidate:evidence.rule && evidence.rule.id || null });
}
function promotion(evidence, policy=POLICY) {
  const result=audit(evidence,policy);
  return Object.freeze({ ...result, stage:result.pass?'SENTINEL_REVIEW_REQUIRED':'RESEARCH_ONLY', liveDeploymentAllowed:false, note:result.pass?'Research evidence is complete; Sentinel review and John approval remain mandatory.':'Evidence is incomplete or failed; this candidate cannot leave research.' });
}
module.exports={ POLICY, audit, promotion };
