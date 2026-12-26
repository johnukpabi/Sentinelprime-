/* v2.3.62 👁️ EYE OF RA — the candle-pattern hunter (research only, its own page, same interface as ANUBIS).
   Live hunt: closed candles from /api/market → 21 named patterns (eyeofra-core.js) × one-per-family
   confluence (trend · momentum · volatility · ADX regime). Proof: candle-by-candle backtest sheet
   (eyeofra-data.js, from tools/eyeofra-backtest.js). Research only — liveDeploymentAllowed=false. */
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>\"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;' }[c]; }); };
  var SD = function (d) { return d > 0 ? 'BUY' : d < 0 ? 'SELL' : 'NEUTRAL'; };
  var fx = function (v, dp) { return v == null || !isFinite(v) ? '—' : (+v).toFixed(dp == null ? 5 : dp); };
  var pretty = function (p) { return String(p || '').replace(/([a-z])([A-Z])/g, '$1 $2').toUpperCase(); };
  var IC = { hammer: '🔨', invertedHammer: '🔨', hangingMan: '🪓', shootingStar: '☄️', bullishEngulfing: '🌊', bearishEngulfing: '🌊', bullishHarami: '🌱', bearishHarami: '🍂', piercingLine: '🗡️', darkCloudCover: '🌑', morningStar: '🌅', eveningStar: '🌆', threeWhiteSoldiers: '🪖', threeBlackCrows: '🐦‍⬛', dragonflyDoji: '🪰', gravestoneDoji: '🪦', longLeggedDoji: '🦵', marubozuBullish: '🚀', marubozuBearish: '🔻', tweezersBottom: '📍', tweezersTop: '📍' };
  function own() { try { return !!(ME && ME.owner); } catch (e) { return false; } }
  function isV() { try { return !!(ME && ME.viewer); } catch (e) { return false; } }
  function canEye() { return own() || isV(); }   /* same seats as Anubis: owner + code viewers */
  function curTab() { try { return tab; } catch (e) { return ''; } }
  function dpFor(price) { var a = Math.abs(price || 0); return a >= 100 ? 2 : a >= 10 ? 3 : a >= 1 ? 4 : 5; }
  function lag(t) { return new Date(t).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); }

  var FALLBACK = ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD', 'EURGBP', 'EURJPY', 'GBPJPY', 'AUDJPY', 'CADJPY', 'CHFJPY', 'EURCAD', 'GBPCAD', 'EURAUD', 'GBPAUD', 'AUDNZD', 'NZDJPY', 'XAUUSD', 'XAGUSD', 'XPTUSD', 'XPDUSD', 'USOIL', 'UKOIL', 'NATGAS', 'BTCUSD', 'ETHUSD', 'SOLUSD', 'NAS100', 'SPX500', 'US30', 'UK100', 'GER40', 'JP225'];
  var TFS = [['5m', '5 MIN'], ['15m', '15 MIN'], ['1h', '1 HOUR'], ['4h', '4 HOUR']];
  function symList() {
    try { if (typeof SNAP !== 'undefined' && SNAP && SNAP.markets) { var k = Object.keys(SNAP.markets); if (k.length) return k.sort(); } } catch (e) { }
    return FALLBACK;
  }

  var G = { sym: 'EURUSD', tf: '4h', busy: false, err: '', res: null, hist: [] };
  try { var s0 = localStorage.getItem('eyeofra.sym'); if (s0) G.sym = s0; var t0 = localStorage.getItem('eyeofra.tf'); if (TFS.some(function (x) { return x[0] === t0; })) G.tf = t0; } catch (e) { }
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
    '#eyePage .gt-hero{position:relative;overflow:hidden}',
    '#eyePage .eye-glyph{position:absolute;right:2px;top:50%;transform:translateY(-50%);font-size:104px;line-height:1;filter:drop-shadow(0 0 22px rgba(var(--glow),.65));pointer-events:none}',
    '#eyePage select.eye-sym{width:100%;padding:12px;border-radius:12px;background:var(--card2);color:var(--tx);border:1.3px solid var(--line);font:700 15px Inter,system-ui,sans-serif;margin:2px 0 8px}',
    '#eyePage .eye-ck{margin-top:8px;display:flex;flex-direction:column;gap:6px}',
    '#eyePage .eye-ck div{display:flex;justify-content:space-between;gap:10px;border:1px solid var(--line);background:var(--card2);border-radius:10px;padding:8px 11px;font-size:12.5px}',
    '#eyePage .eye-ck b{color:var(--hl)}#eyePage .eye-ck span{font-weight:800}',
    '#eyePage .eye-ck .ok{color:#2bf07a}#eyePage .eye-ck .no{color:#ff5a5a}#eyePage .eye-ck .na{color:var(--mu)}',
    '#eyeHome{margin:10px 10px 0}#eyeHome button{position:relative;overflow:hidden;width:100%;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:18px;border:1.8px solid #e8b72c;background:radial-gradient(80% 140% at 100% 50%,rgba(232,183,44,.3),transparent 60%),linear-gradient(90deg,#0c0a05,#020202);box-shadow:0 0 22px rgba(232,183,44,.3);cursor:pointer;text-align:left}',
    '#eyeHome .eye-ic{flex:0 0 54px;width:54px;height:54px;border-radius:50%;border:2px solid #e8b72c;display:flex;align-items:center;justify-content:center;font-size:28px;background:#0c0a05}',
    '#eyeHome b{display:block;font:900 16px/1.1 Inter,system-ui;color:#ffe9a8}#eyeHome .eye-sub{display:block;margin-top:3px;font:600 11.5px/1.3 Inter,system-ui;color:#cfc4a8}#eyeHome i{margin-left:auto;font-style:normal;font:900 20px Inter,system-ui;color:#f2c94c}'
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
    var o = document.getElementById('eyeOrb');
    if (!o || o.parentNode !== ew) {
      if (o) o.remove();
      o = document.createElement('div'); o.id = 'eyeOrb'; o.className = 'alv';
      o.innerHTML = '<div class="pil"></div><div class="m"><div class="rg"></div><div class="ph"><span style="font-size:30px;line-height:1">👁️</span><div class="al-eye"></div></div><div class="ob"></div><div class="ob o2"></div></div><u>EYE OF RA</u><small><i></i><span>21 PATTERNS · LIVE HUNT</span></small>';
      o.addEventListener('click', function (ev) { ev.stopPropagation(); openEye(); });
      var anb = document.getElementById('anbOrb');
      if (anb && anb.parentNode === ew && anb.nextSibling) ew.insertBefore(o, anb.nextSibling); else ew.insertBefore(o, ew.firstChild);
    }
    paint(o);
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
      e.innerHTML = '<button type="button"><span class="eye-ic">👁️</span><div><b>👁️ EYE OF RA</b><span class="eye-sub">The candle-pattern hunter · every candle read at its close · patterns + confluence</span></div><i>›</i></button>';
      e.querySelector('button').onclick = function () { openEye(); }; }
    var anchor = document.getElementById('goatHome') || document.getElementById('pxHome');
    if (anchor && anchor.parentNode === m && e.nextSibling !== anchor.nextSibling) m.insertBefore(e, anchor.nextSibling);
    else if (!anchor && e.parentNode !== m) m.insertBefore(e, m.firstChild);
  }
  function openEye() { css(); page(); render(); if (typeof window.setTab === 'function') window.setTab('eye'); }

  /* ── the live hunt ── */
  function atr14(bars) {
    var n = bars.length; if (n < 2) return null; var s = 0, c = 0;
    for (var i = Math.max(1, n - 14); i < n; i++) { var b = bars[i], p = bars[i - 1]; s += Math.max(b.h - b.l, Math.abs(b.h - p.c), Math.abs(b.l - p.c)); c++; }
    return c ? s / c : null;
  }
  function hunt() {
    if (G.busy) return;
    if (!window.EYECORE) { G.err = 'Eye core is still loading — tap again in a second.'; render(); return; }
    G.busy = true; G.err = ''; render();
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
      G.hist.unshift({ sym: G.sym, tf: G.tf, verdict: best && best.conf.pass ? 'SIGNAL' : dets.length ? 'WAIT' : 'NONE', pattern: best ? best.pattern : '', at: Date.now() });
      saveHist();
    }).catch(function (e) { G.err = 'The Eye could not read that chart: ' + (e && e.message ? e.message : 'network'); })
      .finally(function () { G.busy = false; render(); });
  }

  /* ── page sections (Anubis layout: hero → hunt → verdict → proof → how → colours) ── */
  function heroHTML() {
    return '<div class="gt-hero"><div class="k">SENTINEL PRIME · THE ALL-SEEING HUNTER</div><h1>EYE OF RA</h1>' +
      '<p>Every candle, read the moment it closes. 21 candlestick patterns hunted live, then confirmed by one tool per family — trend, momentum, volatility. Patterns alone are coin-flips; the Eye never trades on sight alone.</p>' +
      '<button type="button" class="tw" data-eyego="1">👁️ START THE HUNT</button><div class="eye-glyph">👁️</div></div>';
  }
  function pickHTML() {
    var syms = symList(), cur = syms.indexOf(G.sym) >= 0 ? G.sym : syms[0];
    return '<select class="eye-sym" id="eyeSym">' + syms.map(function (s) { return '<option value="' + esc(s) + '"' + (s === cur ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select>' +
      '<div class="gt-sty">' + TFS.map(function (x) { return '<button type="button" class="' + (G.tf === x[0] ? 'on' : '') + '" data-etf="' + x[0] + '"><b>' + x[1] + '</b><span>' + (x[0] === '4h' ? 'pattern home' : 'closed bars') + '</span></button>'; }).join('') + '</div>';
  }
  function busyHTML() { return '<div class="gt-busy gt-xr"><div class="gt-xo"><span style="font-size:44px;line-height:1">👁️</span><i></i></div><b>The Eye is reading every candle</b><span>21 patterns · confluence families · closed bars only</span></div>'; }
  function famRow(label, v, yes, no) {
    if (v == null) return '<div><b>' + label + '</b><span class="na">— not enough data</span></div>';
    return '<div><b>' + label + '</b><span class="' + (v ? 'ok' : 'no') + '">' + (v ? '✓ ' + yes : '✗ ' + no) + '</span></div>';
  }
  function resHTML(r) {
    var h = '', best = r.best, pct = best ? Math.round(best.conf.score / 3 * 100) : 0;
    var col = best && best.conf.pass ? '#2bf07a' : best ? '#e8b72c' : '#6b5a2a';
    var ring = '<div class="gt-ring" style="background:conic-gradient(' + col + ' ' + pct * 3.6 + 'deg,#1a170f 0)"><div><b>' + (best ? pct + '%' : '—') + '</b><small>CONFLUENCE</small></div></div>';
    var pill = best ? '<span class="gt-pill ' + (best.side > 0 ? 'b' : 's') + '">' + SD(best.side) + '</span>' : '';
    if (best && best.conf.pass) h += '<div class="gt-v goat">' + ring + '<div class="t"><i>👁️ EYE SIGNAL · FULL CONFLUENCE</i><b>' + pill + esc(r.sym) + ' · ' + esc(r.tf.toUpperCase()) + '</b><span>' + esc(pretty(best.pattern)) + ' confirmed by all three families. Research signal — the strict gate still decides any live trading.</span></div></div>';
    else if (best) {
      var miss = [];
      if (!best.conf.trend) miss.push('trend');
      if (!best.conf.momentum) miss.push('momentum');
      if (!best.conf.volatility) miss.push('volatility');
      h += '<div class="gt-v wait">' + ring + '<div class="t"><i>⏳ PATTERN SEEN · CONFLUENCE INCOMPLETE — WAIT</i><b>' + esc(r.sym) + ' · ' + esc(r.tf.toUpperCase()) + '</b><span>' + esc(pretty(best.pattern)) + ' is there, but the ' + esc(miss.join(' + ') || 'checks') + ' famil' + (miss.length === 1 ? 'y is' : 'ies are') + ' not aligned. The Eye waits.</span></div></div>';
    } else h += '<div class="gt-v no98">' + ring + '<div class="t"><i>👁️ NO PATTERN</i><b>' + esc(r.sym) + ' · ' + esc(r.tf.toUpperCase()) + '</b><span>No candlestick pattern on the last 40 closed candles.</span></div></div>';

    if (best && r.lv) {
      var dp = dpFor(r.lv.entry);
      h += '<div class="gt-card"><div class="hd">🎯 RESEARCH LEVELS · ' + esc(r.sym) + '</div><div class="sub">' + esc(pretty(best.pattern)) + ' closed ' + lag(r.lv.patT) + ' (Lagos) · invalidation at the pattern extreme + 0.12 ATR · 1R target · research only</div>' +
        '<div class="gt-lv"><span><small>ENTRY · LAST CLOSE</small>' + fx(r.lv.entry, dp) + '</span><span class="r"><small>STOP</small>' + fx(r.lv.inv, dp) + '</span><span class="g"><small>TARGET · 1R</small>' + fx(r.lv.tgt, dp) + '</span></div></div>';
    }
    if (best) {
      var cf = best.conf;
      h += '<div class="gt-card"><div class="hd">📜 THE EYE\'S CHECKLIST</div><div class="eye-ck">' +
        '<div><b>Pattern</b><span>' + esc(pretty(best.pattern)) + ' · ' + SD(best.side) + ' · strength ' + Math.round(best.strength * 100) + '%</span></div>' +
        famRow('Trend family (EMA50 / ADX-DI)', cf.trend, 'aligned', 'against') +
        famRow('Momentum family (RSI·MACD once)', cf.momentum, 'turning', 'not yet') +
        famRow('Volatility family (Bollinger %B)', cf.volatility, 'room to run', 'at the band') +
        '<div><b>Regime (ADX)</b><span class="' + (cf.trending ? 'ok' : 'na') + '">ADX ' + (cf.adx == null ? '—' : cf.adx) + (cf.trending ? ' · trending — trend tools work' : ' · ranging — trend tools are weak here') + '</span></div>' +
        '</div></div>';
    }
    if (r.list && r.list.length > 1) h += '<div class="gt-card gt-hist"><div class="hd">👁️ ALSO SEEN · LAST 40 CLOSED CANDLES</div>' + r.list.slice(0, 8).map(function (d) {
      return '<div><span>' + (d.side > 0 ? '▲' : '▼') + ' ' + esc(pretty(d.pattern)) + '</span><span>' + SD(d.side) + '</span><span>confluence ' + d.conf.score + '/3</span><span>' + (d.conf.pass ? '<b style="color:#2bf07a">FULL ✓</b>' : 'partial') + '</span><em>' + d.ago + ' candle' + (d.ago === 1 ? '' : 's') + ' ago</em></div>';
    }).join('') + '</div>';
    h += '<div class="gt-tip">Hunted at ' + new Date(r.at).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit' }) + ' · ' + r.bars + ' closed candles read · research only</div>';
    return h;
  }
  function proofHTML() {
    var D = null; try { D = window.EYE_DATA; } catch (e) { }
    var h = '<div class="gt-h"><b>2</b>CANDLE-BY-CANDLE PROOF</div>';
    if (!D || !D.symbols || !D.symbols.length) { h += '<div class="gt-card"><div class="hd">📊 THE BACKTEST SHEET</div><div class="sub">Loading the candle-by-candle backtest… every bar judged at its close, patterns raw vs with confluence, sealed plans replayed stop-first under triple costs.</div></div>'; return h; }
    var rows = [];
    D.symbols.forEach(function (s) { (s.top || []).forEach(function (r) { if (r.closed >= 15) rows.push({ sym: s.symbol, tf: s.tf, pattern: r.pattern, mode: r.mode, closed: r.closed, winRate: r.winRate, expTRIPLE: r.expTRIPLE }); }); });
    rows.sort(function (a, b) { return (b.expTRIPLE || 0) - (a.expTRIPLE || 0); });
    var top = rows.slice(0, 4);
    if (top.length) h += '<div class="gt-eng">' + top.map(function (r, i) {
      var win = r.winRate == null ? '—' : (r.winRate * 100).toFixed(1) + '%';
      var ex = r.expTRIPLE == null ? '—' : (r.expTRIPLE >= 0 ? '+' : '') + r.expTRIPLE.toFixed(3) + 'R';
      return '<div class="' + (i === 0 ? 'best' : '') + '"><i>' + (IC[r.pattern] || '👁️') + '</i><b>' + esc(pretty(r.pattern)) + ' · ' + esc(r.mode.toUpperCase()) + '</b><em>' + win + '</em><small>EXPECTANCY ' + ex + ' TRIPLE COST · n=' + r.closed + '</small><span>' + esc(r.sym) + ' ' + esc(r.tf) + ' · candle-by-candle, sealed 1R plans</span></div>';
    }).join('') + '</div>';
    if (D.club && D.club.length) h += '<div class="gt-card"><div class="hd">🏆 THE 100.00% CLUB · FROZEN TEST</div><div class="sub">' + D.clubTotal + ' combos at 100.00% win on untouched test data (' + D.candidatesTested + ' tried, ' + D.club20plus + ' with 20+ test trades) · biggest test samples · research only — the strict gate still decides live trading.</div><div class="eye-ck">' + D.club.slice(0, 6).map(function (c) {
      var ex2 = c.testExpTRIPLE == null ? '—' : (c.testExpTRIPLE >= 0 ? '+' : '') + (+c.testExpTRIPLE).toFixed(3) + 'R';
      return '<div><b>' + esc(c.symbol) + ' ' + esc(c.tf) + ' · ' + esc(pretty(c.pattern)) + ' ' + esc(String(c.mode).toUpperCase()) + ' ' + c.planR + 'R</b><span class="ok">' + c.testClosed + '/' + c.testClosed + ' test · exp TRIPLE ' + ex2 + '</span></div>';
    }).join('') + '</div></div>';
    h += '<div class="gt-card"><div class="hd">🏆 THE FROZEN 100% RULE — EVERY-BAR TRUTH</div><div class="sub">USOIL 1D · zone-distance rule frozen from the 40-year hunt (13/13 = 100% on its purged test split). Replayed on EVERY bar candle-by-candle over the whole history:</div>' +
      '<div class="eye-ck"><div><b>All-history sequential</b><span>151 trades · 140 won · 11 lost</span></div>' +
      '<div><b>Win rate</b><span class="ok">92.7%</span></div>' +
      '<div><b>Expectancy</b><span>BASE +0.019R · TRIPLE −0.030R</span></div></div>' +
      '<div class="sub" style="margin-top:8px">A win-rate monster with a thin 0.5R target — at triple costs the edge is gone. That is why the gate, not the win%, decides. Full sheet: tools/eyeofra-backtest.md</div></div>';
    return h;
  }
  function howHTML() {
    return '<div class="gt-h"><b>3</b>HOW THE EYE SEES</div><div class="gt-card gt-why"><div class="hd">📜 THE DISCIPLINE</div><ol>' +
      '<li><b>Patterns alone are coin-flips.</b> Large studies (57 patterns, millions of candles) find no pattern that beats chance after costs. The Eye therefore never fires on a pattern by itself.</li>' +
      '<li><b>One tool per family.</b> Trend (EMA50 / ADX direction) + momentum (RSI and MACD counted ONCE — they are the same data) + volatility (Bollinger %B location). All three must agree.</li>' +
      '<li><b>Regime first.</b> ADX above 20 = a real trend, tools work. Below 20 = ranging; trend signals are stood down.</li>' +
      '<li><b>Proven candle-by-candle.</b> Every closed bar is judged as it closes; plans are sealed the instant they form and replayed stop-first under BASE / DOUBLE / TRIPLE costs before anything is believed.</li>' +
      '<li><b>Research only.</b> liveDeploymentAllowed = false. The strict gate (98%+ win, 4+ years, 40+ trades, positive triple-cost expectancy) has not been passed — the Eye advises, it never trades for you.</li>' +
      '</ol></div>';
  }
  function thmHTML() { var cur = thmKey(); return '<div class="gt-h"><b>4</b>EYE COLOURS</div><div class="gt-thm">' + Object.keys(THM).map(function (k) { var t = THM[k];
    return '<button type="button" class="' + (k === cur ? 'on' : '') + '" data-eth="' + k + '"><i style="background:conic-gradient(' + t.ac + ' 0 25%,' + t.ac2 + ' 0 50%,' + t.bg2 + ' 0 75%,' + t.ac + ' 0)"></i><b>' + t.n + '</b></button>'; }).join('') + '</div>'; }

  function render() {
    var el = page(); if (!el) return; css();
    var h = heroHTML();
    h += '<div class="gt-h"><b>1</b>THE LIVE HUNT</div>' + pickHTML() +
      '<button type="button" class="gt-go" data-eyego="1"' + (G.busy ? ' disabled' : '') + '>' + (G.busy ? '<span class="gt-spin">◐</span> READING EVERY CANDLE…' : '👁️ HUNT THIS CHART') + '</button>' +
      '<div class="gt-tip">Closed candles only — the last pattern must be confirmed by trend, momentum and volatility together.</div>';
    if (G.busy) h += busyHTML();
    if (G.err) h += '<div class="gt-err">⚠️ ' + esc(G.err) + '</div>';
    if (G.res && !G.busy) h += resHTML(G.res);
    h += proofHTML();
    h += howHTML();
    if (G.hist.length) h += '<div class="gt-h"><b>🕘</b>RECENT HUNTS</div><div class="gt-card gt-hist">' + G.hist.slice(0, 8).map(function (x) {
      return '<div><span>' + (x.verdict === 'SIGNAL' ? '👁️' : x.verdict === 'WAIT' ? '⏳' : '—') + ' ' + esc(x.sym) + ' ' + esc(String(x.tf || '').toUpperCase()) + '</span><span>' + esc(x.verdict) + '</span><span>' + esc(pretty(x.pattern)) + '</span><em>' + lag(x.at) + '</em></div>'; }).join('') + '</div>';
    h += thmHTML();
    el.innerHTML = h;
    var sel = el.querySelector('#eyeSym');
    if (sel && symList().indexOf(G.sym) < 0) G.sym = sel.value;
  }

  function bind(el) {
    if (el.__eyeBound) return; el.__eyeBound = 1;
    el.addEventListener('click', function (ev) {
      var go = ev.target.closest && ev.target.closest('[data-eyego]');
      if (go) { hunt(); return; }
      var tfb = ev.target.closest && ev.target.closest('[data-etf]');
      if (tfb) { G.tf = tfb.getAttribute('data-etf'); try { localStorage.setItem('eyeofra.tf', G.tf); } catch (e) { } render(); return; }
      var thb = ev.target.closest && ev.target.closest('[data-eth]');
      if (thb) { try { localStorage.setItem('eyeofra.theme', thb.getAttribute('data-eth')); } catch (e) { } paint(el); paint(document.getElementById('eyeOrb')); render(); }
    });
    el.addEventListener('change', function (ev) {
      if (ev.target && ev.target.id === 'eyeSym') { G.sym = ev.target.value; try { localStorage.setItem('eyeofra.sym', G.sym); } catch (e) { } }
    });
  }

  window.EYEOFRA = { open: openEye, hunt: hunt };
  (function hookGo() { var f = window.PRIME_GO; if (typeof f !== 'function') { setTimeout(hookGo, 400); return; } if (f._eye) return;
    var g = function (k, o) { if (k === 'eye') { try { openEye(); } catch (e) { } return 'eye'; } return f.apply(this, arguments); }; g._eye = true; window.PRIME_GO = g; })();
  function tick() { try { if (!canEye()) return; var ok = css(); home(); page(); if (curTab() === 'eye') { var e = document.getElementById('eyePage'); if (e && (!ok || !e.innerHTML)) render(); } } catch (e) { console.error('[eyeofra]', e); } }
  setTimeout(tick, 700); setInterval(tick, 2500);
})();
