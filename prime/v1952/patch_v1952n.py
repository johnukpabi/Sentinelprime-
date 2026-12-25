# v1.9.52n — owner Nov 16 "It should have exactly like how it is": tapping a Forming card (PRIME X / PRIME X II) opens the SAME full
#   signal page as the Signal dashboard (big BUY/SELL pill · ENTRY · LIVE chip · risk note · result box · SL/TP tiles · price map · strength). Apply on v1952m.
def load(p): return open(p).read()
def rep(s,a,b,n=1):
    c=s.count(a); assert c==n,(a[:90],c); return s.replace(a,b)
p='app/src/public/app.js'; s=load(p)
# DASHC: remember each card's data; tap → full signal page
s=rep(s,"""    var k = live ? ' dlive' :""","""    REG[o.key || x.id] = o;
    var k = live ? ' dlive' :""")
s=rep(s,"var TZ = 'Africa/Lagos', OPEN = {},","var TZ = 'Africa/Lagos', OPEN = {}, REG = {},")
s=rep(s,"""      var k = c.getAttribute('data-dk'); d.hidden = !d.hidden; if (d.hidden) delete OPEN[k]; else OPEN[k] = 1;""",
"""      var k = c.getAttribute('data-dk');
      if (window.FDETAIL && REG[k]) { try { window.FDETAIL(k); return; } catch (er) { try { console.error(er); } catch (z) { } } }
      d.hidden = !d.hidden; if (d.hidden) delete OPEN[k]; else OPEN[k] = 1;""")
