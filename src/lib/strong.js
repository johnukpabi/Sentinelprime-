/* v2.0.12 📂 STRONG FOLDERS (owner Nov 26: "Make wall Street focus only on metals and btc" · "LIQUIDITY should focus on cryptos" ·
   "I need to organize each instrument on which folders they go very very strong and active with" → strong = "Both", "switch and deploy").
   Every engine × instrument was replayed with the LIVE engine code (research/strong/*.js, closed candles, stop first, costs paid):
     🎯 Sniper X 90 + 🧱 Order Blocks 2016 → Nov 2026 · 🏦 Wall Street 2016/17 → Nov 2026 (ALCM 2023 → 2026) · 💧 Liquidity crypto 2017 → Nov 2026.
   An engine is ACTIVE on an instrument only if it is STRONG there:
     (≥ 5 trades AND ≥ 90% won AND a total profit)  OR  (≥ 8 trades, ≥ 3 in each half, AND a profit in BOTH halves of the test).
   Everything else stays switched off for NEW signals (open trades are still walked to their stop / target). Nothing is deleted. */
'use strict';
const MAP = require('./strong-map.json');
const APP = new Set(['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD', 'EURGBP', 'EURJPY', 'GBPJPY', 'AUDJPY', 'CADJPY', 'CHFJPY', 'NZDJPY', 'EURAUD', 'EURCAD', 'EURCHF', 'GBPCAD', 'GBPCHF', 'AUDCAD', 'AUDCHF', 'AUDNZD', 'NZDCAD', 'NZDCHF', 'CADCHF', 'USDSGD', 'XAUUSD', 'XAGUSD', 'USOIL', 'UKOIL', 'BTCUSD', 'ETHUSD']);
const on = o => Object.entries(o || {}).filter(([, j]) => j && j.strong).map(([s]) => s);
const E = MAP.engines;
/* owner orders win over the map: 🏦 Wall Street = metals + BTC only · 💧 Liquidity = cryptos only */
const WS_ONLY = new Set(['XAUUSD', 'XAGUSD', 'BTCUSD', 'ETHUSD']);   /* v2.0.14 owner: "Wall Street Gold and cryptos section" → metals + BTC/ETH */
const ALLOW = {
  SN: on(E.SN.syms).filter(s => APP.has(s)),                 // Sniper / OB stay on the app's own markets (charts, Forming, cTrader)
  OB: on(E.OB.syms).filter(s => APP.has(s)),
  WS: Object.fromEntries(Object.entries(E.WS.rules).map(([r, m]) => [r, on(m).filter(s => WS_ONLY.has(s))])),
  FVG: Object.fromEntries(Object.entries(E.FVG ? E.FVG.rules : {}).map(([r, m]) => [r, on(m).filter(s => APP.has(s))])),
  LIQ: Object.fromEntries(Object.entries(E.LIQ.plans).map(([p, m]) => [p, on(m).filter(s => !APP.has(s) || /^(BTC|ETH)/.test(s))]))
};
/* v2.0.13 🎯 SOLE FOCUS (owner Nov 26: "If gold is making money on Wall Street, Wall Street should solely focus on it and so is other folder should
   solely focus on what is going very strong with it" · "don't touch main Sentinel Prime signal board"):
   each folder keeps ONLY its big money-makers = strong instruments whose test profit is at least 60% of that folder's best instrument.
   🏦 Wall Street → gold only (gold +201R vs BTC +21R over all its strong rules). The ⚡ main Prime board is NOT filtered. */
/* v2.3.61 owner 27 Dec: manual bench — 🏦 LWVB on gold is 0 wins from 2 live trades (−2.02R on the board); off for new signals until the owner says otherwise. Open trades (none) finish normally, and the research map itself is untouched. */
if (ALLOW.WS.LWVB) ALLOW.WS.LWVB = ALLOW.WS.LWVB.filter(s => s !== 'XAUUSD');
const FOCUS = null, BUILT0 = JSON.parse(JSON.stringify(ALLOW));   /* v2.0.14 owner Nov 26 "Something like Wall Street Gold and cryptos section — same applies to the other ones":
   the 60% cut is replaced by SECTIONS: every folder keeps exactly its STRONG instruments (strict rule above) and is labelled with the classes they form. */
/* SECTION CUT: a folder keeps only the instrument classes (FOREX · METALS · OIL · CRYPTO) that earned at least 15% of its total test profit
   on its strong instruments → 🎯 Sniper = FOREX + CRYPTO · 🧱 Order Blocks = FOREX + OIL · 🧲 FVG = FOREX (mostly yen pairs) · 🏦 Wall Street = GOLD + CRYPTO (owner order) · 💧 = CRYPTO. */
