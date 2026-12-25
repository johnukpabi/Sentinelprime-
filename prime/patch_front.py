R='/home/user/prime/app/src/'
miss=[]
def sub(path, old, new, cnt=1):
    s=open(R+path).read(); n=s.count(old)
    if n!=cnt: miss.append((path, old[:80], n)); return
    open(R+path,'w').write(s.replace(old,new))
A='public/app.js'; I='public/index.html'
# ---- big stop-loss helpers (same as Sentinel Crypto v5.7)
sub(A, "const fmt = (v, dp) => (v == null || !isFinite(v) ? '—' : (+v).toFixed(dp));",
 "const fmt = (v, dp) => (v == null || !isFinite(v) ? '—' : (+v).toFixed(dp));\n"
 "// Big, clear stop-loss everywhere. Pips on forex, $ and % on gold / silver.\n"
 "var FIATPAIR = /^(EUR|GBP|USD|JPY|AUD|CAD|CHF|NZD){2}$/;\n"
 "function slRisk(sl, entry, dp, sym) { if (sl == null || entry == null || !isFinite(sl) || !isFinite(entry)) return ''; const d = Math.abs(entry - sl); if (!(d > 0)) return ''; if (sym && FIATPAIR.test(sym)) return (d / (/JPY$/.test(sym) ? 0.01 : 0.0001)).toFixed(1) + ' pips'; if (!sym) return ''; return '$' + d.toFixed(Math.min(dp, 2)) + ' · ' + (100 * d / entry).toFixed(2) + '%'; }\n"
 "function slTag(sl, entry, dp, sym, note) { const r = slRisk(sl, entry, dp, sym); return `<span class=\"slbig\">⛔ STOP LOSS <b>${fmt(sl, dp)}</b>${r ? `<em>${r}</em>` : ''}${note ? `<em>${note}</em>` : ''}</span>`; }")
sub(A, "<div class=\"sc-box${two ? ' n4' : ''}\">${box('ENTRY', fmt(s.entry, dp), '')}${box('SL', fmt(s.sl0 || s.sl, dp), 'r')}${tps}</div>",
 "<div class=\"sc-box${two ? ' n4' : ''}\">${box('ENTRY', fmt(s.entry, dp), '')}${box('⛔ SL', fmt(s.sl0 || s.sl, dp), 'r sl')}${tps}</div>\n      <div class=\"sc-sl\">⛔ STOP LOSS <b>${fmt(s.sl0 || s.sl, dp)}</b><span>${slRisk(s.sl0 || s.sl, s.entry, dp, s.sym)}${slRisk(s.sl0 || s.sl, s.entry, dp, s.sym) ? ' risk · ' : ''}🔒 locked</span></div>")
