# Prime v1.2 "accurate tracker" (owner Nov 10: "it has never touched why showing touched — I need everything to be accurate").
# Apply to a fresh unpack of live Prime v1.1 (6175f63a) in /home/user/prime/app/src. Run via prime/build_v12.sh.
import sys, pathlib
SRC = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/home/user/prime/app/src')

def sub(rel, old, new, count=1):
    p = SRC / rel; t = p.read_text()
    n = t.count(old)
    assert n == count, f'{rel}: expected {count} match(es), found {n} for: {old[:90]!r}'
    p.write_text(t.replace(old, new)); 

# ── feeds.js: OANDA M5 now also returns BID and ASK candles (completed bars only). Mid candles (signal generation) unchanged.
sub('lib/feeds.js',
    "async function oandaCandles(instrument, granularity, count = 500) {",
    "async function oandaCandles(instrument, granularity, count = 500, price = 'M') {")
sub('lib/feeds.js',
    "&count=${Math.min(5000, Math.max(1, count))}&price=M`;",
    "&count=${Math.min(5000, Math.max(1, count))}&price=${price}`;")
sub('lib/feeds.js',
    "  if (j.errorMessage) throw new Error('OANDA API: ' + String(j.errorMessage).slice(0, 120));\n  return parseOandaCandles(j);\n}",
    "  if (j.errorMessage) throw new Error('OANDA API: ' + String(j.errorMessage).slice(0, 120));\n"
    "  const bars = parseOandaCandles(j);\n"
    "  if (price.includes('B') && price.includes('A')) {   // v1.2 accurate tracker: real BID / ASK bars, completed only\n"
    "    const side = k => j.candles.filter(x => x && x.complete && x[k] && Number.isFinite(Date.parse(x.time))).map(x => ({ t: Date.parse(x.time), o: +x[k].o, h: +x[k].h, l: +x[k].l, c: +x[k].c }))\n"
    "      .filter(x => [x.o, x.h, x.l, x.c].every(Number.isFinite)).sort((a, b) => a.t - b.t);\n"
    "    bars.ba = { bid: side('bid'), ask: side('ask'), at: Date.now() };\n"
    "  }\n"
    "  return bars;\n}")
sub('lib/feeds.js',
    "  if (a.src === 'oanda') return oandaCandles(a.id, 'M5', 2000);",
    "  if (a.src === 'oanda') return oandaCandles(a.id, 'M5', 2000, 'MBA');")

# ── server.js: keep the BID/ASK bars with the market
sub('server.js',
    "if (m.length > 80) { st.m5 = m; st.m5At = Date.now(); }",
    "if (m.length > 80) { st.m5 = m; st.m5At = Date.now(); if (m.ba && m.ba.ask.length && m.ba.bid.length) st.ba = m.ba; }")

HELPERS = r"""
// ── v1.2 ACCURATE TRACKER (owner Nov 10: "I need everything to be accurate"). A target or stop counts ONLY when the price the
// trade really closes at reaches it: a SELL closes on the ASK, a BUY closes on the BID (spread included). Judged on the
// market's OWN OANDA candles (never the synthetic EURUSD×USDJPY-style crosses) and on COMPLETED 5m bars only.
// Signal levels and signal rules are unchanged — this only decides TP / SL / exit honestly.
const TRK = 'ba1';
function sideP(st, P, d) {
  const ba = st.ba, src = ba && (d === 1 ? ba.bid : ba.ask); if (!src || !src.length || !P || !P.m5 || !P.m5.length) return null;
  const key = P.m5.length + ':' + P.m5[0].t + ':' + P.m5[P.m5.length - 1].t + ':' + src.length + ':' + src[src.length - 1].t;
  st._side = st._side || {}; const c = st._side[d]; if (c && c.key === key) return c.P;
  const map = new Map(src.map(b => [b.t, b])), lastT = src[src.length - 1].t;
  const m5 = P.m5.map(b => (b.t > lastT ? null : map.get(b.t) || null));
  const p = Object.assign(Object.create(P), { m5, base: P, lastT, side: d === 1 ? 'BID' : 'ASK' });
  st._side[d] = { key, P: p }; return p;
}
function trackSide(s, sp) {
  for (let j = 0; j < sp.m5.length; j++) {
    const b = sp.m5[j]; if (!b) { if (sp.base.m5[j].t > sp.lastT) break; continue; }   // no real bar for that time → nothing to judge
    if (b.t > (s.lastStep || s.barT)) { E.step(s, sp, j); s.lastStep = b.t; }
  }
}
// Re-check every live record once on BID/ASK (fixes records judged earlier on OANDA mid / synthetic cross candles).
function reverifyBA(st, P) {
  const a = st.a; if (a.src !== 'oanda' || !st.ba) return;
  const first = Math.max(st.ba.ask[0].t, st.ba.bid[0].t); let changed = 0;
  for (const s of signals) {
    if (s.bt || s.sym !== a.sym || s.trk === TRK || s.trk === 'old') continue;
    if (!s.barT || s.barT < first) { s.trk = 'old'; continue; }   // older than the loadable bid/ask history: left as recorded
    const sp = sideP(st, P, s.d); if (!sp) return;
    const was = s.status, wasClosed = s.closed, before = [s.status, s.tpHit.join(), s.exitPx, s.closed].join('|');
    Object.assign(s, { tpHit: [false, false, false], tpAfter: [false, false, false], be: false, status: 'OPEN', closed: 0, exitPx: null, exitWhy: '', pts: 0, pnl: 0, lastStep: 0, sl: s.sl0 != null ? s.sl0 : s.sl });
    delete s.tpT;
    trackSide(s, sp); s.trk = TRK; s.tpFeed = 'oanda';
    if ([s.status, s.tpHit.join(), s.exitPx, s.closed].join('|') !== before) {
      changed++; s.corrected = { at: Date.now(), was, wasClosed: wasClosed || 0, side: sp.side };
      say('SYS', `${a.sym} ${s.side} @ ${s.entry.toFixed(a.dp)} re-checked on real OANDA ${sp.side} prices: ${was} → ${s.status}`, a.sym, 'warn');
    }
  }
  if (changed) saveSignals();
}

function analyse(st, closedScan) {"""
sub('server.js', "\nfunction analyse(st, closedScan) {", HELPERS)

