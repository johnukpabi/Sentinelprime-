'use strict';
/* SENTINEL PRIME · EYE OF RA — refetch BTCUSDT 1H + 4H from Binance public
   klines WITH volume (fields v = base volume, tb = taker-buy base volume),
   same arsenal format plus v/tb per bar. Last (forming) bar complete=false. */
const fs = require('fs');
const path = require('path');
const HOSTS = ['https://data-api.binance.vision', 'https://api.binance.com', 'https://api1.binance.com', 'https://api2.binance.com'];
const JOBS = [
  { interval: '1h', step: 3600000, file: 'BTCUSDT-1H.json' },
  { interval: '4h', step: 14400000, file: 'BTCUSDT-4H.json' },
];

async function getJson(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'sentinel-eye-fetch' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

async function fetchInterval(host, job) {
  let start = 1496275200000;
  const seen = new Set();
  const rows = [];
  for (;;) {
    const url = host + '/api/v3/klines?symbol=BTCUSDT&interval=' + job.interval + '&startTime=' + start + '&limit=1000';
    const data = await getJson(url);
    if (!data.length) break;
    for (const k of data) {
      const t = +k[0];
      if (!seen.has(t)) {
        seen.add(t);
        rows.push({ t, o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5], tb: +k[9], complete: true });
      }
    }
    start = data[data.length - 1][0] + job.step;
    if (data.length < 1000) break;
    await new Promise((r) => setTimeout(r, 120));
  }
  rows.sort((a, b) => a.t - b.t);
  if (rows.length) rows[rows.length - 1].complete = false;
  const out = path.join(__dirname, 'eyeofra-data', job.file);
  fs.writeFileSync(out, JSON.stringify({ source: 'Binance BTCUSDT ' + job.interval + ' (api/v3 klines, with volume)', bars: rows }));
  console.log(job.interval, 'bars=' + rows.length, new Date(rows[0].t).toISOString().slice(0, 10), '->', new Date(rows[rows.length - 1].t).toISOString().slice(0, 10));
}

async function main() {
  let host = null;
  for (const h of HOSTS) {
    try { await getJson(h + '/api/v3/ping'); host = h; break; } catch (e) { /* next */ }
  }
  if (!host) throw new Error('no Binance host reachable');
  console.log('host:', host);
  for (const job of JOBS) await fetchInterval(host, job);
}
main().catch((e) => { console.error('ERR', e.message); process.exit(1); });
