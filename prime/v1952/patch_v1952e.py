import sys
B='/home/user/prime/app/src/'
def rep(f,a,b,n=1):
    s=open(B+f).read(); c=s.count(a)
    if c!=n: sys.exit(f'FAIL {f}: {c}x {a[:80]!r}')
    open(B+f,'w').write(s.replace(a,b))
# ── server: release-time tracker (persisted) ──
rep('server.js',"function px2Setups(req) {",
"""/* v1.9.52e 🕒 RELEASE TIME for every Forming card: the plan's own formed time when it has one, else the first time it was seen (kept on disk) */
const REL = load('forming-rel.json', {}); let relSv = null;
function relAt(k, fa) { const now = Date.now(); let r = REL[k]; if (!r || now - r.s > 30 * 60e3) r = REL[k] = { t: now, s: now }; r.s = now;
  if (!relSv) relSv = setTimeout(() => { relSv = null; const n2 = Date.now(); for (const x in REL) if (n2 - REL[x].s > 864e5) delete REL[x]; save('forming-rel.json', REL); }, 60e3);
  return Number.isFinite(+fa) && +fa > 0 && +fa <= now ? +fa : r.t; }
function relEdge(p) { try { if (p && p.forming) { (p.forming.daily || []).forEach(x => { x.rel = relAt('DF:' + x.sym + '|' + x.type, null); }); (p.forming.plus || []).forEach(x => { x.rel = relAt('PF:' + x.sym + '|' + x.d, x.formedAt); }); } } catch (e) { } return p; }
const watHM = t => new Date(t).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
function px2Setups(req) {""")
rep('server.js',"    out.push({ ...x, dp: dpOf(x.sym), now: priceOf(x.sym), checks:",
"    out.push({ ...x, rel: relAt(x.key, x.formedAt), dp: dpOf(x.sym), now: priceOf(x.sym), checks:")
rep('server.js',"flip: pl.flip || null, lockUntil: pl.lockUntil || null, entry: +pl.entry,",
"flip: pl.flip || null, lockUntil: pl.lockUntil || null, formedAt: pl.formedAt || null, entry: +pl.entry,")
rep('server.js',"lockUntil: fpl ? fpl.lockUntil || null : null,","lockUntil: fpl ? fpl.lockUntil || null : null, formedAt: f.formedAt || (fpl && fpl.d === f.d ? fpl.formedAt : null) || null,")
# edge payload (member + owner)
s=open(B+'server.js').read()
a="if (url.pathname === '/api/edge') return send(res, 200, req.who === 'member' ? Object.assign(EDGE.payload("
assert s.count(a)==1
i=s.index(a); j=s.index("   // v1.9.22 💠 PRIME X (members pass memberGate first)", i)
seg=s[i:j]; assert seg.endswith(");")
inner=seg[len("if (url.pathname === '/api/edge') return send(res, 200, "):-2]
s=s[:i]+"if (url.pathname === '/api/edge') return send(res, 200, relEdge("+inner+"));"+s[j:]
open(B+'server.js','w').write(s)
# forming alert: release time
rep('server.js',"fire.push({ forming: true, id: 'form-' + m.sym + '-' + now, sym: m.sym,",
"fire.push({ forming: true, rel: Number.isFinite(+pl.formedAt) && +pl.formedAt > 0 ? +pl.formedAt : now, id: 'form-' + m.sym + '-' + now, sym: m.sym,")
# 📒 forming signal alert
rep('server.js',"body: `Entry ${x(t.entry)} (market now)","body: `🕒 Released ${watHM(Date.now())} WAT\\nEntry ${x(t.entry)} (market now)")
# PRIME X II / Watch alerts: time stamp
rep('server.js',"sendOwner: x => { try { Push.sendOwner(x, owner.endpoints","sendOwner: x => { try { if (x && typeof x.body === 'string' && !/🕒/.test(x.body)) x.body += '\\n🕒 ' + watHM(Date.now()) + ' WAT'; Push.sendOwner(x, owner.endpoints",2)
# ntfy text for 🧩 forming
rep('lib/push.js',"\\nWait for the real signal — do not enter yet.`, tags: 'jigsaw'",
"${i.rel ? '\\n🕒 Released ' + new Date(i.rel).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) + ' WAT' : ''}\\nWait for the real signal — do not enter yet.`, tags: 'jigsaw'")
# plus-agent forming: carry formedAt
rep('lib/plus-agent.js',"out.push({ sym: m.sym, fam, d, side: nm(d), entry: rd(pl.entry),","out.push({ sym: m.sym, formedAt: Number.isFinite(+pl.formedAt) ? +pl.formedAt : null, fam, d, side: nm(d), entry: rd(pl.entry),")
# ── app ──
rep('public/app.js',"function planLockTime(p) {",
"""function relRow(t) { const s = t ? planFormedTime({ formedAt: t }) : ''; return s ? `<div class="rw"><span class="mut">🕒 Released</span><b>${s}</b></div>` : ''; }   /* v1.9.52e */
function planLockTime(p) {""")
rep('public/app.js','<div class="fbar"><i style="width:${Math.min(100, f.pct)}%"></i></div>','<div class="fbar"><i style="width:${Math.min(100, f.pct)}%"></i></div>${relRow(f.rel)}',2)
rep('public/app.js','<div class="fbar"><i style="width:${Math.min(100, x.pct != null ? x.pct : x.done)}%"></i></div>','<div class="fbar"><i style="width:${Math.min(100, x.pct != null ? x.pct : x.done)}%"></i></div>${relRow(x.rel)}')
rep('public/app.js',"""<div class="sm" style="margin:4px 0 2px">One plan · can become <b class="cy">${G.map(g => SNm[g.lane]).join('</b> or <b class="cy">')}</b></div>""",
"""<div class="sm" style="margin:4px 0 2px">One plan · can become <b class="cy">${G.map(g => SNm[g.lane]).join('</b> or <b class="cy">')}</b></div>${relRow(Math.min(...G.map(g => g.rel || Infinity)) || null)}""")
rep('public/app.js','<div class="fm-bar"><i style="width:${pct}%"></i></div>',
'<div class="fm-bar"><i style="width:${pct}%"></i></div>${f && f.plan && f.d && !m.open && !["closed", "off"].includes(stg) && planFormedTime(f.plan) ? `<div class="fm-l3">🕒 Released <b>${planFormedTime(f.plan)}</b></div>` : ""}')
# sw.js web push for 🧩 forming
s=open(B+'public/sw.js').read()
a="else if (s && s.forming) { title = `🧩 FORMING · ${s.dir} ${s.sym} · Quality ${s.pq}/100`; body = `NOT A SIGNAL · price now ${s.now}"
assert s.count(a)==1
s=s.replace(a,"else if (s && s.forming) { title = `🧩 FORMING · ${s.dir} ${s.sym} · Quality ${s.pq}/100`; body = `${s.rel ? '🕒 Released ' + new Date(s.rel).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) + ' WAT · ' : ''}NOT A SIGNAL · price now ${s.now}")
open(B+'public/sw.js','w').write(s)
print('patched OK')
rep('lib/edge-stack.js',"plus: (plusForming || []).slice(0, 8).map(f => ({ sym: f.sym, fam: f.fam,","plus: (plusForming || []).slice(0, 8).map(f => ({ sym: f.sym, formedAt: f.formedAt || null, fam: f.fam,")
rep('server.js',"const watHM = t => new Date(t)",
"""{ const fp0 = formingPayload; formingPayload = function () { const p = fp0.apply(this, arguments); try { for (const m of (p && p.markets) || []) { const f = m.f; if (f && f.d && !['closed', 'off'].includes(f.stage) && !m.mlock) m.rel = relAt('FM:' + m.sym + '|' + f.d, f.plan && f.plan.formedAt); } } catch (e) { } return p; }; }   /* v1.9.52e every Forming row gets its release time */
const watHM = t => new Date(t)""")
rep('public/app.js','${f && f.plan && f.d && !m.open && !["closed", "off"].includes(stg) && planFormedTime(f.plan) ? `<div class="fm-l3">🕒 Released <b>${planFormedTime(f.plan)}</b></div>` : ""}',
'${m.rel && f && f.d && !m.open && !["closed", "off"].includes(stg) ? `<div class="fm-l3">🕒 Released <b>${planFormedTime({ formedAt: m.rel })}</b></div>` : ""}')
