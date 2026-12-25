# v1.5.6 (owner Nov 11: "do what can give profits and not clash with the price … invalid TP because of the closeness … test it before I agree")
#  1) TP-TOO-CLOSE guard: a forming plan whose TP1 is closer to the live price than 5 x (spread + commission) is tagged
#     "TP too close — don't take" (broker may reject it as invalid; costs eat the win). Forming alerts skip it. Paper/demo skip it.
#     2-yr test: forming Q>=70/80% went from −615R (score only) to about break-even with this guard.
#  2) TESTED PROFIT SETUP: cross-pair REVERSION forming plan · Quality >= 60 · progress >= 80% · spread <= 3% · no news ·
#     market entry · SL = plan stop · TP = 0.5 x stop · 5-day time stop. 2-yr test: n272 · 71.7% wins · +28.6R · both halves positive.
#     Shown on the plan with its own TP; alert says so; paper tracker line; DEMO forming auto-trade now uses ONLY this setup.
B='/home/user/prime/app/src/'
def sub(f,old,new,count=1):
    s=open(B+f).read(); n=s.count(old)
    assert n==count,(f,n,old[:90]); s=s.replace(old,new); open(B+f,'w').write(s)

# ── server.js: plan check helper + attach to forming plans
sub('server.js',"""function formingPayload() {
  const now = Date.now();""","""// v1.5.6 plan check: cost = spread (Risk Guardian table) + $6/lot commission; TP must be >= 5 x cost from the price; tested profit setup
const TP_MIN_X = 5, PRO = { k: 0.5, q: 60, p: 80, tsH: 120 };
const commPx = a => a.sym === 'XAUUSD' ? 0.06 : a.sym === 'XAGUSD' ? 0.0012 : a.cls === 'forex' ? (/JPY$/.test(a.sym) ? 0.009 : 0.00006) : 0;
function planChk(a, plan, form) {
  if (!a || !plan || plan.entry == null || plan.sl == null) return null;
  const risk = Math.abs(plan.entry - plan.sl); if (!(risk > 0)) return null;
  const cost = PR.costOf(a, risk) * risk + commPx(a), f = form || {}, q = f.pq && f.pq.q != null ? +f.pq.q : null, pct = +(f.pct || plan.progress || 0);
  const s = (f.setups && f.setups[0] && f.setups[0].s) || [], ck = k => { const v = s.find(x => x[0] === k); return v ? v[1] : null; };
  const pro = plan.fam === 'REVERSION' && !!a.cross && q != null && q >= PRO.q && pct >= PRO.p && ck('spread') === 1 && ck('news') !== 0;
  return { cost: +cost.toPrecision(4), min: +(TP_MIN_X * cost).toPrecision(4), x: TP_MIN_X, pro: pro ? { k: PRO.k, tsH: PRO.tsH } : null };
}
function formingPayload() {
  const now = Date.now();""")
sub('server.js',"""    const shownPlan = lockedFormPlan(a.sym, form, livePrice, now);
    if (form) form = { ...form, plan: shownPlan };""","""    const shownPlan0 = lockedFormPlan(a.sym, form, livePrice, now), shownPlan = shownPlan0 ? { ...shownPlan0, chk: planChk(a, shownPlan0, form) } : null;
    if (form) form = { ...form, plan: shownPlan };""")
# forming alerts: skip TP-too-close plans; tested setups carry their own TP
sub('server.js',"""    if (!isFinite(px) || (px - pl.sl) * dd <= 0 || (tp1 != null && (px - tp1) * dd >= 0)) continue;   // v1.5.3: no alert if price is beyond the SL or already past TP1""","""    if (!isFinite(px) || (px - pl.sl) * dd <= 0 || (tp1 != null && (px - tp1) * dd >= 0)) continue;   // v1.5.3: no alert if price is beyond the SL or already past TP1
    const ck = pl.chk, isPro = !!(ck && ck.pro); if (ck && !isPro && tp1 != null && (tp1 - px) * dd < ck.min) continue;   // v1.5.6: TP1 too close to the price → no alert""")
