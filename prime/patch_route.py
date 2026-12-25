R='/home/user/prime/app/src/'
def sub(path, old, new, cnt=1):
    s=open(R+path).read(); n=s.count(old); assert n==cnt,(path,old[:70],n); open(R+path,'w').write(s.replace(old,new))
F='lib/fvg-route.js'
sub(F, "// SENTINEL METALS · strict multi-agent route (owner Nov 8: gold & silver, FVG / iFVG + SMC + ICT + sessions, 94% mode, SL locked).",
 "// SENTINEL FX PRIME · TREND family (4 agents: HTF · Structure · Risk Guardian · News Shield). Built on the Metals ACTIVE STRICT route\n// plus the Weekly + Daily HTF agent, 3% spread rule and TP1 = 0.08 x stop. REVERSION family lives in prime-route.js.")
sub(F, "const E = require('./engine'), FV = require('./fvg'), MA = require('./metals-agents');",
 "const E = require('./engine'), FV0 = require('./fvg'), MA = require('./metals-agents'), PR = require('./prime-route');\nconst FV = { ...FV0, LIVE: { ...FV0.LIVE, k: PR.OPT.k } };   // Prime: TP1 = 0.08 x stop")
sub(F, "const spreadOf = a => a.spr || E.SPREAD[a.cls] || 0.0003;", "const spreadOf = a => a.spr || E.SPREAD[a.cls] || 0.0003;\nconst costAt = (a, px, dist) => a.sprPx != null ? a.sprPx / dist : spreadOf(a) * px / dist;   // spread as a share of the stop")
sub(F, "const S = P.settings, spread = cost <= (S.maxCostPct || 4) / 100;", "const S = P.settings, spread = cost <= (S.maxCostPct || 3) / 100;")
sub(F, "  const cost = spreadOf(a) * s.entry / s.dist, mg = metalsAgents(c.FP, last, s.d, T);",
 "  const cost = costAt(a, s.entry, s.dist), mg = metalsAgents(c.FP, last, s.d, T), htf = PR.htfTrend(hist && hist.d1, T);")
sub(F, "fvg: { kind: s.kind, top: s.zone.top, bot: s.zone.bot, born: s.zone.born, daily: dD }, metals: mg };",
 "fvg: { kind: s.kind, top: s.zone.top, bot: s.zone.bot, born: s.zone.born, daily: dD }, metals: mg, htf, prime: { fam: 'TREND', htf } };")
sub(F, "route: 'METALS', fam: 'FVG', tier: 'STRICT'", "route: 'PRIME', fam: 'TREND', tier: 'STRICT'")
sub(F, "  const ag = r.council.agents, m = r.metals || {};\n  if (!m.smc1)",
 "  const ag = r.council.agents, m = r.metals || {};\n  if ((ctx.openAll || 0) >= 8) why.push('Risk Guardian: 8 trades already open (max)');\n  if (r.fam === 'REVERSION') {\n    if (!ag.risk.pass) why.push('Risk Guardian: ' + Object.entries(ag.risk.ch).filter(([, ok]) => !ok).map(([k]) => k === 'spread' ? `spread ${(100 * r.cost).toFixed(1)}% of stop > 3%` : k).join(', '));\n    if (!ag.news.pass) why.push('News Shield: high-impact news window');\n    return why;\n  }\n  if (!r.htf || r.htf.dir !== r.d) why.push('HTF agent: Weekly + Daily do not both point the trade direction');\n  if (!m.smc1)")
sub(F, "    cost = spreadOf(a) * edge / dist;", "    cost = costAt(a, edge, dist);")
sub(F, "  const s = [...(opt.daily ? [st('d1', !!b.dD && b.dD === b.d4)] : []), st('t4h', !!b.d4),",
 "  const htf = PR.htfTrend(hist && hist.d1, T), rv = PR.reversionForming(P, hist);\n  const s = [st('w1d1', d ? htf.dir === d : null), st('t4h', !!b.d4),")
