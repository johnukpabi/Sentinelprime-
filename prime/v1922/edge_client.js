
/* v1.9.22 💠 PRIME X · EDGE STACK tab (owner: "create something greater than Prime, 3x better").
   One watch-only book of every edge that passed an honest test: 💎 Prime Plus + 🧲 Lone Gap (Daily) + ↩ Daily Fade (½ risk).
   LOCKED for members until the owner switches "💠 PRIME X Edge Stack" on for their code (the server refuses the data too). Never auto-trades. */
(function () {
  try {
    TAB_FEAT.edge = 'edge';
    const css = document.createElement('style');
    css.textContent = '#txEdge{padding:12px!important}#txEdge .exh{font:800 18px/1.2 Orbitron,Inter,sans-serif;color:#d4af37;letter-spacing:.5px}#txEdge .exs{color:#a1a1aa;font-size:12.5px;margin:4px 0 10px}' +
      '#txEdge .exc{background:#0b0b0e;border:1px solid #26262c;border-radius:12px;padding:10px 12px;margin:10px 0}#txEdge .exc h4{margin:0 0 6px;font-size:13px;color:#f3d77a;letter-spacing:.4px}' +
      '#txEdge table{width:100%;border-collapse:collapse;font-size:12px}#txEdge td,#txEdge th{padding:5px 3px;border-bottom:1px solid #1d1d22;text-align:left}#txEdge th{color:#8b8b94;font-weight:600}#txEdge .r{text-align:right}' +
      '#txEdge .up{color:#3b9eff}#txEdge .dn{color:#ff4d4f}#txEdge .gd{color:#d4af37}#txEdge .mut{color:#8b8b94}#txEdge .sm{font-size:12px}#txEdge .bdg{display:inline-block;font-size:11px;font-weight:700;border-radius:6px;padding:2px 6px;margin-right:4px;background:#17140a;border:1px solid #5a4a17;color:#f3d77a}' +
      '#txEdge .kp{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#txEdge .kp div{background:#111116;border-radius:9px;padding:7px;text-align:center}#txEdge .kp b{display:block;font-size:16px}#txEdge .kp small{color:#8b8b94;font-size:10.5px}' +
      '#txEdge .tr{border:1px solid #2a2a31;border-radius:11px;padding:9px 10px;margin:8px 0;background:#0d0d11}#txEdge .tr.open{border-color:#5a4a17}#txEdge .rw{display:flex;justify-content:space-between;font-size:12.5px;padding:2px 0}#txEdge .note{font-size:11.5px;color:#a1a1aa;border-left:3px solid #5a4a17;padding:4px 8px;margin-top:8px}';
    document.head.appendChild(css);
    function sec() {
      let el = document.getElementById('txEdge'); if (el) return el;
      el = document.createElement('section'); el.id = 'txEdge'; el.dataset.tabs = 'edge'; el.className = 'card';
      el.style.display = typeof tab !== 'undefined' && tab === 'edge' ? '' : 'none';
      el.innerHTML = '<div class="exh">💠 PRIME X</div><div class="exs">⏳ Loading the Edge Stack…</div>';
      (document.querySelector('main') || document.body).appendChild(el); return el;
    }
    let ED = null, busy = false;
    const fx = (v, dp) => v == null || !isFinite(v) ? '—' : (+v).toFixed(dp == null ? 5 : dp);
    const wt = t => { if (!t) return '—'; const x = new Date(t + 3600e3).toISOString(); return x.slice(5, 10).replace('-', '/') + ' ' + x.slice(11, 16); };
    const sgn = v => (v >= 0 ? '+' : '') + (+v).toFixed(2);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    async function load() { if (busy) return; busy = true; try { const r = await fetch('/api/edge', { credentials: 'same-origin', cache: 'no-store' }); if (r.ok) { ED = await r.json(); render(); } } catch (e) { } finally { busy = false; } }
    function box(x) {   // 📐 long/short drawing: blue TP side, red SL side, white entry, gold = price now
      const dp = x.dp, tp = x.tp != null ? x.tp : x.t1 != null ? x.t1 : null, lv = [x.entry, x.sl, tp, x.now, x.slNow].filter(v => v != null && isFinite(v));
      let hi = Math.max(...lv), lo = Math.min(...lv); const pad = (hi - lo) * 0.14 || hi * 0.001; hi += pad; lo -= pad;
      const W = 320, H = 92, Y = p => 4 + (hi - p) / (hi - lo) * (H - 8), x0 = 74, x1 = W - 66; let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;margin:6px 0 2px">`;
      if (tp != null) s += `<rect x="${x0}" y="${Math.min(Y(x.entry), Y(tp))}" width="${x1 - x0}" height="${Math.max(1, Math.abs(Y(tp) - Y(x.entry)))}" fill="rgba(59,158,255,.22)"/>`;
      s += `<rect x="${x0}" y="${Math.min(Y(x.entry), Y(x.sl))}" width="${x1 - x0}" height="${Math.max(1, Math.abs(Y(x.sl) - Y(x.entry)))}" fill="rgba(255,77,79,.24)"/>`;
      const ln = (p, col, lab, dash) => `<line x1="${x0}" x2="${x1}" y1="${Y(p)}" y2="${Y(p)}" stroke="${col}" stroke-width="1.5"${dash ? ' stroke-dasharray="4 3"' : ''}/><text x="${x0 - 4}" y="${Y(p) + 3.5}" fill="${col}" font-size="10" font-weight="700" text-anchor="end">${lab}</text>`;
      if (tp != null) s += ln(tp, '#3b9eff', (x.tp != null ? 'TP ' : '2R ') + fx(tp, dp));
      s += ln(x.sl, '#ff4d4f', 'SL ' + fx(x.sl, dp)) + ln(x.entry, '#e5e5e5', 'IN ' + fx(x.entry, dp));
      if (x.slNow != null && x.slNow !== x.sl) s += `<text x="${x1 + 4}" y="${Y(x.slNow) + 14}" fill="#86efac" font-size="9.5">🛡 SL at entry</text>`;
      if (x.now != null && x.st === 'open') s += `<line x1="${x0}" x2="${x1 + 6}" y1="${Y(x.now)}" y2="${Y(x.now)}" stroke="#d4af37" stroke-width="1.2" stroke-dasharray="2 2"/><circle cx="${x1}" cy="${Y(x.now)}" r="3.2" fill="#d4af37"/><text x="${x1 + 8}" y="${Y(x.now) + 3.5}" fill="#d4af37" font-size="10" font-weight="700">now ${fx(x.now, dp)}</text>`;
      return s + '</svg>';
    }
    const NAME = { PLUS: '💎 PRIME PLUS', LONE: '🧲 LONE GAP', FADE: '↩ DAILY FADE' };
    function card(x) {
      const up = x.d > 0, risk = Math.abs(x.entry - x.sl), mv = x.now != null && risk > 0 ? (x.now - x.entry) * x.d / risk : null;
      const st = x.st === 'open' ? `<b class="gd">OPEN${mv != null ? ` · ${sgn(mv)}R now` : ''}</b>` : `<b class="${x.r > 0 ? 'up' : x.r === 0 ? 'mut' : 'dn'}">${x.r > 0 ? '✅' : x.r === 0 ? '🛡' : x.st === 'time' ? '⏱' : '❌'} ${sgn(x.r || 0)}R</b>`;
      const ex = x.src === 'PLUS' ? `TP ${fx(x.tp, x.dp)} = 0.25× stop (close all) · SL locked · time stop ${wt(x.until)}` : x.src === 'LONE' ? `No fixed TP: exit when a Daily candle CLOSES back past ${fx(x.edge, x.dp)} (inside the gap) or after 30 Daily candles. SL moves to entry once price reaches +1R.` : `TP ${fx(x.tp, x.dp)} (2R) · out after 11 Daily candles · half risk (may be luck)`;
      return `<div class="tr ${x.st === 'open' ? 'open' : ''}"><div class="rw"><span><span class="bdg">${NAME[x.src] || x.src}${x.strong ? ' ⭐' : ''}</span><b class="${up ? 'up' : 'dn'}">${up ? '▲ BUY' : '▼ SELL'}</b> <b>${esc(x.sym)}</b></span>${st}</div>
        ${box(x)}
        <div class="rw"><span class="mut">Entry</span><b>${fx(x.entry, x.dp)}</b></div><div class="rw"><span class="mut">⛔ Stop loss</span><b class="dn">${fx(x.sl, x.dp)}${x.be ? ' → entry 🛡' : ''}</b></div>
        <div class="rw"><span class="mut">Lot size${x.riskX && x.riskX < 1 ? ' (½ risk)' : ''}</span><b>${x.lots != null ? x.lots + ' lots' : '—'}${x.riskUSD != null ? ` · risk $${(+x.riskUSD).toFixed(2)}` : ''}</b></div>
        <div class="rw"><span class="mut">Opened</span><span>${wt(x.fillT || x.t)} WAT${x.end ? ` · closed ${wt(x.end)}` : ''}</span></div>
        <div class="sm mut" style="margin-top:4px">${ex}${x.why ? ' · ' + esc(x.why) : ''}</div></div>`;
    }
    function render() {
      const el = sec(); if (!ED) return; const B = ED.bt, L = ED.live, own = !!(typeof ME !== 'undefined' && ME && ME.owner);
      const all = [...ED.plus, ...ED.daily], open = all.filter(x => x.st === 'open').sort((a, b) => b.t - a.t), closed = all.filter(x => x.st !== 'open' && x.r != null).sort((a, b) => (b.end || 0) - (a.end || 0)).slice(0, 20);
      const rows = B.rows.map(r => `<tr${r.k === 'stack' ? ' style="background:#17140a"' : ''}><td>${r.name}</td><td class="r">${r.n}</td><td class="r">${r.win == null ? '—' : r.win + '%'}</td><td class="r"><b class="${r.R >= 0 ? 'up' : 'dn'}">${r.R >= 0 ? '+' : ''}${r.R}R</b></td><td class="r">${r.dd}R</td></tr>`).join('');
      el.innerHTML = `<div class="exh">💠 PRIME X · EDGE STACK</div><div class="exs">Every edge that passed an honest test, in one book: 💎 Prime Plus + 🧲 Lone Gap + ↩ Daily Fade. Watch-only: it never trades for you.</div>
        <div class="exc"><h4>📊 LIVE RECORD · since ${wt(ED.since).slice(0, 5)}</h4><div class="kp"><div><b class="${L.all.r >= 0 ? 'up' : 'dn'}">${sgn(L.all.r)}R</b><small>${L.all.n} closed · ${L.all.w} won</small></div><div><b>${L.plus.n ? sgn(L.plus.r) + 'R' : '—'}</b><small>💎 Plus · ${L.plus.n} closed</small></div><div><b>${L.daily.n ? sgn(L.daily.r) + 'R' : '—'}</b><small>🧲↩ Daily · ${L.daily.n} closed</small></div></div><div class="sm mut" style="margin-top:6px">${L.all.open} open now. Losses are counted, never hidden.</div></div>
        <div class="exc"><h4>🟢 OPEN TRADES (${open.length})</h4>${open.length ? open.map(card).join('') : '<div class="sm mut">Nothing open right now. Plus fires about 11 times a week; Lone Gap and Daily Fade only a few times a month (they check each Daily close).</div>'}</div>
        <div class="exc"><h4>🧪 THE HONEST TEST · ${esc(B.window)}</h4><table><tr><th>System</th><th class="r">Trades</th><th class="r">Win</th><th class="r">Result</th><th class="r">Worst drop</th></tr>${rows}</table>
          <div class="sm" style="margin-top:8px">💠 PRIME X made <b class="gd">${B.x.profit}× the profit of Prime Plus</b> (${B.x.perDrop}× per worst drop) in the same months. Prime's main signals <b class="dn">lost</b> over that time.</div>
          <div class="sm mut" style="margin-top:6px">Longer test, live code, 2009–2026: 🧲 Lone Gap ${B.long.lone.n} trades, ${sgn(B.long.lone.avg)}R per trade (older 70% ${sgn(B.long.lone.train)}R, newest 30% ${sgn(B.long.lone.test)}R) · ↩ Daily Fade ${B.long.fade.n} trades, ${sgn(B.long.fade.avg)}R (newest 30% ${sgn(B.long.fade.test)}R).</div>
          <div class="note"><b>Straight talk:</b> the goal was 3× Prime with 95% wins. The best real result is about <b>2× Prime Plus</b>, and the win rate is about <b>80%</b>, not 95%. Lone Gap wins only about 1 trade in 5, but its wins are big (about +3R), so expect long losing runs. Tried and dropped: ${B.failed.map(esc).join(' · ')}.</div></div>
        <div class="exc"><h4>📜 RULES</h4><div class="sm">• Risk the same amount on every 💎 Plus and 🧲 Lone Gap trade (1R). ↩ Daily Fade uses half (½R). Lot sizes use your Prime account + risk settings.<br>• Enter at the price shown; Lone Gap and Daily Fade enter at the Daily open (00:00 NY close ≈ 22:00–23:00 WAT).<br>• Never move the stop further away. Lone Gap: move it to entry at +1R.<br>• No trading 15 min before to 30 min after red-folder news.<br>• Test on demo or small risk first; past results do not promise future profit.</div></div>
        <div class="exc"><h4>📁 CLOSED (last 20)</h4>${closed.length ? closed.map(card).join('') : '<div class="sm mut">No closed trades yet.</div>'}</div>
        ${own ? `<div class="sm mut">👑 Daily scanner: ${ED.scanner.lastRun ? 'last run ' + wt(ED.scanner.lastRun) + ' WAT' : 'starting (first run ~2 min after a restart)'}${ED.scanner.lastErr ? ' · ⚠ ' + esc(ED.scanner.lastErr) : ''} · checks every 30 min.</div>` : ''}`;
    }
    let iv = null;
    const _set = setTab; setTab = function (t) { if (t === 'edge') sec(); const r = _set.apply(this, arguments); try { if (tab === 'edge') { load(); if (!iv) iv = setInterval(() => { if (tab === 'edge' && !document.hidden) load(); }, 60e3); } } catch { } return r; };
    window.PEDGE = { open: () => setTab('edge'), load };
    setTimeout(() => { try { sec(); if (typeof tab !== 'undefined' && tab === 'edge') setTab('edge'); } catch { } }, 0);
  } catch (e) { console.warn('edge tab', e); }
})();
