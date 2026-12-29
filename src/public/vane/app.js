/* VANE SENTINEL client - LIVE desk.
   Connects to the server SSE stream (/api/stream). Ticks arrive continuously;
   the forming candle, overlays (EMA 9/21, SMA 50, Bands, VWAP), the tabbed
   RSI/MACD/Stochastic panel and the tape read all recompute on the live slice.
   Design language follows the Vane indicator desk: symbol tabs, overlay pills,
   per-indicator read cards and an Offer<->Bid vote meter. No lookahead. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const IND = window.VaneIndicators;

  const FEATURE_TABS = ['NVDA', 'AAPL', 'SPX', 'GOLD', 'BTC', 'EURUSD'];
  const SHORT = { GOLD: 'XAU', EURUSD: 'EUR' };
  const IND_HELP = {
    rsi: 'RSI 14. Above 70 is stretched. Below 30 is washed out.',
    macd: 'MACD 12/26/9. Above signal leans bid, below leans offer.',
    stoch: 'Stochastic 14/3. Above 80 stretched, below 20 washed out.'
  };

  let meta = null;
  let selected = 'BTC';
  let tf = '1m';
  let indTab = 'rsi';
  let selMeta = null;
  let candles = [];
  let summaries = {};
  let rows = {};
  let hoverIdx = null;
  let lastSlice = null, lastInd = null, geom = null;
  let ticksReceived = 0, lastTickAt = 0, pageStart = Date.now();
  let renderRaf = null, sparkRaf = null;
  const pendingSparks = new Set();
  let pollTimer = null, es = null;

  /* v2.3.101 review filters (owner: build all three phases) — closed-bar signals, 2-bar hysteresis, agreement gate, freshness/expiry, HTF+session+news gates, cost-aware risk floors. */
  const TF_MS = { '5s': 5000, '15s': 15000, '1m': 60000, '5m': 300000, '15m': 900000, '1H': 3600000 };
  const EXPIRY_BARS = { '5s': 120, '15s': 80, '1m': 60, '5m': 32, '15m': 32, '1H': 24 };
  const RISK_FLOOR = { BTC: 0.0005, ETH: 0.0005, SOL: 0.0005, EURUSD: 0.0008, GBPUSD: 0.0008, USDJPY: 0.0008, GOLD: 0.0008, NVDA: 0.0008, AAPL: 0.0008, SPX: 0.0008, INDEX: 0.0008 };
  const COST_RT = { BTC: 0.0020, ETH: 0.0020, SOL: 0.0020, EURUSD: 0.0002, GBPUSD: 0.0003, USDJPY: 0.0003, GOLD: 0.0003, NVDA: 0.0006, AAPL: 0.0006, SPX: 0.0004, INDEX: 0.0004 };   /* v2.3.102 round-trip cost table (mirrors tools/vane-backtest.py) */
  const HTF_MAP = { '5s': '1m', '15s': '1m', '1m': '15m', '5m': '15m', '15m': '1H', '1H': '4H' };
  const HTF2_MAP = { '5s': '15m', '15s': '15m', '1m': '1H', '5m': '1H', '15m': null, '1H': null };
  const filt = { lastClosedT: 0, streak: 0, rawDir: '', newsTimes: [], htf: { ready: false, key: '', longOk: false, shortOk: false } };
  function lagosMins() { try { const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Africa/Lagos' })); return d.getHours() * 60 + d.getMinutes(); } catch (e) { const d = new Date(); return ((d.getUTCHours() + 1) % 24) * 60 + d.getUTCMinutes(); } }
  function inSession(sym) { const m = lagosMins(); if (sym === 'NVDA' || sym === 'AAPL' || sym === 'SPX' || sym === 'INDEX') return m >= 930 && m < 1350; return m >= 480 && m < 1320; }
  function agg4H(bars) { const out = []; for (let i = 0; i + 3 < bars.length; i += 4) { const g = bars.slice(i, i + 4); out.push({ t: g[0].t, o: g[0].o, h: Math.max(g[0].h, g[1].h, g[2].h, g[3].h), l: Math.min(g[0].l, g[1].l, g[2].l, g[3].l), c: g[3].c, v: (g[0].v || 0) + (g[1].v || 0) + (g[2].v || 0) + (g[3].v || 0) }); } return out; }
  function htfBias(bars) { const a = (bars || []).slice(0, -1); if (a.length < 30) return 0; const ind = IND.compute(a); const i = a.length - 1; const e21 = IND.valAt(ind.ema21, i); if (e21 == null) return 0; const s50 = IND.valAt(ind.sma50, i); let v = a[i].c > e21 ? 1 : -1; if (s50 != null) v += a[i].c > s50 ? 1 : -1; return v; }
  function fetchHtf() {
    const key = selected + '|' + tf;
    const one = k => {
      if (!k) return Promise.resolve(null);
      const realTf = k === '4H' ? '1H' : k;
      return fetch('/api/vane/candles?symbol=' + encodeURIComponent(selected) + '&tf=' + realTf, { cache: 'no-store' })
        .then(r => r.ok ? r.json() : null)
        .then(d => { if (!d || !d.candles) return 0; const a = k === '4H' ? agg4H(d.candles) : d.candles; return htfBias(a); })
        .catch(() => 0);
    };
    Promise.all([one(HTF_MAP[tf]), one(HTF2_MAP[tf])]).then(([b1, b2]) => {
      if (selected + '|' + tf !== key) return;
      const need2 = b2 !== null;
      filt.htf = { ready: true, key, longOk: b1 > 0 && (!need2 || b2 > 0), shortOk: b1 < 0 && (!need2 || b2 < 0) };
      render();
    });
  }
  function fetchNews() {
    fetch('/api/news', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(d => {
      if (!d) return; const times = [];
      const scan = arr => { for (const it of arr || []) { const hi = /high/i.test(String(it.imp || it.impact || it.level || '')); let t = +(it.ts || it.t || it.time || 0); if (t && t < 1e12) t *= 1000; if (hi && t) times.push(t); } };
      scan(d.items); scan(d.calendar); scan(d.next);
      filt.newsTimes = times;
    }).catch(() => {});
  }
  function seedFilters() {
    try {
      const closed = candles.slice(0, -1); if (closed.length < 60) return;
      let streak = 0, rawDir = '';
      for (let k = Math.max(59, closed.length - 8); k < closed.length; k++) {
        const slice = closed.slice(0, k + 1); const rd = tapeRead(slice, IND.compute(slice));
        const d = rd.score >= 0.4 ? 'LONG' : rd.score <= -0.4 ? 'SHORT' : '';
        if (d) { if (d === rawDir) streak++; else { rawDir = d; streak = 1; } } else { rawDir = ''; streak = 0; }
      }
      filt.rawDir = rawDir; filt.streak = streak; filt.lastClosedT = closed[closed.length - 1].t;
    } catch (e) {}
  }

  function fmt(v, dpn) {
    if (v == null || !isFinite(v)) return '—';
    return Number(v).toLocaleString(undefined, { minimumFractionDigits: dpn, maximumFractionDigits: dpn });
  }
  function dp() { return selMeta ? selMeta.dp : 2; }
  function fmtTime(t) {
    const d = new Date(t);
    const p = n => String(n).padStart(2, '0');
    return (tf === '5s' || tf === '15s')
      ? p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()) + ':' + p(d.getUTCSeconds())
      : p(d.getUTCHours()) + ':' + p(d.getUTCMinutes());
  }
  function ovOn(id) { const el = $(id); return !el || el.classList.contains('on'); }

  /* ---------------- watchlist + symbol tabs ---------------- */
  function buildWatch() {
    const box = $('watchList');
    box.innerHTML = '';
    rows = {};
    for (const inst of meta.instruments) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'wrow' + (inst.id === selected ? ' active' : '');
      row.innerHTML =
        '<span class="wsym"><b><span class="wdot"></span>' + inst.id + '</b>' +
        '<small><span class="wsrc ' + inst.source + '">' + (inst.source === 'real' ? 'REAL' : 'PAPER') + '</span></small></span>' +
        '<canvas class="wspark"></canvas>' +
        '<span class="wprice"><b class="wpr">—</b><span class="wchg">—</span></span>';
      row.addEventListener('click', () => selectSymbol(inst.id));
      box.appendChild(row);
      rows[inst.id] = {
        row,
        dotEl: row.querySelector('.wdot'),
        sparkCv: row.querySelector('.wspark'),
        priceEl: row.querySelector('.wpr'),
        chgEl: row.querySelector('.wchg'),
        flashTo: null
      };
    }
    $('watchCount').textContent = '· ' + meta.instruments.length + ' streaming';
    buildSymTabs();
  }

  function buildSymTabs() {
    const box = $('symTabs');
    box.innerHTML = '';
    for (const id of FEATURE_TABS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'symtab' + (id === selected ? ' active' : '');
      b.dataset.sym = id;
      b.textContent = SHORT[id] || id;
      b.addEventListener('click', () => selectSymbol(id));
      box.appendChild(b);
    }
  }

  function drawSpark(cv, arr, up) {
    if (!cv) return;
    const r = cv.getBoundingClientRect();
    if (r.width < 4) return;
    const d = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(r.width * d);
    cv.height = Math.round(r.height * d);
    const x = cv.getContext('2d');
    x.setTransform(d, 0, 0, d, 0, 0);
    x.clearRect(0, 0, r.width, r.height);
    if (!arr || arr.length < 2) return;
    let mn = Math.min(...arr), mx = Math.max(...arr);
    if (mn === mx) { mn -= 1; mx += 1; }
    const pad = 2;
    const X = i => pad + i * (r.width - 2 * pad) / (arr.length - 1);
    const Y = v => pad + (mx - v) / (mx - mn) * (r.height - 2 * pad);
    x.strokeStyle = up ? '#2fd598' : '#fb5e7a';
    x.lineWidth = 1.6;
    x.beginPath();
    arr.forEach((v, i) => { if (i === 0) x.moveTo(X(i), Y(v)); else x.lineTo(X(i), Y(v)); });
    x.stroke();
  }

  function updateRow(s) {
    const r = rows[s.id];
    if (!r) return;
    r.priceEl.textContent = fmt(s.price, s.dp);
    if (s.dir > 0) r.priceEl.style.color = '#2fd598';
    else if (s.dir < 0) r.priceEl.style.color = '#fb5e7a';
    clearTimeout(r.flashTo);
    r.flashTo = setTimeout(() => { r.priceEl.style.color = ''; }, 500);
    const chg = s.change || 0;
    r.chgEl.textContent = (chg >= 0 ? '+' : '') + chg.toFixed(2) + '%';
    r.chgEl.className = 'wchg ' + (chg >= 0 ? 'up' : 'dn');
    r.dotEl.style.background = s.lean > 0.25 ? '#2fd598' : s.lean < -0.25 ? '#fb5e7a' : '#d4af37';
    r.dotEl.style.boxShadow = '0 0 7px ' + (s.lean > 0.25 ? '#2fd598' : s.lean < -0.25 ? '#fb5e7a' : '#d4af37');
    pendingSparks.add(s.id);
    if (!sparkRaf) sparkRaf = requestAnimationFrame(drawPendingSparks);
  }
  function drawPendingSparks() {
    sparkRaf = null;
    pendingSparks.forEach(id => {
      const s = summaries[id], r = rows[id];
      if (s && r) drawSpark(r.sparkCv, s.spark, (s.spark[s.spark.length - 1] || 0) >= (s.spark[0] || 0));
    });
    pendingSparks.clear();
  }
  function applySummaries(list) {
    for (const s of list || []) { summaries[s.id] = s; updateRow(s); }
  }

  /* ---------------- candles ---------------- */
  function loadCandles(symbol, tfKey, silent) {
    return fetch('/api/vane/candles?symbol=' + encodeURIComponent(symbol) + '&tf=' + encodeURIComponent(tfKey), { cache: 'no-store' })
      .then(r => { if (!r.ok) throw new Error('candles HTTP ' + r.status); return r.json(); })
      .then(d => {
        if (symbol !== selected || tfKey !== tf) return;
        selMeta = { label: d.label, source: d.source, dp: d.dp };
        candles = d.candles || [];
        hoverIdx = null;
        filt.lastClosedT = 0; filt.streak = 0; filt.rawDir = ''; filt.htf = { ready: false, key: '', longOk: false, shortOk: false };
        seedFilters();
        $('chartTitle').textContent = d.label;
        $('sourcePill').textContent = !(d.candles || []).length ? 'NO DATA — REAL FEED DOWN' : d.feed ? ('REAL · ' + String(d.feed).toUpperCase() + (d.stale ? ' · STALE' : '')) : (d.source === 'real' ? 'REAL MARKET DATA' : 'PAPER LIVE ENGINE');
        $('chartSub').textContent = (d.feed ? ('Streaming ' + d.feed + ' prints · ') : (d.source === 'real' ? 'Streaming real prints · ' : 'Streaming live paper ticks · ')) +
          tfKey + ' · ' + candles.length + ' candles · times UTC';
        render();
        fetchHtf();
      })
      .catch(e => { if (!silent) $('chartSub').textContent = 'Live candles failed: ' + (e.message || e); });
  }

  function selectSymbol(id) {
    if (id === selected && candles.length) return;
    selected = id;
    for (const k in rows) rows[k].row.classList.toggle('active', k === id);
    document.querySelectorAll('.symtab').forEach(b => b.classList.toggle('active', b.dataset.sym === id));
    loadCandles(selected, tf);
  }

  /* ---------------- stream ---------------- */
  function setConn(mode, text) {
    const pill = $('connPill');
    pill.classList.toggle('warn', mode === 'warn');
    pill.classList.toggle('bad', mode === 'bad');
    $('connText').textContent = text;
    $('lsStream').textContent = text.toLowerCase();
  }
  function connectStream() {
    try { es = new EventSource('/api/vane/stream'); } catch (e) { startPolling(); return; }
    es.addEventListener('open', () => setConn('', 'LIVE'));
    es.addEventListener('snapshot', ev => {
      try {
        const d = JSON.parse(ev.data);
        if (d.meta && !meta) { meta = d.meta; buildWatch(); }
        applySummaries(d.summaries);
      } catch (e) {}
    });
    es.addEventListener('tick', ev => {
      let d;
      try { d = JSON.parse(ev.data); } catch (e) { return; }
      ticksReceived++;
      lastTickAt = Date.now();
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
      setConn('', 'LIVE');
      if (d.summary) { summaries[d.symbol] = d.summary; updateRow(d.summary); }
      if (d.symbol === selected && d.candle && d.candle[tf] && candles.length) {
        const nc = d.candle[tf];
        const last = candles[candles.length - 1];
        if (nc.t === last.t) Object.assign(last, nc);
        else if (nc.t > last.t) {
          candles.push(nc);
          if (candles.length > 240) candles.shift();
          if (hoverIdx != null && hoverIdx > candles.length - 1) hoverIdx = candles.length - 1;
        }
        scheduleRender();
      }
    });
    es.onerror = () => { setConn('warn', 'RECONNECTING'); };
  }
  function startPolling() {
    if (pollTimer) return;
    setConn('warn', 'POLLING');
    pollTimer = setInterval(() => {
      fetch('/api/vane/summary', { cache: 'no-store' })
        .then(r => r.json())
        .then(d => { applySummaries(d.summaries); ticksReceived++; lastTickAt = Date.now(); })
        .catch(() => {});
      loadCandles(selected, tf, true);
    }, 2500);
  }
  setInterval(() => {
    if (lastTickAt && Date.now() - lastTickAt > 7000 && document.visibilityState === 'visible') startPolling();
  }, 3000);

  /* ---------------- chart drawing ---------------- */
  function ctxOf(cv) {
    const r = cv.getBoundingClientRect();
    const d = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.max(1, Math.round(r.width * d));
    cv.height = Math.max(1, Math.round(r.height * d));
    const x = cv.getContext('2d');
    x.setTransform(d, 0, 0, d, 0, 0);
    return { x, w: r.width, h: r.height };
  }
  function polyline(x, arr, X, Y, color, width, dash) {
    x.save();
    x.strokeStyle = color;
    x.lineWidth = width || 1.6;
    x.setLineDash(dash || []);
    x.beginPath();
    let started = false;
    for (let i = 0; i < arr.length; i++) {
      if (arr[i] == null) { started = false; continue; }
      const px = X(i), py = Y(arr[i]);
      if (!started) { x.moveTo(px, py); started = true; } else x.lineTo(px, py);
    }
    x.stroke();
    x.restore();
  }

  function drawPrice(a, ind, levels) {
    const cv = $('priceChart');
    const { x, w, h } = ctxOf(cv);
    x.clearRect(0, 0, w, h);
    if (a.length < 2) return;

    const pad = { l: 12, r: 80, t: 16, b: 26 };
    const plotW = w - pad.l - pad.r, plotH = h - pad.t - pad.b;
    geom = { padL: pad.l, plotW, n: a.length };
    let min = Infinity, max = -Infinity;
    a.forEach(k => { min = Math.min(min, k.l); max = Math.max(max, k.h); });
    const include = [];
    if (ovOn('ovBands')) include.push(ind.up, ind.dn);
    if (ovOn('ovEMA9')) include.push(ind.ema9);
    if (ovOn('ovEMA21')) include.push(ind.ema21);
    if (ovOn('ovSMA50')) include.push(ind.sma50);
    if (ovOn('ovVWAP')) include.push(ind.vwap);
    include.forEach(arr => arr.forEach(v => { if (v != null) { min = Math.min(min, v); max = Math.max(max, v); } }));
if (levels && levels.dir && levels.dir !== 'NEUTRAL') {
      [levels.tp1, levels.tp2, levels.tp3, levels.stop].forEach(v => { if (v != null) { min = Math.min(min, v); max = Math.max(max, v); } });
    }
    const span = (max - min) || 1;
    min -= span * 0.07; max += span * 0.07;

    const X = i => pad.l + i * plotW / Math.max(1, a.length - 1);
    const Y = v => pad.t + (max - v) / (max - min) * plotH;
    const step = plotW / Math.max(1, a.length - 1);

    x.font = '11px Inter, system-ui, sans-serif';
    for (let g = 0; g <= 4; g++) {
      const v = min + (max - min) * g / 4;
      const y = Y(v);
      x.strokeStyle = 'rgba(148,163,184,.13)';
      x.beginPath(); x.moveTo(pad.l, y); x.lineTo(w - pad.r, y); x.stroke();
      x.fillStyle = '#8b98ad';
      x.fillText(fmt(v, dp()), w - pad.r + 8, y + 4);
    }
    const labelEvery = Math.max(1, Math.ceil(a.length / 6));
    x.fillStyle = '#8b98ad';
    for (let i = 0; i < a.length; i += labelEvery) x.fillText(fmtTime(a[i].t), X(i) - 14, h - 8);

    const vmax = Math.max(...a.map(k => k.v || 0), 1e-9);
    const volH = plotH * 0.13, volBase = pad.t + plotH;
    const vbw = Math.max(1.5, step * 0.62);
    for (let i = 0; i < a.length; i++) {
      const k = a[i];
      const vh = (k.v || 0) / vmax * volH;
      x.fillStyle = k.c >= k.o ? 'rgba(47,213,152,.30)' : 'rgba(251,94,122,.30)';
      x.fillRect(X(i) - vbw / 2, volBase - vh, vbw, vh);
    }

    if (ovOn('ovBands')) {
      const first = ind.up.findIndex(v => v != null);
      if (first >= 0) {
        x.save();
        x.beginPath();
        for (let i = first; i < a.length; i++) if (ind.up[i] != null) x.lineTo(X(i), Y(ind.up[i]));
        for (let i = a.length - 1; i >= first; i--) if (ind.dn[i] != null) x.lineTo(X(i), Y(ind.dn[i]));
        x.closePath();
        x.fillStyle = 'rgba(203,213,225,.05)';
        x.fill();
        x.restore();
        polyline(x, ind.up, X, Y, 'rgba(165,180,200,.75)', 1.2, [5, 4]);
        polyline(x, ind.dn, X, Y, 'rgba(165,180,200,.75)', 1.2, [5, 4]);
      }
    }

    const bw = Math.max(2, step * 0.62);
    for (let i = 0; i < a.length; i++) {
      const k = a[i];
      const up = k.c >= k.o;
      const col = up ? '#2fd598' : '#fb5e7a';
      const cx = X(i);
      x.strokeStyle = col;
      x.fillStyle = col;
      x.beginPath(); x.moveTo(cx, Y(k.h)); x.lineTo(cx, Y(k.l)); x.stroke();
      const y1 = Y(Math.max(k.o, k.c)), y2 = Y(Math.min(k.o, k.c));
      x.fillRect(cx - bw / 2, y1, bw, Math.max(1.5, y2 - y1));
    }

    if (ovOn('ovEMA9')) polyline(x, ind.ema9, X, Y, '#f4d67a', 1.9);
    if (ovOn('ovEMA21')) polyline(x, ind.ema21, X, Y, '#e8eef8', 1.6);
    if (ovOn('ovSMA50')) polyline(x, ind.sma50, X, Y, '#fb923c', 1.8);
    if (ovOn('ovVWAP')) polyline(x, ind.vwap, X, Y, '#38bdf8', 1.6, [6, 4]);

    const last = a[a.length - 1];
    const upLast = last.c >= last.o;
    x.save();
    x.strokeStyle = 'rgba(232,238,248,.4)';
    x.setLineDash([4, 4]);
    x.beginPath(); x.moveTo(pad.l, Y(last.c)); x.lineTo(w - pad.r, Y(last.c)); x.stroke();
    x.restore();
    const tagY = clamp(Y(last.c), pad.t + 9, pad.t + plotH - 9);
    x.fillStyle = upLast ? '#0f7a55' : '#b02a44';
    x.beginPath();
    if (x.roundRect) x.roundRect(w - pad.r + 4, tagY - 9, pad.r - 8, 18, 5); else x.rect(w - pad.r + 4, tagY - 9, pad.r - 8, 18);
    x.fill();
    x.fillStyle = '#fff';
    x.font = 'bold 11px Inter, system-ui, sans-serif';
    x.textAlign = 'center';
    x.fillText(fmt(last.c, dp()), w - pad.r + 4 + (pad.r - 8) / 2, tagY + 4);
    x.textAlign = 'left';

if (levels && levels.dir && levels.dir !== 'NEUTRAL') {
      const lvRowsDraw = [
        { v: levels.tp3, t: 'TP3', col: '#2fd598' },
        { v: levels.tp2, t: 'TP2', col: '#2fd598' },
        { v: levels.tp1, t: 'TP1', col: '#2fd598' },
        { v: levels.entry, t: 'ENTRY', col: '#f4d67a' },
        { v: levels.stop, t: 'SL', col: '#fb5e7a' }
      ];
      x.font = 'bold 10.5px Inter, system-ui, sans-serif';
      lvRowsDraw.forEach(L => {
        if (L.v == null || L.v < min || L.v > max) return;
        const y = Y(L.v);
        x.save();
        x.strokeStyle = L.col; x.globalAlpha = L.t === 'ENTRY' ? 0.9 : 0.65;
        x.setLineDash(L.t === 'ENTRY' ? [2, 3] : [7, 5]);
        x.beginPath(); x.moveTo(pad.l, y); x.lineTo(w - pad.r, y); x.stroke();
        x.restore();
        const pp = (L.v - levels.entry) / levels.entry * 100;
        x.fillStyle = L.col;
        x.fillText(L.t + ' ' + fmt(L.v, dp()) + ' (' + (pp >= 0 ? '+' : '') + pp.toFixed(2) + '%)', pad.l + 8, y - 5);
      });
    }

    if (hoverIdx != null && hoverIdx >= 0 && hoverIdx < a.length) {
      const hx = X(hoverIdx);
      x.save();
      x.strokeStyle = 'rgba(244,214,122,.55)';
      x.setLineDash([3, 3]);
      x.beginPath(); x.moveTo(hx, pad.t); x.lineTo(hx, pad.t + plotH); x.stroke();
      x.setLineDash([]);
      x.strokeStyle = 'rgba(244,214,122,.3)';
      x.beginPath(); x.moveTo(pad.l, Y(a[hoverIdx].c)); x.lineTo(w - pad.r, Y(a[hoverIdx].c)); x.stroke();
      x.fillStyle = '#f4d67a';
      x.beginPath(); x.arc(hx, Y(a[hoverIdx].c), 3.5, 0, Math.PI * 2); x.fill();
      x.restore();
    }
  }

  function drawOsc(cv, series, levels) {
    const { x, w, h } = ctxOf(cv);
    x.clearRect(0, 0, w, h);
    const pad = { l: 10, r: 54, t: 10, b: 16 };
    let min = Infinity, max = -Infinity;
    series.forEach(s => s.data.forEach(v => { if (v != null) { min = Math.min(min, v); max = Math.max(max, v); } }));
    (levels || []).forEach(v => { min = Math.min(min, v); max = Math.max(max, v); });
    if (series.some(s => s.type === 'bar')) { min = Math.min(min, 0); max = Math.max(max, 0); }
    if (!isFinite(min)) return;
    const p = (max - min) * 0.14 || 1;
    min -= p; max += p;
    const n = series[0].data.length;
    const X = i => pad.l + i * (w - pad.l - pad.r) / Math.max(1, n - 1);
    const Y = v => pad.t + (max - v) / (max - min) * (h - pad.t - pad.b);
    x.font = '11px Inter, system-ui, sans-serif';
    x.fillStyle = '#8b98ad';
    x.fillText(fmt(max, Math.abs(max) < 5 ? 2 : 0), w - pad.r + 7, pad.t + 4);
    x.fillText(fmt(min, Math.abs(max) < 5 ? 2 : 0), w - pad.r + 7, h - pad.b + 4);
    (levels || []).concat(series.some(s => s.type === 'bar') ? [0] : []).forEach(v => {
      x.save();
      x.strokeStyle = 'rgba(148,163,184,.2)';
      x.setLineDash([4, 4]);
      x.beginPath(); x.moveTo(pad.l, Y(v)); x.lineTo(w - pad.r, Y(v)); x.stroke();
      x.restore();
    });
    const bw = Math.max(1.5, (w - pad.l - pad.r) / Math.max(1, n - 1) * 0.62);
    series.filter(s => s.type === 'bar').forEach(s => {
      for (let i = 0; i < n; i++) {
        const v = s.data[i];
        if (v == null) continue;
        x.fillStyle = v >= 0 ? 'rgba(47,213,152,.7)' : 'rgba(251,94,122,.7)';
        const y0 = Y(0), y1 = Y(v);
        x.fillRect(X(i) - bw / 2, Math.min(y0, y1), bw, Math.max(1, Math.abs(y1 - y0)));
      }
    });
    series.filter(s => s.type === 'line').forEach(s => polyline(x, s.data, X, Y, s.color, s.width, s.dash));
  }

  /* ---------------- tape read (Offer <-> Bid votes) ---------------- */
  function tapeRead(a, ind) {
    const i = a.length - 1;
    const c = a[i].c;
    let score = 0, bidVotes = 0, totalVotes = 0;
    const sentences = [];
    const vote = pts => { totalVotes++; if (pts > 0.05) bidVotes++; };

    const e9 = IND.valAt(ind.ema9, i), e21 = IND.valAt(ind.ema21, i);
    if (e9 != null && e21 != null) {
      const spread = (e9 - e21) / e21 * 100;
      const pts = clamp(spread * 140, -1.2, 1.2);
      score += pts; vote(pts);
      if (c > e21 && e9 > e21) sentences.push('The short trend is up. Price is above both averages, and the 9-period leads the 21.');
      else if (c < e21 && e9 < e21) sentences.push('The short trend is down. Price is below both averages, and the 9-period trails the 21.');
      else sentences.push('The 9 and 21 averages are tangled around price — no clean short trend yet.');
    }
    const s50 = IND.valAt(ind.sma50, i);
    if (s50 != null) {
      const p = (c - s50) / s50 * 100;
      const pts = clamp(p * 28, -1.1, 1.1);
      score += pts; vote(pts);
    }
    const vw = IND.valAt(ind.vwap, i);
    if (vw != null) {
      const p = (c - vw) / vw * 100;
      const pts = clamp(p * 35, -1.2, 1.2);
      score += pts; vote(pts);
    }
    const hNow = IND.valAt(ind.hist, i), hPrev = IND.valAt(ind.hist, i - 1);
    const macdNow = IND.valAt(ind.macd, i), sigNow = IND.valAt(ind.signal, i);
    if (hNow != null && hPrev != null) {
      let pts;
      if (hNow > 0 && hNow >= hPrev) pts = 0.9;
      else if (hNow < 0 && hNow <= hPrev) pts = -0.9;
      else if (hNow > 0) pts = 0.45;
      else pts = -0.45;
      score += pts; vote(pts);
      if (macdNow != null && sigNow != null) {
        const narrowing = Math.abs(hNow) < Math.abs(hPrev);
        if (macdNow >= sigNow) sentences.push('MACD is above its signal' + (narrowing ? ', but the gap is narrowing.' : ', and the gap is widening.'));
        else sentences.push('MACD is below its signal' + (narrowing ? ', but the gap is narrowing.' : ', and the gap is widening.'));
      }
    }
    const r = IND.valAt(ind.rsi, i);
    if (r != null) {
      let pts = 0;
      if (r >= 55 && r <= 72) pts = 0.7;
      else if (r <= 45 && r >= 28) pts = -0.7;
      else if (r > 75) pts = 0.3;
      else if (r < 25) pts = -0.3;
      score += pts; vote(pts);
      if (r > 70) sentences.push('RSI is stretched, above 70.');
      else if (r < 30) sentences.push('RSI is washed out, below 30.');
      else if (r >= 55) sentences.push('RSI is firming above 55.');
      else if (r <= 45) sentences.push('RSI is softening below 45.');
      else sentences.push('RSI is neutral in the middle.');
    }
    const k = IND.valAt(ind.stochK, i), d = IND.valAt(ind.stochD, i), kPrev = IND.valAt(ind.stochK, i - 1);
    if (k != null && d != null && kPrev != null) {
      let pts = 0;
      if (k > d && k >= kPrev) pts = 0.55;
      else if (k < d && k <= kPrev) pts = -0.55;
      score += pts; vote(pts);
    }
    const upB = IND.valAt(ind.up, i), dnB = IND.valAt(ind.dn, i);
    if (upB != null && dnB != null && upB !== dnB) {
      const pctB = (c - dnB) / (upB - dnB);
      if (pctB > 0.85) sentences.push('Price is walking the upper Bollinger band.');
      else if (pctB < 0.15) sentences.push('Price is walking the lower Bollinger band.');
    }

    score = clamp(score, -5, 5);
    let label, color;
    if (score >= 3) { label = 'Strong bid'; color = '#2fd598'; }
    else if (score >= 1.2) { label = 'Bid'; color = '#2fd598'; }
    else if (score > 0.4) { label = 'Slight bid'; color = '#6ee7b7'; }
    else if (score <= -3) { label = 'Strong offer'; color = '#fb5e7a'; }
    else if (score <= -1.2) { label = 'Offer'; color = '#fb5e7a'; }
    else if (score < -0.4) { label = 'Slight offer'; color = '#fda4af'; }
    else { label = 'Mixed'; color = '#f4d67a'; }

    if (score >= 1.2) sentences.push('Taken together, the tape leans toward buyers.');
    else if (score > 0.4) sentences.push('Taken together, the tape leans slightly toward buyers.');
    else if (score <= -1.2) sentences.push('Taken together, the tape leans toward sellers.');
    else if (score < -0.4) sentences.push('Taken together, the tape leans slightly toward sellers.');
    else sentences.push('Taken together, the tape is mixed — stand aside and observe.');

    return { score, label, color, bidVotes, totalVotes, text: sentences.join(' ') };
  }

  function readCard(title, big, sub, cls) {
    return '<div class="rcard"><small>' + title + '</small><b class="' + (cls || '') + '">' + big + '</b><span>' + sub + '</span></div>';
  }
  function buildCards(a, ind) {
    const i = a.length - 1, c = a[i].c;
    const e9 = IND.valAt(ind.ema9, i), e21 = IND.valAt(ind.ema21, i);
    const s50 = IND.valAt(ind.sma50, i), vw = IND.valAt(ind.vwap, i);
    const r = IND.valAt(ind.rsi, i);
    const macd = IND.valAt(ind.macd, i), sig = IND.valAt(ind.signal, i), hist = IND.valAt(ind.hist, i);
    const k = IND.valAt(ind.stochK, i), d = IND.valAt(ind.stochD, i);
    const warm = 'warming up';
    const cards = [
      readCard('EMA 9 / 21',
        e9 == null || e21 == null ? '—' : (e9 >= e21 ? 'Fast above' : 'Fast below'),
        e9 == null || e21 == null ? warm : fmt(e9, dp()) + ' / ' + fmt(e21, dp()),
        e9 == null || e21 == null ? 'neu' : (e9 >= e21 ? 'pos' : 'neg')),
      readCard('SMA 50',
        s50 == null ? '—' : (c >= s50 ? 'Above' : 'Below'),
        s50 == null ? warm : fmt(s50, dp()),
        s50 == null ? 'neu' : (c >= s50 ? 'pos' : 'neg')),
      readCard('RSI 14',
        r == null ? '—' : r.toFixed(1),
        r == null ? warm : (r > 70 ? 'Stretched' : r < 30 ? 'Washed out' : r >= 55 ? 'Firming up' : r <= 45 ? 'Softening' : 'Neutral zone'),
        r == null ? 'neu' : (r > 70 ? 'pos' : r < 30 ? 'neg' : 'neu')),
      readCard('MACD',
        hist == null ? '—' : (hist >= 0 ? '+' : '') + hist.toFixed(dp() > 2 ? 5 : 2),
        macd == null || sig == null ? warm : (macd >= sig ? 'Above signal' : 'Below signal'),
        macd == null || sig == null ? 'neu' : (macd >= sig ? 'pos' : 'neg')),
      readCard('Stoch 14',
        k == null ? '—' : k.toFixed(1),
        k == null || d == null ? warm : (k >= d ? '%K over %D ' + d.toFixed(1) : '%K under %D ' + d.toFixed(1)),
        k == null || d == null ? 'neu' : (k >= d ? 'pos' : 'neg')),
      readCard('VWAP',
        vw == null ? '—' : (c >= vw ? 'Above' : 'Below'),
        vw == null ? warm : fmt(vw, dp()),
        vw == null ? 'neu' : (c >= vw ? 'pos' : 'neg'))
    ];
    return cards.join('');
  }

  /* ---------------- live TP levels ---------------- */
  function computeLevels(aFull, aClosed, ind, rd) {
    if (!aClosed || !aClosed.length || !ind || ind.atr == null || !isFinite(ind.atr)) return null;
    const ci = aClosed.length - 1;
    const entry = aClosed[ci].c;
    const floor = RISK_FLOOR[selected] || 0.0005;
    const rawDir0 = rd.score >= 0.4 ? 'LONG' : rd.score <= -0.4 ? 'SHORT' : '';
    let risk = Math.max(ind.atr, entry * floor);
    { const sw = aClosed.slice(-50);   /* v2.3.104: 50-bar swing (owner: still close) */
      if (rawDir0 && sw.length >= 50) {
        const rawRisk = rawDir0 === 'LONG' ? entry - (Math.min(...sw.map(x => x.l)) - 0.25 * ind.atr) : (Math.max(...sw.map(x => x.h)) + 0.25 * ind.atr) - entry;
        risk = Math.min(Math.max(rawRisk, ind.atr, entry * floor), entry * 0.02);
      } }   /* v2.3.103 swing stop: beyond 50-bar extreme + 0.25ATR buffer, min ATR/floor, cap 2% (owner: stop very close; tools/vane-stop-test.py S3) */
    const form = aFull[aFull.length - 1];
    const ms = TF_MS[tf] || 60000;
    const entryT = aClosed[ci].t + ms;
    const base = { entry, risk, form, entryT, expiresAt: entryT + (EXPIRY_BARS[tf] || 60) * ms, score: rd.score, bidVotes: rd.bidVotes, totalVotes: rd.totalVotes };
    const rawDir = rawDir0;
    if (aClosed[ci].t !== filt.lastClosedT) {
      filt.lastClosedT = aClosed[ci].t;
      if (rawDir && rawDir === filt.rawDir) filt.streak++;
      else { filt.rawDir = rawDir; filt.streak = rawDir ? 1 : 0; }
    }
    if (!rawDir) return { ...base, dir: 'NEUTRAL', reason: 'Mixed tape on the last CLOSED bar' };
    if (filt.streak < 2) return { ...base, dir: 'NEUTRAL', reason: 'Needs 2 closed bars the same way — this is bar ' + filt.streak };
    const agree = rawDir === 'LONG' ? rd.bidVotes : (rd.totalVotes - rd.bidVotes);
    if (Math.abs(rd.score) < 1.2 || agree < 4) return { ...base, dir: 'NEUTRAL', reason: 'Weak agreement — score ' + rd.score.toFixed(2) + ', ' + agree + '/' + rd.totalVotes + ' votes (need 1.20+ and 4+)' };
    const rsiV = IND.lastVal(ind.rsi);
    if (rawDir === 'LONG' && rsiV != null && rsiV > 75) return { ...base, dir: 'NEUTRAL', reason: 'RSI ' + rsiV.toFixed(0) + ' stretched — no fresh LONG' };
    if (rawDir === 'SHORT' && rsiV != null && rsiV < 25) return { ...base, dir: 'NEUTRAL', reason: 'RSI ' + rsiV.toFixed(0) + ' washed out — no fresh SHORT' };
    if (!inSession(selected)) return { ...base, dir: 'NEUTRAL', reason: 'Outside session hours for ' + selected + ' (Lagos clock)' };
    if (filt.newsTimes && filt.newsTimes.some(t => Math.abs(Date.now() - t) <= 900000)) return { ...base, dir: 'NEUTRAL', reason: 'High-impact news within 15 minutes — stand aside' };
    const sumNow = summaries[selected];
    if (sumNow && sumNow.spreadPct != null && entry > 0) { const spAmt = entry * sumNow.spreadPct / 100; if (spAmt > 0.25 * risk) return { ...base, dir: 'NEUTRAL', reason: 'Spread too wide vs risk — cost eats over 25% of R' }; }   /* v2.3.102 spread-aware gate */
    const h = filt.htf;
    if (!h || !h.ready || h.key !== (selected + '|' + tf)) return { ...base, dir: 'NEUTRAL', reason: 'Higher-timeframe check loading...' };
    if (rawDir === 'LONG' && !h.longOk) return { ...base, dir: 'NEUTRAL', reason: 'Against the higher-timeframe trend — no LONG' };
    if (rawDir === 'SHORT' && !h.shortOk) return { ...base, dir: 'NEUTRAL', reason: 'Against the higher-timeframe trend — no SHORT' };
    if (rawDir === 'LONG') return { ...base, dir: 'LONG', stop: entry - risk, tp1: entry + risk, tp2: entry + 2 * risk, tp3: entry + 3 * risk, costR: entry * (COST_RT[selected] || 0.0005) / risk, shadow: { fill: entry - 0.5 * risk, stop: entry - risk, tp1: entry, riskFF: 0.5 * risk } };   /* v2.3.102: +costR + R1 pullback shadow */
    return { ...base, dir: 'SHORT', stop: entry + risk, tp1: entry - risk, tp2: entry - 2 * risk, tp3: entry - 3 * risk, costR: entry * (COST_RT[selected] || 0.0005) / risk, shadow: { fill: entry + 0.5 * risk, stop: entry + risk, tp1: entry, riskFF: 0.5 * risk } };   /* v2.3.102 */
  }
  function levRow(name, sub, price, pct, cls, hit) {
    const pctTxt = pct == null ? '' : (pct >= 0 ? '+' : '') + pct.toFixed(2) + '%';
    return '<div class="lrow"><span class="lk">' + name + (sub ? '<small>' + sub + '</small>' : '') + '</span><span style="text-align:right"><b class="' + cls + '">' + fmt(price, dp()) + (hit ? '<span class="hit">TOUCHED</span>' : '') + '</b>' + (pctTxt ? '<span class="ld ' + cls + '">' + pctTxt + '</span>' : '') + '</span></div>';
  }
  function updateLevelsBox(lv) {
    const dirEl = $('levDir'), rowsEl = $('levRows');
    if (!dirEl || !rowsEl) return;
    if (!lv) { dirEl.textContent = '—'; rowsEl.innerHTML = '<div class="lrow"><span class="lk">Warming up indicators…</span><b>—</b></div>'; return; }
    if (lv.dir === 'NEUTRAL' || !lv.stop) {
      dirEl.textContent = 'NO LEAN';
      dirEl.style.color = '#f4d67a';
      rowsEl.innerHTML = levRow('Entry ref', 'last CLOSED bar · R ' + fmt(lv.risk, dp()), lv.entry, null, 'en', false) +
        '<div class="lrow"><span class="lk">' + (lv.reason || 'No confirmed lean') + '<small>levels need 2 closed bars + 4/6 votes + trend/session/news OK</small></span><b>—</b></div>';
      return;
    }
    const long = lv.dir === 'LONG';
    const f = lv.form;
    const pctOf = v => (v - lv.entry) / lv.entry * 100;
    const favR = f ? (long ? (f.c - lv.entry) / lv.risk : (lv.entry - f.c) / lv.risk) : 0;
    const driftAbs = f ? Math.abs(f.c - lv.entry) / lv.risk : 0;
    let head = long ? 'LONG (BID)' : 'SHORT (OFFER)';
    let headCol = long ? '#2fd598' : '#fb5e7a';
    let dead = '';
    if (lv.expiresAt && Date.now() > lv.expiresAt) { dead = 'Time expired'; head = 'EXPIRED — WAIT NEW CLOSE'; headCol = '#f4d67a'; }
    else if (favR >= 1) { dead = 'TP1 already hit'; head = 'MISSED — TP1 ALREADY HIT'; headCol = '#f4d67a'; }
    else if (driftAbs > 0.35) { dead = 'Price drifted over 0.35R'; head = 'MISSED — WAIT NEW CLOSE'; headCol = '#f4d67a'; }
    dirEl.textContent = head;
    dirEl.style.color = headCol;
    const hitSL0 = long ? (f && f.l <= lv.stop) : (f && f.h >= lv.stop);
    const hitTP0 = v => long ? (f && f.h >= v) : (f && f.l <= v);
    const both = !!(hitSL0 && hitTP0(lv.tp1));
    const hitSL = dead ? false : hitSL0;
    const hitTP = v => dead ? false : (both ? false : hitTP0(v));
    rowsEl.innerHTML =
      levRow('Entry ref', 'last CLOSED bar · votes ' + (long ? lv.bidVotes : (lv.totalVotes - lv.bidVotes)) + '/' + lv.totalVotes, lv.entry, null, 'en', false) +
      levRow('Stop loss', '-1R - risk ' + fmt(lv.risk, dp()) + (both ? ' - stop-first tie' : ''), lv.stop, pctOf(lv.stop), 'sl', hitSL) +
      levRow('TP1', '+1R', lv.tp1, pctOf(lv.tp1), 'tp', hitTP(lv.tp1)) +
      levRow('TP2', '+2R', lv.tp2, pctOf(lv.tp2), 'tp', hitTP(lv.tp2)) +
      levRow('TP3', '+3R', lv.tp3, pctOf(lv.tp3), 'tp', hitTP(lv.tp3)) +
      (lv.shadow ? levRow('Pullback limit · shadow', '0.5R retracement - cancelled if +1R runs first', lv.shadow.fill, pctOf(lv.shadow.fill), 'en', false) : '') +
      (lv.costR != null ? '<div class="lrow"><span class="lk">Est. round-trip cost<small>approx ' + lv.costR.toFixed(2) + 'R at normal taker rates</small></span><b>—</b></div>' : '') +
      '<div class="lrow"><span class="lk">Levels expire<small>' + (dead || 'closed bars + session/news rules apply') + '</small></span><b>' + fmtTime(lv.expiresAt) + ' UTC</b></div>';
  }

  /* ---------------- render ---------------- */
  function updateReadout() {
    const el = $('hoverRead');
    if (!lastSlice || !lastSlice.length) { el.textContent = 'Waiting for live candles…'; return; }
    const i = hoverIdx != null && hoverIdx >= 0 && hoverIdx < lastSlice.length ? hoverIdx : lastSlice.length - 1;
    const k = lastSlice[i];
    const live = i === lastSlice.length - 1;
    const chg = k.o ? (k.c - k.o) / k.o * 100 : 0;
    let s = '<b>' + fmtTime(k.t) + ' UTC</b> · O ' + fmt(k.o, dp()) + ' · H ' + fmt(k.h, dp()) + ' · L ' + fmt(k.l, dp()) + ' · C <b>' + fmt(k.c, dp()) + '</b> · ' +
      '<span style="color:' + (chg >= 0 ? '#2fd598' : '#fb5e7a') + '">' + (chg >= 0 ? '+' : '') + chg.toFixed(2) + '%' + '</span>';
    if (lastInd) {
      const e9 = IND.valAt(lastInd.ema9, i), e21 = IND.valAt(lastInd.ema21, i);
      if (e9 != null) s += ' · EMA9 ' + fmt(e9, dp());
      if (e21 != null) s += ' · EMA21 ' + fmt(e21, dp());
    }
    s += live ? ' · <span style="color:#f4d67a">FORMING LIVE</span>' : '';
    el.innerHTML = s;
  }

  function render() {
    const a = candles;
    if (a.length < 2 || !selMeta) return;
    const ind = IND.compute(a);
    lastSlice = a; lastInd = ind;

    const aClosed = a.slice(0, -1);
    const indC = aClosed.length >= 2 ? IND.compute(aClosed) : ind;
    const rd0 = tapeRead(aClosed.length >= 2 ? aClosed : a, indC);
    const levels = computeLevels(a, aClosed, indC, rd0);
    drawPrice(a, ind, levels);

    const rsi = IND.lastVal(ind.rsi), k = IND.lastVal(ind.stochK), d = IND.lastVal(ind.stochD);
    const macd = IND.lastVal(ind.macd), sig = IND.lastVal(ind.signal), hist = IND.lastVal(ind.hist);
    if (indTab === 'rsi') {
      drawOsc($('indChart'), [{ data: ind.rsi, color: '#c084fc', width: 1.8, type: 'line' }], [30, 70]);
      $('indVal').textContent = rsi == null ? '' : rsi.toFixed(1);
    } else if (indTab === 'macd') {
      drawOsc($('indChart'), [
        { data: ind.hist, type: 'bar' },
        { data: ind.macd, color: '#38bdf8', width: 1.7, type: 'line' },
        { data: ind.signal, color: '#fb923c', width: 1.5, type: 'line' }
      ], []);
      $('indVal').textContent = hist == null ? '' : (hist >= 0 ? '+' : '') + hist.toFixed(dp() > 2 ? 5 : 2);
    } else {
      drawOsc($('indChart'), [
        { data: ind.stochK, color: '#38bdf8', width: 1.7, type: 'line' },
        { data: ind.stochD, color: '#fb923c', width: 1.5, type: 'line' }
      ], [20, 80]);
      $('indVal').textContent = k == null || d == null ? '' : k.toFixed(1) + ' · ' + d.toFixed(1);
    }

    const last = a[a.length - 1];
    const chg = (last.c - a[0].o) / a[0].o * 100;
    const hi = Math.max(...a.map(x => x.h));
    const lo = Math.min(...a.map(x => x.l));
    const vol = a.reduce((s, x) => s + (x.v || 0), 0) / a.length;
    const sum = summaries[selected];

    /* big session price block (Grok-style) */
    const sessPct = sum ? sum.change : chg;
    const sessAbs = sum ? sum.price - sum.price / (1 + sessPct / 100) : last.c - a[0].o;
    $('bigPrice').textContent = fmt(sum ? sum.price : last.c, dp());
    const bc1 = $('bigChg1');
    bc1.textContent = (sessAbs >= 0 ? '+' : '−') + fmt(Math.abs(sessAbs), dp()) + ' · ' + (sessPct >= 0 ? '+' : '') + sessPct.toFixed(2) + '% session';
    bc1.style.color = sessPct >= 0 ? '#2fd598' : '#fb5e7a';
    const i20 = Math.max(0, a.length - 21);
    const pct20 = a[i20].o ? (last.c - a[i20].o) / a[i20].o * 100 : 0;
    const bc2 = $('bigChg2');
    bc2.textContent = (pct20 >= 0 ? '+' : '') + pct20.toFixed(2) + '% 20-bar';
    bc2.style.color = pct20 >= 0 ? '#2fd598' : '#fb5e7a';

    $('tkPrice').textContent = fmt(sum ? sum.price : last.c, dp());
    $('tkChange').textContent = (chg >= 0 ? '+' : '') + chg.toFixed(2) + '%';
    $('tkChange').style.color = chg >= 0 ? '#2fd598' : '#fb5e7a';
    $('tkHigh').textContent = fmt(hi, dp());
    $('tkLow').textContent = fmt(lo, dp());
    $('tkAtr').textContent = fmt(ind.atr, dp());

    $('stats').innerHTML = [
      ['Last close', fmt(last.c, dp())],
      ['Visible change', (chg >= 0 ? '+' : '') + chg.toFixed(2) + '%'],
      ['High / Low', fmt(hi, dp()) + ' / ' + fmt(lo, dp())],
      ['Avg volume', Math.round(vol).toLocaleString()],
      ['ATR 14', fmt(ind.atr, dp())]
    ].map(([kk, v]) => '<div class="stat"><small>' + kk + '</small><b>' + v + '</b></div>').join('');

    const isOsc = name => name.indexOf('RSI') >= 0 || name.indexOf('Stochastic') >= 0;
    const rowsV = [
      ['EMA 9', IND.lastVal(ind.ema9)],
      ['EMA 21', IND.lastVal(ind.ema21)],
      ['SMA 50', IND.lastVal(ind.sma50)],
      ['VWAP', IND.lastVal(ind.vwap)],
      ['Bollinger upper', IND.lastVal(ind.up)],
      ['Bollinger lower', IND.lastVal(ind.dn)],
      ['RSI 14', rsi],
      ['MACD', macd],
      ['MACD signal', sig],
      ['MACD histogram', hist],
      ['Stochastic %K', k],
      ['Stochastic %D', d]
    ];
    $('values').innerHTML = rowsV.map(([name, v]) => {
      const txt = v == null ? '—' : (isOsc(name) ? Number(v).toFixed(1) : fmt(v, dp()));
      return '<div class="vrow"><dt>' + name + '</dt><dd>' + txt + '</dd></div>';
    }).join('');

    const rd = rd0;
    $('leanBig').textContent = rd.label;
    $('leanBig').style.color = rd.color;
    $('voteText').textContent = rd.totalVotes
      ? (rd.score < -0.4
          ? (rd.totalVotes - rd.bidVotes) + ' of ' + rd.totalVotes + ' lean offer'
          : rd.bidVotes + ' of ' + rd.totalVotes + ' lean bid')
      : '';
    $('readText').textContent = rd.text;
    $('scoreText').textContent = 'Lean score ' + (rd.score >= 0 ? '+' : '') + rd.score.toFixed(2) + ' / 5 · from last CLOSED bar - needs 2-bar confirm + 4/6 votes';
    $('scoreFill').style.width = ((rd.score + 5) / 10 * 100) + '%';
    $('scoreFill').style.background = rd.color;
    $('readCards').innerHTML = buildCards(aClosed.length >= 2 ? aClosed : a, indC);
    updateLevelsBox(levels);

    updateReadout();
  }
  function scheduleRender() {
    if (renderRaf) return;
    renderRaf = requestAnimationFrame(() => { renderRaf = null; render(); });
  }

  /* ---------------- events ---------------- */
  document.querySelectorAll('.tfbtn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.tf === tf) return;
      tf = btn.dataset.tf;
      document.querySelectorAll('.tfbtn').forEach(b => b.classList.toggle('active', b === btn));
      loadCandles(selected, tf);
    });
  });
  document.querySelectorAll('.ovpill').forEach(btn => {
    btn.addEventListener('click', () => { btn.classList.toggle('on'); render(); });
  });
  document.querySelectorAll('.indtab').forEach(btn => {
    btn.addEventListener('click', () => {
      indTab = btn.dataset.ind;
      document.querySelectorAll('.indtab').forEach(b => b.classList.toggle('active', b === btn));
      $('indHelp').textContent = IND_HELP[indTab] || '';
      render();
    });
  });

  const pc = $('priceChart');
  pc.addEventListener('mousemove', e => {
    if (!geom || !candles.length) return;
    const r = pc.getBoundingClientRect();
    const mx = e.clientX - r.left;
    const idx = clamp(Math.round((mx - geom.padL) / geom.plotW * (geom.n - 1)), 0, geom.n - 1);
    if (idx !== hoverIdx) { hoverIdx = idx; scheduleRender(); }
  });
  pc.addEventListener('mouseleave', () => { hoverIdx = null; scheduleRender(); });
  window.addEventListener('resize', scheduleRender);

  function tickClock() {
    try {
      $('clock').textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' Lagos';
    } catch (e) {}
    try {
      const lag = new Date(new Date().toLocaleString('en-US', { timeZone: 'Africa/Lagos' }));
      const lh = lag.getHours() + lag.getMinutes() / 60;
      const sess = $('headSess');
      if (sess) sess.textContent = (lh >= 14.5 && lh < 17.5) ? '● London + New York overlap' : lh >= 8 && lh < 14.5 ? '● London session' : lh >= 17.5 && lh < 22 ? '● New York session' : '● Thin hours';
    } catch (e) {}
    $('lsTicks').textContent = ticksReceived.toLocaleString();
    $('lsLast').textContent = lastTickAt ? new Date(lastTickAt).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—';
    const up = Math.floor((Date.now() - pageStart) / 1000);
    $('lsUptime').textContent = String(Math.floor(up / 60)).padStart(2, '0') + ':' + String(up % 60).padStart(2, '0');
  }
  setInterval(tickClock, 1000);
  tickClock();

  /* ---------------- forward proof panel (v2.3.102 server journal) ---------------- */
  function fmtR(v) { return v == null ? '—' : (v > 0 ? '+' : '') + (+v).toFixed(2) + 'R'; }
  /* v2.3.110 in-page instant alert (owner: not seeing spider alerts) - banner + beep + vibrate + Notification-if-granted whenever the spider's lastSignalAt advances */
  let lastSeenSignalAt = null, vaneAlertTimer = null, vaneAudioCtx = null;
  function vaneBeep() { try { vaneAudioCtx = vaneAudioCtx || new (window.AudioContext || window.webkitAudioContext)(); const o = vaneAudioCtx.createOscillator(), g = vaneAudioCtx.createGain(); o.frequency.value = 880; g.gain.value = 0.08; o.connect(g); g.connect(vaneAudioCtx.destination); o.start(); o.stop(vaneAudioCtx.currentTime + 0.25); } catch (e) {} }
  function vaneInstantAlert(sig) {
    const el = $('vaneAlert'); if (!el) return;
    const txt = '\u{1F4E1} VANE SIGNAL \u00B7 ' + (sig ? (sig.dir + ' ' + sig.sym + ' ' + sig.tf) : '') + ' \u2014 tap to dismiss';
    el.textContent = txt; el.style.display = '';
    try { if (navigator.vibrate) navigator.vibrate([120, 60, 120, 60, 200]); } catch (e) {}
    vaneBeep();
    try { if (window.Notification && Notification.permission === 'granted') new Notification('\u{1F4E1} VANE SIGNAL', { body: txt, tag: 'vane-page' }); } catch (e) {}
    clearTimeout(vaneAlertTimer); vaneAlertTimer = setTimeout(() => { el.style.display = 'none'; }, 15000);
    el.onclick = () => { el.style.display = 'none'; };
  }
  window.__vaneFireAlert = vaneInstantAlert;
  document.addEventListener('pointerdown', function permOnce() { document.removeEventListener('pointerdown', permOnce); try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {} });
  function fetchForward() {
    const el = $('fwdStats'); if (!el) return;
    fetch('/api/vane/forward', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(d => {
      if (!d || !d.modes) { el.innerHTML = '<div class="vrow"><dt>Forward journal</dt><dd>offline</dd></div>'; return; }
      const row = (name, m) => '<div class="vrow"><dt>' + name + '</dt><dd>' + (m.n ? (m.tp1HitPct + '% TP1 · ' + fmtR(m.avgNetR) + ' avg net') : 'no resolved yet') + '</dd></div>' +
        '<div class="vrow"><dt>Open / pending</dt><dd>' + m.open + ' / ' + m.pending + '</dd></div>';
      const sp = d.spider;
      if (sp) {
        const tEl = $('spiderTitle'), fEl = $('spiderFill'), sEl = $('spiderSub'), dot = document.querySelector('.spiderDot');
        const pct = sp.total ? Math.round(100 * sp.scanned / sp.total) : 0;
        if (tEl) tEl.textContent = sp.hunting ? ('Hunting now \u00B7 ' + (sp.current || '\u2026')) : 'Spider resting \u00B7 next sweep imminent';
        if (fEl) fEl.style.width = pct + '%';
        if (sEl) sEl.textContent = sp.scanned + '/' + sp.total + ' checks this sweep \u00B7 ' + sp.found + ' found \u00B7 ' + (sp.lastSignal ? ('last: ' + sp.lastSignal.sym + ' ' + sp.lastSignal.tf + ' ' + sp.lastSignal.dir) : 'no signal yet this session');
        if (dot) dot.classList.toggle('on', !!sp.hunting);
        const fEl2 = $('spiderFound'); if (fEl2) fEl2.textContent = 'Signals found by the spider: ' + sp.found + ' \u00B7 journal entries: ' + d.total + ' \u00B7 your phone is alerted on each find';
        const lEl = $('spiderLast'); if (lEl) lEl.textContent = sp.lastSignal ? ('Last find: ' + sp.lastSignal.dir + ' ' + sp.lastSignal.sym + ' ' + sp.lastSignal.tf + ' \u00B7 ' + new Date(sp.lastSignal.at).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) + ' Lagos') : 'No signal found yet \u2014 spider keeps hunting every instrument.';
        const ft = $('fwdTop'); if (ft) { const b = d.modes.baseline, pb = d.modes.pullback; ft.textContent = 'Forward proof \u2192 Baseline: ' + (b.n ? (b.tp1HitPct + '% TP1 \u00B7 ' + fmtR(b.avgNetR) + ' avg net over ' + b.n + ' resolved') : 'no resolved yet') + ' \u00B7 Pullback shadow: ' + (pb.n ? (pb.tp1HitPct + '% TP1 \u00B7 ' + fmtR(pb.avgNetR) + ' over ' + pb.n) : 'no resolved yet') + ' \u00B7 full journal below'; }
        if (sp.lastSignalAt) { if (lastSeenSignalAt === null) lastSeenSignalAt = sp.lastSignalAt; else if (sp.lastSignalAt > lastSeenSignalAt) { lastSeenSignalAt = sp.lastSignalAt; vaneInstantAlert(sp.lastSignal); } }
      }
      el.innerHTML = (d.scan ? '<div class="vrow"><dt>Auto-scan</dt><dd>' + d.scan + ' instruments \u00B7 alerts on</dd></div>' : '') + '<div class="vrow"><dt>Journal entries</dt><dd>' + d.total + '</dd></div>' + row('Baseline (market)', d.modes.baseline) + row('Pullback shadow (R1)', d.modes.pullback);
      const list = $('fwdList');
      if (list) list.innerHTML = (d.recent && d.recent.length) ? d.recent.map(e => '<div class="vrow"><dt>' + e.sym + ' ' + e.tf + ' ' + e.dir + ' · ' + e.mode + '</dt><dd>' + (e.status === 'resolved' ? fmtR(e.netR) + ' net' : e.status) + '</dd></div>').join('') : '';
      /* v2.3.111 other instruments: full spider universe (47 scan-only rows + live prices) */
      const uni = $('universeList');
      if (uni && d.universe) {
        const extras = d.universe.filter(u => !u.core);
        const uc = $('uniCount'); if (uc) uc.textContent = '\u00B7 ' + extras.length + ' scanning';
        const lag = ms => { try { return new Date(ms).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); } catch (e) { return ''; } };
        uni.innerHTML = extras.length ? extras.map(u => {
          const ls = u.lastSignal;
          const isLong = ls && ls.dir === 'LONG';
          const dotCol = ls ? (isLong ? '#2fd598' : '#fb5e7a') : '#64748b';
          const sigTxt = ls ? (ls.dir + ' ' + ls.tf + ' \u00B7 ' + lag(ls.signalT)) : '';   /* v2.3.113 short form fits the pill line */
          const chgCls = !ls ? 'uniIdle' : (ls.status === 'resolved' ? (ls.netR >= 0 ? 'up' : 'dn') : '');
          const chgTxt = !ls ? 'watching\u2026' : (ls.status === 'resolved' ? fmtR(ls.netR) + ' net' : String(ls.status || 'open').toUpperCase());
          return '<a class="wrow uniRow" href="/?go=chart&sym=' + encodeURIComponent(u.sym) + '">' +
            '<span class="wsym"><b><span class="wdot" style="background:' + dotCol + '"></span>' + u.sym + '</b>' +
            '<small><span class="wsrc real">REAL</span>' + (ls ? '<span class="uniSigTxt ' + (isLong ? 'long' : 'short') + '">' + sigTxt + '</span>' : '') + '</small></span>' +
            '<span class="uniArrow ' + (ls ? (isLong ? 'up' : 'dn') : '') + '">' + (ls ? (isLong ? '\u25B2' : '\u25BC') : '\u2014') + '</span>' +
            '<span class="wprice"><b class="wpr" data-unipx="' + u.sym + '">\u2014</b><span class="wchg ' + chgCls + '">' + chgTxt + '</span></span></a>';
        }).join('') : '<p class="note" style="margin-top:0">No extra instruments in scan.</p>';
        fetch('/api/s3/prices', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(pd => {
          if (!pd || !pd.p) return;
          document.querySelectorAll('[data-unipx]').forEach(elm => { const v = pd.p[elm.dataset.unipx]; if (v != null) elm.textContent = (+v).toLocaleString('en-US', { maximumFractionDigits: 5 }); });
        }).catch(() => {});
      }
    }).catch(() => {});
  }

  /* ---------------- boot ---------------- */
  fetch('/api/vane/meta', { cache: 'no-store' })
    .then(r => r.json())
    .then(m => { if (!meta) { meta = m; buildWatch(); } })
    .catch(() => {});
  if (location.pathname.indexOf('/vane') === 0) { const bp = $('backPrime'); if (bp) bp.style.display = ''; }
  connectStream();
  loadCandles(selected, tf);
  fetchNews();
  setInterval(fetchNews, 300000);
  fetchForward();
  setInterval(fetchForward, 5000);   /* v2.3.106 spider alive: 5s panel refresh */
  setInterval(fetchHtf, 30000);
})();