sub('server.js',"""      entry: +(+pl.entry).toFixed(m.dp), sl: +(+pl.sl).toFixed(m.dp), tp1: pl.tps && pl.tps[0] != null ? +(+pl.tps[0]).toFixed(m.dp) : null });""","""      entry: +(+pl.entry).toFixed(m.dp), sl: +(+pl.sl).toFixed(m.dp), tp1: pl.tps && pl.tps[0] != null ? +(+pl.tps[0]).toFixed(m.dp) : null,
      pro: isPro ? { sl: +(px - dd * Math.abs(pl.entry - pl.sl)).toFixed(m.dp), tp: +(px + dd * PRO.k * Math.abs(pl.entry - pl.sl)).toFixed(m.dp), k: PRO.k } : null });""")
# owner card text + push text for tested setups
sub('lib/push.js',"""  if (i.forming) return {""","""  if (i.forming && i.pro) return { t: `✅ TESTED SETUP · ${i.dir} ${i.sym} · cross reversion · Quality ${i.pq}/100`, b: `Market entry at price now ${n(i.now)} · ⛔ SL ${n(i.pro.sl)} · TP ${n(i.pro.tp)} (${i.pro.k} × stop) · 5-day time stop\\nThis setup was profitable in the 2-year test (72% wins, both years positive). Not a guarantee — risk only what you can lose.`, tags: 'white_check_mark', p: 4 };
  if (i.forming) return {""")
sub('public/sw.js',"""      else if (s && s.forming) {""","""      else if (s && s.forming && s.pro) { title = `✅ TESTED SETUP · ${s.dir} ${s.sym} · Quality ${s.pq}/100`; body = `Cross reversion · market entry at ${s.now} · ⛔ SL ${s.pro.sl} · TP ${s.pro.tp} (${s.pro.k}× stop)\\nProfitable in the 2-year test (72% wins). Not a guarantee.`; tag = 'form-' + s.sym; url = '/?tab=forming&sym=' + encodeURIComponent(s.sym); }
      else if (s && s.forming) {""")
sub('public/sw.js',"sentinel-fxprime-v1-5-5-flog","sentinel-fxprime-v1-5-6-tpfix")

# ── forming-log.js: 'safe' needs TP not too close; new 'pro' variant (tested setup); demo auto-trade uses 'pro' only
F='lib/forming-log.js'
sub(F,"""    for (const v of ['safe', 'raw']) for (const m of rows || []) {""","""    for (const v of ['pro', 'safe', 'raw']) for (const m of rows || []) {""")
sub(F,"""      if (q == null || q < QMIN || pct < PMIN || L.armed[ak]) continue;
      if ((v === 'safe' && safety(f).length) || m.open) continue;""","""      const ck = pl.chk || null;
      if (v === 'pro' ? !(ck && ck.pro) || L.armed[ak] : q == null || q < QMIN || pct < PMIN || L.armed[ak]) continue;
      if ((v !== 'raw' && safety(f).length) || m.open) continue;""")
sub(F,"""      if ((px - pl.sl) * f.d <= 0 || (px - tp1) * f.d >= 0) continue;   // price already beyond the plan's SL or past TP1 → stale""","""      if ((px - pl.sl) * f.d <= 0 || (px - tp1) * f.d >= 0) continue;   // price already beyond the plan's SL or past TP1 → stale
      if (v === 'safe' && ck && (tp1 - px) * f.d < ck.min) continue;   // v1.5.6 TP1 closer than 5 x (spread + commission) → too close, skipped""")
sub(F,"""      const tpd = Math.abs(tp1 - pl.entry), d = f.d;""","""      const tpd = v === 'pro' ? ck.pro.k * risk : Math.abs(tp1 - pl.entry), d = f.d;""")
sub(F,"""      const t = { id: (v === 'safe' ? 'F' : 'FR') + m.sym""","""      const t = { id: (v === 'safe' ? 'F' : v === 'pro' ? 'FP' : 'FR') + m.sym""")
sub(F,"""        ts: now + ((pl.fam || f.best) === 'REVERSION' ? 120 : 24) * H1,""","""        ts: now + (v === 'pro' ? ck.pro.tsH : (pl.fam || f.best) === 'REVERSION' ? 120 : 24) * H1, minTp: ck ? ck.min : 0,""")
sub(F,"""      say('FORM', `📒 ${v === 'raw' ? '[score only] ' : ''}${t.sym}""","""      say('FORM', `📒 ${v === 'raw' ? '[score only] ' : v === 'pro' ? '[tested setup] ' : ''}${t.sym}""")
sub(F,"""      if (v === 'safe') try { onEntry(t); } catch""","""      if (v === 'pro') try { onEntry(t); } catch""")
sub(F,"""    return { qMin: QMIN, pMin: PMIN, since: L.since, usd: riskUSD(), paper: pv('safe'), raw: pv('raw'),""","""    return { qMin: QMIN, pMin: PMIN, since: L.since, usd: riskUSD(), paper: pv('safe'), raw: pv('raw'), pro: pv('pro'),""")

