# v1.9.48 part D: 🧠 PRIME X II SUPER AI (Jarvis + every AI reads the live PRIME X / PRIME X II data). Run after a + b + c on a fresh unpack.
import os
B = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(B, '..', 'app', 'src')
p = os.path.join(A, 'server.js'); s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)
rep("PX2.start();   // v1.9.48 🧠 PRIME X II signals (owner TEST)", r"""PX2.start();   // v1.9.48 🧠 PRIME X II signals (owner TEST)
// v1.9.48 🧠 PRIME X II SUPER AI — owner: "I need advanced super artificial intelligence AI on this new prime x11"
const SAI_SYS = `You are JARVIS, the PRIME X II SUPER AI inside Sentinel FX Prime (by GB_FX). You chair a council of AIs (DeepSeek, Kimi, Qwen, GPT, Gemini, Grok, Llama).
Think like an institutional trader: supply & demand zones (grades A+ to C), Wyckoff phases (PS, SC, AR, ST, Spring, LPS, SOS / PSY, BC, UTAD, LPSY, SOW), Daily/H4/H1 trend, premium/discount, liquidity, and the PRIME X / PRIME X II signals.
RULES: use ONLY the live data given — never invent prices, levels, news or results. Give conditional plans ("IF price reaches X and shows Y, THEN ..."), never certainty, never promise wins, never predict the next candle colour. Always say what would cancel the idea.
NUMBERS (strict): quote a win rate, R or trade count ONLY if it is written in the data, copied exactly (never round up), and ALWAYS with its label: 'deep test on past prices' or 'live record'. Deep-test numbers are NOT live results — never call them live. If a live record has under 20 closed trades say it is too early to judge. PRIME X PLUS targets about 0.25R, so one loss costs about 4 wins — say so when you talk about a Plus trade. Use the JARVIS WATCH grade (CLEAR / CAUTION / DANGER) when it is given. Reply in the user's language, simple words, short headings and bullet lines (NO tables, they do not fit a phone), under 300 words unless asked for more. End with: "Not financial advice."`;
function px2AiCtx(sym, who, canEdge) {
  const now = Date.now(), L = [], own = who === 'owner', a = BY[sym], r = v => v == null ? '?' : (+v).toFixed(a ? a.dp : 5);
  L.push(`TIME ${new Date(now + 3600e3).toISOString().slice(0, 16).replace('T', ' ')} WAT`);
  if (a && a.cls !== 'synthetic') { L.push(`MARKET ${sym} (${a.name}) · price now ${r(priceOf(sym))}`);
    for (const tf of ['D', 'H4', 'H1']) { let v = null; try { v = isdOne(sym, tf, now); } catch (e) { v = null; } if (!v) continue;
      L.push(`${tf}: structure trend ${v.trend > 0 ? 'UP' : v.trend < 0 ? 'DOWN' : 'SIDEWAYS'} · ATR ${r(v.atr)} · position in range ${v.curve ? v.curve.pos : '?'} (0 = discount bottom, 1 = premium top)`);
      for (const z of (v.zones || []).slice(0, 4)) L.push(`  ${tf} ${z.d > 0 ? 'DEMAND' : 'SUPPLY'} ${r(z.bot)}–${r(z.top)} · grade ${z.grade} (${z.score}) · ${z.form} · ${z.st} · tested ${z.tests}x · ${z.dist_atr} ATR away${z.rr != null ? ' · room ' + z.rr + 'R' : ''}`);
      if (v.wy) L.push(`  ${tf} WYCKOFF ${v.wy.type === 'ACC' ? 'ACCUMULATION' : 'DISTRIBUTION'} · ${v.wy.phTxt} · range ${r(v.wy.sup)}–${r(v.wy.res)} · events ${(v.wy.ev || []).map(e => e.k + ' ' + r(e.p)).join(', ')} · range-height level ${r(v.wy.target)}`); } }
  try { const p = PX2.payload(own); if (own && p.signals) { const S2 = [...(p.signals.strong || []).map(x => ['STRONG FORMING', x]), ...(p.signals.plus || []).map(x => ['PLUS 3-ENGINE', x]), ...(p.signals.daily || []).map(x => ['DAILY+TREND', x])].slice(0, 12);
      L.push('PRIME X II SIGNALS (owner test): ' + (S2.map(([k, x]) => `${k} ${x.d > 0 ? 'BUY' : 'SELL'} ${x.sym} @${x.entry} SL ${x.sl}${x.tp ? ' TP ' + x.tp : ''} ${x.r != null ? 'closed ' + x.r + 'R' : 'open'}`).join(' | ') || 'none yet'));
      L.push('PRIME X II live records: ' + JSON.stringify(p.record)); L.push('PRIME X II DEEP TEST ON PAST PRICES (not live results): ' + JSON.stringify(p.test)); } } catch (e) { }
  try { const cl = (PLUS._st.list || []).filter(x => x.r != null), w = cl.filter(x => x.r > 0).length, R = cl.reduce((a, x) => a + (+x.r || 0), 0); L.push(`PRIME X PLUS LIVE RECORD (real closed trades): ${cl.length} closed · ${w} won${cl.length ? ' (' + Math.round(w / cl.length * 100) + '%)' : ''} · total ${R >= 0 ? '+' : ''}${R.toFixed(2)}R · target is about 0.25R per trade`); } catch (e) { }
  if (own) try { const wp = WATCH.payload(true); L.push('JARVIS WATCH GRADES NOW: ' + ((wp.items || []).slice(0, 10).map(x => `${x.kind} ${x.d > 0 ? 'BUY' : 'SELL'} ${x.sym} ${x.lvl === 'red' ? 'DANGER' : x.lvl === 'amber' ? 'CAUTION' : 'CLEAR'} ${x.score}${x.used != null ? ' · stop used ' + x.used + '%' : ''}${x.prog != null ? ' · target ' + x.prog + '%' : ''} (${(x.F || []).map(f => f.t.replace(/^\S+\s/, '')).join('; ')})`).join(' | ') || 'none'));
    const rg = wp.rec; if (rg) L.push('WATCH LIVE RECORD BY GRADE AT ENTRY: ' + ['green', 'amber', 'red'].map(g => `${g} ${rg[g].n} closed${rg[g].n ? ' ' + rg[g].win + '% ' + rg[g].r + 'R' : ''}`).join(' · ')); } catch (e) { }
  if (own || canEdge) try { const ep = EDGE.payload(PLUS._st.list, priceOf, [], own); L.push('PRIME X open trades: ' + ([...(ep.plus || []), ...(ep.daily || [])].filter(x => x.st === 'open' && !x.test).slice(0, 10).map(x => `${x.src} ${x.d > 0 ? 'BUY' : 'SELL'} ${x.sym} @${x.entry} SL ${x.slNow || x.sl}${x.tp ? ' TP ' + x.tp : ''}`).join(' | ') || 'none')); } catch (e) { }
  try { const f = FL.pubPayload(); L.push(`FORMING SIGNALS live record: ${f.rec.n} closed · ${f.rec.wins} won (${f.rec.win}%) · open: ${(f.open || []).slice(0, 8).map(x => `${x.side} ${x.sym} @${x.entry}`).join(' | ') || 'none'}`); } catch (e) { }
  for (const tf of ['H4', 'D']) { const sc = ISDS[tf]; if (!sc) continue; L.push(`${tf} ZONES WITH PRICE AT THEM (all markets): ${(sc.rows || []).slice(0, 8).map(z => `${z.sym} ${z.d > 0 ? 'demand' : 'supply'} ${z.grade}${z.rr != null ? ' room ' + z.rr + 'R' : ''}`).join(', ') || 'none'}`); L.push(`${tf} WYCKOFF PHASE C/D/E: ${(sc.wys || []).slice(0, 8).map(w => `${w.sym} ${w.type} ${w.phase}`).join(', ') || 'none'}`); }
  return L.join('\n');
}
const SAI = { used: {}, cache: {} };
function saiWarm() { for (const tf of ['H4', 'D']) try { isdPayload(new URL('http://x/api/isd/scan?tf=' + tf), 'owner'); } catch (e) { } }   // fills the all-market scan the AI reads
PX2.setAi(async sig => { const ctx = px2AiCtx(sig.sym, 'owner', true); const q = `A NEW ${sig.kind} signal just fired: ${sig.d > 0 ? 'BUY' : 'SELL'} ${sig.sym} entry ${sig.entry} SL ${sig.sl}${sig.tp ? ' TP ' + sig.tp : ''}.\nIn under 120 words: why it fired, what supports it (zones, Wyckoff, trend), the main risk, and what would cancel it.\n\nLIVE DATA:\n${ctx}`;
  const r = await COUNCIL.ask(SAI_SYS, q, false); return r.answer.name + ': ' + r.answer.text; });
async function saiRoute(req, res, who) {
  const b = await readBody(req), op = String(b.op || 'ask'), deep = !!b.deep, sym = String(b.sym || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  const m = who === 'member' ? memOf(req) : null, uk = m ? m.id : 'owner', day = new Date(Date.now() + 3600e3).toISOString().slice(0, 10);
  const u = SAI.used[uk] && SAI.used[uk].d === day ? SAI.used[uk] : (SAI.used[uk] = { d: day, n: 0 });
  if (who !== 'owner' && u.n >= 25) return send(res, 429, { error: 'You used today\'s 25 Super AI questions. More tomorrow.' });
  let q = String(b.q || '').trim().slice(0, 1500);
  if (op === 'analyse') q = `Full institutional analysis of ${sym}: Daily → H4 → H1 story, the zones that matter, the Wyckoff phase, where smart money is likely positioned, then a BUY plan and a SELL plan written as IF/THEN with the levels from the data, and which one the data favours and why. Mention any PRIME X / PRIME X II signal on it.`;
  else if (op === 'best') q = 'Scan everything in the data across ALL markets: rank the 3 best opportunities right now (PRIME X II signals first, then PRIME X trades, then A/B zones with price at them and Wyckoff Phase C/D). For each: market, side, the level to watch, why, and what would cancel it.';
  else if (!q) return send(res, 400, { error: 'Type your question first' });
  if (op === 'best' || /all markets|best|scan|every market/i.test(q)) saiWarm();
  const ck = op + '|' + sym + '|' + deep + '|' + who; if (op !== 'ask' && SAI.cache[ck] && Date.now() - SAI.cache[ck].at < 5 * 60e3) return send(res, 200, { ...SAI.cache[ck].v, cached: true });
  try { u.n++; const t0 = Date.now(); const r = await COUNCIL.ask(SAI_SYS, `${q}\n\nLIVE DATA:\n${px2AiCtx(sym || 'XAUUSD', who, who === 'owner' || !!(m && MB.has(m, 'edge')))}`, deep);
    const v = { ok: true, mode: r.mode, by: r.answer.name, model: r.answer.model, text: r.answer.text, views: (r.views || []).map(x => ({ name: x.name, model: x.model, ms: x.ms })), ms: Date.now() - t0, left: who === 'owner' ? null : 25 - u.n };
    if (op !== 'ask') SAI.cache[ck] = { at: Date.now(), v }; return send(res, 200, v);
  } catch (e) { u.n = Math.max(0, u.n - 1); return send(res, 502, { error: 'The AIs are busy (' + String(e.message || e).slice(0, 90) + '). Try again in a minute. Adding free keys in the owner panel makes Super AI much faster.' }); }
}""")
rep("  if (req.who === 'member' && await memberGate(req, res, url)) return;\n", "  if (req.who === 'member' && await memberGate(req, res, url)) return;\n  if (url.pathname === '/api/px2/ai' && req.method === 'POST' && (req.who === 'owner' || req.who === 'member')) return saiRoute(req, res, req.who);   // v1.9.48 🧠 PRIME X II SUPER AI\n")
open(p, 'w').write(s); print('PATCHED D OK')
