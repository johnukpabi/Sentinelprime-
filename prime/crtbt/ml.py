# "Thinking machine" test: gradient-boosted model learns which CRT setups win. Walk-forward: train only on the past, predict the next month.
import pandas as pd, numpy as np, sys, warnings; warnings.filterwarnings('ignore')
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
out=[]
for nm in sys.argv[1:]:
    d=pd.read_csv(f'ds_{nm}.csv').replace([np.inf,-np.inf],np.nan).fillna(0); d['m']=pd.to_datetime(d.t,unit='ms').dt.to_period('M')
    X=[c for c in d.columns if c not in('t','win','r','m')]
    months=sorted(d.m.unique()); preds=[]
    for i,m in enumerate(months):
        if i<4: continue
        tr=d[d.m<m]; te=d[d.m==m]
        if len(te)==0: continue
        for mdl_name,mdl in (('gbm',HistGradientBoostingClassifier(max_depth=3,learning_rate=0.05,max_iter=150,min_samples_leaf=30,l2_regularization=1.0)),('logit',make_pipeline(StandardScaler(),LogisticRegression(C=0.3,max_iter=500)))):
            mdl.fit(tr[X],tr.win); p=mdl.predict_proba(te[X])[:,1]
            preds.append(pd.DataFrame({'mdl':mdl_name,'p':p,'win':te.win.values,'r':te.r.values,'t':te.t.values}))
    P=pd.concat(preds)
    for mdl_name,g in P.groupby('mdl'):
        line=f'{nm:14s} {mdl_name:5s} all n={len(g)//1} win={g.win.mean()*100:.1f}% avgR={g.r.mean():+.3f} |'
        for q in (0.5,0.8,0.9,0.95,0.98):
            th=g.p.quantile(q); s=g[g.p>=th]
            line+=f' top{int(round((1-q)*100))}%: n={len(s)} win={s.win.mean()*100:.0f}% R={s.r.mean():+.2f} tot={s.r.sum():+.0f} |'
        print(line)
