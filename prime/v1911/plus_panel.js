
/* v1.9.8 💎 PRIME PLUS tab (own bottom button). Prime's own signals with the 2 upgrades that tested best:
   Monthly trend on TREND signals + TP 0.25 × stop (whole trade closes there). Server book: lib/plus-agent.js. Main Prime signals unchanged. Never auto-trades. */
(function () {
  try {
    const css = document.createElement('style');
    css.textContent = 'html body.tx nav.gnav{grid-template-columns:repeat(9,minmax(0,1fr))!important;gap:1px}@media(max-width:440px){html body.tx nav.gnav button{font-size:8.8px;letter-spacing:-.35px}html body.tx nav.gnav button svg{width:19px;height:19px}}@media(max-width:380px){html body.tx nav.gnav button{font-size:8px}html body.tx nav.gnav button svg{width:18px;height:18px}}' +
      '#txPlus{padding:12px!important;color:#e8e8e8;font:12px/1.4 Inter,system-ui,sans-serif}#txPlus .ph{display:flex;align-items:center;gap:8px;margin-bottom:4px}#txPlus .ph b{color:#d4af37;letter-spacing:.06em;font-size:14px}' +
      '#txPlus .tg{font-size:9px;font-weight:800;letter-spacing:.1em;padding:2px 7px;border-radius:99px;border:1px solid #d4af37;color:#d4af37}#txPlus .sub{color:#aab3bd;font-size:12px;margin:4px 0 8px}#txPlus .sub b{color:#fff}' +
      '#txPlus .tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}#txPlus .tl{background:#0b0e14;border:1px solid #1d2430;border-radius:10px;padding:8px;text-align:center}#txPlus .tl b{display:block;font-size:16px;color:#fff}#txPlus .tl span{color:#8a93a0;font-size:10px;letter-spacing:.05em}' +
      '#txPlus .sec{color:#7d8794;font-size:10px;letter-spacing:.12em;font-weight:700;margin:12px 0 4px}#txPlus .em{color:#8a93a0;font-size:12px;padding:6px 2px}' +
      '#txPlus .plsw{display:flex;gap:6px;align-items:center;margin:6px 0}#txPlus .plsw span{color:#8a93a0;font-size:11px;white-space:nowrap}#txPlus .plsw button{flex:1;padding:8px 4px;border-radius:9px;border:1px solid #2a3240;background:#0f131a;color:#ccd;font-weight:700;font-size:12px}#txPlus .plsw button.on{border-color:#d4af37;color:#d4af37;background:rgba(212,175,55,.1)}' +
      '.plc{border:1px solid #1d2430;border-left:3px solid #3b9eff;border-radius:10px;padding:9px 10px;margin:7px 0;background:#0b0e14}.plc.s{border-left-color:#ff4d4f}.plc .t{display:flex;gap:6px;align-items:center;font-weight:700;font-size:13px}.plc .t i{font-style:normal;margin-left:auto;color:#8a93a0;font-weight:500;font-size:10.5px;white-space:nowrap}' +
      '.plc .l{color:#b9c2cc;font-size:12px;margin-top:4px}.plc .l b{color:#fff;font-weight:600}.plc .ck{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.plc .ck span{font-size:10.5px;border-radius:7px;padding:2px 6px;border:1px solid #1f7a3f;color:#7ff0a8;background:#08180e}' +
      '#txPlus .bt{border:1px solid rgba(212,175,55,.35);border-radius:10px;padding:9px 10px;background:#0a0c10;margin-top:10px}#txPlus .bt table{width:100%;border-collapse:collapse;font-size:11.5px;margin-top:4px}#txPlus .bt td,#txPlus .bt th{padding:3px 4px;border-bottom:1px solid #1a1f29;text-align:right}#txPlus .bt td:first-child,#txPlus .bt th:first-child{text-align:left}#txPlus .bt th{color:#8a93a0;font-weight:600}' +
      '.plf{border:1px dashed #2a3240;border-radius:10px;padding:8px 10px;margin:7px 0;background:#090b10}.plf.off{opacity:.55}.plf .t{display:flex;gap:6px;align-items:center;font-weight:700;font-size:12.5px}.plf .t i{font-style:normal;margin-left:auto;color:#d4af37;font-weight:700;font-size:11px}' +
      '.plf .bar{height:5px;border-radius:9px;background:#1a1f29;margin:6px 0 4px;overflow:hidden}.plf .bar b{display:block;height:100%;background:linear-gradient(90deg,#8a6d1a,#d4af37)}.plf .l{color:#b9c2cc;font-size:11.5px;margin-top:3px}.plf .l b{color:#fff;font-weight:600}.plf .w{color:#f0b35a;font-size:11px;margin-top:3px}.plf .mo{font-size:10.5px;border-radius:7px;padding:1px 6px;margin-left:4px;border:1px solid #1f7a3f;color:#7ff0a8}.plf .mo.n{border-color:#7a4a12;color:#f0b35a}' +
      '.plq{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:5px;font-size:11px;color:#9aa4ae}.plq .k{color:#7d8794;font-size:10px;letter-spacing:.08em;font-weight:700}.plq .pqb{font-size:11px!important}' +
      '#txPlus .why div{color:#9aa4ae;font-size:11px;padding:1px 0}#txPlus .nt{color:#7d8794;font-size:10.5px;margin-top:10px;line-height:1.5}';
    document.head.appendChild(css);
    let D = null, busy = false, at = 0;
    const esc2 = v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const fx = (v, dp) => v == null || !isFinite(v) ? '—' : (+v).toFixed(dp);
    const tw = t => { try { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short', hour12: false }).format(new Date(t)); } catch { return ''; } };
    const isOw = () => typeof ME !== 'undefined' && ME && ME.owner;
    const sgn = v => (v >= 0 ? '+' : '') + v;
    function sec() {
      let el = document.getElementById('txPlus'); if (el) return el;
      el = document.createElement('section'); el.id = 'txPlus'; el.dataset.tabs = 'plus'; el.className = 'card';
      el.style.display = typeof tab !== 'undefined' && tab === 'plus' ? '' : 'none';
      (document.querySelector('main') || document.body).appendChild(el); return el;
    }
    function card(x) {
      const buy = x.d === 1, dp = x.dp;
      const st = x.status === 'OPEN' ? 'LIVE' : x.status === 'TP' ? '✅ TP hit' : x.status === 'SL' ? '⛔ Stopped' : '⏱ Closed (time)';
      const r = x.status === 'OPEN' ? '' : ` · <b style="color:${x.r >= 0 ? '#00e5a0' : '#ff4d4f'}">${sgn(x.r)}R</b>${x.usd != null ? ` <span style="color:#8a93a0;font-weight:500">(${x.usd >= 0 ? '+' : '−'}$${Math.abs(x.usd).toFixed(2)})</span>` : ''}`;
      return `<div class="plc${buy ? '' : ' s'}"><div class="t">${buy ? '🟢' : '🔴'} ${buy ? 'BUY' : 'SELL'} ${esc2(x.sym)} · ${x.fam === 'REVERSION' ? 'Reversion' : 'Trend'} · ${st}${r}<i>${tw(x.t)}</i></div>` +
        `<div class="l">Entry <b>${fx(x.entry, dp)}</b> · ⛔ SL <b>${fx(x.sl, dp)}</b> (locked) · 🎯 TP <b>${fx(x.tp, dp)}</b> (0.25× stop, close all)</div>` +
        `<div class="l"><b>${x.lots == null ? '—' : x.lots.toFixed(2)}</b> lots · $${x.riskUSD} risk${x.status === 'OPEN' ? ` · time stop ${tw(x.ts)}` : ''}</div>` +
        qrow(x) + (x.status === 'OPEN' && x.ck ? `<div class="ck">${x.ck.map(c => `<span>✓ ${esc2(c[0])}</span>`).join('')}</div>` : '') + `</div>`;
    }
    const qrow = x => { const o = x.pqo || (x.pq != null ? { q: x.pq, band: x.band } : null); if (!o) return ''; const pp = typeof pqParts === 'function' ? pqParts(o) : '';
      return `<div class="plq"><span class="k">QUALITY</span>${typeof pqBadge === 'function' ? pqBadge(o) : o.q + '/100'}${pp ? `<span>${pp}</span>` : ''}</div>`; };
    function fcard(x) {
      const buy = x.d === 1, dp = x.dp;
      const mo = x.fam === 'TREND' ? `<span class="mo${x.monthOk ? '' : ' n'}">Monthly ${x.monthOk ? '✓' : '✗ — Plus skips'}</span>` : '';
      return `<div class="plf${x.monthOk ? '' : ' off'}"><div class="t">${buy ? '🟢' : '🔴'} ${buy ? 'BUY' : 'SELL'} ${esc2(x.sym)} · ${esc2(x.kind)}${mo}<i>${x.pct}%</i></div>` +
        `<div class="bar"><b style="width:${x.pct}%"></b></div>` +
        `<div class="l">Entry <b>${fx(x.entry, dp)}</b> · ⛔ SL <b>${fx(x.sl, dp)}</b> · 🎯 TP <b>${fx(x.tp, dp)}</b> (0.25×) · <b>${x.lots == null ? '—' : x.lots.toFixed(2)}</b> lots ($${x.riskUSD} risk)</div>` +
        qrow(x) + (x.miss && x.miss.length ? `<div class="w">⏳ Waiting for: ${x.miss.map(esc2).join(' · ')}</div>` : `<div class="w" style="color:#7ff0a8">✓ Ready — waiting for the candle to close</div>`) + `</div>`;
    }
    function render() {
      const el = sec(); if (typeof tab === 'undefined' || tab !== 'plus') return;
      if (!D) { el.innerHTML = '<div class="em">Loading Prime Plus…</div>'; return; }
      const head = `<div class="ph"><b>💎 PRIME PLUS</b><span class="tg">TP 0.25 + MONTHLY</span></div>`;
      if (D.hidden) { el.innerHTML = head + `<div class="sub">Prime Plus is being tested by the owner. It will open here soon.</div>`; return; }
      const s = D.stats || {}, o = D.open || [], rc = D.recent || [], b = D.bt || {}, bs = b.base || {};
      const why = Object.entries(D.why || {}).filter(([, v]) => v && v.w && v.w !== 'signal').sort((p, q) => q[1].t - p[1].t).slice(0, 8);
      el.innerHTML = head +
        `<div class="sub">Prime's own signals (same agents) with the 2 upgrades that tested best: <b>① the Monthly trend must agree</b> on trend signals and <b>② take-profit = 0.25 × the stop</b> — the whole trade closes there, stop loss locked. Main Prime signals stay as they are.</div>` +
        (isOw() ? `<div class="plsw"><span>Alerts to:</span><button data-ppub="0" class="${D.public ? '' : 'on'}">👑 Only me</button><button data-ppub="1" class="${D.public ? 'on' : ''}">👥 Everyone</button></div>` : '') +
        `<div class="tiles"><div class="tl"><b>${s.n || 0}</b><span>SIGNALS</span></div><div class="tl"><b>${s.winRate == null ? '—' : s.winRate + '%'}</b><span>WIN RATE</span></div><div class="tl"><b style="color:${(s.netR || 0) >= 0 ? '#00e5a0' : '#ff4d4f'}">${sgn(s.netR || 0)}R</b><span>NET · ${s.done || 0} CLOSED</span></div></div>` +
        `<div class="sec">LIVE SIGNALS</div>` + (o.length ? o.map(card).join('') : `<div class="em">No Plus trade open. A signal appears here (and on your phone) the moment Prime's agents pass + the Monthly trend agrees. Setups getting close are under Forming below.</div>`) +
        `<div class="sec">FORMING · NOT SIGNALS YET</div>` + ((D.forming || []).length ? D.forming.map(fcard).join('') : `<div class="em">No setup forming right now. Prime is scanning all markets.</div>`) +
        (why.length ? `<div class="sec">WHY NO SIGNAL · LAST CHECK</div><div class="why">${why.map(([k, v]) => `<div>${esc2(k)}: ${esc2(v.w)}</div>`).join('')}</div>` : '') +
        (rc.length ? `<div class="sec">RESULTS</div>` + rc.slice(0, 20).map(card).join('') : '') +
        `<div class="bt"><div class="sec" style="margin-top:0">2-YEAR BACK-TEST · ${esc2(b.markets || 30)} MARKETS · ${esc2(b.from || '')} → ${esc2(b.to || '')}</div><table><tr><th></th><th>Signals</th><th>Win</th><th>Result</th><th>Worst run</th></tr>` +
        `<tr><td>Main Prime now (TP 0.08)</td><td>${bs.n || '—'}</td><td>${bs.win || '—'}%</td><td style="color:#ff4d4f">${bs.R}R</td><td>—</td></tr>` +
        `<tr><td><b>💎 Prime Plus</b></td><td>${b.n}</td><td>${b.win}%</td><td style="color:#00e5a0"><b>+${b.R}R</b></td><td>−${b.dd}R</td></tr></table>` +
        `<div class="l" style="color:#9aa4ae;font-size:11px;margin-top:5px">Year 1 +${b.y1}R · year 2 +${b.y2}R. Costs included (spread + commission). Past results do not promise future results — real trading is usually a bit worse (slippage, news spikes).</div></div>` +
        `<div class="nt">Quality = Prime Quality score (4 agents × 25 points: HTF, Structure, Risk, News). It is a grade only — it never blocks or creates a Plus signal. Rules: 1 open trade per market · max 8 open · a market rests for the day after a loss · max 5 per market per day · time stop 24h (trend) / 120h (reversion). Never auto-traded.</div>`;
    }
    async function load(force) {
      if (busy || (!force && Date.now() - at < 15e3)) return; busy = true;
      try { const r = await fetch('/api/plus', { cache: 'no-store', credentials: 'same-origin' }); if (r.ok) { D = await r.json(); at = Date.now(); render(); } } catch {} busy = false;
    }
    document.addEventListener('click', async e => {
      const pb = e.target.closest('#txPlus [data-ppub]'); if (!pb) return;
      if (typeof owKey === 'undefined' || !owKey) { toast('Open 👑 Owner and enter your key first'); return; }
      try { const r = await post('api/owner/plus', { key: owKey, did: DID, public: pb.dataset.ppub === '1' }); if (r && r.error) toast(r.error); else { toast(pb.dataset.ppub === '1' ? 'Prime Plus alerts now go to everyone' : 'Prime Plus alerts now go only to you'); load(true); } } catch { toast('Could not save'); }
    });
    const _set = setTab; setTab = function (t) { if (t === 'plus') sec(); const r = _set.apply(this, arguments); try { if (t === 'plus' && tab === 'plus') { render(); load(true); } } catch {} return r; };
    setInterval(() => { try { if (typeof tab !== 'undefined' && tab === 'plus' && !document.hidden) load(false); } catch {} }, 20e3);
    window.PPLUS = { open: () => setTab('plus') };
    setTimeout(() => { try { sec(); if (typeof tab !== 'undefined' && tab === 'plus') setTab('plus'); } catch {} }, 0);
  } catch (e) { console.warn('plus tab', e); }
})();
