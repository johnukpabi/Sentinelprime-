# v1.9.57 🏆 SUPER 3.0 · ALL IN ONE (owner Nov 18: "Everything you are building will be all in one in super · Super should work with an advanced higher
# timeframe · everything all sentinels should work intensive comprehensive with every disposable options inside and outside of sentinel")
# = 🔭 SUPER HTF plan (Weekly+Daily+4H Supertrend agree + Daily ADX>20, LOCK exits) · HTF read + 🧠 Wyckoff Agent Suite (11 agents) on every Super Signal ·
#   Suite paper lane inside Super (owner) · Everything Board + HTF / Suite / outside tools (RSI-2 Connors, Turtle 20, Ichimoku, MACD).
# Apply on a CLEAN v1956 unpack (= 53e + 55 + 56). New libs copied from prime/v1952/src57/.
import shutil
R = '/home/user/prime/app/src/'; SRC = '/home/user/prime/v1952/src57/'
for f in ['wy-suite.js', 'wy-suite-run.js', 'htf.js']: shutil.copy(SRC + f, R + 'lib/' + f)
def rep(path, a, b, n=1):
    s = open(R + path).read(); c = s.count(a); assert c == n, (path, c, a[:90]); open(R + path, 'w').write(s.replace(a, b))
L = 'lib/super.js'
rep(L, "const VERSION = 'super-2.0';", "const VERSION = 'super-3.0';\nconst HT = require('./htf');   // v1.9.57 🔭 advanced higher timeframe")
rep(L, "  honest: 'The extra money comes from the exit:", "  htf: HT.TEST,   // v1.9.57\n  suite: '🧠 The Wyckoff Agent Suite (11 agents, owner spec) reads every market after each 4H close. Its verdict is shown on every Super Signal as a council. By itself Wyckoff has no proven edge (replay: 19 paper trades · 37% · −2.9R), so it never creates a Super Signal on its own.',\n  honest: 'The extra money comes from the exit:")
rep(L, "ai = null, log = () => {} }) {", "ai = null, suite = null, log = () => {} }) {")
rep(L, "LOCK: { lockAt: 0.3, lockTo: 0.15, trAt: 1, trail: 1, tpR: 3 } };", "LOCK: { lockAt: 0.3, lockTo: 0.15, trAt: 1, trail: 1, tpR: 3 }, HTF: { lockAt: 0.3, lockTo: 0.15, trAt: 1, trail: 1, tpR: 3 } };   // v1.9.57 🔭 HTF = LOCK exits")
rep(L, "    if (stv === t.d) out.push(mk('MAX')); if (r != null && !(t.d > 0 ? r > 90 : r < 10)) out.push(mk('LOCK'));\n    return { list: out, st: stv, r2: r == null ? null : +r.toFixed(1), why:",
       "    if (stv === t.d) out.push(mk('MAX')); if (r != null && !(t.d > 0 ? r > 90 : r < 10)) out.push(mk('LOCK'));\n    let hr = null, hg = null; try { hr = HT.read(h4, d1, now, px); hg = HT.agree(hr, t.d); } catch (e) { }\n    if (hg && hg.htfOk && r != null && !(t.d > 0 ? r > 90 : r < 10)) out.push(mk('HTF'));   // v1.9.57 🔭 Weekly + Daily + 4H Supertrend agree + Daily ADX > 20\n    return { list: out, st: stv, r2: r == null ? null : +r.toFixed(1), htf: hg ? { tri: hg.tri, ok: hg.htfOk, score: hg.score, of: hg.of, chk: hg.chk, info: hg.info, discount: hg.discount, room: hg.room, adx: hr.adx, pos: hr.pos, st: hr.st } : null, why:")
