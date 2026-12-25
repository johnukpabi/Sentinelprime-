#!/bin/bash
# Rebuild Sentinel FX Prime v1.2 (accurate tracker) from the public live v1.1 bundle. Safe to re-run any time.
set -e
cd /home/user/prime
curl -s -o /tmp/prime_v11.js "https://gitlab.com/api/v4/projects/88712757/repository/files/server.js/raw?ref=cfce716f90e5e72931dd96b0825ad227a4691327"
echo "live bundle md5: $(md5sum /tmp/prime_v11.js | cut -c1-8) (v1.1 = 6175f63a)"
rm -rf app && mkdir -p app/src
node -e "
const s=require('fs').readFileSync('/tmp/prime_v11.js','utf8');const m=s.match(/Buffer\.from\('([^']+)', 'base64'\)/);
const F=JSON.parse(require('zlib').gunzipSync(Buffer.from(m[1],'base64')));const fs=require('fs'),p=require('path');
for(const [k,v] of Object.entries(F)){const f=p.join('app/src',k);fs.mkdirSync(p.dirname(f),{recursive:true});fs.writeFileSync(f,typeof v==='string'?v:Buffer.from(v.b64,'base64'))}"
python3 patch_bidask.py app/src
for f in app/src/server.js app/src/lib/feeds.js app/src/public/app.js; do node --check $f; done
node pack.js "${1:-/home/user/Sentinel_FX_Prime_server.js}" | tail -1
md5sum "${1:-/home/user/Sentinel_FX_Prime_server.js}"
