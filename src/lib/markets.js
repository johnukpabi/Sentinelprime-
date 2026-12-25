// Sentinel FX Prime market list: 26 forex pairs (v1.9.62: 10 wide-spread pairs removed) + gold + silver + WTI/Brent oil (+ BTC/ETH), OANDA feed (see bottom of file).
// src: oanda (gold/silver), okx (crypto/energy perps), yahoo (FX, futures, indices, stocks), deriv (synthetic indices, 24/7)
// pt = one "point"; contract = units per 1.0 lot; usd per point per lot is derived from these.
const M = [];
const add = (o) => M.push(o);
// Gold and silver use OANDA as the sole price source; they intentionally do not fall back to OKX.

// ── Forex (28) ─ Yahoo spot FX, pip = 0.0001 (JPY 0.01), 100,000 units per lot
const FX = ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD',
  'EURGBP', 'EURJPY', 'GBPJPY', 'AUDJPY', 'CADJPY', 'CHFJPY', 'NZDJPY', 'EURAUD', 'EURCAD', 'EURCHF', 'EURNZD',
  'GBPAUD', 'GBPCAD', 'GBPCHF', 'GBPNZD', 'AUDCAD', 'AUDCHF', 'AUDNZD', 'NZDCAD', 'NZDCHF', 'CADCHF',
  'USDZAR', 'USDMXN', 'USDSEK', 'USDNOK', 'EURNOK', 'EURSEK', 'USDSGD', 'USDPLN'];   // v1.8.7: + 8 exotics (owner pick A)
