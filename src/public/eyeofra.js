/* v2.3.97 EYE SEAT SHIFTED RIGHT (owner Dec29 'Shift the eye — they are close'): grid row e is now ". . e" so Eye sits in the right column under Sniper X 90, clear of the Vane bubble. Below: v2.3.88 EYE SESSION GATE (owner Dec28 "do the best"): server locks/forming only 8:00–22:00 Lagos (London open → NY close; dead Asia hours excluded) — Anubis-style tested-hours protection sized for the Eye; earned locks still hold to invalidation/expiry, finds still track out. Below: v2.3.87 SYNTHETICS REMOVED FROM THE EYE (owner Dec28): eyefeed filters cls 'synthetic' (18 Deriv: Volatility/Boom/Crash/Jump/Step) out of the Eye universe — 74 -> 56 real markets; hero ring + hall copy counts are dynamic. Trading desk untouched. Below: v2.3.86 SAME INTERFACE AS ANUBIS (owner Dec28, checked the app first): page rebuilt in Anubis's order/anatomy — medallion hero + hud tiles, YOUR MARKET input, stacked verdict, evidence, scan-board proof, triple-gaze (scales slot), hall of words (always present + tiles), ONE watching board (👁 EYE FOUND · 📷 ALL MARKETS · ✓ FINISHED FINDS, Anubis row anatomy), forward tracker mounted in the win-history slot. Eye skin (CSS is Anubis's own, re-scoped), same skeleton. Below: v2.3.85 FULLY-AUTOMATIC DISPLAY (owner Dec28: "why do I have to tap before it comes up — it should be like Anubis, why is it still manual"): the WATCHING board now renders the server's own stable rows for ALL 74 markets (never tap-history), and the hero lock card auto-follows the best LOCKED/FORMING market. Taps only inspect; nothing populates by tap anymore. Below: v2.3.84 EYE AUTO-FOUND board (owner Dec28: learn how Anubis scans and automatically finds — the Eye needs that pattern): server tracker creates a tracked find the moment a market LOCKS, board shows LIVE/WON/STOPPED with entry·stop·target, no tapping. — below: v2.3.75 EYE OF RA — forward tracker LIVE in app (owner Dec27: remove from research, goes live; check app first always) + v2.3.71 base - tidy one-flow layout on the Anubis alive interface, better: halo hero + ticker + HUD, Eye-speaks hall, watching rows, candlestick evidence strip (owner Dec27: subscribers password loop fixed server-side; Eye runs automatically; interface rebuilt premium, no emoji) — unique in-app page (research only): Eye's own Wedjat sun-disc identity inside the app furniture (navy cards · cyan/amber · mono numbers), richer than Anubis — live hunt + combined BTC proof (perfect-after-triple, sequential desk, family meters).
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
    try { if (G.uni && G.uni.uni && G.uni.uni.length) return G.uni.uni.map(function (u) { return u.sym; }); } catch (e) { }
    try { if (typeof SNAP !== 'undefined' && SNAP && SNAP.markets) { var k = Object.keys(SNAP.markets); if (k.length) return k.sort(); } } catch (e) { }
    return FALLBACK;
  }

  var G = { sym: 'EURUSD', tf: '4h', busy: false, err: '', res: null, hist: [], auto: true, autoTried: false, lastTry: 0, uni: null, uniBusy: false, stable: null, stableAt: 0, stableBusy: false, fwd: null, fwdAt: 0, fwdBusy: false };
  var AUTO_MS = { '5m': 120000, '15m': 180000, '1h': 300000, '4h': 600000 };
  G.tkI = 0; G.tkAt = 0;
  try { var s0 = localStorage.getItem('eyeofra.sym'); if (s0) G.sym = s0; var t0 = localStorage.getItem('eyeofra.tf'); if (TFS.some(function (x) { return x[0] === t0; })) G.tf = t0; if (localStorage.getItem('eyeofra.auto') === '0') G.auto = false; } catch (e) { }
  try { var h0 = JSON.parse(localStorage.getItem('eyeofra.hist.v2') || '[]'); if (Array.isArray(h0)) G.hist = h0.slice(0, 8); } catch (e) { }
  function saveHist() { try { localStorage.setItem('eyeofra.hist.v2', JSON.stringify(G.hist.slice(0, 8))); } catch (e) { } }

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
    '#pxH .ew.eyeOn{grid-template-areas:"a c0 b" "cc c0 d" ". . e" !important}',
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
    '#eyePage .eye-autoStat{font:700 11px ui-monospace,monospace;color:var(--mu)}',
    '#eyePage .al-seg{grid-template-columns:repeat(4,1fr)}',
    '#eyePage .al-seg .bl{width:calc((100% - 10px)/4)}',
    '#eyePage.alv .al-tt h1{font-size:min(56px,13vw);letter-spacing:min(10px,2.4vw)}',
    '#eyePage.alv .al-pt .eye-medal{position:relative;width:100%;height:100%;border:0}',
    '#eyePage .al-pt .eye-emblem{position:relative;right:auto;top:auto;transform:none;width:100%;max-width:none;height:100%}',
    '#eyePage .as-halo .eye-medal{position:relative;width:104px;height:104px}',
    '#eyePage .eye-chips.center{justify-content:center;max-width:100%;margin:12px auto 0}',
    '#eyePage .eye-candles{margin-top:10px;border:1px solid rgba(var(--glow),.3);border-radius:14px;background:rgba(0,0,0,.35);padding:8px 6px 4px}',
    '#eyePage .eye-candles .cap{display:flex;justify-content:space-between;gap:8px;font:800 9px Inter,system-ui,sans-serif;letter-spacing:.12em;color:var(--mu);padding:0 4px 4px}',
    '#eyePage .al-row{cursor:pointer}',
    '#eyePage .eye-famMeters{margin:2px 0 10px}',
    '#eyePage.alv .alk{margin:18px 2px 10px}',
    '#eyePage.alv .al-tt h1{background:linear-gradient(100deg,var(--ac2) 0%,var(--hl) 38%,var(--ac) 62%,var(--ac2) 100%);background-size:220% 100%}',
    '#eyePage .eye-stCard.lock{border-color:#2bf07a;box-shadow:0 0 18px rgba(43,240,122,.25)}',
    '#eyePage .eye-stCard.form{border-color:var(--ac)}',
    '#eyePage .eye2-pair{display:grid;grid-template-columns:auto 1fr auto auto;align-items:center;gap:8px;margin:10px 4px 0;padding:8px 10px;border:1px solid rgba(242,201,76,.65);border-radius:18px;background:linear-gradient(180deg,#171106,#050403);box-shadow:0 6px 22px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,215,120,.25)}',
    '#eyePage .eye2-sym{display:flex;align-items:center;gap:7px;min-width:0}',
    '#eyePage .eye2-coin{width:34px;height:34px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#7db4ff,#1c4fd0 60%,#0b2a75);color:#fff;font-weight:900;font-size:17px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 12px rgba(60,140,255,.55);flex:none}',
    '#eyePage .eye2-symsel{background:transparent;border:0;color:#fff;font:800 15px Inter,system-ui,sans-serif;max-width:112px;outline:none;cursor:pointer}',
    '#eyePage .eye2-symsel option{color:#111}',
    '#eyePage .eye2-brand{text-align:center}',
    '#eyePage .eye2-brand b{display:block;white-space:nowrap;font:900 12.5px/1.1 Georgia,serif;letter-spacing:1.2px;background:linear-gradient(180deg,#ffe9a8,#d9a521 55%,#8a6108);-webkit-background-clip:text;background-clip:text;color:transparent}',
    '#eyePage .eye2-brand small{white-space:nowrap;font-size:7px;letter-spacing:1.6px;color:#cbb26a;font-weight:800}',
    '#eyePage .eye2-crown{display:flex;justify-content:center;color:#f2c94c;margin-bottom:1px}',
    '#eyePage .eye2-price{text-align:right}',
    '#eyePage .eye2-price b{color:#2bf07a;font:800 16px Inter,system-ui,sans-serif}',
    '#eyePage .eye2-price small{display:block;color:#2bf07a;font-size:10px;font-weight:700}',
    '#eyePage .eye2-chartbtn{width:40px;height:40px;border-radius:12px;border:1px solid rgba(242,201,76,.7);background:linear-gradient(180deg,#2a1e05,#0d0902);color:#f2c94c;display:flex;align-items:center;justify-content:center;cursor:pointer;flex:none}',
    '#eyePage .eye2-hero{display:grid;grid-template-columns:.9fr 1.45fr .95fr;gap:6px;align-items:center;margin:14px 2px 4px}',
    '#eyePage .eye2-herotx h1{margin:0;font:900 28px/1.04 Georgia,serif;letter-spacing:1px;background:linear-gradient(180deg,#fff3c4,#e3ac2c 55%,#9a6b0d);-webkit-background-clip:text;background-clip:text;color:transparent}',
    '#eyePage .eye2-herotx p{margin:8px 0 0;color:#e8e2d2;font:800 9.5px/1.55 Inter,system-ui,sans-serif;letter-spacing:3px}',
    '#eyePage .eye2-globe{display:flex;justify-content:center}',
    '#eyePage .eye2-globe svg{width:100%;max-width:212px;height:auto;filter:drop-shadow(0 8px 18px rgba(0,0,0,.65))}',
    '#eyePage .eye2-livehunt{text-align:left;border:1px solid rgba(242,201,76,.65);background:linear-gradient(180deg,#191106,#070503);border-radius:16px;padding:10px 26px 10px 12px;color:#fff;cursor:pointer;position:relative;box-shadow:inset 0 1px 0 rgba(255,215,120,.22),0 6px 18px rgba(0,0,0,.5)}',
    '#eyePage .eye2-livehunt>span{display:block}',
    '#eyePage .eye2-lh-hd{color:#f2c94c;font:900 10.5px Inter,system-ui,sans-serif;letter-spacing:1.2px;display:flex!important;gap:6px;align-items:center;white-space:nowrap}',
    '#eyePage .eye2-lh-sym{font:900 19px Inter,system-ui,sans-serif;margin-top:4px}',
    '#eyePage .eye2-lh-sig{color:#2bf07a;font:800 12px Inter,system-ui,sans-serif;display:flex!important;align-items:center;gap:6px;margin-top:2px}',
    '#eyePage .eye2-lh-sig i{width:8px;height:8px;border-radius:50%;background:#2bf07a;box-shadow:0 0 8px #2bf07a;flex:none}',
    '#eyePage .eye2-lh-sig.wait{color:#f2c94c}',
    '#eyePage .eye2-lh-sig.wait i{background:#f2c94c;box-shadow:0 0 8px #f2c94c}',
    '#eyePage .eye2-lh-ago{color:#cfc6ae;font-size:11px;font-weight:700;margin-top:2px}',
    '#eyePage .eye2-lh-ch{position:absolute!important;right:10px;top:50%;transform:translateY(-50%);color:#f2c94c;font-size:24px;font-weight:900}',
    '#eyePage .eye2-tfrow{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 4px 0}',
    '#eyePage .eye2-tf{border:1px solid rgba(242,201,76,.38);background:linear-gradient(180deg,#130e04,#050403);border-radius:14px;padding:8px 4px 7px;color:#e8e2d2;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;font:800 12px Inter,system-ui,sans-serif}',
    '#eyePage .eye2-tf small{font-size:9px;color:#9c8f6d;font-weight:700}',
    '#eyePage .eye2-tf .eye2-tfic{color:#d9a521;display:flex}',
    '#eyePage .eye2-tf.on{border-color:#f2c94c;color:#fff;box-shadow:0 0 14px rgba(242,201,76,.5),inset 0 0 12px rgba(242,201,76,.16)}',
    '#eyePage .eye2-tf.tf4h{border-color:rgba(55,200,255,.8);color:#bfe6ff;box-shadow:0 0 10px rgba(55,200,255,.35)}',
    '#eyePage .eye2-tf.tf4h.on{border-color:#37c8ff;color:#fff;box-shadow:0 0 16px rgba(55,200,255,.6),inset 0 0 12px rgba(55,200,255,.22)}',
    '#eyePage .eye2-tf.on .eye2-tfic{color:#37c8ff}',
    '#eyePage .eye2-banner{width:calc(100% - 8px);margin:12px 4px 0;border:2px solid #d9a521;border-radius:999px;background:linear-gradient(180deg,#261a06,#080503);color:#f2c94c;font:900 18px Inter,system-ui,sans-serif;letter-spacing:2px;padding:13px 10px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px;box-shadow:0 0 18px rgba(217,165,33,.35),inset 0 1px 0 rgba(255,215,120,.35)}',
    '#eyePage .eye2-autorow{display:flex;align-items:center;gap:8px;margin:8px 6px 0}',
    '#eyePage .eye2-duo{display:block;margin:12px 4px 0}',   /* v2.3.86: stacked full-width verdict cards like Anubis (was side-by-side duo) */
    '#eyePage .eye2-duo>*{margin-top:10px}#eyePage .eye2-duo>*:first-child{margin-top:0}',
    '#eyePage .eye2-duo>*{min-width:0}',
    '#eyePage .eye2-card{min-width:0;border:1px solid rgba(242,201,76,.55);border-radius:18px;background:linear-gradient(180deg,#140f05,#050403);padding:12px;color:#eee6d2;box-shadow:0 8px 22px rgba(0,0,0,.5)}',
    '#eyePage .eye2-lockhd{display:flex;gap:9px;align-items:center;color:#d9a521}',
    '#eyePage .eye2-lockhd b{color:#f2c94c;font:900 16px Inter,system-ui,sans-serif;letter-spacing:1px;display:block}',
    '#eyePage .eye2-lockst{font:800 13px Inter,system-ui,sans-serif}',
    '#eyePage .eye2-lockst.ok{color:#2bf07a}',
    '#eyePage .eye2-lockst.warm{color:#f2c94c}',
    '#eyePage .eye2-lockst.bad{color:#ff5a6e}',
    '#eyePage .eye2-locktx{font-size:11.5px;line-height:1.5;color:#d8cfb8;margin:10px 0 0}',
    '#eyePage .eye2-locktx em{color:#f2c94c;font-style:normal;font-weight:800}',
    '#eyePage .eye2-buybtn{width:100%;margin-top:10px;border:1.5px solid #d9a521;border-radius:999px;background:linear-gradient(180deg,#2a1e05,#0c0802);color:#f2c94c;font:900 13px Inter,system-ui,sans-serif;letter-spacing:1px;padding:10px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px}',
    '#eyePage .eye2-watchhd{display:flex;align-items:center;gap:7px;color:#f2c94c;font:900 12px Inter,system-ui,sans-serif;letter-spacing:1.2px}',
    '#eyePage .eye2-watchtop{display:flex;gap:10px;align-items:center;margin-top:9px}',
    '#eyePage .eye2-watchtop>*:nth-child(2){min-width:0;flex:1}',
    '#eyePage .eye2-thumb{width:46px;height:46px;flex:none;border-radius:50%;border:1.5px solid #d9a521;background:radial-gradient(circle at 40% 35%,#241806,#050403);display:flex;align-items:center;justify-content:center;overflow:hidden}',
    '#eyePage .eye2-thumb svg{width:40px;height:40px}',
    '#eyePage .eye2-watchsym{font:900 16px Inter,system-ui,sans-serif;color:#fff;white-space:nowrap}',
    '#eyePage .eye2-watchsub{font-size:9px;color:#b7ab8d;font-weight:700;line-height:1.35}',
    '#eyePage .eye2-pill{margin-left:auto;flex:none;border:1.5px solid #2bf07a;color:#2bf07a;border-radius:999px;padding:4px 10px;font:800 11px Inter,system-ui,sans-serif}',
    '#eyePage .eye2-pill.warm{border-color:#f2c94c;color:#f2c94c}',
    '#eyePage .eye2-lev{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px}',
    '#eyePage .eye2-lev>span{border:1px solid rgba(242,201,76,.4);border-radius:10px;padding:6px 3px;text-align:center;background:rgba(0,0,0,.35);min-width:0}',
    '#eyePage .eye2-lev small{display:block;font-size:7.5px;letter-spacing:.6px;color:#9c8f6d;font-weight:800}',
    '#eyePage .eye2-lev b{font-size:11px;color:#fff}',
    '#eyePage .eye2-lev .r b{color:#ff8a94}',
    '#eyePage .eye2-lev .g b{color:#2bf07a}',
    '#eyePage .eye2-patbar{margin-top:9px;border:1.5px solid #2bf07a;border-radius:999px;padding:7px 10px;color:#eafff2;font:800 9px Inter,system-ui,sans-serif;display:flex;gap:7px;align-items:center;background:rgba(43,240,122,.08)}',
    '#eyePage .eye2-patbar>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#eyePage .eye2-patbar svg{color:#2bf07a;flex:none}',
    '#eyePage .eye2-livesig{margin-top:9px;border:1.5px solid #2bf07a;border-radius:14px;padding:9px 12px;color:#04160a;background:linear-gradient(180deg,#3dff8e,#17c964);font:900 12px Inter,system-ui,sans-serif;text-align:center;letter-spacing:.4px}',   /* v2.3.81 owner Dec28 LIVE: fresh full pass + strength + LOCKED agreeing = everything */
    '#eyePage .eye2-scanpills{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px;align-items:start}',
    '#eyePage .eye2-pillcell{align-self:start;height:auto}',
    '#eyePage .eye2-card .eye-ck>div{background:rgba(0,0,0,.4);border:1px solid rgba(242,201,76,.35);border-radius:10px;color:#e8e2d2}',
    '#eyePage .eye2-card .eye-ck b{color:#f2c94c}',
    '#eyePage .eye2-card .eye-ck span{color:#fff}',
    '#eyePage .eye2-pillcell{display:flex;align-items:center;gap:5px;border:1px solid rgba(242,201,76,.32);border-radius:999px;padding:6px 8px;background:rgba(0,0,0,.35);font-size:9.5px;font-weight:800;color:#e8e2d2;min-height:28px;line-height:1.25}',
    '#eyePage .eye2-pillcell svg{flex:none;color:#d9a521}',
    '#eyePage .eye2-pillcell.miss{color:#8d8268}',
    '#eyePage .eye2-pillcell.miss svg{color:#5c5340}',
    '#eyePage .eye2-scanstatus{margin-left:auto;display:flex;align-items:center;gap:5px;color:#2bf07a;font:800 11px Inter,system-ui,sans-serif}',
    '#eyePage .eye2-scanstatus.busy{color:#f2c94c}',
    '#eyePage .eye2-scanstatus svg{color:inherit}',
    '#eyePage .eye2-bannerWrap{margin:12px 4px 0;padding:2px;border-radius:999px;background:linear-gradient(180deg,#ffe9a8,#d9a521 55%,#8a6108);clip-path:polygon(22px 0,calc(100% - 22px) 0,100% 50%,calc(100% - 22px) 100%,22px 100%,0 50%);box-shadow:0 0 18px rgba(217,165,33,.35)}',
    '#eyePage .eye2-bannerWrap .eye2-banner{width:100%;margin:0;border:0;border-radius:0;clip-path:polygon(20px 0,calc(100% - 20px) 0,100% 50%,calc(100% - 20px) 100%,20px 100%,0 50%)}',
    '#eyePage .eye2-symtx{display:flex;flex-direction:column;line-height:1.15;min-width:0}',
    '#eyePage .eye2-symtx small{font-size:8.5px;color:#b7ab8d;font-weight:700;white-space:nowrap}',
    '#eyePage .eye2-lockmini{margin-top:9px;display:flex;flex-direction:column;gap:4px;font-size:10.5px;color:#d8cfb8}',
    '#eyePage .eye2-lockmini span{border:1px solid rgba(242,201,76,.25);border-radius:8px;padding:4px 7px;background:rgba(0,0,0,.3);line-height:1.35}',
    '#eyePage .eye2-lockmini b{color:#f2c94c;font-weight:800}',
    '#eyePage .eye2-strip{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;margin:14px 4px 0;border:1px solid rgba(242,201,76,.55);border-radius:16px;padding:9px 12px;background:linear-gradient(180deg,#140f05,#050403)}',
    '#eyePage .eye2-stripL,#eyePage .eye2-stripR{display:flex;align-items:center;gap:6px;color:#2bf07a}',
    '#eyePage .eye2-stripR{justify-content:flex-end;color:#f2c94c}',
    '#eyePage .eye2-strip small{display:block;font-size:8px;color:#9c8f6d;letter-spacing:1px;font-weight:700}',
    '#eyePage .eye2-strip b{font-size:13px}',
    '#eyePage .eye2-stripC{text-align:center;color:#d9a521;font:900 12px Georgia,serif;letter-spacing:2px;white-space:nowrap}',
    '#eyePage .eye2-stripC small{letter-spacing:2.5px;margin-top:2px}',
    '#eyePage{background:#000}',
    '#eyePage .eye2-pair{border:2px solid #d4af37;background:linear-gradient(180deg,#0d0d0d,#000);box-shadow:0 0 18px rgba(255,200,0,.25),0 8px 24px rgba(0,0,0,.7)}',
    '#eyePage .eye2-brand b{background:linear-gradient(180deg,#fff6bf,#ffc800 55%,#a67c00);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 0 5px rgba(255,200,0,.35))}',
    '#eyePage .eye2-herotx h1{background:linear-gradient(180deg,#fff8c9,#ffd21f 55%,#c99300);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 0 7px rgba(255,210,31,.45))}',
    '#eyePage .eye2-herotx p{color:#fff}',
    '#eyePage .eye2-livehunt{border:2px solid #d4af37;background:#000;box-shadow:0 0 16px rgba(255,200,0,.28),0 8px 20px rgba(0,0,0,.7)}',
    '#eyePage .eye2-lh-hd{color:#ffcf3f;text-shadow:0 0 8px rgba(255,207,63,.55)}',
    '#eyePage .eye2-lh-sig{color:#00e676}',
    '#eyePage .eye2-lh-sig i{background:#00e676;box-shadow:0 0 9px #00e676}',
    '#eyePage .eye2-tf{border:1.5px solid rgba(212,175,55,.65);background:#000;color:#f5edd5;box-shadow:inset 0 1px 0 rgba(255,220,120,.15)}',
    '#eyePage .eye2-tf .eye2-tfic{color:#ffcf3f}',
    '#eyePage .eye2-tf.on{border-color:#ffcf3f;color:#fff;box-shadow:0 0 18px rgba(255,207,63,.55),inset 0 0 14px rgba(255,207,63,.18)}',
    '#eyePage .eye2-tf.tf4h{border-color:#29b6ff;color:#bfe9ff;box-shadow:0 0 14px rgba(41,182,255,.5)}',
    '#eyePage .eye2-tf.tf4h .eye2-tfic{color:#29b6ff}',
    '#eyePage .eye2-tf.tf4h.on{border-color:#29b6ff;color:#fff;box-shadow:0 0 22px rgba(41,182,255,.75),inset 0 0 14px rgba(41,182,255,.28)}',
    '#eyePage .eye2-bannerWrap{background:linear-gradient(180deg,#ffe27a,#ffcf3f 45%,#a67c00);box-shadow:0 0 28px rgba(255,207,63,.5)}',
    '#eyePage .eye2-bannerWrap .eye2-banner{background:#000;color:#ffcf3f;text-shadow:0 0 10px rgba(255,207,63,.65);font-size:19px;letter-spacing:2.5px}',
    '#eyePage .eye2-card{border:2px solid #caa53d;background:linear-gradient(180deg,#0b0b0b,#000);box-shadow:0 0 16px rgba(255,200,0,.2),0 10px 26px rgba(0,0,0,.75)}',
    '#eyePage .eye2-lockhd{color:#ffcf3f}',
    '#eyePage .eye2-lockhd b{color:#ffcf3f;text-shadow:0 0 8px rgba(255,207,63,.5)}',
    '#eyePage .eye2-lockst.ok{color:#00e676}',
    '#eyePage .eye2-buybtn{border:2px solid #ffcf3f;background:#000;color:#ffcf3f;box-shadow:0 0 14px rgba(255,207,63,.35)}',
    '#eyePage .eye2-watchhd{color:#ffcf3f;text-shadow:0 0 8px rgba(255,207,63,.45)}',
    '#eyePage .eye2-watchframe{border:1px solid rgba(212,175,55,.45);border-radius:14px;padding:10px;background:rgba(255,255,255,.02);margin-top:10px}',
    '#eyePage .eye2-watchframe .eye2-watchtop{margin-top:0}',
    '#eyePage .eye2-thumb{border:2px solid #d4af37;box-shadow:0 0 12px rgba(41,182,255,.35)}',
    '#eyePage .eye2-thumb svg{width:66px;height:66px}',
    '#eyePage .eye2-pillcell{border-color:rgba(212,175,55,.55);background:#050505;color:#fff}',
    '#eyePage .eye2-pillcell svg{color:#ffcf3f}',
    '#eyePage .eye2-patbar{border:2px solid #00e676;background:rgba(0,230,118,.10);box-shadow:0 0 12px rgba(0,230,118,.25)}',
    '#eyePage .eye2-patbar svg{color:#00e676}',
    '#eyePage .eye2-lev>span{border-color:rgba(212,175,55,.5);background:#000}',
    '#eyePage .eye2-lev .g b{color:#00e676}',
    '#eyePage .eye2-lev .r b{color:#ff5252}',
    '#eyePage .eye2-scanstatus{color:#00e676}',
    '#eyePage .eye2-strip{border:2px solid #caa53d;background:#000;box-shadow:0 0 14px rgba(255,200,0,.18)}',
    '#eyePage .eye2-stripC{color:#ffcf3f;text-shadow:0 0 8px rgba(255,207,63,.5)}',
    '#eyePage .eye2-stripL{color:#00e676}',
    '#eyePage .eye2-stripR{color:#ffcf3f}',
    '#eyePage .eye2-lockmini span{border-color:rgba(212,175,55,.4);background:#050505}',
    '#eyePage .eye2-lockmini b{color:#ffcf3f}',
    '#eyePage .eye2-chartbtn{border:2px solid #d4af37;background:#000;color:#ffcf3f;box-shadow:0 0 10px rgba(255,207,63,.3)}',
    '#eyePage .eye2-price b{color:#00e676;text-shadow:0 0 8px rgba(0,230,118,.4)}',
    '#eyePage .eye2-hero{grid-template-columns:.95fr 1.5fr 1.05fr}',
    '#eyePage .eye2-globe{overflow:visible}',
    '#eyePage .eye2-globe svg{width:204px;max-width:none;height:auto}',
    '#eyePage .eye2-herotx h1{font-size:26px}',
    '#eyePage .eye2-lockmini{font-size:9.5px}',
    '#eyePage .eye2-watchsub{font-size:9px}',
    '#eyePage .eye2-hero{grid-template-columns:.95fr 1.42fr 1.12fr}',
    '#eyePage .eye2-globe svg{width:172px;max-width:none}',
    '#eyePage .eye2-herotx p{letter-spacing:1.8px;font-size:8.5px}',
    '#eyePage .eye2-watchsub{font-size:8.5px;letter-spacing:0}',
    '#eyePage .eye2-watchsym{font-size:15px}',
    '#eyePage .eye2-hero{grid-template-columns:.82fr 1.62fr 1.05fr;margin-top:6px}',
    '#eyePage .eye2-globe{margin:0 -16px}',
    '#eyePage .eye2-globeimg{width:238px;max-width:none;height:auto;display:block;-webkit-mask-image:radial-gradient(circle at 50% 44%,#000 57%,transparent 73%);mask-image:radial-gradient(circle at 50% 44%,#000 57%,transparent 73%)}',
    '#eyePage .eye2-herotx h1{font-size:24px}',
    '#eyePage .eye2-thumb img{width:74px;height:74px;object-fit:cover;object-position:50% 42%}',
    '#eyePage .eye2-hero{grid-template-columns:.9fr 1.5fr 1.08fr}',
    '#eyePage .eye2-globe{margin:0 -8px;position:relative;z-index:1}',
    '#eyePage .eye2-globeimg{width:208px}',
    '#eyePage .eye2-herotx,#eyePage .eye2-livehunt{position:relative;z-index:2}',
    '#eyePage .eye2-hero{grid-template-columns:.9fr 1.45fr 1.05fr;gap:4px;margin-right:4px}',
    '#eyePage .eye2-globeimg{width:196px}',
    '#eyePage .eye2-globe{margin:0 -4px}',
    '#eyePage .eye2-hero{grid-template-columns:.9fr 1.4fr 1.12fr}',
    '#eyePage .eye2-livehunt{padding:10px 20px 10px 10px}',
    '#eyePage .eye2-lh-hd{font-size:10px;letter-spacing:.6px}',
    '#eyePage .eye2-lh-sym{font-size:17px}',
    '#eyePage .eye2-globeimg{width:190px}',
    '#eyePage .eye2-hero>*{min-width:0}',
    '#eyePage .eye2-livehunt{overflow:hidden;min-width:0}',
    '#eyePage .eye2-lh-hd{white-space:normal;font-size:9.5px;line-height:1.25}',
    '#eyePage .eye2-lh-sym{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#eyePage .eye2-tfrow{margin-top:16px;gap:10px}',
    '#eyePage .eye2-tf{padding:13px 4px 11px;border-radius:16px;font-size:14px;gap:3px}',
    '#eyePage .eye2-tf small{font-size:10px}',
    '#eyePage .eye2-tfic svg{width:21px;height:21px}',
    '#eyePage .eye2-bannerWrap{margin-top:16px;padding:3px}',
    '#eyePage .eye2-bannerWrap .eye2-banner{font-size:20px;padding:15px 10px}',
    '#eyePage .eye2-duo{margin-top:16px;gap:10px}',
    '#eyePage .eye2-card{padding:14px}',
    '#eyePage .eye2-locktiny{margin-top:9px;font-size:9px;line-height:1.55;color:#9c8f6d;text-align:center}',
    '#eyePage .eye2-locktiny b{color:#d9c27a}',
    '#eyePage .eye2-pillcell{font-size:10.5px;padding:8px 10px}',
    '#eyePage .eye2-stripL{color:#fff}',
    '#eyePage .eye2-stripL b{color:#fff;font-size:15px}',
    '#eyePage .eye2-hero{grid-template-columns:.85fr 1.45fr 1.18fr}',
    '#eyePage .eye2-globeimg{width:192px}',
    '#eyePage .eye2-lh-sym{font-size:19px}',
    '#eyePage .eye2-bannerWrap .eye2-banner{font-size:18px;white-space:nowrap}',
    '#eyePage .eye2-patbar>span{white-space:normal;overflow:visible;text-overflow:clip}',
    '#eyePage .eye2-pair{border-radius:20px;border:2px solid #e6b800;background:linear-gradient(180deg,#151005,#000);box-shadow:0 0 20px rgba(255,200,0,.28),inset 0 1px 0 rgba(255,230,150,.35)}',
    '#eyePage .eye2-herotx{align-self:center}',
    '#eyePage .eye2-herotx h1{font-size:27px;font-style:italic}',
    '#eyePage .eye2-livehunt{align-self:end;margin-bottom:10px}',
    '#eyePage .eye2-globeimg{width:202px}',
    '#eyePage .eye2-tf{font-size:15px;padding:15px 4px 12px}',
    '#eyePage .eye2-thumb{width:54px;height:54px}',
    '#eyePage .eye2-thumb img{width:86px;height:86px}',
    '#eyePage .eye2-watchsub{margin-top:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:9.5px}',
    '#eyePage .eye2-pilltx{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}',
    '#eyePage .eye2-pillcell{min-width:0}',
    '#eyePage .eye2-lockhd svg{width:36px;height:40px}',
    '#eyePage .eye2-buybtn{font-size:14px;padding:12px 10px}',
    '#eyePage .eye2-lev b{font-size:12px}',
    '#eyePage .eye2-watchsym{font-size:16px}',
    '#eyePage .eye2-pair{background:linear-gradient(180deg,#1e1506,#000 55%);box-shadow:0 0 22px rgba(255,200,0,.3),inset 0 1px 0 rgba(255,240,180,.45),inset 0 -2px 6px rgba(0,0,0,.8)}',
    '#eyePage .eye2-card{background:linear-gradient(180deg,#171006,#000 45%);box-shadow:0 0 18px rgba(255,200,0,.22),0 14px 30px rgba(0,0,0,.8),inset 0 1px 0 rgba(255,240,180,.4),inset 0 -3px 10px rgba(0,0,0,.85)}',
    '#eyePage .eye2-tf{background:linear-gradient(180deg,rgba(255,220,120,.20),rgba(0,0,0,0) 48%),#050505;box-shadow:inset 0 1px 0 rgba(255,240,180,.35),inset 0 -3px 8px rgba(0,0,0,.8),0 6px 14px rgba(0,0,0,.6)}',
    '#eyePage .eye2-tf.on{background:linear-gradient(180deg,rgba(255,207,63,.28),rgba(0,0,0,0) 50%),#0a0802}',
    '#eyePage .eye2-tf.tf4h{background:linear-gradient(180deg,rgba(41,182,255,.25),rgba(0,0,0,0) 50%),#020608}',
    '#eyePage .eye2-buybtn{background:linear-gradient(180deg,rgba(255,220,120,.22),rgba(0,0,0,0) 50%),#000;box-shadow:0 0 16px rgba(255,207,63,.4),inset 0 1px 0 rgba(255,240,180,.4)}',
    '#eyePage .eye2-livehunt{background:linear-gradient(180deg,#171006,#000 50%);box-shadow:0 0 18px rgba(255,200,0,.28),inset 0 1px 0 rgba(255,240,180,.4),inset 0 -3px 10px rgba(0,0,0,.85)}',
    '#eyePage .eye2-pillcell{background:linear-gradient(180deg,rgba(255,220,120,.14),rgba(0,0,0,0) 55%),#050505;box-shadow:inset 0 1px 0 rgba(255,240,180,.3),0 4px 10px rgba(0,0,0,.6)}',
    '#eyePage .eye2-lev>span{background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(0,0,0,0) 60%),#000;box-shadow:inset 0 1px 0 rgba(255,255,255,.18)}',
    '#eyePage .eye2-bannerWrap .eye2-banner{background:linear-gradient(180deg,rgba(255,220,120,.20),rgba(0,0,0,0) 45%),#000}',
    '#eyePage .eye2-strip{background:linear-gradient(180deg,#171006,#000 55%);box-shadow:0 0 16px rgba(255,200,0,.2),inset 0 1px 0 rgba(255,240,180,.35)}',
    '#eyePage .eye2-herotx h1{font-size:23px;white-space:nowrap}',
    '#eyePage .eye2-watchsym{font-size:15px;white-space:normal}',
    '#eyePage .eye2-pilltx{white-space:normal;overflow:visible;text-overflow:clip}',
    '#eyePage .eye2-pillcell{font-size:10px}',
    '#eyePage .eye2-globe{margin:0}',
    '#eyePage .eye4-emblem{height:42px;width:auto;border-radius:10px;-webkit-mask-image:radial-gradient(ellipse at center,#000 58%,transparent 82%);mask-image:radial-gradient(ellipse at center,#000 58%,transparent 82%)}',
    '#eyePage .eye2-watchhd .eye4-emblem{height:36px}',
    '#eyePage .eye2-pair{background-image:url(/eye4-topbar.jpg);background-size:100% 100%;border-color:transparent;box-shadow:none}',
    '#eyePage .eye2-tf{background-image:url(/eye4-pillg.jpg);background-size:100% 100%;border-color:transparent}',
    '#eyePage .eye2-tf.tf4h{background-image:url(/eye4-pillb.jpg);background-size:100% 100%}',
    '#eyePage .eye2-bannerWrap{background-image:url(/eye4-banner.jpg);background-size:100% 100%;background-color:#000}',
    '#eyePage .eye2-bannerWrap .eye2-banner{background-color:transparent;background-image:none}',
    '#eyePage .eye2-livehunt{background-image:url(/eye4-livehunt.jpg);background-size:100% 100%;border-color:transparent}',
    '#eyePage .eye-autoPill.on{background-image:url(/eye4-autolive.jpg);background-size:100% 100%;border-color:transparent}',
    '#eyePage .eye2-strip{background-image:url(/eye4-primestrip.jpg);background-size:100% 100%;border-color:transparent}',
    '#eyePage .eye4-scanboard .eye2-pillcell{background-image:url(/eye4-pillbody.jpg);background-size:100% 100%;border-color:transparent;box-shadow:none;padding-left:26px}',
    '#eyePage .eye4-scanboard .eye2-pillcell svg{display:none}',
    '#eyePage .eye4-scanboard .eye2-pillcell.miss{background:#050505;border-color:rgba(255,207,63,.35);padding-left:8px}',
    '#eyePage .eye4-scanboard .eye2-pillcell.miss svg{display:inline-flex}',
    '#eyePage .eye2-tf{text-shadow:0 1px 4px #000,0 0 7px #000}',
    '#eyePage .eye2-bannerWrap .eye2-banner{font-size:17px;letter-spacing:1.6px}',
    '#eyePage .eye4-scanboard .eye2-pillcell svg{display:inline-flex}',
    '#eyePage{background-image:url(/eye4-bg.jpg)!important;background-size:100% 100%;background-position:center top;background-color:#caa53d!important}',
    'body.eye4gold main{background-image:url(/eye4-bg.jpg)!important;background-size:100% 100%;background-position:center top;background-color:#caa53d!important}',
    '#eyePage .eye2-herotx h1{background:none;color:#1c0e00;-webkit-text-fill-color:#1c0e00;filter:none;text-shadow:0 1px 0 rgba(255,242,190,.7)}',
    '#eyePage .eye2-herotx p{color:#332000}',
    '#eyePage .eye2-autorow{color:#2e1c00}',
    '#eyePage .eye2-autorow>span{color:#2e1c00}',
    '#eyePage .alk{color:#241600}',
    '#eyePage .eye2-globeimg{-webkit-mask-image:radial-gradient(ellipse 48% 46% at 50% 50%,#000 60%,transparent 74%);mask-image:radial-gradient(ellipse 48% 46% at 50% 50%,#000 60%,transparent 74%)}',
    '#eyePage .eye2-herotx h1{font-size:20px}',
    '#eyePage .eye2-herotx h1{background:linear-gradient(180deg,#fff6c9 0%,#f7c948 38%,#b57e00 62%,#ffe98a 82%,#8a5a00 100%);-webkit-background-clip:text;background-clip:text;color:#8a5a00;-webkit-text-fill-color:transparent;-webkit-text-stroke:.6px rgba(43,24,0,.5);filter:drop-shadow(0 1px 0 rgba(43,24,0,.85)) drop-shadow(0 2px 3px rgba(43,24,0,.4)) drop-shadow(0 0 10px rgba(255,214,64,.35))}',
    '#eyePage .eye2-herotx p{color:#96660a;font-weight:900;text-shadow:0 1px 0 rgba(255,244,190,.85),0 0 6px rgba(255,236,170,.45)}',
    '#eyePage .eye2-autorow>span{color:#7a5200;font-weight:800;text-shadow:0 1px 0 rgba(255,244,190,.75)}',
    '#eyePage .alk{color:#7a5200;text-shadow:0 1px 0 rgba(255,244,190,.8)}',
    '#eyePage .gt-h{color:#7a5200;text-shadow:0 1px 0 rgba(255,244,190,.8)}',
    '#eyePage .gt-tip{color:#7a5200;font-weight:700;text-shadow:0 1px 0 rgba(255,244,190,.75)}',
    '#eyePage .gt-card .hd{background:linear-gradient(180deg,#fff3c4,#f2c94c 55%,#c99300);-webkit-background-clip:text;background-clip:text;color:#f2c94c;-webkit-text-fill-color:transparent}',
    '#eyePage .eye2-watchsub{color:#e3aa2e}',
    '#eyePage .eye2-herotx h1{background:linear-gradient(180deg,#fff6c9 0%,#eab308 30%,#92600a 55%,#d4a017 75%,#6e4700 100%);-webkit-background-clip:text;background-clip:text;color:#92600a;-webkit-text-fill-color:transparent;-webkit-text-stroke:1px rgba(43,24,0,.75);filter:drop-shadow(0 1px 0 rgba(43,24,0,.9)) drop-shadow(0 2px 4px rgba(43,24,0,.5)) drop-shadow(0 0 10px rgba(255,214,64,.3))}',
    '#eyePage .eye2-herotx p{color:#6e4700!important}',
    '#eyePage .eye2-autorow>span{color:#6e4700!important}',
    '#eyePage .alk{color:#6e4700!important}',
    '#eyePage .gt-h{color:#6e4700!important}',
    '#eyePage .gt-tip{color:#6e4700!important}',
    '#eyePage .eye2-symsel{color:#ffcf3f;text-shadow:0 0 9px rgba(255,200,0,.5)}',
    '#eyePage .eye2-symtx small{color:#f0c75e}',
    '#eyePage .eye2-brand b{background:linear-gradient(180deg,#fff6c9,#ffd21f 45%,#b8860b 78%,#ffe98a);-webkit-background-clip:text;background-clip:text;color:#ffd21f;-webkit-text-fill-color:transparent;letter-spacing:1px;filter:drop-shadow(0 0 6px rgba(255,200,0,.45))}',
    '#eyePage .eye2-brand small{color:#f0c75e}',
    '#eyePage .eye2-lh-hd{color:#ffd968;text-shadow:0 0 10px rgba(255,200,0,.55)}',
    '#eyePage .eye2-lh-sym{background:linear-gradient(180deg,#fff6c9,#ffd21f 45%,#b8860b 78%,#ffe98a);-webkit-background-clip:text;background-clip:text;color:#ffd21f;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 7px rgba(255,200,0,.4))}',
    '#eyePage .eye2-lh-ago{color:#e8b64c}',
    '#eyePage .eye-autoPill{color:#e8b64c}',
    '#eyePage .eye-autoPill.on{color:#ffd968;text-shadow:0 0 9px rgba(255,200,0,.55)}',
    '#eyePage .eye2-herotx h1{background:none;color:#7a5200;-webkit-text-fill-color:#7a5200;-webkit-text-stroke:0;filter:none;text-shadow:none}',
    '#eyePage .eye2-herotx p{text-shadow:none}',
    '#eyePage .eye2-autorow>span{text-shadow:none}',
    '#eyePage .alk{text-shadow:none}',
    '#eyePage .gt-h{text-shadow:none}',
    '#eyePage .gt-tip{text-shadow:none}',
    '#eyePage .eye2-symsel{color:#f6d47c;text-shadow:none;font-weight:900;letter-spacing:.3px}',
    '#eyePage .eye2-symtx small{color:#c9a959;text-shadow:none}',
    '#eyePage .eye2-brand b{background:none;color:#f2c94c;-webkit-text-fill-color:#f2c94c;filter:none;letter-spacing:2px}',
    '#eyePage .eye2-brand small{color:#c9a959;letter-spacing:2.2px}',
    '#eyePage .eye2-lh-hd{color:#e8b64c;text-shadow:none;letter-spacing:1.8px}',
    '#eyePage .eye2-lh-sym{background:none;color:#f6d47c;-webkit-text-fill-color:#f6d47c;filter:none;text-shadow:none}',
    '#eyePage .eye2-lh-ago{color:#a98f57}',
    '#eyePage .eye-autoPill.on{color:#ffd968;text-shadow:none}',
    '#eyePage .gt-card .hd{background:none;color:#f2c94c;-webkit-text-fill-color:#f2c94c}',
    '#eyePage .eye2-hero{perspective:900px}',
    '#eyePage .eye2-globe{position:relative;transform-style:preserve-3d}',
    '#eyePage .eye2-globeimg{animation:eyeFloat3d 6s ease-in-out infinite;will-change:transform,filter;filter:drop-shadow(0 14px 18px rgba(0,0,0,.55))}',
    '@keyframes eyeFloat3d{0%,100%{transform:translateY(0) rotateX(5deg) rotateY(-7deg) scale(1);filter:drop-shadow(0 14px 18px rgba(0,0,0,.55))}50%{transform:translateY(-8px) rotateX(-4deg) rotateY(8deg) scale(1.025);filter:drop-shadow(0 22px 26px rgba(0,0,0,.62)) drop-shadow(0 0 18px rgba(80,190,255,.30))}}',
    '#eyePage .eye2-globe::before,#eyePage .eye2-globe::after{content:"";position:absolute;left:50%;top:50%;border-radius:50%;pointer-events:none}',
    '#eyePage .eye2-globe::before{width:278px;height:278px;margin:-139px 0 0 -139px;border:2px solid rgba(242,201,76,.48);border-top-color:rgba(242,201,76,.10);animation:eyeOrbitA 9s linear infinite}',
    '@keyframes eyeOrbitA{from{transform:rotateX(68deg) rotateZ(0deg)}to{transform:rotateX(68deg) rotateZ(360deg)}}',
    '#eyePage .eye2-globe::after{width:252px;height:252px;margin:-126px 0 0 -126px;border:2px solid rgba(80,200,255,.38);border-left-color:rgba(80,200,255,.08);animation:eyeOrbitB 13s linear infinite}',
    '@keyframes eyeOrbitB{from{transform:rotateX(60deg) rotateZ(360deg)}to{transform:rotateX(60deg) rotateZ(0deg)}}',
    '#eyePage .eye2-thumb{perspective:500px}',
    '#eyePage .eye2-thumbimg{animation:eyeThumbFloat 5s ease-in-out infinite}',
    '@keyframes eyeThumbFloat{0%,100%{transform:translateY(0) rotateY(-6deg)}50%{transform:translateY(-3px) rotateY(7deg)}}',
    '#eyePage .eye4-emblem{animation:eyeEmblemPulse 4s ease-in-out infinite}',
    '@keyframes eyeEmblemPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}',
    '#eyePage .eye2-lh-sig i{animation:eyeDotPulse 1.8s ease-in-out infinite}',
    '@keyframes eyeDotPulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.45);opacity:.65}}',
    '#eyePage .eye2-tf{position:relative;overflow:hidden;transition:transform .22s ease}',
    '#eyePage .eye2-tf:active{transform:scale(.96) translateY(1px)}',
    '#eyePage .eye2-tf::after{content:"";position:absolute;top:0;bottom:0;left:-75%;width:45%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.34),transparent);transform:skewX(-18deg);animation:eyeShine 4.8s ease-in-out infinite;pointer-events:none}',
    '#eyePage .eye2-tfrow .eye2-tf:nth-child(2)::after{animation-delay:.7s}',
    '#eyePage .eye2-tfrow .eye2-tf:nth-child(3)::after{animation-delay:1.4s}',
    '#eyePage .eye2-tfrow .eye2-tf:nth-child(4)::after{animation-delay:2.1s}',
    '@keyframes eyeShine{0%{left:-75%}26%{left:128%}100%{left:128%}}',
    '#eyePage .eye2-bannerWrap{position:relative;overflow:hidden}',
    '#eyePage .eye2-bannerWrap::after{content:"";position:absolute;top:0;bottom:0;left:-60%;width:32%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.30),transparent);transform:skewX(-18deg);animation:eyeBannerShine 4.2s ease-in-out infinite;pointer-events:none}',
    '@keyframes eyeBannerShine{0%{left:-60%}30%{left:125%}100%{left:125%}}',
    '#eyePage .eye2-livehunt{transition:transform .22s ease}',
    '#eyePage .eye2-livehunt:active{transform:scale(.97)}',
    '#eyePage .eye2-card{transition:transform .35s ease}',
    '@media (prefers-reduced-motion:reduce){#eyePage .eye2-globeimg,#eyePage .eye2-globe::before,#eyePage .eye2-globe::after,#eyePage .eye2-tf::after,#eyePage .eye2-bannerWrap::after,#eyePage .eye2-thumbimg,#eyePage .eye4-emblem,#eyePage .eye2-lh-sig i{animation:none!important}}',
    '#eyePage .gt-h{color:#f0d48a!important;text-shadow:0 1px 3px rgba(0,0,0,.65)}',
    '#eyePage .alk{color:#f0d48a!important;text-shadow:0 1px 3px rgba(0,0,0,.65)}',
    '#eyePage .gt-tip{color:#f0d48a!important;text-shadow:0 1px 3px rgba(0,0,0,.65)}',
    '#eyePage .eye-stRow{display:flex;align-items:center;gap:10px;width:100%;text-align:left;margin-top:8px;border:1px solid var(--line);background:var(--card2);border-radius:12px;padding:10px 12px;color:var(--tx);cursor:pointer;font:800 12px Inter,system-ui,sans-serif}',
    '#eyePage .eye-stRow b{color:var(--hl)}#eyePage .eye-stRow span{flex:1;color:var(--mu)}#eyePage .eye-stRow em{font-style:normal;color:var(--ac)}',
    '#eyePage .eye-stRow.lock{border-color:#2bf07a;background:rgba(43,240,122,.08)}#eyePage .eye-stRow.lock em{color:#2bf07a}',
    '#eyePage .eye-mkLab{margin:12px 0 6px;font:900 10px Inter,system-ui,sans-serif;letter-spacing:.14em;color:var(--mu)}',
    '#eyePage .eye-mkGrid{display:flex;flex-wrap:wrap;gap:6px}',
    '#eyePage .eye-mkChip{border:1.3px solid var(--line);background:var(--card2);color:var(--tx);border-radius:999px;padding:6px 10px;font:800 11px ui-monospace,monospace;cursor:pointer}',
    '#eyePage .eye-mkChip.on{border-color:var(--ac);color:var(--ac);background:rgba(var(--glow),.14)}',
    '#eyePage .eye-mkChip i{font-style:normal;margin-left:5px;font-size:8.5px;color:var(--ac2);letter-spacing:.08em}',
    '#eyePage .eye-stBoard .hd,#eyePage .eye-stCard .hd{flex-wrap:wrap;white-space:normal}',
    '#eyePage .eye2-hero{grid-template-columns:1fr 1.35fr}',   /* v2.3.78: two-column hero after LIVE HUNT card removal */
    '#eyePage .eye2-herotx{text-align:left}'
  ].join('\n');
  function css() {
    if (document.getElementById('eyeCss')) return true;
    var g = document.getElementById('gtCss');
    if (!g) { try { if (window.GOAT98 && window.GOAT98.css) window.GOAT98.css(); } catch (e) { } g = document.getElementById('gtCss'); }
    if (!g) return false;   /* Anubis skin: lay it down ourselves if Anubis was never opened, else retry on tick */
    var s = document.createElement('style'); s.id = 'eyeCss';
    s.textContent = g.textContent.split('#goatPage').join('#eyePage') + '\n' + EXTRA;
    document.head.appendChild(s); return true;
  }

  function page() {
    var m = document.querySelector('main'); if (!m) return null;
    var e = document.getElementById('eyePage');
    if (!e) { e = document.createElement('section'); e.id = 'eyePage'; e.dataset.tabs = 'eye'; e.style.display = curTab() === 'eye' ? '' : 'none'; m.appendChild(e); bind(e); }
    e.classList.add('anb'); e.classList.add('alv'); paint(e);
    return e;
  }

  /* ── orbit seat next to Anubis + home tile (same furniture as Anubis) ── */
  function orbit() {
    var ew = document.querySelector('#pxH .ew'); if (!ew) return false;
    ew.classList.add('eyeOn');   /* Eye EXTRA CSS adds the bottom-right grid row e (owner Dec29 'Shift the eye' — clears the Vane bubble on its left) */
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
  function openEye() { css(); try { document.body.classList.add('eye4gold'); } catch (e) { } var _epg = page(); try { if (_epg) { _epg.style.backgroundImage = 'url(/eye4-bg.jpg)'; _epg.style.backgroundSize = '100% 100%'; _epg.style.backgroundColor = '#caa53d'; } var _mng = document.querySelector('main'); if (_mng) { _mng.style.backgroundImage = 'url(/eye4-bg.jpg)'; _mng.style.backgroundSize = '100% 100%'; _mng.style.backgroundColor = '#caa53d'; } } catch (e) { } render(); if (typeof window.setTab === 'function') window.setTab('eye'); loadUni(); loadStable(); loadFinds(); loadForward(); if (window.EYECORE && G.auto) hunt(true); }   /* v2.3.76 owner 27 Dec: like Anubis on open (loadWatch(true)) — opening the Eye always scans fresh when AUTO-LIVE is on, no 10-minute wait */

  /* ── the live hunt ── */
  function atr14(bars) {
    var n = bars.length; if (n < 2) return null; var s = 0, c = 0;
    for (var i = Math.max(1, n - 14); i < n; i++) { var b = bars[i], p = bars[i - 1]; s += Math.max(b.h - b.l, Math.abs(b.h - p.c), Math.abs(b.l - p.c)); c++; }
    return c ? s / c : null;
  }
  function hunt() {
    if (G.busy) return;
    if (!window.EYECORE) { G.err = 'Eye core is still loading — tap again in a second.'; render(); return; }
    G.busy = true; G.loading = true; G.err = ''; G.lastTry = Date.now(); render();   /* v2.3.77: G.loading drives the board's Scanning-Live light (was never set anywhere) */
    var url = 'api/eye/market?sym=' + encodeURIComponent(G.sym) + '&tf=' + encodeURIComponent(G.tf);
    fetch(url, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.error) throw new Error(j.error);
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
        lv = { entry: entry, inv: inv, tgt: entry + best.side * risk, risk: risk, atr: atr, patT: pb.t, trendOk: !!best.conf.trend, momentumOk: !!best.conf.momentum, volOk: !!best.conf.volatility, adx: best.conf.adx };   /* v2.3.77 owner 27 Dec: wire the Scan Board lights to the hunt's real confluence checks (they read lv.trendOk/momentumOk/volOk/adx, which were never set) */
      }
      G.res = { at: Date.now(), sym: G.sym, tf: G.tf, bars: rows.length, best: best, list: dets, lv: lv, mini: rows.slice(-14), bestIdx: best ? best.index : -1, signalPass: !!(best && best.conf.pass && best.ago <= 2), adxNow: ind.adx[rows.length - 1] };
      var hv = { sym: G.sym, tf: G.tf, verdict: best && best.conf.pass && best.ago <= 2 ? 'SIGNAL' : dets.length ? 'WAIT' : 'NONE', pattern: best ? best.pattern : '', at: Date.now() };
      var hTop = G.hist[0];
      if (!(hTop && hTop.sym === hv.sym && hTop.tf === hv.tf && hTop.pattern === hv.pattern && hTop.verdict === hv.verdict && Date.now() - hTop.at < 10 * 60e3)) {
        G.hist = G.hist.filter(function (x) { return !(x.sym === hv.sym && x.tf === hv.tf); });
        G.hist.unshift(hv);
      }
      saveHist();
    }).catch(function (e) { G.err = 'The Eye could not read that chart: ' + (e && e.message ? e.message : 'network'); })
      .finally(function () { G.busy = false; G.loading = false; render(); });
  }

  /* ── page sections (Anubis layout: hero → hunt → verdict → proof → how → colours) ── */
