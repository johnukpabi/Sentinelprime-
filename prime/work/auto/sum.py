import json
for st in ['scalp','day','swing']:
  R=[json.loads(l) for l in open(f'/tmp/ab/res_{st}.jsonl')]; R=[r for r in R if 'all' in r]
  days=max((r['to']-r['from'])/864e5 for r in R)
  def pr(lbl,rs,k='all'):
    w=sum(r[k]['w'] for r in rs); l=sum(r[k]['l'] for r in rs); x=sum(r[k]['xl']+r[k]['xw'] for r in rs); xr=sum(r[k]['xR'] for r in rs)
    n=w+l; print(f"  {lbl:8} TP1 {w:5}  stopped {l:3}  win {100*w/max(n,1):5.1f}%  exits {x:4} (avg {xr/max(x,1):+.2f} of stop)  per day {(n+x)/days:5.1f}")
  print(st.upper(), f"{len(R)} markets, {days:.0f} days")
  pr('ALL',R); pr('Eng A',R,'A'); pr('Eng B',R,'B')
  for c in ['fx','metal','energy','index','crypto']: pr(c,[r for r in R if r['cls']==c])
  bad=sorted(R,key=lambda r:r['all']['w']/max(1,r['all']['w']+r['all']['l']))[:5]
  print('  worst:',', '.join(f"{r['s']} {r['all']['w']}/{r['all']['w']+r['all']['l']}" for r in bad))
