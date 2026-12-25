# Prime v1.4.6 — owner "Amount to trade" for cTrader auto-trade: lot size follows the amount the owner types.
import re
def sub(p, old, new, cnt=1):
    t = open(p).read(); assert t.count(old) == cnt, (p, old[:60], t.count(old)); open(p, 'w').write(t.replace(old, new)); print('ok', p.split('/')[-1], old[:50].replace('\n',' '))
C = '/home/user/prime/app/src/lib/ctrader.js'
sub(C, "startBal: 0, commLot: 6,", "startBal: 0, tradeAmt: 0, commLot: 6,")
sub(C, "function create({ dataDir, say = () => {}, notifyOwner = () => {}, priceOf = () => null, BY = {} }) {",
 "function create({ dataDir, say = () => {}, notifyOwner = () => {}, priceOf = () => null, BY = {}, typicalStop = () => null, markets = () => [] }) {")
# sizing base
sub(C, "      const bal = R.balance, risk = bal * S.cfg.riskPct / 100;\n",
 "      const bal = R.balance, base = sizeBase(), risk = base * S.cfg.riskPct / 100;   // v1.4.6: lots follow the owner's \"Amount to trade\"\n")
sub(C, "return skip(`smallest size risks $${((vol / 100) * perUnit).toFixed(2)} > 1.5× the ${S.cfg.riskPct}% risk`); }",
 "return skip(`amount $${base.toFixed(2)} is too small for ${sig.sym}: the smallest size (0.01 lot) risks $${((vol / 100) * perUnit).toFixed(2)}, more than 1.5× the ${S.cfg.riskPct}% risk ($${risk.toFixed(2)}) — raise the amount`); }")
sub(C, "      log(`sent ${sig.side} ${sig.sym} · ${rec.lots} lots · risk $${rec.riskUSD} · SL ${rec.sl} · TP ${rec.tp}`);",
 "      log(`sent ${sig.side} ${sig.sym} · ${rec.lots} lots (sized on $${base.toFixed(2)}) · risk $${rec.riskUSD} · SL ${rec.sl} · TP ${rec.tp}`);")
# helpers before openTrades
sub(C, "  const openTrades = () =>",
r"""  // v1.4.6 — sizing base: the owner's "Amount to trade" ($), never more than the real cTrader balance; 0 = whole balance.
  function sizeBase() {
    const amt = +S.cfg.tradeAmt || 0, bal = R.balance;
    if (amt > 0) return bal > 0 ? Math.min(amt, bal) : amt;
    return bal > 0 ? bal : 0;
  }
  // Lot-size preview for every Prime market at the current amount (typical Prime stop from its own recent signals, 0.01 lot steps).
  let PV = { at: 0, key: '', rows: [] };
  function preview() {
    const base = sizeBase(), key = base + '|' + S.cfg.riskPct + '|' + S.cfg.commLot;
    if (PV.key === key && Date.now() - PV.at < 60e3) return PV.rows;
    const risk = base * S.cfg.riskPct / 100, rows = [];
    for (const a of markets()) {
      try {
        const dist = typicalStop(a.sym), px = priceOf(a.sym); if (!(dist > 0) || !(px > 0)) { rows.push({ sym: a.sym, na: true }); continue; }
        const per = usdPerUnit(a, dist, px); if (!(per > 0)) { rows.push({ sym: a.sym, na: true }); continue; }
        const contract = a.contract || (a.cls === 'forex' ? 100000 : 100);
        const commUnit = a.cls === 'crypto' ? (+S.cfg.commLot || 0) * px / 100000 : (+S.cfg.commLot || 0) / contract;
        const perLot = (per + commUnit) * contract, minLot = 0.01;   // $ lost per 1.00 lot if Prime's stop is hit
        const lots = Math.floor(risk / perLot * 100 + 1e-9) / 100, minRisk = minLot * perLot;
        const ok = lots >= minLot || minRisk <= 1.5 * risk;
        rows.push({ sym: a.sym, stop: +dist.toPrecision(4), lots: ok ? Math.max(lots, minLot) : 0, risk: +(ok ? Math.max(lots, minLot) * perLot : minRisk).toFixed(2), ok,
          need: Math.ceil(minRisk / 1.5 / (S.cfg.riskPct / 100)) });   // smallest amount that can trade this market at the current risk %
      } catch { rows.push({ sym: a.sym, na: true }); }
    }
    PV = { at: Date.now(), key, rows }; return rows;
  }
  const openTrades = () =>""")
sub(C, "      balance: R.balance, currency: R.currency, dayStart:", "      balance: R.balance, currency: R.currency, sizeBase: +sizeBase().toFixed(2), preview: preview(), dayStart:")
sub(C, "n('startBal', 0, 1e9);", "n('startBal', 0, 1e9);\n        if (body.tradeAmt != null && Number.isFinite(+body.tradeAmt)) { c.tradeAmt = Math.min(1e9, Math.max(0, Math.round(+body.tradeAmt * 100) / 100)); PV.key = ''; log(c.tradeAmt > 0 ? `amount to trade set to $${c.tradeAmt} — lot sizes follow it` : 'amount to trade cleared — lots follow the whole balance'); }")

S = '/home/user/prime/app/src/server.js'
sub(S, "priceOf: sym => priceOf(sym), usdPerPtLot, BY,\n",
 "priceOf: sym => priceOf(sym), usdPerPtLot, BY, markets: () => ON(),\n  typicalStop: sym => { const xs = signals.filter(s => s.sym === sym && s.entry > 0 && (s.sl0 != null ? s.sl0 : s.sl) > 0).sort((x, y) => y.t - x.t).slice(0, 40).map(s => Math.abs(s.entry - (s.sl0 != null ? s.sl0 : s.sl))).filter(x => x > 0).sort((x, y) => x - y); return xs.length ? xs[xs.length >> 1] : null; },   // v1.4.6 lot preview: median Prime stop\n")
