#!/usr/bin/env python3
# Prime v1.9.34 part B — owner Nov 14: "Then I need it on my signals since it winning"
#   answers: everyone · LIVE auto-trade (owner's cTrader) · safety switch · John update in the same release
# The forming paper rule (Quality >= 70, progress >= 80 %, safety checks) now PUBLISHES "📒 Forming signals":
#   push to all phones on entry + on close, a box on Signals + Home with the rule's full record, max 5 per market per WAT day.
#   Safety switch: after 20 closed trades, win rate < 94 % or total R < 0 → paused (no new signals, no auto-trades) until the owner resumes.
#   cTrader: forming auto-trade allowed on a LIVE account when "Allow a LIVE account" is on (owner's own account only; members never).
# chain: bash unpack_local.sh builds/v1933.js && python3 v1934/patch_v1934.py && python3 v1934/patch_v1934b.py
import os
R = '/home/user/prime/app/src/'; H = os.path.dirname(os.path.abspath(__file__))
def rd(f): return open(R + f, encoding='utf-8').read()
def wr(f, s): open(R + f, 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1, f=''):
    c = s.count(a); assert c == n, f'{f}: expected {n} got {c}: {a[:100]}'; return s.replace(a, b)

# ── lib/forming-log.js
F = 'lib/forming-log.js'; s = rd(F)
s = rep(s, "const QMIN = 70, PMIN = 80, MAX_OPEN = 8, H1 = 3600e3;",
        "const QMIN = 70, PMIN = 80, MAX_OPEN = 8, H1 = 3600e3, GUARD_N = 20, GUARD_WIN = 94, PUB_DAY = 5;   /* v1.9.34 forming signals: safety switch + max 5 per market a day */", f=F)
s = rep(s, "riskUSD = () => 45, onEntry = () => {}, say = () => {} }) {",
        "riskUSD = () => 45, onEntry = () => {}, say = () => {}, onPub = () => {}, onPubClose = () => {}, onGuard = () => {} }) {", f=F)
s = rep(s, "let L = { paper: [], mine: [], armed: {}, rest: {}, since: Date.now() };",
        "let L = { paper: [], mine: [], armed: {}, rest: {}, since: Date.now(), sig: { paused: false, why: '', at: 0, hold: 0 } };", f=F)
s = rep(s, "      if (v === 'safe') try { onEntry(t); } catch (e) { console.error('formlog onEntry', e.message); }\n",
        "      if (v === 'safe') {   /* v1.9.34 publish as a FORMING SIGNAL (+ owner's auto-trade) unless the safety switch paused them */\n"
        "        const today = watDay(now), nDay = L.paper.filter(x => x.pub && x.sym === t.sym && watDay(x.at) === today).length;\n"
        "        if (!L.sig || !L.sig.paused) { if (nDay < PUB_DAY) { t.pub = 1; save(); try { onPub(t); } catch (e) { console.error('formlog onPub', e.message); } try { onEntry(t); } catch (e) { console.error('formlog onEntry', e.message); } } else t.capped = 1; }\n"
        "      }\n", f=F)
s = rep(s, "    if (R < 0) L.rest[(t.v || 'safe') + ':' + t.sym] = watDay(now);\n",
        "    if (R < 0) L.rest[(t.v || 'safe') + ':' + t.sym] = watDay(now);\n"
        "    if ((t.v || 'safe') === 'safe') { if (t.pub) try { onPubClose(t); } catch (e) { console.error('formlog onPubClose', e.message); } guard(now, R); }   /* v1.9.34 */\n", f=F)
