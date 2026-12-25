# v1.9.16 front end (exec'd by patch_v1916.py: B, rep available)
p=B+'/public/gs/app.js'; s=open(p).read()
# helpers: lot size from Prime's own settings (sfx.lotCfg, same as every Prime plan)
s=rep(s,"let LOCKED = false;",
"""let LOCKED = false;
// v1.9.16 lot size for the owner TEST box — uses Prime's own account/risk setting (sfx.lotCfg, default $5,000 · 0.25%)
const lotCfgGS = () => { try { const c = JSON.parse(localStorage.getItem('sfx.lotCfg')) || {}; return { acct: +c.acct > 0 ? +c.acct : 5000, risk: +c.risk > 0 ? +c.risk : 0.25 }; } catch { return { acct: 5000, risk: 0.25 }; } };
function usdPerUnit(sym) {   // $ for a 1.0 price move on 1 lot (FX 100,000 · Gold 100 oz · Silver 5,000 oz)
  const units = /XAU/.test(sym) ? 100 : /XAG/.test(sym) ? 5000 : 100000, q = sym.slice(3); if (q === 'USD') return units;
  const L = (OV && OV.list) || [], px = k => { const m = L.find(x => x.s === k); return m ? m.px : null; };
  let r = px('USD' + q); if (r) return units / r; r = px(q + 'USD'); if (r) return units * r; return null;
}
function lotsFor(sym, entry, sl) { const u = usdPerUnit(sym), c = lotCfgGS(), risk$ = c.acct * c.risk / 100, dist = Math.abs(entry - sl); if (!u || !(dist > 0)) return null;
  const raw = risk$ / (dist * u), lots = Math.max(0.01, Math.floor(raw * 100 + 1e-9) / 100); return { lots, risk$, real: lots * dist * u, perR: lots * dist * u, c, over: raw < 0.01 }; }
const money = v => '$' + (v >= 100 ? Math.round(v).toLocaleString() : v.toFixed(2));
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-lotgs]'); if (!b) return; e.preventDefault(); const c = lotCfgGS();
  const a = prompt('Your account size in $ (same setting as Prime plans):', c.acct); if (a == null) return; const r = prompt('Risk per trade in % (e.g. 0.25):', c.risk); if (r == null) return;
  if (!(+a > 0) || !(+r > 0) || +r > 10) { toast('Enter a positive account size and a risk between 0.01% and 10%'); return; }
  try { localStorage.setItem('sfx.lotCfg', JSON.stringify({ acct: +a, risk: +r })); } catch { } if (cur) drawSheet(cur); });""")
# market card badges
s=rep(s,"  if (v.forming) b.push(`<span class=\"bd form\">",
"""  if (v.proj) b.push(`<span class="bd pj">🔭 ${v.proj.d > 0 ? '▲' : '▼'} gap next candle · ${v.proj.p}%</span>`);
  const tst = OV && OV.tests ? OV.tests.filter(t => t.sym === x.s && t.st === 'open') : []; if (tst.length) b.push(`<span class="bd tst">🧪 ${tst.map(t => (t.d > 0 ? 'LONG' : 'SHORT')).join(' · ')} TEST</span>`);
  if (v.forming) b.push(`<span class="bd form">""")
s=rep(s,"const cnt = { form: L.filter(x => x.v.forming).length, setup: L.filter(x => x.v.setup).length, touch: L.filter(x => x.v.touched).length };",
        "const cnt = { form: L.filter(x => x.v.forming).length, setup: L.filter(x => x.v.setup).length, touch: L.filter(x => x.v.touched).length, proj: L.filter(x => x.v.proj).length, test: OV.tests ? new Set(OV.tests.filter(t => t.st === 'open').map(t => t.sym)).size : 0 };")
s=rep(s,"if (filt === 'metal') list = L.filter(x => /XA/.test(x.s));",
        "if (filt === 'metal') list = L.filter(x => /XA/.test(x.s)); if (filt === 'proj') list = L.filter(x => x.v.proj); if (filt === 'test') list = L.filter(x => OV.tests && OV.tests.some(t => t.sym === x.s && t.st === 'open'));")
