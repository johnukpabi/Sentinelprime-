const mk = require('/home/user/prime/app/src/lib/plus-agent.js'); let ok=0,bad=0; const t=(n,c)=>{c?ok++:(bad++,console.log('FAIL',n));};
const D=864e5, d1=[]; let p=1.0; const t0=Date.UTC(2025,8,1); for(let i=0;i<430;i++){p+=0.0005; d1.push({t:t0+i*D,o:p,h:p+.001,l:p-.001,c:p});}
const now=d1.at(-1).t+D+3600e3;
const S={EURUSD:{a:{sym:'EURUSD',dp:5,pt:1e-5},d1},GBPUSD:{a:{sym:'GBPUSD',dp:5,pt:1e-5},d1},EURCHF:{a:{sym:'EURCHF',dp:5,pt:1e-5},d1}};
const P=mk({S,load:(f,d)=>d,save:()=>{},getSettings:()=>({account:5000,riskPct:0.25}),usdPt:()=>1,emit:()=>{},log:()=>{}});
const rows=[{sym:'EURUSD',live:true,dp:5,price:1.2,f:{pct:80,pq:{q:75,band:'STRONG',parts:{htf:25,structure:25,risk:0,news:25}},plan:{fam:'FVG',d:1,entry:1.2,sl:1.199,progress:80,missing:['retest','spread'],label:'PROVISIONAL · iFVG support'}}},
 {sym:'GBPUSD',live:true,dp:5,f:{plan:{fam:'FVG',d:-1,entry:1.3,sl:1.301,progress:90,missing:['retest']}}},
 {sym:'EURCHF',live:true,dp:5,f:null,rv:{plan:{fam:'REVERSION',d:-1,entry:0.93,sl:0.934,progress:93,missing:['stretch']}}},
 {sym:'XAUUSD',live:true,dp:2,f:{plan:null}}];
const f=P.forming(rows,now);
t('3 items',f.length===3); const e=f.find(x=>x.sym==='EURUSD'), g=f.find(x=>x.sym==='GBPUSD'), r=f.find(x=>x.sym==='EURCHF');
t('tp 0.25', e.tp===1.20025 && e.lots===0.1*1.2|| e.tp===1.20025);
t('words', e.miss.join('|')==='price to retest the zone|spread ≤ 3% of stop' && e.kind==='iFVG');
t('monthly against flagged', !g.monthOk && /Monthly trend/.test(g.miss[0]));
t('reversion ok + stretch words', r.monthOk && r.monthly===null && /stretch/.test(r.miss[0]) && r.tp===+(0.93-0.25*0.004).toFixed(5));
t('order: monthly-ok first, by %', f[0].sym==='EURCHF' && f[1].sym==='EURUSD' && f[2].sym==='GBPUSD');
t('payload has forming', P.payload(rows).forming.length===3 && P.payload().forming.length===0);
t('quality on forming', e.pqo && e.pqo.q===75 && e.pqo.parts.htf===25 && g.pqo===null);
console.log(ok+'/'+(ok+bad)); process.exit(bad?1:0);
