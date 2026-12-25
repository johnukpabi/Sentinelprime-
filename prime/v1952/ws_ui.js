
/* v1.9.71 🏦 WALL STREET — classic institutional / CTA rules (own engine in ws/). OWNER TEST: owner sees it; members only after the owner unlocks 'ws'. Nothing is auto-traded. */
(function () {
  try {
    const css = document.createElement('style');
    css.textContent = '#txWs{padding:4px 10px 30px}#txWs .lh{margin:8px 0 10px;padding:14px;border-radius:16px;background:linear-gradient(135deg,#1b1606,#07070a 70%);border:1.5px solid #d4af37;box-shadow:0 0 18px rgba(212,175,55,.16)}' +
      '#txWs .lt{font:900 17px Orbitron,Inter,system-ui,sans-serif;color:#e8c55a;letter-spacing:.05em}#txWs .ls{font-size:12px;color:#d6ccb0;margin-top:4px;line-height:1.45}' +
      '#txWs .st{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px}#txWs .st div{background:#100e07;border:1px solid #3a3115;border-radius:10px;padding:7px 4px;text-align:center}#txWs .st b{display:block;font:800 15px Inter,system-ui,sans-serif;color:#fff}#txWs .st small{font-size:9.5px;color:#a89b78}' +
      '#txWs h3{font:800 12px Inter,system-ui,sans-serif;letter-spacing:.12em;color:#b0a689;margin:16px 2px 8px}' +
      '#txWs .sc{background:#0c0c0a;border:1px solid #2e2814;border-radius:14px;padding:11px 12px;margin-bottom:10px}#txWs .top{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}' +
      '#txWs .tag{display:inline-block;font:800 10.5px Inter,system-ui,sans-serif;padding:3px 8px;border-radius:20px;background:#221c08;border:1px solid #5a4a14;color:#f0d37a}' +
      '#txWs .sym{font:900 19px Inter,system-ui,sans-serif;color:#fff;margin-top:5px}#txWs .side{font:900 12.5px Inter,system-ui,sans-serif;padding:6px 10px;border-radius:10px;white-space:nowrap}#txWs .side.b{background:#0b2547;color:#7cc0ff;border:1px solid #3b9eff}#txWs .side.s{background:#3a0d10;color:#ff9b9d;border:1px solid #ff4d4f}' +
      '#txWs .lv{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}#txWs .lv div{background:#0d0c09;border:1px solid #2a2618;border-radius:9px;padding:6px 7px}#txWs .lv small{display:block;font-size:10px;color:#948c78}#txWs .lv b{font:800 13px Inter,system-ui,sans-serif;color:#fff}' +
      '#txWs .why{margin-top:8px;font-size:11.5px;line-height:1.4;padding:7px 9px;border-radius:9px;background:#171307;border:1px solid #4a3d12;color:#f3e6bf}' +
      '#txWs .up{color:#3b9eff}#txWs .dn{color:#ff4d4f}#txWs .gd{color:#e8c55a}#txWs .mut{color:#8a867a}#txWs .sm{font-size:11.5px}#txWs details{background:#0b0b09;border:1px solid #29261c;border-radius:13px;padding:10px 12px;margin-top:10px}#txWs summary{font:800 12.5px Inter,system-ui,sans-serif;color:#f0e2b8;cursor:pointer}#txWs .in{margin-top:8px;font-size:12px;line-height:1.5;color:#d3cdbd}' +
      '#txWs .wait{padding:12px;border-radius:12px;border:1px dashed #5a4a14;background:#120f05;color:#e2d6b0;font-size:12.5px;line-height:1.45}#txWs .disc{color:#77777f;font-size:10.5px;line-height:1.45;margin-top:14px;text-align:center}' +
      '#wsBar{display:flex;align-items:center;gap:10px;margin:8px 10px 2px;padding:10px 12px;border-radius:14px;cursor:pointer;background:linear-gradient(100deg,#1e1806,#070707 70%);border:1.5px solid #d4af37;box-shadow:0 0 16px rgba(212,175,55,.2)}' +
      '#wsBar .t{font:900 15px Orbitron,Inter,system-ui,sans-serif;color:#e8c55a;letter-spacing:.04em}#wsBar .s{font-size:11px;color:#d8cca8;margin-top:2px}#wsBar .g{margin-left:auto;font:800 12px Inter,system-ui,sans-serif;color:#000;background:#d4af37;border-radius:9px;padding:6px 10px;white-space:nowrap}';
    document.head.appendChild(css);
    const own = () => !!(typeof ME !== 'undefined' && ME && ME.owner), can = () => own() || !!(typeof ME !== 'undefined' && ME && !ME.free && (ME.feats || []).includes('ws'));
    try { TAB_FEAT.ws = 'ws'; FEAT_ICON.ws = '🏦'; } catch (e) { }
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const fx = (v, dp) => v == null || !isFinite(v) ? '—' : (+v).toFixed(dp == null ? 5 : dp);
    const wat = t => { try { return new Date(t).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' WAT'; } catch (e) { return new Date(t).toISOString().slice(0, 16); } };
    const NM = { XAUUSD: 'GOLD', XAGUSD: 'SILVER', USOIL: 'WTI OIL', UKOIL: 'BRENT OIL' };
    let W = null, busy = false, iv = null, lastLoad = 0;
    function sec() {
      let el = document.getElementById('txWs'); if (el) return el;
      el = document.createElement('section'); el.id = 'txWs'; el.dataset.tabs = 'ws';
      el.style.display = typeof tab !== 'undefined' && tab === 'ws' ? '' : 'none';
      el.innerHTML = '<div class="lh"><div class="lt">🏦 WALL STREET</div><div class="ls">⏳ Loading…</div></div>';
      (document.querySelector('main') || document.body).appendChild(el); return el;
    }
    function bar() {
      let b = document.getElementById('wsBar'); const host = document.querySelector('main') || document.body;
      if (!b) { b = document.createElement('div'); b.id = 'wsBar'; b.dataset.tabs = 'home signal';
        b.innerHTML = '<div><div class="t">🏦 WALL STREET · OWNER TEST</div><div class="s">Classic fund rules that passed the 1-year test</div></div><span class="g">OPEN ›</span>';
        b.onclick = () => { setTab('ws'); window.scrollTo(0, 0); }; }
      const lq = document.getElementById('lqBar'), after = lq && lq.parentNode === host ? lq : null;
      if (after) { if (after.nextSibling !== b) host.insertBefore(b, after.nextSibling); } else if (b.parentNode !== host) host.appendChild(b);
      return b;
    }
    function card(s) {
      const R = (W.rules || []).find(r => r.k === s.rule) || {}, open = s.st === 'open', r = open ? s.rNow : s.r, dp = s.dp;
      const rTxt = r == null ? '' : '<span class="' + (r >= 0 ? 'up' : 'dn') + '" style="font-weight:800">' + (r >= 0 ? '+' : '') + (+r).toFixed(2) + 'R' + (open ? ' now' : '') + '</span>';
      return '<div class="sc"><div class="top"><div><span class="tag">' + esc(R.name || s.rule) + ' · ' + esc(R.tf || '') + '</span>' +
        '<div class="sym">' + esc(s.sym + (NM[s.sym] ? ' · ' + NM[s.sym] : '')) + '</div><div class="sm mut">🕒 ' + (open ? 'Released ' : 'Closed ') + esc(wat(open ? s.t : s.end)) + '</div></div>' +
        '<div style="text-align:right"><div class="side ' + (s.side > 0 ? 'b' : 's') + '">' + (s.side > 0 ? '🟢 BUY' : '🔴 SELL') + '</div><div class="sm" style="margin-top:6px">' + (open ? 'now ' + fx(s.now, dp) : 'exit ' + fx(s.exit, dp)) + '</div></div></div>' +
        '<div class="lv"><div><small>Entry</small><b>' + fx(s.entry, dp) + '</b></div><div><small>⛔ Stop loss</small><b>' + fx(s.sl, dp) + '</b></div><div><small>🎯 Target</small><b>' + (s.tp != null ? fx(s.tp, dp) : (s.rule === 'LWVB' ? 'close 00:00 WAT' : 'exit rule')) + '</b></div></div>' +
        '<div class="why">🏦 ' + esc(s.why || '') + '</div><div class="sm" style="margin-top:7px">' + rTxt + (open ? '' : ' <span class="mut">· ' + esc(s.why2 || '') + '</span>') + '</div></div>';
    }
    function render() {
      const el = sec(); if (!W) return; const a = W.stats || {};
      let h = '<div class="lh"><div class="lt">🏦 WALL STREET · OWNER TEST</div><div class="ls"><b style="color:#f0d37a">Classic rules used by funds and famous traders.</b> 18 of them were tested on this app\u2019s own markets for 1 year with costs paid. <b>Only the 4 that made money in both halves of the year</b> run here. Shadow test: nothing is auto-traded.</div>' +
        '<div class="st"><div><b>' + (a.n || 0) + '</b><small>closed</small></div><div><b>' + (a.n ? a.win + '%' : '—') + '</b><small>won</small></div><div><b class="' + ((a.r || 0) >= 0 ? 'up' : 'dn') + '">' + (a.n ? ((a.r >= 0 ? '+' : '') + a.r + 'R') : '—') + '</b><small>total</small></div><div><b>' + (W.open || []).length + '</b><small>open</small></div></div>' +
        '<div class="sm mut" style="margin-top:8px">Live record since launch · every trade counted · losses never hidden' + (W.scanAt ? ' · last scan ' + esc(wat(W.scanAt)) : '') + '</div></div>';
      h += '<h3>📈 OPEN SIGNALS</h3>' + ((W.open || []).length ? W.open.map(card).join('') : '<div class="wait">⏳ No open signal. The desk checks gold, silver, WTI and Brent at every hourly close and the 26 forex pairs at every daily close.</div>');
      h += '<h3>🧠 THE 4 RULES</h3>' + (W.rules || []).map(r => '<details><summary>' + esc(r.name) + ' · ' + esc(r.tf) + ' <span class="mut">· ' + esc(r.mk) + '</span></summary><div class="in"><div><b class="gd">Who uses it:</b> ' + esc(r.who) + '</div><div style="margin-top:5px">' + esc(r.how) + '</div>' +
        (own() ? '<div style="margin-top:6px" class="mut">📊 1-year test: ' + esc(r.test) + '</div>' : '') + '<div style="margin-top:6px">Live: ' + (r.live && r.live.n ? r.live.n + ' closed · ' + r.live.win + '% won · ' + (r.live.r >= 0 ? '+' : '') + r.live.r + 'R' : 'no closed trade yet') + (r.open ? ' · ' + r.open + ' open' : '') + '</div></div></details>').join('');
      if ((W.closed || []).length) h += '<details><summary>📜 Closed signals (' + W.closed.length + ')</summary><div class="in">' + W.closed.map(card).join('') + '</div></details>';
      if (own()) h += '<details><summary>❌ Rules that FAILED the test (not used)</summary><div class="in">Turtle 20 and 55-day breakouts, time-series momentum, 50/200 golden cross, London and New York opening-range breakouts, NR7, Asian-range Judas sweep, 4H breakout, 4H z-score fade, and 4 new Alchemist rules (5 steps, QML, 3-touch trendline, strong Asia). All lost after costs on these markets, or lost in one half of the year. Trend breakouts only worked on gold, silver and oil.</div></details>';
      h += '<div class="disc">🏦 Wall Street signals are an owner test: analysis and alerts only. Nothing is auto-traded. Past results do not guarantee future results. Use small lots and always keep the stop loss. Credit: Greg Ballerz (GB_FX).</div>';
      el.innerHTML = h;
    }
    async function load() { if (busy || !can()) return; busy = true; lastLoad = Date.now();
      try { W = await api('/api/ws'); render(); } catch (e) { const el = sec(); if (!W) el.innerHTML = '<div class="lh"><div class="lt">🏦 WALL STREET</div><div class="ls">' + esc(e.message || 'Could not load') + '</div></div>'; }
      busy = false; }
    function sync() { const b = bar(); b.style.display = typeof tab !== 'undefined' && (tab === 'home' || tab === 'signal') && can() ? '' : 'none'; }
    const _set = setTab; setTab = function (t) { if (t === 'ws') sec(); const r = _set.apply(this, arguments);
      try { sync(); if (tab === 'ws') { load(); if (!iv) iv = setInterval(() => { if (tab === 'ws' && !document.hidden) load(); }, 60e3); } else if (iv) { clearInterval(iv); iv = null; } } catch (e) { } return r; };
    setTimeout(() => { try { sec(); sync(); if (new URLSearchParams(location.search).get('tab') === 'ws') setTab('ws'); } catch (e) { } }, 80);
    setInterval(() => { try { sync(); if (typeof tab !== 'undefined' && tab === 'ws' && !document.hidden && (!W || Date.now() - lastLoad > 60e3)) load(); } catch (e) { } }, 5000);
  } catch (e) { console.error('ws ui', e); }
})();
