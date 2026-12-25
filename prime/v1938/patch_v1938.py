# Prime v1.9.38 — owner Nov 14 15:35: remove the "Score + progress only" test block (irrelevant, losing),
# organise the owner panel into 6 simple sections, and move the ☰ Menu owner settings into the owner panel.
import sys
R = '/home/user/prime/app/src/'
def rd(f): return open(R + f, encoding='utf-8').read()
def wr(f, s): open(R + f, 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1, f=''):
    c = s.count(a)
    if c != n: sys.exit('COUNT %s %d!=%d: %r' % (f, c, n, a[:90]))
    return s.replace(a, b)
A = 'public/app.js'; a = rd(A)

# ── 1. Forming card: remove the Score + progress only block
i = a.find('    <div style="margin-top:12px;font-weight:800;font-size:12px;color:#ffcf7a">🧪 Score + progress only')
j = a.find('Score-only paper trades (', i); j = a.find('\n', j) + 1
assert i > 0 and j > i and j - i < 1500, (i, j)
a = a[:i] + a[j:]

# ── 2. renderMore: render into the owner panel (into) · owner ☰ page becomes short
a = rep(a, "function renderMore(force) {\n  const el = $('#more'); if (!D || tab !== 'more') return;",
        "function renderMore(force, into) {\n  const el = into || $('#more'); if (!D || (!into && tab !== 'more')) return;", f=A)
a = rep(a, "  el.dataset.mem = '';\n  if (!force && el.dataset.done && el.contains(document.activeElement)) return;",
        "  el.dataset.mem = '';\n  if (!into && owKey && !SNAP) return owMoreShort(el);   /* v1.9.38 owner settings live in the owner panel */\n  if (!force && el.dataset.done && el.contains(document.activeElement)) return;", f=A)
a0 = a.find('function renderMore(force, into) {'); a1 = a.find('\n}\n', a0)
B = a[a0:a1]
B = rep(B, "el.innerHTML = `${SNAP ? '' : '<button class=\"btn gold\" id=\"bTut\"", "el.innerHTML = `${SNAP || into ? '' : '<button class=\"btn gold\" id=\"bTut\"", f='B1')
B = rep(B, "'}${aimHtml()}<div class=\"hdr\"><span class=\"lbl\">🌐 Markets dashboard",
        "'}${into ? '' : aimHtml()}<div data-owp=\"mkt\"><div class=\"hdr\"" + "${into ? ' style=\"margin-top:22px\"' : ''}><span class=\"lbl\">🌐 Markets dashboard", f='B2')
B = rep(B, '  <div class="hdr" style="margin-top:22px"><span class="lbl">App &amp; alerts',
        '  </div><div data-owp="alerts"><div class="hdr" style="margin-top:22px"><span class="lbl">App &amp; alerts', f='B3')
B = rep(B, '  <div class="hdr" style="margin-top:26px"><span class="lbl" style="color:#f6cc4c;font-weight:800">⚙ Settings',
        '  </div><div data-owp="set"><div class="hdr" style="margin-top:26px"><span class="lbl" style="color:#f6cc4c;font-weight:800">⚙ Settings', f='B4')
B = rep(B, '  <div class="hdr" style="margin-top:22px"><span class="lbl">Feeds',
        '  </div><div data-owp="sys"><div class="hdr" style="margin-top:22px"><span class="lbl">Feeds', f='B5')
B = rep(B, '  <div class="note n" style="margin-top:18px">Sentinel FX Prime by',
        '  </div><div class="note n" style="margin-top:18px${into ? \';display:none\' : \'\'}">Sentinel FX Prime by', f='B6')
B = rep(B, "$('#bSave').onclick", "el.querySelector('#bSave').onclick", f='B7')
B = rep(B, "renderMore(true)", "renderMore(true, into)", n=3, f='B8')
B = rep(B, "  el.insertAdjacentHTML('beforeend', `<button class=\"btn\" id=\"bOwner\"", "  if (!into) el.insertAdjacentHTML('beforeend', `<button class=\"btn\" id=\"bOwner\"", f='B9')
B = B + "\n  if (into) owSplit();"
a = a[:a0] + B + a[a1:]

