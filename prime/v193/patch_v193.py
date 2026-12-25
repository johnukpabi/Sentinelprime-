# Sentinel FX Prime v1.9.3 "CRT signals" — CRT agent gives FORMING alerts + SIGNALS (TEST) for XAU, XAG + 7 majors on 1H→5m and 4H→15m.
# Apply to app/src unpacked from builds/v192.js.
import os, shutil
SRC = '/home/user/prime/app/src'; HERE = '/home/user/prime/v193'
def rd(p): return open(os.path.join(SRC, p), encoding='utf-8').read()
def wr(p, s): open(os.path.join(SRC, p), 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1):
    c = s.count(a); assert c == n, (a[:80], c); return s.replace(a, b)

# 1) the agent
shutil.copy(os.path.join(HERE, 'crt-agent.js'), os.path.join(SRC, 'lib/crt-agent.js'))

# 2) server
s = rd('server.js')
s = rep(s, "const CRT_CSV = new Map();   // v1.9.0 short-lived CSV exports (10 min)", """const CRT_CSV = new Map();   // v1.9.0 short-lived CSV exports (10 min)
// v1.9.3 CRT AGENT — forming alerts + signals (TEST). Alerts go to the owner only, or to everyone when the owner picks "Everyone" (settings.crtPublic).
function crtEmit(type, g, a) {
  try {
    const f = v => v == null || !isFinite(v) ? '—' : (+v).toFixed(a.dp), ltf = g.tf === 'h4' ? '15m' : '5m', htf = g.tf === 'h4' ? '4H' : '1H', lots = g.lots == null ? '—' : g.lots.toFixed(2);
    let title, body, p = 4;
    if (type === 'forming') { title = `🧩 CRT FORMING · ${g.side} ${g.sym} · ${g.tfl} · TEST`; body = `${htf} candle swept the ${g.d === 1 ? 'low' : 'high'} ${f(g.key)} and closed back inside. NOT A SIGNAL yet — wait for the ${ltf} MSS.\\nPlan: entry near ${f(g.edge)} · ⛔ SL ${f(g.sl)} · TP1 ${f(g.tp1)} (50%) · ${lots} lots${g.note ? ' · ⚠ ' + g.note : ''}`; }
    else if (type === 'signal') { p = 5; title = `${g.d === 1 ? '🟢' : '🔴'} CRT ${g.side} ${g.sym} · ⛔ SL ${f(g.sl)} · ${g.tfl} · TEST`; body = `Entry ${f(g.entry)} · TP1 ${f(g.tp1)} (close half, SL → entry) · TP2 ${f(g.tp2)}\\n${lots} lots ($${g.riskUSD} risk) · ${ltf} MSS confirmed`; }
    else if (type === 'tp1') { title = `🎯 CRT ${g.sym} ${g.side} · TP1 hit · TEST`; body = `Half closed at ${f(g.tp1)}. Move SL to entry ${f(g.entry)}. The rest runs to TP2 ${f(g.tp2)}.`; }
    else if (type === 'closed') { const w = { TP2: 'TP2 hit', BE: 'break-even after TP1', SL: 'stopped', TIME: 'closed (time)' }[g.status] || g.status; title = `${g.r >= 0 ? '✅' : '⚠️'} CRT ${g.sym} ${g.side} · ${w} · ${g.r >= 0 ? '+' : ''}${g.r}R`; body = `Closed at ${f(g.exitPx)} · ${g.tfl} · TEST`; }
    else return;
    const info = { crt: true, id: g.id + '-' + type, sym: g.sym, title, body, tag: 'dart', p };
    if (settings.crtPublic) Push.sendCrt(info).catch(() => {}); else Push.sendOwner(info, owner.endpoints || [], owner.topic).catch(() => {});
  } catch (e) { console.error('crt emit', e.message); }
}
const CRT = require('./lib/crt-agent')({ BY, S, F, E, load, save, getNews: () => news, getSettings: () => settings, usdPt: (a, p) => usdPerPtLot(a, p, priceOf), emit: crtEmit, log: m => console.log(m) }); CRT.start();""")
s = rep(s, "    if (url.pathname === '/api/crt') return send(res, 200, crtPayload());   // v1.9.1 CRT Desk live feed",
          "    if (url.pathname === '/api/crt') return send(res, 200, crtPayload());   // v1.9.1 CRT Desk live feed\n    if (url.pathname === '/api/crt/sig') return send(res, 200, req.who === 'owner' || settings.crtPublic ? CRT.payload() : { hidden: true, test: true });   // v1.9.3 CRT signals (TEST)")
