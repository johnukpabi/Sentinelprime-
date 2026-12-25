# Prime v1.9.9: remove the last hidden CRT parts (owner: "Remove" — after v1.9.8 note "Say remove all").
# Applies to the v198 source (prime/app/src after unpack_local.sh builds/v198.js). No Prime signal rule changes:
# E.routes() (the only place the CRT route lived) is not used for Prime signals; the Agent 8 panel was already hidden.
import os, re
SRC = '/home/user/prime/app/src'
def rd(p): return open(os.path.join(SRC, p), encoding='utf-8').read()
def wr(p, s): open(os.path.join(SRC, p), 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1):
    c = s.count(a); assert c == n, (a[:90], c); return s.replace(a, b)
def cut(s, a, b_incl):   # delete from a up to and including b_incl
    i = s.index(a); j = s.index(b_incl, i) + len(b_incl); return s[:i] + s[j:]

# ── engine.js: Agent 8 (CRT) checks, CRT route, CRT fields
e = rd('lib/engine.js')
e = rep(e, '4 signal routes (TREND · SMC · CRT · REVERSAL)', '3 signal routes (TREND · SMC · REVERSAL)')
e = cut(e, '// ── AGENT 8: ICT Candle Range Theory\nfunction crtChecks(P, j, d) {', '  out.count = Object.values(out.ch).filter(Boolean).length;\n  return out;\n}\n')
e = rep(e, "  for (const d of [1, -1]) { const cr = crtChecks(P, j, d); if (cr.count === 9) cands.push({ route: 'CRT', d, cr }); }\n", '')
e = rep(e, "  if (c.route === 'CRT') sl = c.cr.sl;\n  else if (c.route === 'REVERSAL')", "  if (c.route === 'REVERSAL')")
e = rep(e, " : c.route === 'CRT' ? [x.c + d * dist, x.c + d * 2 * dist, c.cr.opp] : S.ladder", " : S.ladder")
e = rep(e, "const hard = c.route === 'CRT' ? true : c.route === 'REVERSAL'", "const hard = c.route === 'REVERSAL'")
e = rep(e, "(q.q >= S.aPlus || c.route === 'CRT') ? 'B+' : 'B'", "q.q >= S.aPlus ? 'B+' : 'B'")
e = rep(e, "    crt: sig.parts.cr ? sig.parts.cr.count : null, a7:", "    a7:")
e = rep(e, "const ic = best(ictChecks), rv = best(revChecks), cr = best(crtChecks);", "const ic = best(ictChecks), rv = best(revChecks);")
e = rep(e, ", a8: { ...cr, range: cr.range ? { h: cr.range.h, l: cr.range.l, t: cr.range.t } : null },", ",")
e = re.sub(r'\bcrtChecks, ', '', e, count=1) if re.search(r'module\.exports = \{[^\n]*\bcrtChecks, ', e) else re.sub(r', crtChecks\b', '', e, count=1)
# any other parts.cr use?
assert 'crtChecks' not in e and "'CRT'" not in e and 'c.cr' not in e, 'CRT left in engine'
wr('lib/engine.js', e)

# ── server.js: Agent 8 history test, crtTest payload, old CRT desk payload, CRT pdf header, push flag
s = rd('server.js')
s = cut(s, '// Agent 8: CRT-only historical test on three spot FX pairs', "// v1.9.8 CRT removed (owner): the old Agent 8 CRT history test no longer runs\n")
s = rep(s, "console: log.slice(0, 150), crtTest, td:", "console: log.slice(0, 150), td:")
i = s.index("const CRT_SYMS = ["); j = s.index('\nfunction ', s.index('function crtPayload()') + 10); j2 = s.index('\nconst ', s.index('function crtPayload()') + 10)
k = min(j, j2) + 1
blk = s[i:k]; assert 'crtPayload' in blk and blk.count('function ') == 1, blk[-300:]
s = s[:i] + s[k:]
s = rep(s, "if (/\\.apk$/.test(f) || /[\\\\/]crt[\\\\/][^\\\\/]+\\.(pdf|xlsx)$/.test(f))", "if (/\\.apk$/.test(f))")
s = rep(s, ", '/crt/crt-cheat-sheet.pdf', '/crt/crt-practice-journal.xlsx']);", "]);")
s = rep(s, "]);   // v1.9.0 CRT kit files (public docs; the Android download manager has no login cookie)", "]);")
s = rep(s, "const info = { crt: true, go: 'plus',", "const info = { plus: true, go: 'plus',")
s = rep(s, "Push.sendCrt(info)", "Push.sendPlus(info)")
assert not re.search(r"crt", s, re.I), [s[m.start()-80:m.start()+40] for m in re.finditer(r"crt", s, re.I)][:5]
wr('server.js', s)

