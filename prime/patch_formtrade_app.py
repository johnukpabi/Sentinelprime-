# v1.5.5 owner panel: 📒 Forming trades card (paper tracker, DEMO auto-trade switch, my trades)
B='/home/user/prime/app/src/'
def sub(f,old,new,count=1):
    s=open(B+f).read(); n=s.count(old)
    assert n==count,(f,n,old[:80]); s=s.replace(old,new); open(B+f,'w').write(s)
JS=r'''/* ───────── v1.5.5 FORMING TRADE LOG (owner only): paper tracker · DEMO auto-trade switch · my own forming trades */
async function flCall(extra) { const r = await post('api/owner/formlog', { key: owKey, did: DID, ...(extra || {}) }); if (r && r.fl && OW) OW.fl = r.fl; if (r && r.error) toast(r.error); return r; }
function flCard() {
  const F = OW && OW.fl; if (!F) return '';
  const c = OW.ct || {}, money = v => (v == null ? '—' : (v >= 0 ? '+$' : '−$') + Math.abs(v).toFixed(2)), col = v => (v == null ? '#9fb3c8' : v >= 0 ? '#27ed60' : '#ff6b6b');
  const t2 = t => new Date(t).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' });
  const tiles = (s, unit) => `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px">${[[s.n, 'trades'], [s.wins, 'wins', '#27ed60'], [s.losses, 'losses', '#ff6b6b'], [s.win == null ? '—' : s.win + '%', 'win rate'], [unit === '$' ? money(s.total) : (s.total >= 0 ? '+' : '') + s.total + 'R', 'total', col(s.total)], [unit === '$' ? '$' + s.dd.toFixed(0) : s.dd + 'R', 'worst drop', '#ffb3b3']].map(([v, l, cc]) => `<div style="flex:1;min-width:28%;background:#0f1113;border:1px solid #2b2f36;border-radius:10px;padding:6px 4px;text-align:center"><div style="font:800 15px var(--mono);color:${cc || '#fff'}">${v}</div><div class="mut" style="font-size:10.5px">${l}</div></div>`).join('')}</div>`;
  const row = (a, b, cc) => `<div style="display:flex;gap:6px;padding:5px 0;border-bottom:1px dashed #23303a;font:11.5px var(--mono);align-items:center"><span style="flex:1;min-width:0">${a}</span><span style="color:${cc || '#9fb3c8'};text-align:right;white-space:nowrap">${b}</span></div>`;
  const P = F.paper, dp = t => (t.dp != null ? t.dp : 5);
  const openRows = P.open.map(t => row(`<b>${esc(t.sym)}</b> ${t.side === 'BUY' ? '🟢' : '🔴'} ${t.side} @ ${t.entry.toFixed(dp(t))}<br><small class="mut">${esc(t.fam)} · Q ${t.q} · ${t.pct}% · SL ${t.sl.toFixed(dp(t))} · TP1 ${t.tp.toFixed(dp(t))} · ${t2(t.at)}</small>`, t.now ? 'now ' + (+t.now).toFixed(dp(t)) : 'open', '#f6cc4c')).join('');
  const doneRows = P.done.slice(0, 25).map(t => row(`<b>${esc(t.sym)}</b> ${t.side} · ${esc(t.why)}<br><small class="mut">${esc(t.fam)} · Q ${t.q} · ${t.pct}% · ${t2(t.at)}</small>`, `${money(t.pnl)}<br><small>${t.R >= 0 ? '+' : ''}${t.R}R</small>`, col(t.pnl))).join('');
  const dm = F.demo, demoOk = c.connected && c.env === 'demo', fOn = !!(c.cfg && c.cfg.formOn);
  const demoRows = dm.list.slice(0, 20).map(t => row(`<b>${esc(t.sym)}</b> ${t.side} · ${esc(t.status)}${t.lots ? ' · ' + t.lots + ' lot' : ''}<br><small class="mut">${esc(t.why || '')} ${t2(t.at)}</small>`, t.pnl != null ? money(t.pnl) : t.status === 'open' ? 'open' : '—', col(t.pnl))).join('');
  const M = F.mine, mineRows = M.list.slice(0, 40).map(t => row(`<b>${esc(t.sym)}</b> ${t.side}${t.q != null ? ' · Q ' + t.q : ''}${t.note ? ' · ' + esc(t.note) : ''}<br><small class="mut">${t2(t.at)}</small>`, `${money(t.usd)} <button class="btn" data-fldel="${esc(t.id)}" style="padding:2px 7px;font-size:11px;margin-left:4px">✕</button>`, col(t.usd))).join('');
  const inp = 'padding:9px;border-radius:9px;border:1.5px solid #2f5a3a;background:#0b0b0c;color:#fff;font:700 14px var(--mono);min-width:0';
  return `<div style="background:linear-gradient(135deg,#0d1408,#0b0b0c);border:1.5px solid #4f8a2a;border-radius:14px;padding:14px;margin-top:12px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="color:#9fe870;font-weight:800;font-size:12.5px;letter-spacing:1px">📒 FORMING TRADES</span><span class="mut" style="font-size:11px">Quality ≥ ${F.qMin} · progress ≥ ${F.pMin}%</span></div>
    <div class="note" style="margin-top:8px;font-size:11.5px;line-height:1.45;color:#ffcf7a">⚠️ 2-year test of this rule: won <b>91%</b> of trades but finished <b>−50R</b> (about −$2,255 at $45 a loss). One loss ≈ 14 wins; break-even needs ≈ 94% wins. This log collects REAL results so you can see if it holds.</div>
    <div style="margin-top:12px;font-weight:800;font-size:12.5px;color:#fff">🧪 Paper tracker <span class="mut" style="font-weight:400;font-size:11px">automatic · never trades · $ at $${F.usd} per loss · since ${t2(F.since)}</span></div>
    <div class="mut" style="font-size:11px;margin-top:3px;line-height:1.4">Records a market entry the first time a forming plan reaches the rule with its safety checks passing (session, spread ≤ 3%, news). Same SL / TP1 distances, spread + commission charged, 1 per market, max 8 open, a market rests for the day after a loss.</div>
    ${tiles(P.sum, '$')}
    ${openRows ? `<div style="margin-top:8px;font-size:12px;color:#f6cc4c;font-weight:700">Open now (${P.open.length})</div>${openRows}` : '<div class="mut" style="font-size:11.5px;margin-top:8px">No paper trade open right now.</div>'}
    ${doneRows ? `<details style="margin-top:8px"><summary style="cursor:pointer;font-size:12px;color:#9fe870">Closed paper trades (${P.done.length} shown)</summary>${doneRows}</details>` : ''}
    <div style="margin-top:14px;padding-top:10px;border-top:1px solid #23303a;display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="font-weight:800;font-size:12.5px;color:#fff">🤖 Forming auto-trade · <span style="color:#27ed60">DEMO only</span><br><small class="mut" style="font-weight:400">sends each paper entry to your connected cTrader DEMO account · uses your max loss $ and max open</small></span><button class="sw ${fOn ? 'on' : ''}" id="flDemo" ${demoOk || fOn ? '' : 'disabled style="opacity:.4"'}></button></div>
    <div class="mut" style="font-size:11px;margin-top:4px">${demoOk ? (fOn ? '✅ ON — forming entries go to your DEMO account.' : 'OFF.') : c.connected ? '🔒 A LIVE account is connected — forming trades are blocked. Switch cTrader to your DEMO account to use this.' : 'Connect cTrader (a DEMO account) above to use this.'} Never sent to a LIVE account.</div>
    ${dm.list.length ? `${tiles(dm.sum, '$')}<details style="margin-top:6px"><summary style="cursor:pointer;font-size:12px;color:#5fd4ff">Demo forming trades (${dm.list.length})</summary>${demoRows}</details>` : ''}
    <div style="margin-top:14px;padding-top:10px;border-top:1px solid #23303a;font-weight:800;font-size:12.5px;color:#fff">✍️ My forming trades <span class="mut" style="font-weight:400;font-size:11px">the ones you take yourself</span></div>
    ${tiles(M.sum, '$')}
    <div style="display:flex;gap:6px;margin-top:8px"><input id="flSym" placeholder="EURUSD" style="${inp};flex:1.3;text-transform:uppercase"><select id="flSide" style="${inp};flex:1"><option>BUY</option><option>SELL</option></select><input id="flQ" type="number" inputmode="numeric" placeholder="Q" style="${inp};width:54px"></div>
    <div style="display:flex;gap:6px;margin-top:6px"><input id="flUsd" type="number" inputmode="decimal" step="0.01" placeholder="Result $ (−42 for a loss)" style="${inp};flex:1"><button class="btn gold" id="flAdd">＋ Add</button></div>
    <div class="mut" style="font-size:11px;margin-top:4px">Type the real $ result after the trade closes (profit as 3.20, loss as −42). Add every trade — wins and losses — or the total will mislead you.</div>
    ${mineRows ? `<details style="margin-top:8px" open><summary style="cursor:pointer;font-size:12px;color:#9fe870">My trades (${M.list.length})</summary>${mineRows}</details>` : ''}
  </div>`;
}
function flBind() {
  const q = id => document.getElementById(id);
  if (q('flDemo')) q('flDemo').onclick = async () => { const v = !q('flDemo').classList.contains('on'); if (v && !confirm('Send forming paper entries to your cTrader DEMO account?\n\nThe 2-year test LOST money with this rule. Demo only — never a live account.')) return; try { await ctCall('settings', { formOn: v }); toast(v ? 'Forming auto-trade ON (demo)' : 'Forming auto-trade OFF'); } catch (e) { toast(e.message); } renderOwner(); };
  if (q('flAdd')) q('flAdd').onclick = async () => { try { const r = await flCall({ op: 'add', sym: q('flSym').value, side: q('flSide').value, usd: q('flUsd').value === '' ? NaN : +q('flUsd').value, q: q('flQ').value }); if (r && !r.error) { toast('Added ✓'); q('flSym').value = ''; q('flUsd').value = ''; q('flQ').value = ''; } } catch (e) { toast(e.message); } q('flAdd').blur(); renderOwner(); };
  document.querySelectorAll('[data-fldel]').forEach(b => (b.onclick = async () => { if (!confirm('Delete this trade from your log?')) return; try { await flCall({ op: 'del', id: b.dataset.fldel }); } catch (e) { toast(e.message); } renderOwner(); }));
}
function renderOwner() {'''
sub('public/app.js','function renderOwner() {',JS)
sub('public/app.js','  ${(CTX = CTX_OWNER || CTX, ctCard())}\n','  ${(CTX = CTX_OWNER || CTX, ctCard())}\n  ${flCard()}\n')
sub('public/app.js','  CTX = CTX_OWNER; ctBind(); memBind();','  CTX = CTX_OWNER; ctBind(); memBind(); flBind();')
sub('public/sw.js',"sentinel-fxprime-v1-5-4-lots","sentinel-fxprime-v1-5-5-flog")
print('ok')
# keep the typed draft across the 5-second owner refresh; don't re-render while a select is open
sub('public/app.js',"  if (el.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;\n  const back = `<button class=\"btn\" id=\"owBack\"","  if (el.contains(document.activeElement) && ['INPUT', 'SELECT'].includes(document.activeElement.tagName)) return;\n  const back = `<button class=\"btn\" id=\"owBack\"")
sub('public/app.js','async function flCall(extra) {','var FLD = { sym: \'\', side: \'BUY\', q: \'\', usd: \'\' };\nasync function flCall(extra) {')
sub('public/app.js','<input id="flSym" placeholder="EURUSD"','<input id="flSym" value="${esc(FLD.sym)}" placeholder="EURUSD"')
sub('public/app.js','<select id="flSide" style="${inp};flex:1"><option>BUY</option><option>SELL</option></select><input id="flQ" type="number"','<select id="flSide" style="${inp};flex:1"><option ${FLD.side === \'BUY\' ? \'selected\' : \'\'}>BUY</option><option ${FLD.side === \'SELL\' ? \'selected\' : \'\'}>SELL</option></select><input id="flQ" value="${esc(FLD.q)}" type="number"')
sub('public/app.js','<input id="flUsd" type="number"','<input id="flUsd" value="${esc(FLD.usd)}" type="number"')
sub('public/app.js',"  if (q('flAdd')) q('flAdd').onclick","  ['flSym', 'flSide', 'flQ', 'flUsd'].forEach(id => { const e = q(id); if (e) e.oninput = e.onchange = () => { FLD[id.slice(2).toLowerCase()] = e.value; }; });\n  if (q('flAdd')) q('flAdd').onclick")
sub('public/app.js',"if (r && !r.error) { toast('Added ✓'); q('flSym').value = ''; q('flUsd').value = ''; q('flQ').value = ''; }","if (r && !r.error) { toast('Added ✓'); FLD.sym = ''; FLD.usd = ''; FLD.q = ''; }")
print('ok2')
