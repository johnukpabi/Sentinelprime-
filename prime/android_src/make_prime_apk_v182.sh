#!/usr/bin/env bash
# v1.8.2 (versionCode 12): quiet Hey John (on-device recogniser). Chain: … v18 → v181 → v182.
# Sentinel FX Prime Android app, built from the Metals Android source (GitLab 88674840 android/) + Prime icons/names.
# v1.1 (versionCode 2): server https://gbfxprime.alwaysdata.net, and a server error page (5xx) now shows the
# "Can't reach the desk" screen with the ⚙ Server address button, so the address can be changed in the app.
# Usage: bash make_prime_apk.sh [server-url]   (needs ~/.cache/android build-tools 34 + android-34; keystore SentinelFXPrime-release.jks)
set -euo pipefail
SERVER="${1:-https://gbfxprime.alwaysdata.net}"; HOSTONLY="${SERVER#https://}"
cd "$(dirname "$0")"
rm -rf proj && cp -r android proj && cd proj
# Prime icons (taken from the original Prime APK v1.0)
rm -rf /tmp/prime_apk_v10 && mkdir -p /tmp/prime_apk_v10 && (cd /tmp/prime_apk_v10 && unzip -q /home/user/SentinelFXPrime-v1.0.apk 2>/dev/null || unzip -q /home/user/SentinelFXPrime.apk)
for d in hdpi mdpi xhdpi xxhdpi xxxhdpi; do cp /tmp/prime_apk_v10/res/mipmap-$d-v4/ic_launcher.png res/mipmap-$d/ic_launcher.png; cp /tmp/prime_apk_v10/res/drawable-$d-v4/ic_stat.png res/drawable-$d/ic_stat.png; done
python3 - "$SERVER" "$HOSTONLY" <<'PY'
import sys, glob
server, host = sys.argv[1], sys.argv[2]
def rep(p, pairs, need=None):
    s = open(p, encoding='utf-8').read()
    for a, b in pairs: s = s.replace(a, b)
    open(p, 'w', encoding='utf-8').write(s)
for p in glob.glob('src/com/gbfx/sentinel/*.java') + ['assets/offline.html', 'res/values/strings.xml']:
    rep(p, [('https://sentinel-metals.onrender.com', server), ('sentinel-metals.onrender.com', host), ('SentinelMetals-Android', 'SentinelFX-Android'), ('Sentinel Metals', 'Sentinel FX Prime')])
m = open('AndroidManifest.xml').read()
assert 'android:versionCode="2"' in m and 'android:versionName="1.1"' in m
open('AndroidManifest.xml', 'w').write(m)   # Prime v1.0 was versionCode 1 -> this is versionCode 2 / 1.1
b = open('build.sh').read()
b = b.replace('--rename-manifest-package com.gbfx.metals', '--rename-manifest-package com.gbfx.sentinelprime')
b = b.replace('/home/user/SentinelMetals-release.jks', '/home/user/SentinelFXPrime-release.jks').replace('/home/user/SentinelMetals.apk', '/home/user/SentinelFXPrime.apk')
open('build.sh', 'w').write(b)
# a 5xx page from the host (e.g. "service suspended") -> show the offline screen with the Server address button
p = 'src/com/gbfx/sentinel/MainActivity.java'; s = open(p, encoding='utf-8').read()
old = '            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {'
assert s.count(old) == 1
s = s.replace(old, '''            @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, android.webkit.WebResourceResponse resp) {
                if (r.isForMainFrame() && resp != null && resp.getStatusCode() >= 500) v.loadUrl("file:///android_asset/offline.html");
            }
''' + old)
open(p, 'w', encoding='utf-8').write(s)
left = [f for f in glob.glob('**/*', recursive=True) if f.endswith(('.java', '.xml', '.html', '.sh')) and ('etals' in open(f, encoding='utf-8', errors='ignore').read().replace('build.sh', ''))]
print('files still mentioning metals:', left)
PY
python3 ../v13_patch.py && python3 ../v14_patch.py && python3 ../v15_patch.py && python3 ../v16_patch.py && python3 -W error ../v17_patch.py && python3 -W error ../v171_patch.py && python3 -W error ../v18_patch.py && python3 -W error ../v181_patch.py && python3 -W error ../v182_patch.py
KS_PASS=gbfx-prime-2026 OUT=/home/user/prime/android_src/SentinelFXPrime-v1.8.2.apk bash build.sh | tail -3
