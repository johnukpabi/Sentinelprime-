# Prime v1.5 — app.js / index.html / sw.js: member mode UI + owner "Member access" card + member cTrader tab.
def sub(p, old, new, cnt=1):
    t = open(p).read(); assert t.count(old) == cnt, (old[:80], t.count(old)); open(p, 'w').write(t.replace(old, new)); print('ok', old[:50].replace('\n', ' '))
A = '/home/user/prime/app/src/public/app.js'
H = '/home/user/prime/app/src/public/index.html'
# sections
sub(H, '  <section data-tabs="owner" class="card" id="ownerTab"></section>',
 '  <section data-tabs="owner" class="card" id="ownerTab"></section>\n  <section data-tabs="myct" class="card" id="myCtTab"></section>\n  <section data-tabs="locked" class="card" id="lockedTab"></section>')
# tab guard for members
sub(A, "function setTab(t) {\n  if (t === 'alchemist') t = 'analysis';",
 "function setTab(t) {\n  if (t === 'alchemist') t = 'analysis';\n  if (ME && !ME.owner) { if (t === 'owner') t = 'more'; const fk = TAB_FEAT[t]; if (fk && !(ME.feats || []).includes(fk)) { lockedTab(t, fk); t = 'locked'; } if (t === 'myct' && !(ME.feats || []).includes('ctrader')) { lockedTab(t, 'ctrader'); t = 'locked'; } }")
