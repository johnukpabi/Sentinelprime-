# Prime v1.5.4 — lot size on every provisional plan (per-phone Account $ + Risk %), plus "how long levels are held" wording.
def sub(p, old, new, cnt=1):
    t = open(p).read(); assert t.count(old) == cnt, (p[-12:], old[:80], t.count(old)); open(p, 'w').write(t.replace(old, new)); print('ok', p.split('/')[-1], old[:45].replace('\n', ' '))
A = '/home/user/prime/app/src/public/app.js'; H = '/home/user/prime/app/src/public/index.html'; SV = '/home/user/prime/app/src/server.js'; SW = '/home/user/prime/app/src/public/sw.js'
# server: $ per point per lot on forming rows
sub(SV, "    return { rv: lockedRevPlan(a.sym, st.rvp || null, now), sym: a.sym, name: a.name, cls: a.cls, dp: a.dp, price: r(p ? p.price : last, a.dp),",
 "    return { rv: lockedRevPlan(a.sym, st.rvp || null, now), sym: a.sym, name: a.name, cls: a.cls, dp: a.dp, pt: a.pt, usdPt: uPt(a), price: r(p ? p.price : last, a.dp),", 2)
sub(SV, "function reversalPayload() {", "const uPt = a => { try { const v = usdPerPtLot(a, priceOf(a.sym), priceOf); return Number.isFinite(v) && v > 0 ? +v.toPrecision(6) : null; } catch { return null; } };   // v1.5.4 $ per point per lot (lot size on plans)\nfunction reversalPayload() {")
# client helpers
sub(A, "function renderPlanPanel() {", r"""// v1.5.4 LOT SIZE on provisional plans — uses THIS phone's account size + risk % (tap ✎ to change). Standard lots: FX 100,000 units.
const lotCfg = () => { const c = LS.get('lotCfg', null) || {}; return { acct: +c.acct > 0 ? +c.acct : 5000, risk: +c.risk > 0 ? +c.risk : 0.25 }; };
function planLots(p, usdPt, pt) {
  if (!p || !(usdPt > 0) || !(pt > 0) || p.entry == null || p.sl == null) return null;
  const c = lotCfg(), risk$ = c.acct * c.risk / 100, slPts = Math.abs(p.entry - p.sl) / pt; if (!(slPts > 0)) return null;
  const raw = risk$ / (slPts * usdPt), lots = Math.max(0.01, Math.floor(raw * 100 + 1e-9) / 100), real = lots * slPts * usdPt;
  return { lots, real, over: raw < 0.01, c, risk$ };
}
function lotsHtml(p, usdPt, pt) {
  const L = planLots(p, usdPt, pt); if (!L) return '';
  const money = v => '$' + (v >= 100 ? Math.round(v).toLocaleString() : v.toFixed(2));
  return `<div class="plots">📦 <b>${L.lots.toFixed(2)} lots</b> · loses ≈ <b>${money(L.real)}</b> if the SL is hit${L.over ? ' <span style="color:#fca5a5">(smallest lot is 0.01 — above your risk)</span>' : ''}<span class="plc">${L.c.risk}% of ${money(L.c.acct)} <button class="plbtn" data-lotcfg="1">✎ change</button></span></div>`;
}
function editLotCfg() {
  const c = lotCfg(), a = prompt('Your account size in $ (used for the lot size on every plan):', c.acct); if (a == null) return;
  const r = prompt('Risk per trade in % (e.g. 0.25 = $12.50 on $5,000):', c.risk); if (r == null) return;
  if (!(+a > 0) || !(+r > 0) || +r > 10) { toast('Enter a positive account size and a risk between 0.01% and 10%'); return; }
  LS.set('lotCfg', { acct: +a, risk: +r }); try { renderPlanPanel(); renderFormCard(); if (tab === 'forming') renderForming(); if (tab === 'reversal') renderRev(); } catch {}
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-lotcfg]'); if (b) { e.preventDefault(); e.stopPropagation(); editLotCfg(); } }, true);
const holdTxt = p => p.locked && p.lockUntil ? `🔒 Levels held until ${watT(p.lockUntil)} WAT — they can only change at a 15-minute candle close (:00 :15 :30 :45), and only if the setup is still there.`
  : p.unheld ? `🔓 Not held (${p.unheld} veto) — these levels follow the market and can change every 5 minutes.` : '';
function renderPlanPanel() {""")
# analysis plan panel: lots + hold text
sub(A, "${p.provisional ? ((planFit(p, livePx(sel), dp, sel) || {}).html || '') : ''}",
 "${p.provisional ? ((planFit(p, livePx(sel), dp, sel) || {}).html || '') + lotsHtml(p, M && M.usdPt, M && M.a && M.a.pt) + (holdTxt(p) ? `<small class=\"phold\">${holdTxt(p)}</small>` : '') : ''}")
# forming card on analysis
sub(A, "  ${(planFit(p, livePx(sym), dp, sym) || {}).html || ''}<small class=\"fp-n\">", "  ${(planFit(p, livePx(sym), dp, sym) || {}).html || ''}${M && M.sym === sym ? lotsHtml(p, M.usdPt, M.a && M.a.pt) : ''}<small class=\"fp-n\">")
# forming tab row
sub(A, "${(planFit(f.plan, livePx(m.sym, m.price), m.dp, m.sym) || {}).html || ''}` : ''}</div>${x}</div>`;",
 "${(planFit(f.plan, livePx(m.sym, m.price), m.dp, m.sym) || {}).html || ''}${lotsHtml(f.plan, m.usdPt, m.pt)}${holdTxt(f.plan) ? `<small class=\"phold\">${holdTxt(f.plan)}</small>` : ''}` : ''}</div>${x}</div>`;")
# forming tab: reversal provisional inside expanded row
sub(A, "· TP1 ${fmt(m.rv.tps[0],m.dp)}</div>` :", "· TP1 ${fmt(m.rv.tps[0],m.dp)}${lotsHtml(m.rv, m.usdPt, m.pt)}</div>` :")
sub(H, "#nav button{position:relative}", """#nav button{position:relative}
.plots{margin:6px 0 2px;padding:7px 10px;border-radius:9px;font-size:12.5px;line-height:1.5;background:rgba(246,204,76,.08);border:1px solid #6b4a08;color:#f3e3b0}.plots b{color:#ffe08a}
.plots .plc{display:block;font-size:11px;color:#b9a77a}.plbtn{margin-left:6px;padding:2px 8px;border-radius:99px;border:1px solid #8a6210;background:#1a1405;color:#ffe08a;font:700 10.5px system-ui;cursor:pointer}
.phold{display:block;margin-top:4px;font-size:11px;color:#9fb3c8;line-height:1.45}""")
sub(SW, "const CACHE = 'sentinel-fxprime-v1-5-3-fit';", "const CACHE = 'sentinel-fxprime-v1-5-4-lots';")
