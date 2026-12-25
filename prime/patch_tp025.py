# Prime v1.4.8 — owner "TP for my cTrader copies": Prime TP1 (default) or 0.25 × stop (research Nov 10: IS +0.040R/84%, OOS +0.093R/88%,
# REVERSION cross signals only, (max(table, live) spread + 0.8 pip commission) ≤ 3% of the stop, 120 h time stop). App signals unchanged.
def sub(p, old, new, cnt=1):
    t = open(p).read(); assert t.count(old) == cnt, (p, old[:70], t.count(old)); open(p, 'w').write(t.replace(old, new)); print('ok', p.split('/')[-1], old[:45].replace('\n', ' '))
C = '/home/user/prime/app/src/lib/ctrader.js'
sub(C, "startBal: 0, tradeAmt: 0, maxLossUSD: 0, commLot: 6,", "startBal: 0, tradeAmt: 0, maxLossUSD: 0, tpMode: 'prime', commLot: 6,")
sub(C, "const LABEL = 'SentinelPrime';\n", """const LABEL = 'SentinelPrime';
// v1.4.8 "0.25 × stop" copy mode — exactly the tested setup: Prime REVERSION signals on the 21 crosses, cost filter, 120 h time stop
const TP_K = 0.25, TP_TS_H = 120, TP_MAXC = 0.03;
const SPRF = { EURGBP: .00015, EURJPY: .028, GBPJPY: .032, AUDJPY: .021, CADJPY: .035, CHFJPY: .038, NZDJPY: .033, EURAUD: .00036, EURCAD: .00034, EURCHF: .00023, EURNZD: .00059,
  GBPAUD: .00046, GBPCAD: .0005, GBPCHF: .0004, GBPNZD: .00105, AUDCAD: .00025, AUDCHF: .00025, AUDNZD: .00034, NZDCAD: .00043, NZDCHF: .00034, CADCHF: .00025 };   // max(table, live) spread per cross
const tpCost = sym => SPRF[sym] != null ? SPRF[sym] + 0.8 * (/JPY/.test(sym) ? 0.01 : 0.0001) : null;   // + $6/lot commission ≈ 0.8 pip
""")
sub(C, "      const entry = +sig.entry, sl = +sig.sl, tp = +sig.tps[0], dist = Math.abs(entry - sl), tpd = Math.abs(tp - entry);\n      if (!(dist > 0 && tpd > 0)) return skip('invalid levels');\n",
"""      const q25 = S.cfg.tpMode === 'x025';
      if (q25 && !(sig.prime && sig.prime.fam === 'REVERSION' && SPRF[sig.sym] != null)) return skip(`"0.25 × stop" mode copies only Prime's cross-pair REVERSION signals (the tested setup) — ${sig.sym} skipped`);
      const entry = +sig.entry, sl = +sig.sl, dist = Math.abs(entry - sl), tp = q25 ? entry + sig.d * TP_K * dist : +sig.tps[0], tpd = Math.abs(tp - entry);
      if (!(dist > 0 && tpd > 0)) return skip('invalid levels');
      if (q25 && tpCost(sig.sym) / dist > TP_MAXC) return skip(`"0.25 × stop" mode: spread + commission is ${(100 * tpCost(sig.sym) / dist).toFixed(1)}% of the stop (max 3%, as tested)`);
      if (q25) { rec.tp = tp; rec.tpMode = 'x025'; rec.tsAt = (sig.t || Date.now()) + TP_TS_H * 3600e3; }
""")
sub(C, "    if (BROKER_EXITS.has(sig.status)) return;   // SL / TP are handled by the broker's own orders\n",
 "    if (BROKER_EXITS.has(sig.status)) return;   // SL / TP are handled by the broker's own orders\n    if (t.tpMode === 'x025' && /TP|BE|BREAK/.test(String(sig.status))) return;   // v1.4.8: the copy has its own wider TP and 120 h time stop\n")
# time stop sweep in the periodic job
sub(C, "  setInterval(() => { if (R.authed) loadAccount().catch(() => {}); }, 60e3).unref?.();",
"""  setInterval(() => { if (R.authed) loadAccount().catch(() => {}); }, 60e3).unref?.();
  setInterval(async () => {   // v1.4.8: 120 h time stop for "0.25 × stop" copies (as in the test)
    if (!R.authed) return;
    for (const t of Object.values(S.trades)) if (t.tpMode === 'x025' && t.status === 'open' && t.posId && t.tsAt && Date.now() >= t.tsAt && t.acct === S.accountId) {
      try { await send(PT.CLOSE, { ctidTraderAccountId: S.accountId, positionId: t.posId, volume: t.vol }); t.status = 'closed'; t.closedAt = Date.now(); t.why = '5-day time stop (0.25 × stop mode)'; save(); log(`closed ${t.side} ${t.sym} — 5-day time stop`); }
      catch (e) { log(`could not close ${t.side} ${t.sym}: ${e.message}`, 'err'); }
    }
  }, 5 * 60e3).unref?.();""")
# preview: show win $ and mark untested markets in x025 mode
sub(C, "    const base = sizeBase(), capUSD = +S.cfg.maxLossUSD || 0, key = base + '|' + S.cfg.riskPct + '|' + S.cfg.commLot + '|' + capUSD;",
 "    const base = sizeBase(), capUSD = +S.cfg.maxLossUSD || 0, q25 = S.cfg.tpMode === 'x025', key = base + '|' + S.cfg.riskPct + '|' + S.cfg.commLot + '|' + capUSD + '|' + q25;")
