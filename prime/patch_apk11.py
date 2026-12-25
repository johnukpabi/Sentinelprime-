# v1.4.5: embed Prime Android app v1.1 (server https://gbfxprime.alwaysdata.net, versionCode 2, same signing key) + download page text.
import sys, shutil
SRC = sys.argv[1] if len(sys.argv) > 1 else '/home/user/prime/app/src'
shutil.copyfile('/home/user/prime/android_src/SentinelFXPrime-v1.1.apk', f'{SRC}/public/SentinelFXPrime.apk')
p = f'{SRC}/public/download.html'; s = open(p).read()
old = '28 forex pairs + Gold &amp; Silver · Android app v1.0'; assert s.count(old) == 1
s = s.replace(old, '28 forex pairs + Gold &amp; Silver + BTC/ETH · Android app v1.1'); open(p, 'w').write(s); print('apk v1.1 embedded')
