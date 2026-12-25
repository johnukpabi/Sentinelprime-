# v1.9.54 🧠 WYCKOFF INTELLIGENCE SUITE (Dropbox /Prime_XLL_Wyckoff_Agent_Suite.md · owner: "Now l am giving you an order build it"). Apply on a CLEAN 53e unpack.
# New files lib/wy-suite.js + lib/wy-suite-run.js are copied from prime/v1952/src54/.
import shutil
B='/home/user/prime/app/src/'
for f in ['wy-suite.js','wy-suite-run.js']: shutil.copy('/home/user/prime/v1952/src54/'+f, B+'lib/'+f)
def rep(f,a,b,n=1):
    s=open(B+f).read(); c=s.count(a); assert c==n,(f,c,a[:90]); s=s.replace(a,b); open(B+f,'w').write(s)
S='server.js'
rep(S,"setTimeout(() => { try { WYW.scan(Date.now(), true); } catch (e) { } setInterval(() => { try { WYW.scan(); } catch (e) { console.error('[wyw]', e.message); } }, 5 * 60e3).unref?.(); }, 6 * 60e3).unref?.();",
      "setTimeout(() => { try { WYW.scan(Date.now(), true); } catch (e) { } try { SUITE.run(Date.now(), true); } catch (e) { console.error('[suite]', e.message); } setInterval(() => { try { WYW.scan(); } catch (e) { console.error('[wyw]', e.message); } try { SUITE.run(); } catch (e) { console.error('[suite]', e.message); } }, 5 * 60e3).unref?.(); }, 6 * 60e3).unref?.();   /* v1.9.54: the Suite runs right after the Wyckoff scan (same cached zones, no extra CPU spike) */")
rep(S,"    try { for (const t of WYW.openTrades()) L.push({ key: 'W:' + t.id,",
      "    try { for (const t of SUITE.openIdeas()) L.push({ key: 'U:' + t.id, kind: 'WYCKOFF SUITE (paper)', sym: t.sym, d: t.d, entry: t.entry, sl: t.sl, tp: t.tp, open: true, pub: false }); } catch (e) { }   /* v1.9.54 */\n    try { for (const t of WYW.openTrades()) L.push({ key: 'W:' + t.id,")
