# v1.9.63 — owner Nov 18 "Go ahead": 💎 Plus same-currency cap (1 open per currency per direction; extra signals SHOWN + tagged, NOT traded/copied/counted)
#           + hidden owner test lane: price within 1 std of session VWAP (records only, changes nothing)
import re,sys
B='app/src/'
def rep(f,a,b,n=1):
    s=open(B+f,encoding='utf-8').read(); c=s.count(a)
    if c!=n: sys.exit(f'{f}: expected {n} got {c} for: {a[:80]}')
    open(B+f,'w',encoding='utf-8').write(s.replace(a,b))
# ---------- plus-agent.js
rep('lib/plus-agent.js',"  /** Called by the server for every Prime route candidate (before the main gate), once per closed bar. */",
"""  /* v1.9.63 SAME-CURRENCY CAP (owner OK Nov 18): max 1 traded Plus trade per currency per direction. 2-year test: worst drop 17.0R -> 11.0R, total +9.1R -> +10.0R.
     Extra signals are still shown (tag), but NOT copied to cTrader, NOT sent to Super/PX II and NOT counted in the record. */
  const legs = (sym, d) => /^[A-Z]{6}$/.test(sym) && !/XAU|XAG|BTC|ETH|OIL/.test(sym) ? [[sym.slice(0, 3), d], [sym.slice(3), -d]] : /^X(AU|AG)USD$/.test(sym) ? [['USD', -d], [sym.slice(0, 3), d]] : [[sym, d]];
  function capOf(sym, d) { const open = ST.list.filter(x => x.status === 'OPEN' && !x.cap);
    for (const [c, dir] of legs(sym, d)) { const o = open.find(x => legs(x.sym, x.d).some(([c2, d2]) => c2 === c && d2 === dir)); if (o) return { cur: c, dir, by: o.sym, side: nm(o.d), id: o.id }; } return null; }
  /* v1.9.63 OWNER TEST LANE (records only): is price within 1 std of today's session VWAP (tick volume, day starts 22:00 UTC)? 2-year test on Plus: +1.2R / +6.5R, small sample. */
  function vwapOf(sym, now = Date.now()) { try { const m5 = S[sym] && S[sym].m5; if (!m5 || !m5.length) return null; const day = Math.floor((now + 2 * H) / D1);
    let pv = 0, v = 0, p2 = 0, last = null; for (const b of m5) { if (b.t + M5 > now || Math.floor((b.t + 2 * H) / D1) !== day) continue; const tp = (b.h + b.l + b.c) / 3, vo = Math.max(+b.v || 0, 1); pv += tp * vo; v += vo; p2 += tp * tp * vo; last = b; }
    if (!last || v < 3) return null; const vw = pv / v, sd = Math.sqrt(Math.max(p2 / v - vw * vw, 0)); if (!(sd > 0)) return null; const z = (last.c - vw) / sd; return { z: +z.toFixed(2), in: Math.abs(z) <= 1 }; } catch (e) { return null; } }
  /** Called by the server for every Prime route candidate (before the main gate), once per closed bar. */""")