s = rep(s, "  function summary(list, key) {",
        "  function guard(now = Date.now(), lastR = null) {   /* v1.9.34 safety switch (after an owner resume: only a NEW loss can pause again) */\n"
        "    if (!L.sig) L.sig = { paused: false, why: '', at: 0, hold: 0 }; if (L.sig.paused || (L.sig.hold && !(lastR < 0))) return;\n"
        "    const s = summary(L.paper.filter(t => (t.v || 'safe') === 'safe'), 'R'); if (s.n < GUARD_N || s.n <= (L.sig.hold || 0)) return;\n"
        "    if (s.win < GUARD_WIN || s.total < 0) { L.sig = { paused: true, at: now, hold: 0, why: `Record ${s.wins}/${s.n} wins (${s.win}%) · total ${s.total >= 0 ? '+' : ''}${s.total}R — ${s.win < GUARD_WIN ? 'under the ' + GUARD_WIN + '% break-even' : 'below 0'}.` }; save(); say('FORM', '⏸ FORMING SIGNALS PAUSED by the safety switch · ' + L.sig.why, null, 'warn'); try { onGuard(L.sig, s); } catch (e) { } }\n"
        "  }\n"
        "  function summary(list, key) {", f=F)
s = rep(s, "  function ownerOp(body = {}) {\n    const op = String(body.op || '');\n",
        "  function pubPayload() {   /* v1.9.34 what members see: open + closed FORMING SIGNALS and the rule's full record */\n"
        "    const all = L.paper.filter(t => (t.v || 'safe') === 'safe'), P = all.slice().sort((a, b) => b.at - a.at), rec = summary(all, 'R');\n"
        "    const w = all.filter(t => t.R != null && t.R > 0); rec.avgWin = w.length ? +(w.reduce((a, t) => a + t.R, 0) / w.length).toFixed(4) : null;\n"
        "    const pick = t => ({ id: t.id, sym: t.sym, side: t.side, d: t.d, fam: t.fam, q: t.q, pct: t.pct, at: t.at, entry: t.entry, sl: t.sl, tp: t.tp, dp: t.dp, end: t.end || null, exit: t.exit, why: t.why, R: t.R });\n"
        "    return { since: L.since, qMin: QMIN, pMin: PMIN, guard: { n: GUARD_N, win: GUARD_WIN }, perDay: PUB_DAY, sig: L.sig || { paused: false }, rec,\n"
        "      open: P.filter(t => !t.end && t.pub).map(t => ({ ...pick(t), now: priceOf(t.sym) || null })), done: P.filter(t => t.end && t.pub).slice(0, 30).map(pick) };\n"
        "  }\n"
        "  function ownerOp(body = {}) {\n    const op = String(body.op || '');\n"
        "    if (op === 'sigPause') { L.sig = { paused: true, why: 'Paused by the owner.', at: Date.now(), hold: 0 }; save(); say('FORM', '⏸ forming signals paused by the owner', null, 'warn'); return; }\n"
        "    if (op === 'sigResume') { const sm = summary(L.paper.filter(t => (t.v || 'safe') === 'safe'), 'R'); L.sig = { paused: false, why: '', at: Date.now(), hold: sm.n }; save(); say('FORM', '▶ forming signals resumed by the owner', null, 'ok'); return; }\n", f=F)
s = rep(s, "  return { scan, track, payload, ownerOp, _L: () => L };", "  return { scan, track, payload, pubPayload, ownerOp, guard, _L: () => L };", f=F)
s = rep(s, "    return { qMin: QMIN, pMin: PMIN, since: L.since, usd: riskUSD(),", "    return { qMin: QMIN, pMin: PMIN, since: L.since, usd: riskUSD(), sig: L.sig || { paused: false },", f=F)
wr(F, s)

# ── lib/ctrader.js: forming auto-trade may use a LIVE account when "Allow a LIVE account" is on (owner only; members never)
C = 'lib/ctrader.js'; c = rd(C)
c = rep(c, "S.accountEnv = want; if (want === 'live' && S.cfg.formOn) { S.cfg.formOn = false; save(); }",
        "S.accountEnv = want; if (want === 'live' && S.cfg.formOn && !S.cfg.allowLive) { S.cfg.formOn = false; save(); }   /* v1.9.34 live allowed with allowLive */", f=C)
