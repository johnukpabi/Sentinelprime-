'use strict';
/* SENTINEL PRIME · EYE OF RA
   Closed-candle multi-timeframe alignment. A lower-timeframe decision may only
   see a higher-timeframe candle after that higher candle has fully closed. */
const DNA=require('./features');const Structure=require('./structure');
const freeze=x=>Object.freeze(x);
const TIMEFRAME_MS=freeze({M1:60000,M5:300000,M15:900000,M30:1800000,H1:3600000,H4:14400000,D1:86400000,W1:604800000});
function duration(tf){const x=TIMEFRAME_MS[tf];if(!x)throw new RangeError(`Eye of Ra unknown timeframe ${tf}`);return x;}
function assertChronological(bars,label){if(!Array.isArray(bars)||!bars.length)throw new TypeError(`Eye of Ra ${label} bars required`);for(let i=0;i<bars.length;i++){if(!Number.isFinite(bars[i]&&bars[i].t))throw new TypeError(`Eye of Ra invalid ${label} timestamp`);if(i&&bars[i].t<=bars[i-1].t)throw new RangeError(`Eye of Ra ${label} bars must be chronological`);}}
function upperSnapshots(bars){const p=DNA.prepare(bars),s=Structure.analyse(bars);return bars.map((b,i)=>{const d=DNA.contextualDNA(bars,i,p);if(!d)return null;const st=s[i];return freeze({t:b.t,close:b.c,atr:d.atr,regime:freeze({...d.regime}),events:freeze({...d.events}),trend:st.trend,lastSwingHigh:st.lastHigh,lastSwingLow:st.lastLow,structureEvents:freeze(st.events.map(x=>freeze({...x})),),vectorHash:require('crypto').createHash('sha256').update(JSON.stringify(d.vector)).digest('hex')});});}
/* The input timestamp is the bar OPEN. `decisionAt` is lower open + lower duration.
   A higher bar ending exactly at decisionAt is permitted; an active one is not. */
function align(lowerBars,higherBars,{lowerTimeframe,higherTimeframe}={}){
  assertChronological(lowerBars,'lower');assertChronological(higherBars,'higher');const lo=duration(lowerTimeframe),hi=duration(higherTimeframe),snapshots=upperSnapshots(higherBars),out=[];let j=-1;
  for(let i=0;i<lowerBars.length;i++){
    const decisionAt=lowerBars[i].t+lo;while(j+1<higherBars.length&&higherBars[j+1].t+hi<=decisionAt)j++;
    const snapshot=j>=0?snapshots[j]:null;
    out.push(freeze({lowerIndex:i,decisionAt,higherIndex:j>=0?j:null,higherClosedAt:j>=0?higherBars[j].t+hi:null,snapshot}));
  }
  return freeze(out);
}
module.exports={TIMEFRAME_MS,duration,align,upperSnapshots};
