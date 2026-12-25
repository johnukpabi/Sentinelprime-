# v1.5.5 — Forming trade log (paper tracker + owner's own trades) + DEMO-only forming auto-trade switch (OFF by default).
import re,sys
B='/home/user/prime/app/src/'
def sub(f,old,new,count=1):
    s=open(B+f).read(); n=s.count(old)
    assert n==count,(f,n,old[:80]); s=s.replace(old,new); open(B+f,'w').write(s)

# ── ctrader.js
sub('lib/ctrader.js',"grades: ['A+', 'B+'], allowLive: false };","grades: ['A+', 'B+'], allowLive: false, formOn: false };   // v1.5.5 formOn: forming auto-trade, DEMO only")
sub('lib/ctrader.js',"""  async function onSignal(sig, a) {
    if (!sig || !a || !S.cfg.on || S.trades[sig.id]) return;
    const rec = S.trades[sig.id] = { id: sig.id, sym: sig.sym, side: sig.side, d: sig.d, grade: sig.grade, at: Date.now(), status: 'skipped', why: '', acct: S.accountId, sl: sig.sl, tp: sig.tps && sig.tps[0] };
    const skip = why => { rec.why = why; save(); log(`skipped ${sig.side} ${sig.sym}: ${why}`, 'err'); return rec; };
    try {
      if (S.accountEnv === 'live' && !S.cfg.allowLive) return skip('live account blocked (switch on "Allow a LIVE account" to permit it)');
      if (!(S.cfg.grades || []).includes(sig.grade)) return skip(`grade ${sig.grade} is not in the copy list`);""","""  async function onSignal(sig, a) {
    const FM = !!(sig && sig.forming);   // v1.5.5 forming paper entry → DEMO account only
    if (!sig || !a || !(FM ? S.cfg.formOn && !member : S.cfg.on) || S.trades[sig.id]) return;
    const rec = S.trades[sig.id] = { id: sig.id, sym: sig.sym, side: sig.side, d: sig.d, grade: sig.grade, at: Date.now(), status: 'skipped', why: '', acct: S.accountId, sl: sig.sl, tp: sig.tps && sig.tps[0], kind: FM ? 'forming' : 'signal' };
    const skip = why => { rec.why = why; save(); log(`skipped ${FM ? 'forming ' : ''}${sig.side} ${sig.sym}: ${why}`, 'err'); return rec; };
    try {
      if (FM && S.accountEnv !== 'demo') return skip('forming auto-trade works on a DEMO account only');
      if (S.accountEnv === 'live' && !S.cfg.allowLive) return skip('live account blocked (switch on "Allow a LIVE account" to permit it)');
      if (!FM && !(S.cfg.grades || []).includes(sig.grade)) return skip(`grade ${sig.grade} is not in the copy list`);
      if (FM && openTrades().some(t => t.sym === sig.sym)) return skip('a trade is already open on this market');""")
sub('lib/ctrader.js',"const q25 = TPK[S.cfg.tpMode] != null, K","const q25 = !FM && TPK[S.cfg.tpMode] != null, K")
sub('lib/ctrader.js',"comment: `Prime ${sig.grade} ${sig.sym}`.slice(0, 100)","comment: (FM ? `Prime FORMING ${sig.sym}` : `Prime ${sig.grade} ${sig.sym}`).slice(0, 100)")
sub('lib/ctrader.js',"""      t.status = 'closed'; t.closedAt = Date.now(); t.why = t.why || 'closed at the broker'; save(); log(`${t.side} ${t.sym} position closed`); loadAccount().catch(() => {});""",
"""      const cd = p.deal && p.deal.closePositionDetail; if (cd && cd.grossProfit != null) { const md = cd.moneyDigits != null ? +cd.moneyDigits : R.moneyDigits; t.pnl = +((+cd.grossProfit + +(cd.swap || 0) + +(cd.commission || 0)) / 10 ** md).toFixed(2); }   // v1.5.5 $ result
      t.status = 'closed'; t.closedAt = Date.now(); t.why = t.why || 'closed at the broker'; save(); log(`${t.side} ${t.sym} position closed${t.pnl != null ? ` · ${t.pnl >= 0 ? '+' : ''}$${t.pnl}` : ''}`); loadAccount().catch(() => {});""")
sub('lib/ctrader.js',"trades: Object.values(S.trades).sort((x, y) => y.at - x.at).slice(0, 30).map(t => ({ id: t.id, sym: t.sym, side: t.side, status: t.status, lots: t.lots, fill: t.fill, why: t.why, at: t.at, riskUSD: t.riskUSD })),",
"trades: Object.values(S.trades).sort((x, y) => y.at - x.at).slice(0, 30).map(t => ({ id: t.id, sym: t.sym, side: t.side, status: t.status, lots: t.lots, fill: t.fill, why: t.why, at: t.at, riskUSD: t.riskUSD, kind: t.kind || 'signal', pnl: t.pnl })),")
sub('lib/ctrader.js',"""        if (typeof body.on === 'boolean' && body.on !== c.on) {""","""        if (typeof body.formOn === 'boolean' && body.formOn !== c.formOn) {   // v1.5.5
          if (member) throw new Error('not allowed');
          if (body.formOn && (!R.authed || S.accountEnv !== 'demo')) throw new Error('forming auto-trade works only while a DEMO account is connected');
          c.formOn = body.formOn; log(c.formOn ? 'FORMING AUTO-TRADE ON (demo account only · Quality ≥ 70 + progress ≥ 80%)' : 'forming auto-trade OFF');
        }
        if (typeof body.on === 'boolean' && body.on !== c.on) {""")
