# v1.9.52q — owner Nov 16: "news notification on the home page — when the news is on there should be a countdown open and closed".
#   Home red-news card now shows 3 live countdowns (every second): 🔒 CLOSES (blackout starts, release −15m) · 📢 NEWS (release) · 🟢 OPENS (release +30m),
#   and turns into "🔴 NEWS ON · USD pairs closed" during the blackout. Display only — the Agent 3 blackout (−15m/+30m) is unchanged. Apply on v1952p.
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a[:80],s.count(a)); return s.replace(a,b)
p='app/src/public/app.js'; s=open(p).read(); assert 'v1.9.52q' not in s
OLD="""    el.innerHTML = `${e ? `<div class="tx-news"><span class="d"></span><div class="t"><b>Next red news · ${esc(e.country || '')}</b><span>${esc(e.title || 'High-impact release')} · ${hmW(e.t)} WAT</span></div><span class="c" id="txNc">${cdTxt(e.t - Date.now())}</span></div>` : ''}"""
s=rep(s,OLD,"""    el.innerHTML = `${nwBox()}""")
s=rep(s,"""    const sig = [e && e.t, hmN,""","""    const sig = [e && e.t, nwPh(), hmN,""")
# helper inside the TRAXA closure, before renderHome
s=rep(s,"""  function renderHome(force) {""","""  /* v1.9.52q home news countdowns: closes (−15m) · news · opens (+30m) */
  const NW_B = 15 * 60e3, NW_A = 30 * 60e3;
  function nwCluster() {
    const now = Date.now(), cal = ((N && N.calendar) || []).filter(x => x.impact === 'High' && Number.isFinite(+x.t) && +x.t + NW_A > now).sort((a, b) => a.t - b.t);
    if (!cal.length) return null;
    const ev = [cal[0]]; let close = +cal[0].t - NW_B, open = +cal[0].t + NW_A;
    for (const x of cal.slice(1)) { if (+x.t - NW_B <= open) { ev.push(x); open = Math.max(open, +x.t + NW_A); } else break; }
    const rel = ev.find(x => +x.t > now) || ev[ev.length - 1];
    return { ev, close, open, rel: +rel.t, on: now >= close && now < open, ccy: [...new Set(ev.map(x => String(x.country || '').toUpperCase()).filter(Boolean))] };
  }
  function nwPh() { const c = nwCluster(); return c ? (c.on ? 'on' : 'off') + (Date.now() >= c.rel ? 'r' : '') + c.open : ''; }
  const nwFmt = ms => { if (ms <= 0) return ''; const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h >= 24 ? Math.floor(h / 24) + 'd ' + (h % 24) + 'h' : h ? h + 'h ' + String(m).padStart(2, '0') + 'm' : String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0'); };
  function nwBox() {
    const c = nwCluster(); if (!c) return '';
    const cc = c.ccy.join(' · ') || 'News', tl = [...new Set(c.ev.map(x => x.title || 'High-impact release'))], tt = tl.slice(0, 2).join(' + ') + (tl.length > 2 ? ' +' + (tl.length - 2) : '');
    const k = (lab, t, done, col) => `<div class="k"><i>${t > Date.now() ? lab : lab.split(' ')[0] + ' ' + (lab.indexOf('NEWS') > 0 ? 'NEWS' : 'TRADING')}</i><em data-nw="${t}" data-dn="${esc(done)}" style="color:${col}">${nwFmt(t - Date.now()) || esc(done)}</em><u>${hmW(t)}</u></div>`;
    return `<div class="tx-news${c.on ? ' on' : ''}"><span class="d"></span><div class="t"><b>${c.on ? '🔴 NEWS ON · ' + esc(cc) + ' pairs closed' : 'Next red news · ' + esc(cc)}</b><span>${esc(tt)} · ${hmW(c.rel)} WAT</span>
      <div class="nwc">${k('🔒 CLOSES IN', c.close, 'CLOSED', '#ff6b6b')}${k('📢 NEWS IN', c.rel, 'OUT NOW', '#ffd166')}${k('🟢 OPENS IN', c.open, 'OPEN', '#3ddc84')}</div>
      <span class="nwn">${c.on ? 'No new ' + esc(cc) + ' trades until ' + hmW(c.open) + ' WAT · open trades keep their SL' : 'New ' + esc(cc) + ' trades pause ' + hmW(c.close) + ' → ' + hmW(c.open) + ' WAT'}</span></div></div>`;
  }
  let nwLast = '';
  setInterval(() => { try { if (typeof tab === 'undefined' || tab !== 'home') return; const ph = nwPh(); if (nwLast && ph !== nwLast) { nwLast = ph; renderHome(true); return; } nwLast = ph;
    document.querySelectorAll('#txHome [data-nw]').forEach(x => { x.textContent = nwFmt(+x.dataset.nw - Date.now()) || x.dataset.dn; }); } catch (e) { } }, 1000);
  function renderHome(force) {""")
open(p,'w').write(s)
h='app/src/public/index.html'; t=open(h).read()
A=""".tx-news .c{font:900 16px/1 var(--tx-m);color:#ff6b6b;white-space:nowrap}"""
t=rep(t,A,A+"""
.tx-news{align-items:flex-start}.tx-news .d{margin-top:3px}.tx-news.on{border-color:#ff3b3b;background:linear-gradient(90deg,rgba(220,38,38,.28),#120808 75%)}.tx-news.on .d{animation:nwP 1s infinite}
@keyframes nwP{50%{opacity:.25}}
.tx-news .nwc{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:9px}
.tx-news .nwc .k{background:#0a0a0a;border:1px solid #2a1517;border-radius:10px;padding:7px 4px;text-align:center}
.tx-news .nwc i{display:block;font:800 9.5px/1.2 system-ui,sans-serif;font-style:normal;color:#9a8a8a;letter-spacing:.3px}
.tx-news .nwc em{display:block;margin-top:4px;font:900 16px/1 var(--tx-m);font-style:normal;white-space:nowrap}
.tx-news .nwc u{display:block;margin-top:4px;font:600 10px/1 system-ui,sans-serif;text-decoration:none;color:#8a7a7a}
.tx-news .t span.nwn{margin-top:8px;color:#e8c9c9;font-size:11px}""")
open(h,'w').write(t); print('q ok')
