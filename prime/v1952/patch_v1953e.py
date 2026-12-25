# v1.9.53e 📊 Wyckoff + Volume Profile (owner Nov 17: "Make it stronger with volume profile"). Apply on a CLEAN 53d unpack only.
B='/home/user/prime/app/src/'
def rep(f,a,b,n=1):
    s=open(B+f).read(); c=s.count(a); assert c==n,(f,c,a[:90]); s=s.replace(a,b); open(B+f,'w').write(s)
W='lib/wy-warn.js'
rep(W,"  const h4Key = () =>","""  // v1.9.53e 📊 VOLUME PROFILE of the range (from the climax candle to now, CLOSED H4 candles, OANDA tick volume):
  // share of the volume traded in the third of the range on the Spring side. Test (33 markets, 2 years): ≥ 40% = 52% win · +0.40R/trade vs +0.18R.
  function vpShare(sym, t0, now, d, sup, res) {
    const h4 = S[sym] && S[sym].h4; if (!h4 || !h4.length || !(res > sup)) return null; const third = (res - sup) / 3; let tot = 0, side = 0;
    for (const c of h4) { if (c.t < t0) continue; if (c.t + H4 > now) break; const tp = (c.h + c.l + c.c) / 3, v = +c.v || 0; tot += v; if (d > 0 ? tp <= sup + third : tp >= res - third) side += v; }
    return tot > 0 ? +(side / tot).toFixed(3) : null; }
  const h4Key = () =>""")
rep(W,"const d = w.d, tr = trendD(a.sym, now), star = tr === d, goal = kind === 'C' ? (d > 0 ? w.res : w.sup) : w.target;",
      "const d = w.d, tr = trendD(a.sym, now), star = tr === d, goal = kind === 'C' ? (d > 0 ? w.res : w.sup) : w.target, vp = vpShare(a.sym, w.t0, now, d, w.sup, w.res), vpOk = vp != null && vp >= 0.4;")
rep(W,"cost: +costOf(a.sym) || 0, sup: w.sup, res: w.res, atr: A };","cost: +costOf(a.sym) || 0, sup: w.sup, res: w.res, atr: A, vp, vpOk };")
rep(W,"inval: sp.p, goal, st: 'watch' };","inval: sp.p, goal, st: 'watch', vp, vpOk };")
rep(W,"open: ST.list.filter(x => x.st === 'watch').length } };","open: ST.list.filter(x => x.st === 'watch').length, vp: done.filter(x => x.vpOk).length, vpReached: done.filter(x => x.vpOk && x.st === 'reached').length } };")
rep(W,"if (own) out.lane = { list: ST.lane.slice(0, 30), rec: rec(ST.lane), test: '192 trades · 40% win · +24.2R (+0.13R each) · Year 1 +13.2R · Year 2 +11.0R · worst drop 15.5R · best of 54 versions, could partly be luck' };",
      "if (own) out.lane = { list: ST.lane.slice(0, 30), rec: rec(ST.lane), recVp: rec(ST.lane.filter(t => t.vpOk)), test: '222 trades · 43% win · +40.1R (+0.18R each) · Year 1 +25.3R · Year 2 +14.9R · worst drop 15.4R (33 markets incl. oil)', testVp: '95 trades · 52% win · +37.5R (+0.40R each) · Year 1 +18.5R · Year 2 +19.0R · worst drop 5R · best of ~24 partner tools, must prove itself live' };")
S='server.js'
rep(S,"const title = `🧲 WYCKOFF EARLY WARNING${x.star ? ' ⭐' : ''} ·","const title = `🧲 WYCKOFF EARLY WARNING${x.star && x.vpOk ? ' ⭐⭐' : x.star ? ' ⭐' : ''}${x.vpOk ? ' 📊' : ''} ·")
rep(S,"+ (x.star ? ' ⭐ The Daily 50/200 trend agrees.' : ' The Daily trend does not agree, so be careful.')",
      "+ (x.star ? ' ⭐ The Daily 50/200 trend agrees.' : ' The Daily trend does not agree, so be careful.') + (x.vpOk ? ` 📊 Volume Profile agrees: ${Math.round(x.vp * 100)}% of the range trading happened on the ${buy ? 'support' : 'resistance'} side (big money).` : '')")
rep(S,"title: `🎯 SPRING II · ${buy ? '🟢 BUY' : '🔴 SELL'} ${t.sym} · 🧪 owner TEST`, body: `🧲 H4 ${buy ? 'Spring' : 'UTAD'} + Daily 50/200 trend agrees ·",
      "title: `🎯 SPRING II · ${buy ? '🟢 BUY' : '🔴 SELL'} ${t.sym}${t.vpOk ? ' · 📊 VP ✓' : ''} · 🧪 owner TEST`, body: `🧲 H4 ${buy ? 'Spring' : 'UTAD'} + Daily 50/200 trend agrees${t.vpOk ? ` + 📊 Volume Profile agrees (${Math.round(t.vp * 100)}% of the range volume at the ${buy ? 'support' : 'resistance'} side)` : t.vp != null ? ` · 📊 Volume Profile does not agree (${Math.round(t.vp * 100)}%)` : ''} ·")