s=rep(s,"  return { row: row, list: list };\n})();","""  function units(sym, dp, diff) { var fx = isFx(sym), sz = fx ? Math.pow(10, -(dp == null ? 5 : dp)) * 10 : (PT[sym] || Math.pow(10, -(dp == null ? 5 : dp))); return { v: diff / sz, u: fx ? 'pips' : 'pts' }; }
  return { row: row, list: list, get: function (k) { return REG[k]; }, units: units };
})();""")
# full signal page for a PRIME X / PRIME X II trade (inside the Signal-dashboard closure → same helpers, same look)
s=rep(s,"""  /* ───────── 7 · PERFORMANCE (live signals only — real data) */""",
r"""  /* v1.9.52n 📒 PRIME X / PRIME X II trade → the SAME full signal page as the Signal dashboard */
  window.FDETAIL = function (key) {
    let ov = document.getElementById('fdO');
    if (!ov) { ov = document.createElement('div'); ov.id = 'fdO'; ov.style.cssText = 'position:fixed;inset:0;z-index:70;overflow-y:auto;-webkit-overflow-scrolling:touch;background:#050608'; document.body.appendChild(ov);
      ov.addEventListener('click', ev => { if (ev.target.closest('#fdBack')) { ov.style.display = 'none'; clearInterval(ov._t); document.body.style.overflow = ''; } }); }
    const draw = () => {
      const o = DASHC.get(key); if (!o) return; const x = o.x || {}, dp = x.dp == null ? 5 : x.dp, buy = x.d > 0, side = buy ? 'BUY' : 'SELL', m = (D && D.markets.find(z => z.sym === x.sym)) || {};
      const r = x.r != null ? +x.r : x.R != null ? +x.R : null, run = o.open || x.st === 'open' || (r == null && !x.end), sl = x.slNow || x.sl, tp = x.tp, ex = x.exitPx != null ? x.exitPx : x.exit;
      const live = prices[x.sym] ? prices[x.sym][0] : (x.now != null ? x.now : m.price), t0 = x.t || x.at || x.fillT || Date.now();
      const U = (a, b) => { if (a == null || b == null) return null; const q = DASHC.units(x.sym, dp, a - b); return q; };
      const sg = (q, neg) => q ? (neg ? '−' : '+') + num(Math.abs(q.v), 1) + ' ' + q.u : '';
      let title, sub, cls;
      if (run) { const q = live != null ? U((live - x.entry) * (buy ? 1 : -1) + x.entry, x.entry) : null; title = 'Running' + (q ? ' · ' + (q.v >= 0 ? '+' : '−') + num(Math.abs(q.v), 1) + ' ' + q.u : ''); sub = '🚀 Running · stop locked · don\'t chase'; cls = ''; }
      else { const q = ex != null ? U((ex - x.entry) * (buy ? 1 : -1) + x.entry, x.entry) : null, mv = q ? ' · ' + (q.v >= 0 ? '+' : '−') + num(Math.abs(q.v), 1) + ' ' + q.u : '';
        if (x.st === 'time') { title = 'Time stop' + mv; sub = '⏱ Closed by the time stop'; cls = r > 0 ? 'g' : r < 0 ? 'r' : ''; }
        else if (r > 0) { title = 'Completed · TP1' + mv; sub = '🏁 Closed in profit · tracked from the live feed'; cls = 'g'; }
        else if (r < 0) { title = 'Stop loss' + mv; sub = 'Closed at the stop · the next setup is a new trade'; cls = 'r'; }
        else { title = 'Break even'; sub = 'Closed flat'; cls = ''; } }
      if (r != null) sub += ' · ' + (r >= 0 ? '+' : '−') + Math.abs(r).toFixed(2) + 'R';
      if (!run && x.end) sub += ' · closed ' + hmW(x.end) + ' · ' + dmW(x.end);
      const won = !run && r > 0 && x.st !== 'time';
      const warn = [];
      if (x.fam === 'REVERSION') warn.push('Counter-trend reversion: it fades a stretched 1H move. Moves can keep running before they snap back — respect the stop.');
      warn.push('Forming rule: small target, full stop — one loss ≈ 20 wins. The whole trade closes at TP1 and the stop-loss is locked.' + (x.lots != null ? ' Lot ' + num(+x.lots, 2) : '') + (x.riskUSD != null ? ' · risk ≈ $' + num(+x.riskUSD, 0) + ' at the paper size.' : ''));
      if (x.pub === false || x.src === 'FORMT') warn.push('Tracked in the Forming record only — it was NOT sent as a signal' + (x.capped ? ' (5-a-day limit for this market).' : '.'));
      const tile = (k, v, c2, hit, sb) => `<div class="tx-tp ${c2}${hit ? ' hit' : ''}">${hit ? '<span class="ck">✓</span>' : ''}<small>${k}</small><b>${num(v, dp)}</b><em>${sb}</em></div>`;
      const zl = num(x.entry, dp), zc = zl.length > 9 ? 's' : zl.length > 7 ? 'm' : '';
      const ps = { sym: x.sym, d: buy ? 1 : -1, dp, entry: x.entry, sl, sl0: sl, tps: tp != null ? [tp] : [], tpHit: [won], tp1Only: true };
      const q = x.q != null ? +x.q : null, qc = q >= 80 ? '#2bee62' : q >= 70 ? '#f6cc4c' : q >= 60 ? '#38bdf8' : '#ff5252';
      const ck = (x.chk || []).map(c2 => [!!c2[1], String(c2[0])]);
      ov.innerHTML = `<div style="max-width:620px;margin:0 auto;padding:14px 12px 130px"><button class="tx-back" id="fdBack">‹ ${esc(m.name || x.sym)}</button>
      <div class="tx-frame ${buy ? '' : 'sell'}"><div class="tx-c">
        <span class="tx-big-pill ${buy ? '' : 'sell'}">${buy ? '▲' : '▼'} ${side}</span>
        <div class="tx-meta">${esc(m.name || x.sym)}<span>/</span>${esc(o.tf || 'M15')}<span>/</span>${agoT(t0)}</div>
        <div class="tx-rel">Released ${hmW(t0)} · ${dmW(t0)} · ${esc(String(o.lane || '').replace('📒 ', ''))}${q != null ? ' · Q' + Math.round(q) : ''}</div>
        <div class="tx-zl">${side} ENTRY</div><div class="tx-zone ${zc}">${zl}</div>
        <div class="tx-livechip"><i></i><em>LIVE</em><b data-px="${esc(x.sym)}">${fmt(live, dp)}</b>${run ? 'Setup running' : 'Setup closed'}</div>
      </div>
      <div class="tx-warn"><b>⚠ ${x.fam === 'REVERSION' ? 'Higher risk · counter-trend' : 'Risk note'}</b><div>${warn.map(esc).join('<br>')}</div></div>
      <div class="tx-res ${cls}"><div class="t"><b>${esc(title)}</b><span>${esc(sub)}</span></div><button class="tx-share" id="fdShare">${ICON.share}SHARE</button></div>
      <div class="tx-inv" id="fdInv">👥 <span>Trade the next one with a friend</span><b>Invite ›</b></div></div>
      <div class="tx-tps n${tp != null ? 2 : 1}">${tile('SL', sl, 'sl', false, sg(U(sl, x.entry) && { v: Math.abs(U(sl, x.entry).v), u: U(sl, x.entry).u }, true))}${tp != null ? tile('TP1', tp, '', won, sg(U(tp, x.entry) && { v: Math.abs(U(tp, x.entry).v), u: U(tp, x.entry).u }, false)) : ''}</div>
      <div class="tx-pm"><div class="tx-h2" style="font-size:12.5px">Price map</div><div class="tx-sub" style="margin-top:4px">SL · entry · targets · live</div>${priceMap(ps, live)}</div>
      ${q != null || ck.length ? `<div class="tx-ss"><div class="tx-h2 tx-c" style="font-size:12.5px">Signal strength</div><div class="tx-ss-b">${ringSvg(q || 0, qc, q != null ? Math.round(q) : '—', 'QUALITY')}<div class="tx-rs">${(ck.length ? ck : [[true, 'Forming plan ready · safety checks passed']]).map(([ok, t]) => `<div class="${ok ? 'p' : 'm'}"><i>${ok ? '+' : '−'}</i><span>${esc(t)}</span></div>`).join('')}</div></div>${q != null ? `<div class="tx-note" style="text-align:left">${esc(pqNote(q))}</div>` : ''}</div>` : ''}
      </div>`;
      const sh = ov.querySelector('#fdShare'); if (sh) sh.onclick = () => txShare('Sentinel FX Prime', `🥇 Sentinel FX Prime · ${x.sym} ${side} (${o.tf || 'M15'}) · ${String(o.lane || '').replace('📒 ', '')}\nEntry ${num(x.entry, dp)} · SL ${num(sl, dp)}${tp != null ? ' · TP1 ' + num(tp, dp) : ''}\nResult: ${title}\nNot financial advice.`);
      const iv = ov.querySelector('#fdInv'); if (iv) iv.onclick = () => txShare('Sentinel FX Prime', '🥇 Trade with me on Sentinel FX Prime by GB_FX — gold, forex and crypto setups checked by 4 strict agents.');
    };
    draw(); ov.style.display = ''; ov.scrollTop = 0; document.body.style.overflow = 'hidden';
    clearInterval(ov._t); ov._t = setInterval(() => { if (ov.style.display === 'none') return clearInterval(ov._t); const y = ov.scrollTop; try { draw(); } catch (e) { } ov.scrollTop = y; }, 5000);
  };

  /* ───────── 7 · PERFORMANCE (live signals only — real data) */""")
open(p,'w').write(s)
print('n ok')
