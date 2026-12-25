# v1.9.52y — owner Nov 17 01:06 (screenshot: Institutional S&D map stuck on "Loading the chart…", 0 zones): the map waited for ALL 6 requests
#   (Promise.all) — /api/px2 takes 8–9 s (longer after a Restart / weak network); if any one failed or hit the 25 s abort, nothing was drawn.
#   Also a market / timeframe change during a running refresh was skipped (busy) until the next 30 s refresh.
#   Now: chart + zones + scan load on their own, draw as soon as they arrive, retry after 4 s if they failed, and every market/TF change
#   loads the chart at once. Apply on v1952x.
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a[:90],s.count(a)); return s.replace(a,b)
p='app/src/public/app.js'; s=open(p,encoding='utf-8').read(); assert 'v1.9.52y' not in s
s=rep(s,"""    async function load() {
      if (busy) return; busy = true;
      try {
        const ms = mkts(); if (!sym || !ms.some(m => m.sym === sym)) sym = ms.some(m => m.sym === 'XAUUSD') ? 'XAUUSD' : ms[0] ? ms[0].sym : 'EURUSD';
        const [a, b, c, p2, eg, fs] = await Promise.all([J('/api/isd?s=' + encodeURIComponent(sym) + '&tf=' + tf), J('/api/isd/scan?tf=' + tf), own() ? J('/api/isd/council') : Promise.resolve(null), J('/api/px2'), J('/api/edge').catch(() => null), J('/api/fsig').catch(() => null)]);
        if (a) Z = a; if (b) SC = b; if (c) { CO = c; COt = Date.now(); } if (p2) PX = p2; if (eg && !eg.error && !eg.hidden) EG = eg; if (fs && !fs.error) FS = fs; if (!typing()) render();
      } catch (e) { } finally { busy = false; }
    }""","""    let chSeq = 0, chTry = 0;
    async function loadChart() {   /* v1.9.52y 🏦 chart + zones + scan on their own — drawn as soon as they arrive, never waiting for the slow PRIME X II data */
      const my = ++chSeq, s0 = sym, t0 = tf;
      try { const [a, b] = await Promise.all([J('/api/isd?s=' + encodeURIComponent(s0) + '&tf=' + t0).catch(() => null), J('/api/isd/scan?tf=' + t0).catch(() => null)]);
        if (my !== chSeq || s0 !== sym || t0 !== tf) return;
        if (a) Z = a; if (b) SC = b; if (!typing()) render();
        if (!a || !b) { if (chTry++ < 6) setTimeout(() => { if (typeof tab !== 'undefined' && tab === 'isd' && (!Z || !SC)) loadChart(); }, 4000); } else chTry = 0;
      } catch (e) { } }
    async function load() {
      if (busy) return; busy = true;
      try {
        const ms = mkts(); if (!sym || !ms.some(m => m.sym === sym)) sym = ms.some(m => m.sym === 'XAUUSD') ? 'XAUUSD' : ms[0] ? ms[0].sym : 'EURUSD';
        const ch = loadChart();
        const [c, p2, eg, fs] = await Promise.all([own() ? J('/api/isd/council').catch(() => null) : Promise.resolve(null), J('/api/px2').catch(() => null), J('/api/edge').catch(() => null), J('/api/fsig').catch(() => null)]);
        if (c) { CO = c; COt = Date.now(); } if (p2) PX = p2; if (eg && !eg.error && !eg.hidden) EG = eg; if (fs && !fs.error) FS = fs; if (!typing()) render();
        await ch;
      } catch (e) { } finally { busy = false; }
    }""")
s=rep(s,"try { localStorage.setItem('sfx.iSym', sym); } catch (e) { } Z = null; render(); load(); };","try { localStorage.setItem('sfx.iSym', sym); } catch (e) { } Z = null; render(); chTry = 0; loadChart(); load(); };")
s=rep(s,"try { localStorage.setItem('sfx.iTf', tf); } catch (e) { } Z = null; SC = null; render(); load(); }));","try { localStorage.setItem('sfx.iTf', tf); } catch (e) { } Z = null; SC = null; render(); chTry = 0; loadChart(); load(); }));")
s=rep(s,"try { localStorage.setItem('sfx.iSym', sym); } catch (e) { } Z = null; render(); load(); window.scrollTo(0, 0); }));","try { localStorage.setItem('sfx.iSym', sym); } catch (e) { } Z = null; render(); chTry = 0; loadChart(); load(); window.scrollTo(0, 0); }));")
open(p,'w',encoding='utf-8').write(s); print('y ok')