rep('lib/plus-agent.js',"ST.list.filter(x => x.status === 'OPEN').length >= MAXOPEN","ST.list.filter(x => x.status === 'OPEN' && !x.cap).length >= MAXOPEN")
rep('lib/plus-agent.js',"monthly: c.m, ck: c.ck, kind: r.fvg ? r.fvg.kind : null };\n    ST.list.push(g); persist(); ST.why[a.sym] = { t: T, w: 'signal' };",
"monthly: c.m, ck: c.ck, kind: r.fvg ? r.fvg.kind : null, cap: capOf(a.sym, d), vw: vwapOf(a.sym) };\n    ST.list.push(g); persist(); ST.why[a.sym] = { t: T, w: g.cap ? `signal shown, NOT traded — ${g.cap.cur} ${g.cap.dir > 0 ? 'BUY' : 'SELL'} already open (${g.cap.by})` : 'signal' };")
rep('lib/plus-agent.js',"say(`PLUS ${g.side} ${a.sym} ${fam} @ ${g.entry} · SL ${g.sl} · TP ${g.tp} (0.25x)`);","say(`PLUS ${g.side} ${a.sym} ${fam} @ ${g.entry} · SL ${g.sl} · TP ${g.tp} (0.25x)${g.cap ? ' · CAP not traded (' + g.cap.cur + ' via ' + g.cap.by + ')' : ''}`);")
rep('lib/plus-agent.js',"const done = ST.list.filter(g => g.status !== 'OPEN'), w = done.filter(g => g.r > 0).length",
"const done = ST.list.filter(g => g.status !== 'OPEN' && !g.cap), w = done.filter(g => g.r > 0).length")
rep('lib/plus-agent.js',"stats: { n: ST.list.length, done: done.length,","stats: { n: ST.list.filter(g => !g.cap).length, done: done.length,")
rep('lib/plus-agent.js',"today: ST.list.filter(g => dayW(g.t) === today).length },",
"""today: ST.list.filter(g => dayW(g.t) === today && !g.cap).length },
      capped: (() => { const c = ST.list.filter(g => g.cap), cd = c.filter(g => g.status !== 'OPEN'); return { n: c.length, open: c.length - cd.length, done: cd.length, wins: cd.filter(g => g.r > 0).length, netR: +cd.reduce((t, g) => t + (g.r || 0), 0).toFixed(2) }; })(),
      shadow: (() => { const q = done.filter(g => g.vw), rc = L => ({ n: L.length, wins: L.filter(g => g.r > 0).length, netR: +L.reduce((t, g) => t + (g.r || 0), 0).toFixed(2) }), f = ST.list.find(g => g.vw);
        return { vwap: { since: f ? f.t : null, near: rc(q.filter(g => g.vw.in)), far: rc(q.filter(g => !g.vw.in)), open: ST.list.filter(g => g.status === 'OPEN' && !g.cap && g.vw).map(g => ({ sym: g.sym, side: g.side, in: g.vw.in, z: g.vw.z })) } }; })(),""")
