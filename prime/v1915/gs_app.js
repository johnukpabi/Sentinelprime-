// GB_FX GAP SNIPER — front end · inside Sentinel FX Prime (v1.9.12). Prime's login + the owner's access switch decide who can open it.
'use strict';
const $ = s => document.querySelector(s), esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('gs.' + k)); localStorage.setItem('gs.' + k, JSON.stringify(v)); } catch { return null; } };
const LANES = [['INTRADAY', 'Intraday · 1H'], ['SWING', 'Swing · 4H'], ['POSITION', 'Position · Daily']];
const HZ = { INTRADAY: ['6h', '24h'], SWING: ['24h', '5d'], POSITION: ['1w', '4w'] };
let tab = 'markets', lane = LS('lane') || 'INTRADAY', filt = 'all', OV = null, FEED = [], STATS = null, cur = null, timer = null, feedF = 'all';
const wat = t => new Date(t + 3600e3).toISOString().slice(11, 16), watD = t => { const d = new Date(t + 3600e3); return d.toISOString().slice(5, 10).replace('-', '/') + ' ' + d.toISOString().slice(11, 16); };
const ago = t => { const m = Math.round((Date.now() - t) / 60e3); return m < 1 ? 'now' : m < 60 ? m + 'm ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : Math.round(m / 1440) + 'd ago'; };
const fx = (v, dp) => v == null ? '—' : (+v).toFixed(dp);
function toast(t) { const e = $('#toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => e.style.display = 'none', 2600); }
let LOCKED = false;
async function api(p) { const r = await fetch(p.replace(/^\//, ''), { credentials: 'same-origin', cache: 'no-store' }); if (r.status === 401 || r.status === 403) { showLock(r.status); throw new Error('locked'); } if (!r.ok) throw new Error(r.status); return r.json(); }
function showLock(code) {   // member without the owner's Gap Sniper switch (the server refuses the data too)
  LOCKED = true; $('#nav').style.display = 'none';
  $('#main').innerHTML = `<div class="lkp"><div style="font-size:40px">🔒</div><b>GAP SNIPER</b>${code === 401 ? 'Please log in to Prime again.' : 'This is an advanced indicator. Only the owner can unlock it for you.<br><br>Ask Greg Ballerz to switch on <span style="color:var(--gold2)">🎯 Gap Sniper</span> for your access code.'}</div>`;
}
document.querySelectorAll('#nav button').forEach(b => b.onclick = () => { tab = b.dataset.t; document.querySelectorAll('#nav button').forEach(x => x.classList.toggle('on', x === b)); render(); window.scrollTo(0, 0); if (tab === 'alerts') loadFeed(); if (tab === 'results') loadStats(); });
setInterval(() => { $('#clock').textContent = wat(Date.now()) + ' WAT'; }, 1000);

async function load() {
  clearTimeout(load.t);
  try { OV = await api('/api/overview'); $('#dot').classList.toggle('on', !!OV.ready); render(); if (cur && OV.ready) openMarket(cur.s, true); if (!OV.ready) load.t = setTimeout(load, 3000); } catch (e) { if (e.message !== 'locked') { $('#dot').classList.remove('on'); load.t = setTimeout(load, 6000); } }
}
async function loadFeed() { try { FEED = (await api('/api/feed')).feed; if (tab === 'alerts') render(); } catch { } }
async function loadStats() { try { STATS = await api('/api/stats'); if (tab === 'results') render(); } catch { } }
const laneSeg = () => `<div class="seg">${LANES.map(([k, n]) => `<button data-lane="${k}" class="${k === lane ? 'on' : ''}">${n}</button>`).join('')}</div>`;
function bindLane(root) { root.querySelectorAll('[data-lane]').forEach(b => b.onclick = () => { lane = b.dataset.lane; LS('lane', lane); render(); if (cur) openMarket(cur.s, true); }); }

function render() {
  const m = $('#main');
  if ((!OV || !OV.ready) && (tab === 'markets' || tab === 'future')) { const st = OV && OV.st || {}, n = st.loaded || 0, T = st.total || 30, pc = Math.round(100 * n / T);   // v1.9.14 warm-up screen (was "Nothing here right now")
    m.innerHTML = `<div class="card" style="text-align:center;padding:26px 16px;margin-top:20px"><div style="font-size:30px">⏳</div><h3 style="margin:8px 0 4px">Gap Sniper is waking up</h3>
      <div class="sm mut">Loading ${T} markets × 4 timeframes from OANDA · <b style="color:var(--gold2)">${n}/${T}</b></div><div class="pbar" style="height:8px;margin:12px auto 8px;max-width:260px"><i style="width:${Math.max(4, pc)}%"></i></div>
      <div class="sm mut">Takes about 30 seconds. It sleeps after 3 idle hours to save server memory, so you may see this when you open it again later.</div></div>`; return; }
  if (tab === 'markets') m.innerHTML = markets();
  else if (tab === 'future') m.innerHTML = future();
  else if (tab === 'alerts') m.innerHTML = alerts();
  else m.innerHTML = results();
  bindLane(m);
  m.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filt = b.dataset.f; render(); });
  m.querySelectorAll('[data-ff]').forEach(b => b.onclick = () => { feedF = b.dataset.ff; render(); });
  m.querySelectorAll('[data-s]').forEach(b => b.onclick = () => openMarket(b.dataset.s));
  m.querySelectorAll('[data-al]').forEach(b => b.onclick = async () => { try { const r = await fetch('api/cfg', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ always: b.dataset.al === '1' }) }); const j = await r.json(); if (j.ok) { OV.st.always = j.always; toast(j.always ? 'Gap Sniper now runs 24/7' : 'Gap Sniper now sleeps after 3 idle hours'); render(); } else toast(j.error || 'Could not save'); } catch { toast('No connection'); } });
}
function markets() {
  const L = OV.list.map(x => ({ ...x, v: x.lanes[lane] })).filter(x => x.v);
  const cnt = { form: L.filter(x => x.v.forming).length, setup: L.filter(x => x.v.setup).length, touch: L.filter(x => x.v.touched).length };
  let list = L; if (filt === 'form') list = L.filter(x => x.v.forming); if (filt === 'setup') list = L.filter(x => x.v.setup); if (filt === 'touch') list = L.filter(x => x.v.touched); if (filt === 'metal') list = L.filter(x => /XA/.test(x.s));
  list.sort((a, b) => (!!b.v.setup - !!a.v.setup) || (!!b.v.forming - !!a.v.forming) || (b.v.touched - a.v.touched) || a.s.localeCompare(b.s));
  const hz = HZ[lane][1];
  return laneSeg() + `<div class="chips">${[['all', 'All 30'], ['setup', '🎯 Setups ' + cnt.setup], ['form', '⚡ Forming ' + cnt.form], ['touch', '◎ At a gap ' + cnt.touch], ['metal', 'Gold & Silver']].map(([k, n]) => `<button class="chip ${filt === k ? 'on' : ''}" data-f="${k}">${n}</button>`).join('')}</div><div class="legend">Only <b>🎯 SELL</b> / <b>🎯 BUY</b> is a trade (with entry, SL, TP). <b class="dn">SELL zone ▼</b> / <b class="up">BUY zone ▲</b> = not yet, wait for price to come back and confirm. Tap a card for the plan.</div>` +
    (list.length ? `<div class="grid">${list.map(x => card(x, hz)).join('')}</div>` : `<div class="empty">Nothing here right now.</div>`);
}
function card(x, hz) {
  const v = x.v, b = [];
  if (v.setup) b.push(`<span class="bd ${v.setup.d > 0 ? 'buy' : 'sell'}">🎯 ${v.setup.d > 0 ? 'BUY' : 'SELL'} · ${v.setup.grade}</span>`);
  if (v.forming) b.push(`<span class="bd form">⚡ ${v.forming.d > 0 ? '<b class="up">BUY</b> zone ▲' : '<b class="dn">SELL</b> zone ▼'}${v.forming.survive != null ? ' · ' + v.forming.survive + '% stays' : ''}</span>`);
  if (v.gaps) b.push(`<span class="bd g">${[v.bull ? v.bull + ' buy' : '', v.bear ? v.bear + ' sell' : ''].filter(Boolean).join(' · ')} zone${v.gaps > 1 ? 's' : ''}${v.best ? ' · ' + v.best : ''}</span>`);
  const r = [v.up ? `<span class="up">▲ ${fx(v.up.p, x.dp)} ${v.up.p2}%</span>` : '', v.dn ? `<span class="dn">▼ ${fx(v.dn.p, x.dp)} ${v.dn.p2}%</span>` : ''].filter(Boolean).join(' · ');
  return `<button class="mk ${v.setup || v.forming ? 'hot' : ''}" data-s="${x.s}"><div class="row" style="margin:0"><span><span class="s">${x.s}</span> <span class="n">${x.name.includes('/') ? '' : x.name}</span></span><span class="${v.trend > 0 ? 'up' : v.trend < 0 ? 'dn' : 'mut'}">${v.trend > 0 ? '▲' : v.trend < 0 ? '▼' : '•'}</span></div>
   <div class="px tab">${fx(x.px, x.dp)} <span class="sm ${x.chg >= 0 ? 'up' : 'dn'}">${x.chg >= 0 ? '+' : ''}${x.chg}%</span></div><div>${b.join('')}</div>${r ? `<div class="reach">${r} <span class="mut">(${hz})</span></div>` : ''}</button>`;
}
function future() {
  const hz = HZ[lane];
  const rows = OV.list.map(x => ({ ...x, v: x.lanes[lane] })).filter(x => x.v && x.v.band).map(x => `<tr data-s="${x.s}" style="cursor:pointer"><td><b>${x.s}</b><div class="mut sm tab">${fx(x.px, x.dp)}</div></td>
    <td class="tab sm"><span class="up">${fx(x.v.band.hi90, x.dp)}</span><br><span class="dn">${fx(x.v.band.lo90, x.dp)}</span></td>
    <td class="sm">${x.v.up ? `<span class="up tab">${fx(x.v.up.p, x.dp)}</span> <b>${x.v.up.p2}%</b>` : '—'}<br>${x.v.dn ? `<span class="dn tab">${fx(x.v.dn.p, x.dp)}</span> <b>${x.v.dn.p2}%</b>` : '—'}</td></tr>`).join('');
  return laneSeg() + `<div class="card"><h3>🔮 Future Map</h3><div class="sm">Where price can reach in the next <b>${hz[1]}</b>. The chances come from 6–10 years of real OANDA candles (how often price touched a level at that distance).</div>
   <div class="note">Honest: these show <b>how far</b> price is likely to travel, not which way. Our tests showed direction after a gap is a coin flip, so use the map to set targets and stops, not to pick buy or sell.</div></div>
   <div class="card" style="padding:4px 10px"><table><tr><th>Market</th><th>90% box (${hz[1]})</th><th>Nearest level · chance to touch (${hz[1]})</th></tr>${rows}</table></div>`;
}
const ICON = { result: '🏁', setup: '🎯', peek: '⚡', gap: '▣', touch: '◎', invalid: '✖' };
function alerts() {
  const L = FEED.filter(e => feedF === 'all' || e.type === feedF);
  return `<div class="chips">${[['all', 'All'], ['setup', '🎯 Setups'], ['peek', '⚡ Forming'], ['gap', '▣ New gaps'], ['touch', '◎ Touches'], ['invalid', '✖ Failed / flips'], ['result', '🏁 Results']].map(([k, n]) => `<button class="chip ${feedF === k ? 'on' : ''}" data-ff="${k}">${n}</button>`).join('')}</div>
   <div class="card" style="padding:2px 12px">${L.length ? L.map(e => `<div class="fe" data-s="${e.sym}" style="cursor:pointer"><div class="ic">${ICON[e.type] || '•'}</div><div style="flex:1"><b class="${e.d > 0 ? 'up' : e.d < 0 ? 'dn' : ''}">${e.sym}</b> <span class="mut sm">${(e.lane || '').toLowerCase()}</span><div class="sm">${esc(e.text)}</div><div class="tm">${watD(e.at)} WAT · ${ago(e.at)}</div></div></div>`).join('') : '<div class="empty">No alerts yet. They appear here live as gaps form, get touched, fail or confirm.</div>'}</div>`;
}
function results() {
  if (!STATS) return '<div class="empty">Loading…</div>';
  const s = STATS.setups, p = STATS.peeks, wr = s.n ? Math.round(100 * s.wins / s.n) : 0;
  const lane = Object.entries(s.byLane || {}).map(([k, x]) => `<tr><td>${k}</td><td>${x.n}</td><td>${Math.round(100 * x.w / x.n)}%</td><td class="${x.r >= 0 ? 'up' : 'dn'}">${x.r >= 0 ? '+' : ''}${x.r}R</td></tr>`).join('');
  const rec = STATS.recent.slice(0, 30).map(t => `<tr><td><b class="${t.d > 0 ? 'up' : 'dn'}">${t.sym}</b><div class="mut sm">${t.lane.toLowerCase()} · ${t.grade}</div></td><td class="sm tab">${watD(t.t)}</td><td class="sm">${t.st === 'open' ? '<span class="mut">open</span>' : t.st}</td><td class="tab ${t.r > 0 ? 'up' : t.r < 0 ? 'dn' : ''}">${t.r != null ? (t.r > 0 ? '+' : '') + t.r + 'R' : ''}</td></tr>`).join('');
  return `<div class="card"><h3>Live results</h3><div class="sm mut">Every setup is tracked from ${watD(STATS.since)} WAT. TP = 1R, stop beyond the gap, spread and commission included. Nothing is edited or hidden.</div>
   <div class="kpis" style="margin-top:10px"><div class="kpi"><small>Setups closed</small><div class="big">${s.n}</div></div><div class="kpi"><small>Win rate</small><div class="big">${s.n ? wr + '%' : '—'}</div></div><div class="kpi"><small>Total</small><div class="big ${s.r >= 0 ? 'up' : 'dn'}">${s.n ? (s.r >= 0 ? '+' : '') + s.r + 'R' : '—'}</div></div></div>
   ${lane ? `<table style="margin-top:8px"><tr><th>Lane</th><th>Trades</th><th>Win</th><th>Result</th></tr>${lane}</table>` : ''}<div class="sm mut" style="margin-top:6px">${s.open} open now</div></div>
   <div class="card"><h3>⚡ Early peek check</h3><div class="sm">Gaps spotted while the candle was still forming: <b>${p.n}</b> checked · still there at the close: <b>${p.n ? Math.round(100 * p.held / p.n) + '%' : '—'}</b></div>${p.predicted != null ? `<div class="sm">App predicted on average: <b>${p.predicted}%</b> would survive</div>` : ''}<div class="note">This checks the survival chances live: the real % kept should match the predicted %. The move after an early alert is a coin flip (~49%) in the back-test.</div></div>
   <div class="card"><h3>What 3 rounds of testing found</h3><div class="sm">About 140,000 gaps on 28 FX pairs plus Gold and Silver, over 2–10 years of OANDA data:</div>
   <table class="sm" style="margin-top:6px"><tr><th>Lane</th><th>Win at 1R</th><th>Per trade after costs</th></tr><tr><td>Intraday 1H</td><td>47%</td><td class="dn">−0.38R</td></tr><tr><td>Swing 4H</td><td>49.5%</td><td class="dn">−0.17R</td></tr><tr><td>Position Daily</td><td>49.7%</td><td class="dn">−0.08R</td></tr></table>
   <div class="note">Trend filters, SMC, sessions, ICT sweeps, grades, machine learning and small targets (85% win rate) did not beat costs. The setups here are <b>watch-only</b>. Use the 4 agents and the Future Map as analysis, not as a promise.</div></div>
   ${rec ? `<div class="card" style="padding:4px 10px"><table><tr><th>Setup</th><th>Time</th><th>Status</th><th>R</th></tr>${rec}</table></div>` : ''}
   ${OV && OV.owner ? `<div class="card"><h3>👑 Running mode</h3><div class="sm mut">Gap Sniper loads 30 markets on 4 timeframes. To save memory on the free server it starts when someone opens it and sleeps after ${OV.st.idleH} idle hours (alerts stop while it sleeps).</div>
    <div class="sw2"><button data-al="0" class="${OV.st.always ? '' : 'on'}">Sleep when idle</button><button data-al="1" class="${OV.st.always ? 'on' : ''}">Run 24/7 (alerts all day)</button></div></div>` : ''}
   <div class="card"><span class="mut sm">GB_FX Gap Sniper v1.0.1 inside Sentinel FX Prime · watch-only, never trades · trading carries risk. Not financial advice.</span></div>`;
}
// ───────── market detail
async function openMarket(s, quiet) {
  const sh = $('#sheet');
  if (!quiet) { sh.innerHTML = `<div class="sh-top"><button class="back">‹</button><b>${s}</b></div><div class="empty">Loading…</div>`; sh.classList.add('on'); sh.querySelector('.back').onclick = closeMarket; history.pushState({ m: s }, ''); }
  try { const d = await api(`/api/market?s=${s}&lane=${lane}`); cur = d; if (sh.classList.contains('on')) drawSheet(d); } catch (e) { if (!quiet) sh.innerHTML += `<div class="empty">Not ready yet — try again in a minute.</div>`; }
}
function closeMarket() { $('#sheet').classList.remove('on'); cur = null; }
window.addEventListener('popstate', () => { if ($('#sheet').classList.contains('on')) closeMarket(); });
function drawSheet(d) {
  const sh = $('#sheet'), y = sh.scrollTop, dp = d.dp, hz = d.future.hz, F = d.future;
  const act = d.gaps.filter(z => z.st !== 'invalid').sort((a, b) => (b.st === 'setup') - (a.st === 'setup') || b.tc - a.tc), inv = d.gaps.filter(z => z.st === 'invalid');
  const agentsHtml = z => `<div class="ag">${z.agents.map(a => `<div class="agc ${a.st}"><b>${a.st === 'pass' ? '✅' : a.st === 'warn' ? '⚠️' : a.st === 'fail' ? '⛔' : '⏳'} ${esc(a.name)}</b><span>${esc(a.why)}</span></div>`).join('')}</div>`;
  const gapHtml = z => `<div class="gp"><div style="display:flex;justify-content:space-between;align-items:center"><div><b class="${z.d > 0 ? 'up' : 'dn'}">${z.d > 0 ? '▲ Bullish' : '▼ Bearish'} ${z.kind}</b> <span class="st ${z.st}">${z.st}</span></div><div>Grade <span class="grade">${z.grade}</span></div></div>
    <div class="sm tab" style="margin-top:4px">Zone <b>${fx(z.bot, dp)} – ${fx(z.top, dp)}</b> · ${z.sizeA} ATR · formed ${watD(z.tc)} WAT</div>
    ${z.st === 'fresh' || z.st === 'touched' ? `<div class="sm" style="margin-top:4px">➜ <b class="${z.d > 0 ? 'up' : 'dn'}">${z.d > 0 ? 'BUY' : 'SELL'} zone</b>: ${z.st === 'fresh' ? `wait for price to come back ${z.d > 0 ? 'down' : 'up'} into it, then a confirmation candle` : `price is in the zone now, waiting for a ${z.d > 0 ? 'blue' : 'red'} candle to close back ${z.d > 0 ? 'above' : 'below'} ${fx((z.top + z.bot) / 2, dp)}`}. No trade until 🎯 shows.</div>` : ''}
    ${z.setup ? `<div class="card" style="margin:8px 0 0;background:#0b0a06;border-color:#5a4a17"><b class="${z.d > 0 ? 'up' : 'dn'}">${z.d > 0 ? 'BUY' : 'SELL'} setup</b> <span class="mut sm">${watD(z.setup.t)} WAT · ${z.result ? (z.result === 'win' ? '✅ hit TP' : z.result === 'loss' ? '❌ hit SL' : 'closed on time stop') : 'watch-only · open'}</span><div class="tab" style="margin-top:4px">Entry <b>${z.setup.entry}</b> · SL <b class="dn">${z.setup.sl}</b> · TP <b class="up">${z.setup.tp}</b> (1R)</div><div class="sm mut">Stop ${z.setup.riskA} ATR · spread ${z.setup.costPct}% of stop${z.setup.room != null ? ' · room ' + z.setup.room + 'R' : ''} · time stop ${watD(z.setup.until)}</div></div>` : ''}
    ${agentsHtml(z)}</div>`;
  const lvRows = F.levels.map(l => `<tr><td class="tab ${l.side === 'up' ? 'up' : 'dn'}">${l.side === 'up' ? '▲' : '▼'} ${fx(l.p, dp)}</td><td class="sm">${esc(l.label)}<div class="mut">${l.distA} ATR away</div></td><td><div class="sm"><b>${l.p1}%</b></div><div class="pbar"><i style="width:${l.p1}%"></i></div></td><td><div class="sm"><b>${l.p2}%</b></div><div class="pbar"><i style="width:${l.p2}%"></i></div></td></tr>`).join('');
  const f = d.forming;
  sh.innerHTML = `<div class="sh-top"><button class="back">‹</button><div><b style="font-size:16px">${d.s}</b> <span class="mut sm">${d.name !== d.s ? d.name : ''}</span><div class="sm tab">${fx(F.px, dp)} · spread ${fx(d.spread, dp)}</div></div><div style="margin-left:auto;text-align:right" class="sm">${d.btf} trend <b class="${d.trendB > 0 ? 'up' : d.trendB < 0 ? 'dn' : 'mut'}">${d.trendB > 0 ? 'UP' : d.trendB < 0 ? 'DOWN' : 'FLAT'}</b><br>${d.tf} trend <b class="${d.trendG > 0 ? 'up' : d.trendG < 0 ? 'dn' : 'mut'}">${d.trendG > 0 ? 'UP' : d.trendG < 0 ? 'DOWN' : 'FLAT'}</b></div></div>
  <div style="padding:12px;max-width:900px;margin:0 auto">${laneSeg()}
   ${f ? `<div class="card" style="border-color:#5a4a17"><h3>⚡ Early peek · gap forming now</h3><div><b class="${f.d > 0 ? 'up' : 'dn'}">${f.d > 0 ? 'Bullish' : 'Bearish'} ${d.tf} gap</b> ${fx(f.bot, dp)} – ${fx(f.top, dp)} (${f.sizeA} ATR)</div><div class="sm mut">Candle ${f.pct}% done · closes ${wat(f.closeAt)} WAT${f.seen ? ' · spotted ' + wat(f.seen) + ' WAT' : ''}. You are seeing it before the close.</div>
     ${f.survive != null ? `<div style="margin-top:8px"><div class="sm">Chance it is still there at the close: <b class="big" style="font-size:18px">${f.survive}%</b></div><div class="pbar" style="height:8px;margin-top:4px"><i style="width:${f.survive}%"></i></div></div>` : ''}
     <div class="todo"><b>What to do: ${f.d > 0 ? '<span class="up">BUY zone ▲</span>' : '<span class="dn">SELL zone ▼</span>'} · no trade yet</b><ol><li>Wait for this ${d.tf} candle to close (${wat(f.closeAt)} WAT) with the gap still there.</li><li>Wait for price to come back ${f.d > 0 ? 'DOWN' : 'UP'} into <b class="tab">${fx(f.bot, dp)} – ${fx(f.top, dp)}</b>.</li><li>Wait for a ${f.d > 0 ? '<span class="up">blue</span>' : '<span class="dn">red</span>'} ${({ INTRADAY: '15m', SWING: '1H', POSITION: '4H' })[d.lane] || 'entry'} candle to close back ${f.d > 0 ? 'above' : 'below'} the middle <b class="tab">${fx((f.top + f.bot) / 2, dp)}</b>.</li></ol>Then Gap Sniper shows <b>🎯 ${f.d > 0 ? 'BUY' : 'SELL'}</b> with entry, SL and TP, and alerts you (grade A/B). If a candle closes ${f.d > 0 ? 'below' : 'above'} the zone first, the zone is dead: no trade.</div>
     <div class="note"><b>${f.survive != null ? f.survive + '%' : 'The %'} is NOT the chance to win.</b> It is only the chance the gap is still there when the candle closes. Testing showed price after a gap goes up or down about 50/50, so always use the stop loss and small risk.</div></div>` : ''}
   <div class="zbar"><button data-z="out" aria-label="Zoom out">－</button><button data-z="in" aria-label="Zoom in">＋</button><button data-z="now" id="cvNow" style="display:none">⏩ Now</button><button data-z="reset">⟲ Reset</button><button data-z="big" class="${VW.tall ? 'on' : ''}">${VW.tall ? '⤡ Smaller' : '⤢ Bigger'}</button></div>
   <canvas id="cv" height="300"></canvas>
   <div class="sm mut" style="display:flex;justify-content:space-between;margin:4px 2px 0"><span>👆 Pinch to zoom · drag to scroll back · double-tap to reset</span><span id="cvInfo"></span></div>
   <div class="sm mut" style="margin:6px 2px 12px">${d.tf} candles · blue/red boxes = live gaps · dashed = inverse gap (iFVG) · grey = failed · gold lines = Future Map levels</div>
   <div class="card"><h3>🔮 Future Map</h3>
    <div class="kpis"><div class="kpi"><small>90% box · ${hz[1]}</small><div class="tab sm"><span class="up">${fx(F.band.hi90, dp)}</span><br><span class="dn">${fx(F.band.lo90, dp)}</span></div></div><div class="kpi"><small>50/50 reach · ${hz[1]}</small><div class="tab sm"><span class="up">${fx(F.band.hi50, dp)}</span><br><span class="dn">${fx(F.band.lo50, dp)}</span></div></div><div class="kpi"><small>Next ${F.nextBar.tf} candle size</small><div class="tab sm">usually ${fx(F.nextBar.mid, dp)}<br><span class="mut">${fx(F.nextBar.lo, dp)} – ${fx(F.nextBar.hi, dp)}</span></div></div></div>
    <table style="margin-top:10px"><tr><th>Level</th><th>What</th><th>${hz[0]}</th><th>${hz[1]}</th></tr>${lvRows || '<tr><td colspan="4" class="mut">No levels nearby</td></tr>'}</table>
    <div class="note">Chance price TOUCHES each level, from 6–10 years of OANDA data. Gap edges are not magnets: they get touched as often as any price at that distance. This is distance, not direction.</div></div>
   <div class="card"><h3>Gaps · 4-agent panel (${act.length})</h3>${act.length ? act.map(gapHtml).join('') : '<div class="mut sm">No live gaps on this lane right now.</div>'}
    ${inv.length ? `<div class="sm mut" style="margin-top:6px">Recently failed: ${inv.map(z => `${z.d > 0 ? '▲' : '▼'} ${z.kind} ${fx(z.bot, dp)}–${fx(z.top, dp)}`).join(' · ')}</div>` : ''}
    <div class="note">The agents describe each gap. Testing showed grades A/B/C did not change results after costs, so setups are watch-only.</div></div>
   ${d.feed.length ? `<div class="card" style="padding:2px 12px">${d.feed.map(e => `<div class="fe"><div class="ic">${ICON[e.type] || '•'}</div><div><div class="sm">${esc(e.text)}</div><div class="tm">${watD(e.at)} WAT</div></div></div>`).join('')}</div>` : ''}
  </div>`;
  sh.querySelector('.back').onclick = () => history.back(); bindLane(sh); sh.scrollTop = y; chart(d); chartBind();
}
// v1.9.15 zoomable chart (owner: "I can't zoom it"): pinch = zoom · drag = scroll back in time · ＋ − buttons · ⤢ bigger · double-tap = reset
const VW = { n: 60, off: 0, tall: false, key: '' };
function chart(d) {
  const cv = $('#cv'); if (!cv || !d || !d.bars || d.bars.length < 3) return;
  const key = d.s + '|' + d.lane; if (VW.key !== key) { VW.key = key; VW.n = Math.min(60, d.bars.length); VW.off = 0; }
  const all = d.bars, N = all.length; VW.n = Math.round(Math.max(12, Math.min(N, VW.n))); VW.off = Math.round(Math.max(0, Math.min(N - VW.n, VW.off)));
  const end = N - VW.off, bars = all.slice(Math.max(0, end - VW.n), end), live = VW.off === 0;
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = VW.tall ? Math.round(Math.max(380, Math.min(innerHeight * 0.7, 640))) : 300;
  cv.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'); c.scale(dpr, dpr);
  const dp = d.dp, padR = 64, cw = (W - padR - 6) / bars.length;
  let dur = Infinity; for (let i = Math.max(1, N - 12); i < N; i++) dur = Math.min(dur, all[i][0] - all[i - 1][0]);
  let hi = -Infinity, lo = Infinity; for (const b of bars) { hi = Math.max(hi, b[2]); lo = Math.min(lo, b[3]); }
  const lvl = live ? d.future.levels.filter(l => l.distA < 2.5) : []; for (const l of lvl) { hi = Math.max(hi, l.p); lo = Math.min(lo, l.p); }
  const pad = (hi - lo) * 0.06 || hi * 0.001; hi += pad; lo -= pad; const Y = p => 8 + (hi - p) / (hi - lo) * (H - 16), X = i => 3 + i * cw + cw / 2;
  const t0 = bars[0][0], tEnd = bars[bars.length - 1][0] + dur, idxOf = t => { for (let i = 0; i < bars.length; i++) if (bars[i][0] >= t) return i; return bars.length; };
  c.strokeStyle = '#141418'; c.lineWidth = 1; for (let k = 0; k <= 4; k++) { const yy = 8 + k * (H - 16) / 4; c.beginPath(); c.moveTo(0, yy); c.lineTo(W - padR, yy); c.stroke(); c.fillStyle = '#55555e'; c.font = '10px sans-serif'; c.fillText((hi - k * (hi - lo) / 4).toFixed(dp), W - padR + 4, yy + 3); }
  for (const z of d.gaps) {
    if (z.tc > tEnd + dur || (z.invAt && z.invAt < t0)) continue;   // gap is outside the part of the chart you are looking at
    const tcI = z.tc < t0 ? 0 : idxOf(z.tc) - 1, x0 = z.tc < t0 ? 0 : Math.max(0, X(Math.max(0, tcI - 2)) - cw / 2), x1 = z.invAt && z.invAt <= tEnd ? X(Math.min(bars.length - 1, idxOf(z.invAt))) : W - padR, y0 = Y(z.top), y1 = Y(z.bot);
    const col = z.st === 'invalid' ? '120,120,130' : z.d > 0 ? '59,158,255' : '255,77,79'; c.fillStyle = `rgba(${col},${z.st === 'invalid' ? .10 : z.st === 'touched' || z.st === 'setup' ? .28 : .17})`; c.fillRect(x0, y0, x1 - x0, Math.max(1, y1 - y0));
    c.strokeStyle = `rgba(${col},.8)`; c.setLineDash(z.kind === 'iFVG' ? [4, 3] : []); c.strokeRect(x0, y0, x1 - x0, Math.max(1, y1 - y0)); c.setLineDash([]);
    if (z.st !== 'invalid') { c.fillStyle = `rgb(${col})`; c.font = 'bold 9px sans-serif'; c.fillText(`${z.kind} ${z.grade}`, x0 + 3, y0 - 2 < 10 ? y1 + 10 : y0 - 2); }
  }
  if (d.forming && live) { const f = d.forming, x0 = X(bars.length - 3) - cw / 2; c.fillStyle = 'rgba(212,175,55,.18)'; c.fillRect(x0, Y(f.top), W - padR - x0, Y(f.bot) - Y(f.top)); c.strokeStyle = '#d4af37'; c.setLineDash([2, 2]); c.strokeRect(x0, Y(f.top), W - padR - x0, Y(f.bot) - Y(f.top)); c.setLineDash([]); c.fillStyle = '#f3d77a'; c.font = 'bold 10px sans-serif'; c.fillText('⚡ forming', x0 + 3, Y(f.top) - 3 < 10 ? Y(f.bot) + 11 : Y(f.top) - 3); }
  bars.forEach((b, i) => { const up = b[4] >= b[1], col = b[5] ? (up ? '#9fcfff' : '#ffaaab') : (up ? '#3b9eff' : '#ff4d4f'); c.strokeStyle = col; c.fillStyle = col; c.globalAlpha = b[5] ? .55 : 1; c.beginPath(); c.moveTo(X(i), Y(b[2])); c.lineTo(X(i), Y(b[3])); c.stroke();
    const yo = Y(Math.max(b[1], b[4])), yc = Y(Math.min(b[1], b[4])); c.fillRect(X(i) - Math.max(1, cw * .35), yo, Math.max(2, cw * .7), Math.max(1, yc - yo)); c.globalAlpha = 1; });
  const used = [Y(d.future.px)];
  for (const l of lvl.slice().sort((a, b) => a.distA - b.distA)) { const yy = Y(l.p); c.strokeStyle = 'rgba(212,175,55,.55)'; c.setLineDash([1, 3]); c.beginPath(); c.moveTo(W * 0.55, yy); c.lineTo(W - padR, yy); c.stroke(); c.setLineDash([]);
    if (used.some(u => Math.abs(u - yy) < 12)) continue; used.push(yy); c.fillStyle = '#d4af37'; c.font = 'bold 10px sans-serif'; c.fillText(l.p2 + '%', W * 0.55 - 30, yy + 3); }
  const px = d.future.px; if (px <= hi && px >= lo) { const py = Y(px); c.strokeStyle = '#fff'; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(0, py); c.lineTo(W - padR, py); c.stroke(); c.setLineDash([]); c.fillStyle = '#d4af37'; c.fillRect(W - padR, py - 8, padR, 16); c.fillStyle = '#000'; c.font = 'bold 10px sans-serif'; c.fillText(px.toFixed(dp), W - padR + 4, py + 3.5); }
  // date of the first and last candle on screen
  const dl = t => { const x = new Date(t + 3600e3).toISOString(); return d.tf === 'D' ? x.slice(5, 10).replace('-', '/') : x.slice(5, 10).replace('-', '/') + ' ' + x.slice(11, 16); };
  c.fillStyle = '#6b6b75'; c.font = '9.5px sans-serif'; c.fillText(dl(bars[0][0]), 4, H - 3); const r = dl(bars[bars.length - 1][0]); c.fillText(r, W - padR - c.measureText(r).width - 4, H - 3);
  const info = $('#cvInfo'); if (info) info.textContent = `${bars.length} of ${N} candles${live ? '' : ' · scrolled back'}`;
  const nb = $('#cvNow'); if (nb) nb.style.display = live ? 'none' : '';
}
function chartBind() {
  const cv = $('#cv'); if (!cv || cv._b) return; cv._b = 1; cv.style.touchAction = 'pan-y';
  let raf = 0; const redraw = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; if (cur) chart(cur); }); };
  const cwNow = () => (cv.clientWidth - 70) / Math.max(1, VW.n);
  let x0 = null, off0 = 0, d0 = 0, n0 = 0, lastTap = 0;
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  cv.addEventListener('touchstart', e => { if (e.touches.length === 2) { d0 = dist(e.touches); n0 = VW.n; x0 = null; } else if (e.touches.length === 1) { x0 = e.touches[0].clientX; off0 = VW.off;
    const now = Date.now(); if (now - lastTap < 300) { VW.n = 60; VW.off = 0; redraw(); } lastTap = now; } }, { passive: true });
  cv.addEventListener('touchmove', e => { if (e.touches.length === 2 && d0) { e.preventDefault(); VW.n = n0 * d0 / Math.max(10, dist(e.touches)); redraw(); }
    else if (e.touches.length === 1 && x0 != null) { const dx = e.touches[0].clientX - x0; if (Math.abs(dx) > 4) { VW.off = off0 + dx / cwNow(); redraw(); } } }, { passive: false });
  cv.addEventListener('touchend', e => { if (e.touches.length < 2) d0 = 0; if (!e.touches.length) x0 = null; }, { passive: true });
  cv.addEventListener('wheel', e => { e.preventDefault(); VW.n *= e.deltaY > 0 ? 1.15 : 0.87; redraw(); }, { passive: false });
  let mx = null; cv.addEventListener('mousedown', e => { mx = e.clientX; off0 = VW.off; }); addEventListener('mouseup', () => mx = null);
  addEventListener('mousemove', e => { if (mx != null) { VW.off = off0 + (e.clientX - mx) / cwNow(); redraw(); } });
  cv.addEventListener('dblclick', () => { VW.n = 60; VW.off = 0; redraw(); });
  document.querySelectorAll('[data-z]').forEach(b => b.onclick = () => { const z = b.dataset.z;
    if (z === 'in') VW.n *= 0.7; else if (z === 'out') VW.n *= 1.45; else if (z === 'now') VW.off = 0; else if (z === 'reset') { VW.n = 60; VW.off = 0; } else if (z === 'big') { VW.tall = !VW.tall; b.classList.toggle('on', VW.tall); b.textContent = VW.tall ? '⤡ Smaller' : '⤢ Bigger'; }
    if (cur) chart(cur); });
}
window.addEventListener('resize', () => { if (cur && $('#sheet').classList.contains('on')) chart(cur); });
(async () => { try { await api('/api/me'); load(); loadFeed(); } catch { } setInterval(() => { if (!LOCKED && !document.hidden) { load(); if (tab === 'alerts') loadFeed(); if (tab === 'results') loadStats(); } }, 20000); })();
