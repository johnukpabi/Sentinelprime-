'use strict';
/* SENTINEL PRIME · EYE OF RA
   Causal displacement-origin supply/demand context. A zone is an observation
   born only after a confirmed close-through structure event; it is not a trade
   signal by itself and it cannot be drawn backwards or repainted. */
const DNA=require('./features');const Structure=require('./structure');
const freeze=x=>Object.freeze(x);
function oppositeOrigin(bars,index,direction,lookback){for(let i=index-1;i>=Math.max(0,index-lookback);i--){const b=bars[i],dir=Math.sign(b.c-b.o);if((direction>0&&dir<0)||(direction<0&&dir>0))return{i,b};}return null;}
function snapshot(zones,A,close,events){const all=zones.map(z=>freeze({...z})),fresh=all.filter(z=>z.status==='ACTIVE');const nearest=(side)=>{const z=fresh.filter(x=>x.side===side).map(x=>({z:x,d:side==='DEMAND'?(close-x.top)/A:(x.bottom-close)/A})).sort((a,b)=>Math.abs(a.d)-Math.abs(b.d))[0];return z?z.d:NaN;};return freeze({zones:freeze(all),freshZones:freeze(fresh),events:freeze(events.map(e=>freeze({...e}))),distanceToDemandATR:nearest('DEMAND'),distanceToSupplyATR:nearest('SUPPLY')});}
function analyse(bars,{left=3,right=3,originLookback=12,minImpulseATR=1}={}){
  const prepared=DNA.prepare(bars),structure=Structure.analyse(bars,{left,right}),states=[],zones=[],createdBreaks=new Set();
  for(let i=0;i<bars.length;i++){
    const b=bars[i],A=prepared.atr[i],events=[];
    // Existing zones are allowed to mature or invalidate forward only.
    for(const z of zones)if(z.status!=='INVALIDATED'){
      const touched=b.l<=z.top&&b.h>=z.bottom;
      if(z.side==='DEMAND'&&b.c<z.bottom){z.status='INVALIDATED';z.invalidatedAt=b.t;events.push({type:'DEMAND_INVALIDATED',zoneId:z.id});}
      else if(z.side==='SUPPLY'&&b.c>z.top){z.status='INVALIDATED';z.invalidatedAt=b.t;events.push({type:'SUPPLY_INVALIDATED',zoneId:z.id});}
      else if(touched&&z.status==='ACTIVE'){z.status='TOUCHED';z.touchedAt=b.t;events.push({type:z.side+'_TOUCHED',zoneId:z.id});}
    }
    const d=DNA.oneBarDNA(bars,i,prepared), breaks=structure[i].events.filter(x=>x.type==='BOS_UP'||x.type==='CHOCH_UP'||x.type==='BOS_DOWN'||x.type==='CHOCH_DOWN');
    if(d&&d.numeric.rangeATR>=minImpulseATR)for(const br of breaks){const breakKey=`${br.type}:${br.fromIndex}`;if(createdBreaks.has(breakKey))continue;createdBreaks.add(breakKey);const direction=/UP$/.test(br.type)?1:-1,origin=oppositeOrigin(bars,i,direction,originLookback);if(!origin)continue;const ob=origin.b,side=direction>0?'DEMAND':'SUPPLY',bottom=direction>0?ob.l:Math.min(ob.o,ob.c),top=direction>0?Math.max(ob.o,ob.c):ob.h;
      if(!(top>bottom))continue;const id=`${side}:${origin.i}:${i}:${top}:${bottom}`;zones.push({id,side,bottom,top,originIndex:origin.i,originTime:ob.t,createdIndex:i,createdAt:b.t,breakType:br.type,status:'ACTIVE'});events.push({type:side+'_CREATED',zoneId:id,breakType:br.type});
    }
    states.push(snapshot(zones,A>0?A:1,b.c,events));
  }
  return freeze(states);
}
/* Streaming cursor for long historical research. It preserves the exact causal
   zone rules while retaining only the current active-zone state, rather than a
   full historical snapshot for every bar. `step` must be called strictly in
   ascending bar order. */
function createCursor(bars,{left=3,right=3,originLookback=12,minImpulseATR=1,structureStates=null,compact=false}={}){
  const prepared=DNA.prepare(bars),structure=structureStates||Structure.analyse(bars,{left,right}),zones=[],createdBreaks=new Set();let next=0;
  if(!Array.isArray(structure)||structure.length!==bars.length)throw new TypeError('Eye of Ra zones cursor structure states must match bars');
  return Object.freeze({step(i,dna=null){if(!Number.isInteger(i)||i!==next||i<0||i>=bars.length)throw new Error('Eye of Ra zones cursor requires strictly sequential indices');next++;const b=bars[i],A=prepared.atr[i],events=[];
    for(const z of zones)if(z.status!=='INVALIDATED'){
      const touched=b.l<=z.top&&b.h>=z.bottom;
      if(z.side==='DEMAND'&&b.c<z.bottom){z.status='INVALIDATED';z.invalidatedAt=b.t;events.push({type:'DEMAND_INVALIDATED',zoneId:z.id});}
      else if(z.side==='SUPPLY'&&b.c>z.top){z.status='INVALIDATED';z.invalidatedAt=b.t;events.push({type:'SUPPLY_INVALIDATED',zoneId:z.id});}
      else if(touched&&z.status==='ACTIVE'){z.status='TOUCHED';z.touchedAt=b.t;events.push({type:z.side+'_TOUCHED',zoneId:z.id});}
    }
    const d=dna||DNA.oneBarDNA(bars,i,prepared),breaks=structure[i].events.filter(x=>x.type==='BOS_UP'||x.type==='CHOCH_UP'||x.type==='BOS_DOWN'||x.type==='CHOCH_DOWN');
    if(d&&d.numeric.rangeATR>=minImpulseATR)for(const br of breaks){const breakKey=`${br.type}:${br.fromIndex}`;if(createdBreaks.has(breakKey))continue;createdBreaks.add(breakKey);const direction=/UP$/.test(br.type)?1:-1,origin=oppositeOrigin(bars,i,direction,originLookback);if(!origin)continue;const ob=origin.b,side=direction>0?'DEMAND':'SUPPLY',bottom=direction>0?ob.l:Math.min(ob.o,ob.c),top=direction>0?Math.max(ob.o,ob.c):ob.h;if(!(top>bottom))continue;const id=`${side}:${origin.i}:${i}:${top}:${bottom}`;zones.push({id,side,bottom,top,originIndex:origin.i,originTime:ob.t,createdIndex:i,createdAt:b.t,breakType:br.type,status:'ACTIVE'});events.push({type:side+'_CREATED',zoneId:id,breakType:br.type});}
    if(compact)return freeze({events:freeze(events.map(e=>freeze({...e}))),distanceToDemandATR:NaN,distanceToSupplyATR:NaN});
    return snapshot(zones,A>0?A:1,b.c,events);
  }});
}
function latest(bars,options){return analyse(bars,options).at(-1);}
module.exports={analyse,latest,createCursor,oppositeOrigin};