const CL = s => /^XA/.test(s) ? 'METALS' : /OIL/.test(s) ? 'OIL' : /^(BTC|ETH|SOL|XRP|BNB|DOGE|ADA|AVAX|LINK|LTC|DOT|TRX|BCH|NEAR|SUI)USD$/.test(s) ? 'CRYPTO' : 'FOREX';
function cut(pairs) { const by = {}, tot = pairs.reduce((a, [s, r]) => a + Math.max(0, r), 0); for (const [s, r] of pairs) by[CL(s)] = (by[CL(s)] || 0) + r; return new Set(Object.keys(by).filter(k => tot > 0 && by[k] >= 0.15 * tot)); }
const SECT = {};
{ const k = cut(ALLOW.SN.map(s => [s, E.SN.syms[s].r])); SECT.SN = k; ALLOW.SN = ALLOW.SN.filter(s => k.has(CL(s))); }
{ const k = cut(ALLOW.OB.map(s => [s, E.OB.syms[s].r])); SECT.OB = k; ALLOW.OB = ALLOW.OB.filter(s => k.has(CL(s))); }
{ const k = cut(Object.entries(ALLOW.FVG).flatMap(([r, l]) => l.map(s => [s, E.FVG.rules[r][s].r]))); SECT.FVG = k; for (const r of Object.keys(ALLOW.FVG)) ALLOW.FVG[r] = ALLOW.FVG[r].filter(s => k.has(CL(s))); }
const wasStrong = (eng, k, sym) => eng === 'SN' ? BUILT0.SN.includes(sym) : eng === 'OB' ? BUILT0.OB.includes(sym) : eng === 'WS' ? (BUILT0.WS[k] || []).includes(sym) : (BUILT0.LIQ[k] || []).includes(sym);
let LIQ_SYMS = [...new Set(Object.values(ALLOW.LIQ).flat())];
let FVG_SYMS = [...new Set(Object.values(ALLOW.FVG).flat())];
const JPY = s => /JPY$/.test(s);
/** section label of a folder from the classes of its active instruments, e.g. "GOLD + CRYPTO" */
function section(syms) { const c = new Set(syms.map(s => /^XAU/.test(s) ? 'GOLD' : /^XAG/.test(s) ? 'SILVER' : /OIL/.test(s) ? 'OIL' : CRYPTO_NAMES[s] ? 'CRYPTO' : 'FOREX'));
  if (c.has('GOLD') && c.has('SILVER')) { c.delete('GOLD'); c.delete('SILVER'); c.add('METALS'); }
  const fx = syms.filter(s => !/^X|OIL/.test(s) && !CRYPTO_NAMES[s]); if (c.has('FOREX') && fx.length && fx.every(JPY)) { c.delete('FOREX'); c.add('YEN PAIRS'); }
  return ['GOLD', 'METALS', 'SILVER', 'CRYPTO', 'YEN PAIRS', 'FOREX', 'OIL'].filter(k => c.has(k)).join(' + ') || 'OFF'; }