sub('server.js',
    "  if (a.src === 'oanda' && !st.oandaReplayDone) { replayOandaMetalRecords(a, P); st.oandaReplayDone = true; }",
    "  if (a.src === 'oanda' && !st.oandaReplayDone) { replayOandaMetalRecords(a, P); st.oandaReplayDone = true; }\n"
    "  try { reverifyBA(st, P); } catch (e) { console.error('reverifyBA', a.sym, e.message); }")

sub('server.js',
    "    const stepP = s.tpFeed === 'oanda' ? (a.src === 'oanda' ? P : a.tpSrc === 'oanda' ? trackerP : null) : P;\n"
    "    if (!stepP) continue; // Never silently use OKX for an OANDA-configured tracker.\n"
    "    const before = s.status, hits = s.tpHit.join();\n"
    "    for (let j = 0; j < stepP.m5.length; j++) if (stepP.m5[j].t > (s.lastStep || s.barT)) { E.step(s, stepP, j); s.lastStep = stepP.m5[j].t; }",
    "    if (a.src === 'oanda' && s.trk !== TRK) continue;   // v1.2: OANDA markets are judged on BID/ASK only — never on mid prices\n"
    "    const sp = a.src === 'oanda' ? sideP(st, P, s.d) : null;\n"
    "    const stepP = sp || (a.src === 'oanda' ? null : s.tpFeed === 'oanda' ? (a.tpSrc === 'oanda' ? trackerP : null) : P);\n"
    "    if (!stepP) continue; // Never silently use OKX for an OANDA-configured tracker.\n"
    "    const before = s.status, hits = s.tpHit.join();\n"
    "    if (sp) trackSide(s, sp); else for (let j = 0; j < stepP.m5.length; j++) if (stepP.m5[j].t > (s.lastStep || s.barT)) { E.step(s, stepP, j); s.lastStep = stepP.m5[j].t; }")

sub('server.js',
    "const basis = tpMode === 'gb' ? 'completed 5m close' : '5m candle high/low touch';",
    "const basis = tpMode === 'gb' ? 'completed 5m close' : a.src === 'oanda' ? `completed 5m ${s.d === 1 ? 'BID' : 'ASK'} bar reached it` : '5m candle high/low touch';")

