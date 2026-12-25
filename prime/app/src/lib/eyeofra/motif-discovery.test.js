'use strict';
const assert=require('assert');
const M=require('./motif-discovery');
const w=[
 {instrument:'EURUSD',timeframe:'H4',index:100,t:1,length:3,vector:[0,1,-1,.5]},
 {instrument:'GBPUSD',timeframe:'H4',index:200,t:2,length:3,vector:[.01,1.01,-.99,.51]},
 {instrument:'XAUUSD',timeframe:'H4',index:300,t:3,length:3,vector:[-.01,.99,-1.01,.49]},
 {instrument:'BTCUSD',timeframe:'H4',index:400,t:4,length:3,vector:[4,4,4,4]}
];
const clusters=M.clusterWindows(w,{distanceThreshold:.05,minOccurrences:3});
assert.equal(clusters.length,1);assert.equal(clusters[0].occurrences.length,3);assert(clusters[0].meanDistance<.03);
const bars=[];let px=100;for(let i=0;i<180;i++){const d=[.18,-.08,.12,-.15,.06][i%5],o=px,c=o+d,h=Math.max(o,c)+.2,l=Math.min(o,c)-.2;bars.push({t:Date.UTC(2020,0,1)+i*4*3600000,o,h,l,c});px=c;}
const rows=M.trainingRows([{instrument:'SYNTH',timeframe:'H4',bars}]);
assert(rows.length>90);const surface=M.fitSurface(rows,{maxFeatures:64});assert(surface.keys.length>30);assert(surface.audit.some(x=>x.reason==='COMPUTE_BATCH_REQUIRED')||surface.keys.length>=64);
const library=M.discover([{instrument:'SYNTH',timeframe:'H4',bars}],{lengths:[2,3],minOccurrences:1000,maxFeatures:32});
assert.equal(library.motifs.length,0,'high occurrence requirement is an explicit no-signal control');
assert.deepEqual(M.match(library,{instrument:'SYNTH',timeframe:'H4',bars}),[]);
console.log('Eye of Ra unnamed Candle DNA motif discovery: PASS');
