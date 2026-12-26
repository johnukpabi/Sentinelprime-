'use strict';
/* SENTINEL PRIME · EYE OF RA — Stage 1 data arsenal fetcher (research tooling).
 *
 * Downloads long candlestick history for Eye of Ra research runs.
 * Source: Binance public data API (no key needed) — crypto pairs.
 * Forex/metals/energy/indices history comes via OANDA practice candles
 * (tools/eyeofra-fetch-oanda.js, to be added when the owner token is supplied).
 *
 * Usage:
 *   node tools/eyeofra-fetch.js BTCUSDT 4h 2
 *   node tools/eyeofra-fetch.js ETHUSDT 1h 1.5 [--out tools/eyeofra-data/ETHUSDT-1H.json]
 *
 * Output bars match the Eye of Ra bar contract: {t,o,h,l,c,complete}
 * The still-forming last candle is dropped (complete:false bars never enter research).
 */
const fs = require('fs');
const path = require('path');

const TF_MS = { '1m': 60000, '5m': 300000, '15m': 900000, '30m': 1800000, '1h': 3600000, '2h': 7200000, '4h': 14400000, '1d': 86400000, '1w': 604800000 };
const BASE = 'https://data-api.binance.vision/api/v3/klines';

async function fetchPage(symbol, interval, startTime, limit) {
  const url = `${BASE}?symbol=${encodeURIComponent(symbol)}&interval=${encodeURIComponent(interval)}&limit=${limit}` + (startTime ? `&startTime=${startTime}` : '');
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Binance ${res.status} for ${symbol} ${interval}`);
  return res.json();
}

async function main() {
  const [symbolRaw, intervalRaw, yearsRaw] = process.argv.slice(2);
  if (!symbolRaw || !intervalRaw || !yearsRaw) {
    console.log('Usage: node tools/eyeofra-fetch.js SYMBOL INTERVAL YEARS [--out file]');
    process.exit(2);
  }
  const symbol = symbolRaw.toUpperCase();
  const interval = intervalRaw.toLowerCase();
  const years = parseFloat(yearsRaw);
  const tfMs = TF_MS[interval];
  if (!tfMs) throw new Error('Unknown interval: ' + interval);
  if (!(years > 0)) throw new Error('Years must be positive');
  const want = Math.min(120000, Math.round(years * (365.25 * 86400000) / tfMs));
  const outIdx = process.argv.indexOf('--out');
  const OUT = outIdx > 0 ? process.argv[outIdx + 1] : path.join(__dirname, 'eyeofra-data', `${symbol}-${interval.toUpperCase()}.json`);

  const endTarget = Date.now() - tfMs; // only closed candles
  let cursor = endTarget - want * tfMs;
  let bars = [];
  while (bars.length < want) {
    const page = await fetchPage(symbol, interval, cursor, 1500);
    if (!page.length) break;
    for (const k of page) {
      const bar = { t: +k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], complete: +k[6] <= Date.now() };
      if (bar.complete && bar.t >= cursor - tfMs) bars.push(bar);
    }
    const lastT = +page[page.length - 1][0];
    if (lastT >= endTarget || page.length < 1500) break;
    cursor = lastT + tfMs;
    console.log(`  fetched ${bars.length}/${want} ...`);
  }
  bars = bars.filter((b, i, a) => i === 0 || b.t > a[i - 1].t).slice(-want);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ symbol, interval: interval.toUpperCase(), fetchedAt: new Date().toISOString(), bars }, null, 1));
  console.log(`Eye of Ra data: ${symbol} ${interval.toUpperCase()} · ${bars.length} closed bars · ${bars.length ? new Date(bars[0].t).toISOString().slice(0, 10) : '-'} → ${bars.length ? new Date(bars[bars.length - 1].t).toISOString().slice(0, 10) : '-'}`);
  console.log(`written: ${OUT}`);
}

main().catch(e => { console.error('fetch failed:', e.message); process.exit(1); });