print("NOTE: v1.4.6 also adds a 2.5x4H-ATR fallback in typicalStop (applied directly)")

A = '/home/user/prime/app/src/public/app.js'
# amount section shown in every card state
sub(A, "  const inp = (id, ph, type) =>",
r"""  const amtBox = (() => {   // v1.4.6 — owner types the amount; lot size follows it
    const pv = (c.preview || []).filter(x => !x.na), okN = pv.filter(x => x.ok).length, base = c.sizeBase || 0, risk = base * c.cfg.riskPct / 100;
    const rows = pv.map(x => `<div style="display:flex;gap:6px;padding:4px 0;border-bottom:1px dashed #12313d;font:12px var(--mono)"><span style="flex:1">${esc(x.sym)}</span>${x.ok ? `<span style="color:#27ed60;font-weight:700">${x.lots.toFixed(2)} lot</span><span class="mut" style="min-width:64px;text-align:right">risk $${x.risk.toFixed(2)}</span>` : `<span style="color:#c9a54a">too small · needs $${x.need.toLocaleString()}</span>`}</div>`).join('');
    return `<div style="margin-top:12px;padding:12px;border:1.5px solid #c9a54a;border-radius:12px;background:#120f05">
      <div style="color:#f6cc4c;font-weight:800;font-size:12.5px;letter-spacing:.5px">💵 AMOUNT TO TRADE</div>
      <div class="mut" style="font-size:11.5px;margin-top:4px;line-height:1.45">Type how much money is on the account (e.g. 50, 100, 5000). Lot sizes are worked out from this amount for every trade. Leave 0 to use the whole cTrader balance.</div>
      <div style="display:flex;gap:8px;margin-top:8px"><span style="font:800 20px var(--mono);color:#f6cc4c;align-self:center">$</span><input id="ctAmt" type="number" inputmode="decimal" min="0" step="1" value="${c.cfg.tradeAmt || ''}" placeholder="${c.balance != null ? Math.floor(c.balance) : '100'}" style="flex:1;min-width:0;padding:11px;border-radius:10px;border:1.5px solid #c9a54a;background:#0b0b0c;color:#fff;font:800 18px var(--mono)"><button class="btn gold" id="ctAmtSave">Save</button></div>
      <div style="font-size:12px;margin-top:8px;line-height:1.5">Sizing on <b style="color:#fff">$${base.toLocaleString(undefined, { maximumFractionDigits: 2 })}</b>${c.cfg.tradeAmt && c.balance != null && c.cfg.tradeAmt > c.balance ? ' <span style="color:#ff8a8a">(capped at your real balance)</span>' : ''} · risk <b>${c.cfg.riskPct}%</b> = <b style="color:#fff">$${risk.toFixed(2)}</b> per trade${base ? '' : ' · <span style="color:#ffcf7a">type an amount</span>'}</div>
      ${pv.length && base ? `<details style="margin-top:8px"><summary style="cursor:pointer;font-size:12px;color:#f6cc4c">📏 Lot size per market now (${okN}/${pv.length} can trade)</summary><div class="mut" style="font-size:11px;margin:6px 0">Based on Prime's typical stop for each market. Smallest size is 0.01 lot; if even 0.01 would risk more than 1.5× your risk, that trade is skipped to protect the account.</div>${rows}</details>` : ''}
    </div>`;
  })();
  const inp = (id, ph, type) =>""")
sub(A, "<button class=\"btn gold\" id=\"ctSave\" style=\"width:100%;margin-top:10px\">💾 Save app credentials</button>${warn}`);",
 "<button class=\"btn gold\" id=\"ctSave\" style=\"width:100%;margin-top:10px\">💾 Save app credentials</button>${amtBox}${warn}`);")
sub(A, "<button class=\"btn\" id=\"ctWipe\" style=\"width:100%;margin-top:10px\">🗑 Remove cTrader login</button>${warn}`);",
 "<button class=\"btn\" id=\"ctWipe\" style=\"width:100%;margin-top:10px\">🗑 Remove cTrader login</button>${amtBox}${warn}`);")
sub(A, "    <div class=\"tg-row\" style=\"margin-top:10px\"><span style=\"font-weight:800\">⚡ AUTO-TRADE Prime signals</span>",
 "    ${amtBox}\n    <div class=\"tg-row\" style=\"margin-top:10px\"><span style=\"font-weight:800\">⚡ AUTO-TRADE Prime signals</span>")
sub(A, "  if (q('ctAcc')) q('ctAcc').onchange =",
 "  if (q('ctAmtSave')) q('ctAmtSave').onclick = () => { const v = +q('ctAmt').value || 0; if (v < 0) return toast('Amount must be 0 or more'); q('ctAmt').blur(); act('settings', { tradeAmt: v }, v ? `Amount saved · $${v} — lot sizes follow it` : 'Cleared · using the whole balance'); };\n  if (q('ctAmt')) q('ctAmt').onkeydown = e => { if (e.key === 'Enter') q('ctAmtSave').click(); };\n  if (q('ctAcc')) q('ctAcc').onchange =")
sub(A, "(risk ' + OW.ct.cfg.riskPct + '% per trade,", "(amount $' + (OW.ct.sizeBase || 0) + ', risk ' + OW.ct.cfg.riskPct + '% per trade,")
SW = '/home/user/prime/app/src/public/sw.js'
sub(SW, "const CACHE = 'sentinel-fxprime-v1-4-5-alwaysdata';", "const CACHE = 'sentinel-fxprime-v1-4-6-amount';")
