# Day exit-plan search on the real Anubis Day trades (paths from anubis_path_bt.js).
# P[j] = [fav, adv, close] in stop units after bar j+1 (spread inside). Conservative: adverse first inside a bar.
import json, itertools, sys
T = []
for f in sys.argv[1:]:
    for l in open(f):
        r = json.loads(l)
        for t in r['T']:
            t['s'] = r['s']; t['cls'] = r['cls']; T.append(t)
T.sort(key=lambda t: t['at'])
mid = T[len(T) // 2]['at'] if T else 0

def run(t, k, be, tx, hold, stop):
    """k: target ('r1' = Anubis TP1), be: BE trigger or None, tx: turn-exit, hold: max bars, stop: stop scale"""
    K = t['r1'] if k == 'r1' else k
    armed = False
    for j, (f, a, c) in enumerate(t['P']):
        n = j + 1
        if a >= stop: return -stop, 'L'
        if armed and a >= 0: return 0.0, 'B'
        if f >= K: return K, 'W'
        if be is not None and f >= be: armed = True
        if tx and not armed and t['turn'] == n: return c, 'X'
        if n >= hold: return c, 'T'
    c = t['P'][-1][2] if t['P'] else 0
    return c, 'T'

def score(plan, sub=None):
    R = []; w = l = 0
    for t in T:
        if sub is not None and (t['at'] < mid) != sub: continue
        p, kind = run(t, *plan); R.append(p)
        if p > 0: w += 1
        elif p < 0: l += 1
    tot = sum(R); eq = pk = dd = 0
    for p in R: eq += p; pk = max(pk, eq); dd = max(dd, pk - eq)
    n = len(R)
    return dict(n=n, tot=round(tot, 2), win=round(100 * w / max(n, 1), 1), lost=round(100 * l / max(n, 1), 1), dd=round(dd, 2))

KS = ['r1', 0.05, 0.1, 0.15, 0.2, 0.3, 0.5, 0.75, 1.0]
BES = [None, 0.03, 0.05, 0.1, 0.2, 0.3]
HOLD = [16, 32, 48, 96, 400]
STOP = [1.0, 0.75, 0.5]
res = []
for k, be, tx, hold, stop in itertools.product(KS, BES, [True, False], HOLD, STOP):
    if be is not None and k != 'r1' and be >= k: continue
    plan = (k, be, tx, hold, stop)
    a = score(plan, True); b = score(plan, False)
    res.append((plan, a, b))
print('trades', len(T), 'split at', mid)
base = ('r1', None, True, 400, 1.0)
print('LIVE NOW', base, score(base, True), score(base, False))
# must gain in BOTH halves; rank by the worse half
ok = [r for r in res if r[1]['tot'] > 0 and r[2]['tot'] > 0]
ok.sort(key=lambda r: -min(r[1]['tot'], r[2]['tot']))
print('plans that gain in both halves:', len(ok))
for r in ok[:25]: print(r[0], 'H1', r[1], 'H2', r[2])
print('--- best keeping the far stop (stop=1.0):')
for r in [r for r in ok if r[0][4] == 1.0][:12]: print(r[0], 'H1', r[1], 'H2', r[2])
print('--- best with win >= 90% in both halves:')
for r in [r for r in ok if r[1]['win'] >= 90 and r[2]['win'] >= 90][:12]: print(r[0], 'H1', r[1], 'H2', r[2])
