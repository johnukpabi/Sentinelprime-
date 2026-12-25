/* v1.9.78 🧠 WALL STREET BRAIN · Positioning desk (owner: "add insider info" / "the real brain of Wall Street").
   Legal "insider" data = the CFTC Commitments of Traders report (what funds / big speculators hold, published every Friday).
   Rule (passed the test, research/ws/brain.js): SKIP a Wall Street signal when the funds are already CROWDED the same way —
   their net position is in the top 10% of the last 3 years (bottom 10% for a SELL). Those crowded trades made +1.6R on 390 trades (PF 1.02),
   the rest made +214R (PF 1.72 vs 1.55). If the report cannot be read, nothing is blocked. */
'use strict';
const CODES = { XAU: '088691', XAG: '084691', WTI: '067651', EUR: '099741', GBP: '096742', JPY: '097741', CHF: '092741', CAD: '090741', AUD: '232741', NZD: '112741' };
const NAMES = { XAU: 'Gold', XAG: 'Silver', WTI: 'Oil', EUR: 'Euro', GBP: 'Pound', JPY: 'Yen', CHF: 'Franc', CAD: 'Canadian dollar', AUD: 'Australian dollar', NZD: 'NZ dollar' };
const LIM = 0.9, LOOK = 156;
module.exports = function (log) {
  let C = {}, at = 0, err = null, busy = false;
  async function load() { if (busy) return; busy = true; const out = {}; let ok = 0;
    try { const since = new Date(Date.now() - 4 * 365 * 864e5).toISOString().slice(0, 10);
      for (const [k, code] of Object.entries(CODES)) { try {
          const u = `https://publicreporting.cftc.gov/resource/6dca-aqww.json?$select=report_date_as_yyyy_mm_dd,open_interest_all,noncomm_positions_long_all,noncomm_positions_short_all&$where=cftc_contract_market_code='${code}'%20AND%20report_date_as_yyyy_mm_dd>'${since}'&$order=report_date_as_yyyy_mm_dd&$limit=400`;
          const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('HTTP ' + r.status);
          const A = (await r.json()).map(x => ({ t: Date.parse(x.report_date_as_yyyy_mm_dd + 'Z'), n: ((+x.noncomm_positions_long_all) - (+x.noncomm_positions_short_all)) / (+x.open_interest_all || 1) })).filter(x => isFinite(x.n));
          if (A.length > 60) { const h = A.slice(-LOOK - 1), n = A[A.length - 1].n; out[k] = { t: A[A.length - 1].t, n: +n.toFixed(4), pct: h.filter(x => x.n <= n).length / h.length }; ok++; }
        } catch (e) { err = k + ': ' + e.message; } await new Promise(r => setTimeout(r, 300)); }
      if (ok) { C = out; at = Date.now(); if (ok === Object.keys(CODES).length) err = null; log && log('[WS brain] COT loaded ' + ok + ' markets'); }
    } finally { busy = false; } }
  const legs = s => s === 'XAUUSD' ? [['XAU', 1]] : s === 'XAGUSD' ? [['XAG', 1]] : /OIL/.test(s) ? [['WTI', 1]] : [[s.slice(0, 3), 1], [s.slice(3, 6), -1]].filter(([c]) => c !== 'USD');
  /** check(sym, dir) → null (OK to trade) or a reason string (crowded → skip) */
  function check(sym, dir) { for (const [k, sg] of legs(sym)) { const c = C[k]; if (!c) continue; const p = sg * dir > 0 ? c.pct : 1 - c.pct;
      if (p > LIM) return `${NAMES[k]}: funds are already ${sg * dir > 0 ? 'heavily BUYING' : 'heavily SELLING'} (level ${Math.round(c.pct * 100)}% of their 3-year range) — crowded trade, skipped`; } return null; }
  function view() { return { at, err, report: Object.values(C).reduce((m, c) => Math.max(m, c.t), 0) || null, markets: Object.entries(C).map(([k, c]) => ({ k, name: NAMES[k], pct: Math.round(c.pct * 100), crowd: c.pct > LIM ? 'BUY crowded' : c.pct < 1 - LIM ? 'SELL crowded' : null })) }; }
  const a = setTimeout(load, 20e3), b = setInterval(() => { if (Date.now() - at > 12 * 3600e3) load(); }, 3600e3); [a, b].forEach(x => x.unref && x.unref());
  return { load, check, view };
};
