// v1.9.15 zoomable chart (owner: "I can't zoom it"): pinch = zoom · drag = scroll back in time · ＋ − buttons · ⤢ bigger · double-tap = reset
const VW = { n: 60, off: 0, tall: false, key: '' };
function chart(d) {
  const cv = $('#cv'); if (!cv || !d || !d.bars || d.bars.length < 3) return;
  const key = d.s + '|' + d.lane; if (VW.key !== key) { VW.key = key; VW.n = Math.min(60, d.bars.length); VW.off = 0; }
  const all = d.bars, N = all.length; VW.n = Math.round(Math.max(12, Math.min(N, VW.n))); VW.off = Math.round(Math.max(0, Math.min(N - VW.n, VW.off)));
  const end = N - VW.off, bars = all.slice(Math.max(0, end - VW.n), end), live = VW.off === 0;
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = VW.tall ? Math.round(Math.max(380, Math.min(innerHeight * 0.7, 640))) : 300;
  cv.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'); c.scale(dpr, dpr);
  const dp = d.dp, padR = 64, cw = (W - padR - 6) / bars.length;
  let dur = Infinity; for (let i = Math.max(1, N - 12); i < N; i++) dur = Math.min(dur, all[i][0] - all[i - 1][0]);
  let hi = -Infinity, lo = Infinity; for (const b of bars) { hi = Math.max(hi, b[2]); lo = Math.min(lo, b[3]); }
  const lvl = live ? d.future.levels.filter(l => l.distA < 2.5) : []; for (const l of lvl) { hi = Math.max(hi, l.p); lo = Math.min(lo, l.p); }
  const pad = (hi - lo) * 0.06 || hi * 0.001; hi += pad; lo -= pad; const Y = p => 8 + (hi - p) / (hi - lo) * (H - 16), X = i => 3 + i * cw + cw / 2;
  const t0 = bars[0][0], tEnd = bars[bars.length - 1][0] + dur, idxOf = t => { for (let i = 0; i < bars.length; i++) if (bars[i][0] >= t) return i; return bars.length; };
  c.strokeStyle = '#141418'; c.lineWidth = 1; for (let k = 0; k <= 4; k++) { const yy = 8 + k * (H - 16) / 4; c.beginPath(); c.moveTo(0, yy); c.lineTo(W - padR, yy); c.stroke(); c.fillStyle = '#55555e'; c.font = '10px sans-serif'; c.fillText((hi - k * (hi - lo) / 4).toFixed(dp), W - padR + 4, yy + 3); }
  for (const z of d.gaps) {
    if (z.tc > tEnd + dur || (z.invAt && z.invAt < t0)) continue;   // gap is outside the part of the chart you are looking at
    const tcI = z.tc < t0 ? 0 : idxOf(z.tc) - 1, x0 = z.tc < t0 ? 0 : Math.max(0, X(Math.max(0, tcI - 2)) - cw / 2), x1 = z.invAt && z.invAt <= tEnd ? X(Math.min(bars.length - 1, idxOf(z.invAt))) : W - padR, y0 = Y(z.top), y1 = Y(z.bot);
    const col = z.st === 'invalid' ? '120,120,130' : z.d > 0 ? '59,158,255' : '255,77,79'; c.fillStyle = `rgba(${col},${z.st === 'invalid' ? .10 : z.st === 'touched' || z.st === 'setup' ? .28 : .17})`; c.fillRect(x0, y0, x1 - x0, Math.max(1, y1 - y0));
    c.strokeStyle = `rgba(${col},.8)`; c.setLineDash(z.kind === 'iFVG' ? [4, 3] : []); c.strokeRect(x0, y0, x1 - x0, Math.max(1, y1 - y0)); c.setLineDash([]);
    if (z.st !== 'invalid') { c.fillStyle = `rgb(${col})`; c.font = 'bold 9px sans-serif'; c.fillText(`${z.kind} ${z.grade}`, x0 + 3, y0 - 2 < 10 ? y1 + 10 : y0 - 2); }
  }
  if (d.forming && live) { const f = d.forming, x0 = X(bars.length - 3) - cw / 2; c.fillStyle = 'rgba(212,175,55,.18)'; c.fillRect(x0, Y(f.top), W - padR - x0, Y(f.bot) - Y(f.top)); c.strokeStyle = '#d4af37'; c.setLineDash([2, 2]); c.strokeRect(x0, Y(f.top), W - padR - x0, Y(f.bot) - Y(f.top)); c.setLineDash([]); c.fillStyle = '#f3d77a'; c.font = 'bold 10px sans-serif'; c.fillText('⚡ forming', x0 + 3, Y(f.top) - 3 < 10 ? Y(f.bot) + 11 : Y(f.top) - 3); }
  bars.forEach((b, i) => { const up = b[4] >= b[1], col = b[5] ? (up ? '#9fcfff' : '#ffaaab') : (up ? '#3b9eff' : '#ff4d4f'); c.strokeStyle = col; c.fillStyle = col; c.globalAlpha = b[5] ? .55 : 1; c.beginPath(); c.moveTo(X(i), Y(b[2])); c.lineTo(X(i), Y(b[3])); c.stroke();
    const yo = Y(Math.max(b[1], b[4])), yc = Y(Math.min(b[1], b[4])); c.fillRect(X(i) - Math.max(1, cw * .35), yo, Math.max(2, cw * .7), Math.max(1, yc - yo)); c.globalAlpha = 1; });
  const used = [Y(d.future.px)];
  for (const l of lvl.slice().sort((a, b) => a.distA - b.distA)) { const yy = Y(l.p); c.strokeStyle = 'rgba(212,175,55,.55)'; c.setLineDash([1, 3]); c.beginPath(); c.moveTo(W * 0.55, yy); c.lineTo(W - padR, yy); c.stroke(); c.setLineDash([]);
    if (used.some(u => Math.abs(u - yy) < 12)) continue; used.push(yy); c.fillStyle = '#d4af37'; c.font = 'bold 10px sans-serif'; c.fillText(l.p2 + '%', W * 0.55 - 30, yy + 3); }
  const px = d.future.px; if (px <= hi && px >= lo) { const py = Y(px); c.strokeStyle = '#fff'; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(0, py); c.lineTo(W - padR, py); c.stroke(); c.setLineDash([]); c.fillStyle = '#d4af37'; c.fillRect(W - padR, py - 8, padR, 16); c.fillStyle = '#000'; c.font = 'bold 10px sans-serif'; c.fillText(px.toFixed(dp), W - padR + 4, py + 3.5); }
  // date of the first and last candle on screen
  const dl = t => { const x = new Date(t + 3600e3).toISOString(); return d.tf === 'D' ? x.slice(5, 10).replace('-', '/') : x.slice(5, 10).replace('-', '/') + ' ' + x.slice(11, 16); };
  c.fillStyle = '#6b6b75'; c.font = '9.5px sans-serif'; c.fillText(dl(bars[0][0]), 4, H - 3); const r = dl(bars[bars.length - 1][0]); c.fillText(r, W - padR - c.measureText(r).width - 4, H - 3);
  const info = $('#cvInfo'); if (info) info.textContent = `${bars.length} of ${N} candles${live ? '' : ' · scrolled back'}`;
  const nb = $('#cvNow'); if (nb) nb.style.display = live ? 'none' : '';
}
function chartBind() {
  const cv = $('#cv'); if (!cv || cv._b) return; cv._b = 1; cv.style.touchAction = 'pan-y';
  let raf = 0; const redraw = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; if (cur) chart(cur); }); };
  const cwNow = () => (cv.clientWidth - 70) / Math.max(1, VW.n);
  let x0 = null, off0 = 0, d0 = 0, n0 = 0, lastTap = 0;
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  cv.addEventListener('touchstart', e => { if (e.touches.length === 2) { d0 = dist(e.touches); n0 = VW.n; x0 = null; } else if (e.touches.length === 1) { x0 = e.touches[0].clientX; off0 = VW.off;
    const now = Date.now(); if (now - lastTap < 300) { VW.n = 60; VW.off = 0; redraw(); } lastTap = now; } }, { passive: true });
  cv.addEventListener('touchmove', e => { if (e.touches.length === 2 && d0) { e.preventDefault(); VW.n = n0 * d0 / Math.max(10, dist(e.touches)); redraw(); }
    else if (e.touches.length === 1 && x0 != null) { const dx = e.touches[0].clientX - x0; if (Math.abs(dx) > 4) { VW.off = off0 + dx / cwNow(); redraw(); } } }, { passive: false });
  cv.addEventListener('touchend', e => { if (e.touches.length < 2) d0 = 0; if (!e.touches.length) x0 = null; }, { passive: true });
  cv.addEventListener('wheel', e => { e.preventDefault(); VW.n *= e.deltaY > 0 ? 1.15 : 0.87; redraw(); }, { passive: false });
  let mx = null; cv.addEventListener('mousedown', e => { mx = e.clientX; off0 = VW.off; }); addEventListener('mouseup', () => mx = null);
  addEventListener('mousemove', e => { if (mx != null) { VW.off = off0 + (e.clientX - mx) / cwNow(); redraw(); } });
  cv.addEventListener('dblclick', () => { VW.n = 60; VW.off = 0; redraw(); });
  document.querySelectorAll('[data-z]').forEach(b => b.onclick = () => { const z = b.dataset.z;
    if (z === 'in') VW.n *= 0.7; else if (z === 'out') VW.n *= 1.45; else if (z === 'now') VW.off = 0; else if (z === 'reset') { VW.n = 60; VW.off = 0; } else if (z === 'big') { VW.tall = !VW.tall; b.classList.toggle('on', VW.tall); b.textContent = VW.tall ? '⤡ Smaller' : '⤢ Bigger'; }
    if (cur) chart(cur); });
}
