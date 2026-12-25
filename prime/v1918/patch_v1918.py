# Prime v1.9.18 — 📰 real-time financial news on everything + ⚠ fake-candle filter (Gap Sniper). Apply after v1914 → v1915 → v1916 → v1917.
import shutil, os
B = '/home/user/prime/app/src'; H = os.path.dirname(os.path.abspath(__file__))
def rep(s, a, b, n=1):
    assert s.count(a) == n, (a[:90], s.count(a)); return s.replace(a, b)
def edit(p, pairs):
    s = open(B + '/' + p).read()
    for a, b in pairs: s = rep(s, a, b)
    open(B + '/' + p, 'w').write(s)
shutil.copy(H + '/fake.js', B + '/lib/gapsniper/fake.js')

# ───────── news.js: fast lane (every minute): FinancialJuice squawk + Google News last hour + CNBC + MarketWatch bulletins
edit('lib/news.js', [
("async function getHeadlines() {", r'''const FAST = [   // v1.9.18 📰 real-time lane, polled every minute
  { src: 'FinancialJuice', url: 'https://www.financialjuice.com/feed.ashx?xy=rss', cat: 'wire' },
  { src: 'Google News', url: 'https://news.google.com/rss/search?q=%22gold+price%22+OR+%22oil+prices%22+OR+%22central+bank%22+OR+forex+OR+%22dollar+index%22+OR+%22rate+cut%22+OR+%22rate+hike%22+OR+%22Treasury+yields%22+OR+%22stock+market%22+when:1h&hl=en-US&gl=US&ceid=US:en', cat: 'wire' },
  { src: 'CNBC', url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html', cat: 'wire' },
  { src: 'MarketWatch', url: 'https://feeds.content.dowjones.io/public/rss/mw_bulletins', cat: 'wire' },
];
async function getFast() {
  return cached('news:fast', 50e3, async () => {
    const res = await Promise.allSettled(FAST.map(async f => parseRSS(await fetchText(f.url, 10000), f.src).map(it => ({ ...it, cat: f.cat, feed: f.src, fast: 1 }))));
    const out = [];
    res.forEach(r => { if (r.status === 'fulfilled') r.value.forEach(it => {
      if (!it.title || Date.now() - it.t > 6 * 3600e3 || it.t > Date.now() + 3600e3) return;
      it.title = it.title.replace(/^FinancialJuice:\s*/i, '');
      const sc = scoreHeadline(it.title), txt = ' ' + it.title.toLowerCase() + ' ';
      const moving = (sc.ents.length > 0 && sc.pol !== 0) || MOVERS.some(w => has(txt, w));
      out.push({ ...it, ...sc, moving, breaking: moving && Date.now() - it.t < 90 * 60e3 });
    }); });
    return out;
  });
}
async function getHeadlines() {'''),
("module.exports = { FEEDS, getHeadlines,", "module.exports = { FEEDS, FAST, getFast, getHeadlines,"),
# feeds without dates (e.g. Nikkei) used to look "1 minute old" on every refresh → use the time we FIRST saw the headline
("    const pub = Date.parse(g('pubDate')) || Date.now();", "    const ds = g('pubDate') || g('dc:date') || g('published') || g('updated'); let pub = Date.parse(ds);   // v1.9.18\n    if (!pub) { const k = src + '|' + title.slice(0, 80); if (!FIRST.has(k)) { if (FIRST.size > 4000) FIRST.clear(); FIRST.set(k, SEEN_SRC.has(src) ? Date.now() : Date.now() - 6 * 3600e3); } pub = FIRST.get(k); }"),
("function parseRSS(xml, src) {", "const FIRST = new Map(), SEEN_SRC = new Set();   // v1.9.18 first-seen time for undated headlines\nfunction parseRSS(xml, src) {"),
("  return items;\n}", "  SEEN_SRC.add(src); return items;\n}"),
])

