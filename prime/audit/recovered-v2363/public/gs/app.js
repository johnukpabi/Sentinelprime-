// GB_FX GAP SNIPER — front end · inside Sentinel FX Prime (v1.9.12). Prime's login + the owner's access switch decide who can open it.
'use strict';
const $ = s => document.querySelector(s), esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('gs.' + k)); localStorage.setItem('gs.' + k, JSON.stringify(v)); } catch { return null; } };
const LANES = [['INTRADAY', 'Intraday · 1H'], ['SWING', 'Swing · 4H'], ['POSITION', 'Position · Daily']];
const HZ = { INTRADAY: ['6h', '24h'], SWING: ['24h', '5d'], POSITION: ['1w', '4w'] };
let grp = LS('grp') || 'all', OPEN = {}; let tab = 'markets', lane = LS('lane') || 'INTRADAY', filt = 'all', OV = null, FEED = [], STATS = null, cur = null, timer = null, feedF = 'all';
const wat = t => new Date(t + 3600e3).toISOString().slice(11, 16), watD = t => { const d = new Date(t + 3600e3); return d.toISOString().slice(5, 10).replace('-', '/') + ' ' + d.toISOString().slice(11, 16); };
const ago = t => { const m = Math.round((Date.now() - t) / 60e3); return m < 1 ? 'now' : m < 60 ? m + 'm ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : Math.round(m / 1440) + 'd ago'; };
const fx = (v, dp) => v == null ? '—' : (+v).toFixed(dp);
function toast(t) { const e = $('#toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => e.style.display = 'none', 2600); }
let LOCKED = false;
// v1.9.16 lot size for the owner TEST box — uses Prime's own account/risk setting (sfx.lotCfg, default $5,000 · 0.25%)
const lotCfgGS = () => { try { const c = JSON.parse(localStorage.getItem('sfx.lotCfg')) || {}; return { acct: +c.acct > 0 ? +c.acct : 5000, risk: +c.risk > 0 ? +c.risk : 0.25 }; } catch { return { acct: 5000, risk: 0.25 }; } };
function usdPerUnit(sym) {   // $ for a 1.0 price move on 1 lot (FX 100,000 · Gold 100 oz · Silver 5,000 oz)
  const units = /XAU/.test(sym) ? 100 : /XAG/.test(sym) ? 5000 : 100000, q = sym.slice(3); if (q === 'USD') return units;
  const L = (OV && OV.list) || [], px = k => { const m = L.find(x => x.s === k); return m ? m.px : null; };
  let r = px('USD' + q); if (r) return units / r; r = px(q + 'USD'); if (r) return units * r; return null;
}
function lotsFor(sym, entry, sl) { const u = usdPerUnit(sym), c = lotCfgGS(), risk$ = c.acct * c.risk / 100, dist = Math.abs(entry - sl); if (!u || !(dist > 0)) return null;
  const raw = risk$ / (dist * u), lots = Math.max(0.01, Math.floor(raw * 100 + 1e-9) / 100); return { lots, risk$, real: lots * dist * u, perR: lots * dist * u, c, over: raw < 0.01 }; }
const money = v => '$' + (v >= 100 ? Math.round(v).toLocaleString() : v.toFixed(2));
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-lotgs]'); if (!b) return; e.preventDefault(); const c = lotCfgGS();
  const a = prompt('Your account size in $ (same setting as Prime plans):', c.acct); if (a == null) return; const r = prompt('Risk per trade in % (e.g. 0.25):', c.risk); if (r == null) return;
  if (!(+a > 0) || !(+r > 0) || +r > 10) { toast('Enter a positive account size and a risk between 0.01% and 10%'); return; }
  try { localStorage.setItem('sfx.lotCfg', JSON.stringify({ acct: +a, risk: +r })); } catch { } if (cur) drawSheet(cur); });