const CRYPTO_NAMES = { BTCUSD: 'Bitcoin', ETHUSD: 'Ethereum', SOLUSD: 'Solana', XRPUSD: 'XRP', BNBUSD: 'BNB', DOGEUSD: 'Dogecoin', ADAUSD: 'Cardano', AVAXUSD: 'Avalanche', LINKUSD: 'Chainlink', LTCUSD: 'Litecoin', DOTUSD: 'Polkadot', TRXUSD: 'TRON', BCHUSD: 'Bitcoin Cash', NEARUSD: 'NEAR', SUIUSD: 'Sui' };
/** OKX perpetual markets for the 💧 crypto desk (own list: these coins are NOT added to the rest of the app) */
const liqMarkets = () => LIQ_SYMS.map(sym => ({ sym, name: CRYPTO_NAMES[sym] || sym.replace('USD', ''), cls: 'crypto', src: 'okx', id: sym.replace('USD', '') + '-USDT' }));
const CLS = s => /^XA/.test(s) ? 'metals' : /OIL/.test(s) ? 'energy' : CRYPTO_NAMES[s] ? 'crypto' : 'forex';
/** view(): every instrument with the engines that are ACTIVE (strong) on it, grouped in folders — for the 📂 page */
function view() {
  const inst = {}, add = (sym, eng, label, j, active, k) => { const x = inst[sym] = inst[sym] || { sym, cls: CLS(sym), name: CRYPTO_NAMES[sym] || null, app: APP.has(sym), on: [], off: [] };
    (active ? x.on : x.off).push({ eng, k: k || eng, label, n: j.n, win: j.win, r: j.r, h1: j.h1, h2: j.h2, why: j.why, bench: !active && wasStrong(eng, (k || '').split('.')[1], sym) }); };
  for (const [s, j] of Object.entries(E.SN.syms)) add(s, 'SN', '🎯 Sniper X 90', j, ALLOW.SN.includes(s));
  for (const [s, j] of Object.entries(E.OB.syms)) add(s, 'OB', '🧱 Order Blocks', j, ALLOW.OB.includes(s));
  const WSN = { LWVB: '⚡ Volatility breakout', KPB: '🌊 Trend pullback', BBSQ: '🎯 Squeeze breakout', HW90: '🎯 High-win squeeze', HWK: '🎯 High-win pullback', RSI2: '🔄 RSI(2) pullback', HW80: '🎯 RSI(2) quick target', D7: '7️⃣ Double 7s', ALCM: '⚗️ Alchemist' };
  for (const [r, m] of Object.entries(E.WS.rules)) for (const [s, j] of Object.entries(m)) add(s, 'WS', '🏦 ' + (WSN[r] || r), j, (ALLOW.WS[r] || []).includes(s), 'WS.' + r);
  const FVN = { FVG: '🧲 FVG retest', IFVG: '🔁 iFVG flip', IFVGHW: '🎯 High-win iFVG' };
  for (const [r, m] of Object.entries(E.FVG ? E.FVG.rules : {})) for (const [s, j] of Object.entries(m)) add(s, 'FVG', FVN[r] || r, j, (ALLOW.FVG[r] || []).includes(s), 'FVG.' + r);
  const LQN = { M2R: '💧 Liquidity sweep 2R', HW90: '💧 Liquidity sweep 90' };
  for (const [p, m] of Object.entries(E.LIQ.plans)) for (const [s, j] of Object.entries(m)) add(s, 'LIQ', LQN[p] || p, j, (ALLOW.LIQ[p] || []).includes(s), 'LIQ.' + p);
  const L = Object.values(inst).filter(x => x.app || x.on.length);
  for (const x of L) { x.on.sort((a, b) => (b.win || 0) - (a.win || 0)); x.best = x.on.length ? Math.max(...x.on.map(o => o.win || 0)) : 0; }
  const F = [['metals', '🥇 Metals'], ['crypto', '₿ Crypto'], ['forex', '💱 Forex'], ['energy', '🛢 Oil']].map(([k, t]) => ({ k, t, items: L.filter(x => x.cls === k).sort((a, b) => b.on.length - a.on.length || b.best - a.best || a.sym.localeCompare(b.sym)) }));
  const eng = { SN: { name: '🎯 Sniper X 90', syms: ALLOW.SN, test: E.SN.test, section: section(ALLOW.SN) }, OB: { name: '🧱 Order Blocks 90% plan', syms: ALLOW.OB, test: E.OB.test, section: section(ALLOW.OB) },
    FVG: { name: '🧲 FVG · iFVG', rules: ALLOW.FVG, syms: FVG_SYMS, test: E.FVG ? E.FVG.test : '', section: section(FVG_SYMS) },
    WS: { name: '🏦 Wall Street', rules: ALLOW.WS, test: 'live desk code replayed hour by hour · 1H data 2016→Nov 2026 (crypto from 2017) · metals + crypto only (owner order)', section: section([...new Set(Object.values(ALLOW.WS).flat())]) }, LIQ: { name: '💧 Liquidity', plans: ALLOW.LIQ, test: E.LIQ.test, section: section(LIQ_SYMS) }, OF: { section: 'CRYPTO' } };
  return { built: MAP.built, rule: MAP.rule, focus: FOCUS, folders: F, engines: eng, always: ['⚡ Prime signals', '🏆 Super'], liveBench: Object.values(LB), liveRule: 'a rule on an instrument that is NET LOSING live after 3+ closed trades is removed from its folder automatically' };
}
/* v2.0.15 LIVE AUTO-BENCH (owner: "touch and aggressively fix everything losing"): every 10 min the server hands over each desk's closed trades.
   A rule on an instrument that is net losing after 3+ closed trades (stop / target exits) is removed from the folder IN PLACE — the desks read these
   same arrays, so it stops new signals at once. Open trades still finish. The ⚡ Prime board is not touched. */
const LB = {};
function liveBench(src) {
  const grp = (arr, kf) => { const g = {}; for (const x of arr || []) { if (x.r == null || x.st === 'cancelled' || x.st === 'open' || x.st === 'pending' || x.del) continue; const k = kf(x); if (!k) continue; const b = g[k] = g[k] || { n: 0, r: 0 }; b.n++; b.r += +x.r || 0; } return g; };
  const cut = (eng, rule, sym, b, list) => { const i = list.indexOf(sym); if (i < 0 || b.n < 3 || b.r >= 0) return; list.splice(i, 1); LB[eng + '.' + rule + '.' + sym] = { eng, rule, sym, n: b.n, r: +b.r.toFixed(2), at: Date.now() }; };
  for (const [eng, al] of [['WS', ALLOW.WS], ['FVG', ALLOW.FVG]]) for (const [k, b] of Object.entries(grp(src[eng], x => x.rule && x.sym ? x.rule + '|' + x.sym : null))) { const [rule, sym] = k.split('|'); if (al[rule]) cut(eng, rule, sym, b, al[rule]); }
  for (const [k, b] of Object.entries(grp(src.LIQ, x => x.plan && x.sym ? x.plan + '|' + x.sym : null))) { const [rule, sym] = k.split('|'); if (ALLOW.LIQ[rule]) cut('LIQ', rule, sym, b, ALLOW.LIQ[rule]); }
  for (const eng of ['OB', 'SN']) for (const [sym, b] of Object.entries(grp(src[eng], x => x.sym))) cut(eng, 'all', sym, b, ALLOW[eng]);
  return Object.values(LB);
}
module.exports = { liveBench, LB, BUILT0, ALLOW, FVG_SYMS, section, LIQ_SYMS, liqMarkets, view, MAP, APP };
