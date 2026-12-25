const mk = require('/home/user/prime/app/src/lib/plus-agent.js'); let ok=0, bad=0; const t=(n,c)=>{ if(c){ok++;} else {bad++; console.log('FAIL',n);} };
const store={}; const H=3600e3, D=864e5;
const S={EURUSD:{a:{sym:'EURUSD',dp:5,pt:0.00001},m5:[]}}; const emits=[];
const P=mk({S,load:(f,d)=>store[f]||d,save:(f,v)=>{store[f]=v;},getSettings:()=>({account:5000,riskPct:0.25}),usdPt:()=>1,emit:(ty,g)=>emits.push(ty+':'+g.status),log:()=>{}});
// daily bars rising for 14 months → monthly up
const d1=[]; let p=1.0; const t0=Date.UTC(2025,8,1); for(let i=0;i<430;i++){p+=0.0005; d1.push({t:t0+i*D,o:p,h:p+.001,l:p-.001,c:p});}
const T=d1[d1.length-1].t+D+10*H; t(' monthly up', P.monthly(d1,T)===1);
const dn=d1.map(x=>({...x,c:3-x.c})); t('monthly down', P.monthly(dn,T)===-1);
const ag={risk:{pass:true},news:{pass:true}};
const base={fam:'TREND',d:1,t:T,entry:1.2,sl:1.199,cost:0.01,council:{agents:ag},htf:{dir:1,w:1,d:1},metals:{smc1:true,smc4:true,kz:true},pq:{q:70,band:'STRONG'},grade:'A+',q:70};
const a=S.EURUSD.a;
t('monthly against blocks', P.onRoute(a,S.EURUSD,{...base,d:-1,htf:{dir:-1},sl:1.201},{d1})===null && /Monthly/.test(P._st.why.EURUSD.w));
const g=P.onRoute(a,S.EURUSD,base,{d1}); t('signal', g && g.tp===+(1.2+0.25*0.001).toFixed(5) && g.lots===0.12);
t('dup id', P.onRoute(a,S.EURUSD,base,{d1})===null);
t('one open per market', P.onRoute(a,S.EURUSD,{...base,t:T+15*60e3},{d1})===null && /already open/.test(P._st.why.EURUSD.w));
// bars: hit TP
S.EURUSD.m5=[{t:T,o:1.2,h:1.20026,l:1.1999,c:1.2002}]; P.tick(T+10*60e3);
t('TP closes', g.status==='TP' && Math.abs(g.r-(0.25-0.01))<1e-9 && emits.includes('closed:TP'));
// reversion, monthly ignored, risk fail blocks
t('rev risk fail', P.onRoute(a,S.EURUSD,{...base,fam:'REVERSION',t:T+H,council:{agents:{risk:{pass:false},news:{pass:true}}}},{d1})===null);
const g2=P.onRoute(a,S.EURUSD,{...base,fam:'REVERSION',d:-1,sl:1.201,t:T+2*H,htf:{dir:1}},{d1}); t('rev signal ignores monthly', g2 && g2.ts===T+2*H+120*H);
S.EURUSD.m5=[{t:T+2*H,o:1.2,h:1.2012,l:1.1995,c:1.2}]; P.tick(T+3*H); t('same bar SL+TP = SL', g2.status==='SL' && g2.r===-1.01);
t('rest after loss', P.onRoute(a,S.EURUSD,{...base,t:T+4*H},{d1})===null && /rests/.test(P._st.why.EURUSD.w));
const pl=P.payload(); t('payload', pl.stats.done===2 && pl.stats.wins===1 && pl.k===0.25 && pl.bt.n===899);
console.log(ok+'/'+(ok+bad)); process.exit(bad?1:0);
