# v1.9.69 💧 LIQUIDITY — UI wiring (after patch_v1969_server.py)
R='/home/user/prime/app/src/'
def rep(p,a,b,n=1):
    s=open(R+p).read(); c=s.count(a); assert c==n,(p,a[:60],c); s=s.replace(a,b); open(R+p,'w').write(s)
rep('public/app.js',"&& (k !== 'nine' || m.feats.includes('nine'))) }","&& (k !== 'nine' || m.feats.includes('nine')) && (k !== 'liq' || m.feats.includes('liq'))) }")
rep('public/app.js',"tab === 'super' || tab === 'nine' ? '' : (NAVMAP[tab] || 'home')","tab === 'super' || tab === 'nine' || tab === 'liq' ? '' : (NAVMAP[tab] || 'home')")
rep('public/app.js',"['nine', '🛡 ALL-IN-ONE · Nine Agents'],","['nine', '🛡 ALL-IN-ONE · Nine Agents'], ['liq', '💧 LIQUIDITY · One a day'],")
rep('public/sw.js',"      else if (s && s.nine) {","      else if (s && s.liq) { title = s.title || '💧 LIQUIDITY'; body = s.body || ''; tag = s.id || 'liq'; url = '/?tab=liq'; }   // v1.9.69\n      else if (s && s.nine) {")
s=open(R+'public/app.js').read(); s=s.rstrip('\n')+'\n'+open('/home/user/prime/v1952/liq_ui.js').read(); open(R+'public/app.js','w').write(s)
print('ui patched')
rep('server.js',"const PRIME_BUILD = '1.9.49';","const PRIME_BUILD = '1.9.69';")
print('build bumped')
