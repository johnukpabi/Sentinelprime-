import json, sys, datetime, collections
exec(open('day_opt.py').read().split("KS = [")[0].replace("for f in sys.argv[1:]:", "for f in ['/tmp/ab/pathA.jsonl','/tmp/ab/pathB.jsonl']:"))
def grp(name, keyf, plan):
    G = collections.defaultdict(lambda: [[], []])
    for t in T:
        p, _ = run(t, *plan); G[keyf(t)][0 if t['at'] < mid else 1].append(p)
    print('==', name, plan)
    for k in sorted(G, key=lambda x: str(x)):
        a, b = G[k]
        print(f"  {str(k):14} H1 n{len(a):4} {sum(a):+7.1f} ({sum(a)/max(len(a),1):+.3f}/t)   H2 n{len(b):4} {sum(b):+7.1f} ({sum(b)/max(len(b),1):+.3f}/t)")
for plan in [(1.0, None, False, 96, 1.0), (0.3, None, False, 96, 1.0)]:
    grp('stop size in ATR', lambda t: min(8, int(t['sd'])), plan)
    grp('class', lambda t: t['cls'], plan)
    grp('hour UTC', lambda t: datetime.datetime.utcfromtimestamp(t['at']/1000).hour // 2 * 2, plan)
    grp('TP1/stop', lambda t: round(min(t['r1'], 0.1), 2), plan)
    grp('side', lambda t: t['d'], plan)