const CROSS21 = new Set(['EURGBP', 'EURJPY', 'GBPJPY', 'AUDJPY', 'CADJPY', 'CHFJPY', 'NZDJPY', 'EURAUD', 'EURCAD', 'EURCHF', 'EURNZD', 'GBPAUD', 'GBPCAD', 'GBPCHF', 'GBPNZD', 'AUDCAD', 'AUDCHF', 'AUDNZD', 'NZDCAD', 'NZDCHF', 'CADCHF']);
const CN = { EUR: 'Euro', GBP: 'Pound', USD: 'US Dollar', JPY: 'Yen', AUD: 'Aussie', CAD: 'Loonie', CHF: 'Franc', NZD: 'Kiwi', ZAR: 'SA Rand', MXN: 'Mexican Peso', SEK: 'Swedish Krona', NOK: 'Norwegian Krone', SGD: 'Singapore Dollar', PLN: 'Polish Zloty' };
const SPREAD_OUT = new Set(['USDZAR', 'USDMXN', 'USDSEK', 'USDNOK', 'EURNOK', 'EURSEK', 'USDPLN', 'GBPNZD', 'EURNZD', 'GBPAUD']);   /* v1.9.62 owner: wide-spread pairs out (spread ate the take-profit) */
for (const s of FX) {
  if (SPREAD_OUT.has(s)) continue;
  const base = s.slice(0, 3), quote = s.slice(3), jpy = quote === 'JPY';
  add({ sym: s, name: `${CN[base]} / ${CN[quote]}`, cls: 'forex', src: 'yahoo', id: s + '=X', dp: jpy ? 3 : 5, pt: jpy ? 0.01 : 0.0001, unit: 'pips', contract: 100000, base, quote, ccy: [base, quote], tv: 'OANDA:' + s, session: 'fx' });
}
// ── Metals (5)
add({ sym: 'XAUUSD', name: 'Gold', cls: 'metals', src: 'oanda', id: 'XAU_USD', dp: 2, pt: 0.01, unit: 'pts', contract: 100, ccy: ['USD'], ent: 'GOLD', tv: 'OANDA:XAUUSD', session: 'fx' });
add({ sym: 'XAGUSD', name: 'Silver', cls: 'metals', src: 'oanda', id: 'XAG_USD', dp: 3, pt: 0.001, unit: 'pts', contract: 5000, ccy: ['USD'], ent: 'SILVER', tv: 'OANDA:XAGUSD', session: 'fx' });
// ── Energy (3)
add({ sym: 'USOIL', name: 'WTI Crude Oil', cls: 'energy', src: 'oanda', id: 'WTICO_USD', dp: 3, pt: 0.01, unit: 'pts', contract: 100, ccy: ['USD'], ent: 'OIL', tv: 'OANDA:WTICOUSD', session: 'fut' });   // v1.8.7 OANDA; 1 lot = 100 barrels (common cTrader size)
add({ sym: 'UKOIL', name: 'Brent Crude Oil', cls: 'energy', src: 'oanda', id: 'BCO_USD', dp: 3, pt: 0.01, unit: 'pts', contract: 100, ccy: ['USD'], ent: 'OIL', tv: 'OANDA:BCOUSD', session: 'fut' });
add({ sym: 'NATGAS', name: 'Natural Gas', cls: 'energy', src: 'yahoo', id: 'NG=F', dp: 3, pt: 0.001, unit: 'pts', contract: 10000, ccy: ['USD'], ent: 'NATGAS', tv: 'CAPITALCOM:NATURALGAS', session: 'fut', delay: 10 });
// ── Indices (7)
add({ sym: 'US500', name: 'S&P 500', cls: 'indices', src: 'yahoo', id: 'ES=F', dp: 2, pt: 0.1, unit: 'pts', contract: 1, ccy: ['USD'], ent: 'STOCKS', tv: 'OANDA:SPX500USD', session: 'fut', delay: 10 });
add({ sym: 'NAS100', name: 'Nasdaq 100', cls: 'indices', src: 'yahoo', id: 'NQ=F', dp: 2, pt: 0.1, unit: 'pts', contract: 1, ccy: ['USD'], ent: 'STOCKS', tv: 'OANDA:NAS100USD', session: 'fut', delay: 10 });
add({ sym: 'US30', name: 'Dow Jones 30', cls: 'indices', src: 'yahoo', id: 'YM=F', dp: 1, pt: 1, unit: 'pts', contract: 1, ccy: ['USD'], ent: 'STOCKS', tv: 'CAPITALCOM:US30', session: 'fut', delay: 10 });
add({ sym: 'GER40', name: 'DAX 40', cls: 'indices', src: 'yahoo', id: '^GDAXI', dp: 1, pt: 1, unit: 'pts', contract: 1, ccy: ['EUR'], ent: 'STOCKS', tv: 'OANDA:DE30EUR', session: 'eu', delay: 15 });
add({ sym: 'UK100', name: 'FTSE 100', cls: 'indices', src: 'yahoo', id: '^FTSE', dp: 1, pt: 1, unit: 'pts', contract: 1, ccy: ['GBP'], ent: 'STOCKS', tv: 'CAPITALCOM:UK100', session: 'eu', delay: 15 });
add({ sym: 'JP225', name: 'Nikkei 225', cls: 'indices', src: 'yahoo', id: 'NIY=F', dp: 0, pt: 5, unit: 'pts', contract: 1, ccy: ['JPY'], ent: 'STOCKS', tv: 'CAPITALCOM:J225', session: 'fut', delay: 10 });
add({ sym: 'HK50', name: 'Hang Seng 50', cls: 'indices', src: 'yahoo', id: '^HSI', dp: 0, pt: 1, unit: 'pts', contract: 1, ccy: ['USD'], ent: 'STOCKS', tv: 'CAPITALCOM:HK50', session: 'asia', delay: 15 });
// ── Stocks (10) ─ 1 share per lot
for (const [s, n] of [['NVDA', 'Nvidia'], ['AAPL', 'Apple'], ['TSLA', 'Tesla'], ['MSFT', 'Microsoft'], ['AMZN', 'Amazon'], ['META', 'Meta'], ['GOOGL', 'Alphabet'], ['AMD', 'AMD'], ['NFLX', 'Netflix'], ['COIN', 'Coinbase']])
  add({ sym: s, name: n, cls: 'stocks', src: 'yahoo', id: s, dp: 2, pt: 0.01, unit: 'pts', contract: 1, ccy: ['USD'], ent: 'STOCKS', tv: 'NASDAQ:' + s, session: 'us' });
// ── Crypto (10) ─ OKX spot, 1 coin per lot
for (const [s, n, dp, pt] of [['BTC', 'Bitcoin', 1, 1], ['ETH', 'Ethereum', 2, 0.1], ['SOL', 'Solana', 3, 0.01], ['XRP', 'XRP', 4, 0.0001], ['BNB', 'BNB', 2, 0.1],
  ['DOGE', 'Dogecoin', 5, 0.00001], ['ADA', 'Cardano', 4, 0.0001], ['AVAX', 'Avalanche', 3, 0.01], ['LINK', 'Chainlink', 3, 0.001], ['LTC', 'Litecoin', 2, 0.01]])
  add({ sym: s + 'USD', name: n, cls: 'crypto', src: 'okx', id: s + '-USDT', dp, pt, unit: 'pts', contract: 1, ccy: ['USD'], ent: s, tv: 'OKX:' + s + 'USDT', session: '24' });
