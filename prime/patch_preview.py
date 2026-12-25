# Prime v1.5.1 — member PREVIEW ("Lite"): 1 strong setup (Prime Quality >= 50) + every low-score one per tab; other strong ones = stylish 🔒 cards (market + score only).
def sub(p, old, new, cnt=1):
    t = open(p).read(); assert t.count(old) == cnt, (p[-12:], old[:80], t.count(old)); open(p, 'w').write(t.replace(old, new)); print('ok', p.split('/')[-1], old[:45].replace('\n', ' '))
M = '/home/user/prime/app/src/lib/members.js'
sub(M, """const FEATS = [
  { k: 'signal', label: 'Live signals', open: true },
  { k: 'stats', label: 'Stats & results', open: true },
  { k: 'news', label: 'AI News', open: true },
  { k: 'forming', label: 'Forming plans', open: false },
  { k: 'reversal', label: 'Reversal plans', open: false },
  { k: 'analysis', label: 'Analysis & agents', open: false },
  { k: 'screener', label: 'Screener & charts', open: false },
  { k: 'alerts', label: 'Push alerts', open: false },
  { k: 'ctrader', label: 'cTrader auto-trade', open: false },
];""", """// v1.5.1: open = full for everyone · pv = LITE until unlocked (1 strong setup + low scores, other strong setups 🔒) · neither = fully locked
const FEATS = [
  { k: 'signal', label: 'Live signals', open: false, pv: true },
  { k: 'forming', label: 'Forming plans', open: false, pv: true },
  { k: 'reversal', label: 'Reversal plans', open: false, pv: true },
  { k: 'analysis', label: 'Analysis & agents', open: false, pv: true },
  { k: 'screener', label: 'Screener & charts', open: false, pv: true },
  { k: 'stats', label: 'Stats & results', open: true },
  { k: 'news', label: 'AI News', open: true },
  { k: 'alerts', label: 'Push alerts', open: false },
  { k: 'ctrader', label: 'cTrader auto-trade', open: false },
];""")
SV = '/home/user/prime/app/src/server.js'
# replace the v1.5 member gate pieces with preview-aware ones
sub(SV, "const FEAT_GET = { '/api/forming': 'forming', '/api/reversals': 'reversal', '/api/news': 'news', '/api/alchemist': 'analysis', '/api/fvg': 'analysis', '/api/topdown': 'analysis', '/api/signals': 'signal', '/api/alerts': 'signal', '/api/push/latest': 'signal' };",
r"""const FEAT_GET = { '/api/news': 'news' };   // fully locked only when the owner removes it
// ───────── v1.5.1 LITE preview (owner Nov 10): without a FULL unlock a member sees ONE strong setup (Prime Quality ≥ 50) + every low-score one;
// the other strong setups are sent as 🔒 cards (market + score only — no direction, entry, SL or TP ever leaves the server).
const PV_LOW = 50;
let PVC = { at: 0 };
function pvSets() {
  if (Date.now() - PVC.at < 8000) return PVC;
  const pick = xs => { xs.sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))); return new Map(xs.slice(1).map(x => [x[0], { q: x[1], band: x[2] || '' }])); };
  const fx = [], rx = [], sx = [];
  for (const a of ON()) {
    const st = S[a.sym], f = st.form, q = f && f.pq && f.pq.q != null ? +f.pq.q : null;
    if (q != null && q >= PV_LOW && f.d && !['closed', 'off'].includes(f.stage)) fx.push([a.sym, q, f.pq.band]);
    const w = st.rw; if (w && !w.off && !w.closed && +w.pct >= PV_LOW) rx.push([a.sym, +w.pct, +w.pct >= 75 ? 'STRONG' : 'GOOD']);
  }
  for (const s of signals) if (!s.bt && sigOn(s) && isOpen(s)) { const q = s.pq && s.pq.q != null ? +s.pq.q : 100; if (q >= PV_LOW) sx.push([s.id, q, s.pq ? s.pq.band : s.grade, s]); }
  const FL = pick(fx), RL = pick(rx), SLid = pick(sx.map(x => x.slice(0, 3))), SL = new Map();
  for (const [id, v] of SLid) { const s = signals.find(x => x.id === id); if (s) SL.set(s.sym, { ...v, id, t: s.t, fam: s.fam || s.route }); }
  PVC = { at: Date.now(), FL, RL, SL, SLid }; return PVC;
}
function pvView(m) {   // per member: empty maps for sections the owner fully unlocked
  const P = pvSets(), full = k => MB.has(m, k), E = new Map();
  const v = { FL: full('forming') ? E : P.FL, RL: full('reversal') ? E : P.RL, SL: full('signal') ? E : P.SL, SLid: full('signal') ? E : P.SLid };
  v.chart = full('analysis') && full('screener') ? E : new Map([...P.FL, ...P.SL]);   // charts/agents of locked strong setups are covered
  v.any = v.FL.size + v.RL.size + v.SL.size + v.chart.size > 0; return v;
}
const lockStub = (m, lk, kind) => ({ sym: m.sym, name: m.name, cls: m.cls, dp: m.dp, price: m.price, live: m.live, ready: m.ready, mlock: { q: lk.q, band: lk.band, kind } });
function pvForming(p, v) {
  return { ...p, preview: v.FL.size || v.RL.size ? { strongLocked: v.FL.size, low: PV_LOW } : null, markets: p.markets.map(x => {
    const lk = v.FL.get(x.sym); if (lk) return { ...lockStub(x, lk, 'Forming setup'), at: x.at, today: x.today, open: null, block: null, f: null, rv: null, af: null };
    const o = { ...x }; if (v.RL.has(x.sym)) o.rv = null; if (v.SL.has(x.sym)) o.open = null; return o; }) };
}
function pvRev(p, v) {
  return { ...p, preview: v.RL.size ? { strongLocked: v.RL.size, low: PV_LOW } : null, signals: (p.signals || []).filter(s => !v.SL.has(s.sym)), markets: p.markets.map(x => {
    const lk = v.RL.get(x.sym); if (!lk) return x;
    return { ...lockStub(x, lk, 'Reversal setup'), rv: null, block: null, open: false, w: { pct: lk.q, closed: false, off: false, d: 0, mlock: true } }; }) };
}
const pvSigs = (arr, v) => (arr || []).filter(s => !v.SLid.has(s.id));
const pvLockedSigs = v => [...v.SL.entries()].map(([sym, x]) => ({ sym, name: BY[sym] ? BY[sym].name : '', cls: BY[sym] ? BY[sym].cls : '', q: x.q, band: x.band, t: x.t, fam: x.fam }));
function pvScrub(p, v) {   // analysis cards (FVG desk, top-down, alchemist): drop locked strong markets/signals
  if (!p || typeof p !== 'object' || !v.chart.size) return p; const o = { ...p };
  for (const k of Object.keys(o)) if (Array.isArray(o[k])) o[k] = o[k].filter(x => !(x && typeof x === 'object' && ((x.id && v.SLid.has(x.id)) || (x.sym && v.chart.has(x.sym) && !('pts' in x && x.status && !/OPEN|LIVE|TP1 ·/.test(String(x.status)))))));
  return o;
}""")
sub(SV, """function memberDesk(m) {
  const d = desk(), H = k => MB.has(m, k);
  const o = { ...d, member: true, console: (d.console || []).filter(l => l.tag !== 'CT' && !/cTrader|owner/i.test(String(l.text || ''))), push: { phones: 0, ntfy: null } };
  if (!H('signal')) { o.signals = []; o.openCount = 0; o.openTraded = 0; }
  if (!H('stats')) { o.stats = { live: stats([]), bt: stats([]) }; o.curve = []; }
  if (!H('analysis')) o.td = null;
  return o;
}
function memberMarket(m, p) {
  if (!p || p.pending) return p; const o = { ...p };
  if (!MB.has(m, 'forming')) { o.plans = (o.plans || []).filter(x => !x.provisional); o.planNote = '🔒 Forming plans are locked by the owner.'; }
  if (!MB.has(m, 'signal')) { o.sigs = []; o.plans = (o.plans || []).filter(x => x.provisional); }
  return o;
}""", r"""function memberDesk(m) {
  const d = desk(), H = k => MB.has(m, k), v = pvView(m), hid = new Set([...v.chart.keys(), ...v.SL.keys()]);
  const o = { ...d, member: true, console: (d.console || []).filter(l => l.tag !== 'CT' && !/cTrader|owner/i.test(String(l.text || '')) && !(l.sym && hid.has(l.sym))), push: { phones: 0, ntfy: null } };
  o.signals = pvSigs(d.signals, v); o.lockedSigs = pvLockedSigs(v); o.pvLow = PV_LOW;
  if (!H('screener')) o.markets = d.markets.map(x => v.chart.has(x.sym) ? { ...x, q: null, rev: null, mlock: { q: v.chart.get(x.sym).q, band: v.chart.get(x.sym).band } } : x);
  if (!H('stats')) { o.stats = { live: stats([]), bt: stats([]) }; o.curve = []; }
  if (o.td && !H('analysis')) o.td = pvScrub(o.td, v);
  return o;
}
function memberMarket(m, p) {
  if (!p || p.pending) return p; const o = { ...p }, v = pvView(m), lk = v.chart.get(p.sym) || v.FL.get(p.sym) || v.SL.get(p.sym);
  if (v.FL.has(p.sym)) { o.plans = (o.plans || []).filter(x => !x.provisional); o.planNote = '🔒 This strong forming setup is locked by the owner.'; }
  if (v.SL.has(p.sym)) { o.sigs = (o.sigs || []).filter(s => !v.SLid.has(s.id)); o.plans = (o.plans || []).filter(x => x.provisional || !v.SLid.has(x.id)); }
  if (lk && v.chart.has(p.sym)) { o.plans = []; o.sigs = []; o.mlock = { q: lk.q, band: lk.band }; }
  return o;
}""")
sub(SV, "  if (p === '/api/desk') { send(res, 200, memberDesk(m)); return true; }",
r"""  if (p === '/api/desk') { send(res, 200, memberDesk(m)); return true; }
  if (req.method === 'GET') {   // LITE filters (nothing to do when the owner fully unlocked the section)
    if (p === '/api/forming') { send(res, 200, MB.has(m, 'forming') && !pvView(m).SL.size && !pvView(m).RL.size ? formingPayload() : pvForming(formingPayload(), pvView(m))); return true; }
    if (p === '/api/reversals') { send(res, 200, MB.has(m, 'reversal') && !pvView(m).SL.size ? reversalPayload() : pvRev(reversalPayload(), pvView(m))); return true; }
    if (p === '/api/signals') { const v = pvView(m); send(res, 200, { signals: pvSigs(signals.filter(sigOn).sort((x, y) => y.t - x.t).map(slimSig), v), locked: pvLockedSigs(v) }); return true; }
    if (p === '/api/alerts' || p === '/api/push/latest') { const v = pvView(m); if (!v.SL.size) return false; if (p === '/api/push/latest') { const l = Push.getLatest() || {}; send(res, 200, l.sym && v.SL.has(l.sym) ? {} : l); return true; }
      const since = +url.searchParams.get('since') || 0, items = (since ? Push.since(since) : []).filter(e => !(e.sym && v.SL.has(e.sym))); send(res, 200, { now: Date.now(), strict: !!settings.strict, grades: settings.alertGrades, items }); return true; }
    if (['/api/fvg', '/api/topdown', '/api/alchemist'].includes(p) && !MB.has(m, 'analysis')) { const v = pvView(m); send(res, 200, pvScrub(p === '/api/fvg' ? fvgPayload() : p === '/api/topdown' ? tdPayload() : alchemistPayload(), v)); return true; }
  }""")
sub(SV, "const mePayload = m => ({ owner: false, name: m.name, code: m.code, exp: m.exp || null, feats: m.feats || [], all: MB.FEATS, phone: m.phone || null });",
 "const mePayload = m => ({ owner: false, name: m.name, code: m.code, exp: m.exp || null, feats: m.feats || [], all: MB.FEATS, phone: m.phone || null, pvLow: PV_LOW });")
