# ENGINE C · OBSIDIAN 98 inside ANUBIS — every finished live Obsidian 98 set-up (o98-hist, 29 Nov → today) through the rules Anubis absorbs with:
# no 15m · not against the daily trend (price vs daily EMA 50 of closed OANDA daily candles at the alert; unknown = passes, as live) ·
# ANUBIS scoring: WIN = T1 reached before the stop (after T1 he never counts a loss), LOSS = stop before T1.
import json, os, collections
H = json.load(open('/tmp/fz/o98-hist.json')); V = list(H.values()) if isinstance(H, dict) else H
def ema(v, n):
    if len(v) < n: return None
    e = sum(v[:n]) / n; k = 2 / (n + 1)
    for x in v[n:]: e = x * k + e * (1 - k)
    return e
DC = {}
def daily(s):
    if s not in DC:
        p = f'/tmp/fz/{s}_D.json'; DC[s] = json.load(open(p)) if os.path.exists(p) and os.path.getsize(p) > 10 else None
    return DC[s]
rows = []
for x in V:
    if x.get('res') not in ('TP', 'T1', 'SL') or not x.get('al'): continue
    d = daily(x['sym']); tr = None
    if d:
        c = [b['c'] for b in d if b['t'] + 864e5 <= x['al'] and b.get('done', True)]
        e = ema(c, 50)
        if e: tr = (x['E'] - e) * x['side'] > 0
    win = bool(x.get('t1')) or x['res'] in ('TP', 'T1')
    R1 = abs(x['P1'] - x['E']) / abs(x['E'] - x['SL']) if x.get('P1') and x['E'] != x['SL'] else 0
    rows.append(dict(desk=x['desk'], tf=str(x['tf']).lower(), sym=x['sym'], grade=x.get('grade'), tr=tr, win=win, R1=R1, side=x['side'], al=x['al'], sweptT=x.get('sweptT')))
def rep(nm, L):
    w = sum(r['win'] for r in L); l = len(L) - w
    net = sum(r['R1'] for r in L if r['win']) - l
    print(f"{nm:52s} {w:4d} won / {l:3d} lost  {100*w/max(1,len(L)):6.1f}%   avg TP1 {sum(r['R1'] for r in L if r['win'])/max(1,w):.2f}R  net {net:+.1f}R")
A = rows
rep('every finished set-up (as Obsidian 98 shows them)', A)
live = [r for r in A if r['tf'] != '15m' and r['tr'] is not False]
rep('ANUBIS RULES: no 15m + not against the daily trend', live)
rep('   … trend known only', [r for r in live if r['tr'] is True])
rep('   … grade B / A+ only', [r for r in live if r['grade'] != 'C'])
for k in sorted(set((r['desk'], r['tf']) for r in live)): rep('   lane ' + '/'.join(k), [r for r in live if (r['desk'], r['tf']) == k])
# one trade per market at a time (as Anubis absorbs: the same market + side within 4 h counts once)
seen = {}; dedup = []
for r in sorted(live, key=lambda r: r['al']):
    k = (r['sym'], r['side'])
    if k in seen and r['al'] - seen[k] < 4 * 36e5: continue
    seen[k] = r['al']; dedup.append(r)
rep('ANUBIS RULES, one per market+side per 4 h', dedup)
print('losses:', ' | '.join(f"{r['sym']} {r['desk']} {r['tf']} {r['grade']} {'BUY' if r['side']>0 else 'SELL'} trend={r['tr']}" for r in live if not r['win']))
print('against-trend removed:', sum(1 for r in A if r['tf'] != '15m' and r['tr'] is False), ' 15m removed:', sum(1 for r in A if r['tf'] == '15m'), ' unknown trend kept:', sum(1 for r in live if r['tr'] is None))
print()
L2 = [r for r in live]
resmap = {}
for x in V:
    if x.get('res') in ('TP','T1','SL') and x.get('al'): resmap[(x['sym'],x['al'],x['side'],x['desk'])] = x['res']
tp = sum(1 for r in L2 if resmap.get((r['sym'],r['al'],r['side'],r['desk'])) == 'TP')
print(f'ANUBIS RULES — reached Obsidian TP2 (full target): {tp} of {len(L2)} ({100*tp/len(L2):.1f}%)')