async function api(p) { const r = await fetch(p.replace(/^\//, ''), { credentials: 'same-origin', cache: 'no-store' }); if (r.status === 401 || r.status === 403) { showLock(r.status); throw new Error('locked'); } if (!r.ok) throw new Error(r.status); return r.json(); }
function showLock(code) {   // member without the owner's Gap Sniper switch (the server refuses the data too)
  LOCKED = true; $('#nav').style.display = 'none';
  $('#main').innerHTML = `<div class="lkp"><div style="font-size:40px">🔒</div><b>GAP SNIPER</b>${code === 401 ? 'Please log in to Prime again.' : 'This is an advanced indicator. Only the owner can unlock it for you.<br><br>Ask Greg Ballerz to switch on <span style="color:var(--gold2)">🎯 Gap Sniper</span> for your access code.'}</div>`;
}
document.querySelectorAll('#nav button').forEach(b => b.onclick = () => { tab = b.dataset.t; document.querySelectorAll('#nav button').forEach(x => x.classList.toggle('on', x === b)); render(); window.scrollTo(0, 0); if (tab === 'alerts') loadFeed(); if (tab === 'results') loadStats(); });
setInterval(() => { $('#clock').textContent = wat(Date.now()) + ' WAT'; }, 1000);

async function load() {
  clearTimeout(load.t);
  try { OV = await api('/api/overview' + (grp === 'syn' ? '?syn=1' : '')); $('#dot').classList.toggle('on', !!OV.ready); render(); if (cur && OV.ready) openMarket(cur.s, true); if (!OV.ready) load.t = setTimeout(load, 3000); } catch (e) { if (e.message !== 'locked') { $('#dot').classList.remove('on'); load.t = setTimeout(load, 6000); } }
}
async function loadFeed() { try { FEED = (await api('/api/feed')).feed; if (tab === 'alerts') render(); } catch { } }
async function loadStats() { try { STATS = await api('/api/stats'); if (tab === 'results') render(); } catch { } }
const laneSeg = () => `<div class="seg">${LANES.map(([k, n]) => `<button data-lane="${k}" class="${k === lane ? 'on' : ''}">${n}</button>`).join('')}</div>`;
function bindLane(root) { root.querySelectorAll('[data-lane]').forEach(b => b.onclick = () => { lane = b.dataset.lane; LS('lane', lane); render(); if (cur) openMarket(cur.s, true); }); }

function render() {
  const m = $('#main');
  if ((!OV || !OV.ready) && (tab === 'markets' || tab === 'future')) { const st = OV && OV.st || {}, n = st.loaded || 0, T = st.total || 30, pc = Math.round(100 * n / T);   // v1.9.14 warm-up screen (was "Nothing here right now")
    m.innerHTML = `<div class="card" style="text-align:center;padding:26px 16px;margin-top:20px"><div style="font-size:30px">⏳</div><h3 style="margin:8px 0 4px">Gap Sniper is waking up</h3>
      <div class="sm mut">Loading ${T} markets × 4 timeframes from OANDA + Deriv · <b style="color:var(--gold2)">${n}/${T}</b></div><div class="pbar" style="height:8px;margin:12px auto 8px;max-width:260px"><i style="width:${Math.max(4, pc)}%"></i></div>
      <div class="sm mut">Takes about 30 seconds. It sleeps after 3 idle hours to save server memory, so you may see this when you open it again later.</div></div>`; return; }
  if (tab === 'markets') m.innerHTML = markets();
  else if (tab === 'future') m.innerHTML = future();
  else if (tab === 'alerts') m.innerHTML = alerts();
  else m.innerHTML = results();
  bindLane(m);
  m.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filt = b.dataset.f; render(); });
  m.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { grp = b.dataset.g; LS('grp', grp); render(); if (grp === 'syn') load(); });
  m.querySelectorAll('[data-ff]').forEach(b => b.onclick = () => { feedF = b.dataset.ff; render(); });
  m.querySelectorAll('[data-s]').forEach(b => b.onclick = () => openMarket(b.dataset.s));
  m.querySelectorAll('[data-al]').forEach(b => b.onclick = async () => { try { const r = await fetch('api/cfg', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ always: b.dataset.al === '1' }) }); const j = await r.json(); if (j.ok) { OV.st.always = j.always; toast(j.always ? 'Gap Sniper now runs 24/7' : 'Gap Sniper now sleeps after 3 idle hours'); render(); } else toast(j.error || 'Could not save'); } catch { toast('No connection'); } });
}
function markets() {
  const L = OV.list.map(x => ({ ...x, v: x.lanes[lane] })).filter(x => x.v);   /* v1.9.25 tidy desk: counters, groups, compact 2-column cards */
  const isT = x => !!(OV.tests && OV.tests.some(t => t.sym === x.s && t.st === 'open'));
  const F = { all: () => true, setup: x => !!x.v.setup, form: x => !!x.v.forming, touch: x => !!x.v.touched, proj: x => !!x.v.proj, test: isT };
  const G = { all: () => true, fx: x => !x.syn && !/XA/.test(x.s), metal: x => /XA/.test(x.s), syn: x => !!x.syn };
  if (!F[filt]) filt = 'all'; if (!G[grp]) grp = 'all';
  const inG = L.filter(G[grp]), list = inG.filter(F[filt]), cnt = k => inG.filter(F[k]).length, SYS = (OV.st && OV.st.syn) || { n: 0 }, nSyn = SYS.n || 0, synWait = grp === 'syn' && !SYS.ready;
  if (synWait) { clearTimeout(load.t); load.t = setTimeout(load, 3000); }
  list.sort((a, b) => (!!b.v.setup - !!a.v.setup) || (!!b.v.forming - !!a.v.forming) || (!!b.v.proj - !!a.v.proj) || (b.v.touched - a.v.touched) || a.s.localeCompare(b.s));
  const hz = HZ[lane][1], KP = [['setup', '🎯', 'Setups'], ['form', '⚡', 'Forming'], ['touch', '◎', 'At a gap'], ['proj', '🔭', 'Gap coming']];
  const GN = { all: 'All markets', fx: 'Forex', metal: 'Gold & Silver', syn: 'Synthetics' }, FN = { all: '', setup: ' · setups', form: ' · forming', touch: ' · at a gap', proj: ' · gap coming', test: ' · owner TEST' };
  return laneSeg() + `<div class="kbar">${KP.map(([k, i, n]) => `<button class="kb ${filt === k ? 'on' : ''}" data-f="${filt === k ? 'all' : k}"><b>${cnt(k)}</b><span>${i} ${n}</span></button>`).join('')}</div>
   <div class="chips">${[['all', 'All ' + L.length], ['fx', '💱 Forex'], ['metal', '🥇 Gold & Silver'], ...(nSyn ? [['syn', '🎲 Synthetics ' + nSyn]] : [])].map(([k, n]) => `<button class="chip ${grp === k ? 'on' : ''}" data-g="${k}">${n}</button>`).join('')}${OV.owner ? `<button class="chip ${filt === 'test' ? 'on' : ''}" data-f="${filt === 'test' ? 'all' : 'test'}">🧪 TEST ${cnt('test')}</button>` : ''}</div>
   ${newsStrip()}
   <details class="leg"><summary>ⓘ How to read the cards</summary><div>Only <b>🎯 SELL</b> / <b>🎯 BUY</b> is a setup (entry, SL, TP — watch-only). <b class="dn">SELL zone ▼</b> / <b class="up">BUY zone ▲</b> = not yet: wait for price to come back and confirm. ▲ / ▼ at the bottom = nearest level and the chance price touches it in ${hz} (from FX & metals data; not shown on 🎲 synthetics). Tap a card for the full plan and chart.</div></details>
   ${grp === 'syn' ? '<div class="card synn sm">🎲 <b>Deriv synthetics · watch-only.</b> Gaps, chart, agents and ghost candles work the same. The % numbers were measured on FX & metals, so they are hidden here, and synthetics never send alerts. Tested on Deriv history: the PRIME X rules lose on synthetics.</div>' : ''}
   <div class="lh"><span>${GN[grp]}${FN[filt]} · ${list.length}</span><span class="mut">setups first</span></div>` +
    (synWait ? `<div class="card" style="text-align:center;padding:22px 14px"><div style="font-size:26px">🎲</div><h3 style="justify-content:center;border:0;margin:6px 0 2px">Loading ${nSyn} synthetics</h3><div class="sm mut">From Deriv · about 15 seconds. To save server memory they load only when you open this tab and sleep after 30 idle minutes.</div></div>` : list.length ? `<div class="grid">${list.map(x => card(x, hz)).join('')}</div>` : `<div class="empty">Nothing here right now.</div>`);
}
function card(x, hz) {
  const v = x.v, b = [];
  if (v.setup) b.push(`<span class="bd ${v.setup.d > 0 ? 'buy' : 'sell'}">🎯 ${v.setup.d > 0 ? 'BUY' : 'SELL'} · ${v.setup.grade}</span>`);
  if (v.forming) b.push(`<span class="bd form">⚡ ${v.forming.d > 0 ? '<b class="up">BUY</b> zone ▲' : '<b class="dn">SELL</b> zone ▼'}${v.forming.survive != null ? ' · ' + v.forming.survive + '%' : ''}</span>`);
  const tst = OV && OV.tests ? OV.tests.filter(t => t.sym === x.s && t.st === 'open') : []; if (tst.length) b.push(`<span class="bd tst">🧪 ${tst.map(t => (t.d > 0 ? 'LONG' : 'SHORT')).join(' · ')}</span>`);
  if (v.proj) b.push(`<span class="bd pj">🔭 ${v.proj.d > 0 ? '▲' : '▼'} gap · ${v.proj.p}%</span>`);
  if (v.gaps) b.push(`<span class="bd g">${[v.bull ? v.bull + ' buy' : '', v.bear ? v.bear + ' sell' : ''].filter(Boolean).join(' · ')} zone${v.gaps > 1 ? 's' : ''}${v.best ? ' · ' + v.best : ''}</span>`);
  if (v.cp && v.cp.length) b.push(`<span class="bd cp">🕯 ${esc(v.cp[0][0])} ${v.cp[0][1] > 0 ? '▲' : '▼'}</span>`);
  let nw = ''; if (x.nw) { const mn = Math.round((x.nw.t - Date.now()) / 60e3); nw = `<div class="cnw">${mn > 0 ? `📰 ${esc(x.nw.c)} ${esc(x.nw.title)} in ${mn >= 60 ? Math.floor(mn / 60) + 'h ' + (mn % 60) + 'm' : mn + 'm'}` : `🔴 ${esc(x.nw.c)} ${esc(x.nw.title)} LIVE`}</div>`; }
  const r = x.syn ? '' : [v.up ? `<span class="up">▲ ${fx(v.up.p, x.dp)} <b>${v.up.p2}%</b></span>` : '', v.dn ? `<span class="dn">▼ ${fx(v.dn.p, x.dp)} <b>${v.dn.p2}%</b></span>` : ''].filter(Boolean).join('');
  const more = b.length - 3;
  return `<button class="mk ${v.setup ? 'hot set' : v.forming ? 'hot' : ''}${x.syn ? ' syn' : ''}" data-s="${esc(x.s)}"><div class="mh"><span class="s">${esc(x.s)}</span><span class="tr ${v.trend > 0 ? 'up' : v.trend < 0 ? 'dn' : 'mut'}">${v.trend > 0 ? '▲ up' : v.trend < 0 ? '▼ down' : '• flat'}</span></div>
   <div class="n">${x.syn ? '🎲 ' : ''}${esc(x.name)}</div><div class="px tab">${fx(x.px, x.dp)}<span class="chg ${x.chg >= 0 ? 'up' : 'dn'}">${x.chg >= 0 ? '+' : ''}${x.chg}%</span></div>${nw}
   <div class="bds">${b.slice(0, 3).join('')}${more > 0 ? `<span class="bd g">+${more}</span>` : ''}</div>${r ? `<div class="reach">${r}</div>` : ''}</button>`;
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
const ICON = { result: '🏁', setup: '🎯', peek: '⚡', gap: '▣', touch: '◎', invalid: '✖', proj: '🔭', skip: '⚠' };
function alerts() {
  const L = FEED.filter(e => feedF === 'all' || e.type === feedF);
  return `<div class="chips">${[['all', 'All'], ['setup', '🎯 Setups'], ['peek', '⚡ Forming'], ['proj', '🔭 Forecasts'], ['gap', '▣ New gaps'], ['touch', '◎ Touches'], ['invalid', '✖ Failed / flips'], ['result', '🏁 Results']].map(([k, n]) => `<button class="chip ${feedF === k ? 'on' : ''}" data-ff="${k}">${n}</button>`).join('')}</div>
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
   ${(() => { const P = STATS.proj || {}, ks = Object.keys(P); return `<div class="card"><h3>🔭 Gap forecast check</h3>${ks.length ? `<table class="sm"><tr><th>Lane</th><th>Checked</th><th>Came true</th><th>Expected</th></tr>${ks.map(k => `<tr><td>${k.toLowerCase()}</td><td>${P[k].n}</td><td><b>${Math.round(100 * P[k].held / P[k].n)}%</b></td><td>${P[k].p}%</td></tr>`).join('')}</table>` : '<div class="sm mut">No forecasts checked yet.</div>'}<div class="note">A forecast "came true" when the next candle really finished the gap. It is never a buy or sell signal.</div></div>`; })()}
   ${STATS.testRec ? (() => { const R = STATS.testRec, row = (k, n) => `<tr><td>${n}</td><td>${R[k].n}</td><td>${R[k].n ? Math.round(100 * R[k].w / R[k].n) + '%' : '—'}</td><td class="${R[k].r >= 0 ? 'up' : 'dn'}">${R[k].r >= 0 ? '+' : ''}${R[k].r}R</td><td>${R[k].open}</td></tr>`;
     const L = (STATS.tests || []).slice(0, 15).map(t => `<tr data-s="${t.sym}" style="cursor:pointer"><td><b class="${t.d > 0 ? 'up' : 'dn'}">${t.sym}</b><div class="mut sm">${t.type === 'LONE' ? 'lone gap' : 'fade'} · ${t.d > 0 ? 'LONG' : 'SHORT'}</div></td><td class="sm tab">${watD(t.fillT)}</td><td class="sm">${t.st}</td><td class="${t.r > 0 ? 'up' : t.r < 0 ? 'dn' : 'mut'}">${t.r != null ? (t.r > 0 ? '+' : '') + t.r + 'R' : '—'}</td></tr>`).join('');
     return `<div class="card tstc"><h3>🧪 Owner TEST · Daily Long/Short (only you see this)</h3><table class="sm"><tr><th>Test</th><th>Closed</th><th>Win</th><th>Total</th><th>Open</th></tr>${row('LONE', 'Lone gap')}${row('FADE', 'Daily fade')}</table>${L ? `<table class="sm" style="margin-top:8px"><tr><th>Trade</th><th>Entry day</th><th>Status</th><th>R</th></tr>${L}</table>` : ''}<div class="note">Back-test: Lone gap with stop to entry at +1R: +0.31R/trade, losing trades 56% (was 70%), positive on old and new data · ⭐ STRONG (gap ≥ 1 ATR) +0.71R, losing 47% · Daily fade +0.42R but it fails on 4H/1H. Members never see these. No auto-trade.</div></div>`; })() : ''}
   <div class="card"><h3>What 3 rounds of testing found</h3><div class="sm">About 140,000 gaps on 28 FX pairs plus Gold and Silver, over 2–10 years of OANDA data:</div>
   <table class="sm" style="margin-top:6px"><tr><th>Lane</th><th>Win at 1R</th><th>Per trade after costs</th></tr><tr><td>Intraday 1H</td><td>47%</td><td class="dn">−0.38R</td></tr><tr><td>Swing 4H</td><td>49.5%</td><td class="dn">−0.17R</td></tr><tr><td>Position Daily</td><td>49.7%</td><td class="dn">−0.08R</td></tr></table>
   <div class="note">Trend filters, SMC, sessions, ICT sweeps, grades, machine learning and small targets (85% win rate) did not beat costs. The setups here are <b>watch-only</b>. Use the 4 agents and the Future Map as analysis, not as a promise.</div></div>
   ${rec ? `<div class="card" style="padding:4px 10px"><table><tr><th>Setup</th><th>Time</th><th>Status</th><th>R</th></tr>${rec}</table></div>` : ''}
   ${OV && OV.owner ? `<div class="card"><h3>👑 Running mode</h3><div class="sm mut">Gap Sniper loads ${OV.list.length} markets on 4 timeframes. To save memory on the free server it starts when someone opens it and sleeps after ${OV.st.idleH} idle hours (alerts stop while it sleeps).</div>
    <div class="sw2"><button data-al="0" class="${OV.st.always ? '' : 'on'}">Sleep when idle</button><button data-al="1" class="${OV.st.always ? 'on' : ''}">Run 24/7 (alerts all day)</button></div></div>` : ''}
   <div class="card"><span class="mut sm">GB_FX Gap Sniper v1.2 inside Sentinel FX Prime · watch-only, never trades · trading carries risk. Not financial advice.</span></div>`;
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
  const gapHtml = z => `<div class="gp"><div style="display:flex;justify-content:space-between;align-items:center"><div><b class="${z.d > 0 ? 'up' : 'dn'}">${z.d > 0 ? '▲ Bullish' : '▼ Bearish'} ${z.kind}</b> <span class="st ${z.st}">${z.skip ? 'skipped' : z.st}</span>${z.fake ? ' <span class="bd fk">⚠ fake candle</span>' : ''}${z.news ? ' <span class="bd nw">📰 news candle</span>' : ''}</div><div>Grade <span class="grade">${z.grade}</span></div></div>
    <div class="sm tab" style="margin-top:4px">Zone <b>${fx(z.bot, dp)} – ${fx(z.top, dp)}</b> · ${z.sizeA} ATR · formed ${watD(z.tc)} WAT</div>
    ${z.fake ? `<div class="sm fkln">⚠ ${z.skip ? '<b>Setup skipped</b>: this' : 'This'} gap has a fake candle: ${esc(z.fake.join(', '))}. ${d.tf === 'D' ? 'Daily: shown as a warning only.' : 'Tested: on 4H these gaps lost about 0.1R more per trade, so they are filtered out.'}</div>` : ''}${z.news ? `<div class="sm nwln">📰 Made by a news candle (${esc(z.news)}). Tested: gaps made by big news candles failed less often (57% vs 77%). It is real, not fake, but the spread can be wide.</div>` : ''}
    ${z.st === 'fresh' || z.st === 'touched' ? `<div class="sm" style="margin-top:4px">➜ <b class="${z.d > 0 ? 'up' : 'dn'}">${z.d > 0 ? 'BUY' : 'SELL'} zone</b>: ${z.st === 'fresh' ? `wait for price to come back ${z.d > 0 ? 'down' : 'up'} into it, then a confirmation candle` : `price is in the zone now, waiting for a ${z.d > 0 ? 'blue' : 'red'} candle to close back ${z.d > 0 ? 'above' : 'below'} ${fx((z.top + z.bot) / 2, dp)}`}. No trade until 🎯 shows.</div>` : ''}
    ${z.setup ? `<div class="card" style="margin:8px 0 0;background:#0b0a06;border-color:#5a4a17"><b class="${z.d > 0 ? 'up' : 'dn'}">${z.d > 0 ? 'BUY' : 'SELL'} setup</b> <span class="mut sm">${watD(z.setup.t)} WAT · ${z.result ? (z.result === 'win' ? '✅ hit TP' : z.result === 'loss' ? '❌ hit SL' : 'closed on time stop') : 'watch-only · open'}</span><div class="tab" style="margin-top:4px">Entry <b>${z.setup.entry}</b> · SL <b class="dn">${z.setup.sl}</b> · TP <b class="up">${z.setup.tp}</b> (1R)</div><div class="sm mut">Stop ${z.setup.riskA} ATR · spread ${z.setup.costPct}% of stop${z.setup.room != null ? ' · room ' + z.setup.room + 'R' : ''} · time stop ${watD(z.setup.until)}</div></div>` : ''}
    ${agentsHtml(z)}</div>`;
  const lvRows = F.levels.map(l => `<tr><td class="tab ${l.side === 'up' ? 'up' : 'dn'}">${l.side === 'up' ? '▲' : '▼'} ${fx(l.p, dp)}</td><td class="sm">${esc(l.label)}<div class="mut">${l.distA} ATR away</div></td><td><div class="sm"><b>${l.p1}%</b></div><div class="pbar"><i style="width:${l.p1}%"></i></div></td><td><div class="sm"><b>${l.p2}%</b></div><div class="pbar"><i style="width:${l.p2}%"></i></div></td></tr>`).join('');
  const f = d.forming;
  sh.innerHTML = `<div class="sh-top"><button class="back">‹</button><div><b style="font-size:16px">${d.s}</b> <span class="mut sm">${d.name !== d.s ? d.name : ''}</span><div class="sm tab">${fx(F.px, dp)} · spread ${d.spread ? fx(d.spread, dp) : '—'}</div></div><div style="margin-left:auto;text-align:right;line-height:1.5" class="sm">${d.btf} trend <b class="${d.trendB > 0 ? 'up' : d.trendB < 0 ? 'dn' : 'mut'}">${d.trendB > 0 ? 'UP' : d.trendB < 0 ? 'DOWN' : 'FLAT'}</b><br>${d.tf} trend <b class="${d.trendG > 0 ? 'up' : d.trendG < 0 ? 'dn' : 'mut'}">${d.trendG > 0 ? 'UP' : d.trendG < 0 ? 'DOWN' : 'FLAT'}</b></div></div>
  <div class="shb" style="padding:12px;max-width:900px;margin:0 auto">${laneSeg()}
   ${f ? `<div class="card" style="border-color:#5a4a17"><h3>⚡ Early peek · gap forming now</h3><div><b class="${f.d > 0 ? 'up' : 'dn'}">${f.d > 0 ? 'Bullish' : 'Bearish'} ${d.tf} gap</b> ${fx(f.bot, dp)} – ${fx(f.top, dp)} (${f.sizeA} ATR)</div><div class="sm mut">Candle ${f.pct}% done · closes ${wat(f.closeAt)} WAT${f.seen ? ' · spotted ' + wat(f.seen) + ' WAT' : ''}. You are seeing it before the close.</div>
     ${f.survive != null ? `<div style="margin-top:8px"><div class="sm">Chance it is still there at the close: <b class="big" style="font-size:18px">${f.survive}%</b></div><div class="pbar" style="height:8px;margin-top:4px"><i style="width:${f.survive}%"></i></div></div>` : ''}
     <div class="todo"><b>What to do: ${f.d > 0 ? '<span class="up">BUY zone ▲</span>' : '<span class="dn">SELL zone ▼</span>'} · no trade yet</b><ol><li>Wait for this ${d.tf} candle to close (${wat(f.closeAt)} WAT) with the gap still there.</li><li>Wait for price to come back ${f.d > 0 ? 'DOWN' : 'UP'} into <b class="tab">${fx(f.bot, dp)} – ${fx(f.top, dp)}</b>.</li><li>Wait for a ${f.d > 0 ? '<span class="up">blue</span>' : '<span class="dn">red</span>'} ${({ INTRADAY: '15m', SWING: '1H', POSITION: '4H' })[d.lane] || 'entry'} candle to close back ${f.d > 0 ? 'above' : 'below'} the middle <b class="tab">${fx((f.top + f.bot) / 2, dp)}</b>.</li></ol>Then Gap Sniper shows <b>🎯 ${f.d > 0 ? 'BUY' : 'SELL'}</b> with entry, SL and TP, and alerts you (grade A/B). If a candle closes ${f.d > 0 ? 'below' : 'above'} the zone first, the zone is dead: no trade.</div>
     <div class="note"><b>${f.survive != null ? f.survive + '%' : 'The %'} is NOT the chance to win.</b> It is only the chance the gap is still there when the candle closes. Testing showed price after a gap goes up or down about 50/50, so always use the stop loss and small risk.</div></div>` : ''}
   ${newsHtml(d)}${projHtml(d)}${testsHtml(d)}${cpHtml(d)}${fakeHtml(d)}
   <div class="zbar"><button data-z="out" aria-label="Zoom out">－</button><button data-z="in" aria-label="Zoom in">＋</button><button data-z="now" id="cvNow" style="display:none">⏩ Now</button><button data-z="reset">⟲ Reset</button><button data-z="big" class="${VW.tall ? 'on' : ''}">${VW.tall ? '⤡ Smaller' : '⤢ Bigger'}</button></div>
   <canvas id="cv" height="300"></canvas>
   <div class="sm mut" style="display:flex;justify-content:space-between;margin:4px 2px 0"><span>👆 Pinch to zoom · drag to scroll back · double-tap to reset</span><span id="cvInfo"></span></div>
   <div class="sm mut" style="margin:6px 2px 12px">🕯 dots / letters = candle patterns · ✕ greyed = fake candle · 📰 = news candle · ${d.tf} candles · blue/red boxes = live gaps · dashed = inverse gap (iFVG) · grey = failed · gold lines = Future Map levels · 📐 blue/red box with lines = LONG/SHORT setup (white entry · blue TP · red SL; faded = finished) · 👻 grey candles right of NOW = projected size of the next 5 candles · blue/red dashed lines = close here → pattern · dashed white box = the candle still forming</div>
   ${whereHtml(d)}
   ${nextHtml(d)}
   ${d.syn ? '' : `<div class="card"><h3>🔮 Future Map</h3>
    <div class="kpis"><div class="kpi"><small>90% box · ${hz[1]}</small><div class="tab sm"><span class="up">${fx(F.band.hi90, dp)}</span><br><span class="dn">${fx(F.band.lo90, dp)}</span></div></div><div class="kpi"><small>50/50 reach · ${hz[1]}</small><div class="tab sm"><span class="up">${fx(F.band.hi50, dp)}</span><br><span class="dn">${fx(F.band.lo50, dp)}</span></div></div><div class="kpi"><small>Next ${F.nextBar.tf} candle size</small><div class="tab sm">usually ${fx(F.nextBar.mid, dp)}<br><span class="mut">${fx(F.nextBar.lo, dp)} – ${fx(F.nextBar.hi, dp)}</span></div></div></div>
    <table style="margin-top:10px"><tr><th>Level</th><th>What</th><th>${hz[0]}</th><th>${hz[1]}</th></tr>${lvRows || '<tr><td colspan="4" class="mut">No levels nearby</td></tr>'}</table>
    <div class="note">Chance price TOUCHES each level, from 6–10 years of OANDA data. Gap edges are not magnets: they get touched as often as any price at that distance. This is distance, not direction.</div></div>`}
   <div class="card"><h3>Gaps · 4-agent panel (${act.length})</h3>${act.length ? act.map(gapHtml).join('') : '<div class="mut sm">No live gaps on this lane right now.</div>'}
    ${inv.length ? `<div class="sm mut" style="margin-top:6px">Recently failed: ${inv.map(z => `${z.d > 0 ? '▲' : '▼'} ${z.kind} ${fx(z.bot, dp)}–${fx(z.top, dp)}`).join(' · ')}</div>` : ''}
    <div class="note">The agents describe each gap. Testing showed grades A/B/C did not change results after costs, so setups are watch-only.</div></div>
   ${d.feed.length ? `<div class="card" style="padding:2px 12px">${d.feed.map(e => `<div class="fe"><div class="ic">${ICON[e.type] || '•'}</div><div><div class="sm">${esc(e.text)}</div><div class="tm">${watD(e.at)} WAT</div></div></div>`).join('')}</div>` : ''}
  </div>`;
  sh.querySelector('.back').onclick = () => history.back(); bindLane(sh); try { tidySheet(sh, d); } catch (e) { console.warn('tidy', e); } sh.scrollTop = y; chart(d); chartBind();
}
// v1.9.25 tidy sheet: where price is → chart → forming → gaps → next candle → Future Map → extras → news + events folded
function tidySheet(sh, d) {
  const B = sh.querySelector('.shb'); if (!B) return; const K = [...B.children], seg = K[0];
  const h3 = el => ((el.querySelector && el.querySelector('h3')) || {}).textContent || '';
  const has = (el, c) => el.classList && el.classList.contains(c);
  const zb = B.querySelector('.zbar'), cv = B.querySelector('#cv'), i = K.indexOf(zb), hint = K[i + 2], key = K[i + 3];
  const ch = document.createElement('div'); ch.className = 'card chartc'; ch.innerHTML = `<h3>📈 ${esc(d.tf)} chart · ${esc(d.s)}</h3>`;
  ch.append(zb, cv); if (hint) ch.append(hint);
  if (key) { const k = document.createElement('details'); k.className = 'ckey'; k.innerHTML = '<summary>Chart key</summary>'; key.style.margin = '6px 0 0'; k.append(key); ch.append(k); }
  const rest = K.filter(el => el !== seg && el !== zb && el !== cv && el !== hint && el !== key);
  const take = f => { const j = rest.findIndex(f); return j < 0 ? null : rest.splice(j, 1)[0]; };
  const where = take(el => has(el, 'wherec')), peek = take(el => /early peek/i.test(h3(el))), gaps = take(el => /^gaps/i.test(h3(el).trim())), next = take(el => has(el, 'nextc')), fut = take(el => /future map/i.test(h3(el)));
  const proj = take(el => has(el, 'pjc')), cp = take(el => has(el, 'cpcard')), fake = take(el => /fake/i.test(h3(el))), tst = take(el => has(el, 'tstc')), news = take(el => has(el, 'nwcard')), feed = take(el => !!(el.querySelector && el.querySelector('.fe')) && !h3(el));
  const fold = (el, id, title) => { if (!el) return null; const f = document.createElement('details'); f.className = el.className + ' fold'; f.style.cssText = el.style.cssText; const h = el.querySelector('h3'); if (h) h.remove();
    f.innerHTML = `<summary>${title}</summary>`; while (el.firstChild) f.append(el.firstChild); if (OPEN[id]) f.open = true; f.ontoggle = () => { OPEN[id] = f.open; }; return f; };
  let warn = null; if (news) { const w = news.querySelector('.warnbx'); if (w) { warn = w; w.remove(); } }
  const nN = news ? news.querySelectorAll('.nwr').length : 0;
  let syn = null; if (d.syn) { syn = document.createElement('div'); syn.className = 'card synn sm'; syn.innerHTML = '🎲 <b>Deriv synthetic · watch-only.</b> Gaps, chart, agents and ghost candles work the same. The % numbers (Future Map, stays %, forecasts, pattern stats) were measured on FX & metals, so they are hidden here. No alerts for synthetics.'; }
  const order = [seg, warn, syn, where, ch, peek, gaps, next, fut, proj, cp, fake, tst, fold(news, 'news', `📰 News &amp; calendar <span class="mut">· ${nN}</span>`), fold(feed, 'feed', `🕑 Recent events <span class="mut">· ${feed ? feed.querySelectorAll('.fe').length : 0}</span>`), ...rest].filter(Boolean);
  B.textContent = ''; for (const el of order) B.append(el);
}
// v1.9.19 📍 where is price right now vs every live gap (inside / above / below / went through)
function whereHtml(d) { const F = d.future, dp = d.dp, lb = d.bars && d.bars[d.bars.length - 1], px = lb && lb[5] ? lb[4] : F.px, A = F.atr || 0;
  const near = z => A && Math.min(Math.abs(px - z.top), Math.abs(px - z.bot), px <= z.top && px >= z.bot ? 0 : 9) / A < 2;
  const act = d.gaps.filter(z => z.st === 'fresh' || z.st === 'touched' || (z.st === 'setup' && !z.result) || ((z.st === 'done' || z.st === 'invalid') && near(z))).sort((a, b) => Math.abs((a.top + a.bot) / 2 - px) - Math.abs((b.top + b.bot) / 2 - px)).slice(0, 4);
  const rows = act.map(z => { const buy = z.d > 0, inZ = px <= z.top && px >= z.bot, above = px > z.top, mid = (z.top + z.bot) / 2, dA = A ? ((inZ ? 0 : above ? px - z.top : z.bot - px) / A).toFixed(1) : '?';
    const nm = `<b class="${buy ? 'up' : 'dn'}">${buy ? 'BUY' : 'SELL'} zone</b> ${z.kind} ${fx(z.bot, dp)}–${fx(z.top, dp)}`; let t, ic = '📍';
    if (z.st === 'done') { ic = z.result === 'win' ? '✅' : z.result === 'loss' ? '❌' : '⏱'; t = `This ${buy ? 'BUY' : 'SELL'} setup is <b>finished</b> (${z.result === 'win' ? 'hit TP' : z.result === 'loss' ? 'hit SL' : 'closed on the time stop'}). The zone is used up: no new trade from it. Price is ${inZ ? 'inside' : above ? 'above' : 'below'} it.`; }
    else if (z.st === 'setup' && z.setup) { const S = z.setup; ic = '🎯'; t = `${buy ? 'BUY' : 'SELL'} setup is <b>OPEN</b> (watch-only): entry ${S.entry} · SL <span class="dn">${S.sl}</span> · TP <span class="up">${S.tp}</span>. Price is ${fx(Math.abs(px - S.entry), dp)} ${(px - S.entry) * z.d >= 0 ? '<b class="up">in profit</b>' : '<b class="dn">in loss</b>'} from entry. Do not open a new trade here.`; }
    else if (z.st === 'invalid') { ic = '✖'; t = `This gap <b>FAILED</b> (a candle closed through it). ${z.kind === 'FVG' ? 'It flipped to the opposite zone (iFVG).' : ''} Ignore it.`; }
    else if (inZ) t = `Price is <b>INSIDE</b> it now. Wait for a ${buy ? '<span class="up">blue</span>' : '<span class="dn">red</span>'} candle to close back ${buy ? 'above' : 'below'} ${fx(mid, dp)}. No trade before 🎯.`;
    else if (buy && above) t = `Price is <b>ABOVE</b> it by ${dA} ATR. Wait for price to come DOWN into it.`;
    else if (!buy && !above) t = `Price is <b>BELOW</b> it by ${dA} ATR. Wait for price to come UP into it.`;
    else if (buy) { ic = '⚠'; t = `Price went <b>BELOW</b> it (${dA} ATR through). If this ${d.tf} candle CLOSES below ${fx(z.bot, dp)}, the gap FAILS and flips to a SELL zone.`; }
    else { ic = '⚠'; t = `Price went <b>ABOVE</b> it (${dA} ATR through). If this ${d.tf} candle CLOSES above ${fx(z.top, dp)}, the gap FAILS and flips to a BUY zone.`; }
    return `<div class="nwr"><div>${ic} ${nm}</div><div class="sm">${t}</div></div>`; }).join('');
  return `<div class="card wherec"><h3>📍 Price now · ${fx(px, dp)}</h3>${rows || `<div class="sm mut">No live ${d.tf} gap near price right now.</div>`}</div>`; }
// v1.9.20 🔮 projected candles card: 👻 next 5 candles (size) + "if this candle closes here" patterns + gap fail prices
function nextHtml(d) { const N = d.nextc; if (!N) return ''; const dp = d.dp, tf = N.tf, tl = t => tf === 'D' ? watD(t).slice(0, 5) : wat(t), mins = N.closeAt ? Math.max(0, Math.round((N.closeAt - Date.now()) / 60e3)) : null;
  const gl = N.ghost.map((g, k) => `<tr><td>+${k + 1} <span class="mut sm">${tl(g.t)}</span></td><td class="up">${fx(g.hi, dp)}</td><td>${fx(g.b1, dp)} – ${fx(g.b2, dp)}</td><td class="dn">${fx(g.lo, dp)}</td></tr>`).join('');
  const pr = (N.pats || []).map(p => { const where = p.now ? '<b>right now</b> (if it closed at the current price)' : p.up ? `close above <b>${fx(p.lo, dp)}</b>` : p.down ? `close below <b>${fx(p.hi, dp)}</b>` : `close between <b>${fx(p.lo, dp)} – ${fx(p.hi, dp)}</b>`, ic = p.dir > 0 ? '<b class="up">▲</b>' : p.dir < 0 ? '<b class="dn">▼</b>' : '<b class="mut">◆</b>';
    return `<div class="nwr">${ic} <b>${esc(p.name)}</b> <span class="sm">· ${where}</span>${p.gap != null ? `<div class="sm mut">After it, the next candle made a gap ${p.gap}% of the time (normal ${N.base}%)</div>` : ''}</div>`; }).join('');
  const px = N.px, A = N.atr || 1, gz = d.gaps.filter(z => (z.st === 'fresh' || z.st === 'touched' || (z.st === 'setup' && !z.result)) && Math.min(Math.abs(px - z.top), Math.abs(px - z.bot)) / A < 2).slice(0, 4);
  const gr = gz.map(z => { const buy = z.d > 0, mid = (z.top + z.bot) / 2; return `<div class="nwr"><b class="${buy ? 'up' : 'dn'}">${buy ? 'BUY' : 'SELL'} zone</b> ${z.kind} ${fx(z.bot, dp)}–${fx(z.top, dp)}<div class="sm">• close ${buy ? 'below' : 'above'} <b>${fx(buy ? z.bot : z.top, dp)}</b> → the gap <b>FAILS</b> and flips to a ${buy ? 'SELL' : 'BUY'} zone${z.st !== 'setup' ? `<br>• price inside + a ${buy ? '<span class="up">blue</span>' : '<span class="dn">red</span>'} ${d.etf || '15m'} candle closes ${buy ? 'above' : 'below'} <b>${fx(mid, dp)}</b> → 🎯 ${buy ? 'BUY' : 'SELL'} setup` : ''}</div></div>`; }).join('');
  return `<div class="card nextc"><h3>🔮 Projected candles · ${tf}</h3>
   <div class="sm" style="margin-bottom:6px">👻 The grey candles right of NOW on the chart. <b>Wick</b> = where the candle's high and low usually reach (8 in 10). <b>Body</b> = where it usually closes (5 in 10). <b>White line</b> = middle. From this market's own last 600 ${tf} candles.</div>
   <table><tr><th>Candle</th><th>Likely high</th><th>Likely close</th><th>Likely low</th></tr>${gl}</table>
   ${N.pats ? `<h3 style="margin-top:12px">🕯 If this ${tf} candle closes here…</h3><div class="sm mut">It closes at ${tf === 'D' ? watD(N.closeAt) : tl(N.closeAt)} WAT${mins != null && tf !== 'D' ? ` (in ${mins >= 60 ? Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm' : mins + ' min'})` : ''}. ${N.nowP && N.nowP.length ? `Right now it would be: <b>${N.nowP.map(esc).join(', ')}</b>.` : ''}</div>${pr || '<div class="sm mut">No pattern within 1.5 ATR of price.</div>'}` : '<div class="sm mut" style="margin-top:8px">Market closed: no forming candle.</div>'}
   ${gr ? `<h3 style="margin-top:12px">🎯 What the close means for the gaps</h3>${gr}` : ''}
   ${d.syn ? `<div class="note">Ghost candles were tested on forex and metals, not on synthetics: treat them as a rough size guide only. <b>They show SIZE, not direction.</b></div>` : `<div class="note">Tested honestly on ${N.test.n} (H1, H4, Daily), using only past candles: the real candle stayed inside the ghost wicks <b>${N.test.wick}%</b> of the time and closed inside the ghost body <b>${N.test.body}%</b>. It went up ${N.test.up}% of the time, so the ghosts are grey: <b>they show SIZE, not direction</b>. Candle patterns did not beat costs in testing. Use this to plan stops and targets, not as a buy/sell signal.</div>`}</div>`; }
// v1.9.18 📰 real-time news + ⚠ fake-candle filter
const agoS = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60e3)); return m < 60 ? m + 'm' : m < 1440 ? Math.floor(m / 60) + 'h' : Math.floor(m / 1440) + 'd'; };
const inS = t => { const m = Math.round((t - Date.now()) / 60e3); return m <= 0 ? (m > -30 ? '<b class="dn">LIVE</b>' : agoS(t) + ' ago') : m < 60 ? 'in ' + m + ' min' : m < 1440 ? 'in ' + Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : 'in ' + Math.floor(m / 1440) + 'd'; };
const nLink = it => it.link ? `<a href="${esc(it.link)}" target="_blank" rel="noopener">${esc(it.title)}</a>` : esc(it.title);
function newsStrip() { const L = (OV && OV.news) || []; if (!L.length) return '';   /* v1.9.25 one line, tap for more */
  const row = it => `<div class="nwr">${nLink(it)}<div class="mut sm">${esc(it.src)} · ${agoS(it.t)} ago</div></div>`;
  return `<details class="nwbar"><summary><span>📰</span><span class="nwh">${esc(L[0].title)}</span><span class="nwa">${agoS(L[0].t)} · ${L.length} ▸</span></summary>${L.slice(0, 10).map(row).join('')}</details>`; }
