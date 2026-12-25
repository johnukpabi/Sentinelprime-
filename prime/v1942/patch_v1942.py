# Prime v1.9.42 — owner Nov 14: "I want only forming from prime x and signals to auto trade" → picked "📒 Forming + PRIME X signals".
# Owner cTrader: main Prime signals stop · 📒 Forming stays as is · NEW: PRIME X signals (💎 Plus · 🧲 Lone Gap · ↩ Daily Fade ½ risk) are copied,
# managed like the PRIME X book: exact SL/TP, Lone Gap stop → entry at +1R, closes when the book closes (Daily close back in the gap / time), time stops.
# Toggle "💠 Copy PRIME X signals" in the owner cTrader card (ON by default for the owner, as approved). Members' own cTrader copies are unchanged.
import sys
R = '/home/user/prime/app/src/'
def rd(f): return open(R + f, encoding='utf-8').read()
def wr(f, s): open(R + f, 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1, f=''):
    c = s.count(a)
    if c != n: sys.exit('COUNT %s %d!=%d: %r' % (f, c, n, a[:90]))
    return s.replace(a, b)
C = 'lib/ctrader.js'; c = rd(C)
c = rep(c, "    const FM = !!(sig && sig.forming);   // v1.5.5 forming paper entry → DEMO account only\n    if (!sig || !a || !(FM ? S.cfg.formOn && !member : S.cfg.on) || S.trades[sig.id]) return;",
        "    const FM = !!(sig && sig.forming);   // v1.5.5 forming paper entry → DEMO account only\n"
        "    const PX = !!(sig && sig.px), pxOn = !member && S.cfg.pxMode !== false;   /* v1.9.42 owner: PRIME X signals replace main Prime signals */\n"
        "    if (!sig || !a || !(FM ? S.cfg.formOn && !member : PX ? S.cfg.on && pxOn : S.cfg.on && !pxOn) || S.trades[sig.id]) return;", f=C)
c = rep(c, "acct: S.accountId, sl: sig.sl, tp: sig.tps && sig.tps[0], kind: FM ? 'forming' : 'signal' };",
        "acct: S.accountId, sl: sig.sl, tp: sig.tps && sig.tps[0], kind: FM ? 'forming' : PX ? 'px' : 'signal', src: PX ? sig.px : undefined };", f=C)
c = rep(c, "      if (!FM && !(S.cfg.grades || []).includes(sig.grade)) return skip(", "      if (!FM && !PX && !(S.cfg.grades || []).includes(sig.grade)) return skip(", f=C)
c = rep(c, "      if (FM && openTrades().some(t => t.sym === sig.sym)) return skip('a trade is already open on this market');",
        "      if ((FM || PX) && openTrades().some(t => t.sym === sig.sym)) return skip('a trade is already open on this market');", f=C)
c = rep(c, "      const q25 = !FM && TPK[S.cfg.tpMode] != null,", "      const q25 = !FM && !PX && TPK[S.cfg.tpMode] != null,", f=C)
c = rep(c, "      const entry = +sig.entry, sl = +sig.sl, dist = Math.abs(entry - sl), tp = q25 ? entry + sig.d * K * dist : +sig.tps[0], tpd = Math.abs(tp - entry);\n      if (!(dist > 0 && tpd > 0)) return skip('invalid levels');",
        "      const NOTP = PX && !(sig.tps && +sig.tps[0] > 0);   /* v1.9.42 🧲 Lone Gap has no fixed TP */\n"
        "      const entry = +sig.entry, sl = +sig.sl, dist = Math.abs(entry - sl), tp = NOTP ? null : q25 ? entry + sig.d * K * dist : +sig.tps[0], tpd = NOTP ? 0 : Math.abs(tp - entry);\n"
        "      if (!(dist > 0 && (NOTP || tpd > 0))) return skip('invalid levels');", f=C)
c = rep(c, "      if (sig.d === 1 ? px >= tp : px <= tp) return skip('price is already at Prime TP1');",
        "      if (!NOTP && (sig.d === 1 ? px >= tp : px <= tp)) return skip('price is already at Prime TP1');", f=C)
c = rep(c, "      const per = usdPerUnit(a, dist, px); if (!(per > 0)) return skip('cannot convert this pair to USD right now');",
        "      const dRisk = PX ? Math.abs(px - sl) : dist;   /* v1.9.42 PRIME X: size on the real distance from the price now to the book SL */\n"
        "      if (PX && (dRisk > 1.6 * dist || dRisk < 0.4 * dist)) return skip('price moved too far from the PRIME X entry');\n"
        "      const per = usdPerUnit(a, dRisk, px); if (!(per > 0)) return skip('cannot convert this pair to USD right now');", f=C)