# ───────── server.js
edit('server.js', [
("setInterval(refreshNews, 6 * 60e3);", r'''setInterval(refreshNews, 6 * 60e3);
// v1.9.18 📰 real-time lane: new headlines merged every minute (the full 37-source sweep still runs every 6 min)
const nKey = t => String(t || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').slice(0, 70);
async function mergeFast() {
  try { const f = await News.getFast(); if (!f || !f.length) return; const seen = new Set(news.items.map(x => nKey(x.title))), add = f.filter(x => !seen.has(nKey(x.title)));
    news.fastAt = Date.now(); if (!add.length) return;
    news.items = [...add, ...news.items].sort((a, b) => b.t - a.t).slice(0, 600); news.entities = News.entityScores(news.items); news.at = Date.now();
  } catch (e) { console.error('[news fast]', e.message); }
}
setInterval(mergeFast, 60e3); setTimeout(mergeFast, 25e3);'''),
("  news.at = Date.now();\n  checkNewsPrealerts()", "  news.at = Date.now(); mergeFast().catch(() => {});\n  checkNewsPrealerts()"),
("(a.ent && it.effects[a.ent] !== undefined)).slice(0, 8) : [] };",
 "(a.ent && it.effects[a.ent] !== undefined)).slice(0, 8) : [],\n    mnews: (() => { const cc = a.ccy || [], now = Date.now(); return { ccy: cc, at: news.fastAt || news.at, cal: (news.calendar || []).filter(e => cc.includes(e.country) && (e.impact === 'High' || e.impact === 'Medium') && e.t > now - 2 * 3600e3 && e.t < now + 72 * 3600e3).sort((x, y) => x.t - y.t).slice(0, 6) }; })() };   // v1.9.18 📰"),
("return { sources: news.sources, total: news.total, status: news.status, at: news.at,", "return { sources: news.sources, total: news.total, status: news.status, at: news.at, fastAt: news.fastAt || null,"),
("emitOwner: gsEmitOwner, log: m => console.log(m) });", "emitOwner: gsEmitOwner, log: m => console.log(m), news: () => news });   // v1.9.18 📰 Gap Sniper reads the same live news desk"),
])

# ───────── Gap Sniper live candles: volume + bid/ask spread (for the fake-candle filter)
edit('lib/gapsniper/live.js', [
("candles?granularity=${g}&price=M&count=${count}`);\n  const all = (j.candles || []).map(x => ({ t: Date.parse(x.time), o: +x.mid.o, h: +x.mid.h, l: +x.mid.l, c: +x.mid.c, done: x.complete }));",
 "candles?granularity=${g}&price=${g === 'M15' ? 'M' : 'MBA'}&count=${count}`);   // v1.9.18: 1H/4H/D also bring volume + bid/ask → fake-candle filter\n  const done = [], ba = g !== 'M15'; let form = null;   // one fixed object shape (small memory)\n  for (const x of j.candles || []) { const b = { t: Date.parse(x.time), o: +x.mid.o, h: +x.mid.h, l: +x.mid.l, c: +x.mid.c, v: x.volume | 0, sp: ba && x.ask ? Math.max(x.ask.h - x.bid.h, x.ask.l - x.bid.l) : 0, spc: ba && x.ask ? x.ask.c - x.bid.c : 0 }; if (x.complete) done.push(b); else form = b; }\n  return { done, form };"),
])

edit('lib/gapsniper/live.js', [("\n  return { done: all.filter(x => x.done).map(({ done, ...b }) => b), form: all.filter(x => !x.done).map(({ done, ...b }) => b).pop() || null };", "")])
# ───────── analyse.js: fake flags, news candles, forecast fine-tune, setups skipped
edit('lib/gapsniper/analyse.js', [
("const CP = require('./cpat');", "const FK = require('./fake'); let NEWS = () => null; function setNews(f) { NEWS = f; }   // v1.9.18 ⚠ fake candles + 📰 news\nconst CP = require('./cpat');"),
("  const P = prepLane(L, md), cp = costOf(sym, spreadLive), G = P.G, E = P.E;",
 "  const P = prepLane(L, md), cp = costOf(sym, spreadLive), G = P.G, E = P.E;\n  const curs = /^(XAU|XAG)/.test(sym) ? ['USD'] : [sym.slice(0, 3), sym.slice(3)]; let cal = []; try { const nw = NEWS(); cal = nw && nw.calendar ? nw.calendar.filter(e => e.impact === 'High' && curs.includes(e.country)) : []; } catch { }\n  const FKM = FK.scan(G.b, G.atr, L.G, cal, G.dur);   // v1.9.18 ⚠ fake candles (thin / spread spike / rollover / weekend open) + 📰 news candles"),
("invAt: st === 'invalid' ? w.t : null };",
 "invAt: st === 'invalid' ? w.t : null };\n    { const kk = g.kind === 'FVG' ? [g.k - 2, g.k - 1, g.k] : [g.k], fw = [...new Set(kk.flatMap(i => (FKM.get(i) || {}).fake || []))], nwc = kk.map(i => FKM.get(i)).find(x => x && x.news);\n      if (fw.length) z.fake = fw; if (nwc) z.news = nwc.news; if (fw.length && (L.G === 'H1' || L.G === 'H4') && w.type === 'entry') z.skip = 1; }   // v1.9.18: 1H/4H setups on a fake-candle gap are skipped (no alert, not counted)"),
("      if (st === 'setup') setups.push(z);", "      if (st === 'setup' && !z.skip) setups.push(z);"),
("  // ── Future Map: where price can reach next, with real touch chances",
 "  // ── v1.9.18 ⚠ 1H candle 2 is fake → lower the forecast 12 points (tested: 60% / 54% instead of 70%)\n  if (proj && L.G === 'H1') { const fk = FKM.get(G.b.length - 1); if (fk && fk.fake.length) { if (proj.p0 == null) proj.p0 = proj.p; proj.p = Math.max(1, Math.round(proj.p - 12)); proj.adj = (proj.adj || 0) - 12; proj.adjWhy = (proj.adjWhy ? proj.adjWhy + ' + ' : '') + 'fake candle (' + fk.fake.join(', ') + ')'; proj.fake = fk.fake; } }\n  const fakeC = [...FKM].map(([i, x]) => [G.b[i].t, x.fake, x.news]);\n  // ── Future Map: where price can reach next, with real touch chances"),
("gaps, setups, forming, proj, cpats,", "gaps, setups, forming, proj, fakeC, cpats,"),
])
s = open(B + '/lib/gapsniper/analyse.js').read()
import re
m = re.search(r"module\.exports = \{", s); assert m
s = s.replace("module.exports = {", "module.exports = { setNews,", 1); open(B + '/lib/gapsniper/analyse.js', 'w').write(s)

