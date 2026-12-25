# v1.9.52w — owner Nov 16: "Prime xll is supposed to be the most advanced winnable tool not a duplicate of sentinel prime x" · "make it very very stronger" · more signals.
#  PRIME X II now shows ONLY its own strict lanes (PRIME X trades stay in PRIME X — nothing deleted):
#   ⭐ FULL CHECK FORMING · 🎯 SNIPER II (NEW) · 💎 PLUS II · 💠 DAILY II  — all positive on UNSEEN years in the deep tests.
#   🎯 SNIPER II = the Signal-dashboard signal (every agent + retest) on the 4 markets chosen on 2009-2019 only (AUDCAD AUDNZD NZDCAD NZDCHF):
#      train 1,740 · 95.3% · +14.3R → unseen 2020-2026 203 · 95.1% · +1.3R (research/FULL_CHECK_TEST.md, fc_pick.json). Owner TEST, never auto-traded.
#  Board, closed list, 48h list and RESULTS = PRIME X II trades only; the "Everything from PRIME X" mirror is replaced by one "Open PRIME X" button.
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a[:90],s.count(a)); return s.replace(a,b)
# ── server: lib/px2.js
p='app/src/lib/px2.js'; s=open(p,encoding='utf-8').read(); assert 'SNIPER' not in s
s=rep(s,"module.exports = function makePx2({ load, save, S, EDGE, FL, PLUS = null,","""TEST.sniper = { rule: '🎯 Signal-dashboard signal (every agent + first retest) on the 4 proven markets: AUDCAD · AUDNZD · NZDCAD · NZDCHF', train: '2009-2019: 1,740 trades · 95.3% · +14.3R', test: 'unseen 2020-2026: 203 trades · 95.1% · +1.3R · worst drop 3.0R', base: 'same rule on every other market: 10,884 · 92.7% · −193.5R', win: '≈ 95%', per: '≈ 2–3 a month' };   /* v1.9.52w */
const SNIPER = new Set(['AUDCAD', 'AUDNZD', 'NZDCAD', 'NZDCHF']), DPOF = s => /JPY/.test(s) ? 3 : s === 'XAUUSD' ? 2 : s === 'XAGUSD' ? 4 : 5;
module.exports = function makePx2({ load, save, S, EDGE, FL, PLUS = null, SIG = () => [],""")
s=rep(s,"ST.plus = ST.plus || {};","ST.plus = ST.plus || {}; ST.sig = ST.sig || {};")
s=rep(s,"for (const b of [ST.daily, ST.form, ST.plus])","for (const b of [ST.daily, ST.form, ST.plus, ST.sig])")
s=rep(s,"    if (ch) persist();\n  }","""    // ④ 🎯 PRIME X II · SNIPER (v1.9.52w): a Signal-dashboard signal on the 4 proven markets, judged at its entry only (no hindsight)
    try { for (const g of (SIG() || [])) { if (!g || g.bt || !g.id || ST.sig[g.id] || !SNIPER.has(g.sym) || !['FVG', 'TREND', 'REVERSION'].includes(g.fam)) continue;
        if (now - (g.t || 0) > 10 * 60e3) { ST.sig[g.id] = { at: now, late: true }; ch = true; continue; }
        const tp = g.tps && g.tps[0], inf = info(g.sym, g.d, 'H4'), wv = wOk({ sym: g.sym, d: g.d, entry: g.entry, sl: g.sl, tp }), ok = !wv.red;
        ST.sig[g.id] = { at: now, ok, wl: wv.lvl, wblock: wv.red ? wv.why : null, ...inf }; ch = true;
        if (ok) { const dp = DPOF(g.sym); try { sendOwner({ edge: true, tag: 'dart', p: 4, id: 'px2s-' + g.id, sym: g.sym, title: `🎯 PRIME X II · SNIPER ${g.d > 0 ? '🟢 BUY' : '🔴 SELL'} ${g.sym}`,
          body: `Every agent + retest on a proven market (unseen years 95.1%) · Entry ${(+g.entry).toFixed(dp)} · ⛔ SL ${(+g.sl).toFixed(dp)}${tp ? ' · 🎯 TP1 ' + (+tp).toFixed(dp) : ''}${inf.z ? ' · 🏦 4H ' + inf.z.grade + ' zone' : ''} · owner TEST` }); } catch (e) { } log(`PX2 SNIPER ${g.sym}`); note(ST.sig, g.id, { kind: 'SNIPER', sym: g.sym, d: g.d, entry: g.entry, sl: g.sl, tp }); } } } catch (e) { log('px2 sniper ' + e.message); }
    if (ch) persist();
  }""")