c = rep(c, "risk = capUSD > 0 ? capUSD : base * S.cfg.riskPct / 100;", "risk = (capUSD > 0 ? capUSD : base * S.cfg.riskPct / 100) * (PX && sig.riskX > 0 ? sig.riskX : 1);", f=C)
c = rep(c, "      Object.assign(rec, { status: 'sending', why: '', coid, vol, lots: +(vol / 100 / contract).toFixed(2), riskUSD: +riskUSD.toFixed(2), sl: rnd(sl), tp: rnd(tp) });",
        "      Object.assign(rec, { status: 'sending', why: '', coid, vol, lots: +(vol / 100 / contract).toFixed(2), riskUSD: +riskUSD.toFixed(2), sl: rnd(sl), tp: tp == null ? null : rnd(tp) });\n"
        "      if (PX) { rec.digits = digits; rec.tsAt = sig.ts || null; rec.bookEntry = entry; }", f=C)
c = rep(c, "relativeStopLoss: rel(dist), relativeTakeProfit: rel(tpd), label: LABEL, comment: (FM ? `Prime FORMING ${sig.sym}` : `Prime ${sig.grade} ${sig.sym}`).slice(0, 100), clientOrderId: coid };",
        "relativeStopLoss: rel(dRisk), ...(NOTP ? {} : { relativeTakeProfit: rel(PX ? Math.abs(tp - px) : tpd) }), label: LABEL, comment: (FM ? `Prime FORMING ${sig.sym}` : PX ? `Prime X ${sig.px} ${sig.sym}` : `Prime ${sig.grade} ${sig.sym}`).slice(0, 100), clientOrderId: coid };", f=C)
c = rep(c, "send(PT.AMEND, { ctidTraderAccountId: S.accountId, positionId: t.posId, stopLoss: t.sl, takeProfit: t.tp }).catch(e => log('could not lock SL/TP: ' + e.message, 'err'));   // exact Prime levels",
        "send(PT.AMEND, { ctidTraderAccountId: S.accountId, positionId: t.posId, stopLoss: t.beDone && t.bookEntry ? t.bookEntry : t.sl, takeProfit: t.tp || undefined }).catch(e => log('could not lock SL/TP: ' + e.message, 'err'));   // exact Prime levels", f=C)
# time stop loop: also PRIME X copies
c = rep(c, "    for (const t of Object.values(S.trades)) if (TPK[t.tpMode] != null && t.status === 'open' && t.posId && t.tsAt && Date.now() >= t.tsAt && t.acct === S.accountId) {\n      try { await send(PT.CLOSE, { ctidTraderAccountId: S.accountId, positionId: t.posId, volume: t.vol }); t.status = 'closed'; t.closedAt = Date.now(); t.why = `5-day time stop (${TPK[t.tpMode]} × stop mode)`;",
        "    for (const t of Object.values(S.trades)) if ((TPK[t.tpMode] != null || t.kind === 'px') && t.status === 'open' && t.posId && t.tsAt && Date.now() >= t.tsAt && t.acct === S.accountId) {\n      try { await send(PT.CLOSE, { ctidTraderAccountId: S.accountId, positionId: t.posId, volume: t.vol }); t.status = 'closed'; t.closedAt = Date.now(); t.why = t.kind === 'px' ? 'PRIME X time stop' : `5-day time stop (${TPK[t.tpMode]} × stop mode)`;", f=C)