function tkListEye() {
    var L = [];
    if (G.res) L.push('LAST HUNT ' + G.res.sym + ' ' + String(G.res.tf).toUpperCase() + ' - ' + (G.res.best ? (G.res.best.conf.pass ? 'EYE SIGNAL' : pretty(G.res.best.pattern) + ' - WAIT') : 'NO PATTERN'));
    L.push('WATCHING ' + G.sym + ' - ' + String(G.tf).toUpperCase());
    L.push(G.auto ? 'AUTO-LIVE - HUNTING BY ITSELF' : 'AUTO OFF - TAP THE PILL TO START');
    L.push('ONLY FULL CONFLUENCE OR SILENCE');
    try { if (G.stable) L.push('LOCKED ' + (G.stable.locked ? G.stable.locked.length : 0) + ' · FORMING ' + (G.stable.forming ? G.stable.forming.length : 0) + ' · 4H+1H+15M MUST AGREE'); } catch (e) { }
    try { var C = window.EYE_DATA && window.EYE_DATA.combo; if (C && C.championPerfectTriple) L.push('BEST AFTER TRIPLE COST ' + (C.championPerfectTriple.wfWinTriple * 100).toFixed(2) + '% - n=' + C.championPerfectTriple.wfClosed); } catch (e) { }
    return L;
  }
  function tkMsg(i) { var L = tkListEye(); return L.length ? L[i % L.length] : 'THE EYE IS OPEN'; }
  function updTicker() {
    var el = document.getElementById('eyeTk'); if (!el) return;
    var now = Date.now();
    if (now - (G.tkAt || 0) > 4500 || !el.textContent) { G.tkAt = now; G.tkI = ((G.tkI || 0) + 1) % 20; var t = tkMsg(G.tkI); if (el.textContent !== t) el.textContent = t; }   /* v2.3.86: hero pill refills instantly after a re-render wipes it */
  }
  function eyeCountUp(el) {
    if (!el || typeof requestAnimationFrame !== 'function' || !el.querySelectorAll) return;
    if (G.cntDone) return; G.cntDone = true;
    el.querySelectorAll('[data-cnt]').forEach(function (b) {
      var n = +b.getAttribute('data-cnt') || 0;
      if (!n) { b.textContent = '0'; return; }
      var s = (window.performance && performance.now) ? performance.now() : Date.now();
      (function f(t) { var k = Math.min(1, (((t || 0) - s) / 900)); if (k < 0) k = 0; k = 1 - Math.pow(1 - k, 3); b.textContent = Math.round(n * k); if (k < 1) requestAnimationFrame(f); })(s);
    });
  }
  var IC = {
    crown: '<svg width="22" height="16" viewBox="0 0 24 18" fill="none" aria-hidden="true"><path d="M3 17h18" stroke="currentColor" stroke-width="2"/><path d="M4 16L2.5 6l5 3.5L12 3l4.5 6.5 5-3.5L20 16H4z" fill="currentColor"/></svg>',
    target: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/></svg>',
    shield: '<svg width="30" height="34" viewBox="0 0 24 28" fill="none" aria-hidden="true"><path d="M12 1l9 3v8c0 6-4 11-9 15C8 23 4 18 4 12V4l8-3z" stroke="currentColor" stroke-width="1.8"/><rect x="8" y="12" width="8" height="7" rx="1.5" fill="currentColor"/><path d="M9.5 12V9.5a2.5 2.5 0 0 1 5 0V12" stroke="currentColor" stroke-width="1.8"/></svg>',
    clip: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="4" width="14" height="18" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1" fill="currentColor" stroke="none"/><path d="M9 14l2 2 4-4"/></svg>',
    bars: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="4" y="12" width="4" height="8" rx="1"/><rect x="10" y="6" width="4" height="14" rx="1"/><rect x="16" y="9" width="4" height="11" rx="1"/></svg>',
    home: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3l9 8h-3v9h-4v-6h-4v6H6v-9H3l9-8z"/></svg>',
    cart: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="9" cy="20" r="1.6" fill="currentColor" stroke="none"/><circle cx="17" cy="20" r="1.6" fill="currentColor" stroke="none"/><path d="M2 3h3l2.6 12.5a1.5 1.5 0 0 0 1.5 1.2h7.9a1.5 1.5 0 0 0 1.5-1.2L20.5 7H6"/></svg>',
    chart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-8M2 20h20" stroke-linecap="round"/><path d="M4 10l6-5 5 3 5-4" stroke-linejoin="round"/></svg>',
    check: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M7 12.5l3.2 3L17 8.5" stroke="#171106" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    eye: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/></svg>'
  };
  function eyeGlobeSVG(sfx) {
    var g = 'eye3g' + (sfx || 'h');
    return '<svg viewBox="0 0 240 190" aria-hidden="true"><defs>' +
      '<radialGradient id="' + g + 'sph" cx="42%" cy="36%" r="72%"><stop offset="0%" stop-color="#22355e"/><stop offset="55%" stop-color="#0a1226"/><stop offset="100%" stop-color="#04060d"/></radialGradient>' +
      '<radialGradient id="' + g + 'iris" cx="42%" cy="38%" r="65%"><stop offset="0%" stop-color="#d9f4ff"/><stop offset="45%" stop-color="#00a2ff"/><stop offset="100%" stop-color="#0057d9"/></radialGradient>' +
      '<radialGradient id="' + g + 'halo" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffc800" stop-opacity=".45"/><stop offset="100%" stop-color="#f2c94c" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + g + 'flr" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#f2c94c" stop-opacity=".55"/><stop offset="100%" stop-color="#f2c94c" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + g + 'gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff3b0"/><stop offset="50%" stop-color="#ffc800"/><stop offset="100%" stop-color="#a67c00"/></linearGradient></defs>' +
      '<ellipse cx="120" cy="172" rx="92" ry="12" fill="url(#' + g + 'flr)"/>' +
      '<ellipse cx="120" cy="170" rx="72" ry="9" fill="none" stroke="url(#' + g + 'gold)" stroke-width="2" opacity=".85"/>' +
      '<ellipse cx="120" cy="94" rx="114" ry="32" fill="none" stroke="#b8860b" stroke-width="5" opacity=".5" transform="rotate(-14 120 94)"/>' +
      '<circle cx="120" cy="92" r="82" fill="url(#' + g + 'halo)"/>' +
      '<circle cx="120" cy="92" r="66" fill="url(#' + g + 'sph)" stroke="url(#' + g + 'gold)" stroke-width="2.5"/>' +
      '<g stroke="#d9a521" stroke-width="1.1" fill="none" opacity=".5"><path d="M78 52l16 14-8 12M150 44l-10 18 14 12M92 132l14-10M142 128l-8-12M70 96l18-4M168 88l-14 6M104 40l4 16M128 140l2-14"/></g>' +
      '<g stroke="#7db4ff" stroke-width="1" fill="none" opacity=".28"><path d="M60 74Q120 98 180 74M64 114Q120 134 176 114"/></g>' +
      '<path d="M58 92Q120 44 182 92Q120 140 58 92Z" fill="#070b18" opacity=".95" stroke="url(#' + g + 'gold)" stroke-width="3"/>' +
      '<path d="M68 87Q120 52 172 87" fill="none" stroke="#ffe9a8" stroke-width="1.4" opacity=".55"/>' +
      '<circle cx="120" cy="92" r="27" fill="url(#' + g + 'iris)" stroke="#9fd8ff" stroke-width="1.5"/>' +
      '<g stroke="#bfe6ff" stroke-width="1.3" opacity=".85"><path d="M120 70v-5M120 114v5M98 92h-5M142 92h5M105 77l-3-4M135 107l3 4M135 77l3-4M105 107l-3 4"/></g>' +
      '<circle cx="120" cy="92" r="12" fill="#01040c" stroke="#7db4ff" stroke-width="1"/>' +
      '<circle cx="111" cy="82" r="5" fill="#ffffff" opacity=".95"/>' +
      '<circle cx="128" cy="100" r="2" fill="#bfe6ff" opacity=".8"/>' +
      '<path d="M16 116Q120 168 224 68" fill="none" stroke="url(#' + g + 'gold)" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M16 116Q120 168 224 68" fill="none" stroke="#ffe9a8" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>' +
      '<g fill="#f2c94c"><circle cx="30" cy="122" r="3.5"/><circle cx="210" cy="62" r="3.5"/><circle cx="36" cy="40" r="2"/><circle cx="206" cy="34" r="2"/><circle cx="218" cy="120" r="2"/><circle cx="24" cy="142" r="2"/></g>' +
      '</svg>';
  }
    function heroHTML() {   /* v2.3.86: Anubis hero anatomy (owner Dec28 "make the eye to have same interface with Anubis", checked the app first) — halo ring with circular text, portrait medallion, gaze beam, giant wordmark, ticker pill (eyeTk — updTicker types into it), lx pills, 3-tile hud with count-up. Eye skin, Anubis skeleton. */
    var F = G.fnds || {}, rowsN = (G.stable && G.stable.rows) ? G.stable.rows.length : ((G.uni && G.uni.total) || 74);
    var parts = '', i;
    for (i = 0; i < 14; i++) parts += '<i style="left:' + (4 + i * 6.8).toFixed(1) + '%;animation-delay:' + (i * 0.7).toFixed(1) + 's"></i>';
    var h = '<div class="al-hero"><div class="al-halo"><svg class="al-r1" viewBox="0 0 320 320"><defs><path id="eyeCP" d="M160,160 m-146,0 a146,146 0 1,1 292,0 a146,146 0 1,1 -292,0"/></defs><circle cx="160" cy="160" r="155" fill="none" stroke="#f2c94c" stroke-opacity=".5"/><text font-size="13" font-family="AnbCinzel,Georgia,serif" font-weight="700" fill="#f2c94c" fill-opacity=".9" letter-spacing="3"><textPath href="#eyeCP">☥ SEER OF PATTERNS ✦ GUARDIAN OF THE LOCK ✦ ' + rowsN + ' MARKETS ✦ CLOSED CANDLES ONLY ✦ </textPath></text></svg>' +
      '<svg class="al-r2" viewBox="0 0 320 320"><circle cx="160" cy="160" r="134" fill="none" stroke="#f2c94c" stroke-opacity=".6" stroke-width="3" stroke-dasharray="2 9 30 9" stroke-linecap="round"/><circle cx="160" cy="160" r="142" fill="none" stroke="#1fe0cf" stroke-opacity=".35" stroke-width="1" stroke-dasharray="1 5"/></svg></div>' +
      '<div class="lx-ray"></div><div class="lx-emb">' + parts + '</div><div class="lx-floor"></div>' +
      '<div class="al-pt"><img src="/eye-globe.jpg" alt=""><div class="al-eye"></div></div><div class="al-gz"></div>' +
      '<div class="al-tt"><h1 style="font-size:46px;letter-spacing:7px;background:linear-gradient(180deg,#7a5514,#3d2703 58%,#66460c);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 1px 0 rgba(255,243,196,.65)) drop-shadow(0 0 14px rgba(120,85,15,.4))">EYE OF RA</h1><p>THE SEER · SEES ALL · LOCKS ONLY</p><div class="al-tk"><i></i><span id="eyeTk"></span></div>' +
      '<div class="lx-pills"><span><i class="c"></i>EYE OPEN · 24/7</span><span><i class="g"></i>EVERY CANDLE CLOSE</span><span><i class="v"></i>4H + 1H + 15M</span></div></div></div>';
    h += '<div class="al-hud"><div><b class="alj" data-cnt="' + rowsN + '">' + rowsN + '</b><span>👁 WATCHING</span></div><div><b class="alj" data-cnt="' + (F.wins || 0) + '">' + (F.wins || 0) + '</b><span>✓ WON</span></div><div><b class="alj" data-cnt="' + (F.losses || 0) + '">' + (F.losses || 0) + '</b><span>✕ LOST</span></div></div>';
    return h;
  }
