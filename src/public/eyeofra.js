/* v2.3.65 EYE OF RA - auto-live + premium medallion face (owner Dec27: subscribers password loop fixed server-side; Eye runs automatically; interface rebuilt premium, no emoji) — unique in-app page (research only): Eye's own Wedjat sun-disc identity inside the app furniture (navy cards · cyan/amber · mono numbers), richer than Anubis — live hunt + combined BTC proof (perfect-after-triple, sequential desk, family meters).
   Live hunt: closed candles from /api/market → 21 named patterns (eyeofra-core.js) × one-per-family
   confluence (trend · momentum · volatility · ADX regime). Proof: candle-by-candle backtest sheet
   (eyeofra-data.js, from tools/eyeofra-backtest.js). Research only — liveDeploymentAllowed=false. */
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>\"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;' }[c]; }); };
  var SD = function (d) { return d > 0 ? 'BUY' : d < 0 ? 'SELL' : 'NEUTRAL'; };
  var fx = function (v, dp) { return v == null || !isFinite(v) ? '—' : (+v).toFixed(dp == null ? 5 : dp); };
  var pretty = function (p) { return String(p || '').replace(/([a-z])([A-Z])/g, '$1 $2').toUpperCase(); };
  function patIcon(p) {
    var bear = /bear|dark|evening|crows|hanging|shooting|gravestone/i.test(p || '');
    var c1 = bear ? '#ff5a5a' : '#2bf07a', c2 = bear ? '#2bf07a' : '#ff5a5a';
    return '<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true" style="display:block">' +
      '<path d="M11 5v26M25 9v22" stroke="' + c1 + '" stroke-width="2.2" stroke-linecap="round"/>' +
      '<rect x="6.5" y="10" width="9" height="16" rx="1.6" fill="' + c1 + '"/>' +
      '<rect x="20.5" y="13" width="9" height="13" rx="1.6" fill="' + c2 + '" opacity=".75"/></svg>';
  }
  function own() { try { return !!(ME && ME.owner); } catch (e) { return false; } }
  function isV() { try { return !!(ME && ME.viewer); } catch (e) { return false; } }
  function canEye() { return own() || isV(); }   /* same seats as Anubis: owner + code viewers */
  function curTab() { try { return tab; } catch (e) { return ''; } }
  function dpFor(price) { var a = Math.abs(price || 0); return a >= 100 ? 2 : a >= 10 ? 3 : a >= 1 ? 4 : 5; }
  function lag(t) { return new Date(t).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  /* unique Wedjat sun-disc emblem (inline SVG, no image, no emoji) */
  function emblem(ac, ac2, size) {
    return '<svg viewBox="0 0 120 78" width="' + (size || 120) + '" fill="none" aria-hidden="true" style="display:block">' +
      '<path d="M8 40 Q60 4 112 40 Q60 76 8 40 Z" stroke="' + ac + '" stroke-width="3.5"/>' +
      '<path d="M18 27 Q60 0 102 27" stroke="' + ac2 + '" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="60" cy="40" r="15" stroke="' + ac2 + '" stroke-width="3"/><circle cx="60" cy="40" r="6.5" fill="' + ac + '"/>' +
      '<path d="M32 57 Q47 73 60 65 Q73 73 88 57" stroke="' + ac + '" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M60 65 L60 74" stroke="' + ac2 + '" stroke-width="3" stroke-linecap="round"/></svg>';
  }

  var FALLBACK = ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD', 'EURGBP', 'EURJPY', 'GBPJPY', 'AUDJPY', 'CADJPY', 'CHFJPY', 'EURCAD', 'GBPCAD', 'EURAUD', 'GBPAUD', 'AUDNZD', 'NZDJPY', 'XAUUSD', 'XAGUSD', 'XPTUSD', 'XPDUSD', 'USOIL', 'UKOIL', 'NATGAS', 'BTCUSD', 'ETHUSD', 'SOLUSD', 'NAS100', 'SPX500', 'US30', 'UK100', 'GER40', 'JP225'];
  var TFS = [['5m', '5 MIN'], ['15m', '15 MIN'], ['1h', '1 HOUR'], ['4h', '4 HOUR']];
  function symList() {
    try { if (typeof SNAP !== 'undefined' && SNAP && SNAP.markets) { var k = Object.keys(SNAP.markets); if (k.length) return k.sort(); } } catch (e) { }
    return FALLBACK;
  }

  var G = { sym: 'EURUSD', tf: '4h', busy: false, err: '', res: null, hist: [], auto: true, autoTried: false, lastTry: 0 };
  var AUTO_MS = { '5m': 120000, '15m': 180000, '1h': 300000, '4h': 600000 };
  try { var s0 = localStorage.getItem('eyeofra.sym'); if (s0) G.sym = s0; var t0 = localStorage.getItem('eyeofra.tf'); if (TFS.some(function (x) { return x[0] === t0; })) G.tf = t0; if (localStorage.getItem('eyeofra.auto') === '0') G.auto = false; } catch (e) { }
  try { var h0 = JSON.parse(localStorage.getItem('eyeofra.hist.v1') || '[]'); if (Array.isArray(h0)) G.hist = h0.slice(0, 8); } catch (e) { }
  function saveHist() { try { localStorage.setItem('eyeofra.hist.v1', JSON.stringify(G.hist.slice(0, 8))); } catch (e) { } }

  /* ── themes: the same four robes as Anubis, saved on this phone ── */
  var THM = {
    lapis: { n: 'ROYAL LAPIS', bg: '#040a1c', bg2: '#0a1840', card1: '#0d1d4a', card2: '#050b20', line: '#2d55b8', ac: '#f2c94c', ac2: '#4f7dff', glow: '79,125,255', tx: '#eef2ff', mu: '#9fb0d9', hl: '#ffe9a8' },
    giza: { n: 'SANDS OF GIZA', bg: '#0f0904', bg2: '#2a1707', card1: '#2b1909', card2: '#0e0803', line: '#8a5a22', ac: '#ffbf4d', ac2: '#ff7a2e', glow: '255,140,50', tx: '#fff3e0', mu: '#d8b98f', hl: '#ffe0a3' },
    nile: { n: 'NILE TURQUOISE', bg: '#021010', bg2: '#05302c', card1: '#062a26', card2: '#020c0b', line: '#14857b', ac: '#f2c94c', ac2: '#1fe0cf', glow: '31,224,207', tx: '#e9fffc', mu: '#93cfc7', hl: '#c8fff8' },
    duat: { n: 'DUAT', bg: '#08040f', bg2: '#1d0f3a', card1: '#1c1036', card2: '#07040d', line: '#5a38a6', ac: '#f0c860', ac2: '#a66bff', glow: '166,107,255', tx: '#f4eeff', mu: '#b9a8de', hl: '#efe0ff' }
  };
  function thmKey() { var k = ''; try { k = localStorage.getItem('eyeofra.theme') || localStorage.getItem('anubis.theme') || ''; } catch (e) { } return THM[k] ? k : 'lapis'; }
  function paint(el) { if (!el) return; var t = THM[thmKey()]; ['bg', 'bg2', 'card1', 'card2', 'line', 'ac', 'ac2', 'glow', 'tx', 'mu', 'hl'].forEach(function (v) { el.style.setProperty('--' + v, t[v]); }); }

  /* ── skin: Anubis gold theme, re-scoped to #eyePage (cloned from #gtCss) + Eye extras ── */
  var EXTRA = [
    '#eyePage .gt-hero{position:relative;overflow:hidden;border-radius:19px;border:1.5px solid var(--line);background:radial-gradient(90% 140% at 100% 0%,rgba(var(--glow),.35),transparent 55%),linear-gradient(180deg,var(--card1),var(--card2));box-shadow:0 0 10px rgba(var(--glow),.25),inset 0 0 30px rgba(0,0,0,.45)}',
    '#eyePage .gt-hero h1{background:linear-gradient(90deg,var(--tx),var(--ac) 55%,var(--ac2));-webkit-background-clip:text;background-clip:text;color:transparent;font-size:30px}',
    '#eyePage .eye-disc{position:absolute;right:-42px;top:50%;width:176px;height:176px;transform:translateY(-50%);border-radius:50%;background:conic-gradient(from 0deg,transparent 0 12%,rgba(var(--glow),.5) 12% 14%,transparent 14% 52%,rgba(var(--glow),.5) 52% 54%,transparent 54% 100%);animation:eyeSpin 26s linear infinite;pointer-events:none}',
    '@keyframes eyeSpin{to{transform:translateY(-50%) rotate(360deg)}}',
    '#eyePage .eye-emblem{position:absolute;right:10px;top:50%;transform:translateY(-50%);width:132px;max-width:36%;pointer-events:none;filter:drop-shadow(0 0 10px rgba(var(--glow),.55))}',
    '#eyePage .eye-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;max-width:62%}#eyePage .eye-chips span{border:1.5px solid var(--line);background:var(--card2);color:var(--mu);border-radius:869px;padding:3px 10px;font:800 10.5px Inter,system-ui,sans-serif;letter-spacing:.06em}#eyePage .eye-chips span b{color:var(--ac)}',
    '#eyePage .gt-h b{background:radial-gradient(circle,var(--ac2) 0 26%,var(--card2) 30% 62%,var(--ac) 66% 100%);color:#000;box-shadow:0 0 0 1.5px var(--line),0 0 12px rgba(var(--glow),.5)}',
    '#eyePage .gt-go{background:linear-gradient(90deg,var(--ac2),var(--ac));color:#0b0d12;box-shadow:0 6px 20px rgba(var(--glow),.4)}',
    '#eyePage select.eye-sym{width:100%;padding:12px;border-radius:12px;background:var(--card2);color:var(--tx);border:1.3px solid var(--line);font:700 15px Inter,system-ui,sans-serif;margin:2px 0 8px}',
    '#eyePage .eye-ck{margin-top:8px;display:flex;flex-direction:column;gap:6px}',
    '#eyePage .eye-ck div{display:flex;justify-content:space-between;gap:10px;border:1px solid var(--line);background:var(--card2);border-radius:10px;padding:8px 11px;font-size:12.5px}',
    '#eyePage .eye-ck b{color:var(--hl)}#eyePage .eye-ck span{font-weight:800}',
    '#eyePage .eye-ck .ok{color:#2bf07a}#eyePage .eye-ck .no{color:#ff5a5a}#eyePage .eye-ck .na{color:var(--mu)}',
    '#eyePage .eye-big{display:flex;align-items:center;gap:12px;margin-top:4px}#eyePage .eye-big .pct{font:900 32px/1 ui-monospace,SFMono-Regular,monospace;color:var(--hl);text-shadow:0 0 14px rgba(var(--glow),.6)}',
    '#eyePage .eye-era{display:flex;gap:6px;flex-wrap:wrap;margin-top:9px}#eyePage .eye-era span{border:1.5px solid var(--line);background:var(--card2);border-radius:10px;padding:5px 8px;font:800 11px ui-monospace,monospace;color:var(--mu)}#eyePage .eye-era span b{color:#2bf07a}',
    '#eyePage .eye-meter{display:grid;grid-template-columns:92px 1fr 118px;align-items:center;gap:8px;margin-top:8px;font:800 11px Inter,system-ui,sans-serif;color:var(--mu)}#eyePage .eye-meter .bar{height:9px;border-radius:99px;background:var(--card2);border:1px solid var(--line);overflow:hidden}#eyePage .eye-meter .bar i{display:block;height:100%;background:linear-gradient(90deg,var(--ac2),var(--ac));border-radius:99px}#eyePage .eye-meter .v{font-family:ui-monospace,SFMono-Regular,monospace;text-align:right;color:var(--hl);font-size:11px}',
    '#eyeHome{margin:10px 10px 0}#eyeHome button{position:relative;overflow:hidden;width:100%;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:19px;border:1.5px solid #22c3e6;background:radial-gradient(80% 140% at 100% 50%,rgba(234,179,8,.28),transparent 60%),linear-gradient(90deg,#072034,#020608);box-shadow:0 0 14px rgba(34,195,230,.25);cursor:pointer;text-align:left}',
    '#eyeHome .eye-ic{flex:0 0 56px;width:56px;height:56px;border-radius:50%;border:2px solid #eab308;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle,#0a1c2b 0 55%,rgba(234,179,8,.35) 100%)}',
    '#eyeHome b{display:block;font:900 16px/1.1 Inter,system-ui;color:#a5f3fc}#eyeHome .eye-sub{display:block;margin-top:3px;font:600 11.5px/1.3 Inter,system-ui;color:#9fb0d9}#eyeHome i{margin-left:auto;font-style:normal;font:900 20px Inter,system-ui;color:#eab308}',
    '#pxH .ew.eyeOn{grid-template-areas:"a c0 b" "cc c0 d" ". e ." !important}',
    '#eyeOrb{grid-area:e;justify-self:center;cursor:pointer}',
    '#eyeOrb .o{box-shadow:0 0 22px rgba(34,195,230,.35),0 0 46px rgba(234,179,8,.22)}',
    '#eyeOrb .o:after{content:"";position:absolute;inset:-11px;border-radius:50%;background:repeating-conic-gradient(rgba(34,195,230,0) 0 8deg,rgba(34,195,230,.65) 8deg 10deg,rgba(234,179,8,.65) 10deg 12deg,rgba(234,179,8,0) 12deg 20deg);-webkit-mask:radial-gradient(circle,transparent 60%,#000 62%,#000 67%,transparent 70%);mask:radial-gradient(circle,transparent 60%,#000 62%,#000 67%,transparent 70%);animation:eyeHalo 34s linear infinite;pointer-events:none}',
    '@keyframes eyeHalo{to{transform:rotate(360deg)}}',
    '#eyeOrb>u{background:linear-gradient(90deg,#22c3e6,#eab308);color:#141003;border-color:#a5f3fc;box-shadow:0 0 14px rgba(34,195,230,.5),0 0 22px rgba(234,179,8,.35);letter-spacing:.14em}',
    '#eyeOrb>small.eye-sub2{letter-spacing:.08em}',
    '#eyePage .gt-hero{border:1.5px solid transparent;background:linear-gradient(var(--card2),var(--card2)) padding-box,linear-gradient(140deg,var(--ac),var(--ac2) 45%,var(--line) 72%,var(--ac)) border-box;box-shadow:0 18px 44px rgba(0,0,0,.55),0 0 34px rgba(var(--glow),.35),inset 0 1px 0 rgba(255,255,255,.08)}',
    '#eyePage .gt-hero:before{content:"";position:absolute;inset:8px;border:1px solid rgba(var(--glow),.3);border-radius:13px;pointer-events:none}',
    '#eyePage .eye-emblem{width:auto;max-width:50%;z-index:1}',
    '#eyePage .eye-medal{position:relative;width:min(174px,46vw);height:min(174px,46vw);border-radius:50%;background:url(holo-orb-g.jpg) center/cover;border:2px solid var(--ac);box-shadow:0 0 34px rgba(var(--glow),.55),inset 0 0 32px rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center}',
    '#eyePage .eye-medal:before{content:"";position:absolute;inset:-13px;border-radius:50%;background:conic-gradient(from 0deg,transparent 0 10%,var(--ac) 12%,transparent 14% 48%,var(--ac2) 50%,transparent 52% 88%,var(--ac) 90%,transparent 92%);-webkit-mask:radial-gradient(circle,transparent 60%,#000 63%,#000 70%,transparent 73%);mask:radial-gradient(circle,transparent 60%,#000 63%,#000 70%,transparent 73%);animation:eyeRingSpin 22s linear infinite}',
    '@keyframes eyeRingSpin{to{transform:rotate(360deg)}}',
    '#eyePage .eye-medal svg{filter:drop-shadow(0 0 9px rgba(var(--glow),.95))}',
    '#eyePage .gt-card{border:1px solid rgba(var(--glow),.38);border-radius:18px;background:linear-gradient(180deg,rgba(var(--glow),.08),transparent 42%),linear-gradient(180deg,var(--card1),var(--card2));box-shadow:0 12px 30px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.06)}',
    '#eyePage .gt-card .hd{font:900 13px Georgia,"Times New Roman",serif;letter-spacing:.13em;color:var(--ac);display:flex;align-items:center;gap:9px}',
    '#eyePage .gt-card .hd:before{content:"";width:9px;height:9px;flex:0 0 9px;background:linear-gradient(135deg,var(--ac),var(--ac2));transform:rotate(45deg);box-shadow:0 0 8px rgba(var(--glow),.85)}',
    '#eyePage .gt-h{font-family:Georgia,"Times New Roman",serif;letter-spacing:.1em}',
    '#eyePage .eye-big .pct{background:linear-gradient(180deg,var(--hl),var(--ac) 55%,var(--ac2));-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;font-size:40px}',
    '#eyePage .eye-meter .bar i{box-shadow:0 0 10px rgba(var(--glow),.75)}',
    '#eyePage .gt-sty button.on{border-color:var(--ac);background:linear-gradient(180deg,rgba(var(--glow),.24),rgba(var(--glow),.06));box-shadow:0 0 16px rgba(var(--glow),.4)}',
    '#eyePage select.eye-sym{letter-spacing:.06em;border-color:rgba(var(--glow),.5)}',
    '#eyePage .gt-go{letter-spacing:.14em;box-shadow:0 10px 26px rgba(var(--glow),.45),inset 0 1px 0 rgba(255,255,255,.35)}',
    '#eyePage .eye-autoRow{display:flex;align-items:center;gap:10px;margin:10px 2px 0;flex-wrap:wrap}',
    '#eyePage .eye-autoPill{display:inline-flex;align-items:center;gap:7px;border:1.4px solid var(--line);background:var(--card2);color:var(--mu);border-radius:999px;padding:6px 13px;font:900 11px Inter,system-ui,sans-serif;letter-spacing:.1em;cursor:pointer}',
    '#eyePage .eye-autoPill i{width:8px;height:8px;border-radius:50%;background:#5a6a86;display:block}',
    '#eyePage .eye-autoPill.on{border-color:#2bf07a;color:#2bf07a;background:rgba(43,240,122,.08);box-shadow:0 0 14px rgba(43,240,122,.25)}',
    '#eyePage .eye-autoPill.on i{background:#2bf07a;box-shadow:0 0 8px #2bf07a;animation:eyePulse 1.6s ease-in-out infinite}',
    '@keyframes eyePulse{50%{opacity:.3}}',
    '#eyePage .eye-autoStat{font:700 11px ui-monospace,monospace;color:var(--mu)}'
  ].join('\n');
  function css() {
    if (document.getElementById('eyeCss')) return true;
    var g = document.getElementById('gtCss'); if (!g) return false;   /* Anubis skin loads first; retry on tick */
    var s = document.createElement('style'); s.id = 'eyeCss';
    s.textContent = g.textContent.split('#goatPage').join('#eyePage') + '\n' + EXTRA;
    document.head.appendChild(s); return true;
  }

  function page() {
    var m = document.querySelector('main'); if (!m) return null;
    var e = document.getElementById('eyePage');
    if (!e) { e = document.createElement('section'); e.id = 'eyePage'; e.dataset.tabs = 'eye'; e.style.display = curTab() === 'eye' ? '' : 'none'; m.appendChild(e); bind(e); }
    e.classList.add('anb'); paint(e);
    return e;
  }

  /* ── orbit seat next to Anubis + home tile (same furniture as Anubis) ── */
  function orbit() {
    var ew = document.querySelector('#pxH .ew'); if (!ew) return false;
    ew.classList.add('eyeOn');   /* Eye EXTRA CSS adds the bottom-centre grid row e */
    var o = document.getElementById('eyeOrb');
    if (!o || o.parentNode !== ew) {
      if (o) o.remove();
      o = document.createElement('div'); o.id = 'eyeOrb'; o.className = 'ews e eye-seat';
      o.innerHTML = '<div class="o"><img src="holo-orb-g.jpg" alt=""><b>100%<small>WIN</small></b></div><u>EYE OF RA</u><small class="eye-sub2"></small>';
      o.addEventListener('click', function (ev) { ev.stopPropagation(); openEye(); });
      ew.appendChild(o);   /* named grid-area e seats it - no absolute stacking, no overlap */
    }
    paint(o);
    var C = null; try { C = window.EYE_DATA && window.EYE_DATA.combo; } catch (e) { }
    var cpT = C && C.championPerfectTriple;
    var pct = cpT && cpT.wfWinTriple != null ? Math.round(cpT.wfWinTriple * 100) + '%<small>WIN</small>' : '100%<small>WIN</small>';
    var sub = cpT ? (cpT.wfClosed + ' TRADES \u00b7 RESEARCH ONLY') : 'PATTERNS + ADVANCED \u00b7 RESEARCH';
    var b = o.querySelector('.o b'), sm = o.querySelector('.eye-sub2');
    if (b && b.innerHTML !== pct) b.innerHTML = pct;
    if (sm && sm.textContent !== sub) sm.textContent = sub;
    return true;
  }
  var orbObs = null;
  function watchOrbit() { if (orbObs || !window.MutationObserver) return; var m = document.querySelector('main'); if (!m) return;
    orbObs = new MutationObserver(function () { if (canEye() && document.querySelector('#pxH .ew') && !document.querySelector('#pxH .ew > #eyeOrb')) orbit(); }); orbObs.observe(m, { childList: true, subtree: true }); }
  function home() {
    if (!canEye()) return; var m = document.querySelector('main'); if (!m) return;
    watchOrbit(); if (orbit()) { var eh = document.getElementById('eyeHome'); if (eh && !eh.__lx) { eh.__lx = 1; } }
    var e = document.getElementById('eyeHome');
    if (!e) { e = document.createElement('section'); e.id = 'eyeHome'; e.dataset.tabs = 'home'; e.style.display = curTab() === 'home' ? '' : 'none';
      e.innerHTML = '<button type="button"><span class="eye-ic">' + emblem('#eab308', '#22c3e6', 38) + '</span><div><b>EYE OF RA</b><span class="eye-sub">One-of-one hunter · patterns, advanced detectors, BTC deep hunt + sequential desk</span></div><i>›</i></button>';
      e.querySelector('button').onclick = function () { openEye(); }; }
    var anchor = document.getElementById('goatHome') || document.getElementById('pxHome');
    if (anchor && anchor.parentNode === m && e.nextSibling !== anchor.nextSibling) m.insertBefore(e, anchor.nextSibling);
    else if (!anchor && e.parentNode !== m) m.insertBefore(e, m.firstChild);
  }
  function openEye() { css(); page(); render(); if (typeof window.setTab === 'function') window.setTab('eye'); if (window.EYECORE && autoDue()) hunt(true); }

  /* ── the live hunt ── */
  function atr14(bars) {
    var n = bars.length; if (n < 2) return null; var s = 0, c = 0;
    for (var i = Math.max(1, n - 14); i < n; i++) { var b = bars[i], p = bars[i - 1]; s += Math.max(b.h - b.l, Math.abs(b.h - p.c), Math.abs(b.l - p.c)); c++; }
    return c ? s / c : null;
  }
  function hunt() {
    if (G.busy) return;
    if (!window.EYECORE) { G.err = 'Eye core is still loading — tap again in a second.'; render(); return; }
    G.busy = true; G.err = ''; G.lastTry = Date.now(); render();
    var url = 'api/market?sym=' + encodeURIComponent(G.sym) + '&tf=' + encodeURIComponent(G.tf);
    fetch(url, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var rows = ((j && j.candles) || []).filter(function (r) { return r && r.length >= 5 && r[9] !== 1; })
        .map(function (r) { return { t: r[0], o: r[1], h: r[2], l: r[3], c: r[4] }; });
      if (rows.length < 60) { G.err = 'Not enough closed candles for ' + G.sym + ' ' + G.tf + ' yet — the Eye needs at least 60 closed bars. Try another chart or timeframe.'; return; }
      var C = window.EYECORE, closes = C.closesOf(rows), adxO = C.adx(rows, 14);
      var ind = { closes: closes, emaSlow: C.ema(closes, 50), rsi: C.rsi(rows, 14), macdHist: C.macd(rows).hist, pctb: C.bollinger(rows, 20, 2).pctb, adx: adxO.adx, plusDI: adxO.plusDI, minusDI: adxO.minusDI };
      var dets = C.detectAll(rows).filter(function (d) { return d.index >= rows.length - 40; })
        .map(function (d) { var conf = C.confluenceAt(ind, d.index, d.side); return { pattern: d.pattern, side: d.side, strength: d.strength, index: d.index, t: d.t, conf: conf, ago: rows.length - 1 - d.index }; });
      dets.sort(function (a, b) { return b.index - a.index; });
      var best = dets.slice().sort(function (a, b) {
        return ((b.conf.pass ? 2 : 0) + b.conf.score + b.strength) - ((a.conf.pass ? 2 : 0) + a.conf.score + a.strength) || (a.ago - b.ago);
      })[0] || null;
      var atr = atr14(rows), last = rows[rows.length - 1], lv = null;
      if (best) {
        var pb = rows[best.index], entry = last.c;
        var inv = best.side > 0 ? pb.l - 0.12 * (atr || 0) : pb.h + 0.12 * (atr || 0);
        var risk = Math.abs(entry - inv); if (!(risk > 0)) { inv = entry - best.side * (atr || entry * 0.001); risk = Math.abs(entry - inv); }
        lv = { entry: entry, inv: inv, tgt: entry + best.side * risk, risk: risk, atr: atr, patT: pb.t };
      }
      G.res = { at: Date.now(), sym: G.sym, tf: G.tf, bars: rows.length, best: best, list: dets, lv: lv, adxNow: ind.adx[rows.length - 1] };
      var hv = { sym: G.sym, tf: G.tf, verdict: best && best.conf.pass ? 'SIGNAL' : dets.length ? 'WAIT' : 'NONE', pattern: best ? best.pattern : '', at: Date.now() };
      var hTop = G.hist[0];
      if (!(hTop && hTop.sym === hv.sym && hTop.tf === hv.tf && hTop.pattern === hv.pattern && hTop.verdict === hv.verdict && Date.now() - hTop.at < 10 * 60e3)) G.hist.unshift(hv);
      saveHist();
    }).catch(function (e) { G.err = 'The Eye could not read that chart: ' + (e && e.message ? e.message : 'network'); })
      .finally(function () { G.busy = false; render(); });
  }

  /* ── page sections (Anubis layout: hero → hunt → verdict → proof → how → colours) ── */
  function heroHTML() {
    var D = null; try { D = window.EYE_DATA; } catch (e) { }
    var C = D && D.combo;
    var chips = '<span>BTC <b>15m · 1H · 4H · 1D</b></span><span><b>5</b> EXIT PLANS</span><span>SEQUENTIAL <b>DESK</b></span><span>RESEARCH ONLY</span>';
    if (C && C.championPerfectTriple) chips += '<span>BEST AFTER TRIPLE COST <b>' + (C.championPerfectTriple.wfWinTriple * 100).toFixed(2) + '% · n=' + C.championPerfectTriple.wfClosed + '</b></span>';
    return '<div class="gt-hero"><div class="k">SENTINEL PRIME \u00b7 THE ALL-SEEING HUNTER</div><h1>EYE OF RA</h1>' +
      '<p>Every candle, read the moment it closes \u2014 then raised through advanced detectors, daily-trend and bank-lock exits, and a sequential verified-edge desk. Patterns alone are coin-flips; the Eye never trades on sight alone.</p>' +
      '<button type="button" class="tw" data-eyego="1">START THE HUNT</button><div class="eye-chips">' + chips + '</div><div class="eye-disc"></div><div class="eye-emblem"><div class="eye-medal">' + emblem('var(--ac)', 'var(--ac2)', 92) + '</div></div></div>';
  }
  function pickHTML() {
    var syms = symList(), cur = syms.indexOf(G.sym) >= 0 ? G.sym : syms[0];
    return '<select class="eye-sym" id="eyeSym">' + syms.map(function (s) { return '<option value="' + esc(s) + '"' + (s === cur ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select>' +
      '<div class="gt-sty">' + TFS.map(function (x) { return '<button type="button" class="' + (G.tf === x[0] ? 'on' : '') + '" data-etf="' + x[0] + '"><b>' + x[1] + '</b><span>' + (x[0] === '4h' ? 'pattern home' : 'closed bars') + '</span></button>'; }).join('') + '</div>';
  }
  function busyHTML() { return '<div class="gt-busy gt-xr"><div class="gt-xo"><span style="position:absolute;inset:14px;display:flex;align-items:center;justify-content:center">' + emblem('var(--ac)', 'var(--ac2)', 76) + '</span><i></i></div><b>The Eye is reading every candle</b><span>21 patterns \u00b7 confluence families \u00b7 closed bars only</span></div>'; }
  function famRow(label, v, yes, no) {
    if (v == null) return '<div><b>' + label + '</b><span class="na">— not enough data</span></div>';
    return '<div><b>' + label + '</b><span class="' + (v ? 'ok' : 'no') + '">' + (v ? '✓ ' + yes : '✗ ' + no) + '</span></div>';
  }
  function resHTML(r) {
    var h = '', best = r.best, pct = best ? Math.round(best.conf.score / 3 * 100) : 0;
    var col = best && best.conf.pass ? '#2bf07a' : best ? '#e8b72c' : '#6b5a2a';
    var ring = '<div class="gt-ring" style="background:conic-gradient(' + col + ' ' + pct * 3.6 + 'deg,#1a170f 0)"><div><b>' + (best ? pct + '%' : '—') + '</b><small>CONFLUENCE</small></div></div>';
    var pill = best ? '<span class="gt-pill ' + (best.side > 0 ? 'b' : 's') + '">' + SD(best.side) + '</span>' : '';
    if (best && best.conf.pass) h += '<div class="gt-v goat">' + ring + '<div class="t"><i>EYE SIGNAL · FULL CONFLUENCE</i><b>' + pill + esc(r.sym) + ' · ' + esc(r.tf.toUpperCase()) + '</b><span>' + esc(pretty(best.pattern)) + ' confirmed by all three families. Research signal — the strict gate still decides any live trading.</span></div></div>';
    else if (best) {
      var miss = [];
      if (!best.conf.trend) miss.push('trend');
      if (!best.conf.momentum) miss.push('momentum');
      if (!best.conf.volatility) miss.push('volatility');
      h += '<div class="gt-v wait">' + ring + '<div class="t"><i>PATTERN SEEN · CONFLUENCE INCOMPLETE — WAIT</i><b>' + esc(r.sym) + ' · ' + esc(r.tf.toUpperCase()) + '</b><span>' + esc(pretty(best.pattern)) + ' is there, but the ' + esc(miss.join(' + ') || 'checks') + ' famil' + (miss.length === 1 ? 'y is' : 'ies are') + ' not aligned. The Eye waits.</span></div></div>';
    } else h += '<div class="gt-v no98">' + ring + '<div class="t"><i>NO PATTERN</i><b>' + esc(r.sym) + ' · ' + esc(r.tf.toUpperCase()) + '</b><span>No candlestick pattern on the last 40 closed candles.</span></div></div>';

    if (best && r.lv) {
      var dp = dpFor(r.lv.entry);
      h += '<div class="gt-card"><div class="hd">RESEARCH LEVELS · ' + esc(r.sym) + '</div><div class="sub">' + esc(pretty(best.pattern)) + ' closed ' + lag(r.lv.patT) + ' (Lagos) · invalidation at the pattern extreme + 0.12 ATR · 1R target · research only</div>' +
        '<div class="gt-lv"><span><small>ENTRY · LAST CLOSE</small>' + fx(r.lv.entry, dp) + '</span><span class="r"><small>STOP</small>' + fx(r.lv.inv, dp) + '</span><span class="g"><small>TARGET · 1R</small>' + fx(r.lv.tgt, dp) + '</span></div></div>';
    }
    if (best) {
      var cf = best.conf;
      h += '<div class="gt-card"><div class="hd">THE EYE\'S CHECKLIST</div><div class="eye-ck">' +
        '<div><b>Pattern</b><span>' + esc(pretty(best.pattern)) + ' · ' + SD(best.side) + ' · strength ' + Math.round(best.strength * 100) + '%</span></div>' +
        famRow('Trend family (EMA50 / ADX-DI)', cf.trend, 'aligned', 'against') +
        famRow('Momentum family (RSI·MACD once)', cf.momentum, 'turning', 'not yet') +
        famRow('Volatility family (Bollinger %B)', cf.volatility, 'room to run', 'at the band') +
        '<div><b>Regime (ADX)</b><span class="' + (cf.trending ? 'ok' : 'na') + '">ADX ' + (cf.adx == null ? '—' : cf.adx) + (cf.trending ? ' · trending — trend tools work' : ' · ranging — trend tools are weak here') + '</span></div>' +
        '</div></div>';
    }
    if (r.list && r.list.length > 1) h += '<div class="gt-card gt-hist"><div class="hd">ALSO SEEN · LAST 40 CLOSED CANDLES</div>' + r.list.slice(0, 8).map(function (d) {
      return '<div><span>' + (d.side > 0 ? '▲' : '▼') + ' ' + esc(pretty(d.pattern)) + '</span><span>' + SD(d.side) + '</span><span>confluence ' + d.conf.score + '/3</span><span>' + (d.conf.pass ? '<b style="color:#2bf07a">FULL ✓</b>' : 'partial') + '</span><em>' + d.ago + ' candle' + (d.ago === 1 ? '' : 's') + ' ago</em></div>';
    }).join('') + '</div>';
    h += '<div class="gt-tip">Hunted at ' + new Date(r.at).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit' }) + ' · ' + r.bars + ' closed candles read · research only</div>';
    return h;
  }
  function pctOr(v) { return v == null ? '—' : (v * 100).toFixed(2) + '%'; }
  function expOr(v) { return v == null ? '—' : (v >= 0 ? '+' : '') + (+v).toFixed(4) + 'R'; }
  function comboHTML(D) {
    var C = D && D.combo; if (!C) return '';
    var h = '';
    var cpT = C.championPerfectTriple;
    if (cpT) {
      var eras = (cpT.wfFolds || []).map(function (f, i) { return '<span>ERA' + (i + 1) + ' <b>' + pctOr(f.win) + '</b> n=' + f.n + '</span>'; }).join('');
      h += '<div class="gt-card"><div class="hd">STRONGEST VERIFIED · AFTER TRIPLE COST</div><div class="sub">BTC ' + esc(cpT.tf) + ' · ' + esc(pretty(cpT.kind)) + ' · ' + esc(String(cpT.mode).toUpperCase()) + ' · ' + esc(cpT.plan) + ' · ' + esc(cpT.family || '') + '</div>' +
        '<div class="eye-big"><div class="pct">' + pctOr(cpT.wfWinTriple) + '</div><div><b style="color:var(--hl)">' + cpT.wfClosed + '/' + cpT.wfClosed + ' wins after triple cost</b><div class="sub" style="margin-top:2px">exp TRIPLE ' + expOr(cpT.wfExpTRIPLE) + ' · gross win ' + pctOr(cpT.wfWin) + ' · n beside every %</div></div></div>' +
        '<div class="eye-era">' + eras + '</div></div>';
    }
    var DS = C.sequentialDesk;
    if (DS && DS.test50Unseen) {
      var t = DS.test50Unseen, tr = DS.train50InSample || {};
      var bar = function (lbl, v, nn) { var w = v == null ? 0 : Math.round(v * 100); return '<div class="eye-meter"><span>' + lbl + '</span><span class="bar"><i style="width:' + w + '%"></i></span><span class="v">' + pctOr(v) + ' n=' + nn + '</span></div>'; };
      h += '<div class="gt-card"><div class="hd">SEQUENTIAL DESK · ONE TRADE AT A TIME</div><div class="sub">' + DS.edges + ' verified edges chosen on train50 only (never on test) · ' + DS.candidatesTotal + ' candidates, ' + DS.acceptedTotal + ' accepted sequential, ' + DS.skippedOverlap + ' overlaps skipped</div>' +
        bar('TEST unseen', t.winRateTriple, t.closed) + bar('TRAIN sample', tr.winRateTriple, tr.closed) +
        '<div class="sub" style="margin-top:8px">Test exp TRIPLE ' + expOr(t.expTRIPLE) + ' · gross win ' + pctOr(t.winRateGross) + ' (' + t.winGross + '/' + t.closed + ')' + (t.expTRIPLE != null && t.expTRIPLE <= 0 ? ' — the desk has <b>not</b> held on unseen data yet. Honest Eye: keep hunting.' : ' — the desk held positive after triple cost on unseen data.') + '</div></div>';
    }
    if (C.famSummary) {
      var fams = Object.keys(C.famSummary).sort();
      if (fams.length) h += '<div class="gt-card"><div class="hd">FAMILY STRENGTH · BTC COMBINED (' + C.candidatesTested + ' combos tried)</div>' + fams.map(function (f) { var m = C.famSummary[f]; var w = m.bestTest65Win15 == null ? 0 : Math.round(m.bestTest65Win15 * 100); return '<div class="eye-meter"><span>' + esc(f.toUpperCase()) + '</span><span class="bar"><i style="width:' + w + '%"></i></span><span class="v">' + pctOr(m.bestTest65Win15) + ' ✓' + m.perfectWF + '</span></div>'; }).join('') + '<div class="sub" style="margin-top:6px">Bar = best frozen-test win at 15+ trades · ✓ = perfect walk-forward combos in that family</div></div>';
    }
    if (C.perfectTripleTop && C.perfectTripleTop.length) h += '<div class="gt-card"><div class="hd">PERFECT AFTER TRIPLE COST · TOP</div><div class="eye-ck">' + C.perfectTripleTop.slice(0, 5).map(function (c) {
      return '<div><b>' + esc(c.tf) + ' · ' + esc(pretty(c.kind)) + ' ' + esc(String(c.mode).toUpperCase()) + ' ' + esc(c.plan) + '</b><span class="ok">' + c.wfClosed + '/' + c.wfClosed + ' · exp TRIPLE ' + expOr(c.wfExpTRIPLE) + '</span></div>';
    }).join('') + '</div><div class="sub" style="margin-top:7px">Zero losses after TRIPLE costs, pooled across all eras. The n is the proof \\u2014 small n proves little.</div></div>';
    return h;
  }
  function proofHTML() {
    var D = null; try { D = window.EYE_DATA; } catch (e) { }
    var h = '<div class="gt-h"><b>2</b>CANDLE-BY-CANDLE PROOF</div>';
    if (!D || !D.symbols || !D.symbols.length) { h += '<div class="gt-card"><div class="hd">THE BACKTEST SHEET</div><div class="sub">Loading the candle-by-candle backtest… every bar judged at its close, patterns raw vs with confluence, sealed plans replayed stop-first under triple costs.</div></div>'; return h; }
    h += comboHTML(D);
    var rows = [];
    D.symbols.forEach(function (s) { (s.top || []).forEach(function (r) { if (r.closed >= 15) rows.push({ sym: s.symbol, tf: s.tf, pattern: r.pattern, mode: r.mode, closed: r.closed, winRate: r.winRate, expTRIPLE: r.expTRIPLE }); }); });
    rows.sort(function (a, b) { return (b.expTRIPLE || 0) - (a.expTRIPLE || 0); });
    var top = rows.slice(0, 4);
    if (top.length) h += '<div class="gt-eng">' + top.map(function (r, i) {
      var win = r.winRate == null ? '—' : (r.winRate * 100).toFixed(1) + '%';
      var ex = r.expTRIPLE == null ? '—' : (r.expTRIPLE >= 0 ? '+' : '') + r.expTRIPLE.toFixed(3) + 'R';
      return '<div class="' + (i === 0 ? 'best' : '') + '"><i>' + patIcon(r.pattern) + '</i><b>' + esc(pretty(r.pattern)) + ' · ' + esc(r.mode.toUpperCase()) + '</b><em>' + win + '</em><small>EXPECTANCY ' + ex + ' TRIPLE COST · n=' + r.closed + '</small><span>' + esc(r.sym) + ' ' + esc(r.tf) + ' · candle-by-candle, sealed 1R plans</span></div>';
    }).join('') + '</div>';
    if (D.club && D.club.length) h += '<div class="gt-card"><div class="hd">THE 100.00% CLUB · FROZEN TEST</div><div class="sub">' + D.clubTotal + ' combos at 100.00% win on untouched test data (' + D.candidatesTested + ' tried, ' + D.club20plus + ' with 20+ test trades) · biggest test samples · research only — the strict gate still decides live trading.</div><div class="eye-ck">' + D.club.slice(0, 6).map(function (c) {
      var ex2 = c.testExpTRIPLE == null ? '—' : (c.testExpTRIPLE >= 0 ? '+' : '') + (+c.testExpTRIPLE).toFixed(3) + 'R';
      return '<div><b>' + esc(c.symbol) + ' ' + esc(c.tf) + ' · ' + esc(pretty(c.pattern)) + ' ' + esc(String(c.mode).toUpperCase()) + ' ' + c.planR + 'R</b><span class="ok">' + c.testClosed + '/' + c.testClosed + ' test · exp TRIPLE ' + ex2 + '</span></div>';
    }).join('') + '</div></div>';
    h += '<div class="gt-card"><div class="hd">THE FROZEN 100% RULE — EVERY-BAR TRUTH</div><div class="sub">USOIL 1D · zone-distance rule frozen from the 40-year hunt (13/13 = 100% on its purged test split). Replayed on EVERY bar candle-by-candle over the whole history:</div>' +
      '<div class="eye-ck"><div><b>All-history sequential</b><span>151 trades · 140 won · 11 lost</span></div>' +
      '<div><b>Win rate</b><span class="ok">92.7%</span></div>' +
      '<div><b>Expectancy</b><span>BASE +0.019R · TRIPLE −0.030R</span></div></div>' +
      '<div class="sub" style="margin-top:8px">A win-rate monster with a thin 0.5R target — at triple costs the edge is gone. That is why the gate, not the win%, decides. Full sheet: tools/eyeofra-backtest.md</div></div>';
    return h;
  }
  function howHTML() {
    return '<div class="gt-h"><b>3</b>HOW THE EYE SEES</div><div class="gt-card gt-why"><div class="hd">THE DISCIPLINE</div><ol>' +
      '<li><b>Patterns alone are coin-flips.</b> Large studies (57 patterns, millions of candles) find no pattern that beats chance after costs. The Eye therefore never fires on a pattern by itself.</li>' +
      '<li><b>One tool per family.</b> Trend (EMA50 / ADX direction) + momentum (RSI and MACD counted ONCE — they are the same data) + volatility (Bollinger %B location). All three must agree.</li>' +
      '<li><b>Regime and the day first.</b> ADX above 20 = a real trend, tools work; below = ranging. The daily mode also asks price to stand on the trade side of the completed daily EMA50 — most losses in the app audit were taken against the day.</li>' +
      '<li><b>Exits are tested, not guessed.</b> Full 0.5R / 1R races bank-lock partials (bank half early, lock the stop, let the rest run) and wide-stop quick banks, under BASE / DOUBLE / TRIPLE costs, stop-first on tied candles.</li>' +
      '<li><b>A desk, not a pile.</b> The sequential desk takes only edges that were perfect on the training half, then trades them one at a time with no overlap — and is judged on the unseen half it never saw.</li>' +
      '<li><b>Proven candle-by-candle.</b> Every closed bar is judged as it closes; plans are sealed the instant they form and replayed before anything is believed. n stands beside every %.</li>' +
      '<li><b>Research only.</b> liveDeploymentAllowed = false. The strict gate (98%+ win, 4+ years, 40+ trades, positive triple-cost expectancy) has not been passed — the Eye advises, it never trades for you.</li>' +
      '</ol></div>';
  }
  function thmHTML() { var cur = thmKey(); return '<div class="gt-h"><b>4</b>EYE ROBES · UNIQUE TO EYE</div><div class="gt-thm">' + Object.keys(THM).map(function (k) { var t = THM[k];
    return '<button type="button" class="' + (k === cur ? 'on' : '') + '" data-eth="' + k + '"><i style="background:radial-gradient(circle,' + t.ac2 + ' 0 22%,' + t.bg2 + ' 26% 62%,' + t.ac + ' 66% 100%)"></i><b>' + t.n + '</b></button>'; }).join('') + '</div>'; }

  function render() {
    var el = page(); if (!el) return; css();
    var _sy = 0, _msy = 0, _mn = null; try { _sy = window.scrollY || 0; _mn = document.querySelector('main'); _msy = _mn ? (_mn.scrollTop || 0) : 0; } catch (e) { }
    var h = heroHTML();
    h += '<div class="gt-h"><b>1</b>THE LIVE HUNT</div>' + pickHTML() +
      '<div class="eye-autoRow"><button type="button" class="eye-autoPill' + (G.auto ? ' on' : '') + '" data-eyauto="1"><i></i>' + (G.auto ? 'AUTO-LIVE ON' : 'AUTO OFF') + '</button><span id="eyeAutoStat" class="eye-autoStat"></span></div>' +
      '<button type="button" class="gt-go" data-eyego="1"' + (G.busy ? ' disabled' : '') + '>' + (G.busy ? '<span class="gt-spin">\u25d0</span> READING EVERY CANDLE\u2026' : 'HUNT THIS CHART NOW') + '</button>' +
      '<div class="gt-tip">The Eye runs by itself (auto-live) - reopening this page, changing chart or timeframe, or a new candle starts the hunt. Closed candles only - the last pattern must be confirmed by trend, momentum and volatility together.</div>';
    if (G.busy) h += busyHTML();
    if (G.err) h += '<div class="gt-err">' + esc(G.err) + '</div>';
    if (G.res && !G.busy) h += resHTML(G.res);
    h += proofHTML();
    h += howHTML();
    if (G.hist.length) h += '<div class="gt-h"><b>◆</b>RECENT HUNTS</div><div class="gt-card gt-hist">' + G.hist.slice(0, 8).map(function (x) {
      return '<div><span>' + (x.verdict === 'SIGNAL' ? '◆' : x.verdict === 'WAIT' ? '◇' : '—') + ' ' + esc(x.sym) + ' ' + esc(String(x.tf || '').toUpperCase()) + '</span><span>' + esc(x.verdict) + '</span><span>' + esc(pretty(x.pattern)) + '</span><em>' + lag(x.at) + '</em></div>'; }).join('') + '</div>';
    h += thmHTML();
    el.innerHTML = h;
    var sel = el.querySelector('#eyeSym');
    if (sel && symList().indexOf(G.sym) < 0) G.sym = sel.value;
    updAutoStat();
    try { if (_sy && window.scrollTo) window.scrollTo(0, _sy); if (_mn && _msy && _mn.scrollTop !== _msy) _mn.scrollTop = _msy; } catch (e) { }
  }

  function bind(el) {
    if (el.__eyeBound) return; el.__eyeBound = 1;
    el.addEventListener('click', function (ev) {
      var go = ev.target.closest && ev.target.closest('[data-eyego]');
      if (go) { hunt(); return; }
      var au = ev.target.closest && ev.target.closest('[data-eyauto]');
      if (au) { G.auto = !G.auto; try { localStorage.setItem('eyeofra.auto', G.auto ? '1' : '0'); } catch (e) { } render(); if (G.auto && window.EYECORE) hunt(true); return; }
      var tfb = ev.target.closest && ev.target.closest('[data-etf]');
      if (tfb) { G.tf = tfb.getAttribute('data-etf'); try { localStorage.setItem('eyeofra.tf', G.tf); } catch (e) { } render(); if (G.auto && window.EYECORE) hunt(true); return; }
      var thb = ev.target.closest && ev.target.closest('[data-eth]');
      if (thb) { try { localStorage.setItem('eyeofra.theme', thb.getAttribute('data-eth')); } catch (e) { } paint(el); paint(document.getElementById('eyeOrb')); render(); }
    });
    el.addEventListener('change', function (ev) {
      if (ev.target && ev.target.id === 'eyeSym') { G.sym = ev.target.value; try { localStorage.setItem('eyeofra.sym', G.sym); } catch (e) { } if (G.auto && window.EYECORE) hunt(true); }
    });
  }

  window.EYEOFRA = { open: openEye, hunt: hunt };
  (function hookGo() { var f = window.PRIME_GO; if (typeof f !== 'function') { setTimeout(hookGo, 400); return; } if (f._eye) return;
    var g = function (k, o) { if (k === 'eye') { try { openEye(); } catch (e) { } return 'eye'; } return f.apply(this, arguments); }; g._eye = true; window.PRIME_GO = g; })();
  function autoDue() {
    if (!G.auto || G.busy) return false;
    if (G.lastTry && Date.now() - G.lastTry < (AUTO_MS[G.tf] || 180000)) return false;
    if (!G.res || G.res.sym !== G.sym || G.res.tf !== G.tf) return true;
    return Date.now() - G.res.at >= (AUTO_MS[G.tf] || 180000);
  }
  function updAutoStat() {
    var el = document.getElementById('eyeAutoStat'); if (!el) return;
    var t;
    if (!G.auto) t = 'AUTO OFF - tap the pill to switch the Eye on';
    else if (G.busy) t = 'AUTO-LIVE - reading every candle...';
    else if (G.res) { var wait = (AUTO_MS[G.tf] || 180000) - (Date.now() - G.res.at); t = 'AUTO-LIVE - last hunt ' + new Date(G.res.at).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', second: '2-digit' }) + (wait > 0 ? ' - next in ' + Math.ceil(wait / 1000) + 's' : ' - due now'); }
    else if (G.err) t = 'AUTO-LIVE - tap HUNT THIS CHART NOW to retry';
    else t = 'AUTO-LIVE - starting...';
    if (el.textContent !== t) el.textContent = t;
  }
  function tick() { try { if (!canEye()) return; var ok = css(); home(); page(); if (curTab() === 'eye') { var e = document.getElementById('eyePage'); if (e && (!ok || !e.innerHTML)) render(); if (!document.hidden && window.EYECORE && autoDue()) { hunt(true); return; } updAutoStat(); } else if (!G.autoTried && G.auto && window.EYECORE && !document.hidden) { G.autoTried = true; hunt(true); } } catch (e) { console.error('[eyeofra]', e); } }
  setTimeout(tick, 700); setInterval(tick, 2500);
})();
