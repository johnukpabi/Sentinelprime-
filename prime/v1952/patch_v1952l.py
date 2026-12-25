# v1.9.52l — owner Nov 16 "Only in PRIME X II": old Forming signals back to normal (sent + auto-traded as before on Signals / PRIME X);
#   the FULL CHECK (every agent + 4H A/B zone + 7 proven markets) becomes the ⭐ lane of PRIME X II with its own alert + record. Apply on v1952k.
def load(p): return open(p).read()
def rep(s,a,b,n=1):
    c=s.count(a); assert c==n,(a[:80],c); return s.replace(a,b)
p='app/src/lib/forming-log.js'; s=load(p)
s=rep(s,"const gList = () => L.paper.filter(t => (t.v || 'safe') === 'safe' && (t.pub || !t.tier));   /* v1.9.52k safety switch judges what was really sent (+ the old record) */",
"const gList = () => L.paper.filter(t => (t.v || 'safe') === 'safe');   /* v1.9.52l back to the whole Forming record */")
s=rep(s,"""        if (g && g.tier !== 'strong') { t.watch = 1; save(); say('FORM', `🔍 ${t.sym} ${t.side} forming kept as WATCH ONLY (${g.tier === 'full' ? 'full check passed, not ⭐ zone / proven market' : 'full check not passed'}) · not sent`, t.sym, 'info'); }
        else if (!L.sig || !L.sig.paused) {""",
"""        if (!L.sig || !L.sig.paused) {   /* v1.9.52l: every Forming signal is sent as before; the full check only decides the PRIME X II ⭐ lane */""")
open(p,'w').write(s)
p='app/src/server.js'; s=load(p)
s=rep(s,"title: `${t.tier === 'strong' ? '⭐ FULL CHECK · ' : ''}📒 FORMING SIGNAL · ${t.side === 'BUY' ? '🟢' : '🔴'} ${t.side} ${t.sym} · Q${t.q}`, body: `${t.tier === 'strong' ? '✅ Every agent passed + strong 4H zone + proven market\\n' : ''}🕒 Released",
"title: `📒 FORMING SIGNAL · ${t.side === 'BUY' ? '🟢' : '🔴'} ${t.side} ${t.sym} · Q${t.q}`, body: `🕒 Released")
s=rep(s,"""      const inf = PX2.info(m.sym, pl.d || f.d, 'H4'), zOk = !!(inf.z && /^A|^B/.test(inf.z.grade));""",
"""      const inf = PX2.info(m.sym, pl.d || f.d, 'H4'), zOk = !!(inf.z && /^A|^B/.test(inf.z.grade));
      let fc = null; try { fc = fullCheck({ sym: m.sym, d: pl.d || f.d, fam: pl.fam || f.best, entry: +pl.entry }, f); } catch (e) { fc = null; }   /* v1.9.52l ⭐ = FULL CHECK */
      const agMiss = fc ? fc.chk.slice(0, -2).filter(c => !c[1]).map(c => c[0]) : ['full check not read'];""")
s=rep(s,"""        [['📒 Forming plan ' + pct + '% built', pct >= 100, false], ['🏦 4H A/B zone with it' + (inf.z ? ' · ' + inf.z.grade + ' ' + inf.z.score : ' (none yet)'), zOk, true]]); } } catch (e) { }""",
"""        [['📒 Forming plan ' + pct + '% built', pct >= 100, false], ['✅ Full check · every agent passes' + (agMiss.length ? ' (missing: ' + agMiss.join(', ') + ')' : ''), !agMiss.length, true], ['🏦 4H A/B zone with it' + (inf.z ? ' · ' + inf.z.grade + ' ' + inf.z.score : ' (none yet)'), zOk, true], ['🎯 Proven market (1 of 7)', FC_MKTS.has(m.sym), true]]); } } catch (e) { }""")
open(p,'w').write(s)
p='app/src/lib/px2.js'; s=load(p)
s=rep(s,"""strong = !!(inf.z && /^A|^B/.test(inf.z.grade)) && !wv.red;
        ST.form[t.id] = { at: now, strong, wl: wv.lvl, wblock: wv.red ? wv.why : null, ...inf }; ch = true;""",
"""strong = (t.tier ? t.tier === 'strong' : !!(inf.z && /^A|^B/.test(inf.z.grade))) && !wv.red;   /* v1.9.52l ⭐ = FULL CHECK (every agent + 4H A/B zone + proven market) */
        ST.form[t.id] = { at: now, strong, chk: t.chk || null, wl: wv.lvl, wblock: wv.red ? wv.why : null, ...inf }; ch = true;""")
