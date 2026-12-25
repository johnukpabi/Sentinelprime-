'use strict';
const assert=require('assert');const S=require('./structure');
const b=[
 {t:0,o:100,h:101,l:99,c:100},{t:1,o:100,h:105,l:99,c:102},{t:2,o:102,h:103,l:97,c:100},
 {t:3,o:100,h:106,l:99,c:104},{t:4,o:104,h:107,l:103,c:106},{t:5,o:106,h:107,l:95,c:96}
];
const r=S.analyse(b,{left:1,right:1});
assert.equal(r[1].pivots.length,0,'a pivot cannot be known until a right-side candle closes');
assert(r[2].pivots.some(x=>x.type==='SWING_HIGH'&&x.price===105));
assert(r[3].pivots.some(x=>x.type==='SWING_LOW'&&x.price===97));
assert(r[3].events.some(x=>x.type==='SWEEP_HIGH'),'wick through a confirmed high and close back inside is a sweep');
assert(r[4].events.some(x=>x.type==='BOS_UP'));assert.equal(r[4].trend,1);
assert(r[5].events.some(x=>x.type==='CHOCH_DOWN'));assert.equal(r[5].trend,-1);
const before=JSON.stringify(r[5]);const extended=[...b,{t:6,o:96,h:999,l:1,c:400}];const after=JSON.stringify(S.analyse(extended,{left:1,right:1})[5]);assert.equal(after,before,'future bars cannot repaint recorded structure');
console.log('Eye of Ra causal structure / sweep / BOS / CHoCH: PASS');
