# v1.9.52o — owner Nov 16 "Add the other things inside make the board easy": EVERY trade on the PRIME X II Signal Board and in
#   PRIME X Open trades is a small Signal-dashboard card; chart, levels, PRIME X II check, Jarvis Watch, zone/Wyckoff, lots go INSIDE
#   the full signal page (tap). Closed-in-48h cards too. Apply on v1952n.
def load(p): return open(p).read()
def rep(s,a,b,n=1):
    c=s.count(a); assert c==n,(a[:90],c); return s.replace(a,b)
p='app/src/public/app.js'; s=load(p)
# ---- FDETAIL: lane-aware risk note, running text, EXIT tile, "Checks · Jarvis Watch" box, close reason
s=rep(s,"""      const warn = [];
      if (x.fam === 'REVERSION') warn.push('Counter-trend reversion: it fades a stretched 1H move. Moves can keep running before they snap back — respect the stop.');
      warn.push('Forming rule: small target, full stop — one loss ≈ 20 wins. The whole trade closes at TP1 and the stop-loss is locked.' + (x.lots != null ? ' Lot ' + num(+x.lots, 2) : '') + (x.riskUSD != null ? ' · risk ≈ $' + num(+x.riskUSD, 0) + ' at the paper size.' : ''));""",
"""      const warn = [], LN = String(o.lane || ''), isLone = /LONE/.test(LN) || x.src === 'LONE' || x.type === 'LONE', isFade = /FADE/.test(LN) || x.src === 'FADE' || x.type === 'FADE', isPlus = /PLUS/.test(LN);
      if (x.fam === 'REVERSION') warn.push('Counter-trend reversion: it fades a stretched 1H move. Moves can keep running before they snap back — respect the stop.');
      const lotTxt = (x.lots != null ? ' Lot ' + num(+x.lots, 2) : '') + (x.riskUSD != null ? ' · risk ≈ $' + num(+x.riskUSD, 0) + ' at the paper size.' : '');
      if (isLone) warn.push('Lone Gap: exits on a Daily close back past ' + (x.edge != null ? num(x.edge, dp) : 'the gap edge') + ' · move the stop to entry at +1R. Wins are big but rare (about 1 in 5).' + lotTxt);
      else if (isFade) warn.push('Daily Fade: TP 2R · half risk · enters at the Daily open.' + lotTxt);
      else if (isPlus) warn.push('Plus rule: TP = 0.25× stop, close everything there · one loss ≈ 4 wins · the stop-loss is locked.' + lotTxt);
      else warn.push('Forming rule: small target, full stop — one loss ≈ 20 wins. The whole trade closes at TP1 and the stop-loss is locked.' + lotTxt);""")
s=rep(s,"""sub = '🚀 Running · stop locked · don\\'t chase'; cls = ''; }""","""sub = isLone || isFade ? '🚀 Running · don\\'t chase' : '🚀 Running · stop locked · don\\'t chase'; cls = ''; }""")
# the risk-note vars are needed before the result text → move the result block after them: simplest = compute LN flags early
s=rep(s,"""      let title, sub, cls;
      if (run) {""","""      const LN0 = String(o.lane || ''), isLone = /LONE/.test(LN0) || x.src === 'LONE' || x.type === 'LONE', isFade = /FADE/.test(LN0) || x.src === 'FADE' || x.type === 'FADE';
      let title, sub, cls;
      if (run) {""")
s=rep(s,"""      const warn = [], LN = String(o.lane || ''), isLone = /LONE/.test(LN) || x.src === 'LONE' || x.type === 'LONE', isFade = /FADE/.test(LN) || x.src === 'FADE' || x.type === 'FADE', isPlus = /PLUS/.test(LN);""",
"""      const warn = [], isPlus = /PLUS/.test(LN0);""")
s=rep(s,"""        else if (r > 0) { title = 'Completed · TP1' + mv;""","""        else if (r > 0) { title = (tp != null ? 'Completed · TP1' : 'Completed') + mv;""")
s=rep(s,"""      <div class="tx-inv" id="fdInv">""","""      ${(() => { const E = (o.extra || []).slice(); if (!run && x.end && typeof closeWhy === 'function') { try { E.unshift([String(closeWhy(x)).replace(/<[^>]+>/g, ''), '#e5e7eb']); } catch (e) { } }
        return E.length ? `<div class="tx-warn" style="border-color:rgba(63,224,255,.4);background:linear-gradient(180deg,rgba(8,40,52,.55),rgba(8,14,20,.6))"><b style="color:#67e8f9">📋 Checks · Jarvis Watch</b><div>${E.map(l => `<div style="margin-top:5px;color:${l[1] || '#e5e7eb'}">${esc(l[0])}</div>`).join('')}</div></div>` : ''; })()}
      <div class="tx-inv" id="fdInv">""")
