s = open('/home/user/prime/v1952/src56_super_ui.js').read()
def r(a, b, n=1):
    global s; c = s.count(a); assert c == n, (c, a[:80]); s = s.replace(a, b)
r("nm = p.k === 'MAX' ? '🚀 SUPER MAX · big profit' : '🛡 SUPER LOCK · high win'", "nm = p.k === 'MAX' ? '🚀 SUPER MAX · big profit' : p.k === 'HTF' ? '🔭 SUPER HTF · every timeframe agrees' : '🛡 SUPER LOCK · high win'")
# card: HTF chips + Wyckoff council
r("P.map(p => planHtml(s, p, open)).join('') + '<div class=\"suck\">' + ck + '</div>' +",
  "P.map(p => planHtml(s, p, open)).join('') + '<div class=\"suck\">' + ck + '</div>' + htfChips(s.htf, s.d) + wyLine(s.wy) +")
r("    function boardHtml(b) {", r"""    const ar = v => v > 0 ? '<b class="up">▲</b>' : v < 0 ? '<b class="dn">▼</b>' : '<b class="mut">•</b>';
    function htfChips(h, d) {   /* v1.9.57 🔭 */
      if (!h) return ''; const ok = h.ok;
      return '<div class="suhtf' + (ok ? ' on' : '') + '"><div class="sm"><b>🔭 HIGHER TIMEFRAME</b> · ' + (ok ? '<b style="color:#22c55e">ALL AGREE</b>' : h.score + '/' + h.of + ' agree') + '</div><div class="suck">' +
        (h.chk || []).map(c => '<span class="' + (c.ok ? '' : 'no') + '">' + (c.ok ? '✓ ' : '✗ ') + esc(c.l) + (c.txt ? ' ' + esc(c.txt) : '') + '</span>').join('') +
        '<span class="na">' + (h.discount ? (d > 0 ? 'Weekly discount' : 'Weekly premium') : (d > 0 ? 'Weekly premium' : 'Weekly discount')) + ' (' + Math.round((h.pos || 0) * 100) + '%)</span>' + (h.room != null ? '<span class="na">room to next Daily level ' + h.room + ' ATR</span>' : '') + '</div></div>';
    }
    function agList(A) { return (A || []).map(a => '<div class="row"><span class="sm">' + (a.st === 'PASS' ? '✅' : a.st === 'FAIL' ? '⛔' : '⏳') + ' ' + a.n + ' · ' + esc(a.l) + '</span><span class="sm mut" style="text-align:right;max-width:62%">' + esc(a.txt || '') + '</span></div>').join(''); }
    function wyLine(w) {   /* v1.9.57 🧠 the 11-agent Wyckoff council on every Super Signal */
      if (!w) return '';
      return '<details class="suwy"><summary class="sm">🧠 Wyckoff Agent Suite: <b>' + esc(w.decision) + '</b> · ' + esc(String(w.reason || '').slice(0, 70)) + '</summary><div class="in">' + agList(w.agents) + '<div class="sm mut" style="margin-top:4px">Council view only: Wyckoff alone has no proven edge, so it never decides a Super Signal by itself.</div></div></details>';
    }
    function suiteHtml(U) {   /* v1.9.57 🧠 WYCKOFF AGENT SUITE (owner spec) — owner only, paper only */
      if (!U) return ''; const c = U.counts || {}, st = U.stats || {}, T = U.test || {}, f = (v, dp) => v == null ? '—' : (+v).toFixed(dp == null ? 5 : dp);
      const setup = (U.setups || []).map(v => '<div class="sc"><div class="top"><div><span class="tier">🎯 CONDITIONAL SETUP</span><div class="sym">' + esc(v.sym) + '</div></div><span class="side ' + (v.dir > 0 ? 'b' : 's') + '">' + (v.dir > 0 ? '🟢 BUY' : '🔴 SELL') + '</span></div>' +
        '<div class="sm">' + esc(v.reason) + ' · Phase ' + esc(v.phase && v.phase.ph) + ' · ' + esc(v.phase && v.phase.conf) + ' confidence</div>' +
        (v.plan ? '<div class="lv"><div><small>Entry zone</small><b>' + esc((v.plan.zone || []).join('–')) + '</b></div><div><small>⛔ Invalidation</small><b class="dn">' + esc(v.plan.sl) + '</b></div><div><small>🎯 TP1 / TP2</small><b class="up">' + esc(v.plan.tp1) + ' / ' + esc(v.plan.tp2) + '</b></div></div><div class="sm mut">Net R:R ' + esc(v.plan.net) + ' after costs · expires ' + wat(v.plan.expiry) + ' if not filled</div>' : '') +
        '<div class="sm" style="margin-top:6px">🐂 ' + esc(v.bull || '') + '<br>🐻 ' + esc(v.bear || '') + '</div>' + (v.skeptic ? '<div class="sm" style="margin-top:4px">🕵️ Skeptic: ' + esc(v.skeptic.strongest) + '</div>' : '') +
        '<details><summary class="sm">11 agents</summary><div class="in">' + agList(v.agents) + '</div></details><div class="sm mut">' + esc(v.volNote || '') + ' · data ' + esc(v.src || '') + (v.dataAt ? ' ' + wat(v.dataAt) : '') + '</div></div>').join('');
      const watch = (U.watch || []).map(v => '<div class="row"><span><b class="' + (v.dir > 0 ? 'up' : 'dn') + '">' + (v.dir > 0 ? 'BUY side' : 'SELL side') + '</b> ' + esc(v.sym) + '</span><span class="sm mut" style="text-align:right">' + esc(v.reason) + '</span></div>').join('');
      const ideas = (U.ideas || []).map(x => '<div class="row"><span><b class="' + (x.d > 0 ? 'up' : 'dn') + '">' + (x.d > 0 ? 'BUY' : 'SELL') + '</b> ' + esc(x.sym) + ' <span class="mut">' + wat(x.t) + '</span></span><span class="sm">' + (x.st === 'closed' ? (x.R > 0 ? '✅ +' : '❌ ') + x.R + 'R · ' + esc(x.why) : x.st === 'expired' ? '⏱ expired (no fill)' : x.st === 'open' ? '🟢 open · entry ' + f(x.entry, x.dp) : '⏳ waiting for entry ' + f(x.entry, x.dp)) + '</span></div>').join('');
      return '<details><summary>🧠 WYCKOFF AGENT SUITE · 11 agents · 🎯 ' + (c.setup || 0) + ' setup · 👀 ' + (c.watch || 0) + ' watch · 🧪 owner</summary><div class="in">' +
        '<div class="sm mut" style="margin-bottom:6px">Your Dropbox spec, built: after every 4H close the 11 agents read every real market and answer <b>NO TRADE</b>, <b>WATCH</b> or <b>CONDITIONAL SETUP</b>. Any hard-gate fail blocks · the Risk Guardian can always veto · the Skeptic can veto. Paper only, never traded. ' + (c.checked || 0) + ' markets checked.</div>' +
        '<h3>🎯 Conditional setups</h3>' + (setup || '<div class="sm mut">None right now. They are rare on purpose: confirmed Spring / UTAD + a test / LPS, net R:R ≥ 1.5 after costs.</div>') +
        '<h3>👀 Watch list</h3>' + (watch || '<div class="sm mut">Nothing on watch.</div>') +
        '<h3>📒 Paper journal · ' + (st.n || 0) + ' closed' + (st.n ? ' · ' + st.win + '% · ' + (st.R >= 0 ? '+' : '') + st.R + 'R' : '') + '</h3>' + (ideas || '<div class="sm mut">No paper idea yet.</div>') +
        '<details><summary class="sm">Why markets are NO TRADE now</summary><div class="in">' + (U.noTrade || []).map(([k, n]) => '<div class="row"><span class="sm">' + esc(k) + '</span><span class="sm">' + n + '</span></div>').join('') + '</div></details>' +
        '<details><summary class="sm">The 11 agents</summary><div class="in">' + (U.agents || []).map(a => '<div class="sm" style="margin:3px 0"><b>' + a.n + ' · ' + esc(a.l) + '</b> — ' + esc(a.job) + '</div>').join('') + '</div></details>' +
        '<div class="sm" style="margin-top:8px"><b>2-year replay (honest)</b><br><span class="mut">' + esc(T.span || '') + '</span><br>' + esc(T.res || '') + '<br>' + esc(T.honest || '') + '</div>' +
        '<div class="sm mut" style="margin-top:6px">Rules: 0.25% per idea · 1 per market · max 2 correlated · daily stop −1% · pause after 2 losses · news blackout −120/+30 min. Not financial advice.</div></div></details>';
    }
    function htfMap(B) {   /* v1.9.57 🔭 */
      const L = (B || []).filter(b => b.htf); if (!L.length) return '';
      const on = L.filter(b => b.htf.d);
      return '<details><summary>🔭 HIGHER TIMEFRAME MAP · ' + on.length + ' of ' + L.length + ' markets fully aligned</summary><div class="in"><div class="sm mut" style="margin-bottom:6px">Weekly · Daily · 4H Supertrend and Daily ADX on every market. <b>ALL AGREE</b> + ADX &gt; 20 is what the 🔭 HTF plan needs.</div>' +
        L.sort((a, b) => Math.abs(b.htf.d) - Math.abs(a.htf.d) || b.htf.adx - a.htf.adx).map(b => '<div class="row"><span><b>' + esc(b.sym) + '</b> ' + (b.htf.d ? '<b class="' + (b.htf.d > 0 ? 'up' : 'dn') + '">' + (b.htf.d > 0 ? 'BUY aligned' : 'SELL aligned') + '</b>' : '') + '</span><span class="sm">W ' + ar(b.htf.st.w) + ' D ' + ar(b.htf.st.d) + ' 4H ' + ar(b.htf.st.h4) + ' · ADX ' + b.htf.adx + ' · ' + Math.round(b.htf.pos * 100) + '% of 26-wk range</span></div>').join('') + '</div></details>';
    }
    function boardHtml(b) {""")