sub(A, "Entry ${fmt(f.plan.entry, m.dp)} · SL ${fmt(f.plan.sl, m.dp)}", "Entry ${fmt(f.plan.entry, m.dp)} · ${slTag(f.plan.sl, f.plan.entry, m.dp, m.sym)}")
sub(A, "SL ${fmt(f.plan.sl,m.dp)}", "${slTag(f.plan.sl, f.plan.entry, m.dp, m.sym)}")
sub(A, "SL ${fmt(m.rv.sl,m.dp)}${m.rv.locked ? ' (locked)' : ''}", "${slTag(m.rv.sl, m.rv.entry, m.dp, m.sym, m.rv.locked ? '🔒 locked' : '')}", 3)
sub(A, "${m.plan.side} at ${fmt(m.plan.entry, m.dp)} · SL ${fmt(m.plan.sl, m.dp)} (locked) · TP", "${m.plan.side} at ${fmt(m.plan.entry, m.dp)} · ${slTag(m.plan.sl, m.plan.entry, m.dp, m.sym, '🔒 locked')} · TP")
sub(A, "<br>Entry ${fmt(p.entry, dp)} · SL ${fmt(p.sl, dp)} · ${tps}", "<br>Entry ${fmt(p.entry, dp)} · ${slTag(p.sl, p.entry, dp)} · ${tps}")
sub(A, "· Stop <b style=\"color:#ef4444\">${fmt(p.sl,dp)}</b>", "<br>${slTag(p.sl, p.entry, dp, sel)}")
sub(A, "<div class=\"sl\"><small>SL</small><b>${fmt(p.sl, dp)}</b></div>", "<div class=\"sl\"><small>⛔ STOP LOSS</small><b>${fmt(p.sl, dp)}</b><small class=\"slr\">${slRisk(p.sl, p.entry, dp, sym)}</small></div>")
sub(A, "<div class=\"sl\"><small>SL 🔒</small><b>${dpx(s.sl, s.dp)}</b></div>", "<div class=\"sl\"><small>⛔ STOP LOSS 🔒</small><b>${dpx(s.sl, s.dp)}</b><small class=\"slr\">${slRisk(s.sl, s.entry, s.dp, s.sym)}</small></div>")
sub(A, "`Entry ${fmt(x.entry, dp)} · SL ${fmt(x.sl, dp)} · TP1 ${fmt(x.tps[0], dp)}", "`⛔ STOP LOSS ${fmt(x.sl, dp)}${slRisk(x.sl, x.entry, dp, x.sym) ? ' (' + slRisk(x.sl, x.entry, dp, x.sym) + ')' : ''} · Entry ${fmt(x.entry, dp)} · TP1 ${fmt(x.tps[0], dp)}")
sub(A, "ctx.strokeStyle = m.col; ctx.lineWidth = m.role === 'ENTRY' ? 1.7 : 1.1; ctx.setLineDash(m.provisional ? [5, 5] : [2, 4]);",
 "ctx.strokeStyle = m.col; ctx.lineWidth = m.role === 'SL' ? 2.4 : m.role === 'ENTRY' ? 1.7 : 1.1; ctx.setLineDash(m.role === 'SL' ? [] : m.provisional ? [5, 5] : [2, 4]); if (m.role === 'SL') ctx.globalAlpha = Math.max(ctx.globalAlpha, 0.9);")
sub(A, "const text = `${prefix}${m.role} ${fmt(m.v, dp)}`, tw = ctx.measureText(text).width, tx = Math.max(5, W - tw - 15), ty = labelYs[i];",
 "const isSL = m.role === 'SL', slr = isSL ? slRisk(m.v, m.p.entry, dp, sel) : ''; ctx.font = isSL ? 'bold 12px ui-monospace,monospace' : 'bold 10px ui-monospace,monospace';\n      const text = isSL ? `${prefix}⛔ STOP ${fmt(m.v, dp)}${slr ? ' · ' + slr.split(' · ')[0] : ''}` : `${prefix}${m.role} ${fmt(m.v, dp)}`, tw = ctx.measureText(text).width, tx = Math.max(5, W - tw - 15), ty = labelYs[i];")
sub(A, "ctx.fillStyle = 'rgba(3,12,22,.94)'; ctx.fillRect(tx - 4, ty - 9, tw + 8, 18);\n      ctx.strokeStyle = m.col; ctx.lineWidth = 0.8; ctx.strokeRect(tx - 4.5, ty - 9.5, tw + 9, 19);\n      ctx.fillStyle = m.col; ctx.fillText(text, tx, ty);",
 "ctx.fillStyle = isSL ? '#dc2626' : 'rgba(3,12,22,.94)'; ctx.fillRect(tx - 4, ty - 9, tw + 8, 18);\n      ctx.strokeStyle = isSL ? '#fecaca' : m.col; ctx.lineWidth = 0.8; ctx.strokeRect(tx - 4.5, ty - 9.5, tw + 9, 19);\n      ctx.fillStyle = isSL ? '#fff' : m.col; ctx.fillText(text, tx, ty); ctx.font = 'bold 10px ui-monospace,monospace';")
