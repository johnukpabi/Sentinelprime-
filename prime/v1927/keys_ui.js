
/* v1.9.27 🔑 KEY LEVELS: new section (owner Nov 14: "Do all and can you create another folder on it").
   The five key levels (OHP · OLP · FVG · Order Block · Rejection Block) drawn on D / H4 / H1 for every market.
   DISPLAY ONLY: no signals, no trades, no rule changes. Each level shows what the honest 17-year test found.
   Members: locked until the owner switches "🔑 Key Levels" on for their code (the server refuses the data too). */
(function () {
  try {
    TAB_FEAT.keys = 'keys';
    const css = document.createElement('style');
    css.textContent = '#txKeys{padding:12px!important}#txKeys .kh{font:800 18px/1.2 Orbitron,Inter,sans-serif;color:#d4af37;letter-spacing:.5px}#txKeys .ks{color:#a1a1aa;font-size:12.5px;margin:4px 0 10px}' +
      '#txKeys .kc{background:#0b0b0e;border:1px solid #26262c;border-radius:12px;padding:10px 12px;margin:10px 0}#txKeys .kc h4{margin:0 0 6px;font-size:13px;color:#f3d77a;letter-spacing:.4px}' +
      '#txKeys .kbar{display:flex;gap:6px;align-items:center;flex-wrap:wrap}#txKeys select{flex:1;min-width:130px;background:#111116;color:#fff;border:1px solid #33333b;border-radius:9px;padding:8px;font-size:13px}' +
      '#txKeys .tfb{display:flex;gap:4px}#txKeys .tfb button{background:#111116;color:#c9c9cf;border:1px solid #33333b;border-radius:8px;padding:7px 11px;font-weight:700;font-size:12px}#txKeys .tfb button.on{background:#17140a;border-color:#d4af37;color:#f3d77a}' +
      '#txKeys .lv{display:flex;justify-content:space-between;gap:8px;align-items:center;border-bottom:1px solid #1a1a1f;padding:7px 0;font-size:12.5px}#txKeys .lv:last-child{border-bottom:0}' +
      '#txKeys .kb{display:inline-block;font-size:10.5px;font-weight:800;border-radius:5px;padding:1px 6px;margin-right:5px;border:1px solid}#txKeys .mut{color:#8b8b94}#txKeys .sm{font-size:12px}#txKeys .up{color:#3b9eff}#txKeys .dn{color:#ff4d4f}#txKeys .gd{color:#d4af37}' +
      '#txKeys table{width:100%;border-collapse:collapse;font-size:11.5px}#txKeys td,#txKeys th{padding:5px 3px;border-bottom:1px solid #1d1d22;text-align:left;vertical-align:top}#txKeys th{color:#8b8b94;font-weight:600}' +
      '#txKeys .row{cursor:pointer}#txKeys .note{font-size:11.5px;color:#a1a1aa;border-left:3px solid #5a4a17;padding:4px 8px;margin-top:8px}#txKeys .lg{display:flex;flex-wrap:wrap;gap:8px;font-size:11px;color:#a1a1aa;margin-top:6px}#txKeys .lg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px}';
    document.head.appendChild(css);
    const KC = { OB: '#3b9eff', RB: '#a78bfa', FVG: '#d4af37', OHP: '#ff8a4c', OLP: '#34d399' };
    const KN = { OB: 'Order Block', RB: 'Rejection Block', FVG: 'Fair Value Gap', OHP: 'Old High Purged', OLP: 'Old Low Purged' };
    const esc2 = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const fx = (v, dp) => v == null || !isFinite(v) ? '—' : (+v).toFixed(dp == null ? 5 : dp);
    let K = null, SC = null, sym = null, tf = 'D', busy = false, iv = null;
    try { tf = localStorage.getItem('sfx.kTf') || 'D'; sym = localStorage.getItem('sfx.kSym') || null; } catch (e) { }
    function sec() {
      let el = document.getElementById('txKeys'); if (el) return el;
      el = document.createElement('section'); el.id = 'txKeys'; el.dataset.tabs = 'keys'; el.className = 'card';
      el.style.display = typeof tab !== 'undefined' && tab === 'keys' ? '' : 'none';
      el.innerHTML = '<div class="kh">🔑 KEY LEVELS</div><div class="ks">⏳ Loading…</div>';
      (document.querySelector('main') || document.body).appendChild(el); return el;
    }
    function mkts() { try { return (D && D.markets ? D.markets : []).filter(m => !m.syn); } catch (e) { return []; } }
    async function load() {
      if (busy) return; busy = true;
      try {
        const ms = mkts(); if (!sym || !ms.some(m => m.sym === sym)) sym = ms.some(m => m.sym === 'XAUUSD') ? 'XAUUSD' : ms[0] ? ms[0].sym : 'EURUSD';
        const [a, b] = await Promise.all([fetch('/api/keys?s=' + encodeURIComponent(sym) + '&tf=' + tf, { credentials: 'same-origin', cache: 'no-store' }), fetch('/api/keys/scan?tf=' + tf, { credentials: 'same-origin', cache: 'no-store' })]);
        if (a.ok) K = await a.json(); if (b.ok) SC = await b.json(); render();
      } catch (e) { } finally { busy = false; }
    }
    function chart(k) {
      const C = k.candles || []; if (C.length < 5) return '<div class="sm mut">Candles still loading…</div>';
      const W = 360, H = 240, R = 58, n = C.length, cw = (W - R - 4) / n, dp = k.dp;
      let hi = Math.max(...C.map(c => c[2])), lo = Math.min(...C.map(c => c[3])); const span0 = hi - lo;
      const near = (k.levels || []).filter(z => z.top <= hi + span0 * 0.25 && z.bot >= lo - span0 * 0.25);
      for (const z of near) { hi = Math.max(hi, z.top); lo = Math.min(lo, z.bot); }
      const pad = (hi - lo) * 0.06; hi += pad; lo -= pad; const Y = p => 6 + (hi - p) / (hi - lo) * (H - 12);
      const X = t => { let i = C.findIndex(c => c[0] >= t); if (i < 0) i = n - 1; return 2 + i * cw; };
      let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;background:#07070a;border-radius:10px;border:1px solid #1d1d22">`;
      for (const z of near) {   // zones first (behind the candles)
        const col = KC[z.k], x0 = X(z.t), x1 = W - R;
        if (z.k === 'OHP' || z.k === 'OLP') { const y = Y(z.lvl); s += `<line x1="${x0}" x2="${x1}" y1="${y}" y2="${y}" stroke="${col}" stroke-width="1.3" stroke-dasharray="5 3"/><text x="${x0 + 2}" y="${y + (z.k === 'OHP' ? -3 : 10)}" fill="${col}" font-size="9" font-weight="800">${z.k}</text>`; continue; }
        const y0 = Y(z.top), y1 = Y(z.bot), c2 = z.k === 'OB' ? (z.d > 0 ? '#3b9eff' : '#ff4d4f') : col;
        s += `<rect x="${x0}" y="${y0}" width="${Math.max(2, x1 - x0)}" height="${Math.max(1.5, y1 - y0)}" fill="${c2}" fill-opacity="${z.st === 'in' ? .32 : .18}" stroke="${c2}" stroke-opacity=".7" stroke-width="${z.st === 'in' ? 1.4 : .8}"/><text x="${x1 - 3}" y="${y0 + 9}" fill="${c2}" font-size="9" font-weight="800" text-anchor="end">${z.k}${z.d > 0 ? '▲' : '▼'}</text>`;
      }
      const oy = Y(k.oh), ly = Y(k.ol);
      s += `<line x1="2" x2="${W - R}" y1="${oy}" y2="${oy}" stroke="#55555e" stroke-width=".8" stroke-dasharray="2 3"/><text x="${W - R + 3}" y="${oy + 3}" fill="#8b8b94" font-size="9">OH ${fx(k.oh, dp)}</text>`;
      s += `<line x1="2" x2="${W - R}" y1="${ly}" y2="${ly}" stroke="#55555e" stroke-width=".8" stroke-dasharray="2 3"/><text x="${W - R + 3}" y="${ly + 3}" fill="#8b8b94" font-size="9">OL ${fx(k.ol, dp)}</text>`;
      C.forEach((c, i) => { const x = 2 + i * cw + cw / 2, up = c[4] >= c[1], col = up ? '#3b9eff' : '#ff4d4f', yb = Y(Math.max(c[1], c[4])), yb2 = Y(Math.min(c[1], c[4]));
        s += `<line x1="${x}" x2="${x}" y1="${Y(c[2])}" y2="${Y(c[3])}" stroke="${col}" stroke-width=".9"/><rect x="${x - cw * .36}" y="${yb}" width="${cw * .72}" height="${Math.max(.8, yb2 - yb)}" fill="${col}"/>`; });
      const py = Y(k.price); s += `<line x1="2" x2="${W - R}" y1="${py}" y2="${py}" stroke="#d4af37" stroke-width="1" stroke-dasharray="3 2"/><rect x="${W - R + 1}" y="${py - 7}" width="${R - 3}" height="14" rx="3" fill="#d4af37"/><text x="${W - R + 4}" y="${py + 3.5}" fill="#0b0b0b" font-size="9.5" font-weight="800">${fx(k.price, dp)}</text>`;
      return s + '</svg>';
    }
    const stTxt = z => z.st === 'in' ? '<b class="gd">🎯 price is IN it</b>' : z.st === 'tested' ? '<span class="mut">tested</span>' : '<span style="color:#86efac">fresh</span>';
    function lvRow(z, dp, withSym) {
      const col = KC[z.k], dir = z.d > 0 ? '<b class="up">▲ bullish</b>' : '<b class="dn">▼ bearish</b>';
      const zone = z.k === 'OHP' || z.k === 'OLP' ? fx(z.lvl, dp) : fx(z.bot, dp) + ' – ' + fx(z.top, dp);
      return `<div class="lv ${withSym ? 'row' : ''}" ${withSym ? `data-s="${esc2(z.sym)}"` : ''}><div><span class="kb" style="color:${col};border-color:${col}">${z.k}</span>${withSym ? `<b>${esc2(z.sym)}</b> ` : ''}${dir}<div class="sm mut" style="margin-top:2px">${zone} · ${stTxt(z)}${z.st === 'in' ? '' : ` · ${z.dist} ATR away`}</div></div><div class="sm" style="text-align:right;white-space:nowrap">Test: ${esc2(z.h)}</div></div>`;
    }
    function render() {
      const el = sec(); const ms = mkts();
      const opts = ms.map(m => `<option value="${esc2(m.sym)}" ${m.sym === sym ? 'selected' : ''}>${esc2(m.sym)}${m.name ? ' · ' + esc2(m.name) : ''}</option>`).join('');
      const k = K && !K.error ? K : null, dp = k ? k.dp : 5, H = (k && k.honest) || (SC && SC.honest) || {};
      const lvs = k && k.levels ? k.levels : [];
      const scan = SC && SC.rows ? SC.rows : [];
      el.innerHTML = `<div class="kh">🔑 KEY LEVELS</div><div class="ks">The five key levels, drawn for you on every market: <b>OHP · OLP · FVG · Order Block · Rejection Block</b>. For reference only: these are <b>not signals</b> and the app never trades them.</div>
        <div class="kc"><div class="kbar"><select id="kSym">${opts || `<option>${esc2(sym || 'EURUSD')}</option>`}</select><div class="tfb">${['D', 'H4', 'H1'].map(t => `<button data-tf="${t}" class="${t === tf ? 'on' : ''}">${t === 'D' ? 'Daily' : t}</button>`).join('')}</div></div>
          <div style="margin-top:10px">${k ? chart(k) : `<div class="sm mut">${esc2((K && (K.error || K.why)) || 'Loading the chart…')}</div>`}</div>
          <div class="lg"><span><i style="background:#3b9eff"></i>OB bull</span><span><i style="background:#ff4d4f"></i>OB bear</span><span><i style="background:#a78bfa"></i>RB</span><span><i style="background:#d4af37"></i>FVG</span><span><i style="background:#ff8a4c"></i>OHP</span><span><i style="background:#34d399"></i>OLP</span><span><i style="background:#55555e"></i>OH/OL = 20-candle old high/low</span></div></div>
        <div class="kc"><h4>📍 LEVELS ON ${esc2(sym || '')} · ${tf === 'D' ? 'DAILY' : tf} (${lvs.length})</h4>${lvs.length ? lvs.map(z => lvRow(z, dp)).join('') : '<div class="sm mut">No open level on this chart right now (broken levels are removed).</div>'}</div>
        <div class="kc"><h4>🎯 PRICE AT A LEVEL NOW · ${tf === 'D' ? 'DAILY' : tf} · all markets (${scan.length})</h4><div class="sm mut" style="margin-bottom:4px">Markets where price is inside a level or within 0.25 ATR of one. Tap a row to open its chart. Test results come from 28 forex pairs + Gold/Silver; oil, crypto and exotic pairs were not tested.</div>${scan.length ? scan.slice(0, 40).map(z => lvRow(z, z.dp, true)).join('') : '<div class="sm mut">No market is at a level right now.</div>'}</div>
        <div class="kc"><h4>🧪 WHAT THE HONEST TEST FOUND · 2009–2026 · 28 forex + Gold + Silver</h4><table><tr><th>Level</th><th>Daily</th><th>H4</th><th>H1</th></tr>${['OB', 'RB', 'FVG', 'OHP', 'OLP'].map(x => H[x] ? `<tr><td><b style="color:${KC[x]}">${x}</b> <span class="mut">${KN[x]}</span></td><td>${esc2(H[x].D)}</td><td>${esc2(H[x].H4)}</td><td>${esc2(H[x].H1)}</td></tr>` : '').join('')}</table>
          <div class="note"><b>Straight talk:</b> on their own, Order Blocks, Rejection Blocks and old high/low purges <b>lost money</b> in the 17-year test (with real costs and no peeking at the future). Only the <b>Daily FVG</b> made a small profit, and Prime already uses its best version in 💠 PRIME X (Lone Gap). Use these levels as a map, not as entry signals.</div></div>`;
      const sel = el.querySelector('#kSym'); if (sel) sel.onchange = () => { sym = sel.value; try { localStorage.setItem('sfx.kSym', sym); } catch (e) { } K = null; render(); load(); };
      el.querySelectorAll('.tfb button').forEach(b => (b.onclick = () => { tf = b.dataset.tf; try { localStorage.setItem('sfx.kTf', tf); } catch (e) { } K = null; SC = null; render(); load(); }));
      el.querySelectorAll('.lv.row').forEach(r => (r.onclick = () => { sym = r.dataset.s; try { localStorage.setItem('sfx.kSym', sym); } catch (e) { } K = null; render(); load(); window.scrollTo(0, 0); }));
    }
    const _set = setTab; setTab = function (t) { if (t === 'keys') sec(); const r = _set.apply(this, arguments); try { if (tab === 'keys') { render(); load(); if (!iv) iv = setInterval(() => { if (tab === 'keys' && !document.hidden) load(); }, 60e3); } } catch (e) { } return r; };
    window.PKEYS = { open: () => setTab('keys'), load };
    setTimeout(() => { try { sec(); if (typeof tab !== 'undefined' && tab === 'keys') setTab('keys'); } catch (e) { } }, 0);
  } catch (e) { console.warn('keys tab', e); }
})();
