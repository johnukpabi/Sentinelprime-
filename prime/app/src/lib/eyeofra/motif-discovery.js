'use strict';
/*
  SENTINEL PRIME · EYE OF RA · CLASSIFIED
  Unnamed Candle DNA motif discovery.

  This is not a fixed-pattern detector. It learns a frozen library of repeated
  numerical candle/wick/interaction sequences from a TRAINING corpus. A later
  held-out/live sequence is only compared with that frozen library; it never
  changes the library while being evaluated.
*/
const DNA=require('./features');
const EPS=1e-12;
const median=a=>{const s=a.filter(Number.isFinite).sort((x,y)=>x-y);if(!s.length)return NaN;const i=s.length>>1;return s.length&1?s[i]:(s[i-1]+s[i])/2;};
const mad=(a,m)=>median(a.map(x=>Math.abs(x-m)));
const hash32=x=>{let h=2166136261;for(let i=0;i<x.length;i++){h^=x.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
const freeze=x=>Object.freeze(x);

function trainingRows(series){
  if(!Array.isArray(series)||!series.length)throw new TypeError('Eye of Ra motif discovery requires training series');
  const out=[];
  for(const s of series){
    if(!s||!Array.isArray(s.bars)||!s.instrument||!s.timeframe)throw new TypeError('Each motif series needs instrument, timeframe and bars');
    const p=DNA.prepare(s.bars);
    for(let i=80;i<s.bars.length;i++){
      const dna=DNA.contextualDNA(s.bars,i,p);
      if(dna)out.push({instrument:s.instrument,timeframe:s.timeframe,index:i,t:s.bars[i].t,dna});
    }
  }
  return out;
}
/* Every available causal numeric/context field is considered. Fields with weak
   coverage or no variation are explicitly audited, never quietly forgotten. */
function fitSurface(rows,{minCoverage=.995,maxFeatures=128}={}){
  const all=new Set();for(const r of rows)for(const k of Object.keys(r.dna.vector))all.add(k);
  const audit=[],keep=[];
  for(const key of [...all].sort()){
    const values=rows.map(r=>r.dna.vector[key]).filter(Number.isFinite), coverage=values.length/rows.length, m=median(values), scale=mad(values,m)*1.4826;
    const reason=coverage<minCoverage?'LOW_COVERAGE':!(scale>EPS)?'CONSTANT':'INCLUDED';
    audit.push({key,coverage,median:m,scale,reason});if(reason==='INCLUDED')keep.push({key,coverage,median:m,scale});
  }
  // Retain the most populated fields first only when a compute cap is requested;
  // all exclusions are carried into the manifest and can be run in another pass.
  keep.sort((a,b)=>b.coverage-a.coverage||a.key.localeCompare(b.key));
  const chosen=keep.slice(0,maxFeatures), excluded=audit.map(x=>chosen.some(y=>y.key===x.key)?x:{...x,reason:x.reason==='INCLUDED'?'COMPUTE_BATCH_REQUIRED':x.reason});
  return freeze({version:'EYE_OF_RA_MOTIF_SURFACE_v1',keys:freeze(chosen.map(x=>x.key)),center:freeze(Object.fromEntries(chosen.map(x=>[x.key,x.median]))),scale:freeze(Object.fromEntries(chosen.map(x=>[x.key,x.scale]))),audit:freeze(excluded.map(freeze))});
}
function point(row,surface){return surface.keys.map(k=>{const v=row.dna.vector[k];return Number.isFinite(v)?(v-surface.center[k])/Math.max(EPS,surface.scale[k]):0;});}
function windowVector(rows,end,length,surface){
  if(end-length+1<0)return null;const base=rows[end];const v=[];
  for(let i=end-length+1;i<=end;i++){const r=rows[i];if(r.instrument!==base.instrument||r.timeframe!==base.timeframe||(i>end-length+1&&r.index!==rows[i-1].index+1))return null;v.push(...point(r,surface));}
  return v;
}
/* Four deterministic locality-sensitive hash bands create a scalable candidate
   shortlist. Exact normalized distance is always used before a motif is kept. */
function lshBands(vector,bands=4,bits=6){
  const out=[];for(let b=0;b<bands;b++){let word=0;for(let bit=0;bit<bits;bit++){let sum=0;for(let j=0;j<vector.length;j++){const h=hash32(`${b}:${bit}:${j}`);sum+=vector[j]*((h&1)?1:-1);}if(sum>=0)word|=1<<bit;}out.push(`${b}:${word}`);}return out;
}
function distance(a,b){let n=0,s=0;for(let i=0;i<a.length;i++){const d=a[i]-b[i];s+=d*d;n++;}return Math.sqrt(s/Math.max(1,n));}
function nonOverlapping(a,b,length){return a.instrument!==b.instrument||a.timeframe!==b.timeframe||Math.abs(a.index-b.index)>=length;}
class UnionFind{constructor(n){this.p=Array.from({length:n},(_,i)=>i);this.n=Array(n).fill(1);}find(x){while(this.p[x]!==x){this.p[x]=this.p[this.p[x]];x=this.p[x];}return x;}join(a,b){a=this.find(a);b=this.find(b);if(a===b)return;if(this.n[a]<this.n[b])[a,b]=[b,a];this.p[b]=a;this.n[a]+=this.n[b];}}
function clusterWindows(windows,{distanceThreshold=.72,minOccurrences=3,maxBucketPairs=10000}={}){
  const uf=new UnionFind(windows.length), buckets=new Map();
  for(let i=0;i<windows.length;i++)for(const key of lshBands(windows[i].vector)){const list=buckets.get(key)||[];if(list.length<maxBucketPairs)list.push(i);buckets.set(key,list);}
  const seen=new Set();
  for(const list of buckets.values())for(let a=0;a<list.length;a++)for(let b=a+1;b<list.length;b++){
    const i=list[a],j=list[b], pair=i<j?`${i}:${j}`:`${j}:${i}`;if(seen.has(pair))continue;seen.add(pair);
    if(!nonOverlapping(windows[i],windows[j],windows[i].length))continue;
    const d=distance(windows[i].vector,windows[j].vector);if(d<=distanceThreshold)uf.join(i,j);
  }
  const groups=new Map();for(let i=0;i<windows.length;i++){const r=uf.find(i);const g=groups.get(r)||[];g.push(windows[i]);groups.set(r,g);}
  return [...groups.values()].filter(g=>g.length>=minOccurrences).map(g=>{
    const prototype=Array.from({length:g[0].vector.length},(_,j)=>median(g.map(x=>x.vector[j])));
    const meanDistance=g.reduce((s,x)=>s+distance(x.vector,prototype),0)/g.length;
    return freeze({length:g[0].length,occurrences:freeze(g.map(x=>freeze({instrument:x.instrument,timeframe:x.timeframe,index:x.index,t:x.t}))),prototype:freeze(prototype),meanDistance});
  }).sort((a,b)=>b.occurrences.length-a.occurrences.length||a.meanDistance-b.meanDistance);
}
function explain(cluster,rows,surface){
  const occurrences=cluster.occurrences, lookup=new Map(rows.map(r=>[`${r.instrument}|${r.timeframe}|${r.index}`,r]));
  const counts={};for(const o of occurrences){const r=lookup.get(`${o.instrument}|${o.timeframe}|${o.index}`);if(!r)continue;for(const[k,v]of Object.entries(r.dna.events))if(v)counts[k]=(counts[k]||0)+1;}
  const behaviors=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([event,n])=>({event,share:n/occurrences.length}));
  return freeze({...cluster,behavior:freeze(behaviors),featureCount:surface.keys.length,markets:freeze([...new Set(occurrences.map(x=>x.instrument))]),timeframes:freeze([...new Set(occurrences.map(x=>x.timeframe))])});
}
/* Fit only on the declared training corpus. Returned motifs have no direction,
   trade entry or win claim until the separate evaluation/replay stage tests them. */
function discover(trainingSeries,{lengths=[2,3,5,8,13,20],minOccurrences=4,distanceThreshold=.72,maxFeatures=128}={}){
  const rows=trainingRows(trainingSeries),surface=fitSurface(rows,{maxFeatures});const motifs=[];
  for(const length of lengths){const windows=[];for(let end=0;end<rows.length;end++){const v=windowVector(rows,end,length,surface);if(v)windows.push({instrument:rows[end].instrument,timeframe:rows[end].timeframe,index:rows[end].index,t:rows[end].t,length,vector:v});}
    for(const c of clusterWindows(windows,{distanceThreshold,minOccurrences}))motifs.push(explain(c,rows,surface));
  }
  return freeze({engine:'EYE_OF_RA_UNNAMED_MOTIF_DISCOVERY',version:1,trainingRows:rows.length,surface,parameters:freeze({lengths:freeze([...lengths]),minOccurrences,distanceThreshold,maxFeatures}),motifs:freeze(motifs)});
}
/* Frozen-library match. Does not refit the scaler, prototype or thresholds. */
function match(library,series,{endIndex=series.bars.length-1,maxDistance=.72}={}){
  const p=DNA.prepare(series.bars), rows=[];for(let i=80;i<=endIndex;i++){const dna=DNA.contextualDNA(series.bars,i,p);if(dna)rows.push({instrument:series.instrument,timeframe:series.timeframe,index:i,t:series.bars[i].t,dna});}
  const hits=[];for(const motif of library.motifs){const v=windowVector(rows,rows.length-1,motif.length,library.surface);if(!v)continue;const d=distance(v,motif.prototype);if(d<=maxDistance)hits.push(freeze({motif,distance:d,observedAt:rows.at(-1).t}));}
  return freeze(hits.sort((a,b)=>a.distance-b.distance));
}
module.exports={trainingRows,fitSurface,windowVector,clusterWindows,discover,match,distance};
