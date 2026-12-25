# Prime v1.9.20 — Gap Sniper 🔮 PROJECTED CANDLES (owner: "put up projected candles stick pattern" → app "Everything on gap", style "Both"):
# 1) 👻 ghost candles: the next 5 candles' likely size (wick = 80% range, body = middle 50% of closes), drawn right of NOW on every market × lane.
#    From the market's own last 600 candles (no look-ahead). Out-of-sample test: inside wicks 79–81%, close inside body ~50%, up ~50% (no direction).
# 2) "If this candle closes here…": the pattern the forming candle makes at each closing price + the tested gap-next % after it + gap fail/flip prices.
# 3) fix: v1.9.19 comment had swallowed the candle wicks + Future Map range line.
import os, shutil
B = '/home/user/prime/app/src'
def rep(s, a, b, n=1):
    assert s.count(a) == n, (a[:90], s.count(a)); return s.replace(a, b)
def edit(p, pairs):
    s = open(B + '/' + p).read()
    for a, b in pairs: s = rep(s, a, b)
    open(B + '/' + p, 'w').write(s)
shutil.copy('/home/user/prime/v1920/nextc.js', B + '/lib/gapsniper/nextc.js')
edit('lib/gapsniper/core.js', [
("  function topNews() {", "  function nextOf(s, ln) { try { const L = AN.LANES[ln], g = L.G === 'W' ? 'D' : L.G, m = LIVE.M[s], px = m.form.M15 ? m.form.M15.c : 0; return NXC.of(m[g], m.form[g], g, LIVE.dpOf(s), px); } catch (e) { return null; } }   // v1.9.20 🔮 projected candles (built on request)\n  function topNews() {"),
("bars: barsOf(s, ln),", "bars: barsOf(s, ln), nextc: nextOf(s, ln),"),
("owner: who === 'owner', v: '1.3.1'", "owner: who === 'owner', v: '1.4.0'"),
])
s = open(B + '/lib/gapsniper/core.js').read()
i = s.index("module.exports = function createGS"); s = s[:i] + "const NXC = require('./nextc');   // v1.9.20\n" + s[i:]
open(B + '/lib/gapsniper/core.js', 'w').write(s)
edit('public/gs/app.js', [
# fix: wicks + Future Map range were inside a // comment
("c.globalAlpha = 1;   // v1.9.19: the live candle is solid c.beginPath();", "c.globalAlpha = 1; /* v1.9.19: the live candle is solid */ c.beginPath();"),
("   // v1.9.19: far lines no longer squash the candles for (const l of lvl)", " /* v1.9.19: far lines no longer squash the candles */ for (const l of lvl)"),
# room for 5 ghost candles right of NOW
("RM = live ? 3 : 0, cw =", "NX = live && d.nextc && d.nextc.ghost && d.nextc.ghost.length ? d.nextc : null, RM = live ? (NX ? 7 : 3) : 0, cw ="),
("  const pad = (hi - lo) * 0.06 || hi * 0.001;", "  if (NX) for (const g of NX.ghost) { hi = Math.max(hi, g.hi); lo = Math.min(lo, g.lo); }   // v1.9.20\n  const pad = (hi - lo) * 0.06 || hi * 0.001;"),
("  if (d.fakeC) { const m = {}; for (const [t, fk, nw] of d.fakeC) m[t] = [fk, nw];", """  const NXY = []; if (NX) {   // v1.9.20 👻 ghost candles (size only, grey = no direction) + the nearest "if it closes here" pattern lines
    const n0 = bars.length, w2 = Math.max(1, cw * .32);
    NX.ghost.forEach((g, k) => { const x = X(n0 + k); c.strokeStyle = 'rgba(215,215,225,.6)'; c.setLineDash([2, 2]); c.beginPath(); c.moveTo(x, Y(g.hi)); c.lineTo(x, Y(g.lo)); c.stroke();
      const y1 = Y(g.b2), y2 = Y(g.b1); c.setLineDash([]); c.fillStyle = 'rgba(215,215,225,.22)'; c.fillRect(x - w2, y1, w2 * 2, Math.max(1, y2 - y1)); c.strokeStyle = 'rgba(225,225,235,.7)'; c.strokeRect(x - w2, y1, w2 * 2, Math.max(1, y2 - y1)); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x - w2, Y(g.mid) - .5, w2 * 2, 1); });
    const gx = Math.max(2, Math.min(X(n0) - cw / 2, W - padR - 118)); const gy = Math.max(22, Y(NX.ghost[NX.ghost.length - 1].hi) - 5); NXY.push(gy - 4); LBL.push(['#d0d0d8', '👻 next 5 · size only', gx, gy]);
    const lv2 = p => p.up ? p.lo : p.down ? p.hi : (p.lo + p.hi) / 2, cand = (NX.pats || []).filter(p => p.dir && !p.now), pick = [cand.find(p => p.dir > 0 && p.up) || cand.find(p => p.dir > 0), cand.find(p => p.dir < 0 && p.down) || cand.find(p => p.dir < 0)].filter(Boolean);
    const xs = X(n0 - 1) - cw / 2;
    for (const p of pick) { const pr = lv2(p), yy = Y(pr); if (yy < 12 || yy > H - 12) continue; c.strokeStyle = p.dir > 0 ? 'rgba(59,158,255,.85)' : 'rgba(255,77,79,.85)'; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(xs, yy); c.lineTo(W - padR, yy); c.stroke(); c.setLineDash([]);
      NXY.push(yy + (p.dir > 0 ? -7 : 7)); c.font = 'bold 10px sans-serif'; const tx = `${p.up ? 'close ≥' : p.down ? 'close ≤' : 'close ≈'} ${pr.toFixed(dp)} → ${p.name.slice(0, 20)}`, tw = c.measureText(tx).width; LBL.push([p.dir > 0 ? '#8cc8ff' : '#ff8a8b', tx, Math.max(2, W - padR - tw - 4), yy + (p.dir > 0 ? -3 : 11)]); } }
  if (d.fakeC) { const m = {}; for (const [t, fk, nw] of d.fakeC) m[t] = [fk, nw];"""),
("  const used = [Y(d.future.px)];", "  const used = [Y(d.future.px), ...NXY];   // v1.9.20 Future Map % labels skip the projected-candle labels"),
("   ${whereHtml(d)}\n", "   ${whereHtml(d)}\n   ${nextHtml(d)}\n"),
("// v1.9.18 📰 real-time news + ⚠ fake-candle filter", """// v1.9.20 🔮 projected candles card: 👻 next 5 candles (size) + "if this candle closes here" patterns + gap fail prices
function nextHtml(d) { const N = d.nextc; if (!N) return ''; const dp = d.dp, tf = N.tf, tl = t => tf === 'D' ? watD(t).slice(0, 5) : wat(t), mins = N.closeAt ? Math.max(0, Math.round((N.closeAt - Date.now()) / 60e3)) : null;
  const gl = N.ghost.map((g, k) => `<tr><td>+${k + 1} <span class="mut sm">${tl(g.t)}</span></td><td class="up">${fx(g.hi, dp)}</td><td>${fx(g.b1, dp)} – ${fx(g.b2, dp)}</td><td class="dn">${fx(g.lo, dp)}</td></tr>`).join('');
  const pr = (N.pats || []).map(p => { const where = p.now ? '<b>right now</b> (if it closed at the current price)' : p.up ? `close above <b>${fx(p.lo, dp)}</b>` : p.down ? `close below <b>${fx(p.hi, dp)}</b>` : `close between <b>${fx(p.lo, dp)} – ${fx(p.hi, dp)}</b>`, ic = p.dir > 0 ? '<b class="up">▲</b>' : p.dir < 0 ? '<b class="dn">▼</b>' : '<b class="mut">◆</b>';
    return `<div class="nwr">${ic} <b>${esc(p.name)}</b> <span class="sm">· ${where}</span>${p.gap != null ? `<div class="sm mut">After it, the next candle made a gap ${p.gap}% of the time (normal ${N.base}%)</div>` : ''}</div>`; }).join('');
  const px = N.px, A = N.atr || 1, gz = d.gaps.filter(z => (z.st === 'fresh' || z.st === 'touched' || (z.st === 'setup' && !z.result)) && Math.min(Math.abs(px - z.top), Math.abs(px - z.bot)) / A < 2).slice(0, 4);
  const gr = gz.map(z => { const buy = z.d > 0, mid = (z.top + z.bot) / 2; return `<div class="nwr"><b class="${buy ? 'up' : 'dn'}">${buy ? 'BUY' : 'SELL'} zone</b> ${z.kind} ${fx(z.bot, dp)}–${fx(z.top, dp)}<div class="sm">• close ${buy ? 'below' : 'above'} <b>${fx(buy ? z.bot : z.top, dp)}</b> → the gap <b>FAILS</b> and flips to a ${buy ? 'SELL' : 'BUY'} zone${z.st !== 'setup' ? `<br>• price inside + a ${buy ? '<span class="up">blue</span>' : '<span class="dn">red</span>'} ${d.etf || '15m'} candle closes ${buy ? 'above' : 'below'} <b>${fx(mid, dp)}</b> → 🎯 ${buy ? 'BUY' : 'SELL'} setup` : ''}</div></div>`; }).join('');
  return `<div class="card nextc"><h3>🔮 Projected candles · ${tf}</h3>
   <div class="sm" style="margin-bottom:6px">👻 The grey candles right of NOW on the chart. <b>Wick</b> = where the candle's high and low usually reach (8 in 10). <b>Body</b> = where it usually closes (5 in 10). <b>White line</b> = middle. From this market's own last 600 ${tf} candles.</div>
   <table><tr><th>Candle</th><th>Likely high</th><th>Likely close</th><th>Likely low</th></tr>${gl}</table>
   ${N.pats ? `<h3 style="margin-top:12px">🕯 If this ${tf} candle closes here…</h3><div class="sm mut">It closes at ${tf === 'D' ? watD(N.closeAt) : tl(N.closeAt)} WAT${mins != null && tf !== 'D' ? ` (in ${mins >= 60 ? Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm' : mins + ' min'})` : ''}. ${N.nowP && N.nowP.length ? `Right now it would be: <b>${N.nowP.map(esc).join(', ')}</b>.` : ''}</div>${pr || '<div class="sm mut">No pattern within 1.5 ATR of price.</div>'}` : '<div class="sm mut" style="margin-top:8px">Market closed: no forming candle.</div>'}
   ${gr ? `<h3 style="margin-top:12px">🎯 What the close means for the gaps</h3>${gr}` : ''}
   <div class="note">Tested honestly on ${N.test.n} (H1, H4, Daily), using only past candles: the real candle stayed inside the ghost wicks <b>${N.test.wick}%</b> of the time and closed inside the ghost body <b>${N.test.body}%</b>. It went up ${N.test.up}% of the time, so the ghosts are grey: <b>they show SIZE, not direction</b>. Candle patterns did not beat costs in testing. Use this to plan stops and targets, not as a buy/sell signal.</div></div>`; }
// v1.9.18 📰 real-time news + ⚠ fake-candle filter"""),
("dashed white box = the cand", "👻 grey candles right of NOW = projected size of the next 5 candles · blue/red dashed lines = close here → pattern · dashed white box = the cand"),
])
edit('public/gs/index.html', [(".wherec{", ".nextc{border-color:#3d3d48!important}.nextc td,.nextc th{font-size:12px;padding:4px 3px}\n.wherec{")])
edit('public/gs/guide.html', [
('<li><a href="#news">', '<li><a href="#projected">🔮 Projected candles (👻 + "if it closes here")</a></li>\n<li><a href="#news">'),
('<div class="card" id="news" ', '''<div class="card" id="projected" style="border-color:#3d3d48"><h2>🔮 Projected candles</h2>
<p><b>👻 Ghost candles.</b> Right of the NOW candle the chart draws 5 grey see-through candles: the next 5 candles of that lane (1H, 4H or Daily). The <b>wick</b> shows where the high and low usually reach (8 times in 10). The <b>body</b> shows where the candle usually closes (5 times in 10). The white line is the middle. They are measured on that market's own last 600 candles, so quiet markets get small ghosts and wild ones get big ghosts.</p>
<p><b>🕯 If this candle closes here…</b> Gap Sniper tries every closing price for the candle that is forming now and tells you which candlestick pattern it would make: for example "close above 0.96776 → Three white soldiers". Each one shows how often a gap formed on the next candle after that pattern. On the chart the nearest bullish one is a blue dashed line and the nearest bearish one is a red dashed line.</p>
<p><b>🎯 What the close means for the gaps.</b> For each live gap near price: the closing price that makes it FAIL (and flip), and the price a 15m candle must close past to make a 🎯 setup.</p>
<div class="warn"><b>Honest test</b> (6 markets, last 5,000 candles of 1H, 4H and Daily, only past candles used): the real candle stayed inside the ghost wicks 79–81% of the time and closed inside the ghost body about 50% of the time, as designed. It went up about 50% of the time, which is why the ghosts are grey: they show <b>size, not direction</b>. Use them for stops, targets and "how far can it go", not as buy or sell signals.</div>
</div>
<div class="card" id="news" '''),
])
w = open(B + '/public/sw.js').read(); w = rep(w, "sentinel-fxprime-v1-9-19-chart", "sentinel-fxprime-v1-9-20-projected"); open(B + '/public/sw.js', 'w').write(w)
print('v1.9.20 patched')
