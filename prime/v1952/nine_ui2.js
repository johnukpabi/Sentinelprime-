/* v1.9.67 🛡 NINE AGENTS · 🔒 STRICT SIGNALS — the Sentinel Private desk publishes its trades as Prime signals (cards + alerts). Owner sees it; members only after the owner unlocks 'nine'. */
(function () {
  try {
    const css = document.createElement('style');
    css.textContent = '#txNine{padding:4px 10px 30px}#txNine .nh{margin:8px 0 10px;padding:14px;border-radius:16px;background:linear-gradient(135deg,#04140f,#07070a 70%);border:1.5px solid #19e6a1;box-shadow:0 0 18px rgba(25,230,161,.14)}' +
      '#txNine .nt{font:900 17px Orbitron,Inter,system-ui,sans-serif;color:#19e6a1;letter-spacing:.05em}#txNine .ns{font-size:12px;color:#b9c7c1;margin-top:4px;line-height:1.45}' +
      '#txNine .st{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px}#txNine .st div{background:#0b0f0e;border:1px solid #17302a;border-radius:10px;padding:7px 4px;text-align:center}#txNine .st b{display:block;font:800 15px Inter,system-ui,sans-serif;color:#fff}#txNine .st small{font-size:9.5px;color:#8aa39b}' +
      '#txNine h3{font:800 12px Inter,system-ui,sans-serif;letter-spacing:.12em;color:#9aa8a3;margin:16px 2px 8px}' +
      '#txNine .sc{background:#0c0c10;border:1px solid #23302c;border-radius:14px;padding:11px 12px;margin-bottom:10px}#txNine .sc.lk{border-color:#1f5a2a;box-shadow:0 0 10px rgba(34,197,94,.15)}' +
      '#txNine .top{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}#txNine .tier{display:inline-block;font:800 10.5px Inter,system-ui,sans-serif;padding:3px 8px;border-radius:20px;background:#04221a;border:1px solid #0e5a43;color:#7ff5cc}' +
      '#txNine .sym{font:900 19px Inter,system-ui,sans-serif;color:#fff;margin-top:5px;letter-spacing:.02em}#txNine .side{font:900 12.5px Inter,system-ui,sans-serif;padding:6px 10px;border-radius:10px;white-space:nowrap}#txNine .side.b{background:#0b2547;color:#7cc0ff;border:1px solid #3b9eff}#txNine .side.s{background:#3a0d10;color:#ff9b9d;border:1px solid #ff4d4f}' +
      '#txNine .row{display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:6px 0;border-bottom:1px solid #1a1f1e}#txNine .lv{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}#txNine .lv div{background:#0a0d0c;border:1px solid #1c2623;border-radius:9px;padding:6px 7px}#txNine .lv small{display:block;font-size:10px;color:#8b948f}#txNine .lv b{font:800 13px Inter,system-ui,sans-serif;color:#eef}' +
      '#txNine .ai{margin-top:8px;font-size:11.5px;line-height:1.4;padding:7px 9px;border-radius:9px;background:#120b22;border:1px solid #3b2a66;color:#ddd0ff}#txNine .ai.q{background:#0d1110;border-color:#24302c;color:#b9c7c1}' +
      '#txNine .up{color:#3b9eff}#txNine .dn{color:#ff4d4f}#txNine .gd{color:#19e6a1}#txNine .mut{color:#858b89}#txNine .sm{font-size:11.5px}#txNine details{background:#0b0b0e;border:1px solid #20262a;border-radius:13px;padding:10px 12px;margin-top:10px}#txNine summary{font:800 12.5px Inter,system-ui,sans-serif;color:#dfe;cursor:pointer}#txNine .in{margin-top:8px}' +
      '#txNine .warn{margin:8px 0;padding:10px 12px;border-radius:12px;background:#2a0a0a;border:1px solid #7a1d1d;color:#ffb4b4;font-size:12.5px}#txNine .own{display:block;text-align:center;text-decoration:none;margin-top:10px;padding:10px;border-radius:11px;border:1px solid #0e5a43;color:#19e6a1;background:#06140f;font:800 12.5px Inter,system-ui,sans-serif}' +
      '#txNine .ck{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}#txNine .ck span{font-size:10.5px;padding:3px 7px;border-radius:20px;background:#06231a;border:1px solid #0e5a43;color:#8ff0c8}#txNine .cmp{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px}#txNine .cmp div{background:#0a0d0c;border:1px solid #1c2623;border-radius:10px;padding:8px}#txNine .cmp b{display:block;font:800 13px Inter,system-ui,sans-serif}#txNine .cmp small{font-size:10px;color:#8b948f}' +
      '#txNine .disc{color:#77777f;font-size:10.5px;line-height:1.45;margin-top:14px;text-align:center}' +
      '#nnBar{display:flex;align-items:center;gap:10px;margin:8px 10px 2px;padding:10px 12px;border-radius:14px;cursor:pointer;background:linear-gradient(100deg,#03231a,#060908 70%);border:1.5px solid #19e6a1;box-shadow:0 0 16px rgba(25,230,161,.2)}' +
      '#nnBar .t{font:900 15px Orbitron,Inter,system-ui,sans-serif;color:#19e6a1;letter-spacing:.04em}#nnBar .s{font-size:11px;color:#b9d6cb;margin-top:2px}#nnBar .g{margin-left:auto;font:800 12px Inter,system-ui,sans-serif;color:#000;background:#19e6a1;border-radius:9px;padding:6px 10px;white-space:nowrap}';
    document.head.appendChild(css);
    const own = () => !!(typeof ME !== 'undefined' && ME && ME.owner), can = () => own() || !!(typeof ME !== 'undefined' && ME && !ME.free && (ME.feats || []).includes('nine'));
    try { TAB_FEAT.nine = 'nine'; FEAT_ICON.nine = '🛡'; } catch (e) { }
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const fx = (v, dp) => v == null || !isFinite(v) ? '—' : (+v).toFixed(dp == null ? 5 : dp);
    const wat = t => { try { return new Date(t).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' WAT'; } catch (e) { return new Date(t).toISOString().slice(0, 16); } };
    const hrs = ms => ms == null ? '' : ms >= 3600e3 ? Math.round(ms / 3600e3) + ' h' : Math.round(ms / 60e3) + ' min';
    const nameOf = s => { const m = { XAUUSDT: 'GOLD', XAGUSDT: 'SILVER', XPTUSDT: 'PLATINUM', XPDUSDT: 'PALLADIUM', XCUUSDT: 'COPPER', CLUSDT: 'WTI OIL', BZUSDT: 'BRENT OIL', NGUSDT: 'NAT GAS' }; return m[s] ? s + ' · ' + m[s] : s; };
    function sec() {
      let el = document.getElementById('txNine'); if (el) return el;
      el = document.createElement('section'); el.id = 'txNine'; el.dataset.tabs = 'nine';
      el.style.display = typeof tab !== 'undefined' && tab === 'nine' ? '' : 'none';
      el.innerHTML = '<div class="nh"><div class="nt">🛡 NINE AGENTS</div><div class="ns">⏳ Loading the agents…</div></div>';
      (document.querySelector('main') || document.body).appendChild(el); return el;
    }
    function bar() {
      let b = document.getElementById('nnBar'); const host = document.querySelector('main') || document.body;
      if (!b) { b = document.createElement('div'); b.id = 'nnBar'; b.dataset.tabs = 'home signal';
        b.innerHTML = '<div><div class="t">🛡 NINE AGENTS</div><div class="s">🔒 Strict signals · quant + AI · risk-checked by Zainab</div></div><span class="g">OPEN ›</span>';
        b.onclick = () => { setTab('nine'); window.scrollTo(0, 0); }; }
      const su = document.getElementById('suBar'); if (su && su.parentNode === host) { if (su.nextSibling !== b) host.insertBefore(b, su.nextSibling); } else if (b.parentNode !== host) host.insertBefore(b, host.firstChild);
      return b;
    }
    let N = null, busy = false, iv = null;
    function exitTxt(s) { if (s.tp != null) return fx(s.tp, s.dp); if (s.pair || s.hedge) return 'pair exit'; return 'agent exit'; }
    function aiHtml(s) {
      const a = s.ai; if (!a) return '';
      if (a.mode === 'ai') return '<div class="ai">🧠 <b>' + esc(s.name) + '’s AI: ' + esc(a.conf) + '% agreed</b> · ' + esc(a.why) + '</div>';
      return '<div class="ai q">⚙ Quant only · ' + esc(a.why || 'AI offline') + '</div>';
    }
    function howExit(s) {
      if (s.zx) return 'Exits when the price is back near its average (z 0.5), or at once if it stretches further (z 5).';
      if (s.trail) return 'Stop follows the price ' + s.trail + '% behind the best level. You get a 🔒 alert when it is in profit.';
      if (s.pair || s.hedge) return 'One leg of a hedged pair: both legs close together.';
      if (s.agent === 'ola') return 'Fast scalp: 5–15 minutes.';
      if (s.agent === 'azeez') return 'Range scalp: 10–30 minutes, limit order.';
      if (s.agent === 'victor') return 'Funding trade: the side that gets paid funding while the chart agrees.';
      return '';
    }
    function card(s, open) {
      const b = s.side > 0, lk = open && s.slNow != null && (s.slNow - s.entry) * s.side > 0;
      const res = open ? (s.live == null ? '' : '<b class="' + (s.live >= 0 ? 'up' : 'dn') + '">' + (s.live >= 0 ? '+' : '') + s.live.toFixed(2) + 'R now</b>')
        : '<b class="' + (s.r > 0 ? 'up' : 'dn') + '">' + (s.r > 0 ? '✅ ' : '❌ ') + (s.r >= 0 ? '+' : '') + (+s.r || 0).toFixed(2) + 'R · ' + esc(s.why) + '</b>';
      return '<div class="sc' + (lk ? ' lk' : '') + '"><div class="top"><div><span class="tier">' + esc(s.icon) + ' ' + esc(s.name) + ' · ' + esc(String(s.role || '').split(' · ')[0]) + '</span>' + (s.pair || s.hedge ? ' <span class="tier" style="background:#171717;border-color:#444;color:#ddd">⚖️ pair leg</span>' : '') +
        '<div class="sym">' + esc(nameOf(s.sym)) + '</div></div><span class="side ' + (b ? 'b' : 's') + '">' + (b ? '🟢 BUY' : '🔴 SELL') + '</span></div>' +
        '<div class="row"><span class="mut">🕒 Released ' + wat(s.at) + '</span><span class="sm">' + (open ? (s.now != null ? 'now ' + fx(s.now, s.dp) : '') : 'closed ' + wat(s.end)) + '</span></div>' +
        '<div class="lv"><div><small>Entry' + (s.limit ? ' (limit)' : '') + '</small><b>' + fx(s.entry, s.dp) + '</b></div><div><small>⛔ Stop ' + (lk ? 'now 🔒' : 'loss') + '</small><b class="' + (lk ? 'gd' : 'dn') + '">' + fx(open ? s.slNow : s.sl, s.dp) + '</b></div><div><small>🎯 Target</small><b class="up">' + esc(exitTxt(s)) + '</b></div></div>' +
        '<div class="sm" style="margin-top:7px">' + res + (s.maxH ? ' <span class="mut">· max hold ' + hrs(s.maxH) + '</span>' : '') + (!open && s.exit != null ? ' <span class="mut">· exit ' + fx(s.exit, s.dp) + '</span>' : '') + '</div>' +
        aiHtml(s) + ((s.chk || []).length ? '<div class="ck">' + s.chk.map(c => '<span>✓ ' + esc(c) + '</span>').join('') + '</div>' : '') + '<div class="sm mut" style="margin-top:6px">⚙ ' + esc(s.note) + '</div>' + (open && howExit(s) ? '<div class="sm gd" style="margin-top:6px">' + esc(howExit(s)) + '</div>' : '') + '</div>';
    }
    function render() {
      const el = sec(); if (!N) return; const t = N.tot || {}, op = N.open || [], cl = N.closed || [], R = N.rec || {};
      const nxt = N.running ? 'Alex is running the desk now' : N.nextRun ? 'Next Alex run ' + wat(N.nextRun) : '';
      let h = '<div class="nh"><div class="nt">🛡 NINE AGENTS · 🔒 STRICT</div><div class="ns">The agents find trades with maths, each one’s own AI checks it and Zainab (risk) approves it. Only a trade that passes <b>every</b> strict check below becomes a signal here, with an alert. Most trades do not pass: they stay on the owner’s paper desk. Big coins, gold, silver and platinum.</div>' +
        '<div class="st"><div><b>' + op.length + '</b><small>live now</small></div><div><b>' + (t.n || 0) + '</b><small>closed</small></div><div><b>' + (t.n ? Math.round(100 * t.w / t.n) + '%' : '—') + '</b><small>won</small></div><div><b class="' + ((t.r || 0) >= 0 ? 'up' : 'dn') + '">' + (t.n ? ((t.r >= 0 ? '+' : '') + t.r + 'R') : '—') + '</b><small>total</small></div></div>' +
        '<div class="sm mut" style="margin-top:8px">' + esc(nxt) + '</div>' + (N.owner ? '<a class="own" href="/private">👑 Open the full desk (all 9 agents, kill switch) ›</a>' : '') + '</div>';
      if (N.kill || N.halted) h += '<div class="warn">' + (N.kill ? '🛑 The owner stopped the desk (kill switch). No new signals until he resumes it.' : '⛔ Zainab paused the desk (drawdown limit). No new signals until the owner resumes it.') + '</div>';
      const dk = N.desk || {}; h += '<div class="sc"><div class="sm"><b>🔒 Is strict really better? (live, honest)</b></div><div class="cmp"><div><small>🔒 Strict signals</small><b>' + (t.n ? t.n + ' · ' + Math.round(100 * t.w / t.n) + '% · <span class="' + (t.r >= 0 ? 'up' : 'dn') + '">' + (t.r >= 0 ? '+' : '') + t.r + 'R</span>' : 'no result yet') + '</b></div><div><small>All trades of the same agents (paper)</small><b>' + (dk.n ? dk.n + ' · ' + Math.round(100 * dk.w / dk.n) + '% · <span class="' + (dk.r >= 0 ? 'up' : 'dn') + '">' + (dk.r >= 0 ? '+' : '') + dk.r + 'R</span>' : 'no result yet') + '</b></div></div><div class="sm mut" style="margin-top:6px">Both are counted the same way, so you can see if being strict pays.</div></div>';
      if (N.brief && N.brief.text) h += '<details><summary>🧠 Alex’s market brief · ' + esc(N.brief.regime || '') + ' · ' + wat(N.brief.at) + '</summary><div class="in sm" style="line-height:1.5">' + esc(N.brief.text) + '</div></details>';
      h += '<h3>🔴 LIVE SIGNALS (' + op.length + ')</h3>' + (op.length ? op.map(s => card(s, true)).join('') : '<div class="sc"><span class="sm mut">No live signal right now. The agents only trade when their rules, their AI and Zainab all agree, so some hours have none. You get an alert the moment one opens.</span></div>');
      h += '<h3>👥 THE AGENTS</h3><div class="sc">' + Object.keys(R).map(k => { const a = R[k]; return '<div class="row"><span>' + esc(a.icon) + ' <b>' + esc(a.name) + '</b> <span class="mut sm">' + esc(String(a.role || '').split(' · ')[0]) + '</span>' + (a.open ? ' <b class="gd sm">● ' + a.open + ' live</b>' : '') + '</span><span class="sm">' + (a.n ? a.n + ' · ' + Math.round(100 * a.w / a.n) + '% · <b class="' + (a.r >= 0 ? 'up' : 'dn') + '">' + (a.r >= 0 ? '+' : '') + a.r + 'R</b>' : '<span class="mut">no result yet</span>') + '</span></div>'; }).join('') + '</div>';
      h += '<details' + (cl.length && !op.length ? ' open' : '') + '><summary>📜 RESULTS · ' + (t.n || 0) + ' closed' + (t.n ? ' · ' + t.w + ' won · ' + (t.r >= 0 ? '+' : '') + t.r + 'R' : '') + '</summary><div class="in">' + (cl.length ? cl.map(s => card(s, false)).join('') : '<span class="mut sm">No closed signal yet. Every win and every loss will be shown here.</span>') + '</div></details>';
      const hd = N.held || []; h += '<details><summary>🚫 HELD BACK · ' + hd.length + ' recent trades that were NOT strict enough</summary><div class="in">' + (hd.length ? hd.map(x => '<div class="row"><span><b class="' + (x.side > 0 ? 'up' : 'dn') + '">' + (x.side > 0 ? 'BUY' : 'SELL') + '</b> ' + esc(x.sym) + ' <span class="mut">' + esc(((R[x.agent] || {}).name) || x.agent) + ' · ' + wat(x.at) + '</span></span><span class="sm mut" style="text-align:right;max-width:58%">' + esc((x.why || []).join(' · ')) + '</span></div>').join('') : '<span class="mut sm">Nothing held back yet.</span>') + '</div></details>';
      h += '<details><summary>🔒 THE STRICT RULES (' + (N.strict || []).length + ')</summary><div class="in sm" style="line-height:1.5">' + (N.strict || []).map((r, i) => '<div class="row"><span>' + (i + 1) + ' · ' + esc(r) + '</span></div>').join('') + '</div></details>';
      h += '<details><summary>🔬 HOW IT WORKS (honest)</summary><div class="in sm" style="line-height:1.5">' +
        '<div><b class="gd">1 · Maths first.</b> A C++ scanner reads every market. Each agent has strict written rules (momentum score ≥ 7, z-score 2.5–4, funding, liquidation waves, ranges, beta pairs).</div>' +
        '<div style="margin-top:6px"><b class="gd">2 · Then its own AI.</b> The AI may only skip a trade or halve it. It can never make a trade bigger or move a stop. If the AI is busy the maths decides alone (shown as ⚙ quant only).</div>' +
        '<div style="margin-top:6px"><b class="gd">3 · Zainab (risk).</b> Max 80% exposure, no two trades that move together, desk stops at −5%. She can say no to any trade.</div>' +
        '<div style="margin-top:6px"><b class="gd">4 · 🔒 Strict gate.</b> Max ' + esc(N.maxPerDay || 1) + ' signal per market per day, AI must be sure, full size only, no news, no look-alike trades. Nothing is forced.</div>' + ((N.test || []).length ? '<div style="margin-top:8px"><b class="gd">📊 1-year test of the rules (real OKX history, after fees)</b></div>' + N.test.map(x => '<div class="mut">' + esc(x) + '</div>').join('') : '') +
        '<div style="margin-top:6px" class="mut">This desk is new: it runs on paper and has no long track record yet. Every result above is real and nothing is hidden. Nothing is auto-traded.</div></div></details>';
      h += '<div class="disc">🛡 Nine Agents signals are analysis and alerts only. Nothing is auto-traded. Results are paper results from the live market. Past results do not guarantee future results. Trading carries risk: use small lots and always keep the stop loss. Credit: Greg Ballerz (GB_FX).</div>';
      el.innerHTML = h;
    }
    async function load() {
      if (busy || !can()) return; busy = true;
      try { N = await api('/api/nine'); render(); } catch (e) { const el = sec(); if (!N) el.innerHTML = '<div class="nh"><div class="nt">🛡 NINE AGENTS</div><div class="ns">' + esc(e.message || 'Could not load') + '</div></div>'; }
      busy = false;
    }
    function sync() { const b = bar(); b.style.display = typeof tab !== 'undefined' && (tab === 'home' || tab === 'signal') && can() ? '' : 'none'; }
    const _set = setTab; setTab = function (t) { if (t === 'nine') sec(); const r = _set.apply(this, arguments);
      try { sync(); if (tab === 'nine') { load(); if (!iv) iv = setInterval(() => { if (tab === 'nine' && !document.hidden) load(); }, 30e3); } else if (iv) { clearInterval(iv); iv = null; } } catch (e) { } return r; };
    setTimeout(() => { try { sec(); sync(); if (new URLSearchParams(location.search).get('tab') === 'nine' || (typeof tab !== 'undefined' && tab === 'nine')) setTab('nine'); } catch (e) { } }, 50);
    setInterval(() => { try { sync(); } catch (e) { } }, 5000);
  } catch (e) { console.error('nine ui', e); }
})();
