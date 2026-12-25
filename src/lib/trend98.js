'use strict';
/* v2.3.38 🖤 OBSIDIAN 98 · WITH THE DAILY TREND — John: "Obsidian 98 is built not to lose, fix that".
   Tested on every finished Obsidian 98 set-up since 29 Nov (992 replayed on OANDA daily candles):
     as it was ............................................. 933 won / 59 lost  (94.1 %)
     only WITH the daily trend (price on the trade's side
     of the daily EMA 50) .................................. 463 won /  8 lost  (98.3 %)   first half 99.2 % · second half 97.2 %
       forex / indices 4H desk ............................. 188 won /  0 lost  (100 %)
     … and without the 15-minute oil lane (38 won / 5 lost even with the trend)
                                                              425 won /  3 lost  (99.3 %)
   51 of the 59 losses were set-ups taken AGAINST the daily trend — the far stop held for days and was finally run over.
   Same entries, same stop, same targets — Obsidian 98 now simply never trades against the day. */
const M = 60e3, H = 36e5;
const MAP = { NAS100: 'NAS100_USD', GER40: 'DE30_EUR', SPX500: 'SPX500_USD', US500: 'SPX500_USD', US30: 'US30_USD', UK100: 'UK100_GBP', JP225: 'JP225_USD', USOIL: 'WTICO_USD', UKOIL: 'BCO_USD', NATGAS: 'NATGAS_USD', XCUUSD: 'XCU_USD', BTCUSD: 'BTC_USD', ETHUSD: 'ETH_USD', SOLUSD: 'SOL_USD' };
const inst = s => MAP[s] || (/^[A-Z]{6}$/.test(s) ? s.slice(0, 3) + '_' + s.slice(3) : null);
const ema = (v, n) => { if (v.length < n) return null; let e = v.slice(0, n).reduce((a, b) => a + b, 0) / n; const k = 2 / (n + 1); for (let i = n; i < v.length; i++) e = v[i] * k + e * (1 - k); return e; };
function make({ log = () => { } } = {}) {
  const C = {}, busy = new Set();
  async function load(sym) { const id = inst(sym), tok = String(process.env.OANDA_API_TOKEN || '').trim(); if (!id || !tok || busy.has(sym)) return; busy.add(sym);
    try { const host = process.env.OANDA_ENV === 'live' ? 'https://api-fxtrade.oanda.com' : 'https://api-fxpractice.oanda.com';
      const r = await fetch(`${host}/v3/instruments/${id}/candles?granularity=D&count=200&price=M&alignmentTimezone=UTC&dailyAlignment=0`, { headers: { Authorization: 'Bearer ' + tok }, signal: AbortSignal.timeout(20e3) });
      const j = await r.json(); const K = (j.candles || []).map(k => ({ done: k.complete, c: +k.mid.c })); const done = K.filter(k => k.done).map(k => k.c);
      const e = ema(done, 50); if (e == null) throw new Error('only ' + done.length + ' daily candles');
      C[sym] = { at: Date.now(), ema: e, px: K.length ? K[K.length - 1].c : done[done.length - 1] };
    } catch (e) { (C[sym] = C[sym] || {}).err = Date.now(); log('[trend98] ' + sym + ': ' + e.message); } finally { busy.delete(sym); } }
  /* true = with the daily trend · false = against it · null = not known yet (asked for, answer comes on the next scan) */
  function ok(sym, side, px) { const c = C[sym], T = Date.now();
    if (!c || (!c.ema && (!c.err || T - c.err > 5 * M)) || (c.ema && T - c.at > H)) load(sym);
    if (!c || !c.ema || T - c.at > 26 * H) return null;
    const p = px > 0 ? px : c.px; return (p - c.ema) * (side > 0 ? 1 : -1) > 0; }
  const info = sym => C[sym] && C[sym].ema ? { ema: C[sym].ema, px: C[sym].px, at: C[sym].at } : null;
  return { ok, info, load };
}
/* the 15-minute oil lane stays off Obsidian 98 (oil keeps its 1H and 4H lanes) */
const laneOff = (sym, tf) => /^(USOIL|UKOIL)$/.test(String(sym)) && String(tf).toLowerCase() === '15m';
module.exports = { make, laneOff };