s=rep(s,"""${tp != null ? tile('TP1', tp, '', won, sg(U(tp, x.entry) && { v: Math.abs(U(tp, x.entry).v), u: U(tp, x.entry).u }, false)) : ''}</div>""",
"""${tp != null ? tile('TP1', tp, '', won, sg(U(tp, x.entry) && { v: Math.abs(U(tp, x.entry).v), u: U(tp, x.entry).u }, false)) : x.edge != null ? tile('EXIT', x.edge, '', false, 'Daily close past') : ''}</div>""")
s=rep(s,"""      <div class="tx-tps n${tp != null ? 2 : 1}">""","""      <div class="tx-tps n${tp != null || x.edge != null ? 2 : 1}">""")
# ---- PRIME X II board: everything as cards, details inside
s=rep(s,"""      const out = [], seen = new Set(), push = (k, x, kind, ver) => { if (seen.has(k)) return; seen.add(k); const ii = II[k]; if (ii && isOp(ii[0], ii[1])) out.push({ ii: true, t: x.t || x.at || 0, html: ii[1] === 'strong' ? DASHC.row({ x: ii[0], open: true, key: 'BO' + k, lane: KN.strong, tf: ii[0].fam === 'REVERSION' ? 'H1' : 'M15', detail: iiCard(ii[0], ii[1]) }) : iiCard(ii[0], ii[1]) }); else out.push({ ii: false, t: x.t || x.at || 0, html: kind === 'form' ? DASHC.row({ x, open: true, key: 'BO' + k, lane: '📒 FORMING', tf: x.fam === 'REVERSION' ? 'H1' : 'M15', detail: xCard(x, kind, ver) }) : xCard(x, kind, ver) }); };""",
"""      const out = [], seen = new Set(), push = (k, x, kind, ver) => { if (seen.has(k)) return; seen.add(k); const ii = II[k]; if (ii && isOp(ii[0], ii[1])) out.push({ ii: true, t: x.t || x.at || 0, html: bRow(ii[0], ii[1], null, true, k) }); else out.push({ ii: false, t: x.t || x.at || 0, html: bRow(x, kind, ver, false, k) }); };""")
s=rep(s,"""out.push({ ii: true, t: x.t || 0, html: kind === 'strong' ? DASHC.row({ x, open: true, key: 'BO' + k, lane: KN.strong, tf: x.fam === 'REVERSION' ? 'H1' : 'M15', detail: iiCard(x, kind) }) : iiCard(x, kind) }); } });""",
"""out.push({ ii: true, t: x.t || 0, html: bRow(x, kind, null, true, k) }); } });""")
s=rep(s,"""    function boardItems() {""",r"""    function bInfo(x, kind, v, isII) {   /* v1.9.52o everything that was on the big board card → lines inside the signal page */
      const E = [], key = (kind === 'daily' ? 'E:' : kind === 'form' || kind === 'strong' ? 'F:' : 'P:') + x.id, w = wOf(key), strip = t => String(t || '').replace(/<[^>]+>/g, '').replace(/\*\*/g, '');
      if (isII) E.push(['✅ ' + (KN[kind] || 'PRIME X II') + ' · every PRIME X II check passes', '#67e8f9']);
      else if (!v) E.push(['PRIME X II check: this trade opened before PRIME X II started tracking', '#9ca3af']);
      else if (kind === 'plus') { const why = [!v.z ? 'no Daily S&D zone with it' : '', v.w && v.w.d === -x.d && 'CDE'.includes(v.w.phase) ? 'Wyckoff against' : '', v.t2 === false ? '50/200 trend against' : ''].filter(Boolean); E.push(v.ok ? ['✅ 💎 PLUS II ✓ · every II check passes', '#67e8f9'] : ['✖ not PLUS II: ' + (why.join(' · ') || 'a II check failed'), '#f59e0b']); }
      else if (kind === 'daily') E.push(v.ii ? ['✅ 💠 DAILY II ✓ · with the 50/200 trend', '#67e8f9'] : ['✖ not DAILY II: against the 50/200 trend', '#f59e0b']);
      else E.push(v.strong ? ['✅ ⭐ FULL CHECK FORMING ✓ · every agent · 4H A/B zone · proven market', '#67e8f9'] : ['✖ not FULL CHECK: ' + (((v.chk || []).filter(c => !c[1]).map(c => c[0]).join(' · ')) || 'no 4H A/B zone with it'), '#f59e0b']);
      const z = (v && v.z) || x.z, wy = (v && v.w) || x.w, c = (v && v.c) || x.c;
      if (z) E.push(['🏦 ' + (z.tf === 'D' ? 'Daily' : z.tf) + ' zone ' + z.grade + ' ' + z.score, '#e5e7eb']);
      if (wy) E.push(['🧲 Wyckoff: ' + (wy.type === 'ACC' ? 'Accumulation' : 'Distribution') + ' ' + wy.phase + (wy.with ? ' ✓ with it' : ''), '#c4b5fd']);
      if (c && c.verdict) E.push(['🧠 AI council: ' + c.verdict, '#ddd6fe']);
      if (w && w.lvl) { const g = WL[w.lvl] || WL.green; E.push([g[0] + ' Jarvis Watch: ' + g[1] + (w.score != null ? ' ' + w.score : '') + (w.used != null ? ' · stop used ' + w.used + '%' : '') + (w.prog != null ? ' · TP ' + w.prog + '%' : ''), g[2]]);
        if ((w.F || []).length) w.F.forEach(f => E.push(['• ' + strip(f.t), (WL[f.lvl] || WL.green)[2]])); else E.push(['Nothing against it in the live data.', '#9ca3af']);
        if (w.note) E.push(['🧠 Jarvis says: ' + strip(w.note), '#ddd6fe']); }
      else if (x.wl) { const g = WL[x.wl] || WL.green; E.push([g[0] + ' Jarvis Watch at entry: ' + g[1], g[2]]); }
      if (x.note) E.push(['🧠 Jarvis note: ' + strip(x.note), '#ddd6fe']);
      if (x.lots != null) E.push(['📦 Lot size ' + x.lots + ' lots' + (x.riskUSD != null ? ' · risk $' + (+x.riskUSD).toFixed(2) : ''), '#e5e7eb']);
      return E;
    }
    function bRow(x, kind, v, isII, k) {
      const lab = isII ? KN[kind] : kind === 'form' ? '📒 FORMING' : kind === 'plus' ? '💎 PLUS' : x.src === 'LONE' || x.type === 'LONE' ? '🧲 LONE GAP' : '↩ DAILY FADE';
      return DASHC.row({ x, open: true, key: 'BO' + k, lane: lab, tf: kind === 'daily' ? 'D1' : x.fam === 'REVERSION' ? 'H1' : 'M15', extra: bInfo(x, kind, v, isII), detail: isII ? iiCard(x, kind) : xCard(x, kind, v) });
    }
    function boardItems() {""")
