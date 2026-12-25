# v1.9.52x — owner Nov 16 22:19: "Remove it from here it is a Friday signals" → owner chose "Delete it anyway" after being told the Plus record
#   would then look better than reality. Removes 💎 Plus AUDJPY BUY (opened Fri 13 Nov 21:00 WAT, stop loss Mon 16 Nov 19:35, −1.02R) from the
#   Plus list (plus-sig.json) on boot → gone from the Plus tab, PRIME X closed list and every Plus record. Apply on v1952w.
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a[:90],s.count(a)); return s.replace(a,b)
p='app/src/lib/plus-agent.js'; s=open(p,encoding='utf-8').read(); assert 'v1.9.52x' not in s
A="  try { const d = load('plus-sig.json', null); if (d && Array.isArray(d.list)) ST.list = d.list; } catch {}"
s=rep(s,A,A+"""
  /* v1.9.52x owner deleted: AUDJPY Friday 13 Nov 21:00 WAT signal (owner's choice, told the record changes) */
  { const DEL = new Set(['plAUDJPYmwfei680']), n0 = ST.list.length; ST.list = ST.list.filter(x => !DEL.has(x.id)); if (ST.list.length !== n0) { try { save('plus-sig.json', { v: 1, list: ST.list }); } catch (e) { } try { log && log('💎 Plus: owner-deleted AUDJPY Friday signal removed'); } catch (e) { } } }""")
open(p,'w',encoding='utf-8').write(s); print('x ok')
