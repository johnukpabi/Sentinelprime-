
/* v1.9.29 🤖 KEY LEVEL AGENTS: own section + top-bar button beside 💠 PRO (owner Nov 14: "It goes live and give signal and forming and put it close to pro").
   5 agents (OB · RB · FVG watch · OHP + OLP give Daily sweep + shift signals) + 🧠 Chief (live record). Signals + forming + alerts; NEVER auto-trades.
   Members: owner grants "🤖 Key Level Agents" per code (not in Unlock all); the server refuses the data otherwise. */
(function () {
  try {
    TAB_FEAT.agents = 'agents';
    const css = document.createElement('style');
    css.textContent = '#txAgents{padding:12px!important}#txAgents .ah{font:800 18px/1.2 Orbitron,Inter,sans-serif;color:#c4b5fd;letter-spacing:.5px}#txAgents .as{color:#a1a1aa;font-size:12.5px;margin:4px 0 10px}' +
      '#txAgents .ac{background:#0b0b0e;border:1px solid #26262c;border-radius:12px;padding:10px 12px;margin:10px 0}#txAgents .ac h4{margin:0 0 6px;font-size:13px;color:#f3d77a;letter-spacing:.4px}' +
      '#txAgents .ab{display:inline-block;font-size:10.5px;font-weight:800;border-radius:5px;padding:1px 6px;margin-right:5px;border:1px solid}#txAgents .mut{color:#8b8b94}#txAgents .sm{font-size:12px}#txAgents .up{color:#3b9eff}#txAgents .dn{color:#ff4d4f}#txAgents .gd{color:#d4af37}' +
      '#txAgents .rec{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:6px}#txAgents .rec div{background:#111116;border:1px solid #23232a;border-radius:9px;padding:6px 4px;text-align:center}#txAgents .rec b{display:block;font-size:15px}#txAgents .rec span{font-size:10.5px;color:#8b8b94}' +
      '#txAgents .note{font-size:11.5px;color:#a1a1aa;border-left:3px solid #4c3d7a;padding:4px 8px;margin-top:8px}' +
      '#bAg{position:relative;color:#c4b5fd}#bAg .agTag{position:absolute;left:50%;bottom:-6px;transform:translateX(-50%);font:900 7.5px/1 Orbitron,Inter,sans-serif;letter-spacing:.4px;padding:2px 3px 1.5px;border-radius:5px;background:linear-gradient(180deg,#c4b5fd,#7c5cd6);color:#120a24;white-space:nowrap}' +
      '#bAg .agLk{display:none;position:absolute;right:-3px;top:-3px;font-size:10px;line-height:1}#bAg.lk .agLk{display:block}#bAg.lk{opacity:.8}#bAg .agDot{display:none;position:absolute;left:-2px;top:-2px;width:9px;height:9px;border-radius:50%;background:#22c55e;box-shadow:0 0 6px #22c55e}#bAg.hot .agDot{display:block}' +
      '#top.gtop #bAg{width:38px;height:38px;border-radius:50%;border:1.5px solid #4c3d7a;background:#0d0b16;margin-right:2px}#top.gtop #bAg svg{width:20px;height:20px;color:#c4b5fd;filter:drop-shadow(0 0 4px rgba(167,139,250,.45))}#top.gtop #bAg.on{border-color:#c4b5fd;box-shadow:0 0 10px rgba(167,139,250,.5)}' +
      '@media (max-width:400px){#top.gtop #bAg{width:34px!important;height:34px!important;min-width:34px!important;margin-right:0!important}#top.gtop #bDl,#top.gtop #bRef{display:none!important}#top.gtop .gblogo{zoom:.74!important}#top.gtop{gap:4px!important}}' +
      '@media (min-width:401px) and (max-width:440px){#top.gtop .gblogo{zoom:.84!important}#top.gtop{gap:5px!important}#top.gtop #bPro,#top.gtop #bAg,#top.gtop #bGs{margin-right:0!important}}';
    document.head.appendChild(css);
    const esc3 = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const f3 = (v, dp) => v == null || !isFinite(v) ? '—' : (+v).toFixed(dp == null ? 5 : dp);
    const w3 = t => { if (!t) return '—'; const x = new Date(t + 3600e3).toISOString(); return x.slice(8, 10) + '/' + x.slice(5, 7) + ' ' + x.slice(11, 16); };
    let AD = null, busy = false, iv = null;
    const isOwn = () => !!(typeof ME !== 'undefined' && ME && ME.owner);
    function sec() {
      let el = document.getElementById('txAgents'); if (el) return el;
      el = document.createElement('section'); el.id = 'txAgents'; el.dataset.tabs = 'agents'; el.className = 'card';
      el.style.display = typeof tab !== 'undefined' && tab === 'agents' ? '' : 'none';
      el.innerHTML = '<div class="ah">🤖 KEY LEVEL AGENTS</div><div class="as">⏳ Loading…</div>';
      (document.querySelector('main') || document.body).appendChild(el); return el;
    }
    const chk = c => (c || []).map(([l, ok]) => `<span style="display:inline-block;margin:2px 4px 0 0;font-size:11px;color:${ok ? '#86efac' : '#ffb4b5'}">${ok ? '✅' : '⏳'} ${esc3(l)}</span>`).join('');
    function sigCard(t) {
      const up = t.d > 0, st = t.st === 'open' ? (t.filled ? '<b class="gd">🟢 RUNNING</b>' : '<b class="gd">⏳ enters at the next Daily open</b>') : `<b class="${t.r > 0 ? 'up' : 'dn'}">${t.r > 0 ? '✅ TP' : t.st === 'time' ? '⏱ time' : t.st === 'void' ? '⚪ void' : '❌ SL'} ${t.r >= 0 ? '+' : ''}${t.r}R</b>`;
      return `<div style="border:1px solid ${up ? '#1d3a5f' : '#5a1d1f'};border-radius:11px;padding:9px 10px;margin:7px 0;background:#0d0d11">
        <div style="display:flex;justify-content:space-between;gap:6px;align-items:center"><span><span class="ab" style="color:#c4b5fd;border-color:#4c3d7a">${t.kind === 'OHP' ? '🔺' : '🔻'} ${esc3(t.kind)}</span><b class="${up ? 'up' : 'dn'}">${up ? '▲ BUY' : '▼ SELL'}</b> <b>${esc3(t.sym)}</b> <span class="mut sm">D1</span></span>${st}</div>
        <div class="sm" style="margin-top:5px">Entry <b>${t.filled ? f3(t.entry, t.dp) : '≈ ' + f3(t.ref, t.dp)}</b> · ⛔ SL <b class="dn">${f3(t.sl, t.dp)}</b> · 🎯 TP ${t.tp != null ? `<b class="up">${f3(t.tp, t.dp)}</b>` : '3R from the entry'}</div>
        <div class="sm">${t.lots != null ? `📦 ${t.lots} lots` : ''}${t.riskUSD != null ? ` · risk $${t.riskUSD}` : ''} · swept ${f3(t.sweepPx, t.dp)}</div>
        <div class="sm mut">Signal ${w3(t.t)} WAT${t.end ? ' · closed ' + w3(t.end) : ''}</div></div>`;
    }
    function formCard(w) {
      return `<div style="border:1px dashed #4c3d7a;border-radius:11px;padding:8px 10px;margin:7px 0;background:#0f0c18">
        <div style="display:flex;justify-content:space-between;gap:6px"><span><span class="ab" style="color:#c4b5fd;border-color:#4c3d7a">🧩 ${esc3(w.kind)}</span><b class="${w.d > 0 ? 'up' : 'dn'}">${w.d > 0 ? '▲ BUY' : '▼ SELL'}</b> <b>${esc3(w.sym)}</b></span><span class="sm" style="color:#c4b5fd">${(w.checks || []).filter(x => x[1]).length}/3 filters</span></div>
        <div class="sm" style="margin-top:4px">Old ${w.d > 0 ? 'low' : 'high'} ${f3(w.oldLvl, w.dp)} swept to ${f3(w.sweepPx, w.dp)} on ${w3(w.sweepT).slice(0, 5)}.</div>
        <div class="sm">➡ Becomes a signal only if a Daily candle <b>closes ${w.d > 0 ? 'above' : 'below'} ${f3(w.trig, w.dp)}</b> by ${w3(w.exp).slice(0, 5)} with 3/3 filters · SL ≈ ${f3(w.sl, w.dp)}</div>
        <div>${chk(w.checks)}</div></div>`;
    }
    function agentCard(a) {
      const live = a.mode === 'live', col = live ? '#86efac' : '#8b8b94';
      return `<div style="border:1px solid ${live ? '#4c3d7a' : '#26262c'};border-radius:11px;padding:9px 10px;margin:8px 0;background:${live ? '#0f0c18' : '#0b0b0e'}">
        <div style="display:flex;justify-content:space-between;gap:6px;align-items:center"><b style="font-size:13px">${a.ic} ${esc3(a.name)}</b><span class="ab" style="color:${col};border-color:${col};white-space:nowrap">${esc3(a.verdict)}</span></div>
        <div class="sm mut" style="margin-top:3px">${esc3(a.role)}</div>
        <div class="sm" style="margin-top:4px">📊 ${a.live} live Daily levels on 30 markets${a.inside && a.inside.length ? ` · 🎯 price inside one now: <b>${a.inside.map(esc3).join(', ')}</b>` : ''}${live ? ` · 🧩 ${(a.watch || []).length} forming` : ''}</div>
        <div class="note">${esc3(a.note)}</div></div>`;
    }
    function render() {
      const el = sec(); if (!AD) return;
      if (AD.error || !AD.agents) { el.innerHTML = '<div class="ah">🤖 KEY LEVEL AGENTS</div><div class="as">🔒 ' + esc3(AD.error || 'Locked') + '</div>'; return; }
      const C = AD.chief || {}, R = C.rec || {}, own = isOwn(), open = C.open || [], closed = C.closed || [];
      const form = [].concat(...AD.agents.filter(a => a.mode === 'live').map(a => a.watch || [])).sort((x, y) => (y.checks || []).filter(c => c[1]).length - (x.checks || []).filter(c => c[1]).length || y.sweepT - x.sweepT);
      el.innerHTML = `<div class="ah">🤖 KEY LEVEL AGENTS</div>
        <div class="as">5 agents watch the five key levels on 30 markets (28 FX + Gold + Silver) on every Daily close${AD.at ? ` · last scan ${w3(AD.at)} WAT` : ' · first scan ≈ 3 min after a restart'}. 🔺 OHP and 🔻 OLP give <b>signals</b> and <b>forming</b> setups. You place the trades yourself: the app <b>never auto-trades</b> these.</div>
        <div class="ac" style="border-color:#5a4a17;background:#110f07"><h4>🧠 CHIEF · LIVE RECORD</h4>
          <div class="rec"><div><b class="${R.r >= 0 ? 'up' : 'dn'}">${R.r >= 0 ? '+' : ''}${R.r || 0}R</b><span>total</span></div><div><b>${R.n || 0}</b><span>closed</span></div><div><b>${R.w || 0}</b><span>won</span></div><div><b class="gd">${R.open || 0}</b><span>open</span></div></div>
          <div class="sm mut" style="margin-top:6px">Counting from ${w3(AD.start).slice(0, 5)} · every loss is counted, never hidden. Expect about 1 win in 3 (wins are 3R), so long losing runs happen. Use small risk.</div></div>
        <div class="ac"><h4>🎯 LIVE SIGNALS (${open.length})</h4>${open.map(sigCard).join('') || '<div class="sm mut">No agent signal open right now. They come about 2-3 times a month across all 30 markets. You get a push alert when one fires.</div>'}</div>
        <div class="ac" style="border-color:#3a2f5f"><h4>🧩 FORMING (${form.length}) · not signals yet</h4>${form.map(formCard).join('') || '<div class="sm mut">No old high/low has been swept in the last 5 days. Forming setups appear here first.</div>'}</div>
        ${closed.length ? `<div class="ac"><details><summary style="cursor:pointer;color:#f3d77a;font-weight:800;font-size:13px">📁 CLOSED SIGNALS (${closed.length})</summary>${closed.map(sigCard).join('')}</details></div>` : ''}
        <div class="ac"><h4>🤖 THE 5 AGENTS</h4>${AD.agents.map(agentCard).join('')}</div>
        ${own && C.research ? `<div class="ac" style="border-color:#5a4a17"><h4>👑 OWNER · BACKTEST (hidden from members)</h4><div class="sm">${esc3(C.research.versions.toLocaleString())} rule versions tested 2009-2026.</div><div class="sm">✅ Unseen years: ${esc3(C.research.holdout)}</div><div class="sm">📚 Search years: ${esc3(C.research.train)}</div><div class="sm dn">⚠️ ${esc3(C.research.oos)}</div><div class="sm mut">${esc3(C.research.perYear)}</div>${(C.skip || []).length ? `<div class="sm mut" style="margin-top:4px">Skipped: ${C.skip.map(x => esc3(x.id.split('|').slice(0, 2).join(' ')) + ' (' + esc3(x.why) + ')').join(' · ')}</div>` : ''}${AD.err ? `<div class="sm dn">⚠ ${esc3(AD.err)}</div>` : ''}</div>` : ''}
        <div class="note"><b>Straight talk:</b> signals only come from the sweep + shift rule. It was the one key-level rule that held up on years the search never saw, but it lost on other markets, so it is not proven. The live record above is the real judge.</div>`;
    }
    async function load() {
      if (busy) return; busy = true;
      try { const r = await fetch('/api/keyagents', { credentials: 'same-origin', cache: 'no-store' }); AD = await r.json().catch(() => ({ error: 'No data' })); if (!r.ok && !AD.error) AD.error = 'Locked'; render(); hot(); } catch (e) { } finally { busy = false; }
    }
    function hot() { const b = document.getElementById('bAg'); if (b && AD && AD.chief) b.classList.toggle('hot', (AD.chief.open || []).length > 0); }
    function agSync() { const b = document.getElementById('bAg'); if (!b) return; b.classList.toggle('lk', !!(typeof ME !== 'undefined' && ME && !ME.owner && !(ME.feats || []).includes('agents'))); b.classList.toggle('on', typeof tab !== 'undefined' && tab === 'agents'); }
    const ab = document.getElementById('bAg'); if (ab) ab.addEventListener('click', () => { setTab('agents'); window.scrollTo(0, 0); agSync(); });
    sec();
    const _st = setTab; setTab = function (t) { _st(t); agSync(); if (tab === 'agents') { load(); if (!iv) iv = setInterval(() => { if (tab === 'agents' && !document.hidden) load(); }, 60e3); } };
    window.openAgents = () => setTab('agents');
    setTimeout(() => { agSync(); if (typeof ME !== 'undefined' && ME && (ME.owner || (ME.feats || []).includes('agents'))) load(); if (typeof tab !== 'undefined' && tab === 'agents') setTab('agents'); }, 1500);
    setInterval(agSync, 3000);
  } catch (e) { console.error('agents tab', e); }
})();