# PRIME X management API
c = rep(c, "  const tradeOf = id => (S.trades[id] ? { ...S.trades[id], env: S.accountEnv } : null);",
        "  const tradeOf = id => (S.trades[id] ? { ...S.trades[id], env: S.accountEnv } : null);\n"
        "  /* v1.9.42 PRIME X copies follow the PRIME X book: close when the book closes · stop → entry when the book moves it */\n"
        "  async function pxClose(id, why) { const t = S.trades[id]; if (!t || t.kind !== 'px' || t.status !== 'open' || !t.posId || t.acct !== S.accountId || !R.authed) return;\n"
        "    try { await send(PT.CLOSE, { ctidTraderAccountId: S.accountId, positionId: t.posId, volume: t.vol }); t.status = 'closed'; t.closedAt = Date.now(); t.why = why || 'PRIME X closed'; save(); log(`closed ${t.side} ${t.sym} — ${t.why}`); }\n"
        "    catch (e) { log(`could not close ${t.side} ${t.sym}: ${e.message}`, 'err'); } }\n"
        "  async function pxBE(id, px) { const t = S.trades[id]; if (!t || t.kind !== 'px' || t.beDone || !(px > 0)) return; t.beDone = true; t.bookEntry = +(+px).toFixed(t.digits || 5); save();\n"
        "    if (t.status !== 'open' || !t.posId || t.acct !== S.accountId || !R.authed) return;\n"
        "    try { await send(PT.AMEND, { ctidTraderAccountId: S.accountId, positionId: t.posId, stopLoss: t.bookEntry, takeProfit: t.tp || undefined }); t.sl = t.bookEntry; save(); log(`${t.side} ${t.sym}: stop moved to entry ${t.bookEntry} (PRIME X +1R)`); }\n"
        "    catch (e) { log(`could not move the stop on ${t.sym}: ${e.message}`, 'err'); } }", f=C)
c = rep(c, "  const API = { tradeOf, brief, destroy, ownerApi, oauthCallback, status, onSignal, onSignalClosed, restore, backupBlob, redirectUri, formTrades, _st: () => S, _r: () => R };",
        "  const API = { tradeOf, brief, destroy, ownerApi, oauthCallback, status, onSignal, onSignalClosed, restore, backupBlob, redirectUri, formTrades, pxClose, pxBE, _st: () => S, _r: () => R };", f=C)
c = rep(c, "        if (typeof body.on === 'boolean' && body.on !== c.on) {",
        "        if (typeof body.pxMode === 'boolean' && !member) { c.pxMode = body.pxMode; log(body.pxMode ? '💠 PRIME X signals will be copied (main Prime signals stop)' : 'main Prime signals will be copied again (PRIME X copies stop)'); }\n"
        "        if (typeof body.on === 'boolean' && body.on !== c.on) {", f=C)
wr(C, c)

E = 'lib/edge-stack.js'; e = rd(E)
e = rep(e, "module.exports = function makeEdge({ load, save, oandaCandles, costOf, lotsOf, emit = () => {}, emitOwner = () => {}, log = () => {} }) {",
        "module.exports = function makeEdge({ load, save, oandaCandles, costOf, lotsOf, emit = () => {}, emitOwner = () => {}, log = () => {}, onEv = () => {} }) {", f=E)
e = rep(e, "{ if (t.st !== 'open') continue; const was = t.st; LONE.follow(t, M);",
        "{ if (t.st !== 'open') continue; const was = t.st, wasBe = !!t.be; LONE.follow(t, M);\n"
        "        if (!t.test) { try { if (t.st === 'open' && t.be && !wasBe) onEv('be', t); if (t.st !== was) onEv('close', t); } catch (er) { log('[edge] onEv ' + er.message); } }   /* v1.9.42 cTrader copies follow the book */", f=E)
e = rep(e, "        ST.trades.unshift(t); log(`EDGE ${t.type} ${t.d > 0 ? 'BUY' : 'SELL'} ${t.sym} @ ${t.entry} SL ${t.sl}`);",
        "        ST.trades.unshift(t); log(`EDGE ${t.type} ${t.d > 0 ? 'BUY' : 'SELL'} ${t.sym} @ ${t.entry} SL ${t.sl}`);\n"
        "        if (!t.test) { try { onEv('open', t); } catch (er) { log('[edge] onEv ' + er.message); } }", f=E)
wr(E, e)

