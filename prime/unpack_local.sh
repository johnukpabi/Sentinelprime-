#!/bin/bash
# Restore prime/app/src from a local bundle file: bash unpack_local.sh <bundle.js>
set -e; cd /home/user/prime; B="$1"; [ -f "$B" ] || { echo "no bundle $B"; exit 1; }; md5sum "$B"
rm -rf app/src; mkdir -p app/src
node -e "const zlib=require('zlib'),fs=require('fs'),path=require('path');const s=fs.readFileSync(process.argv[1],'utf8');const F=JSON.parse(zlib.gunzipSync(Buffer.from(s.match(/Buffer\.from\('([^']+)'/)[1],'base64')));for(const [k,b] of Object.entries(F)){const f=path.join('app/src',k);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,typeof b==='string'?b:Buffer.from(b.b64,'base64'));}console.log('unpacked',Object.keys(F).length)" "$B"
