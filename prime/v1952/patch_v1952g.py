import sys
B='/home/user/prime/app/src/'
def rep(f,a,b,n=1):
    s=open(B+f).read(); c=s.count(a)
    if c!=n: sys.exit(f'FAIL {f}: {c}x {a[:80]!r}')
    open(B+f,'w').write(s.replace(a,b))
A='public/app.js'
# PRIME X: load the 📒 Forming signals too
rep(A,"let ED = null, busy = false;","let ED = null, busy = false, EF = null;   /* v1.9.52g EF = 📒 Forming signals */\n    const fsX = t => ({ src: 'FORM', id: t.id, sym: t.sym, d: t.d, t: t.at, entry: t.entry, sl: t.sl, tp: t.tp, dp: t.dp, st: !t.end ? 'open' : t.R > 0 ? 'win' : t.R < 0 ? 'loss' : 'be', r: t.R != null ? t.R : null, end: t.end || null, exitPx: t.exit != null ? t.exit : null, why: t.why || '', now: t.now != null ? t.now : null, q: t.q });")
rep(A,"async function load() { if (busy) return; busy = true; try { const r = await fetch('/api/edge', { credentials: 'same-origin', cache: 'no-store' }); if (r.ok) { ED = await r.json(); render(); } } catch (e) { } finally { busy = false; } }",
"async function load() { if (busy) return; busy = true; try { const [r, r2] = await Promise.all([fetch('/api/edge', { credentials: 'same-origin', cache: 'no-store' }), fetch('/api/fsig', { credentials: 'same-origin', cache: 'no-store' }).catch(() => null)]); if (r2 && r2.ok) { try { EF = await r2.json(); } catch (e) { } } if (r.ok) { ED = await r.json(); render(); } } catch (e) { } finally { busy = false; } }")
rep(A,"const NAME = { PLUS: '💎 PRIME PLUS', LONE: '🧲 LONE GAP', FADE: '↩ DAILY FADE' };","const NAME = { PLUS: '💎 PRIME PLUS', LONE: '🧲 LONE GAP', FADE: '↩ DAILY FADE', FORM: '📒 FORMING SIGNAL' };")
rep(A,"const ex = x.src === 'PLUS' ? `TP ${fx(x.tp, x.dp)} = 0.25× stop (close all) · SL locked · time stop ${wt(x.until)}` :",
"const ex = x.src === 'FORM' ? `📒 Forming signal${x.q != null ? ' · Q' + x.q : ''} · TP1 ${fx(x.tp, x.dp)} — close all at TP1 · small target, full stop` : x.src === 'PLUS' ? `TP ${fx(x.tp, x.dp)} = 0.25× stop (close all) · SL locked · time stop ${wt(x.until)}` :")
rep(A,"const all = [...ED.plus, ...ED.daily], open = all.filter(x => x.st === 'open').sort((a, b) => b.t - a.t),",
"const fsl = EF && !EF.locked ? [...(EF.open || []), ...(EF.done || [])].map(fsX) : [], all = [...ED.plus, ...ED.daily, ...fsl], open = all.filter(x => x.st === 'open').sort((a, b) => b.t - a.t),")
# PRIME X live record: add the Forming signals line
s=open(B+A).read()
a='<div class="exc"><h4>📊 LIVE RECORD · since ${wt(ED.since).slice(0, 5)}</h4>'
assert s.count(a)==1
i=s.index(a); j=s.index('</div>\n',s.index('</div></div>',i))  # end of kp block line
# insert right after the h4: a Forming record line placed before kp keeps layout simple
s=s.replace(a,a+'${EF && EF.rec && EF.rec.n ? `<div class="sm" style="margin:0 0 6px">📒 <b>Forming signals</b> (shown in OPEN / CLOSED below): <b>${EF.rec.n} closed · ${EF.rec.wins} won · ${EF.rec.losses} lost</b> · <b class="${EF.rec.total >= 0 ? \'up\' : \'dn\'}">${EF.rec.total >= 0 ? \'+\' : \'\'}${EF.rec.total}R</b></div>` : \'\'}',1)
open(B+A,'w').write(s)
# PRIME X II: CLOSED (last 20) = PRIME X II signals + every PRIME X trade (📒 Forming, 💎 Plus, 🧲↩ Daily)
rep(A,"""    function closedHtml() { if (!PX || !PX.owner) return ''; const cl = sigList().filter(([x]) => x.r != null).sort((a, b) => b[0].t - a[0].t).slice(0, 20);
      return `<div class="exc"><h4>📁 CLOSED · PRIME X II (last 20)</h4>${cl.length ? cl.map(([x, k]) => iiCard(x, k)).join('') : '<div class="sm mut">No closed PRIME X II trade yet.</div>'}</div>`; }""",
"""    function closedHtml() { if (!PX) return ''; const cl = PX.owner ? sigList().filter(([x]) => x.r != null).sort((a, b) => b[0].t - a[0].t).slice(0, 20) : [];
      const px = [...((FS && FS.done) || []).map(x => [x, 'form']), ...((EG && EG.plus) || []).filter(x => x.st !== 'open' && x.end).map(x => [x, 'plus']), ...((EG && EG.daily) || []).filter(x => x.st !== 'open' && !x.test && x.end).map(x => [x, 'daily'])].sort((a, b) => b[0].end - a[0].end).slice(0, 20);   /* v1.9.52g */
      return `${PX.owner ? `<div class="exc"><h4>📁 CLOSED · PRIME X II (last 20)</h4>${cl.length ? cl.map(([x, k]) => iiCard(x, k)).join('') : '<div class="sm mut">No closed PRIME X II trade yet.</div>'}</div>` : ''}
      <div class="exc"><h4>📁 CLOSED · PRIME X trades (last 20)</h4><div class="sm mut" style="margin-bottom:4px">📒 Forming signals, 💎 Plus and 🧲↩ Daily — every win and every loss, with the reason it closed.</div>${px.length ? px.map(cCard).join('') : '<div class="sm mut">No closed PRIME X trade yet.</div>'}</div>`; }""")
print('patched OK')