# ───────── core.js: news per market + skip alerts
edit('lib/gapsniper/core.js', [
("log = () => {} }) {", r'''log = () => {}, news = () => null }) {
  AN.setNews(news);   // v1.9.18 📰 live news desk (calendar + headlines) for every Gap Sniper market
  const CURS = s => /^(XAU|XAG)/.test(s) ? ['USD'] : [s.slice(0, 3), s.slice(3)];
  const ENTS = s => /^XAU/.test(s) ? ['GOLD', 'USD'] : /^XAG/.test(s) ? ['SILVER', 'USD'] : CURS(s);
  const toneOf = (s, eff) => { eff = eff || {}; const g = k => eff[k] || 0; return /^XAU/.test(s) ? g('GOLD') - 0.5 * g('USD') : /^XAG/.test(s) ? g('SILVER') - 0.5 * g('USD') : g(s.slice(0, 3)) - g(s.slice(3)); };
  function soonOf(s) { try { const n = news(); if (!n || !n.calendar) return null; const cc = CURS(s), now = Date.now(); const e = n.calendar.filter(e => e.impact === 'High' && cc.includes(e.country) && e.t > now - 30 * 60e3 && e.t < now + 4 * 3600e3).sort((a, b) => a.t - b.t)[0]; return e ? { t: e.t, c: e.country, title: e.title } : null; } catch { return null; } }
  function newsOf(s) { try { const n = news(); if (!n) return null; const cc = CURS(s), ks = ENTS(s), now = Date.now();
    const cal = (n.calendar || []).filter(e => (e.impact === 'High' || e.impact === 'Medium') && cc.includes(e.country) && e.t > now - 2 * 3600e3 && e.t < now + 72 * 3600e3).sort((a, b) => a.t - b.t).slice(0, 8).map(e => ({ t: e.t, c: e.country, title: e.title, imp: e.impact, f: e.forecast || '', p: e.previous || '' }));
    const items = (n.items || []).filter(it => ks.some(k => (it.ents || []).includes(k) || (it.effects && it.effects[k] !== undefined))).slice(0, 10).map(it => ({ t: it.t, title: it.title, link: it.link || '', src: it.source || it.feed || '', brk: !!it.breaking, tone: Math.sign(toneOf(s, it.effects)) }));
    return { cal, items, at: n.fastAt || n.at || null }; } catch { return null; } }
  function topNews() { try { const n = news(); return n && n.items ? n.items.filter(x => x.moving).slice(0, 10).map(it => ({ t: it.t, title: it.title, link: it.link || '', src: it.source || it.feed || '', brk: !!it.breaking })) : []; } catch { return []; } }'''),
("        else if (z.st === 'setup' && z.setup && Date.now() - z.setup.t < 3 * 3600e3) {",
 "        else if (z.st === 'setup' && z.skip) { if (z.setup && Date.now() - z.setup.t < 3 * 3600e3) ev({ type: 'skip', sym: s, lane: ln, d: z.d, text: `⚠ ${side} setup SKIPPED · ${v.tf} ${z.kind} gap ${zone} has a fake candle (${(z.fake || []).join(', ')})` }); }   // v1.9.18\n        else if (z.st === 'setup' && z.setup && Date.now() - z.setup.t < 3 * 3600e3) {"),
("text: `New ${v.tf} ${z.kind} ${z.d > 0 ? 'bullish' : 'bearish'} gap ${zone} · grade ${z.grade}` });",
 "text: `New ${v.tf} ${z.kind} ${z.d > 0 ? 'bullish' : 'bearish'} gap ${zone} · grade ${z.grade}${z.fake ? ' · ⚠ fake candle (' + z.fake.join(', ') + ')' : ''}${z.news ? ' · 📰 news candle' : ''}` });"),
("spread: m.spread, lanes });", "spread: m.spread, nw: soonOf(s), lanes });"),
("return { code: 200, body: { t: Date.now(), ready: LIVE.status().ready, list: overview(),", "return { code: 200, body: { t: Date.now(), ready: LIVE.status().ready, list: overview(), news: topNews(),"),
("spread: LIVE.M[s].spread, ...v, forming: fm,", "spread: LIVE.M[s].spread, ...v, news: newsOf(s), forming: fm,"),
("owner: who === 'owner', v: '1.2.0'", "owner: who === 'owner', v: '1.3.0'"),
])