function newsHtml(d) { const n = d.news; if (!n) return ''; const cal = n.cal || [], it = n.items || [];
  const cr = cal.map(e => `<div class="nwr" style="display:flex;gap:8px;align-items:baseline"><span style="min-width:62px" class="sm tab">${wat(e.t)}</span><span><b class="${e.imp === 'High' ? 'dn' : ''}">${e.imp === 'High' ? '🔴' : '🟠'} ${esc(e.c)}</b> ${esc(e.title)} <span class="mut sm">· ${inS(e.t)}${e.f ? ' · forecast ' + esc(e.f) : ''}${e.p ? ' · previous ' + esc(e.p) : ''}</span></span></div>`).join('');
  const ir = it.map(x => `<div class="nwr">${x.brk && Date.now() - x.t < 20 * 60e3 ? '<b class="dn">🔴 NEW</b> ' : ''}${nLink(x)}<div class="mut sm">${esc(x.src)} · ${agoS(x.t)} ago${x.tone ? ` · tone <b class="${x.tone > 0 ? 'up' : 'dn'}">${x.tone > 0 ? '▲' : '▼'} ${esc(d.s)}</b>` : ''}</div></div>`).join('');
  const hot = cal.find(e => e.imp === 'High' && e.t > Date.now() - 30 * 60e3 && e.t < Date.now() + 60 * 60e3);
  return `<div class="card nwcard"><h3>📰 News · ${esc(d.s)}</h3>${hot ? `<div class="warnbx">🔴 Red-folder news ${hot.t > Date.now() ? 'in ' + Math.round((hot.t - Date.now()) / 60e3) + ' min' : 'LIVE now'}: ${esc(hot.c)} ${esc(hot.title)}. Spreads widen and gaps can be fake or wild. Avoid new trades from 15 min before to 30 min after.</div>` : ''}
   <div class="sm" style="color:var(--gold2);margin:4px 0">Calendar (${esc(d.s.slice(0, 3))}${/XA/.test(d.s) ? '' : ' + ' + esc(d.s.slice(3))})</div>${cr || '<div class="sm mut">No high or medium news for these currencies in the next 3 days.</div>'}
   <div class="sm" style="color:var(--gold2);margin:8px 0 4px">Latest headlines</div>${ir || '<div class="sm mut">No headlines for this market right now.</div>'}
   <div class="note">Live from FinancialJuice, Reuters, Bloomberg, CNBC, WSJ, FT, central banks and 30 more · new headlines every minute${n.at ? ' · updated ' + agoS(n.at) + ' ago' : ''}. The ▲▼ tone is a word count, not a buy/sell signal.</div></div>`; }
