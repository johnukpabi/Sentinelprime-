# Sentinel FX Prime v1.9.5 "CRT forming" — early forming stage (candle still open) + CRT block in the Forming tab.
# Apply to app/src unpacked from builds/v194.js.
import os, shutil
SRC = '/home/user/prime/app/src'; HERE = '/home/user/prime/v195'
def rd(p): return open(os.path.join(SRC, p), encoding='utf-8').read()
def wr(p, s): open(os.path.join(SRC, p), 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1):
    c = s.count(a); assert c == n, (a[:80], c); return s.replace(a, b)
shutil.copy(os.path.join(HERE, 'crt-agent.js'), os.path.join(SRC, 'lib/crt-agent.js'))
s = rd('server.js')
s = rep(s, "    if (type === 'forming') {", """    if (type === 'sweeping') { const hm = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(g.closeAt));
      title = `🧩 CRT FORMING · ${g.side} ${g.sym} · ${g.tfl} · Q${g.pq} · candle open`; body = `${htf} candle is sweeping the ${g.d === 1 ? 'low' : 'high'} ${f(g.key)} and is back inside (${g.pct}% done). Confirms if it CLOSES inside at ${hm} WAT. NOT A SIGNAL.\\nPlan: entry near ${f(g.edge)} · ⛔ SL ${f(g.sl)} · TP1 ${f(g.tp1)} (50%) · ${lots} lots`; }
    else if (type === 'forming') {""")
s = rep(s, "title = `🧩 CRT FORMING · ${g.side} ${g.sym} · ${g.tfl} · Q${g.pq} · TEST`;", "title = `🧩 CRT FORMING ✓ confirmed · ${g.side} ${g.sym} · ${g.tfl} · Q${g.pq} · TEST`;")
wr('server.js', s)
w = rd('public/sw.js'); w = rep(w, "const CACHE = 'sentinel-fxprime-v1-9-4-crtgate';", "const CACHE = 'sentinel-fxprime-v1-9-5-crtform';"); wr('public/sw.js', w)
a = rd('public/app.js')
i = a.index('/* v1.9.3/1.9.4 📡 CRT SIGNALS panel'); a = a[:i].rstrip('\n') + '\n' + open(os.path.join(HERE, 'crt_panel.js'), encoding='utf-8').read().lstrip('\n')
a = rep(a, 'src="/crt/index.html?v=194"', 'src="/crt/index.html?v=195"')
wr('public/app.js', a)
d = rd('public/crt/index.html')
d = rep(d, "window.addEventListener('message',async e=>{ if(e.origin!==location.origin) return; const m=e.data; if(!m||m.crt!=='open'||!LIVE.on||!SYMS.includes(m.sym)) return;   // v1.9.3 tap a CRT signal card\n",
          "async function openCard(m){ if(!m||m.crt!=='open'||!LIVE.on||!SYMS.includes(m.sym)) return;   // v1.9.3/1.9.5 tap a CRT card (signals panel or Forming tab)\n")
d = rep(d, "  await setSym(m.sym); toast(m.sym+' · '+(m.tf==='h4'?'4H→15m':'1H→5m')+' CRT loaded'); });", "  await setSym(m.sym); toast(m.sym+' · '+(m.tf==='h4'?'4H→15m':'1H→5m')+' CRT loaded'); }\nwindow.addEventListener('message',e=>{ if(e.origin===location.origin) openCard(e.data); });")
d = rep(d, "  await setSym(SYM);\n", "  await setSym(SYM);\n  try{ if(window.parent&&window.parent!==window){ window.parent.CRT_READY=true; const p=window.parent.CRT_PENDING; if(p){ window.parent.CRT_PENDING=null; await openCard(p); } } }catch(e){}\n")
wr('public/crt/index.html', d)
print('v1.9.5 patch ok')