# ── 3. owner panel template → sections
O0 = a.find('function renderOwner() {'); O1 = a.find('\n}\n', O0)
O = a[O0:O1]
O = rep(O, "  ${usersCard}\n  ${memCard()}\n  ${(CTX = CTX_OWNER || CTX, ctCard())}\n  ${flCard()}\n  <div style=\"display:flex;flex-wrap:wrap;gap:6px;margin-top:10px\">",
        "  <div id=\"owNav\"></div>\n  <div data-owg=\"home\">${usersCard}\n  <div style=\"display:flex;flex-wrap:wrap;gap:6px;margin-top:10px\">", f='O1')
O = rep(O, '  <div class="hdr" style="margin-top:18px"><span class="lbl">Owner notifications</span></div>',
        '  </div>\n  <div data-owg="mem">${memCard()}</div>\n  <div data-owg="trade">${(CTX = CTX_OWNER || CTX, ctCard())}${flCard()}</div>\n'
        '  <div data-owg="alerts"><div class="hdr" style="margin-top:14px"><span class="lbl">👑 Owner notifications</span></div>', f='O2')
O = rep(O, '  <div class="hdr" style="margin-top:18px"><span class="lbl">Recent activity</span></div>',
        '  </div><div data-owg="alerts" id="owAlG"></div>\n  <div data-owg="home"><div class="hdr" style="margin-top:18px"><span class="lbl">Recent activity</span></div>', f='O3')
O = rep(O, '  <button class="btn" id="owOut" style="width:100%;margin-top:12px">🚪 Log out of owner panel</button>`;',
        '  </div>\n  <div data-owg="set" id="owSetG"></div>\n  <div data-owg="sys"><div id="owSysG"></div><button class="btn" id="owOut" style="width:100%;margin-top:16px">🚪 Log out of owner panel</button></div>`;', f='O4')
a = a[:O0] + O + a[O1:]

