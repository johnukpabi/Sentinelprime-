'use strict';
/*
  CANDLE DNA HUNTER · CLASSIFIED · feature laboratory v1

  This module is deliberately more than a candlestick-pattern classifier. It
  converts each CLOSED bar into continuous, scale-independent anatomy plus
  causal interaction, sequence, liquidity, regime, temporal and optional
  volume features. No function below reads bar i+1 or later.
*/
const { atr, candleParts } = require('./core');
const EPS = 1e-12;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const sign = x => x > 0 ? 1 : x < 0 ? -1 : 0;
const safe = (x, d = 0) => Number.isFinite(x) ? x : d;
const ratio = (n, d) => n / Math.max(EPS, Math.abs(d));
const mean = xs => xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : NaN;
const median = xs => { const s = xs.filter(Number.isFinite).sort((a,b) => a-b); if (!s.length) return NaN; const j = s.length >> 1; return s.length & 1 ? s[j] : (s[j-1] + s[j]) / 2; };
const stdev = xs => { const m = mean(xs); return Math.sqrt(mean(xs.map(x => (x-m) ** 2))); };
const take = (xs, i, n) => xs.slice(Math.max(0, i - n + 1), i + 1);
function extremes(bars, from, to) { let high = -Infinity, low = Infinity; for (let k = from; k <= to; k++) { high = Math.max(high, bars[k].h); low = Math.min(low, bars[k].l); } return { high, low }; }
function countRun(values, i, predicate, max = 30) { let n=0; for(let k=i;k>=0&&n<max&&predicate(values[k]);k--)n++; return n; }
function linearSlope(values) { const n=values.length; if(n < 2)return NaN; const xm=(n-1)/2, ym=mean(values); let top=0,bot=0; for(let x=0;x<n;x++){top+=(x-xm)*(values[x]-ym);bot+=(x-xm)**2;} return top/Math.max(EPS,bot); }
function efficiency(closes) { if (closes.length < 2) return NaN; let travel=0; for(let i=1;i<closes.length;i++)travel+=Math.abs(closes[i]-closes[i-1]); return (closes.at(-1)-closes[0])/Math.max(EPS,travel); }
function overlap(aLow, aHigh, bLow, bHigh) { return Math.max(0, Math.min(aHigh,bHigh)-Math.max(aLow,bLow)); }
function tag(v, cuts, names) { let n=0; while(n<cuts.length && v>cuts[n])n++; return names[n] || names.at(-1); }
function utcSession(t) { const h=new Date(t).getUTCHours(); if(h < 7)return 'ASIA'; if(h < 12)return 'LONDON'; if(h < 16)return 'LONDON_NY'; if(h < 21)return 'NEW_YORK'; return 'OFF_HOURS'; }

function prepare(bars, atrPeriod = 14) {
  return { atr: atr(bars, atrPeriod), closes: bars.map(x=>x.c), ranges: bars.map(x => Math.max(EPS,x.h-x.l)), parts: bars.map(candleParts) };
}

/* A stable explicit feature schema is part of the research integrity contract:
   every trained/discovered model can state exactly what it saw. */
function schema() {
  return Object.freeze({
    version: 'CANDLE_DNA_FEATURES_v1',
    numericFamilies: Object.freeze([
      'anatomy_absolute', 'anatomy_range_fraction', 'anatomy_atr_normalised',
      'prior_bar_interaction', 'prior_range_body_overlap_penetration',
      'gap_displacement_true_range', 'liquidity_sweep_reclaim_break',
      'rolling_range_volatility_compression', 'trend_efficiency_slope_run',
      'range_location_room_to_extremes', 'sequence_aggregate',
      'time_session_calendar', 'optional_volume_relative'
    ]),
    categoricalFamilies: Object.freeze([
      'candle_shape', 'close_location', 'relative_bar_relation',
      'sweep_reclaim_failed_break', 'volatility_regime', 'trend_regime',
      'compression_expansion', 'session', 'sequence_story'
    ]),
    sequenceWindows: Object.freeze([2, 3, 5, 8, 13, 20]),
    liquidityLookbacks: Object.freeze([3, 5, 10, 20, 50]),
    closedBarsOnly: true,
    futureDataAllowed: false
  });
}