sub(C, "        const dist = typicalStop(a.sym), px = priceOf(a.sym); if (!(dist > 0) || !(px > 0)) { rows.push({ sym: a.sym, na: true }); continue; }",
 "        if (q25 && SPRF[a.sym] == null) { rows.push({ sym: a.sym, off: true }); continue; }\n        const dist = typicalStop(a.sym), px = priceOf(a.sym); if (!(dist > 0) || !(px > 0)) { rows.push({ sym: a.sym, na: true }); continue; }")
sub(C, "        rows.push({ sym: a.sym, stop: +dist.toPrecision(4), lots: ok ? Math.max(lots, minLot) : 0, risk: +(ok ? Math.max(lots, minLot) * perLot : minRisk).toFixed(2), ok,",
 "        const L = ok ? Math.max(lots, minLot) : 0, winLot = q25 ? (TP_K * per - commUnit) * contract : (0.08 * per - commUnit) * contract;   // $ per 1.00 lot at TP (Prime TP1 ≈ 0.08 × stop)\n        rows.push({ sym: a.sym, stop: +dist.toPrecision(4), lots: L, win: +(L * winLot).toFixed(2), risk: +(ok ? L * perLot : minRisk).toFixed(2), ok,")
sub(C, "n('startBal', 0, 1e9);\n", "n('startBal', 0, 1e9);\n        if (body.tpMode === 'prime' || body.tpMode === 'x025') { if (c.tpMode !== body.tpMode) log(body.tpMode === 'x025' ? 'TP for copies: 0.25 × stop (cross REVERSION signals only, 5-day time stop)' : 'TP for copies: Prime TP1'); c.tpMode = body.tpMode; PV.key = ''; }\n")

A = '/home/user/prime/app/src/public/app.js'
sub(A, "    const pv = (c.preview || []).filter(x => !x.na), okN",
 "    const q25 = c.cfg.tpMode === 'x025', pv = (c.preview || []).filter(x => !x.na && !x.off), okN")
sub(A, "`<span style=\"color:#27ed60;font-weight:700\">${x.lots.toFixed(2)} lot</span><span class=\"mut\" style=\"min-width:64px;text-align:right\">risk $${x.risk.toFixed(2)}</span>`",
 "`<span style=\"color:#27ed60;font-weight:700\">${x.lots.toFixed(2)} lot</span><span style=\"min-width:58px;text-align:right;color:#27ed60\">+$${(x.win || 0).toFixed(2)}</span><span class=\"mut\" style=\"min-width:62px;text-align:right\">−$${x.risk.toFixed(2)}</span>`")
sub(A, "      <div style=\"font-size:12px;margin-top:8px;line-height:1.5\">Sizing on <b style=\"color:#fff\">",
 """      <div style="margin-top:10px;font-size:12.5px;font-weight:800;color:#9fe8b0">🎯 TP for my cTrader copies</div>
      <div style="display:flex;gap:6px;margin-top:6px"><button class="chip ${q25 ? '' : 'on'}" data-cttp="prime" style="cursor:pointer;flex:1">Prime TP1 (≈0.08 × stop)</button><button class="chip ${q25 ? 'on' : ''}" data-cttp="x025" style="cursor:pointer;flex:1">0.25 × stop</button></div>
      <div class="mut" style="font-size:11px;margin-top:5px;line-height:1.45">${q25 ? '0.25 × stop: bigger wins (≈ a quarter of the loss), fewer trades. Copies only Prime\\'s cross-pair REVERSION signals with low spread, closes after 5 days. 2-year test: won ≈85%, profitable after costs on unseen data. Not a guarantee.' : 'Prime TP1: wins ≈ 8% of the stop, ≈94% win rate, about break-even after costs in the test.'} App signals are not changed.</div>
      <div style="font-size:12px;margin-top:8px;line-height:1.5">Sizing on <b style="color:#fff">""")
sub(A, "📏 Lot size per market now (${okN}/${pv.length} can trade)</summary>",
 "📏 Lot · win · loss per market (${okN}/${pv.length} can trade${q25 ? ' · crosses only' : ''})</summary>")
sub(A, "  if (q('ctCapSave')) q('ctCapSave').onclick =",
 "  document.querySelectorAll('[data-cttp]').forEach(b => (b.onclick = () => { const m = b.dataset.cttp; if (m === (OW.ct.cfg.tpMode || 'prime')) return; if (m === 'x025' && !confirm('Use TP = 0.25 × stop for your cTrader copies?\\n\\n• Only Prime cross-pair REVERSION signals with low spread are copied\\n• Wins ≈ a quarter of the stop loss, trades close after 5 days\\n• The app\\'s signals stay the same')) return; act('settings', { tpMode: m }, m === 'x025' ? '🎯 TP = 0.25 × stop' : '🎯 TP = Prime TP1'); }));\n  if (q('ctCapSave')) q('ctCapSave').onclick =")
SW = '/home/user/prime/app/src/public/sw.js'
sub(SW, "const CACHE = 'sentinel-fxprime-v1-4-7-maxloss';", "const CACHE = 'sentinel-fxprime-v1-4-8-tp025';")
