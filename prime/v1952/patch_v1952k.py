# v1.9.52k — owner Nov 16 "Both 1 and 2": PRIME X / PRIME X II Forming signals fire ONLY when the FULL check passes
#   (every Signal-dashboard agent) + ⭐ strong 4H A/B zone + one of the 7 proven markets (deep test FULL_CHECK_TEST.md).
#   Full check on other markets / not in a zone → folded "watch only" box (tracked, never sent, never auto-traded).
#   Failing the full check → folded "did not pass" box (tracked). Nothing deleted. Best Set-ups still building → folded.
import sys
def load(p): return open(p).read()
def rep(s,a,b,n=1):
    c=s.count(a); assert c==n,(a[:70],c); return s.replace(a,b)
# ── lib/forming-log.js
p='app/src/lib/forming-log.js'; s=load(p)
s=rep(s,"  const open = v => L.paper.filter(t => !t.end && (v == null || (t.v || 'safe') === v));",
"  const open = v => L.paper.filter(t => !t.end && (v == null || (t.v || 'safe') === v));\n  let GATE = null;   /* v1.9.52k full check gate (set by the server) */\n  const gList = () => L.paper.filter(t => (t.v || 'safe') === 'safe' && (t.pub || !t.tier));   /* v1.9.52k safety switch judges what was really sent (+ the old record) */")
s=rep(s,"""      if (v === 'safe') {   /* v1.9.34 publish as a FORMING SIGNAL (+ owner's auto-trade) unless the safety switch paused them */
        const today = watDay(now), nDay = L.paper.filter(x => x.pub && x.sym === t.sym && watDay(x.at) === today).length;
        if (!L.sig || !L.sig.paused) {""",
"""      if (v === 'safe') {   /* v1.9.34 publish as a FORMING SIGNAL (+ owner's auto-trade) unless the safety switch paused them */
        let g = null; try { g = GATE ? GATE(t, f, m) : null; } catch (e) { console.error('formlog gate', e.message); g = { tier: 'watch', chk: [['gate error', false]] }; }
        if (g) { t.tier = g.tier; t.chk = g.chk; save(); }
        const today = watDay(now), nDay = L.paper.filter(x => x.pub && x.sym === t.sym && watDay(x.at) === today).length;
        if (g && g.tier !== 'strong') { t.watch = 1; save(); say('FORM', `🔍 ${t.sym} ${t.side} forming kept as WATCH ONLY (${g.tier === 'full' ? 'full check passed, not ⭐ zone / proven market' : 'full check not passed'}) · not sent`, t.sym, 'info'); }
        else if (!L.sig || !L.sig.paused) {""")
s=rep(s,"const s = summary(L.paper.filter(t => (t.v || 'safe') === 'safe'), 'R'); if (s.n < GUARD_N","const s = summary(gList(), 'R'); if (s.n < GUARD_N")
s=rep(s,"if (op === 'sigResume') { const sm = summary(L.paper.filter(t => (t.v || 'safe') === 'safe'), 'R');","if (op === 'sigResume') { const sm = summary(gList(), 'R');")
s=rep(s,"const pick = t => ({ id: t.id, sym: t.sym, side: t.side, d: t.d, fam: t.fam, q: t.q, pct: t.pct, at: t.at, entry: t.entry, sl: t.sl, tp: t.tp, dp: t.dp, end: t.end || null, exit: t.exit, why: t.why, R: t.R });",
"const pick = t => ({ id: t.id, sym: t.sym, side: t.side, d: t.d, fam: t.fam, q: t.q, pct: t.pct, at: t.at, entry: t.entry, sl: t.sl, tp: t.tp, dp: t.dp, end: t.end || null, exit: t.exit, why: t.why, R: t.R, tier: t.tier || null, chk: t.chk || null });")
s=rep(s,"""      open: P.filter(t => !t.end && t.pub).map(t => ({ ...pick(t), now: priceOf(t.sym) || null })),""",
"""      gate: L.gateSince ? { since: L.gateSince, rec: summary(all.filter(t => t.tier === 'strong' && t.pub), 'R'), recFull: summary(all.filter(t => t.tier === 'full'), 'R'), recRest: summary(all.filter(t => t.tier === 'watch'), 'R'), old: summary(all.filter(t => !t.tier), 'R'),
        full: P.filter(t => t.tier === 'full').slice(0, 25).map(t => ({ ...pick(t), now: t.end ? null : priceOf(t.sym) || null })), rest: P.filter(t => t.tier === 'watch').slice(0, 25).map(t => ({ ...pick(t), now: t.end ? null : priceOf(t.sym) || null })) } : null,   /* v1.9.52k */
      open: P.filter(t => !t.end && t.pub).map(t => ({ ...pick(t), now: priceOf(t.sym) || null })),""")