function oneBarDNA(bars, i, prepared = prepare(bars)) {
  const b=bars[i]; if(!b || !Number.isFinite(prepared.atr[i]) || prepared.atr[i] <= 0) return null;
  const A=prepared.atr[i], z=prepared.parts[i], p=bars[i-1], pz=prepared.parts[i-1];
  const range=z.range, body=z.body, close=b.c, prevClose=p ? p.c : close;
  const numeric={
    // Raw anatomy is retained only as a trace; model-facing measures below are scale-normalised.
    range, body, signedBody:b.c-b.o, upperWick:z.upper, lowerWick:z.lower,
    rangeATR:ratio(range,A), bodyATR:ratio(body,A), signedBodyATR:(b.c-b.o)/A,
    upperWickATR:ratio(z.upper,A), lowerWickATR:ratio(z.lower,A),
    bodyFracRange:ratio(body,range), upperFracRange:ratio(z.upper,range), lowerFracRange:ratio(z.lower,range),
    upperToBody:ratio(z.upper,body), lowerToBody:ratio(z.lower,body), wickImbalance:(z.lower-z.upper)/range,
    closeLocation:z.closePos, openLocation:z.openPos, bodyMidLocation:clamp(((b.o+b.c)/2-b.l)/range,0,1),
    closeFromMid:(b.c-(b.o+b.c)/2)/range, rangePctClose:ratio(range,close),
    closeReturnATR:(close-prevClose)/A, openGapATR:(b.o-prevClose)/A,
    trueRangeATR: p ? Math.max(range,Math.abs(b.h-p.c),Math.abs(b.l-p.c))/A : ratio(range,A),
    direction:z.dir
  };
  const categorical={
    direction:z.dir>0?'UP':z.dir<0?'DOWN':'FLAT',
    body:tag(numeric.bodyFracRange,[.04,.16,.38,.66],['DOJI','TINY','SMALL','MEDIUM','DOMINANT']),
    upperWick:tag(numeric.upperFracRange,[.04,.16,.36,.6],['NONE','SHORT','MEDIUM','LONG','EXTREME']),
    lowerWick:tag(numeric.lowerFracRange,[.04,.16,.36,.6],['NONE','SHORT','MEDIUM','LONG','EXTREME']),
    close:tag(z.closePos,[.12,.32,.68,.88],['FLOOR','LOW','MID','HIGH','CEILING']),
    range:tag(numeric.rangeATR,[.3,.7,1.25,2],['QUIET','SMALL','NORMAL','WIDE','CLIMAX'])
  };
  const interaction={};
  if(p) {
    const prevRange=Math.max(EPS,p.h-p.l), prevBodyLow=Math.min(p.o,p.c),prevBodyHigh=Math.max(p.o,p.c),bodyLow=Math.min(b.o,b.c),bodyHigh=Math.max(b.o,b.c);
    interaction.rangeOverlapFrac=overlap(b.l,b.h,p.l,p.h)/Math.min(range,prevRange);
    interaction.bodyOverlapFrac=overlap(bodyLow,bodyHigh,prevBodyLow,prevBodyHigh)/Math.max(EPS,Math.min(body||EPS,pz.body||EPS));
    interaction.rangeVsPrev=range/prevRange;
    interaction.bodyVsPrev=body/Math.max(EPS,pz.body);
    interaction.highExtensionATR=(b.h-p.h)/A; interaction.lowExtensionATR=(b.l-p.l)/A;
    interaction.closeVsPrevCloseATR=(b.c-p.c)/A; interaction.closeVsPrevHighATR=(b.c-p.h)/A; interaction.closeVsPrevLowATR=(b.c-p.l)/A;
    interaction.openVsPrevCloseATR=(b.o-p.c)/A;
    interaction.bodyPenetrationUp=clamp((b.c-prevBodyLow)/Math.max(EPS,prevBodyHigh-prevBodyLow),-2,3);
    interaction.bodyPenetrationDown=clamp((prevBodyHigh-b.c)/Math.max(EPS,prevBodyHigh-prevBodyLow),-2,3);
    interaction.inside=+(b.h<=p.h&&b.l>=p.l); interaction.outside=+(b.h>p.h&&b.l<p.l);
    interaction.bodyEngulfUp=+(z.dir>0&&pz.dir<0&&bodyLow<=prevBodyLow&&bodyHigh>=prevBodyHigh);
    interaction.bodyEngulfDown=+(z.dir<0&&pz.dir>0&&bodyLow<=prevBodyLow&&bodyHigh>=prevBodyHigh);
    interaction.closeAbovePriorRange=+(b.c>p.h); interaction.closeBelowPriorRange=+(b.c<p.l);
    interaction.higherHigh=+(b.h>p.h);interaction.lowerLow=+(b.l<p.l);
  }
  return { i,t:b.t,atr:A,numeric, categorical, interaction };
}

