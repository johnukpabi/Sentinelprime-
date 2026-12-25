# v1.9.62 — owner order (Nov 17): "Remove any spread bigger because when I take my take profits I end up losing".
# Out of Prime completely (all sections + auto-trade): pairs whose normal OANDA spread eats the take-profit.
# Measured 3 weeks OANDA M15 bid/ask: USDZAR 77 pips, USDMXN 53, USDNOK 37, EURNOK 36, USDSEK 35, EURSEK 33, USDPLN 17,
# GBPNZD 9, EURNZD 6.8, GBPAUD 5.2 normal; at rollover up to 900 / 600 / 370 / 400 / 375 / 400 / 250 / 50 / 45 / 41.
import re
B = 'app/src/'
def rep(f, a, b, n=1):
    p = B + f; s = open(p, encoding='utf-8').read(); c = s.count(a)
    assert c == n, (f, a[:60], c); open(p, 'w', encoding='utf-8').write(s.replace(a, b))
OUT = ['USDZAR', 'USDMXN', 'USDSEK', 'USDNOK', 'EURNOK', 'EURSEK', 'USDPLN', 'GBPNZD', 'EURNZD', 'GBPAUD']
rep('lib/markets.js', "for (const s of FX) {\n", "const SPREAD_OUT = new Set(" + repr(OUT).replace('"', "'") + ");   /* v1.9.62 owner: wide-spread pairs out (spread ate the take-profit) */\nfor (const s of FX) {\n  if (SPREAD_OUT.has(s)) continue;\n")
rep('lib/markets.js', "// Sentinel FX Prime market list: 36 forex pairs (28 + 8 exotics)", "// Sentinel FX Prime market list: 26 forex pairs (v1.9.62: 10 wide-spread pairs removed)")
rep('server.js', "· 36 FX + Gold, Silver & O", "· 26 FX + Gold, Silver & O")
s = open(B + 'server.js', encoding='utf-8').read()
i = s.index("' (36 forex pairs incl. USDZAR"); j = s.index(")", i + 3)
old = s[i:j + 1]; open(B + 'server.js', 'w', encoding='utf-8').write(s.replace(old, "' (26 forex pairs: 7 majors + crosses + USDSGD; wide-spread pairs removed)", 1))
rep('lib/aibot.js', "36 forex pairs (28 majors/crosses + USDZAR, USDMXN, USDSEK, USDNOK, EURNOK, EURSEK, USDSGD, USDPLN)", "26 forex pairs (majors/crosses + USDSGD; wide-spread pairs such as GBPNZD, EURNZD, GBPAUD and the ZAR/MXN/NOK/SEK/PLN exotics were removed in v1.9.62 because their spread ate the take-profit)")
print('v1962 patch ok')