s=rep(s,"['touch', '◎ At a gap ' + cnt.touch], ['metal', 'Gold & Silver']]",
        "['touch', '◎ At a gap ' + cnt.touch], ['proj', '🔭 Gap coming ' + cnt.proj], ['metal', 'Gold & Silver'], ...(OV.owner ? [['test', '🧪 Owner TEST ' + cnt.test]] : [])]")
s=rep(s,"list.sort((a, b) => (!!b.v.setup - !!a.v.setup) || (!!b.v.forming - !!a.v.forming) ||",
        "list.sort((a, b) => (!!b.v.setup - !!a.v.setup) || (!!b.v.forming - !!a.v.forming) || (!!b.v.proj - !!a.v.proj) ||")
# detail sheet: forecast card + owner TEST card (after the early-peek card, before the zoom bar)
s=rep(s,"   <div class=\"zbar\"><button data-z=\"out\"",
"""   ${projHtml(d)}${testsHtml(d)}
   <div class="zbar"><button data-z="out\"""")
s=rep(s,"// v1.9.15 zoomable chart",
r"""// v1.9.16 🔭 gap forecast card (everyone with Gap Sniper)
function projHtml(d) { const f = d.proj; if (!f) return ''; const dp = d.dp, up = f.d > 0;
  return `<div class="card pjc"><h3>🔭 Gap forecast · next ${d.tf} candle</h3><div><b class="${up ? 'up' : 'dn'}">${up ? 'Bullish gap ▲ (BUY zone)' : 'Bearish gap ▼ (SELL zone)'}</b> expected · <b class="big" style="font-size:18px">${f.p}%</b></div>
   <div class="pbar" style="height:8px;margin:6px 0"><i style="width:${f.p}%;background:#a78bfa"></i></div>
   <div class="sm">The last ${d.tf} candle closed <b>${f.x} ATR</b> ${up ? 'above' : 'below'} the candle before (${up ? 'high' : 'low'} <b class="tab">${fx(f.edge, dp)}</b>). In <b>${(f.n || 0).toLocaleString()}</b> past cases (30 markets, 2009–2026) the next candle finished a gap <b>${f.p}%</b> of the time.</div>
   <div class="sm" style="margin-top:4px">Likely zone <b class="tab">${fx(f.bot, dp)} – ${fx(f.top, dp)}</b> · decided at ${wat(f.closeAt)} WAT${d.tf === 'D' ? ' (Daily close)' : ''}</div>
   ${f.now ? `<div class="sm" style="margin-top:4px">Right now: ${f.now === 'yes' ? '✅ the forming candle is already making the gap' : `⏳ not yet — price is still near ${fx(f.edge, dp)}`}</div>` : ''}
   <div class="note"><b>Not a trade.</b> It forecasts that a gap will form, not where price goes after. Entering on the forecast alone lost after costs in testing. Use it to get ready, then follow ⚡ → 🎯 as usual.</div></div>`; }
// v1.9.16 🧪 OWNER-ONLY Daily Long/Short TEST card (the server only sends this to the owner)
function testsHtml(d) { if (!d.tests || !d.tests.length) return ''; const dp = d.dp, I = d.testInfo || {}, R = d.testRec || {};
  return d.tests.slice(0, 3).map(t => { const lone = t.type === 'LONE', up = t.d > 0, risk = Math.abs(t.entry - t.sl), L = lotsFor(d.s, t.entry, t.sl), S = lone ? I.LONE : I.FADE, rec = R[t.type] || {};
    const now = d.future.px, mvA = ((now - t.entry) * t.d / (t.atr || risk)).toFixed(2), open = t.st === 'open', res = open ? '' : `<b class="${t.r >= 0 ? 'up' : 'dn'}">${t.st === 'time' ? 'closed on time' : t.st === 'win' ? '✅ closed in profit' : '❌ closed at a loss'} · ${t.r >= 0 ? '+' : ''}${t.r}R</b> <span class="mut sm">exit ${t.exit}${t.why ? ' · ' + t.why : ''}</span>`;
    const rows = [[`Entry <span class="mut">(Daily open ${watD(t.fillT)})</span>`, `<b>${fx(t.entry, dp)}</b>`], [`⛔ Stop loss <span class="mut">(${lone ? '1.5' : '1'} ATR)</span>`, `<b class="dn">${fx(t.sl, dp)}</b> <span class="mut sm">−1R</span>`],
      lone ? [`🚪 Exit rule`, `a Daily candle <b>closes ${up ? 'below' : 'above'} ${fx(t.edge, dp)}</b> (back in the gap) · no fixed TP`] : [`🎯 Take profit`, `<b class="up">${fx(t.tp, dp)}</b> <span class="mut sm">+2R</span>`],
      lone ? [`Targets to watch`, `2R <b class="tab">${fx(t.t1, dp)}</b> · 3R <b class="tab">${fx(t.t2, dp)}</b> <span class="mut sm">(avg winner ${S ? '+' + S.avgWin + 'R' : ''})</span>`] : [`Risk : reward`, `1 : 2`],
      [`⏱ Time stop`, `after ${t.maxBars} Daily candles${lone ? ' (≈ 6 weeks)' : ' (≈ 2 weeks)'}`]];
    const lot = L ? `📦 <b>${L.lots.toFixed(2)} lots</b> · loses ≈ <b>${money(L.real)}</b> at the SL${L.over ? ' <span class="dn">(0.01 is above your risk)</span>' : ''} · ${lone ? `+2R ≈ <b class="up">${money(2 * L.perR)}</b> · +3R ≈ <b class="up">${money(3 * L.perR)}</b>` : `TP ≈ <b class="up">+${money(2 * L.perR)}</b>`}<div class="mut sm">${L.c.risk}% of ${money(L.c.acct)} <button class="plbtn" data-lotgs="1">✎ change</button></div>` : '<span class="mut sm">Lot size: needs the USD price of this market</span>';
    const why = lone ? `Candle 2 closed ${t.x} ATR ${up ? 'above' : 'below'} candle 1 while ${/XA/.test(d.s) ? `the US dollar's market-wide strength (${t.sQ}) pointed the OTHER way` : `the market-wide strength of ${d.s.slice(0, 3)} (${t.sB}) vs ${d.s.slice(3)} (${t.sQ}) pointed the OTHER way`} (breadth ${t.breadth}). A move that is this pair's own tends to keep going.`
      : `Ran ${t.run} ATR in 10 Daily candles, volatility ×${t.vol}, and the last candle closed off its extreme. The test trades against the stretch.`;
    const st = lone ? `${S.n} trades 2009–2026 · <b class="up">+${S.avg}R</b> per trade after costs · win ${S.win}% · avg win +${S.avgWin}R, avg loss ${S.avgLoss}R · older 70% +${S.train}R → newest 30% <b>+${S.test}R</b> · double costs still +${S.cost2}R · worst run ${S.streak} losses in a row`
      : `${S.n} trades · +${S.avg}R · win ${S.win}% · older +${S.train}R → newest +${S.test}R · <b class="dn">⚠ the same rule loses on 4H (${S.h4}R) and 1H (${S.h1}R): it may be luck</b>`;
    return `<div class="card tstc"><div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">🧪 Owner TEST · ${lone ? 'LONE GAP' : 'DAILY FADE'}</h3><span class="bd ${up ? 'buy' : 'sell'}" style="font-size:13px">${up ? '▲ LONG' : '▼ SHORT'}</span></div>
     <div class="sm" style="margin:6px 0">${open ? `Open · price now <b class="tab">${fx(now, dp)}</b> (<b class="${mvA >= 0 ? 'up' : 'dn'}">${mvA >= 0 ? '+' : ''}${mvA} ATR</b> from entry)${Math.abs(mvA) > 0.8 && Date.now() - t.fillT < 864e5 ? ' · <span class="dn">far from entry now — the test counts the Daily open</span>' : ''}` : res}</div>
     <table class="sm">${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>
     <div class="plots" style="margin-top:8px">${lot}</div>
     <div class="sm" style="margin-top:6px"><b>Why:</b> ${why}</div><div class="sm" style="margin-top:4px"><b>Tested:</b> ${st}</div>
     <div class="sm" style="margin-top:4px"><b>Live record:</b> ${rec.n ? `${rec.n} closed · ${rec.w} won · <b class="${rec.r >= 0 ? 'up' : 'dn'}">${rec.r >= 0 ? '+' : ''}${rec.r}R</b>` : 'none closed yet'}${rec.open ? ` · ${rec.open} open` : ''}</div>
     <div class="note">👑 Owner-only TEST · members never see it · no auto-trade. ${lone ? 'Only 30% win: expect long losing runs and keep the risk small.' : 'Unproven: watch it, do not trust it yet.'}</div></div>`; }).join(''); }
// v1.9.15 zoomable chart""")
# chart: include TEST box levels in the price range, draw forecast zone + Long/Short box
s=rep(s,"  const lvl = live ? d.future.levels.filter(l => l.distA < 2.5) : []; for (const l of lvl) { hi = Math.max(hi, l.p); lo = Math.min(lo, l.p); }",
"""  const TB = live && d.tf === 'D' && d.tests ? d.tests.find(t => t.st === 'open') : null;
  const lvl = live && !TB ? d.future.levels.filter(l => l.distA < 2.5) : []; for (const l of lvl) { hi = Math.max(hi, l.p); lo = Math.min(lo, l.p); }   // v1.9.16: Future Map lines hidden while the TEST box is drawn (less clutter)
  if (TB) for (const p of [TB.entry, TB.sl, TB.type === 'LONE' ? TB.t1 : TB.tp]) { hi = Math.max(hi, p); lo = Math.min(lo, p); }
  const PJ = live ? d.proj : null; if (PJ) { hi = Math.max(hi, PJ.top); lo = Math.min(lo, PJ.bot); }""")