function contextualDNA(bars, i, prepared = prepare(bars), { vector = true } = {}) {
  const d=oneBarDNA(bars,i,prepared); if(!d || i<20)return null;
  const A=d.atr, b=bars[i], closes=prepared.closes, ranges=prepared.ranges, numeric={...d.numeric}, events={};
  for(const n of [3,5,10,20,50]) {
    if(i<n)continue;
    const before=extremes(bars,i-n,i-1), span=Math.max(EPS,before.high-before.low), r=take(ranges,i,n), c=take(closes,i,n);
    numeric[`highDistance_${n}ATR`]=(before.high-b.c)/A;
    numeric[`lowDistance_${n}ATR`]=(b.c-before.low)/A;
    numeric[`rangePosition_${n}`]=clamp((b.c-before.low)/span,0,1);
    numeric[`span_${n}ATR`]=span/A;
    numeric[`rangeMean_${n}ATR`]=mean(r)/A;
    numeric[`rangeMedian_${n}ATR`]=median(r)/A;
    numeric[`rangeStdev_${n}ATR`]=stdev(r)/A;
    numeric[`slope_${n}ATR`]=linearSlope(c)/A;
    numeric[`efficiency_${n}`]=efficiency(c);
    const sweepHigh=b.h>before.high+.025*A, sweepLow=b.l<before.low-.025*A;
    const reclaimHigh=sweepHigh&&b.c<before.high, reclaimLow=sweepLow&&b.c>before.low;
    const acceptHigh=b.c>before.high+.05*A, acceptLow=b.c<before.low-.05*A;
    events[`sweepHigh_${n}`]=+sweepHigh;events[`sweepLow_${n}`]=+sweepLow;
    events[`reclaimHigh_${n}`]=+reclaimHigh;events[`reclaimLow_${n}`]=+reclaimLow;
    events[`acceptHigh_${n}`]=+acceptHigh;events[`acceptLow_${n}`]=+acceptLow;
    events[`failedBreakHigh_${n}`]=+(sweepHigh&&!acceptHigh);events[`failedBreakLow_${n}`]=+(sweepLow&&!acceptLow);
  }
  const medRange=median(take(ranges,i,50)), medATR=median(take(prepared.atr,i,80));
  numeric.rangeVsMedian50=b.h-b.l; numeric.rangeVsMedian50/=Math.max(EPS,medRange);
  numeric.atrVsMedian80=A/Math.max(EPS,medATR);
  numeric.closeRunUp=countRun(closes,i,k=>k>0&&closes[k]>closes[k-1]);
  numeric.closeRunDown=countRun(closes,i,k=>k>0&&closes[k]<closes[k-1]);
  { const targetDirection=prepared.parts[i].dir; numeric.sameDirectionRun=countRun(prepared.parts,i,x=>x.dir===targetDirection&&x.dir!==0); }
  numeric.volumeRelative=Number.isFinite(b.v) ? b.v/Math.max(EPS,mean(take(bars.map(x=>Number.isFinite(x.v)?x.v:NaN),i,20).filter(Number.isFinite))) : NaN;
  numeric.hourUTC=new Date(b.t).getUTCHours(); numeric.dayOfWeekUTC=new Date(b.t).getUTCDay();
  const regime={
    volatility:numeric.atrVsMedian80<.72?'COMPRESSED':numeric.atrVsMedian80>1.45?'EXPANDED':'NORMAL',
    currentRange:numeric.rangeVsMedian50<.65?'CONTRACTING':numeric.rangeVsMedian50>1.45?'EXPANDING':'TYPICAL',
    trend:numeric.slope_20ATR>.05&&numeric.efficiency_20>.2?'UP':numeric.slope_20ATR<-.05&&numeric.efficiency_20<-.2?'DOWN':'MIXED',
    session:utcSession(b.t)
  };
  const sequence=sequenceDNA(bars,i,prepared);
  return { ...d, numeric, events, regime, sequence, vector: vector ? vectorise({numeric,interaction:d.interaction,events,regime,sequence}) : null };
}

