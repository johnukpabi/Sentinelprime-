/* SENTINEL PRIVATE — live exchange connectivity (public data, no keys). Binance USDT-M -> Bybit linear -> OKX swap.
   Own module: shares nothing with Prime. Symbols are written like SOLUSDT. Closed candles only. */
const UA = { 'User-Agent': 'Mozilla/5.0 SentinelPrivate/1.0' };
const TF = { '5m': 300e3, '15m': 900e3, '1h': 3600e3, '4h': 14400e3, '1d': 86400e3 };
const NONCRYPTO = /^(XAU|XAG|XPT|XPD|WTI|BRENT|NATGAS|COPPER|SPX|NDX|US30|TSLA|NVDA|AAPL|MSTR|COIN|HOOD|AMZN|GOOGL|META|MSFT|SNDK|SOXL|TQQQ|QQQ|SPY|CL|BZ|NG|XCU|H100)USDT$/;
let calls = 0;
async function get(url, q) {
  const u = q ? url + '?' + new URLSearchParams(q) : url; let last = '';
  for (let k = 0; k < 3; k++) {
    try { calls++; const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(12000) }); if (r.ok) return await r.json(); last = 'HTTP ' + r.status; if (r.status === 403 || r.status === 451) break; }
    catch (e) { last = e.message; }
    await new Promise(r => setTimeout(r, 700 * (k + 1)));
  }
  throw new Error(url.split('?')[0].replace(/^https:\/\//, '') + ' -> ' + last);
}
const binance = { name: 'binance', B: 'https://fapi.binance.com', ok: null,
  async coins() { if (!this.ok) { this.ok = new Set(); for (const x of (await get(this.B + '/fapi/v1/exchangeInfo')).symbols) if (x.contractType === 'PERPETUAL' && x.quoteAsset === 'USDT' && (!x.underlyingType || x.underlyingType === 'COIN') && x.status === 'TRADING') this.ok.add(x.symbol); } return this.ok; },
  ping() { return get(this.B + '/fapi/v1/ping'); },
  async universe(top) { const ok = await this.coins(); const t = (await get(this.B + '/fapi/v1/ticker/24hr')).filter(x => ok.has(x.symbol) && !NONCRYPTO.test(x.symbol)).sort((a, b) => b.quoteVolume - a.quoteVolume);
    return t.slice(0, top).map(x => ({ sym: x.symbol, last: +x.lastPrice, qvol: +x.quoteVolume, chg: +x.priceChangePercent })); },
  async candles(sym, tf, n) { const now = Date.now(); return (await get(this.B + '/fapi/v1/klines', { symbol: sym, interval: tf, limit: Math.min(n + 1, 1500) })).filter(x => x[6] < now).map(x => [x[0], +x[1], +x[2], +x[3], +x[4], +x[7]]).slice(-n); },
  async fundingAll() { const o = {}; for (const x of await get(this.B + '/fapi/v1/premiumIndex')) o[x.symbol] = { rate: +x.lastFundingRate, next: +x.nextFundingTime, mark: +x.markPrice }; return o; },
  async books() { const o = {}; for (const x of await get(this.B + '/fapi/v1/ticker/bookTicker')) o[x.symbol] = { bid: +x.bidPrice, ask: +x.askPrice }; return o; },
  async book(sym, d = 20) { const j = await get(this.B + '/fapi/v1/depth', { symbol: sym, limit: d }); return { bids: j.bids.map(x => [+x[0], +x[1]]), asks: j.asks.map(x => [+x[0], +x[1]]) }; } };
const bybit = { name: 'bybit', B: 'https://api.bybit.com', IV: { '5m': '5', '15m': '15', '1h': '60', '4h': '240', '1d': 'D' },
  ping() { return get(this.B + '/v5/market/time'); },
  async _t() { return (await get(this.B + '/v5/market/tickers', { category: 'linear' })).result.list.filter(x => x.symbol.endsWith('USDT')); },
  async universe(top) { return (await this._t()).filter(x => !NONCRYPTO.test(x.symbol)).sort((a, b) => b.turnover24h - a.turnover24h).slice(0, top).map(x => ({ sym: x.symbol, last: +x.lastPrice, qvol: +x.turnover24h, chg: 100 * x.price24hPcnt })); },
  async candles(sym, tf, n) { const now = Date.now(); return (await get(this.B + '/v5/market/kline', { category: 'linear', symbol: sym, interval: this.IV[tf], limit: Math.min(n + 1, 1000) })).result.list.map(x => [+x[0], +x[1], +x[2], +x[3], +x[4], +x[6]]).sort((a, b) => a[0] - b[0]).filter(x => x[0] + TF[tf] <= now).slice(-n); },
  async fundingAll() { const o = {}; for (const x of await this._t()) o[x.symbol] = { rate: +x.fundingRate, next: +x.nextFundingTime, mark: +x.markPrice }; return o; },
  async books() { const o = {}; for (const x of await this._t()) o[x.symbol] = { bid: +x.bid1Price, ask: +x.ask1Price }; return o; },
  async book(sym, d = 20) { const j = (await get(this.B + '/v5/market/orderbook', { category: 'linear', symbol: sym, limit: d })).result; return { bids: j.b.map(x => [+x[0], +x[1]]), asks: j.a.map(x => [+x[0], +x[1]]) }; } };
const okx = { name: 'okx', B: 'https://www.okx.com', IV: { '5m': '5m', '15m': '15m', '1h': '1H', '4h': '4H', '1d': '1Dutc' }, ct: null,
  inst: s => s.slice(0, -4) + '-USDT-SWAP',
  ping() { return get(this.B + '/api/v5/public/time'); },
  async ctv(sym) { if (!this.ct) { this.ct = {}; for (const x of (await get(this.B + '/api/v5/public/instruments', { instType: 'SWAP' })).data) if (x.instId.endsWith('-USDT-SWAP')) this.ct[x.instId] = { v: +x.ctVal || 1, crypto: x.instCategory == null || x.instCategory === '1' }; } const c = this.ct[this.inst(sym)]; return c ? c.v : 1; },
  async _t() { return (await get(this.B + '/api/v5/market/tickers', { instType: 'SWAP' })).data.filter(x => x.instId.endsWith('-USDT-SWAP')); },
  async universe(top) { await this.ctv('BTCUSDT'); return (await this._t()).filter(x => { const c = this.ct[x.instId]; return c && c.crypto && !NONCRYPTO.test(x.instId.replace('-USDT-SWAP', 'USDT')); }).map(x => ({ x, qv: x.volCcy24h * x.last })).sort((a, b) => b.qv - a.qv).slice(0, top).map(({ x, qv }) => ({ sym: x.instId.replace('-USDT-SWAP', '') + 'USDT', last: +x.last, qvol: qv, chg: +x.open24h ? 100 * (x.last / x.open24h - 1) : 0 })); },
  async candles(sym, tf, n) { let out = [], after = null;
    while (out.length < n + 1) { const q = { instId: this.inst(sym), bar: this.IV[tf], limit: 300 }; if (after) q.after = after; const d = (await get(this.B + (after ? '/api/v5/market/history-candles' : '/api/v5/market/candles'), q)).data; if (!d.length) break; out = out.concat(d); after = d[d.length - 1][0]; if (d.length < 100) break; }
    const m = new Map(out.map(x => [+x[0], x])); return [...m.values()].sort((a, b) => a[0] - b[0]).filter(x => x[8] === '1').map(x => [+x[0], +x[1], +x[2], +x[3], +x[4], +x[7]]).slice(-n); },
  async fundingAll(syms) { const o = {}; for (const s of syms || []) { try { const x = (await get(this.B + '/api/v5/public/funding-rate', { instId: this.inst(s) })).data[0]; o[s] = { rate: +x.fundingRate, next: +x.nextFundingTime, mark: null }; } catch (e) { } } return o; },
  async books() { const o = {}; for (const x of await this._t()) o[x.instId.replace('-USDT-SWAP', '') + 'USDT'] = { bid: +x.bidPx, ask: +x.askPx }; return o; },
  async book(sym, d = 20) { const j = (await get(this.B + '/api/v5/market/books', { instId: this.inst(sym), sz: d })).data[0], cv = await this.ctv(sym); return { bids: j.bids.map(x => [+x[0], x[1] * cv]), asks: j.asks.map(x => [+x[0], x[1] * cv]) }; },
  /* liquidations in the last `min` minutes (USD). side sell = a LONG was liquidated, buy = a SHORT was liquidated */
  async liquidations(sym, min = 15) { const cv = await this.ctv(sym), cut = Date.now() - min * 60e3; let lu = 0, su = 0, n = 0;
    for (const row of (await get(this.B + '/api/v5/public/liquidation-orders', { instType: 'SWAP', uly: sym.slice(0, -4) + '-USDT', state: 'filled', limit: 100 })).data) for (const d of row.details || []) { if (+d.ts < cut) continue; const usd = d.sz * cv * d.bkPx; n++; if (d.side === 'sell') lu += usd; else su += usd; }
    return { longLiq: lu, shortLiq: su, n }; } };
const ALL = { binance, bybit, okx };
async function pick(order = ['binance', 'bybit', 'okx']) { const tried = {}; for (const k of order) { try { await ALL[k].ping(); return { ex: ALL[k], tried }; } catch (e) { tried[k] = e.message.slice(0, 80); } } throw new Error('no exchange reachable ' + JSON.stringify(tried)); }
module.exports = { pick, okx, TF, calls: () => calls };
