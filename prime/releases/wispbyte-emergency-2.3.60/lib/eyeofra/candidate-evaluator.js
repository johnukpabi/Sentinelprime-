'use strict';
/* SENTINEL PRIME · EYE OF RA
   Cost-aware candle-by-candle evaluator for a FROZEN candidate and FROZEN plan
   policy. It is deliberately independent of discovery: it evaluates what the
   candidate actually would have known at each completed occurrence. */
const Core=require('./core');const Ledger=require('./ledger');const Replay=require('./replay');
const freeze=x=>Object.freeze(x);
const finite=(x,n)=>{if(!Number.isFinite(x))throw new TypeError('Eye of Ra evaluator: '+n+' must be finite');return x;};
function structuralPlan(bars,index,side,{lookback=5,stopBufferATR=.12,targetRs=[1]}={}){
  if(!['buy','sell'].includes(side))throw new TypeError('Eye of Ra evaluator: side must be buy or sell');const A=Core.atr(bars)[index];if(!(A>0))return null;const b=bars[index],from=Math.max(0,index-lookback+1),window=bars.slice(from,index+1),extreme=side==='buy'?Math.min(...window.map(x=>x.l)):Math.max(...window.map(x=>x.h)),entry=b.c,stop=side==='buy'?extreme-stopBufferATR*A:extreme+stopBufferATR*A,risk=Math.abs(entry-stop);if(!(risk>0)||!Array.isArray(targetRs)||!targetRs.length||targetRs.length>3)return null;return{side,entry,stop,targets:targetRs.map(x=>entry+(side==='buy'?1:-1)*risk*finite(x,'target R')),timeframe:'UNSPECIFIED',method:'EYE_OF_RA_CANDIDATE_PLAN'};}
function aggregate(rows){const finished=rows.filter(x=>x.outcome!=='OPEN'),wins=finished.filter(x=>x.outcome==='WIN'),net=finished.reduce((s,x)=>s+x.netR,0),ordered=finished.slice().sort((a,b)=>a.t-b.t);let equity=0,peak=0,maxDD=0;for(const x of ordered){equity+=x.netR;peak=Math.max(peak,equity);maxDD=Math.min(maxDD,equity-peak);}return freeze({occurrences:rows.length,closed:finished.length,wins:wins.length,losses:finished.length-wins.length,winRate:finished.length?wins.length/finished.length:null,netR:+net.toFixed(8),expectancyR:finished.length?+(net/finished.length).toFixed(8):null,maxDrawdownR:+maxDD.toFixed(8),open:rows.length-finished.length});}
/* occurrences are `{instrument,timeframe,index,t}` entries from a frozen library.
   `seriesFor` returns the exact bar series for an occurrence, while costR returns
   total adverse entry+exit cost expressed in the plan's R unit. */
function evaluate({candidateId,occurrences,side,seriesFor,planFactory=structuralPlan,costR,splitAt,maxBars=60}){
  if(!candidateId||typeof candidateId!=='string')throw new TypeError('Eye of Ra evaluator: candidateId required');if(!Array.isArray(occurrences))throw new TypeError('Eye of Ra evaluator: occurrences required');if(typeof seriesFor!=='function'||typeof planFactory!=='function'||typeof costR!=='function')throw new TypeError('Eye of Ra evaluator requires seriesFor, planFactory and costR');finite(splitAt,'splitAt');const rows=[];
  for(const occurrence of occurrences){const bars=seriesFor(occurrence);if(!Array.isArray(bars)||occurrence.index<0||occurrence.index>=bars.length-1)continue;const plan=planFactory({bars,index:occurrence.index,side,occurrence});if(!plan)continue;const record=Ledger.confirm({instrument:occurrence.instrument,observedAt:bars[occurrence.index].t,decisionAt:bars[occurrence.index].t,plan,evidence:{candidateId,occurrence:freeze({...occurrence})}});const replay=Replay.replay(record,bars,{startIndex:occurrence.index+1,maxBars});const cost=finite(costR({occurrence,plan,record,replay}),'costR');const gross=replay.outcome==='WIN'?record.plan.rewardR.at(-1):replay.outcome==='LOSS'?-1:0;rows.push(freeze({instrument:occurrence.instrument,timeframe:occurrence.timeframe,t:bars[occurrence.index].t,index:occurrence.index,outcome:replay.outcome,grossR:gross,netR:+(gross-cost).toFixed(8),costR:cost,planSeal:record.planSeal,targetHits:replay.targetHits}));}
  const inSample=rows.filter(x=>x.t<splitAt),unseen=rows.filter(x=>x.t>=splitAt);
  return freeze({candidateId,side,planPolicy:String(planFactory.name||'anonymous'),maxBars,all:aggregate(rows),inSample:aggregate(inSample),unseen:aggregate(unseen),rows:freeze(rows)});
}
module.exports={structuralPlan,evaluate,aggregate};
