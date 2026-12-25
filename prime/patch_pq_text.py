# v1.4.1: honest wording when Prime Quality is not scored yet (it needs a direction AND a fresh 15m FVG/iFVG zone, or a REVERSION stretch)
import sys
SRC = sys.argv[1] if len(sys.argv) > 1 else '/home/user/prime/app/src'
p = f'{SRC}/public/app.js'; s = open(p).read()
old = "${f && f.pq ? '' : ' · waiting for a directional setup'}"
new = "${f && f.pq ? '' : f && f.d ? ' · scored once a fresh 15m FVG / iFVG zone forms in the ' + (f.d === 1 ? 'BUY' : 'SELL') + ' direction' : ' · waiting for Weekly + Daily + 4H + 1H to agree on a direction'}"
assert s.count(old) == 1, s.count(old); s = s.replace(old, new); open(p, 'w').write(s); print('pq wording OK')
