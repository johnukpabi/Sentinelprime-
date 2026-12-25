# v1.9.55 🏆 SUPER SIGNAL — apply on a CLEAN 53e unpack (prime/app/src). Copies src55/super.js, wires server + members + UI.
import os, shutil, sys
R = '/home/user/prime/app/src/'; SRC = '/home/user/prime/v1952/src55/'
def rep(path, a, b, n=1):
    s = open(R + path).read(); c = s.count(a)
    assert c == n, f'{path}: expected {n} got {c} for: {a[:90]}'
    open(R + path, 'w').write(s.replace(a, b))
shutil.copy(SRC + 'super.js', R + 'lib/super.js')
# members: new per-member key (owner grants it; locked until then)
rep('lib/members.js', "  { k: 'isd', label: '🏦 PRIME X II (Institutional S&D)', open: false },",
    "  { k: 'isd', label: '🏦 PRIME X II (Institutional S&D)', open: false },\n  { k: 'super', label: '🏆 SUPER SIGNAL', open: false },   // v1.9.55 owner-only grant")
S = 'server.js'
rep(S, "  onPub: t => { const a = BY[t.sym]; const dp = a ? a.dp : (t.dp || 5), x = n => +(+n).toFixed(dp);   /* v1.9.34 📒 FORMING SIGNAL → every phone */",
       "  onPub: t => { const a = BY[t.sym]; const dp = a ? a.dp : (t.dp || 5), x = n => +(+n).toFixed(dp);   /* v1.9.34 📒 FORMING SIGNAL → every phone */\n    setImmediate(() => { try { SUPER.onSignal('F', { id: t.id, sym: t.sym, d: t.d, entry: t.entry, sl: t.sl, tp: t.tp, q: t.q, dp }); } catch (e) { console.error('[super F]', e.message); } });   /* v1.9.55 🏆 */")
rep(S, "  onPubClose: t => { const a = BY[t.sym]; const dp = a ? a.dp : (t.dp || 5);",
       "  onPubClose: t => { const a = BY[t.sym]; const dp = a ? a.dp : (t.dp || 5); try { SUPER.onClose('F', t.id, t.R, t.exit, t.why); } catch (e) { }   /* v1.9.55 🏆 */")
rep(S, "function plusEmit(type, g, a) {\n",
       "function plusEmit(type, g, a) {\n  try { if (type === 'signal') SUPER.onSignal('P', { id: g.id, sym: g.sym, d: g.d, entry: g.entry, sl: g.sl, tp: g.tp, q: g.pq, dp: g.dp != null ? g.dp : a.dp }); else if (type === 'closed') SUPER.onClose('P', g.id, g.r, g.exitPx, g.status); } catch (e) { }   /* v1.9.55 🏆 */\n")
anchor = "setInterval(() => { try { WYW.track(); } catch (e) { } }, 120e3).unref?.();\n"
block = anchor + r"""// v1.9.55 🏆 SUPER SIGNAL — every Prime engine in one goal (highest win rate that stays positive). Alerts: owner + members the owner gave 🏆 SUPER AND push alerts. Never auto-traded.
const SUPER = require('./lib/super')({ load, save, S, isdOne, priceOf, log: m => console.log(m),
  markets: () => ON().filter(a => a.cls !== 'synthetic' && a.src !== 'deriv' && S[a.sym] && S[a.sym].snap),
  calendar: () => news.calendar || [], forming: () => formingPayload(), plusList: () => (PLUS._st && PLUS._st.list) || [], edgeList: () => EDGE._st.trades || [],
  px2: () => PX2.payload(true), wyw: () => WYW.payload(false), money: sym => isdMoney(sym),
  send: (k, s) => { try { const f = v => (+v).toFixed(s.dp), buy = s.d > 0, el = s.tier === 'ELITE';
    const title = k === 'signal' ? `${el ? '👑 ELITE' : '🏆'} SUPER SIGNAL · ${buy ? '🟢 BUY' : '🔴 SELL'} ${s.sym} · ⛔ SL ${f(s.sl)}` : `${s.R > 0 ? '✅' : '❌'} SUPER ${s.side} ${s.sym} · ${s.why} · ${s.R >= 0 ? '+' : ''}${(+s.R).toFixed(2)}R`;
    const body = k === 'signal' ? `🕒 Released ${watHM(s.at)} WAT\nEntry ${f(s.entry)} · 🎯 TP ${f(s.tp)} · ⛔ SL ${f(s.sl)}\nFrom ${s.src === 'F' ? '📒 Forming' : '💎 Plus'} Q${s.q} + every Super check passed (quality, no opposite zone, no big news${el ? ', zone + volume with it' : ''}). Small target, full stop: small lots, keep the stop loss.` : `Closed at ${s.exit != null ? f(s.exit) : '—'}. Every Super result is counted in the record.`;
    const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['super', 'alerts'])])];
    Push.sendTo({ super: true, go: 'super', tag: 'trophy', p: 5, id: s.id + (k === 'signal' ? '' : '-x'), sym: s.sym, title, body }, eps, owner.topic).catch(() => {}); say('SUPER', title, s.sym, k === 'signal' || s.R > 0 ? 'ok' : 'warn'); } catch (e) { console.error('[super push]', e.message); } },
  ai: async s => { const q = `A 🏆 SUPER SIGNAL just fired: ${s.side} ${s.sym} entry ${s.entry} SL ${s.sl} TP ${s.tp} (from ${s.src === 'F' ? 'Forming' : 'Plus'} Q${s.q}). Checks: ${(s.chk || []).concat(s.el || []).map(c => c.l + ' ' + (c.ok ? 'yes' : 'no') + ' (' + c.txt + ')').join('; ')}. In 2 short plain-English sentences: the main reason it can work and the main risk. No guarantees, no hype.`;
    const r = await COUNCIL.ask(SAI_SYS, q, false); return r && r.answer ? r.answer.name + ': ' + r.answer.text : null; } });
setInterval(() => { try { SUPER.boardStep(); } catch (e) { } }, 20e3).unref?.();
setInterval(() => { try { SUPER.track(); } catch (e) { } }, 600e3).unref?.();
"""
rep(S, anchor, block)
rep(S, "  if (p.startsWith('/api/px2') && !MB.has(m, 'isd')) {",
       "  if (p === '/api/super' && !MB.has(m, 'super')) { send(res, 403, { error: '🔒 SUPER SIGNAL is locked by the owner', locked: 'super' }); return true; }   // v1.9.55\n  if (p.startsWith('/api/px2') && !MB.has(m, 'isd')) {")
rep(S, "    if (url.pathname === '/api/px2') return req.who === 'owner'",
       "    if (url.pathname === '/api/super') return req.who === 'owner' || req.who === 'member' ? send(res, 200, SUPER.payload(req.who === 'owner')) : send(res, 403, { error: 'Locked', locked: 'super' });   // v1.9.55 🏆\n    if (url.pathname === '/api/px2') return req.who === 'owner'")
# UI: members menu + super dashboard IIFE at the end of app.js
A = 'public/app.js'
rep(A, "    const T = [['signal', 'Setups'], ", "    const T = [['super', '🏆 SUPER SIGNAL'], ['signal', 'Setups'], ")
s = open(R + A).read(); s = s.rstrip('\n') + '\n' + open(SRC + 'super_ui.js').read(); open(R + A, 'w').write(s)
print('55 applied')
