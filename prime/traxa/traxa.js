
/* ═════════ v1.5.7 · TRAXA LOOK (Sentinel FX Prime only)
   A new look on top of the SAME data, rules and locks. Nothing here creates, changes or blocks a signal.
   Welcome swipe screen · logo/bell/avatar header · LIVE ticker + next red news · Setups / Performance / Analysis ·
   signal detail (zone, TP ticks, price map, strength ring) · Guides · Home hub · gold bottom nav. */
(function TRAXA() {
  const WAT = { timeZone: 'Africa/Lagos' };
  const dayW = t => new Date(t).toLocaleDateString('en-CA', WAT);
  const hmW = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', ...WAT });
  const dmW = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...WAT });
  const agoT = t => { const s = Math.max(0, (Date.now() - t) / 1000); return s < 60 ? 'just now' : s < 3600 ? Math.floor(s / 60) + 'm ago' : s < 86400 ? Math.floor(s / 3600) + 'h ago' : Math.floor(s / 86400) + 'd ago'; };
  const num = (v, dp) => v == null || !isFinite(v) ? '—' : (+v).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp });
  const uL = s => (s.unit === 'pips' ? 'pips' : 'pts');
  const sgn = (v, dp = 1) => (v > 0 ? '+' : v < 0 ? '−' : '') + num(Math.abs(v), dp);
  const tfOf = s => (famOf(s) === 'REVERSION' ? 'H1' : 'M15');            // Prime TREND = 15m FVG retest · REVERSION = 1H stretch
  const distU = (s, a, b) => (s.pt ? Math.abs(a - b) / s.pt : null);
  const ICON = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>',
    signal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3M8 15v6M16 3v6M16 18v3"/><rect x="5.5" y="6" width="5" height="9" rx="1"/><rect x="13.5" y="9" width="5" height="9" rx="1"/></svg>',
    forming: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    news: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/></svg>',
    guides: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4.5v15l12-7.5z"/></svg>',
    stats: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 20V12M12 20V5M19 20v-9"/></svg>',
    analysis: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18"/><path d="M4 16l5-5 4 3 7-8"/></svg>',
    reversal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 8a8.5 8.5 0 0 0-15-1.5"/><path d="M4 3v4h4"/><path d="M4 16a8.5 8.5 0 0 0 15 1.5"/><path d="M20 21v-4h-4"/></svg>',
    screener: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 4h18l-7 8.5V19l-4 2v-8.5z"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    owner: '<svg viewBox="0 0 64 40" fill="currentColor"><path d="M6 34 L2 10 L18 22 L32 2 L46 22 L62 10 L58 34 Z"/></svg>',
    myct: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/><path d="M7 13l3-3 2 2 4-4"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
    dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M7 10.5l5 5 5-5"/><path d="M4 17v3h16v-3"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3"/><path d="M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v8h14v-8"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#1a1000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5C5 4 8.5 4 12 6c3.5-2 7-2 10-.5V19c-3-1.5-6.5-1.5-10 .5-3.5-2-7-2-10-.5z"/><path d="M12 6v13.5"/></svg>'
  };
  const CROWN = '<svg viewBox="0 0 64 40"><defs><linearGradient id="txcr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#f6c33c"/><stop offset="1" stop-color="#9a6206"/></linearGradient></defs><path d="M6 34 L2 10 L18 22 L32 2 L46 22 L62 10 L58 34 Z" fill="url(#txcr)" stroke="#7a5208" stroke-width="1.2"/><rect x="6" y="34" width="52" height="5" rx="1.5" fill="url(#txcr)"/><circle cx="32" cy="2.5" r="2.5" fill="#fff6c8"/><circle cx="2" cy="10" r="2" fill="#fff6c8"/><circle cx="62" cy="10" r="2" fill="#fff6c8"/></svg>';

  /* ───────── share helper */
  async function txShare(title, text) {
    try { if (navigator.share) { await navigator.share({ title, text, url: location.origin }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text + '\n' + location.origin); toast('Copied — paste it anywhere to share'); } catch { toast(text, 5000); }
  }

  /* ───────── 1 · WELCOME / SPLASH (no numbers) */
  function globeSvg(n, seed) {
    let r = seed || 7; const rnd = () => ((r = Math.imul(r ^ (r >>> 15), 2246822507) >>> 0) % 10000) / 10000;
    const pts = [];
    for (let i = 0; i < n; i++) { const y = 1 - (i / (n - 1)) * 2, rad = Math.sqrt(1 - y * y), th = i * 2.399963 + rnd() * 0.3; const x = Math.cos(th) * rad, z = Math.sin(th) * rad; if (z < -0.15) continue; pts.push([200 + x * 180, 200 + y * 180, z]); }
    let lines = '', dots = '';
    pts.forEach((p, i) => { for (let j = i + 1; j < pts.length; j++) { const q = pts[j], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < 46 && rnd() < 0.55) lines += `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="#f6cc4c" stroke-opacity="${(0.12 + p[2] * 0.25).toFixed(2)}" stroke-width=".7"/>`; }
      dots += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${(1 + p[2] * 1.8).toFixed(2)}" fill="#ffd76a" fill-opacity="${(0.35 + p[2] * 0.6).toFixed(2)}"/>`; });
    return `<svg class="g" viewBox="0 0 400 400"><circle cx="200" cy="200" r="181" fill="none" stroke="#f6cc4c" stroke-opacity=".12" stroke-dasharray="2 5"/>${lines}${dots}</svg>`;
  }
  function splash() {
    if (SNAP) return;
    let seen = false; try { seen = sessionStorage.getItem('sfx.txIn') === '1'; } catch {}
    if (seen) return;
    const el = document.createElement('div'); el.id = 'txSplash';
    el.innerHTML = `<div class="net"><i></i>GB_FX PRIME NETWORK · LIVE</div>
      <div class="globe"><div class="glow"></div>${globeSvg(240, 11)}<div class="lg">${CROWN}</div></div>
      <div class="nm">GB_<b>FX</b></div><div class="tg">PRIME · TRADE · LEARN · PROFIT</div>
      <div class="sw" id="txSw"><div class="knob" id="txKnob"><svg viewBox="0 0 24 24" fill="none" stroke="#1a1000" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></div><span>Swipe to enter</span><em>›››</em></div>
      <div class="hint">Slide right to open your desk</div>`;
    document.body.appendChild(el);
    const sw = el.querySelector('#txSw'), kn = el.querySelector('#txKnob');
    let x0 = null, dx = 0; const max = () => sw.clientWidth - kn.clientWidth - 10;
    const done = () => { try { sessionStorage.setItem('sfx.txIn', '1'); } catch {} kn.style.transition = 'transform .25s'; kn.style.transform = `translateX(${max()}px)`; setTimeout(() => el.classList.add('out'), 180); setTimeout(() => el.remove(), 700); };
    const down = e => { x0 = (e.touches ? e.touches[0] : e).clientX; kn.style.transition = 'none'; };
    const move = e => { if (x0 == null) return; dx = Math.max(0, Math.min(max(), (e.touches ? e.touches[0] : e).clientX - x0)); kn.style.transform = `translateX(${dx}px)`; if (e.cancelable) e.preventDefault(); };
    const up = () => { if (x0 == null) return; x0 = null; if (dx > max() * 0.6) done(); else { kn.style.transition = 'transform .25s'; kn.style.transform = 'translateX(0)'; } dx = 0; };
    kn.addEventListener('pointerdown', down); addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', up);
    kn.addEventListener('touchstart', down, { passive: true }); addEventListener('touchmove', move, { passive: false }); addEventListener('touchend', up);
    sw.addEventListener('click', e => { if (e.target === sw || e.target.tagName === 'SPAN' || e.target.tagName === 'EM') done(); });
    el.addEventListener('keydown', e => { if (e.key === 'Enter') done(); });
  }

  /* ───────── 2 · HEADER: logo · bell · avatar (refresh + download move to Home) */
  function header() {
    const b = $('#bMenu'); if (b && !b.querySelector('.tx-av')) b.insertAdjacentHTML('beforeend', '<span class="tx-av">G</span>');
    b && (b.title = 'Menu · settings');
  }
  function avatar() { const a = document.querySelector('#bMenu .tx-av'); if (a) a.textContent = ME && !ME.owner ? 'M' : 'G'; }

  /* ───────── 3 · LIVE ticker + NEXT RED NEWS */
  function nextRed() {
    const cal = (N && N.calendar) || [], now = Date.now();
    return cal.filter(e => e.impact === 'High' && e.t > now).sort((a, b) => a.t - b.t)[0] || null;
  }
  const cdTxt = ms => { const m = Math.max(0, Math.round(ms / 60000)); return m >= 1440 ? Math.floor(m / 1440) + 'd ' + Math.floor(m % 1440 / 60) + 'h' : m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + 'm'; };
  function ticker() {
    const tape = $('#mbTape'), trk = $('#mbTrk'); if (!tape || !trk) return;
    if (!tape.querySelector('.tx-live')) tape.insertAdjacentHTML('afterbegin', '<span class="tx-live"><i></i>LIVE</span>');
    const e = nextRed(), html = e ? `NEXT RED NEWS <b>${esc(e.country || '')} ${esc(e.title || 'High impact')}</b> <em>· ${cdTxt(e.t - Date.now())}</em>` : '';
    let nn = trk.querySelectorAll('.tx-nrn');
    if (!nn.length && e && trk.children.length) {
      const kids = Array.from(trk.children), half = Math.floor(kids.length / 2);
      [kids[0], kids[half]].forEach(k => { if (k) k.insertAdjacentHTML('beforebegin', '<span class="mb-it tx-nrn"></span>'); });
      nn = trk.querySelectorAll('.tx-nrn');
    }
    nn.forEach(n => { if (n.innerHTML !== html) n.innerHTML = html; n.style.display = e ? '' : 'none'; });
  }

  /* ───────── 4 · NAV + new sections */
  const NAV = [['home', 'Home'], ['signal', 'Signals'], ['chart', 'Chart'], ['forming', 'Forming'], ['news', 'News'], ['guides', 'Guides']];
  const HIDDEN = ['stats', 'reversal', 'alchemist', 'analysis', 'screener', 'more'];
  const NAVMAP = { signal: 'signal', stats: 'signal', analysis: 'signal', alchemist: 'signal', chart: 'chart', forming: 'forming', news: 'news', guides: 'guides' };
  const NAV0 = ($('#nav') || {}).innerHTML || '';
  function buildNav() {
    const nav = $('#nav'); if (!nav || nav.dataset.tx) return; nav.dataset.tx = '1';
    nav.innerHTML = NAV.map(([t, l]) => `<button data-t="${t}">${ICON[t]}${l}</button>`).join('') + HIDDEN.map(t => `<button data-t="${t}" class="tx-hid" tabindex="-1" aria-hidden="true">${t}</button>`).join('');
    TAB_FEAT.chart = 'analysis';             // the chart sat inside Analysis/Screener before — same lock
  }
  function navSync() {
    const k = NAVMAP[tab] || 'home';
    document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('tx-on', b.dataset.t === k && b.dataset.t !== tab));
  }
  function sections() {
    const main = document.querySelector('main'); if (!main || $('#txSeg')) return;
    const mk = (id, tabs, cls) => { const s = document.createElement('section'); s.id = id; s.dataset.tabs = tabs; s.className = (cls || 'tx-sec') + ' tx-only'; return s; };
    const seg = mk('txSeg', 'signal stats analysis alchemist'); main.prepend(seg);
    seg.after(mk('txSetups', 'signal'));
    const st = $('#stats'); if (st) st.before(mk('txPerf', 'stats'));
    const cc = $('#chartCard'); if (cc) { cc.before(mk('txAna', 'analysis')); cc.dataset.tabs += ' chart'; }
    main.prepend(mk('txHome', 'home'));
    main.append(mk('txGuides', 'guides'));
    main.append(mk('txLinks', 'more'));   // owner Nov 11: the Everything-in-Prime grid sits at the END of the ☰ menu page
    seg.innerHTML = `<div class="tx-seg" id="txSegB"><button data-t="signal">Setups</button><button data-t="stats">Performance</button><button data-t="analysis">Analysis</button></div>`;
    seg.onclick = e => { const b = e.target.closest('button'); if (b) setTab(b.dataset.t); };
  }
  const featOff = t => { const fk = TAB_FEAT[t]; return !!(ME && !ME.owner && fk && !(ME.feats || []).includes(fk)); };
  const lkCls = t => { const fk = TAB_FEAT[t]; return featOff(t) ? (pvK(fk) ? 'lite' : 'lk') : ''; };
  function segSync() { document.querySelectorAll('#txSegB button').forEach(b => { b.classList.toggle('on', b.dataset.t === tab || (b.dataset.t === 'analysis' && tab === 'alchemist')); b.classList.toggle('lk', lkCls(b.dataset.t) === 'lk'); }); }

  /* ───────── 5 · SETUPS list */
  let txOpen = null, txHist = false, txSig = '';
  function stat(s) {
    const u = uL(s), p = v => `${sgn(v)} ${u}`;
    if (isOpen(s)) return s.tpHit[0] ? { i: '✅', t: `Running · TP1 hit · ${p(s.pts)}`, c: 'g' } : { i: '🟢', t: `Running · ${p(s.pts)}`, c: 'c' };
    if (s.status === 'STOPPED') return { i: '❌', t: `Stop loss · ${p(s.pts)}`, c: 'r' };
    if (s.status === 'BREAK-EVEN') return { i: '⚖️', t: 'Break even', c: 'a' };
    if (s.status === 'TP3 WIN' && !oneTP(s)) return { i: '⭐', t: `All TPs Hit · ${p(s.pts)}`, c: 'g' };
    if (/WIN/.test(s.status)) return { i: '✅', t: `Completed · ${s.status.split(' ')[0]} · ${p(s.pts)}`, c: 'g' };
    if (/TP1/.test(s.status) && s.tpHit[0]) return { i: '✅', t: `Completed · TP1 · ${p(s.pts)}`, c: s.pts >= 0 ? 'g' : 'a' };
    return { i: s.pts > 0 ? '✅' : s.pts < 0 ? '❌' : '•', t: `${s.status} · ${p(s.pts)}`, c: s.pts > 0 ? 'g' : s.pts < 0 ? 'r' : 'a' };
  }
  function cardH(s) {
    const st = stat(s), buy = s.d === 1;
    const k = isOpen(s) ? ' live' : s.status === 'STOPPED' || s.pts < 0 ? ' stopped' : st.c === 'g' ? ' done' : '';
    return `<div class="tx-sc ${buy ? 'buy' : 'sell'}${k}" data-id="${esc(s.id)}" role="button"><div class="tf"><b>${tfOf(s)}</b><span class="tx-pill ${buy ? 'buy' : ''}">${s.side}</span></div>
      <div class="mid"><div class="sym">${esc(s.sym)} · ${esc(famN(s))}</div><div class="zn"><small>ENTRY</small>${num(s.entry, s.dp)}</div><div class="st ${st.c}">${st.i} ${esc(st.t)}</div></div>
      <div class="rt">${agoT(s.t)}<b>${hmW(s.t)} · ${dmW(s.t)}</b></div></div>`;
  }
  function renderSetups(force) {
    const el = $('#txSetups'); if (!el || tab !== 'signal') return;
    if (!D) { el.innerHTML = '<div class="tx-box tx-load">⏳ Connecting to the desk…</div>'; return; }
    const sNow = txOpen && D.signals.find(x => x.id === txOpen);
    if (txOpen && !sNow) txOpen = null;
    if (txOpen) return renderDetail(sNow, force);
    const all = todayList(), hist = txHist ? D.signals.filter(s => !s.bt && (tdMkt === 'all' || s.sym === sel)).sort((a, b) => b.t - a.t).slice(0, 40) : null;
    const list = hist || all, minute = Math.floor(Date.now() / 60000);
    const sig = ['L', tdMkt, sel, txHist, minute, ...list.map(s => s.id + s.status + s.pts)].join('|');
    if (!force && sig === txSig && el.querySelector('.tx-box')) return; txSig = sig;
    const tpN = all.filter(s => s.tpHit[0]).length;
    el.innerHTML = `<div class="tx-box" style="padding:0">
      <div class="tx-list-h"><div class="tx-ic"><i></i></div><div style="flex:1;min-width:0"><div style="display:flex;align-items:center;gap:8px"><span class="tx-h2">${hist ? 'Signal history' : tdDay ? 'Latest signals' : 'Today\'s signals'}</span><span class="tx-cnt">${list.length}</span></div>
      <div class="tx-sub" style="margin-top:4px">${hist ? 'last ' + list.length + ' live signals' : (tdDay ? tdDay + ' · nothing yet today · ' : '') + tpN + ' hit TP'}</div></div></div>
      <div class="tx-flt" id="txFlt"><button data-k="all" class="${tdMkt === 'all' ? 'on' : ''}">All markets</button><button data-k="sel" class="${tdMkt === 'sel' ? 'on' : ''}">${esc(sel)}</button><button data-k="hist" class="${txHist ? 'on' : ''}">History</button></div>
      ${list.length ? list.map(cardH).join('') : `<div class="tx-empty">📡 No signal ${tdMkt === 'sel' ? 'on ' + esc(sel) + ' ' : ''}yet today.<small>Prime posts only when all 4 agents pass. Max ${D.settings.dailyCap || 5} per market per day — a limit, not a target. Forming setups are below.</small></div>`}
    </div>`;
    el.querySelector('#txFlt').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k === 'hist') txHist = !txHist; else { tdMkt = b.dataset.k; LS.set('tdMkt', tdMkt); } renderSetups(true); };
    el.querySelectorAll('.tx-sc').forEach(c => (c.onclick = () => openSig(c.dataset.id)));
  }
  function openSig(id) {
    const s = D && D.signals.find(x => x.id === id); if (!s) return;
    if (tab !== 'signal') setTab('signal');
    txOpen = id; tdSel = id; tdOpen = id; if (sel !== s.sym) choose(s.sym, false); sigPin = id;
    try { renderLast(); } catch {}
    renderSetups(true); window.scrollTo(0, 0);
  }
  function closeSig() { txOpen = null; tdOpen = null; try { placeLast(); } catch {} renderSetups(true); window.scrollTo(0, 0); }

  /* ───────── 6 · SIGNAL DETAIL */
  function priceMap(s, live) {
    const dp = s.dp, buy = s.d === 1, one = oneTP(s), tps = [...new Set(s.tps.slice(0, one ? 1 : 3))];
    const L = [{ k: 'SL', v: s.sl0 || s.sl, c: '#ff4d4d', ring: true }, { k: (buy ? 'BUY' : 'SELL') + ' ENTRY', v: s.entry, c: '#f6cc4c', box: true }];
    tps.forEach((v, j) => L.push({ k: 'TP' + (j + 1), v, c: '#27ed60', hit: s.tpHit[j] }));
    const vals = L.map(x => x.v).concat(live != null && isFinite(live) ? [live] : []);
    let hi = Math.max(...vals), lo = Math.min(...vals); const pad = (hi - lo) * 0.1 || Math.abs(hi) * 0.001; hi += pad; lo -= pad;
    const H = 330, top = 18, bot = H - 18, y = v => top + (hi - v) / (hi - lo) * (bot - top);
    L.forEach(x => (x.y = y(x.v))); const ord = L.slice().sort((a, b) => a.y - b.y);
    ord.forEach((x, i) => { x.ly = x.y; if (i && x.ly - ord[i - 1].ly < 20) x.ly = ord[i - 1].ly + 20; });
    const over = ord.length ? ord[ord.length - 1].ly - (H - 8) : 0; if (over > 0) ord.forEach(x => (x.ly -= over));
    for (let i = ord.length - 2; i >= 0; i--) if (ord[i + 1].ly - ord[i].ly < 20) ord[i].ly = ord[i + 1].ly - 20;
    let g = `<line x1="150" x2="150" y1="${top}" y2="${bot}" stroke="#2a303c" stroke-width="2"/>`;
    const eY = y(s.entry), zH = 14, zc = buy ? '#3b82f6' : '#ef4444';
    g += `<defs><pattern id="txh" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="${zc}" stroke-opacity=".35" stroke-width="3"/></pattern></defs>`;
    g += `<rect x="112" y="${(eY - zH / 2).toFixed(1)}" width="76" height="${zH}" rx="4" fill="url(#txh)" stroke="${zc}" stroke-width="1.5"/>`;
    L.forEach(x => {
      const dot = x.box ? `<circle cx="150" cy="${x.y.toFixed(1)}" r="4" fill="#f6cc4c"/>` : x.ring ? `<circle cx="150" cy="${x.y.toFixed(1)}" r="5" fill="#090b10" stroke="${x.c}" stroke-width="2"/>` : `<circle cx="150" cy="${x.y.toFixed(1)}" r="${x.hit ? 7 : 5}" fill="${x.hit ? '#fff' : x.c}" stroke="${x.c}" stroke-width="2"/>`;
      const lead = Math.abs(x.ly - x.y) > 1 ? `<path d="M150 ${x.y.toFixed(1)} L132 ${x.ly.toFixed(1)}" stroke="${x.c}" stroke-opacity=".45" stroke-dasharray="2 2"/><path d="M150 ${x.y.toFixed(1)} L208 ${x.ly.toFixed(1)}" stroke="${x.c}" stroke-opacity=".45" stroke-dasharray="2 2"/>` : `<line x1="128" x2="172" y1="${x.y.toFixed(1)}" y2="${x.y.toFixed(1)}" stroke="${x.c}" stroke-opacity=".5"/>`;
      g += lead + dot + `<text x="124" y="${(x.ly + 4).toFixed(1)}" fill="${x.c}" font-size="11" font-weight="800" text-anchor="end" font-family="ui-monospace,monospace" letter-spacing="1">${x.k}${x.hit ? ' ✓' : ''}</text><text x="212" y="${(x.ly + 4.5).toFixed(1)}" fill="#e8ecf4" font-size="13.5" font-weight="700" font-family="ui-monospace,monospace">${num(x.v, dp)}</text>`;
    });
    if (live != null && isFinite(live)) {
      const ly = y(live); g += `<line x1="20" x2="300" y1="${ly.toFixed(1)}" y2="${ly.toFixed(1)}" stroke="#fff" stroke-opacity=".55" stroke-dasharray="4 4"/><rect x="300" y="${(ly - 10).toFixed(1)}" width="84" height="20" rx="5" fill="#fff"/><text x="342" y="${(ly + 4.5).toFixed(1)}" fill="#05070a" font-size="11.5" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">${num(live, dp)}</text><text x="20" y="${(ly - 5).toFixed(1)}" fill="#cfd5df" font-size="8.5" font-weight="800" font-family="ui-monospace,monospace" letter-spacing="1">LIVE</text>`;
    }
    return `<svg viewBox="0 0 390 ${H}">${g}</svg>`;
  }
  function ringSvg(pct, color, big, small, size) {
    const r = 46, C = 2 * Math.PI * r, p = Math.max(0, Math.min(100, pct || 0));
    return `<svg viewBox="0 0 120 120" class="${size || 'tx-ring'}"><circle cx="60" cy="60" r="${r}" fill="none" stroke="#1b1e25" stroke-width="9"/><circle cx="60" cy="60" r="${r}" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(C * p / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 60 60)" style="filter:drop-shadow(0 0 6px ${color})"/>
      <text x="60" y="62" text-anchor="middle" fill="${color}" font-size="${String(big).length > 3 ? 22 : 27}" font-weight="900" font-family="system-ui,sans-serif">${big}</text><text x="60" y="81" text-anchor="middle" fill="#e8ecf4" font-size="9" font-weight="800" letter-spacing="1.6" font-family="ui-monospace,monospace">${small}</text></svg>`;
  }
  const CK = { t1h: '1H trend', t4h: '4H trend', alive: 'market moving', calm: 'not too wild', spread: 'spread ok', stop: 'stop size ok', size: 'size ok', noEvent: 'no event', tone: 'news tone ok' };
  function reasons(s) {
    const R = [], pq = s.prime && s.prime.pq, P = pq && pq.parts, rev = famOf(s) === 'REVERSION';
    if (P) {
      R.push([P.htf >= 20, `① HTF agent: Weekly · Daily · 4H agreement — ${P.htf}/25`]);
      R.push([P.structure >= 15, `② Structure: ${rev ? 'size of the 1H stretch from the EMA50' : 'fresh FVG / iFVG zone + 15m retest'} — ${P.structure}/25`]);
      R.push([P.risk >= 15, `③ Risk Guardian: spread vs stop — ${P.risk}/25${P.risk < 15 ? ' (spread eats more of the target)' : ''}`]);
      R.push([P.news >= 15, `④ News Shield: ${P.news >= 15 ? 'no high-impact news near' : 'news nearby'} — ${P.news}/25`]);
    }
    if (s.council) Object.values(s.council).forEach(a => { if (!a || !a.name) return; const ch = a.ch ? Object.entries(a.ch) : []; const ok = ch.filter(([, v]) => v).length; R.push([!!a.pass, `${a.name}: ${a.pass ? 'passed' : 'did not pass'}${ch.length ? ` · ${ok}/${ch.length} checks${ch.some(([, v]) => !v) ? ' (missing: ' + ch.filter(([, v]) => !v).map(([k]) => CK[k] || k).join(', ') + ')' : ''}` : ''}`]); });
    if (rev) R.push([false, 'Counter-trend: fades a stretched move back toward the mean — fast timeframe, more noise']);
    else R.push([true, 'With the trend: SMC break on 1H and 4H, then a 15m retest']);
    R.push([true, 'Stop-loss is locked — it never moves']);
    return R;
  }
  let dtSig = '';
  function renderDetail(s, force) {
    const el = $('#txSetups'), m = D.markets.find(x => x.sym === s.sym) || {}, dp = s.dp, buy = s.d === 1;
    const live = prices[s.sym] ? prices[s.sym][0] : m.price, st = stat(s), one = oneTP(s), sl = s.sl0 || s.sl;
    const sig = ['D', s.id, s.status, s.pts, s.tpHit.join(), Math.floor(Date.now() / 60000)].join('|');
    if (!force && sig === dtSig && el.querySelector('.tx-frame')) { try { placeLast(); } catch {} return; }
    dtSig = sig;
    const ls = $('#lastSig'); if (ls && el.contains(ls)) $('#lastHome').after(ls);       // park before re-render
    const pq = s.prime && s.prime.pq, q = pq && pq.q != null ? pq.q : s.q, band = bandOf(q, pq && pq.band);
    const qc = q >= 80 ? '#2bee62' : q >= 70 ? '#f6cc4c' : q >= 60 ? '#38bdf8' : '#ff5252';
    const tps = [...new Set(s.tps.slice(0, one ? 1 : 3))];
    const tile = (k, v, cls, hit, sub) => `<div class="tx-tp ${cls}${hit ? ' hit' : ''}">${hit ? '<span class="ck">✓</span>' : ''}<small>${k}</small><b>${num(v, dp)}</b><em>${sub}</em></div>`;
    const du = v => { const d = distU(s, v, s.entry); return d == null ? '' : `${v === sl ? '−' : '+'}${num(d, 1)} ${uL(s)}`; };
    const zl = num(s.entry, dp), zc = zl.length > 9 ? 's' : zl.length > 7 ? 'm' : '';
    const warn = [];
    if (famOf(s) === 'REVERSION') warn.push('Counter-trend reversion: it fades a stretched 1H move. Moves can keep running before they snap back — respect the stop.');
    if (s.newsBias != null && s.newsBias < 0) warn.push('News tone leans against this direction.');
    warn.push(`94% mode: the whole trade closes at TP1 and the stop-loss is locked. Lot ${s.lots != null ? num(s.lots, 2) : '—'} · risk ≈ $${s.riskUSD != null ? num(s.riskUSD, 0) : '—'} at the paper size.`);
    const resTitle = st.t, resSub = isOpen(s) ? '🚀 Running · stop locked · don\'t chase' : s.pts > 0 ? '🏁 Closed in profit · tracked from the live feed' : s.pts < 0 ? 'Closed at the stop · the next setup is a new trade' : 'Closed flat';
    el.innerHTML = `<button class="tx-back" id="txBack">‹ ${esc(m.name || s.sym)}</button>
      <div class="tx-frame ${buy ? '' : 'sell'}"><div class="tx-c">
        <span class="tx-big-pill ${buy ? '' : 'sell'}">${buy ? '▲' : '▼'} ${s.side}</span>
        <div class="tx-meta">${esc(m.name || s.sym)}<span>/</span>${tfOf(s)}<span>/</span>${agoT(s.t)}</div>
        <div class="tx-rel">Released ${hmW(s.t)} · ${dmW(s.t)} · ${esc(famN(s))} ${esc(s.grade || '')}</div>
        <div class="tx-zl">${buy ? 'BUY' : 'SELL'} ENTRY</div><div class="tx-zone ${zc}">${zl}</div>
        <div class="tx-livechip"><i></i><em>LIVE</em><b data-px="${esc(s.sym)}">${fmt(live, dp)}</b>${isOpen(s) ? 'Setup running' : 'Setup closed'}</div>
      </div>
      <div class="tx-warn"><b>⚠ ${famOf(s) === 'REVERSION' ? 'Higher risk · counter-trend' : 'Risk note'}</b><div>${warn.map(esc).join('<br>')}</div></div>
      <div class="tx-res ${st.c === 'r' ? 'r' : st.c === 'g' ? 'g' : ''}"><div class="t"><b>${esc(resTitle)}</b><span>${esc(resSub)}</span></div><button class="tx-share" id="txShS">${ICON.share}SHARE</button></div>
      <div class="tx-inv" id="txInv">👥 <span>Trade the next one with a friend</span><b>Invite ›</b></div></div>
      <div class="tx-tps n${tps.length + 1}">${tile('SL', sl, 'sl', false, du(sl))}${tps.map((v, j) => tile('TP' + (j + 1), v, '', !!s.tpHit[j], du(v))).join('')}</div>
      <div class="tx-pm"><div class="tx-h2" style="font-size:12.5px">Price map</div><div class="tx-sub" style="margin-top:4px">SL · entry · targets · live</div>${priceMap(s, live)}</div>
      <div class="tx-ss"><div class="tx-h2 tx-c" style="font-size:12.5px">Signal strength</div><div class="tx-ss-b">${ringSvg(q, qc, q != null ? Math.round(q) : '—', esc(band || ''))}<div class="tx-rs">${reasons(s).map(([ok, t]) => `<div class="${ok ? 'p' : 'm'}"><i>${ok ? '+' : '−'}</i><span>${esc(t)}</span></div>`).join('')}</div></div>
      <div class="tx-note" style="text-align:left">Prime Quality grades how strongly the 4 agents passed (25 points each). It is a grade only — it never creates or blocks a signal.</div></div>
      <div class="tx-full-h">FULL DESK CARD · ${esc(s.sym)}</div><div class="tx-slot" id="txSlot"></div>`;
    $('#txBack').onclick = closeSig;
    $('#txShS').onclick = () => txShare('Sentinel FX Prime signal', `🥇 Sentinel FX Prime · ${s.sym} ${s.side} (${tfOf(s)})\nEntry ${num(s.entry, dp)} · SL ${num(sl, dp)} · ${tps.map((v, j) => 'TP' + (j + 1) + ' ' + num(v, dp)).join(' · ')}\nResult: ${st.t}\nNot financial advice.`);
    $('#txInv').onclick = () => txShare('Sentinel FX Prime', '🥇 Trade with me on Sentinel FX Prime by GB_FX — gold, forex and crypto setups checked by 4 strict agents.');
    try { placeLast(); } catch {}
  }

  /* ───────── 7 · PERFORMANCE (live signals only — real data) */
  let pfP = LS.get('txPf', 'today'), pfF = null, pfSig = '';
  const PFN = { today: 'Today', yest: 'Yesterday', '7d': '7 days', '30d': '30 days' };
  function pfList() {
    if (!D) return []; const now = Date.now(), td = dayW(now), yd = dayW(now - 864e5);
    return D.signals.filter(s => !s.bt && (pfP === 'today' ? dayW(s.t) === td : pfP === 'yest' ? dayW(s.t) === yd : s.t >= now - (pfP === '7d' ? 7 : 30) * 864e5)).sort((a, b) => b.t - a.t);
  }
  function renderPerf(force) {
    const el = $('#txPerf'); if (!el || tab !== 'stats') return;
    if (!D) { el.innerHTML = '<div class="tx-box tx-load">⏳ Loading…</div>'; return; }
    const L = pfList(), closed = L.filter(s => !isOpen(s)), wins = closed.filter(s => s.pts > 0);
    const tp = L.filter(s => s.tpHit[0]), sl = L.filter(s => s.status === 'STOPPED'), be = L.filter(s => s.status === 'BREAK-EVEN');
    const pips = closed.filter(s => s.unit === 'pips').reduce((a, s) => a + (s.pts || 0), 0), pts = closed.filter(s => s.unit !== 'pips').reduce((a, s) => a + (s.pts || 0), 0);
    const usd = closed.reduce((a, s) => a + (s.pnl || 0), 0), wr = closed.length ? Math.round(wins.length / closed.length * 100) : null;
    const sig = [pfP, pfF, ...L.map(s => s.id + s.status + s.pts)].join('|'); if (!force && sig === pfSig && el.firstChild) return; pfSig = sig;
    const F = { n: L, tp, sl, be }[pfF] || null;
    el.innerHTML = `<div class="tx-box"><div class="tx-pf-t">Performance</div>
      <div class="tx-chips" id="txPfC">${Object.entries(PFN).map(([k, v]) => `<button data-k="${k}" class="${pfP === k ? 'on' : ''}">${v}</button>`).join('')}</div>
      <div class="tx-pf-top"><div class="tx-won ${pips < 0 ? 'neg' : ''}"><small>PIPS WON · ${PFN[pfP].toUpperCase()}</small><b>${pips > 0 ? '+' : pips < 0 ? '−' : ''}${num(Math.abs(pips), 1)}</b><span>${pts ? `Gold / silver / crypto ${sgn(pts)} pts · ` : ''}paper P/L ${usd >= 0 ? '+' : '−'}$${num(Math.abs(usd), 2)}</span></div>
      ${ringSvg(wr == null ? 0 : wr, wr == null ? '#3a3f4b' : wr >= 60 ? '#2bee62' : '#f6cc4c', wr == null ? '—' : wr + '%', 'WIN RATE', 'tx-wr')}</div>
      <div class="tx-pf-g" id="txPfG"><button data-k="n" style="--k:#7c8cff" class="${pfF === 'n' ? 'on' : ''}"><b>${L.length}</b><small>Signals</small></button><button data-k="tp" style="--k:#2bee62" class="${pfF === 'tp' ? 'on' : ''}"><b>${tp.length}</b><small>TP hit</small></button><button data-k="sl" style="--k:#ff4545" class="${pfF === 'sl' ? 'on' : ''}"><b>${sl.length}</b><small>SL hit</small></button><button data-k="be" style="--k:#f6cc4c" class="${pfF === 'be' ? 'on' : ''}"><b>${be.length}</b><small>Break even</small></button></div>
      <div class="tx-hint">Tap a number to see its signals</div>
      ${F ? (F.length ? F.map(s => { const t = stat(s); return `<div class="tx-mini" data-id="${esc(s.id)}"><span class="tx-pill ${s.d === 1 ? 'buy' : ''}">${s.side}</span><span class="s">${esc(s.sym)} · ${hmW(s.t)} ${dmW(s.t)}</span><span class="${t.c}">${esc(t.t)}</span></div>`; }).join('') : '<div class="tx-hint">None in this period.</div>') : ''}
      <button class="tx-btn" id="txPfS">${ICON.share.replace('<svg', '<svg width="16" height="16"')} Share performance</button>
      <div class="tx-note">Live Prime signals only (no back-test). TP hit counts only when price truly reached TP1. ${closed.length < L.length ? (L.length - closed.length) + ' still running. ' : ''}Results are paper-tracked from the live feed with spread — not a guarantee.</div></div>`;
    $('#txPfC').onclick = e => { const b = e.target.closest('button'); if (!b) return; pfP = b.dataset.k; LS.set('txPf', pfP); pfF = null; renderPerf(true); };
    $('#txPfG').onclick = e => { const b = e.target.closest('button'); if (!b) return; pfF = pfF === b.dataset.k ? null : b.dataset.k; renderPerf(true); };
    el.querySelectorAll('.tx-mini').forEach(r => (r.onclick = () => openSig(r.dataset.id)));
    $('#txPfS').onclick = () => txShare('Sentinel FX Prime performance', `🥇 Sentinel FX Prime · ${PFN[pfP]}\nSignals ${L.length} · TP hit ${tp.length} · SL ${sl.length} · BE ${be.length}\nPips ${sgn(pips)}${wr == null ? '' : ' · win rate ' + wr + '%'}\nLive paper-tracked results. Not financial advice.`);
  }

  /* ───────── 8 · ANALYSIS (multi-timeframe, from the desk's own candles) */
  let an = null, anBusy = false, anKey = '';
  const emaArr = (c, n) => { const k = 2 / (n + 1); let e = c[0]; return c.map(v => (e = v * k + e * (1 - k))); };
  function tfRead(r) {
    if (!r || !Array.isArray(r.candles) || r.candles.length < 30) return null;
    const C = r.candles, cl = C.map(x => x[4]), px = cl[cl.length - 1], e50 = emaArr(cl, 50), e20 = emaArr(cl, 20);
    const stl = Array.isArray(r.stLine) && r.stLine.length ? r.stLine[r.stLine.length - 1] : null, stD = Array.isArray(stl) ? stl[1] : 0;
    const emD = e20[e20.length - 1] > e50[e50.length - 1] && px > e50[e50.length - 1] ? 1 : e20[e20.length - 1] < e50[e50.length - 1] && px < e50[e50.length - 1] ? -1 : 0;
    const d = stD && stD === emD ? stD : 0;
    let bu = 0, be = 0; C.slice(-20).forEach(x => { const b = x[4] - x[1]; if (b > 0) bu += b; else be -= b; });
    const sell = bu + be ? Math.round(be / (bu + be) * 100) : 50;
    const sw = []; for (let i = 2; i < C.length - 2; i++) { const h = C[i][2], l = C[i][3]; if (h >= C[i - 1][2] && h >= C[i - 2][2] && h >= C[i + 1][2] && h >= C[i + 2][2]) sw.push(['h', h]); if (l <= C[i - 1][3] && l <= C[i - 2][3] && l <= C[i + 1][3] && l <= C[i + 2][3]) sw.push(['l', l]); }
    const sup = sw.filter(x => x[1] < px).map(x => x[1]).sort((a, b) => b - a)[0], res = sw.filter(x => x[1] > px).map(x => x[1]).sort((a, b) => a - b)[0];
    return { d, sell, px, sup, res, C };
  }
  async function loadAna(force) {
    if (!D || anBusy || tab !== 'analysis') return;
    const key = sel; if (!force && an && anKey === key && Date.now() - an.at < 60e3) return;
    if (!force && an && anKey === key && !__live('txAna')) return;
    anBusy = true;
    try {
      const TF = ['5m', '15m', '1h', '4h'], rs = await Promise.all(TF.map(t => api(`api/market?sym=${encodeURIComponent(key)}&tf=${t}`).catch(() => null)));
      let fm = FM; if (!fm || Date.now() - fmAt > 5 * 60e3) { try { fm = await api('api/forming'); } catch {} }
      const fr = fm && fm.markets ? fm.markets.find(x => x.sym === key) : null, htf = fr && fr.f && fr.f.htf ? fr.f.htf : null;
      const a = rs[0] && rs[0].a ? rs[0].a : (D.markets.find(x => x.sym === key) || {});
      an = { at: Date.now(), sym: key, a, lock: rs.some(r => r && r.mlock), tf: TF.map((t, i) => ({ k: { '5m': 'M5', '15m': 'M15', '1h': 'H1', '4h': 'H4' }[t], ...(tfRead(rs[i]) || { d: 0, sell: 50, none: true }) })), htf };
      if (htf) { an.tf.push({ k: 'D1', d: htf.d || 0, sell: htf.d === -1 ? 100 : htf.d === 1 ? 0 : 50, htfOnly: true }); an.tf.push({ k: 'W1', d: htf.w || 0, sell: htf.w === -1 ? 100 : htf.w === 1 ? 0 : 50, htfOnly: true }); }
      anKey = key;
    } finally { anBusy = false; }
    renderAna(true);
  }
  function renderAna(force) {
    const el = $('#txAna'); if (!el || tab !== 'analysis') return;
    if (!an || an.sym !== sel) { el.innerHTML = `<div class="tx-box tx-load">⏳ Reading ${esc(sel)} on every timeframe…</div>`; loadAna(); return; }
    loadAna();
    if (!force && el.dataset.k === an.sym + an.at) return; el.dataset.k = an.sym + an.at;
    const m = D.markets.find(x => x.sym === an.sym) || {}, dp = m.dp != null ? m.dp : 2, pt = an.a.pt || null, unit = m.unit === 'pips' ? 'pips' : 'pts';
    const T = an.tf, n = T.length, bear = T.filter(x => x.d === -1).length, bull = T.filter(x => x.d === 1).length, score = bull - bear;
    const bias = score >= 2 ? 'bull' : score <= -2 ? '' : 'mix', word = score >= 2 ? 'BULLISH' : score <= -2 ? 'BEARISH' : 'MIXED';
    const px = prices[an.sym] ? prices[an.sym][0] : m.price;
    const cells = 2 * n; let ch = ''; for (let i = 0; i < cells; i++) { const c = i - n; const on = score < 0 ? (c >= score && c < 0) : (c < score && c >= 0); ch += `<i class="${on ? (score < 0 ? 'r' : 'g') : ''}"></i>`; }
    const h1 = T.find(x => x.k === 'H1' && !x.none) || T.find(x => !x.none && !x.htfOnly) || {};
    const buyers = h1.sell != null ? 100 - h1.sell : 50;
    const near = (k, fn) => { let best = null; T.forEach(x => { if (x.htfOnly || x.none || x.k === 'M5' || x[k] == null) return; if (!best || fn(x[k], best.v)) best = { v: x[k], tf: x.k }; }); return best; };
    const sup = near('sup', (a, b) => a > b), res = near('res', (a, b) => a < b);
    const dU = v => (pt && px != null && v != null ? num(Math.abs(px - v) / pt, 1) + ' ' + unit : '');
    const m5 = T.find(x => x.k === 'M5'); let dl = null, dh = null;
    if (m5 && m5.C) { const today = dayW(Date.now()); m5.C.filter(c => dayW(c[0]) === today).forEach(c => { dl = dl == null ? c[3] : Math.min(dl, c[3]); dh = dh == null ? c[2] : Math.max(dh, c[2]); }); }
    const pos = dl != null && dh > dl && px != null ? Math.max(0, Math.min(100, (px - dl) / (dh - dl) * 100)) : null;
    const tfc = x => { const c = x.d === 1 ? 'bull' : x.d === -1 ? '' : 'neu', side = x.sell >= 50 ? 'SELL' : 'BUY', p = x.sell >= 50 ? x.sell : 100 - x.sell, col = x.d === 1 ? '#22c55e' : x.d === -1 ? '#ef4444' : x.sell > 55 ? '#ef4444' : x.sell < 45 ? '#3b82f6' : '#8b93a3';
      return `<div class="tx-tfc ${c}"><div class="h">${x.k}<i>${x.d === 1 ? '▲' : x.d === -1 ? '▼' : '◆'}</i></div><div class="l">${x.d === 1 ? 'BULLISH' : x.d === -1 ? 'BEARISH' : 'NEUTRAL'}</div>${x.htfOnly ? `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="44" fill="none" stroke="${col}" stroke-width="9" style="filter:drop-shadow(0 0 5px ${col})"/><text x="60" y="68" text-anchor="middle" fill="#fff" font-size="26" font-weight="900" font-family="system-ui">${x.d === 1 ? '▲' : x.d === -1 ? '▼' : '◆'}</text></svg>` : ringSvg(p, col, p + '%', side, '').replace('class=""', '')}</div>`; };
    el.innerHTML = `<div class="tx-box"><div class="tx-an-h"><div class="ico">${ICON.stats.replace('currentColor', '#60a5fa')}</div><div><div class="tx-h2" style="font-size:13px">Technical data</div><div class="tx-sub">Trend · support · resistance · daily range</div></div></div>
      <div class="tx-an-card ${bias}"><div class="tx-an-sym">${esc((m.name || an.sym).toUpperCase())} · ${esc(an.sym)}</div>
        <div class="tx-an-row"><div class="tx-an-big">${word}</div><div class="tx-an-px"><small>● LIVE</small><b data-px="${esc(an.sym)}">${fmt(px, dp)}</b></div></div>
        <div class="tx-an-tfs">${score <= -2 ? bear : score >= 2 ? bull : Math.max(bull, bear)} of ${n} timeframes ${score >= 2 ? 'bullish' : score <= -2 ? 'bearish' : bull >= bear ? 'bullish' : 'bearish'}</div>
        <div class="tx-meter"><div class="hd"><span>TREND METER</span><b>${score > 0 ? '+' : ''}${score}<small> /${n}</small></b></div><div class="tx-cells">${ch}<u></u></div><div class="lg"><span>BEARISH</span><span>MIXED</span><span>BULLISH</span></div>
        <div class="tx-bs"><span class="b">Buyers ${buyers}%</span><div class="bar"><i style="width:${buyers}%"></i></div><span class="s">${100 - buyers}% Sellers</span></div></div>
        <div class="tx-tfg">${T.map(tfc).join('')}</div>
        <table class="tx-tbl"><tr><th>TF</th><th>Trend</th><th>Pressure</th><th>Support</th><th>Resist.</th></tr>${T.map(x => `<tr><td>${x.k}</td><td class="${x.d === 1 ? 'g' : x.d === -1 ? 'r' : 'm'}">${x.d === 1 ? 'Bullish' : x.d === -1 ? 'Bearish' : 'Neutral'}</td><td class="${x.sell >= 50 ? 'r' : 'sp'}">${x.htfOnly ? '—' : (x.sell >= 50 ? 'Sell ' + x.sell : 'Buy ' + (100 - x.sell)) + '%'}</td><td class="sp">${x.sup != null ? num(x.sup, dp) : '—'}</td><td class="rs">${x.res != null ? num(x.res, dp) : '—'}</td></tr>`).join('')}</table>
        ${pos != null ? `<div class="tx-dlh"><div class="hd" style="font:700 10px/1 var(--tx-m);letter-spacing:.16em;color:#aeb4bf">TODAY'S RANGE (WAT)</div><div class="bar"><i style="left:${pos.toFixed(1)}%"></i></div><div class="lh"><span>L ${num(dl, dp)}</span><span>H ${num(dh, dp)}</span></div></div>` : ''}
        <div class="tx-sr"><div><small>NEAREST SUPPORT</small><b>${sup ? num(sup.v, dp) : '—'}</b>${sup ? `<u>${sup.tf}</u><span>${dU(sup.v)} below</span>` : ''}</div><div class="rs"><small>NEAREST RESISTANCE</small><b>${res ? num(res.v, dp) : '—'}</b>${res ? `<u>${res.tf}</u><span>${dU(res.v)} above</span>` : ''}</div></div>
      </div>
      <div class="tx-note">Trend per timeframe = Supertrend and EMA 20/50 agree (otherwise neutral). D1/W1 come from Prime's HTF agent. Pressure = share of up vs down candle bodies over the last 20 candles. Support/resistance = nearest swing low/high. Read-only — it does not change any signal.${an.lock ? ' Some timeframes are locked for your access level.' : ''}</div></div>`;
  }

  /* ───────── 9 · GUIDES */
  let gdT = LS.get('txGd', 'how'), gdOpen = null;
  const GUIDE = {
    how: [
      ['Chapter 1', 'Getting started', 'Open the desk, pick a market, and read your first setup.', 'Swipe to enter, then use the bottom bar: Home, Signals, Chart, Forming, News and Guides. The market box under the LIVE ticker picks the market for the Chart and Analysis. Tap the bell to switch on alerts so new signals reach your phone even when the app is closed.', 'phone'],
      ['Chapter 2', 'Notifications and alerts', 'The bell: new signals, forming setups and red-news warnings.', 'Turn on the bell once. You get a push when Prime posts a signal, when a strong setup is forming (quality 60+), 40 minutes before high-impact (red) news, and a voice warning when the news starts. During red news Prime stays out of new trades.', 'bell'],
      ['Chapter 3', 'Reading a setup', 'Side, timeframe, entry, stop-loss, targets and the result line.', 'Each card shows the timeframe (M15 = trend retest, H1 = reversion), BUY or SELL, the entry price, and the live result. Tap a card for the full view: the SL and TP tiles (a ✓ appears only when price truly reached that level), the price map, and the signal strength ring with the reasons for and against.', 'card'],
      ['Chapter 4', 'Forming setups', 'Plans that are not signals yet — and how to treat them.', 'The Forming tab shows markets that are building a setup. Their levels are locked while they form. A forming plan is not a signal until all 4 agents pass. ⛔ TP1 TOO CLOSE means the target is too near the live price after costs — skip it. ✅ TESTED SETUP marks the one forming type that tested profitable after costs.', 'forming'],
      ['Chapter 5', 'Performance', 'Today, yesterday, 7 and 30 days — live results only.', 'Signals → Performance counts only live Prime signals, never the back-test. TP hit counts only when price really reached TP1. Tap any number to list the signals behind it, and Share to send the summary.', 'perf'],
      ['Chapter 6', 'Auto-trade and access', 'Link your own cTrader, and how access codes work.', 'Menu → My cTrader links your own account (the owner\'s account stays private). Start on a demo account. Access codes come only from the owner: one code works on one phone, and the owner chooses which sections it unlocks and when it expires.', 'lock']
    ],
    edu: [
      ['Lesson 1', 'Market structure', 'Highs and lows, uptrend, downtrend and range.', 'An uptrend makes higher highs and higher lows; a downtrend makes lower highs and lower lows. A break of structure (BOS) is when price closes beyond the last swing — Prime\'s trend setups need that break on both the 1H and the 4H.', 'ms'],
      ['Lesson 2', 'Support & resistance', 'Floors and ceilings, the bounce, and the flip.', 'Support is a floor where buyers stepped in before; resistance is a ceiling where sellers did. When a level breaks it often flips: old resistance becomes new support. Analysis → Nearest support / resistance shows the closest swing levels on each timeframe.', 'sr'],
      ['Lesson 3', 'Fair value gaps (FVG / iFVG)', 'Why price returns to fill a gap.', 'An FVG is a three-candle gap where price moved so fast one side was not traded. Price often comes back to it. An iFVG is a gap that price broke through, which then flips its role. Prime waits for a fresh gap and a 15m retest before a trend entry.', 'fvg'],
      ['Lesson 4', 'Mean reversion', 'Stretched moves snap back — sometimes.', 'When a cross pair\'s 1H close is stretched 3 ATR or more from the 1H EMA50, price often snaps back toward the average. It is counter-trend, so it uses a wider stop. Treat it as higher risk.', 'rev'],
      ['Lesson 5', 'Risk and lot size', 'Why the stop decides your lot size.', 'Decide the money you can lose first, then size the lot so the distance to the stop equals that amount. Every Prime plan shows a lot size. Never move the stop further away — Prime keeps the stop-loss locked.', 'risk'],
      ['Lesson 6', 'News and spread', 'Red news and costs can turn a winner into a loser.', 'High-impact (red) news can jump price straight through levels — Prime pauses around it. Spread and commission are paid on every trade; that is why Prime skips setups where the spread is more than 3% of the stop distance.', 'news']
    ]
  };
  const EDU_V = 'v1', EDU_LEN = ['1:04', '1:00', '1:00', '1:00', '1:02', '1:03'];
  const THUMB = k => {
    const P = { phone: '<rect x="38" y="12" width="44" height="78" rx="7" fill="#0b0b0d" stroke="#f6cc4c" stroke-opacity=".6"/><rect x="44" y="26" width="32" height="6" rx="2" fill="#f6cc4c" fill-opacity=".7"/><rect x="44" y="38" width="32" height="20" rx="3" fill="#16130b"/><path d="M46 54l7-6 6 4 8-9 6 4" stroke="#2bee62" fill="none" stroke-width="1.5"/>', bell: '<path d="M44 66V50a16 16 0 1 1 32 0v16l4 5H40z" fill="none" stroke="#f6cc4c" stroke-width="3"/><circle cx="76" cy="34" r="6" fill="#ff3b3b"/>', card: '<rect x="22" y="30" width="76" height="40" rx="7" fill="#0c0909" stroke="#ef4444" stroke-opacity=".7"/><rect x="28" y="36" width="16" height="28" rx="3" fill="#16171c"/><rect x="50" y="40" width="40" height="7" rx="2" fill="#fff" fill-opacity=".85"/><rect x="50" y="53" width="28" height="5" rx="2" fill="#2bee62"/>', forming: '<circle cx="60" cy="50" r="26" fill="none" stroke="#2a2418" stroke-width="7"/><circle cx="60" cy="50" r="26" fill="none" stroke="#f6cc4c" stroke-width="7" stroke-dasharray="120 200" transform="rotate(-90 60 50)"/>', perf: '<rect x="30" y="55" width="12" height="25" fill="#7c8cff"/><rect x="48" y="40" width="12" height="40" fill="#2bee62"/><rect x="66" y="62" width="12" height="18" fill="#ff4545"/><rect x="84" y="50" width="12" height="30" fill="#f6cc4c"/>', lock: '<rect x="42" y="46" width="36" height="30" rx="5" fill="none" stroke="#f6cc4c" stroke-width="3"/><path d="M48 46v-8a12 12 0 0 1 24 0v8" fill="none" stroke="#f6cc4c" stroke-width="3"/>', ms: '<path d="M20 78l15-18 10 8 16-22 10 9 18-25 12 10" stroke="#2bee62" fill="none" stroke-width="2.5"/>', sr: '<line x1="18" x2="102" y1="34" y2="34" stroke="#ef4444" stroke-dasharray="4 3"/><line x1="18" x2="102" y1="72" y2="72" stroke="#2bee62" stroke-dasharray="4 3"/><path d="M20 60l12 10 12-30 12 30 12-30 12 30 12-20" stroke="#f6cc4c" fill="none" stroke-width="2"/>', fvg: '<rect x="30" y="56" width="12" height="24" fill="#22c55e"/><rect x="52" y="30" width="12" height="44" fill="#22c55e"/><rect x="74" y="20" width="12" height="20" fill="#22c55e"/><rect x="26" y="40" width="70" height="16" fill="#f6cc4c" fill-opacity=".18" stroke="#f6cc4c" stroke-dasharray="3 3"/>', rev: '<line x1="16" x2="104" y1="56" y2="56" stroke="#7c8cff" stroke-dasharray="4 3"/><path d="M18 56c20 0 30-36 46-36s20 30 38 34" stroke="#f6cc4c" fill="none" stroke-width="2.5"/>', risk: '<path d="M60 18l34 60H26z" fill="none" stroke="#f6cc4c" stroke-width="3"/><path d="M60 40v18" stroke="#f6cc4c" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="67" r="2.5" fill="#f6cc4c"/>', news: '<rect x="26" y="24" width="68" height="52" rx="6" fill="none" stroke="#ef4444" stroke-width="2.5"/><path d="M36 40h48M36 52h48M36 64h30" stroke="#ef4444" stroke-opacity=".7" stroke-width="3"/>' };
    return `<svg viewBox="0 0 120 100" width="120" height="100" style="position:absolute;bottom:4px;opacity:.75">${P[k] || ''}</svg>`;
  };
  function renderGuides() {
    if (tab !== 'guides') document.querySelectorAll('.tx-vid').forEach(v => { try { v.pause(); } catch {} });
    const el = $('#txGuides'); if (!el || tab !== 'guides' || (el.dataset.k === gdT + gdOpen)) return; el.dataset.k = gdT + gdOpen;
    const vid = gdT === 'edu';
    el.innerHTML = `<div class="tx-h1">Guides</div><div class="tx-seg sm" id="txGdT"><button data-k="how" class="${gdT === 'how' ? 'on' : ''}">How to use the app</button><button data-k="edu" class="${gdT === 'edu' ? 'on' : ''}">Education</button></div>
      <div class="tx-sub" style="margin:10px 2px 0">${gdT === 'how' ? 'The Sentinel FX Prime walkthrough, topic by topic. Tap a card to open the lesson.' : 'Six short video lessons (about 1 minute each), from market structure to news and spread. Tap a lesson to play it.'}</div>
      <div class="tx-gd">${GUIDE[gdT].map((g, i) => `<div class="tx-gc${gdOpen === i ? ' open' : ''}" data-i="${i}">${vid ? (gdOpen === i ? `<div class="th v"><video class="tx-vid" src="/edu/edu${i + 1}-${EDU_V}.mp4" poster="edu/edu${i + 1}.jpg" controls playsinline preload="metadata"></video></div>` : `<div class="th v"><img class="po" src="edu/edu${i + 1}.jpg" alt="" loading="lazy"><div class="play vp"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M8 5.5v13l11-6.5z" fill="#1a1300"/></svg></div><span class="len">${EDU_LEN[i]}</span></div>`) : `<div class="th"><div class="cap">${'GB_FX PRIME · ' + g[0].toUpperCase()}</div><div class="tt">${esc(g[1])}</div>${THUMB(g[4])}<div class="play">${ICON.play}</div></div>`}
        <div class="bd"><span class="ch">${g[0].toUpperCase()}</span><h4>${esc(g[1])}</h4><p>${esc(g[2])}</p><div class="full">${esc(g[3])}</div><button class="sh" data-sh="${i}">${ICON.share.replace('<svg', '<svg width="14" height="14"')} Share</button></div></div>`).join('')}</div>
      <div class="tx-note">Education only — not financial advice. Trading carries risk.</div>`;
    $('#txGdT').onclick = e => { const b = e.target.closest('button'); if (!b) return; gdT = b.dataset.k; gdOpen = null; LS.set('txGd', gdT); renderGuides(); };
    el.querySelectorAll('.tx-gc').forEach(c => (c.onclick = e => { const sh = e.target.closest('[data-sh]'); const g = GUIDE[gdT][+c.dataset.i]; if (sh) { e.stopPropagation(); txShare('Sentinel FX Prime · ' + g[1], `📘 ${g[1]} — ${g[3]}`); return; } if (e.target.closest('video')) return; gdOpen = gdOpen === +c.dataset.i ? null : +c.dataset.i; renderGuides(); if (vid && gdOpen != null) { const v = el.querySelector('.tx-vid'); if (v) { v.play().catch(() => {}); setTimeout(() => v.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60); } } }));
  }

  /* ───────── 10 · HOME hub — every tab stays reachable */
  let hmSig = '';
  let hmN = 30;
  function hmDay(t) { const k = dayW(t), now = Date.now(); return k === dayW(now) ? 'Today' : k === dayW(now - 864e5) ? 'Yesterday' : dmW(t); }
  function renderHome(force) {
    const el = $('#txHome'); if (!el || tab !== 'home') return;
    if (!D) { el.innerHTML = '<div class="tx-box tx-load">⏳ Connecting to the desk…</div>'; return; }
    const e = nextRed(), all = D.signals.filter(s => !s.bt).sort((a, b) => b.t - a.t), list = all.slice(0, hmN);
    const sig = [e && e.t, hmN, Math.floor(Date.now() / 60000), ...list.map(s => s.id + s.status + s.pts)].join('|');
    if (!force && sig === hmSig && el.firstChild) return; hmSig = sig;
    const run = all.filter(isOpen).length, tp = all.filter(s => s.tpHit && s.tpHit[0]).length, sl = all.filter(s => s.status === 'STOPPED').length;
    let day = '', rows = '';
    for (const s of list) { const d = hmDay(s.t); if (d !== day) { day = d; rows += `<div class="tx-full-h" style="margin:14px 14px 2px">${esc(d)}</div>`; } rows += cardH(s); }
    el.innerHTML = `${e ? `<div class="tx-news"><span class="d"></span><div class="t"><b>Next red news · ${esc(e.country || '')}</b><span>${esc(e.title || 'High-impact release')} · ${hmW(e.t)} WAT</span></div><span class="c" id="txNc">${cdTxt(e.t - Date.now())}</span></div>` : ''}
      <div class="tx-box" style="padding:0;margin-top:12px">
        <div class="tx-list-h"><div class="tx-ic"><i></i></div><div style="flex:1;min-width:0"><div style="display:flex;align-items:center;gap:8px"><span class="tx-h2">All signals</span><span class="tx-cnt">${all.length}</span></div>
        <div class="tx-sub" style="margin-top:4px">Every live signal Prime has dropped, newest first${all.length ? ` · ${run} running · ${tp} hit TP · ${sl} stop loss` : ''}</div></div></div>
        ${all.length ? rows : `<div class="tx-empty">📡 No signal yet.<small>Prime posts only when all 4 agents pass. Max ${D.settings.dailyCap || 5} per market per day — a limit, not a target.</small></div>`}
        ${all.length > hmN ? `<button class="tx-more" id="txHmMore">Show more · ${all.length - hmN} older</button>` : ''}
      </div>`;
    el.querySelectorAll('.tx-sc').forEach(c => (c.onclick = () => openSig(c.dataset.id)));
    const mb = el.querySelector('#txHmMore'); if (mb) mb.onclick = () => { hmN += 30; renderHome(true); };
  }
  /* ☰ menu: the sections that are not on the bottom bar (they were on the old Home grid) */
  let lkSig = '';
  function renderLinks() {
    const el = $('#txLinks'); if (!el || tab !== 'more') return;
    const own = !!(ME && ME.owner), mem = !!(ME && !ME.owner);
    const T = [['signal', 'Setups'], ['stats', 'Performance'], ['analysis', 'Analysis'], ['forming', 'Forming'], ['reversal', 'Reversals'], ['screener', 'Screener'], ['chart', 'Chart'], ['news', 'News'], ['guides', 'Guides']];
    if (own || (mem && (ME.feats || []).includes('ctrader'))) T.push(['myct', 'My cTrader']);
    if (own) T.push(['owner', 'Owner panel']);
    T.push(['home', 'Home'], ['_ref', 'Refresh'], ['_dl', 'Get the app']);
    const sig = [own, mem, (ME && ME.feats || []).join()].join('|'); if (sig === lkSig && el.firstChild) return; lkSig = sig;
    const ic = { _ref: ICON.refresh, _dl: ICON.dl, signal: ICON.signal, owner: ICON.owner };
    el.innerHTML = `<div class="tx-full-h" style="margin:18px 4px 0">EVERYTHING IN PRIME</div><div class="tx-hgrid">${T.map(([t, l]) => `<button data-t="${t}" class="${t[0] === '_' ? '' : lkCls(t)}">${ic[t] || ICON[t] || ICON.more}${l}</button>`).join('')}</div>`;
    el.querySelector('.tx-hgrid').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; const t = b.dataset.t; if (t === '_ref') return $('#bRef').click(); if (t === '_dl') return $('#bDl').click(); setTab(t); };
  }

  /* ───────── wiring: wrap the existing functions (same behaviour + the new look) */
  /* ───────── LOOK SWITCH (owner controls it for every phone): 'new' = this look · 'old' = the classic Prime look. The welcome screen is the same in both. */
  let MODE = LS.get('uiMode', 'new') === 'old' ? 'old' : 'new';
  const isNew = () => MODE === 'new';
  const NEW_TABS = ['home', 'guides', 'chart'];
  function applyMode(m, first) {
    m = m === 'old' ? 'old' : 'new'; if (!first && m === MODE) return; MODE = m; LS.set('uiMode', m);
    document.body.classList.toggle('tx', m === 'new');
    const css = $('#txCss'); if (css) css.disabled = m !== 'new';
    const nav = $('#nav');
    if (m === 'new') buildNav();
    else {
      if (nav && nav.dataset.tx) { nav.innerHTML = NAV0; delete nav.dataset.tx; }
      document.querySelectorAll('#mbTape .tx-live, #mbTrk .tx-nrn').forEach(e => e.remove());
      if (txOpen) { txOpen = null; tdOpen = null; }
    }
    try { if (ME) _applyMe(); } catch {}
    const t = m === 'old' && NEW_TABS.includes(tab) ? 'signal' : tab;
    if (!first) { txSig = ''; dtSig = ''; pfSig = ''; hmSig = ''; setTab(t); }
  }
  function txRender(force) {
    if (!isNew()) return;
    try { segSync(); navSync(); avatar(); ticker(); } catch (e) { console.warn('tx', e); }
    try { renderSetups(force); } catch (e) { console.warn('txSetups', e); }
    try { renderPerf(force); } catch (e) { console.warn('txPerf', e); }
    try { renderAna(force); } catch (e) { console.warn('txAna', e); }
    try { renderGuides(); } catch (e) { console.warn('txGuides', e); }
    try { renderHome(force); } catch (e) { console.warn('txHome', e); }
    try { renderLinks(); } catch (e) { console.warn('txLinks', e); }
  }
  const _setTab = setTab;
  setTab = function (t) { if (!isNew() && NEW_TABS.includes(t)) t = 'signal'; if (t !== 'signal' && txOpen) { txOpen = null; tdOpen = null; } _setTab(t); txRender(true); };
  const _renderAll = renderAll;
  renderAll = function () { const want = D && D.settings ? (D.settings.ui === 'old' ? 'old' : 'new') : MODE; if (want !== MODE) applyMode(want); _renderAll.apply(this, arguments); txRender(false); };
  const _placeLast = placeLast;
  placeLast = function () { _placeLast(); if (!isNew()) return; const slot = $('#txSlot'), ls = $('#lastSig'); if (txOpen && tab === 'signal' && slot && ls) { if (ls.parentNode !== slot) slot.appendChild(ls); ls.style.display = ''; } };
  const _applyMe = applyMe;
  applyMe = function () { _applyMe(); if (!isNew()) return; avatar(); hmSig = ''; txRender(true); };
  const _renderMktBar = renderMktBar;
  renderMktBar = function () { _renderMktBar(); if (isNew()) try { ticker(); } catch {} };

  /* owner panel: the look switch card (owner only — members never see it) */
  const _renderOwner = renderOwner;
  renderOwner = function () {
    _renderOwner();
    const el = $('#ownerTab'); if (!el || tab !== 'owner' || !owKey || !OW || el.querySelector('#txLook')) return;
    const card = document.createElement('div'); card.id = 'txLook';
    card.style.cssText = 'background:linear-gradient(135deg,#1c1505,#0c0a06);border:1.5px solid #8a6210;border-radius:14px;padding:14px;margin-top:10px';
    const cur = D && D.settings && D.settings.ui === 'old' ? 'old' : 'new';
    const btn = (k, l, sub) => `<button data-ui="${k}" style="flex:1;min-width:0;padding:12px 8px;border-radius:12px;border:1.5px solid ${cur === k ? '#f6cc4c' : '#3a2a06'};background:${cur === k ? 'linear-gradient(180deg,#3a2a06,#1a1204)' : '#0b0b0c'};color:${cur === k ? '#ffe08a' : '#cbb27a'};font:800 13px/1.25 system-ui,sans-serif;text-align:center">${cur === k ? '✅ ' : ''}${l}<br><span style="font:500 11px/1.3 system-ui,sans-serif;color:#a8996f">${sub}</span></button>`;
    card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><span style="color:#f6cc4c;font-weight:800;font-size:12.5px;letter-spacing:1px">📱 APP LOOK</span><span class="mut" style="font-size:10.5px">for every phone</span></div>
      <div style="display:flex;gap:8px;margin-top:10px">${btn('new', '✨ New look', 'Home · Signals · Chart · Forming · News · Guides')}${btn('old', '🏛 Classic look', 'the original Prime screens')}</div>
      <div class="mut" style="font-size:11.5px;line-height:1.45;margin-top:9px">Changes the look on every phone (members too) within about a minute. Signals, rules, alerts and member locks are exactly the same in both. The welcome screen stays the same in both looks.</div>`;
    const h = el.querySelector('.hdr') || el.querySelector('#owBack'); if (h) h.after(card); else el.prepend(card);
    card.onclick = async e => {
      const b = e.target.closest('[data-ui]'); if (!b || b.dataset.ui === cur) return;
      b.disabled = true; b.innerHTML = '⏳ Switching…';
      try { await ownerCall('settings', { ui: b.dataset.ui }); await loadDesk(); toast(b.dataset.ui === 'old' ? '🏛 Classic look is on for everyone' : '✨ New look is on for everyone'); }
      catch (err) { toast('Could not switch: ' + err.message); }
      setTab('owner');
    };
  };

  sections(); header(); splash();
  applyMode(MODE, true);
  $('#nav').onclick = e => { const b = e.target.closest('button'); if (b) setTab(b.dataset.t); };
  if (ME) applyMe();
  setTab(isNew() && NEW_TABS.includes(LS.get('tab', '')) ? LS.get('tab') : (NEW_TABS.includes(tab) && !isNew() ? 'signal' : tab || 'signal'));
  setInterval(() => { if (!isNew()) return; try { ticker(); const c = $('#txNc'), e = nextRed(); if (c && e) c.textContent = cdTxt(e.t - Date.now()); } catch {} }, 30e3);
  window.TX = { openSig, closeSig, loadAna, applyMode, mode: () => MODE };
})();
