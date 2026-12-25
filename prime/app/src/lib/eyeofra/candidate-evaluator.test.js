'use strict';
const assert=require('assert');const E=require('./candidate-evaluator');
const bars=[];for(let i=0;i<20;i++)bars.push({t:i*3600000,o:100,h:100.3,l:99.7,c:100});bars[11]={t:11*3600000,o:100,h:101.2,l:99.5,c:101};
const occurrence={instrument:'EURUSD',timeframe:'H1',index:10,t:bars[10].t};
const report=E.evaluate({candidateId:'UNIT-EOR',occurrences:[occurrence],side:'buy',seriesFor:()=>bars,planFactory:()=>({side:'buy',entry:100,stop:99,targets:[101],timeframe:'H1'}),costR:()=>.02,splitAt:bars[15].t,maxBars:5});
assert.equal(report.all.closed,1);assert.equal(report.all.wins,1);assert.equal(report.all.netR,.98);assert.equal(report.inSample.winRate,1);assert.equal(report.rows[0].outcome,'WIN');
const p=E.structuralPlan(bars,15,'sell',{targetRs:[.5,1]});assert(p&&p.stop>p.entry&&p.targets[0]<p.entry&&p.targets[1]<p.targets[0]);
assert.throws(()=>E.evaluate({candidateId:'X',occurrences:[],side:'buy',seriesFor:()=>bars,splitAt:0}),/requires seriesFor/);
console.log('Eye of Ra cost-aware candidate candle replay evaluator: PASS');