# ── front end
FRONT_HELPERS = r"""
// v1.2 accuracy helpers
const oneTP = s => !!s.tp1Only || (D && D.settings && D.settings.exitMode === 'tp1') || (Array.isArray(s.tps) && s.tps[1] === s.tps[0] && s.tps[2] === s.tps[0]);
const stLabel = s => (oneTP(s) ? String(s.status).replace(/^TP[23] WIN$/, 'TP1 WIN') : String(s.status));
const closeRule = s => `completed 5m ${s.d === 1 ? 'BID' : 'ASK'} bars — a ${s.side} target or stop counts only when the ${s.d === 1 ? 'bid' : 'ask'} (the price this trade really closes at) reaches it, spread included`;
const primeChip = s => {
  const st = 'border-color:#22c55e;color:#22c55e';
  if (s.route === 'PRIME' && s.fam === 'TREND') return `<span class="gpill" style="${st}">✓ 4/4 Prime agents</span>`;
  if (s.route === 'PRIME' && s.fam === 'REVERSION') return `<span class="gpill" style="${st}">✓ Stretch · Risk · News</span>`;
  return s.council ? `<span class="gpill" style="${st}">✓ ${Object.values(s.council).filter(v => v.pass).length}/7 agents</span>` : '';
};
const primeAgentsHtml = s => {
  const T = s.fam === 'TREND', z = s.prime && s.prime.z, cost = s.cost != null ? (s.cost * 100).toFixed(1) + '% of the stop (max 3%)' : '≤ 3% of the stop';
  const rows = T ? [['✅', '① HTF agent', `Weekly + Daily + 4H + 1H all point ${s.side}`], ['✅', '② Structure', `SMC 1H + 4H break · London → New York session · fresh 15m ${(s.fvg && s.fvg.kind) || 'FVG / iFVG'}`], ['✅', '③ Risk Guardian', `spread ${cost} · stop within limits`], ['✅', '④ News Shield', 'no high-impact news window']]
    : [['➖', '① HTF agent', 'not used for reversion — this trade goes against the trend on purpose'], ['✅', '② Structure', `1H price stretched ${z != null ? Math.abs(z).toFixed(1) + '×' : '≥ 3×'} ATR from its average (needs ≥ 3)`], ['✅', '③ Risk Guardian', `spread ${cost} · stop within limits`], ['✅', '④ News Shield', 'no high-impact news window']];
  return `<div class="note" style="border-color:#22c55e55;background:#052e1655"><b style="color:#22c55e">🛡 PRIME AGENTS · ${T ? '4/4 PASSED' : '3 OF 3 USED · ALL PASSED'}</b><div style="margin-top:6px;display:grid;gap:3px;font:500 11.5px/1.45 var(--cond)">${rows.map(r => `<div>${r[0]} <b>${r[1]}</b> <span style="color:#9fb3a6">— ${esc(r[2])}</span></div>`).join('')}</div></div>`;
};
function tdBadge(s) {"""
sub('public/app.js', "\nfunction tdBadge(s) {", FRONT_HELPERS)
sub('public/app.js',
    "${b.all ? ' · ALIGNED' : ''}</span>`;",
    "${b.all ? ' · ALIGNED' : s.fam === 'REVERSION' ? ' · COUNTER-TREND (reversion)' : ''}</span>`;")
# card: one TP box for TP1-only signals, honest agent chip
sub('public/app.js',
    "const two = s.hw2 || (s.hw && s.tps[1] !== s.tps[0]), oneTp = s.hw && !two;",
    "const one1 = oneTP(s), two = !one1 && (s.hw2 || (s.hw && s.tps[1] !== s.tps[0])), oneTp = s.hw && !two && !one1;")
sub('public/app.js',
    "tps = s.tps.slice(0, two ? 2 : 3).map((tp, j) => { const label = `TP${j + 1}${s.tpHit[j] ? '·' + feed : ''}`;",
    "tps = s.tps.slice(0, one1 ? 1 : two ? 2 : 3).map((tp, j) => { const label = `TP${j + 1}${s.tpHit[j] ? '·' + feed : ''}`;")
sub('public/app.js',
    "${s.council ? `<span class=\"gpill\" style=\"border-color:#22c55e;color:#22c55e\">✓ ${Object.values(s.council).filter(v => v.pass).length}/7 agents</span>` : ''}${tdBadge(s)}",
    "${primeChip(s)}${tdBadge(s)}")
sub('public/app.js',
    "<div class=\"sc-box${two ? ' n4' : ''}\">",
    "<div class=\"sc-box${one1 ? ' n3' : two ? ' n4' : ''}\">")
# details panel
sub('public/app.js',
    "  const nTp = s.hw2 || (s.hw && s.tps[1] !== s.tps[0]) ? 2 : s.hw ? 1 : 3;",
    "  const nTp = oneTP(s) ? 1 : s.hw2 || (s.hw && s.tps[1] !== s.tps[0]) ? 2 : s.hw ? 1 : 3;")
