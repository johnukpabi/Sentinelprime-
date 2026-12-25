# v1.9.53c LOW TRAFFIC (alwaysdata Nov 17: "You will also need to use fewer traffic"): phones refresh less often; idle sooner.
B='/home/user/prime/app/src/'
def rep(f,a,b,n=1):
    p=B+f; s=open(p).read(); c=s.count(a); assert c==n,(f,a[:70],c); s=s.replace(a,b); open(p,'w').write(s)
A='public/app.js'
assert 'v1.9.53c' not in open(B+A).read() and 'v1.9.53b' in open(B+A).read()
rep(A,"function __idle() { return Date.now() - __lastTouch > 10 * 60e3; }","function __idle() { return Date.now() - __lastTouch > 3 * 60e3; }   /* v1.9.53c low traffic: data saver after 3 min (was 10) */")
rep(A,"if (Date.now() - t < 60e3) return false; __slow.set(key, Date.now()); } return true; }","if (Date.now() - t < 120e3) return false; __slow.set(key, Date.now()); } return true; }")
rep(A,"b.textContent = '💤 Data saver: refreshing once a minute · tap anywhere for live prices';","b.textContent = '💤 Data saver: refreshing every 2 minutes · tap anywhere for live prices';")
rep(A,"setInterval(fg(loadDesk), 15000); setInterval(fg(loadMarket), 15000); setInterval(fg(loadPrices), 5000); setInterval(fg(loadNews), 60e3);","setInterval(fg(loadDesk), 40000); setInterval(fg(loadMarket), 30000); setInterval(fg(loadPrices), 12000); setInterval(fg(loadNews), 180e3);   /* v1.9.53c low traffic (was 15 s / 15 s / 5 s / 60 s) */")
rep(A,"setInterval(() => { if (tab === 'alchemist' && __live('alc')) loadAlc(); }, 15000);","setInterval(() => { if (tab === 'alchemist' && __live('alc')) loadAlc(); }, 30000);")
rep(A,"if (tab === 'reversal') loadRev(); }, 15000);","if (tab === 'reversal') loadRev(); }, 30000);")
rep(A,"setInterval(() => { if (!document.hidden && tab === 'myct') loadMyCt(); }, 6000);","setInterval(() => { if (!document.hidden && tab === 'myct') loadMyCt(); }, 20000);")
rep(A,"setInterval(() => { if (!document.hidden && tab === 'owner') loadOwner(); }, 5000);","setInterval(() => { if (!document.hidden && tab === 'owner') loadOwner(); }, 15000);")
rep(A,"setInterval(() => { if ((tab === 'analysis' || tab === 'screener') && __live('fvg')) loadFVG(); }, 30000);","setInterval(() => { if ((tab === 'analysis' || tab === 'screener') && __live('fvg')) loadFVG(); }, 60000);")
rep(A,"pollT = setInterval(() => { if (!document.hidden && open) pull(false); }, 3500);","pollT = setInterval(() => { if (!document.hidden && open) pull(false); }, 7000);")
rep(A,"setInterval(() => { try { if (typeof tab !== 'undefined' && tab === 'plus' && !document.hidden) load(false); } catch {} }, 20e3);","setInterval(() => { try { if (typeof tab !== 'undefined' && tab === 'plus' && !document.hidden) load(false); } catch {} }, 45e3);")
# server: no self-ping through the host's proxy (it was only for Render's sleep)
rep('server.js',"if (SELF_URL) setInterval(() => fetch(SELF_URL + '/api/health').catch(() => {}), 10 * 60e3);","if (SELF_URL && process.env.RENDER) setInterval(() => fetch(SELF_URL + '/api/health').catch(() => {}), 10 * 60e3);   /* v1.9.53c low traffic: self-ping only on Render */")
print('53c ok')