s=rep(s,"  bars.forEach((b, i) => { const up = b[4] >= b[1], col = b[5] ?",
"""  const LBL = [];   // v1.9.16 box labels are drawn after the candles, on a dark backing, so nothing hides them
  if (PJ) { const hasF = bars.length && bars[bars.length - 1][5], i1 = Math.max(0, bars.length - (hasF ? 3 : 2)), x0 = X(i1) - cw / 2, xe = W - padR, y0 = Y(PJ.top), y1 = Y(PJ.bot);
    c.fillStyle = 'rgba(167,139,250,.16)'; c.fillRect(x0, y0, xe - x0, Math.max(2, y1 - y0)); c.strokeStyle = '#a78bfa'; c.setLineDash([5, 3]); c.strokeRect(x0, y0, xe - x0, Math.max(2, y1 - y0)); c.setLineDash([]);
    c.font = 'bold 10px sans-serif'; const tx = `🔭 gap next candle ${PJ.p}%`, tw = c.measureText(tx).width; LBL.push(['#c4b5fd', tx, Math.max(2, xe - tw - 4), PJ.d > 0 ? y0 - 4 : y1 + 11]); }
  if (TB) { let k = bars.findIndex(b => b[0] >= TB.fillT); if (k < 0) k = bars.length - 1; const x0 = X(k) - cw / 2, xe = W - padR, ye = Y(TB.entry), ys = Y(TB.sl), tgt = TB.type === 'LONE' ? TB.t1 : TB.tp, yt = Y(tgt);
    c.fillStyle = 'rgba(59,158,255,.17)'; c.fillRect(x0, Math.min(ye, yt), xe - x0, Math.abs(yt - ye)); c.fillStyle = 'rgba(255,77,79,.19)'; c.fillRect(x0, Math.min(ye, ys), xe - x0, Math.abs(ys - ye));
    c.lineWidth = 1.4; c.strokeStyle = '#e5e5e5'; c.beginPath(); c.moveTo(x0, ye); c.lineTo(xe, ye); c.stroke(); c.strokeStyle = '#ff4d4f'; c.beginPath(); c.moveTo(x0, ys); c.lineTo(xe, ys); c.stroke(); c.strokeStyle = '#3b9eff'; c.beginPath(); c.moveTo(x0, yt); c.lineTo(xe, yt); c.stroke();
    if (TB.type === 'LONE') { const y3 = Y(TB.t2); if (y3 > 6 && y3 < H - 6) { c.setLineDash([2, 3]); c.beginPath(); c.moveTo(x0, y3); c.lineTo(xe, y3); c.stroke(); c.setLineDash([]); } const yx = Y(TB.edge); c.strokeStyle = '#d4af37'; c.setLineDash([6, 3]); c.beginPath(); c.moveTo(x0, yx); c.lineTo(xe, yx); c.stroke(); c.setLineDash([]); }
    c.lineWidth = 1; const lx = Math.max(2, Math.min(x0 + 3, xe - 150)), side = TB.d > 0 ? '▲ LONG' : '▼ SHORT';
    LBL.push(['#fff', `🧪 ${side} TEST · entry ${TB.entry}`, lx, ye + (TB.d > 0 ? 12 : -4)], ['#ff8a8b', `SL ${TB.sl} · −1R`, lx, ys + (TB.d > 0 ? 12 : -4)], ['#8cc8ff', TB.type === 'LONE' ? `2R ${TB.t1}` : `TP ${TB.tp} · +2R`, lx, yt + (TB.d > 0 ? -4 : 12)]);
    if (TB.type === 'LONE') LBL.push(['#d4af37', `exit if a Daily closes ${TB.d > 0 ? 'below' : 'above'} ${TB.edge}`, lx, Y(TB.edge) + (TB.d > 0 ? -4 : 12)]); }
  bars.forEach((b, i) => { const up = b[4] >= b[1], col = b[5] ?""")
