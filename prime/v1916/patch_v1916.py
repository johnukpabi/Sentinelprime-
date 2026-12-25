# Prime v1.9.16 — Gap Sniper: 🔭 gap forecast (one candle ahead, everyone with Gap Sniper) + 🧪 owner-only Daily Long/Short TEST box
# (LONE GAP + DAILY FADE). Apply on unpacked v1914 + patch_v1915.
import shutil, os
B='/home/user/prime/app/src'; H=os.path.dirname(os.path.abspath(__file__))
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a[:80],s.count(a)); return s.replace(a,b)
shutil.copy(H+'/lone.js', B+'/lib/gapsniper/lone.js')
shutil.copy(H+'/proj-table.json', B+'/lib/gapsniper/proj-table.json')

# ───────── analyse.js: forecast per lane
p=B+'/lib/gapsniper/analyse.js'; s=open(p).read()
s=rep(s,"let PT = null; try { PT = require('./peek-table.json'); } catch { }",
 "let PT = null; try { PT = require('./peek-table.json'); } catch { }\nlet PJ = null; try { PJ = require('./proj-table.json'); } catch { }   // v1.9.16 gap forecast table (2009–2026 OANDA, 28 FX + Gold + Silver)")
s=rep(s,"  // ── Future Map: where price can reach next, with real touch chances",
"""  // ── v1.9.16 🔭 gap forecast: candle 2 just closed far beyond candle 1 → chance the NEXT candle completes a gap (closed candles only)
  let proj = null;
  if (PJ && PJ.tf[L.G] && G.b.length >= 3) {
    const n = G.b.length, b0 = G.b[n - 2], b1 = G.b[n - 1], Ap = G.atr[n - 1];
    if (Ap > 0 && (!fb || fb.t > b1.t)) {
      const xu = (b1.c - b0.h) / Ap, xd = (b0.l - b1.c) / Ap, x = Math.max(xu, xd), d = xu >= xd ? 1 : -1; let row = null; for (const r of PJ.tf[L.G]) if (x >= r.from) row = r;
      if (row && x >= 0.5) { const edge = d > 0 ? b0.h : b0.l, far = d > 0 ? Math.min(b1.c, edge + row.gapMed * Ap) : Math.max(b1.c, edge - row.gapMed * Ap);
        proj = { d, x: +x.toFixed(2), p: Math.round(row.p * 100), n: row.n, edge: +edge.toFixed(dp), bot: +(d > 0 ? edge : far).toFixed(dp), top: +(d > 0 ? far : edge).toFixed(dp), t2: b1.t, atr: +Ap.toFixed(dp + 1), closeAt: fb ? fb.t + TF[L.G] : b1.t + 2 * TF[L.G], now: null };
        if (fb) proj.now = (d > 0 ? fb.l - b0.h : b0.l - fb.h) >= 0.1 * Ap ? 'yes' : 'not yet'; }
    }
  }
  // ── Future Map: where price can reach next, with real touch chances""")
s=rep(s,"return { lane: L.key, tf: G.tf, btf: P.B.tf, etf: E.tf, gaps, setups, forming, future,",
        "return { lane: L.key, tf: G.tf, btf: P.B.tf, etf: E.tf, gaps, setups, forming, proj, future,")
open(p,'w').write(s)

# ───────── core.js: forecast tracking + owner tests
p=B+'/lib/gapsniper/core.js'; s=open(p).read()
s=rep(s,"const LIVE = require('./live'), AN = require('./analyse');","const LIVE = require('./live'), AN = require('./analyse'), TEST = require('./lone');   // v1.9.16 owner-only Daily TEST setups")
s=rep(s,"module.exports = function createGS({ dataDir, emit = () => {}, log = () => {} }) {","module.exports = function createGS({ dataDir, emit = () => {}, emitOwner = () => {}, log = () => {} }) {")
s=rep(s,"let VIEW = {}, feed = load('feed.json', []), trades = load('trades.json', []), peeks = load('peeks.json', []);",
        "let VIEW = {}, feed = load('feed.json', []), trades = load('trades.json', []), peeks = load('peeks.json', []), projs = load('projs.json', []), tests = load('tests.json', []);")
