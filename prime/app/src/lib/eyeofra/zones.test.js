'use strict';
const assert=require('assert');const Z=require('./zones');
const b=[];for(let i=0;i<15;i++)b.push({t:i,o:100,h:100.2,l:99.8,c:100});
b.push({t:15,o:100,h:105,l:99,c:102}); // high pivot
b.push({t:16,o:102,h:103,l:97,c:100}); // bearish origin / low pivot
b.push({t:17,o:100,h:106,l:99,c:104}); // confirms low, sweep high
b.push({t:18,o:104,h:107,l:103,c:106}); // BOS up + impulse
b.push({t:19,o:103,h:103.5,l:101,c:102.5}); // touches demand zone
b.push({t:20,o:100,h:101,l:95,c:96}); // invalidates demand
const s=Z.analyse(b,{left:1,right:1,minImpulseATR:1,originLookback:6});
assert(s[18].events.some(x=>x.type==='DEMAND_CREATED'),'confirmed impulse break must create a causal demand context');assert.equal(s[18].freshZones.length,1);assert(s[19].events.some(x=>x.type==='DEMAND_TOUCHED'));assert.equal(s[19].freshZones.length,0);assert(s[20].events.some(x=>x.type==='DEMAND_INVALIDATED'));assert.equal(s[20].zones[0].status,'INVALIDATED');
const before=JSON.stringify(s[18]);const after=JSON.stringify(Z.analyse([...b,{t:21,o:96,h:999,l:1,c:300}],{left:1,right:1,minImpulseATR:1,originLookback:6})[18]);assert.equal(after,before,'future bars cannot repaint a published zone');
const cursor=Z.createCursor(b,{left:1,right:1,minImpulseATR:1,originLookback:6});for(let i=0;i<b.length;i++){const streamed=cursor.step(i),batch=s[i];assert.equal(JSON.stringify(streamed),JSON.stringify(batch),'streamed zone state must match causal batch state at '+i);}assert.throws(()=>cursor.step(b.length),/sequential/);
const repeated=b.map(()=>({events:[]}));repeated[18]={events:[{type:'BOS_UP',fromIndex:15}]};repeated[19]={events:[{type:'BOS_UP',fromIndex:15}]};const deDup=Z.createCursor(b,{structureStates:repeated,minImpulseATR:1,originLookback:6,compact:true});let creates=0;for(let i=0;i<b.length;i++)creates+=deDup.step(i).events.filter(x=>x.type==='DEMAND_CREATED').length;assert.equal(creates,1,'one confirmed structural break may create one zone only');
console.log('Eye of Ra causal supply/demand displacement zones: PASS');