s=rep(s,"    const dII = daily.filter(x => x.ii), fS = form.filter(x => x.strong), pII = plus.filter(x => x.ok);","""    const sniper = (SIG() || []).filter(g => g && ST.sig[g.id] && !ST.sig[g.id].late).sort((a, b) => b.t - a.t).slice(0, 80).map(g => { const v = ST.sig[g.id], open = ['OPEN', 'TP1', 'TP2'].includes(g.status), risk = Math.abs(g.entry - g.sl) || 1, ex = g.exitPx != null ? g.exitPx : null, tp = g.tps ? g.tps[0] : null;
      return { src: 'SIG', id: g.id, sym: g.sym, d: g.d, fam: g.fam || null, grade: g.grade || null, q: g.q, t: g.t, entry: g.entry, sl: g.sl, tp, dp: DPOF(g.sym), st: open ? 'open' : 'closed', end: open ? null : (g.closed || null), exit: ex, why: g.exitWhy || g.status,
        r: open ? null : ex != null ? +((ex - g.entry) * g.d / risk).toFixed(3) : g.tpHit && g.tpHit[0] && tp != null ? +(Math.abs(tp - g.entry) / risk).toFixed(3) : null,
        ok: v.ok, z: v.z, w: v.w, c: v.c, note: v.note || null, wl: v.wl || null, wblock: v.wblock || null, now: open ? priceOf(g.sym) : null }; });
    const dII = daily.filter(x => x.ii), fS = form.filter(x => x.strong), pII = plus.filter(x => x.ok), sII = sniper.filter(x => x.ok);""")
s=rep(s,"signals: own ? { daily: dII, strong: fS, plus: pII } : null,","signals: own ? { daily: dII, strong: fS, plus: pII, sniper: sII } : null,")
s=rep(s,"plus: rec(pII), plusAll: rec(plus) } : null,","plus: rec(pII), plusAll: rec(plus), sniper: rec(sII), sniperAll: rec(sniper) } : null,")
s=rep(s,"plus: plus.slice(0, 30) } : null };","plus: plus.slice(0, 30), sniper: sniper.slice(0, 30) } : null };")
open(p,'w',encoding='utf-8').write(s)
# ── server.js
p='app/src/server.js'; s=open(p,encoding='utf-8').read(); assert 'v1.9.52w' not in s and 'v1.9.52v' in s
s=rep(s,"const PX2 = require('./lib/px2')({ load, save, S, EDGE, FL, PLUS, isdOne,","const PX2 = require('./lib/px2')({ load, save, S, EDGE, FL, PLUS, SIG: () => signals /* v1.9.52w 🎯 SNIPER II */, isdOne,")
s=rep(s,"...(p.signals.daily || []).map(x => ['DAILY+TREND', x])]","...(p.signals.daily || []).map(x => ['DAILY+TREND', x]), ...(p.signals.sniper || []).map(x => ['SNIPER (proven market)', x])]")
open(p,'w',encoding='utf-8').write(s)
# ── app.js
p='app/src/public/app.js'; s=open(p,encoding='utf-8').read(); assert 'v1.9.52w' not in s
s=rep(s,"const KN = { strong: '⭐ FULL CHECK FORMING', plus: '💎 PLUS II', daily: '💠 DAILY II' }, SN = { strong: '⭐ FULL CHECK FORMING set-up', plus: '💎 PLUS II set-up', daily: '💠 DAILY II set-up' };",
 "const KN = { strong: '⭐ FULL CHECK FORMING', sniper: '🎯 SNIPER II', plus: '💎 PLUS II', daily: '💠 DAILY II' }, SN = { strong: '⭐ FULL CHECK FORMING set-up', sniper: '🎯 SNIPER II set-up', plus: '💎 PLUS II set-up', daily: '💠 DAILY II set-up' };   /* v1.9.52w */")