c = rep(c, "      if (FM && S.accountEnv !== 'demo') return skip('forming auto-trade works on a DEMO account only');\n", "", f=C)
c = rep(c, "          if (body.formOn && (!R.authed || S.accountEnv !== 'demo')) throw new Error('forming auto-trade works only while a DEMO account is connected');\n          c.formOn = body.formOn; log(c.formOn ? 'FORMING AUTO-TRADE ON (demo account only · Quality ≥ 70 + progress ≥ 80%)' : 'forming auto-trade OFF');",
        "          if (body.formOn && !R.authed) throw new Error('connect cTrader first');\n          if (body.formOn && S.accountEnv === 'live' && !c.allowLive) throw new Error('switch on \"Allow a LIVE account\" first');\n          c.formOn = body.formOn; log(c.formOn ? `FORMING AUTO-TRADE ON (${S.accountEnv === 'live' ? 'LIVE' : 'DEMO'} account · Quality ≥ 70 + progress ≥ 80%)` : 'forming auto-trade OFF');", f=C)
c = rep(c, "if (a.live && c.formOn) { c.formOn = false; log('forming auto-trade OFF — it works on DEMO accounts only'); }",
        "if (a.live && c.formOn && !c.allowLive) { c.formOn = false; log('forming auto-trade OFF — LIVE accounts are not allowed'); }", f=C)
c = rep(c, "        if (typeof body.allowLive === 'boolean') { c.allowLive = body.allowLive; log(body.allowLive ? 'LIVE accounts allowed' : 'LIVE accounts blocked'); }",
        "        if (typeof body.allowLive === 'boolean') { c.allowLive = body.allowLive; log(body.allowLive ? 'LIVE accounts allowed' : 'LIVE accounts blocked'); if (!c.allowLive && S.accountEnv === 'live' && c.formOn) { c.formOn = false; log('forming auto-trade OFF — LIVE accounts blocked'); } }", f=C)
wr(C, c)

# ── server.js
V = 'server.js'; v = rd(V)
v = rep(v, "  onEntry: t => { const a = BY[t.sym]; if (!a) return; CT.onSignal(",
        "  onPub: t => { const a = BY[t.sym]; const dp = a ? a.dp : (t.dp || 5), x = n => +(+n).toFixed(dp);   /* v1.9.34 📒 FORMING SIGNAL → every phone */\n"
        "    say('FSIG', `📒 FORMING SIGNAL ${t.side} ${t.sym} @ ${x(t.entry)} · SL ${x(t.sl)} · TP1 ${x(t.tp)} · Q ${t.q} · ${t.pct}%`, t.sym, 'ok');\n"
        "    Push.sendAll({ fsig: true, id: t.id, sym: t.sym, dir: t.side, fam: 'FORMING', pq: t.q, entry: x(t.entry), sl: x(t.sl), tp1: x(t.tp), title: `📒 FORMING SIGNAL · ${t.side === 'BUY' ? '🟢' : '🔴'} ${t.side} ${t.sym} · Q${t.q}`, body: `Entry ${x(t.entry)} (market now) · ⛔ SL ${x(t.sl)} · 🎯 TP1 ${x(t.tp)} — close all at TP1\\nSmall target, full stop: use small lots and keep the stop loss.` }).catch(e => console.error('[fsig push]', e.message)); },\n"
        "  onPubClose: t => { const a = BY[t.sym]; const dp = a ? a.dp : (t.dp || 5);\n"
        "    Push.sendAll({ fsig: true, id: t.id + '-x', sym: t.sym, dir: t.side, exit: false, title: `${t.R >= 0 ? '✅' : '❌'} FORMING ${t.side} ${t.sym} · ${t.why} · ${t.R >= 0 ? '+' : ''}${(+t.R).toFixed(2)}R`, body: `Closed at ${(+t.exit).toFixed(dp)} (${t.why}). Every result is counted in the Forming signals record.` }).catch(() => {}); },\n"
        "  onGuard: (g, s) => { Push.sendOwner({ owner: true, title: '⏸ Forming signals PAUSED (safety switch)', body: g.why + ' No new forming signals or auto-trades until you resume them on the Signals page.', tag: 'warning', p: 5 }, owner.endpoints || [], owner.topic).catch(() => {}); },\n"
        "  onEntry: t => { const a = BY[t.sym]; if (!a) return; CT.onSignal(", f=V)
