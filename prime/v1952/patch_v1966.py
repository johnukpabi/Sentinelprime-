# v1.9.66 — 🛡 NINE AGENTS send signals inside Sentinel Prime (cards + phone alerts). Apply on a clean v1.9.65 tree.
import re, sys
B = '/home/user/prime/app/src/'
def rd(p): return open(B + p, encoding='utf-8').read()
def wr(p, s): open(B + p, 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1):
    c = s.count(a)
    assert c == n, ('count', c, a[:90])
    return s.replace(a, b)

# ---------- sp/desk.js ----------
s = rd('sp/desk.js')
s = rep(s, "module.exports = function create({ dataDir, notify, log = console.log }) {",
           "module.exports = function create({ dataDir, notify, log = console.log, onSignal }) {")
s = rep(s, "  function escalate(kind, text) {",
"""  /* v1.9.66 SIGNALS: every trade the desk takes is published to Sentinel Prime as a signal (owner rule: max 5 per market per day, never forced) */
  const SIGMAX = 5;
  const dpOf = v => { const a = Math.abs(+v || 0); return a >= 1000 ? 1 : a >= 10 ? 3 : a >= 0.1 ? 5 : 6; };
  function sigView(p, extra) { const a = AGENTS[p.agent] || {}, q = px[p.sym];
    return { id: p.id, agent: p.agent, name: a.name, icon: a.icon, role: a.role, sym: p.sym, cls: p.cls, side: p.side, entry: p.entry, sl: p.sl, slNow: p.slNow != null ? p.slNow : p.sl, tp: p.tp || null,
      exit: p.exit != null ? p.exit : null, at: p.opened, end: p.closed || null, maxH: p.maxH || null, r: p.r != null ? p.r : null, why: p.why || null, note: p.note || '', trail: p.trailPct || 0, zx: !!p.zx,
      ai: p.ai ? { mode: p.ai.mode, conf: p.ai.conf, why: p.ai.why } : null, now: q ? q.mid : null, dp: dpOf(p.entry), extra: extra || null, pair: !!p.pair, hedge: !!p.hedge, limit: !!p.limit }; }
  function sig(kind, x, extra) {
    try {
      if (kind === 'open') { const d = new Date(Date.now() + H).toISOString().slice(0, 10); if (!S.sigDay || S.sigDay.d !== d) S.sigDay = { d, n: {} };
        const n = S.sigDay.n[x.sym] || 0; if (n >= SIGMAX) { x.sig = false; ev(x.agent, `📵 signal for ${x.sym} not sent (max ${SIGMAX} per market per day) · trade kept on paper`); return; }
        S.sigDay.n[x.sym] = n + 1; x.sig = true; }
      else if (!x.sig) return;
      if (onSignal) onSignal(kind, sigView(x, extra));
    } catch (e) { log('[SP] signal ' + e.message); } }
  function signals() {
    const live = S.positions.filter(p => p.sig).map(p => { const v = sigView(p), risk = Math.abs(p.entry - p.sl) || 1e-12; v.live = v.now != null ? +(p.side * (v.now - p.entry) / risk).toFixed(2) : null; return v; });
    const all = S.closed.filter(c => c.sig), rec = {};
    for (const k of ['hugo', 'bella', 'mike', 'victor', 'ola', 'azeez']) { const x = all.filter(c => c.agent === k); rec[k] = { name: AGENTS[k].name, icon: AGENTS[k].icon, role: AGENTS[k].role, n: x.length, w: x.filter(c => c.r > 0).length, r: +x.reduce((a, c) => a + c.r, 0).toFixed(2), open: live.filter(v => v.agent === k).length, note: (S.agents[k] || {}).note || '' }; }
    return { v: 'SP signals 1', at: Date.now(), open: live, closed: all.slice(0, 60).map(c => sigView(c)), rec,
      tot: { n: all.length, w: all.filter(c => c.r > 0).length, r: +all.reduce((a, c) => a + c.r, 0).toFixed(2) },
      brief: S.brief ? { text: S.brief.text, regime: S.brief.regime, at: S.brief.at, ai: S.brief.ai } : null, kill: S.kill, halted: !!S.halted, nextRun: S.nextRun || null, running, ai: AI.status().provider, maxPerDay: SIGMAX }; }
  function escalate(kind, text) {""")
