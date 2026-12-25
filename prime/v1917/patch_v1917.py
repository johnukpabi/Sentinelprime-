# Prime v1.9.17 — Gap Sniper: 🕯 every candlestick pattern (43) on every candle with its tested numbers + forecast fine-tune
# + owner TEST Lone Gap: stop to entry at +1R, ⭐ STRONG (gap ≥ 1 ATR). Apply after v1914 → v1915 → v1916.
import shutil, os
B='/home/user/prime/app/src'; H=os.path.dirname(os.path.abspath(__file__))
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a[:80],s.count(a)); return s.replace(a,b)
for f in ['lone.js','cpat.js','candle-stats.json']: shutil.copy(H+'/'+f, B+'/lib/gapsniper/'+f)

p=B+'/lib/gapsniper/analyse.js'; s=open(p).read()
s=rep(s,"let PJ = null; try { PJ = require('./proj-table.json'); } catch { }",
 "let PJ = null; try { PJ = require('./proj-table.json'); } catch { }\nconst CP = require('./cpat'); let CS = null; try { CS = require('./candle-stats.json'); } catch { }   // v1.9.17 🕯 43 candlestick patterns + their tested numbers")
s=rep(s,"  // ── Future Map: where price can reach next, with real touch chances",
"""  // ── v1.9.17 🕯 candle patterns on the closed candles (+ the forming one "so far"), and the forecast fine-tune (only effects that repeated on old AND new data)
  let cpats = [], cpLast = [], cpForm = [];
  if (CS) { const n = G.b.length; for (let j = Math.max(7, n - 250); j < n; j++) { const ps = CP.patternsAt(G.b, j, G.atr[j]); if (ps.length) cpats.push([G.b[j].t, ps.map(x => x.k)]); if (j === n - 1) cpLast = ps; }
    if (fb && fb.t > G.b[n - 1].t) { try { cpForm = CP.patternsAt(G.b.concat([fb]), n, G.atr[n - 1]); } catch { } }
    if (proj && CS.adj[L.G]) { let adj = 0; const why = []; for (const x of cpLast) { const a = CS.adj[L.G][x.k]; if (a) { adj += a; why.push(x.name); } } if (adj) { proj.p0 = proj.p; proj.p = Math.max(1, Math.min(99, Math.round(proj.p + adj))); proj.adj = adj; proj.adjWhy = why.join(' + '); } } }
  // ── Future Map: where price can reach next, with real touch chances""")
s=rep(s,"gaps, setups, forming, proj, future,","gaps, setups, forming, proj, cpats, cpLast, cpForm, cstats: CS ? CS.tf[L.G] : null, cbase: CS ? CS.base[L.G] : null, future,")
open(p,'w').write(s)

p=B+'/lib/gapsniper/core.js'; s=open(p).read()
s=rep(s,"forming: v.forming, proj: v.proj, setup:","forming: v.forming, proj: v.proj, cp: (v.cpLast || []).filter(x => x.dir).map(x => [x.name, x.dir]).slice(0, 1), setup:")
open(p,'w').write(s)

p=B+'/public/gs/app.js'; s=open(p).read()
# card badge
s=rep(s,"  if (v.proj) b.push(`<span class=\"bd pj\">","  if (v.cp && v.cp.length) b.push(`<span class=\"bd cp\">🕯 ${esc(v.cp[0][0])} ${v.cp[0][1] > 0 ? '▲' : '▼'}</span>`);\n  if (v.proj) b.push(`<span class=\"bd pj\">")
# forecast adjustment line
s=rep(s,"   ${f.now ? `<div class=\"sm\" style=\"margin-top:4px\">Right now:",
        "   ${f.adj ? `<div class=\"sm mut\" style=\"margin-top:4px\">🕯 Adjusted ${f.adj > 0 ? '+' : ''}${f.adj} points (from ${f.p0}%) because candle 2 is a <b>${esc(f.adjWhy)}</b>: a tested effect that repeated on old and new data.</div>` : ''}\n   ${f.now ? `<div class=\"sm\" style=\"margin-top:4px\">Right now:")