sub(A, "function posLabel(text, x, y, col, W, align) {\n  ctx.font = 'bold 11.5px ui-monospace,monospace'; ctx.textBaseline = 'middle';\n  const tw = ctx.measureText(text).width, w = tw + 10, h = 18;",
    "function posLabel(text, x, y, col, W, align, big) {\n  ctx.font = big ? 'bold 13px ui-monospace,monospace' : 'bold 11.5px ui-monospace,monospace'; ctx.textBaseline = 'middle';\n  const tw = ctx.measureText(text).width, w = tw + 10, h = big ? 22 : 18;")
sub(A, "  ctx.fillStyle = 'rgba(3,12,22,.92)'; roundRect(lx, y - h / 2, w, h, 4); ctx.fill();\n  ctx.strokeStyle = col; ctx.lineWidth = 1; roundRect(lx + .5, y - h / 2 + .5, w - 1, h - 1, 4); ctx.stroke();\n  ctx.fillStyle = col; ctx.fillText(text, lx + 5, y + .5);",
    "  ctx.fillStyle = big ? '#dc2626' : 'rgba(3,12,22,.92)'; roundRect(lx, y - h / 2, w, h, 4); ctx.fill();\n  ctx.strokeStyle = big ? '#fecaca' : col; ctx.lineWidth = big ? 1.5 : 1; roundRect(lx + .5, y - h / 2 + .5, w - 1, h - 1, 4); ctx.stroke();\n  ctx.fillStyle = big ? '#fff' : col; ctx.fillText(text, lx + 5, y + .5); ctx.font = 'bold 11.5px ui-monospace,monospace';")
sub(A, "posLabel(`Stop ${fmt(P.sl, dp)}  −${fmt(risk, dp)} (${pct(P.sl)}%)${pip(P.sl)}`, xB - 6, slLY, '#ff7b86', W, 'right');",
    "posLabel(`⛔ STOP LOSS ${fmt(P.sl, dp)}${pip(P.sl)} (−${pct(P.sl)}%)`, xB - 6, slLY, '#ff7b86', W, 'right', true);")
sub(I, ".fp-g small{display:block;font-size:10px;color:var(--mut)}",
 ".slbig{display:inline-flex;flex-wrap:wrap;align-items:center;gap:2px 7px;margin:3px 0;padding:4px 9px;border:1.5px solid #ef4444;border-radius:7px;background:rgba(239,68,68,.17);color:#fca5a5;font:800 12.5px/1.25 system-ui,sans-serif;letter-spacing:.02em;text-transform:none;vertical-align:middle}"
 ".slbig b{color:#fff;font-size:15px;font-weight:900}.slbig em{font-style:normal;font-weight:600;font-size:11.5px;color:#fecaca}"
 ".fp-g .sl,.rv-g .sl{background:rgba(239,68,68,.16)!important;border:1.5px solid #ef4444!important}.fp-g .sl small,.rv-g .sl small{color:#fca5a5;font-weight:800}.fp-g .sl b,.rv-g .sl b{color:#fff!important;font-size:15px}.fp-g .sl .slr,.rv-g .sl .slr{color:#fecaca;font-weight:600}\n"
 ".fp-g small{display:block;font-size:10px;color:var(--mut)}")
sub(I, ".sc-box .v.r{color:#ff3b3b}",
 ".sc-box>div:has(.v.sl){background:#2a0707;border-color:#ef4444}.sc-sl{position:relative;z-index:1;margin:6px -6px 0;padding:8px 10px;border-radius:11px;background:linear-gradient(90deg,#3a0808,#1c0404);border:1.5px solid #ef4444;color:#fca5a5;font:800 13px/1.2 var(--cond);letter-spacing:.04em;display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 9px}.sc-sl b{color:#fff;font-size:21px;letter-spacing:.02em}.sc-sl span{color:#fecaca;font-weight:600;font-size:12px;letter-spacing:0}\n.sc-box .v.r{color:#ff3b3b}")
