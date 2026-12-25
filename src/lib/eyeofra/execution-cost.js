'use strict';
/* SENTINEL PRIME · EYE OF RA
   Conservative cost conversion for research replay.  It does not invent a
   broker fill: costs are declared per lane/feed and charged against every
   closed outcome in R.  Historical bid/ask data can replace these assumptions
   later without changing a locked plan. */
const freeze=x=>Object.freeze(x);
const num=(v,name,{min=0}={})=>{if(!Number.isFinite(v)||v<min)throw new TypeError('Eye of Ra execution cost '+name+' must be finite and >= '+min);return v;};
function normalise(assumption={}){const a={
  name:String(assumption.name||'DECLARED_ADVERSE_COST'),
  spreadPoints:num(assumption.spreadPoints??0,'spreadPoints'),
  spreadATR:num(assumption.spreadATR??0,'spreadATR'),
  slippagePoints:num(assumption.slippagePoints??0,'slippagePoints'),
  slippageATR:num(assumption.slippageATR??0,'slippageATR'),
  commissionBpsPerSide:num(assumption.commissionBpsPerSide??0,'commissionBpsPerSide'),
  multiplier:num(assumption.multiplier??1,'multiplier')
};return freeze(a);}
function costR(plan,{atr,assumption={}}={}){if(!plan||!Number.isFinite(plan.entry)||!Number.isFinite(plan.stop))throw new TypeError('Eye of Ra execution cost requires plan entry and stop');num(atr,'atr',{min:Number.EPSILON});const a=normalise(assumption),risk=Math.abs(plan.entry-plan.stop);if(!(risk>0))throw new RangeError('Eye of Ra execution cost plan risk must be positive');
  // Full spread across round trip + adverse slip at entry and exit + both-side commission.
  const spread=a.spreadPoints+a.spreadATR*atr,slip=a.slippagePoints+a.slippageATR*atr,commission=Math.abs(plan.entry)*a.commissionBpsPerSide/10000*2,total=(spread+2*slip+commission)*a.multiplier;
  return freeze({assumption:a,riskPoints:risk,spreadPoints:spread*a.multiplier,slippagePoints:2*slip*a.multiplier,commissionPoints:commission*a.multiplier,totalPoints:total,costR:total/risk});
}
function stress(plan,{atr,assumption={}}={}){const base=normalise(assumption);return freeze(['BASE','DOUBLE','TRIPLE'].map((condition,i)=>freeze({condition,...costR(plan,{atr,assumption:{...base,multiplier:base.multiplier*(i+1)}})})));}
module.exports={normalise,costR,stress};