function fakeHtml(d) { if (d.syn) return '';   /* v1.9.25 synthetics: no volume/spread data, so no fake-candle filter */ const L = (d.fakeC || []).slice().reverse(), fk = L.filter(x => x[1] && x[1].length).slice(0, 6), nw = L.filter(x => x[2]).slice(0, 4);
  return `<div class="card"><h3>⚠ Fake-candle filter · ${d.tf}</h3>
   ${fk.length ? fk.map(([t, w]) => `<div class="nwr sm"><b>✕ ${watD(t)} WAT</b> · ${esc(w.join(', '))}</div>`).join('') : '<div class="sm mut">No fake candle in the last 250 candles.</div>'}
   ${nw.length ? `<div class="sm" style="color:var(--gold2);margin:8px 0 4px">📰 News candles (real moves)</div>${nw.map(([t, , n]) => `<div class="nwr sm"><b>${watD(t)} WAT</b> · ${esc(n)}</div>`).join('')}` : ''}
   <div class="note">A <b>fake candle</b> is a move that was not real trading: very low volume, a spread spike (bad price), the daily rollover hour (22:00–23:00 WAT area) or the weekend open. Tested on 2009–2026 OANDA candles: on 1H, after a fake candle 2 the next-candle gap came only <b>54–60%</b> of the time (70% normally), so the 🔭 forecast drops 12 points. On 4H, gaps with a fake candle lost about <b>0.1R</b> more per trade, so 1H/4H setups on them are <b>skipped</b> (no alert). <b>Big news candles are NOT fake</b>: their gaps failed less (57% vs 77%). Fake candles are greyed out on the chart with ✕.</div></div>`; }