# ───────── Gap Sniper front end
edit('public/gs/app.js', [
("const ICON = { result: '🏁', setup: '🎯', peek: '⚡', gap: '▣', touch: '◎', invalid: '✖', proj: '🔭' };", "const ICON = { result: '🏁', setup: '🎯', peek: '⚡', gap: '▣', touch: '◎', invalid: '✖', proj: '🔭', skip: '⚠' };"),
# card badge
("  if (v.cp && v.cp.length) b.push(", "  if (x.nw) { const mn = Math.round((x.nw.t - Date.now()) / 60e3); b.unshift(`<span class=\"bd nw\">${mn > 0 ? `📰 ${esc(x.nw.c)} ${esc(x.nw.title)} in ${mn >= 60 ? Math.floor(mn / 60) + 'h ' + (mn % 60) + 'm' : mn + ' min'}` : `🔴 ${esc(x.nw.c)} ${esc(x.nw.title)} LIVE`}</span>`); }\n  if (v.cp && v.cp.length) b.push("),
# live news strip above the market list
("    (list.length ? `<div class=\"grid\">${list.map(x => card(x, hz)).join('')}</div>`", "    newsStrip() + (list.length ? `<div class=\"grid\">${list.map(x => card(x, hz)).join('')}</div>`"),
# sheet
("   ${projHtml(d)}${testsHtml(d)}${cpHtml(d)}", "   ${newsHtml(d)}${projHtml(d)}${testsHtml(d)}${cpHtml(d)}${fakeHtml(d)}"),
# gap rows
("${z.kind}</b> <span class=\"st ${z.st}\">${z.st}</span></div>", "${z.kind}</b> <span class=\"st ${z.st}\">${z.skip ? 'skipped' : z.st}</span>${z.fake ? ' <span class=\"bd fk\">⚠ fake candle</span>' : ''}${z.news ? ' <span class=\"bd nw\">📰 news candle</span>' : ''}</div>"),
("    <div class=\"sm tab\" style=\"margin-top:4px\">Zone <b>${fx(z.bot, dp)} – ${fx(z.top, dp)}</b> · ${z.sizeA} ATR · formed ${watD(z.tc)} WAT</div>",
 "    <div class=\"sm tab\" style=\"margin-top:4px\">Zone <b>${fx(z.bot, dp)} – ${fx(z.top, dp)}</b> · ${z.sizeA} ATR · formed ${watD(z.tc)} WAT</div>\n    ${z.fake ? `<div class=\"sm fkln\">⚠ ${z.skip ? '<b>Setup skipped</b>: this' : 'This'} gap has a fake candle: ${esc(z.fake.join(', '))}. ${d.tf === 'D' ? 'Daily: shown as a warning only.' : 'Tested: on 4H these gaps lost about 0.1R more per trade, so they are filtered out.'}</div>` : ''}${z.news ? `<div class=\"sm nwln\">📰 Made by a news candle (${esc(z.news)}). Tested: gaps made by big news candles failed less often (57% vs 77%). It is real, not fake, but the spread can be wide.</div>` : ''}"),
# chart: fake candles ghosted, news candles marked, upcoming red news label
("  if (d.cpats) { const m = {}; for (const [t, ks] of d.cpats) m[t] = ks; const big = cw >= 7;",
 r'''  if (d.fakeC) { const m = {}; for (const [t, fk, nw] of d.fakeC) m[t] = [fk, nw];   // v1.9.18 ⚠ fake candles greyed out · 📰 news candles
    bars.forEach((b, i) => { const q = m[b[0]]; if (!q || b[5]) return; const [fk, nw] = q, x = X(i), w2 = Math.max(1.5, cw * .45), yh = Y(b[2]) - 1, yl = Y(b[3]) + 1;
      if (fk && fk.length) { c.fillStyle = 'rgba(10,10,12,.66)'; c.fillRect(x - w2, yh, w2 * 2, yl - yh); c.strokeStyle = '#9a9aa4'; c.setLineDash([2, 2]); c.strokeRect(x - w2, yh, w2 * 2, yl - yh); c.setLineDash([]);
        if (cw >= 7) { c.fillStyle = '#b4b4bc'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText('✕', x, H - 3); c.textAlign = 'left'; } }
      if (nw) { c.strokeStyle = 'rgba(250,204,21,.35)'; c.setLineDash([1, 3]); c.beginPath(); c.moveTo(x, 14); c.lineTo(x, H - 4); c.stroke(); c.setLineDash([]); c.font = '9px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#facc15'; c.fillText('📰', x, 11); c.textAlign = 'left'; } }); }
  if (live && d.news && d.news.cal) { const nx = d.news.cal.find(e => e.imp === 'High' && e.t > Date.now() - 30 * 60e3); if (nx) { const mn = Math.round((nx.t - Date.now()) / 60e3); if (mn < 6 * 60) LBL.push(['#facc15', mn > 0 ? `📰 ${nx.c} ${nx.title.slice(0, 28)} in ${mn >= 60 ? Math.floor(mn / 60) + 'h ' + (mn % 60) + 'm' : mn + ' min'}` : `🔴 ${nx.c} ${nx.title.slice(0, 28)} LIVE`, 4, 24]); } }
  if (d.cpats) { const m = {}; for (const [t, ks] of d.cpats) m[t] = ks; const big = cw >= 7;'''),
("🕯 dots / letters = candle patterns (zoom in for letters, list below)", "🕯 dots / letters = candle patterns · ✕ greyed = fake candle · 📰 = news candle"),
# helpers
("// v1.9.17 🕯 candle patterns: every pattern on the last candles", r'''// v1.9.18 📰 real-time news + ⚠ fake-candle filter
const agoS = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60e3)); return m < 60 ? m + 'm' : m < 1440 ? Math.floor(m / 60) + 'h' : Math.floor(m / 1440) + 'd'; };
const inS = t => { const m = Math.round((t - Date.now()) / 60e3); return m <= 0 ? (m > -30 ? '<b class="dn">LIVE</b>' : agoS(t) + ' ago') : m < 60 ? 'in ' + m + ' min' : m < 1440 ? 'in ' + Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : 'in ' + Math.floor(m / 1440) + 'd'; };
const nLink = it => it.link ? `<a href="${esc(it.link)}" target="_blank" rel="noopener">${esc(it.title)}</a>` : esc(it.title);
function newsStrip() { const L = (OV && OV.news) || []; if (!L.length) return '';
  const row = it => `<div class="nwr">${it.brk ? '<b class="dn">🔴</b> ' : ''}${nLink(it)}<div class="mut sm">${esc(it.src)} · ${agoS(it.t)} ago</div></div>`;
  return `<div class="card nwcard" style="padding:8px 12px"><div class="sm" style="color:var(--gold2);font-weight:800">📰 LIVE MARKET NEWS <span class="mut" style="font-weight:400">· updates every minute</span></div>${L.slice(0, 2).map(row).join('')}${L.length > 2 ? `<details><summary class="sm" style="color:var(--gold2);cursor:pointer">${L.length - 2} more</summary>${L.slice(2).map(row).join('')}</details>` : ''}</div>`; }
function newsHtml(d) { const n = d.news; if (!n) return ''; const cal = n.cal || [], it = n.items || [];
  const cr = cal.map(e => `<div class="nwr" style="display:flex;gap:8px;align-items:baseline"><span style="min-width:62px" class="sm tab">${wat(e.t)}</span><span><b class="${e.imp === 'High' ? 'dn' : ''}">${e.imp === 'High' ? '🔴' : '🟠'} ${esc(e.c)}</b> ${esc(e.title)} <span class="mut sm">· ${inS(e.t)}${e.f ? ' · forecast ' + esc(e.f) : ''}${e.p ? ' · previous ' + esc(e.p) : ''}</span></span></div>`).join('');
  const ir = it.map(x => `<div class="nwr">${x.brk ? '<b class="dn">🔴 BREAKING</b> ' : ''}${nLink(x)}<div class="mut sm">${esc(x.src)} · ${agoS(x.t)} ago${x.tone ? ` · tone <b class="${x.tone > 0 ? 'up' : 'dn'}">${x.tone > 0 ? '▲' : '▼'} ${esc(d.s)}</b>` : ''}</div></div>`).join('');
  const hot = cal.find(e => e.imp === 'High' && e.t > Date.now() - 30 * 60e3 && e.t < Date.now() + 60 * 60e3);
  return `<div class="card nwcard"><h3>📰 News · ${esc(d.s)}</h3>${hot ? `<div class="warnbx">🔴 Red-folder news ${hot.t > Date.now() ? 'in ' + Math.round((hot.t - Date.now()) / 60e3) + ' min' : 'LIVE now'}: ${esc(hot.c)} ${esc(hot.title)}. Spreads widen and gaps can be fake or wild. Avoid new trades from 15 min before to 30 min after.</div>` : ''}
   <div class="sm" style="color:var(--gold2);margin:4px 0">Calendar (${esc(d.s.slice(0, 3))}${/XA/.test(d.s) ? '' : ' + ' + esc(d.s.slice(3))})</div>${cr || '<div class="sm mut">No high or medium news for these currencies in the next 3 days.</div>'}
   <div class="sm" style="color:var(--gold2);margin:8px 0 4px">Latest headlines</div>${ir || '<div class="sm mut">No headlines for this market right now.</div>'}
   <div class="note">Live from FinancialJuice, Reuters, Bloomberg, CNBC, WSJ, FT, central banks and 30 more · new headlines every minute${n.at ? ' · updated ' + agoS(n.at) + ' ago' : ''}. The ▲▼ tone is a word count, not a buy/sell signal.</div></div>`; }
function fakeHtml(d) { const L = (d.fakeC || []).slice().reverse(), fk = L.filter(x => x[1] && x[1].length).slice(0, 6), nw = L.filter(x => x[2]).slice(0, 4);
  return `<div class="card"><h3>⚠ Fake-candle filter · ${d.tf}</h3>
   ${fk.length ? fk.map(([t, w]) => `<div class="nwr sm"><b>✕ ${watD(t)} WAT</b> · ${esc(w.join(', '))}</div>`).join('') : '<div class="sm mut">No fake candle in the last 250 candles.</div>'}
   ${nw.length ? `<div class="sm" style="color:var(--gold2);margin:8px 0 4px">📰 News candles (real moves)</div>${nw.map(([t, , n]) => `<div class="nwr sm"><b>${watD(t)} WAT</b> · ${esc(n)}</div>`).join('')}` : ''}
   <div class="note">A <b>fake candle</b> is a move that was not real trading: very low volume, a spread spike (bad price), the daily rollover hour (22:00–23:00 WAT area) or the weekend open. Tested on 2009–2026 OANDA candles: on 1H, after a fake candle 2 the next-candle gap came only <b>54–60%</b> of the time (70% normally), so the 🔭 forecast drops 12 points. On 4H, gaps with a fake candle lost about <b>0.1R</b> more per trade, so 1H/4H setups on them are <b>skipped</b> (no alert). <b>Big news candles are NOT fake</b>: their gaps failed less (57% vs 77%). Fake candles are greyed out on the chart with ✕.</div></div>`; }
// v1.9.17 🕯 candle patterns: every pattern on the last candles'''),
])
edit('public/gs/index.html', [
(".bd.cp{", ".bd.nw{background:#231d05;color:#facc15;border:1px solid #4a3d0a}.bd.fk{background:#1d1d22;color:#b4b4bc;border:1px dashed #6b6b74}.nwcard{border-color:#4a3d0a!important}.nwr{padding:5px 0;border-bottom:1px solid #1a1a1f;font-size:13px;line-height:1.35}.nwr:last-child{border-bottom:0}.nwr a{color:#e8e8ea;text-decoration:none}.warnbx{background:#2a0d0e;border:1px solid #5a1d1f;color:#ffb4b5;border-radius:8px;padding:8px;font-size:12.5px;margin:6px 0}.fkln{margin-top:4px;color:#b4b4bc}.nwln{margin-top:4px;color:#facc15}\n.bd.cp{"),
])
edit('public/gs/guide.html', [
('<li><a href="#candles">🕯 Candle patterns (all 43)</a></li>', '<li><a href="#candles">🕯 Candle patterns (all 43)</a></li>\n<li><a href="#news">📰 Live news + ⚠ fake candles</a></li>'),
('<div class="card" id="agents"><h2>8 · The 4 agents', r'''<div class="card" id="news" style="border-color:#4a3d0a"><h2>📰 Live news + ⚠ fake candles</h2>
<p><b>News everywhere.</b> The top of the market list shows the latest market-moving headlines. New ones arrive every minute. Each market card shows a 📰 badge when red-folder news for its currencies is less than 4 hours away (🔴 LIVE while it is out). Inside a market, the 📰 News card lists the calendar (time in WAT, forecast, previous) and the latest headlines for that pair, gold or silver. The chart also shows the next red news.</p>
<div class="warn">From 15 minutes before to 30 minutes after red-folder news, spreads widen and candles jump. Don't open new trades in that window.</div>
<p><b>Fake candles.</b> A candle is marked fake (greyed out with ✕ on the chart) when its move was not real trading:</p>
<div class="qa"><div><b>Very low volume:</b> <span>it traded at a third of normal or less for that hour</span></div><div><b>Spread spike:</b> <span>the bid/ask spread jumped to 4× normal, so the high or low may be a bad price</span></div><div><b>Rollover hour:</b> <span>the 1H candles around the daily broker rollover (about 22:00–23:00 WAT), when liquidity is thinnest</span></div><div><b>Weekend open:</b> <span>the first 1H/4H candle after the weekend</span></div></div>
<p>What the test on 2009–2026 OANDA data found: on 1H, when candle 2 is fake, the next candle completed a gap only 54–60% of the time instead of 70%, so the 🔭 forecast drops 12 points. On 4H, gaps with a fake candle lost about 0.1R more per trade. That is why 1H and 4H setups on those gaps are <b>skipped</b> (no alert, not counted). On Daily it is only a warning.</p>
<p><b>📰 News candles are real.</b> Big candles (3+ ATR, or a red-folder release inside the candle) made the strongest gaps: they failed 57% of the time vs 77% for normal gaps. They are marked 📰, never filtered.</p>
</div>
<div class="card" id="agents"><h2>8 · The 4 agents'''),
])