/* Causal multi-candle features. The raw sequence is not reduced to named patterns. */
function sequenceDNA(bars,i,prepared=prepare(bars)) {
  const out={};
  for(const n of [2,3,5,8,13,20]) {
    if(i<n-1)continue;
    const w=bars.slice(i-n+1,i+1), ps=prepared.parts.slice(i-n+1,i+1), A=prepared.atr[i];
    const first=w[0], last=w.at(-1), high=Math.max(...w.map(x=>x.h)),low=Math.min(...w.map(x=>x.l));
    let up=0,down=0,inside=0,outside=0,overlapSum=0;
    for(let k=0;k<ps.length;k++){up+=ps[k].dir>0;down+=ps[k].dir<0;if(k){inside+=w[k].h<=w[k-1].h&&w[k].l>=w[k-1].l;outside+=w[k].h>w[k-1].h&&w[k].l<w[k-1].l;overlapSum+=overlap(w[k].l,w[k].h,w[k-1].l,w[k-1].h)/Math.max(EPS,Math.min(ps[k].range,ps[k-1].range));}}
    out[`netMove_${n}ATR`]=(last.c-first.o)/A;
    out[`span_${n}ATR`]=(high-low)/A;
    out[`upFraction_${n}`]=up/n;out[`downFraction_${n}`]=down/n;
    out[`insideFraction_${n}`]=inside/Math.max(1,n-1);out[`outsideFraction_${n}`]=outside/Math.max(1,n-1);out[`meanOverlap_${n}`]=overlapSum/Math.max(1,n-1);
    out[`bodySum_${n}ATR`]=ps.reduce((s,x)=>s+x.body,0)/A;
    out[`wickImbalance_${n}`]=ps.reduce((s,x)=>s+x.lower-x.upper,0)/Math.max(EPS,ps.reduce((s,x)=>s+x.range,0));
    out[`sequenceEfficiency_${n}`]=efficiency(w.map(x=>x.c));
  }
  return out;
}

/* Vectorisation produces a deterministic numeric surface for clustering/tree/NN research.
   Categorical values are kept separately for explanation, never hidden inside an opaque model. */
function vectorise({numeric={},interaction={},events={},regime={},sequence={}}) {
  const nums={...numeric,...interaction,...events,...sequence};
  const vector={};
  for(const [k,v]of Object.entries(nums)) if(Number.isFinite(v)) vector[k]=v;
  for(const [k,v]of Object.entries(regime)) vector[`CAT_${k}_${v}`]=1;
  return vector;
}

module.exports={ schema, prepare, oneBarDNA, contextualDNA, sequenceDNA, vectorise, utcSession };