# ── push.js: CRT sender → Prime Plus sender
p = rd('lib/push.js')
p = rep(p, "  if (i.crt) return { t: i.title, b: i.body, tags: 'dart', p: i.p || 4 };   // v1.9.3 CRT agent", "  if (i.plus) return { t: i.title, b: i.body, tags: 'gem', p: i.p || 4 };   // v1.9.8 Prime Plus")
p = rep(p, "// v1.9.3 CRT alerts for everyone (owner switch)", "// v1.9.8 Prime Plus alerts for everyone (owner switch)")
p = rep(p, "async function sendCrt(info) {", "async function sendPlus(info) {")
p = rep(p, "msg = { id: 'crt-' + Date.now(),", "msg = { id: 'plus-' + Date.now(),")
p = rep(p, "console.log(`[push] ${info.go === 'plus' ? 'PLUS' : 'CRT'} ${info.title}", "console.log(`[push] PLUS ${info.title}")
p = rep(p, "module.exports = { setGate, sendCrt,", "module.exports = { setGate, sendPlus,")
assert not re.search(r'crt', p, re.I), 'CRT left in push'
wr('lib/push.js', p)

# ── sw.js
w = rd('public/sw.js')
w = rep(w, "sentinel-fxprime-v1-9-8-plus", "sentinel-fxprime-v1-9-9-nocrt")
w = rep(w, "else if (s && s.crt) { title = s.title || '📡 CRT'; body = s.body || ''; tag = s.id || 'crt'; url = '/?tab=' + (s.go || 'plus'); }   // v1.9.3 / v1.9.8 Prime Plus",
           "else if (s && (s.plus || s.crt)) { title = s.title || '💎 Prime Plus'; body = s.body || ''; tag = s.id || 'plus'; url = '/?tab=plus'; }   // v1.9.8 Prime Plus")
wr('public/sw.js', w)

# ── app.js
a = rd('public/app.js')
a = rep(a, "${s.crt != null ? ` · CRT ${s.crt}/9` : ''}", '')
a = rep(a, ", 7: '4·B · REVERSAL', 8: '4·C · CRT' };", ", 7: '4·B · REVERSAL' };")
a = cut(a, "  // A8\n  const a8 = sn.a8, c8 = a8.ch,", "</div>\n`;\n")
a = rep(a, '<div class="crt"><div class="hdr"><b style="font-size:13px">🧪 ADVANCED SHADOW REVIEW', '<div class="shbox"><div class="hdr"><b style="font-size:13px">🧪 ADVANCED SHADOW REVIEW')
a = rep(a, "if (q.get('tab') === 'plus' || q.get('tab') === 'crt')", "if (q.get('tab') === 'plus')")
a = rep(a, "(own bottom button, where CRT was — owner: \"Remove CRT\")", "(own bottom button)")
a = rep(a, "ICON.plus = '", "ICON.plus = '")
a = re.sub(r"   // v1\.9\.8 💎 Prime Plus button \(CRT removed\)", "   // v1.9.8 💎 Prime Plus button", a, count=1)
left = [a[m.start()-50:m.start()+30] for m in re.finditer(r'crt', a, re.I)]
assert not left, left
wr('public/app.js', a)

# ── index.html: Agent 8 slot + class rename
h = rd('public/index.html')
h = rep(h, '<div class="sub" id="ag8"></div>', '')
h = rep(h, 'ICT concepts · reversal gate · CRT</span>', 'ICT concepts · reversal gate</span>')
h = rep(h, '.crt{border:1.5px solid #a16207;', '.shbox{border:1.5px solid #a16207;')
left = [h[m.start()-50:m.start()+30] for m in re.finditer(r'crt', h, re.I)]
assert not left, left
wr('public/index.html', h)
print('v199 patched')