# ── server onEntry passes the time stop + minimum TP distance; ctrader honours both for forming trades
sub('server.js',"""CT.onSignal({ forming: true, id: t.id, sym: t.sym, side: t.side, d: t.d, grade: 'FORM', t: t.at, entry: t.entry, sl: t.sl, tps: [t.tp], prime: null }, a)""","""CT.onSignal({ forming: true, id: t.id, sym: t.sym, side: t.side, d: t.d, grade: 'FORM', t: t.at, entry: t.entry, sl: t.sl, tps: [t.tp], prime: null, tsAt: t.ts, minTp: t.minTp }, a)""")
C='lib/ctrader.js'
sub(C,"""      if (sig.d === 1 ? px >= tp : px <= tp) return skip('price is already at Prime TP1');""","""      if (sig.d === 1 ? px >= tp : px <= tp) return skip('price is already at Prime TP1');
      if (FM && sig.minTp > 0 && (tp - px) * sig.d < sig.minTp) return skip('TP is too close to the price (closer than 5 × spread + commission) — the broker may reject it as invalid');
      if (FM && sig.tsAt) rec.tsAt = sig.tsAt;""")
sub(C,"""    for (const t of Object.values(S.trades)) if (TPK[t.tpMode] != null && t.status === 'open' && t.posId && t.tsAt && Date.now() >= t.tsAt && t.acct === S.accountId) {
      try { await send(PT.CLOSE, { ctidTraderAccountId: S.accountId, positionId: t.posId, volume: t.vol }); t.status = 'closed'; t.closedAt = Date.now(); t.why = `5-day time stop (${TPK[t.tpMode]} × stop mode)`;""","""    for (const t of Object.values(S.trades)) if ((TPK[t.tpMode] != null || t.kind === 'forming') && t.status === 'open' && t.posId && t.tsAt && Date.now() >= t.tsAt && t.acct === S.accountId) {
      try { await send(PT.CLOSE, { ctidTraderAccountId: S.accountId, positionId: t.posId, volume: t.vol }); t.status = 'closed'; t.closedAt = Date.now(); t.why = t.kind === 'forming' ? 'time stop (tested setup: 5 days)' : `5-day time stop (${TPK[t.tpMode]} × stop mode)`;""")

# ── app.js: tag on every provisional plan (planFit is used by Forming rows, plan panel and briefing)
A='public/app.js'
sub(A,"""function planFit(p, px, dp, sym) {
  if (!p || px == null""","""// v1.5.6 TP check + tested profit setup (server sends p.chk = { cost, min = 5 × cost, pro })
function planFit(p, px, dp, sym) {
  const r = planFitBase(p, px, dp, sym), c = p && p.chk; if (!c || px == null || !isFinite(px) || p.entry == null || p.sl == null) return r;
  const d = p.side === 'BUY' ? 1 : -1, risk = Math.abs(p.entry - p.sl), tp = (p.tps || []).map(v => typeof v === 'number' ? v : v && v.price).find(Number.isFinite);
  const pipSz = sym && FIATPAIR.test(sym) ? (/JPY$/.test(sym) ? 0.01 : 0.0001) : 0, amt = v => pipSz ? (Math.abs(v) / pipSz).toFixed(1) + ' pips' : fmt(Math.abs(v), Math.min(dp, 2));
  let h = '';
  if (c.pro && (px - p.sl) * d > 0) { const sl = px - d * risk, tq = px + d * c.pro.k * risk;
    h = `<div class="pfit pro">✅ <b>TESTED SETUP · cross reversion</b> · market ${p.side} at <b>${fmt(px, dp)}</b> · ⛔ SL <b>${fmt(sl, dp)}</b> · TP <b>${fmt(tq, dp)}</b> (${c.pro.k} × stop = ${amt(c.pro.k * risk)}) · close after 5 days if neither is hit. 2-year test: 72% wins, profitable in both years. Not a guarantee.</div>`; }
  else if (tp != null && (tp - px) * d < c.min) h = `<div class="pfit void">⛔ <b>TP1 TOO CLOSE — don't take</b> · TP1 is ${(tp - px) * d > 0 ? 'only ' + amt(tp - px) : 'already passed'} from the price, but spread + commission ≈ ${amt(c.cost)}. A broker can reject a TP this close as <b>invalid</b>, and the cost eats the win. This rule lost money in the 2-year test.</div>`;
  if (!h) return r; return { state: r ? r.state : 'chk', html: (r ? r.html : '') + h };
}
function planFitBase(p, px, dp, sym) {
  if (!p || px == null""")
