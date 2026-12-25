# Prime v1.4: BTCUSD + ETHUSD with Prime's own rules (owner choice Nov 10: BTC+ETH, Prime rules, copy to cTrader).
# OKX public feed (Prime forex/metals stay OANDA). REVERSION stays cross-pairs-only, so crypto gets the TREND family only.
import sys
SRC = sys.argv[1] if len(sys.argv) > 1 else '/home/user/prime/app/src'
def patch(path, pairs):
    p = f'{SRC}/{path}'; s = open(p).read()
    for old, new in pairs:
        assert s.count(old) == 1, (path, old[:80], s.count(old)); s = s.replace(old, new)
    open(p, 'w').write(s)
patch('lib/markets.js', [
 ("const ONLY = new Set([...FX, 'XAUUSD', 'XAGUSD']);",
  "const ONLY = new Set([...FX, 'XAUUSD', 'XAGUSD', 'BTCUSD', 'ETHUSD']);   // v1.4: + BTC & ETH (OKX feed), Prime rules"),
 ("CADCHF: .00025, XAUUSD: .40, XAGUSD: .035 };",
  "CADCHF: .00025, XAUUSD: .40, XAGUSD: .035, BTCUSD: 50, ETHUSD: 4 };   // crypto: typical CFD spread (Dukascopy median, as in the BTC/ETH test)"),
])
patch('lib/ctrader.js', [
 ("      const perUnit = per + (+S.cfg.commLot || 0) / contract;   // loss per unit if SL is hit, commission included",
  "      const commUnit = a.cls === 'crypto' ? (+S.cfg.commLot || 0) * px / 100000 : (+S.cfg.commLot || 0) / contract;   // crypto: $commLot per $100k traded\n      const perUnit = per + commUnit;   // loss per unit if SL is hit, commission included"),
])
patch('public/app.js', [
 ("All <b>30 markets</b> (28 forex pairs + gold + silver, OANDA) are checked by",
  "All <b>32 markets</b> (28 forex pairs + gold + silver on OANDA, Bitcoin + Ethereum on OKX) are checked by"),
])
print('crypto (Prime rules) patch OK')