s=rep(s,"      const key = (kind === 'daily' ? 'E:' : kind === 'strong' ? 'F:' : 'P:') + x.id, w = open ? wOf(key) : null;\n      const ex = kind === 'plus' ?",
 "      const key = (kind === 'daily' ? 'E:' : kind === 'strong' ? 'F:' : kind === 'sniper' ? 'S:' : 'P:') + x.id, w = open ? wOf(key) : null;\n      const ex = kind === 'sniper' ? `🎯 Signal-dashboard signal${x.grade ? ' ' + e2(x.grade) : ''} (every agent + retest) on a proven market · TP1 = 0.08× stop, close all there · unseen years 95.1%` : kind === 'plus' ?")
s=rep(s,"function sigList() { const sg = (PX && PX.signals) || {}; return [...(sg.strong || []).map(x => [x, 'strong']),","function sigList() { const sg = (PX && PX.signals) || {}; return [...(sg.strong || []).map(x => [x, 'strong']), ...(sg.sniper || []).map(x => [x, 'sniper']),")
# board = PRIME X II signals only
L=s.split('\n'); i=next(k for k,l in enumerate(L) if l.startswith('    function boardItems() {')); j=next(k for k in range(i+1,len(L)) if L[k]=='    }')
assert j-i<14, j-i
L[i:j+1]=["    function boardItems() {   /* v1.9.52w owner: PRIME X II is NOT a copy of PRIME X → only its own signals (PRIME X trades stay in PRIME X) */",
 "      return sigList().filter(([x, k]) => isOp(x, k)).map(([x, k]) => ({ ii: true, t: x.t || 0, html: bRow(x, k, null, true, k + ':' + x.id) })).sort((a, b) => b.t - a.t);",
 "    }"]
s='\n'.join(L)
# closed list: drop the PRIME X section
L=s.split('\n'); i=next(k for k,l in enumerate(L) if '<h4>📁 CLOSED · PRIME X trades (last 20)</h4>' in l); assert L[i].endswith("</div>`; }"); L[i]="      `; }"; s='\n'.join(L)
s=rep(s,"""    function recentHtml() { const C = recentClosed(); if (!C.length) return '';""","""    function recentHtml() { const now2 = Date.now(), C = sigList().filter(([x, k]) => !isOp(x, k) && x.r != null && x.end && now2 - x.end < 48 * 3600e3).sort((a, b) => b[0].end - a[0].end); if (!C.length) return '';   /* v1.9.52w II only */
      return `<div class="sm" style="margin:12px 0 4px;font-weight:800;color:#cbd5e1">📁 CLOSED IN THE LAST 48 HOURS (${C.length}) · every result stays in the record</div>${DASHC.list(C.map(([x, k]) => ({ x, key: 'R' + k + x.id, lane: KN[k], tf: k === 'daily' ? 'D1' : x.fam === 'REVERSION' ? 'H1' : 'M15', detail: iiCard(x, k) })))}`; }
    function recentHtmlOld() { const C = recentClosed(); if (!C.length) return '';""")
s=rep(s,"Everything PRIME X has, plus 3 stronger upgrades that passed the deep test (⭐ Strong Forming · 💎 Plus II · 💠 Daily II), and Jarvis AI watching every trade by itself. Owner test: it never trades for you.",
 "Its OWN signals only, not a copy of PRIME X: 4 strict lanes that each stayed profitable on years the rules never saw (⭐ Full Check Forming · 🎯 Sniper II · 💎 Plus II · 💠 Daily II). Every signal also needs 🛰 Jarvis Watch not 🔴. Owner test: it never trades for you.")