s=rep(s,"  return { scan, track, payload, pubPayload, ownerOp, guard, _L: () => L };",
"  function setGate(fn) { GATE = fn; if (!L.gateSince) { L.gateSince = Date.now(); save(); } }   /* v1.9.52k */\n  return { scan, track, payload, pubPayload, ownerOp, guard, setGate, _L: () => L };")
open(p,'w').write(s)
# ── server.js
p='app/src/server.js'; s=load(p)
s=rep(s,"title: `📒 FORMING SIGNAL · ${t.side === 'BUY' ? '🟢' : '🔴'} ${t.side} ${t.sym} · Q${t.q}`, body: `🕒 Released",
"title: `${t.tier === 'strong' ? '⭐ FULL CHECK · ' : ''}📒 FORMING SIGNAL · ${t.side === 'BUY' ? '🟢' : '🔴'} ${t.side} ${t.sym} · Q${t.q}`, body: `${t.tier === 'strong' ? '✅ Every agent passed + strong 4H zone + proven market\\n' : ''}🕒 Released")
s=rep(s,"setTimeout(() => setInterval(() => { try { if (S && Object.keys(S).length) FL.scan(formingPayload().markets); }",
r"""/* v1.9.52k FULL CHECK (owner Nov 16 "Both 1 and 2"). Deep test 2009-2026, 30 markets: Forming 32,553 · 91.4% · −830R; + full check −511R;
   + full check + 4H A/B zone on the 7 markets chosen on 2009-2019 → unseen 2020-2026: 83 · 96.4% · +1.7R (research/FULL_CHECK_TEST.md). */
const FC_MKTS = new Set(['AUDCAD', 'CADJPY', 'EURCHF', 'EURGBP', 'EURJPY', 'EURNZD', 'NZDJPY']);
function fullCheck(t, f) {
  const s = (f && f.setups && f.setups[0] && f.setups[0].s) || [], g = k => { const v = s.find(x => x[0] === k); return v ? v[1] : null; };
  const rev = t.fam === 'REVERSION', rv = f && f.rev;
  const chk = rev ? [['1H stretch ≥ 3 ATR', !!(rv && Math.abs(+rv.z) >= 3)], ['spread ≤ 3% of stop', !!(rv && rv.spreadOk)], ['no high-impact news', g('news') !== 0]]
    : [['Weekly + Daily agree', g('w1d1') === 1], ['4H + 1H trend agree', g('t4h') === 1 && g('t1h') === 1], ['SMC 1H break', g('smc1h') === 1], ['SMC 4H break', g('smc4h') === 1], ['London / New York session', g('session') === 1], ['spread ≤ 3% of stop', g('spread') === 1], ['no high-impact news', g('news') !== 0]];
  const full = chk.every(c => c[1]);
  let star = false; try { const v = isdOne(t.sym, 'H4', Date.now()), A = v && v.atr; if (A) star = (v.zones || []).some(x => x.d === t.d && x.st !== 'broken' && x.st !== 'dead' && /^[AB]/.test(x.grade || '') && t.entry >= x.bot - 0.5 * A && t.entry <= x.top + 0.5 * A); } catch (e) { }
  chk.push(['⭐ strong 4H A/B zone with it', star], ['proven market (1 of 7)', FC_MKTS.has(t.sym)]);
  return { tier: full && star && FC_MKTS.has(t.sym) ? 'strong' : full ? 'full' : 'watch', chk };
}
FL.setGate(fullCheck);
setTimeout(() => setInterval(() => { try { if (S && Object.keys(S).length) FL.scan(formingPayload().markets); }""")
open(p,'w').write(s)
# ── lib/px2.js deep-test facts
p='app/src/lib/px2.js'; s=load(p)
s=rep(s,"strong: { rule: '📒 Forming signal + 4H A/B Institutional S&D zone with it', train: '35 of 35 won', test: '11 of 11 won', base: 'all Forming plans in the same test: 91% win, lost money', floor: '≈ 93.5% (small sample)' },",
"strong: { rule: '📒 Forming + FULL check (every Signal-dashboard agent) + 4H A/B zone + 7 proven markets', train: '2009-2019: 221 trades · 98.2% · +9.2R', test: 'unseen 2020-2026: 83 trades · 96.4% · +1.7R', base: 'all Forming 2009-2026: 32,553 · 91.4% · −830R', floor: '≈ 96% · about 1 a month' },")
open(p,'w').write(s)
# ── public/app.js
p='app/src/public/app.js'; s=load(p)
s=rep(s,"""    const sig = JSON.stringify([FS.open, FS.done && FS.done.map(t => t.id + t.R), r, FS.sig, own, Math.floor(Date.now() / 60000)]);""",
"""    const GT = FS.gate || null, rg = GT ? GT.rec || {} : null;   /* v1.9.52k full check */
    const sig = JSON.stringify([FS.open, FS.done && FS.done.map(t => t.id + t.R), r, FS.sig, own, Math.floor(Date.now() / 60000), GT && [GT.rec, GT.recFull, GT.recRest, (GT.full || []).map(t => t.id + t.R), (GT.rest || []).map(t => t.id + t.R)]]);""")