s = rep(s, "        if (url.pathname === '/api/owner/test') {", "        if (url.pathname === '/api/owner/crt') { if (typeof body.public === 'boolean') { settings.crtPublic = body.public; save('settings.json', settings); say('SYS', 'CRT alerts → ' + (body.public ? 'everyone' : 'owner only'), null, 'ok'); } return send(res, 200, { ok: true, public: !!settings.crtPublic }); }   // v1.9.3\n        if (url.pathname === '/api/owner/test') {")
wr('server.js', s)

# 3) push: CRT alerts to every phone (when the owner picks "Everyone"), not logged in the signal feed
p = rd('lib/push.js')
p = rep(p, "  if (i.brief) return { t: i.title, b: i.body, tags: 'sunrise', p: 4 };", "  if (i.brief) return { t: i.title, b: i.body, tags: 'sunrise', p: 4 };\n  if (i.crt) return { t: i.title, b: i.body, tags: 'dart', p: i.p || 4 };   // v1.9.3 CRT agent")
p = rep(p, "// OWNER alerts: go ONLY", """// v1.9.3 CRT alerts for everyone (owner switch): same phones as signals, not logged in /api/alerts.
async function sendCrt(info) {
  const g = gate ? gate() : null, msg = { id: 'crt-' + Date.now(), at: Date.now(), ...info };
  const nt = g ? (g.topic ? ntfyTo(g.topic, msg, ORIGIN) : Promise.resolve(false)) : ntfy(msg, ORIGIN);
  const live = subs.filter(s => s.key === keys.pub && (g ? (g.endpoints || []).includes(s.endpoint) : !s.chat));
  const res = await Promise.allSettled(live.map(async s => {
    const aud = new URL(s.endpoint).origin, h = { Authorization: `vapid t=${vapidJWT(aud)}, k=${keys.pub}`, TTL: '3600', Urgency: 'high' };
    let body = null; if (s.p256dh && s.auth) { try { body = encrypt(s, JSON.stringify(msg)); h['Content-Encoding'] = 'aes128gcm'; h['Content-Type'] = 'application/octet-stream'; } catch { body = null; } }
    h['Content-Length'] = String(body ? body.length : 0);
    const r = await fetch(s.endpoint, { method: 'POST', headers: h, body }); if (r.status === 404 || r.status === 410) unsubscribe(s.endpoint); if (!r.ok) throw new Error('push ' + r.status); return 1;
  }));
  const ok = res.filter(r => r.status === 'fulfilled').length; console.log(`[push] CRT ${info.title} → ${ok}/${live.length} phones`);
  return { sent: ok, total: live.length, ntfy: await nt };
}
// OWNER alerts: go ONLY""")
p = rep(p, "module.exports = { setGate, sendOwner,", "module.exports = { setGate, sendCrt, sendOwner,")
wr('lib/push.js', p)

# 4) service worker: CRT alerts open the CRT tab
w = rd('public/sw.js')
w = rep(w, "const CACHE = 'sentinel-fxprime-v1-9-2-crtnav';", "const CACHE = 'sentinel-fxprime-v1-9-3-crtsig';")
w = rep(w, "      else if (s && s.owner) {", "      else if (s && s.crt) { title = s.title || '📡 CRT'; body = s.body || ''; tag = s.id || 'crt'; url = '/?tab=crt'; }   // v1.9.3\n      else if (s && s.owner) {")
wr('public/sw.js', w)

# 5) app: panel + desk frame version
a = rd('public/app.js')
a = rep(a, 'src="/crt/index.html?v=192"', 'src="/crt/index.html?v=193"')
a = a + open(os.path.join(HERE, 'crt_panel.js'), encoding='utf-8').read()
wr('public/app.js', a)

# 6) desk page: open a CRT card in the desk (market + anchor)
d = rd('public/crt/index.html')
d = rep(d, "(async()=>{\n  await loadPrices(); if(!LIVE.on) return;", """window.addEventListener('message',async e=>{ if(e.origin!==location.origin) return; const m=e.data; if(!m||m.crt!=='open'||!LIVE.on||!SYMS.includes(m.sym)) return;   // v1.9.3 tap a CRT signal card
  $('anchorTf').value=m.tf==='h4'?'4H':'1H'; liveTexts(); const lt=m.tf==='h4'?'15m':'5m'; const b=document.querySelector('[data-tf="'+lt+'"]'); if(b){document.querySelectorAll('[data-tf]').forEach(x=>x.classList.toggle('active',x===b)); curTf=lt;}
  await setSym(m.sym); toast(m.sym+' · '+(m.tf==='h4'?'4H→15m':'1H→5m')+' CRT loaded'); });
(async()=>{
  await loadPrices(); if(!LIVE.on) return;""")
wr('public/crt/index.html', d)
print('v1.9.3 patch ok')