s=rep(s,"<small>🟢 signals open</small>","<small>🟢 PRIME X II open</small>")
s=rep(s,"Every open PRIME X trade, checked by PRIME X II. ✅ = passes PRIME X II (shown first) · ✖ = PRIME X only. ${nII ? '<b class=\"cy\">' + nII + ' PRIME X II signal' + (nII > 1 ? 's' : '') + ' open.</b>' : 'No PRIME X II signal open yet (⭐ ≈ 2 a month · 💎 II ≈ 6 a month · 💠 II ≈ 1–2 a month).'}",
 "Only PRIME X II signals. PRIME X trades are in 💠 PRIME X. ${nII ? '<b class=\"cy\">' + nII + ' open now.</b>' : 'None open now. Strict on purpose (about ⭐ 1 · 🎯 2–3 · 💠 1–2 a month, plus 💎 II).'}")
# results box for PRIME X II = its own lanes
L=s.split('\n'); i=next(k for k,l in enumerate(L) if l.startswith('    function recHtml() { if (!PX || !PX.owner) return'))
assert L[i+2].strip().startswith('return `<div class="exc"><h4>📊 LIVE RECORD'), L[i+2][:60]
L[i:i+3]=["    function recHtml() { if (!PX || !PX.owner) return ''; const R = PX.record || {};   /* v1.9.52w 📈 RESULTS = PRIME X II lanes only */",
 "      const A = sigList(), C = A.filter(([x]) => x.r != null), n = C.length, w = C.filter(([x]) => x.r > 0).length, l = C.filter(([x]) => x.r < 0).length, tR = C.reduce((a, [x]) => a + (+x.r || 0), 0), op = A.filter(([x, kk]) => isOp(x, kk)).length;",
 "      const t = (v, lb, c) => `<div><b style=\"color:${c || '#fff'}\">${v}</b><small>${lb}</small></div>`, sg2 = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2);",
 "      const k = (r, lb) => `<div><b class=\"${r && r.n ? (r.r >= 0 ? 'up' : 'dn') : ''}\">${r && r.n ? (r.r >= 0 ? '+' : '') + r.r + 'R' : '—'}</b><small>${lb} · ${r ? r.n : 0} closed${r && r.n ? ' · ' + r.win + '%' : ''}${r && r.open ? ' · ' + r.open + ' open' : ''}</small></div>`;",
 "      return `<div class=\"exc dcbox\"><h4>📊 LIVE RECORD · PRIME X II only · since ${watT(PX.since).slice(0, 5)}</h4><div class=\"kp\" style=\"grid-template-columns:repeat(4,1fr)\">${t(n, 'closed')}${t(w, 'wins', '#3ddc84')}${t(l, 'losses', l ? '#ff6b6b' : '#ff9a9a')}${t(n ? Math.round(w / n * 1000) / 10 + '%' : '—', 'win rate')}</div>",
 "        <div class=\"kp\" style=\"grid-template-columns:1fr 1fr;margin-top:6px\">${t(n ? sg2(tR) + 'R' : '—', 'total', tR >= 0 ? '#3ddc84' : '#ff6b6b')}${t(n ? (tR >= 0 ? '+$' : '−$') + Math.abs(Math.round(tR * 100)) : '—', 'at $100 risk / trade', tR >= 0 ? '#3ddc84' : '#ff6b6b')}</div>",
 "        <div class=\"kp\" style=\"grid-template-columns:1fr 1fr;margin-top:6px\">${k(R.strong, '⭐ Full Check')}${k(R.sniper, '🎯 Sniper II')}${k(R.plus, '💎 Plus II')}${k(R.daily, '💠 Daily II')}</div><div class=\"sm mut\" style=\"margin-top:6px\">${op} open now · real PRIME X II trades only (PRIME X results are in 💠 PRIME X) · losses counted, never hidden · judge a lane after about 20 closed trades.</div></div>`; }"]