S = 'server.js'; t = rd(S)
t = rep(t, "function plusEmit(type, g, a) {\n  try {",
        "/* v1.9.42 💠 PRIME X → owner cTrader (only when the owner's \"Copy PRIME X signals\" + auto-trade are ON; the gate is inside CT.onSignal) */\n"
        "function ctPxOpen(o) { try { const a = BY[o.sym]; if (!a || !CT) return; CT.onSignal({ px: o.src, id: 'px-' + o.id, sym: o.sym, side: o.d > 0 ? 'BUY' : 'SELL', d: o.d, grade: 'PX', t: Date.now(), entry: +o.entry, sl: +o.sl, tps: o.tp != null ? [+o.tp] : [], ts: o.ts || null, riskX: o.riskX || 1, prime: null }, a).catch(() => {}); } catch (e) { console.error('ct px', e.message); } }\n"
        "function ctPxEv(k, x) { try { if (!CT) return; const id = 'px-edge-' + x.id;\n"
        "  if (k === 'open') { if (Date.now() - (x.fillT || 0) > 6 * 3600e3) return; return ctPxOpen({ src: x.type, id: 'edge-' + x.id, sym: x.sym, d: x.d, entry: x.entry, sl: x.sl, tp: x.type === 'FADE' ? x.tp : null, ts: x.until ? x.until + 2 * 864e5 : null, riskX: x.riskX || 1 }); }\n"
        "  if (k === 'be') return CT.pxBE(id, x.entry);\n"
        "  if (k === 'close') return CT.pxClose(id, 'PRIME X ' + (x.type === 'LONE' ? 'Lone Gap' : 'Daily Fade') + ' closed' + (x.why ? ' (' + x.why + ')' : x.st === 'time' ? ' (time)' : '')); } catch (e) { console.error('ct px ev', e.message); } }\n"
        "function plusEmit(type, g, a) {\n"
        "  try { if (type === 'signal') ctPxOpen({ src: 'PLUS', id: g.id, sym: g.sym, d: g.d, entry: g.entry, sl: g.sl, tp: g.tp, ts: g.ts }); else if (type === 'closed' && CT) CT.pxClose('px-' + g.id, 'Prime Plus closed (' + g.status + ')'); } catch (e) { console.error('ct plus', e.message); }\n"
        "  try {", f=S)
i = t.find("const EDGE = require('./lib/edge-stack')({ load, save, oandaCandles: F.oandaCandles, emit: edgeEmit,")
assert i > 0
t = t[:i] + t[i:].replace("emit: edgeEmit,", "emit: edgeEmit, onEv: (k, x) => ctPxEv(k, x),", 1)
t = rep(t, "PRIME_BUILD = '1.9.41';", "PRIME_BUILD = '1.9.42';", f=S)
wr(S, t)

A = 'public/app.js'; a = rd(A)
a = rep(a, "    <div class=\"tg-row\" style=\"margin-top:10px\"><span style=\"font-weight:800\">⚡ AUTO-TRADE Prime signals</span><button class=\"sw ${c.cfg.on ? 'on' : ''}\" id=\"ctOn\"></button></div>",
        "    <div class=\"tg-row\" style=\"margin-top:10px\"><span style=\"font-weight:800\">⚡ AUTO-TRADE ${typeof CTX_OWNER !== 'undefined' && CTX === CTX_OWNER && c.cfg.pxMode !== false ? '<span style=\"color:#f3d77a\">💠 PRIME X</span> signals' : 'Prime signals'}</span><button class=\"sw ${c.cfg.on ? 'on' : ''}\" id=\"ctOn\"></button></div>\n"
        "    ${typeof CTX_OWNER !== 'undefined' && CTX === CTX_OWNER ? `<div class=\"tg-row\"><span>💠 <b style=\"color:#f3d77a\">Copy PRIME X signals</b> instead of main Prime signals<br><small class=\"mut\">💎 Plus + 🧲 Lone Gap + ↩ Daily Fade (½ risk). Same SL / TP as PRIME X · Lone Gap: stop to entry at +1R, closes when the Daily candle closes back in the gap · closes when PRIME X closes. Main Prime signals are NOT sent while this is ON. 📒 Forming has its own switch.</small></span><button class=\"sw ${c.cfg.pxMode !== false ? 'on' : ''}\" id=\"ctPx\"></button></div>` : ''}", f=A)
a = rep(a, "  if (q('ctLive')) q('ctLive').onclick = () => {",
        "  if (q('ctPx')) q('ctPx').onclick = () => { const v = !q('ctPx').classList.contains('on'); act('settings', { pxMode: v }, v ? '💠 PRIME X signals will be copied · main Prime signals stop' : 'Main Prime signals will be copied again'); };\n"
        "  if (q('ctLive')) q('ctLive').onclick = () => {", f=A)
a = rep(a, "confirm('Turn ON auto-trade? Every new published Prime signal will be sent", "confirm('Turn ON auto-trade? Every new ' + (CTX === CTX_OWNER && CTX.c().cfg.pxMode !== false ? 'PRIME X signal (Plus + Lone Gap + Daily Fade)' : 'published Prime signal') + ' will be sent", f=A)
a = rep(a, "MINE = '1.9.41'", "MINE = '1.9.42'", f=A)
wr(A, a)
W = 'public/sw.js'; w = rd(W); w = rep(w, 'sentinel-fxprime-v1-9-41-plusform', 'sentinel-fxprime-v1-9-42-pxtrade', f=W); wr(W, w)
print('v1.9.42 patched')