rep(L, "plans: pl.list, stDir: pl.st, r2: pl.r2, cost: costOf(t.sym) || 0 };", "plans: pl.list, stDir: pl.st, r2: pl.r2, cost: costOf(t.sym) || 0, htf: pl.htf, wy: (() => { try { return suite ? suite.verdict(t.sym) : null; } catch (e) { return null; } })() };   // v1.9.57")
rep(L, "    const nn = newsNear(sym, now); add('news', '📰 News', 0,",
       """    // v1.9.57 🔭 higher timeframe · 🧠 Wyckoff Suite · outside tools (information votes)
    let hb = null; try { const hr = HT.read(st.h4, st.d1, now, priceOf(sym)), gb = HT.agree(hr, 1), gs = HT.agree(hr, -1), ar = v => v > 0 ? '↑' : v < 0 ? '↓' : '·';
      if (hr) { const hd = gb && gb.htfOk ? 1 : gs && gs.htfOk ? -1 : 0; hb = { st: hr.st, adx: hr.adx, pos: hr.pos, trend: hr.trend, room: hr.room, d: hd }; add('htf', '🔭 HTF W·D·4H', hd, `W${ar(hr.st.w)} D${ar(hr.st.d)} 4H${ar(hr.st.h4)} · ADX ${hr.adx}${hd ? ' · ALL AGREE' : ''}`); } } catch (e) { }
    try { const v = suite && suite.verdict(sym); add('suite', '🧠 Wyckoff Suite', v && v.decision !== 'NO TRADE' ? v.dir : 0, v ? `${v.decision} · ${String(v.reason).slice(0, 44)}` : 'waits for the next 4H close'); } catch (e) { }
    try { const dd = st.d1.slice(0, -1), cc = dd.map(c => c.c), n = cc.length, r2 = rsi2(st.d1), s2 = sma(cc, 200);
      add('rsi2', '🌍 RSI-2 Connors', s2 && r2 != null ? (cc[n - 1] > s2 && r2 < 10 ? 1 : cc[n - 1] < s2 && r2 > 90 ? -1 : 0) : 0, r2 == null ? '—' : `RSI-2 ${r2.toFixed(0)} · ${s2 ? (cc[n - 1] > s2 ? 'above' : 'below') + ' 200-day' : ''}`);
      const hh = Math.max(...dd.slice(-21, -1).map(c => c.h)), ll = Math.min(...dd.slice(-21, -1).map(c => c.l)); add('turtle', '🌍 Turtle 20-day', cc[n - 1] > hh ? 1 : cc[n - 1] < ll ? -1 : 0, cc[n - 1] > hh ? 'broke the 20-day high' : cc[n - 1] < ll ? 'broke the 20-day low' : 'inside the 20-day channel');
      const mid = (a, b) => { const s = dd.slice(a, b); return (Math.max(...s.map(c => c.h)) + Math.min(...s.map(c => c.l))) / 2; };
      if (n > 80) { const sa = (mid(n - 35, n - 26) + mid(n - 52, n - 26)) / 2, sb = mid(n - 78, n - 26), px = cc[n - 1]; add('ichi', '🌍 Ichimoku cloud', px > Math.max(sa, sb) ? 1 : px < Math.min(sa, sb) ? -1 : 0, px > Math.max(sa, sb) ? 'above the cloud' : px < Math.min(sa, sb) ? 'below the cloud' : 'inside the cloud'); }
      const em = (a, k) => { let e = null; const q = 2 / (k + 1); return a.map(v => (e = e == null ? v : v * q + e * (1 - q))); }, mc = em(cc, 12).map((v, i) => v - em(cc, 26)[i]), sg = em(mc, 9), hgm = mc[n - 1] - sg[n - 1];
      add('macd', '🌍 MACD 12/26/9', hgm > 0 ? 1 : hgm < 0 ? -1 : 0, hgm > 0 ? 'above its signal line' : 'below its signal line'); } catch (e) { }
    const nn = newsNear(sym, now); add('news', '📰 News', 0,""")
rep(L, "    return { sym, at: now, price: priceOf(sym), V, bu, be, lean: bu > be ? 1 : be > bu ? -1 : 0, news: nn.length > 0, atr: a4 };",
       "    return { sym, at: now, price: priceOf(sym), V, bu, be, lean: bu > be ? 1 : be > bu ? -1 : 0, news: nn.length > 0, atr: a4, htf: hb };")
rep(L, "max: P('MAX'), lock: P('LOCK'), elite:", "max: P('MAX'), lock: P('LOCK'), htf: P('HTF'), elite:")
rep(L, "board, boardAt: ST.boardAt, own: !!own };", "board, boardAt: ST.boardAt, own: !!own, suite: own && suite ? (() => { try { return suite.payload(); } catch (e) { return null; } })() : undefined };   // v1.9.57 🧠 Suite = owner only")
print('57 super.js ok')
S = 'server.js'
rep(S, "setTimeout(() => { try { WYW.scan(Date.now(), true); } catch (e) { } setInterval(() => { try { WYW.scan(); } catch (e) { console.error('[wyw]', e.message); } }, 5 * 60e3).unref?.(); }, 6 * 60e3).unref?.();",
       "setTimeout(() => { try { WYW.scan(Date.now(), true); } catch (e) { } try { SUITE.run(Date.now(), true); } catch (e) { console.error('[suite]', e.message); } setInterval(() => { try { WYW.scan(); } catch (e) { console.error('[wyw]', e.message); } try { SUITE.run(); } catch (e) { console.error('[suite]', e.message); } }, 5 * 60e3).unref?.(); }, 6 * 60e3).unref?.();   /* v1.9.57: the Suite runs right after the Wyckoff scan, only on markets with a NEW closed 4H candle */")
