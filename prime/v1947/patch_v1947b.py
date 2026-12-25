# v1.9.47b on top of patch_v1947.py: John never jumps a user into a LOCKED section on his own
S='/home/user/prime/app/src/server.js'; s=open(S,encoding='utf-8').read()
a="  if (b.voice && b.ng && r.code === 200 && r.body && r.body.a) {   // v1.7.2"
assert s.count(a)==1
s=s.replace(a,"""  if (who === 'member' && r && r.body && r.body.go) {   /* v1.9.47 users: John answers in the chat and never opens a section that is locked for them */
    const AI_TF = { flow: 'flow', signal: 'signal', stats: 'stats', forming: 'forming', reversal: 'reversal', analysis: 'analysis', screener: 'screener', news: 'news', myct: 'ctrader', edge: 'edge', plus: 'plus', gs: 'gapsniper' };
    const tb = String(typeof r.body.go === 'string' ? r.body.go : (r.body.go.tab || '')).toLowerCase();
    const lk = tb === 'owner' || (m.free ? !['forming', 'more'].includes(tb) : !!(AI_TF[tb] && !MB.has(m, AI_TF[tb])));
    if (lk) { delete r.body.go; if (r.body.a) r.body.a = String(r.body.a).replace(/\\b(I(?:'ve| have)? (?:just )?opened|I'm opening|Opening)\\b[^.!?\\n]*[.!?]\\s*/gi, '').trim(); }
  }
"""+a)
b2="Never show or talk about owner tools, access codes, other users or owner tests.\\n' + ctx;"
assert s.count(b2)==1,'b2'
s=s.replace(b2,"Never show or talk about owner tools, access codes, other users or owner tests. Never open a locked section and never say you opened one.\\n' + ctx;")
open(S,'w',encoding='utf-8').write(s); print('b ok')