// v1.9.17 🕯 candle patterns: every pattern on the last candles + all 43 with their tested numbers on this timeframe
const CPC = { dragonfly: 'DD', gravestone: 'GD', longleg: 'LD', doji: 'D', hammer: 'H', hangman: 'HM', shootstar: 'SS', invhammer: 'IH', spin: 'ST', marubozuB: 'M', marubozuS: 'M', beltB: 'BH', beltS: 'BH', wideB: 'W', wideS: 'W', pinB: 'P', pinS: 'P', nr7: 'N7', inside: 'IB', outside: 'OB', engB: 'E', engS: 'E', haramiB: 'Ha', haramiS: 'Ha', hcrossB: 'HC', hcrossS: 'HC', pierce: 'PL', darkcloud: 'DC', tweezB: 'TB', tweezS: 'TT', kickB: 'K', kickS: 'K', mstar: 'MS', mdstar: 'MD', estar: 'ES', edstar: 'ED', babyB: 'AB', babyS: 'AB', soldiers: '3S', crows: '3C', '3inUp': '3I', '3inDn': '3I', '3outUp': '3O', '3outDn': '3O', strikeB: 'LS', strikeS: 'LS', rise3: 'R3', fall3: 'F3' };
function cpStat(d, k) { const x = d.cstats && d.cstats[k]; if (!x) return '<span class="mut">not enough history</span>';
  const r1 = x.avg1R, ok = x.edge; return `${x.dir ? `went its way after 5 candles <b>${x.right5}%</b> · 1R trade <b class="${r1 >= 0 ? 'up' : 'dn'}">${r1 >= 0 ? '+' : ''}${r1}R</b> · ` : ''}gap next candle <b>${x.gap}%</b> <span class="mut">(normal ${d.cbase}%)</span> · ${x.n.toLocaleString()} cases${x.dir ? (ok ? ' · <span class="up">slightly + on old and new data (small, may be luck)</span>' : ' · <span class="mut">no edge after costs</span>') : ''}`; }
function cpHtml(d) { if (!d.cstats) return ''; const dp = d.dp, last = (d.cpats || []).slice(-6).reverse(), byT = {}; for (const [t, ks] of d.cpats || []) byT[t] = ks;
  const S = d.cstats, nm = k => (S[k] && S[k].name) || k, ar = k => S[k] && S[k].dir > 0 ? '<b class="up">▲ bullish</b>' : S[k] && S[k].dir < 0 ? '<b class="dn">▼ bearish</b>' : '<span class="mut">• neutral</span>';
  const rows = last.map(([t, ks]) => ks.map(k => `<div class="cpr"><div><span class="cpc">${CPC[k] || '?'}</span> <b>${esc(nm(k))}</b> ${ar(k)} <span class="mut sm">· ${watD(t)} WAT</span></div><div class="sm">${cpStat(d, k)}</div></div>`).join('')).join('');
  const form = (d.cpForm || []).map(x => `<div class="cpr" style="opacity:.75"><div><span class="cpc">${CPC[x.k] || '?'}</span> <b>${esc(x.name)}</b> ${ar(x.k)} <span class="mut sm">· forming candle, so far (not final)</span></div></div>`).join('');
  const all = Object.entries(S).sort((a, b) => (b[1].avg1R ?? -9) - (a[1].avg1R ?? -9)).map(([k, x]) => `<tr><td><span class="cpc">${CPC[k] || '?'}</span> ${esc(x.name)}</td><td>${x.dir > 0 ? '<span class="up">▲</span>' : x.dir < 0 ? '<span class="dn">▼</span>' : '•'}</td><td>${x.right5 != null ? x.right5 + '%' : '—'}</td><td class="${x.avg1R >= 0 ? 'up' : 'dn'}">${x.avg1R != null ? (x.avg1R >= 0 ? '+' : '') + x.avg1R : '—'}</td><td>${x.gap}%</td><td class="mut">${x.n.toLocaleString()}</td></tr>`).join('');
  return `<div class="card cpcard"><h3>🕯 Candle patterns · ${d.tf}</h3>${form}${rows || '<div class="sm mut">No pattern on the last candles.</div>'}
   <details style="margin-top:8px"><summary class="sm" style="color:var(--gold2);cursor:pointer">All 43 patterns on ${d.tf} (${Object.keys(S).length} bull/bear kinds): tested numbers</summary><div style="overflow-x:auto"><table class="sm" style="margin-top:6px"><tr><th>Pattern</th><th></th><th>Way after 5</th><th>1R trade</th><th>Gap next</th><th>Cases</th></tr>${all}</table></div></details>
   <div class="note">43 patterns tested on 2009–2026 OANDA candles (1H, 4H, Daily, 30 markets, costs included). On 1H and 4H <b>none</b> beat costs. On Daily a few are slightly positive (+0.01 to +0.17R), about what luck alone gives. Use them to <b>read</b> the candle, not as buy/sell signals. Letters on the chart = these patterns.</div></div>`; }
