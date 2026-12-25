#!/usr/bin/env python3
# v1.9.61 — apply on a CLEAN v1960 unpack (raw d593a350, md5 b4c6038e). Owner: "Forming" (show the 📒 Forming TP hits on PRIME X and PRIME X II).
# A "📒 FORMING · TODAY'S TP HITS" card box under the header of 💠 PRIME X and 🏦 PRIME X II (Setups AND Performance). Real /api/fsig data only.
R = '/home/user/prime/app/src/'
def rep(path, a, b, n=1):
    s = open(R + path).read(); c = s.count(a); assert c == n, (path, c, a[:90]); open(R + path, 'w').write(s.replace(a, b))
A = 'public/app.js'
rep(A, "  function kind(c) { if (c.classList.contains('pxRes') || c.classList.contains('dcbox')) return 'p';",
       "  function kind(c) { if (c.classList.contains('fmTP')) return 'b'; if (c.classList.contains('pxRes') || c.classList.contains('dcbox')) return 'p';")
JS = r"""

/* v1.9.61 📒 FORMING · TODAY'S TP HITS on 💠 PRIME X and 🏦 PRIME X II (owner: "Forming") — real Forming signals only, labelled as Forming */
(function () {
  var F = null, at = 0, busy = false, last = '';
  function e(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function f(v, dp) { v = +v; return isFinite(v) ? v.toFixed(dp == null ? 5 : dp) : '—'; }
  function hm(t) { return new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' }); }
  function wd(t) { return new Date(t + 3600e3).toISOString().slice(0, 10); }
  function roots() { return [document.getElementById('txEdge'), document.getElementById('txIsd')].filter(function (r) { return r && r.offsetParent !== null; }); }
  function load() { if (busy || Date.now() - at < 45e3) return; busy = true;
    fetch('/api/fsig', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.rec) { F = j; at = Date.now(); } else at = Date.now() - 30e3; }).catch(function () { at = Date.now() - 30e3; }).then(function () { busy = false; }); }
  function card(t) { var b = t.d === 1, won = t.end && (t.R >= 0 || /TP/.test(t.why || '')), res = t.end ? '<b style="color:' + (won ? '#4ade80' : '#ff8a8a') + '">' + (won ? '✅ ' : '❌ ') + e(t.why) + ' · ' + (t.R >= 0 ? '+' : '') + f(t.R, 2) + 'R' + (t.R < 0 && /TP/.test(t.why || '') ? ' after costs' : '') + '</b>' : '<b style="color:#facc15">🟢 open' + (t.now > 0 ? ' · now ' + f(t.now, t.dp) : '') + '</b>';
    return '<div class="fmc ' + (b ? 'b' : 's') + '"><div class="r1"><span><span class="sd">' + (b ? '▲ BUY' : '▼ SELL') + '</span> <b class="sy">' + e(t.sym) + '</b></span><span class="tg">📒 Forming · Q ' + e(t.q) + '</span></div>' +
      '<div class="lv"><div><small>Entry</small><b>' + f(t.entry, t.dp) + '</b></div><div><small>⛔ Stop loss</small><b style="color:#ff8a8a">' + f(t.sl, t.dp) + '</b></div><div><small>🎯 TP1</small><b style="color:#4ade80">' + f(t.tp, t.dp) + '</b></div></div>' +
      '<div class="ft"><span>📤 Released ' + hm(t.at) + ' WAT' + (t.end ? ' · closed ' + hm(t.end) : '') + '</span>' + res + '</div></div>'; }
  function html() { if (!F) return '<h4>📒 FORMING · TODAY’S TP HITS</h4><div class="sm mut">⏳ Loading…</div>';
    var tdy = wd(Date.now()), L = (F.open || []).concat(F.hist || F.done || []).filter(function (t, i, a) { return t && t.at && wd(t.at) === tdy && a.findIndex(function (x) { return x.id === t.id; }) === i; }).sort(function (a, b) { return b.at - a.at; });
    var cl = L.filter(function (t) { return t.end; }), tp = cl.filter(function (t) { return /TP/.test(t.why || ''); }).length, ls = cl.filter(function (t) { return t.R < 0 && !/TP/.test(t.why || ''); }).length, R = cl.reduce(function (a, t) { return a + (+t.R || 0); }, 0), op = L.length - cl.length, r = F.rec || {};
    return '<h4>📒 FORMING · TODAY’S TP HITS (' + tp + ')</h4>' +
      '<div class="sm mut" style="margin:-2px 0 8px">Real 📒 Forming signals sent today. They are Forming trades, not ' + 'PRIME X / PRIME X II trades, so they count in the Forming record only.</div>' +
      '<div class="fmk"><div><b>' + L.length + '</b><small>sent today</small></div><div><b style="color:#4ade80">' + tp + '</b><small>hit TP</small></div><div><b style="color:' + (ls ? '#ff8a8a' : '#9aa') + '">' + ls + '</b><small>stopped</small></div><div><b style="color:' + (R >= 0 ? '#4ade80' : '#ff8a8a') + '">' + (R >= 0 ? '+' : '') + R.toFixed(2) + 'R</b><small>today</small></div></div>' +
      (L.length ? L.map(card).join('') : '<div class="sm mut" style="margin-top:8px">No Forming signal sent yet today. Cards appear here the moment one fires.</div>') +
      '<div class="sm mut" style="margin-top:8px">' + (op ? op + ' still open · ' : '') + 'Forming record: ' + (r.n || 0) + ' trades · ' + (r.wins || 0) + ' won · ' + (r.win != null ? r.win + '%' : '—') + ' · ' + ((r.total || 0) >= 0 ? '+' : '') + f(r.total, 2) + 'R. TP1 is close to entry: one stop ≈ ' + (r.avgWin > 0 ? Math.round(1 / r.avgWin) : 'many') + ' wins.</div>'; }
  function place() { var R = roots(); if (!R.length) return; load(); var h = html();
    R.forEach(function (r) { var hd = r.querySelector(':scope > .pxh'); if (!hd) return; var b = r.querySelector(':scope > .fmTP'); if (!b) { b = document.createElement('div'); b.className = 'exc fmTP'; }
      var an = hd.nextElementSibling && hd.nextElementSibling.classList.contains('pxRes') ? hd.nextElementSibling : hd; if (an.nextElementSibling !== b) an.after(b); if (b._h !== h) { b.innerHTML = h; b._h = h; } }); }
  setInterval(function () { try { place(); } catch (x) { } }, 1500);
  var c = document.createElement('style');
  c.textContent = '.fmTP .fmk{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.fmTP .fmk div{text-align:center;border-radius:12px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.035);padding:8px 2px}.fmTP .fmk b{display:block;font:900 15px/1.1 Inter,sans-serif}.fmTP .fmk small{display:block;margin-top:3px;color:#9d9da8;font-size:10px}' +
    '.fmTP .fmc{margin-top:9px;border:1px solid #2a3a2a;border-radius:12px;padding:9px;background:#0a0d0a}.fmTP .fmc.b{border-left:3px solid #3b9eff}.fmTP .fmc.s{border-left:3px solid #ff4d4f}.fmTP .fmc .r1{display:flex;justify-content:space-between;align-items:center;gap:6px}' +
    '.fmTP .fmc .sd{font-weight:900;font-size:11px;padding:3px 8px;border-radius:8px}.fmTP .fmc.b .sd{background:#0c2340;color:#7cc0ff}.fmTP .fmc.s .sd{background:#3a0d10;color:#ff9a9a}.fmTP .fmc .sy{font:900 15px Inter,sans-serif;color:#fff}.fmTP .fmc .tg{font-size:11px;color:#9fe870;white-space:nowrap}' +
    '.fmTP .fmc .lv{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:7px}.fmTP .fmc .lv div{background:#0f130f;border-radius:8px;padding:5px;text-align:center}.fmTP .fmc .lv small{display:block;font-size:10px;color:#8e9a8e}.fmTP .fmc .lv b{font:800 13px var(--mono,monospace);color:#fff}' +
    '.fmTP .fmc .ft{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11.5px;color:#9aa69a;margin-top:7px}';
  document.head.appendChild(c);
})();
"""
s = open(R + A).read(); s = s.rstrip() + JS; open(R + A, 'w').write(s)
# same TP-hit rule on the Home/Signals 📒 cards (v1.9.59) and the Super cards (v1.9.60)
rep(A, "${t.R >= 0 ? '✅' : '❌'} ${e5(t.why)} · ${t.R >= 0 ? '+' : ''}${f5(t.R, 2)}R</span>", "${t.R >= 0 || /TP/.test(t.why || '') ? '✅' : '❌'} ${e5(t.why)} · ${t.R >= 0 ? '+' : ''}${f5(t.R, 2)}R${t.R < 0 && /TP/.test(t.why || '') ? ' after costs' : ''}</span>")
rep(A, "const d = t.d, res = t.end ? '<b class=\"' + (t.R >= 0 ? 'up' : 'dn') + '\">' + (t.R >= 0 ? '✅ ' : '❌ ') + esc(t.why) + ' · ' + (t.R >= 0 ? '+' : '') + (+t.R).toFixed(2) + 'R</b>'",
       "const d = t.d, hit = t.R >= 0 || /TP/.test(t.why || ''), res = t.end ? '<b class=\"' + (hit ? 'up' : 'dn') + '\">' + (hit ? '✅ ' : '❌ ') + esc(t.why) + ' · ' + (t.R >= 0 ? '+' : '') + (+t.R).toFixed(2) + 'R' + (t.R < 0 && hit ? ' after costs' : '') + '</b>'")
print('v1961 patch ok')
