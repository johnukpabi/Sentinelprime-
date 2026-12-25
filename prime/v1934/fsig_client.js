
/* v1.9.34 📒 FORMING SIGNALS — owner Nov 14: "Then I need it on my signals since it winning"
   Everyone sees them (Signals + Home) · the owner's cTrader can auto-trade them · safety switch pauses them if the record drops under 94% wins (after 20) or goes negative. */
(function () {
  let FS = null, fsAt = 0, fsSig = '', fsBusy = false;
  const e5 = s => String(s == null ? '' : s).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
  const f5 = (v, dp) => v == null || !isFinite(v) ? '—' : (+v).toFixed(dp == null ? 2 : dp);
  const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
  const hm = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' });
  function css() {
    if (document.getElementById('fsCss')) return; const st = document.createElement('style'); st.id = 'fsCss';
    st.textContent = '#fsBox{margin:10px 12px 0}#fsBox .fsW{background:linear-gradient(135deg,#0d1408,#07090a);border:1.5px solid #4f8a2a;border-radius:16px;padding:12px 12px 10px;color:#e8efe4;font-size:13px}' +
      '#fsBox .fsH{display:flex;align-items:center;gap:8px;justify-content:space-between}#fsBox .fsT{font:900 13px/1.2 Orbitron,Inter,sans-serif;letter-spacing:.06em;color:#9fe870}#fsBox .fsP{font-size:11px;font-weight:800;padding:4px 8px;border-radius:999px}' +
      '#fsBox .fsP.on{background:#0f2a12;color:#4ade80;border:1px solid #2f6b35}#fsBox .fsP.off{background:#2a0f12;color:#ff8a8a;border:1px solid #6b2f35}#fsBox .fsS{font-size:11px;color:#9aa69a;margin-top:3px}' +
      '#fsBox .fsG{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:9px}#fsBox .fsG div{background:#0b0f0b;border:1px solid #1f2e20;border-radius:10px;padding:6px 2px;text-align:center}#fsBox .fsG b{display:block;font:800 14px Inter,sans-serif}#fsBox .fsG small{font-size:10px;color:#8e9a8e}' +
      '#fsBox .fsN{margin-top:8px;font-size:11.5px;line-height:1.45;color:#ffcf7a;background:#1a1405;border:1px solid #5a4510;border-radius:10px;padding:7px 9px}#fsBox .fsX{margin-top:8px;font-size:12px;line-height:1.45;color:#ffd0d0;background:#2a0d10;border:1px solid #7a2a30;border-radius:10px;padding:8px 9px}' +
      '#fsBox .fsC{margin-top:9px;border:1px solid #2a3a2a;border-radius:12px;padding:9px;background:#0a0d0a}#fsBox .fsC.buy{border-left:3px solid #3b9eff}#fsBox .fsC.sell{border-left:3px solid #ff4d4f}#fsBox .fsC .r1{display:flex;justify-content:space-between;align-items:center;gap:6px}' +
      '#fsBox .fsC .sd{font-weight:900;font-size:11px;padding:3px 8px;border-radius:8px}#fsBox .fsC.buy .sd{background:#0c2340;color:#7cc0ff}#fsBox .fsC.sell .sd{background:#3a0d10;color:#ff9a9a}#fsBox .fsC .sy{font:900 15px Inter,sans-serif;color:#fff}#fsBox .fsC .lv{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:7px}' +
      '#fsBox .fsC .lv div{background:#0f130f;border-radius:8px;padding:5px;text-align:center}#fsBox .fsC .lv small{display:block;font-size:10px;color:#8e9a8e}#fsBox .fsC .lv b{font:800 13px var(--mono,monospace)}#fsBox .fsC .ft{font-size:11px;color:#9aa69a;margin-top:6px}' +
      '#fsBox .fsD{display:flex;justify-content:space-between;gap:8px;padding:6px 2px;border-top:1px dashed #1f2e20;font-size:12px}#fsBox .fsBt{display:flex;gap:8px;margin-top:9px}#fsBox .fsBt button{flex:1;background:#14200f;border:1px solid #3a5a2a;color:#d9f5c9;border-radius:10px;padding:8px;font-weight:800;font-size:12px}' +
      '#fsBox details summary{cursor:pointer;font-size:12px;color:#9fe870;margin-top:9px}';
    document.head.appendChild(st);
  }
  function box() {
    const main = document.querySelector('main'); if (!main) return null;
    let b = document.getElementById('fsBox');
    if (!b) { b = document.createElement('section'); b.id = 'fsBox'; b.dataset.tabs = 'signal home'; }
    const anchor = document.getElementById('txSetups') || document.getElementById('today');
    if (anchor && b.nextElementSibling !== anchor) anchor.before(b); else if (!anchor && !b.parentNode) main.prepend(b);
    b.style.display = typeof tab !== 'undefined' && (tab === 'signal' || tab === 'home') && FS && !FS.locked ? '' : 'none';
    return b;
  }
  async function load(force) {
    if (fsBusy || (!force && Date.now() - fsAt < 20000)) return; fsBusy = true;
    try { const r = await fetch('api/fsig', { credentials: 'same-origin', cache: 'no-store' }); FS = r.status === 403 ? { locked: 1 } : r.ok ? await r.json() : FS; fsAt = Date.now(); } catch (e) { } finally { fsBusy = false; }
  }
  function lotsFor(t) {
    try { const m = typeof D !== 'undefined' && D && D.markets ? D.markets.find(x => x.sym === t.sym) : null; if (!m || !(m.usdPt > 0) || !(m.pt > 0) || typeof lotsHtml !== 'function') return '';
      return lotsHtml({ entry: t.entry, sl: t.sl, tps: [t.tp], side: t.side }, m.usdPt, m.pt, t.sym); } catch (e) { return ''; }
  }
  function render() {
    const b = box(); if (!b || !FS || FS.locked || b.style.display === 'none') return;
    if (typeof lotTyping === 'function' && lotTyping()) return;
    const r = FS.rec || {}, on = !(FS.sig && FS.sig.paused), own = typeof ME !== 'undefined' && ME && ME.owner;
    const sig = JSON.stringify([FS.open, FS.done && FS.done.map(t => t.id + t.R), r, FS.sig, own, Math.floor(Date.now() / 60000)]);
    if (sig === fsSig && b.firstChild) return; fsSig = sig;
    const perLoss = r.avgWin > 0 ? Math.round(1 / r.avgWin) : null;
    const tiles = `<div class="fsG"><div><b>${r.n || 0}</b><small>trades</small></div><div><b style="color:#4ade80">${r.wins || 0}</b><small>wins</small></div><div><b style="color:#ff8a8a">${r.losses || 0}</b><small>losses</small></div><div><b>${r.win != null ? r.win + '%' : '—'}</b><small>win rate</small></div><div><b style="color:${(r.total || 0) >= 0 ? '#4ade80' : '#ff8a8a'}">${(r.total || 0) >= 0 ? '+' : ''}${f5(r.total, 2)}R</b><small>total</small></div></div>`;
    const card = t => { const buy = t.d === 1, run = t.now > 0 ? (t.now - t.entry) * t.d / Math.abs(t.entry - t.sl) : null;
      return `<div class="fsC ${buy ? 'buy' : 'sell'}"><div class="r1"><span><span class="sd">${buy ? '▲ BUY' : '▼ SELL'}</span> <span class="sy">${e5(t.sym)}</span></span><span style="font-size:11px;color:#9aa69a">Q ${t.q} · ${t.pct}% · ${e5(t.fam || '')}</span></div>
        <div class="lv"><div><small>ENTRY (market)</small><b>${f5(t.entry, t.dp)}</b></div><div><small>⛔ STOP LOSS</small><b style="color:#ff8a8a">${f5(t.sl, t.dp)}</b></div><div><small>🎯 TP1 · close all</small><b style="color:#4ade80">${f5(t.tp, t.dp)}</b></div></div>
        ${lotsFor(t)}<div class="ft">🟢 Open · ${hm(t.at)} WAT (${ago(t.at)})${t.now > 0 ? ` · now ${f5(t.now, t.dp)}${run != null ? ` · ${run >= 0 ? '+' : ''}${run.toFixed(2)}R` : ''}` : ''}</div></div>`; };
    const done = (FS.done || []).slice(0, 12).map(t => `<div class="fsD"><span>${t.R >= 0 ? '✅' : '❌'} <b>${e5(t.sym)}</b> ${t.side} · ${e5(t.why)}<br><small style="color:#8e9a8e">${hm(t.at)} WAT</small></span><b style="color:${t.R >= 0 ? '#4ade80' : '#ff8a8a'}">${t.R >= 0 ? '+' : ''}${f5(t.R, 2)}R</b></div>`).join('');
    b.innerHTML = `<div class="fsW"><div class="fsH"><span class="fsT">📒 FORMING SIGNALS</span><span class="fsP ${on ? 'on' : 'off'}">${on ? '🟢 ACTIVE' : '⏸ PAUSED'}</span></div>
      <div class="fsS">Forming plans at Quality ≥ ${FS.qMin} and ≥ ${FS.pMin}% ready with the safety checks passing · entry at market · TP1 only (close all there) · max 5 per market a day</div>
      ${tiles}<div class="fsS">Record of this rule since ${hm(FS.since)} WAT (every trade counted, losses never hidden)</div>
      <div class="fsN">⚠️ Small target, full stop: ${perLoss ? `<b>one loss ≈ ${perLoss} wins</b>` : 'one loss wipes many wins'}. Break-even needs ≈ <b>${FS.guard.win}% wins</b>. The 2-year test of this rule won 91% but lost overall (−50R). Use small lots and always keep the stop loss. 🛡 Safety switch: pauses these signals by itself if the win rate falls under ${FS.guard.win}% (after ${FS.guard.n} trades) or the total goes below 0.</div>
      ${on ? '' : `<div class="fsX">⏸ <b>Paused by the safety switch</b> ${FS.sig.at ? hm(FS.sig.at) + ' WAT' : ''}<br>${e5(FS.sig.why || '')}<br>No new forming signals and no auto-trades until the owner resumes them.</div>`}
      ${(FS.open || []).length ? FS.open.map(card).join('') : `<div class="fsS" style="margin-top:9px">📡 No forming signal open right now${on ? ' — you get an alert the moment one triggers.' : '.'}</div>`}
      ${done ? `<details><summary>Closed forming signals (${(FS.done || []).length})</summary>${done}</details>` : ''}
      ${own ? `<div class="fsBt">${on ? '<button id="fsPause">⏸ Pause forming signals</button>' : '<button id="fsResume">▶ Resume forming signals</button>'}</div><div class="fsS">👑 Owner: auto-trade for these is the “Forming auto-trade” switch in your cTrader card (Owner panel). It uses your max loss $ and your daily / total loss stops.</div>` : ''}
    </div>`;
    const op = async o => { try { if (typeof owKey === 'undefined' || !owKey) throw new Error('Open the Owner panel once (owner key) first'); await post('api/owner/formlog', { key: owKey, did: typeof DID !== 'undefined' ? DID : undefined, op: o }); toast(o === 'sigPause' ? '⏸ Forming signals paused' : '▶ Forming signals resumed'); await load(true); fsSig = ''; render(); } catch (e) { toast(e.message || 'Failed'); } };
    const p = document.getElementById('fsPause'), q = document.getElementById('fsResume');
    if (p) p.onclick = () => { if (confirm('Pause forming signals for everyone (and their auto-trades)?')) op('sigPause'); };
    if (q) q.onclick = () => { if (confirm('Resume forming signals?\n\nThe safety switch paused them because the record fell under break-even. Resume only if you accept that risk.')) op('sigResume'); };
  }
  css();
  setInterval(async () => { try { if (typeof tab === 'undefined' || (tab !== 'signal' && tab !== 'home')) { const b = document.getElementById('fsBox'); if (b) b.style.display = 'none'; return; } await load(false); render(); } catch (e) { console.error('fsig', e); } }, 1500);
  window.FSIG = { reload: async () => { await load(true); fsSig = ''; render(); }, data: () => FS };
})();
