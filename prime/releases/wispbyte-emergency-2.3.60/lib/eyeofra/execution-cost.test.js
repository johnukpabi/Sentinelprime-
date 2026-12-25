'use strict';
const assert=require('assert');const C=require('./execution-cost');const plan={side:'buy',entry:100,stop:98,targets:[102]};
const base=C.costR(plan,{atr:1,assumption:{name:'UNIT',spreadPoints:.1,slippageATR:.05,commissionBpsPerSide:1}});
assert.equal(base.riskPoints,2);assert.equal(base.spreadPoints,.1);assert.equal(base.slippagePoints,.1);assert.equal(base.commissionPoints,.02);assert.equal(base.costR,.11);const cases=C.stress(plan,{atr:1,assumption:{spreadPoints:.1}});assert.deepEqual(cases.map(x=>x.condition),['BASE','DOUBLE','TRIPLE']);assert.equal(cases[2].costR,cases[0].costR*3);assert.throws(()=>C.costR({...plan,stop:100},{atr:1}),/risk/);
console.log('Eye of Ra declared adverse execution-cost stress model: PASS');
