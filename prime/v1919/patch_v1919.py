# Prime v1.9.19 — Gap Sniper chart fixes from the owner's AUDCAD screenshot ("Price so below" → "All"):
# 1) newest candle solid (not pale) + empty space on the right  2) price line = the live candle's price, never "spread 0"
# 3) candles fill the chart (far Future Map lines no longer squash them)  4) 📍 "Price now" box: inside / above / below / through each gap
import os
B = '/home/user/prime/app/src'
def rep(s, a, b, n=1):
    assert s.count(a) == n, (a[:90], s.count(a)); return s.replace(a, b)
def edit(p, pairs):
    s = open(B + '/' + p).read()
    for a, b in pairs: s = rep(s, a, b)
    open(B + '/' + p, 'w').write(s)
# memory (free server, 120 MB heap): spreads + volume stored as small integers; chart candles built only when a market is opened
edit('lib/gapsniper/live.js', [
("sp: ba && x.ask ? Math.max(x.ask.h - x.bid.h, x.ask.l - x.bid.l) : 0, spc: ba && x.ask ? x.ask.c - x.bid.c : 0 };", "sp: ba && x.ask ? Math.round(Math.max(x.ask.h - x.bid.h, x.ask.l - x.bid.l) * 1e5) : 0, spc: ba && x.ask ? Math.round((x.ask.c - x.bid.c) * 1e5) : 0 }; /* v1.9.19: spread in 0.00001 units, integers = less memory */"),
])
edit('lib/gapsniper/analyse.js', [
("  const bars = G.b.slice(-250).map(b => [b.t, b.o, b.h, b.l, b.c]); if (fb) bars.push([fb.t, fb.o, fb.h, fb.l, fb.c, 1]);", "  const bars = null;   // v1.9.19: built on request in core.barsOf (memory)"),
])
edit('lib/gapsniper/core.js', [
("  function topNews() {", "  function barsOf(s, ln) { const L = AN.LANES[ln], g = L.G === 'W' ? 'D' : L.G, arr = LIVE.M[s][g] || [], fb = LIVE.M[s].form[g]; const out = arr.slice(-250).map(b => [b.t, b.o, b.h, b.l, b.c]); if (fb) out.push([fb.t, fb.o, fb.h, fb.l, fb.c, 1]); return out; }   // v1.9.19\n  function topNews() {"),
("spread: LIVE.M[s].spread, ...v,", "spread: LIVE.M[s].spread || (LIVE.M[s].form.H1 && LIVE.M[s].form.H1.spc / 1e5) || null, ...v, bars: barsOf(s, ln),"),   # v1.9.19: live pricing down → spread from the latest 1H bid/ask
("spread: m.spread, nw: soonOf(s), lanes });", "spread: m.spread || (m.form.H1 && m.form.H1.spc / 1e5) || null, nw: soonOf(s), lanes });"),
("owner: who === 'owner', v: '1.3.0'", "owner: who === 'owner', v: '1.3.1'"),
])
edit('public/gs/app.js', [
("const col = z.st === 'invalid' ? '120,120,130' : z.d > 0 ? '59,158,255' : '255,77,79'; c.fillStyle = `rgba(${col},${z.st === 'invalid' ? .10 :", "const used0 = z.st === 'invalid' || z.st === 'done', col = used0 ? '120,120,130' : z.d > 0 ? '59,158,255' : '255,77,79'; c.fillStyle = `rgba(${col},${used0 ? .10 :"),   # v1.9.19: finished setups greyed (zone used up)
("c.fillText(`${z.kind} ${z.grade}`, x0 + 3,", "c.fillText(z.st === 'done' ? `${z.result === 'win' ? '✅ TP' : z.result === 'loss' ? '❌ SL' : '⏱'} used` : `${z.kind} ${z.grade}`, x0 + 3,"),
("spread ${fx(d.spread, dp)}", "spread ${d.spread ? fx(d.spread, dp) : '—'}"),
("  const dp = d.dp, padR = 64, cw = (W - padR - 6) / bars.length;", "  const dp = d.dp, padR = 64, RM = live ? 3 : 0, cw = (W - padR - 6) / (bars.length + RM);   // v1.9.19: empty space right of the newest candle"),
("  const lvl = live && !TB ? d.future.levels.filter(l => l.distA < 2.5) : [];", "  const rg0 = hi - lo, lvl = live && !TB ? d.future.levels.filter(l => l.distA < 2.5 && l.p <= hi + rg0 * .25 && l.p >= lo - rg0 * .25) : [];   // v1.9.19: far lines no longer squash the candles"),
("const up = b[4] >= b[1], col = b[5] ? (up ? '#9fcfff' : '#ffaaab') : (up ? '#3b9eff' : '#ff4d4f'); c.strokeStyle = col; c.fillStyle = col; c.globalAlpha = b[5] ? .55 : 1;",
 "const up = b[4] >= b[1], col = up ? '#3b9eff' : '#ff4d4f'; c.strokeStyle = col; c.fillStyle = col; c.globalAlpha = 1;   // v1.9.19: the live candle is solid"),
("c.fillRect(X(i) - Math.max(1, cw * .35), yo, Math.max(2, cw * .7), Math.max(1, yc - yo)); c.globalAlpha = 1; });",
 "c.fillRect(X(i) - Math.max(1, cw * .35), yo, Math.max(2, cw * .7), Math.max(1, yc - yo)); c.globalAlpha = 1;\n    if (b[5]) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.setLineDash([2, 2]); c.strokeRect(X(i) - Math.max(1, cw * .35) - 2, yo - 2, Math.max(2, cw * .7) + 4, Math.max(1, yc - yo) + 4); c.setLineDash([]); if (cw >= 9) { c.fillStyle = '#d4af37'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText('NOW', X(i), Math.min(H - 3, Y(b[3]) + 11)); c.textAlign = 'left'; } } });"),
("  const px = d.future.px; if (px <= hi && px >= lo) {",
 "  const lb = bars[bars.length - 1], px = live && lb && lb[5] ? lb[4] : d.future.px;   // v1.9.19: price line = the live candle's price\n  if (px > hi || px < lo) { c.fillStyle = '#d4af37'; c.font = 'bold 10px sans-serif'; const tx = (px > hi ? '▲ ' : '▼ ') + 'price ' + px.toFixed(dp) + (px > hi ? ' (above)' : ' (below)'); c.fillText(tx, W - padR - c.measureText(tx).width - 4, px > hi ? 20 : H - 18); }\n  if (px <= hi && px >= lo) {"),
("gold lines = Future Map levels</div>\n   <div class=\"card\"><h3>🔮 Future Map</h3>", "gold lines = Future Map levels · dashed white box = the candle still forming</div>\n   ${whereHtml(d)}\n   <div class=\"card\"><h3>🔮 Future Map</h3>"),
("// v1.9.18 📰 real-time news + ⚠ fake-candle filter", r'''// v1.9.19 📍 where is price right now vs every live gap (inside / above / below / went through)
function whereHtml(d) { const F = d.future, dp = d.dp, lb = d.bars && d.bars[d.bars.length - 1], px = lb && lb[5] ? lb[4] : F.px, A = F.atr || 0;
  const near = z => A && Math.min(Math.abs(px - z.top), Math.abs(px - z.bot), px <= z.top && px >= z.bot ? 0 : 9) / A < 2;
  const act = d.gaps.filter(z => z.st === 'fresh' || z.st === 'touched' || (z.st === 'setup' && !z.result) || ((z.st === 'done' || z.st === 'invalid') && near(z))).sort((a, b) => Math.abs((a.top + a.bot) / 2 - px) - Math.abs((b.top + b.bot) / 2 - px)).slice(0, 4);
  const rows = act.map(z => { const buy = z.d > 0, inZ = px <= z.top && px >= z.bot, above = px > z.top, mid = (z.top + z.bot) / 2, dA = A ? ((inZ ? 0 : above ? px - z.top : z.bot - px) / A).toFixed(1) : '?';
    const nm = `<b class="${buy ? 'up' : 'dn'}">${buy ? 'BUY' : 'SELL'} zone</b> ${z.kind} ${fx(z.bot, dp)}–${fx(z.top, dp)}`; let t, ic = '📍';
    if (z.st === 'done') { ic = z.result === 'win' ? '✅' : z.result === 'loss' ? '❌' : '⏱'; t = `This ${buy ? 'BUY' : 'SELL'} setup is <b>finished</b> (${z.result === 'win' ? 'hit TP' : z.result === 'loss' ? 'hit SL' : 'closed on the time stop'}). The zone is used up: no new trade from it. Price is ${inZ ? 'inside' : above ? 'above' : 'below'} it.`; }
    else if (z.st === 'setup' && z.setup) { const S = z.setup; ic = '🎯'; t = `${buy ? 'BUY' : 'SELL'} setup is <b>OPEN</b> (watch-only): entry ${S.entry} · SL <span class="dn">${S.sl}</span> · TP <span class="up">${S.tp}</span>. Price is ${fx(Math.abs(px - S.entry), dp)} ${(px - S.entry) * z.d >= 0 ? '<b class="up">in profit</b>' : '<b class="dn">in loss</b>'} from entry. Do not open a new trade here.`; }
    else if (z.st === 'invalid') { ic = '✖'; t = `This gap <b>FAILED</b> (a candle closed through it). ${z.kind === 'FVG' ? 'It flipped to the opposite zone (iFVG).' : ''} Ignore it.`; }
    else if (inZ) t = `Price is <b>INSIDE</b> it now. Wait for a ${buy ? '<span class="up">blue</span>' : '<span class="dn">red</span>'} candle to close back ${buy ? 'above' : 'below'} ${fx(mid, dp)}. No trade before 🎯.`;
    else if (buy && above) t = `Price is <b>ABOVE</b> it by ${dA} ATR. Wait for price to come DOWN into it.`;
    else if (!buy && !above) t = `Price is <b>BELOW</b> it by ${dA} ATR. Wait for price to come UP into it.`;
    else if (buy) { ic = '⚠'; t = `Price went <b>BELOW</b> it (${dA} ATR through). If this ${d.tf} candle CLOSES below ${fx(z.bot, dp)}, the gap FAILS and flips to a SELL zone.`; }
    else { ic = '⚠'; t = `Price went <b>ABOVE</b> it (${dA} ATR through). If this ${d.tf} candle CLOSES above ${fx(z.top, dp)}, the gap FAILS and flips to a BUY zone.`; }
    return `<div class="nwr"><div>${ic} ${nm}</div><div class="sm">${t}</div></div>`; }).join('');
  return `<div class="card wherec"><h3>📍 Price now · ${fx(px, dp)}</h3>${rows || `<div class="sm mut">No live ${d.tf} gap near price right now.</div>`}</div>`; }
// v1.9.18 📰 real-time news + ⚠ fake-candle filter'''),
])
edit('public/gs/index.html', [(".bd.nw{", ".wherec{border-color:#5a4a17!important}\n.bd.nw{")])
w = open(B + '/public/sw.js').read(); w = rep(w, "sentinel-fxprime-v1-9-18-news", "sentinel-fxprime-v1-9-19-chart"); open(B + '/public/sw.js', 'w').write(w)
print('v1.9.19 patched')
