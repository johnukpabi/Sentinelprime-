# v1.9.48 part b: 🧲 Wyckoff inside PRIME X II (run AFTER patch_v1948.py)
import shutil
B='/home/user/prime/app/src/'; V='/home/user/prime/v1948/'
def rd(f): return open(B+f).read()
def wr(f,s): open(B+f,'w').write(s)
def rep(s,a,b,n=1):
    c=s.count(a); assert c==n,(a[:90],c); return s.replace(a,b)
for f in ['isd.js','wyckoff.js','aicouncil.js']: shutil.copy(V+f,B+'lib/'+f)
s=rd('server.js')
s=rep(s,"const ISD = require('./lib/isd'), ISDC = {}, ISDS = {};","const ISD = require('./lib/isd'), WY = require('./lib/wyckoff'), ISDC = {}, ISDS = {};")
s=rep(s,"  let v = null; try { v = ISD.detect(src, tf, now, priceOf(sym), { htf, money: isdMoney(sym), kl, cost }); } catch (e) { console.error('isd', sym, tf, e.message); }",
        "  let wy = null; try { wy = WY.detect(src, tf, now, ISD.TFMS[tf]); } catch (e) { wy = null; }\n  let v = null; try { v = ISD.detect(src, tf, now, priceOf(sym), { htf, money: isdMoney(sym), kl, cost, wy }); if (v) v.wy = wy; } catch (e) { console.error('isd', sym, tf, e.message); }")
s=rep(s,"      rows.sort((x, y) => y.score - x.score || x.dist_atr - y.dist_atr); rows = rows.slice(0, 60); ISDS[tf] = { at: now, rows }; }\n    return { tf, at: now, rows: rows.map(z => own ? { ...z, ai: COUNCIL.forZone(z.id) } : z), research: ISD.RESEARCH };",
        "      rows.sort((x, y) => y.score - x.score || x.dist_atr - y.dist_atr); rows = rows.slice(0, 60);\n      const wys = []; for (const a of ON()) { const x = ISDC[a.sym + '|' + tf]; const w = x && x.v && x.v.wy; if (w && 'CDE'.includes(w.phase)) wys.push({ sym: a.sym, dp: a.dp, type: w.type, phase: w.phase, phTxt: w.phTxt, sup: w.sup, res: w.res, target: w.target, pos: w.pos, last: w.ev.length ? w.ev[w.ev.length - 1].k : null, ago: w.ev.length ? w.ev[w.ev.length - 1].ago : null }); }\n      wys.sort((x, y) => 'CDE'.indexOf(x.phase) - 'CDE'.indexOf(y.phase) || (x.ago || 0) - (y.ago || 0)); ISDS[tf] = { at: now, rows, wys: wys.slice(0, 30) }; }\n    return { tf, at: now, rows: rows.map(z => own ? { ...z, ai: COUNCIL.forZone(z.id) } : z), wys: (ISDS[tf] && ISDS[tf].wys) || [], research: ISD.RESEARCH };")
s=rep(s,"        out.push(Object.assign({}, z, { trendTxt: r.trend > 0 ? 'up' : r.trend < 0 ? 'down' : 'flat', curvePos: r.curve.pos, htfTxt: cp('htf'), moneyTxt: cp('money') })); } } }",
        "        out.push(Object.assign({}, z, { trendTxt: r.trend > 0 ? 'up' : r.trend < 0 ? 'down' : 'flat', curvePos: r.curve.pos, htfTxt: cp('htf'), moneyTxt: cp('money'), wyTxt: r.wy ? r.wy.type + ' ' + r.wy.phTxt + ' · ' + cp('wy') : 'no Wyckoff range' })); } } }")
wr('server.js',s)
s=open(B+'lib/aicouncil.js').read()
s=rep(s,"components: Object.fromEntries((z.comps || []).map(c => [c.k, c.ok == null ? 'n/a' : c.ok ? 'yes' : 'no'])), money: z.moneyTxt || 'n/a' };","components: Object.fromEntries((z.comps || []).map(c => [c.k, c.ok == null ? 'n/a' : c.ok ? 'yes' : 'no'])), money: z.moneyTxt || 'n/a', wyckoff: z.wyTxt || 'n/a' };")
s=rep(s,"and the higher-timeframe zone.\n","the higher-timeframe zone and the WYCKOFF picture (accumulation/distribution phase A-E, Spring/UTAD, LPS/LPSY).\n")
open(B+'lib/aicouncil.js','w').write(s)
s=rd('lib/aibot.js')
s=rep(s,"Multi-timeframe view, the chart with zones,","Multi-timeframe view, 🧲 WYCKOFF (accumulation PS/SC/AR/ST/Spring/LPS/SOS and distribution PSY/BC/AR/ST/UTAD/LPSY/SOW with Phases A-E drawn on the chart), the chart with zones,")
wr('lib/aibot.js',s)
print('PATCHED B OK')
