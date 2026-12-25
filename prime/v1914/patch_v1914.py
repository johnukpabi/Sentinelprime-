# Prime v1.9.14: Gap Sniper warm-up screen (owner: "It not showing" — it was still loading and said "Nothing here right now") + 3× faster start.
# Applies to the v1913 source.
import os, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = '/home/user/prime/app/src'
shutil.copy(os.path.join(HERE, 'live.js'), os.path.join(SRC, 'lib/gapsniper/live.js'))
shutil.copy(os.path.join(HERE, 'gs_app.js'), os.path.join(SRC, 'public/gs/app.js'))
p = os.path.join(SRC, 'public/gs/index.html'); h = open(p, encoding='utf-8').read(); assert h.count('app.js?v=1912') == 1; open(p, 'w', encoding='utf-8').write(h.replace('app.js?v=1912', 'app.js?v=1914'))
p = os.path.join(SRC, 'public/sw.js'); w = open(p, encoding='utf-8').read(); a = "const CACHE = 'sentinel-fxprime-v1-9-13-gstop';"; assert w.count(a) == 1; open(p, 'w', encoding='utf-8').write(w.replace(a, "const CACHE = 'sentinel-fxprime-v1-9-14-gswarm';"))
print('v1914 patched')