# hero
r("Every Prime engine in one goal. A real 📒 Forming or 💎 Plus signal that passes every Super check, then traded with a stop that <b>moves into profit early</b> and a <b>big target</b>. Tested on 2 years with outside strategies too.",
  "Everything in one: every Prime engine, the 🔭 advanced higher timeframe (Weekly · Daily · 4H), the 🧠 11-agent Wyckoff council and outside strategies. A real 📒 Forming or 💎 Plus signal that passes every Super check, then traded with a stop that <b>moves into profit early</b> and a <b>big target</b>. Tested on 2 years, costs included.")
r("'<div class=\"kp\"><div><b>' + (rm.n || 0) + '</b><small>🚀 MAX live<br>' + lv(rm) + '</small></div><div><b>' + (rl.n || 0) + '</b><small>🛡 LOCK live<br>' + lv(rl) + '</small></div><div><b>18–30%</b><small>reached full stop<br>in the test</small></div></div></div>';",
  "'<div class=\"kp\"><div><b>' + (rm.n || 0) + '</b><small>🚀 MAX live<br>' + lv(rm) + '</small></div><div><b>' + (rl.n || 0) + '</b><small>🛡 LOCK live<br>' + lv(rl) + '</small></div><div><b>18–30%</b><small>reached full stop<br>in the test</small></div></div>' +\n        '<div class=\"kp\"><div><b>88%</b><small>🔭 HTF test<br>224 · +76R</small></div><div><b>' + (rh.n || 0) + '</b><small>🔭 HTF live<br>' + lv(rh) + '</small></div><div><b>13%</b><small>🔭 reached full stop<br>every quarter +</small></div></div></div>';")
