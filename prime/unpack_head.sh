#!/bin/bash
# Restore prime/app/src from the GitLab head bundle (files in this workspace vanish often).
set -e; cd /home/user/prime; mkdir -p work
curl -fsSL -o work/head.js "https://gitlab.com/api/v4/projects/88712757/repository/files/server.js/raw?ref=main"; md5sum work/head.js
rm -rf app/src; mkdir -p app/src
node -e "const zlib=require('zlib'),fs=require('fs'),path=require('path');const s=fs.readFileSync('work/head.js','utf8');const F=JSON.parse(zlib.gunzipSync(Buffer.from(s.match(/Buffer\.from\('([^']+)'/)[1],'base64')));for(const [k,b] of Object.entries(F)){const f=path.join('app/src',k);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,typeof b==='string'?b:Buffer.from(b.b64,'base64'));}console.log('unpacked',Object.keys(F).length)"
