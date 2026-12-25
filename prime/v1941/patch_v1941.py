# Prime v1.9.41 — owner Nov 14: "Can plus display only forming because when people have access to the plus they are equally having access to pro"
# 💎 Plus page = FORMING setups only (everyone). Confirmed Plus trades live only in 💠 PRIME X (PRO).
# Server: members get forming only from /api/plus · Plus trade alerts go to owner (+ PRO members when owner picks it), never to all
# · alert tap opens PRIME X · John tells Plus trades only to the owner / PRO members. No rule or signal change.
import sys
R = '/home/user/prime/app/src/'
def rd(f): return open(R + f, encoding='utf-8').read()
def wr(f, s): open(R + f, 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1, f=''):
    c = s.count(a)
    if c != n: sys.exit('COUNT %s %d!=%d: %r' % (f, c, n, a[:90]))
    return s.replace(a, b)
S = 'server.js'; t = rd(S)
t = rep(t, "    if (url.pathname === '/api/plus') return send(res, 200, req.who === 'owner' || settings.plusPublic ? PLUS.payload((() => { try { return formingPayload().markets; } catch (e) { return []; } })()) : { hidden: true, k: PLUS.K });",
        "    if (url.pathname === '/api/plus') { const pp = PLUS.payload((() => { try { return formingPayload().markets; } catch (e) { return []; } })()); return send(res, 200, req.who === 'owner' ? pp : { k: pp.k, monthly: pp.monthly, forming: pp.forming || [], formingOnly: true }); }   /* v1.9.41 members: forming only — confirmed Plus trades are PRO (PRIME X) */", f=S)
t = rep(t, "    if (settings.plusPublic) Push.sendPlus(info).catch(() => {}); else Push.sendOwner(info, owner.endpoints || [], owner.topic).catch(() => {});",
        "    if (settings.plusPublic) Push.sendTo(info, [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['edge', 'alerts'])])], owner.topic).catch(() => {}); else Push.sendOwner(info, owner.endpoints || [], owner.topic).catch(() => {});   /* v1.9.41 Plus trades = PRO: owner + PRIME X members only */", f=S)
t = rep(t, "  try { if (can('signal') && (own || settings.plusPublic)) { const pl = (PLUS._st.list || []).filter(g => g.status === 'OPEN')",
        "  try { if (own || can('edge')) { const pl = (PLUS._st.list || []).filter(g => g.status === 'OPEN')", f=S)
t = rep(t, "const info = { plus: true, go: 'plus', id: g.id + '-' + type,", "const info = { plus: true, go: 'edge', id: g.id + '-' + type,", f=S)
t = rep(t, "PRIME_BUILD = '1.9.40';", "PRIME_BUILD = '1.9.41';", f=S)
wr(S, t)

W = 'public/sw.js'; w = rd(W)
w = rep(w, "tag = s.id || 'plus'; url = '/?tab=plus'; }", "tag = s.id || 'plus'; url = s.nimp ? '/?tab=plus' : '/?tab=edge'; }", f=W)
w = rep(w, 'sentinel-fxprime-v1-9-40-pro', 'sentinel-fxprime-v1-9-41-plusform', f=W)
wr(W, w)

A = 'public/app.js'; a = rd(A)
i0 = a.find("      if (D.hidden) { el.innerHTML = head + `<div class=\"sub\">Prime Plus is being tested by the owner. It will open here soon.</div>`; return; }")
i1 = a.find("    async function load(force) {\n      if (busy || (!force && Date.now() - at < 15e3)) return;")
assert 0 < i0 < i1, (i0, i1)
new = r"""      const why = Object.entries(D.why || {}).filter(([, v]) => v && v.w && v.w !== 'signal').sort((p, q) => q[1].t - p[1].t).slice(0, 8);
      const fm = D.forming || [], ow = isOw();
      el.innerHTML = head +
        `<div class="sub">Setups that are <b>FORMING</b> right now with Prime Plus rules: <b>① the Monthly trend must agree</b> on trend setups and <b>② take-profit = 0.25 × the stop</b>. They are NOT signals yet.</div>` +
        `<div class="plpro">💠 When a Plus setup becomes a <b>confirmed trade</b>, it appears only in <b>PRIME X (PRO)</b>.<button data-gopro="1">💠 Open PRIME X</button></div>` +
        (ow ? `<div class="plsw"><span>Plus trade alerts to:</span><button data-ppub="0" class="${D.public ? '' : 'on'}">👑 Only me</button><button data-ppub="1" class="${D.public ? 'on' : ''}">💠 Me + PRO members</button></div>` : '') +
        `<div class="sec">FORMING · NOT SIGNALS YET (${fm.length})</div>` + (fm.length ? fm.map(fcard).join('') : `<div class="em">No setup forming right now. Prime is scanning all markets.</div>`) +
        (ow && why.length ? `<div class="sec">👑 WHY NO SIGNAL · LAST CHECK</div><div class="why">${why.map(([k, v]) => `<div>${esc2(k)}: ${esc2(v.w)}</div>`).join('')}</div>` : '') +
        `<div class="nt">Forming = a setup building on the chart. It can still change or disappear before the candle closes. Quality = Prime Quality score (4 agents × 25 points: HTF, Structure, Risk, News); it is a grade only. Never auto-traded.</div>`;
      const gp = el.querySelector('[data-gopro]'); if (gp) gp.onclick = () => { setTab('edge'); window.scrollTo(0, 0); };
    }
"""
a = a[:i0] + new + a[i1:]
a = rep(a, "toast(pb.dataset.ppub === '1' ? 'Prime Plus alerts now go to everyone' : 'Prime Plus alerts now go only to you')",
        "toast(pb.dataset.ppub === '1' ? 'Plus trade alerts now go to you + PRO members' : 'Plus trade alerts now go only to you')", f=A)
a = rep(a, "      '#txPlus .why div{color:#9aa4ae;", "      '#txPlus .plpro{display:flex;flex-wrap:wrap;align-items:center;gap:8px;border:1px solid #d4af37;border-radius:11px;padding:9px 10px;margin:8px 0;background:linear-gradient(160deg,#18130a,#0a0a0c);color:#e6dcb8;font-size:12px;line-height:1.4}#txPlus .plpro b{color:#f3d77a}#txPlus .plpro button{margin-left:auto;border:1px solid #d4af37;background:#17140a;color:#f3d77a;border-radius:9px;padding:6px 10px;font:800 12px Inter,sans-serif}' +\n      '#txPlus .why div{color:#9aa4ae;", f=A)
a = rep(a, "MINE = '1.9.40'", "MINE = '1.9.41'", f=A)
wr(A, a)
print('v1.9.41 patched')
