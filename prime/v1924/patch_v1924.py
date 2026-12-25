# Prime v1.9.24 — 💠 PRIME X 🧩 FORMING (owner: "How does it work and how will it look and forming").
# Daily Lone Gap / Fade setups building on today's Daily candle + Plus forming setups, each with ✅/⏳ checks, % ready, close time, planned entry/SL/lots.
# Display only (no alerts, never a signal). Also fixes "0 open now" in the live record (now counts the open trades shown).
import shutil
B = '/home/user/prime/app/src'
def rep(s, a, b, n=1):
    assert s.count(a) == n, (a[:90], s.count(a)); return s.replace(a, b)
shutil.copy('/home/user/prime/v1924/stack.js', B + '/lib/edge-stack.js')
s = open(B + '/server.js').read()
s = rep(s, "EDGE.payload(PLUS._st.list, priceOf)", "EDGE.payload(PLUS._st.list, priceOf, (() => { try { return PLUS.forming(formingPayload().markets); } catch (e) { return []; } })())")
open(B + '/server.js', 'w').write(s)
a = open(B + '/public/app.js').read()
FC = r'''
    /* v1.9.24 🧩 FORMING cards — NOT signals: the Daily candle (or the Plus checklist) can still change */
    function fdaily(f) { const up = f.d > 0, tp = f.tp != null ? f.tp : f.t1;
      return `<div class="tr fm"><div class="rw"><span><span class="bdg">${NAME[f.type]}${f.strong ? ' ⭐' : ''}</span><b class="${up ? 'up' : 'dn'}">${up ? '▲ BUY' : '▼ SELL'}</b> <b>${esc(f.sym)}</b></span><b class="${f.ready ? 'up' : 'gd'}">${f.ready ? '✅ READY' : '🧩 ' + f.pct + '%'}</b></div>
        <div class="fbar"><i style="width:${Math.min(100, f.pct)}%"></i></div>
        ${box({ entry: f.entry, sl: f.sl, tp: f.tp != null ? f.tp : null, t1: f.t1 != null ? f.t1 : null, now: f.now, dp: f.dp, st: 'open' })}
        <div class="sm">${f.checks.map(([l, ok]) => `${ok ? '✅' : '⏳'} ${esc(l)}`).join('<br>')}</div>
        <div class="rw" style="margin-top:6px"><span class="mut">Daily candle closes</span><b>${wt(f.closeAt)} WAT</b></div>
        <div class="rw"><span class="mut">If it fires: entry ≈</span><b>${fx(f.entry, f.dp)} (next Daily open)</b></div>
        <div class="rw"><span class="mut">⛔ Stop loss ≈</span><b class="dn">${fx(f.sl, f.dp)}</b></div>
        <div class="rw"><span class="mut">${f.type === 'FADE' ? '🎯 TP (2R)' : 'Exit'}</span><b>${f.type === 'FADE' ? fx(f.tp, f.dp) : 'close back past ' + fx(f.edge, f.dp)}</b></div>
        <div class="rw"><span class="mut">Lot size ≈${f.type === 'FADE' ? ' (½ risk)' : ''}</span><b>${f.lots != null ? f.lots + ' lots' : '—'}${f.riskUSD != null ? ` · risk $${(+f.riskUSD).toFixed(2)}` : ''}</b></div>
        <div class="sm mut" style="margin-top:4px">${f.full ? '⚠ 4 Daily trades are already open, so this one would be skipped. ' : ''}NOT a signal yet: it only counts if the Daily candle CLOSES like this. You get an alert if it fires.</div></div>`; }
    function fplus(f) { const up = f.d > 0;
      return `<div class="tr fm"><div class="rw"><span><span class="bdg">💎 PLUS · ${esc(f.kind || f.fam)}</span><b class="${up ? 'up' : 'dn'}">${up ? '▲ BUY' : '▼ SELL'}</b> <b>${esc(f.sym)}</b></span><b class="gd">🧩 ${f.pct}%</b></div>
        <div class="fbar"><i style="width:${Math.min(100, f.pct)}%"></i></div>
        <div class="rw"><span class="mut">Planned entry · SL · TP</span><b>${fx(f.entry, f.dp)} · <span class="dn">${fx(f.sl, f.dp)}</span> · <span class="up">${fx(f.tp, f.dp)}</span></b></div>
        <div class="rw"><span class="mut">Lot size ≈</span><b>${f.lots != null ? f.lots + ' lots' : '—'}${f.q != null ? ` · Q${f.q}` : ''}</b></div>
        <div class="sm mut">${f.miss.length ? '⏳ Waiting for: ' + f.miss.map(esc).join(' · ') : '⏳ Waiting for the last checks'}${f.monthOk ? '' : ' · ⚠ Monthly trend is against it'}</div></div>`; }
    function fsec() { const F = ED.forming || { daily: [], plus: [] }, n = F.daily.length + F.plus.length;
      return `<div class="exc"><h4>🧩 FORMING (${n}) · not signals yet</h4>
        <div class="sm mut" style="margin-bottom:4px">Setups that are building right now. 🧲/↩ are checked on TODAY's Daily candle at the live price: they only fire if the candle CLOSES that way (≈ ${F.daily[0] ? wt(F.daily[0].closeAt).slice(6) : '22:00'} WAT). 💎 Plus forming = Prime setups still missing a check.</div>
        ${F.daily.length ? F.daily.map(fdaily).join('') : '<div class="sm mut">🧲↩ No Daily setup is building today.</div>'}
        ${F.plus.length ? F.plus.slice(0, 6).map(fplus).join('') : '<div class="sm mut">💎 No Plus setup is forming right now.</div>'}</div>`; }
    function render() {'''