function pickHTML() {
    return '<div class="eye2-tfrow">' + TFS.map(function (x) {
      var ic = x[0] === '4h' ? IC.home : IC.bars;
      return '<button type="button" class="eye2-tf' + (x[0] === '4h' ? ' tf4h' : '') + (G.tf === x[0] ? ' on' : '') + '" data-etf="' + x[0] + '"><span class="eye2-tfic">' + ic + '</span>' + x[1] + '<small>' + (x[0] === '4h' ? 'Pattern Home' : 'Closed Bars') + '</small></button>';
    }).join('') + '</div>';
  }
  function busyHTML() { return '<div class="gt-busy gt-xr"><div class="gt-xo"><span style="position:absolute;inset:14px;display:flex;align-items:center;justify-content:center">' + emblem('var(--ac)', 'var(--ac2)', 76) + '</span><i></i></div><b>The Eye is reading every candle</b><span>21 patterns \u00b7 confluence families \u00b7 closed bars only</span></div>'; }
  function famMeter(label, v) {
    var w = v == null ? 0 : v ? 100 : 12;
    return '<div class="eye-meter"><span>' + label + '</span><span class="bar"><i style="width:' + w + '%' + (v ? '' : ';background:#ff5a6e;opacity:.55') + '"></i></span><span class="v">' + (v == null ? '-' : v ? 'ALIGNED' : 'MISSING') + '</span></div>';
  }
  function famRow(label, v, yes, no) {
    if (v == null) return '<div><b>' + label + '</b><span class="na">— not enough data</span></div>';
    return '<div><b>' + label + '</b><span class="' + (v ? 'ok' : 'no') + '">' + (v ? '✓ ' + yes : '✗ ' + no) + '</span></div>';
  }