s=rep(s,"    if (peeks.length > 3000) peeks.length = 3000; if (trades.length > 3000) trades.length = 3000;",
"""    // v1.9.16 🔭 forecasts: record each one, check it when the next candle closes (honest live record)
    for (const s of LIVE.SYMS) for (const [ln, v] of Object.entries(nv[s])) { const f = v.proj; if (!f) continue; const id = `${s}|${ln}|${f.t2}|${f.d}`;
      if (!projs.some(x => x.id === id)) { projs.unshift({ id, sym: s, lane: ln, d: f.d, t2: f.t2, edge: f.edge, atr: f.atr, p: f.p, st: 'open', seen: Date.now() });
        if (!first && ln !== 'INTRADAY') ev({ type: 'proj', sym: s, lane: ln, d: f.d, text: `🔭 ${v.tf} gap forecast ${f.d > 0 ? 'UP' : 'DOWN'}: next candle completes a gap ${f.p}% of the time (zone ${f.bot}–${f.top}) · not a trade` }); } }
    for (const x of projs) { if (x.st !== 'open') continue; const g = LIVE.M[x.sym][AN.LANES[x.lane].G]; const i = g.findIndex(b => b.t === x.t2);
      if (i < 0) { if (Date.now() - x.seen > 10 * 864e5) x.st = 'void'; continue; } const b3 = g[i + 1]; if (!b3) continue;
      x.held = (x.d > 0 ? b3.l - x.edge : x.edge - b3.h) >= 0.1 * x.atr; x.st = 'done'; }
    if (projs.length > 3000) projs.length = 3000;
    // v1.9.16 🧪 OWNER-ONLY TEST (Daily LONE GAP + DAILY FADE): recorded + followed honestly, alerts ONLY to the owner's phones, never in the shared feed
    try { for (const sg of TEST.scan(LIVE.M, LIVE.SYMS, LIVE.dpOf)) { if (tests.some(t => t.id === sg.id)) continue;
        const t = { ...sg, st: 'open', costPx: AN.costOf(sg.sym, LIVE.M[sg.sym].spread), seen: Date.now() }; tests.unshift(t);
        if (!first || Date.now() - sg.fillT < 12 * 3600e3) emitOwner({ id: 'gs-t-' + t.id, sym: t.sym, title: `🧪 OWNER TEST · ${t.type === 'LONE' ? 'LONE GAP' : 'DAILY FADE'} ${t.d > 0 ? '🟢 LONG' : '🔴 SHORT'} ${t.sym}`,
          body: `Entry ≈ ${t.entry} (today's Daily open) · ⛔ SL ${t.sl} · ${t.type === 'LONE' ? `no fixed TP: exit when a Daily candle closes back beyond ${t.edge}` : `TP ${t.tp} (2R)`}. TEST only · members don't see it · no auto-trade.` }); }
      for (const t of tests) { if (t.st !== 'open') continue; TEST.follow(t, LIVE.M);
        if (t.st !== 'open' && t.st !== 'void') emitOwner({ id: 'gs-tr-' + t.id, sym: t.sym, title: `🧪 TEST ${t.type === 'LONE' ? 'LONE GAP' : 'DAILY FADE'} ${t.sym} ${t.d > 0 ? 'LONG' : 'SHORT'} closed · ${t.r >= 0 ? '+' : ''}${t.r}R`, body: `Exit ${t.exit}${t.why ? ' (' + t.why + ')' : ''} · entry ${t.entry}. Owner TEST record.` }); }
      if (tests.length > 500) tests.length = 500;
    } catch (e) { log('[gs] test ' + e.message); }
    if (peeks.length > 3000) peeks.length = 3000; if (trades.length > 3000) trades.length = 3000;""")
s=rep(s,"save('feed.json', feed); save('trades.json', trades); save('peeks.json', peeks); save('seen.json', seen);",
        "save('feed.json', feed); save('trades.json', trades); save('peeks.json', peeks); save('seen.json', seen); save('projs.json', projs); save('tests.json', tests);")
