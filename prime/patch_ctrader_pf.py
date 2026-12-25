# v1.3 PipFarm-safe screen changes on top of patch_ctrader_front.py (prop-firm wording, total-loss stop, start balance, open-risk line)
P='/home/user/prime/app/src/public/app.js'; s=open(P).read()
def rep(old,new,cnt=1):
    global s
    assert s.count(old)==cnt,(old[:70],s.count(old)); s=s.replace(old,new)
rep("""⚠️ In the 2-year test Prime won 94% of trades but finished <b>−4.7R before commission</b>. Use a <b>demo</b> account first. Every published Prime signal is copied: SL = Prime's stop (locked), TP = Prime TP1.""",
    """⚠️ In the 2-year test Prime won 94% of trades but finished <b>−4.7R</b> (about break-even). It may not reach a challenge profit target by itself. Every published Prime signal is copied: SL = Prime's stop (locked), TP = Prime TP1. Prop firms: never let another trader copy these trades.""")
rep("""tick your <b>demo</b> account and tap <b>Allow access</b>.""", """tick <b>only the account Prime should trade</b> (e.g. your PipFarm account) and tap <b>Allow access</b>.""")
rep("""${num('ctComm', c.cfg.commLot, 0.5, 'Commission $ per lot (round trip)')}""",
    """${num('ctComm', c.cfg.commLot, 0.5, 'Commission $ per lot (round trip)')}${num('ctMaxLoss', c.cfg.maxLossPct, 0.5, 'Total loss stop % (of start balance)')}${num('ctStart', c.cfg.startBal, 1, 'Start balance (challenge size)')}
    <div class="mut" style="font-size:11.5px;margin-top:6px;line-height:1.45">Open risk now <b>$${(c.openRisk || 0).toFixed(2)}</b>${c.dayStart ? ` · today started at <b>${c.dayStart.toLocaleString(undefined, { maximumFractionDigits: 2 })}</b>` : ''}. New trades are skipped if today's loss + every open trade hitting its SL would pass the daily stop, or the total loss would pass the total stop.</div>""")
rep("""<select id="ctAcc" style="width:100%;margin-top:10px;padding:10px;border-radius:10px;border:1.5px solid #1f6f8b;background:#0b0b0c;color:#e8f7ff;font-size:13.5px">${acc}</select>""",
    """<select id="ctAcc" style="width:100%;margin-top:10px;padding:10px;border-radius:10px;border:1.5px solid #1f6f8b;background:#0b0b0c;color:#e8f7ff;font-size:13.5px">${acc}</select><div class="mut" style="font-size:11px;margin-top:5px">Prop-firm challenge accounts (e.g. PipFarm) run on cTrader's demo servers, so they show as 🟢 DEMO — that is normal.</div>""")
rep("""[['ctRisk', 'riskPct'], ['ctMax', 'maxOpen'], ['ctDay', 'dayLossPct'], ['ctComm', 'commLot']]""",
    """[['ctRisk', 'riskPct'], ['ctMax', 'maxOpen'], ['ctDay', 'dayLossPct'], ['ctComm', 'commLot'], ['ctMaxLoss', 'maxLossPct'], ['ctStart', 'startBal']]""")
rep("""if (on && !confirm('Turn ON auto-trade? Every new published Prime signal will be sent to your cTrader account automatically.')) return;""",
    """if (on && !confirm('Turn ON auto-trade? Every new published Prime signal will be sent to the selected cTrader account automatically (risk ' + OW.ct.cfg.riskPct + '% per trade, daily stop ' + OW.ct.cfg.dayLossPct + '%, total stop ' + OW.ct.cfg.maxLossPct + '%).')) return;""")
open(P,'w').write(s); print('app.js PipFarm patch OK')