# candle pattern card after the TEST card
s=rep(s,"   ${projHtml(d)}${testsHtml(d)}","   ${projHtml(d)}${testsHtml(d)}${cpHtml(d)}")
s=rep(s,"// v1.9.16 🔭 gap forecast card (everyone with Gap Sniper)",
r"""// v1.9.17 🕯 candle patterns: every pattern on the last candles + all 43 with their tested numbers on this timeframe
const CPC = { dragonfly: 'DD', gravestone: 'GD', longleg: 'LD', doji: 'D', hammer: 'H', hangman: 'HM', shootstar: 'SS', invhammer: 'IH', spin: 'ST', marubozuB: 'M', marubozuS: 'M', beltB: 'BH', beltS: 'BH', wideB: 'W', wideS: 'W', pinB: 'P', pinS: 'P', nr7: 'N7', inside: 'IB', outside: 'OB', engB: 'E', engS: 'E', haramiB: 'Ha', haramiS: 'Ha', hcrossB: 'HC', hcrossS: 'HC', pierce: 'PL', darkcloud: 'DC', tweezB: 'TB', tweezS: 'TT', kickB: 'K', kickS: 'K', mstar: 'MS', mdstar: 'MD', estar: 'ES', edstar: 'ED', babyB: 'AB', babyS: 'AB', soldiers: '3S', crows: '3C', '3inUp': '3I', '3inDn': '3I', '3outUp': '3O', '3outDn': '3O', strikeB: 'LS', strikeS: 'LS', rise3: 'R3', fall3: 'F3' };
function cpStat(d, k) { const x = d.cstats && d.cstats[k]; if (!x) return '<span class="mut">not enough history</span>';
  const r1 = x.avg1R, ok = x.edge; return `${x.dir ? `went its way after 5 candles <b>${x.right5}%</b> · 1R trade <b class="${r1 >= 0 ? 'up' : 'dn'}">${r1 >= 0 ? '+' : ''}${r1}R</b> · ` : ''}gap next candle <b>${x.gap}%</b> <span class="mut">(normal ${d.cbase}%)</span> · ${x.n.toLocaleString()} cases${x.dir ? (ok ? ' · <span class="up">slightly + on old and new data (small, may be luck)</span>' : ' · <span class="mut">no edge after costs</span>') : ''}`; }
function cpHtml(d) { if (!d.cstats) return ''; const dp = d.dp, last = (d.cpats || []).slice(-6).reverse(), byT = {}; for (const [t, ks] of d.cpats || []) byT[t] = ks;
  const S = d.cstats, nm = k => (S[k] && S[k].name) || k, ar = k => S[k] && S[k].dir > 0 ? '<b class="up">▲ bullish</b>' : S[k] && S[k].dir < 0 ? '<b class="dn">▼ bearish</b>' : '<span class="mut">• neutral</span>';
  const rows = last.map(([t, ks]) => ks.map(k => `<div class="cpr"><div><span class="cpc">${CPC[k] || '?'}</span> <b>${esc(nm(k))}</b> ${ar(k)} <span class="mut sm">· ${watD(t)} WAT</span></div><div class="sm">${cpStat(d, k)}</div></div>`).join('')).join('');
  const form = (d.cpForm || []).map(x => `<div class="cpr" style="opacity:.75"><div><span class="cpc">${CPC[x.k] || '?'}</span> <b>${esc(x.name)}</b> ${ar(x.k)} <span class="mut sm">· forming candle, so far (not final)</span></div></div>`).join('');
  const all = Object.entries(S).sort((a, b) => (b[1].avg1R ?? -9) - (a[1].avg1R ?? -9)).map(([k, x]) => `<tr><td><span class="cpc">${CPC[k] || '?'}</span> ${esc(x.name)}</td><td>${x.dir > 0 ? '<span class="up">▲</span>' : x.dir < 0 ? '<span class="dn">▼</span>' : '•'}</td><td>${x.right5 != null ? x.right5 + '%' : '—'}</td><td class="${x.avg1R >= 0 ? 'up' : 'dn'}">${x.avg1R != null ? (x.avg1R >= 0 ? '+' : '') + x.avg1R : '—'}</td><td>${x.gap}%</td><td class="mut">${x.n.toLocaleString()}</td></tr>`).join('');
  return `<div class="card cpcard"><h3>🕯 Candle patterns · ${d.tf}</h3>${form}${rows || '<div class="sm mut">No pattern on the last candles.</div>'}
   <details style="margin-top:8px"><summary class="sm" style="color:var(--gold2);cursor:pointer">All 43 patterns on ${d.tf} (${Object.keys(S).length} bull/bear kinds): tested numbers</summary><div style="overflow-x:auto"><table class="sm" style="margin-top:6px"><tr><th>Pattern</th><th></th><th>Way after 5</th><th>1R trade</th><th>Gap next</th><th>Cases</th></tr>${all}</table></div></details>
   <div class="note">43 patterns tested on 2009–2026 OANDA candles (1H, 4H, Daily, 30 markets, costs included). On 1H and 4H <b>none</b> beat costs. On Daily a few are slightly positive (+0.01 to +0.17R), about what luck alone gives. Use them to <b>read</b> the candle, not as buy/sell signals. Letters on the chart = these patterns.</div></div>`; }
// v1.9.16 🔭 gap forecast card (everyone with Gap Sniper)""")
# chart markers (drawn with the other labels, after the candles)
s=rep(s,"  c.font = 'bold 10px sans-serif'; for (const [col, tx, x, y] of LBL)",
"""  if (d.cpats) { const m = {}; for (const [t, ks] of d.cpats) m[t] = ks; const big = cw >= 7; c.font = 'bold 8px sans-serif'; c.textAlign = 'center';   // letters when zoomed in, dots when zoomed out
    bars.forEach((b, i) => { const ks = m[b[0]]; if (!ks || b[5]) return; const S = d.cstats || {}, k = ks.find(q => S[q] && S[q].dir) || ks[0], dir = S[k] ? S[k].dir : 0, code = CPC[k] || '';
      if (!big && !dir) return; c.fillStyle = dir > 0 ? '#7cc4ff' : dir < 0 ? '#ff9a9b' : '#8a8a94'; const y = dir > 0 ? Math.min(H - 4, Y(b[3]) + (big ? 10 : 5)) : Math.max(big ? 9 : 4, Y(b[2]) - (big ? 3 : 5));
      if (big) c.fillText(code, X(i), y); else { c.beginPath(); c.arc(X(i), y, 1.8, 0, 7); c.fill(); } });
    c.textAlign = 'left'; }
  c.font = 'bold 10px sans-serif'; for (const [col, tx, x, y] of LBL)""")
