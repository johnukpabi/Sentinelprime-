R='/home/user/prime/app/src/'
def sub(path, old, new, cnt=1):
    s=open(R+path).read(); n=s.count(old); assert n==cnt,(path,old[:70],n); open(R+path,'w').write(s.replace(old,new))
S='server.js'
sub(S, "const FR = require('./lib/fvg-route');", "const PR = require('./lib/prime-route');   // SENTINEL FX PRIME: REVERSION family + HTF agent\nconst FR = require('./lib/fvg-route');")
sub(S, "    const r = FR.fvgRoute(P, j, { news }, alcHist(st));   // FVG / iFVG only (15m close, 4H + 1H trend)\n    if (r) {\n      const ctx = ctxFor(st, P, false); ctx.todayCount = todayCount(a.sym, r.t, false, false);",
 "    // PRIME: TREND family first (HTF + SMC + session + 15m FVG/iFVG), else REVERSION family on cross pairs (1H stretch ≥ 3 ATR)\n    let r = FR.fvgRoute(P, j, { news }, alcHist(st));\n    if (!r) { const lastRev = Math.max(0, ...signals.filter(x => !x.bt && x.sym === a.sym && x.fam === 'REVERSION').map(x => x.t)); try { r = PR.reversionRoute(P, j, { news }, alcHist(st), lastRev); } catch (e) { r = null; } }\n    if (r) {\n      const ctx = ctxFor(st, P, false); ctx.todayCount = todayCount(a.sym, r.t, false, false); ctx.openAll = signals.filter(x => !x.bt && isOpen(x)).length;")
sub(S, "        const s = E.makeSignal(P, r, ctx); s.n = signals.filter(x => !x.bt).length + 1; if (a.delay) s.delay = a.delay;",
 "        const s = E.makeSignal(P, r, ctx); s.n = signals.filter(x => !x.bt).length + 1; if (a.delay) s.delay = a.delay; if (r.tsH) s.tsH = r.tsH; if (r.prime) s.prime = r.prime;")
# branding
for old,new in [("// SENTINEL METALS by Greg Ballerz (GB_FX) — 8-agent signal desk server.","// SENTINEL FX PRIME by Greg Ballerz (GB_FX) — 4-agent signal desk server (28 forex pairs + gold + silver, OANDA)."),
 ("'Sentinel Metals by Greg Ballerz (GB_FX) booting · ACTIVE STRICT: 4H/1H trend + SMC 1H/4H + London→NY session + FVG/iFVG + Risk Guardian + News Shield · OANDA × '","'Sentinel FX Prime by Greg Ballerz (GB_FX) booting · 4 agents: HTF (W/D/4H/1H) · Structure (SMC + FVG / cross reversion) · Risk Guardian · News Shield · OANDA × '"),
 ("const BK_KEY = 'sentinel-metals-backup-gbfx-2026-m1';","const BK_KEY = 'sentinel-fxprime-backup-gbfx-2026-p1';"),
 ("<h1 style=\"font-size:19px;letter-spacing:.06em;margin:8px 0 4px;color:#f6cc4c\">SENTINEL METALS</h1>","<h1 style=\"font-size:19px;letter-spacing:.06em;margin:8px 0 4px;color:#f6cc4c\">SENTINEL FX PRIME</h1>"),
 ("console.log(`SENTINEL METALS desk on http://0.0.0.0:${PORT}`)","console.log(`SENTINEL FX PRIME desk on http://0.0.0.0:${PORT}`)")]:
    sub(S, old, new)
s=open(R+S).read(); s=s.replace('Sentinel Metals','Sentinel FX Prime'); open(R+S,'w').write(s)
sub('lib/push.js', "const NTFY = process.env.NTFY_TOPIC || 'sentinel-metals-gbfx-xauxag-9q3t';", "const NTFY = process.env.NTFY_TOPIC || 'sentinel-fxprime-gbfx-30m-7v2k';")
s=open(R+'lib/push.js').read(); s=s.replace('Sentinel Metals','Sentinel FX Prime'); open(R+'lib/push.js','w').write(s)
print('server ok')
