'use strict';
const assert=require('assert');
const {EyeOfRaResearchEngine}=require('./engine');
const evidence={
  rule:{id:'UNIT_ONLY_TEST_RULE',version:'0.0-test'}, research:{codeHash:'0123456789abcdef',candidateLedgerHash:'abcdef0123456789'},
  data:{sourceManifestHash:'fedcba9876543210',completeBarsOnly:true,duplicateGapAuditPassed:true,pointInTimeAvailabilityAudited:true,lanes:['forex','metals','energy','indices','crypto']},
  replay:{closed_candle_only:true,next_decision_availability:true,no_future_feature_change:true,higher_timeframe_close_alignment:true,spread_commission_slippage:true,conservative_same_bar_stop_first:true,locked_plan_non_repaint:true,lifecycle_state_replay:true,totalClosedDecisions:80},
  oos:{frozenAfterSelection:true,selectionManifestHash:'1234567890abcdef',noUnselectedCandidateEvaluated:true,winRate:.99,expectancyR:.11,tradeCount:55},
  walkForward:[{trainEnd:'2019-12-31',testStart:'2020-01-01',testEnd:'2020-12-31',parametersFrozenBeforeTest:true,purgedTrainingLabelOverlapExcluded:true,testLabelsFullyContained:true,netExpectancyR:.07},{trainEnd:'2020-12-31',testStart:'2021-01-01',testEnd:'2021-12-31',parametersFrozenBeforeTest:true,purgedTrainingLabelOverlapExcluded:true,testLabelsFullyContained:true,netExpectancyR:.05}],
  breakdowns:{years:[{year:2019,tradeCount:20,expectancyR:.1},{year:2020,tradeCount:20,expectancyR:.1},{year:2021,tradeCount:20,expectancyR:.1},{year:2022,tradeCount:20,expectancyR:.1}],lanes:[{lane:'forex'},{lane:'metals'},{lane:'energy'},{lane:'indices'},{lane:'crypto'}],regimes:[{regime:'TREND',tradeCount:40,expectancyR:.1}]},
  costSensitivity:[{condition:'base',netExpectancyR:.12},{condition:'double',netExpectancyR:.08},{condition:'triple',netExpectancyR:.04}],
  statistics:{candidateCount:210,pbo:.03,spaConsistentPValue:.02,searchFamilyTestedJointly:true,bootstrapSeedFrozen:true},
  product:{formingSeparateFromFinal:true,finalPlanImmutable:true,tpLabelsValidated:true,noAutoDeployment:true}
};
const bars=[];for(let i=0;i<100;i++){const o=100+i*.1,c=o+(i%3===0?-.05:.12);bars.push({t:Date.UTC(2023,0,1)+i*4*3600000,o,h:Math.max(o,c)+.3,l:Math.min(o,c)-.25,c,complete:true});}
const E=new EyeOfRaResearchEngine();
assert.throws(()=>E.registerRule({id:'bad',evidence:{},decide:()=>({})}),/failed the research gate/);
let sawStructure=false,sawZones=false;
const promotion=E.registerRule({id:'unit-final',evidence,decide:({dna})=>{sawStructure=!!dna.structure&&Number.isFinite(dna.vector.structureTrend);sawZones=!!dna.zones&&Object.hasOwn(dna.vector,'zoneDistanceDemandATR');return {kind:'FINAL',side:'buy',reason:'Synthetic unit only: validates native final-plan path.',plan:{side:'buy',entry:dna.numeric.closeReturnATR+120,stop:dna.numeric.closeReturnATR+119,targets:[dna.numeric.closeReturnATR+121,dna.numeric.closeReturnATR+122,dna.numeric.closeReturnATR+123],timeframe:'H4'}};}});
assert.equal(promotion.liveDeploymentAllowed,false);
const out=E.assess({instrument:'EURUSD',timeframe:'H4',bars,namedAnnotations:[{source:'test',name:'synthetic'}]});
assert(sawStructure,'engine must provide causal structure context alongside Candle DNA');
assert(sawZones,'engine must provide causal supply/demand zone context alongside Candle DNA');
assert.equal(out.state,'BUY_NOW');assert.equal(out.chart.tp1,out.record.plan.tp1);assert.equal(out.chart.tp3,out.record.plan.tp3);assert.throws(()=>E.assess({mode:'live',instrument:'EURUSD',timeframe:'H4',bars}),/not enabled/);
console.log('Native Eye of Ra research engine: PASS');
