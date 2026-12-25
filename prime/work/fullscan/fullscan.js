// FULL-SCALE SCAN — every hunt market × every style through the real Anubis weigh() on fresh OANDA candles (live engines, guards on).
const fs = require('fs'), https = require('https'), ANB = require('/home/user/prime/app/src/lib/anubis');
const TOK = fs.readFileSync('/home/user/.deploy/oanda-token', 'utf8').trim();
const HUNT = ['EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD','EURGBP','EURJPY','GBPJPY','AUDJPY','EURAUD','EURCAD','EURCHF','GBPCAD','GBPCHF','CADJPY','CHFJPY','NZDJPY','AUDCAD','GBPAUD','GBPNZD','EURNZD','AUDNZD','AUDCHF','NZDCAD','NZDCHF','CADCHF','USDNOK','EURNOK','USDSEK','USDZAR','USDMXN','XAUUSD','XAGUSD','XPTUSD','XPDUSD','USOIL','UKOIL','NATGAS','US500','NAS100','US30','UK100','GER40','JP225','BTCUSD','ETHUSD'];
const MAP = { USOIL: 'WTICO_USD', UKOIL: 'BCO_USD', NATGAS: 'NATGAS_USD', US500: 'SPX500_USD', NAS100: 'NAS100_USD', US30: 'US30_USD', UK100: 'UK100_GBP', GER40: 'DE30_EUR', JP225: 'JP225_USD' };
const ins = s => MAP[s] || s.slice(0, 3) + '_' + s.slice(3);
const GR = { '5m': 'M5', '15m': 'M15', '30m': 'M30', '1H': 'H1', '4H': 'H4', 'D1': 'D', 'W1': 'W', 'MN': 'M' };
const SL = { scalp: ['1H', '30m', '15m', '5m'], day: ['4H', '1H', '30m', '15m'], swing: ['W1', 'D1', '4H', '1H'] };
const get = (i, g) => new Promise(res => { https.get({ host: 'api-fxpractice.oanda.com', path: `/v3/instruments/${i}/candles?granularity=${g}&count=330&price=M`, headers: { Authorization: 'Bearer ' + TOK } }, r => { let b = ''; r.on('data', d => b += d); r.on('end', () => { try { const j = JSON.parse(b); res((j.candles || []).filter(c => c.complete).map(c => ({ t: Date.parse(c.time), o: +c.mid.o, h: +c.mid.h, l: +c.mid.l, c: +c.mid.c }))); } catch (e) { res([]); } }); }).on('error', () => res([])); });
(async () => {
  const out = [], t0 = Date.now();
  for (let k = 0; k < HUNT.length; k += 4) await Promise.all(HUNT.slice(k, k + 4).map(async sym => {
    const C = {}; for (const s of Object.keys(GR)) C[s] = await get(ins(sym), GR[s]);
    const px = (C['5m'].slice(-1)[0] || {}).c, dp = px > 1000 ? 1 : px > 50 ? 2 : px > 5 ? 3 : 5;
    for (const style of ['scalp', 'day', 'swing']) { const r = { sym, style, bars: SL[style].map(s => C[s].length).join('/') };
      try { const W = ANB.weigh({ style, slots: SL[style], get: s => C[s] || [], livePx: px, dp, sym, now: Date.now(), news: [], guards: true });
        r.v = W.trade ? 'TRADE ' + (W.trade.side > 0 ? 'BUY' : 'SELL') + ' E' + W.best : 'WAIT'; r.why = String(W.trade ? (W.strong || '') : (W.reason || (W.explain && (W.explain.why || [])[0]) || '')).slice(0, 110);
        r.eng = Object.entries(W.engines || {}).map(([k, e]) => k + (e.ok ? '✓' : '·') + (e.fired ? '!' : '')).join(' ');
        r.short = SL[style].filter(s => C[s].length < 60).join(',');
      } catch (e) { r.v = 'ERROR'; r.why = e.message; }
      out.push(r); }
  }));
  fs.writeFileSync('/home/user/prime/work/fullscan/fullscan.json', JSON.stringify(out, null, 1));
  const n = out.length, err = out.filter(r => r.v === 'ERROR'), tr = out.filter(r => /^TRADE/.test(r.v)), sh = out.filter(r => r.short);
  console.log(`scanned ${HUNT.length} markets × 3 styles = ${n} in ${Math.round((Date.now() - t0) / 1000)}s · TRADE ${tr.length} · WAIT ${n - tr.length - err.length} · ERROR ${err.length} · short data ${sh.length}`);
  err.forEach(r => console.log('ERR', r.sym, r.style, r.why)); sh.forEach(r => console.log('SHORT', r.sym, r.style, r.bars, r.short)); tr.forEach(r => console.log('TRADE', r.sym, r.style, r.v, '|', r.why));
  const rs = {}; out.filter(r => r.v === 'WAIT').forEach(r => { const k = r.style + ': ' + r.why.replace(/[0-9.]+/g, '#').slice(0, 70); rs[k] = (rs[k] || 0) + 1; });
  Object.entries(rs).sort((a, b) => b[1] - a[1]).slice(0, 12).forEach(([k, v]) => console.log('WAIT×' + v, k));
})();