s=rep(s,"      recent: trades.slice(0, 60) };\n  }",
"""      proj: (() => { const o = {}; for (const x of projs) { if (x.st !== 'done') continue; const q = o[x.lane] = o[x.lane] || { n: 0, held: 0, p: 0 }; q.n++; q.held += x.held ? 1 : 0; q.p += x.p; } for (const q of Object.values(o)) q.p = Math.round(q.p / q.n); return o; })(),
      recent: trades.slice(0, 60) };
  }
  // v1.9.16 owner-only TEST record
  function testRec() { const o = { LONE: { n: 0, w: 0, r: 0, open: 0 }, FADE: { n: 0, w: 0, r: 0, open: 0 } }; for (const t of tests) { const q = o[t.type]; if (!q) continue; if (t.st === 'open') { q.open++; continue; } if (t.st === 'void') continue; q.n++; if (t.r > 0) q.w++; q.r += t.r; } for (const q of Object.values(o)) q.r = +q.r.toFixed(2); return o; }
  const testsLive = () => tests.filter(t => t.st === 'open' || Date.now() - (t.end || 0) < 3 * 864e5);""")
s=rep(s,"          forming: v.forming, setup: set ? { d: set.d, grade: set.grade, ...set.setup } : null, trend: v.trendB, up, dn, band: v.future.band };",
        "          forming: v.forming, proj: v.proj, setup: set ? { d: set.d, grade: set.grade, ...set.setup } : null, trend: v.trendB, up, dn, band: v.future.band };")
s=rep(s,"return { code: 200, body: { t: Date.now(), ready: LIVE.status().ready, list: overview(), st: status(), owner: who === 'owner' } }; }",
        "return { code: 200, body: { t: Date.now(), ready: LIVE.status().ready, list: overview(), st: status(), owner: who === 'owner', ...(who === 'owner' ? { tests: testsLive() } : {}) } }; }")
s=rep(s,"return { code: 200, body: { s, name: LIVE.NAME[s] || s, dp: LIVE.dpOf(s), spread: LIVE.M[s].spread, ...v, forming: fm, feed: feed.filter(e => e.sym === s).slice(0, 20) } }; }",
        "return { code: 200, body: { s, name: LIVE.NAME[s] || s, dp: LIVE.dpOf(s), spread: LIVE.M[s].spread, ...v, forming: fm, feed: feed.filter(e => e.sym === s).slice(0, 20), ...(who === 'owner' ? { tests: tests.filter(t => t.sym === s).slice(0, 6), testInfo: { LONE: TEST.LONE, FADE: TEST.FADE }, testRec: testRec() } : {}) } }; }")
s=rep(s,"if (p === '/gs/api/stats') { touch(); return { code: 200, body: stats() }; }",
        "if (p === '/gs/api/stats') { touch(); return { code: 200, body: { ...stats(), ...(who === 'owner' ? { tests: tests.slice(0, 40), testRec: testRec(), testInfo: { LONE: TEST.LONE, FADE: TEST.FADE } } : {}) } }; }")
s=rep(s,"body: { ok: true, owner: who === 'owner', v: '1.0.1', ...status() }","body: { ok: true, owner: who === 'owner', v: '1.1.0', ...status() }")
open(p,'w').write(s)

# ───────── server.js: owner-only alerts for the TEST
p=B+'/server.js'; s=open(p).read()
s=rep(s,"const GS = require('./lib/gapsniper/core')({ dataDir: DATA, emit: gsEmit, log: m => console.log(m) });",
"""// v1.9.16 🧪 owner-only TEST alerts: ONLY the owner's phones + private ntfy (never members)
function gsEmitOwner(x) { try { Push.sendOwner({ gs: true, go: 'gs', tag: 'test_tube', p: 4, ...x }, owner.endpoints || [], owner.topic).catch(() => {}); } catch (e) { console.error('gs owner emit', e.message); } }
const GS = require('./lib/gapsniper/core')({ dataDir: DATA, emit: gsEmit, emitOwner: gsEmitOwner, log: m => console.log(m) });""")
open(p,'w').write(s)

w=open(B+'/public/sw.js').read(); w=rep(w,"sentinel-fxprime-v1-9-15-gszoom","sentinel-fxprime-v1-9-16-gsproj"); open(B+'/public/sw.js','w').write(w)
print('server side patched')
exec(open(H+'/patch_front.py').read())