# results: forecast check + owner TEST record
s=rep(s,"   <div class=\"card\"><h3>What 3 rounds of testing found</h3>",
"""   ${(() => { const P = STATS.proj || {}, ks = Object.keys(P); return `<div class="card"><h3>🔭 Gap forecast check</h3>${ks.length ? `<table class="sm"><tr><th>Lane</th><th>Checked</th><th>Came true</th><th>Expected</th></tr>${ks.map(k => `<tr><td>${k.toLowerCase()}</td><td>${P[k].n}</td><td><b>${Math.round(100 * P[k].held / P[k].n)}%</b></td><td>${P[k].p}%</td></tr>`).join('')}</table>` : '<div class="sm mut">No forecasts checked yet.</div>'}<div class="note">A forecast "came true" when the next candle really finished the gap. It is never a buy or sell signal.</div></div>`; })()}
   ${STATS.testRec ? (() => { const R = STATS.testRec, row = (k, n) => `<tr><td>${n}</td><td>${R[k].n}</td><td>${R[k].n ? Math.round(100 * R[k].w / R[k].n) + '%' : '—'}</td><td class="${R[k].r >= 0 ? 'up' : 'dn'}">${R[k].r >= 0 ? '+' : ''}${R[k].r}R</td><td>${R[k].open}</td></tr>`;
     const L = (STATS.tests || []).slice(0, 15).map(t => `<tr data-s="${t.sym}" style="cursor:pointer"><td><b class="${t.d > 0 ? 'up' : 'dn'}">${t.sym}</b><div class="mut sm">${t.type === 'LONE' ? 'lone gap' : 'fade'} · ${t.d > 0 ? 'LONG' : 'SHORT'}</div></td><td class="sm tab">${watD(t.fillT)}</td><td class="sm">${t.st}</td><td class="${t.r > 0 ? 'up' : t.r < 0 ? 'dn' : 'mut'}">${t.r != null ? (t.r > 0 ? '+' : '') + t.r + 'R' : '—'}</td></tr>`).join('');
     return `<div class="card tstc"><h3>🧪 Owner TEST · Daily Long/Short (only you see this)</h3><table class="sm"><tr><th>Test</th><th>Closed</th><th>Win</th><th>Total</th><th>Open</th></tr>${row('LONE', 'Lone gap')}${row('FADE', 'Daily fade')}</table>${L ? `<table class="sm" style="margin-top:8px"><tr><th>Trade</th><th>Entry day</th><th>Status</th><th>R</th></tr>${L}</table>` : ''}<div class="note">Back-test: Lone gap +0.36R/trade (win 30%, 384 trades, positive on old and new data and with double costs) · Daily fade +0.42R but it fails on 4H/1H. Members never see these. No auto-trade.</div></div>`; })() : ''}
   <div class="card"><h3>What 3 rounds of testing found</h3>""")
