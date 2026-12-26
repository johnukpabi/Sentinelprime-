'use strict';
/* SENTINEL PRIME · EYE OF RA — derive 1D + 1W candles from TRUE OANDA 4H history.
   Daily = 17:00 America/New_York trading day (bars grouped by NY date of t+7h,
   which maps the 17:00/21:00 ET evening bars into the next trading day).
   Weekly = consecutive daily bars split on gaps > 2.5 days (weekend/holiday breaks).
   Output: tools/eyeofra-data-tf/<SYM>-1D.json and <SYM>-1W.json (separate dir so
   the Yahoo -1D arsenal files are never overwritten). Research only. */
const fs = require('fs');
const path = require('path');

const TOOLS = __dirname;
const SRC_DIR = path.join(TOOLS, 'eyeofra-data');
const OUT_DIR = path.join(TOOLS, 'eyeofra-data-tf');
const M = JSON.parse(fs.readFileSync(path.join(TOOLS, 'eyeofra-arsenal-manifest.json'), 'utf8'));
const symFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });
const dayKey = (t) => symFmt.format(new Date(t + 7 * 3600000)); // trading-day key

function aggregate(bars, keyFn) {
  const out = [];
  let cur = null, curKey = null;
  for (const b of bars) {
    const k = keyFn(b);
    if (k !== curKey) {
      if (cur) out.push(cur);
      cur = { t: b.t, o: b.o, h: b.h, l: b.l, c: b.c, complete: true };
      curKey = k;
    } else {
      if (b.h > cur.h) cur.h = b.h;
      if (b.l < cur.l) cur.l = b.l;
      cur.c = b.c;
    }
  }
  if (cur) out.push(cur);
  return out;
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const entries = Object.values(M).filter((e) => e && e.timeframe === '4H' && String(e.source || '').toLowerCase().includes('oanda'));
  let doneD = 0, doneW = 0;
  for (const e of entries) {
    const raw = JSON.parse(fs.readFileSync(path.join(SRC_DIR, e.file), 'utf8'));
    const bars = raw.bars.filter((b) => b.complete !== false);
    const daily = aggregate(bars, (b) => dayKey(b.t));
    // weekly: split daily series on gaps > 2.5 days
    const weekly = [];
    let wk = null, lastT = null;
    for (const d of daily) {
      if (!wk || d.t - lastT > 2.5 * 86400000) { if (wk) weekly.push(wk); wk = { t: d.t, o: d.o, h: d.h, l: d.l, c: d.c, complete: true }; }
      else { if (d.h > wk.h) wk.h = d.h; if (d.l < wk.l) wk.l = d.l; wk.c = d.c; }
      lastT = d.t;
    }
    if (wk) weekly.push(wk);
    const sym = e.appSym;
    fs.writeFileSync(path.join(OUT_DIR, sym + '-1D.json'), JSON.stringify({ symbol: sym, timeframe: '1D', source: 'oanda-agg-1D', fetchedAt: new Date().toISOString(), bars: daily }));
    fs.writeFileSync(path.join(OUT_DIR, sym + '-1W.json'), JSON.stringify({ symbol: sym, timeframe: '1W', source: 'oanda-agg-1W', fetchedAt: new Date().toISOString(), bars: weekly }));
    doneD++; doneW++;
    console.log(`${sym}: 4H=${bars.length} -> 1D=${daily.length} 1W=${weekly.length}`);
  }
  console.log(`aggregated ${doneD} daily + ${doneW} weekly -> ${OUT_DIR}`);
}

main();
