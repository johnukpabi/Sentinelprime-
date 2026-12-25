# v1.9.67 — 🔒 STRICT signals for the Nine Agents. Apply on a clean v1.9.66 tree.
import re
B = '/home/user/prime/app/src/'
def rd(p): return open(B + p, encoding='utf-8').read()
def wr(p, s): open(B + p, 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1):
    c = s.count(a); assert c == n, ('count', c, a[:90]); return s.replace(a, b)
ST = open('/home/user/prime/v1952/strict_cfg.js', encoding='utf-8').read().strip()

s = rd('sp/desk.js')
s = rep(s, "module.exports = function create({ dataDir, notify, log = console.log, onSignal }) {",
           "module.exports = function create({ dataDir, notify, log = console.log, onSignal, gate }) {")
# strict gate lives next to the signal code
s = rep(s, "  function sig(kind, x, extra) {", ST + "\n  function sig(kind, x, extra, pr) {")
s = rep(s, """      if (kind === 'open') { const d = new Date(Date.now() + H).toISOString().slice(0, 10); if (!S.sigDay || S.sigDay.d !== d) S.sigDay = { d, n: {} };
        const n = S.sigDay.n[x.sym] || 0; if (n >= SIGMAX) { x.sig = false; ev(x.agent, `📵 signal for ${x.sym} not sent (max ${SIGMAX} per market per day) · trade kept on paper`); return; }
        S.sigDay.n[x.sym] = n + 1; x.sig = true; }""",
"""      if (kind === 'open') { const d = new Date(Date.now() + H).toISOString().slice(0, 10); if (!S.sigDay || S.sigDay.d !== d) S.sigDay = { d, n: {} };
        const n = S.sigDay.n[x.sym] || 0, v = strictCheck(x, pr || {}); if (n >= STRICT.perDay) v.no.unshift(`already ${n} signal today on ${x.sym} (max ${STRICT.perDay})`);
        x.chk = v.ok.slice(0, 8);
        if (v.no.length) { x.sig = false; S.held = [{ at: Date.now(), agent: x.agent, sym: x.sym, side: x.side, why: v.no.slice(0, 3) }].concat(S.held || []).slice(0, 40); ev(x.agent, `🔒 not a signal (strict): ${v.no.slice(0, 2).join(' · ')} — kept on paper`); return; }
        S.sigDay.n[x.sym] = n + 1; x.sig = true; ev(x.agent, `📡 STRICT SIGNAL sent: ${x.side > 0 ? 'BUY' : 'SELL'} ${x.sym} · ${v.ok.length} checks passed`, 'g'); }""")
s = rep(s, "    sig('open', p);\n    save(); return p;", "    sig('open', p, null, pr);\n    save(); return p;")
# card shows the checks it passed
s = rep(s, "ai: p.ai ? { mode: p.ai.mode, conf: p.ai.conf, why: p.ai.why } : null, now: q ? q.mid : null,",
           "ai: p.ai ? { mode: p.ai.mode, conf: p.ai.conf, why: p.ai.why } : null, chk: p.chk || [], now: q ? q.mid : null,")
s = rep(s, "trailPct: p.trailPct || 0 };", "trailPct: p.trailPct || 0, chk: p.chk || [] };")
# signals(): strict rules, held-back list, honest comparison with the whole desk
s = rep(s, "brief: S.brief ? { text: S.brief.text, regime: S.brief.regime, at: S.brief.at, ai: S.brief.ai } : null,",
           "brief: S.brief ? { text: S.brief.text, regime: S.brief.regime, at: S.brief.at, ai: S.brief.ai } : null, strict: STRICT_RULES, held: (S.held || []).slice(0, 25), desk: (() => { const x = S.closed.filter(c => STRICT.agents[c.agent]); return { n: x.length, w: x.filter(c => c.r > 0).length, r: +x.reduce((a, c) => a + c.r, 0).toFixed(2) }; })(), test: STRICT_TEST,")
s = rep(s, "running, ai: AI.status().provider, maxPerDay: SIGMAX }; }", "running, ai: AI.status().provider, maxPerDay: STRICT.perDay }; }")
s = rep(s, "return { v: 'SP 1.2 hybrid + signals',", "return { v: 'SP 1.3 hybrid + strict signals', held: (S.held || []).slice(0, 25), strict: STRICT_RULES,")
wr('sp/desk.js', s)

# page.html note
h = rd('sp/page.html')
h = rep(h, "<b style=\"color:#19e6a1\">📡 Every trade here is sent to Sentinel Prime as a signal</b>", "<b style=\"color:#19e6a1\">📡 🔒 STRICT: only trades that pass every strict check are sent to Sentinel Prime as signals</b>")
h = rep(h, "Max 5 per market per day.", "Max 1 per market per day. All other trades stay here on paper (see log: 🔒 not a signal).")
wr('sp/page.html', h)

# server.js: news gate from Prime's calendar (−40 min / +30 min around High events)
v = rd('server.js')
v = rep(v, "let SP = null; try { SP = require('./sp/desk')({ dataDir: DATA, onSignal: spSignal, notify:",
"""function spNewsGate(sym, cls) {   /* v1.9.67 strict: no Nine Agents signal from 40 min before to 30 min after a High-impact event */
  try { const now = Date.now(), cc = cls === 'fx' ? [sym.slice(0, 3), sym.slice(3, 6)] : ['USD'];
    const e = (news.calendar || []).find(x => x.impact === 'High' && cc.includes(x.country) && x.t > now - 30 * 60e3 && x.t < now + 40 * 60e3);
    return e ? `🔴 high-impact news ${e.country} ${String(e.title || '').slice(0, 40)}` : null; } catch (e) { return null; } }
let SP = null; try { SP = require('./sp/desk')({ dataDir: DATA, onSignal: spSignal, gate: spNewsGate, notify:""")
v = rep(v, "title = `🛡 NINE AGENTS · ${side} ${s.sym}`; body = `${ag} · Entry", "title = `🛡 NINE AGENTS 🔒 STRICT · ${side} ${s.sym}`; body = `${ag} · Entry")
wr('server.js', v)

# app UI
a = rd('public/app.js')
mk = '/* v1.9.66 🛡 NINE AGENTS · SIGNALS'; assert a.count(mk) == 1
a = a[:a.index(mk)] + open('/home/user/prime/v1952/nine_ui2.js', encoding='utf-8').read()
wr('public/app.js', a)
print('patched v1.9.67')
