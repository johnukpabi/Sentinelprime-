/* App-market candles for the 🏦 Wall Street desk (own copy, shares nothing): OANDA (forex, metals, oil) + OKX (BTC, ETH).
   UTC-aligned 1H / 4H / 1D, closed candles only, the OANDA Sunday stub day removed. Cached so each candle is downloaded once. */
'use strict';
const H = 3600e3, DAY = 864e5;
module.exports = function (markets) {
  const cache = {}, SWATCH = {}, YSRC = (() => { try { return require('../lib/yahoo-src'); } catch (e) { console.error('[YSRC] off: ' + e.message); return { YMAP: {}, pull: async () => null, liveQuote: async () => null }; } })(), UA = { 'User-Agent': 'Mozilla/5.0 SentinelPrimeDesk/1.0' }, sleep = ms => new Promise(r => setTimeout(r, ms));
  const base = () => process.env.OANDA_ENV === 'practice' ? 'https://api-fxpractice.oanda.com' : 'https://api-fxtrade.oanda.com';
  const tok = () => String(process.env.OANDA_API_TOKEN || '').trim();
  async function getJ(u, h) { let last = ''; for (let k = 0; k < 3; k++) { try { const r = await fetch(u, { headers: h, signal: AbortSignal.timeout(15000) }); if (r.ok) return await r.json(); last = 'HTTP ' + r.status; } catch (e) { last = e.message; } await sleep(1500 * (k + 1)); } throw new Error(last); }
  async function livePx(m) {   /* v2.1.80 the market now, not the last closed bar */
    if (m.src !== 'oanda') return null;
    try {
      const j = await getJ(`${base()}/v3/instruments/${m.id}/pricing?pretty=false`, { Authorization: 'Bearer ' + tok() });
      const p = j && (j.prices || [])[0]; if (!p) return null;
      const bid = (+p.closeoutBid) || (p.bids && +p.bids[0].price) || 0;
      const ask = (+p.closeoutAsk) || (p.asks && +p.asks[0].price) || 0;
      const mid = (bid && ask) ? (bid + ask) / 2 : (bid || ask);
      if (!mid) return null;
      return { px: +mid, t: Date.parse(p.time), bid: +bid, ask: +ask, src: 'oanda-pricing' };
    } catch (e) { return null; }
  }
  async function pull(m, tf, n) {
    if (YSRC.YMAP[m.sym]) { const yb = await YSRC.pull(m, tf, n); if (yb && yb.length) return yb; }   /* v2.1.81 exchange contract */
    if (m.src === 'oanda') { const g = { h1: 'H1', h4: 'H4', d1: 'D' }[tf];
      const j = await getJ(`${base()}/v3/instruments/${m.id}/candles?granularity=${g}&price=M&count=${tf === 'd1' ? Math.ceil(n * 1.25) + 5 : n + 3}&alignmentTimezone=UTC&dailyAlignment=0`, { Authorization: 'Bearer ' + tok() });
      let c = (j.candles || []).filter(x => x.complete).map(x => ({ t: Date.parse(x.time), o: +x.mid.o, h: +x.mid.h, l: +x.mid.l, c: +x.mid.c, v: +x.volume || 0 }));
      if (tf === 'd1') c = c.filter(b => new Date(b.t).getUTCDay() !== 0); const LG = await livePx(m);
      let YQ = null; try { if (YSRC.YMAP[m.sym]) YQ = await YSRC.liveQuote(m); } catch (e) {}
      const T = YQ || LG;
      if (T && T.px && c.length) {
        const ms = { h1: 36e5, h4: 144e5, d1: 864e5 }[tf] || 36e5;
        const lastT = c[c.length - 1].t;
        if (T.t - lastT > ms * 0.9) { c.push({ t: T.t, o: T.px, h: T.px, l: T.px, c: T.px, v: 0, live: true }); }
        if (m.sym) SWATCH[m.sym] = { px: T.px, t: T.t, src: (YQ ? YQ.src : 'oanda-pricing'), stale: (T.t - lastT > ms * 0.9), barT: lastT };
      }
      return c.slice(-n); }
    const bar = { h1: '1H', h4: '4H', d1: '1Dutc' }[tf], s = m.sym.replace('USD', ''); let out = [], after = '';
    while (out.length < n) { const j = await getJ(`https://www.okx.com/api/v5/market/${after ? 'history-' : ''}candles?instId=${s}-USDT-SWAP&bar=${bar}&limit=${after ? 100 : 300}${after ? '&after=' + after : ''}`, UA);
      const d = (j.data || []).filter(x => x[8] === '1'); if (!d.length) break; out = out.concat(d.map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[7] || 0 }))); after = d[d.length - 1][0]; await sleep(150); }
    return out.sort((a, b) => a.t - b.t).filter((b, i, A) => !i || b.t !== A[i - 1].t).slice(-n); }
  const dur = { h1: H, h4: 4 * H, d1: DAY };
  /** candles(sym, tf, n): cached; refreshed only when a newer candle should have closed */
  async function candles(sym, tf, n) { const m = markets.find(x => x.sym === sym); if (!m) throw new Error('unknown ' + sym);
    const k = sym + '|' + tf, c = cache[k], now = Date.now(), lastClose = Math.floor(now / dur[tf]) * dur[tf];
    if (c && c.n >= n && c.bars.length && (c.bars[c.bars.length - 1].t + dur[tf] >= lastClose || now - c.at < 10 * 60e3)) return c.bars.slice(-n);
    /* v2.1.37 JOHN — MEMORY FIX. The old line kept the FULL pulled array in the cache AND handed every caller
       its own slice() copy. With five separate stores of this module (one per desk) x 50 markets x 3 timeframes,
       that was the largest thing in the heap. Now the cache keeps at most the largest count any caller asked for
       (cap 320) and a smaller request re-slices the same array instead of triggering another pull. */
    const CAP = 320, nn = Math.min(CAP, Math.max(n, (c && c.bars.length) || 0));
    const bars = await pull(m, tf, nn); cache[k] = { bars, n: bars.length, at: now }; return bars.slice(-n); }
  async function price(sym) { const m = markets.find(x => x.sym === sym); if (!m) return null;
    if (m.src === 'oanda') { const j = await getJ(`${base()}/v3/instruments/${m.id}/candles?granularity=M1&price=M&count=1`, { Authorization: 'Bearer ' + tok() }); const c = (j.candles || [])[0]; return c ? +c.mid.c : null; }
    const j = await getJ(`https://www.okx.com/api/v5/market/ticker?instId=${m.sym.replace('USD', '')}-USDT-SWAP`, UA); return j.data && j.data[0] ? +j.data[0].last : null; }
  const costOf = (sym, px) => { const m = markets.find(x => x.sym === sym); return m && m.src === 'oanda' ? (m.sprPx || px * 0.0002) + px * 0.0001 : px * 0.0014; };
  return { candles, price, costOf, H, DAY };
};