s=rep(s,"${d.tf} candles · blue/red boxes = live gaps","🕯 dots / letters = candle patterns (zoom in for letters, list below) · ${d.tf} candles · blue/red boxes = live gaps")
# owner TEST card: break-even + STRONG
s=rep(s,"""<h3 style="margin:0">🧪 Owner TEST · ${lone ? 'LONE GAP' : 'DAILY FADE'}</h3>""","""<h3 style="margin:0">🧪 Owner TEST · ${lone ? 'LONE GAP' : 'DAILY FADE'}${t.strong ? ' <span class="bd str">⭐ STRONG</span>' : ''}</h3>""")
s=rep(s,"""const now = d.future.px, mvA = ((now - t.entry) * t.d / (t.atr || risk)).toFixed(2), open = t.st === 'open', res = open ? '' : `<b class="${t.r >= 0 ? 'up' : 'dn'}">${t.st === 'time' ? 'closed on time' : t.st === 'win' ? '✅ closed in profit' : '❌ closed at a loss'}""",
"""const now = d.future.px, mvA = ((now - t.entry) * t.d / (t.atr || risk)).toFixed(2), open = t.st === 'open', res = open ? '' : `<b class="${t.r >= 0 ? 'up' : 'dn'}">${t.st === 'time' ? 'closed on time' : t.st === 'win' ? '✅ closed in profit' : t.st === 'be' ? '🛡 stopped at entry (break-even)' : '❌ closed at a loss'}""")
s=rep(s,"""[`⛔ Stop loss <span class="mut">(${lone ? '1.5' : '1'} ATR)</span>`, `<b class="dn">${fx(t.sl, dp)}</b> <span class="mut sm">−1R</span>`],""",
"""[`⛔ Stop loss <span class="mut">(${lone ? '1.5' : '1'} ATR)</span>`, `<b class="dn">${fx(t.sl, dp)}</b> <span class="mut sm">−1R</span>${t.be ? ' → <b class="up">moved to entry ✅</b>' : ''}`], ...(lone ? [[`🛡 Break-even`, `when price reaches +1R (<b class="tab">${fx(t.entry + t.d * risk, dp)}</b>) the stop moves to entry${t.be ? ' · <b class="up">done</b>' : ''}`]] : []),""")
s=rep(s,"""    const st = lone ? `${S.n} trades 2009–2026 · <b class="up">+${S.avg}R</b> per trade after costs · win ${S.win}% · avg win +${S.avgWin}R, avg loss ${S.avgLoss}R · older 70% +${S.train}R → newest 30% <b>+${S.test}R</b> · double costs still +${S.cost2}R · worst run ${S.streak} losses in a row`""",
"""    const st = lone ? `with the stop to entry at +1R: ${S.n} trades 2009–2026 · <b class="up">+${S.avg}R</b> per trade after costs · losing trades <b>${S.lossPct}%</b> (was ${S.prevLossPct}%) · older 70% +${S.train}R → newest 30% <b>+${S.test}R</b>${t.strong ? ` · ⭐ STRONG gaps (≥ 1 ATR): ${S.strong.n} trades · +${S.strong.avg}R · losing ${S.strong.lossPct}% · newest +${S.strong.test}R (small sample)` : ''} · avg winner +${S.avgWin}R`""")
s=rep(s,"${lone ? 'Only 30% win: expect long losing runs and keep the risk small.' : 'Unproven: watch it, do not trust it yet.'}",
        "${lone ? 'Losses still happen (about half the trades). The stop to entry turns many of them into ~0. Keep the risk small.' : 'Unproven: watch it, do not trust it yet.'}")
