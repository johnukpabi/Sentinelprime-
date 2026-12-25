import json,re,sys
S='/home/user/prime/app/src/'
def rd(f): return open(S+f,encoding='utf-8').read()
def wr(f,t): open(S+f,'w',encoding='utf-8').write(t)
def rep(t,a,b,n=1):
    c=t.count(a); assert c==n,(a[:70],c); return t.replace(a,b)
# ---- server.js
s=rd('server.js')
s=rep(s,"PRIME_BUILD = '1.9.46'","PRIME_BUILD = '1.9.47'")
vp=open('/home/user/prime/v1947/verify.html',encoding='utf-8').read()
s=rep(s,"async function memberGate(req, res, url) {","/* v1.9.47 ✉️ after Sign up the phone gets ONLY this email-code page — the app and charts never load until the email is confirmed */\nconst VERIFY_PAGE = "+json.dumps(vp)+";\nasync function memberGate(req, res, url) {")
s=rep(s,"  const isApi = p.startsWith('/api/') || p.startsWith('/gs/');   /* pages, scripts and icons always load */",
"  if (m.free && m.needVer && req.method === 'GET' && (p === '/' || p === '/index.html')) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(VERIFY_PAGE); return true; }   /* v1.9.47 */\n  const isApi = p.startsWith('/api/') || p.startsWith('/gs/');   /* pages, scripts and icons always load */")
s=rep(s,"  if (who === 'member' && !MB.has(m, 'ai')) return send(res, 403, { error: '🔒 John is locked by the owner', locked: 'ai' });",
"  if (who === 'member' && m.free && m.needVer) return send(res, 403, { error: '✉️ Confirm your email first, then John can help you', locked: 'verify' });   /* v1.9.47 John helps every logged-in user */")
s=rep(s,"  let ctx = ''; try { ctx = aiCtx(who, m, b.q); } catch (e) { ctx = '(live data unavailable)'; }",
"  let ctx = ''; try { ctx = aiCtx(who, m, b.q); } catch (e) { ctx = '(live data unavailable)'; }\n  if (who === 'member') ctx = 'JOHN RULES FOR THIS USER (not the owner): you are their helper. Answer their questions and explain how Prime works. Talk only about the sections open for them (listed below). ' + (m.free ? 'This is a FREE account with no access code: only the 📒 Forming preview is open. ' : '') + 'If they ask for anything inside a 🔒 locked section (its signals, levels, entries, results, agents or tools), do not look into it, guess it or reveal it — say kindly that the section is locked and Greg (the owner) can open it with an access code. Never show or talk about owner tools, access codes, other users or owner tests.\\n' + ctx;")
wr('server.js',s)
# ---- app.js
a=rd('public/app.js')
a=rep(a,"    if (own || (mem && (ME.feats || []).includes('ai'))) T.push(['_john', 'Ask John AI']);","    if (own || (ME && !ME.needVer)) T.push(['_john', 'Ask John AI']);   /* v1.9.47 John for every logged-in user */")
a=rep(a,"  const allowed = () => me && !(me.owner === false && !(me.feats || []).includes('ai'));","  const allowed = () => !!me && !me.error && !me.needVer;   /* v1.9.47 John helps every logged-in user */")
a=re.sub(r"const MINE = '1\.9\.46'","const MINE = '1.9.47'",a)
wr('public/app.js',a)
w=rd('public/sw.js'); w=rep(w,"sentinel-fxprime-v1-9-46-style","sentinel-fxprime-v1-9-47-john"); wr('public/sw.js',w)
print('patched ok')
