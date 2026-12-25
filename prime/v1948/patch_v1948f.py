# v1.9.49 part F: 🏆 PRIME X II BEST SET-UPS (automatic cards) + council next-run time. Run after a..e.
import os
B = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(B, '..', 'app', 'src')
p = os.path.join(A, 'server.js'); s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)
rep("async function saiRoute(req, res, who) {", r"""/* v1.9.49 🏆 PRIME X II BEST SET-UPS — built by itself from the 3 PRIME X II rules that passed the deep test (owner: "best set-ups should automatically display as cards") */
const SU = { c: {} };
function px2Setups(req) {
  const own = req.who === 'owner'; let canEdge = own; try { if (!own) { const m = memOf(req); canEdge = !!(m && MB.has(m, 'edge')); } } catch (e) { canEdge = false; }
  const ck = own ? 'o' : canEdge ? 'e' : 'm', now = Date.now(); if (SU.c[ck] && now - SU.c[ck].at < 30e3) return SU.c[ck];
  const out = [], dpOf = s2 => BY[s2] ? BY[s2].dp : 5;
  const t5 = (sym, d) => { try { const d1 = S[sym] && S[sym].d1; if (!d1) return null; const Bq = d1.filter(b => b.t + 864e5 <= now); if (Bq.length < 200) return null; const sm = n => Bq.slice(-n).reduce((a, b) => a + b.c, 0) / n; return (sm(50) - sm(200)) * d > 0; } catch (e) { return null; } };
  const add = (x, checks) => { let w = null; try { w = WATCH.check({ sym: x.sym, d: x.d, entry: x.entry, sl: x.sl, tp: x.tp, open: false }, now); } catch (e) { w = null; }
    const iiOk = checks.filter(c => c[2]).every(c => c[1]);
    out.push({ ...x, dp: dpOf(x.sym), now: priceOf(x.sym), checks: checks.map(c => [c[0], !!c[1]]), iiOk, done: Math.round(100 * checks.filter(c => c[1]).length / checks.length), lvl: w ? w.lvl : null, score: w ? w.score : null, F: w ? w.F : [] }); };
  let FM = []; try { FM = formingPayload().markets || []; } catch (e) { FM = []; }
  try { for (const m of FM) { const f = m.f, pl = f && f.plan; if (!f || !pl || !f.d || ['closed', 'off', 'go'].includes(f.stage) || !(+pl.entry) || !(+pl.sl)) continue; const pct = Math.round(+(f.pct || pl.progress || 0)); if (pct < 40) continue;
      const inf = PX2.info(m.sym, f.d, 'H4'), zOk = !!(inf.z && /^A|^B/.test(inf.z.grade));
      add({ lane: 'strong', key: 'FP:' + m.sym + '|' + f.d, sym: m.sym, d: f.d, entry: +pl.entry, sl: +pl.sl, tp: pl.tps && pl.tps[0] != null ? +pl.tps[0] : null, pct, z: inf.z, w: inf.w },
        [['📒 Forming plan ' + pct + '% built', pct >= 100, false], ['🏦 4H A/B zone with it' + (inf.z ? ' · ' + inf.z.grade + ' ' + inf.z.score : ' (none yet)'), zOk, true]]); } } catch (e) { }
  if (canEdge) {
    try { for (const f of (PLUS.forming(FM) || [])) { if (!f || !f.sym || !f.d) continue; const inf = PX2.info(f.sym, f.d, 'D'), t2 = t5(f.sym, f.d);
        add({ lane: 'plus', key: 'PF:' + f.sym + '|' + f.d, sym: f.sym, d: f.d, entry: f.entry, sl: f.sl, tp: f.tp, pct: f.pct, lots: f.lots != null ? f.lots : null, miss: f.miss || [], z: inf.z, w: inf.w },
          [['💎 Plus checklist ' + f.pct + '%', f.pct >= 100, false], ['🏦 Daily S&D zone with it' + (inf.z ? ' · ' + inf.z.grade + ' ' + inf.z.score : ''), !!inf.z, true], ['🧲 Wyckoff not against', !inf.wa, true], ['📈 Daily 50/200 trend agrees', t2, true]]); } } catch (e) { }
    try { for (const f of (EDGE.forming(priceOf) || [])) { if (!f || (f.test && !own)) continue; const t2 = t5(f.sym, f.d), inf = PX2.info(f.sym, f.d, 'D');
        add({ lane: 'daily', key: 'DF:' + f.sym + '|' + f.type, src: f.type, sym: f.sym, d: f.d, entry: f.entry, sl: f.sl, tp: f.tp != null ? f.tp : null, t1: f.t1 != null ? f.t1 : null, edge: f.edge || null, pct: f.pct, ready: !!f.ready, closeAt: f.closeAt || null, lots: f.lots != null ? f.lots : null, z: inf.z, w: inf.w },
          [[(f.type === 'LONE' ? '🧲 Lone Gap' : '↩ Daily Fade') + (f.ready ? ' ready' : ' building ' + f.pct + '%'), !!f.ready, false], ['📈 Daily 50/200 trend agrees', t2, true]]); } } catch (e) { }
  }
  out.sort((a, b) => (+b.iiOk - +a.iiOk) || (+(a.lvl === 'red') - +(b.lvl === 'red')) || (b.done - a.done) || ((b.pct || 0) - (a.pct || 0)) || ((b.score || 0) - (a.score || 0)));
  return (SU.c[ck] = { at: now, list: out.slice(0, 12), n: out.length, ok: out.filter(x => x.iiOk && x.lvl !== 'red').length });
}
async function saiRoute(req, res, who) {""")
rep("{ watch: WATCH.payload(req.who === 'owner'), brief: SAI.brief || null }", "{ watch: WATCH.payload(req.who === 'owner'), brief: SAI.brief || null, setups: (() => { try { return px2Setups(req); } catch (e) { return { at: Date.now(), list: [], n: 0, ok: 0, err: String(e.message || e).slice(0, 80) }; } })() }")
# council: remember when the next automatic run is (shown as a countdown)
rep("{ const tick = () => { try { if (COUNCIL._D.on) COUNCIL.run(", "{ COUNCIL._D.next = Date.now() + 4 * 60e3; const tick = () => { COUNCIL._D.next = Date.now() + 30 * 60e3; try { if (COUNCIL._D.on) COUNCIL.run(")
open(p, 'w').write(s); print('PATCHED F OK')