sub('lib/ctrader.js',"""          S.accountId = a.id; S.accountEnv = a.live ? 'live' : 'demo'; S.day = null;""","""          S.accountId = a.id; S.accountEnv = a.live ? 'live' : 'demo'; S.day = null; if (a.live && c.formOn) { c.formOn = false; log('forming auto-trade OFF — it works on DEMO accounts only'); }""")
sub('lib/ctrader.js',"""  const API = { brief, destroy, ownerApi, oauthCallback, status, onSignal, onSignalClosed, restore, backupBlob, redirectUri, _st: () => S, _r: () => R };""",
"""  const formTrades = () => Object.values(S.trades).filter(t => t.kind === 'forming').sort((x, y) => y.at - x.at).slice(0, 60).map(t => ({ id: t.id, sym: t.sym, side: t.side, status: t.status, lots: t.lots, fill: t.fill, why: t.why, at: t.at, riskUSD: t.riskUSD, pnl: t.pnl, closedAt: t.closedAt }));
  const API = { brief, destroy, ownerApi, oauthCallback, status, onSignal, onSignalClosed, restore, backupBlob, redirectUri, formTrades, _st: () => S, _r: () => R };""")
# safety: a live-account connect (e.g. after OAuth) must also switch it off
sub('lib/ctrader.js',"""        S.accountEnv = want;
        await send(PT.ACC_AUTH""","""        S.accountEnv = want; if (want === 'live' && S.cfg.formOn) { S.cfg.formOn = false; save(); }   // v1.5.5 forming auto-trade is DEMO only
        await send(PT.ACC_AUTH""")

# ── server.js
sub('server.js',"""setTimeout(() => setInterval(formAlerts, 60e3), 120e3);""","""setTimeout(() => setInterval(formAlerts, 60e3), 120e3);
// v1.5.5 FORMING TRADE LOG — paper tracker (never trades) + owner's own trades; each paper entry also goes to the owner's cTrader
// only when "Forming auto-trade (DEMO)" is switched on and a DEMO account is connected.
const FL = require('./lib/forming-log').create({ dataDir: DATA, BY, priceOf, bars: sym => (S[sym] && S[sym].m5 ? S[sym].m5.slice(-80) : []),
  costPx: (sym, dist) => { const a = BY[sym]; if (!a) return 0; return PR.costOf(a, dist) * dist + (a.cls === 'forex' ? 0.8 * a.pt : 6 / (a.contract || 100)); },
  riskUSD: () => +(CT._st().cfg.maxLossUSD) || 45, say: (tag, text, sym, lvl) => say(tag, text, sym, lvl),
  onEntry: t => { const a = BY[t.sym]; if (!a) return; CT.onSignal({ forming: true, id: t.id, sym: t.sym, side: t.side, d: t.d, grade: 'FORM', t: t.at, entry: t.entry, sl: t.sl, tps: [t.tp], prime: null }, a).catch(() => {}); } });
setTimeout(() => setInterval(() => { try { if (S && Object.keys(S).length) FL.scan(formingPayload().markets); } catch (e) { console.error('[formlog]', e.message); } }, 60e3), 150e3);""")
sub('server.js',"""        if (url.pathname === '/api/owner/settings') {""","""        if (url.pathname === '/api/owner/formlog') { let err = null; try { FL.ownerOp(body); } catch (e) { err = e.message; } return send(res, 200, { fl: FL.payload(CT.formTrades()), error: err || undefined }); }
        if (url.pathname === '/api/owner/settings') {""")
sub('server.js',"""        saveDev(); return send(res, 200, { ...ownerPayload(), ct: CT.status(body.key) });""","""        saveDev(); return send(res, 200, { ...ownerPayload(), ct: CT.status(body.key), fl: FL.payload(CT.formTrades()) });""")
print('ok')
# fix: capture the $ result also when Prime closed the trade itself (status already 'closed' when the close fill arrives)
sub('lib/ctrader.js',"""    if (pos.positionId && +pos.positionStatus === 2 && t.status === 'open') {   // position closed (SL / TP / our close / manual)
      const cd = p.deal && p.deal.closePositionDetail; if (cd && cd.grossProfit != null) { const md = cd.moneyDigits != null ? +cd.moneyDigits : R.moneyDigits; t.pnl = +((+cd.grossProfit + +(cd.swap || 0) + +(cd.commission || 0)) / 10 ** md).toFixed(2); }   // v1.5.5 $ result
""","""    const cd = pos.positionId && +pos.positionStatus === 2 && p.deal && p.deal.closePositionDetail;
    if (cd && cd.grossProfit != null && t.pnl == null) { const md = cd.moneyDigits != null ? +cd.moneyDigits : R.moneyDigits; t.pnl = +((+cd.grossProfit + +(cd.swap || 0) + +(cd.commission || 0)) / 10 ** md).toFixed(2); save(); }   // v1.5.5 $ result
    if (pos.positionId && +pos.positionStatus === 2 && t.status === 'open') {   // position closed (SL / TP / our close / manual)
""")
print('fix ok')