// v1.9.16 🔭 gap forecast card (everyone with Gap Sniper)
function projHtml(d) { const f = d.proj; if (!f) return ''; const dp = d.dp, up = f.d > 0;
  return `<div class="card pjc"><h3>🔭 Gap forecast · next ${d.tf} candle</h3><div><b class="${up ? 'up' : 'dn'}">${up ? 'Bullish gap ▲ (BUY zone)' : 'Bearish gap ▼ (SELL zone)'}</b> expected · <b class="big" style="font-size:18px">${f.p}%</b></div>
   <div class="pbar" style="height:8px;margin:6px 0"><i style="width:${f.p}%;background:#a78bfa"></i></div>
   <div class="sm">The last ${d.tf} candle closed <b>${f.x} ATR</b> ${up ? 'above' : 'below'} the candle before (${up ? 'high' : 'low'} <b class="tab">${fx(f.edge, dp)}</b>). In <b>${(f.n || 0).toLocaleString()}</b> past cases (30 markets, 2009–2026) the next candle finished a gap <b>${f.p}%</b> of the time.</div>
   <div class="sm" style="margin-top:4px">Likely zone <b class="tab">${fx(f.bot, dp)} – ${fx(f.top, dp)}</b> · decided at ${wat(f.closeAt)} WAT${d.tf === 'D' ? ' (Daily close)' : ''}</div>
   ${f.adj ? `<div class="sm mut" style="margin-top:4px">🕯 Adjusted ${f.adj > 0 ? '+' : ''}${f.adj} points (from ${f.p0}%) because candle 2 is a <b>${esc(f.adjWhy)}</b>: a tested effect that repeated on old and new data.</div>` : ''}
   ${f.now ? `<div class="sm" style="margin-top:4px">Right now: ${f.now === 'yes' ? '✅ the forming candle is already making the gap' : `⏳ not yet — price is still near ${fx(f.edge, dp)}`}</div>` : ''}
   <div class="note"><b>Not a trade.</b> It forecasts that a gap will form, not where price goes after. Entering on the forecast alone lost after costs in testing. Use it to get ready, then follow ⚡ → 🎯 as usual.</div></div>`; }
