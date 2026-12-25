import re, shutil, os
B='/home/user/prime/app/src/'; V='/home/user/prime/v1948/'
def rd(f): return open(B+f).read()
def wr(f,s): open(B+f,'w').write(s)
def rep(s,a,b,n=1):
    c=s.count(a); assert c==n,(a[:90],c); return s.replace(a,b)
shutil.copy(V+'isd.js',B+'lib/isd.js'); shutil.copy(V+'aicouncil.js',B+'lib/aicouncil.js')
# ── server
s=rd('server.js')
blk=r'''/* v1.9.48 🏦 PRIME X II · INSTITUTIONAL S&D PRO + 🧠 JARVIS AI COUNCIL (inside PRIME X · its signals say PRIME X II · owner 🧪 test, members see the zone map when the owner allows) */
const ISD = require('./lib/isd'), ISDC = {}, ISDS = {};
const COUNCIL = require('./lib/aicouncil')({ dataDir: DATA, load, save, log: m => console.log(m), emitOwner: x => { try { Push.sendOwner({ edge: true, tag: 'test_tube', p: 4, ...x }, owner.endpoints || [], owner.topic).catch(() => {}); } catch (e) { console.error('council emit', e.message); } } });
let isdFlow = { at: 0, mk: {} };
function isdMoney(sym) { const now = Date.now(); if (now - isdFlow.at > 120e3) { try { const fp = FLOW.payload(false); isdFlow = { at: now, mk: Object.fromEntries((fp.mk || []).map(x => [x.sym, x.sc || {}])) }; } catch (e) { isdFlow = { at: now, mk: {} }; } } const q = isdFlow.mk[sym]; return q ? { big: q.big, crowd: q.crowd } : {}; }
function isdOne(sym, tf, now) {
  const ck = sym + '|' + tf, c = ISDC[ck]; if (c && now - c.at < 60e3) return c.v;
  const a = MARKETS.find(m => m.sym === sym), st = a && S[a.sym]; if (!a || !st || a.cls === 'synthetic' || a.src === 'deriv') return null;
  const src = tf === 'D' ? st.d1 : tf === 'H4' ? st.h4 : st.h1; if (!src || !src.length) return null;
  const htf = tf === 'D' ? [] : tf === 'H4' ? ((isdOne(sym, 'D', now) || {}).zones || []) : [...((isdOne(sym, 'H4', now) || {}).zones || []), ...((isdOne(sym, 'D', now) || {}).zones || [])];
  let kl = []; try { const k = KL.detect(src, tf, now, priceOf(sym)); kl = k ? k.levels : []; } catch (e) { kl = []; }
  const cost = BY[sym] && BY[sym].sprPx != null && isFinite(BY[sym].sprPx) ? BY[sym].sprPx * 1.3 : 0;
  let v = null; try { v = ISD.detect(src, tf, now, priceOf(sym), { htf, money: isdMoney(sym), kl, cost }); } catch (e) { console.error('isd', sym, tf, e.message); }
  if (v) for (const z of v.zones) { z.sym = sym; z.dp = a.dp; z.cost = cost; }
  ISDC[ck] = { at: now, v }; return v;
}
const isdSlim = z => ({ id: z.id, sym: z.sym, dp: z.dp, tf: z.tf, d: z.d, form: z.form, type: z.type, grade: z.grade, score: z.score, st: z.st, tests: z.tests, dist_atr: z.dist_atr, top: z.top, bot: z.bot, prox: z.prox, dist: z.dist, stop: z.stop, opp: z.opp, rr: z.rr, mult: z.mult, comps: z.comps });
function isdPayload(url, who) {
  const own = who === 'owner', now = Date.now(), q = url.searchParams.get('tf'), tf = ['D', 'H4', 'H1'].includes(q) ? q : 'H4';
  if (url.pathname === '/api/isd/scan') {
    const c = ISDS[tf]; let rows;
    if (c && now - c.at < 90e3) rows = c.rows; else { rows = [];
      for (const a of ON()) { const st = S[a.sym]; if (!st || a.cls === 'synthetic' || a.src === 'deriv') continue; const r = isdOne(a.sym, tf, now); if (!r) continue;
        for (const z of r.zones) if (z.dist_atr <= 0.6 && z.score >= 55) rows.push(isdSlim(z)); }
      rows.sort((x, y) => y.score - x.score || x.dist_atr - y.dist_atr); rows = rows.slice(0, 60); ISDS[tf] = { at: now, rows }; }
    return { tf, at: now, rows: rows.map(z => own ? { ...z, ai: COUNCIL.forZone(z.id) } : z), research: ISD.RESEARCH };
  }
  const sym = url.searchParams.get('s'), a = MARKETS.find(m => m.sym === sym);
  if (!a) return { error: 'Unknown market', research: ISD.RESEARCH };
  if (a.cls === 'synthetic' || a.src === 'deriv') return { sym, error: 'PRIME X II zones are for forex, metals, oil and crypto (synthetics are watch-only).', research: ISD.RESEARCH };
  const r = isdOne(sym, tf, now); if (!r) return { sym, dp: a.dp, error: 'Candles for ' + sym + ' are still loading. Try again in a minute.', research: ISD.RESEARCH };
  const mtf = {}, mz = z => z ? { g: z.grade, s: z.score, top: z.top, bot: z.bot, da: z.dist_atr, st: z.st } : null;
  for (const t of ['D', 'H4', 'H1']) { const x = isdOne(sym, t, now); if (!x) continue; const nz = d => x.zones.filter(z => z.d === d).sort((p, q2) => p.dist_atr - q2.dist_atr)[0]; mtf[t] = { trend: x.trend, pos: x.curve.pos, dem: mz(nz(1)), sup: mz(nz(-1)) }; }
  return { sym, name: a.name, dp: a.dp, ...r, zones: r.zones.map(z => own ? { ...isdSlim(z), ai: COUNCIL.forZone(z.id) } : isdSlim(z)), mtf, research: ISD.RESEARCH };
}
function isdCandidates(now, force) { const out = [];
  for (const a of ON()) { const st = S[a.sym]; if (!st || a.cls === 'synthetic' || a.src === 'deriv') continue;
    for (const tf of ['H4', 'D']) { const r = isdOne(a.sym, tf, now); if (!r) continue;
      for (const z of r.zones) { if (!z.side || z.st === 'in' || z.dist_atr > 1.0 || z.score < 55) continue; const rv = COUNCIL.forZone(z.id); if (!force && rv && now - rv.t < 6 * 3600e3) continue;
        const cp = k => (z.comps.find(c => c.k === k) || {}).txt;
        out.push(Object.assign({}, z, { trendTxt: r.trend > 0 ? 'up' : r.trend < 0 ? 'down' : 'flat', curvePos: r.curve.pos, htfTxt: cp('htf'), moneyTxt: cp('money') })); } } }
  return out.sort((x, y) => y.score - x.score || x.dist_atr - y.dist_atr).slice(0, 8); }
{ const tick = () => { try { if (COUNCIL._D.on) COUNCIL.run(isdCandidates(Date.now()), 'auto').catch(e => console.error('council', e.message)); } catch (e) { console.error('council', e.message); } };
  setTimeout(tick, 4 * 60e3).unref?.(); setInterval(tick, 30 * 60e3).unref?.();
  setInterval(() => { try { COUNCIL.track(sym => (S[sym] && S[sym].m5) || null); } catch (e) { console.error('council track', e.message); } }, 120e3).unref?.(); }
'''
s=rep(s,"setInterval(() => checkNewsPrealerts().catch(", blk+"setInterval(() => checkNewsPrealerts().catch(")
a="  if (p.startsWith('/api/keys') && p !== '/api/keyagents' && !MB.has(m, 'keys')) {"
s=rep(s,a,"  if (p === '/api/isd/council') { send(res, 403, { error: 'Owner only' }); return true; }   // v1.9.48\n  if (p.startsWith('/api/isd') && !MB.has(m, 'isd')) { send(res, 403, { error: '🔒 PRIME X II is locked by the owner', locked: 'isd' }); return true; }   // v1.9.48\n"+a)
a="    if (url.pathname === '/api/keys' || url.pathname === '/api/keys/scan') return"
s=rep(s,a,"    if (url.pathname === '/api/isd/council') return req.who === 'owner' ? send(res, 200, COUNCIL.payload(true)) : send(res, 403, { error: 'Owner only' });   // v1.9.48\n    if (url.pathname === '/api/isd' || url.pathname === '/api/isd/scan') return req.who === 'owner' || req.who === 'member' ? send(res, 200, isdPayload(url, req.who)) : send(res, 403, { error: 'Locked', locked: 'isd' });   // v1.9.48\n"+a)
a="        if (url.pathname === '/api/owner/formlog') {"
s=rep(s,a,"        if (url.pathname === '/api/owner/isd') { let r = {}; try { if (body.op === 'keys') r.keys = COUNCIL.setKeys(body.keys || {}); else if (body.op === 'run') r.run = await COUNCIL.run(isdCandidates(Date.now(), true), 'owner'); else if (body.op === 'test') r.test = await COUNCIL.test(); else if (body.op === 'set') COUNCIL.set(body); } catch (e) { r.error = e.message; } return send(res, 200, { ...r, council: COUNCIL.payload(true) }); }   // v1.9.48\n"+a)
a="  try { if (can('news')) { const hi = (news.items || [])"
s=rep(s,a,"  try { if (can('isd') && sym && BY[sym]) { const r = isdOne(sym, 'H4', now); if (r && r.zones.length) L.push(`🏦 PRIME X II zones ${sym} H4 (institutional S&D map; PRIME X II signals are an owner test): ` + r.zones.slice(0, 5).map(z => `${z.d > 0 ? 'DEMAND' : 'SUPPLY'} ${z.grade} ${z.score}/100 ${z.form} ${fx(z.bot, BY[sym].dp)}-${fx(z.top, BY[sym].dp)} ${z.st === 'in' ? '(price inside)' : z.dist_atr + ' ATR away'}`).join(' · ')); } if (own) L.push(COUNCIL.brief()); } catch (e) { }   // v1.9.48\n"+a)
s=rep(s,"const PRIME_BUILD = '1.9.47';","const PRIME_BUILD = '1.9.49';")
wr('server.js',s)
# ── members
s=rd('lib/members.js')
a="  { k: 'agents', label: '🤖 Key Level Agents (signals)', open: false },"
s=rep(s,a,a+"\n  { k: 'isd', label: '🏦 PRIME X II (Institutional S&D)', open: false },   // v1.9.48 owner-only grant (not in \"Unlock all\")")
wr('lib/members.js',s)
# ── John (server)
s=rd('lib/aibot.js')
NAV="  [/\\b(prime ?x ?(ii|2|two|ll)|institutional|supply (and|&|n) demand|s ?(&|and|n) ?d zones?|demand zones?|supply zones?|jarvis|ai council)\\b/i, 'isd', '🏦 PRIME X II'],   /* v1.9.48 */\n"
a="  [/\\b(signals? ?board|edge ?board|today'?s best|best signal of the day)\\b/i, 'edge', '💠 PRIME X'],   /* v1.9.32 */\n"
s=rep(s,a,NAV+a)
s=rep(s,"'edge', 'gs', 'keys', 'agents', 'more'].concat(","'edge', 'isd', 'gs', 'keys', 'agents', 'more'].concat(")
a="  keys: 'KEY LEVELS SCREEN:"
s=rep(s,a,"  isd: 'PRIME X II SCREEN (inside PRIME X, switch 💠 PRIME X | 🏦 PRIME X II at the top): institutional supply & demand zones on Daily/H4/H1, each graded A+ to C from 16 components (formation RBR/DBR/DBD/RBD, leg-out, time at base, freshness, FVG, sweep, BOS, volume, session, premium/discount, trend, higher-TF nesting, big money + crowd, room, inducement, round number, Key Level). Multi-timeframe view, the chart with zones, the zone list (tap 16 components), and price-at-a-zone-now for all markets. Owner: Jarvis AI Council (GPT, DeepSeek, Grok, Gemini, Kimi, Llama, Qwen vote TAKE/WATCH/SKIP) and PRIME X II 🧪 test signals with a live record per AI. The deep test found zones alone did not pay, so PRIME X II signals stay an owner test.',\n"+a)
a="- 🔄 Reversal: places where price may turn. Display only.\n"
if s.count(a)==1: s=s.replace(a,a+"- 🏦 PRIME X II (inside PRIME X): institutional supply & demand zones graded A+ to C from 16 components + Jarvis AI Council. PRIME X II signals are an owner test; members see the zone map when the owner allows.\n")
wr('lib/aibot.js',s)
# ── app
s=rd('public/app.js')
a="    [/\\b(signals? ?board|edge ?board|today'?s best|best signal of the day)\\b/i, 'edge', '💠 PRIME X'],\n"
s=rep(s,a,NAV.replace("  [","    [",1).replace("   /* v1.9.48 */","")+a)
s=rep(s,"const P = [[/^(money ?flow|money|flow)$/, 'flow', 'Money Flow'],","const P = [[/^(prime x (ii|2|two|ll)|prime x2|institutional|supply and demand|s and d|zones|jarvis|ai council)$/, 'isd', 'PRIME X II'], [/^(money ?flow|money|flow)$/, 'flow', 'Money Flow'],")
s=rep(s,"keys: 'keys', 'key levels': 'keys' };","keys: 'keys', 'key levels': 'keys', isd: 'isd', 'prime x ii': 'isd', 'prime x 2': 'isd', 'supply and demand': 'isd', institutional: 'isd' };")
s=rep(s,"const k = tab === 'gs' || tab === 'edge' || tab === 'keys' || tab === 'agents' ?","const k = tab === 'gs' || tab === 'edge' || tab === 'isd' || tab === 'keys' || tab === 'agents' ?")
s=rep(s,"['edge', '💠 PRIME X'], ['plus', '💎 Prime Plus'], ['gs', '🎯 Gap Sniper'], ['keys', '🔑 Key Levels']","['edge', '💠 PRIME X'], ['isd', '🏦 PRIME X II'], ['plus', '💎 Prime Plus'], ['gs', '🎯 Gap Sniper'], ['keys', '🔑 Key Levels']")
s=rep(s,"&& (k !== 'agents' || m.feats.includes('agents'))) }","&& (k !== 'agents' || m.feats.includes('agents')) && (k !== 'isd' || m.feats.includes('isd'))) }")
s=rep(s,"const MINE = '1.9.47';","const MINE = '1.9.49';")
s=s.rstrip('\n')+'\n'+open(V+'front.js').read()
wr('public/app.js',s)
print('PATCHED OK')