r("rl = (SU.rec && SU.rec.lock) || {}, lv =", "rl = (SU.rec && SU.rec.lock) || {}, rh = (SU.rec && SU.rec.htf) || {}, lv =")
r("What every Prime tool says right now (Forming, Plus, PRIME X, PRIME X II, Wyckoff, S&amp;D zones, Daily/Weekly/4H trend, big money, Volume Profile, news).",
  "What every Prime tool says right now (Forming, Plus, PRIME X, PRIME X II, Wyckoff, 🧠 Wyckoff Suite, 🔭 higher timeframe, S&amp;D zones, Daily/Weekly/4H trend, big money, Volume Profile, news) plus 🌍 outside tools (RSI-2 Connors, Turtle 20-day, Ichimoku, MACD).")
# results rows
r("<div class=\"row\"><span>🏆 SUPER</span><span>' + ((rs.super || {}).n || 0) + ' · ' + ((rs.super || {}).win == null ? '—' : rs.super.win + '%') + ' · ' + ((rs.super || {}).R || 0) + 'R</span></div>",
  "' + [['🚀 MAX', rs.max], ['🛡 LOCK', rs.lock], ['🔭 HTF', rs.htf]].map(([k, o]) => '<div class=\"row\"><span>' + k + '</span><span>' + ((o || {}).n || 0) + ' · ' + ((o || {}).win == null ? '—' : o.win + '%') + ' · ' + ((o || {}).R || 0) + 'R</span></div>').join('') + '")
# how tested
r("tb('🛡 SUPER LOCK', T.lock) + tb('👑 ELITE badge', T.elite) +",
  "tb('🛡 SUPER LOCK', T.lock) + tb('🔭 SUPER HTF', T.htf) + (T.htf ? '<div class=\"mut\">' + esc(T.htf.q) + '</div><div>' + esc(T.htf.how) + '</div>' : '') + tb('👑 ELITE badge', T.elite) + (T.suite ? '<div class=\"gd\" style=\"margin-top:8px\"><b>🧠 Wyckoff Agent Suite</b></div><div>' + esc(T.suite) + '</div>' : '') +")
r("el.innerHTML = hero + '<h3>🔴 LIVE SUPER SIGNALS</h3>' + open + board + res + rej + how +",
  "el.innerHTML = hero + '<h3>🔴 LIVE SUPER SIGNALS</h3>' + open + board + htfMap(SU.board) + suiteHtml(SU.suite) + res + rej + how +")
r("      '#txSuper .suck{display:flex;", "      '#txSuper .suhtf{margin-top:8px;padding:7px 8px;border-radius:10px;border:1px solid #2a2a33;background:#0d0d12}#txSuper .suhtf.on{border-color:#1f7a3a;background:#0b1a10}#txSuper .suwy{margin-top:7px;border:1px solid #2a2a33;border-radius:10px;padding:5px 8px}#txSuper .suwy summary{cursor:pointer;padding:0;background:none}' +\n      '#txSuper .suck{display:flex;")
open('/home/user/prime/v1952/src57/super_ui.js', 'w').write(s); print('ui57 ok', len(s))