a = rep(a, "    function render() {\n      const el = sec(); if (!ED) return; const B = ED.bt", FC + "\n      const el = sec(); if (!ED) return; const B = ED.bt")
a = rep(a, "${L.all.open} open now. Losses are counted, never hidden.", "${open.length} open now. Losses are counted, never hidden.")
a = rep(a, "\n        <div class=\"exc\"><h4>🧪 THE HONEST TEST", "\n        ${fsec()}\n        <div class=\"exc\"><h4>🧪 THE HONEST TEST")
a = rep(a, "#txEdge .note{", "#txEdge .tr.fm{border-style:dashed;border-color:#3d3517;background:#0b0b0d}#txEdge .fbar{height:5px;border-radius:3px;background:#1d1d22;margin:6px 0 2px;overflow:hidden}#txEdge .fbar i{display:block;height:100%;background:linear-gradient(90deg,#6b571d,#d4af37)}#txEdge .note{")
open(B + '/public/app.js', 'w').write(a)
w = open(B + '/public/sw.js').read(); w = rep(w, "sentinel-fxprime-v1-9-23-primex2", "sentinel-fxprime-v1-9-24-forming"); open(B + '/public/sw.js', 'w').write(w)
print('ok')
# v1.9.24b owner: "Put it up on the same place sniper is with Pro on it" → 💠 top-bar button with a gold PRO tag, left of the 🎯 Gap Sniper button (🔒 for members without PRIME X)
h = open(B + '/public/index.html').read()
h = rep(h, '<button class="gbtn-ic" id="bGs"', '<button class="gbtn-ic" id="bPro" title="PRIME X Pro" aria-label="PRIME X Pro"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5 21.5 12 12 21.5 2.5 12z"/><path d="M12 7.6 16.4 12 12 16.4 7.6 12z"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/></svg><span class="proTag">PRO</span><span class="proLk">🔒</span></button>\n  <button class="gbtn-ic" id="bGs"')
open(B + '/public/index.html', 'w').write(h)
a = open(B + '/public/app.js').read()
a = rep(a, "    window.PEDGE = { open: () => setTab('edge'), load };", """    /* v1.9.24b 💠 PRO button in the top bar (next to 🎯 Gap Sniper) */
    const pcss = document.createElement('style');
    pcss.textContent = '#bPro{position:relative;color:#d4af37}#bPro .proTag{position:absolute;left:50%;bottom:-6px;transform:translateX(-50%);font:900 8.5px/1 Orbitron,Inter,sans-serif;letter-spacing:.6px;padding:2px 4px 1.5px;border-radius:5px;background:linear-gradient(180deg,#f3d77a,#c9a227);color:#0b0b0b;box-shadow:0 0 6px rgba(212,175,55,.55)}' +
      '#bPro .proLk{display:none;position:absolute;right:-3px;top:-3px;font-size:10px;line-height:1}#bPro.lk .proLk{display:block}#bPro.lk{opacity:.8}' +
      '#top.gtop #bPro{width:38px;height:38px;border-radius:50%;border:1.5px solid #6b571d;background:#0d1016;margin-right:2px}#top.gtop #bPro svg{width:20px;height:20px;color:#d4af37;filter:drop-shadow(0 0 4px rgba(212,175,55,.45))}#top.gtop #bPro.on{border-color:#d4af37;box-shadow:0 0 10px rgba(212,175,55,.45);background:#17140a}' +
      '@media (max-width:400px){#top.gtop #bPro,#top.gtop #bGs,#top.gtop #bBell,#top.gtop #bMenu{width:34px!important;height:34px!important;min-width:34px!important}#top.gtop #bPro,#top.gtop #bGs{margin-right:0!important}#top.gtop{gap:6px!important}#top.gtop .gblogo{zoom:.9}}';
    document.head.appendChild(pcss);
    function proSync() { const b = document.getElementById('bPro'); if (!b) return; b.classList.toggle('lk', !!(typeof ME !== 'undefined' && ME && !ME.owner && !(ME.feats || []).includes('edge'))); b.classList.toggle('on', typeof tab !== 'undefined' && tab === 'edge'); }
    const pb = document.getElementById('bPro'); if (pb) pb.addEventListener('click', () => { setTab('edge'); window.scrollTo(0, 0); proSync(); });
    setInterval(proSync, 2000); setTimeout(proSync, 300);
    const _setP = setTab; setTab = function () { const r = _setP.apply(this, arguments); try { proSync(); } catch { } return r; };
    window.PEDGE = { open: () => setTab('edge'), load };""")
