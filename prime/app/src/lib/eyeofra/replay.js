'use strict';
/* SENTINEL PRIME · EYE OF RA
   Candle-by-candle final-plan replay. Every level comes from the sealed ledger
   record. This replayer has no API for moving a stop, target or entry. */
const Ledger=require('./ledger');
const freeze=x=>Object.freeze(x);
function finite(x,name){if(!Number.isFinite(x))throw new TypeError(`Eye of Ra replay: ${name} must be finite`);return x;}
function validateBars(bars){if(!Array.isArray(bars)||!bars.length)throw new TypeError('Eye of Ra replay: closed bars are required');for(let i=0;i<bars.length;i++){const b=bars[i];for(const k of ['t','o','h','l','c'])finite(b&&b[k],`bars[${i}].${k}`);if(b.h<Math.max(b.o,b.c)||b.l>Math.min(b.o,b.c)||b.h<b.l)throw new Error(`Eye of Ra replay: invalid OHLC at ${i}`);if(i&&b.t<=bars[i-1].t)throw new Error('Eye of Ra replay: bars must be chronological');}}
function touched(b,side,price){return side==='buy'?b.l<=price&&price<=b.h:b.l<=price&&price<=b.h;}
function stopTouched(b,p){return p.side==='buy'?b.l<=p.stop:b.h>=p.stop;}
function targetTouched(b,p,target){return p.side==='buy'?b.h>=target:b.l<=target;}
function replay(record,bars,{startIndex=0,maxBars=60}={}){
  Ledger.assertFinal(record);validateBars(bars);if(!Number.isInteger(startIndex)||startIndex<0||startIndex>=bars.length)throw new RangeError('Eye of Ra replay: invalid startIndex');
  if(!Number.isInteger(maxBars)||maxBars<1)throw new RangeError('Eye of Ra replay: maxBars must be positive');
  const plan=record.plan, events=[], hits=[], stop=plan.stop;let stateRecord=record;
  for(let i=startIndex;i<bars.length&&i<startIndex+maxBars;i++){
    const b=bars[i];
    const targets=plan.targets.filter((_,j)=>!hits.includes(j));
    const anyTarget=targets.some(x=>targetTouched(b,plan,x));
    // Conservative and declared once: if a candle can touch both unknown outcomes,
    // risk resolves before reward. A historic bar cannot reveal intrabar order.
    if(stopTouched(b,plan) && anyTarget){
      stateRecord=Ledger.transition(stateRecord,{state:Ledger.STATE.CLOSED,at:b.t,price:plan.stop,reason:'Replay: stop and an unhit target were both reachable in one candle; conservative stop-first resolution applied.',details:{outcome:'LOSS',conservativeSameBarStopFirst:true}});
      events.push(freeze({i,t:b.t,type:'STOP_FIRST',price:plan.stop,planSeal:record.planSeal}));
      return freeze({record:stateRecord,outcome:'LOSS',events:freeze(events),targetHits:freeze(hits),planSeal:record.planSeal});
    }
    if(stopTouched(b,plan)){
      stateRecord=Ledger.transition(stateRecord,{state:Ledger.STATE.CLOSED,at:b.t,price:plan.stop,reason:'Replay: locked stop was reached.',details:{outcome:'LOSS',conservativeSameBarStopFirst:false}});
      events.push(freeze({i,t:b.t,type:'STOP',price:plan.stop,planSeal:record.planSeal}));
      return freeze({record:stateRecord,outcome:'LOSS',events:freeze(events),targetHits:freeze(hits),planSeal:record.planSeal});
    }
    for(let j=0;j<plan.targets.length;j++) if(!hits.includes(j)&&targetTouched(b,plan,plan.targets[j])){
      hits.push(j);const final=j===plan.targets.length-1;
      stateRecord=Ledger.transition(stateRecord,{state:final?Ledger.STATE.WON:Ledger.STATE.GOING_WELL,at:b.t,price:plan.targets[j],reason:final?`Replay: locked TP${j+1} was reached; plan completed.`:`Replay: locked TP${j+1} was reached; remaining plan levels remain unchanged.`,details:{target:`TP${j+1}`,lockedStop:stop,lockedTargets:[...plan.targets]}});
      events.push(freeze({i,t:b.t,type:`TP${j+1}`,price:plan.targets[j],planSeal:record.planSeal}));
      if(final)return freeze({record:stateRecord,outcome:'WIN',events:freeze(events),targetHits:freeze(hits),planSeal:record.planSeal});
    }
  }
  if(stateRecord.state!==Ledger.STATE.GOING_WELL&&stateRecord.state!==Ledger.STATE.HOLD_WAIT){ 
    stateRecord=Ledger.transition(stateRecord,{state:Ledger.STATE.HOLD_WAIT,at:bars[Math.min(bars.length-1,startIndex+maxBars-1)].t,price:bars[Math.min(bars.length-1,startIndex+maxBars-1)].c,reason:'Replay horizon ended before locked stop or final target; waiting state retained without changing levels.'});
  }
  return freeze({record:stateRecord,outcome:'OPEN',events:freeze(events),targetHits:freeze(hits),planSeal:record.planSeal});
}
/* A final visual map must be bit-for-bit level stable while the lifecycle changes. */
function assertMapStable(before,after){
  const a=Ledger.chartMap(before),b=Ledger.chartMap(after), keys=['side','entry','stop','tp1','tp2','tp3','risk','planSeal'];
  for(const k of keys)if(a[k]!==b[k])throw new Error(`Eye of Ra replay: locked chart map changed at ${k}`);
  if(JSON.stringify(a.targets)!==JSON.stringify(b.targets)||JSON.stringify(a.zones)!==JSON.stringify(b.zones))throw new Error('Eye of Ra replay: locked chart zones changed');
  return true;
}
module.exports={replay,assertMapStable,validateBars,touched};
