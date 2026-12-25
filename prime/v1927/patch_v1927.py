# Prime v1.9.27 (Nov 14) · owner: "Do all and can you create another folder on it"
#  1 📰 NEWS IMPACT tags (live): every headline shows which markets it hits, which way (▲/▼) and how strong (🔥 HIGH / MED / LOW).
#    Shown on the News feed, the breaking banner, every market's live-news box, signal cards + details, and PRIME X open trades.
#    It is a keyword read of the headline (display only, never a signal, no rule change).
#    🔥 HIGH wire headlines also send a push alert: max 4 a day, at least 60 min apart (owner can switch off: settings.newsImpactPush=false).
#  2 🔑 KEY LEVELS: new section ("another folder") in ☰ menu: OHP · OLP · FVG · Order Block · Rejection Block on D/H4/H1,
#    chart + level list + "price at a level now" across all markets + the honest 17-year test result (research/levels/RESULTS.md).
#    Display only. Members: new owner switch "🔑 Key Levels" (included in Unlock all).
# Chain: bash unpack_local.sh builds/v1926.js && python3 v1927/patch_v1927.py
import shutil
R = '/home/user/prime/app/src/'
V = '/home/user/prime/v1927/'
def rep(f, a, b, n=1):
    p = R + f; s = open(p, encoding='utf8').read(); c = s.count(a)
    assert c == n, f'{f}: expected {n} got {c}: {a[:90]}'
    open(p, 'w', encoding='utf8').write(s.replace(a, b))

# ── 1 news.js: impact()
N = 'lib/news.js'
rep(N, "async function gdelt() {", r"""// v1.9.27 📰 NEWS IMPACT: which markets a headline hits, which way, how strong. Keyword read of the headline: display only, never a signal.
const BIG = ['rate decision', 'rate hike', 'rate cut', 'hikes rates', 'cuts rates', 'raises rates', 'cpi', 'inflation', 'payrolls', 'nonfarm', 'gdp', 'retail sales', 'intervention', 'intervene', 'war', 'missile', 'attack', 'invasion', 'default', 'emergency', 'hack', 'hacked', 'sanctions', 'tariff', 'tariffs', 'opec', 'ceasefire', 'resigns', 'bankrupt', 'record high', 'record low', 'crash', 'plunge', 'plunges', 'surge', 'surges', 'soar', 'soars', 'tumble', 'tumbles', 'hormuz'];
const STK = ['NVDA', 'AAPL', 'TSLA', 'MSFT', 'AMZN', 'META', 'GOOGL', 'AMD', 'NFLX'];
const KEEP = [...CUR, 'GOLD', 'SILVER', 'OIL', 'NATGAS', 'STOCKS', 'CRYPTO', 'BTC', 'ETH'];
function impact(it) {
  const e = {};
  for (const [k, v] of Object.entries(it.effects || {})) { const kk = STK.includes(k) ? 'STOCKS' : k === 'COIN' ? 'CRYPTO' : k; if (!KEEP.includes(kk)) continue; e[kk] = (e[kk] || 0) + (STK.includes(k) ? v * 0.5 : v); }
  const txt = ' ' + String(it.title || '').toLowerCase() + ' ', big = BIG.some(w => has(txt, w));
  const srt = Object.entries(e).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); let m = srt.filter(([, v]) => Math.abs(v) >= 1).slice(0, 4); if (!m.length) m = srt.filter(([, v]) => Math.abs(v) >= 0.5).slice(0, 2);
  const mx = m.length ? Math.abs(m[0][1]) : 0;
  if (!m.length && it.moving) m = (it.ents || []).map(k => (STK.includes(k) ? 'STOCKS' : k)).filter((k, i, a) => KEEP.includes(k) && a.indexOf(k) === i).slice(0, 3).map(k => [k, 0]);
  if (!m.length) return null;
  const sc = mx + (big ? 1 : 0) + (it.fast || it.cat === 'wire' || it.cat === 'cb' ? 0.5 : 0);
  const s = sc >= 2.5 && (mx >= 1 || big) ? 'HIGH' : sc >= 1.5 ? 'MED' : 'LOW';
  const ee = {}; for (const [k, v] of Object.entries(e)) if (v) ee[k] = +v.toFixed(2);
  return { s, m: m.map(([k, v]) => [k, v > 0 ? 1 : v < 0 ? -1 : 0]), e: ee };
}
async function gdelt() {""")
rep(N, "      out.push({ ...it, ...sc, moving, breaking: moving && Date.now() - it.t < 90 * 60e3 });",
       "      const o = { ...it, ...sc, moving, breaking: moving && Date.now() - it.t < 90 * 60e3 }; o.imp = impact(o); out.push(o);   // v1.9.27")