# ───────── main Prime app: news on every market + every signal + breaking banner
edit('public/index.html', [('<div id="planPanel"></div>', '<div id="planPanel"></div><div id="mktNews"></div>')])
edit('public/app.js', [
("async function loadNews() { try { N = await api('api/news'); processNewsVoice(N); renderA5(); } catch {} }",
 r'''async function loadNews() { try { N = await api('api/news'); processNewsVoice(N); renderA5(); newsBanner(); renderMktNews(); } catch {} }
// v1.9.18 📰 real-time news on everything: every market sheet, every signal card + detail, breaking-news banner
const NCUR = ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'NZD'];
function ccyOfSym(s) { s = String(s || ''); if (/^[A-Z]{6}$/.test(s) && NCUR.includes(s.slice(0, 3)) && NCUR.includes(s.slice(3))) return [s.slice(0, 3), s.slice(3)]; if (s === 'GER40') return ['EUR']; if (s === 'UK100') return ['GBP']; if (s === 'JP225') return ['JPY']; if (/^(V\d|BOOM|CRASH|JUMP|STEP)/.test(s)) return []; return ['USD']; }
function entOfSym(s) { return /^XAU/.test(s) ? 'GOLD' : /^XAG/.test(s) ? 'SILVER' : /OIL$/.test(s) ? 'OIL' : s === 'NATGAS' ? 'NATGAS' : /^(US500|NAS100|US30|GER40|UK100|JP225|HK50)$/.test(s) ? 'STOCKS' : /USD$/.test(s) && !NCUR.includes(s.slice(0, 3)) ? s.slice(0, -3) : null; }
const nAgo = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60e3)); return m < 60 ? m + 'm' : m < 1440 ? Math.floor(m / 60) + 'h' : Math.floor(m / 1440) + 'd'; };
const nIn = m => m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + ' min';
function newsSoon(sym) { if (!N || !N.calendar) return null; const cc = ccyOfSym(sym), now = Date.now(); if (!cc.length) return null; const e = N.calendar.filter(e => e.impact === 'High' && cc.includes(e.country) && e.t > now - 30 * 60e3 && e.t < now + 90 * 60e3).sort((a, b) => a.t - b.t)[0]; if (!e) return null; const m = Math.round((e.t - now) / 60e3); return { e, m, txt: m > 0 ? `📰 ${e.country} ${e.title} in ${nIn(m)}` : `🔴 ${e.country} ${e.title} LIVE now` }; }
function newsBoxH(sym, heads, cal) { const cc = ccyOfSym(sym); if (!cc.length && !(heads && heads.length)) return '';
  const ent = entOfSym(sym), now = Date.now(); cal = cal || (N && N.calendar ? N.calendar.filter(e => cc.includes(e.country) && (e.impact === 'High' || e.impact === 'Medium') && e.t > now - 2 * 3600e3 && e.t < now + 72 * 3600e3).sort((a, b) => a.t - b.t).slice(0, 6) : []);
  heads = heads || (N && N.items ? N.items.filter(it => (it.ents || []).some(k => cc.includes(k) || k === ent)).slice(0, 6) : []);
  const soon = newsSoon(sym), A = 'style="color:#e8e8ea;text-decoration:none"';
  return `<div style="background:#0b0a06;border:1px solid #4a3d0a;border-radius:12px;padding:10px 12px;margin:10px 0;text-align:left"><div style="color:#d4af37;font-weight:800;font-size:12.5px;letter-spacing:.04em">📰 LIVE NEWS · ${esc(sym)}</div>
   ${soon ? `<div style="background:#2a0d0e;border:1px solid #5a1d1f;color:#ffb4b5;border-radius:8px;padding:7px;font-size:12px;margin:6px 0">${esc(soon.txt)} · spreads widen, avoid new trades 15 min before to 30 min after.</div>` : ''}
   ${cal.map(e => `<div style="font-size:12.5px;padding:4px 0;border-bottom:1px solid #1a1a1f"><b style="color:${e.impact === 'High' ? '#ff4d4f' : '#f59e0b'}">${e.impact === 'High' ? '🔴' : '🟠'} ${esc(e.country)}</b> ${esc(e.title)} <span style="color:#8a8a94">· ${hmW(e.t)} WAT${e.forecast ? ' · f ' + esc(e.forecast) : ''}${e.previous ? ' · p ' + esc(e.previous) : ''}</span></div>`).join('') || (cc.length ? '<div style="font-size:12px;color:#8a8a94;padding:4px 0">No high or medium news for ' + esc(cc.join('/')) + ' in the next 3 days.</div>' : '')}
   ${heads.map(x => `<div style="font-size:12.5px;padding:5px 0;border-bottom:1px solid #1a1a1f">${x.breaking ? '<b style="color:#ff4d4f">🔴</b> ' : ''}${x.link ? `<a href="${esc(x.link)}" target="_blank" rel="noopener" ${A}>${esc(x.title)}</a>` : esc(x.title)}<div style="color:#8a8a94;font-size:11px">${esc(x.source || '')} · ${nAgo(x.t)} ago</div></div>`).join('') || '<div style="font-size:12px;color:#8a8a94;padding:4px 0">No headlines for this market right now.</div>'}
   <div style="color:#6b6b74;font-size:10.5px;margin-top:6px">New headlines every minute · 37 sources</div></div>`; }
function renderMktNews() { const el = $('#mktNews'); if (!el || !M || !M.sym) return; try { el.innerHTML = newsBoxH(M.sym, (M.headlines || []).slice(0, 6), M.mnews ? M.mnews.cal : null); } catch {} }
let nwLast = null;
function newsBanner() { try { const b = (N.items || []).find(x => x.breaking); if (!b) return; const k = String(b.title).slice(0, 70); if (nwLast === null) { nwLast = k; return; } if (k === nwLast) return; nwLast = k; if (Date.now() - b.t > 20 * 60e3) return;
  let el = $('#nwBan'); if (!el) { el = document.createElement('div'); el.id = 'nwBan'; el.style.cssText = 'position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:2147481000;background:#140608;border:1px solid #ff4d4f;border-radius:12px;padding:10px 12px;color:#fff;font:13px/1.35 Inter,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.6);transition:opacity .4s'; document.body.appendChild(el); el.onclick = () => { el.style.display = 'none'; }; }
  el.innerHTML = `<b style="color:#ff4d4f;font-size:11px;letter-spacing:.06em">🔴 BREAKING · ${esc(b.source || '')}</b><div style="margin-top:3px">${b.link ? `<a href="${esc(b.link)}" target="_blank" rel="noopener" style="color:#fff;text-decoration:none">${esc(b.title)}</a>` : esc(b.title)}</div>`;
  el.style.display = 'block'; el.style.opacity = '1'; clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = '0'; setTimeout(() => { el.style.display = 'none'; }, 450); }, 9000); } catch {} }'''),
("M = m; applyMLock(); renderChartHead(); drawChart(); renderPlanPanel();", "M = m; applyMLock(); renderChartHead(); drawChart(); renderPlanPanel(); renderMktNews();"),
("setInterval(fg(loadNews), 90e3);", "setInterval(fg(loadNews), 60e3);"),
# signal cards (home + list)
("<div class=\"st ${st.c}\">${st.i} ${esc(st.t)}</div></div>\n      <div class=\"rt\">", "<div class=\"st ${st.c}\">${st.i} ${esc(st.t)}</div>${(() => { const n = newsSoon(s.sym); return n ? `<div style=\"font-size:10.5px;color:${n.m > 0 ? '#facc15' : '#ff4d4f'};margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis\">${esc(n.txt)}</div>` : ''; })()}</div>\n      <div class=\"rt\">"),
# signal detail
("    if (s.newsBias != null && s.newsBias < 0) warn.push('News tone leans against this direction.');", "    if (s.newsBias != null && s.newsBias < 0) warn.push('News tone leans against this direction.');\n    { const n = newsSoon(s.sym); if (n) warn.push(n.txt + ': spreads widen, be careful.'); }"),
("<div id=\"txFlowBox\"></div><div class=\"tx-full-h\">", "<div id=\"txFlowBox\"></div><div id=\"txNewsBox\">${newsBoxH(s.sym)}</div><div class=\"tx-full-h\">"),
])
w = open(B + '/public/sw.js').read(); w = rep(w, "sentinel-fxprime-v1-9-17-candles", "sentinel-fxprime-v1-9-18-news"); open(B + '/public/sw.js', 'w').write(w)
print('v1.9.18 patched')
