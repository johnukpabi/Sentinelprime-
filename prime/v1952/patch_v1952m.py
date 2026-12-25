# v1.9.52m — owner Nov 16: closed (won/lost) + RUNNING Forming trades in PRIME X and PRIME X II get the SAME look as the Signal dashboard cards
#   (TF box + BUY/SELL pill · SYMBOL · lane · entry · "✅ Completed · TP1 · +x pips" · time/date, grouped by day). Tap = full details. Apply on v1952l.
def load(p): return open(p).read()
def rep(s,a,b,n=1):
    c=s.count(a); assert c==n,(a[:90],c); return s.replace(a,b)
p='app/src/lib/px2.js'; s=load(p)
s=rep(s,"return { id: t.id, sym: t.sym, d: t.d, side: t.side, t: t.at, entry: t.entry,","return { id: t.id, sym: t.sym, d: t.d, side: t.side, fam: t.fam || null, exit: t.exit != null ? t.exit : null, t: t.at, entry: t.entry,")
s=rep(s,"return { src: 'PLUS', id: x.id, sym: x.sym, d: x.d, t: x.t,","return { src: 'PLUS', id: x.id, sym: x.sym, d: x.d, fam: x.fam || null, exit: x.exitPx != null ? x.exitPx : x.exit != null ? x.exit : null, end: x.end || x.closedAt || null, t: x.t,")
s=rep(s,"return { src: t.type, id: t.id, sym: t.sym, d: t.d, t: t.fillT || t.t,","return { src: t.type, id: t.id, sym: t.sym, d: t.d, exit: t.exitPx != null ? t.exitPx : t.exit != null ? t.exit : null, end: t.end || null, t: t.fillT || t.t,")
open(p,'w').write(s)
p='app/src/public/app.js'; s=load(p)
# PRIME X: fam on Forming trades + CLOSED list in the dashboard look
s=rep(s,"const fsX = t => ({ src: t.pub === false ? 'FORMT' : 'FORM', capped: !!t.capped, id: t.id,","const fsX = t => ({ src: t.pub === false ? 'FORMT' : 'FORM', fam: t.fam || null, capped: !!t.capped, id: t.id,")
s=rep(s,"""<div class="exc"><h4>📁 CLOSED (last 20)</h4>${closed.length ? closed.map(card).join('') : '<div class="sm mut">No closed trades yet.</div>'}</div>""",
"""<div class="exc dcbox"><h4>📁 CLOSED (last 20)</h4><div class="sm mut" style="margin-bottom:4px">Every win and every loss. Tap a card for the full details.</div>${closed.length ? DASHC.list(closed.map(x => ({ x, key: 'X' + x.id, lane: (NAME[x.src] || x.src) + (x.strong ? ' ⭐' : ''), tf: x.src === 'LONE' || x.src === 'FADE' ? 'D1' : x.fam === 'REVERSION' ? 'H1' : 'M15', detail: card(x) }))) : '<div class="sm mut">No closed trades yet.</div>'}</div>""")
s=rep(s,"""<h4>🟢 OPEN TRADES (${open.length})</h4>${open.length ? open.map(card).join('') :""",
"""<h4>🟢 OPEN TRADES (${open.length})</h4>${open.length ? open.map(x => x.src === 'FORM' || x.src === 'FORMT' ? '<div class="dcbox">' + DASHC.row({ x, open: true, key: 'XO' + x.id, lane: (NAME[x.src] || x.src) + (x.strong ? ' ⭐' : ''), tf: x.fam === 'REVERSION' ? 'H1' : 'M15', detail: card(x) }) + '</div>' : card(x)).join('') :""")
# PRIME X II board: running Forming (and ⭐ FULL CHECK) trades as cards
s=rep(s,"if (ii && isOp(ii[0], ii[1])) out.push({ ii: true, t: x.t || x.at || 0, html: iiCard(ii[0], ii[1]) }); else out.push({ ii: false, t: x.t || x.at || 0, html: xCard(x, kind, ver) }); };",
"if (ii && isOp(ii[0], ii[1])) out.push({ ii: true, t: x.t || x.at || 0, html: ii[1] === 'strong' ? DASHC.row({ x: ii[0], open: true, key: 'BO' + k, lane: KN.strong, tf: ii[0].fam === 'REVERSION' ? 'H1' : 'M15', detail: iiCard(ii[0], ii[1]) }) : iiCard(ii[0], ii[1]) }); else out.push({ ii: false, t: x.t || x.at || 0, html: kind === 'form' ? DASHC.row({ x, open: true, key: 'BO' + k, lane: '📒 FORMING', tf: x.fam === 'REVERSION' ? 'H1' : 'M15', detail: xCard(x, kind, ver) }) : xCard(x, kind, ver) }); };")
s=rep(s,"if (!seen.has(k) && isOp(x, kind)) { seen.add(k); out.push({ ii: true, t: x.t || 0, html: iiCard(x, kind) }); }",
"if (!seen.has(k) && isOp(x, kind)) { seen.add(k); out.push({ ii: true, t: x.t || 0, html: kind === 'strong' ? DASHC.row({ x, open: true, key: 'BO' + k, lane: KN.strong, tf: x.fam === 'REVERSION' ? 'H1' : 'M15', detail: iiCard(x, kind) }) : iiCard(x, kind) }); }")
# PRIME X II: both CLOSED lists
s=rep(s,"""${cl.length ? cl.map(([x, k]) => iiCard(x, k)).join('') : '<div class="sm mut">No closed PRIME X II trade yet.</div>'}""",
"""${cl.length ? DASHC.list(cl.map(([x, k]) => ({ x, key: 'I' + k + x.id, lane: KN[k], tf: k === 'daily' ? 'D1' : x.fam === 'REVERSION' ? 'H1' : 'M15', detail: iiCard(x, k) }))) : '<div class="sm mut">No closed PRIME X II trade yet.</div>'}""")
s=rep(s,"""${px.length ? px.map(cCard).join('') : '<div class="sm mut">No closed PRIME X trade yet.</div>'}""",
"""${px.length ? DASHC.list(px.map(([x, k]) => ({ x, key: 'C' + k + x.id, lane: k === 'form' ? (x.pub === false ? '📒 FORMING · tracked' : '📒 FORMING SIGNAL') : k === 'plus' ? '💎 PLUS' : x.src === 'LONE' ? '🧲 LONE GAP' : '↩ DAILY FADE', tf: k === 'daily' ? 'D1' : x.fam === 'REVERSION' ? 'H1' : 'M15', detail: cCard([x, k]) }))) : '<div class="sm mut">No closed PRIME X trade yet.</div>'}""")
s=rep(s,"""<div class="exc"><h4>📁 CLOSED · PRIME X II (last 20)</h4>""","""<div class="exc dcbox"><h4>📁 CLOSED · PRIME X II (last 20)</h4><div class="sm mut" style="margin-bottom:4px">Tap a card for the full details.</div>""")
s=rep(s,"""<div class="exc"><h4>📁 CLOSED · PRIME X trades (last 20)</h4>""","""<div class="exc dcbox"><h4>📁 CLOSED · PRIME X trades (last 20)</h4>""")
# PRIME X II owner record list: closed signals as dashboard cards too
s=rep(s,".slice(0, 20).map(([x, k]) => px2Card(x, k)).join('') || '<div class=\"sm mut\" style=\"margin-top:6px\">No PRIME X II signal yet",
".slice(0, 20).map(([x, k]) => x.r != null ? DASHC.row({ x, key: 'S' + k + x.id, lane: KN[k], tf: k === 'daily' ? 'D1' : x.fam === 'REVERSION' ? 'H1' : 'M15', detail: px2Card(x, k) }) : px2Card(x, k)).join('') || '<div class=\"sm mut\" style=\"margin-top:6px\">No PRIME X II signal yet")
s += r'''
/* v1.9.52m closed trades in PRIME X / PRIME X II = the same card look as the Signal dashboard (self-contained: no closure helpers) */
var DASHC = (function () {
  var TZ = 'Africa/Lagos', OPEN = {}, PT = { XAUUSD: 0.01, XAGUSD: 0.001, USOIL: 0.01, UKOIL: 0.01, BTCUSD: 1, ETHUSD: 0.1 };
  function e(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fm(t, o) { try { return new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: TZ }, o)).format(new Date(t)); } catch (x) { return ''; } }
  function day(t) { return fm(t, { day: 'numeric', month: 'short' }); }
  function hm(t) { return fm(t, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); }
  function ago(t) { var m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 60 ? m + 'm ago' : m < 1440 ? Math.floor(m / 60) + 'h ago' : Math.floor(m / 1440) + 'd ago'; }
  function isFx(s) { return /^[A-Z]{6}$/.test(s || '') && !/^(XAU|XAG|XPT|XPD|BTC|ETH|WTI|BCO|NAS|SPX)/.test(s); }
  function num(v, dp) { if (v == null || isNaN(+v)) return '—'; dp = dp == null ? 5 : dp; return (+v).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }); }
  function row(o) {
    var x = o.x || {}, up = x.d > 0, r = x.r != null ? +x.r : x.R != null ? +x.R : null, ex = x.exitPx != null ? x.exitPx : x.exit, t = x.end || x.t || x.at || 0, dp = x.dp == null ? 5 : x.dp;
    var mv = '';
    if (ex != null && x.entry != null) { var fx = isFx(x.sym), sz = fx ? Math.pow(10, -dp) * 10 : (PT[x.sym] || Math.pow(10, -dp)), v = (ex - x.entry) * (x.d || 1) / sz; mv = (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1) + (fx ? ' pips' : ' pts'); }
    var rT = r != null ? (r >= 0 ? '+' : '−') + Math.abs(r).toFixed(2) + 'R' : '', i, st, c;
    var live = o.open || x.st === 'open' || (r == null && !x.end);
    if (live) {   /* running trade: live move from the entry */
      t = x.t || x.at || x.fillT || 0; mv = ''; rT = ''; var nw = x.now, rk = Math.abs((x.entry || 0) - (x.slNow || x.sl || 0));
      if (nw != null && x.entry != null) { var fx2 = isFx(x.sym), sz2 = fx2 ? Math.pow(10, -dp) * 10 : (PT[x.sym] || Math.pow(10, -dp)), v2 = (nw - x.entry) * (x.d || 1) / sz2; mv = (v2 >= 0 ? '+' : '−') + Math.abs(v2).toFixed(1) + (fx2 ? ' pips' : ' pts'); if (rk > 0) { var rn = (nw - x.entry) * (x.d || 1) / rk; rT = (rn >= 0 ? '+' : '−') + Math.abs(rn).toFixed(2) + 'R now'; } }
      i = '🟢'; st = 'Running'; c = 'c';
    }
    else if (x.st === 'time') { i = '⏱'; st = 'Time stop'; c = r > 0 ? 'g' : r < 0 ? 'r' : 'a'; }
    else if (r > 0) { i = '✅'; st = x.tp != null ? 'Completed · TP1' : 'Completed'; c = 'g'; }
    else if (r < 0) { i = '❌'; st = 'Stop loss'; c = 'r'; }
    else { i = '⚖️'; st = 'Break even'; c = 'a'; }
    var k = live ? ' dlive' : c === 'g' ? ' done' : c === 'r' ? ' stopped' : '', key = e(o.key || x.id || '');
    return '<div class="dcw"><div class="tx-sc ' + (up ? 'buy' : 'sell') + k + ' dcx" role="button" data-dk="' + key + '"><div class="tf"><b>' + e(o.tf || 'M15') + '</b><span class="tx-pill' + (up ? ' buy' : '') + '">' + (up ? 'BUY' : 'SELL') + '</span></div>' +
      '<div class="mid"><div class="sym">' + e(x.sym) + ' · ' + e(String(o.lane || '').replace('📒 ', '').replace('⭐ FULL CHECK FORMING', '⭐ FULL CHECK')) + '</div><div class="zn">' + num(x.entry, dp) + '</div><div class="st ' + c + '">' + i + ' ' + e(st + (mv ? ' · ' + mv : '')) + '</div></div>' +
      '<div class="rt">' + (t ? ago(t) + '<b>' + hm(t) + ' · ' + day(t) + '</b>' : '') + (rT ? '<i class="' + (live ? (rT.charAt(0) === '+' ? 'g' : 'r') : c) + '">' + rT + '</i>' : '') + '</div></div><div class="dcd"' + (OPEN[o.key || x.id] ? '' : ' hidden') + '>' + (o.detail || '') + '</div></div>';
  }
  function list(items) {
    var out = '', last = '';
    items.slice().sort(function (a, b) { return ((b.x.end || b.x.t || b.x.at || 0) - (a.x.end || a.x.t || a.x.at || 0)); }).forEach(function (o) {
      var t = o.x.end || o.x.t || o.x.at || 0, d = t ? day(t) : '';
      if (d && d !== last) { last = d; out += '<div class="tx-full-h" style="margin:12px 2px 6px">' + e(d) + '</div>'; }
      out += row(o);
    });
    return out;
  }
  try {
    var css = document.createElement('style');
    css.textContent = '.dcw .tx-sc{margin:0 -6px 9px;text-align:left}.dcw .tx-sc .sym{font:800 10px/1 var(--tx-i)!important;letter-spacing:.06em!important;text-align:left}.dcw .tx-sc .zn{font:800 18px/1.05 var(--tx-i)!important;text-align:left}' +
      '.dcw .tx-sc .st{font:700 12px/1.25 var(--tx-i)!important;text-align:left!important;letter-spacing:0!important}.dcw .tx-sc .rt{font:500 11px/1.5 var(--tx-i)!important;text-align:right}.dcw .tx-sc .rt b{display:block;font:600 11px/1.3 var(--tx-i)!important;color:#d6d6dc}' +
      '.dcw .tx-sc .st{padding:0!important;margin-left:0!important;border:0!important;background:none!important}.dcw .tx-sc .rt i{display:block;font:800 11.5px/1.6 var(--tx-i)!important;font-style:normal;color:#30d158}.dcw .tx-sc.dlive{box-shadow:0 0 0 1px rgba(48,209,88,.3),0 0 16px rgba(var(--c),.18)}.dcw .tx-sc .rt i.r{color:#ff6b6d}.dcw .tx-sc .rt i.g{color:#30d158}.dcw .tx-sc .rt i.a{color:#e3bc57}.dcd{margin:-4px -6px 10px}.dcd>div{margin-top:0}';
    document.head.appendChild(css);
    document.addEventListener('click', function (ev) {
      var c = ev.target && ev.target.closest ? ev.target.closest('.dcx') : null; if (!c) return;
      var d = c.nextElementSibling; if (!d || !d.classList.contains('dcd')) return;
      var k = c.getAttribute('data-dk'); d.hidden = !d.hidden; if (d.hidden) delete OPEN[k]; else OPEN[k] = 1;
    });
  } catch (x) { }
  return { row: row, list: list };
})();
'''
open(p,'w').write(s)
print('m ok')