rep(N, "      all.push({ ...it, ...sc, moving, breaking: moving && (it.cat === 'wire' || it.cat === 'cb') && Date.now() - it.t < 90 * 60e3 });",
       "      const o = { ...it, ...sc, moving, breaking: moving && (it.cat === 'wire' || it.cat === 'cb') && Date.now() - it.t < 90 * 60e3 }; o.imp = impact(o); all.push(o);   // v1.9.27")
rep(N, "module.exports = { FEEDS, FAST,", "module.exports = { impact, FEEDS, FAST,")

# ── 2 server.js: big-news push · Key Levels API · member gate
S = 'server.js'
rep(S, "    news.items = [...add, ...news.items].sort((a, b) => b.t - a.t).slice(0, 600); news.entities = News.entityScores(news.items); news.at = Date.now();\n",
       "    news.items = [...add, ...news.items].sort((a, b) => b.t - a.t).slice(0, 600); news.entities = News.entityScores(news.items); news.at = Date.now();\n    try { nimpPush(add); } catch (e) { console.error('[news impact push]', e.message); }   // v1.9.27\n")
rep(S, "setInterval(mergeFast, 60e3); setTimeout(mergeFast, 25e3);", r"""setInterval(mergeFast, 60e3); setTimeout(mergeFast, 25e3);
// v1.9.27 📰 big-news alert: 🔥 HIGH-impact wire headlines only · max 4 a day · at least 60 min apart · a heads-up, never a signal
let NIMP = load('news-impact-push.json', { day: '', n: 0, last: 0, keys: [] });
const NIMP_NAME = { GOLD: 'Gold', SILVER: 'Silver', OIL: 'Oil', NATGAS: 'Gas', STOCKS: 'Stocks', CRYPTO: 'Crypto' };
function nimpPush(add) {
  if (settings.newsImpactPush === false) return;
  const now = Date.now(), day = dayKey(now); if (NIMP.day !== day) NIMP = { day, n: 0, last: NIMP.last || 0, keys: NIMP.keys || [] };
  if (NIMP.n >= 4 || now - NIMP.last < 60 * 60e3) return;
  const x = add.filter(x => x.fast && x.imp && x.imp.s === 'HIGH' && x.imp.m.some(m => m[1]) && now - x.t < 15 * 60e3 && x.t <= now + 60e3 && !NIMP.keys.includes(nKey(x.title))).sort((a, b) => b.t - a.t)[0]; if (!x) return;
  NIMP.n++; NIMP.last = now; NIMP.keys = [nKey(x.title), ...(NIMP.keys || [])].slice(0, 60); save('news-impact-push.json', NIMP);
  const tags = x.imp.m.filter(m => m[1]).map(([k, d]) => (NIMP_NAME[k] || k) + (d > 0 ? ' ▲' : ' ▼')).join(' · ');
  Push.sendPlus({ nimp: true, id: 'nimp-' + now, title: '📰 HIGH-IMPACT NEWS · ' + tags, body: String(x.title).slice(0, 180) + ' (' + (x.source || '') + ') · News read, not a signal.', p: 4 }).catch(() => {});
}
// v1.9.27 🔑 KEY LEVELS (OHP · OLP · FVG · Order Block · Rejection Block) · display only, same rules as research/levels
const KL = require('./lib/keylevels'), KLC = {};
const klSrc = (st, tf) => (tf === 'D' ? st.d1 : tf === 'H4' ? st.h4 : st.h1);
function keysPayload(url) {
  const q = url.searchParams.get('tf'), tf = ['D', 'H4', 'H1'].includes(q) ? q : 'D', now = Date.now();
  if (url.pathname === '/api/keys/scan') {
    const c = KLC[tf]; if (c && now - c.at < 60e3) return c.v;
    const rows = [];
    for (const a of ON()) { const st = S[a.sym]; if (!st || st.syn || a.src === 'deriv') continue; let r = null; try { r = KL.detect(klSrc(st, tf), tf, now, priceOf(a.sym)); } catch (e) { r = null; } if (!r) continue;
      for (const z of r.levels) if (z.dist <= 0.25) rows.push({ sym: a.sym, dp: a.dp, k: z.k, d: z.d, st: z.st, dist: z.dist, top: z.top, bot: z.bot, lvl: z.lvl, h: z.h }); }
    rows.sort((x, y) => x.dist - y.dist || x.sym.localeCompare(y.sym));
    const v = { tf, at: now, rows: rows.slice(0, 80), honest: KL.HONEST }; KLC[tf] = { at: now, v }; return v;
  }
  const sym = url.searchParams.get('s'), a = MARKETS.find(m => m.sym === sym), st = a && S[a.sym];
  if (!a || !st) return { error: 'Unknown market', honest: KL.HONEST };
  if (st.syn || a.src === 'deriv') return { sym, error: 'Key Levels are for forex, metals, oil and crypto (synthetics are watch-only).', honest: KL.HONEST };
  let r = null; try { r = KL.detect(klSrc(st, tf), tf, now, priceOf(sym)); } catch (e) { r = null; }
  if (!r) return { sym, dp: a.dp, error: 'Candles for ' + sym + ' are still loading. Try again in a minute.', honest: KL.HONEST };
  return { sym, name: a.name, dp: a.dp, ...r, honest: KL.HONEST };
}""")
rep(S, "    if (url.pathname === '/api/news') return send(res, 200, newsPayload());",
       "    if (url.pathname === '/api/news') return send(res, 200, newsPayload());\n    if (url.pathname === '/api/keys' || url.pathname === '/api/keys/scan') return req.who === 'owner' || req.who === 'member' ? send(res, 200, keysPayload(url)) : send(res, 403, { error: 'Locked', locked: 'keys' });   // v1.9.27")
