'use strict';
/* SENTINEL PRIME · EYE OF RA — fetch BTCUSDT 1H from Binance public klines
   (no key needed). Saves tools/eyeofra-data/BTCUSDT-1H.json in arsenal format
   {source, bars:[{t,o,h,l,c,complete}]}. Last (forming) bar complete=false. */
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, 'eyeofra-data', 'BTCUSDT-1H.json');
const HOSTS = ['https://data-api.binance.vision', 'https://api.binance.com', 'https://api1.binance.com', 'https://api2.binance.com'];

async function getJson(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'sentinel-eye-fetch' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

async function main() {
  let host = null;
  for (const h of HOSTS) {
    try { await getJson(h + '/api/v3/ping'); host = h; break; } catch (e) { /* next */ }
  }
  if (!host) throw new Error('no Binance host reachable');
  console.log('host:', host);
  let start = 1496275200000; // 2017-06-01, before BTCUSDT listing
  const seen = new Set();
  const rows = [];
  for (;;) {
    const url = host + '/api/v3/klines?symbol=BTCUSDT&interval=1h&startTime=' + start + '&limit=1000';
    const data = await getJson(url);
    if (!data.length) break;
    for (const k of data) {
      const t = +k[0];
      if (!seen.has(t)) { seen.add(t); rows.push({ t, o: +k[1], h: +k[2], l: +k[3], c: +k[4], complete: true }); }
    }
    start = data[data.length - 1][0] + 3600000;
    if (rows.length % 10000 < 1000) console.log('bars', rows.length, new Date(start).toISOString().slice(0, 10));
    if (data.length < 1000) break;
    await new Promise((r) => setTimeout(r, 120));
  }
  rows.sort((a, b) => a.t - b.t);
  if (rows.length) rows[rows.length - 1].complete = false;
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ source: 'Binance BTCUSDT 1H (api/v3 klines)', bars: rows }));
  console.log('wrote', OUT, 'bars=' + rows.length, new Date(rows[0].t).toISOString(), '->', new Date(rows[rows.length - 1].t).toISOString());
}
main().catch((e) => { console.error('ERR', e.message); process.exit(1); });
