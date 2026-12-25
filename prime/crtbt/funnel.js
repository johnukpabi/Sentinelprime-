const { prep } = require('./bt.js');
for (const htf of ['h1','h4']) { let tot=0, sw=0, rng=0;
for (const s of 'XAUUSD XAGUSD EURUSD GBPUSD USDJPY AUDUSD USDCAD USDCHF NZDUSD'.split(' ')) { const d = prep(s), HT=d[htf], A=htf==='h4'?d.a4:d.a1;
  for (let k=2;k<HT.length;k++){const c1=HT[k-1],c2=HT[k]; tot++; let dir=0;
    if (c2[3]<c1[3]&&c2[4]>c1[3]&&c2[4]<c1[2]&&c2[2]<=c1[2]) dir=1; else if (c2[2]>c1[2]&&c2[4]<c1[2]&&c2[4]>c1[3]&&c2[3]>=c1[3]) dir=-1;
    if(dir){sw++; if(A[k-1] && c1[2]-c1[3]>=0.8*A[k-1]) rng++;}}}
console.log(htf,'bars',tot,'sweeps',sw,'withRange',rng);}