rep(S, "  if (p === '/api/edge' && !MB.has(m, 'edge')) {",
       "  if (p.startsWith('/api/keys') && !MB.has(m, 'keys')) { send(res, 403, { error: '🔒 Key Levels are locked by the owner', locked: 'keys' }); return true; }   // v1.9.27\n  if (p === '/api/edge' && !MB.has(m, 'edge')) {")
shutil.copy(V + 'keylevels.js', R + 'lib/keylevels.js')

# ── 3 members.js: new owner switch
rep('lib/members.js', "  { k: 'edge', label: '💠 PRIME X Edge Stack', open: false },",
    "  { k: 'edge', label: '💠 PRIME X Edge Stack', open: false },\n  { k: 'keys', label: '🔑 Key Levels', open: false },   // v1.9.27 display-only levels (in \"Unlock all\")")

# ── 4 push: ntfy + service worker
rep('lib/push.js', "  if (i.edge) return { t: i.title, b: i.body, tags: 'gem', p: i.p || 4 };",
    "  if (i.edge) return { t: i.title, b: i.body, tags: 'gem', p: i.p || 4 };\n  if (i.nimp) return { t: i.title, b: i.body, tags: 'newspaper', p: i.p || 4 };   // v1.9.27 high-impact news")
rep('public/sw.js', "      else if (s && s.edge) {", "      else if (s && s.nimp) { title = s.title || '📰 High-impact news'; body = s.body || ''; tag = s.id || 'nimp'; url = '/?tab=news'; }   // v1.9.27\n      else if (s && s.edge) {")
rep('public/sw.js', "const CACHE = 'sentinel-fxprime-v1-9-26-btc';", "const CACHE = 'sentinel-fxprime-v1-9-27-keys';")

