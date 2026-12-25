# Day UPGRADE search — same Day signal (Day stays), but a SNIPER refill: wait for a pullback of pb ATR against the
# trade, enter there with a close stop s ATR beyond, target T ATR. Paths in /tmp/ab/path[AB].jsonl are in stop units;
# sd = stop distance in ATR(15m) so ATR units = value * sd. Conservative: stop counted first on any bar touching both;
# the fill bar can only stop out. Reports net R per half-year (split ts 1780585200000), win %, max drawdown in R.
import json, itertools, sys
SPLIT = 1780585200000
T = []
for fn in ('/tmp/ab/pathA.jsonl', '/tmp/ab/pathB.jsonl'):
    for ln in open(fn):
        r = json.loads(ln)
        for t in r.get('T', []):
            t['s'] = r['s']; t['cls'] = r['cls']; T.append(t)
print('trades', len(T), file=sys.stderr)

def sim(t, pb, s, tg, W, H):
    sd = t['sd']; P = t['P']; filled = -1
    for j, (f, a, c) in enumerate(P):
        fa, aa, ca = f * sd, a * sd, c * sd
        if filled < 0:
            if j >= W: return None
            if fa >= tg - pb and aa < pb: return None   # ran away to target without filling: no trade
            if aa >= pb:
                filled = j
                if aa >= pb + s: return -1.0
            continue
        if aa >= pb + s: return -1.0
        if fa >= tg - pb: return tg / s
        if j - filled >= H: return (ca + pb) / s
    if filled < 0: return None
    return (P[-1][2] * sd + pb) / s if P else None

def run(pb, s, tg, W, H, flt=None):
    out = {0: [], 1: []}
    busy = {}
    for t in T:
        if flt and not flt(t): continue
        r = sim(t, pb, s, tg, W, H)
        if r is None: continue
        out[1 if t['at'] >= SPLIT else 0].append((t['at'], r))
    res = []
    for h in (0, 1):
        L = sorted(out[h]); n = len(L); w = sum(1 for _, r in L if r > 0)
        eq = pk = dd = 0
        for _, r in L:
            eq += r; pk = max(pk, eq); dd = max(dd, pk - eq)
        res.append((n, round(100 * w / n, 1) if n else 0, round(sum(r for _, r in L), 1), round(dd, 1)))
    return res

rows = []
for pb, s, tg, W, H in itertools.product([0, 0.5, 1, 1.5, 2, 3, 4, 6], [0.5, 1, 1.5, 2, 3], [0.25, 0.5, 1, 1.5, 2, 3, 4], [8, 16, 32], [32, 96, 400]):
    a, b = run(pb, s, tg, W, H)
    rows.append((min(a[2], b[2]), (pb, s, tg, W, H), a, b))
rows.sort(key=lambda x: -x[0])
print('pb s tg W H | H1 n win net dd | H2 n win net dd')
for m, k, a, b in rows[:25]: print(k, a, b)
print('--- best with win >= 70% both halves')
for m, k, a, b in [r for r in rows if r[2][1] >= 70 and r[3][1] >= 70][:15]: print(k, r if False else '', a, b)
