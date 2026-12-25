# v1.9.52: Forming plan HOLD 1 h (owner Nov 15 16:46 "stop changing price … wait one hr or it closes on sl … if it is changing direction give warning"). Display only — signals, auto-trade and tests untouched. Run after a..f.
import os
B = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(B, '..', 'app', 'src')
def P(fn):
    p = os.path.join(A, fn); return p, open(p).read()
def rep(s, a, b, n=1):
    assert s.count(a) == n, (a[:80], s.count(a)); return s.replace(a, b)
p, s = P('server.js')
s = rep(s, "const FORM_PLAN_LOCK_MS = 15 * 60e3;", "const FORM_PLAN_LOCK_MS = 15 * 60e3, FORM_PLAN_HOLD_MS = 60 * 60e3;   // v1.9.52: plan levels held 1 hour (re-priced only at a 15m close after the hour)")
# remember WHY the plan ended (SL / target) and show nothing new until the next 15m close
s = rep(s, "function markFormPlanReset(sym, now) {\n  if (!formPlanLocks[sym] || !formPlanLocks[sym].reset) { formPlanLocks[sym] = { reset: true, resetAt: now }; saveFormPlanLocks(); }\n}",
"function markFormPlanReset(sym, now, why) {\n  if (!formPlanLocks[sym] || !formPlanLocks[sym].reset) { const old = formPlanLocks[sym] && formPlanLocks[sym].plan; formPlanLocks[sym] = { reset: true, resetAt: now, why: why || null, old: old ? { side: old.side, d: old.d, entry: old.entry, sl: old.sl } : null }; saveFormPlanLocks(); }\n}")
s = rep(s, "    if ((lock && lock.plan) || (form && form.plan)) markFormPlanReset(sym, now);\n    return null;\n  }\n  if (lock && lock.reset && !(form && form.plan)) return null;",
"    if ((lock && lock.plan) || (form && form.plan)) { let why = null; try { const lp = lock && lock.plan; if (lp && Number.isFinite(livePrice)) why = (lp.d === 1 ? livePrice <= lp.sl : livePrice >= lp.sl) ? 'SL' : 'TP'; } catch (e) { } markFormPlanReset(sym, now, why); }\n    return null;\n  }\n  if (lock && lock.reset && !(form && form.plan)) return null;\n  if (lock && lock.reset && now < nextFormPlanClose(lock.resetAt + 1)) return null;   /* closed on SL/target: a new plan can only start at the next 15m close */")
s = rep(s, "  if (lock && lock.plan && now < lock.refreshAt) return { ...lock.plan, locked: true, lockUntil: lock.refreshAt };",
"""  if (lock && lock.plan && now < lock.refreshAt) {   /* held: levels never move; a direction change only raises a WARNING */
    const raw1 = form && form.plan, fl = raw1 && (raw1.d === 1 || raw1.d === -1) && raw1.d !== lock.plan.d ? raw1.d : null;
    if (fl && !lock.flipAt) { lock.flipAt = now; saveFormPlanLocks(); } else if (!fl && lock.flipAt) { lock.flipAt = 0; saveFormPlanLocks(); }
    return { ...lock.plan, locked: true, lockUntil: lock.refreshAt, flip: fl, flipAt: fl ? lock.flipAt : null };
  }""")
s = rep(s, "  const refreshAt = sameSetup ? nextFormPlanClose(now + 1) : nextFormPlanClose(Math.max(startAt + FORM_PLAN_LOCK_MS, now + 1));",
           "  const refreshAt = nextFormPlanClose(now + FORM_PLAN_HOLD_MS);   /* v1.9.52: 1 hour hold, ends at a 15m close */")
# PRIME X II set-ups: always use the HELD plan's own direction + carry the warning
s = rep(s, "add({ lane: 'strong', key: 'FP:' + m.sym + '|' + f.d, sym: m.sym, d: f.d, entry: +pl.entry,",
           "add({ lane: 'strong', key: 'FP:' + m.sym + '|' + (pl.d || f.d), sym: m.sym, d: pl.d || f.d, flip: pl.flip || null, lockUntil: pl.lockUntil || null, entry: +pl.entry,")
s = rep(s, "const inf = PX2.info(m.sym, f.d, 'H4'), zOk", "const inf = PX2.info(m.sym, pl.d || f.d, 'H4'), zOk")
s = rep(s, "add({ lane: 'plus', key: 'PF:' + f.sym + '|' + f.d, sym: f.sym, d: f.d,",
           "const fmr = FM.find(r0 => r0.sym === f.sym), fpl = fmr && fmr.f && fmr.f.plan; add({ lane: 'plus', key: 'PF:' + f.sym + '|' + f.d, sym: f.sym, d: f.d, flip: fpl && fpl.d === f.d ? fpl.flip || null : null, lockUntil: fpl ? fpl.lockUntil || null : null,")
open(p, 'w').write(s)
p, s = P('public/app.js')
s = rep(s, "const holdTxt = p => p.locked && p.lockUntil ? `🔒 Levels held until ${new Date(p.lockUntil).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' })} WAT — they can only change at a 15-minute candle close (:00 :15 :30 :45), and only if the setup is still there.`",
"const holdTxt = p => p.locked && p.lockUntil ? `${p.flip ? `<b style=\"color:#ffb020\">⚠️ DIRECTION CHANGED — Forming now points ${p.flip === 1 ? '▲ BUY' : '▼ SELL'}. These held ${p.d === 1 ? 'BUY' : 'SELL'} levels are weak: do not enter.</b><br>` : ''}🔒 Levels held 1 hour, until ${new Date(p.lockUntil).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' })} WAT. They do not move before then. If price hits the stop (or target) first, the plan closes.`")
open(p, 'w').write(s)
print('PATCHED 52 OK')
