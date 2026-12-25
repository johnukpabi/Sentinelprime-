# same walk-forward, but the machine predicts PROFIT (R) instead of win/loss, and only trades setups it expects to make money
import pandas as pd, numpy as np, sys, warnings; warnings.filterwarnings('ignore')
from sklearn.ensemble import HistGradientBoostingRegressor
for nm in sys.argv[1:]:
    d=pd.read_csv(f'ds_{nm}.csv').replace([np.inf,-np.inf],np.nan).fillna(0); d['m']=pd.to_datetime(d.t,unit='ms').dt.to_period('M')
    X=[c for c in d.columns if c not in('t','win','r','m')]; months=sorted(d.m.unique()); P=[]
    for i,m in enumerate(months):
        if i<4: continue
        tr=d[d.m<m]; te=d[d.m==m]
        if len(te)==0: continue
        mdl=HistGradientBoostingRegressor(max_depth=3,learning_rate=0.05,max_iter=150,min_samples_leaf=40,l2_regularization=1.0,loss='absolute_error' if 'abs' in sys.argv[0] else 'squared_error').fit(tr[X],tr.r)
        P.append(pd.DataFrame({'p':mdl.predict(te[X]),'win':te.win.values,'r':te.r.values,'m':str(m)}))
    g=pd.concat(P); line=f'{nm:14s} all n={len(g)} R={g.r.mean():+.3f} |'
    for th in (0,0.1,0.2,0.3):
        s=g[g.p>th]; line+=f' pred>{th}: n={len(s)} win={s.win.mean()*100 if len(s) else 0:.0f}% R={s.r.mean() if len(s) else 0:+.2f} tot={s.r.sum():+.0f} |'
    print(line)
    s=g[g.p>0]; print('   per month (pred>0):', ' '.join(f"{k[-2:]}:{v:+.0f}" for k,v in s.groupby('m').r.sum().items()))
