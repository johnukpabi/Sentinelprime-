# Prime v1.4.7 — owner "Max loss per trade ($)": cTrader lot sized so hitting Prime's SL loses at most that many dollars (commission included).
def sub(p, old, new, cnt=1):
    t = open(p).read(); assert t.count(old) == cnt, (p, old[:70], t.count(old)); open(p, 'w').write(t.replace(old, new)); print('ok', p.split('/')[-1], old[:45].replace('\n', ' '))
C = '/home/user/prime/app/src/lib/ctrader.js'
sub(C, "startBal: 0, tradeAmt: 0, commLot: 6,", "startBal: 0, tradeAmt: 0, maxLossUSD: 0, commLot: 6,")
sub(C, "      const bal = R.balance, base = sizeBase(), risk = base * S.cfg.riskPct / 100;   // v1.4.6: lots follow the owner's \"Amount to trade\"\n",
 "      const bal = R.balance, base = sizeBase(), capUSD = +S.cfg.maxLossUSD || 0, risk = capUSD > 0 ? capUSD : base * S.cfg.riskPct / 100;   // v1.4.6 amount · v1.4.7 owner $ cap per trade\n")
sub(C, "      if (vol < minV) { vol = minV; if ((vol / 100) * perUnit > 1.5 * risk) return skip(",
 "      if (vol < minV && capUSD > 0) return skip(`the smallest size (0.01 lot) on ${sig.sym} would lose $${((minV / 100) * perUnit).toFixed(2)} at Prime's stop — more than your $${capUSD} max loss per trade`);\n      if (vol < minV) { vol = minV; if ((vol / 100) * perUnit > 1.5 * risk) return skip(")
sub(C, "log(`sent ${sig.side} ${sig.sym} · ${rec.lots} lots (sized on $${base.toFixed(2)})",
 "log(`sent ${sig.side} ${sig.sym} · ${rec.lots} lots (${capUSD > 0 ? 'max loss $' + capUSD : 'sized on $' + base.toFixed(2)})")
# preview
sub(C, "    const base = sizeBase(), key = base + '|' + S.cfg.riskPct + '|' + S.cfg.commLot;",
 "    const base = sizeBase(), capUSD = +S.cfg.maxLossUSD || 0, key = base + '|' + S.cfg.riskPct + '|' + S.cfg.commLot + '|' + capUSD;")
sub(C, "    const risk = base * S.cfg.riskPct / 100, rows = [];", "    const risk = capUSD > 0 ? capUSD : base * S.cfg.riskPct / 100, rows = [];")
sub(C, "        const ok = lots >= minLot || minRisk <= 1.5 * risk;", "        const ok = lots >= minLot || (!capUSD && minRisk <= 1.5 * risk);")
sub(C, "          need: Math.ceil(minRisk / 1.5 / (S.cfg.riskPct / 100)) });",
 "          need: capUSD > 0 ? Math.ceil(minRisk) : Math.ceil(minRisk / 1.5 / (S.cfg.riskPct / 100)) });   // $-cap mode: smallest max-loss that fits 0.01 lot")
sub(C, "n('startBal', 0, 1e9);\n", "n('startBal', 0, 1e9);\n        if (body.maxLossUSD != null && Number.isFinite(+body.maxLossUSD)) { c.maxLossUSD = Math.min(1e6, Math.max(0, Math.round(+body.maxLossUSD * 100) / 100)); PV.key = ''; log(c.maxLossUSD > 0 ? `max loss per trade set to $${c.maxLossUSD} — every lot is sized to fit it` : 'max loss per trade cleared — lots follow the risk %'); }\n")

A = '/home/user/prime/app/src/public/app.js'
sub(A, "    const pv = (c.preview || []).filter(x => !x.na), okN = pv.filter(x => x.ok).length, base = c.sizeBase || 0, risk = base * c.cfg.riskPct / 100;",
 "    const pv = (c.preview || []).filter(x => !x.na), okN = pv.filter(x => x.ok).length, base = c.sizeBase || 0, cap = +c.cfg.maxLossUSD || 0, risk = cap > 0 ? cap : base * c.cfg.riskPct / 100;")
