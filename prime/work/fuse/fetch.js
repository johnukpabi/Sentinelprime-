// node fetch.js <SYM> <GRAN> <fromISO> [utc]  → /tmp/fz/<SYM>_<GRAN>.json   (OANDA practice, mid)
const fs = require('fs'); const [sym, g, from, utc] = process.argv.slice(2);
const MAP = { BTCUSD: 'BTC_USD', ETHUSD: 'ETH_USD', NAS100: 'NAS100_USD', GER40: 'DE30_EUR', SPX500: 'SPX500_USD', US30: 'US30_USD', UK100: 'UK100_GBP', JP225: 'JP225_USD', USOIL: 'WTICO_USD', UKOIL: 'BCO_USD', XAUUSD: 'XAU_USD', XAGUSD: 'XAG_USD', NATGAS: 'NATGAS_USD', XCUUSD: 'XCU_USD' };
const id = MAP[sym] || sym.slice(0, 3) + '_' + sym.slice(3), tok = fs.readFileSync('/home/user/.deploy/oanda-token', 'utf8').trim();
(async () => { let t = Date.parse(from), out = [];
  for (let k = 0; k < 60; k++) { const u = `https://api-fxpractice.oanda.com/v3/instruments/${id}/candles?granularity=${g}&price=M&count=5000&from=${new Date(t).toISOString()}${utc ? '&alignmentTimezone=UTC&dailyAlignment=0' : ''}`;
    const r = await fetch(u, { headers: { Authorization: 'Bearer ' + tok } }); const j = await r.json(); if (!j.candles) { console.error(sym, g, JSON.stringify(j).slice(0, 120)); break; }
    const c = j.candles.map(x => ({ t: Date.parse(x.time), o: +x.mid.o, h: +x.mid.h, l: +x.mid.l, c: +x.mid.c, v: +x.volume, done: !!x.complete })).filter(x => !out.length || x.t > out[out.length - 1].t);
    if (!c.length) break; out = out.concat(c); t = c[c.length - 1].t + 1000; if (j.candles.length < 4999) break; }
  fs.writeFileSync(`/tmp/fz/${sym}_${g}.json`, JSON.stringify(out)); console.log(sym, g, out.length); })();
