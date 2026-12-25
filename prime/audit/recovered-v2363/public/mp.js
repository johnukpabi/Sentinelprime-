/* v2.3.25 John — ENGINE MASTERPIECE · full rebuild.
   Owner: "Build everything reshape it into your own masterpiece" → "Touch his codes rebuild it into yours study the function and enhanced it".
   I studied every function of the other agent's 4 engine pages and rebuilt each one natively in one design:
     SUPER SIGNAL   crest · live (plans + checks) · ENGINE CONSENSUS (every engine's vote per market) · near misses · Wyckoff watch · results
     WALL STREET    crest · live (storyline) · about to fire · WIN HISTORY (Today/7D/30D/All + by rule) · results filter · RULEBOOK · MARKET BRAIN
     SNIPER X 90    crest · market pulse · TOP-DOWN (any market, any timeframe, chart + plan) · SNIPER BOARD (all markets) · live · results (confirmations)
     ORACLE         crest · ANALYSE ONE MARKET (signal / forming · 7-gate ladder · chart · plan) · ORACLE BOARD (all 50 markets)
   His sections are switched off on these pages (code kept, nothing deleted). Owner-only lab panels stay reachable with "🔬 LAB & RAW DATA". */
(function () {
  'use strict';
  try {
    const E = {
      super: { n: 'SUPER SIGNAL', t: 'EVERY ENGINE · ONE GOAL', img: 'mp-super.jpg', api: 'api/super', no: '01', bd: '👑 THE BEST', a: '242,201,76', page: 'txSuper' },
      ws: { n: 'WALL STREET', t: 'GOLD · METALS · BITCOIN', img: 'mp-ws.jpg', api: 'api/ws', no: '02', bd: '🏛 METALS & BTC', a: '232,183,44', page: 'txWs' },
      sniper: { n: 'SNIPER X 90', t: 'TRADE · ANALYZE · EXECUTE', img: 'mp-sniper.jpg', api: 'api/sniper', no: '03', bd: '🎯 OWNER ELITE', a: '125,211,252', page: 'txSn' },
      oracle: { n: 'ORACLE ANALYST', t: 'SWEEP · DISPLACE · READ', img: 'mp-oracle.jpg', api: 'api/oracle', no: '04', bd: '🔮 7 GATES', a: '192,160,255', page: 'txOrc' }
    };
    const D = {}, AT = {}, BUSY = {}, OB = { d: null, at: 0, busy: false, err: '' };
    const P = { sn: { sel: null, tf: 'H4', n: 12 }, ws: { per: 'all', f: 'all' }, su: { per: 'all' }, or: { sym: null, mode: 'forming', res: null, busy: false, err: '' } };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const num = (v, dp) => v == null || !isFinite(v) ? '—' : (+v).toFixed(dp == null ? 2 : dp);
    const rr = v => v == null || !isFinite(v) ? '—' : (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2) + 'R';
    const usd = v => v == null || !isFinite(v) ? '' : (v >= 0 ? '+' : '−') + '$' + Math.round(Math.abs(v) * 50).toLocaleString();
    const day = t => { try { return t ? new Date(t).toLocaleDateString('en-GB', { timeZone: 'Africa/Lagos', day: '2-digit', month: 'short' }) : ''; } catch (e) { return ''; } };
    const hm = t => { try { return new Date(t).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
    const lagosDay = t => new Date(t + 3600e3).toISOString().slice(0, 10);
    const sd = v => (typeof v === 'string' ? (/sell|short/i.test(v) ? -1 : 1) : (+v < 0 ? -1 : 1));
    const side = v => `<span class="sd ${v < 0 ? 's' : 'b'}">${v < 0 ? 'SELL' : 'BUY'}</span>`;
    const curTab = () => (typeof tab !== 'undefined' ? tab : null);
    const own = () => !!(typeof ME !== 'undefined' && ME && ME.owner);
    const K = () => window.SXK || null;
    const pct = (w, n) => n ? w / n * 100 : null;
    const pctT = v => v == null ? '—' : (Math.abs(v - Math.round(v)) < .05 ? Math.round(v) : v.toFixed(1)) + '%';

    /* ---------- data → one shape ---------- */
    function norm(k, d) {
      if (!d) return null;
      const O = (o, s) => ({ sym: o.sym, name: o.name, side: s, entry: o.entry, sl: o.sl, tp: o.tp, dp: o.dp == null ? 5 : o.dp, now: o.now, rNow: o.rNow, t: o.t || o.at, why: o.why, rule: o.rule, plans: o.plans, chk: o.chk });
      const C = (c, s, R, sub) => ({ sym: c.sym, side: s, R: R, end: c.end || c.t || c.at, ok: R > 0 || c.st === 'won', sub: sub, rule: c.rule });
      if (k === 'super') {
        const a = (d.rec && d.rec.all) || {};
        return { n: a.n || 0, w: a.wins || 0, R: a.R, open: (d.open || []).map(o => O(o, o.d != null ? sd(o.d) : sd(o.side))), closed: (d.closed || []).map(c => C(c, c.d != null ? sd(c.d) : sd(c.side), c.R, ((c.plans || [])[0] || {}).why || (c.src === 'F' ? '📒 Forming' : '💎 Plus'))), mk: (d.board || []).length, note: 'Fires only when the engines agree on one market' };
      }
      if (k === 'ws') {
        const s = d.stats || {}, RN = {}; (d.rules || []).forEach(r => RN[r.k] = r.name);
        return { n: s.n || 0, w: s.w || 0, R: s.r, open: (d.open || []).map(o => O(o, sd(o.side))), closed: (d.closed || []).map(c => C(c, sd(c.side), c.r, (RN[c.rule] || c.rule || '') + (c.why2 ? ' · ' + c.why2 : ''))), mk: 0, RN, note: 'Gold, metals and Bitcoin · tested rules only' };
      }
      if (k === 'sniper') {
        const sn = d.sn || {}, s = sn.stats || {};
        return { n: s.n || 0, w: s.w || 0, R: s.r, open: [...(sn.open || []), ...(sn.pend || [])].map(o => O(o, sd(o.side))), closed: (sn.closed || []).map(c => C(c, sd(c.side), c.r, (c.why2 || '') + (c.chips ? ' · ' + c.chips.n + '/' + c.chips.of + ' confirmations' : ''))), mk: (d.td && d.td.n) || sn.markets || 0, note: 'Liquidity sweep · displacement · order block — 4H' };
      }
      if (k === 'oracle') {
        const r = d.record || {};
        return { n: r.trades || 0, w: r.wins || 0, R: r.trades && r.avgR != null ? r.trades * r.avgR : null, open: [], closed: [], mk: 50, rec: r, note: 'Reads every market through 7 gates before it speaks' };
      }
      return null;
    }

    /* ---------- shared pieces ---------- */
    function ring(k, p, txt, lab) {
      const R = 50, C = 2 * Math.PI * R, f = Math.max(0, Math.min(1, (p || 0) / 100));
      let tk = ''; for (let i = 0; i < 48; i++) { const a = i * 7.5 * Math.PI / 180, r1 = i % 4 ? 60 : 57; tk += `<line x1="${(66 + r1 * Math.sin(a)).toFixed(1)}" y1="${(66 - r1 * Math.cos(a)).toFixed(1)}" x2="${(66 + 63 * Math.sin(a)).toFixed(1)}" y2="${(66 - 63 * Math.cos(a)).toFixed(1)}" stroke="rgba(var(--a),${i % 4 ? .25 : .7})" stroke-width="${i % 4 ? 1 : 1.6}"/>`; }
      return `<div class="mpRg"><svg viewBox="0 0 132 132"><defs><linearGradient id="mpG${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6d0"/><stop offset=".5" stop-color="rgb(var(--a))"/><stop offset="1" stop-color="#a8770a"/></linearGradient></defs><g class="sp">${tk}</g><circle cx="66" cy="66" r="${R}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="9"/><circle cx="66" cy="66" r="${R}" fill="none" stroke="url(#mpG${k})" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(C * f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 66 66)" style="filter:drop-shadow(0 0 6px rgba(var(--a),.8))"/><circle cx="66" cy="66" r="40" fill="rgba(0,0,0,.45)" stroke="rgba(var(--a),.55)" stroke-width="1.2"/></svg><div class="v"><b>${txt}</b><small>${lab || 'WIN RATE'}</small></div></div>`;
    }
    function crest(k, c, N) {
      const l = Math.max(0, N.n - N.w), win = pct(N.w, N.n), open = N.open.length;
      return `<div class="mpC"><div class="mpTop"><span class="lv"><i></i>LIVE</span><span class="no">ENGINE ${c.no}</span><span class="bd">${c.bd}</span></div>`
        + `<div class="mpHd"><div class="mpEm"><img src="${c.img}" alt=""><u></u></div><div class="mpNm"><b>${c.n}</b><small>${c.t}</small><em>${esc(N.note)}</em></div></div>`
        + `<div class="mpMid">${ring(k, win, pctT(win))}<div class="mpSt">`
        + `<div><b>${N.n.toLocaleString()}</b><small>TRADES</small></div>`
        + `<div><b class="g">${N.w.toLocaleString()}</b><small>WINS</small></div>`
        + `<div><b class="${N.R != null && N.R < 0 ? 'r' : 'g'}">${rr(N.R)}</b><small>PROFIT ${N.R != null ? '· ' + usd(N.R) : ''}</small></div>`
        + `<div><b>${k === 'oracle' ? (OB.d ? OB.d.building : '—') : open}</b><small>${k === 'oracle' ? 'BUILDING' : 'OPEN NOW'}</small></div></div></div>`
        + `<div class="mpBar"><i style="width:${N.n ? (N.w / N.n * 100).toFixed(1) : 0}%"></i></div><div class="mpBl"><span class="g">✓ ${N.w.toLocaleString()} won</span>${k === 'oracle' && N.rec && N.rec.half1 ? `<span>record ${esc(N.rec.half1.span.slice(0, 4))}–${esc(N.rec.half2 ? N.rec.half2.span.slice(-4) : '')}</span>` : ''}<span class="${l ? 'r' : 'g'}">✕ ${l.toLocaleString()} lost</span></div></div>`;
    }
    const sH = (ic, t, em, extra) => `<div class="mpH">${ic} ${t}${em != null ? `<em>${em}</em>` : ''}${extra || ''}</div>`;
    function lv3(o, labs) { const q = v => num(v, o.dp), L = labs || ['ENTRY', 'STOP', 'TARGET']; return `<div class="mpL3"><span><small>${L[0]}</small>${q(o.entry)}</span><span class="r"><small>${L[1]}</small>${q(o.sl)}</span><span class="g"><small>${L[2]}</small>${o.tp == null ? 'exit rule' : q(o.tp)}</span>${o.tp2 != null ? `<span class="g"><small>TP2</small>${q(o.tp2)}</span>` : ''}</div>`; }
    function prog(o) {
      if (o.now == null || o.sl == null || o.tp == null || o.sl === o.tp) return '';
      const p = Math.max(0, Math.min(100, (o.now - o.sl) / (o.tp - o.sl) * 100)), e = Math.max(0, Math.min(100, (o.entry - o.sl) / (o.tp - o.sl) * 100));
      return `<div class="mpPg"><s style="left:${e.toFixed(1)}%"></s><i style="left:${p.toFixed(1)}%"></i></div><div class="mpPl"><span>STOP</span><span>now ${num(o.now, o.dp)}</span><span>TARGET</span></div>`;
    }
    const radar = (t, s) => `<div class="mpRd"><div class="rd"><i></i><b></b></div><div><b>${t}</b><small>${s}</small></div></div>`;
    function live(k, N, RN) {
      const h = `<div class="mpS">${sH('<i class="lv"></i>', 'LIVE NOW', N.open.length + ' open')}`;
      if (!N.open.length) return h + radar('Hunting the next set-up', (N.mk ? 'Watching ' + N.mk + ' markets · ' : '') + 'it fires only when every rule lines up. You get a phone alert the moment it does.') + '</div>';
      return h + N.open.slice(0, 8).map(o => {
        const ex = [];
        if (o.rule && RN && RN[o.rule]) ex.push(`<span class="tg">${esc(RN[o.rule])}</span>`);
        if (o.t) ex.push(`<span class="tg">opened ${day(o.t)} ${hm(o.t)}</span>`);
        (o.plans || []).forEach(p => ex.push(`<span class="tg ${p.lockOn ? 'g' : ''}">${p.k === 'LOCK' ? '🛡 LOCK' : p.k === 'MAX' ? '🚀 MAX' : esc(p.k)}${p.lockOn ? ' · stop in profit' : ''}</span>`));
        if (Array.isArray(o.chk) && o.chk.length) ex.push(`<span class="tg g">✓ ${o.chk.filter(c => c.ok).length}/${o.chk.length} checks</span>`);
        return `<div class="mpO"><div class="r1">${side(o.side)}<b>${esc(o.sym)}</b>${o.name ? `<small>${esc(o.name)}</small>` : ''}${o.rNow != null && isFinite(o.rNow) ? `<span class="rn ${o.rNow >= 0 ? 'g' : 'r'}">${rr(o.rNow)}</span>` : ''}</div>${lv3(o)}${prog(o)}${ex.length ? `<div class="tgs">${ex.join('')}</div>` : ''}${o.why && typeof o.why === 'string' ? `<div class="why">📖 ${esc(o.why)}</div>` : ''}</div>`;
      }).join('') + '</div>';
    }
    function rows(L) { return L.map(c => `<div class="mpR"><span class="ic ${c.ok ? 'g' : 'r'}">${c.ok ? '✓' : '✕'}</span><div class="nm"><b>${esc(c.sym)}</b>${c.sub ? `<small>${esc(c.sub)}</small>` : ''}</div>${side(c.side)}<em>${day(c.end)}</em><strong class="${c.R >= 0 ? 'g' : 'r'}">${rr(c.R)}</strong></div>`).join(''); }
    function results(N, n) { if (!N.closed.length) return ''; const L = N.closed.slice(0, n || 6); return `<div class="mpS">${sH('🏆', 'LATEST RESULTS', 'last ' + L.length)}${rows(L)}</div>`; }
    function periodFilter(L, per) { const now = Date.now(), td = lagosDay(now); return per === 'today' ? L.filter(c => c.end && lagosDay(c.end) === td) : per === '7d' ? L.filter(c => c.end > now - 7 * 864e5) : per === '30d' ? L.filter(c => c.end > now - 30 * 864e5) : L; }
    const chipsBar = (key, cur, opts) => `<div class="mpCh">${opts.map(([v, l]) => `<button data-mpk="${key}" data-mpv="${v}" class="${cur === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    function stat4(L) { const n = L.length, w = L.filter(c => c.ok).length, R = L.reduce((a, c) => a + (+c.R || 0), 0); return `<div class="mpT4"><div><b>${n}</b><small>CLOSED</small></div><div><b class="g">${pctT(pct(w, n))}</b><small>WON</small></div><div><b class="${R < 0 ? 'r' : 'g'}">${n ? rr(R) : '—'}</b><small>PROFIT</small></div><div><b>${n ? rr(R / n) : '—'}</b><small>PER TRADE</small></div></div>`; }
    const labBtn = k => `<button class="mpLab" data-mplab="${k}">${document.body.classList.contains('mpRaw-' + k) ? '▴ HIDE LAB & RAW DATA' : '🔬 LAB & RAW DATA · tests, research, owner tools'}</button>`;

    /* ---------- SUPER SIGNAL ---------- */
    function superPage(N) {
      const d = D.super || {};
      let h = live('super', N);
      /* ENGINE CONSENSUS — every engine's vote on every market (his 'board', rebuilt as a ranked heat list) */
      const B = (d.board || []).map(b => { const V = b.V || [], buy = V.filter(v => v.d > 0), sell = V.filter(v => v.d < 0), dom = buy.length >= sell.length ? 1 : -1, ag = dom > 0 ? buy : sell; return { b, V, dom, ag, n: V.length, s: ag.length - (dom > 0 ? sell.length : buy.length) }; }).filter(x => x.n).sort((a, b) => b.s - a.s || b.ag.length - a.ag.length).slice(0, 8);
      if (B.length) h += `<div class="mpS">${sH('🧭', 'ENGINE CONSENSUS', (d.board || []).length + ' markets')}<div class="mpNt">How many Prime engines point the same way on each market right now. Super fires only when they line up and every check passes.</div>`
        + B.map(x => `<div class="mpCs"><div class="r1">${x.s > 0 ? side(x.dom) : '<span class="sd m">MIXED</span>'}<b>${esc(x.b.sym)}</b><small>${num(x.b.price, x.b.price > 100 ? 2 : 5)}</small><span class="cnt">${x.ag.length}<small>/${x.n} agree</small></span></div><div class="dots">${x.V.map(v => `<i class="${v.d > 0 ? 'b' : v.d < 0 ? 's' : ''}" title="${esc(v.l + ' · ' + v.txt)}"></i>`).join('')}</div><div class="who">${x.ag.slice(0, 4).map(v => esc(v.l)).join(' · ')}</div></div>`).join('') + '</div>';
      /* NEAR MISSES — real signals that failed a Super check (his 'rej') */
      const RJ = (d.rej || []).slice(0, 5);
      if (RJ.length) h += `<div class="mpS">${sH('🚫', 'NEAR MISSES', (d.rejN || RJ.length) + ' blocked')}<div class="mpNt">Real signals Super refused to send. This is why it wins.</div>${RJ.map(r => `<div class="mpF">${side(r.d != null ? sd(r.d) : sd(r.side))}<b>${esc(r.sym)}</b><small>${esc((r.chk || []).filter(c => !c.ok).map(c => '✗ ' + c.l).join(' · ') || r.why || '')}</small></div>`).join('')}</div>`;
      /* WYCKOFF WATCH (his 11-agent suite) */
      const U = d.suite || {}, WW = (U.watch || []).concat(U.setups || []).slice(0, 4);
      if (U.counts) h += `<div class="mpS">${sH('🧲', 'WYCKOFF COUNCIL', (U.counts.checked || 0) + ' checked')}<div class="mpT3"><div><b>${U.counts.checked || 0}</b><small>CHECKED</small></div><div><b>${U.counts.watch || 0}</b><small>WATCH</small></div><div><b class="${U.counts.setup ? 'g' : ''}">${U.counts.setup || 0}</b><small>SET-UPS</small></div></div>${WW.map(w => `<div class="mpF">${side(w.dir)}<b>${esc(w.sym)}</b><small>${esc(w.decision)} · ${esc(w.phase ? w.phase.txt : w.reason || '')}</small></div>`).join('')}</div>`;
      /* RESULTS with period filter */
      const L = periodFilter(N.closed, P.su.per);
      h += `<div class="mpS">${sH('🏆', 'WIN HISTORY', N.closed.length + ' closed')}${chipsBar('su.per', P.su.per, [['today', 'Today'], ['7d', '7 days'], ['30d', '30 days'], ['all', 'All']])}${stat4(L)}${rows(L.slice(0, 12)) || '<div class="mpE">No closed Super Signal in this period.</div>'}</div>`;
      return h + labBtn('super');
    }

    /* ---------- WALL STREET ---------- */
    function wsPage(N) {
      const d = D.ws || {};
      let h = live('ws', N, N.RN);
      const F = d.forming || [];
      if (F.length) h += `<div class="mpS">${sH('⏳', 'ABOUT TO FIRE', F.length)}${F.slice(0, 5).map(f => `<div class="mpF">${side(sd(f.side))}<b>${esc(f.sym)}</b><small>${esc(f.txt || '')}</small></div>`).join('')}</div>`;
      const L = periodFilter(N.closed, P.ws.per), G = {};
      L.forEach(c => { const g = G[c.rule] || (G[c.rule] = { n: 0, w: 0, R: 0 }); g.n++; if (c.ok) g.w++; g.R += +c.R || 0; });
      const GR = Object.entries(G).sort((a, b) => b[1].R - a[1].R);
      const LF = P.ws.f === 'w' ? L.filter(c => c.ok) : P.ws.f === 'l' ? L.filter(c => !c.ok) : L;
      h += `<div class="mpS">${sH('🏆', 'WIN HISTORY', N.closed.length + ' closed')}${chipsBar('ws.per', P.ws.per, [['today', 'Today'], ['7d', '7 days'], ['30d', '30 days'], ['all', 'All']])}${stat4(L)}`
        + (GR.length ? `<div class="mpSub">BY RULE</div>${GR.map(([k, g]) => `<div class="mpRl"><div class="t"><b>${esc(N.RN[k] || k)}</b><span>${g.w}/${g.n} · <em class="${g.R >= 0 ? 'g' : 'r'}">${rr(g.R)}</em></span></div><div class="br"><i style="width:${(g.w / g.n * 100).toFixed(0)}%"></i></div></div>`).join('')}` : '')
        + `<div class="mpSub">TRADES</div>${chipsBar('ws.f', P.ws.f, [['all', 'All (' + L.length + ')'], ['w', '✓ Wins (' + L.filter(c => c.ok).length + ')'], ['l', '✕ Losses (' + L.filter(c => !c.ok).length + ')']])}${rows(LF.slice(0, 15)) || '<div class="mpE">Nothing in this period.</div>'}</div>`;
      const RU = d.rules || [];
      if (RU.length) h += `<div class="mpS">${sH('📜', 'RULEBOOK', RU.filter(r => r.on).length + ' live')}<div class="mpNt">Every Wall Street signal comes from one of these tested rules.</div>${RU.map(r => `<details class="mpRb"><summary><span class="on ${r.on ? 'y' : ''}">${r.on ? 'LIVE' : 'OFF'}</span><b>${esc(r.name)}</b><small>${esc(r.who || '')} · ${esc(r.tf || '')} · ${esc(r.mk || '')}</small></summary><div class="ts">🧪 ${esc(r.test || '')}</div><div class="hw">${esc(r.how || '')}</div></details>`).join('')}</div>`;
      const BR = d.brain || {}, BM = BR.markets || [];
      if (BM.length) h += `<div class="mpS">${sH('🏦', 'MARKET BRAIN', BR.report ? 'COT ' + day(BR.report) : '')}<div class="mpNt">Where the big funds stand: 0 = most selling in 3 years, 100 = most buying. Crowded trades are skipped.</div>${BM.map(m => `<div class="mpBm"><b>${esc(m.name)}</b><div class="br"><i style="left:${Math.max(0, Math.min(100, +m.pct || 0))}%"></i></div><span>${m.pct}</span>${m.crowd ? `<em>${esc(m.crowd)}</em>` : '<em class="ok">balanced</em>'}</div>`).join('')}${(BR.skipped || []).length ? `<div class="mpNt" style="margin-top:8px">🛑 Skipped ${BR.skipped.length} crowded signal${BR.skipped.length > 1 ? 's' : ''} · last: ${esc(BR.skipped[0].why)}</div>` : ''}</div>`;
      if (d.err && own()) h += `<div class="mpWarn">⚠️ Data feed: ${esc(d.err)}</div>`;
      return h + labBtn('ws');
    }

    /* ---------- SNIPER X 90 ---------- */
    function snPage(N) {
      const d = D.sniper || {}, td = d.td || {}, R = (td.rows || []).slice().sort((a, b) => (b.rank || 0) - (a.rank || 0)), k = K();
      let h = '';
      const S = R.find(r => r.sym === P.sn.sel) || R[0];
      if (S && k) {
        const t4 = (S.tf || []).find(t => t.k === 'H4') || {}, tS = (S.tf || []).find(t => t.k === P.sn.tf) || t4, tr = k.trendTxt(t4.dir || 0), lq = k.liquidity(), vo = k.volTxt(S), st = k.structTxt(tS), mo = k.momTxt(tS, S.bias || 1);
        h += `<div class="mpS">${sH('📡', 'MARKET PULSE', esc(S.sym))}<div class="mpT4 pl"><div><b class="${tr[1] === 'u' ? 'g' : tr[1] === 'd' ? 'r' : ''}">${tr[0]}</b><small>4H TREND</small></div><div><b>${lq[0]}</b><small>LIQUIDITY</small></div><div><b>${vo[0]}</b><small>VOLATILITY</small></div><div><b class="mpNx">${k.next4h()}</b><small>NEXT 4H CANDLE</small></div></div></div>`;
        const pl = S.plan || {}, kk = ((S.k && S.k[P.sn.tf]) || S.k4 || []).slice(-40);
        h += `<div class="mpS mpTD">${sH('🔭', 'TOP-DOWN', '#' + (R.indexOf(S) + 1) + ' of ' + R.length)}`
          + `<div class="hd"><div>${ring('sn', Math.abs(S.score || 0), Math.abs(S.score || 0), 'SCORE')}</div><div class="bx"><div class="bi ${S.bias < 0 ? 'r' : 'g'}">${S.bias > 0 ? '▲ BULLISH' : S.bias < 0 ? '▼ BEARISH' : '• MIXED'}</div><b class="sy">${esc(S.sym)}</b><small>${esc(S.name || '')}</small><div class="gs"><span class="gr ${S.grade === 'A+' ? 'a' : /^A|B/.test(S.grade) ? 'b' : ''}">${esc(S.grade || '—')}</span><span class="stt">${esc(S.status || '')}</span></div><ul><li>Structure <b class="${st[1] > 0 ? 'g' : st[1] < 0 ? 'r' : ''}">${st[0]}</b></li><li>Momentum <b class="${mo[1] > 0 ? 'g' : mo[1] < 0 ? 'r' : ''}">${mo[0]}</b></li></ul></div></div>`
          + `<div class="tfs">${(S.tf || []).map(t => `<button data-mpk="sn.tf" data-mpv="${t.k}" class="${t.k === P.sn.tf ? 'on' : ''}"><b>${esc(t.n || t.k)}</b><i class="${t.dir > 0 ? 'g' : t.dir < 0 ? 'r' : ''}">${t.dir > 0 ? '▲' : t.dir < 0 ? '▼' : '•'}</i><small>RSI ${t.rsi != null ? Math.round(t.rsi) : '—'}</small></button>`).join('')}</div>`
          + `<div class="cht">${k.candles(kk, 360, 170, { zone: pl.zone || null, zc: S.bias < 0 ? 'rgba(255,77,79,.13)' : 'rgba(34,224,107,.13)', zs: S.bias < 0 ? 'rgba(255,77,79,.55)' : 'rgba(34,224,107,.55)', pt: 8, pb: 8, bw: .6, grid: 1, glow: 1, ww: 1.1, arrow: S.bias || 0 })}</div>`
          + (pl.entry != null ? lv3({ entry: pl.entry, sl: pl.sl, tp: pl.tp1, tp2: pl.tp2, dp: S.dp }, ['ENTRY', 'STOP', 'TP1']) + `<div class="tgs"><span class="tg">ZONE ${num(pl.zone && pl.zone[0], S.dp)}–${num(pl.zone && pl.zone[1], S.dp)}</span>${pl.rr1 ? `<span class="tg g">TP1 ${pl.rr1}R</span>` : ''}${pl.rr2 ? `<span class="tg g">TP2 ${pl.rr2}R</span>` : ''}${pl.zoneFrom ? `<span class="tg">${esc(pl.zoneFrom)}</span>` : ''}</div>` : '')
          + (S.say ? `<div class="why">🎯 ${esc(S.say)}</div>` : '') + `</div>`;
      }
      if (R.length) h += `<div class="mpS">${sH('🎯', 'SNIPER BOARD', R.length + ' markets')}<div class="mpNt">Every market ranked by how well all timeframes line up. Tap one to open its top-down.</div>${R.slice(0, P.sn.n).map((r, i) => { const pl = r.plan || {}; return `<div class="mpSb ${r.sym === (S && S.sym) ? 'on' : ''}" data-mpk="sn.sel" data-mpv="${esc(r.sym)}"><div class="r1"><span class="rk">${i + 1}</span><span class="gr ${r.grade === 'A+' ? 'a' : /^A|B/.test(r.grade) ? 'b' : ''}">${esc(r.grade || '—')}</span><b>${esc(r.sym)}</b><span class="bs ${r.bias < 0 ? 'r' : 'g'}">${r.bias > 0 ? 'BUY bias' : r.bias < 0 ? 'SELL bias' : 'mixed'}</span><span class="stt ${r.status === 'IN ZONE' ? 'z' : ''}">${esc(r.status || '')}</span></div><div class="sc"><i style="width:${Math.max(3, Math.min(100, Math.abs(r.score || 0)))}%"></i><em>${Math.abs(r.score || 0)}</em></div>${pl.entry != null ? `<div class="lv">ZONE <b>${num(pl.zone && pl.zone[0], r.dp)}–${num(pl.zone && pl.zone[1], r.dp)}</b> · SL <b class="r">${num(pl.sl, r.dp)}</b> · TP1 <b class="g">${num(pl.tp1, r.dp)}</b></div>` : ''}</div>`; }).join('')}${R.length > P.sn.n ? `<button class="mpMore" data-mpk="sn.n" data-mpv="${R.length}">Show all ${R.length} markets ▾</button>` : ''}</div>`;
      h += live('sniper', N);
      if (N.closed.length) h += `<div class="mpS">${sH('🏆', 'WIN HISTORY', N.closed.length + ' closed')}${stat4(N.closed)}${rows(N.closed.slice(0, 10))}</div>`;
      return h + labBtn('sniper');
    }

    /* ---------- ORACLE ---------- */
    function orPage(N) {
      const d = D.oracle || {}, M = d.markets || [], s = P.or.sym || (M[0] && M[0].sym) || 'EURUSD', k = K(), R = P.or.res;
      const grp = {}; M.forEach(m => (grp[m.cls] = grp[m.cls] || []).push(m));
      let h = `<div class="mpS mpAn">${sH('🔍', 'ANALYSE ONE MARKET', 'H4 · 7 gates')}`
        + `<select data-mpsel="1">${Object.entries(grp).map(([c, L]) => `<optgroup label="${esc(c.toUpperCase())}">${L.map(m => `<option value="${esc(m.sym)}" ${m.sym === s ? 'selected' : ''}>${esc(m.sym)} · ${esc(m.name)}</option>`).join('')}</optgroup>`).join('')}</select>`
        + chipsBar('or.mode', P.or.mode, [['forming', '⏳ FORMING · what is building'], ['signal', '📡 SIGNAL · what fired']])
        + `<button class="mpGo" data-mpgo="1">${P.or.busy ? 'READING ' + esc(s) + '…' : '🔮 ANALYSE ' + esc(s)}</button>`;
      if (P.or.busy) h += radar('The Oracle is reading ' + esc(s), 'Checking all 7 gates on the 4H chart…');
      else if (P.or.err) h += `<div class="mpWarn">⚠️ ${esc(P.or.err)}</div>`;
      else if (R) {
        const G = R.gates || [], pl = R.plan, pass = G.filter(g => g.pass).length;
        h += `<div class="mpRes"><div class="r1">${R.found && R.side ? side(R.side) : '<span class="sd m">NO TRADE</span>'}<b>${esc(R.sym)}</b><small>${esc(R.name || '')} · ${num(R.price, R.dp == null ? (R.price > 100 ? 2 : 5) : R.dp)}</small>${R.grade ? `<span class="gr ${R.aPlus ? 'a' : R.grade === 'B' ? 'b' : ''}">${R.aPlus ? 'A+' : esc(R.grade)}</span>` : ''}</div>`
          + `<div class="gt">${G.map(g => `<i class="${g.pass ? 'on' : ''}"></i>`).join('')}<em>${pass}/${G.length || 7} gates</em></div>`
          + `<div class="msg">${esc(R.message || '')}</div>`
          + (R.series && k ? `<div class="cht">${k.candles(R.series.slice(-40).map(x => x.slice(1)), 360, 150, { zone: pl && pl.zone ? pl.zone : null, pt: 8, pb: 8, bw: .6, grid: 1, glow: 1, ww: 1.1, arrow: R.found ? (R.side || 0) : 0 })}</div>` : '')
          + (pl && pl.entry != null ? lv3({ entry: pl.entry, sl: pl.sl, tp: pl.tp1 != null ? pl.tp1 : pl.tp, tp2: pl.tp1 != null ? pl.tp : null, dp: R.dp }) : '')
          + `<div class="mpLad">${G.map((g, i) => { const ok = !g.pass && g.id === 'depth' && !/SHALLOW/i.test(g.detail || ''); return `<div class="${g.pass ? 'on' : ok ? 'pd' : ''}"><span>${g.pass ? '✓' : i + 1}</span><div><b>${esc(g.name)}</b><small>${esc(g.detail || '')}${ok ? ' — deep enough ✓ · it locks in once the earlier gates pass' : ''}</small></div></div>`; }).join('')}</div></div>`;
      } else h += `<div class="mpE">Pick a market and press ANALYSE. Or tap any market on the board below.</div>`;
      h += '</div>';
      /* ORACLE BOARD (scan all) */
      h += `<div class="mpS mpOB">${sH('🔮', 'ORACLE BOARD', OB.d ? 'read ' + day(OB.d.at) + ' ' + hm(OB.d.at) : 'all markets', '<button class="rf" data-mpob="1">↻</button>')}`;
      if (!OB.d) h += radar(OB.err ? 'The Oracle could not finish' : 'The Oracle is reading 50 markets…', OB.err ? esc(OB.err) + ' · tap ↻ to read again' : 'Every market goes through 7 gates: sweep · displacement · block · discount · liquidity · depth · risk. About 20 seconds.');
      else {
        const L = (OB.d.list || []).filter(x => x.found !== false).sort((a, b) => (b.aPlus ? 1 : 0) - (a.aPlus ? 1 : 0) || (b.passed || 0) - (a.passed || 0) || (b.pct || 0) - (a.pct || 0)).slice(0, 10);
        h += `<div class="mpT3"><div><b>${OB.d.scanned || 0}</b><small>READ</small></div><div><b>${OB.d.building || 0}</b><small>BUILDING</small></div><div><b class="${OB.d.ready ? 'g' : ''}">${OB.d.ready || 0}</b><small>READY</small></div></div>`
          + (L.map(x => { const G = x.gates || [], pl = x.plan; return `<div class="mpX" data-mpan="${esc(x.sym)}"><div class="r1">${side(x.side)}<b>${esc(x.sym)}</b><small>${esc(x.name || '')}</small><span class="gr ${x.aPlus ? 'a' : x.grade === 'B' ? 'b' : ''}">${x.aPlus ? 'A+' : esc(x.grade || 'C')}</span></div><div class="gt">${G.map(g => `<i class="${g.pass ? 'on' : ''}"></i>`).join('')}<em>${x.passed || 0}/${x.gatesTotal || G.length} gates</em></div><div class="st">${esc(x.stage || '')}</div>${pl && pl.entry != null ? lv3({ entry: pl.entry, sl: pl.sl, tp: pl.tp1 != null ? pl.tp1 : pl.tp, dp: x.dp }) : ''}</div>`; }).join('') || '<div class="mpE">No market is building right now — the Oracle keeps watching.</div>');
      }
      return h + '</div>';
    }

    /* ---------- section + render ---------- */
    function sec(k) {
      const c = E[k], main = document.querySelector('main'); if (!main) return null;
      const page = document.getElementById(c.page); let el = document.getElementById('mp-' + k);
      if (!el) { el = document.createElement('section'); el.id = 'mp-' + k; el.className = 'mp'; el.dataset.tabs = k; el.style.setProperty('--a', c.a); }
      if (page && page.parentNode) { if (page.previousElementSibling !== el) page.parentNode.insertBefore(el, page); }
      else if (!el.parentNode) main.prepend(el);
      el.style.display = curTab() === k ? '' : 'none';
      return el;
    }
    function render(k) {
      const c = E[k], el = sec(k); if (!el) return;
      const N = norm(k, D[k]);
      let h;
      if (!N) h = `<div class="mpC"><div class="mpHd"><div class="mpEm"><img src="${c.img}" alt=""><u></u></div><div class="mpNm"><b>${c.n}</b><small>${c.t}</small><em>Loading the live record…</em></div></div></div>`;
      else { h = crest(k, c, N); try { h += k === 'super' ? superPage(N) : k === 'ws' ? wsPage(N) : k === 'sniper' ? snPage(N) : orPage(N); } catch (e) { console.error('mp ' + k, e); h += `<div class="mpWarn">⚠️ ${esc(e.message)}</div>`; } }
      if (el._h !== h) { const y = window.scrollY; el.innerHTML = h; el._h = h; if (Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y); }
    }
    async function load(k, force) {
      if (BUSY[k]) return; if (!force && D[k] && Date.now() - (AT[k] || 0) < 60e3) return;
      BUSY[k] = true;
      try { const r = await fetch(E[k].api, { credentials: 'same-origin', cache: 'no-store' }); if (r.ok) { D[k] = await r.json(); AT[k] = Date.now(); } } catch (e) { }
      BUSY[k] = false; if (curTab() === k) render(k);
    }
    async function loadBoard(force) {
      if (OB.busy) return; if (!force && OB.d && Date.now() - OB.at < 5 * 60e3) return;
      OB.busy = true; OB.err = ''; if (force) { OB.d = null; render('oracle'); }
      try { const ac = new AbortController(), to = setTimeout(() => ac.abort(), 90e3); const r = await fetch('api/oracle/forming', { credentials: 'same-origin', cache: 'no-store', signal: ac.signal }); clearTimeout(to); if (r.ok) { OB.d = await r.json(); OB.at = Date.now(); } else OB.err = 'HTTP ' + r.status; } catch (e) { OB.err = 'took too long'; }
      OB.busy = false; if (curTab() === 'oracle') render('oracle');
    }
    async function analyse(sym) {
      const s = sym || P.or.sym || ((D.oracle && D.oracle.markets && D.oracle.markets[0]) || {}).sym || 'EURUSD'; P.or.sym = s; P.or.busy = true; P.or.err = ''; P.or.res = null; render('oracle');
      try { const r = await fetch('api/oracle/analyse', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(P.or.mode === 'forming' ? { sym: s, forming: true } : { sym: s }) }); const j = await r.json(); if (!r.ok || j.error) P.or.err = j.error || 'HTTP ' + r.status; else P.or.res = j; } catch (e) { P.or.err = 'The Oracle did not answer — try again'; }
      P.or.busy = false; render('oracle');
    }
    function sync() {
      const t = curTab(), on = !!E[t];
      document.body.classList.toggle('mpT', on); Object.keys(E).forEach(k => document.body.classList.toggle('mpT-' + k, t === k));
      Object.keys(E).forEach(k => { const el = document.getElementById('mp-' + k); if (el) el.style.display = t === k ? '' : 'none'; });
      if (!on) return;
      render(t); load(t); if (t === 'oracle') loadBoard();
    }
    document.addEventListener('click', e => {
      const t = e.target.closest && e.target.closest('.mp [data-mpk],.mp [data-mpob],.mp [data-mplab],.mp [data-mpgo],.mp [data-mpan]'); if (!t) return;
      if (t.tagName === 'SUMMARY') return; e.preventDefault();
      if (t.dataset.mpob) { loadBoard(true); return; }
      if (t.dataset.mpgo) { analyse(); return; }
      if (t.dataset.mpan) { P.or.mode = 'forming'; analyse(t.dataset.mpan); const a = document.querySelector('#mp-oracle .mpAn'); if (a) window.scrollTo({ top: a.getBoundingClientRect().top + window.scrollY - 80, behavior: 'smooth' }); return; }
      if (t.dataset.mplab) { const k = t.dataset.mplab, on = !document.body.classList.contains('mpRaw-' + k); document.body.classList.toggle('mpRaw-' + k, on); render(k); if (on) setTimeout(() => { const p = document.getElementById(E[k].page); if (p) window.scrollTo({ top: p.getBoundingClientRect().top + window.scrollY - 80, behavior: 'smooth' }); }, 200); return; }
      const [g, f] = t.dataset.mpk.split('.'), v = t.dataset.mpv;
      P[g][f] = f === 'n' ? +v : v;
      if (g === 'sn' && f === 'sel') { const x = document.querySelector('#mp-sniper .mpTD'); render('sniper'); const y = document.querySelector('#mp-sniper .mpTD'); if (y) window.scrollTo({ top: y.getBoundingClientRect().top + window.scrollY - 80, behavior: 'smooth' }); return; }
      render(curTab());
    });
    document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('.mp [data-mpsel]'); if (!s) return; P.or.sym = s.value; P.or.res = null; P.or.err = ''; render('oracle'); });
    setInterval(() => { try { if (curTab() === 'sniper') { const x = document.querySelector('#mp-sniper .mpNx'), k = K(); if (x && k) x.textContent = k.next4h(); } } catch (e) { } }, 1000);

    const css = document.createElement('style'); css.id = 'mpCss';
    css.textContent = [
      /* his sections switched off on these pages; lab toggle brings them back */
      'body.mpT #pxPH{display:none!important}body.mpT-oracle #txOrc{display:none!important}',
      'body.mpT-super:not(.mpRaw-super) #txSuper,body.mpT-sniper:not(.mpRaw-sniper) #txSn{display:none!important}body.mpT-ws:not(.mpRaw-ws) #txWs>:not(#wsLab){display:none!important}',
      '.mp{--a:242,201,76;padding:4px 10px 2px;margin:0;position:relative;z-index:1;font-family:BarlowSC,InterTX,system-ui,sans-serif;color:#f4efe2}',
      '.mp .mpC{position:relative;overflow:hidden;margin:6px 0 10px;padding:12px 14px 14px;border-radius:22px;border:1.5px solid rgba(var(--a),.6);background:radial-gradient(120% 70% at 50% 0%,rgba(var(--a),.16),transparent 60%),linear-gradient(180deg,rgba(30,24,8,.92),rgba(6,5,3,.97));box-shadow:0 0 0 1px rgba(0,0,0,.6),0 0 26px rgba(var(--a),.22),inset 0 1px 0 rgba(255,240,190,.35)}',
      '.mp .mpC:before{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.08) 50%,transparent 60%);background-size:250% 100%;animation:mpSh 7s ease-in-out infinite;pointer-events:none}@keyframes mpSh{0%{background-position:160% 0}60%,100%{background-position:-60% 0}}',
      '.mp .mpTop{display:flex;align-items:center;gap:8px;font:700 10.5px/1 BarlowSC,sans-serif;letter-spacing:.16em;color:#cfc4a8}.mp .mpTop .no{opacity:.8}.mp .mpTop .bd{margin-left:auto;padding:5px 10px;border-radius:20px;color:#1a1204;background:linear-gradient(180deg,#fff3c4,rgb(var(--a)) 55%,#a8770a);letter-spacing:.1em;box-shadow:0 0 12px rgba(var(--a),.5)}',
      '.mp .lv{display:inline-flex;align-items:center;gap:6px;color:#2bf07a}.mp .lv i,.mp i.lv{display:inline-block;width:8px;height:8px;border-radius:50%;background:#2bf07a;box-shadow:0 0 8px #2bf07a;animation:mpPu 1.6s ease-in-out infinite}@keyframes mpPu{50%{opacity:.35;transform:scale(.8)}}',
      '.mp .mpHd{display:flex;align-items:center;gap:12px;margin-top:10px}.mp .mpEm{position:relative;flex:0 0 92px;height:92px;border-radius:50%;overflow:hidden;border:2px solid rgba(var(--a),.75);box-shadow:0 0 22px rgba(var(--a),.55),inset 0 0 18px rgba(0,0,0,.8)}.mp .mpEm img{width:100%;height:100%;object-fit:cover;transform:scale(1.12);animation:mpBr 5s ease-in-out infinite}.mp .mpEm u{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 0deg,transparent 0 70%,rgba(255,240,190,.55) 80%,transparent 90%);mix-blend-mode:screen;animation:mpSp 4s linear infinite}@keyframes mpSp{to{transform:rotate(360deg)}}@keyframes mpBr{50%{transform:scale(1.2)}}',
      '.mp .mpNm{min-width:0}.mp .mpNm b{display:block;font:800 27px/1 BarlowSC,sans-serif;letter-spacing:.02em;background:linear-gradient(180deg,#fffbe8 0%,#ffe9a8 25%,rgb(var(--a)) 50%,#7a5208 54%,#e0b040 75%,#fff6d6 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 rgba(0,0,0,.9)) drop-shadow(0 0 10px rgba(var(--a),.45))}',
      '.mp .mpNm small{display:block;margin-top:5px;font:700 10.5px/1 BarlowSC,sans-serif;letter-spacing:.22em;color:rgb(var(--a))}.mp .mpNm em{display:block;margin-top:7px;font:500 12px/1.35 InterTX,system-ui,sans-serif;font-style:normal;color:#cfc4a8}',
      '.mp .mpMid{display:flex;align-items:center;gap:12px;margin-top:12px}.mp .mpRg{position:relative;flex:0 0 132px;height:132px}.mp .mpRg svg{width:100%;height:100%}.mp .mpRg .sp{transform-origin:66px 66px;animation:mpSp 50s linear infinite}.mp .mpRg .v{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}.mp .mpRg b{font:800 30px/1 BarlowSC,sans-serif;color:#ffe9a8;text-shadow:0 0 12px rgba(var(--a),.85)}.mp .mpRg small{margin-top:4px;font:700 9.5px/1 BarlowSC,sans-serif;letter-spacing:.16em;color:#2bf07a}',
      '.mp .mpSt{flex:1;min-width:0;display:grid;grid-template-columns:1fr 1fr;gap:7px}.mp .mpSt>div{padding:9px 6px 8px;border-radius:14px;text-align:center;background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,.015));border:1px solid rgba(var(--a),.32)}.mp .mpSt b{display:block;font:800 19px/1 BarlowSC,sans-serif;color:#fff;white-space:nowrap}.mp .mpSt small{display:block;margin-top:5px;font:700 8.5px/1.2 BarlowSC,sans-serif;letter-spacing:.1em;color:#cfc4a8}',
      '.mp .g{color:#2bf07a!important}.mp .r{color:#ff6b6b!important}',
      '.mp .mpBar{margin-top:12px;height:8px;border-radius:9px;background:rgba(255,90,90,.35);overflow:hidden}.mp .mpBar i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#1fae5b,#2bf07a);box-shadow:0 0 10px rgba(43,240,122,.7)}.mp .mpBl{display:flex;justify-content:space-between;margin-top:6px;font:700 11px/1 BarlowSC,sans-serif;letter-spacing:.06em;color:#cfc4a8}',
      '.mp .mpS{margin:0 0 10px;padding:12px;border-radius:18px;border:1px solid rgba(var(--a),.35);background:linear-gradient(180deg,rgba(255,255,255,.055),rgba(255,255,255,.015));box-shadow:inset 0 1px 0 rgba(255,236,170,.18),0 8px 22px rgba(0,0,0,.45)}',
      '.mp .mpH{display:flex;align-items:center;gap:8px;margin-bottom:9px;font:800 14px/1 BarlowSC,sans-serif;letter-spacing:.14em;color:rgb(var(--a));text-shadow:0 0 10px rgba(var(--a),.35)}.mp .mpH em{margin-left:auto;font:600 11px/1 BarlowSC,sans-serif;font-style:normal;letter-spacing:.06em;color:#cfc4a8}.mp .mpH .rf{width:30px;height:30px;border-radius:50%;border:1px solid rgba(var(--a),.6);background:#0b0904;color:rgb(var(--a));font-size:15px}',
      '.mp .mpNt{margin:-2px 0 8px;font:500 11.5px/1.4 InterTX,sans-serif;color:#a8a08a}.mp .mpSub{margin:12px 0 6px;font:800 11px/1 BarlowSC,sans-serif;letter-spacing:.2em;color:#cfc4a8}',
      '.mp .sd{display:inline-block;flex:0 0 auto;padding:5px 9px;border-radius:8px;font:800 11px/1 BarlowSC,sans-serif;letter-spacing:.06em}.mp .sd.b{color:#b9ffd6;background:rgba(43,240,122,.14);border:1px solid rgba(43,240,122,.5)}.mp .sd.s{color:#ffc2c2;background:rgba(255,59,59,.14);border:1px solid rgba(255,90,90,.55)}.mp .sd.m{color:#e5e7eb;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.25)}',
      '.mp .mpO,.mp .mpX,.mp .mpRes{padding:10px;margin-top:8px;border-radius:14px;background:rgba(0,0,0,.35);border:1px solid rgba(var(--a),.25)}.mp .mpX{cursor:pointer}.mp .r1{display:flex;align-items:center;gap:8px;min-width:0}.mp .r1 b{font:800 17px/1 BarlowSC,sans-serif;color:#fff}.mp .r1 small{font:500 11px/1 InterTX,sans-serif;color:#9aa3ad;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.mp .r1 .rn{margin-left:auto;font:800 14px/1 BarlowSC,sans-serif}',
      '.mp .tgs{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}.mp .tg{padding:4px 8px;border-radius:8px;font:700 10.5px/1.1 BarlowSC,sans-serif;letter-spacing:.04em;color:#e8dcc0;background:rgba(var(--a),.1);border:1px solid rgba(var(--a),.3)}.mp .why{margin-top:8px;font:500 12px/1.45 InterTX,sans-serif;color:#d9cfb0}',
      '.mp .mpL3{display:flex;gap:5px;margin-top:8px}.mp .mpL3 span{flex:1 1 0;min-width:0;text-align:center;padding:6px 2px;border-radius:9px;background:rgba(0,0,0,.4);border:1px solid rgba(var(--a),.22);font:700 13px/1.1 BarlowSC,sans-serif;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mp .mpL3 small{display:block;margin-bottom:3px;font:700 8.5px/1 BarlowSC,sans-serif;letter-spacing:.12em;color:#cfc4a8}.mp .mpL3 span.r{border-color:rgba(255,90,90,.4);color:#ff9a9a}.mp .mpL3 span.g{border-color:rgba(43,240,122,.4);color:#8dffbf}',
      '.mp .mpPg{position:relative;height:6px;margin:12px 4px 0;border-radius:6px;background:linear-gradient(90deg,rgba(255,90,90,.55),rgba(255,255,255,.12) 50%,rgba(43,240,122,.6))}.mp .mpPg s{position:absolute;top:-3px;width:2px;height:12px;background:#fff;opacity:.6}.mp .mpPg i{position:absolute;top:-4px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:#ffe9a8;box-shadow:0 0 10px rgba(var(--a),.9)}.mp .mpPl{display:flex;justify-content:space-between;margin:5px 2px 0;font:700 9.5px/1 BarlowSC,sans-serif;letter-spacing:.08em;color:#9aa3ad}',
      '.mp .mpRd{display:flex;align-items:center;gap:12px;padding:8px 4px}.mp .mpRd>div:last-child{min-width:0}.mp .mpRd>div>b{display:block;font:800 15px/1.2 BarlowSC,sans-serif;color:#fff}.mp .mpRd small{display:block;margin-top:4px;font:500 12px/1.4 InterTX,sans-serif;color:#cfc4a8}',
      '.mp .rd{position:relative;flex:0 0 58px;height:58px;border-radius:50%;border:1.5px solid rgba(var(--a),.6);background:radial-gradient(circle,rgba(var(--a),.12) 0 30%,transparent 31%),repeating-radial-gradient(circle,transparent 0 9px,rgba(var(--a),.18) 10px 11px);overflow:hidden;box-shadow:0 0 14px rgba(var(--a),.35)}.mp .rd i{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 0deg,rgba(var(--a),.65),transparent 25%);animation:mpSp 2.6s linear infinite}.mp .rd b{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#ffe9a8;box-shadow:0 0 8px #ffe9a8}',
      '.mp .mpR{display:grid;grid-template-columns:24px minmax(0,1fr) auto 46px 62px;align-items:center;gap:8px;padding:8px 4px;border-top:1px solid rgba(255,255,255,.06)}.mp .mpR .ic{width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:800 12px/1 sans-serif;background:rgba(43,240,122,.15);border:1px solid rgba(43,240,122,.5)}.mp .mpR .ic.r{background:rgba(255,59,59,.15);border-color:rgba(255,90,90,.5)}.mp .mpR .nm{min-width:0}.mp .mpR .nm b{display:block;font:800 15px/1 BarlowSC,sans-serif;color:#fff}.mp .mpR .nm small{display:block;margin-top:3px;font:500 10.5px/1.2 InterTX,sans-serif;color:#9aa3ad;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mp .mpR em{font:600 11px/1 BarlowSC,sans-serif;font-style:normal;color:#9aa3ad;text-align:right}.mp .mpR strong{font:800 14px/1 BarlowSC,sans-serif;text-align:right}',
      '.mp .mpF{display:flex;align-items:center;gap:8px;padding:8px 2px;border-top:1px solid rgba(255,255,255,.06)}.mp .mpF b{flex:0 0 auto;font:800 15px/1 BarlowSC,sans-serif}.mp .mpF small{font:500 11.5px/1.35 InterTX,sans-serif;color:#cfc4a8;min-width:0}',
      '.mp .mpT3,.mp .mpT4{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-bottom:6px}.mp .mpT4{grid-template-columns:repeat(4,1fr)}.mp .mpT3>div,.mp .mpT4>div{text-align:center;padding:10px 2px;border-radius:12px;background:radial-gradient(circle at 50% 30%,rgba(var(--a),.16),transparent 70%),rgba(255,255,255,.03);border:1px solid rgba(var(--a),.3)}.mp .mpT3 b,.mp .mpT4 b{display:block;font:800 19px/1 BarlowSC,sans-serif;color:#ffe9a8;white-space:nowrap}.mp .mpT4.pl b{font-size:15px}.mp .mpT3 small,.mp .mpT4 small{display:block;margin-top:5px;font:700 8.5px/1.2 BarlowSC,sans-serif;letter-spacing:.1em;color:#cfc4a8}',
      '.mp .mpCh{display:flex;gap:5px;margin:0 0 9px;flex-wrap:wrap}.mp .mpCh button{flex:1 1 0;min-width:0;padding:8px 4px;border-radius:11px;border:1px solid rgba(var(--a),.4);background:#0b0904;color:#e8dcc0;font:700 11.5px/1.1 BarlowSC,sans-serif;letter-spacing:.04em}.mp .mpCh button.on{color:#1a1204;background:linear-gradient(180deg,#fff3c4,rgb(var(--a)) 55%,#a8770a);border-color:#ffe9a8;box-shadow:0 0 10px rgba(var(--a),.45)}',
      '.mp .gr{flex:0 0 auto;margin-left:auto;min-width:30px;text-align:center;padding:5px 7px;border-radius:8px;font:800 12px/1 BarlowSC,sans-serif;color:#cfd6dd;border:1px solid rgba(255,255,255,.25)}.mp .gr.b{color:#ffe9a8;border-color:rgba(var(--a),.6)}.mp .gr.a{color:#1a1204;background:linear-gradient(180deg,#fff3c4,rgb(var(--a)));border-color:#ffe9a8}',
      '.mp .gt{display:flex;align-items:center;gap:5px;margin-top:9px}.mp .gt i{flex:1 1 0;height:6px;border-radius:4px;background:rgba(255,255,255,.1)}.mp .gt i.on{background:linear-gradient(90deg,#c8901c,#ffe9a8);box-shadow:0 0 6px rgba(var(--a),.8)}.mp .gt em{flex:0 0 auto;margin-left:4px;font:700 10.5px/1 BarlowSC,sans-serif;font-style:normal;color:#cfc4a8}.mp .mpX .st,.mp .mpRes .msg{margin-top:6px;font:500 11.5px/1.4 InterTX,sans-serif;color:#b9b19a}',
      '.mp .mpE{padding:12px 4px;font:500 12.5px/1.4 InterTX,sans-serif;color:#cfc4a8;text-align:center}.mp .mpWarn{margin:0 0 10px;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,170,60,.45);background:rgba(255,150,30,.08);font:600 12px/1.4 InterTX,sans-serif;color:#ffcf8a}',
      '.mp .mpLab,.mp .mpMore,.mp .mpGo{display:block;width:100%;margin:0 0 12px;padding:13px 10px;border-radius:16px;border:1.5px solid rgba(var(--a),.55);background:linear-gradient(180deg,rgba(40,30,8,.7),rgba(8,6,3,.95));color:#ffe9a8;font:800 12.5px/1 BarlowSC,sans-serif;letter-spacing:.1em}.mp .mpMore{margin:8px 0 0}.mp .mpGo{margin:2px 0 4px;color:#1a1204;background:linear-gradient(180deg,#fff3c4,rgb(var(--a)) 55%,#a8770a);border-color:#ffe9a8;font-size:14px;box-shadow:0 0 16px rgba(var(--a),.45)}',
      '.mp select{width:100%;margin:0 0 8px;padding:11px 12px;border-radius:12px;border:1px solid rgba(var(--a),.5);background:#0b0904;color:#fff;font:700 14px/1.2 BarlowSC,sans-serif}',
      '.mp .mpCs{padding:9px 2px;border-top:1px solid rgba(255,255,255,.06)}.mp .mpCs .cnt{margin-left:auto;font:800 17px/1 BarlowSC,sans-serif;color:#ffe9a8}.mp .mpCs .cnt small{font:700 10px/1 BarlowSC,sans-serif;color:#cfc4a8;margin-left:2px}.mp .mpCs .dots{display:flex;gap:3px;margin-top:7px}.mp .mpCs .dots i{flex:1 1 0;height:7px;border-radius:3px;background:rgba(255,255,255,.12)}.mp .mpCs .dots i.b{background:#2bf07a;box-shadow:0 0 5px rgba(43,240,122,.6)}.mp .mpCs .dots i.s{background:#ff5a5a;box-shadow:0 0 5px rgba(255,90,90,.6)}.mp .mpCs .who{margin-top:5px;font:500 10.5px/1.3 InterTX,sans-serif;color:#9aa3ad}',
      '.mp .mpRl{margin-top:7px}.mp .mpRl .t{display:flex;justify-content:space-between;gap:8px;font:700 12.5px/1.2 BarlowSC,sans-serif}.mp .mpRl .t span{color:#cfc4a8;white-space:nowrap}.mp .mpRl em{font-style:normal}.mp .mpRl .br{height:6px;margin-top:4px;border-radius:5px;background:rgba(255,90,90,.35);overflow:hidden}.mp .mpRl .br i{display:block;height:100%;background:linear-gradient(90deg,#1fae5b,#2bf07a)}',
      '.mp .mpRb{border-top:1px solid rgba(255,255,255,.06);padding:8px 2px}.mp .mpRb summary{list-style:none;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;cursor:pointer}.mp .mpRb summary::-webkit-details-marker{display:none}.mp .mpRb summary b{font:800 14px/1.1 BarlowSC,sans-serif}.mp .mpRb summary small{flex-basis:100%;font:500 11px/1.2 InterTX,sans-serif;color:#9aa3ad}.mp .mpRb .on{padding:3px 6px;border-radius:6px;font:800 9.5px/1 BarlowSC,sans-serif;color:#9aa3ad;border:1px solid rgba(255,255,255,.2)}.mp .mpRb .on.y{color:#2bf07a;border-color:rgba(43,240,122,.5)}.mp .mpRb .ts{margin-top:7px;font:700 12px/1.35 BarlowSC,sans-serif;color:#ffe9a8}.mp .mpRb .hw{margin-top:5px;font:500 11.5px/1.45 InterTX,sans-serif;color:#cfc4a8}',
      '.mp .mpBm{display:grid;grid-template-columns:80px minmax(0,1fr) 26px 88px;align-items:center;gap:8px;padding:6px 0}.mp .mpBm b{font:800 13px/1 BarlowSC,sans-serif}.mp .mpBm .br{position:relative;height:6px;border-radius:5px;background:linear-gradient(90deg,#ff5a5a,rgba(255,255,255,.15) 50%,#2bf07a)}.mp .mpBm .br i{position:absolute;top:-4px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:#ffe9a8;box-shadow:0 0 8px rgba(var(--a),.9)}.mp .mpBm span{font:800 13px/1 BarlowSC,sans-serif;color:#ffe9a8;text-align:right}.mp .mpBm em{font:700 10px/1.1 BarlowSC,sans-serif;font-style:normal;color:#ffb86b;text-align:right}.mp .mpBm em.ok{color:#9aa3ad}',
      '.mp .mpTD .hd{display:flex;gap:12px;align-items:center}.mp .mpTD .bx{min-width:0;flex:1}.mp .mpTD .bi{font:800 18px/1 BarlowSC,sans-serif}.mp .mpTD .sy{display:block;margin-top:6px;font:800 22px/1 BarlowSC,sans-serif;color:#fff}.mp .mpTD .bx>small{font:500 11.5px/1.2 InterTX,sans-serif;color:#9aa3ad}.mp .mpTD .gs{display:flex;gap:6px;margin-top:7px}.mp .mpTD .gs .gr{margin-left:0}.mp .stt{padding:5px 7px;border-radius:8px;font:800 10.5px/1 BarlowSC,sans-serif;color:#ffe9a8;border:1px solid rgba(var(--a),.45);white-space:nowrap}.mp .stt.z{color:#1a1204;background:#2bf07a;border-color:#2bf07a}',
      '.mp .mpTD ul{list-style:none;margin:8px 0 0;padding:0;font:500 12px/1.6 InterTX,sans-serif;color:#cfc4a8}.mp .mpTD ul b{font-weight:800}.mp .tfs{display:flex;gap:5px;margin:10px 0 8px}.mp .tfs button{flex:1 1 0;min-width:0;padding:7px 2px;border-radius:11px;border:1px solid rgba(var(--a),.35);background:#0b0904;color:#e8dcc0;display:flex;flex-direction:column;align-items:center;gap:3px}.mp .tfs button b{font:800 12px/1 BarlowSC,sans-serif}.mp .tfs button i{font-style:normal;font-size:12px}.mp .tfs button small{font:600 9px/1 BarlowSC,sans-serif;color:#9aa3ad}.mp .tfs button.on{border-color:#ffe9a8;background:rgba(var(--a),.18);box-shadow:0 0 10px rgba(var(--a),.4)}',
      '.mp .cht{margin-top:4px;height:170px;border-radius:12px;background:rgba(0,0,0,.45);border:1px solid rgba(var(--a),.2);overflow:hidden}.mp .mpRes .cht{height:150px;margin-top:10px}.mp .cht svg{width:100%;height:100%;display:block}',
      '.mp .mpSb{padding:9px 6px;border-top:1px solid rgba(255,255,255,.06);cursor:pointer;border-radius:10px}.mp .mpSb.on{background:rgba(var(--a),.1);box-shadow:inset 0 0 0 1px rgba(var(--a),.45)}.mp .mpSb .rk{flex:0 0 22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:800 11px/1 BarlowSC,sans-serif;color:#1a1204;background:linear-gradient(180deg,#fff3c4,rgb(var(--a)))}.mp .mpSb .gr{margin-left:0}.mp .mpSb .bs{margin-left:auto;font:700 11px/1 BarlowSC,sans-serif;white-space:nowrap}.mp .mpSb .sc{position:relative;height:6px;margin:7px 34px 0 0;border-radius:5px;background:rgba(255,255,255,.08)}.mp .mpSb .sc i{display:block;height:100%;border-radius:5px;background:linear-gradient(90deg,#a8770a,#ffe9a8)}.mp .mpSb .sc em{position:absolute;right:-32px;top:-4px;font:800 12px/1 BarlowSC,sans-serif;font-style:normal;color:#ffe9a8}.mp .mpSb .lv{margin-top:6px;font:500 11px/1.3 InterTX,sans-serif;color:#9aa3ad}.mp .mpSb .lv b{font:800 11.5px/1 BarlowSC,sans-serif;color:#fff}',
      '.mp .mpLad{margin-top:10px}.mp .mpLad>div{display:flex;gap:9px;align-items:flex-start;padding:7px 0;border-top:1px solid rgba(255,255,255,.06)}.mp .mpLad span{flex:0 0 22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:800 11px/1 BarlowSC,sans-serif;color:#9aa3ad;border:1px solid rgba(255,255,255,.2)}.mp .mpLad .on span{color:#1a1204;background:linear-gradient(180deg,#fff3c4,rgb(var(--a)));border-color:#ffe9a8}.mp .mpLad .pd span{color:#ffe9a8;border-color:rgba(var(--a),.7);box-shadow:0 0 6px rgba(var(--a),.5)}.mp .mpLad b{display:block;font:800 13px/1.1 BarlowSC,sans-serif}.mp .mpLad small{display:block;margin-top:3px;font:500 11px/1.35 InterTX,sans-serif;color:#9aa3ad}'
    ].join('\n');
    document.head.appendChild(css);

    const _set = window.setTab; if (typeof _set === 'function') window.setTab = function () { const r = _set.apply(this, arguments); try { sync(); } catch (e) { console.error('mp', e && e.message); } return r; };
    setTimeout(() => { try { sync(); } catch (e) { } }, 600);
    setInterval(() => { try { if (!document.hidden && E[curTab()]) sync(); } catch (e) { } }, 4000);
  } catch (e) { console.error('mp', e); }
})();
