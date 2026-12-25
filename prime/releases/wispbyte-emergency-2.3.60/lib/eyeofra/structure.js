'use strict';
/*
  SENTINEL PRIME · EYE OF RA
  Causal structure, sweep, BOS and CHoCH context.

  A swing is confirmed only after its required right-hand closed bars exist.
  A close through a confirmed level is a break; a wick through that closes back
  inside is recorded as a sweep/rejection. Historical events are never revised.
*/
const freeze=x=>Object.freeze(x);
function assertBars(bars){if(!Array.isArray(bars)||!bars.length)throw new TypeError('Eye of Ra structure requires bars');for(let i=0;i<bars.length;i++){const b=bars[i];for(const k of ['t','o','h','l','c'])if(!Number.isFinite(b&&b[k]))throw new TypeError(`Eye of Ra structure invalid bar ${i}`);if(b.h<Math.max(b.o,b.c)||b.l>Math.min(b.o,b.c))throw new RangeError(`Eye of Ra structure invalid OHLC at ${i}`);if(i&&b.t<=bars[i-1].t)throw new RangeError('Eye of Ra structure bars must be chronological');}}
function isPivotHigh(bars,index,left,right){const x=bars[index].h;for(let j=index-left;j<=index+right;j++)if(j!==index&&bars[j].h>=x)return false;return true;}
function isPivotLow(bars,index,left,right){const x=bars[index].l;for(let j=index-left;j<=index+right;j++)if(j!==index&&bars[j].l<=x)return false;return true;}
function snapshot({i,b,trend,lastHigh,lastLow,events,pivots}){return freeze({i,t:b.t,trend,lastHigh:lastHigh&&freeze({...lastHigh}),lastLow:lastLow&&freeze({...lastLow}),events:freeze(events.map(x=>freeze({...x}))),pivots:freeze(pivots.map(x=>freeze({...x}))) });}
function analyse(bars,{left=3,right=3,closeBuffer=0}={}){
  assertBars(bars);if(!Number.isInteger(left)||left<1||!Number.isInteger(right)||right<1)throw new RangeError('Eye of Ra structure pivot strengths must be positive integers');
  const states=[];let trend=0,lastHigh=null,lastLow=null,sweptHighAt=null,sweptLowAt=null;
  for(let i=0;i<bars.length;i++){
    const b=bars[i],events=[],pivots=[];
    // At i, the only newly knowable pivot sits right bars in the past.
    const p=i-right;
    if(p>=left){
      if(isPivotHigh(bars,p,left,right)){lastHigh={index:p,t:bars[p].t,price:bars[p].h};sweptHighAt=null;pivots.push({type:'SWING_HIGH',...lastHigh});}
      if(isPivotLow(bars,p,left,right)){lastLow={index:p,t:bars[p].t,price:bars[p].l};sweptLowAt=null;pivots.push({type:'SWING_LOW',...lastLow});}
    }
    if(lastHigh){
      if(b.c>lastHigh.price+closeBuffer){const type=trend<0?'CHOCH_UP':'BOS_UP';events.push({type,level:lastHigh.price,fromIndex:lastHigh.index});trend=1;sweptHighAt=null;}
      else if(b.h>lastHigh.price&&b.c<=lastHigh.price+closeBuffer&&sweptHighAt!==lastHigh.index){events.push({type:'SWEEP_HIGH',level:lastHigh.price,fromIndex:lastHigh.index});sweptHighAt=lastHigh.index;}
    }
    if(lastLow){
      if(b.c<lastLow.price-closeBuffer){const type=trend>0?'CHOCH_DOWN':'BOS_DOWN';events.push({type,level:lastLow.price,fromIndex:lastLow.index});trend=-1;sweptLowAt=null;}
      else if(b.l<lastLow.price&&b.c>=lastLow.price-closeBuffer&&sweptLowAt!==lastLow.index){events.push({type:'SWEEP_LOW',level:lastLow.price,fromIndex:lastLow.index});sweptLowAt=lastLow.index;}
    }
    states.push(snapshot({i,b,trend,lastHigh,lastLow,events,pivots}));
  }
  return freeze(states);
}
function latest(bars,options){return analyse(bars,options).at(-1);}
module.exports={analyse,latest,isPivotHigh,isPivotLow};