sub(A, "`<span style=\"color:#c9a54a\">too small · needs $${x.need.toLocaleString()}</span>`",
 "`<span style=\"color:#c9a54a\">${cap > 0 ? `skipped · 0.01 lot loses $${x.risk.toFixed(2)}` : `too small · needs $${x.need.toLocaleString()}`}</span>`")
sub(A, "      <div style=\"font-size:12px;margin-top:8px;line-height:1.5\">Sizing on <b style=\"color:#fff\">",
 """      <div style="display:flex;gap:8px;margin-top:10px;align-items:center"><span style="font-size:12.5px;font-weight:800;color:#ffb3b3;flex:1">🛡 Max loss per trade $<br><small class="mut" style="font-weight:400">lot is sized so the stop loses no more than this · 0 = use risk %</small></span><input id="ctCap" type="number" inputmode="decimal" min="0" step="1" value="${cap || ''}" placeholder="0" style="width:84px;padding:9px;border-radius:10px;border:1.5px solid #c96a6a;background:#0b0b0c;color:#fff;font:800 16px var(--mono);text-align:right"><button class="btn" id="ctCapSave">Save</button></div>
      <div style="font-size:12px;margin-top:8px;line-height:1.5">Sizing on <b style="color:#fff">""")
sub(A, "· risk <b>${c.cfg.riskPct}%</b> = <b style=\"color:#fff\">$${risk.toFixed(2)}</b> per trade",
 "· ${cap > 0 ? `<b style=\"color:#ffb3b3\">max loss $${cap} per trade</b> (risk % not used)` : `risk <b>${c.cfg.riskPct}%</b> = <b style=\"color:#fff\">$${risk.toFixed(2)}</b> per trade`}")
sub(A, "Smallest size is 0.01 lot; if even 0.01 would risk more than 1.5× your risk, that trade is skipped to protect the account.",
 "${cap > 0 ? `Lots are rounded DOWN so the loss at the stop (commission included) stays at or under $${cap}. If even 0.01 lot would lose more, that trade is skipped.` : 'Smallest size is 0.01 lot; if even 0.01 would risk more than 1.5× your risk, that trade is skipped to protect the account.'}")
sub(A, "  if (q('ctAmt')) q('ctAmt').onkeydown =",
 "  if (q('ctCapSave')) q('ctCapSave').onclick = () => { const v = +q('ctCap').value || 0; if (v < 0) return toast('Must be 0 or more'); q('ctCap').blur(); act('settings', { maxLossUSD: v }, v ? `Saved · max loss $${v} per trade` : 'Cleared · using risk %'); };\n  if (q('ctAmt')) q('ctAmt').onkeydown =")
sub(A, "(amount $' + (OW.ct.sizeBase || 0) + ', risk ' + OW.ct.cfg.riskPct + '% per trade,",
 "(amount $' + (OW.ct.sizeBase || 0) + ', ' + (OW.ct.cfg.maxLossUSD > 0 ? 'max loss $' + OW.ct.cfg.maxLossUSD : 'risk ' + OW.ct.cfg.riskPct + '%') + ' per trade,")
sub(A, "Prop-firm challenge accounts (e.g. PipFarm) run on cTrader's demo servers, so they show as 🟢 DEMO — that is normal.",
 "Prop-firm accounts can show as 🟢 DEMO or 🔴 LIVE depending on the firm (e.g. Propanium = DEMO, PipFarm = LIVE). For a LIVE one, switch on \"Allow a LIVE account\" below.")
SW = '/home/user/prime/app/src/public/sw.js'
sub(SW, "const CACHE = 'sentinel-fxprime-v1-4-6-amount';", "const CACHE = 'sentinel-fxprime-v1-4-7-maxloss';")
