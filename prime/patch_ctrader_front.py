P='/home/user/prime/app/src/public/app.js'; s=open(P).read()
def rep(old,new,cnt=1):
    global s
    assert s.count(old)==cnt,(old[:70],s.count(old)); s=s.replace(old,new)
# hello(): send/receive the encrypted cTrader backup (owner phone only)
rep("""    if (owKey) { b.okey = owKey; b.endpoint = await pushEndpoint(); }
    await post('api/hello', b);""","""    if (owKey) { b.okey = owKey; b.endpoint = await pushEndpoint(); const bk = LS.get('ctBk', ''); if (bk) b.ctBk = bk; }
    const hr = await post('api/hello', b); if (owKey && hr && typeof hr.ctBk === 'string' && hr.ctBk) LS.set('ctBk', hr.ctBk);""")
# keep the backup fresh from every owner panel refresh
rep("""  OW = r; owAt = Date.now(); owErr = '';""","""  OW = r; owAt = Date.now(); owErr = ''; ctKeep(r.ct);""")
# helpers + card renderer (inserted before renderOwner)
rep("""function renderOwner() {""","""/* ───────── v1.2 cTrader AUTO-TRADE (owner only): copies each newly published live Prime signal to the owner's cTrader account */
function ctKeep(ct) { if (!ct) return; if (ct.wiped) LS.set('ctBk', ''); else if (ct.bk) LS.set('ctBk', ct.bk); }
async function ctCall(p, extra) {
  const r = await post('api/owner/ctrader/' + p, { key: owKey, did: DID, ctBk: LS.get('ctBk', ''), ...(extra || {}) });
  if (r && r.ct) { if (OW) OW.ct = r.ct; ctKeep(r.ct); if (r.ct.error) toast(r.ct.error); }
  return r && r.ct;
}
function ctCard() {
  const c = OW && OW.ct; if (!c) return '';
  const box = (inner, bc) => `<div style="background:linear-gradient(135deg,#06141c,#0b0b0c);border:1.5px solid ${bc || '#1f6f8b'};border-radius:14px;padding:14px;margin-top:12px">${inner}</div>`;
  const head = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="color:#5fd4ff;font-weight:800;font-size:12.5px;letter-spacing:1px">🤖 cTRADER AUTO-TRADE</span>${c.connected ? `<span style="font:700 11px var(--mono);padding:3px 8px;border-radius:99px;background:${c.env === 'live' ? '#5a1010' : '#0f3d22'};color:#fff">${c.env === 'live' ? 'LIVE' : 'DEMO'} · ${c.cfg.on ? 'ON' : 'OFF'}</span>` : `<span class="mut" style="font-size:11px">${c.loggedIn ? 'connecting…' : 'not connected'}</span>`}</div>`;
  const warn = `<div class="note" style="margin-top:10px;font-size:11.5px;line-height:1.45;color:#ffcf7a">⚠️ In the 2-year test Prime won 94% of trades but finished <b>−4.7R before commission</b>. Use a <b>demo</b> account first. Every published Prime signal is copied: SL = Prime's stop (locked), TP = Prime TP1.</div>`;
  const inp = (id, ph, type) => `<input id="${id}" type="${type || 'text'}" placeholder="${ph}" autocomplete="off" style="width:100%;box-sizing:border-box;margin-top:8px;padding:11px;border-radius:10px;border:1.5px solid #1f6f8b;background:#0b0b0c;color:#e8f7ff;font:14px var(--mono)">`;
  if (!c.configured) return box(`${head}<div class="mut" style="font-size:12px;margin-top:8px;line-height:1.5"><b>Step 1.</b> Open <a href="https://openapi.ctrader.com/" target="_blank" rel="noopener" style="color:#5fd4ff">openapi.ctrader.com</a> → log in with your cTrader ID → <b>Applications</b> → create an app. Add this <b>Redirect URI</b>:<br><code style="user-select:all;color:#f6cc4c;word-break:break-all">${esc(c.redirect)}</code><br>Then tap <b>Credentials → View</b> and paste them here:</div>${inp('ctId', 'Client ID')}${inp('ctSec', 'Secret', 'password')}<button class="btn gold" id="ctSave" style="width:100%;margin-top:10px">💾 Save app credentials</button>${warn}`);
  if (!c.connected) return box(`${head}<div class="mut" style="font-size:12px;margin-top:8px;line-height:1.5"><b>Step 2.</b> Tap <b>Connect cTrader</b>, log in, tick your <b>demo</b> account and tap <b>Allow access</b>. App ID …${esc(c.clientIdTail)}.${c.lastErr ? `<br><span style="color:#ff8a8a">Last error: ${esc(c.lastErr)}</span>` : ''}</div><div class="acts2" style="margin-top:10px"><button class="btn gold" id="ctConnect">🔗 Connect cTrader</button>${c.loggedIn ? '<button class="btn" id="ctRetry">🔄 Retry</button>' : ''}</div><div class="mut" style="font-size:11px;margin-top:8px">Redirect URI in your Open API app must be exactly: <code style="user-select:all;word-break:break-all">${esc(c.redirect)}</code></div><button class="btn" id="ctWipe" style="width:100%;margin-top:10px">🗑 Remove cTrader login</button>${warn}`);
  const acc = (c.accounts || []).map(a => `<option value="${a.id}" ${a.id === c.accountId ? 'selected' : ''}>${a.live ? '🔴 LIVE' : '🟢 DEMO'} · ${esc(a.login || a.id)}${a.broker ? ' · ' + esc(a.broker) : ''}</option>`).join('');
  const g = c.cfg.grades || [], chip = k => `<button class="chip ${g.includes(k) ? 'on' : ''}" data-ctg="${k}" style="cursor:pointer">${k}</button>`;
  const num = (id, v, step, lbl) => `<div class="tg-row"><span>${lbl}</span><input id="${id}" type="number" step="${step}" value="${v}" style="width:84px;padding:7px;border-radius:8px;border:1.5px solid #1f6f8b;background:#0b0b0c;color:#e8f7ff;font:14px var(--mono);text-align:right"></div>`;
  const stc = { open: '#27ed60', closed: '#8ea4b8', error: '#ff8a8a', skipped: '#c9a54a', sending: '#5fd4ff' };
  const trades = (c.trades || []).slice(0, 12).map(t => `<div style="display:flex;gap:8px;padding:6px 0;border-bottom:1px dashed #12313d;font-size:12px"><span style="color:${stc[t.status] || '#ccc'};font-weight:700;min-width:58px">${esc(t.status)}</span><span style="flex:1">${esc(t.side)} ${esc(t.sym)} ${t.lots ? '· ' + t.lots + ' lots' : ''}${t.fill ? ' @ ' + t.fill : ''}${t.why ? `<br><small class="mut">${esc(t.why)}</small>` : ''}</span><span class="mut" style="white-space:nowrap">${dt(t.at)}</span></div>`).join('') || '<div class="mut" style="font-size:12px;padding:6px 0">No copied trades yet.</div>';
  const logs = (c.log || []).slice(0, 8).map(l => `<div style="font-size:11.5px;padding:4px 0;border-bottom:1px dashed #12313d;color:${l.lvl === 'err' ? '#ff8a8a' : '#b9d6e2'}">${esc(l.msg)} <span class="mut">· ${dt(l.at)}</span></div>`).join('');
  return box(`${head}
    <div style="margin-top:8px;line-height:1.1"><span style="font:800 28px var(--mono);color:#fff">${c.balance != null ? c.balance.toLocaleString(undefined, { maximumFractionDigits: 2 }) : '—'}</span> <span style="font:700 13px var(--mono);color:#5fd4ff">${esc(c.currency || '')}</span></div>
    <select id="ctAcc" style="width:100%;margin-top:10px;padding:10px;border-radius:10px;border:1.5px solid #1f6f8b;background:#0b0b0c;color:#e8f7ff;font-size:13.5px">${acc}</select>
    <div class="tg-row" style="margin-top:10px"><span style="font-weight:800">⚡ AUTO-TRADE Prime signals</span><button class="sw ${c.cfg.on ? 'on' : ''}" id="ctOn"></button></div>
    ${num('ctRisk', c.cfg.riskPct, 0.05, 'Risk % per trade')}${num('ctMax', c.cfg.maxOpen, 1, 'Max open trades')}${num('ctDay', c.cfg.dayLossPct, 0.1, 'Daily loss stop %')}${num('ctComm', c.cfg.commLot, 0.5, 'Commission $ per lot (round trip)')}
    <div class="tg-row"><span>Grades to copy</span><span class="chips" style="margin:0">${chip('A+')}${chip('B+')}</span></div>
    <div class="tg-row"><span>Allow a <b style="color:#ff8a8a">LIVE</b> account</span><button class="sw ${c.cfg.allowLive ? 'on' : ''}" id="ctLive"></button></div>
    ${warn}
    <div class="hdr" style="margin-top:14px"><span class="lbl">Copied trades</span></div>${trades}
    <div class="hdr" style="margin-top:14px"><span class="lbl">cTrader log</span></div>${logs}
    <div class="acts2" style="margin-top:10px"><button class="btn" id="ctRetry">🔄 Reconnect</button><button class="btn" id="ctWipe">🗑 Disconnect</button></div>`, c.cfg.on ? '#27ed60' : '#1f6f8b');
}
function ctBind() {
  const q = id => document.getElementById(id), act = async (p, x, msg) => { try { await ctCall(p, x); if (msg) toast(msg); } catch (e) { toast(e.message); } renderOwner(); };
  if (q('ctSave')) q('ctSave').onclick = () => act('creds', { clientId: q('ctId').value, clientSecret: q('ctSec').value }, 'Saved ✓');
  if (q('ctConnect')) q('ctConnect').onclick = async () => { try { const c = await ctCall('connect'); if (c && c.authUrl) location.href = c.authUrl; } catch (e) { toast(e.message); } };
  if (q('ctRetry')) q('ctRetry').onclick = () => act('reconnect', {}, 'Reconnecting…');
  if (q('ctWipe')) q('ctWipe').onclick = () => { if (confirm('Remove the cTrader login from Sentinel FX Prime? Auto-trade will stop.')) act('disconnect', {}, 'Disconnected'); };
  if (q('ctOn')) q('ctOn').onclick = () => { const on = !q('ctOn').classList.contains('on'); if (on && !confirm('Turn ON auto-trade? Every new published Prime signal will be sent to your cTrader account automatically.')) return; act('settings', { on }, on ? '⚡ Auto-trade ON' : 'Auto-trade OFF'); };
  if (q('ctLive')) q('ctLive').onclick = () => { const v = !q('ctLive').classList.contains('on'); if (v && !confirm('Allow trading on a LIVE account? Test on demo first.')) return; act('settings', { allowLive: v }); };
  if (q('ctAcc')) q('ctAcc').onchange = () => act('settings', { accountId: +q('ctAcc').value }, 'Switching account…');
  [['ctRisk', 'riskPct'], ['ctMax', 'maxOpen'], ['ctDay', 'dayLossPct'], ['ctComm', 'commLot']].forEach(([id, k]) => { if (q(id)) q(id).onchange = () => act('settings', { [k]: +q(id).value }, 'Saved'); });
  document.querySelectorAll('[data-ctg]').forEach(b => (b.onclick = () => { const g = new Set((OW.ct.cfg.grades || [])); g.has(b.dataset.ctg) ? g.delete(b.dataset.ctg) : g.add(b.dataset.ctg); act('settings', { grades: [...g] }); }));
}
function renderOwner() {""")
rep("""  ${usersCard}
""","""  ${usersCard}
  ${ctCard()}
""")
rep("""  el.querySelectorAll('[data-ok]').forEach(""","""  ctBind();
  el.querySelectorAll('[data-ok]').forEach(""")
open(P,'w').write(s); print('app.js patched')