# open -> publish
s = rep(s, "    tell(`${AGENTS[pr.agent].name} opened ${p.side > 0 ? 'LONG' : 'SHORT'} ${p.sym}`, `@ ${fmt(entry)} SL ${fmt(p.sl)} TP ${p.tp ? fmt(p.tp) : '—'} (paper)`, false);\n    save(); return p;",
           "    tell(`${AGENTS[pr.agent].name} opened ${p.side > 0 ? 'LONG' : 'SHORT'} ${p.sym}`, `@ ${fmt(entry)} SL ${fmt(p.sl)} TP ${p.tp ? fmt(p.tp) : '—'} (paper)`, false);\n    sig('open', p);\n    save(); return p;")
# close -> keep levels + publish result
s = rep(s, "closed: Date.now(), pnl: +pnl.toFixed(2), r: +r.toFixed(2), why, note: p.note, ai: p.ai || null };",
           "closed: Date.now(), pnl: +pnl.toFixed(2), r: +r.toFixed(2), why, note: p.note, ai: p.ai || null, sl: p.sl, slNow: p.slNow != null ? p.slNow : p.sl, tp: p.tp || null, maxH: p.maxH || null, sig: !!p.sig, pair: p.pair || null, hedge: p.hedge || null, trailPct: p.trailPct || 0 };")
s = rep(s, "    if (p.agent === 'ola') olaCheck();\n    save(); return c;",
           "    if (p.agent === 'ola') olaCheck();\n    sig('close', c);\n    save(); return c;")
# trailing stop: remember it + one alert when the stop is in profit
s = rep(s, "      const age = now - p.opened, exitPx = p.side > 0 ? q.bid : q.ask;",
           "      p.slNow = stop; if (p.trailPct && !p.lockSent && p.side * (stop - p.entry) > 0) { p.lockSent = true; sig('lock', p, { stop }); }\n      const age = now - p.opened, exitPx = p.side > 0 ? q.bid : q.ask;")
s = rep(s, "  return { start, stop, payload, cmd, cycle,", "  return { start, stop, payload, signals, cmd, cycle,")
s = rep(s, "return { v: 'SP 1.1 hybrid',", "return { v: 'SP 1.2 hybrid + signals', sigDay: S.sigDay || null,")
wr('sp/desk.js', s)

# ---------- sp/page.html: say that the desk now publishes signals ----------
h = rd('sp/page.html')
if 'NINE AGENTS signals' not in h:
    h = rep(h, "<h2>🧠 HYBRID QUANT + AI</h2>", "<div class=\"card\" style=\"border-color:#0e5a43;margin-bottom:14px\"><b style=\"color:#19e6a1\">📡 Every trade here is sent to Sentinel Prime as a signal</b><div class=\"mut\" style=\"margin-top:4px\">Card in Prime → 🛡 NINE AGENTS signals + phone alert (entry, 🔒 stop move, result). Max 5 per market per day. Members only see it after you unlock 🛡 NINE AGENTS for them.</div></div><h2>🧠 HYBRID QUANT + AI</h2>")
    wr('sp/page.html', h)

# ---------- lib/members.js: new owner-granted section ----------
m = rd('lib/members.js')
m = rep(m, "  { k: 'super', label: '🏆 SUPER SIGNAL', open: false },",
           "  { k: 'super', label: '🏆 SUPER SIGNAL', open: false },\n  { k: 'nine', label: '🛡 NINE AGENTS (signals)', open: false },   // v1.9.66 owner-only grant (not in \"Unlock all\")")
wr('lib/members.js', m)