v = rep(v, "const FEAT_GET = { '/api/news': 'news', '/api/flow': 'flow' };", "const FEAT_GET = { '/api/news': 'news', '/api/flow': 'flow', '/api/fsig': 'signal' };   /* v1.9.34 forming signals = Live signals lock */", f=V)
v = rep(v, "    if (url.pathname === '/api/plus') return send(res, ",
        "    if (url.pathname === '/api/fsig') return send(res, 200, FL.pubPayload());   // v1.9.34 📒 forming signals\n    if (url.pathname === '/api/plus') return send(res, ", f=V)
wr(V, v)

# ── push text (ntfy) + service worker
P = 'lib/push.js'; p = rd(P)
p = rep(p, "  if (i.gs) return { t: i.title, b: i.body, tags: 'dart', p: i.p || 4 };",
        "  if (i.gs) return { t: i.title, b: i.body, tags: 'dart', p: i.p || 4 };\n  if (i.fsig) return { t: i.title, b: i.body, tags: 'ledger', p: i.p || 4 };   // v1.9.34 forming signals", f=P)
p = rep(p, "console.log(`[push] ${info.brief ? 'DAILY BRIEFING' : ", "console.log(`[push] ${info.fsig ? 'FORMING SIGNAL ' + info.dir + ' ' + info.sym : info.brief ? 'DAILY BRIEFING' : ", f=P)
wr(P, p)
W = 'public/sw.js'; w = rd(W)
w = rep(w, "      else if (s && s.gs) {", "      else if (s && s.fsig) { title = s.title || '📒 Forming signal'; body = s.body || ''; tag = s.id || 'fsig'; url = '/?tab=signal'; }   // v1.9.34\n      else if (s && s.gs) {", f=W)
w = rep(w, 'sentinel-fxprime-v1-9-34-tap', 'sentinel-fxprime-v1-9-34-fsig', f=W)
wr(W, w)

# ── app.js: owner cTrader card text + the Forming signals box
A = 'public/app.js'; a = rd(A)
a = rep(a, "const dm = F.demo, demoOk = c.connected && c.env === 'demo', fOn = !!(c.cfg && c.cfg.formOn);",
        "const dm = F.demo, demoOk = c.connected && (c.env === 'demo' || !!(c.cfg && c.cfg.allowLive)), fOn = !!(c.cfg && c.cfg.formOn), fLive = c.env === 'live';", f=A)
a = rep(a, "🤖 Forming auto-trade · <span style=\"color:#27ed60\">DEMO only</span><br><small class=\"mut\" style=\"font-weight:400\">sends each paper entry to your connected cTrader DEMO account · uses your max loss $ and max open</small>",
        "🤖 Forming auto-trade · <span style=\"color:${fLive ? '#ff8a8a' : '#27ed60'}\">${fLive ? 'LIVE account' : 'DEMO account'}</span><br><small class=\"mut\" style=\"font-weight:400\">sends each published 📒 forming signal to your connected cTrader account · uses your max loss $, max open and daily / total loss stops · pauses with the safety switch</small>", f=A)