# ── 4. section logic (appended at the end so it wraps every earlier renderOwner wrapper: txLook, pqMark)
a = a.rstrip('\n') + r"""

/* ═════════ v1.9.38 owner panel in 6 simple sections · ☰ Menu settings moved inside (owner Nov 14) */
var OWP = null, OWBOX = null;
const OWG = [['home', '🏠 Overview', 'App users, devices online and recent activity.'], ['mem', '🎟 Members', 'Make and manage access codes for members.'], ['trade', '🤖 Trading', 'cTrader auto-trade and forming trades. Real-money switches are here.'], ['set', '⚙ Settings', 'App look, quality pass mark, signal settings and markets on/off.'], ['alerts', '🔔 Alerts', 'Your owner alerts, phone alerts, voice and pop-up.'], ['sys', '🛠 System', 'Live data feeds, agent console and log out.']];
const owGcur = () => { const g = LS.get('owG', 'home'); return OWG.some(x => x[0] === g) ? g : 'home'; };
function owMoreShort(el) {
  el.dataset.done = '';
  el.innerHTML = `<button class="btn gold" id="bOwner" style="width:100%;font-size:16px;padding:14px">👑 Open Owner panel</button>
  <div class="mut" style="font-size:11.5px;margin:7px 0 16px;text-align:center;line-height:1.45">All your settings are in the Owner panel now: members, auto-trade, markets, signal settings, alerts and system.</div>
  ${SNAP ? '' : '<button class="btn" id="bTut" style="width:100%;margin-bottom:14px">🎬 Watch the intro video (7½ min)</button>'}${aimHtml()}
  <div class="note n" style="margin-top:18px">Sentinel FX Prime by Greg Ballerz (GB_FX). Trading is risky. Not financial advice.</div>`;
  const c = $('#console'); if (c) c.style.display = 'none';
}
function owSplit() {
  if (!OWBOX) return;
  const parts = {}; OWBOX.querySelectorAll(':scope > [data-owp]').forEach(p => (parts[p.dataset.owp] = p));
  if (!Object.keys(parts).length) return;
  if (OWP) Object.values(OWP).forEach(n => n.remove());
  OWP = parts; owPlace();
}
function owPlace() {
  const el = $('#ownerTab'); if (!el || !OWP) return;
  const T = { set: '#owSetG', mkt: '#owSetG', alerts: '#owAlG', sys: '#owSysG' };
  for (const k of ['set', 'mkt', 'alerts', 'sys']) { const p = OWP[k], g = el.querySelector(T[k]); if (p && g && p.parentNode !== g) g.appendChild(p); }
  try { pwaButtons(); } catch {}
}
function owSetRender() {
  const sg = $('#owSetG'); if (!sg || !D) return;
  if (!OWBOX) { OWBOX = document.createElement('div'); OWBOX.id = 'owBox'; }
  if (OWBOX.parentNode !== sg) sg.appendChild(OWBOX);
  try { renderMore(true, OWBOX); } catch (e) { console.error('owSet', e); }
}
function owCon(show) {
  const c = $('#console'); if (!c || tab !== 'owner') return;
  if (show) { c.style.display = ''; try { renderConsole(); } catch {} } else c.style.display = 'none';
}
function owShow(g) {
  const el = $('#ownerTab'); if (!el) return;
  el.querySelectorAll('[data-owg]').forEach(d => (d.style.display = d.dataset.owg === g ? '' : 'none'));
  el.querySelectorAll('[data-owgo]').forEach(b => { const on = b.dataset.owgo === g; b.style.borderColor = on ? '#f6cc4c' : '#3a2a06'; b.style.background = on ? 'linear-gradient(180deg,#3a2a06,#1a1204)' : '#0b0b0c'; b.style.color = on ? '#ffe08a' : '#cbb27a'; });
  const d = el.querySelector('#owGd'), x = OWG.find(z => z[0] === g); if (d && x) d.textContent = x[2];
  owCon(g === 'sys');
}
function owGroup() {
  const el = $('#ownerTab'); if (!el || tab !== 'owner') return;
  const nav = el.querySelector('#owNav'); if (!nav || !owKey || !OW) return;
  const sg = el.querySelector('#owSetG');
  ['#txLook', '#pqMark'].forEach(id => { const c = el.querySelector(id); if (c && sg && c.parentNode !== sg) sg.appendChild(c); });
  if (!nav.dataset.on) {
    nav.dataset.on = '1';
    nav.innerHTML = `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:4px 0 6px">${OWG.map(([k, l]) => `<button data-owgo="${k}" style="min-width:0;padding:11px 4px;border-radius:11px;border:1.5px solid #3a2a06;background:#0b0b0c;color:#cbb27a;font:800 12.5px system-ui,sans-serif;white-space:nowrap">${l}</button>`).join('')}</div><div class="mut" id="owGd" style="font-size:11.5px;margin:2px 0 4px;line-height:1.4"></div>`;
    nav.onclick = e => { const b = e.target.closest('[data-owgo]'); if (!b) return; const g = b.dataset.owgo; LS.set('owG', g); if (g === 'set' || g === 'alerts' || g === 'sys') owSetRender(); owShow(g); try { nav.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch {} };
  }
  if (OWBOX && sg && OWBOX.parentNode !== sg) sg.appendChild(OWBOX);
  if (!OWP) owSetRender(); else owPlace();
  owShow(owGcur());
}
renderOwner = (function (prev) { return function () { prev.apply(this, arguments); try { owGroup(); } catch (e) { console.error('owGroup', e); } }; })(renderOwner);
"""

# ── 5. version bump
a = rep(a, "MINE = '1.9.37'", "MINE = '1.9.38'", f=A)
wr(A, a)
S = 'server.js'; t = rd(S); t = rep(t, "PRIME_BUILD = '1.9.37';", "PRIME_BUILD = '1.9.38';", f=S); wr(S, t)
W = 'public/sw.js'; w = rd(W); w = rep(w, 'sentinel-fxprime-v1-9-37-talk', 'sentinel-fxprime-v1-9-38-owner', f=W); wr(W, w)
print('v1.9.38 patched')