s=rep(s,"GB_FX Gap Sniper v1.0.1 inside Sentinel FX Prime","GB_FX Gap Sniper v1.1 inside Sentinel FX Prime")
s=rep(s,"const ICON = { result: '🏁', setup: '🎯', peek: '⚡', gap: '▣', touch: '◎', invalid: '✖' };","const ICON = { result: '🏁', setup: '🎯', peek: '⚡', gap: '▣', touch: '◎', invalid: '✖', proj: '🔭' };")
s=rep(s,"['peek', '⚡ Forming'], ['gap', '▣ New gaps']","['peek', '⚡ Forming'], ['proj', '🔭 Forecasts'], ['gap', '▣ New gaps']")
open(p,'w').write(s)

# CSS
p=B+'/public/gs/index.html'; s=open(p).read()
s=rep(s,".bd.form{background:#2a2410;",".bd.pj{background:#1d1533;color:#c4b5fd}.bd.tst{background:#0f2a1a;color:#86efac;border:1px solid #1f5c36}.pjc{border-color:#3b2a66!important}.tstc{border-color:#1f5c36!important;background:#06110a!important}.tstc table td{padding:4px 2px;vertical-align:top}.plots{background:#0b0a06;border:1px solid #2a2410;border-radius:10px;padding:8px 10px;font-size:12.5px}.plbtn{background:none;border:1px solid #5a4a17;color:var(--gold2);border-radius:7px;font-size:11px;padding:1px 7px;margin-left:4px}\n.bd.form{background:#2a2410;")
open(p,'w').write(s)