# ---------- server.js: capped -> no Super, no cTrader; alert says NOT TRADED
rep('server.js',"try { if (type === 'signal') SUPER.onSignal('P',","try { if (g.cap) throw 0; if (type === 'signal') SUPER.onSignal('P',")
rep('server.js',"try { if (type === 'signal') ctPxOpen({ src: 'PLUS',","try { if (g.cap) throw 0; if (type === 'signal') ctPxOpen({ src: 'PLUS',")
rep('server.js',"} catch (e) { console.error('ct plus', e.message); }","} catch (e) { if (e) console.error('ct plus', e.message); }")
rep('server.js',"${g.side} ${g.sym} · ⛔ SL ${f(g.sl)}`; body = `Entry ${f(g.entry)} · 🎯 TP ${f(g.tp)} (0.25× stop — close all) · SL locked",
"${g.side} ${g.sym} · ⛔ SL ${f(g.sl)}${g.cap ? ' · 🔗 NOT TRADED' : ''}`; body = `${g.cap ? `🔗 Same currency — NOT traded: a ${g.cap.cur} ${g.cap.dir > 0 ? 'BUY' : 'SELL'} is already open (${g.cap.by}). Shown for transparency only.\\\\n` : ''}Entry ${f(g.entry)} · 🎯 TP ${f(g.tp)} (0.25× stop — close all) · SL locked")
rep('server.js',"title = `${g.r >= 0 ? '✅' : '⚠️'} PRIME PLUS ${g.sym} ${g.side} · ${w} · ${g.r >= 0 ? '+' : ''}${g.r}R`;",
"title = `${g.r >= 0 ? '✅' : '⚠️'} PRIME PLUS ${g.sym} ${g.side} · ${w} · ${g.r >= 0 ? '+' : ''}${g.r}R${g.cap ? ' · not traded (same currency)' : ''}`;")
rep('server.js',"PRIME X open trades: ' + ([...(ep.plus || []), ...(ep.daily || [])].filter(x => x.st === 'open' && !x.test)","PRIME X open trades: ' + ([...(ep.plus || []), ...(ep.daily || [])].filter(x => x.st === 'open' && !x.test && !x.cap)")
# ---------- edge-stack.js: tag + record without capped
rep('lib/edge-stack.js',"fam: x.fam, until: x.ts, now: priceOf(x.sym) }));","fam: x.fam, until: x.ts, now: priceOf(x.sym), cap: x.cap ? { cur: x.cap.cur, dir: x.cap.dir, by: x.cap.by } : null }));")
rep('lib/edge-stack.js',"pr = rec((plusList || []).filter(x => x.t >= since).map(","pr = rec((plusList || []).filter(x => x.t >= since && !x.cap).map(")
# ---------- px2.js: capped never becomes a PX II Plus signal
rep('lib/px2.js',"if (!x || !x.id || ST.plus[x.id]) continue;","if (!x || !x.id || ST.plus[x.id] || x.cap) continue;")
# ---------- app.js
rep('public/app.js',": x.src === 'PLUS' ? `TP ${fx(x.tp, x.dp)} = 0.25× stop (close all) · SL locked · time stop ${wt(x.until)}`",
": x.src === 'PLUS' ? (x.cap ? `🔗 <b>Same currency — NOT traded.</b> A ${esc(x.cap.cur)} ${x.cap.dir > 0 ? 'BUY' : 'SELL'} was already open (${esc(x.cap.by)}), so this one was not copied and is NOT in the record. Shown for transparency. · ` : '') + `TP ${fx(x.tp, x.dp)} = 0.25× stop (close all) · SL locked · time stop ${wt(x.until)}`")
rep('public/app.js',"${NAME[x.src] || x.src}${x.strong ? ' ⭐' : ''}${x.test ? ' · 🧪 TEST' : ''}</span>","${NAME[x.src] || x.src}${x.strong ? ' ⭐' : ''}${x.test ? ' · 🧪 TEST' : ''}${x.cap ? ' · 🔗 NOT TRADED' : ''}</span>")
rep('public/app.js',"((EG && EG.plus) || []).filter(x => x.st !== 'open' && ok(x)).forEach(","((EG && EG.plus) || []).filter(x => x.st !== 'open' && !x.cap && ok(x)).forEach(")
rep('public/app.js',"...((EG && EG.plus) || []).filter(x => x.st !== 'open' && x.end).map(x => [x, 'plus'])","...((EG && EG.plus) || []).filter(x => x.st !== 'open' && x.end && !x.cap).map(x => [x, 'plus'])")
rep('public/app.js',"(ow && why.length ? `<div class=\"sec\">👑 WHY NO SIGNAL · LAST CHECK</div>",
"""(ow && D.capped ? `<div class="sec">🔗 SAME-CURRENCY CAP</div><div class="why"><div>Max 1 traded Plus trade per currency per direction. Extra signals are shown with 🔗 NOT TRADED and kept out of the record.</div><div>Not traded so far: <b>${D.capped.n}</b> (${D.capped.open} open · ${D.capped.done} closed · ${D.capped.wins} would have won · ${sgn(D.capped.netR)}R they would have made)</div></div>` : '') +
        (ow && D.shadow && D.shadow.vwap ? (v => `<div class="sec">👑 TEST LANE · NEAR VWAP (owner only, changes nothing)</div><div class="why"><div>Plus trades with price within 1 std of today's VWAP vs the rest.${v.since ? ' Since ' + tw(v.since) + '.' : ' Starts with the next Plus trade.'}</div><div>Near VWAP: <b>${v.near.n}</b> closed · ${v.near.wins} won · <b>${sgn(v.near.netR)}R</b></div><div>Away from VWAP: <b>${v.far.n}</b> closed · ${v.far.wins} won · <b>${sgn(v.far.netR)}R</b></div>${v.open.length ? `<div>Open: ${v.open.map(o => `${esc2(o.sym)} ${o.side} ${o.in ? '✓ near' : '✗ away'} (${o.z})`).join(' · ')}</div>` : ''}</div>`)(D.shadow.vwap) : '') +
        (ow && why.length ? `<div class="sec">👑 WHY NO SIGNAL · LAST CHECK</div>""")
print('patched OK')
rep('public/app.js',"    else { i = '⚖️'; st = 'Break even'; c = 'a'; }\n    REG[o.key || x.id] = o;","    else { i = '⚖️'; st = 'Break even'; c = 'a'; }\n    if (x.cap) st = '🔗 NOT TRADED · ' + st;   /* v1.9.63 same-currency cap */\n    REG[o.key || x.id] = o;")
print('patched OK 2')
