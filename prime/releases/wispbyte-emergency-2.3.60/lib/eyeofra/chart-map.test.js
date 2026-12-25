'use strict';
const assert=require('assert');const Ledger=require('./ledger');const Map=require('../../public/eyeofra-map.js');
const record=Ledger.confirm({instrument:'AUDCHF',observedAt:Date.UTC(2026,9,1),decisionAt:Date.UTC(2026,9,1,4),evidence:{ruleId:'unit'},plan:{side:'buy',entry:.60000,stop:.59800,targets:[.60200,.60400,.60600],timeframe:'H4'}});
const map=Ledger.chartMap(record,{currentPrice:.60135,asOf:Date.UTC(2026,9,1,8)});const bars=[];for(let i=0;i<45;i++){const o=.599+i*.00005,c=o+(i%2?.00004:-.00002);bars.push({t:Date.UTC(2026,8,24)+i*4*3600000,o,h:Math.max(o,c)+.00008,l:Math.min(o,c)-.00007,c});}
const svg=Map.renderSvg(bars,map,{decimals:5});
for(const token of ['eor-reward','eor-risk','ENTRY','STOP','TP1','TP2','TP3','LIVE','.60000','.59800','.60600','LOCKED PLAN'])assert(svg.includes(token),token);
assert.throws(()=>Map.normalise({...map,stop:.60100}),/invalid sides/);
console.log('Eye of Ra immutable TradingView-style risk/reward chart map: PASS');
