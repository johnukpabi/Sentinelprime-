#!/bin/bash
# Prime v1.4 = v1.3 (accurate tracker + cTrader) + BTC/ETH signals (Prime rules, copied to cTrader).
set -e
cd /home/user/prime
OUT="${1:-/home/user/Sentinel_FX_Prime_server.js}"
bash build_v13.sh /tmp/prime_v13_tmp.js >/dev/null
python3 patch_crypto.py
python3 patch_pq_text.py
python3 patch_datasaver.py
python3 patch_host.py
python3 patch_moved.py
python3 patch_apk11.py
python3 - <<'PY'
p='/home/user/prime/app/src/public/sw.js'; t=open(p).read(); o="const CACHE = 'sentinel-fxprime-v1-3-ctrader';"; assert t.count(o)==1; open(p,'w').write(t.replace(o,"const CACHE = 'sentinel-fxprime-v1-4-5-alwaysdata';")); print('sw v1-4-5')
PY
for f in app/src/server.js app/src/lib/push.js app/src/lib/ctrader.js app/src/lib/markets.js app/src/public/app.js; do node --check $f; done
node pack.js "$OUT" | tail -1; md5sum "$OUT"