s='\n'.join(L)
# lanes detail + facts
s=rep(s,"${[...(sg.strong || []).map(x => [x, 'strong']), ...(sg.plus || []).map(x => [x, 'plus'])","${[...(sg.strong || []).map(x => [x, 'strong']), ...(sg.sniper || []).map(x => [x, 'sniper']), ...(sg.plus || []).map(x => [x, 'plus'])")
s=rep(s,"<div class=\"sm\">Everything PRIME X has, plus three upgrades that passed the deep test (old data to choose, unseen data to check, costs in, no look-ahead):</div>",
 "<div class=\"sm\">PRIME X II's own 4 lanes. Each passed the deep test (old data to choose, unseen data to check, costs in, no look-ahead):</div><div class=\"tr\"><b class=\"cy\">🎯 SNIPER II · NEW</b> <span class=\"sm\">${e2(T.sniper && T.sniper.rule)}</span><br><span class=\"sm mut\">${e2(T.sniper && T.sniper.train)} · ${e2(T.sniper && T.sniper.test)} · ${e2(T.sniper && T.sniper.base)}</span><br><span class=\"sm\">LIVE: ${recTxt(R.sniper)}</span></div>")
s=rep(s,"        <div class=\"tr\"><b class=\"cy\">💠 DAILY II</b><div class=\"sm\">${e2(T.daily && T.daily.rule)}</div>",
 "        <div class=\"tr\"><b class=\"cy\">🎯 SNIPER II</b><div class=\"sm\">${e2(T.sniper && T.sniper.rule)}</div><div class=\"sm mut\">${e2(T.sniper && T.sniper.train)} · ${e2(T.sniper && T.sniper.test)} · ${e2(T.sniper && T.sniper.base)}</div><div class=\"sm\">LIVE: ${recTxt(R.sniper)}</div></div>\n        <div class=\"tr\"><b class=\"cy\">💠 DAILY II</b><div class=\"sm\">${e2(T.daily && T.daily.rule)}</div>")
# mirror of PRIME X → one button
s=rep(s,"        ${sec2('mir', '💠 EVERYTHING FROM PRIME X · checked ✓ / ✖ by PRIME X II', mirrorHtml())}\n",
 "        <button class=\"btn2\" id=\"px2GoX\" style=\"width:100%;margin:10px 0;padding:11px;font-weight:800\">💠 PRIME X signals and Forming are in PRIME X · open it ›</button>\n")
s=rep(s,"      const g1 = el.querySelector('#saiGo'); if (g1) g1.onclick = () => sai('ask');",
 "      const gx = el.querySelector('#px2GoX'); if (gx) gx.onclick = () => { const b = document.querySelector('#pxSw > button[data-g=edge]'); if (b) b.click(); window.scrollTo(0, 0); };\n      const g1 = el.querySelector('#saiGo'); if (g1) g1.onclick = () => sai('ask');")
s=rep(s,"Built by itself every minute from the 3 PRIME X II rules that passed the deep test","Built by itself every minute from the PRIME X II rules that passed the deep test")
# 📈 Forming RESULTS box stays on PRIME X only (PRIME X II has its own)
s=rep(s,"    ['txEdge', 'txIsd'].forEach(function (id) { var r = document.getElementById(id); if (!r || !html) return; var h = r.querySelector(':scope > .pxh');",
 "    ['txEdge'].forEach(function (id) { var r = document.getElementById(id); if (!r || !html) return; var h = r.querySelector(':scope > .pxh');   /* v1.9.52w */")
open(p,'w',encoding='utf-8').write(s)
# version
import re,glob
for f in ['app/src/server.js']+glob.glob('app/src/public/*.js')+glob.glob('app/src/public/*.html'):
    t=open(f,encoding='utf-8').read()
    if "VERSION = 'v1.9.52v'" in t or "'1.9.52v'" in t or '"1.9.52v"' in t: print('ver in',f)
print('w ok')
