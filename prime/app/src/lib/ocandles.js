'use strict';
/* v2.3.38 ⚖️ ANUBIS SEES EVERY MARKET — John uploaded UK100 and Anubis answered "not one of the app's markets":
   he only knew the live candles of the app's own desk (forex + gold + silver). Any market OANDA carries —
   indices, oil, gas, copper, platinum, palladium, crypto, every forex pair — now gets its own live candles here,
   kept fresh at each candle close of every timeframe Anubis reads. */
const M = 60e3, H = 36e5, D = 864e5;
const MAP = { UK100: 'UK100_GBP', FTSE100: 'UK100_GBP', NAS100: 'NAS100_USD', US100: 'NAS100_USD', USTEC: 'NAS100_USD', NDX: 'NAS100_USD', SPX500: 'SPX500_USD', US500: 'SPX500_USD', SPX: 'SPX500_USD', US30: 'US30_USD', DJ30: 'US30_USD', DJI: 'US30_USD', WALLSTREET30: 'US30_USD',
  GER40: 'DE30_EUR', DE40: 'DE30_EUR', DAX: 'DE30_EUR', GER30: 'DE30_EUR', DE30: 'DE30_EUR', JP225: 'JP225_USD', JPN225: 'JP225_USD', NIKKEI: 'JP225_USD', FRA40: 'FR40_EUR', FR40: 'FR40_EUR', CAC40: 'FR40_EUR', AUS200: 'AU200_AUD', AU200: 'AU200_AUD', HK50: 'HK33_HKD', HK33: 'HK33_HKD', EU50: 'EU50_EUR', STOXX50: 'EU50_EUR', ESP35: 'ESPIX_EUR', NL25: 'NL25_EUR', CHINA50: 'CN50_USD', CN50: 'CN50_USD', US2000: 'US2000_USD', RUSSELL: 'US2000_USD',
  USOIL: 'WTICO_USD', WTI: 'WTICO_USD', XTIUSD: 'WTICO_USD', UKOIL: 'BCO_USD', BRENT: 'BCO_USD', XBRUSD: 'BCO_USD', NATGAS: 'NATGAS_USD', XNGUSD: 'NATGAS_USD', XCUUSD: 'XCU_USD', COPPER: 'XCU_USD',
  XAUUSD: 'XAU_USD', XAGUSD: 'XAG_USD', XPTUSD: 'XPT_USD', XPDUSD: 'XPD_USD', BTCUSD: 'BTC_USD', ETHUSD: 'ETH_USD', SOLUSD: 'SOL_USD', LTCUSD: 'LTC_USD', BCHUSD: 'BCH_USD' };
const inst = s => { s = String(s || '').toUpperCase(); return MAP[s] || (/^[A-Z]{6}$/.test(s) ? s.slice(0, 3) + '_' + s.slice(3) : null); };
const G = { '5m': ['M5', 5 * M], '15m': ['M15', 15 * M], '30m': ['M30', 30 * M], '1H': ['H1', H], '4H': ['H4', 4 * H], 'D1': ['D', D], 'W1': ['W', 7 * D], 'MN': ['M', 31 * D] };
function make({ log = () => { } } = {}) {
  const C = {}, busy = new Set(), bad = {};
  const host = () => process.env.OANDA_ENV === 'live' ? 'https://api-fxtrade.oanda.com' : 'https://api-fxpractice.oanda.com';
  async function pull(sym, slot) { const id = inst(sym), g = G[slot], tok = String(process.env.OANDA_API_TOKEN || '').trim(), k = sym + '|' + slot; if (!id || !g || !tok || busy.has(k)) return; busy.add(k);
    try { const r = await fetch(`${host()}/v3/instruments/${id}/candles?granularity=${g[0]}&count=${g[0] === 'M' ? 160 : 400}&price=M&alignmentTimezone=UTC&dailyAlignment=0&weeklyAlignment=Monday`, { headers: { Authorization: 'Bearer ' + tok }, signal: AbortSignal.timeout(20e3) });
      const j = await r.json(); if (!j.candles) { bad[sym] = Date.now(); throw new Error(String(j.errorMessage || r.status)); }
      const K = j.candles.map(c => ({ t: Date.parse(c.time), o: +c.mid.o, h: +c.mid.h, l: +c.mid.l, c: +c.mid.c, done: !!c.complete }));
      C[k] = { at: Date.now(), bars: K.filter(b => b.done).map(({ t, o, h, l, c }) => ({ t, o, h, l, c })), px: K.length ? K[K.length - 1].c : null };
    } catch (e) { log('[ocandles] ' + sym + ' ' + slot + ': ' + e.message); } finally { busy.delete(k); } }
  const stale = (sym, slot) => { const c = C[sym + '|' + slot], ms = G[slot] ? G[slot][1] : H; if (!c) return true; const last = c.bars.length ? c.bars[c.bars.length - 1].t : 0; return Date.now() - c.at > Math.min(ms, 15 * M) && Date.now() >= last + 2 * ms; };
  /* sync for the eye's 20-second sweep: answers from the cache, refreshes in the background after each close */
  function get(sym, slot) { if (!supports(sym)) return null; if (stale(sym, slot)) pull(sym, slot); const c = C[sym + '|' + slot]; return c ? c.bars : null; }
  function px(sym) { if (!supports(sym)) return null; const c = C[sym + '|5m'] || C[sym + '|15m'] || C[sym + '|1H']; if (!c || Date.now() - c.at > 2 * M) pull(sym, '5m'); return c ? c.px : null; }
  async function prefetch(sym, slots) { await Promise.all([...new Set(slots.concat(['5m']))].map(s => stale(sym, s) ? pull(sym, s) : null)); }
  const supports = sym => !!inst(sym) && !(bad[sym] && Date.now() - bad[sym] < 30 * M);
  const dpOf = sym => { const c = C[sym + '|5m'] || C[sym + '|1H'] || Object.entries(C).find(([k]) => k.startsWith(sym + '|'))?.[1]; const p = c && c.px; const id = inst(sym) || ''; if (/^[A-Z]{3}_[A-Z]{3}$/.test(id) && !/^X(AU|AG|PT|PD|CU)_/.test(id) && !/^(BTC|ETH|SOL|LTC|BCH)_/.test(id)) return /JPY/.test(id) ? 3 : 5; if (!p) return 2; return p >= 1000 ? 1 : p >= 50 ? 2 : p >= 5 ? 3 : 5; };
  return { get, px, prefetch, supports, dpOf, inst };
}
module.exports = { make, inst };