open(B + '/public/app.js', 'w').write(a)
print('ok pro')
# v1.9.24c owner: "l alone can give access to my users and hide these things" (crossed out the test card + rules) →
# test results, straight talk and rules are OWNER-ONLY, folded away; the server never sends the test numbers to members.
a = open(B + '/public/app.js').read()
i = a.index('<div class="exc"><h4>🧪 THE HONEST TEST'); j = a.index('<div class="exc"><h4>📁 CLOSED')
seg = a[i:j].rstrip()
a = a[:i] + "${own ? `<details class=\"exc ownx\"><summary>👑 Owner only · test results & rules <span class=\"mut\">(members never see this)</span></summary>" + seg + "</details>` : ''}\n        " + a[j:]
a = rep(a, "const el = sec(); if (!ED) return; const B = ED.bt,", "const el = sec(); if (!ED) return; const B = ED.bt || { rows: [], x: {}, long: { all: {}, lone: {}, fade: {}, control: {} }, v2: [], failed: [], window: '' },")
a = rep(a, "#txEdge .tr.fm{", "#txEdge details.ownx>summary{cursor:pointer;color:#f3d77a;font-weight:700;font-size:13px;list-style:none}#txEdge details.ownx>summary::before{content:\"▸ \"}#txEdge details.ownx[open]>summary::before{content:\"▾ \"}#txEdge details.ownx .exc{margin:8px 0 0}#txEdge .tr.fm{")
open(B + '/public/app.js', 'w').write(a)
s = open(B + '/server.js').read()
s = rep(s, "    if (url.pathname === '/api/edge') return send(res, 200, req.who === 'owner' || req.who === 'member' ? EDGE.payload(",
 "    if (url.pathname === '/api/edge') return send(res, 200, req.who === 'member' ? Object.assign(EDGE.payload(PLUS._st.list, priceOf, (() => { try { return PLUS.forming(formingPayload().markets); } catch (e) { return []; } })()), { bt: null }) : req.who === 'owner' ? EDGE.payload(")
open(B + '/server.js', 'w').write(s)
print('ok hide')