# member core (placed before the owner block)
sub(A, "let owKey = LS.get('owKey', ''), OW = null,",
r"""/* ───────── v1.5 MEMBERS: the owner gives each person an access code (1 phone). ≈70% of the app is locked until the owner unlocks it for that phone. */
let ME = null, MECT = null, OWM = null, owmAt = 0, owmOpen = new Set(), owmMade = null;
const TAB_FEAT = { signal: 'signal', stats: 'stats', forming: 'forming', reversal: 'reversal', analysis: 'analysis', screener: 'screener', news: 'news', myct: 'ctrader' };
const FEAT_ICON = { signal: '📡', stats: '📊', news: '🛡', forming: '🧩', reversal: '🔄', analysis: '📈', screener: '🔎', alerts: '🔔', ctrader: '🤖' };
async function loadMe() { if (SNAP) return; try { ME = await api('api/me'); } catch { ME = null; } applyMe(); }
function applyMe() {
  const mem = !!(ME && !ME.owner); document.body.classList.toggle('member', mem);
  document.querySelectorAll('#nav button').forEach(b => { const fk = TAB_FEAT[b.dataset.t === 'alchemist' ? 'analysis' : b.dataset.t]; const lk = mem && fk && !(ME.feats || []).includes(fk); b.classList.toggle('lk', lk); });
  if (mem) { const fk = TAB_FEAT[tab]; if ((fk && !(ME.feats || []).includes(fk)) || tab === 'owner') setTab(tab); else if (tab === 'more') renderMore(true); else if (tab === 'locked') { const t = LS.get('lkFrom', ''); if (t && TAB_FEAT[t] && (ME.feats || []).includes(TAB_FEAT[t])) setTab(t); } }
}
function lockedTab(from, fk) {
  LS.set('lkFrom', from); const el = $('#lockedTab'); if (!el) return; const f = (ME.all || []).find(x => x.k === fk) || { label: fk };
  el.innerHTML = `<div style="text-align:center;padding:34px 14px"><div style="font-size:46px">🔒</div><h2 style="color:#f6cc4c;font-size:18px;margin:10px 0 6px">${esc(f.label)} is locked</h2>
  <div class="mut" style="font-size:13px;line-height:1.5">Only the owner can unlock this section for your phone.<br>Ask the owner and give them your code <b style="color:#fff;user-select:all">${esc(ME.code || '')}</b>.</div>
  <button class="btn gold" id="lkBack" style="margin-top:16px">← Back to signals</button></div>`;
  const b = $('#lkBack'); if (b) b.onclick = () => setTab((ME.feats || []).includes('signal') ? 'signal' : 'more');
}
function renderMemberMore(el) {
  const fs = ME.feats || [], all = ME.all || [], open = all.filter(f => fs.includes(f.k)).length;
  const rows = all.map(f => `<div class="tg-row"><span>${FEAT_ICON[f.k] || '•'} ${esc(f.label)}</span><span style="font:700 12px var(--mono);color:${fs.includes(f.k) ? '#27ed60' : '#8a6210'}">${fs.includes(f.k) ? '🔓 OPEN' : '🔒 LOCKED'}</span></div>`).join('');
  el.innerHTML = `<div style="background:linear-gradient(135deg,#1c1505,#0c0a06);border:1.5px solid #8a6210;border-radius:14px;padding:14px">
    <div style="color:#f6cc4c;font-weight:800;font-size:12.5px;letter-spacing:1px">👤 MY ACCESS</div>
    <div style="font:800 20px var(--mono);color:#fff;margin-top:6px">${esc(ME.name || 'Member')}</div>
    <div class="mut" style="font-size:12px;margin-top:4px;line-height:1.5">Code <b style="color:#fff;user-select:all">${esc(ME.code || '')}</b> · locked to this phone${ME.phone ? ' (' + esc(ME.phone) + ')' : ''}<br>${ME.exp ? 'Expires ' + new Date(ME.exp).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' }) : 'No expiry'} · ${open} of ${all.length} sections open</div></div>
  <div class="hdr" style="margin-top:16px"><span class="lbl">Sections</span></div>${rows}
  <div class="mut" style="font-size:11.5px;margin-top:6px">Locked sections can only be opened by the owner.</div>
  ${fs.includes('ctrader') ? '<button class="btn gold" id="bMyCt" style="width:100%;margin-top:14px">🤖 My cTrader auto-trade</button>' : ''}
  <div class="hdr" style="margin-top:18px"><span class="lbl">App</span></div>
  <div class="acts2"><button class="btn gold" id="bInstall">📲 Install app</button>${fs.includes('alerts') ? '<button class="btn" id="bAlerts">🔔 Turn on alerts</button>' : '<button class="btn" disabled>🔒 Alerts locked</button>'}</div>
  <div class="acts2" style="margin-top:10px"><button class="btn" id="bSnd">${sndOn() ? '🔊 In-app sound: ON' : '🔇 In-app sound: OFF'}</button><button class="btn" id="bMemOut">🚪 Log out</button></div>
  <div class="note n" style="margin-top:16px;font-size:11.5px;line-height:1.45">Sentinel FX Prime by Greg Ballerz (GB_FX). Signals are analysis, not financial advice. Trading carries a high risk of loss — never trade money you cannot afford to lose.</div>`;
  pwaButtons();
  const s = $('#bSnd'); if (s) s.onclick = () => { LS.set('snd', !sndOn()); renderMore(true); };
  const c = $('#bMyCt'); if (c) c.onclick = () => setTab('myct');
  $('#bMemOut').onclick = () => { if (!confirm('Log out? You will need your access code to log back in (same phone only).')) return; LS.set('memCode', ''); document.cookie = 'sfx_mem=; Max-Age=0; path=/'; fetch('/api/me/logout', { method: 'POST' }).catch(() => {}).finally(() => location.reload()); };
}
/* member cTrader: same card as the owner's, but on the member's own account */
async function meCtCall(p, extra) { const r = await post('api/me/ctrader/' + p, extra || {}); if (r && r.ct) { MECT = r.ct; if (r.ct.error) toast(r.ct.error); } return r && r.ct; }
async function loadMyCt() { if (tab !== 'myct' || !ME || ME.owner) return; try { await meCtCall('status'); } catch (e) { toast(e.message); } renderMyCt(); }
function renderMyCt() {
  const el = $('#myCtTab'); if (!el || tab !== 'myct') return; if (el.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
  CTX = CTX_ME;
  el.innerHTML = `<button class="btn" id="mcBack" style="margin-bottom:10px">← Back</button><div class="hdr"><span class="lbl">🤖 My cTrader</span></div>
  <div class="mut" style="font-size:11.5px;line-height:1.45;margin-top:4px">Link <b>your own</b> cTrader account. Prime signals are copied to it automatically when you switch auto-trade ON. Nobody else can see your account. Trading is risky — test on a demo account first. Prop firms may not allow copying signals that other traders also copy: check your firm's rules.</div>
  ${MECT ? ctCard() : '<div class="empty" style="padding:18px">Loading…</div>'}`;
  $('#mcBack').onclick = () => setTab('more'); if (MECT) ctBind();
}
setInterval(() => { if (!document.hidden && tab === 'myct') loadMyCt(); }, 6000);
if (!SNAP) { setTimeout(loadMe, 300); setInterval(fg2(loadMe), 120e3); }

let owKey = LS.get('owKey', ''), OW = null,""")
# generic ct card context
sub(A, "function ctCard() {\n  const c = OW && OW.ct; if (!c) return '';",
 "const CTX_OWNER = { c: () => OW && OW.ct, call: (p, x) => ctCall(p, x), render: () => renderOwner(), member: false };\nconst CTX_ME = { c: () => MECT, call: (p, x) => meCtCall(p, x), render: () => renderMyCt(), member: true };\nlet CTX = CTX_OWNER;\nfunction ctCard() {\n  const c = CTX.c(); if (!c) return '';")
