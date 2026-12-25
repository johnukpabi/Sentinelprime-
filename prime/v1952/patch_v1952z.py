# v1.9.52z — owner Nov 17: "Seems prime xll is slow on everything".
#   Measured: PX II page = 185 KB HTML / 3,865 elements rebuilt on every refresh; the FOLDED S&D map alone = 103 KB / 2,160 elements,
#   + Watch 25 KB, Council 14 KB — built even when closed. Chart + scan downloaded every 30 s even with the map closed.
#   Server rebuilt the whole /api/px2 answer on every request (8.6 s right after a Restart).
#   Now: folded Council / Watch / lane details / S&D map are built only when opened (instant on tap), the S&D chart data is fetched only
#   while the map is open, and /api/px2 answers from an 8 s cache. Nothing removed. Apply on v1952y.
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a[:90],s.count(a)); return s.replace(a,b)
p='app/src/public/app.js'; s=open(p,encoding='utf-8').read(); assert 'v1.9.52z' not in s and 'v1.9.52y' in s
LZ="'<div class=\"sm mut lz\" style=\"padding:8px 2px\">⏳ Opening…</div>'"
s=rep(s,"      const sec2 = (k2, title, body, cls) => body ? `<details class=\"ownx ${cls || ''}\" data-k=\"${k2}\"${OPEN.has(k2) ? ' open' : ''}><summary>${title}</summary>${body}</details>` : '';",
 "      const LZ = "+LZ+";   /* v1.9.52z folded = not built until opened */\n      const sec2 = (k2, title, body, cls) => { if (typeof body === 'function') body = OPEN.has(k2) ? (body() || '<div class=\"sm mut\">Nothing here yet.</div>') : LZ; return body ? `<details class=\"ownx ${cls || ''}\" data-k=\"${k2}\"${OPEN.has(k2) ? ' open' : ''}><summary>${title}</summary>${body}</details>` : ''; };")
s=rep(s,"`, councilHtml()) : councilHtml()}","`, () => councilHtml()) : councilHtml()}")
s=rep(s,"`, watchHtml())}","`, () => watchHtml())}")
s=rep(s,"${sec2('px2', '🔬 PRIME X II · every lane in detail', px2Html())}","${sec2('px2', '🔬 PRIME X II · every lane in detail', () => px2Html())}")
# S&D map: body only when open
L=s.split('\n'); i=next(k for k,l in enumerate(L) if 'data-k="map"' in l and '🏦 INSTITUTIONAL S&amp;D MAP' in l)
assert L[i].endswith('</summary>') and L[i+1].lstrip().startswith('<div class="ih"><b class="t">🏦 Institutional S&amp;D PRO')
j=next(k for k in range(i+1,i+14) if L[k].endswith('</div></details>') and 'WYCKOFF NOW' in L[k])
L[i+1]=L[i+1].replace('        <div class="ih">','        ${OPEN.has(\'map\') ? `<div class="ih">',1)
L[j]=L[j][:-len('</details>')]+'` : LZ}</details>'
s='\n'.join(L)
# open a folded section → build it now (map also loads its chart)
s=rep(s,"if (d.open) OPEN.add(d.dataset.k); else OPEN.delete(d.dataset.k); try { localStorage.setItem('sfx.px2Open2', JSON.stringify([...OPEN].slice(-60))); } catch (e) { } } }, true);",
 "if (d.open) OPEN.add(d.dataset.k); else OPEN.delete(d.dataset.k); try { localStorage.setItem('sfx.px2Open2', JSON.stringify([...OPEN].slice(-60))); } catch (e) { }\n        if (d.open && d.querySelector(':scope > .lz')) { if (d.dataset.k === 'map') { chTry = 0; loadChart(); } setTimeout(() => { try { render(); } catch (e) { } }, 0); } } }, true);   /* v1.9.52z */")
s=rep(s,"        const ch = loadChart();","        const ch = OPEN.has('map') ? loadChart() : Promise.resolve();   /* v1.9.52z chart data only while the map is open */")
s=rep(s,"if (typeof tab !== 'undefined' && tab === 'isd' && (!Z || !SC)) loadChart();","if (typeof tab !== 'undefined' && tab === 'isd' && OPEN.has('map') && (!Z || !SC)) loadChart();")
open(p,'w',encoding='utf-8').write(s)
p='app/src/server.js'; s=open(p,encoding='utf-8').read(); assert 'v1.9.52z' not in s
s=rep(s,"function px2Setups(req) {","""const PX2R = {};   /* v1.9.52z /api/px2 answer cached 8 s per access level (owner / PRO member / member) */
function px2Resp(req, mk) { const own = req.who === 'owner'; let ck = own ? 'o' : 'm'; try { if (!own) { const m = memOf(req); ck = m && MB.has(m, 'edge') ? 'e' : 'm'; } } catch (e) { }
  const c = PX2R[ck], now = Date.now(); if (c && now - c.at < 8e3) return c.v; const v = mk(); PX2R[ck] = { at: now, v }; return v; }
function px2Setups(req) {""")
s=rep(s,"? send(res, 200, Object.assign(PX2.payload(req.who === 'owner'), { watch: WATCH.payload(req.who === 'owner'), brief: SAI.brief || null, setups: (() => { try { return px2Setups(req); } catch (e) { return { at: Date.now(), list: [], n: 0, ok: 0, err: String(e.message || e).slice(0, 80) }; } })() })) : send(res, 403, { error: 'Locked', locked: 'isd' });",
 "? send(res, 200, px2Resp(req, () => Object.assign(PX2.payload(req.who === 'owner'), { watch: WATCH.payload(req.who === 'owner'), brief: SAI.brief || null, setups: (() => { try { return px2Setups(req); } catch (e) { return { at: Date.now(), list: [], n: 0, ok: 0, err: String(e.message || e).slice(0, 80) }; } })() }))) : send(res, 403, { error: 'Locked', locked: 'isd' });")
open(p,'w',encoding='utf-8').write(s); print('z ok')