function resWatchHTML() {
    var row = stableRowFor(G.sym);
    var lockSt = row ? row.state : null;
    var pill = lockSt === 'LOCKED' ? 'Locked' : lockSt === 'FORMING' ? 'Forming' : 'No Lock';
    var pillCls = lockSt === 'FORMING' ? ' warm' : '';
    var r = G.res;
    var thumb = '<div class="eye2-thumb"><img class="eye2-thumbimg" src="/eye-globe.jpg" alt=""></div>';
    var levDash = '<div class="eye2-lev"><span><small>ENTRY</small><b>\u2014</b></span><span class="r"><small>STOP</small><b>\u2014</b></span><span class="g"><small>TARGET 1R</small><b>\u2014</b></span><span><small>CONF</small><b>\u2014</b></span></div>';
    if (!r) return '<div class="eye2-card"><div class="eye2-watchhd"><img class="eye4-emblem" src="/eye4-eyeicon.jpg" alt="">' + 'THE EYE\'S CURRENT GAZE</div><div class="eye2-watchframe"><div class="eye2-watchtop">' + thumb + '<div class="eye2-watchsym">' + esc(G.sym) + ' \u00b7 ' + esc(G.tf.toUpperCase()) + '</div><span class="eye2-pill' + pillCls + '">' + pill + '</span></div><div class="eye2-watchsub">Every close, hunted automatically \u00b7 AUTO-LIVE ON</div>' + levDash + '</div><div class="eye2-patbar">' + IC.check + '<span>No hunt yet \u2014 the Eye reads every close by itself</span></div></div>';
    var best = r.best, pct = best ? Math.round(best.conf.score / 3 * 100) : 0;
    var liveSig = !!(best && best.conf.pass && best.ago <= 2 && best.strength >= 0.65 && row && row.state === 'LOCKED' && row.side === best.side);   /* v2.3.81 owner Dec28: everything — fresh full-confluence pattern at high strength AND the stable lock agrees. Only then LIVE SIGNAL (same lock the server pushes). */
    var dp = r.lv ? dpFor(r.lv.entry) : 2;
    var _d = new Date(r.at), _hm = ('0' + _d.getHours()).slice(-2) + ':' + ('0' + _d.getMinutes()).slice(-2);
    var sub = best ? (pretty(best.pattern) + ' \u00b7 lock ' + (lockSt ? lockSt.toLowerCase() : 'none') + ' \u00b7 ' + _hm) : ('No pattern on the last 40 closed candles \u00b7 ' + _hm);
    var bar = best ? 'Pattern: ' + pretty(best.pattern).toUpperCase() + ' \u00b7 ' + best.ago + ' candle(s) ago' : 'No pattern \u2014 the Eye keeps watching every close';
    return '<div class="eye2-card"><div class="eye2-watchhd"><img class="eye4-emblem" src="/eye4-eyeicon.jpg" alt="">' + 'THE EYE\'S CURRENT GAZE</div><div class="eye2-watchframe"><div class="eye2-watchtop">' + thumb + '<div class="eye2-watchsym">' + esc(r.sym) + ' \u00b7 ' + esc(String(r.tf).toUpperCase()) + '</div><span class="eye2-pill' + pillCls + '">' + pill + '</span></div>' +
      '<div class="eye2-watchsub">' + esc(sub) + '</div>' +
      '<div class="eye2-lev"><span><small>ENTRY</small><b>' + (r.lv ? fx(r.lv.entry, dp) : '\u2014') + '</b></span><span class="r"><small>STOP</small><b>' + (r.lv ? fx(r.lv.inv, dp) : '\u2014') + '</b></span><span class="g"><small>TARGET 1R</small><b>' + (r.lv ? fx(r.lv.tgt, dp) : '\u2014') + '</b></span><span><small>CONF</small><b>' + (best ? pct + '%' : '\u2014') + '</b></span></div></div>' +
      (liveSig ? '<div class="eye2-livesig">👁 LIVE SIGNAL · ' + (best.side > 0 ? 'BUY' : 'SELL') + ' ' + esc(r.sym) + ' ' + esc(String(r.tf).toUpperCase()) + ' — EVERYTHING AGREES · LOCKED</div>' : '') +
      '<div class="eye2-patbar">' + IC.check + '<span>' + esc(bar) + '</span></div></div>';
  }
  function resHTML(r) {
    var h = '', best = r.best, pct = best ? Math.round(best.conf.score / 3 * 100) : 0;
    var col = best && best.conf.pass ? '#2bf07a' : best ? '#e8b72c' : '#6b5a2a';
    var ring = '<div class="gt-ring" style="background:conic-gradient(' + col + ' ' + pct * 3.6 + 'deg,#1a170f 0)"><div><b>' + (best ? pct + '%' : '—') + '</b><small>CONFLUENCE</small></div></div>';
    var pill = best ? '<span class="gt-pill ' + (best.side > 0 ? 'b' : 's') + '">' + SD(best.side) + '</span>' : '';
    if (best && r.lv) {
      var dp = dpFor(r.lv.entry);
      h += '<div class="gt-card"><div class="hd">RESEARCH LEVELS · ' + esc(r.sym) + '</div><div class="sub">' + esc(pretty(best.pattern)) + ' closed ' + lag(r.lv.patT) + ' (Lagos) · invalidation at the pattern extreme + 0.12 ATR · 1R target · research only</div>' +
        '<div class="gt-lv"><span><small>ENTRY · LAST CLOSE</small>' + fx(r.lv.entry, dp) + '</span><span class="r"><small>STOP</small>' + fx(r.lv.inv, dp) + '</span><span class="g"><small>TARGET · 1R</small>' + fx(r.lv.tgt, dp) + '</span></div>' + candlesHTML(r) + '</div>';
    }
    if (best) {
      var cf = best.conf;
      h += '<div class="gt-card"><div class="hd">THE EYE\'S CHECKLIST</div><div class="eye-famMeters">' + famMeter('TREND', cf.trend) + famMeter('MOMENTUM', cf.momentum) + famMeter('VOLATILITY', cf.volatility) + '</div><div class="eye-ck">' +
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
function candlesHTML(r) {
    var B = r.mini || [];
    if (B.length < 5) return '';
    var W = 320, H = 84, pad = 8, hi = -Infinity, lo = Infinity, i, b;
    for (i = 0; i < B.length; i++) { b = B[i]; if (b.h > hi) hi = b.h; if (b.l < lo) lo = b.l; }
    if (!(hi > lo)) return '';
    var yy = function (v) { return 8 + (hi - v) / (hi - lo) * (H - 18); };
    var step = (W - pad * 2) / B.length, bw = Math.max(3, step * 0.55), parts = '';
    for (i = 0; i < B.length; i++) {
      b = B[i];
      var x = pad + step * i + step / 2, bull = b.c >= b.o, col = bull ? '#2bf07a' : '#ff5a6e';
      var yO = yy(b.o), yC = yy(b.c), top = Math.min(yO, yC), hh = Math.max(2, Math.abs(yO - yC));
      parts += '<line x1="' + x.toFixed(1) + '" y1="' + yy(b.h).toFixed(1) + '" x2="' + x.toFixed(1) + '" y2="' + yy(b.l).toFixed(1) + '" stroke="' + col + '" stroke-width="1.3"/>' +
        '<rect x="' + (x - bw / 2).toFixed(1) + '" y="' + top.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hh.toFixed(1) + '" rx="1.2" fill="' + col + '"/>';
      if (r.bestIdx >= 0 && (B.length - B.length + (r.bars - B.length) + i) === r.bestIdx) parts += '<circle cx="' + x.toFixed(1) + '" cy="' + Math.max(7, yy(b.h) - 6).toFixed(1) + '" r="6.5" fill="none" stroke="#f2c94c" stroke-width="2.2"/>';
    }
    return '<div class="eye-candles"><div class="cap"><span>LAST ' + B.length + ' CLOSED CANDLES</span><span>' + esc(r.best ? pretty(r.best.pattern) : 'NO PATTERN') + '</span></div><svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="84" preserveAspectRatio="none" aria-hidden="true">' + parts + '</svg></div>';
  }
  function eyeAgo(at) {
    var sec = Math.max(0, Math.round((Date.now() - at) / 1000));
    if (sec < 60) return sec + 's ago';
    var m = Math.round(sec / 60);
    if (m < 60) return m + 'm ago';
    var hh = Math.round(m / 60);
    return hh < 24 ? hh + 'h ago' : Math.round(hh / 24) + 'd ago';
  }
  function gazeCardHTML() {   /* v2.3.86: the Eye's scales-equivalent — Anubis has THE SCALES OF TRUTH proof card here; the Eye shows its triple gaze with live votes for the current market */
    var row = stableRowFor(G.sym);
    var cell = function (lbl, tf) { var v = row && row.votes ? row.votes[tf] : null; var d = v ? (v.bias ? v.bias : (v.pass ? v.side : 0)) : 0; return '<span><small>' + lbl + '</small><b style="font-weight:400;color:' + (d ? '#2bf07a' : '#ff5a6e') + '">' + (d ? SD(d) : '—') + '</b></span>'; };
    return '<div class="alk"><i></i>THE TRIPLE GAZE</div><div class="gt-card"><div class="hd">ONE LOCK · THREE GAZES</div><div class="sub">4H sets the direction · 1H must agree · a fresh 15m pattern must still be alive at the next close. All three — or silence. Now looking at ' + esc(G.sym) + ':</div><div class="al-lv4">' + cell('4H DIRECTION', '4h') + cell('1H AGREEMENT', '1h') + cell('15M PATTERN', '15m') + '</div></div>';
  }
  function speaksHTML() {
    if (G.busy) return '';   /* v2.3.86: hall always present like Anubis spoke — empty state included, never a missing section */
    var r = G.res || null, best = r ? r.best : null;
    var qT, qX;
    if (best && r.signalPass) { qT = 'WHY THE EYE FIRES (THIS TIMEFRAME)'; qX = pretty(best.pattern) + ' on ' + r.sym + ' ' + String(r.tf).toUpperCase() + ' passed trend, momentum and volatility together at the close of ' + lag(best.t) + ' (Lagos). The levels are research only - the strict gate still decides any live trading.'; }
    else if (best) {
      var miss = [];
      if (!best.conf.trend) miss.push('trend');
      if (!best.conf.momentum) miss.push('momentum');
      if (!best.conf.volatility) miss.push('volatility');
      if (best.conf.pass) miss.push('pattern is ' + best.ago + ' candles old - stale');
      qT = 'WHY THE EYE WAITS';
      qX = pretty(best.pattern) + ' is on the chart, but the ' + miss.join(' + ') + ' famil' + (miss.length === 1 ? 'y is' : 'ies are') + ' not aligned. A pattern on sight alone is a coin-flip - the Eye waits for the whole family, then speaks.';
    } else if (!r) { qT = 'THE EYE HAS NOT SPOKEN YET'; qX = 'The Eye is watching all 74 markets by itself, every candle close. The moment a market locks, its words land here — newest on top, kept in order.'; }
    else { qT = 'THE EYE IS OPEN'; qX = 'No candlestick pattern on the last 40 closed candles of ' + r.sym + ' ' + String(r.tf).toUpperCase() + '. It keeps watching every close by itself - silence until the setup is whole.'; }
    var h = '<div class="alk"><i></i>THE HALL OF THE EYE</div><div class="as-fold">' +
      '<div class="as-hd as-ban"><div class="as-beam"></div><div class="as-halo"><i class="r2"></i><i class="r1"></i><div class="eye-medal eye-emblem">' + emblem('var(--ac)', 'var(--ac2)', 64) + '</div></div><h3 class="as-h">THE EYE SPEAKS</h3><p class="as-sub">EVERY HUNT, ON RECORD</p><span class="as-whoc">AUTO-LIVE \u00b7 CLOSED CANDLES ONLY</span><div class="as-ank"><span>\u25c6</span><span>\u2726</span><span>\u25c6</span></div></div>' +
      '<div class="al-hud" style="margin:12px 0 4px"><div><b class="alj" data-cnt="' + ((G.uni && G.uni.total) || 74) + '">' + ((G.uni && G.uni.total) || 74) + '</b><span>MARKETS SCANNED</span></div><div><b class="alj" data-cnt="' + (G.fnds ? (G.fnds.live || 0) : 0) + '">' + (G.fnds ? (G.fnds.live || 0) : 0) + '</b><span>RUNNING FINDS</span></div><div><b>' + (G.fnds ? (G.fnds.wins || 0) : 0) + ' · ' + (G.fnds ? (G.fnds.losses || 0) : 0) + '</b><span>WON · LOST</span></div></div>' +
      '<div class="as-scr"><b>' + qT + '</b><p>\u201c' + esc(qX) + '\u201d</p></div>' +
      '<div class="as-kg"><i>\u25c6</i><div><b>THE EYE\'S ASSURANCE</b><span>Every bar judged at its close, plans sealed the instant they form, n standing beside every %. Nothing is believed until it survives triple cost.</span></div></div>';
    var seen = {}, mk = [];
    G.hist.forEach(function (x) { if (!seen[x.sym]) { seen[x.sym] = 1; mk.push(x); } });
    if (mk.length) h += '<div class="as-lab">YOUR MARKETS \u00b7 TAP ONE</div><div class="as-mk">' + mk.slice(0, 10).map(function (x) {
      return '<button type="button" class="' + (x.sym === G.sym ? 'on' : '') + '" data-eywatch="' + esc(x.sym) + '" data-eytf="' + esc(x.tf || G.tf) + '"><b>' + esc(x.sym) + '</b><span>' + esc(x.verdict) + '</span><i>' + esc(String(x.tf || '').toUpperCase()) + ' \u00b7 ' + eyeAgo(x.at) + '</i></button>';
    }).join('') + '</div>';
    return h + '</div>';
  }
    function watchHTML() {   /* v2.3.86 owner Dec28: "make the eye to have same interface with Anubis" (checked the app first) — Anubis runs ONE watching board: his found (live) · your charts · finished finds, with section headers. The Eye now does the same: 👁 EYE FOUND live finds on top, then 📷 ALL 74 server-scanned markets in Anubis row anatomy (▲BUY·SYM bold line, status chip, 👁 scanned line, ENTRY/STOP/TARGET strip on locks), then ✓ finished finds. The separate LOCKED+FORMING and AUTO-FOUND boards are retired into this one board. */
    if (!G.stable || !G.stable.rows) return '';
    var F = G.fnds || { finds: [], live: 0, wins: 0, losses: 0 };
    var liveF = (F.finds || []).filter(function (f) { return !f.done; });
    var doneF = (F.finds || []).filter(function (f) { return f.done; });
    var rank = { 'LOCKED': 0, 'FORMING': 1, 'BLOCKED': 2, 'PENDING': 3 };
    var L = G.stable.rows.slice().sort(function (a, b) {
      var ra = rank[a.state] != null ? rank[a.state] : 4, rb = rank[b.state] != null ? rank[b.state] : 4;
      if (ra !== rb) return ra - rb;
      return (b.strength || 0) - (a.strength || 0);
    });
    var sec = function (t, n, c) { return '<div class="al-sec" style="--c:' + c + '"><b>' + t + '</b><span>' + n + '</span></div>'; };
    var lv4 = function (e, s, t, conf) {
      var dp = dpFor(e);
      return '<div class="al-lv4"><span><small>ENTRY</small>' + fx(e, dp) + '</span><span><small>STOP</small><b style="font-weight:400;color:#ff6b7d">' + fx(s, dp) + '</b></span><span><small>TARGET 1R</small><b style="font-weight:400;color:#2bf07a">' + fx(t, dp) + '</b></span><span><small>CONF</small>' + conf + '</span></div>';
    };
    var findRow = function (f) {
      var chip, cls = 'al-th';
      if (!f.done) { chip = '<span class="al-ch al-cr2">👁 EYE FOUND · LIVE</span>'; cls += ' amb'; }
      else if (f.res === 'TP1') { chip = '<span class="al-ch al-ct">✓ WON · TP1</span>'; cls += ' grn'; }
      else if (f.res === 'STOPPED') { chip = '<span class="al-ch al-cx">✕ STOPPED</span>'; cls += ' off'; }
      else { chip = '<span class="al-ch al-cw">EXPIRED</span>'; cls += ' off'; }
      var sd = f.side > 0 ? '<b class="al-b">▲ BUY · ' + esc(f.sym) + '</b>' : f.side < 0 ? '<b class="al-s">▼ SELL · ' + esc(f.sym) + '</b>' : '<b class="al-n">' + esc(f.sym) + '</b>';
      var h = '<div class="al-row" data-eywatch="' + esc(f.sym) + '" data-eytf="15m"><div class="' + cls + '"><img src="holo-orb-g.jpg" alt="" loading="lazy"></div><div><div class="al-rt">' + sd + chip + '</div>' +
        '<div class="al-sub"><i class="as-who af" style="margin:0 6px 4px 0">👁 EYE FOUND</i>' + esc(f.pattern ? pretty(f.pattern) : 'pattern') + ' · found ' + lag(f.at) + (f.done ? ' · ' + (f.res === 'TP1' ? 'TP1 ✓ ' : f.res === 'STOPPED' ? 'stopped ' : 'expired ') + lag(f.done) : '') + '</div>' +
        '<div class="al-rd"><b>👁 Found by the Eye ' + lag(f.at) + ' · ' + eyeAgo(f.at) + '</b>' + (f.done ? 'Closed ' + lag(f.done) + ' — ' + (f.res === 'TP1' ? 'target hit.' : f.res === 'STOPPED' ? 'stop hit.' : 'ran out of time.') : 'Tracked every minute to TP1 or stop — no tap needed.') + '</div>' +
        lv4(f.entry, f.stop, f.target, (f.confirmations || 0) + '/2');
      if (!f.done) h += '<div class="al-act"><span class="al-call">👁 EYE FOUND IT · WATCHING TO TP1 OR STOP</span></div>';
      return h + '</div></div>';
    };
    var h = '<div class="alk"><i></i>THE EYE IS WATCHING · <em>' + L.length + '</em></div><div class="al-wt eye-srvRows">';
    h += '<div class="al-sub" style="padding:2px 4px 8px">One board, like Anubis: his finds on top, every market under his eye below — all updated by the server itself. Tap one only to inspect it.</div>';
    if (liveF.length) h += sec('👁 EYE FOUND · LOCKS ONLY', liveF.length + ' LIVE', '#f2c94c') + liveF.map(findRow).join('');
    h += sec('📷 ALL MARKETS', L.length + ' · SERVER-SCANNED EVERY CLOSE', '#1fe0cf');
    h += L.map(function (r) {
      var chip, thumb = 'al-th';
      if (r.state === 'LOCKED') { chip = '<span class="al-ch al-ct">LOCKED</span>'; thumb = 'al-th grn'; }
      else if (r.state === 'FORMING') { chip = '<span class="al-ch al-cr2">FORMING</span>'; thumb = 'al-th amb'; }
      else if (r.state === 'BLOCKED') { chip = '<span class="al-ch al-cw">BLOCKED</span>'; }
      else if (r.state === 'PENDING') { chip = '<span class="al-ch al-cw">SCANNING</span>'; }
      else { chip = '<span class="al-ch al-cw">NO LOCK</span>'; }
      var sd = r.side > 0 ? '<b class="al-b">▲ BUY · ' + esc(r.sym) + '</b>' : r.side < 0 ? '<b class="al-s">▼ SELL · ' + esc(r.sym) + '</b>' : '<b class="al-n">' + esc(r.sym) + '</b>';
      var ex = r.feed === 'extra' ? '<span class="al-ch al-cw">EXTRA</span>' : '';
      var at = r.scansAt && r.scansAt['15m'];
      var why = (r.reasons && r.reasons[0]) ? String(r.reasons[0]).slice(0, 110) : '';
      var lv = '';
      if ((r.state === 'LOCKED' || r.state === 'FORMING') && r.close != null && r.inv != null && r.side && ((r.side > 0 && r.inv < r.close) || (r.side < 0 && r.inv > r.close))) {   /* sane geometry only — a fresh forming pattern can already have broken (inv past price); never draw ENTRY/STOP backwards */
        var tgt = r.close + r.side * Math.abs(r.close - r.inv);
        lv = lv4(r.close, r.inv, tgt, (r.confirmations || 0) + '/2');
      }
      return '<div class="al-row" data-eywatch="' + esc(r.sym) + '" data-eytf="15m"><div class="' + thumb + '"><img src="holo-orb-g.jpg" alt="" loading="lazy"></div><div><div class="al-rt">' + sd + ex + chip + '</div>' +
        '<div class="al-rd"><b>👁 Scanned by the Eye ' + (at ? lag(at) + ' · ' + eyeAgo(at) : 'first scan running…') + '</b>' + esc((r.pattern ? pretty(r.pattern) + ' · ' : '') + why) + '</div>' +
        '<div class="al-sub">' + esc(voteTxt(r)) + ' · 15m scanned ' + (at ? eyeAgo(at) : 'waiting…') + '</div>' + lv + '</div></div>';
    }).join('');
    if (doneF.length) h += sec('✓ HIS FINISHED FINDS', doneF.length + ' · LAST 24H', '#9aa3d6') + doneF.map(findRow).join('');
    return h + '</div>';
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
    if (D.club && D.club.length) h += '<div class="gt-card"><div class="hd">THE 100.00% CLUB · FROZEN TEST</div><div class="sub">' + D.clubTotal + ' combos at 100.00% win on untouched test data (' + D.candidatesTested + ' tried, ' + D.club20plus + ' with 20+ test trades) · biggest test samples · research only — the strict gate still decides live trading.</div><div class="eye-ck">' + D.club.slice(0, 4).map(function (c) {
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

  function loadUni() {
    if (G.uni || G.uniBusy) return;
    G.uniBusy = true;
    fetch('api/eye/universe', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.uni && j.uni.length) { G.uni = j; if (curTab() === 'eye') render(); }
    }).catch(function () { }).finally(function () { G.uniBusy = false; });
  }
  function loadStable() {
    if (G.stableBusy) return;
    G.stableBusy = true;
    fetch('api/eye/stable', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.rows) { G.stable = j; G.stableAt = Date.now();
        /* v2.3.85: hero follows the server by itself — if the shown market has nothing (missing/PENDING/NO LOCK without a pattern) */
        /* and some other market is LOCKED (else FORMING), the Eye switches to it with no tap. A market the owner just tapped */
        /* to inspect (userPickAt < 2m) or one holding a real state is never overridden. */
        var cur = stableRowFor(G.sym);
        var interesting = cur && (cur.state === 'LOCKED' || cur.state === 'FORMING' || cur.state === 'BLOCKED');   /* a NONE row can still carry a weak/stale pattern field — that is still "nothing", so the hero follows the server */
        if (!interesting && Date.now() - (G.userPickAt || 0) > 120000) {
          var top = (j.locked && j.locked[0]) || (j.forming && j.forming[0]) || null;
          if (top && top.sym !== G.sym) { G.sym = top.sym; try { localStorage.setItem('eyeofra.sym', G.sym); } catch (e) { } }
        }
        if (curTab() === 'eye' && !document.hidden) render(); }
    }).catch(function () { }).finally(function () { G.stableBusy = false; });
  }
  function stableRowFor(sym) {
    if (!G.stable || !G.stable.rows) return null;
    for (var i = 0; i < G.stable.rows.length; i++) if (G.stable.rows[i].sym === sym) return G.stable.rows[i];
    return null;
  }
  function voteTxt(row) {
    if (!row || !row.votes) return '—';
    var parts = [];
    ['4h', '1h', '15m'].forEach(function (tf) {
      var v = row.votes[tf];
      parts.push(tf.toUpperCase() + ' ' + (!v ? '…' : v.bias ? SD(v.bias) : v.pass ? SD(v.side) : 'WAIT'));
    });
    return parts.join(' · ');
  }
  function stableForSymHTML() {
    var row = stableRowFor(G.sym);
    var st = row ? row.state : null;
    var stTxt = st === 'LOCKED' ? 'Locked' : st === 'FORMING' ? 'Forming' : st === 'BLOCKED' ? 'Blocked' : st === 'PENDING' ? 'Reading\u2026' : 'No Lock';
    var stCls = st === 'LOCKED' ? 'ok' : st === 'FORMING' || st === 'PENDING' ? 'warm' : st === 'BLOCKED' ? 'bad' : 'ok';
    var buyLbl = row && row.side < 0 ? 'SELL ' + (row.sym || G.sym) : row && row.side > 0 ? 'BUY ' + (row.sym || G.sym) : 'HUNT ' + G.sym;
    var h = '<div class="eye2-card"><div class="eye2-lockhd"><img class="eye4-emblem" src="/eye4-shield.jpg" alt="">' + '<div><b>EYE LOCK</b><span class="eye2-lockst ' + stCls + '">' + esc(stTxt) + '</span></div></div>' +
      '<p class="eye2-locktx">One stable decision: 4H direction + 1H agreement + fresh 15m pattern.<br><em>Tapping timeframes never changes this lock.</em></p>';
    if (!row) {
      h += '<div class="eye2-lockmini"><span>' + (G.stable ? 'Reading ' + esc(G.sym) + ' on 4H + 1H + 15m\u2026' : 'Reading 4H + 1H + 15m together for ' + esc(G.sym) + '\u2026') + '</span></div>' +
        '<button type="button" class="eye2-buybtn" data-eyego="1">' + IC.cart + esc(buyLbl) + '</button></div>';
      return h;
    }
    var tiny = '<b>Decision</b> ' + (row.side ? SD(row.side) : '\u2014') + ' ' + esc(row.sym || G.sym) + ' \u00b7 <b>Votes</b> ' + esc(voteTxt(row)) + ' \u00b7 <b>Pattern</b> ' + esc(row.pattern ? pretty(row.pattern) : '\u2014') + (row.ago != null && row.ago >= 0 ? ' \u00b7 ' + row.ago + ' candle(s) ago' : '');
    if (st === 'LOCKED' || st === 'FORMING') tiny += ' \u00b7 <b>Confirmations</b> ' + (row.confirmations || 0) + '/2';
    if (st === 'LOCKED' && row.inv != null) tiny += ' \u00b7 <b>Invalidation</b> ' + fx(row.inv, dpFor(row.inv));
    var why = (row.reasons || []).join(' \u00b7 ');
    h += '<button type="button" class="eye2-buybtn" data-eyego="1">' + IC.cart + esc(buyLbl) + '</button>' +
      '<div class="eye2-locktiny">' + tiny + (why ? '<br>' + esc(why) : '') + '</div></div>';
    return h;
  }
  function stableBoardHTML() {
    if (!G.stable) return '<div class="alk"><i></i>LOCKED + FORMING · EVERY MARKET</div><div class="gt-card"><div class="hd">EYE SCAN BOARD</div><div class="sub">Scanning all markets on 15m + 1H + 4H — one stable decision per market…</div></div>';
    var L = G.stable.locked || [], F = G.stable.forming || [];
    var h = '<div class="alk"><i></i>LOCKED + FORMING · <em>' + (L.length + F.length) + '</em></div><div class="gt-card eye-stBoard"><div class="hd">EYE SCAN BOARD</div><div class="sub">4H + 1H + 15m must agree · ' + L.length + ' locked · ' + F.length + ' forming · scanned ' + (G.stable.scanned ? (G.stable.scanned['15m'] || 0) : 0) + '/' + (G.stable.total || '—') + ' markets' + (G.stable.scanning ? ' · scanning now…' : (G.stable.at ? ' · updated ' + eyeAgo(G.stable.at) : '')) + '</div>';
    function rowBtn(x, cls) { return '<button type="button" class="eye-stRow ' + cls + '" data-eywatch="' + esc(x.sym) + '" data-eytf="15m"><b>' + esc(x.sym) + '</b><span>' + (x.side ? SD(x.side) : '') + ' · ' + esc(x.pattern ? pretty(x.pattern) : '') + '</span><em>' + (cls === 'lock' ? 'LOCKED' : 'FORMING') + ' · conf ' + (x.confirmations || 0) + '/2</em></button>'; }
    if (!L.length && !F.length) h += '<div class="sub" style="margin-top:8px">Silence is correct right now — no market has 4H, 1H and 15m aligned with a fresh strong pattern yet. Forming setups appear here the moment they line up.</div>';
    h += L.slice(0, 6).map(function (x) { return rowBtn(x, 'lock'); }).join('');
    h += F.slice(0, 6).map(function (x) { return rowBtn(x, 'form'); }).join('');
    return h + '</div>';
  }
function balTxt() { return G.bal == null ? '$\u2014' : '$' + Number(G.bal).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function loadBal() {
    var show = function (n) { G.bal = n; var el = document.getElementById('eyeBal'); if (el) el.textContent = balTxt(); };
    try { var w = window.MECT && window.MECT.balance != null ? window.MECT.balance : (window.OW && window.OW.ct && window.OW.ct.balance != null ? window.OW.ct.balance : null); if (w != null) { show(w); return; } } catch (e) { }
    fetch('api/me/ctrader/status', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then(function (r) { return r.json(); }).then(function (j) { if (j && j.ct && j.ct.balance != null) show(j.ct.balance); }).catch(function () { });
  }
  function loadFinds() {   /* v2.3.84: the Eye's own auto-found board (Anubis pattern) — server tracker, no tapping */
    if (G.fndsBusy) return;
    G.fndsBusy = true;
    fetch('api/eye/finds?limit=30', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.finds) { G.fnds = j; G.fndsAt = Date.now(); if (curTab() === 'eye' && !document.hidden) render(); }
    }).catch(function () { }).finally(function () { G.fndsBusy = false; });
  }
  function findsBoardHTML() {
    var F = G.fnds;
    var h = '<div class="alk"><i></i>EYE AUTO-FOUND · <em>' + (F ? (F.live || 0) : 0) + ' LIVE</em></div><div class="gt-card eye-stBoard"><div class="hd">THE EYE FINDS BY ITSELF</div>';
    if (!F) return h + '<div class="sub">Reading the Eye\'s own finds…</div></div>';
    h += '<div class="sub">Like Anubis: the Eye hunts all ' + (F.total != null ? '74' : '') + ' markets by itself — when a pattern locks, the find lands here with entry, stop and target, and the Eye tracks it to TP1 or stop. ' + (F.wins || 0) + ' won · ' + (F.losses || 0) + ' stopped so far.</div>';
    var list = F.finds || [];
    if (!list.length) h += '<div class="sub" style="margin-top:8px">No find yet this session — the Eye is scanning closed candles right now. The first lock appears here automatically; you do not need to tap anything.</div>';
    h += list.map(function (f) {
      var dp = dpFor(f.entry);
      var st = f.done ? (f.res === 'TP1' ? '<span class="al-ch al-ct">WON · TP1</span>' : f.res === 'STOPPED' ? '<span class="al-ch al-cw">STOPPED</span>' : '<span class="al-ch al-cw">EXPIRED</span>') : '<span class="al-ch al-cr2">LIVE</span>';
      var doneTxt = f.done ? ' · ' + lag(f.done) : '';
      return '<div class="eye-ck" style="margin-top:6px"><div><b>' + esc(f.sym) + ' ' + (f.side > 0 ? 'BUY' : 'SELL') + ' · ' + esc(f.pattern ? pretty(f.pattern) : 'pattern') + '</b><span>found ' + lag(f.at) + ' · ' + eyeAgo(f.at) + doneTxt + '</span></div><span style="display:flex;gap:4px;align-items:center">' + st + '</span>' +
        '<div class="al-lv4"><span><small>ENTRY</small>' + fx(f.entry, dp) + '</span><span><small>STOP</small>' + fx(f.stop, dp) + '</span><span><small>TARGET 1R</small>' + fx(f.target, dp) + '</span><span><small>CONF</small>' + (f.confirmations || 0) + '/2</span></div></div>';
    }).join('');
    return h + '</div>';
  }
  function loadForward() {
    if (G.fwdBusy) return;
    G.fwdBusy = true;
    fetch('api/eye/forward', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.rules) { G.fwd = j; G.fwdAt = Date.now(); if (curTab() === 'eye' && !document.hidden) render(); }
    }).catch(function () { }).finally(function () { G.fwdBusy = false; });
  }
  function forwardBoardHTML() {
    var h = '<div class="alk"><i></i>FORWARD TRACKER \u00b7 LIVE DEMO \u00b7 <em>' + (G.fwd && G.fwd.signals ? G.fwd.signals.length : 0) + '</em></div>';
    if (!G.fwd) return h + '<div class="gt-card"><div class="hd">FORWARD TRACKER \u2014 FROZEN RULES RUNNING LIVE</div><div class="sub">Reading new 4H closes for the frozen crypto rules\u2026</div></div>';
    var rows = '';
    (G.fwd.rules || []).forEach(function (r) {
      var stat = r.closed === 0 ? 'WAITING \u2014 no closed trades yet' : (r.winsTriple + '/' + r.closed + ' wins \u00b7 ' + (r.winRateTriple == null ? '\u2014' : (r.winRateTriple * 100).toFixed(1) + '%') + ' \u00b7 avg ' + (r.expTRIPLE == null ? '\u2014' : (r.expTRIPLE >= 0 ? '+' : '') + r.expTRIPLE + 'R'));
      rows += '<div><b>RULE ' + esc(r.label) + ' \u00b7 ' + esc(r.mode) + ' \u00b7 ' + esc(r.plan) + '</b><span>' + esc(stat) + '</span></div>';
    });
    h += '<div class="gt-card eye-stBoard"><div class="hd">FORWARD TRACKER \u2014 FROZEN RULES RUNNING LIVE</div><div class="sub">Frozen ' + esc(G.fwd.frozenAt || '') + ' \u00b7 4H close only \u00b7 ' + (G.fwd.signals ? G.fwd.signals.length : 0) + ' signals \u00b7 demo trades, no orders placed' + (G.fwd.refreshing ? ' \u00b7 refreshing\u2026' : '') + '</div><div class="eye-ck">' + rows + '</div>';
    var sigs = G.fwd.signals || [];
    if (!sigs.length) h += '<div class="sub" style="margin-top:8px">No new signal since the freeze yet. New signals appear here the moment a frozen rule fires on a fresh 4H close.</div>';
    else h += sigs.slice(0, 12).map(function (sg) {
      var stat = sg.status === 'CLOSED' ? ((sg.netTRIPLE > 0 ? 'WIN' : 'LOSS') + ' \u00b7 ' + (sg.why || '') + ' \u00b7 netTRIPLE ' + (sg.netTRIPLE >= 0 ? '+' : '') + sg.netTRIPLE + 'R') : ('OPEN \u00b7 last ' + sg.lastCloseSeen);
      return '<div class="eye-ck" style="margin-top:6px"><div><b>' + esc(sg.label) + ' \u00b7 ' + esc(sg.symbol) + ' BUY \u00b7 ' + esc(sg.mode || '') + '</b><span>' + esc(stat) + '</span></div></div>';
    }).join('');
    h += '</div>';
    return h;
  }
  function checkboardHTML() {
    var r = G.res, row = stableRowFor(G.sym);
    var ok = function (b) { return '<span class="eye2-pillcell' + (b ? '' : ' miss') + '">' + IC.check + '<span class="eye2-pilltx">'; };
    var _dir = function (v) { return v ? (v.bias ? v.bias : (v.pass ? v.side : 0)) : 0; }; var _v = row && row.votes ? row.votes : {}; var c1 = !!row && !!_dir(_v['4h']) && _dir(_v['4h']) === _dir(_v['1h']) && _dir(_v['4h']) === _dir(_v['15m']);   /* v2.3.77: agreement comes from the stable row's per-timeframe vote biases, on any hunt timeframe — the old row.bias4h fields never existed, so this light could never pass */
    var c2 = r ? !!(r.lv && r.lv.trendOk) : false;
    var sc = G.stable && G.stable.scanned ? G.stable.scanned : null;
    var scDone = sc ? (sc.done != null ? sc.done : (sc['15m'] != null ? sc['15m'] : sc['4h'])) : null;
    var scTot = (sc && sc.total != null ? sc.total : null); if (scTot == null && G.stable && G.stable.total != null) scTot = G.stable.total; if (scTot == null && G.uni) scTot = G.uni.total;   /* v2.3.77: fall back to the stable payload's own total */
    var c3 = scDone != null && scTot != null && scTot > 0 && scDone >= scTot;
    var c4 = r ? !!(r.lv && r.lv.momentumOk) : false;
    var c5 = !!(r && r.best);
    var c6 = !!(G.loading || (G.stable && G.stable.scanning));
    var c7 = r ? !!(r.lv && r.lv.volOk) : false;
    var c8 = r ? ((r.lv && r.lv.adx != null) || r.adxNow != null || (r.indicators && r.indicators.adx != null)) : false;   /* v2.3.77: fall back to the hunt's current ADX when no pattern levels exist yet */
    var c9 = r ? !!(r.best && r.signalPass) : false;
    var t1 = '4H + 1H + 15m Agreement';
    var t2 = 'Trend Family: EMA50 / ADX-DI';
    var t3 = 'Markets: ' + (scDone != null && scTot != null ? scDone + '/' + scTot : '…') + ' Scanned';
    var t4 = 'Momentum Strong';
    var t5 = r && r.best ? 'Pattern: ' + pretty(r.best.pattern) : 'Pattern: —';
    var t6 = G.loading ? 'Scanning Now Live…' : G.stable && G.stable.scanning ? 'Scanning Live…' : 'Hunt Ready';
    var t7 = 'Volatility in Range';
    var t8 = 'Regime: ADX ' + (r && r.lv && r.lv.adx != null ? fx(r.lv.adx, 2) : r && r.adxNow != null ? fx(r.adxNow, 2) : r && r.indicators && r.indicators.adx != null ? fx(r.indicators.adx, 2) : '—');
    var t9 = 'Focus: CONF ' + (r && r.best ? Math.round(r.best.conf.score / 3 * 100) + '%' : '—');
    var ready = !c6 && c1 && c2 && c4 && c5 && c7 && c9;
    return '<div class="eye2-card eye4-scanboard"><div style="display:flex;align-items:center;gap:8px;color:#f2c94c"><span style="display:flex">' + IC.clip + '</span><div><div style="font:900 15px Inter,system-ui,sans-serif;letter-spacing:1px">EYE SCAN BOARD</div><div style="color:#9c8f6d;font-size:10px;font-weight:700">The Eye decision</div></div><span class="eye2-scanstatus' + (c6 ? ' busy' : '') + '">' + IC.check + (ready ? 'All Systems Aligned' : c6 ? 'Scanning…' : 'Watching') + '</span></div>' +
      '<div class="eye2-scanpills">' + ok(c1) + t1 + '</span></span>' + ok(c2) + t2 + '</span></span>' + ok(c3) + t3 + '</span></span>' + ok(c4) + t4 + '</span></span>' + ok(c5) + t5 + '</span></span>' + ok(c6) + t6 + '</span></span>' + ok(c7) + t7 + '</span></span>' + ok(c8) + t8 + '</span></span>' + ok(c9) + t9 + '</span></span></div></div>';
  }
  function allMarketsHTML() {
    if (!G.uni || !G.uni.uni) return '';
    var app = [], ex = [];
    G.uni.uni.forEach(function (u) { (u.feed === 'extra' ? ex : app).push(u); });
    function chips(L2, extra) { return L2.map(function (u) { return '<button type="button" class="eye-mkChip' + (u.sym === G.sym ? ' on' : '') + '" data-eysym="' + esc(u.sym) + '">' + esc(u.sym) + (extra ? '<i>EXTRA</i>' : '') + '</button>'; }).join(''); }
    return '<div class="alk"><i></i>ALL MARKETS · <em>' + G.uni.total + '</em></div><div class="gt-card"><div class="hd">EVERY MARKET THE EYE SCANS</div><div class="sub">App markets plus extra instruments not on the app. Tap any market — the lock above stays one decision.</div><div class="eye-mkLab">APP MARKETS · ' + app.length + '</div><div class="eye-mkGrid">' + chips(app, false) + '</div><div class="eye-mkLab">EXTRA FEED · ' + ex.length + '</div><div class="eye-mkGrid">' + chips(ex, true) + '</div></div>';
  }
  function render() {
    var el = page(); if (!el) return; css();
    if (!G.balTried) { G.balTried = 1; try { loadBal(); } catch (e) { } }
    var _sy = 0, _msy = 0, _mn = null; try { _sy = window.scrollY || 0; _mn = document.querySelector('main'); _msy = _mn ? (_mn.scrollTop || 0) : 0; } catch (e) { }
    /* v2.3.86 owner Dec28: "make the eye to have same interface with Anubis" — page rebuilt in Anubis's exact order (checked the app first):
       medallion hero+hud → YOUR MARKET input → verdict (stacked) → evidence → scan-board proof → triple-gaze (scales slot) → hall of words →
       ONE watching board (found · all markets · finished) → forward tracker (win-history slot) → balance strip → market chips → how. */
    var h = heroHTML();
    h += '<div class="alk"><i></i>YOUR MARKET</div>' + pickHTML() +
      '<div class="eye2-autorow"><button type="button" class="eye-autoPill' + (G.auto ? ' on' : '') + '" data-eyauto="1"><i></i>' + (G.auto ? 'AUTO-LIVE ON' : 'AUTO OFF') + '</button><span id="eyeAutoStat" class="eye-autoStat"></span></div>';
    if (G.busy) h += busyHTML();
    if (G.err) h += '<div class="gt-err">' + esc(G.err) + '</div>';
    h += '<div class="eye2-duo">' + stableForSymHTML() + resWatchHTML() + '</div>';
    if (G.res && !G.busy) h += resHTML(G.res);
    h += checkboardHTML();
    h += gazeCardHTML();
    h += speaksHTML();
    h += watchHTML();
    h += forwardBoardHTML();   /* mounted at last — defined and loaded since v2.3.75 but never rendered; takes Anubis's win-history slot */
    h += '<div class="eye2-strip"><span class="eye2-stripL"><span style="color:#ffcf3f;font-size:17px;font-weight:900">\u25b2</span><span><small>Account Balance</small><b id="eyeBal">' + esc(balTxt()) + '</b></span></span><span class="eye2-stripC">SENTINEL PRIME<small>TRADE \u00b7 ANALYSE \u00b7 WIN</small></span><span class="eye2-stripR">' + IC.check + '<span><small>Status</small><b>Online</b></span></span></div>';
    h += allMarketsHTML();   /* v2.3.82 owner Dec28: every watched market as tappable chips (app markets + extra feed) — display matches the watch */
    h += howHTML(); // discipline notes last
    el.innerHTML = h;
    var sel = el.querySelector('#eyeSym');
    if (sel && G.uni && symList().indexOf(G.sym) < 0) G.sym = sel.value;
    updAutoStat();
    updTicker();   /* v2.3.86: refill hero ticker pill on every render (innerHTML rebuild wipes it) */
    eyeCountUp(el);
    try { if (_sy && window.scrollTo) window.scrollTo(0, _sy); if (_mn && _msy && _mn.scrollTop !== _msy) _mn.scrollTop = _msy; } catch (e) { }
  }

  function bind(el) {
    if (el.__eyeBound) return; el.__eyeBound = 1;
    el.addEventListener('click', function (ev) {
      var go = ev.target.closest && ev.target.closest('[data-eyego]');
      if (go) { hunt(); return; }
      var wt = ev.target.closest && ev.target.closest('[data-eywatch]');
      if (wt) { G.sym = wt.getAttribute('data-eywatch'); G.userPickAt = Date.now(); var wtf = wt.getAttribute('data-eytf'); if (wtf && TFS.some(function (x) { return x[0] === wtf; })) G.tf = wtf; try { localStorage.setItem('eyeofra.sym', G.sym); localStorage.setItem('eyeofra.tf', G.tf); } catch (e) { } render(); if (G.auto && window.EYECORE) hunt(true); return; }
      var au = ev.target.closest && ev.target.closest('[data-eyauto]');
      if (au) { G.auto = !G.auto; try { localStorage.setItem('eyeofra.auto', G.auto ? '1' : '0'); } catch (e) { } render(); if (G.auto && window.EYECORE) hunt(true); return; }
      var tfb = ev.target.closest && ev.target.closest('[data-etf]');
      if (tfb) { G.tf = tfb.getAttribute('data-etf'); try { localStorage.setItem('eyeofra.tf', G.tf); } catch (e) { } render(); if (G.auto && window.EYECORE) hunt(true); return; }
      var syb = ev.target.closest && ev.target.closest('[data-eysym]');
      if (syb) { G.sym = syb.getAttribute('data-eysym'); G.userPickAt = Date.now(); try { localStorage.setItem('eyeofra.sym', G.sym); } catch (e) { } render(); if (G.auto && window.EYECORE) hunt(true); return; }
      var thb = ev.target.closest && ev.target.closest('[data-eth]');
      if (thb) { try { localStorage.setItem('eyeofra.theme', thb.getAttribute('data-eth')); } catch (e) { } paint(el); paint(document.getElementById('eyeOrb')); render(); }
    });
    el.addEventListener('change', function (ev) {
      if (ev.target && ev.target.id === 'eyeSym') { G.sym = ev.target.value; G.userPickAt = Date.now(); try { localStorage.setItem('eyeofra.sym', G.sym); } catch (e) { } if (G.auto && window.EYECORE) hunt(true); }
    });
  }

  window.EYEOFRA = { open: openEye, hunt: hunt };
  (function hookGo() { var f = window.PRIME_GO; if (typeof f !== 'function') { setTimeout(hookGo, 400); return; } if (f._eye) return;
    var g = function (k, o) { if (k === 'eye') { try { openEye(); } catch (e) { } return 'eye'; } return f.apply(this, arguments); }; g._eye = true; window.PRIME_GO = g; })();
  function autoDue() {
    if (!G.auto || G.busy) return false;
    var failWait = G.err && (!G.res || G.res.sym !== G.sym || G.res.tf !== G.tf);   /* v2.3.76: a failed hunt retries by itself in 30s, not after the full cadence */
    if (G.lastTry && Date.now() - G.lastTry < (failWait ? 30000 : (AUTO_MS[G.tf] || 180000))) return false;
    if (!G.res || G.res.sym !== G.sym || G.res.tf !== G.tf) return true;
    return Date.now() - G.res.at >= (AUTO_MS[G.tf] || 180000);
  }
  function updAutoStat() {
    var el = document.getElementById('eyeAutoStat'); if (!el) return;
    var t;
    if (!G.auto) t = 'AUTO OFF - tap the pill to switch the Eye on';
    else if (G.busy) t = 'AUTO-LIVE - reading every candle...';
    else if (G.res) { var wait = (AUTO_MS[G.tf] || 180000) - (Date.now() - G.res.at); t = 'AUTO-LIVE - last hunt ' + new Date(G.res.at).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', second: '2-digit' }) + (wait > 0 ? ' - next in ' + Math.ceil(wait / 1000) + 's' : ' - due now'); }
    else if (G.err) t = 'AUTO-LIVE - retrying by itself...';
    else t = 'AUTO-LIVE - starting...';
    var _hrL = (new Date().getUTCHours() + 1) % 24;   /* v2.3.88: Eye session gate 8:00–22:00 Lagos (server-enforced locks) */
    if ((_hrL < 8 || _hrL >= 22) && G.auto) t += ' · locks paused until 8:00am Lagos (tested hours)';
    if (el.textContent !== t) el.textContent = t;
  }
  function tick() { try { try { var _isEye = curTab() === 'eye'; document.body.classList.toggle('eye4gold', _isEye); var _mn = document.querySelector('main'); if (_mn) { _mn.style.backgroundImage = _isEye ? 'url(/eye4-bg.jpg)' : ''; _mn.style.backgroundSize = _isEye ? '100% 100%' : ''; _mn.style.backgroundColor = _isEye ? '#caa53d' : ''; } var _ep = document.getElementById('eyePage'); if (_ep && _isEye) { _ep.style.backgroundImage = 'url(/eye4-bg.jpg)'; _ep.style.backgroundSize = '100% 100%'; _ep.style.backgroundColor = '#caa53d'; } } catch (e) { } if (!canEye()) return; var ok = css(); home(); page(); if (curTab() === 'eye') { var e = document.getElementById('eyePage'); if (e && (!ok || !e.innerHTML)) render(); if (!document.hidden && window.EYECORE && autoDue()) { hunt(true); return; } updAutoStat(); updTicker(); if (!G.uni && !G.uniBusy) loadUni(); if (Date.now() - (G.stableAt || 0) > 45000) loadStable(); if (Date.now() - (G.fndsAt || 0) > 45000) loadFinds(); if (Date.now() - (G.fwdAt || 0) > 60000) loadForward(); } else if (G.auto && window.EYECORE && !document.hidden && autoDue()) { hunt(true); }   /* v2.3.76: background scans keep running on every tab when due, like Anubis watch polling — not just once at load */ } catch (e) { console.error('[eyeofra]', e); } }
  setTimeout(tick, 700); setInterval(tick, 2500);
  document.addEventListener('visibilitychange', function () { try { if (!document.hidden && G.auto && window.EYECORE && curTab() === 'eye' && !G.busy) hunt(true); } catch (e) { } });   /* v2.3.76: coming back to the app with the Eye open scans fresh at once, like Anubis loadWatch(true) on visible */
})();