# guide section
p=B+'/public/gs/guide.html'; s=open(p).read()
s=rep(s,'<li><a href="#peek">⚡ Early peek + survival %</a></li>','<li><a href="#peek">⚡ Early peek + survival %</a></li>\n<li><a href="#forecast">🔭 Gap forecast (one candle ahead)</a></li>')
s=rep(s,'<div class="card" id="agents"><h2>8 · The 4 agents + grades A/B/C</h2>',
'''<div class="card" id="forecast" style="border-color:#3b2a66"><h2>🔭 Gap forecast (one candle ahead)</h2>
<p>The early peek sees a gap while its candle is forming. The <b>gap forecast</b> comes one step earlier: right after candle 2 closes, it says if the <b>next</b> candle is likely to finish a gap.</p>
<p>The rule: how far candle 2 <b>closed</b> beyond candle 1's high (bullish) or low (bearish), measured in ATR. Tested on 2009–2026 OANDA candles, 28 FX pairs + Gold + Silver:</p>
<div class="qa"><div><b>Closed 0.5–0.75 ATR beyond</b><span>about 57–59% chance the next candle finishes a gap</span></div><div><b>0.75–1 ATR beyond</b><span>about 72–76%</span></div><div><b>1–1.5 ATR beyond</b><span>about 83–88%</span></div><div><b>More than 1.5 ATR beyond</b><span>about 95%</span></div></div>
<p>Normally only about 8% of candles finish a gap, so this is a strong forecast. It looks the same on old and new data.</p>
<p>Where you see it: the <b>🔭 gap next candle · %</b> badge on a market card, the <b>🔭 Gap coming</b> filter, a purple dashed box on the chart, and a 🔭 card on the market screen. The Results tab checks every forecast live.</p>
<div class="warn"><b>Not a trade.</b> The forecast says a gap will form, not where price goes after it. Buying or selling on the forecast alone lost money after costs on 1H, 4H and Daily. Use it to get ready, then follow the normal ⚡ → 🎯 steps.</div>
</div>
<div class="card" id="agents"><h2>8 · The 4 agents + grades A/B/C</h2>''')
open(p,'w').write(s)
s=open(B+'/public/gs/app.js').read()
s=rep(s,"c.globalAlpha = 1; });","c.globalAlpha = 1; });\n  c.font = 'bold 10px sans-serif'; for (const [col, tx, x, y] of LBL) { const w = c.measureText(tx).width; c.fillStyle = 'rgba(0,0,0,.72)'; c.fillRect(x - 2, y - 10, w + 4, 13); c.fillStyle = col; c.fillText(tx, x, y); }")
open(B+'/public/gs/app.js','w').write(s)
print('front end patched')
