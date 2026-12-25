const fs=require('fs');const TOK=fs.readFileSync(process.env.HOME+'/.deploy/oanda-token','utf8').trim();
const H=JSON.parse(fs.readFileSync('/tmp/oe/hist.json','utf8'));const MAP={NAS100:'NAS100_USD',GER40:'DE30_EUR',SPX500:'SPX500_USD',US30:'US30_USD',UK100:'UK100_GBP',JP225:'JP225_USD',USOIL:'WTICO_USD',UKOIL:'BCO_USD',NATGAS:'NATGAS_USD',XCUUSD:'XCU_USD',BTCUSD:'BTC_USD',ETHUSD:'ETH_USD',SOLUSD:'SOL_USD'};
const inst=s=>MAP[s]||(s.slice(0,3)+'_'+s.slice(3));
(async()=>{for(const sym of new Set(Object.values(H).map(x=>x.sym))){const f=`/tmp/oe/c/${sym}_MO.json`;if(fs.existsSync(f))continue;
const r=await fetch(`https://api-fxpractice.oanda.com/v3/instruments/${inst(sym)}/candles?granularity=M&count=160&price=M`,{headers:{Authorization:'Bearer '+TOK}});const j=await r.json();
if(!j.candles){console.log('FAIL',sym);continue}const c=j.candles.map(k=>({t:Date.parse(k.time),o:+k.mid.o,h:+k.mid.h,l:+k.mid.l,c:+k.mid.c,done:k.complete}));fs.writeFileSync(f,JSON.stringify(c));}console.log('DONE')})();