// v1.9.16 🧪 OWNER-ONLY Daily Long/Short TEST card (the server only sends this to the owner)
function testsHtml(d) { if (!d.tests || !d.tests.length) return ''; const dp = d.dp, I = d.testInfo || {}, R = d.testRec || {};
  return d.tests.slice(0, 3).map(t => { const lone = t.type === 'LONE', up = t.d > 0, risk = Math.abs(t.entry - t.sl), L = lotsFor(d.s, t.entry, t.sl), S = lone ? I.LONE : I.FADE, rec = R[t.type] || {};
    const now = d.future.px, mvA = ((now - t.entry) * t.d / (t.atr || risk)).toFixed(2), open = t.st === 'open', res = open ? '' : `<b class="${t.r >= 0 ? 'up' : 'dn'}">${t.st === 'time' ? 'closed on time' : t.st === 'win' ? '✅ closed in profit' : t.st === 'be' ? '🛡 stopped at entry (break-even)' : '❌ closed at a loss'} · ${t.r >= 0 ? '+' : ''}${t.r}R</b> <span class="mut sm">exit ${t.exit}${t.why ? ' · ' + t.why : ''}</span>`;
    const rows = [[`Entry <span class="mut">(Daily open ${watD(t.fillT)})</span>`, `<b>${fx(t.entry, dp)}</b>`], [`⛔ Stop loss <span class="mut">(${lone ? '1.5' : '1'} ATR)</span>`, `<b class="dn">${fx(t.sl, dp)}</b> <span class="mut sm">−1R</span>${t.be ? ' → <b class="up">moved to entry ✅</b>' : ''}`], ...(lone ? [[`🛡 Break-even`, `when price reaches +1R (<b class="tab">${fx(t.entry + t.d * risk, dp)}</b>) the stop moves to entry${t.be ? ' · <b class="up">done</b>' : ''}`]] : []),
      lone ? [`🚪 Exit rule`, `a Daily candle <b>closes ${up ? 'below' : 'above'} ${fx(t.edge, dp)}</b> (back in the gap) · no fixed TP`] : [`🎯 Take profit`, `<b class="up">${fx(t.tp, dp)}</b> <span class="mut sm">+2R</span>`],
      lone ? [`Targets to watch`, `2R <b class="tab">${fx(t.t1, dp)}</b> · 3R <b class="tab">${fx(t.t2, dp)}</b> <span class="mut sm">(avg winner ${S ? '+' + S.avgWin + 'R' : ''})</span>`] : [`Risk : reward`, `1 : 2`],
      [`⏱ Time stop`, `after ${t.maxBars} Daily candles${lone ? ' (≈ 6 weeks)' : ' (≈ 2 weeks)'}`]];
    const lot = L ? `📦 <b>${L.lots.toFixed(2)} lots</b> · loses ≈ <b>${money(L.real)}</b> at the SL${L.over ? ' <span class="dn">(0.01 is above your risk)</span>' : ''} · ${lone ? `+2R ≈ <b class="up">${money(2 * L.perR)}</b> · +3R ≈ <b class="up">${money(3 * L.perR)}</b>` : `TP ≈ <b class="up">+${money(2 * L.perR)}</b>`}<div class="mut sm">${L.c.risk}% of ${money(L.c.acct)} <button class="plbtn" data-lotgs="1">✎ change</button></div>` : '<span class="mut sm">Lot size: needs the USD price of this market</span>';
    const why = lone ? `Candle 2 closed ${t.x} ATR ${up ? 'above' : 'below'} candle 1 while ${/XA/.test(d.s) ? `the US dollar's market-wide strength (${t.sQ}) pointed the OTHER way` : `the market-wide strength of ${d.s.slice(0, 3)} (${t.sB}) vs ${d.s.slice(3)} (${t.sQ}) pointed the OTHER way`} (breadth ${t.breadth}). A move that is this pair's own tends to keep going.`
      : `Ran ${t.run} ATR in 10 Daily candles, volatility ×${t.vol}, and the last candle closed off its extreme. The test trades against the stretch.`;
    const st = lone ? `with the stop to entry at +1R: ${S.n} trades 2009–2026 · <b class="up">+${S.avg}R</b> per trade after costs · losing trades <b>${S.lossPct}%</b> (was ${S.prevLossPct}%) · older 70% +${S.train}R → newest 30% <b>+${S.test}R</b>${t.strong ? ` · ⭐ STRONG gaps (≥ 1 ATR): ${S.strong.n} trades · +${S.strong.avg}R · losing ${S.strong.lossPct}% · newest +${S.strong.test}R (small sample)` : ''} · avg winner +${S.avgWin}R`
      : `${S.n} trades · +${S.avg}R · win ${S.win}% · older +${S.train}R → newest +${S.test}R · <b class="dn">⚠ the same rule loses on 4H (${S.h4}R) and 1H (${S.h1}R): it may be luck</b>`;
    return `<div class="card tstc"><div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">🧪 Owner TEST · ${lone ? 'LONE GAP' : 'DAILY FADE'}${t.strong ? ' <span class="bd str">⭐ STRONG</span>' : ''}</h3><span class="bd ${up ? 'buy' : 'sell'}" style="font-size:13px">${up ? '▲ LONG' : '▼ SHORT'}</span></div>
     <div class="sm" style="margin:6px 0">${open ? `Open · price now <b class="tab">${fx(now, dp)}</b> (<b class="${mvA >= 0 ? 'up' : 'dn'}">${mvA >= 0 ? '+' : ''}${mvA} ATR</b> from entry)${Math.abs(mvA) > 0.8 && Date.now() - t.fillT < 864e5 ? ' · <span class="dn">far from entry now — the test counts the Daily open</span>' : ''}` : res}</div>
     <table class="sm">${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>
     <div class="plots" style="margin-top:8px">${lot}</div>
     <div class="sm" style="margin-top:6px"><b>Why:</b> ${why}</div><div class="sm" style="margin-top:4px"><b>Tested:</b> ${st}</div>
     <div class="sm" style="margin-top:4px"><b>Live record:</b> ${rec.n ? `${rec.n} closed · ${rec.w} won · <b class="${rec.r >= 0 ? 'up' : 'dn'}">${rec.r >= 0 ? '+' : ''}${rec.r}R</b>` : 'none closed yet'}${rec.open ? ` · ${rec.open} open` : ''}</div>
     <div class="note">👑 Owner-only TEST · members never see it · no auto-trade. ${lone ? 'Losses still happen (about half the trades). The stop to entry turns many of them into ~0. Keep the risk small.' : 'Unproven: watch it, do not trust it yet.'}</div></div>`; }).join(''); }
// v1.9.15 zoomable chart (owner: "I can't zoom it"): pinch = zoom · drag = scroll back in time · ＋ − buttons · ⤢ bigger · double-tap = reset
const VW = { n: 60, off: 0, tall: false, key: '' };
function chart(d) {
  const cv = $('#cv'); if (!cv || !d || !d.bars || d.bars.length < 3) return;
  const key = d.s + '|' + d.lane; if (VW.key !== key) { VW.key = key; VW.n = Math.min(60, d.bars.length); VW.off = 0; }
  const all = d.bars, N = all.length; VW.n = Math.round(Math.max(12, Math.min(N, VW.n))); VW.off = Math.round(Math.max(0, Math.min(N - VW.n, VW.off)));
  const end = N - VW.off, bars = all.slice(Math.max(0, end - VW.n), end), live = VW.off === 0;
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = VW.tall ? Math.round(Math.max(380, Math.min(innerHeight * 0.7, 640))) : 300;
  cv.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'); c.scale(dpr, dpr);
  const dp = d.dp, padR = 64, NX = live && d.nextc && d.nextc.ghost && d.nextc.ghost.length ? d.nextc : null, RM = live ? (NX ? 7 : 3) : 0, cw = (W - padR - 6) / (bars.length + RM);   // v1.9.19: empty space right of the newest candle
  let dur = Infinity; for (let i = Math.max(1, N - 12); i < N; i++) dur = Math.min(dur, all[i][0] - all[i - 1][0]);
  let hi = -Infinity, lo = Infinity; for (const b of bars) { hi = Math.max(hi, b[2]); lo = Math.min(lo, b[3]); }
  const TB = live && d.tf === 'D' && d.tests ? d.tests.find(t => t.st === 'open') : null;
  const rg0 = hi - lo, lvl = live && !TB ? d.future.levels.filter(l => l.distA < 2.5 && l.p <= hi + rg0 * .25 && l.p >= lo - rg0 * .25) : []; /* v1.9.19: far lines no longer squash the candles */ for (const l of lvl) { hi = Math.max(hi, l.p); lo = Math.min(lo, l.p); }   // v1.9.16: Future Map lines hidden while the TEST box is drawn (less clutter)
  if (TB) for (const p of [TB.entry, TB.sl, TB.type === 'LONE' ? TB.t1 : TB.tp]) { hi = Math.max(hi, p); lo = Math.min(lo, p); }
  const PJ = live ? d.proj : null; if (PJ) { hi = Math.max(hi, PJ.top); lo = Math.min(lo, PJ.bot); }
  if (live) for (const z of d.gaps) if (z.setup && z.st === 'setup' && !z.result && !z.skip) { const S = z.setup; hi = Math.max(hi, S.tp, S.sl, S.entry); lo = Math.min(lo, S.tp, S.sl, S.entry); }   // v1.9.21 the whole LONG/SHORT box fits
  if (NX) for (const g of NX.ghost) { hi = Math.max(hi, g.hi); lo = Math.min(lo, g.lo); }   // v1.9.20
  const pad = (hi - lo) * 0.06 || hi * 0.001; hi += pad; lo -= pad; const Y = p => 8 + (hi - p) / (hi - lo) * (H - 16), X = i => 3 + i * cw + cw / 2;
  const t0 = bars[0][0], tEnd = bars[bars.length - 1][0] + dur, idxOf = t => { for (let i = 0; i < bars.length; i++) if (bars[i][0] >= t) return i; return bars.length; };
  c.strokeStyle = '#141418'; c.lineWidth = 1; for (let k = 0; k <= 4; k++) { const yy = 8 + k * (H - 16) / 4; c.beginPath(); c.moveTo(0, yy); c.lineTo(W - padR, yy); c.stroke(); c.fillStyle = '#55555e'; c.font = '10px sans-serif'; c.fillText((hi - k * (hi - lo) / 4).toFixed(dp), W - padR + 4, yy + 3); }
  for (const z of d.gaps) {
    if (z.tc > tEnd + dur || (z.invAt && z.invAt < t0)) continue;   // gap is outside the part of the chart you are looking at
    const tcI = z.tc < t0 ? 0 : idxOf(z.tc) - 1, x0 = z.tc < t0 ? 0 : Math.max(0, X(Math.max(0, tcI - 2)) - cw / 2), x1 = z.invAt && z.invAt <= tEnd ? X(Math.min(bars.length - 1, idxOf(z.invAt))) : W - padR, y0 = Y(z.top), y1 = Y(z.bot);
    const used0 = z.st === 'invalid' || z.st === 'done', col = used0 ? '120,120,130' : z.d > 0 ? '59,158,255' : '255,77,79'; c.fillStyle = `rgba(${col},${used0 ? .10 : z.st === 'touched' || z.st === 'setup' ? .28 : .17})`; c.fillRect(x0, y0, x1 - x0, Math.max(1, y1 - y0));
    c.strokeStyle = `rgba(${col},.8)`; c.setLineDash(z.kind === 'iFVG' ? [4, 3] : []); c.strokeRect(x0, y0, x1 - x0, Math.max(1, y1 - y0)); c.setLineDash([]);
    if (z.st !== 'invalid') { c.fillStyle = `rgb(${col})`; c.font = 'bold 9px sans-serif'; c.fillText(z.st === 'done' ? `${z.result === 'win' ? '✅ TP' : z.result === 'loss' ? '❌ SL' : '⏱'} used` : `${z.kind} ${z.grade}`, x0 + 3, y0 - 2 < 10 ? y1 + 10 : y0 - 2); }
  }
  if (d.forming && live) { const f = d.forming, x0 = X(bars.length - 3) - cw / 2; c.fillStyle = 'rgba(212,175,55,.18)'; c.fillRect(x0, Y(f.top), W - padR - x0, Y(f.bot) - Y(f.top)); c.strokeStyle = '#d4af37'; c.setLineDash([2, 2]); c.strokeRect(x0, Y(f.top), W - padR - x0, Y(f.bot) - Y(f.top)); c.setLineDash([]); c.fillStyle = '#f3d77a'; c.font = 'bold 10px sans-serif'; c.fillText('⚡ forming', x0 + 3, Y(f.top) - 3 < 10 ? Y(f.bot) + 11 : Y(f.top) - 3); }
  const LBL = [];   // v1.9.16 box labels are drawn after the candles, on a dark backing, so nothing hides them
  let OPN = false; {   // v1.9.21 📐 LONG / SHORT box on every 🎯 setup: entry (white), TP (blue side), SL (red side), lot, time stop · finished ones faded with ✅/❌
    const SUx = t => { if (t < t0) return 0; let i = idxOf(t); if (i >= bars.length || bars[i][0] > t) i--; return Math.max(0, X(Math.max(0, i)) - cw / 2); };
    OPN = d.gaps.some(z => z.setup && !z.skip && z.st === 'setup' && !z.result && z.setup.t <= tEnd); let doneLbl = OPN; const doneSorted = d.gaps.filter(z => z.setup && z.result).sort((a, b) => b.setup.outT - a.setup.outT);
    for (const z of d.gaps) { const S = z.setup; if (!S || z.skip) continue; const open = z.st === 'setup' && !z.result; if (!open && !(S.outT && S.outT >= t0 && S.t <= tEnd)) continue; if (open && S.t > tEnd) continue;
      const x0 = SUx(S.t), x1 = open ? W - padR : Math.min(W - padR, Math.max(x0 + 6, SUx(S.outT) + cw)); if (x0 >= W - padR - 4) continue;
      const ye = Y(S.entry), ys = Y(S.sl), yt = Y(S.tp), up = z.d > 0, hl = y => { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); };
      c.globalAlpha = open ? 1 : .5; c.fillStyle = 'rgba(59,158,255,.20)'; c.fillRect(x0, Math.min(ye, yt), x1 - x0, Math.abs(yt - ye)); c.fillStyle = 'rgba(255,77,79,.22)'; c.fillRect(x0, Math.min(ye, ys), x1 - x0, Math.abs(ys - ye));
      c.lineWidth = 1.3; c.strokeStyle = '#e5e5e5'; hl(ye); c.strokeStyle = '#ff4d4f'; hl(ys); c.strokeStyle = '#3b9eff'; hl(yt); c.lineWidth = 1; c.globalAlpha = 1;
      const lx = Math.max(2, Math.min(x0 + 3, W - padR - 190)), Lt = lotsFor(d.s, S.entry, S.sl);
      if (open) LBL.push(['#fff', `${up ? '▲ LONG' : '▼ SHORT'} · entry ${fx(S.entry, dp)}${Lt ? ' · ' + Lt.lots + ' lot' : ''}`, lx, ye + (up ? 12 : -4)], ['#8cc8ff', `TP ${fx(S.tp, dp)} · +1R`, lx, yt + (up ? -4 : 12)], ['#ff8a8b', `SL ${fx(S.sl, dp)} · −1R · time stop ${watD(S.until)}`, lx, ys + (up ? 12 : -4)]);
      else if (!doneLbl && z === doneSorted[0]) { doneLbl = true; const win = z.result === 'win'; LBL.push([win ? '#86efac' : '#ff8a8b', `${up ? '▲ LONG' : '▼ SHORT'} ${win ? '✅ TP hit' : z.result === 'loss' ? '❌ SL hit' : '⏱ time stop'}`, lx, win ? yt + (up ? -4 : 12) : ys + (up ? 12 : -4)]); } } }
  if (PJ) { const hasF = bars.length && bars[bars.length - 1][5], i1 = Math.max(0, bars.length - (hasF ? 3 : 2)), x0 = X(i1) - cw / 2, xe = W - padR, y0 = Y(PJ.top), y1 = Y(PJ.bot);
    c.fillStyle = 'rgba(167,139,250,.16)'; c.fillRect(x0, y0, xe - x0, Math.max(2, y1 - y0)); c.strokeStyle = '#a78bfa'; c.setLineDash([5, 3]); c.strokeRect(x0, y0, xe - x0, Math.max(2, y1 - y0)); c.setLineDash([]);
    c.font = 'bold 10px sans-serif'; const tx = `🔭 gap next candle ${PJ.p}%`, tw = c.measureText(tx).width; LBL.push(['#c4b5fd', tx, Math.max(2, xe - tw - 4), PJ.d > 0 ? y0 - 4 : y1 + 11]); }
  if (TB) { let k = bars.findIndex(b => b[0] >= TB.fillT); if (k < 0) k = bars.length - 1; const x0 = X(k) - cw / 2, xe = W - padR, ye = Y(TB.entry), ys = Y(TB.sl), tgt = TB.type === 'LONE' ? TB.t1 : TB.tp, yt = Y(tgt);
    if (TB.be) LBL.push(['#86efac', '🛡 SL moved to entry (break-even)', Math.max(2, Math.min(x0 + 3, xe - 170)), ye + (TB.d > 0 ? -16 : 24)]);
    c.fillStyle = 'rgba(59,158,255,.17)'; c.fillRect(x0, Math.min(ye, yt), xe - x0, Math.abs(yt - ye)); c.fillStyle = 'rgba(255,77,79,.19)'; c.fillRect(x0, Math.min(ye, ys), xe - x0, Math.abs(ys - ye));
    c.lineWidth = 1.4; c.strokeStyle = '#e5e5e5'; c.beginPath(); c.moveTo(x0, ye); c.lineTo(xe, ye); c.stroke(); c.strokeStyle = '#ff4d4f'; c.beginPath(); c.moveTo(x0, ys); c.lineTo(xe, ys); c.stroke(); c.strokeStyle = '#3b9eff'; c.beginPath(); c.moveTo(x0, yt); c.lineTo(xe, yt); c.stroke();
    if (TB.type === 'LONE') { const y3 = Y(TB.t2); if (y3 > 6 && y3 < H - 6) { c.setLineDash([2, 3]); c.beginPath(); c.moveTo(x0, y3); c.lineTo(xe, y3); c.stroke(); c.setLineDash([]); } const yx = Y(TB.edge); c.strokeStyle = '#d4af37'; c.setLineDash([6, 3]); c.beginPath(); c.moveTo(x0, yx); c.lineTo(xe, yx); c.stroke(); c.setLineDash([]); }
    c.lineWidth = 1; const lx = Math.max(2, Math.min(x0 + 3, xe - 150)), side = TB.d > 0 ? '▲ LONG' : '▼ SHORT';
    LBL.push(['#fff', `🧪 ${side} TEST · entry ${TB.entry}`, lx, ye + (TB.d > 0 ? 12 : -4)], ['#ff8a8b', `SL ${TB.sl} · −1R`, lx, ys + (TB.d > 0 ? 12 : -4)], ['#8cc8ff', TB.type === 'LONE' ? `2R ${TB.t1}` : `TP ${TB.tp} · +2R`, lx, yt + (TB.d > 0 ? -4 : 12)]);
    if (TB.type === 'LONE') LBL.push(['#d4af37', `exit if a Daily closes ${TB.d > 0 ? 'below' : 'above'} ${TB.edge}`, lx, Y(TB.edge) + (TB.d > 0 ? -4 : 12)]); }
  bars.forEach((b, i) => { const up = b[4] >= b[1], col = up ? '#3b9eff' : '#ff4d4f'; c.strokeStyle = col; c.fillStyle = col; c.globalAlpha = 1; /* v1.9.19: the live candle is solid */ c.beginPath(); c.moveTo(X(i), Y(b[2])); c.lineTo(X(i), Y(b[3])); c.stroke();
    const yo = Y(Math.max(b[1], b[4])), yc = Y(Math.min(b[1], b[4])); c.fillRect(X(i) - Math.max(1, cw * .35), yo, Math.max(2, cw * .7), Math.max(1, yc - yo)); c.globalAlpha = 1;
    if (b[5]) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.setLineDash([2, 2]); c.strokeRect(X(i) - Math.max(1, cw * .35) - 2, yo - 2, Math.max(2, cw * .7) + 4, Math.max(1, yc - yo) + 4); c.setLineDash([]); if (cw >= 9) { c.fillStyle = '#d4af37'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText('NOW', X(i), Math.min(H - 3, Y(b[3]) + 11)); c.textAlign = 'left'; } } });
  const NXY = []; if (NX) {   // v1.9.20 👻 ghost candles (size only, grey = no direction) + the nearest "if it closes here" pattern lines
    const n0 = bars.length, w2 = Math.max(1, cw * .32);
    NX.ghost.forEach((g, k) => { const x = X(n0 + k); c.strokeStyle = 'rgba(215,215,225,.6)'; c.setLineDash([2, 2]); c.beginPath(); c.moveTo(x, Y(g.hi)); c.lineTo(x, Y(g.lo)); c.stroke();
      const y1 = Y(g.b2), y2 = Y(g.b1); c.setLineDash([]); c.fillStyle = 'rgba(215,215,225,.22)'; c.fillRect(x - w2, y1, w2 * 2, Math.max(1, y2 - y1)); c.strokeStyle = 'rgba(225,225,235,.7)'; c.strokeRect(x - w2, y1, w2 * 2, Math.max(1, y2 - y1)); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x - w2, Y(g.mid) - .5, w2 * 2, 1); });
    const gx = Math.max(2, Math.min(X(n0) - cw / 2, W - padR - 118)); const gy = Math.max(22, Y(NX.ghost[NX.ghost.length - 1].hi) - 5); NXY.push(gy - 4); LBL.push(['#d0d0d8', '👻 next 5 · size only', gx, gy]);
    const lv2 = p => p.up ? p.lo : p.down ? p.hi : (p.lo + p.hi) / 2, cand = OPN ? [] : (NX.pats || []).filter(p => p.dir && !p.now), pick = [cand.find(p => p.dir > 0 && p.up) || cand.find(p => p.dir > 0), cand.find(p => p.dir < 0 && p.down) || cand.find(p => p.dir < 0)].filter(Boolean);
    const xs = X(n0 - 1) - cw / 2;
    for (const p of pick) { const pr = lv2(p), yy = Y(pr); if (yy < 12 || yy > H - 12) continue; c.strokeStyle = p.dir > 0 ? 'rgba(59,158,255,.85)' : 'rgba(255,77,79,.85)'; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(xs, yy); c.lineTo(W - padR, yy); c.stroke(); c.setLineDash([]);
      NXY.push(yy + (p.dir > 0 ? -7 : 7)); c.font = 'bold 10px sans-serif'; const tx = `${p.up ? 'close ≥' : p.down ? 'close ≤' : 'close ≈'} ${pr.toFixed(dp)} → ${p.name.slice(0, 20)}`, tw = c.measureText(tx).width; LBL.push([p.dir > 0 ? '#8cc8ff' : '#ff8a8b', tx, Math.max(2, W - padR - tw - 4), yy + (p.dir > 0 ? -3 : 11)]); } }
  if (d.fakeC) { const m = {}; for (const [t, fk, nw] of d.fakeC) m[t] = [fk, nw];   // v1.9.18 ⚠ fake candles greyed out · 📰 news candles
    bars.forEach((b, i) => { const q = m[b[0]]; if (!q || b[5]) return; const [fk, nw] = q, x = X(i), w2 = Math.max(1.5, cw * .45), yh = Y(b[2]) - 1, yl = Y(b[3]) + 1;
      if (fk && fk.length) { c.fillStyle = 'rgba(10,10,12,.66)'; c.fillRect(x - w2, yh, w2 * 2, yl - yh); c.strokeStyle = '#9a9aa4'; c.setLineDash([2, 2]); c.strokeRect(x - w2, yh, w2 * 2, yl - yh); c.setLineDash([]);
        if (cw >= 7) { c.fillStyle = '#b4b4bc'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText('✕', x, H - 3); c.textAlign = 'left'; } }
      if (nw) { c.strokeStyle = 'rgba(250,204,21,.35)'; c.setLineDash([1, 3]); c.beginPath(); c.moveTo(x, 14); c.lineTo(x, H - 4); c.stroke(); c.setLineDash([]); c.font = '9px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#facc15'; c.fillText('📰', x, 11); c.textAlign = 'left'; } }); }
  if (live && d.news && d.news.cal) { const nx = d.news.cal.find(e => e.imp === 'High' && e.t > Date.now() - 30 * 60e3); if (nx) { const mn = Math.round((nx.t - Date.now()) / 60e3); if (mn < 6 * 60) LBL.push(['#facc15', mn > 0 ? `📰 ${nx.c} ${nx.title.slice(0, 28)} in ${mn >= 60 ? Math.floor(mn / 60) + 'h ' + (mn % 60) + 'm' : mn + ' min'}` : `🔴 ${nx.c} ${nx.title.slice(0, 28)} LIVE`, 4, 24]); } }
  if (d.cpats) { const m = {}; for (const [t, ks] of d.cpats) m[t] = ks; const big = cw >= 7; c.font = 'bold 8px sans-serif'; c.textAlign = 'center';   // letters when zoomed in, dots when zoomed out
    bars.forEach((b, i) => { const ks = m[b[0]]; if (!ks || b[5]) return; const S = d.cstats || {}, k = ks.find(q => S[q] && S[q].dir) || ks[0], dir = S[k] ? S[k].dir : 0, code = CPC[k] || '';
      if (!big && !dir) return; c.fillStyle = dir > 0 ? '#7cc4ff' : dir < 0 ? '#ff9a9b' : '#8a8a94'; const y = dir > 0 ? Math.min(H - 4, Y(b[3]) + (big ? 10 : 5)) : Math.max(big ? 9 : 4, Y(b[2]) - (big ? 3 : 5));
      if (big) c.fillText(code, X(i), y); else { c.beginPath(); c.arc(X(i), y, 1.8, 0, 7); c.fill(); } });
    c.textAlign = 'left'; }
  c.font = 'bold 10px sans-serif'; const PL = []; for (const [col, tx, x, y0] of LBL) { const w = c.measureText(tx).width; let y = y0; for (const dy of [0, 13, -13, 26, -26, 39]) { const yy = Math.max(11, Math.min(H - 4, y0 + dy)); if (!PL.some(r => x < r[0] + r[2] + 2 && r[0] < x + w + 2 && Math.abs(r[1] - yy) < 13)) { y = yy; break; } } PL.push([x, y, w]); c.fillStyle = 'rgba(0,0,0,.72)'; c.fillRect(x - 2, y - 10, w + 4, 13); c.fillStyle = col; c.fillText(tx, x, y); }   // v1.9.21 labels never cover each other
  const used = [Y(d.future.px), ...NXY, ...PL.filter(r => r[0] < W * .55 && r[0] + r[2] > W * .55 - 32).map(r => r[1] - 4)];   // v1.9.20 Future Map % labels skip the projected-candle labels
  for (const l of lvl.slice().sort((a, b) => a.distA - b.distA)) { const yy = Y(l.p); c.strokeStyle = 'rgba(212,175,55,.55)'; c.setLineDash([1, 3]); c.beginPath(); c.moveTo(W * 0.55, yy); c.lineTo(W - padR, yy); c.stroke(); c.setLineDash([]);
    if (used.some(u => Math.abs(u - yy) < 12)) continue; used.push(yy); c.fillStyle = '#d4af37'; c.font = 'bold 10px sans-serif'; c.fillText(l.p2 + '%', W * 0.55 - 30, yy + 3); }
  const lb = bars[bars.length - 1], px = live && lb && lb[5] ? lb[4] : d.future.px;   // v1.9.19: price line = the live candle's price
  if (px > hi || px < lo) { c.fillStyle = '#d4af37'; c.font = 'bold 10px sans-serif'; const tx = (px > hi ? '▲ ' : '▼ ') + 'price ' + px.toFixed(dp) + (px > hi ? ' (above)' : ' (below)'); c.fillText(tx, W - padR - c.measureText(tx).width - 4, px > hi ? 20 : H - 18); }
  if (px <= hi && px >= lo) { const py = Y(px); c.strokeStyle = '#fff'; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(0, py); c.lineTo(W - padR, py); c.stroke(); c.setLineDash([]); c.fillStyle = '#d4af37'; c.fillRect(W - padR, py - 8, padR, 16); c.fillStyle = '#000'; c.font = 'bold 10px sans-serif'; c.fillText(px.toFixed(dp), W - padR + 4, py + 3.5); }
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