# ---- Prime families + labels
sub(A, "const FAMN = { SMC: 'SMC', TREND: 'TREND', HIWIN: 'HI-WIN', ALC: '⚗ ALCHEMIST', FVG: 'FVG/iFVG' }", "const FAMN = { SMC: 'SMC', TREND: 'PRIME TREND', REVERSION: 'PRIME REVERSION', HIWIN: 'HI-WIN', ALC: '⚗ ALCHEMIST', FVG: 'FVG/iFVG' }")
sub(A, "d1: 'Daily trend agreement',", "d1: 'Daily trend agreement', w1d1: 'Weekly + Daily trend (HTF agent)', stretch: '1H stretch ≥ 3 ATR (cross pairs)',")
# ---- branding
s=open(R+A).read()
for o,n in [('SENTINEL METALS <span class="vip">XAU·XAG</span>','SENTINEL FX PRIME <span class="vip">4 AGENTS</span>'),('Download Sentinel Metals <span class="vip">XAU·XAG</span>','Download Sentinel FX Prime <span class="vip">4 AGENTS</span>'),
 ("'sentinel-metals-gbfx-xauxag-9q3t'","'sentinel-fxprime-gbfx-30m-7v2k'"),('Sentinel Metals','Sentinel FX Prime'),('SENTINEL METALS','SENTINEL FX PRIME'),
 ('When gold or silver stretches far','When a market stretches far'),('— 8 agents focused only on gold and silver','— 4 agents')]:
    s=s.replace(o,n)
open(R+A,'w').write(s)
s=open(R+I).read(); s=s.replace('<span class="vipb">XAU·XAG</span>','<span class="vipb">PRIME</span>').replace('Sentinel Metals','Sentinel FX Prime'); open(R+I,'w').write(s)
for f in ['public/sw.js','public/download.html','public/manifest.webmanifest']:
    s=open(R+f).read(); s=s.replace('Sentinel Metals','Sentinel FX Prime').replace('SENTINEL METALS','SENTINEL FX PRIME').replace("sentinel-metals-v1-7-tpsl","sentinel-fxprime-v1-0")
    s=s.replace('8 agents focused only on gold and silver','4 agents · 28 forex pairs + gold + silver').replace('Gold &amp; Silver · Android app v1.1 · 89 KB','28 forex pairs + Gold &amp; Silver · Android app v1.0')
    open(R+f,'w').write(s)
# push text: SL first (web push in sw.js + ntfy)
sub('lib/push.js', "return { t: `${i.dir === 'BUY' ? '🟢' : '🔴'} ${i.dir} ${i.sym} · ${i.grade} ${i.route === 'HIWIN' ? 'HI-WIN' : i.route}`, b: `Entry ${n(i.entry)} · SL ${n(i.sl)} · TP1 ${n(i.tp1)} · TP2 ${n(i.tp2)}${i.tp3 != null ? ' · TP3 ' + i.tp3 : ''}`,",
 "return { t: `${i.dir === 'BUY' ? '🟢' : '🔴'} ${i.dir} ${i.sym} · ⛔ SL ${n(i.sl)} · ${i.fam ? 'PRIME ' + i.fam : i.route}`, b: `⛔ STOP LOSS ${n(i.sl)}${i.slRisk ? ' (' + i.slRisk + ' risk)' : ''} · locked\\nEntry ${n(i.entry)} · TP1 ${n(i.tp1)} (whole trade closes)`,")
sub('public/sw.js', "title = `${s.dir === 'BUY' ? '🟢' : '🔴'} ${s.dir} ${s.sym} · ${g} ${s.route === 'HIWIN' ? 'HI-WIN' : s.route}`;\n        body = `Entry ${s.entry} · SL ${s.sl} · TP1 ${s.tp1} · TP2 ${s.tp2}${s.tp3 != null ? ' · TP3 ' + s.tp3 : ''}`;",
 "title = `${s.dir === 'BUY' ? '🟢' : '🔴'} ${s.dir} ${s.sym} · ⛔ SL ${s.sl} · ${s.fam ? 'PRIME ' + s.fam : s.route}`;\n        body = `⛔ STOP LOSS ${s.sl}${s.slRisk ? ' (' + s.slRisk + ' risk)' : ''} · locked\\nEntry ${s.entry} · TP1 ${s.tp1} (whole trade closes)`;")
print('MISSES:', miss)
