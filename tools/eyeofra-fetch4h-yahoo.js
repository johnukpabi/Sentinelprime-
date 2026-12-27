'use strict';
/* SENTINEL PRIME · EYE OF RA — Yahoo 1h -> true 4H fetcher for non-crypto lanes.
 * Owner order 2026-12-27: extend the champion audit beyond crypto.
 * The crypto 4H arsenal came from Binance. Non-crypto arsenal files were
 * daily-only (Yahoo 1D), so the gate audit could not cover forex / metals /
 * energy / indices on 4H. This fetcher pulls Yahoo 1h bars (max ~730 days
 * back, chunked at 90 days) for every non-crypto symbol in
 * eyeofra-hunt100-report.json and aggregates them into 4H bars aligned to
 * UTC 00/04/08/12/16/20. Buckets with <2 hourly bars are dropped (session
 * stubs), the final possibly-forming bucket is dropped, and h/l are
 * envelope-clamped to contain o/c. Output shape matches the crypto files:
 *   { symbol, timeframe:'4H', source, fetchedAt, bars:[{t,o,h,l,c,complete}] }
 * Files land in tools/eyeofra-data-4h/ (local research data, like
 * eyeofra-data/). Resumable: existing files with >500 bars are skipped
 * unless --force. Research only. */
const fs = require('fs');
const path = require('path');

const TOOLS = __dirname;
const OUT_DIR = path.join(TOOLS, 'eyeofra-data-4h');
const MANIFEST = path.join(TOOLS, 'eyeofra-data-4h-manifest.json');
const H1MS = 3600e3, H4MS = 4 * H1MS, DAYMS = 86400e3;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const YAHOO_SPECIAL = {
  XAUUSD: 'GC=F', XAGUSD: 'SI=F', XPTUSD: 'PL=F', XPDUSD: 'PA=F', XCUUSD: 'HG=F',
  USOIL: 'CL=F', UKOIL: 'BZ=F', NATGAS: 'NG=F',
  US30: '^DJI', NAS100: '^NDX', SPX500: '^GSPC', GER40: '^GDAXI', UK100: '^FTSE',
  JP225: '^N225', HANGSENG: '^HSI', RUSSELL2000: '^RUT', ASX200: '^AXJO',
};
const yahooTicker = (sym) => YAHOO_SPECIAL[sym] || (sym + '=X');

async function getJson(url) {
  let last = '';
  for (let k = 0; k < 4; k++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 SentinelPrimeEyeOfRa/1.0' }, signal: AbortSignal.timeout(30000) });
      if (r.ok) return await r.json();
      last = 'HTTP ' + r.status;
      if (r.status === 422) break; /* range rejected — retrying identically will not help */
    } catch (e) { last = e.message; }
    await sleep(700 * (k + 1));
  }
  throw new Error(last);
}

async function fetchHourly(yh) {
  const nowS = Math.floor(Date.now() / 1000);
  const startS = nowS - 729 * 86400;
  const byT = new Map();
  for (let end = nowS; end > startS; end -= 90 * 86400) {
    const p1 = Math.max(startS, end - 90 * 86400), p2 = end;
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yh)}?period1=${p1}&period2=${p2}&interval=1h`;
    const j = await getJson(url);
    const res = j && j.chart && j.chart.result && j.chart.result[0];
    if (!res) throw new Error('yahoo: no result');
    const ts = res.timestamp || [], q = (res.indicators.quote[0] || {});
    for (let i = 0; i < ts.length; i++) {
      const o = q.open[i], h = q.high[i], l = q.low[i], c = q.close[i];
      if (![o, h, l, c].every(Number.isFinite)) continue;
      const t = ts[i] * 1000;
      byT.set(t, { t, o, h: Math.max(h, o, c), l: Math.min(l, o, c), c, complete: true });
    }
    await sleep(180);
  }
  return [...byT.values()].sort((a, b) => a.t - b.t);
}

function to4H(hourly) {
  const buckets = new Map();
  for (const b of hourly) {
    const bt = Math.floor(b.t / H4MS) * H4MS;
    let g = buckets.get(bt);
    if (!g) { g = { t: bt, n: 0, o: b.o, h: b.h, l: b.l, c: b.c }; buckets.set(bt, g); }
    g.n++; g.h = Math.max(g.h, b.h); g.l = Math.min(g.l, b.l); g.c = b.c;
  }
  let bars = [...buckets.values()].filter((g) => g.n >= 2)
    .map((g) => ({ t: g.t, o: g.o, h: g.h, l: g.l, c: g.c, complete: true }))
    .sort((a, b) => a.t - b.t);
  if (bars.length) bars = bars.slice(0, -1); /* last bucket may still be forming */
  const seen = new Set();
  return bars.filter((b) => !seen.has(b.t) && seen.add(b.t));
}

async function main() {
  const force = process.argv.includes('--force');
  const only = process.argv.find((a) => a.startsWith('--only='));
  const onlySet = only ? new Set(only.slice('--only='.length).split(',').map((s) => s.trim().toUpperCase()).filter(Boolean)) : null;
  const report = JSON.parse(fs.readFileSync(path.join(TOOLS, 'eyeofra-hunt100-report.json'), 'utf8'));
  const syms = report.datasets.filter((d) => d.tf === '1D').map((d) => d.symbol).filter((s) => !onlySet || onlySet.has(s));
  fs.mkdirSync(OUT_DIR, { recursive: true });
  let manifest = {};
  try { manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8')); } catch (e) { /* fresh */ }
  console.log(`[fetch4h] non-crypto symbols=${syms.length} force=${force}`);
  for (const sym of syms) {
    const yh = yahooTicker(sym);
    const file = path.join(OUT_DIR, `${sym}-4H.json`);
    if (!force && fs.existsSync(file)) {
      try {
        const cur = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (cur.bars && cur.bars.length > 500) { console.log(`${sym} skip (exists ${cur.bars.length} bars)`); continue; }
      } catch (e) { /* refetch */ }
    }
    try {
      const hourly = await fetchHourly(yh);
      const bars = to4H(hourly);
      const yrs = bars.length > 1 ? +(((bars[bars.length - 1].t - bars[0].t) / (365.25 * DAYMS)).toFixed(2)) : 0;
      const rec = { symbol: sym, timeframe: '4H', source: `yahoo-${yh}-1h-agg4h`, fetchedAt: new Date().toISOString(), bars };
      fs.writeFileSync(file, JSON.stringify(rec));
      manifest[sym] = { file: `${sym}-4H.json`, yahoo: yh, hourlyBars: hourly.length, bars: bars.length, years: yrs,
        from: bars.length ? new Date(bars[0].t).toISOString().slice(0, 10) : null,
        to: bars.length ? new Date(bars[bars.length - 1].t).toISOString().slice(0, 10) : null };
      console.log(`${sym} [${yh}] 1h=${hourly.length} 4H=${bars.length} yrs=${yrs} ${manifest[sym].from} -> ${manifest[sym].to}`);
    } catch (e) {
      manifest[sym] = { file: `${sym}-4H.json`, yahoo: yh, error: String(e.message).slice(0, 160) };
      console.log(`${sym} [${yh}] FAILED: ${e.message}`);
    }
    fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1));
    await sleep(150);
  }
  const ok = Object.values(manifest).filter((v) => v.bars).length;
  console.log(`[fetch4h] done: ${ok}/${Object.keys(manifest).length} symbols with 4H data -> ${OUT_DIR}`);
}
main();