rep(S, "    try { for (const t of WYW.openTrades()) L.push({ key: 'W:' + t.id,",
       "    try { for (const t of SUITE.openIdeas()) if (t.st === 'open') L.push({ key: 'U:' + t.id, kind: 'WYCKOFF SUITE (paper)', sym: t.sym, d: t.d, entry: t.entry, sl: t.sl, tp: t.tp, open: true, pub: false }); } catch (e) { }   /* v1.9.57 */\n    try { for (const t of WYW.openTrades()) L.push({ key: 'W:' + t.id,")
rep(S, "const SUPER = require('./lib/super')({ load, save, S, isdOne, priceOf, log: m => console.log(m),",
"""// v1.9.57 🧠 WYCKOFF AGENT SUITE — 11 agents · NO TRADE / WATCH / CONDITIONAL SETUP · lives inside 🏆 SUPER · owner only · paper only · never places an order
const SUITE = require('./lib/wy-suite-run')({ load, save, S, isdOne, priceOf, log: m => console.log(m),
  markets: () => ON().filter(a => a.cls !== 'synthetic' && a.src !== 'deriv' && S[a.sym] && S[a.sym].snap),
  liveOf: sym => F.live[sym] || null, spreadOf: sym => { const a = BY[sym]; return a && a.sprPx != null && isFinite(a.sprPx) ? +a.sprPx : null; }, calendar: () => news.calendar || [],
  prime: sym => { const L = []; try { for (const s of signals) if (!s.bt && isOpen(s) && s.sym === sym) L.push({ src: 'PRIME signal', d: s.d }); } catch (e) { } try { for (const t of (FL._L().paper || [])) if (t.pub && !t.end && t.sym === sym) L.push({ src: 'Forming', d: t.d }); } catch (e) { }
    try { for (const t of (EDGE._st.trades || [])) if (!t.test && t.st === 'open' && t.sym === sym) L.push({ src: 'PRIME X ' + (t.type === 'LONE' ? 'Lone Gap' : 'Daily Fade'), d: t.d }); } catch (e) { } try { for (const x of (PLUS._st.list || [])) if (x.status === 'OPEN' && x.sym === sym) L.push({ src: 'PRIME X Plus', d: x.d }); } catch (e) { }
    try { for (const t of WYW.openTrades()) if (t.sym === sym) L.push({ src: 'SPRING II', d: t.d }); } catch (e) { } try { for (const s of SUPER.openIdeas()) if (s.sym === sym) L.push({ src: 'SUPER', d: s.d }); } catch (e) { } return L; },
  sendOwner: (k, x, r) => { try { const dp = (x && x.dp) || (r && r.dp) || 5, f = v => v == null ? '—' : (+v).toFixed(dp); let m = null;
    if (k === 'setup') m = { title: `🧠 SUPER · WYCKOFF SUITE · CONDITIONAL SETUP · ${x.d > 0 ? '🟢 BUY' : '🔴 SELL'} ${x.sym}`, body: `${r.reason}. Entry zone ${r.plan.zone.join('–')} · ⛔ SL ${r.plan.sl} · 🎯 TP1 ${r.plan.tp1} (TP2 ${r.plan.tp2}) · net R:R ${r.plan.net} · fill window ${SU_FILL} 4H candles · confidence ${r.phase ? r.phase.conf : '?'}. All 11 agents checked, Risk Guardian and Skeptic passed. Against it: ${r.skeptic ? r.skeptic.strongest : '—'}. 🧪 PAPER plan, nothing is traded.` };
    else if (k === 'watch') m = { title: `🧠 SUPER · WYCKOFF SUITE · 👀 WATCH · ${r.dir > 0 ? 'BUY side' : 'SELL side'} ${r.sym}`, body: `${r.reason}. Range ${f(r.sup)}–${f(r.res)}. No plan until a test / ${r.dir > 0 ? 'LPS' : 'LPSY'} holds.` };
    else if (k === 'fill') m = { title: `🧠 SUITE paper idea filled · ${x.d > 0 ? 'BUY' : 'SELL'} ${x.sym}`, body: `Price reached the entry ${f(x.entry)} · SL ${f(x.sl)} · TP ${f(x.tp)} · paper only.` };
    else if (k === 'close') m = x.st === 'expired' ? { title: `⏱ SUITE idea expired · ${x.sym}`, body: `Price never came back to the entry zone in time. Logged in the journal (no trade).` } : { title: `${x.R > 0 ? '✅' : '❌'} SUITE ${x.d > 0 ? 'BUY' : 'SELL'} ${x.sym} · ${x.why === 'TP' ? 'TP hit' : x.why === 'SL' ? 'Stop loss' : 'Time stop'} · ${x.R > 0 ? '+' : ''}${x.R}R`, body: `Closed at ${f(x.exit)} · paper, costs included.` };
    else if (k === 'drift') m = { title: '⚠️ WYCKOFF SUITE · live results drift', body: `${r.s.n} closed · ${r.s.win}% win · ${r.s.R}R. The Calibration agent flags weak live results. Review before trusting it.` };
    if (!m) return; m.body += '\\n🕒 ' + watHM(Date.now()) + ' WAT';
    Push.sendOwner({ edge: true, go: 'super', tag: 'suite', p: k === 'setup' ? 4 : 3, id: 'su-' + k + '-' + ((x && x.id) || (r && r.sym + r.t)), ...m }, owner.endpoints || [], owner.topic || null).catch(e => console.error('[suite push]', e.message)); } catch (e) { console.error('[suite push]', e.message); } },
  ai: async (r, kind) => { const ctx = px2AiCtx(r.sym, 'owner', true);
    const q = `You are agent 9, the SKEPTIC / RED-TEAM reviewer of the PRIME XLL Wyckoff Suite inside SUPER. A CONDITIONAL SETUP was just built: ${r.dir > 0 ? 'BUY' : 'SELL'} ${r.sym}. ${r.reason}. Range ${r.sup}–${r.res}, phase ${r.phase && r.phase.ph} (${r.phase && r.phase.conf} confidence), entry zone ${r.plan.zone.join('–')}, SL ${r.plan.sl}, TP1 ${r.plan.tp1}. Objections found by the rules: ${(r.skeptic.objections || []).map(o => o.t).join('; ') || 'none'}.\\nIn under 110 words: give the STRONGEST case AGAINST this setup, the alternative Wyckoff reading, and the exact observation that would invalidate it. Never promise profit.\\n\\nLIVE DATA:\\n${ctx}`;
    const a = await COUNCIL.ask(SAI_SYS, q, false); return a && a.answer ? a.answer.name + ': ' + a.answer.text : null; } });
const SU_FILL = require('./lib/wy-suite').P.fillBars;
setInterval(() => { try { SUITE.track(); } catch (e) { } }, 120e3).unref?.();
const SUPER = require('./lib/super')({ load, save, S, isdOne, priceOf, log: m => console.log(m), suite: SUITE,""")
rep(S, "nm = q => q.k === 'MAX' ? '🚀 MAX' : '🛡 LOCK';", "nm = q => q.k === 'MAX' ? '🚀 MAX' : q.k === 'HTF' ? '🔭 HTF' : '🛡 LOCK';")
rep(S, "+ `\\nFrom ${s.src === 'F' ? '📒 Forming' : '💎 Plus'} Q${s.q} + every Super check passed.",
       "+ (s.htf ? `\\n🔭 Higher timeframe: Weekly ${s.htf.st.w === s.d ? '✓' : '✗'} · Daily ${s.htf.st.d === s.d ? '✓' : '✗'} · 4H ${s.htf.st.h4 === s.d ? '✓' : '✗'} · ADX ${s.htf.adx}` : '') + (s.wy ? `\\n🧠 Wyckoff Suite: ${s.wy.decision} · ${String(s.wy.reason).slice(0, 60)}` : '') + `\\nFrom ${s.src === 'F' ? '📒 Forming' : '💎 Plus'} Q${s.q} + every Super check passed.")
print('57 server ok')
A = R + 'public/app.js'; s = open(A).read(); m = '\n/* ───────── v1.9.55/56 🏆 SUPER SIGNAL'
assert s.count(m) == 1, 'ui marker'
s = s[:s.index(m)] + '\n' + open(SRC + 'super_ui.js').read(); open(A, 'w').write(s); print('57 ui ok')
# leftover from 56: the bottom bar lit "Home" while 🏆 Super was open → Super lights none (like PRIME X / Key Levels)
rep('public/app.js', "tab === 'keys' || tab === 'agents' ? '' : (NAVMAP[tab]", "tab === 'keys' || tab === 'agents' || tab === 'super' ? '' : (NAVMAP[tab]")
print('57 nav ok')