s=rep(s,"title: `🧪 ⭐ PRIME X II · STRONG FORMING ${t.side === 'BUY' ? '🟢 BUY' : '🔴 SELL'} ${t.sym}`,",
"title: `⭐ PRIME X II · FULL CHECK FORMING ${t.side === 'BUY' ? '🟢 BUY' : '🔴 SELL'} ${t.sym}`,")
s=rep(s,"body: `📒 Forming signal in a 4H ${inf.z.grade} ${t.d > 0 ? 'demand' : 'supply'} zone · Entry",
"body: `✅ Every agent passed · 4H ${inf.z ? inf.z.grade : 'A/B'} ${t.d > 0 ? 'demand' : 'supply'} zone · proven market · Entry")
s=rep(s,"note(ST.form, t.id, { kind: 'PRIME X II STRONG FORMING (Forming signal in a 4H ' + inf.z.grade + ' zone)',",
"note(ST.form, t.id, { kind: 'PRIME X II FULL CHECK FORMING (every agent passed, 4H ' + (inf.z ? inf.z.grade : 'A/B') + ' zone, proven market)',")
s=rep(s,"strong: v.strong, z: v.z,","strong: v.strong, chk: v.chk || null, z: v.z,")
open(p,'w').write(s)
p='app/src/public/app.js'; s=load(p)
# Signals-page Forming box back to the old look (no gate box / badge)
s=rep(s,"""${GT ? ' that pass the ⭐ FULL CHECK' : ' with the safety checks passing'}""",""" with the safety checks passing""")
s=rep(s,"""Record of this rule since ${hm(FS.since)} WAT (every trade counted, losses never hidden)</div>${gateBox}""","""Record of this rule since ${hm(FS.since)} WAT (every trade counted, losses never hidden)</div>""")
s=rep(s,"""${t.tier === 'strong' ? '<div style="margin-top:6px;font-size:11px;font-weight:800;color:#9fe870">⭐ FULL CHECK · every agent ✅ · strong 4H zone ✅ · proven market ✅</div>' : ''}""","")
# PRIME X II labels
n=s.count("⭐ STRONG FORMING"); assert n>=6, n
s=s.replace("⭐ STRONG FORMING","⭐ FULL CHECK FORMING")
s=rep(s,"SIf = { strong: 'if the Forming signal fires inside a 4H A/B zone',","SIf = { strong: 'if the Forming signal fires with every agent passing, a 4H A/B zone and a proven market',")
s=rep(s,"""It becomes ⭐ FULL CHECK FORMING if the Forming signal fires inside the zone.""","""It becomes ⭐ FULL CHECK FORMING if the Forming signal fires with every check passing.""")
s=rep(s,"""else ii = v.strong ? '<b class="cy">✅ ⭐ FULL CHECK FORMING ✓ · inside a 4H A/B zone</b>' : '<span style="color:#f59e0b">✖ not STRONG: no 4H A/B zone with it</span>';""",
"""else ii = v.strong ? '<b class="cy">✅ ⭐ FULL CHECK FORMING ✓ · every agent · 4H A/B zone · proven market</b>' : `<span style="color:#f59e0b">✖ not FULL CHECK: ${e2(((v.chk || []).filter(c => !c[1]).map(c => c[0]).join(' · ')) || 'no 4H A/B zone with it')}</span>`;""")
open(p,'w').write(s)
print('l ok')
