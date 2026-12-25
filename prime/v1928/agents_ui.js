    /* v1.9.28 🤖 KEY LEVEL AGENTS desk (5 agents + 🧠 Chief) */
    let AGD = null;
    const agCk = c => c.map(([l, ok]) => `<span style="display:inline-block;margin:2px 4px 0 0;font-size:11px;color:${ok ? '#86efac' : '#ffb4b5'}">${ok ? '✅' : '⏳'} ${esc2(l)}</span>`).join('');
    const wtA = t => { if (!t) return '—'; const x = new Date(t + 3600e3).toISOString(); return x.slice(5, 10).replace('-', '/') + ' ' + x.slice(11, 16); };
    function agCard(a, own) {
      const col = a.mode === 'test' ? '#c4b5fd' : '#8b8b94', w = (a.watch || []);
      return `<div class="kag" style="border:1px solid ${a.mode === 'test' ? '#4c3d7a' : '#26262c'};border-radius:11px;padding:9px 10px;margin:8px 0;background:${a.mode === 'test' ? '#0f0c18' : '#0b0b0e'}">
        <div style="display:flex;justify-content:space-between;gap:6px;align-items:center"><b style="font-size:13px">${a.ic} ${esc2(a.name)}</b><span class="kb" style="color:${col};border-color:${col};white-space:nowrap">${esc2(a.verdict)}</span></div>
        <div class="sm mut" style="margin-top:3px">${esc2(a.role)}</div>
        <div class="sm" style="margin-top:4px">📊 ${a.live} live Daily levels on 30 markets${a.inside && a.inside.length ? ` · 🎯 price inside one now: <b>${a.inside.map(esc2).join(', ')}</b>` : ''}</div>
        ${a.mode === 'test' && own ? (w.length ? `<div class="sm" style="margin-top:6px;color:#c4b5fd"><b>👀 Sweeps waiting for a shift (${w.length})</b></div>` + w.map(x => own && x.checks ? `<div style="border-top:1px solid #221d33;padding:5px 0;font-size:12px"><b class="${x.d > 0 ? 'up' : 'dn'}">${x.d > 0 ? '▲' : '▼'} ${esc2(x.sym)}</b> swept ${fx(x.sweepPx, x.dp)} (old ${x.d > 0 ? 'low' : 'high'} ${fx(x.oldLvl, x.dp)}) on ${wtA(x.sweepT).slice(0, 5)} · fires if a Daily candle closes ${x.d > 0 ? 'above' : 'below'} <b>${fx(x.trig, x.dp)}</b> by ${wtA(x.exp).slice(0, 5)}<br>${agCk(x.checks)}</div>` : `<div style="font-size:12px;padding:3px 0">${esc2(x.sym)} · ${esc2(x.state)}</div>`).join('') : '<div class="sm mut" style="margin-top:4px">👀 No sweep is waiting for a shift right now.</div>') : ''}
        <div class="sm" style="margin-top:6px;color:#a1a1aa;border-left:3px solid ${a.mode === 'test' ? '#4c3d7a' : '#33333b'};padding-left:7px">${esc2(a.note)}</div></div>`;
    }
    function tcard(t) { const up = t.d > 0, st = t.st === 'open' ? (t.filled ? `<b class="gd">OPEN</b>` : `<b class="gd">⏳ enters at the next Daily open</b>`) : `<b class="${t.r > 0 ? 'up' : 'dn'}">${t.r > 0 ? '✅' : t.st === 'time' ? '⏱' : '❌'} ${t.r >= 0 ? '+' : ''}${t.r}R</b>`;
      return `<div style="border:1px solid #2a2a31;border-radius:10px;padding:8px 10px;margin:6px 0;background:#0d0d11"><div style="display:flex;justify-content:space-between"><span><span class="kb" style="color:#c4b5fd;border-color:#4c3d7a">🧪 ${esc2(t.kind)}</span><b class="${up ? 'up' : 'dn'}">${up ? '▲ BUY' : '▼ SELL'}</b> <b>${esc2(t.sym)}</b></span>${st}</div>
        <div class="sm" style="margin-top:4px">Entry <b>${t.filled ? fx(t.entry, t.dp) : '≈ ' + fx(t.ref, t.dp)}</b> · ⛔ SL <b class="dn">${fx(t.sl, t.dp)}</b> · 🎯 TP ${t.tp != null ? `<b class="up">${fx(t.tp, t.dp)}</b>` : '3R from the entry'} · ${t.lots != null ? t.lots + ' lots' : '—'}${t.riskUSD != null ? ` · risk $${t.riskUSD}` : ''}</div>
        <div class="sm mut">Swept ${fx(t.sweepPx, t.dp)} · signal ${wtA(t.t)} WAT${t.end ? ' · closed ' + wtA(t.end) : ''}</div></div>`; }
    function agHtml() {
      if (!AGD || AGD.error || !AGD.agents) return '';
      const own = !!(typeof ME !== 'undefined' && ME && ME.owner), C = AGD.chief || {}, R = C.rec || {};
      return `<div class="kc" style="border-color:#3a2f5f"><h4>🤖 THE KEY LEVEL AGENTS · 5 agents + 🧠 Chief</h4>
        <div class="sm mut" style="margin-bottom:6px">One agent for each level. They scan all 30 markets on every Daily close${AGD.at ? ` (last scan ${wtA(AGD.at)} WAT)` : ' (first scan ≈ 3 min after a restart)'}. After the deep test (${C.research ? C.research.versions.toLocaleString() : '19,206'} rule versions, 2009-2026), only the 🔺 OHP and 🔻 OLP agents have a rule worth testing live. The other three watch and report.</div>
        <div style="border:1px solid #5a4a17;border-radius:11px;padding:9px 10px;background:#110f07"><b style="color:#f3d77a">🧠 Chief · ${own ? 'live test record' : 'owner test'}</b>
          ${own ? `<div class="sm" style="margin-top:4px">🧪 Sweep + shift TEST (owner only, alerts to you, never auto-trades): <b class="${R.r >= 0 ? 'up' : 'dn'}">${R.r >= 0 ? '+' : ''}${R.r || 0}R</b> · ${R.n || 0} closed · ${R.w || 0} won · ${R.open || 0} open</div>
            <div class="sm mut" style="margin-top:3px">Backtest: ${esc2(C.research.holdout)} · ${esc2(C.research.train)} · ⚠️ ${esc2(C.research.oos)} · ${esc2(C.research.perYear)}.</div>
            ${(C.open || []).map(tcard).join('') || '<div class="sm mut" style="margin-top:4px">No test trade open. Signals come about 2-3 times a month across all 30 markets.</div>'}
            ${(C.closed || []).length ? `<details style="margin-top:4px"><summary class="sm" style="cursor:pointer;color:#f3d77a">📁 Closed test trades (${C.closed.length})</summary>${C.closed.map(tcard).join('')}</details>` : ''}
            ${AGD.err ? `<div class="sm dn">⚠ ${esc2(AGD.err)}</div>` : ''}` : `<div class="sm mut" style="margin-top:4px">The owner is running a live test of the sweep + shift rule. Signals stay hidden until it proves itself.</div>`}</div>
        ${AGD.agents.map(a => agCard(a, own)).join('')}</div>`;
    }