s=rep(s,"""    c.fillStyle = 'rgba(59,158,255,.17)'; c.fillRect(x0, Math.min(ye, yt), xe - x0, Math.abs(yt - ye));""",
"""    if (TB.be) LBL.push(['#86efac', '🛡 SL moved to entry (break-even)', Math.max(2, Math.min(x0 + 3, xe - 170)), ye + (TB.d > 0 ? -16 : 24)]);
    c.fillStyle = 'rgba(59,158,255,.17)'; c.fillRect(x0, Math.min(ye, yt), xe - x0, Math.abs(yt - ye));""")
s=rep(s,"Back-test: Lone gap +0.36R/trade (win 30%, 384 trades, positive on old and new data and with double costs)","Back-test: Lone gap with stop to entry at +1R: +0.31R/trade, losing trades 56% (was 70%), positive on old and new data · ⭐ STRONG (gap ≥ 1 ATR) +0.71R, losing 47%")
s=rep(s,"GB_FX Gap Sniper v1.1 inside Sentinel FX Prime","GB_FX Gap Sniper v1.2 inside Sentinel FX Prime")
open(p,'w').write(s)

p=B+'/public/gs/index.html'; s=open(p).read()
s=rep(s,".bd.pj{",".bd.cp{background:#1a1408;color:#f3d77a;border:1px solid #3a2e10}.bd.str{background:#2a2410;color:#ffd966;font-size:11px;margin-left:4px}.cpcard{border-color:#3a2e10!important}.cpr{padding:6px 0;border-bottom:1px solid #1a1a1f}.cpr:last-child{border-bottom:0}.cpc{display:inline-block;min-width:22px;text-align:center;font-size:10px;font-weight:800;background:#1d1d22;color:var(--gold2);border-radius:5px;padding:1px 4px}\n.bd.pj{")
open(p,'w').write(s)

p=B+'/public/gs/guide.html'; s=open(p).read()
s=rep(s,'<li><a href="#forecast">🔭 Gap forecast (one candle ahead)</a></li>','<li><a href="#forecast">🔭 Gap forecast (one candle ahead)</a></li>\n<li><a href="#candles">🕯 Candle patterns (all 43)</a></li>')
s=rep(s,'<div class="card" id="agents"><h2>8 · The 4 agents + grades A/B/C</h2>',
'''<div class="card" id="candles" style="border-color:#3a2e10"><h2>🕯 Candle patterns (all 43)</h2>
<p>Gap Sniper names the candlestick pattern on every candle: doji (4 kinds), hammer, hanging man, inverted hammer, shooting star, spinning top, marubozu, belt hold, wide-range candle, pin bar, NR7, inside and outside bar, engulfing, harami, harami cross, piercing line, dark cloud, tweezers, kickers, morning and evening (doji) star, abandoned baby, three soldiers, three crows, three inside and three outside up/down, three-line strike, and rising/falling three methods.</p>
<p>On the chart each pattern shows as a small letter: blue below the candle = bullish, red above = bearish, grey = neutral. The <b>🕯 Candle patterns</b> card lists the last ones with their tested numbers on that timeframe. Open "All 43 patterns" to see every one.</p>
<div class="qa"><div><b>Way after 5:</b> <span>how often price was on the pattern's side 5 candles later</span></div><div><b>1R trade:</b> <span>average result per trade (next open, stop beyond the pattern, TP 1R, costs included)</span></div><div><b>Gap next:</b> <span>how often the next candle finished a gap with this candle in the middle (small inside candles almost never do, big candles often do)</span></div></div>
<div class="warn"><b>The honest result:</b> on 1H and 4H not one pattern beat costs. On Daily a few were slightly positive (+0.01 to +0.17R), about what luck alone would give. Patterns help you <b>read</b> a candle. They are not buy or sell signals.</div>
<p>A few pattern effects repeated on old and new data, so they fine-tune the 🔭 forecast: an <b>outside bar</b> lowers the gap chance (3–10 points), and a bullish marubozu or belt hold on 1H raises it by about 7 points.</p>
</div>
<div class="card" id="agents"><h2>8 · The 4 agents + grades A/B/C</h2>''')
open(p,'w').write(s)

w=open(B+'/public/sw.js').read(); w=rep(w,"sentinel-fxprime-v1-9-16-gsproj","sentinel-fxprime-v1-9-17-candles"); open(B+'/public/sw.js','w').write(w)
p=B+'/lib/gapsniper/core.js'; s=open(p).read(); s=rep(s,"owner: who === 'owner', v: '1.1.0'","owner: who === 'owner', v: '1.2.0'"); open(p,'w').write(s)
print('v1.9.17 patched')
