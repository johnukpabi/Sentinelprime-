#!/bin/bash
# Sentinel FX Prime v1.3 = v1.2 accurate tracker + cTrader auto-execution (PipFarm-safe). Rebuilds everything from the public live bundle.
set -e
cd /home/user/prime
OUT="${1:-/home/user/Sentinel_FX_Prime_server.js}"
bash build_v12.sh /tmp/prime_v12_tmp.js >/dev/null
cp lib/ctrader.js app/src/lib/ctrader.js
python3 patch_ctrader.py
python3 patch_ctrader_front.py
python3 patch_ctrader_pf.py
python3 - <<'PY'
p='/home/user/prime/app/src/public/sw.js'; t=open(p).read(); o="const CACHE = 'sentinel-fxprime-v1-2-accurate';"; assert t.count(o)==1; open(p,'w').write(t.replace(o,"const CACHE = 'sentinel-fxprime-v1-3-ctrader';")); print('sw v1-3')
PY
for f in app/src/server.js app/src/lib/ctrader.js app/src/public/app.js; do node --check $f; done
node pack.js "$OUT" | tail -1; md5sum "$OUT"