rep(S,"title: `${t.R > 0 ? '✅' : '❌'} SPRING II ${buy ? 'BUY' : 'SELL'} ${t.sym} ·","title: `${t.R > 0 ? '✅' : '❌'} SPRING II ${buy ? 'BUY' : 'SELL'} ${t.sym}${t.vpOk ? ' 📊' : ''} ·")
rep(S,"(H4 Wyckoff ${x.d > 0 ? 'Spring' : 'UTAD'} + Daily 50/200 trend agrees; range ${x.sup}–${x.res}).",
      "(H4 Wyckoff ${x.d > 0 ? 'Spring' : 'UTAD'} + Daily 50/200 trend agrees; range ${x.sup}–${x.res}; Volume Profile: ${x.vp != null ? Math.round(x.vp * 100) + '% of the range volume at the Spring side, ' + (x.vpOk ? 'AGREES' : 'does not agree (needs 40%)') : 'no volume data'}).")
rep(S,"${x.star ? ', Daily 50/200 trend agrees' : ', Daily trend does NOT agree'}. Range",
      "${x.star ? ', Daily 50/200 trend agrees' : ', Daily trend does NOT agree'}${x.vpOk ? ', Volume Profile agrees (' + Math.round(x.vp * 100) + '% of the range volume at the Spring side)' : ''}. Range")
rep(S,"kind: 'SPRING II (Wyckoff)', sym: t.sym,","kind: 'SPRING II (Wyckoff)' + (t.vpOk ? ' 📊 VP ✓' : ''), sym: t.sym,")
A='public/app.js'
rep(A,"<div class=\"sm\" style=\"margin-top:4px\"><b>Live record</b> · ${LN.rec.n} closed","<div class=\"sm\" style=\"margin-top:4px;padding:6px;border-radius:8px;background:rgba(34,197,94,.08)\"><b>📊 + Volume Profile</b> · the stronger version: most of the range volume sits on the Spring side (big money really bought / sold there).<br><span class=\"mut\">2-year test: ${e2(LN.testVp || '')}</span><br><b>Live record 📊 VP ✓</b> · ${LN.recVp ? `${LN.recVp.n} closed · ✅ ${LN.recVp.wins} · ❌ ${LN.recVp.losses}${LN.recVp.win != null ? ' · ' + LN.recVp.win + '% win' : ''} · ${LN.recVp.R >= 0 ? '+' : ''}${LN.recVp.R}R · 🟢 ${LN.recVp.open} open` : 'starting'}</div>\n        <div class=\"sm\" style=\"margin-top:4px\"><b>Live record · all Spring II</b> · ${LN.rec.n} closed")
rep(A,"<b>${t.d > 0 ? '🟢 BUY' : '🔴 SELL'} ${e2(t.sym)}</b> · ${t.end ?","<b>${t.d > 0 ? '🟢 BUY' : '🔴 SELL'} ${e2(t.sym)}</b>${t.vpOk ? ' <span style=\"color:#22c55e\">📊 VP ✓</span>' : t.vp != null ? ' <span class=\"mut\">📊 VP ' + Math.round(t.vp * 100) + '%</span>' : ''} · ${t.end ?")
rep(A,"<b>⭐</b> = the Daily 50/200 trend agrees. <b>Early warning","<b>⭐</b> = the Daily 50/200 trend agrees. <b>📊</b> = Volume Profile agrees (40%+ of the range volume on the Spring side) · <b>⭐⭐</b> = both, the strongest. <b>Early warning")
rep(A,"<b>${x.star ? '⭐ ' : ''}${x.d > 0 ? '🟢 BUY side' : '🔴 SELL side'}","<b>${x.star && x.vpOk ? '⭐⭐ ' : x.star ? '⭐ ' : ''}${x.vpOk ? '📊 ' : ''}${x.d > 0 ? '🟢 BUY side' : '🔴 SELL side'}")
rep(A,"· 👀 ${R.open || 0} watching</div>","· 👀 ${R.open || 0} watching${R.vp ? ' · 📊 ' + R.vpReached + ' of ' + R.vp + ' with VP reached' : ''}</div>")
rep(A,"${sec2('wyw', `🧲 WYCKOFF ENGINE ·","${sec2('wyw', `🧲 WYCKOFF ENGINE 📊 ·")
print('53e ok')
rep(A,"function wywHtml() {   /* v1.9.53d 🧲 Wyckoff engine */","function wywHtml() {   /* v1.9.53d 🧲 Wyckoff engine · v1.9.53e 📊 Volume Profile */")
print('53e marker ok')