sub('public/app.js',
    "const hitText = tpMode === 'gb' ? `${feedName} 5m close confirmed · tracker` : `${feedName} 5m high/low touched · tracker`;",
    "const hitText = tpMode === 'gb' ? `${feedName} 5m close confirmed · tracker` : feedName === 'OANDA' ? `OANDA ${s.d === 1 ? 'bid' : 'ask'} reached it · tracker` : `${feedName} 5m high/low touched · tracker`;")
sub('public/app.js',
    "TP/exit tracking uses ${feedName} ${tpRule}. Feeds can differ from your broker quotes.",
    "TP/exit tracking uses ${feedName} ${feedName === 'OANDA' ? closeRule(s) : tpRule}. Your broker's prices can still differ slightly from OANDA's.")
sub('public/app.js',
    "  const wnote = open ?",
    "  if (s.corrected) { const c = s.corrected, sameSt = c.was === s.status; exitNote = `<div class=\"note y\">🔁 <b>Corrected record</b> — re-checked on real OANDA ${esc(c.side || '')} prices (the price this ${s.side} really closes at). ${sameSt && c.wasClosed && s.closed ? `It was marked <b>${esc(oneTP(s) ? String(c.was).replace(/^TP[23] WIN$/, 'TP1 WIN') : c.was)}</b> at ${hm(c.wasClosed - 300e3)}, which was too early (only the mid price had touched). The ${(c.side || '').toLowerCase()} really reached it in the ${hm(s.closed - 300e3)}–${hm(s.closed)} candle.` : `It was shown as <b>${esc(oneTP(s) ? String(c.was).replace(/^TP[23] WIN$/, 'TP1 WIN') : c.was)}</b>${c.wasClosed ? ' at ' + hm(c.wasClosed - 300e3) : ''}; the correct status is <b>${esc(stLabel(s))}</b>${!isOpen(s) && s.closed ? ' (' + hm(s.closed) + ')' : ''}.`}</div>` + exitNote; }\n  const wnote = open ?")

sub('public/index.html',
    ".sc-box.n4{grid-template-columns:repeat(4,minmax(0,1fr))}",
    ".sc-box.n4{grid-template-columns:repeat(4,minmax(0,1fr))}.sc-box.n3{grid-template-columns:repeat(3,minmax(0,1fr))}")
sub('public/sw.js', "const CACHE = 'sentinel-fxprime-v1-1-quality';", "const CACHE = 'sentinel-fxprime-v1-2-accurate';")
sub('public/app.js',
    "<b>Tracker ${esc(s.status)} @ ${fmt(s.exitPx, dp)}</b> — ${esc(s.exitWhy)}",
    "<b>Tracker ${esc(stLabel(s))} @ ${fmt(s.exitPx, dp)}</b> — ${esc(oneTP(s) && s.exitWhy === 'all targets hit' ? 'TP1 reached — whole trade closed' : s.exitWhy)}")
sub('public/app.js',
    "${s.council ? `<div class=\"note\" style=\"border-color:#22c55e55;background:#052e1655\"><b style=\"color:#22c55e\">🛡 ${Object.values(s.council).filter(v => v.pass).length}/7 AGENTS PASSED</b>",
    "${s.route === 'PRIME' && (s.fam === 'TREND' || s.fam === 'REVERSION') ? primeAgentsHtml(s) : s.council ? `<div class=\"note\" style=\"border-color:#22c55e55;background:#052e1655\"><b style=\"color:#22c55e\">🛡 ${Object.values(s.council).filter(v => v.pass).length}/7 AGENTS PASSED</b>")
sub('public/app.js',
    "case 'TP3 WIN': return { pill, txt: `✓ TRACKER CLOSED - ${feed} TP3`, c: 'g' };",
    "case 'TP3 WIN': return { pill, txt: `✓ TRACKER CLOSED - ${feed} ${oneTP(s) ? 'TP1' : 'TP3'}`, c: 'g' };")
sub('public/app.js',
    "TP ✓ means ${tpRule} on the ${feedName} signal feed.",
    "TP ✓ means ${feedName === 'OANDA' ? closeRule(s) : tpRule + ' on the ' + feedName + ' signal feed'}.")
# FX VIP STRONG / SMC check lists are not Prime's rules — hide them on Prime signals (Prime agents block shows the real checks)
sub('public/app.js',
    "  <div class=\"note g\">✓ <b>STRONG ${st.count}/8",
    "  ${s.route === 'PRIME' ? '' : `<div class=\"note g\">✓ <b>STRONG ${st.count}/8")
sub('public/app.js',
    "${s.a7 != null ? ` · A7 ${s.a7}/11` : ''}</div>\n",
    "${s.a7 != null ? ` · A7 ${s.a7}/11` : ''}</div>`}\n")
print('PATCH_BIDASK_OK')