# ── 5 app.js: impact helpers + where they show
A = 'public/app.js'
rep(A, "const nIn = m => m >= 60 ?", r"""/* v1.9.27 📰 NEWS IMPACT tags: which markets a headline hits, which way, how strong (keyword read of the headline, not a signal) */
const NIMN = { GOLD: 'Gold', SILVER: 'Silver', OIL: 'Oil', NATGAS: 'Gas', STOCKS: 'Stocks', CRYPTO: 'Crypto' };
function impOn(sym, e) { if (!e) return 0; sym = String(sym || ''); const g = k => e[k] || 0, cc = ccyOfSym(sym), ent = entOfSym(sym);
  if (/^XAU/.test(sym)) return g('GOLD') - 0.5 * g('USD'); if (/^XAG/.test(sym)) return (g('SILVER') || 0.6 * g('GOLD')) - 0.5 * g('USD');
  if (/^(BTC|ETH)/.test(sym)) return g(sym.slice(0, 3)) + 0.6 * g('CRYPTO') - 0.15 * g('USD');
  if (ent === 'OIL' || ent === 'NATGAS') return g(ent) - 0.4 * g('USD'); if (ent === 'STOCKS') return g('STOCKS');
  if (cc.length === 2) return g(cc[0]) - g(cc[1]); return 0; }
function impTag(x, sym) { const I = x && x.imp; if (!I || !I.m) return '';
  const col = I.s === 'HIGH' ? '#ff4d4f' : I.s === 'MED' ? '#f59e0b' : '#8a8a94'; let mk;
  if (sym) { const v = impOn(sym, I.e); if (!v) return ''; mk = `<b style="color:${v > 0 ? '#3b9eff' : '#ff4d4f'}">${esc(sym)} ${v > 0 ? '▲' : '▼'}</b>`; }
  else mk = I.m.map(([k, d]) => `<b style="color:${d > 0 ? '#3b9eff' : d < 0 ? '#ff4d4f' : '#c9c9cf'}">${esc(NIMN[k] || k)} ${d > 0 ? '▲' : d < 0 ? '▼' : '⚡'}</b>`).join(' ');
  return `<div class="nimp" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:11px;margin-top:3px"><span style="border:1px solid ${col};color:${col};border-radius:5px;padding:0 5px;font-weight:800;font-size:10px">${I.s === 'HIGH' ? '🔥 HIGH' : I.s === 'MED' ? 'MEDIUM' : 'LOW'}</span>${mk}</div>`; }
function impSum(sym, hrs) { if (!N || !N.items) return null; const now = Date.now(); let up = 0, dn = 0, hi = 0;
  for (const x of N.items) { if (!x.imp || now - x.t > (hrs || 6) * 3600e3) continue; const v = impOn(sym, x.imp.e); if (!v) continue; const w = x.imp.s === 'HIGH' ? 3 : x.imp.s === 'MED' ? 2 : 1; if (v > 0) up += w; else dn += w; if (x.imp.s === 'HIGH') hi++; }
  if (!up && !dn) return null; return { up, dn, hi, d: up > dn * 1.5 ? 1 : dn > up * 1.5 ? -1 : 0 }; }
function impLine(sym, side) { const s = impSum(sym, 6); if (!s) return ''; const t = s.d > 0 ? `pushing ${esc(sym)} ▲ UP` : s.d < 0 ? `pushing ${esc(sym)} ▼ DOWN` : 'mixed';
  const vs = side && s.d ? (s.d === side ? ' · ✅ same way as this trade' : ' · ⚠️ AGAINST this trade') : '';
  return `<div class="nimpL" style="font-size:11.5px;margin-top:5px;color:#c9c9cf;text-align:left">📰 News impact, last 6h: <b style="color:${s.d > 0 ? '#3b9eff' : s.d < 0 ? '#ff4d4f' : '#d4af37'}">${t}</b>${s.hi ? ` · ${s.hi} 🔥 high` : ''}${vs} <span style="color:#6b6b74">(headline read, not a signal)</span></div>`; }
const nIn = m => m >= 60 ?""")
# News feed: tag under every headline
rep(A, "${x.ents && x.ents.length ? ' · ' + esc(x.ents.slice(0, 3).join(', ')) : ''}</div></div>`).join('') || '<div class=\"empty\">No headlines in this filter right now.</div>'}</div>`;",
       "${x.ents && x.ents.length ? ' · ' + esc(x.ents.slice(0, 3).join(', ')) : ''}</div>${impTag(x)}</div>`).join('') || '<div class=\"empty\">No headlines in this filter right now.</div>'}</div>`;")
rep(A, "<button data-v=\"breaking\" class=\"${newsF === 'breaking' ? 'on' : ''}\">🔴 Breaking</button></div>",
       "<button data-v=\"breaking\" class=\"${newsF === 'breaking' ? 'on' : ''}\">🔴 Breaking</button><button data-v=\"high\" class=\"${newsF === 'high' ? 'on' : ''}\">🔥 High impact</button></div>")
rep(A, "const items = N.items.filter(x => newsF === 'all' ? true : newsF === 'moving' ? x.moving : x.breaking);",
       "const items = N.items.filter(x => newsF === 'all' ? true : newsF === 'moving' ? x.moving : newsF === 'high' ? x.imp && x.imp.s === 'HIGH' : x.breaking);   // v1.9.27")
# market / signal live-news box
rep(A, "<div style=\"color:#d4af37;font-weight:800;font-size:12.5px;letter-spacing:.04em\">📰 LIVE NEWS · ${esc(sym)}</div>",
       "<div style=\"color:#d4af37;font-weight:800;font-size:12.5px;letter-spacing:.04em\">📰 LIVE NEWS · ${esc(sym)}</div>${impLine(sym)}")