a = rep(a, "${demoOk ? (fOn ? '✅ ON — forming entries go to your DEMO account.' : 'OFF.') : c.connected ? '🔒 A LIVE account is connected — forming trades are blocked. Switch cTrader to your DEMO account to use this.' : 'Connect cTrader (a DEMO account) above to use this.'} Never sent to a LIVE account.",
        "${demoOk ? (fOn ? (fLive ? '🔴 ON — forming signals are traded with REAL money on your LIVE account.' : '✅ ON — forming signals go to your DEMO account.') : 'OFF.') : c.connected ? '🔒 A LIVE account is connected and “Allow a LIVE account” is off — forming trades are blocked.' : 'Connect cTrader above to use this.'} Members never auto-trade forming signals.", f=A)
a = rep(a, "if (v && !confirm('Send forming paper entries to your cTrader DEMO account?\\n\\nThe 2-year test LOST money with this rule. Demo only — never a live account.')) return; try { await ctCall('settings', { formOn: v }); toast(v ? 'Forming auto-trade ON (demo)' : 'Forming auto-trade OFF'); }",
        "if (v && !confirm((OW && OW.ct && OW.ct.env === 'live' ? 'REAL MONEY: send every forming signal to your LIVE cTrader account?' : 'Send every forming signal to your cTrader DEMO account?') + '\\n\\nThe 2-year test LOST money with this rule (91% wins, −50R): one loss wipes many small wins.')) return; try { await ctCall('settings', { formOn: v }); toast(v ? 'Forming auto-trade ON' : 'Forming auto-trade OFF'); }", f=A)
a = a + open(os.path.join(H, 'fsig_client.js'), encoding='utf-8').read()
wr(A, a)

# ── John knows about it
B = 'lib/aibot.js'; b = rd(B)
b = rep(b, "  signal: 'SIGNALS SCREEN: each card",
        "  signal: 'SIGNALS SCREEN: at the top 📒 FORMING SIGNALS (v1.9.34: forming plans at Quality 70+ and 80% ready with safety checks pass become signals — entry at market, SL, TP1 only, close all at TP1; their own record; small target vs full stop so one loss wipes many wins; a safety switch pauses them if the win rate drops under 94% after 20 trades). Below that each card", f=B)
wr(B, b)
# ── John: after an instant open, Send is NOT locked while the guide loads (a second command works at once); a newer command makes the old guide reply stale
A = 'public/app.js'; a = rd(A)
a = rep(a, "if (preNav) jGuide({ a: '✅ ' + preNav.label + (preNav.sym ? ' · ' + preNav.sym : '') + ' is open. ⏳ ' + NM() + ' is getting your guide…', go: preNav }, opt); }",
        "if (preNav) jGuide({ a: '✅ ' + preNav.label + (preNav.sym ? ' · ' + preNav.sym : '') + ' is open. ⏳ ' + NM() + ' is getting your guide…', go: preNav }, opt); }  const jSeq = (window.__jSeq = (window.__jSeq || 0) + 1), jStale = () => window.__jSeq !== jSeq;", f=A)
a = rep(a, "    $j('#jhQ').value = ''; busy = true; $j('#jhS').disabled = true;\n    const past = hist",
        "    $j('#jhQ').value = ''; if (!preNav) { busy = true; $j('#jhS').disabled = true; }\n    const past = hist", f=A)
a = rep(a, "if (j.lang && j.lang !== lang) setLang(j.lang); if (preNav) jGuide(j.go ?", "if (j.lang && j.lang !== lang) setLang(j.lang); if (preNav && jStale()) { } else if (preNav) jGuide(j.go ?", f=A)
a = rep(a, "if (voiceOn && !opt.vm) setTimeout(() => speak(j.a), 150); }\n      else { if (preNav) jGuide(", "if (voiceOn && !opt.vm && !(preNav && jStale())) setTimeout(() => speak(j.a), 150); }\n      else { if (preNav && !jStale()) jGuide(", f=A)
a = rep(a, "    busy = false; $j('#jhS').disabled = false; hist = hist.slice(-30); LS('johnHist'", "    if (!preNav) { busy = false; $j('#jhS').disabled = false; } hist = hist.slice(-30); LS('johnHist'", f=A)
wr(A, a)
print('v1.9.34 part B patched')
