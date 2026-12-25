import sys
B='/home/user/prime/app/src/'
def rep(f,a,b,n=1):
    s=open(B+f).read(); c=s.count(a)
    if c!=n: sys.exit(f'FAIL {f}: {c}x {a[:80]!r}')
    open(B+f,'w').write(s.replace(a,b))
# server: the trades behind the Forming record (sent + tracked-only)
rep('lib/forming-log.js',"done: P.filter(t => t.end && t.pub).slice(0, 30).map(pick) };",
"done: P.filter(t => t.end && t.pub).slice(0, 30).map(pick), hist: P.filter(t => t.end).slice(0, 60).map(t => ({ ...pick(t), pub: !!t.pub, capped: !!t.capped })) };   /* v1.9.52h: every trade in the record is visible */")
A='public/app.js'
rep(A,"const fsX = t => ({ src: 'FORM', id: t.id,","const fsX = t => ({ src: t.pub === false ? 'FORMT' : 'FORM', capped: !!t.capped, id: t.id,")
rep(A,"FORM: '📒 FORMING SIGNAL' };","FORM: '📒 FORMING SIGNAL', FORMT: '📒 FORMING · tracked' };")
rep(A,"const ex = x.src === 'FORM' ? `📒 Forming signal${x.q != null ? ' · Q' + x.q : ''} · TP1 ${fx(x.tp, x.dp)} — close all at TP1 · small target, full stop` :",
"const ex = x.src === 'FORMT' ? `📒 Counted in the Forming record${x.q != null ? ' · Q' + x.q : ''} · TP1 ${fx(x.tp, x.dp)} — tracked only, it was NOT sent as a signal${x.capped ? ' (5-a-day limit for this market)' : ''}` : x.src === 'FORM' ? `📒 Forming signal${x.q != null ? ' · Q' + x.q : ''} · TP1 ${fx(x.tp, x.dp)} — close all at TP1 · small target, full stop` :")
rep(A,"const fsl = EF && !EF.locked ? [...(EF.open || []), ...(EF.done || [])].map(fsX) : [],","const fsl = EF && !EF.locked ? [...(EF.open || []), ...(EF.hist || EF.done || [])].map(fsX) : [],")
rep(A,"📒 <b>Forming signals</b> (shown in OPEN / CLOSED below):","📒 <b>Forming record</b> (every trade is in OPEN / CLOSED below):")
# PRIME X II: use the full list
rep(A,"((FS && FS.done) || []).filter(ok).forEach(x => out.push([x, 'form']));","((FS && (FS.hist || FS.done)) || []).filter(ok).forEach(x => out.push([x, 'form']));")
rep(A,"const px = [...((FS && FS.done) || []).map(x => [x, 'form']),","const px = [...((FS && (FS.hist || FS.done)) || []).map(x => [x, 'form']),")
rep(A,"const lab = kind === 'form' ? '📒 FORMING SIGNAL' : kind === 'plus' ? '💎 PLUS' : x.src === 'LONE' ? '🧲 LONE GAP' : '↩ DAILY FADE';\n      const res =",
"const lab = kind === 'form' ? (x.pub === false ? '📒 FORMING · tracked' : '📒 FORMING SIGNAL') : kind === 'plus' ? '💎 PLUS' : x.src === 'LONE' ? '🧲 LONE GAP' : '↩ DAILY FADE';\n      const res =")
rep(A,"        <div class=\"sm\" style=\"margin-top:4px\">${closeWhy(x)}</div></div>`;\n    }\n    function recentHtml()",
"        <div class=\"sm\" style=\"margin-top:4px\">${closeWhy(x)}</div>${x.pub === false ? `<div class=\"sm mut\">Counted in the Forming record — tracked only, NOT sent as a signal${x.capped ? ' (5-a-day limit for this market)' : ''}.</div>` : ''}</div>`;\n    }\n    function recentHtml()")
rep(A,"📒 Forming signals, 💎 Plus and 🧲↩ Daily — every win and every loss, with the reason it closed.","📒 Forming (sent signals + tracked trades in the record), 💎 Plus and 🧲↩ Daily — every win and every loss, with the reason it closed.")
print('patched OK')
