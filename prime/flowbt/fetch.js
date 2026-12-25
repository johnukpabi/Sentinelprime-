// Money Flow back-test data: OANDA M5 candles (mid + spread), OANDA crowd position books every 2 h, CFTC weekly reports.
// Writes compact JSON into prime/flowbt/data/. Safe to re-run: skips files that already exist.
const fs = require('fs'), path = require('path'), https = require('https');
const DIR = path.join(__dirname, 'data'); fs.mkdirSync(DIR, { recursive: true });
const TOK = fs.readFileSync('/home/user/prime/.oanda-token', 'utf8').trim();
const SYMS = 'EURUSD GBPUSD USDJPY AUDUSD USDCAD USDCHF NZDUSD EURGBP EURJPY GBPJPY AUDJPY CADJPY CHFJPY NZDJPY EURAUD EURCAD EURCHF EURNZD GBPAUD GBPCAD GBPCHF GBPNZD AUDCAD AUDCHF AUDNZD NZDCAD NZDCHF CADCHF XAUUSD XAGUSD'.split(' ');
const FROM = Date.parse(process.env.FROM || '2026-08-18T00:00:00Z'), TO = Date.parse(process.env.TO || new Date().toISOString());
const BOOK_FROM = Date.parse(process.env.BOOK_FROM || '2026-09-01T00:00:00Z'), STEP = 2 * 3600e3;
const inst = s => s.slice(0, 3) + '_' + s.slice(3);
function get(url, hdr = {}) {
  return new Promise((res, rej) => { const r = https.get(url, { headers: hdr, timeout: 30000 }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => { if (s.statusCode !== 200) return rej(new Error('HTTP ' + s.statusCode + ' ' + d.slice(0, 120))); try { res(JSON.parse(d)); } catch (e) { rej(e); } }); });
    r.on('timeout', () => r.destroy(new Error('timeout'))); r.on('error', rej); });
}
const O = p => get('https://api-fxpractice.oanda.com/v3' + p, { Authorization: 'Bearer ' + TOK });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function retry(fn, n = 4) { for (let i = 0; ; i++) { try { return await fn(); } catch (e) { if (i >= n) throw e; await sleep(1500 * (i + 1)); } } }

async function candles(sym) {
  const f = path.join(DIR, 'm5_' + sym + '.json'); if (fs.existsSync(f)) return;
  const out = []; let t = FROM;
  while (t < TO) {
    const j = await retry(() => O(`/instruments/${inst(sym)}/candles?granularity=M5&price=MBA&count=5000&from=${new Date(t).toISOString()}`));
    const cs = j.candles || []; if (!cs.length) break;
    for (const c of cs) { if (!c.complete) continue; const tt = Date.parse(c.time); if (tt >= TO) break; out.push([tt, +c.mid.o, +c.mid.h, +c.mid.l, +c.mid.c, c.volume, +(+c.ask.c - +c.bid.c).toPrecision(4)]); }
    const last = Date.parse(cs[cs.length - 1].time); if (last <= t) break; t = last + 1;
    if (cs.length < 5000) break;
  }
  fs.writeFileSync(f, JSON.stringify(out)); console.log('m5', sym, out.length);
}
async function books(sym) {
  const f = path.join(DIR, 'pb_' + sym + '.json'); if (fs.existsSync(f)) return;
  const out = [], times = []; for (let t = BOOK_FROM; t < TO; t += STEP) { const d = new Date(t).getUTCDay(); if (d === 6) continue; times.push(t); }
  let i = 0; const W = 6;
  await Promise.all(Array.from({ length: W }, async () => {
    while (i < times.length) { const t = times[i++];
      try { const j = await retry(() => O(`/instruments/${inst(sym)}/positionBook?time=${new Date(t).toISOString()}`), 2); const pb = j.positionBook; if (!pb) continue;
        const p = +pb.price; let L = 0, S = 0; for (const b of pb.buckets) { L += +b.longCountPercent || 0; S += +b.shortCountPercent || 0; }
        if (L + S > 0) out.push([Date.parse(pb.time), Math.round(L / (L + S) * 1000) / 10]);
      } catch (e) { /* no snapshot at that time (weekend / holiday) */ }
    }
  }));
  out.sort((a, b) => a[0] - b[0]); fs.writeFileSync(f, JSON.stringify(out)); console.log('pb', sym, out.length);
}
async function cot() {
  const f = path.join(DIR, 'cot.json'); if (fs.existsSync(f)) return;
  const codes = ['099741', '096742', '097741', '092741', '090741', '232741', '112741', '088691', '084691', '098662'].map(c => `'${c}'`).join(',');
  const q = { $select: 'cftc_contract_market_code,report_date_as_yyyy_mm_dd,noncomm_positions_long_all,noncomm_positions_short_all', $where: `cftc_contract_market_code in(${codes}) AND report_date_as_yyyy_mm_dd > '2025-06-01T00:00:00'`, $order: 'report_date_as_yyyy_mm_dd DESC', $limit: '5000' };
  const rows = await retry(() => get('https://publicreporting.cftc.gov/resource/6dca-aqww.json?' + Object.entries(q).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&')));
  fs.writeFileSync(f, JSON.stringify(rows)); console.log('cot rows', rows.length);
}
(async () => {
  await cot();
  for (const s of SYMS) await candles(s);
  for (let k = 0; k < SYMS.length; k += 3) await Promise.all(SYMS.slice(k, k + 3).map(books));
  console.log('ALL DONE');
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
