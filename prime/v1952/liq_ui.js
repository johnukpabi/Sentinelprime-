
/* v1.9.69 💧 LIQUIDITY — pure liquidity-concepts section (own engine in liq/). One signal a day: stop hunt / sweep WITH the daily trend, target = opposite liquidity pool.
   Owner sees it; members only after the owner unlocks 'liq'. Nothing is auto-traded. */
(function () {
  try {
    const css = document.createElement('style');
    css.textContent = '#txLiq{padding:4px 10px 30px}#txLiq .lh{margin:8px 0 10px;padding:14px;border-radius:16px;background:linear-gradient(135deg,#031520,#07070a 70%);border:1.5px solid #29b6f6;box-shadow:0 0 18px rgba(41,182,246,.16)}' +
      '#txLiq .lt{font:900 17px Orbitron,Inter,system-ui,sans-serif;color:#4fc3f7;letter-spacing:.05em}#txLiq .ls{font-size:12px;color:#b7cad6;margin-top:4px;line-height:1.45}' +
      '#txLiq .st{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px}#txLiq .st div{background:#0a0f13;border:1px solid #173041;border-radius:10px;padding:7px 4px;text-align:center}#txLiq .st b{display:block;font:800 15px Inter,system-ui,sans-serif;color:#fff}#txLiq .st small{font-size:9.5px;color:#8aa0ad}' +
      '#txLiq h3{font:800 12px Inter,system-ui,sans-serif;letter-spacing:.12em;color:#9aa9b3;margin:16px 2px 8px}' +
      '#txLiq .sc{background:#0c0c10;border:1px solid #1f2d38;border-radius:14px;padding:11px 12px;margin-bottom:10px}#txLiq .sc.day{border-color:#29b6f6;box-shadow:0 0 14px rgba(41,182,246,.18)}' +
      '#txLiq .top{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}#txLiq .tag{display:inline-block;font:800 10.5px Inter,system-ui,sans-serif;padding:3px 8px;border-radius:20px;background:#04202e;border:1px solid #0e4a66;color:#8fd8ff}' +
      '#txLiq .sym{font:900 19px Inter,system-ui,sans-serif;color:#fff;margin-top:5px}#txLiq .side{font:900 12.5px Inter,system-ui,sans-serif;padding:6px 10px;border-radius:10px;white-space:nowrap}#txLiq .side.b{background:#0b2547;color:#7cc0ff;border:1px solid #3b9eff}#txLiq .side.s{background:#3a0d10;color:#ff9b9d;border:1px solid #ff4d4f}' +
      '#txLiq .lv{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}#txLiq .lv div{background:#0a0d0f;border:1px solid #1c2630;border-radius:9px;padding:6px 7px}#txLiq .lv small{display:block;font-size:10px;color:#8b949a}#txLiq .lv b{font:800 13px Inter,system-ui,sans-serif;color:#eef}' +
      '#txLiq .why{margin-top:8px;font-size:11.5px;line-height:1.4;padding:7px 9px;border-radius:9px;background:#071823;border:1px solid #13405a;color:#cfeeff}' +
      '#txLiq .mp{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px}#txLiq .mp div{border-radius:9px;padding:6px 8px;font-size:11px;line-height:1.5}#txLiq .mp .bs{background:#1a0a0c;border:1px solid #4a1d22;color:#ffc2c4}#txLiq .mp .ss{background:#081a2e;border:1px solid #1d3d66;color:#c2ddff}#txLiq .mp b{font-weight:800}' +
      '#txLiq .up{color:#3b9eff}#txLiq .dn{color:#ff4d4f}#txLiq .gd{color:#4fc3f7}#txLiq .mut{color:#858b90}#txLiq .sm{font-size:11.5px}#txLiq details{background:#0b0b0e;border:1px solid #20262a;border-radius:13px;padding:10px 12px;margin-top:10px}#txLiq summary{font:800 12.5px Inter,system-ui,sans-serif;color:#def;cursor:pointer}#txLiq .in{margin-top:8px;font-size:12px;line-height:1.5;color:#c9d3da}' +
      '#txLiq .wait{padding:12px;border-radius:12px;border:1px dashed #29506a;background:#06121a;color:#b9d6e8;font-size:12.5px;line-height:1.45}#txLiq .disc{color:#77777f;font-size:10.5px;line-height:1.45;margin-top:14px;text-align:center}' +
      '#lqBar{display:flex;align-items:center;gap:10px;margin:8px 10px 2px;padding:10px 12px;border-radius:14px;cursor:pointer;background:linear-gradient(100deg,#03202e,#060809 70%);border:1.5px solid #29b6f6;box-shadow:0 0 16px rgba(41,182,246,.22)}' +
      '#lqBar .t{font:900 15px Orbitron,Inter,system-ui,sans-serif;color:#4fc3f7;letter-spacing:.04em}#lqBar .s{font-size:11px;color:#b9d2e0;margin-top:2px}#lqBar .g{margin-left:auto;font:800 12px Inter,system-ui,sans-serif;color:#000;background:#4fc3f7;border-radius:9px;padding:6px 10px;white-space:nowrap}';
    document.head.appendChild(css);
    const own = () => !!(typeof ME !== 'undefined' && ME && ME.owner), can = () => own() || !!(typeof ME !== 'undefined' && ME && !ME.free && (ME.feats || []).includes('liq'));
    try { TAB_FEAT.liq = 'liq'; FEAT_ICON.liq = '💧'; } catch (e) { }
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const fx = (v, dp) => v == null || !isFinite(v) ? '—' : (+v).toFixed(dp == null ? 5 : dp);
    const wat = t => { try { return new Date(t).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' WAT'; } catch (e) { return new Date(t).toISOString().slice(0, 16); } };
    const nm = s => (s.name ? s.sym + ' · ' + s.name : s.sym);
    const pct = (lvl, px) => px ? ((lvl - px) / px * 100).toFixed(2) + '%' : '';
    let L = null, busy = false, iv = null;
    function sec() {
      let el = document.getElementById('txLiq'); if (el) return el;
      el = document.createElement('section'); el.id = 'txLiq'; el.dataset.tabs = 'liq';
      el.style.display = typeof tab !== 'undefined' && tab === 'liq' ? '' : 'none';
      el.innerHTML = '<div class="lh"><div class="lt">💧 LIQUIDITY</div><div class="ls">⏳ Loading the liquidity map…</div></div>';
      (document.querySelector('main') || document.body).appendChild(el); return el;
    }
    function bar() {
      let b = document.getElementById('lqBar'); const host = document.querySelector('main') || document.body;
      if (!b) { b = document.createElement('div'); b.id = 'lqBar'; b.dataset.tabs = 'home signal';
        b.innerHTML = '<div><div class="t">💧 LIQUIDITY · ONE A DAY</div><div class="s">Stop hunts · liquidity pools · one signal of the day</div></div><span class="g">OPEN ›</span>';
        b.onclick = () => { setTab('liq'); window.scrollTo(0, 0); }; }
      const nb = document.getElementById('nnBar'), su = document.getElementById('suBar'), after = nb && nb.parentNode === host ? nb : su && su.parentNode === host ? su : null;
      if (after) { if (after.nextSibling !== b) host.insertBefore(b, after.nextSibling); } else if (b.parentNode !== host) host.insertBefore(b, host.firstChild);
      return b;
    }
    function card(s, day) {
      const dp = s.dp, open = s.st === 'open', r = open ? s.rNow : s.r;
      const rTxt = r == null ? '' : '<span class="' + (r >= 0 ? 'up' : 'dn') + '" style="font-weight:800">' + (r >= 0 ? '+' : '') + (+r).toFixed(2) + 'R' + (open ? ' now' : '') + '</span>';
      return '<div class="sc' + (day ? ' day' : '') + '"><div class="top"><div><span class="tag">' + (s.kind === 'trend' ? '🧭 Day pick · trend + liquidity target' : '💧 Liquidity sweep') + (day ? ' · 🎯 SIGNAL OF THE DAY' : '') + '</span>' +
        '<div class="sym">' + esc(nm(s)) + '</div><div class="sm mut">🕒 ' + (open ? 'Released ' : 'Closed ') + esc(wat(open ? s.t : s.end)) + '</div></div>' +
        '<div style="text-align:right"><div class="side ' + (s.side > 0 ? 'b' : 's') + '">' + (s.side > 0 ? '🟢 BUY' : '🔴 SELL') + '</div><div class="sm" style="margin-top:6px">' + (open ? 'now ' + fx(s.now, dp) : 'exit ' + fx(s.exit, dp)) + '</div></div></div>' +
        '<div class="lv"><div><small>Entry</small><b>' + fx(s.entry, dp) + '</b></div><div><small>⛔ Stop loss</small><b>' + fx(s.sl, dp) + '</b></div><div><small>🎯 Target (pool)</small><b>' + fx(s.tp, dp) + '</b></div></div>' +
        '<div class="why">💧 ' + esc(s.why) + (s.lvl != null ? ' · level ' + fx(s.lvl, dp) : '') + ' · target ' + (+s.rr).toFixed(1) + 'R at the ' + (s.side > 0 ? 'buy-side' : 'sell-side') + ' liquidity pool</div>' +
        '<div class="sm" style="margin-top:7px">' + rTxt + (open ? ' <span class="mut">· hold max 48 h · keep the stop loss</span>' : ' <span class="mut">· ' + esc(s.why2 || '') + '</span>') + '</div></div>';
    }
    function mapCard(m) {
      const dp = m.dp, p = m.pools || {}, tr = m.dTrend > 0 ? '<b class="up">▲ Daily uptrend · BUY sweeps only</b>' : m.dTrend < 0 ? '<b class="dn">▼ Daily downtrend · SELL sweeps only</b>' : '<b class="mut">◆ No clear daily trend · no trade</b>';
      const sw = m.sweep ? '<div class="why" style="margin-top:6px">⚡ Last hour: ' + (m.sweep.dir > 0 ? 'sell-side stops below ' : 'buy-side stops above ') + fx(m.sweep.lvl, dp) + ' were swept' + (m.sweep.withTrend ? ' <b class="gd">· with the trend</b>' : ' <span class="mut">· against the trend (ignored)</span>') + '</div>' : '';
      return '<div class="sc"><div class="top"><div><div class="sym" style="font-size:16px;margin-top:0">' + esc(nm(m)) + '</div><div class="sm">' + tr + '</div></div><div class="sm" style="text-align:right">' + fx(m.px, dp) + '</div></div>' +
        '<div class="mp"><div class="bs"><b>⬆ Buy-side liquidity</b><br>24h high ' + fx(p.bsl24, dp) + ' <span class="mut">' + pct(p.bsl24, m.px) + '</span><br>Prev-day high ' + fx(p.pdh, dp) + '<br>Week high ' + fx(p.wkHi, dp) + (p.eqH ? '<br>⚠ Equal highs: stops stacked' : '') + '</div>' +
        '<div class="ss"><b>⬇ Sell-side liquidity</b><br>24h low ' + fx(p.ssl24, dp) + ' <span class="mut">' + pct(p.ssl24, m.px) + '</span><br>Prev-day low ' + fx(p.pdl, dp) + '<br>Week low ' + fx(p.wkLo, dp) + (p.eqL ? '<br>⚠ Equal lows: stops stacked' : '') + '</div></div>' + sw + '</div>';
    }
    function render() {
      const el = sec(); if (!L) return; const s = L.stats || {}, a = s.all || {}, today = Math.floor((Date.now() + 3600e3) / 86400e3);
      let h = '<div class="lh"><div class="lt">💧 LIQUIDITY · ONE A DAY</div><div class="ls"><b style="color:#8fd8ff">Pure liquidity concepts.</b> Big players run the stops resting above highs and below lows. This engine waits for a <b>stop hunt</b> (price grabs the stops beyond the 24h or previous-day high/low and closes back inside) <b>in the direction of the daily trend</b>, then aims for the liquidity pool on the other side. <b>One signal a day.</b></div>' +
        '<div class="st"><div><b>' + (a.n || 0) + '</b><small>closed</small></div><div><b>' + (a.n ? a.win + '%' : '—') + '</b><small>won</small></div><div><b class="' + ((a.r || 0) >= 0 ? 'up' : 'dn') + '">' + (a.n ? ((a.r >= 0 ? '+' : '') + a.r + 'R') : '—') + '</b><small>total</small></div><div><b>' + (L.open || []).length + '</b><small>open</small></div></div>' +
        '<div class="sm mut" style="margin-top:8px">Live record since launch · every trade counted · losses never hidden · ' + (L.ok || 0) + '/' + (L.markets || 17) + ' markets read' + (L.scanAt ? ' · last scan ' + esc(wat(L.scanAt)) : '') + '</div></div>';
      h += '<h3>🎯 SIGNAL OF THE DAY</h3>';
      const dayId = L.day && L.day.d === today ? L.day.id : null, op = L.open || [], todayClosed = (L.closed || []).find(x => x.id === dayId);
      if (op.length) h += op.map(x => card(x, x.id === dayId)).join('');
      else if (todayClosed) h += card(todayClosed, true);
      if (!dayId) h += '<div class="wait">⏳ Waiting for today\u2019s clean stop hunt with the trend. The engine checks all 17 markets at every hourly close. If there is no clean sweep by <b>21:00 WAT</b>, it picks the strongest trend market with a liquidity target, so there is still one signal today.</div>';
      h += '<h3>🗺 LIQUIDITY MAP · WHERE THE STOPS ARE</h3>' + (L.map || []).map(mapCard).join('');
      if ((L.closed || []).length) h += '<details><summary>📜 Closed signals (' + L.closed.length + ')</summary><div class="in">' + L.closed.map(x => card(x, false)).join('') + '</div></details>';
      h += '<details><summary>ℹ️ How the liquidity engine works</summary><div class="in">' +
        '<div><b class="gd">1 · Trend.</b> Daily EMAs stacked (8 / 21 / 55) and price on the right side of the 21 EMA. BUY sweeps only in an uptrend, SELL sweeps only in a downtrend.</div>' +
        '<div style="margin-top:6px"><b class="gd">2 · Stop hunt.</b> A closed 1h candle runs beyond the 24h low/high or the previous day\u2019s low/high (where stops rest) and closes back inside with a strong rejection.</div>' +
        '<div style="margin-top:6px"><b class="gd">3 · Plan.</b> Entry at that close. Stop just beyond the sweep wick. Target = the opposite liquidity pool (72h high/low), at least 1.5R. Max hold 48 h.</div>' +
        '<div style="margin-top:6px"><b class="gd">4 · One a day.</b> The first clean sweep of the day (WAT). If none by 21:00 WAT, the strongest trend market with a liquidity target.</div>' +
        ((L.test || []).length ? '<div style="margin-top:8px"><b class="gd">📊 1-year test (owner only · real OKX history, fees paid)</b></div>' + L.test.map(x => '<div class="mut">' + esc(x) + '</div>').join('') : '') +
        '<div style="margin-top:6px" class="mut">Wins are bigger than losses, but there are more losses than wins. Losing runs happen: use small risk.</div></div></details>';
      h += '<div class="disc">💧 Liquidity signals are analysis and alerts only. Nothing is auto-traded. Past results do not guarantee future results. Trading carries risk: use small lots and always keep the stop loss. Credit: Greg Ballerz (GB_FX).</div>';
      el.innerHTML = h;
    }
    let load = async function () {
      if (busy || !can()) return; busy = true;
      try { L = await api('/api/liq'); render(); } catch (e) { const el = sec(); if (!L) el.innerHTML = '<div class="lh"><div class="lt">💧 LIQUIDITY</div><div class="ls">' + esc(e.message || 'Could not load') + '</div></div>'; }
      busy = false;
    };
    function sync() { const b = bar(); b.style.display = typeof tab !== 'undefined' && (tab === 'home' || tab === 'signal') && can() ? '' : 'none'; }
    const _set = setTab; setTab = function (t) { if (t === 'liq') sec(); const r = _set.apply(this, arguments);
      try { sync(); if (tab === 'liq') { load(); if (!iv) iv = setInterval(() => { if (tab === 'liq' && !document.hidden) load(); }, 60e3); } else if (iv) { clearInterval(iv); iv = null; } } catch (e) { } return r; };
    setTimeout(() => { try { sec(); sync(); if (new URLSearchParams(location.search).get('tab') === 'liq' || (typeof tab !== 'undefined' && tab === 'liq')) setTab('liq'); } catch (e) { } }, 60);
    let lastLoad = 0; const _load = load; load = async function () { lastLoad = Date.now(); return _load(); };
    setInterval(() => { try { sync(); if (typeof tab !== 'undefined' && tab === 'liq' && !document.hidden && (!L || Date.now() - lastLoad > 60e3)) load(); } catch (e) { } }, 5000);
  } catch (e) { console.error('liq ui', e); }
})();
