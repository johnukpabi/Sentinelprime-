
/* v1.9.3–1.9.7 📡 CRT SIGNALS panel (TEST · Prime gate) + CRT block in the Forming tab — sits on top of the CRT Desk. Forming alerts + signals from the CRT agent (server lib/crt-agent.js).
   Owner sees everything and chooses who gets the alerts (only me / everyone). Members see it only when the owner picks "everyone". Never auto-trades. */
(function () {
  try {
    const css = document.createElement('style');
    css.textContent = '#crtSig{margin:0 0 8px;border:1px solid rgba(212,175,55,.38);border-radius:12px;background:#07090d;color:#e8e8e8;font:12px/1.35 Inter,system-ui,sans-serif;overflow:hidden}' +
      '#crtSig .h{display:flex;align-items:center;gap:8px;padding:9px 11px;cursor:pointer;user-select:none}#crtSig .h b{font-size:12px;letter-spacing:.06em;color:#d4af37}' +
      '#crtSig .tg{font-size:9px;font-weight:800;letter-spacing:.1em;padding:2px 6px;border-radius:99px;border:1px solid #ff9f43;color:#ff9f43}' +
      '#crtSig .ct{margin-left:auto;color:#aab3bd;font-size:11px;white-space:nowrap}#crtSig .ct em{font-style:normal;color:#00e5a0;font-weight:700}' +
      '#crtSig .bd{padding:0 10px 10px;max-height:44vh;overflow:auto}#crtSig .st{display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 6px}' +
      '#crtSig .st span{background:#10141b;border:1px solid #1d2430;border-radius:8px;padding:4px 7px;font-size:11px}#crtSig .st b{color:#fff}' +
      '#crtSig .sec{color:#7d8794;font-size:9.5px;letter-spacing:.12em;font-weight:700;margin:9px 0 2px}' +
      '.crc{border:1px solid #1d2430;border-left:3px solid #3b9eff;border-radius:10px;padding:8px 9px;margin:6px 0;background:#0b0e14;cursor:pointer}.crc.s{border-left-color:#ff4d4f}.crc.f{border-left-style:dashed;opacity:.95}' +
      '.crc .t{display:flex;gap:6px;align-items:center;font-weight:700;font-size:12.5px}.crc .t i{font-style:normal;margin-left:auto;color:#8a93a0;font-weight:500;font-size:10.5px;white-space:nowrap}' +
      '.crc .l{color:#b9c2cc;font-size:11.5px;margin-top:3px}.crc .l b{color:#fff;font-weight:600}.crc .w{color:#ff9f43;font-size:10.5px;margin-top:3px}' +
      '#crtSig .sw{display:flex;gap:6px;align-items:center;margin:4px 0 2px}#crtSig .sw span{color:#8a93a0;font-size:10.5px;white-space:nowrap}' +
      '#crtSig .sw button{flex:1;padding:7px 4px;border-radius:9px;border:1px solid #2a3240;background:#0f131a;color:#ccd;font-weight:700;font-size:11.5px}#crtSig .sw button.on{border-color:#d4af37;color:#d4af37;background:rgba(212,175,55,.1)}' +
      '.crc .pb{height:4px;border-radius:9px;background:#1a2230;margin-top:6px;overflow:hidden}.crc .pb i{display:block;height:100%;background:linear-gradient(90deg,#d4af37,#ffcf5a)}.crc.e{border-left-color:#d4af37}.crc.e.s{border-left-color:#ff9f43}' +
      '#crtForm{padding:12px!important}#crtForm .fh{display:flex;align-items:center;gap:8px;margin-bottom:4px}#crtForm .fh b{color:#d4af37;letter-spacing:.06em;font-size:13px}#crtForm .fh span.tg{font-size:9px;font-weight:800;letter-spacing:.1em;padding:2px 6px;border-radius:99px;border:1px solid #ff9f43;color:#ff9f43}#crtForm .fh a{margin-left:auto;color:#d4af37;font-size:11.5px;cursor:pointer}#crtForm .em{color:#8a93a0;font-size:12px;padding:4px 0}' +
      '.crc .ckh{display:flex;align-items:center;gap:6px;flex-wrap:wrap;color:#7d8794;font-size:9.5px;letter-spacing:.1em;font-weight:700;margin:7px 0 3px}.crc .ckh b{color:#e8e8e8;letter-spacing:0}.crc .ckh b.ok{color:#00e5a0}.crc .ckh b.no{color:#ff9f43}' +
      '.crc .fm-ck{display:flex;flex-wrap:wrap;gap:4px}.crc .fm-ck span{font-size:10.5px;border-radius:7px;padding:2px 6px;border:1px solid #333;color:#9aa;background:#111}.crc .fm-ck span.y{border-color:#1f7a3f;color:#7ff0a8;background:#08180e}.crc .fm-ck span.w{border-style:dashed;color:#777}.crc .fm-ck span.n{border-color:#5a3a12;color:#ffb35c;background:#140d05}' +
      '.crc .qp{color:#d8c48a;font-size:10.5px;margin-top:3px}.crc .ckh .pqb{font-size:10px!important;padding:1px 7px!important;letter-spacing:.04em!important;margin:0!important;display:inline-block!important}' +
      '#crtSig .nt{color:#7d8794;font-size:10.5px;margin-top:8px;line-height:1.45}#crtSig .em{color:#8a93a0;font-size:11.5px;padding:6px 2px}';
    document.head.appendChild(css);
    let D = null, busy = false, at = 0;
    const open = () => LS.get('crtSigOpen', '1') !== '0';
    const esc = v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const fx = (v, dp) => v == null || !isFinite(v) ? '—' : (+v).toFixed(dp);
    const tw = t => { try { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short', hour12: false }).format(new Date(t)); } catch { return ''; } };
    const isOw = () => typeof ME !== 'undefined' && ME && ME.owner;
    const hm = t => { try { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(t)); } catch { return ''; } };
    const chip = v => `<span class="${v[1] === 1 ? 'y' : v[1] == null ? 'w' : 'n'}">${v[1] === 1 ? '✓' : v[1] == null ? '…' : '✗'} ${esc(v[0])}</span>`;
    function chk(x) {   // v1.9.7 full Prime checklist on every CRT card (owner chose A)
      if (!x.ck) return x.wait && x.wait.length ? `<div class="w">Prime still needs: ${x.wait.map(esc).join(' · ')}</div>` : '';
      const n = x.ck.filter(v => v[1] === 1).length, all = n === x.ck.length, q = x.pqo || (x.pq != null ? { q: x.pq, band: x.band } : null);
      const pb = q ? (typeof pqBadge === 'function' ? pqBadge(q) : `<b>${q.q}/100 · ${esc(q.band || '')}</b>`) : '';
      return `<div class="ckh">PRIME CHECKS <b class="${all ? 'ok' : 'no'}">${n}/${x.ck.length}${all ? ' ✓ all pass' : ' pass'}</b> · QUALITY ${pb}</div><div class="fm-ck">${x.ck.map(chip).join('')}</div>` +
        (q && q.parts && typeof pqParts === 'function' ? `<div class="qp">${pqParts(q)}</div>` : '') +
        (x.crtk ? `<div class="ckh">CRT STEPS <b>${x.crtk.filter(v => v[1] === 1).length}/${x.crtk.length}</b></div><div class="fm-ck">${x.crtk.map(chip).join('')}</div>` : '') +
        (x.adv ? `<div class="ckh">🧪 ADVANCED REVIEW · 3 SPECIALISTS <b style="color:#8a93a0;font-weight:500">advisory · never blocks</b></div><div class="fm-ck">${x.adv.map(chip).join('')}</div>` : '');
    }
    function card(x, kind) {
      const dp = x.dp, buy = x.d === 1, ltf = x.tf === 'h4' ? '15m' : '5m', htf = x.tf === 'h4' ? '4H' : '1H';
      if (kind === 'e') return `<div class="crc e${buy ? '' : ' s'}" data-sym="${esc(x.sym)}" data-tf="${esc(x.tf)}"><div class="t">🧩 FORMING · ${buy ? 'BUY' : 'SELL'} ${esc(x.sym)} · ${esc(x.tfl)} · Q${x.pq}<i>closes ${hm(x.closeAt)}</i></div>` +
        `<div class="l">${htf} candle is sweeping the ${buy ? 'low' : 'high'} (${fx(x.key, dp)}) and is back inside at <b>${fx(x.px, dp)}</b>. Confirms if it <b>closes inside</b> at ${hm(x.closeAt)} WAT.</div>` +
        `<div class="l">Plan: entry near <b>${fx(x.edge, dp)}</b> · ⛔ SL <b>${fx(x.sl, dp)}</b> · TP1 <b>${fx(x.tp1, dp)}</b> (50%) · <b>${x.lots == null ? '—' : x.lots.toFixed(2)}</b> lots · levels move until the candle closes</div>` +
        `${chk(x)}<div class="pb"><i style="width:${Math.max(3, Math.min(100, x.pct))}%"></i></div></div>`;
      if (kind === 'f') return `<div class="crc f${buy ? '' : ' s'}" data-sym="${esc(x.sym)}" data-tf="${esc(x.tf)}"><div class="t">🧩 FORMING · ${buy ? 'BUY' : 'SELL'} ${esc(x.sym)} · ${esc(x.tfl)}${x.pq != null ? ' · Q' + x.pq : ''}<i>${tw(x.T)}</i></div>` +
        `<div class="l">${htf} candle swept the ${buy ? 'low' : 'high'} <b>${fx(x.key, dp)}</b> and closed back inside. <b>Not a signal yet</b> — waiting for the ${ltf} MSS.</div>` +
        `<div class="l">Plan: entry near <b>${fx(x.edge, dp)}</b> · ⛔ SL <b>${fx(x.sl, dp)}</b> · TP1 <b>${fx(x.tp1, dp)}</b> (50%) · <b>${x.lots == null ? '—' : x.lots.toFixed(2)}</b> lots</div>${chk(x)}${x.note ? `<div class="w">⚠ ${esc(x.note)}</div>` : ''}</div>`;
      const st = x.status === 'OPEN' ? (x.half ? 'LIVE · TP1 ✓ · SL at entry' : 'LIVE') : x.status === 'TP2' ? '✅ TP2 hit' : x.status === 'BE' ? '✅ TP1 then break-even' : x.status === 'SL' ? '⛔ Stopped' : '⏱ Closed (time)';
      const r = x.status === 'OPEN' ? '' : ` · <b style="color:${x.r >= 0 ? '#00e5a0' : '#ff4d4f'}">${x.r >= 0 ? '+' : ''}${x.r}R</b>`;
      return `<div class="crc${buy ? '' : ' s'}" data-sym="${esc(x.sym)}" data-tf="${esc(x.tf)}"><div class="t">${buy ? '🟢' : '🔴'} ${buy ? 'BUY' : 'SELL'} ${esc(x.sym)} · ${esc(x.tfl)} · ${st}${r}<i>${tw(x.t)}</i></div>` +
        `<div class="l">Entry <b>${fx(x.entry, dp)}</b> · ⛔ SL <b>${fx(x.sl, dp)}</b> · TP1 <b>${fx(x.tp1, dp)}</b> (half, SL → entry) · TP2 <b>${fx(x.tp2, dp)}</b></div>` +
        `<div class="l">${x.gate ? '✅ ' + esc(x.gate) + (x.pq != null ? ' · Q' + x.pq : '') + ' · ' : ''}${x.lots == null ? '—' : x.lots.toFixed(2)} lots · $${x.riskUSD} risk · CRH ${fx(x.crh, dp)} / CRL ${fx(x.crl, dp)}</div>${x.status === 'OPEN' ? chk(x) : ''}</div>`;
    }
    function render() {
      const el = document.getElementById('txCrt'); if (!el || !D) return;
      let p = document.getElementById('crtSig');
      if (D.hidden) { if (p) { p.remove(); window.dispatchEvent(new Event('resize')); } return; }
      if (!p) { p = document.createElement('div'); p.id = 'crtSig'; el.prepend(p); }
      const s = D.stats || {}, f = D.forming || [], o = D.open || [], rc = D.recent || [], lv = D.live || [], op = open();
      p.innerHTML = `<div class="h" id="crtSigH"><b>📡 CRT SIGNALS</b><span class="tg">TEST</span><span class="ct">${f.length + lv.length ? `<em>${f.length + lv.length}</em> forming · ` : ''}${o.length ? `<em>${o.length}</em> live · ` : ''}${s.n || 0} signals ${op ? '▴' : '▾'}</span></div>` + (op ? `<div class="bd">` +
        (isOw() ? `<div class="sw"><span>Alerts to:</span><button data-pub="0" class="${D.public ? '' : 'on'}">👑 Only me</button><button data-pub="1" class="${D.public ? 'on' : ''}">👥 Everyone</button></div>` : '') +
        `<div class="st"><span>Signals <b>${s.n || 0}</b></span><span>Closed <b>${s.done || 0}</b></span><span>Reached TP1 <b>${s.winRate == null ? '—' : s.winRate + '%'}</b></span><span>Net <b style="color:${(s.netR || 0) >= 0 ? '#00e5a0' : '#ff4d4f'}">${(s.netR || 0) >= 0 ? '+' : ''}${s.netR || 0}R</b></span></div>` +
        (lv.length ? `<div class="sec">FORMING · CANDLE STILL OPEN</div>` + lv.map(x => card(x, 'e')).join('') : '') +
        (f.length ? `<div class="sec">FORMING · CONFIRMED — WAITING FOR THE MSS</div>` + f.map(x => card(x, 'f')).join('') : '') +
        (o.length ? `<div class="sec">LIVE SIGNALS</div>` + o.map(x => card(x, 'o')).join('') : '') +
        (!f.length && !o.length && !lv.length ? `<div class="em">Watching XAUUSD, XAGUSD and the 7 majors on 1H→5m and 4H→15m with Prime's full gate (Weekly + Daily trend, SMC 1H + 4H, 08:00–17:00 WAT, spread ≤ 3% of the stop, news). Signals will be rare.</div>` : '') +
        (D.why && Object.keys(D.why).length ? `<div class="sec">WHY NO SIGNAL · LAST CHECK</div><div class="l" style="color:#9aa4ae;font-size:11px">` + Object.entries(D.why).filter(([, v]) => v && v.w && v.w !== 'forming').sort((p, q) => q[1].t - p[1].t).slice(0, 8).map(([k, v]) => `<div>${esc(k.replace(/h1$/, ' 1H').replace(/h4$/, ' 4H'))}: ${esc(v.w)}</div>`).join('') + `</div>` : '') +
        (rc.length ? `<div class="sec">RESULTS</div>` + rc.slice(0, 12).map(x => card(x, 'o')).join('') : '') +
        `<div class="nt">TEST mode · Prime gate. 1-year back-test with this gate: 8 signals in total (1H→5m 7 · −0.4R, 4H→15m 1 · +0.2R) — about break-even, too few to prove anything. Without the gate it lost −173.7R / −51.6R. Never auto-traded, not counted in Prime's results. Tap a card to load it in the desk.</div></div>` : '');
      window.dispatchEvent(new Event('resize'));
    }
    function renderFormTab() {   // v1.9.5 CRT block on top of the Forming tab
      const fm = document.getElementById('forming'); if (!fm || !D) return;
      let b = document.getElementById('crtForm');
      if (D.hidden) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('section'); b.id = 'crtForm'; b.className = 'card'; b.dataset.tabs = 'forming'; b.style.display = typeof tab !== 'undefined' && tab === 'forming' ? '' : 'none'; fm.parentNode.insertBefore(b, fm); }
      const lv = D.live || [], f = D.forming || [], o = D.open || [];
      b.innerHTML = `<div class="fh"><b>📡 CRT FORMING</b><span class="tg">TEST</span><a data-go="crt">Open CRT Desk ›</a></div>` +
        (lv.length || f.length || o.length ? lv.map(x => card(x, 'e')).join('') + f.map(x => card(x, 'f')).join('') + o.map(x => card(x, 'o')).join('')
          : `<div class="em">No CRT setup forming right now. Watching XAUUSD, XAGUSD + 7 majors on 1H→5m and 4H→15m with Prime's gate — a card appears here the moment a candle sweeps a high/low and trades back inside.</div>`);
    }
    async function load(force) {
      if (busy || (!force && Date.now() - at < 25e3)) return; busy = true;
      try { const r = await fetch('/api/crt/sig', { cache: 'no-store', credentials: 'same-origin' }); if (r.ok) { D = await r.json(); at = Date.now(); render(); renderFormTab(); } } catch {} busy = false;
    }
    document.addEventListener('click', async e => {
      if (e.target.closest('#crtSigH')) { LS.set('crtSigOpen', open() ? '0' : '1'); render(); return; }
      const pb = e.target.closest('#crtSig [data-pub]');
      if (pb) { if (typeof owKey === 'undefined' || !owKey) { toast('Open 👑 Owner and enter your key first'); return; }
        try { const r = await post('api/owner/crt', { key: owKey, did: DID, public: pb.dataset.pub === '1' }); if (r && r.error) toast(r.error); else { toast(pb.dataset.pub === '1' ? 'CRT alerts now go to everyone' : 'CRT alerts now go only to you'); load(true); } } catch { toast('Could not save'); } return; }
      if (e.target.closest('#crtForm [data-go]')) { setTab('crt'); return; }
      const fc = e.target.closest('#crtForm .crc');
      if (fc) { const m = { crt: 'open', sym: fc.dataset.sym, tf: fc.dataset.tf }; const f0 = document.getElementById('crtFrame'); setTab('crt'); if (window.CRT_READY && f0 && f0.contentWindow) f0.contentWindow.postMessage(m, location.origin); else window.CRT_PENDING = m; return; }
      const c = e.target.closest('#crtSig .crc');
      if (c) { const f = document.getElementById('crtFrame'); if (f && f.contentWindow) { f.contentWindow.postMessage({ crt: 'open', sym: c.dataset.sym, tf: c.dataset.tf }, location.origin); f.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
    });
    const _set = setTab; setTab = function (t) { const r = _set.apply(this, arguments); try { if (t === 'crt' && tab === 'crt') { render(); load(true); } if (t === 'forming' && tab === 'forming') { renderFormTab(); load(true); } } catch {} return r; };
    setInterval(() => { try { if (typeof tab !== 'undefined' && (tab === 'crt' || tab === 'forming') && !document.hidden) load(false); } catch {} }, 30e3);
    setTimeout(() => { try { if (typeof tab !== 'undefined' && (tab === 'crt' || tab === 'forming')) load(true); } catch {} }, 600);
  } catch (e) { console.warn('crt signals', e); }
})();
