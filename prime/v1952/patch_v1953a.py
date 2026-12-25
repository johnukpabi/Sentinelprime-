import re
B='/home/user/prime/app/src/'
def rep(f,a,b,n=1):
    p=B+f; s=open(p).read(); c=s.count(a); assert c==n,(f,a[:60],c); s=s.replace(a,b); open(p,'w').write(s)
A='public/app.js'
assert 'v1.9.53a' not in open(B+A).read()
rep(A,"        else if (r < 0) { title = 'Stop loss' + mv;","        else if (r != null && r <= 0 && /^TP/.test(String(x.why || ''))) { title = '⚠️ TP1 reached' + mv; sub = 'TP1 was hit, but the costs (spread) were bigger than the small win'; cls = 'a'; }   /* v1.9.53a */\n        else if (r < 0) { title = 'Stop loss' + mv;")
rep(A,"    else if (r < 0) { i = '❌'; st = 'Stop loss'; c = 'r'; }","    else if (r != null && r <= 0 && /^TP/.test(String(x.why || ''))) { i = '⚠️'; st = 'TP1 reached · costs bigger than the win'; c = 'a'; }   /* v1.9.53a */\n    else if (r < 0) { i = '❌'; st = 'Stop loss'; c = 'r'; }")
print('53a ok')