sub(A, "  if (!c.configured) return box(", "  if (!c.configured && CTX.member) return box(`${head}<div class=\"mut\" style=\"font-size:12px;margin-top:8px\">cTrader linking is not ready yet — ask the owner.</div>`);\n  if (!c.configured) return box(")
t = open(A).read(); i = t.index('function ctBind() {'); j = t.index('function renderOwner() {')
blk = t[i:j]; n0 = blk.count('OW.ct'); blk2 = blk.replace('OW.ct', 'CTX.c()').replace('ctCall(', 'CTX.call(').replace('renderOwner()', 'CTX.render()')
open(A, 'w').write(t[:i] + blk2 + t[j:]); print('ctBind generalised', n0)
sub(A, "  ${usersCard}\n  ${ctCard()}", "  ${usersCard}\n  ${memCard()}\n  ${(CTX = CTX_OWNER, ctCard())}")
sub(A, "  $('#owBack').onclick = () => setTab('more');\n  ctBind();", "  $('#owBack').onclick = () => setTab('more');\n  CTX = CTX_OWNER; ctBind(); memBind();")
# owner loads member list
sub(A, "  try { await ownerCall('login'); } catch (e) { owErr = e.message;", "  try { await ownerCall('login'); if (Date.now() - owmAt > 12e3) await memCall('list'); } catch (e) { owErr = e.message;")
# owner Member access card
sub(A, "function renderOwner() {",
r"""/* ───────── v1.5 owner: MEMBER ACCESS card */
async function memCall(op, extra) { const r = await post('api/owner/members', { key: owKey, did: DID, op, ...(extra || {}) }); OWM = r; owmAt = Date.now(); if (r.error) toast(r.error); return r; }
const memShare = m => `Sentinel FX Prime access\n\n1. Open ${location.origin}\n   (Android app: ${location.origin}/download)\n2. Enter your access code: ${m.code}\n\nThis code works on ONE phone only — the first phone that logs in keeps it.${m.exp ? '\nValid until ' + new Date(m.exp).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' }) + '.' : ''}`;
function memCard() {
  const R = OWM; if (!R || !R.members) return `<div style="background:#0d0a03;border:1.5px solid #8a6210;border-radius:14px;padding:14px;margin-top:12px"><span style="color:#f6cc4c;font-weight:800;font-size:12.5px;letter-spacing:1px">🎟 MEMBER ACCESS</span><div class="mut" style="font-size:12px;margin-top:6px">Loading…</div></div>`;
  const F = R.feats || [], def = R.defFeats || [], L = R.members, d8 = t => t ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'Africa/Lagos' }) : '—';
  const st = m => m.off ? ['⏸ Paused', '#c9a54a'] : m.expired ? ['⌛ Expired', '#ff8a8a'] : m.did ? ['🟢 Active', '#27ed60'] : ['⚪ Not used yet', '#8ea4b8'];
  const pct = fs => Math.round(100 * (F.length - fs.length) / (F.length || 1));
  const rows = L.map(m => { const [sl, sc] = st(m), on = owmOpen.has(m.id); return `<details data-mid="${m.id}" ${on ? 'open' : ''} style="border:1px solid #3a2a08;border-radius:10px;padding:9px 10px;margin-top:8px;background:#0b0802">
    <summary style="cursor:pointer;list-style:none;display:flex;gap:8px;align-items:center"><span style="flex:1;min-width:0"><b style="color:#fff">${esc(m.name)}</b><br><code style="font-size:12px;color:#f6cc4c">${esc(m.code)}</code></span><span style="text-align:right;font-size:11px"><span style="color:${sc};font-weight:700">${sl}</span><br><span class="mut">${pct(m.feats)}% locked</span></span></summary>
    <div style="font-size:12px;margin-top:8px;line-height:1.55">📱 ${m.did ? `<b>${esc(m.phone || 'Phone')}</b> · logged in ${d8(m.boundAt)} · last seen ${m.last ? dt(m.last) : '—'}` : '<span class="mut">No phone yet — the first phone that logs in with this code keeps it.</span>'}<br>
      ⏳ ${m.exp ? (m.expired ? 'Expired ' : 'Expires ') + d8(m.exp) : 'Never expires'}${m.ct && m.ct.linked ? `<br>🤖 cTrader ${m.ct.connected ? 'linked' : 'linked (offline)'} · auto-trade ${m.ct.on ? '<b style="color:#27ed60">ON</b>' : 'OFF'}${m.ct.open ? ' · ' + m.ct.open + ' open' : ''}` : ''}${m.alerts ? `<br>🔔 alerts on ${m.alerts} device` : ''}</div>
    <div style="font-size:11.5px;font-weight:800;color:#f6cc4c;margin-top:8px">Sections for this phone</div>
    <div class="chips" style="margin-top:4px">${F.map(f => `<button class="chip ${m.feats.includes(f.k) ? 'on' : ''}" data-mf="${m.id}|${f.k}" style="cursor:pointer">${m.feats.includes(f.k) ? '🔓' : '🔒'} ${esc(f.label)}</button>`).join('')}</div>
    <div class="acts2" style="margin-top:6px"><button class="btn" data-ma="all|${m.id}">🔓 Unlock all</button><button class="btn" data-ma="lock70|${m.id}">🔒 Lock 70%</button></div>
    <div class="acts2" style="margin-top:6px"><button class="btn" data-ma="d30|${m.id}">⏳ +30 days</button><button class="btn" data-ma="never|${m.id}">♾ No expiry</button></div>
    <div class="acts2" style="margin-top:6px"><button class="btn gold" data-ma="share|${m.id}">📤 Send code</button><button class="btn" data-ma="copy|${m.id}">📋 Copy</button></div>
    <div class="acts2" style="margin-top:6px"><button class="btn" data-ma="reset|${m.id}">📱 Move to new phone</button><button class="btn" data-ma="${m.off ? 'resume' : 'pause'}|${m.id}">${m.off ? '▶ Resume' : '⏸ Pause'}</button></div>
    <div class="acts2" style="margin-top:6px"><button class="btn" data-ma="rename|${m.id}">✏️ Rename</button><button class="btn" data-ma="del|${m.id}" style="color:#ff8a8a;border-color:#5a1010">🗑 Delete</button></div></details>`; }).join('');
  const act = L.filter(m => m.did && !m.off && !m.expired).length;
  return `<div style="background:linear-gradient(135deg,#1c1505,#0c0a06);border:1.5px solid #8a6210;border-radius:14px;padding:14px;margin-top:12px">
    <div style="display:flex;justify-content:space-between;align-items:center"><span style="color:#f6cc4c;font-weight:800;font-size:12.5px;letter-spacing:1px">🎟 MEMBER ACCESS</span><span class="mut" style="font-size:11px">${L.length} code${L.length === 1 ? '' : 's'} · ${act} phone${act === 1 ? '' : 's'} active</span></div>
    <div class="mut" style="font-size:11.5px;margin-top:5px;line-height:1.45">Make a code for each person. The first phone that logs in with it keeps it — it will not work on any other phone. New codes open only ${def.length} of ${F.length} sections (${pct(def)}% locked); you unlock more per phone below. Your owner account and your cTrader stay private.</div>
    ${owmMade ? `<div style="margin-top:10px;padding:10px;border:1.5px dashed #27ed60;border-radius:10px;text-align:center"><div class="mut" style="font-size:11px">New code for ${esc(owmMade.name)}</div><div style="font:800 22px var(--mono);color:#27ed60;letter-spacing:.06em;user-select:all;margin:4px 0">${esc(owmMade.code)}</div><div class="acts2"><button class="btn gold" data-ma="share|${owmMade.id}">📤 Send code</button><button class="btn" data-ma="copy|${owmMade.id}">📋 Copy</button></div></div>` : ''}
    <input id="mName" maxlength="40" placeholder="Person's name (e.g. Tunde)" autocomplete="off" style="width:100%;box-sizing:border-box;margin-top:10px;padding:11px;border-radius:10px;border:1.5px solid #8a6210;background:#0b0b0c;color:#fff;font-size:14px">
    <div style="font-size:11.5px;font-weight:800;color:#f6cc4c;margin-top:8px">Code works for</div>
    <div class="chips" id="mDays" style="margin-top:4px">${[[7, '7 days'], [30, '30 days'], [90, '90 days'], [0, 'Never expires']].map(([d, l]) => `<button class="chip ${(+LS.get('mDays', 30)) === d ? 'on' : ''}" data-md="${d}" style="cursor:pointer">${l}</button>`).join('')}</div>
    <button class="btn gold" id="mMake" style="width:100%;margin-top:10px">➕ Make access code</button>
    <details style="margin-top:10px"><summary style="cursor:pointer;font-size:12px;color:#f6cc4c">⚙ Sections open on NEW codes (${def.length}/${F.length})</summary><div class="chips" style="margin-top:6px">${F.map(f => `<button class="chip ${def.includes(f.k) ? 'on' : ''}" data-mdef="${f.k}" style="cursor:pointer">${def.includes(f.k) ? '🔓' : '🔒'} ${esc(f.label)}</button>`).join('')}</div></details>
    ${rows || '<div class="mut" style="font-size:12px;margin-top:10px">No codes yet.</div>'}
  </div>`;
}
function memBind() {
  const el = $('#ownerTab'); if (!el || !OWM || !OWM.members) return;
  const byId = id => OWM.members.find(m => m.id === id) || (owmMade && owmMade.id === id ? owmMade : null);
  const run = async (op, x, msg) => { try { await memCall(op, x); if (msg) toast(msg); } catch (e) { toast(e.message); } renderOwner(); };
  el.querySelectorAll('details[data-mid]').forEach(d => d.addEventListener('toggle', () => { d.open ? owmOpen.add(d.dataset.mid) : owmOpen.delete(d.dataset.mid); }));
  el.querySelectorAll('[data-md]').forEach(b => (b.onclick = () => { LS.set('mDays', +b.dataset.md); renderOwner(); }));
  const mk = $('#mMake'); if (mk) mk.onclick = async () => { const name = $('#mName').value.trim(); if (!name) { toast('Type the person\'s name first'); $('#mName').focus(); return; } $('#mName').blur(); try { const r = await memCall('create', { name, days: +LS.get('mDays', 30) }); if (r.made) { owmMade = r.made; owmOpen.add(r.made.id); toast('Code made ✓ ' + r.made.code); } } catch (e) { toast(e.message); } renderOwner(); };
  el.querySelectorAll('[data-mdef]').forEach(b => (b.onclick = () => { const k = b.dataset.mdef, s = new Set(OWM.defFeats || []); s.has(k) ? s.delete(k) : s.add(k); run('defaults', { feats: [...s] }); }));
  el.querySelectorAll('[data-mf]').forEach(b => (b.onclick = () => { const [id, k] = b.dataset.mf.split('|'), m = byId(id); if (!m) return; const s = new Set(m.feats); s.has(k) ? s.delete(k) : s.add(k); run('feats', { id, feats: [...s] }, (s.has(k) ? '🔓 Unlocked ' : '🔒 Locked ') + ((OWM.feats || []).find(f => f.k === k) || {}).label + ' for ' + m.name); }));
  el.querySelectorAll('[data-ma]').forEach(b => (b.onclick = async () => {
    const [a, id] = b.dataset.ma.split('|'), m = byId(id); if (!m) return;
    if (a === 'all') return run('feats', { id, feats: (OWM.feats || []).map(f => f.k) }, '🔓 Everything unlocked for ' + m.name);
    if (a === 'lock70') return run('feats', { id, feats: (OWM.feats || []).filter(f => f.open).map(f => f.k) }, '🔒 Back to the basic 30% for ' + m.name);
    if (a === 'd30') return run('extend', { id, days: 30 }, '⏳ +30 days for ' + m.name);
    if (a === 'never') return run('extend', { id, days: 0 }, '♾ No expiry for ' + m.name);
    if (a === 'pause' || a === 'resume') return run('pause', { id, off: a === 'pause' }, a === 'pause' ? '⏸ Paused — ' + m.name + ' is locked out' : '▶ Resumed');
    if (a === 'reset') { if (confirm(`Move ${m.name}'s code to a new phone?\n\nThe old phone is logged out. The next phone that logs in with ${m.code} keeps it.`)) run('reset', { id }, '📱 Code freed — waiting for the new phone'); return; }
    if (a === 'rename') { const n = prompt('New name', m.name); if (n && n.trim()) run('name', { id, name: n.trim() }); return; }
    if (a === 'del') { if (confirm(`Delete ${m.name}'s code ${m.code}?\n\nTheir phone is logged out immediately${m.ct && m.ct.linked ? ' and their cTrader link is removed (open trades keep their SL/TP at the broker)' : ''}.`)) { if (owmMade && owmMade.id === id) owmMade = null; run('delete', { id }, '🗑 Deleted'); } return; }
    if (a === 'copy') { try { await navigator.clipboard.writeText(m.code); toast('Copied ' + m.code); } catch { prompt('Copy this code', m.code); } return; }
    if (a === 'share') { const text = memShare(m); try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Message copied — paste it in WhatsApp'); } } catch (e) { if (!/abort/i.test(String(e && e.name))) { try { await navigator.clipboard.writeText(text); toast('Message copied'); } catch { prompt('Copy this message', text); } } } }
  }));
}
function renderOwner() {""")
# More page: members get their own page
sub(A, "  const el = $('#more'); if (!D || tab !== 'more') return;", "  const el = $('#more'); if (!D || tab !== 'more') return;\n  if (ME && !ME.owner) { if (!force && el.dataset.mem && el.contains(document.activeElement)) return; el.dataset.mem = '1'; el.dataset.done = ''; return renderMemberMore(el); }\n  el.dataset.mem = '';")
# nav lock badge CSS
sub(H, "</head>", "<style>#nav button.lk{opacity:.45;position:relative}#nav button.lk::after{content:'🔒';position:absolute;top:2px;right:8px;font-size:10px}</style>\n</head>")
# refresh hooks
sub(A, "if (tab === 'owner') jobs.push(loadOwner());", "if (tab === 'owner') jobs.push(loadOwner()); if (tab === 'myct') jobs.push(loadMyCt());")
sub(A, "  if (tab === 'owner') { if (Date.now() - owAt > 4500) loadOwner(); else renderOwner(); }", "  if (tab === 'owner') { if (Date.now() - owAt > 4500) loadOwner(); else renderOwner(); }\n  if (tab === 'myct') { if (!MECT) loadMyCt(); else renderMyCt(); }")
SW = '/home/user/prime/app/src/public/sw.js'
sub(SW, "const CACHE = 'sentinel-fxprime-v1-4-9-tp040';", "const CACHE = 'sentinel-fxprime-v1-5-0-members';")