# ---------- server.js ----------
v = rd('server.js')
v = rep(v, "let SP = null; try { SP = require('./sp/desk')({ dataDir: DATA, notify:",
"""const SP_F = (x, dp) => x == null || !isFinite(x) ? '—' : (+x).toFixed(dp == null ? 5 : dp);
function spSignal(k, s) {   /* v1.9.66 🛡 NINE AGENTS → Prime signal alerts (owner + members the owner unlocked) */
  try {
    const side = s.side > 0 ? '🟢 BUY' : '🔴 SELL', dp = s.dp, ag = (s.icon || '🛡') + ' ' + (s.name || 'Agent');
    const exitTxt = s.tp != null ? SP_F(s.tp, dp) : s.pair || s.hedge ? 'pair exit' : 'agent exit';
    const aiTxt = s.ai ? (s.ai.mode === 'ai' ? '🧠 AI ' + s.ai.conf + '% agreed' : '⚙ quant only') : '⚙ quant';
    let title, body;
    if (k === 'open') { title = `🛡 NINE AGENTS · ${side} ${s.sym}`; body = `${ag} · Entry ${SP_F(s.entry, dp)} · SL ${SP_F(s.sl, dp)} · TP ${exitTxt} · ${aiTxt} · Zainab ✔`; }
    else if (k === 'lock') { title = `🔒 NINE AGENTS · ${s.sym} move stop`; body = `${ag}: move your stop to ${SP_F(s.extra && s.extra.stop, dp)} — it is now in profit.`; }
    else { title = `${s.r > 0 ? '✅' : '❌'} NINE AGENTS · ${s.sym} closed ${s.r >= 0 ? '+' : ''}${(+s.r || 0).toFixed(2)}R`; body = `${ag} · ${s.why || ''} · exit ${SP_F(s.exit, dp)}`; }
    const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['nine', 'alerts'])])];
    Push.sendTo({ nine: true, go: 'nine', tag: 'shield', p: k === 'open' ? 5 : 4, id: 'nine-' + s.id + '-' + k, sym: s.sym, title, body }, eps, owner.topic).catch(() => {});
  } catch (e) { console.error('[SP signal]', e.message); }
}
let SP = null; try { SP = require('./sp/desk')({ dataDir: DATA, onSignal: spSignal, notify:""")
v = rep(v, "  if (p === '/api/super' && !MB.has(m, 'super')) {",
           "  if (p === '/api/nine' && !MB.has(m, 'nine')) { send(res, 403, { error: '🔒 NINE AGENTS are locked by the owner', locked: 'nine' }); return true; }   // v1.9.66\n  if (p === '/api/super' && !MB.has(m, 'super')) {")
v = rep(v, "    if (url.pathname === '/api/private') {",
           "    if (url.pathname === '/api/nine') return req.who === 'owner' || req.who === 'member' ? (SP ? send(res, 200, { ...SP.signals(), owner: req.who === 'owner' }) : send(res, 503, { error: 'The Nine Agents desk is not running' })) : send(res, 403, { error: 'Locked', locked: 'nine' });   // v1.9.66 🛡 signals\n    if (url.pathname === '/api/private') {")
v = re.sub(r"(PRIME_VERSION\s*=\s*')[0-9.a-z]+(')", r"\g<1>1.9.66\2", v, count=1)
wr('server.js', v)

# ---------- public/sw.js: alert opens the section ----------
w = rd('public/sw.js')
w = rep(w, "      else if (s && s.fsig) {", "      else if (s && s.nine) { title = s.title || '🛡 NINE AGENTS'; body = s.body || ''; tag = s.id || 'nine'; url = '/?tab=nine'; }   // v1.9.66\n      else if (s && s.fsig) {")
wr('public/sw.js', w)

# ---------- public/app.js ----------
a = rd('public/app.js')
a = rep(a, "tab === 'agents' || tab === 'super' ? '' : (NAVMAP[tab] || 'home');", "tab === 'agents' || tab === 'super' || tab === 'nine' ? '' : (NAVMAP[tab] || 'home');")
a = rep(a, "const T = [['super', '🏆 SUPER SIGNAL'], ", "const T = [['super', '🏆 SUPER SIGNAL'], ['nine', '🛡 NINE AGENTS'], ")
a = rep(a, "&& (k !== 'isd' || m.feats.includes('isd'))) }", "&& (k !== 'isd' || m.feats.includes('isd')) && (k !== 'nine' || m.feats.includes('nine'))) }")
a = rep(a, "🛡 SENTINEL PRIVATE · Nine Agents</a>", "🛡 SENTINEL PRIVATE · Nine Agents desk</a>")
a = a.rstrip('\n') + '\n' + open('/home/user/prime/v1952/nine_ui.js', encoding='utf-8').read()
wr('public/app.js', a)
print('patched v1.9.66')
