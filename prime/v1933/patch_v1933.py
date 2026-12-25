# Prime v1.9.33 (Nov 14) · owner: "Yes" (prepare the free store package: Palm Store + Uptodown)
#  1 /privacy page (stores need a privacy policy link), open without login
#  2 the STORE version of the Android app (UA "SentinelFXApp/1.8.3 store") hides John's phone-control setup (it has no Accessibility service)
# Chain: bash unpack_local.sh builds/v1932.js && python3 v1933/patch_v1933.py
import shutil
R = '/home/user/prime/app/src/'
def rep(f, a, b, n=1):
    p = R + f; s = open(p, encoding='utf8').read(); c = s.count(a)
    assert c == n, f'{f}: expected {n} got {c}: {a[:90]}'
    open(p, 'w', encoding='utf8').write(s.replace(a, b))
shutil.copy('/home/user/prime/v1933/privacy.html', R + 'public/privacy.html')
rep('server.js', "const LOCK_OPEN = new Set(['/ctrader/callback', ", "const LOCK_OPEN = new Set(['/privacy', '/privacy/', '/privacy.html', '/ctrader/callback', ")
rep('server.js', "/^\\/(download|get|install)\\/?$/i.test(url.pathname) ? '/download.html' :", "/^\\/(download|get|install)\\/?$/i.test(url.pathname) ? '/download.html' : /^\\/privacy\\/?$/i.test(url.pathname) ? '/privacy.html' :")
rep('server.js', "const PRIME_BUILD = '1.9.32';", "const PRIME_BUILD = '1.9.33';")
rep('public/app.js', "const MINE = '1.9.32';", "const MINE = '1.9.33';")
rep('public/app.js', "accOpen === 'function')) return '';", "accOpen === 'function') || /SentinelFXApp\\/[\\d.]+ store/.test(navigator.userAgent)) return '';   /* v1.9.33 store app: no phone control */")
rep('public/sw.js', "const CACHE = 'sentinel-fxprime-v1-9-32-self-update';", "const CACHE = 'sentinel-fxprime-v1-9-33-store';")
print('v1.9.33 patched')