// ── Synthetic (18) ─ Deriv, 24/7, 1 unit per lot
for (const [s, id, n, dp] of [['V10', 'R_10', 'Volatility 10 Index', 3], ['V25', 'R_25', 'Volatility 25 Index', 3], ['V50', 'R_50', 'Volatility 50 Index', 4], ['V75', 'R_75', 'Volatility 75 Index', 4], ['V100', 'R_100', 'Volatility 100 Index', 2],
  ['V10(1s)', '1HZ10V', 'Volatility 10 (1s)', 2], ['V25(1s)', '1HZ25V', 'Volatility 25 (1s)', 2], ['V50(1s)', '1HZ50V', 'Volatility 50 (1s)', 2], ['V75(1s)', '1HZ75V', 'Volatility 75 (1s)', 2], ['V100(1s)', '1HZ100V', 'Volatility 100 (1s)', 2],
  ['BOOM500', 'BOOM500', 'Boom 500 Index', 3], ['BOOM1000', 'BOOM1000', 'Boom 1000 Index', 3], ['CRASH500', 'CRASH500', 'Crash 500 Index', 3], ['CRASH1000', 'CRASH1000', 'Crash 1000 Index', 3],
  ['JUMP25', 'JD25', 'Jump 25 Index', 2], ['JUMP50', 'JD50', 'Jump 50 Index', 2], ['JUMP75', 'JD75', 'Jump 75 Index', 2], ['STEP', 'stpRNG', 'Step Index', 1]])
  add({ sym: s, name: n, cls: 'synthetic', src: 'deriv', id, dp, pt: +(10 ** -dp).toFixed(dp), unit: 'pts', contract: 1, ccy: [], tv: 'DERIV:' + id, session: '24' });

const CLASSES = ['forex', 'metals', 'energy', 'indices', 'stocks', 'crypto', 'synthetic'];
const CLASS_LABEL = { forex: 'Forex', metals: 'Metals', energy: 'Energy', indices: 'Indices', stocks: 'Stocks', crypto: 'Crypto', synthetic: 'Synthetic' };
const BY = Object.fromEntries(M.map(a => [a.sym, a]));

// USD value of a 1-point move on 1.0 lot
function usdPerPtLot(a, price, priceOf) {
  const raw = a.pt * a.contract;                              // in quote currency
  const q = a.quote || (a.ccy && a.ccy[0]) || 'USD';
  if (a.cls !== 'forex' && a.cls !== 'indices') return raw;
  if (q === 'USD') return raw;
  if (a.cls === 'forex' && a.base === 'USD') return raw / price;
  const direct = priceOf(q + 'USD'), inv = priceOf('USD' + q);
  if (direct) return raw * direct;
  if (inv) return raw / inv;
  return raw;
}

// SENTINEL FX PRIME: all 28 forex pairs + gold + silver, OANDA price feed only (no fallback).
const ONLY = new Set([...FX, 'XAUUSD', 'XAGUSD', 'BTCUSD', 'ETHUSD', 'USOIL', 'UKOIL', ...M.filter(a => a.cls === 'synthetic').map(a => a.sym)]);   // v1.9.25: + 18 Deriv synthetics (watch + charts; signals OFF)   // v1.8.7: + WTI & Brent oil (OANDA)   // v1.4: + BTC & ETH (OKX feed), Prime rules
for (let i = M.length - 1; i >= 0; i--) if (!ONLY.has(M[i].sym)) M.splice(i, 1);
for (const k of Object.keys(BY)) if (!ONLY.has(k)) delete BY[k];
// Spread in PRICE units used by the Risk Guardian (spread must be <= 3% of the stop). Conservative, as in the 2-year test.
const SPR = { EURUSD: .00012, GBPUSD: .00016, USDJPY: .014, AUDUSD: .00014, USDCAD: .00018, USDCHF: .00018, NZDUSD: .00018, EURGBP: .00015, EURJPY: .02, GBPJPY: .03, AUDJPY: .02, CADJPY: .025, CHFJPY: .03, NZDJPY: .025,
  EURAUD: .0003, EURCAD: .0003, EURCHF: .0002, EURNZD: .0004, GBPAUD: .0004, GBPCAD: .0004, GBPCHF: .0004, GBPNZD: .0005, AUDCAD: .00025, AUDCHF: .00025, AUDNZD: .0003, NZDCAD: .0003, NZDCHF: .0003, CADCHF: .00025, XAUUSD: .40, XAGUSD: .035, BTCUSD: 50, ETHUSD: 4,
  USDZAR: .0080, USDMXN: .0059, USDSEK: .0035, USDNOK: .0036, EURNOK: .0036, EURSEK: .0035, USDSGD: .00019, USDPLN: .0018, USOIL: .05, UKOIL: .05 };   // v1.8.7: OANDA London-hours 90th pct spread;   // crypto: typical CFD spread (Dukascopy median, as in the BTC/ETH test)
for (const a of M) {
  if (a.cls === 'forex') { a.src = 'oanda'; a.id = a.sym.slice(0, 3) + '_' + a.sym.slice(3); delete a.delay; }
  a.sprPx = SPR[a.sym]; a.cross = CROSS21.has(a.sym);   // REVERSION family runs on the 21 tested cross pairs only (not EURNOK/EURSEK)
}
module.exports = { MARKETS: M, BY, CLASSES, CLASS_LABEL, usdPerPtLot };
