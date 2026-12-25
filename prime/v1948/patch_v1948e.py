# v1.9.48 part E: 🛰 JARVIS WATCH (automatic, every 2 min, every signal + forming plan) + automatic hourly Super AI briefing. Run after a+b+c+d.
import os, shutil
B = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(B, '..', 'app', 'src')
shutil.copy(os.path.join(B, 'watch.js'), os.path.join(A, 'lib', 'watch.js'))
p = os.path.join(A, 'server.js'); s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)
rep("async function saiRoute(req, res, who) {", r"""// v1.9.48 🛰 JARVIS WATCH — every open signal and building Forming plan, checked by itself every 2 minutes
const WATCH = require('./lib/watch')({ load, save, isdOne, priceOf, BY, calendar: () => news.calendar || [], sendOwner: x => { try { Push.sendOwner(x); } catch (e) { } }, log: m => console.log(m),
  items: () => { const L = [], now = Date.now();
    try { for (const s of signals) if (!s.bt && isOpen(s)) L.push({ key: 'S:' + (s.id || s.sym + s.t), kind: 'PRIME SIGNAL', sym: s.sym, d: s.d, entry: s.entry, sl: s.sl, tp: s.tps ? s.tps[0] : null, open: true, pub: true }); } catch (e) { }
    try { for (const t of (FL._L().paper || [])) { if (!t.pub) continue; if (!t.end) L.push({ key: 'F:' + t.id, kind: 'FORMING SIGNAL', sym: t.sym, d: t.d, entry: t.entry, sl: t.sl, tp: t.tp, open: true, pub: true }); else if (t.R != null) WATCH.recResult('F:' + t.id, t.R); } } catch (e) { }
    try { for (const t of (EDGE._st.trades || [])) { if (t.test) continue; if (t.st === 'open') L.push({ key: 'E:' + t.id, kind: 'PRIME X ' + (t.type === 'LONE' ? 'LONE GAP' : 'DAILY FADE'), sym: t.sym, d: t.d, entry: t.entry, sl: t.slNow || t.sl, tp: t.tp || null, open: true, pub: false }); else if (t.r != null) WATCH.recResult('E:' + t.id, t.r); } } catch (e) { }
    try { for (const x of (PLUS._st.list || [])) { if (x.status === 'OPEN') L.push({ key: 'P:' + x.id, kind: 'PRIME X PLUS', sym: x.sym, d: x.d, entry: x.entry, sl: x.sl, tp: x.tp, open: true, pub: false }); else if (x.r != null) WATCH.recResult('P:' + x.id, x.r); } } catch (e) { }
    try { for (const m of (formingPayload().markets || [])) { const f = m.f, pl = f && f.plan; if (!f || !pl || !f.d || ['closed', 'off', 'go'].includes(f.stage)) continue; const pct = +(f.pct || pl.progress || 0); if (pct < 50) continue;
        L.push({ key: 'FP:' + m.sym + '|' + f.d, kind: 'FORMING PLAN', sym: m.sym, d: f.d, entry: +pl.entry, sl: +pl.sl, tp: pl.tps && pl.tps[0] != null ? +pl.tps[0] : null, open: false, pct, pub: true }); } } catch (e) { }
    return L; } });
WATCH.start(); PX2.setWatch(x => WATCH.check(x, Date.now()));
// the Super AI explains every grade change by itself
const saiWatchAi = async (x, w) => { const q = `🛰 JARVIS WATCH graded this ${x.kind} ${w.lvl.toUpperCase()}: ${x.d > 0 ? 'BUY' : 'SELL'} ${x.sym}${x.entry != null ? ' entry ' + x.entry : ''}${x.sl != null ? ' SL ' + x.sl : ''}${x.tp != null ? ' TP ' + x.tp : ''}${x.pct ? ' (plan ' + x.pct + '% built)' : ''}.\nFactors found in the live data:\n${w.F.map(f => '- [' + f.lvl + '] ' + f.t).join('\n')}\nIn under 80 words: what these mean for it, what to watch next, and the options (never order to close or open).\n\nLIVE DATA:\n${px2AiCtx(x.sym, 'owner', true)}`;
  const r = await COUNCIL.ask(SAI_SYS, q, false); return r.answer.name + ': ' + r.answer.text; };
// 🧠 automatic Super AI briefing every hour (no button needed) — member-safe data, shown to everyone with PRIME X II
async function saiBrief() { try { saiWarm(); const q = 'Write the hourly JARVIS BRIEFING. 1) The 3 best opportunities across ALL markets right now (A/B zones with price at them, Wyckoff Phase C/D, Forming signals and plans), each with side, level to watch, why, and what cancels it. 2) The biggest risk in the next hours (news, crowded trades). Short.';
    const r = await COUNCIL.ask(SAI_SYS, `${q}\n\nLIVE DATA:\n${px2AiCtx('XAUUSD', 'member', false)}`, false); SAI.brief = { at: Date.now(), by: r.answer.name, model: r.answer.model, text: r.answer.text }; save('sai-brief.json', SAI.brief); } catch (e) { SAI.briefErr = String(e.message || e).slice(0, 120); } }
SAI.brief = load('sai-brief.json', null); setTimeout(() => { saiBrief(); setInterval(saiBrief, 60 * 60e3).unref?.(); }, 7 * 60e3).unref?.();
async function saiRoute(req, res, who) {""")
rep("const WATCH = require('./lib/watch')({ load, save, isdOne, priceOf, BY,", "const WATCH = require('./lib/watch')({ load, save, isdOne, priceOf, BY, ai: (x, w) => saiWatchAi(x, w),")
rep("send(res, 200, PX2.payload(req.who === 'owner'))", "send(res, 200, Object.assign(PX2.payload(req.who === 'owner'), { watch: WATCH.payload(req.who === 'owner'), brief: SAI.brief || null }))")
open(p, 'w').write(s); print('PATCHED E OK')
