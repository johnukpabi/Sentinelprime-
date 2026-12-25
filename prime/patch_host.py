# v1.4.3 HOST-PORTABLE: Prime can run on any host, not only Render (Render free bandwidth ran out Nov 10).
#  - listen on $IP when the host gives one (alwaysdata uses "::"), else 0.0.0.0 as before
#  - PUBLIC_URL works everywhere RENDER_EXTERNAL_URL was used (self keep-alive ping, push/ntfy links, cTrader callback)
# No signal / rule / setting changes.
import sys
SRC = sys.argv[1] if len(sys.argv) > 1 else '/home/user/prime/app/src'
def rep(path, old, new):
    s = open(path).read(); assert s.count(old) == 1, (path, old[:60], s.count(old)); open(path, 'w').write(s.replace(old, new))
rep(f'{SRC}/server.js', "server.listen(PORT, '0.0.0.0', () => { console.log(`SENTINEL FX PRIME desk on http://0.0.0.0:${PORT}`); boot(); });",
    "server.listen(PORT, process.env.IP || '0.0.0.0', () => { console.log(`SENTINEL FX PRIME desk on http://${process.env.IP || '0.0.0.0'}:${PORT}`); boot(); });")
rep(f'{SRC}/server.js', "if (process.env.RENDER_EXTERNAL_URL) setInterval(() => fetch(process.env.RENDER_EXTERNAL_URL + '/api/health').catch(() => {}), 10 * 60e3);",
    "const SELF_URL = (process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_URL || '').replace(/\\/+$/, '');\nif (SELF_URL) setInterval(() => fetch(SELF_URL + '/api/health').catch(() => {}), 10 * 60e3);")
rep(f'{SRC}/lib/push.js', "let ORIGIN = process.env.RENDER_EXTERNAL_URL || '';", "let ORIGIN = (process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_URL || '').replace(/\\/+$/, '');")
rep(f'{SRC}/lib/ctrader.js', "((process.env.RENDER_EXTERNAL_URL || 'https://sentinel-fx-prime.onrender.com')", "((process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_URL || 'https://sentinel-fx-prime.onrender.com')")
print('host portable OK')