s=open(B+'public/index.html').read()
assert s.count('.pfit.void')>=1, 'no pfit css'
import re
m=re.search(r'\.pfit\.void\{[^}]*\}', s); assert m
s=s.replace(m.group(0), m.group(0)+'.pfit.pro{background:#06200f;border:1px solid #1f8a4a;color:#bff5cf}',1); open(B+'public/index.html','w').write(s)

# owner card: tested-setup tracker first; demo switch now uses only the tested setup
sub(A,"""  const P = F.paper, RW = F.raw""","""  const PR0 = F.pro || { open: [], done: [], sum: { n: 0, wins: 0, losses: 0, win: null, total: 0, dd: 0 } };
  const proRows = PR0.open.concat(PR0.done.slice(0, 25)).map(t => row(`<b>${esc(t.sym)}</b> ${t.side} · ${t.end ? esc(t.why) : 'open @ ' + t.entry.toFixed(t.dp != null ? t.dp : 5)}<br><small class="mut">Q ${t.q} · ${t.pct}% · SL ${t.sl.toFixed(t.dp != null ? t.dp : 5)} · TP ${t.tp.toFixed(t.dp != null ? t.dp : 5)} · ${t2(t.at)}</small>`, t.end ? `${money(t.pnl)}<br><small>${t.R >= 0 ? '+' : ''}${t.R}R</small>` : 'open', t.end ? col(t.pnl) : '#f6cc4c')).join('');
  const P = F.paper, RW = F.raw""")
sub(A,"""    <div style="margin-top:12px;font-weight:800;font-size:12.5px;color:#fff">🧪 Paper tracker · with safety checks <span""","""    <div style="margin-top:12px;padding:10px;border:1.5px solid #1f8a4a;border-radius:12px;background:#06180c"><div style="font-weight:800;font-size:12.5px;color:#27ed60">✅ TESTED SETUP · cross reversion</div>
      <div class="mut" style="font-size:11px;margin-top:3px;line-height:1.4">Cross-pair REVERSION forming plan · Quality ≥ 60 · progress ≥ 80% · spread ≤ 3% · no news · market entry · SL = plan stop · <b>TP = 0.5 × stop</b> · 5-day time stop. 2-year test: 272 trades · 71.7% wins · <b style="color:#27ed60">+28.6R</b> (≈ +$1,290 at $45 a loss) · positive in both years · worst drop 6.9R · up to 8 losses in a row. Not a guarantee.</div>
      ${tiles(PR0.sum, '$')}
      ${proRows ? `<details style="margin-top:6px"><summary style="cursor:pointer;font-size:12px;color:#27ed60">Tested-setup paper trades (${PR0.open.length} open · ${PR0.done.length} closed)</summary>${proRows}</details>` : '<div class="mut" style="font-size:11.5px;margin-top:6px">No tested setup yet — about 13 a month in the test.</div>'}</div>
    <div style="margin-top:12px;font-weight:800;font-size:12.5px;color:#fff">🧪 Paper tracker · with safety checks <span""")
sub(A,"""Records a market entry the first time a forming plan reaches the rule with its safety checks passing (session, spread ≤ 3%, news).""","""Records a market entry the first time a forming plan reaches the rule with its safety checks passing (session, spread ≤ 3%, news) and TP1 at least 5 × spread + commission away.""")
sub(A,"""sends each paper entry to your connected cTrader DEMO account · uses your max loss $ and max open""","""sends each ✅ TESTED SETUP entry (TP 0.5 × stop) to your connected cTrader DEMO account · uses your max loss $ and max open""")
sub(A,"""if (v && !confirm('Send forming paper entries to your cTrader DEMO account?\\n\\nThe 2-year test LOST money with this rule. Demo only — never a live account.')) return;""","""if (v && !confirm('Send TESTED SETUP entries (cross reversion · TP 0.5 × stop) to your cTrader DEMO account?\\n\\nProfitable in the 2-year test, not a guarantee. Demo only — never a live account.')) return;""")
print('ok')
