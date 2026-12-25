# Prime v1.9.15 — Gap Sniper: zoomable chart (pinch/drag/＋−/bigger/double-tap) + 📖 full guide. Apply on unpacked v1914.
import shutil, os
B='/home/user/prime/app/src'; H=os.path.dirname(os.path.abspath(__file__))
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a[:70],s.count(a)); return s.replace(a,b)
shutil.copy(H+'/gs_app.js', B+'/public/gs/app.js')
shutil.copy(H+'/gs_index.html', B+'/public/gs/index.html')
shutil.copy(H+'/guide.html', B+'/public/gs/guide.html')
shutil.copy(H+'/analyse.js', B+'/lib/gapsniper/analyse.js')
s=open(B+'/server.js').read()
s=rep(s,"if (p.startsWith('/gs/api/') && !MB.has(m, 'gapsniper'))","if ((p.startsWith('/gs/api/') || p === '/gs/guide.html') && !MB.has(m, 'gapsniper'))")
open(B+'/server.js','w').write(s)
w=open(B+'/public/sw.js').read()
w=rep(w,"sentinel-fxprime-v1-9-14-gswarm","sentinel-fxprime-v1-9-15-gszoom")
open(B+'/public/sw.js','w').write(w)
print('v1.9.15 patched')
