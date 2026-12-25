# v1.9.52t — owner Nov 16: "How many and how much it won how many TP" → "Put it up on prime x and xll": a live 📈 RESULTS box right under the
#   PRIME X / PRIME X II header (both Setups and Performance): trades · wins · losses · TP hits · win % · total R · ≈ $ at the app's $100 risk ·
#   sent-signal subset · open trades now (losses shown) · by market (folded). Built from /api/fsig hist + open (the Forming record). Display only.
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a[:80],s.count(a)); return s.replace(a,b)
p='app/src/public/app.js'; s=open(p).read(); assert 'v1.9.52t' not in s and 'v1.9.52s' in s
s=rep(s,"function kind(c) { if (c.classList.contains('pxh')) return 'b';","function kind(c) { if (c.classList.contains('pxh') || c.classList.contains('pxRes')) return 'b';")
s += r'''
/* v1.9.52t 📈 RESULTS box on PRIME X + PRIME X II (owner Nov 16: how many · how much won · how many TP) */
(function () {
  var F = null, at = 0, html = '', openM = false;
  function esc2(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function sg(v, d) { var k = d == null ? 2 : d, t = Math.abs(v).toFixed(k); return (+t === 0 ? '' : v >= 0 ? '+' : '−') + t; }
  function mv(x, px) { try { var u = DASHC.units(x.sym, x.dp, (px - x.entry) * (x.d || 1)); return sg(u.v, 1) + ' ' + u.u; } catch (e) { return ''; } }
  function build() {
    if (!F || !F.hist) return '';
    var H = F.hist, n = H.length, w = 0, l = 0, be = 0, tp = 0, R = 0, sw = 0, sn = 0, sr = 0, by = {};
    H.forEach(function (h) { var r = +h.R || 0; R += r; if (r > 0) w++; else if (r < 0) l++; else be++; if (/^TP/.test(h.why || '')) tp++;
      if (h.pub) { sn++; sr += r; if (r > 0) sw++; }
      var b = by[h.sym] || (by[h.sym] = { n: 0, r: 0, v: 0, u: '', w: 0 }); b.n++; b.r += r; if (r > 0) b.w++;
      try { var u = DASHC.units(h.sym, h.dp, ((h.exit != null ? h.exit : h.entry) - h.entry) * (h.d || 1)); b.v += u.v; b.u = u.u; } catch (e) { } });
    var wr = n ? Math.round(w / n * 1000) / 10 : 0, usd = Math.round(R * 100), avg = w ? (H.reduce(function (a, h) { return a + ((+h.R || 0) > 0 ? +h.R : 0); }, 0) / w) : 0;
    var since = F.since ? new Date(F.since).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' }) : '';
    var tile = function (v, k, c) { return '<div><b style="color:' + c + '">' + v + '</b><small>' + k + '</small></div>'; };
    var op = (F.open || []).map(function (o) { var px = o.now != null ? +o.now : null, risk = Math.abs(o.entry - o.sl) || 1, rn = px != null ? (px - o.entry) * (o.d || 1) / risk : 0, c = rn >= 0 ? '#3ddc84' : '#ff6b6b';
      return '<div class="rsO"><span>' + (o.d > 0 ? '▲ BUY ' : '▼ SELL ') + '<b>' + esc2(o.sym) + '</b> @ ' + esc2(o.entry) + '</span><span style="color:' + c + '">' + (px != null ? mv(o, px) + ' · ' + sg(rn) + 'R now' : 'running') + '</span></div>' +
        '<div class="rsS">SL ' + (+o.sl).toFixed(o.dp == null ? 5 : o.dp) + ' · TP1 ' + (+o.tp).toFixed(o.dp == null ? 5 : o.dp) + (rn < 0 ? ' · ⚠ if the stop is hit this trade = −1R (−$100)' : '') + '</div>'; }).join('');
    var ms = Object.keys(by).sort(function (a, b) { return by[b].n - by[a].n; }).map(function (k) { var b = by[k];
      return '<div class="rsM"><span><b>' + esc2(k) + '</b> · ' + b.n + ' trade' + (b.n > 1 ? 's' : '') + ' · ' + b.w + ' won</span><span>' + sg(b.v, 1) + ' ' + b.u + ' · <b style="color:' + (b.r >= 0 ? '#3ddc84' : '#ff6b6b') + '">' + sg(b.r) + 'R</b></span></div>'; }).join('');
    return '<h4>📈 Results · won · TPs</h4>' +
      '<div class="sm mut" style="margin:-4px 0 10px">📒 Forming record since ' + esc2(since) + ' WAT · every trade counted, losses never hidden</div>' +
      '<div class="rsT">' + tile(n, 'trades', '#fff') + tile(w, 'wins', '#3ddc84') + tile(l, 'losses', l ? '#ff6b6b' : '#ff9a9a') + tile(tp, 'TP hits', 'var(--pb)') + tile(wr + '%', 'win rate', '#fff') + '</div>' +
      '<div class="rsT rs3">' + tile(sg(R) + 'R', 'total won', R >= 0 ? '#3ddc84' : '#ff6b6b') + tile((usd >= 0 ? '+$' : '−$') + Math.abs(usd), 'at $100 risk / trade', R >= 0 ? '#3ddc84' : '#ff6b6b') + tile('+' + avg.toFixed(3) + 'R', 'avg win (≈ $' + (avg * 100).toFixed(2) + ')', '#fff') + '</div>' +
      '<div class="rsL">📲 Sent to phones as signals: <b>' + sn + '</b> · ' + sw + ' won · <b style="color:' + (sr >= 0 ? '#3ddc84' : '#ff6b6b') + '">' + sg(sr) + 'R</b> (≈ ' + (sr >= 0 ? '+$' : '−$') + Math.abs(Math.round(sr * 100)) + ')</div>' +
      (op ? '<div class="rsL" style="margin-top:8px">🟢 Open now (' + (F.open || []).length + ')</div>' + op : '<div class="rsL">🟢 No Forming trade open now</div>') +
      '<details class="rsD"' + (openM ? ' open' : '') + '><summary>📊 By market (' + Object.keys(by).length + ')</summary>' + ms + '</details>' +
      '<div class="sm mut" style="margin-top:8px">TP1 is the only target (close all there) · wins are small (TP1 is close to entry) · one stop loss = −1R, so 100% can still change.</div>';
  }
  function place() {
    ['txEdge', 'txIsd'].forEach(function (id) { var r = document.getElementById(id); if (!r || !html) return; var h = r.querySelector(':scope > .pxh'); if (!h) return;
      var b = r.querySelector(':scope > .pxRes'); if (!b) { b = document.createElement('div'); b.className = 'exc pxRes pvB'; b.addEventListener('toggle', function (e) { if (e.target.classList && e.target.classList.contains('rsD')) openM = e.target.open; }, true); }
      if (h.nextElementSibling !== b) h.after(b); if (b._h !== html) { b.innerHTML = html; b._h = html; } });
  }
  function load() { if (typeof tab === 'undefined' || (tab !== 'edge' && tab !== 'isd' && F)) return; if (Date.now() - at < 55e3 && F) return; at = Date.now();
    fetch('/api/fsig', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.hist) { F = j; html = build(); place(); } }).catch(function () { at = 0; }); }
  setInterval(function () { try { load(); place(); } catch (e) { } }, 1000);
  var c = document.createElement('style');
  c.textContent = '.pxRes .rsT{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:0 0 7px}.pxRes .rsT.rs3{grid-template-columns:repeat(3,1fr)}' +
    '.pxRes .rsT div{text-align:center;border-radius:14px;border:1px solid rgba(255,255,255,.08);background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.012));padding:9px 2px;box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}' +
    '.pxRes .rsT b{display:block;font:900 15px/1.1 Orbitron,Inter,sans-serif;letter-spacing:.3px;white-space:nowrap}.pxRes .rsT small{display:block;margin-top:4px;color:#9d9da8;font-size:10px;line-height:1.2}' +
    '.pxRes .rsL{font-size:12.5px;color:#d9d9e0;margin-top:6px}.pxRes .rsO{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;margin-top:6px;padding:8px 10px 2px;border-radius:12px 12px 0 0;background:rgba(255,255,255,.04)}' +
    '.pxRes .rsS{font-size:11px;color:#9d9da8;padding:2px 10px 8px;border-radius:0 0 12px 12px;background:rgba(255,255,255,.04)}' +
    '.pxRes details.rsD{margin-top:10px}.pxRes details.rsD>summary{cursor:pointer;list-style:none;font-weight:800;font-size:12.5px;color:var(--pb);padding:9px 11px;border-radius:12px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.03)}' +
    '.pxRes details.rsD>summary::-webkit-details-marker{display:none}.pxRes .rsM{display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:7px 4px;border-bottom:1px solid rgba(255,255,255,.05)}';
  document.head.appendChild(c);
})();
'''
open(p,'w').write(s); print('t ok')