s=rep(s,"""<div class="sm" style="margin:12px 0 4px;font-weight:800;color:#cbd5e1">📁 CLOSED IN THE LAST 48 HOURS (${C.length}) · nothing is deleted — every result stays in the record</div>${C.map(cCard).join('')}`; }""",
"""<div class="sm" style="margin:12px 0 4px;font-weight:800;color:#cbd5e1">📁 CLOSED IN THE LAST 48 HOURS (${C.length}) · nothing is deleted — every result stays in the record</div>${DASHC.list(C.map(([x, k]) => ({ x, key: 'R' + k + x.id, lane: k === 'form' ? (x.pub === false ? '📒 FORMING · tracked' : '📒 FORMING') : k === 'plus' ? '💎 PLUS' : x.src === 'LONE' ? '🧲 LONE GAP' : '↩ DAILY FADE', tf: k === 'daily' ? 'D1' : x.fam === 'REVERSION' ? 'H1' : 'M15', detail: cCard([x, k]) })))}`; }""")
# ---- PRIME X open trades: every trade a card
s=rep(s,"""${open.length ? open.map(x => x.src === 'FORM' || x.src === 'FORMT' ? '<div class="dcbox">' + DASHC.row({ x, open: true, key: 'XO' + x.id, lane: (NAME[x.src] || x.src) + (x.strong ? ' ⭐' : ''), tf: x.fam === 'REVERSION' ? 'H1' : 'M15', detail: card(x) }) + '</div>' : card(x)).join('') :""",
"""${open.length ? '<div class="dcbox">' + open.map(x => DASHC.row({ x, open: true, key: 'XO' + x.id, lane: (NAME[x.src] || x.src) + (x.strong ? ' ⭐' : '') + (x.test ? ' · 🧪 TEST' : ''), tf: x.src === 'LONE' || x.src === 'FADE' ? 'D1' : x.fam === 'REVERSION' ? 'H1' : 'M15', detail: card(x),
          extra: [...(x.ck || []).map(c => ['✓ ' + c[0], '#86efac']), ...(x.q != null ? [['Quality Q' + x.q, '#e5e7eb']] : []), ...(x.lots != null ? [['📦 Lot size ' + x.lots + ' lots' + (x.riskUSD != null ? ' · risk $' + (+x.riskUSD).toFixed(2) : ''), '#e5e7eb']] : []), ...(x.be ? [['🛡 Stop moved to entry', '#86efac']] : []), ...(x.why ? [[String(x.why), '#9ca3af']] : [])] })).join('') + '</div>' :""")
open(p,'w').write(s)
print('o ok')
