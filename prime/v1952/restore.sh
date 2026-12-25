#!/bin/bash
# restore v1956 base into app/src (after a workspace reset)
cd /home/user/prime
for i in $(seq 1 10); do curl -fsSL -m 40 -o v1952/v1956.js "https://gitlab.com/gregballerz/sentinel-fx-prime/-/raw/ba7abc14/server.js"; [ "$(md5sum v1952/v1956.js | cut -c1-8)" = 0222934f ] && break; sleep 3; done
md5sum v1952/v1956.js | cut -c1-8
rm -rf app/src; bash unpack_local.sh v1952/v1956.js >/dev/null; ls app/src/lib | wc -l
