'use strict';
const assert=require('assert');const D=require('./features');
const bars=[];for(let i=0;i<100;i++){const o=100+i*.03,c=o+(i%3===0?-.02:.04);bars.push({t:Date.UTC(2023,0,1)+i*4*3600000,o,h:Math.max(o,c)+.1,l:Math.min(o,c)-.1,c});}
const p=D.prepare(bars),full=D.contextualDNA(bars,80,p),compact=D.contextualDNA(bars,80,p,{vector:false});assert(full&&compact);assert(Object.keys(full.vector).length>100);assert.equal(compact.vector,null);assert.deepEqual(compact.numeric,full.numeric);assert.deepEqual(compact.events,full.events);assert.deepEqual(compact.regime,full.regime);assert.deepEqual(compact.sequence,full.sequence);
console.log('Eye of Ra compact causal Candle DNA extraction: PASS');
