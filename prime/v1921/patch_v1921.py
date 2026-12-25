# Prime v1.9.21 — Gap Sniper: LONG / SHORT box drawn on the chart for every 🎯 setup (owner: "Did you draw the long and short with the tp and sl" → "Draw it on every setup").
# Open setups: blue TP side, red SL side, entry line, lot, time stop (all markets, all 3 lanes). Recently finished setups stay faded with ✅/❌ (losses are not hidden).
B = '/home/user/prime/app/src'
def rep(s, a, b, n=1):
    assert s.count(a) == n, (a[:90], s.count(a)); return s.replace(a, b)
def edit(p, pairs):
    s = open(B + '/' + p).read()
    for a, b in pairs: s = rep(s, a, b)
    open(B + '/' + p, 'w').write(s)
edit('lib/gapsniper/analyse.js', [
("until: w.t + L.tsH * 3600e3 };", "until: w.t + L.tsH * 3600e3, outT: out ? out.t : null };   // v1.9.21 outT = when TP/SL was hit (chart box end)"),
])
edit('lib/gapsniper/core.js', [("owner: who === 'owner', v: '1.4.0'", "owner: who === 'owner', v: '1.4.1'")])
edit('public/gs/app.js', [
("  const PJ = live ? d.proj : null; if (PJ) { hi = Math.max(hi, PJ.top); lo = Math.min(lo, PJ.bot); }",
 "  const PJ = live ? d.proj : null; if (PJ) { hi = Math.max(hi, PJ.top); lo = Math.min(lo, PJ.bot); }\n  if (live) for (const z of d.gaps) if (z.setup && z.st === 'setup' && !z.result && !z.skip) { const S = z.setup; hi = Math.max(hi, S.tp, S.sl, S.entry); lo = Math.min(lo, S.tp, S.sl, S.entry); }   // v1.9.21 the whole LONG/SHORT box fits"),
("  const LBL = [];   // v1.9.16 box labels are drawn after the candles, on a dark backing, so nothing hides them",
 """  const LBL = [];   // v1.9.16 box labels are drawn after the candles, on a dark backing, so nothing hides them
  let OPN = false; {   // v1.9.21 📐 LONG / SHORT box on every 🎯 setup: entry (white), TP (blue side), SL (red side), lot, time stop · finished ones faded with ✅/❌
    const SUx = t => { if (t < t0) return 0; let i = idxOf(t); if (i >= bars.length || bars[i][0] > t) i--; return Math.max(0, X(Math.max(0, i)) - cw / 2); };
    OPN = d.gaps.some(z => z.setup && !z.skip && z.st === 'setup' && !z.result && z.setup.t <= tEnd); let doneLbl = OPN; const doneSorted = d.gaps.filter(z => z.setup && z.result).sort((a, b) => b.setup.outT - a.setup.outT);
    for (const z of d.gaps) { const S = z.setup; if (!S || z.skip) continue; const open = z.st === 'setup' && !z.result; if (!open && !(S.outT && S.outT >= t0 && S.t <= tEnd)) continue; if (open && S.t > tEnd) continue;
      const x0 = SUx(S.t), x1 = open ? W - padR : Math.min(W - padR, Math.max(x0 + 6, SUx(S.outT) + cw)); if (x0 >= W - padR - 4) continue;
      const ye = Y(S.entry), ys = Y(S.sl), yt = Y(S.tp), up = z.d > 0, hl = y => { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); };
      c.globalAlpha = open ? 1 : .5; c.fillStyle = 'rgba(59,158,255,.20)'; c.fillRect(x0, Math.min(ye, yt), x1 - x0, Math.abs(yt - ye)); c.fillStyle = 'rgba(255,77,79,.22)'; c.fillRect(x0, Math.min(ye, ys), x1 - x0, Math.abs(ys - ye));
      c.lineWidth = 1.3; c.strokeStyle = '#e5e5e5'; hl(ye); c.strokeStyle = '#ff4d4f'; hl(ys); c.strokeStyle = '#3b9eff'; hl(yt); c.lineWidth = 1; c.globalAlpha = 1;
      const lx = Math.max(2, Math.min(x0 + 3, W - padR - 190)), Lt = lotsFor(d.s, S.entry, S.sl);
      if (open) LBL.push(['#fff', `${up ? '▲ LONG' : '▼ SHORT'} · entry ${fx(S.entry, dp)}${Lt ? ' · ' + Lt.lots + ' lot' : ''}`, lx, ye + (up ? 12 : -4)], ['#8cc8ff', `TP ${fx(S.tp, dp)} · +1R`, lx, yt + (up ? -4 : 12)], ['#ff8a8b', `SL ${fx(S.sl, dp)} · −1R · time stop ${watD(S.until)}`, lx, ys + (up ? 12 : -4)]);
      else if (!doneLbl && z === doneSorted[0]) { doneLbl = true; const win = z.result === 'win'; LBL.push([win ? '#86efac' : '#ff8a8b', `${up ? '▲ LONG' : '▼ SHORT'} ${win ? '✅ TP hit' : z.result === 'loss' ? '❌ SL hit' : '⏱ time stop'}`, lx, win ? yt + (up ? -4 : 12) : ys + (up ? 12 : -4)]); } } }"""),
("cand = (NX.pats || []).filter(p => p.dir && !p.now)", "cand = OPN ? [] : (NX.pats || []).filter(p => p.dir && !p.now)"),   # v1.9.21 less clutter while a LONG/SHORT box is open
("  c.font = 'bold 10px sans-serif'; for (const [col, tx, x, y] of LBL) { const w = c.measureText(tx).width; c.fillStyle = 'rgba(0,0,0,.72)'; c.fillRect(x - 2, y - 10, w + 4, 13); c.fillStyle = col; c.fillText(tx, x, y); }",
 "  c.font = 'bold 10px sans-serif'; const PL = []; for (const [col, tx, x, y0] of LBL) { const w = c.measureText(tx).width; let y = y0; for (const dy of [0, 13, -13, 26, -26, 39]) { const yy = Math.max(11, Math.min(H - 4, y0 + dy)); if (!PL.some(r => x < r[0] + r[2] + 2 && r[0] < x + w + 2 && Math.abs(r[1] - yy) < 13)) { y = yy; break; } } PL.push([x, y, w]); c.fillStyle = 'rgba(0,0,0,.72)'; c.fillRect(x - 2, y - 10, w + 4, 13); c.fillStyle = col; c.fillText(tx, x, y); }   // v1.9.21 labels never cover each other"),
("  const used = [Y(d.future.px), ...NXY];", "  const used = [Y(d.future.px), ...NXY, ...PL.filter(r => r[0] < W * .55 && r[0] + r[2] > W * .55 - 32).map(r => r[1] - 4)];"),
("👻 grey candles right of NOW", "📐 blue/red box with lines = LONG/SHORT setup (white entry · blue TP · red SL; faded = finished) · 👻 grey candles right of NOW"),
])
edit('public/gs/guide.html', [('</div>\n\n<div class="card" id="peek">', '''<p><b>📐 LONG / SHORT box.</b> Every 🎯 setup is drawn like a TradingView long/short tool: a white line at the entry, a blue box up to the TP (+1R) and a red box down to the SL (−1R), for a SHORT the other way round. The labels show the entry, your lot size (from your account size and risk), TP, SL and the time stop. When the setup finishes the box stays faded for a few candles with ✅ TP hit or ❌ SL hit, so losses are never hidden.</p>
</div>

<div class="card" id="peek">''')])
w = open(B + '/public/sw.js').read(); w = rep(w, "sentinel-fxprime-v1-9-20-projected", "sentinel-fxprime-v1-9-21-longshort"); open(B + '/public/sw.js', 'w').write(w)
print('v1.9.21 patched')