s=rep(s,"""    const done = (FS.done || []).slice(0, 12).map(t =>""",
"""    const recT = x => x && x.n ? `${x.n} closed · ${x.wins} won (${x.win}%) · ${x.total >= 0 ? '+' : ''}${f5(x.total, 2)}R` : 'no closed trade yet';
    const wRow = t => { const buy = t.d === 1, miss = (t.chk || []).filter(c => !c[1]).map(c => c[0]); return `<div class="fsD"><span>${t.end ? (t.R >= 0 ? '✅' : '❌') : '👀'} <b>${e5(t.sym)}</b> ${buy ? '▲ BUY' : '▼ SELL'} · ${t.end ? e5(t.why) : 'open'}<br><small style="color:#8e9a8e">${hm(t.at)} WAT · Entry ${f5(t.entry, t.dp)} · SL ${f5(t.sl, t.dp)} · TP1 ${f5(t.tp, t.dp)}</small>${miss.length ? `<br><small style="color:#ffcf7a">Missing: ${miss.map(e5).join(' · ')}</small>` : ''}</span><b style="color:${t.end ? (t.R >= 0 ? '#4ade80' : '#ff8a8a') : '#9aa69a'}">${t.end ? (t.R >= 0 ? '+' : '') + f5(t.R, 2) + 'R' : 'watch'}</b></div>`; };
    const gateBox = GT ? `<div class="fsS" style="margin-top:8px;color:#9fe870">⭐ <b>FULL CHECK ON</b> since ${hm(GT.since)} WAT — a signal is sent only when every agent passes + a strong 4H zone is with it + it is one of the 7 proven markets (AUDCAD, CADJPY, EURCHF, EURGBP, EURJPY, EURNZD, NZDJPY). Deep test 2009-2026: unseen years 96.4% wins, profit after costs · about 1 a month.</div>
      <div class="fsS">⭐ Full-check signals: <b>${recT(rg)}</b> · old rule before the switch: ${recT(GT.old)}</div>
      <details><summary>🔍 Full check passed · watch only (${(GT.full || []).length}) · ${recT(GT.recFull)}</summary><div class="fsS">Every agent passed, but no strong 4H zone or not a proven market. Tracked here, never sent, never auto-traded.</div>${(GT.full || []).map(wRow).join('') || '<div class="fsS">None yet.</div>'}</details>
      <details><summary>📂 Did not pass the full check (${(GT.rest || []).length}) · ${recT(GT.recRest)}</summary><div class="fsS">The old Forming rule would have sent these. Tracked so you can compare, never sent.</div>${(GT.rest || []).map(wRow).join('') || '<div class="fsS">None yet.</div>'}</details>` : '';
    const done = (FS.done || []).slice(0, 12).map(t =>""")
s=rep(s,"""      <div class="fsS">Forming plans at Quality ≥ ${FS.qMin} and ≥ ${FS.pMin}% ready with the safety checks passing · entry at market · TP1 only (close all there) · max 5 per market a day</div>
      ${tiles}<div class="fsS">Record of this rule since ${hm(FS.since)} WAT (every trade counted, losses never hidden)</div>""",
"""      <div class="fsS">Forming plans at Quality ≥ ${FS.qMin} and ≥ ${FS.pMin}% ready${GT ? ' that pass the ⭐ FULL CHECK' : ' with the safety checks passing'} · entry at market · TP1 only (close all there) · max 5 per market a day</div>
      ${tiles}<div class="fsS">Record of this rule since ${hm(FS.since)} WAT (every trade counted, losses never hidden)</div>${gateBox}""")
s=rep(s,"""        <div class="lv"><div><small>ENTRY (market)</small>""","""        ${t.tier === 'strong' ? '<div style="margin-top:6px;font-size:11px;font-weight:800;color:#9fe870">⭐ FULL CHECK · every agent ✅ · strong 4H zone ✅ · proven market ✅</div>' : ''}<div class="lv"><div><small>ENTRY (market)</small>""")
# Best set-ups: lanes passing on top, still-building folded
s=rep(s,"""return [...M.values()].map(setGroup).join(''); })()""",
"""const all = [...M.values()], ok = all.filter(G => G.some(g => g.iiOk)), wait = all.filter(G => !G.some(g => g.iiOk));   /* v1.9.52k full check: only fully ready set-ups on top */
          return (ok.length ? ok.map(setGroup).join('') : '<div class="sm mut">✅ No set-up has passed every check yet. Still-building set-ups are folded below.</div>') + (wait.length ? `<details style="margin-top:8px"><summary class="sm" style="cursor:pointer;color:#9fe870">⏳ Still building · watch only (${wait.length})</summary>${wait.map(setGroup).join('')}</details>` : ''); })()""")
open(p,'w').write(s)
print('k ok')
