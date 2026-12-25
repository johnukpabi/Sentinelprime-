# Prime v1.4.9 — add "0.4 × stop" TP for cTrader copies (research Nov 10, max 2 open: IS +0.063R/76%, OOS +0.104R/80%). Same rules as 0.25 mode.
def sub(p, old, new, cnt=1):
    t = open(p).read(); assert t.count(old) == cnt, (p, old[:70], t.count(old)); open(p, 'w').write(t.replace(old, new)); print('ok', p.split('/')[-1], old[:45].replace('\n', ' '))
C = '/home/user/prime/app/src/lib/ctrader.js'
sub(C, "const TP_K = 0.25, TP_TS_H = 120, TP_MAXC = 0.03;", "const TPK = { x025: 0.25, x040: 0.4 }, TP_TS_H = 120, TP_MAXC = 0.03;   // v1.4.9: + 0.4 × stop")
sub(C, "q25 = S.cfg.tpMode === 'x025', key = base + '|' + S.cfg.riskPct + '|' + S.cfg.commLot + '|' + capUSD + '|' + q25;",
 "q25 = TPK[S.cfg.tpMode] != null, K = TPK[S.cfg.tpMode] || 0.08, key = base + '|' + S.cfg.riskPct + '|' + S.cfg.commLot + '|' + capUSD + '|' + S.cfg.tpMode;")
sub(C, "winLot = q25 ? (TP_K * per - commUnit) * contract : (0.08 * per - commUnit) * contract;", "winLot = (K * per - commUnit) * contract;")
sub(C, "      const q25 = S.cfg.tpMode === 'x025';\n", "      const q25 = TPK[S.cfg.tpMode] != null, K = TPK[S.cfg.tpMode], ML = `\"${K} × stop\" mode`;\n")
sub(C, "return skip(`\"0.25 × stop\" mode copies only Prime's", "return skip(`${ML} copies only Prime's")
sub(C, "tp = q25 ? entry + sig.d * TP_K * dist : +sig.tps[0]", "tp = q25 ? entry + sig.d * K * dist : +sig.tps[0]")
sub(C, "return skip(`\"0.25 × stop\" mode: spread + commission", "return skip(`${ML}: spread + commission")
sub(C, "rec.tpMode = 'x025';", "rec.tpMode = S.cfg.tpMode;")
sub(C, "if (t.tpMode === 'x025' && /TP|BE|BREAK/", "if (TPK[t.tpMode] != null && /TP|BE|BREAK/")
sub(C, "if (body.tpMode === 'prime' || body.tpMode === 'x025') { if (c.tpMode !== body.tpMode) log(body.tpMode === 'x025' ? 'TP for copies: 0.25 × stop (cross REVERSION signals only, 5-day time stop)' : 'TP for copies: Prime TP1');",
 "if (body.tpMode === 'prime' || TPK[body.tpMode] != null) { if (c.tpMode !== body.tpMode) log(body.tpMode !== 'prime' ? `TP for copies: ${TPK[body.tpMode]} × stop (cross REVERSION signals only, 5-day time stop)` : 'TP for copies: Prime TP1');")
sub(C, "if (t.tpMode === 'x025' && t.status === 'open'", "if (TPK[t.tpMode] != null && t.status === 'open'")
sub(C, "t.why = '5-day time stop (0.25 × stop mode)';", "t.why = `5-day time stop (${TPK[t.tpMode]} × stop mode)`;")
A = '/home/user/prime/app/src/public/app.js'
sub(A, "const q25 = c.cfg.tpMode === 'x025', pv =", "const TPM = c.cfg.tpMode || 'prime', q25 = TPM !== 'prime', pv =")
sub(A, """<button class="chip ${q25 ? '' : 'on'}" data-cttp="prime" style="cursor:pointer;flex:1">Prime TP1 (≈0.08 × stop)</button><button class="chip ${q25 ? 'on' : ''}" data-cttp="x025" style="cursor:pointer;flex:1">0.25 × stop</button>""",
 """<button class="chip ${TPM === 'prime' ? 'on' : ''}" data-cttp="prime" style="cursor:pointer;flex:1">Prime TP1<br><small>≈0.08×</small></button><button class="chip ${TPM === 'x025' ? 'on' : ''}" data-cttp="x025" style="cursor:pointer;flex:1">0.25 × stop<br><small>won ≈85%</small></button><button class="chip ${TPM === 'x040' ? 'on' : ''}" data-cttp="x040" style="cursor:pointer;flex:1">0.4 × stop<br><small>won ≈78%</small></button>""")
sub(A, "${q25 ? '0.25 × stop: bigger wins (≈ a quarter of the loss), fewer trades. Copies only Prime\\'s cross-pair REVERSION signals with low spread, closes after 5 days. 2-year test: won ≈85%, profitable after costs on unseen data. Not a guarantee.' :",
 "${q25 ? `${TPM === 'x040' ? '0.4 × stop: wins ≈ 40% of the loss (won ≈78% in the test)' : '0.25 × stop: wins ≈ a quarter of the loss (won ≈85% in the test)'}. Copies only Prime\\'s cross-pair REVERSION signals with low spread, closes after 5 days. 2-year test: profitable after costs on unseen data. Not a guarantee.` :")
sub(A, "if (m === 'x025' && !confirm('Use TP = 0.25 × stop for your cTrader copies?\\n\\n• Only Prime cross-pair REVERSION signals with low spread are copied\\n• Wins ≈ a quarter of the stop loss, trades close after 5 days\\n• The app\\'s signals stay the same')) return; act('settings', { tpMode: m }, m === 'x025' ? '🎯 TP = 0.25 × stop' : '🎯 TP = Prime TP1');",
 "const kk = m === 'x040' ? '0.4' : '0.25'; if (m !== 'prime' && !confirm('Use TP = ' + kk + ' × stop for your cTrader copies?\\n\\n• Only Prime cross-pair REVERSION signals with low spread are copied\\n• Wins ≈ ' + kk + ' × the stop loss, trades close after 5 days\\n• The app\\'s signals stay the same')) return; act('settings', { tpMode: m }, m !== 'prime' ? '🎯 TP = ' + kk + ' × stop' : '🎯 TP = Prime TP1');")
SW = '/home/user/prime/app/src/public/sw.js'
sub(SW, "const CACHE = 'sentinel-fxprime-v1-4-8-tp025';", "const CACHE = 'sentinel-fxprime-v1-4-9-tp040';")