rep(A, "<div style=\"color:#8a8a94;font-size:11px\">${esc(x.source || '')} · ${nAgo(x.t)} ago</div></div>`).join('') || '<div style=\"font-size:12px;color:#8a8a94;padding:4px 0\">No headlines for this market right now.</div>'}",
       "<div style=\"color:#8a8a94;font-size:11px\">${esc(x.source || '')} · ${nAgo(x.t)} ago</div>${impTag(x, sym)}</div>`).join('') || '<div style=\"font-size:12px;color:#8a8a94;padding:4px 0\">No headlines for this market right now.</div>'}")
# breaking banner
rep(A, "<b style=\"color:#ff4d4f;font-size:11px;letter-spacing:.06em\">🔴 BREAKING · ${esc(b.source || '')}</b><div style=\"margin-top:3px\">${b.link ? `<a href=\"${esc(b.link)}\" target=\"_blank\" rel=\"noopener\" style=\"color:#fff;text-decoration:none\">${esc(b.title)}</a>` : esc(b.title)}</div>`;",
       "<b style=\"color:#ff4d4f;font-size:11px;letter-spacing:.06em\">🔴 BREAKING · ${esc(b.source || '')}</b><div style=\"margin-top:3px\">${b.link ? `<a href=\"${esc(b.link)}\" target=\"_blank\" rel=\"noopener\" style=\"color:#fff;text-decoration:none\">${esc(b.title)}</a>` : esc(b.title)}</div>${impTag(b)}`;")
# signal detail warnings
rep(A, "    { const n = newsSoon(s.sym); if (n) warn.push(n.txt + ': spreads widen, be careful.'); }",
       "    { const n = newsSoon(s.sym); if (n) warn.push(n.txt + ': spreads widen, be careful.'); }\n    { const q = isOpen(s) ? impSum(s.sym, 6) : null; if (q && q.d && q.d !== (s.side === 'BUY' ? 1 : -1)) warn.push(`📰 News in the last 6h is pushing ${s.sym} ${q.d > 0 ? 'UP' : 'DOWN'}, against this trade${q.hi ? ` (${q.hi} high-impact headline${q.hi > 1 ? 's' : ''})` : ''}. Headline read only, not a signal.`); }   // v1.9.27")
# signal card row: tiny news-impact line on open signals
rep(A, "return n ? `<div style=\"font-size:10.5px;color:${n.m > 0 ? '#facc15' : '#ff4d4f'};margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis\">${esc(n.txt)}</div>` : ''; })()}</div>",
       "return n ? `<div style=\"font-size:10.5px;color:${n.m > 0 ? '#facc15' : '#ff4d4f'};margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis\">${esc(n.txt)}</div>` : ''; })()}${(() => { const q = isOpen(s) ? impSum(s.sym, 6) : null; if (!q || !q.d) return ''; const w = q.d === (s.side === 'BUY' ? 1 : -1); return `<div style=\"font-size:10.5px;margin-top:2px;color:${w ? '#86efac' : '#ffb4b5'}\">📰 news ${q.d > 0 ? '▲' : '▼'} ${w ? 'with' : 'against'} this trade</div>`; })()}</div>")
# PRIME X open cards + forming cards
rep(A, "        ${box(x)}\n        <div class=\"rw\"><span class=\"mut\">Entry</span>",
       "        ${box(x)}${x.st === 'open' && typeof impLine === 'function' ? impLine(x.sym, x.d) : ''}\n        <div class=\"rw\"><span class=\"mut\">Entry</span>")
# menu entry, nav light, deep links
rep(A, "['gs', '🎯 Gap Sniper'], ['screener', 'Screener'],", "['gs', '🎯 Gap Sniper'], ['keys', '🔑 Key Levels'], ['screener', 'Screener'],")
rep(A, "const k = tab === 'gs' || tab === 'edge' ? '' : (NAVMAP[tab] || 'home');", "const k = tab === 'gs' || tab === 'edge' || tab === 'keys' ? '' : (NAVMAP[tab] || 'home');   // v1.9.27 Key Levels lights none")
rep(A, "if (q.get('tab') === 'gs') setTimeout(() => { try { setTab('gs'); } catch {} }, 900);",
       "if (q.get('tab') === 'gs') setTimeout(() => { try { setTab('gs'); } catch {} }, 900); if (q.get('tab') === 'keys' || q.get('tab') === 'news') { const t0 = q.get('tab'); setTimeout(() => { try { setTab(t0); } catch {} }, 900); }   // v1.9.27")
s = open(R + A, encoding='utf8').read().rstrip() + '\n' + open(V + 'keys_ui.js', encoding='utf8').read()
open(R + A, 'w', encoding='utf8').write(s)
print('v1.9.27 patched')