sub(F, "st('spread', cost == null ? null : cost <= (S.maxCostPct || 4) / 100)", "st('spread', cost == null ? null : cost <= (S.maxCostPct || 3) / 100)")
sub(F, "  const ag = [['Storyline 4H/1H', d ? 1 : 0, d ? '' : 'trend', null], ['SMC 1H', mg.smc1 ? 1 : 0, mg.smc1 ? '' : 'structure', null], ['SMC 4H', mg.smc4 ? 1 : 0, mg.smc4 ? '' : 'structure', null],\n    ['Session (London→NY)', mg.kz ? 1 : 0, mg.kz ? mg.session : 'next ' + (nk ? nk.name : ''), null], ['FVG / iFVG', z ? 1 : 0, z ? '' : 'zone', null]];",
 "  const htfOk = !!d && htf.dir === d, strOk = !!(mg.smc1 && mg.smc4 && mg.kz && z);\n  const ag = [['① HTF agent · Weekly ' + (htf.w > 0 ? '▲' : htf.w < 0 ? '▼' : '—') + ' Daily ' + (htf.d > 0 ? '▲' : htf.d < 0 ? '▼' : '—') + ' 4H/1H ' + (d > 0 ? '▲' : d < 0 ? '▼' : '—'), htfOk ? 1 : 0, htfOk ? '' : 'trend', null],\n    ['② Structure agent · SMC 1H ' + (mg.smc1 ? '✓' : '✗') + ' · SMC 4H ' + (mg.smc4 ? '✓' : '✗') + ' · session ' + (mg.kz ? '✓' : '✗') + ' · FVG ' + (z ? '✓' : '✗'), strOk ? 1 : 0, strOk ? '' : 'structure', null]];\n  if (rv) ag.push(['② Structure agent · REVERSION (cross) · 1H stretch ' + (rv.z > 0 ? '+' : '') + rv.z + ' / ±' + rv.need + ' ATR', Math.abs(rv.z) >= rv.need ? 1 : 0, Math.abs(rv.z) >= rv.need ? '' : 'stretch', null]);")
sub(F, "  if (cn) ag.push(['Risk Guardian', cn.agents.risk.pass ? 1 : 0,", "  if (cn) ag.push(['③ Risk Guardian', cn.agents.risk.pass ? 1 : 0,")
sub(F, "['News Shield', cn.agents.news.pass ? 1 : 0,", "['④ News Shield', cn.agents.news.pass ? 1 : 0,")
sub(F, "  else ag.push(['News Shield', nw && nw.block ? 0 : 1,", "  else ag.push(['④ News Shield', nw && nw.block ? 0 : 1,")
sub(F, "    metals: { smc1: mg.s1, smc4: mg.s4, session: mg.session, nextKz: nk, pd: mg.pd } };",
 "    metals: { smc1: mg.s1, smc4: mg.s4, session: mg.session, nextKz: nk, pd: mg.pd }, htf, rev: rv };")
# reversion plan shown when no trend plan
sub(F, "  return out;\n}\n\nmodule.exports",
 "  if (!out.plan && rv && rv.plan) { out.plan = rv.plan; out.stage = rv.plan.stage === 'ready' ? 'agents' : 'forming'; out.pct = rv.pct; out.d = rv.d; }\n  return out;\n}\n\nmodule.exports")
# engine: per-signal time stop
sub('lib/engine.js', "if (b.t + TF.m5 - sig.t > 24 * 3600e3) { close(b.c, 'EXPIRED', '24h time stop'); return; }",
 "if (b.t + TF.m5 - sig.t > (sig.tsH || 24) * 3600e3) { close(b.c, 'EXPIRED', `${sig.tsH && sig.tsH !== 24 ? sig.tsH / 24 + '-day' : '24h'} time stop`); return; }")
print('route ok')