rep(S,"    return L; } });\n","""    return L; } });
// v1.9.54 🧠 WYCKOFF INTELLIGENCE SUITE — 11 agents · NO TRADE / WATCH / CONDITIONAL SETUP · owner only · paper only · never places an order
const SUITE = require('./lib/wy-suite-run')({ load, save, S, isdOne, priceOf, log: m => console.log(m),
  markets: () => ON().filter(a => a.cls !== 'synthetic' && a.src !== 'deriv' && S[a.sym] && S[a.sym].snap),
  liveOf: sym => F.live[sym] || null, spreadOf: sym => { const a = BY[sym]; return a && a.sprPx != null && isFinite(a.sprPx) ? +a.sprPx : null; }, calendar: () => news.calendar || [],
  prime: sym => { const L = []; try { for (const s of signals) if (!s.bt && isOpen(s) && s.sym === sym) L.push({ src: 'PRIME signal', d: s.d }); } catch (e) { } try { for (const t of (FL._L().paper || [])) if (t.pub && !t.end && t.sym === sym) L.push({ src: 'Forming', d: t.d }); } catch (e) { }
    try { for (const t of (EDGE._st.trades || [])) if (!t.test && t.st === 'open' && t.sym === sym) L.push({ src: 'PRIME X ' + (t.type === 'LONE' ? 'Lone Gap' : 'Daily Fade'), d: t.d }); } catch (e) { } try { for (const x of (PLUS._st.list || [])) if (x.status === 'OPEN' && x.sym === sym) L.push({ src: 'PRIME X Plus', d: x.d }); } catch (e) { }
    try { for (const t of WYW.openTrades()) if (t.sym === sym) L.push({ src: 'SPRING II', d: t.d }); } catch (e) { } return L; },
  sendOwner: (k, x, r) => { try { const dp = (x && x.dp) || (r && r.dp) || 5, f = v => v == null ? '—' : (+v).toFixed(dp); let m = null;
    if (k === 'setup') m = { title: `🧠 WYCKOFF SUITE · CONDITIONAL SETUP · ${x.d > 0 ? '🟢 BUY' : '🔴 SELL'} ${x.sym}`, body: `${r.reason}. Entry zone ${r.plan.zone.join('–')} · ⛔ SL ${r.plan.sl} · 🎯 TP1 ${r.plan.tp1} (TP2 ${r.plan.tp2}) · fill window ${SU_FILL} H4 candles · confidence ${r.phase ? r.phase.conf : '?'}. All 11 agents checked, Risk Guardian and Skeptic passed. Against it: ${r.skeptic ? r.skeptic.strongest : '—'}. 🧪 PAPER plan for your approval, nothing is traded.` };
    else if (k === 'watch') m = { title: `🧠 WYCKOFF SUITE · 👀 WATCH · ${r.dir > 0 ? 'BUY side' : 'SELL side'} ${r.sym}`, body: `${r.reason}. Range ${f(r.sup)}–${f(r.res)}. No plan until a test / ${r.dir > 0 ? 'LPS' : 'LPSY'} holds.` };
    else if (k === 'fill') m = { title: `🧠 SUITE paper idea filled · ${x.d > 0 ? 'BUY' : 'SELL'} ${x.sym}`, body: `Price reached the entry ${f(x.entry)} · SL ${f(x.sl)} · TP ${f(x.tp)} · paper only.` };
    else if (k === 'close') m = x.st === 'expired' ? { title: `⏱ SUITE idea expired · ${x.sym}`, body: `Price never came back to the entry zone in time. Logged in the journal (no trade).` } : { title: `${x.R > 0 ? '✅' : '❌'} SUITE ${x.d > 0 ? 'BUY' : 'SELL'} ${x.sym} · ${x.why === 'TP' ? 'TP hit' : x.why === 'SL' ? 'Stop loss' : 'Time stop'} · ${x.R > 0 ? '+' : ''}${x.R}R`, body: `Closed at ${f(x.exit)} · paper, costs included.` };
    else if (k === 'drift') m = { title: '⚠️ WYCKOFF SUITE · live results drift from the test', body: `${r.s.n} closed · ${r.s.win}% win · ${r.s.R}R. The Calibration agent flags that live performance is below the replay. Review before trusting it.` };
    if (!m) return; m.body += '\\n🕒 ' + watHM(Date.now()) + ' WAT';
    Push.sendOwner({ edge: true, tag: 'suite', p: k === 'setup' ? 4 : 3, id: 'su-' + k + '-' + ((x && x.id) || (r && r.sym + r.t)), ...m }, owner.endpoints || [], owner.topic || null).catch(e => console.error('[suite push]', e.message)); } catch (e) { console.error('[suite push]', e.message); } },
  ai: async (r, kind) => { const ctx = px2AiCtx(r.sym, 'owner', true);
    const q = `You are agent 9, the SKEPTIC / RED-TEAM reviewer of the PRIME XLL Wyckoff Suite. A CONDITIONAL SETUP was just built: ${r.dir > 0 ? 'BUY' : 'SELL'} ${r.sym}. ${r.reason}. Range ${r.sup}–${r.res}, phase ${r.phase && r.phase.ph} (${r.phase && r.phase.conf} confidence), entry zone ${r.plan.zone.join('–')}, SL ${r.plan.sl}, TP1 ${r.plan.tp1}. Objections found by the rules: ${(r.skeptic.objections || []).map(o => o.t).join('; ') || 'none'}.\\nIn under 110 words: give the STRONGEST case AGAINST this setup, the alternative Wyckoff reading, and the exact observation that would invalidate it. Never promise profit.\\n\\nLIVE DATA:\\n${ctx}`;
    const a = await COUNCIL.ask(SAI_SYS, q, false); return a && a.answer ? a.answer.name + ': ' + a.answer.text : null; } });
const SU_FILL = require('./lib/wy-suite').P.fillBars;
setInterval(() => { try { SUITE.track(); } catch (e) { } }, 120e3).unref?.();
""")
rep(S,"wyw: (() => { try { return WYW.payload(req.who === 'owner'); } catch (e) { return null; } })(),",
      "wyw: (() => { try { return WYW.payload(req.who === 'owner'); } catch (e) { return null; } })(), suite: req.who === 'owner' ? (() => { try { return SUITE.payload(); } catch (e) { return null; } })() : undefined,")
print('54 server ok')
A='public/app.js'
ui=open('/home/user/prime/v1952/src54/suite_ui.js').read()
rep(A,"    function wywHtml() {   /* v1.9.53d 🧲 Wyckoff engine · v1.9.53e 📊 Volume Profile */", ui+"    function wywHtml() {   /* v1.9.53d 🧲 Wyckoff engine · v1.9.53e 📊 Volume Profile */")
rep(A,"() => wywHtml())}   <!-- v1.9.53d -->","() => wywHtml())}   <!-- v1.9.53d -->\n        ${own() ? sec2('wys', `🧠 WYCKOFF AGENT SUITE · 11 agents · 🎯 ${(PX && PX.suite && PX.suite.counts && PX.suite.counts.setup) || 0} setup · 👀 ${(PX && PX.suite && PX.suite.counts && PX.suite.counts.watch) || 0} watch`, () => suiteHtml()) : ''}   <!-- v1.9.54 -->")
print('54 ui ok')
