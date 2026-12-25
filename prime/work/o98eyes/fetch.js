// fetch candles for the Obsidian 98 eyes test → /tmp/oe/c/{SYM}_{M15|H1|D}.json  [{t,o,h,l,c}]
const fs = require('fs'), path = require('path');
const TOK = fs.readFileSync(process.env.HOME + '/.deploy/oanda-token', 'utf8').trim();
const H = JSON.parse(fs.readFileSync('/tmp/oe/hist.json', 'utf8'));
const OUT = '/tmp/oe/c'; fs.mkdirSync(OUT, { recursive: true });
const MAP = { NAS100: 'NAS100_USD', GER40: 'DE30_EUR', SPX500: 'SPX500_USD', US30: 'US30_USD', UK100: 'UK100_GBP', JP225: 'JP225_USD', USOIL: 'WTICO_USD', UKOIL: 'BCO_USD', NATGAS: 'NATGAS_USD', XCUUSD: 'XCU_USD', BTCUSD: 'BTC_USD', ETHUSD: 'ETH_USD', SOLUSD: 'SOL_USD' };
const inst = s => MAP[s] || (s.slice(0, 3) + '_' + s.slice(3));
const YH = { BTCUSD: 'BTC-USD', ETHUSD: 'ETH-USD', SOLUSD: 'SOL-USD' };
const need = {}; for (const x of Object.values(H)) { (need[x.sym] = need[x.sym] || new Set()).add(String(x.tf).toLowerCase()); }
const FROM = { M15: Date.UTC(2026, 9, 10), H1: Date.UTC(2026, 6, 15), D: Date.UTC(2025, 3, 1) };
const STEP = { M15: 9e5, H1: 36e5, D: 864e5 };
async function oanda(ins, g) { let t = FROM[g], out = []; const end = Date.now();
  while (t < end) { const u = `https://api-fxpractice.oanda.com/v3/instruments/${ins}/candles?granularity=${g}&price=M&from=${new Date(t).toISOString()}&count=4500${g === 'D' ? '&alignmentTimezone=UTC&dailyAlignment=0' : ''}`;
    const r = await fetch(u, { headers: { Authorization: 'Bearer ' + TOK } }); const j = await r.json(); if (!j.candles) throw new Error(ins + ' ' + g + ' ' + JSON.stringify(j).slice(0, 120));
    const c = j.candles.filter(k => k.complete).map(k => ({ t: Date.parse(k.time), o: +k.mid.o, h: +k.mid.h, l: +k.mid.l, c: +k.mid.c }));
    if (!j.candles.length) break; out = out.concat(c.filter(k => !out.length || k.t > out[out.length - 1].t)); const last = Date.parse(j.candles[j.candles.length - 1].time); if (last <= t) break; t = last + 1000; if (j.candles.length < 4500) break; }
  return out; }
async function yahoo(tk, g) { const iv = { M15: '15m', H1: '60m', D: '1d' }[g], rg = { M15: '60d', H1: '730d', D: '5y' }[g];
  const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${tk}?interval=${iv}&range=${rg}`, { headers: { 'User-Agent': 'Mozilla/5.0' } }); const j = await r.json(); const R = j.chart.result[0], q = R.indicators.quote[0];
  return R.timestamp.map((t, i) => ({ t: t * 1e3, o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i] })).filter(b => b.o != null && b.h != null).slice(0, -1); }
(async () => { for (const [sym, tfs] of Object.entries(need)) { const gs = ['H1', 'D'].concat(tfs.has('15m') ? ['M15'] : []);
  for (const g of gs) { const f = path.join(OUT, `${sym}_${g}.json`); if (fs.existsSync(f)) continue;
    let c = null; try { c = await oanda(inst(sym), g); } catch (e) { if (YH[sym]) { try { c = await yahoo(YH[sym], g); } catch (e2) { console.log('FAIL', sym, g, e2.message); } } else console.log('FAIL', sym, g, e.message); }
    if (c && c.length) { fs.writeFileSync(f, JSON.stringify(c)); console.log(sym, g, c.length, new Date(c[0].t).toISOString().slice(0, 10)); } } } console.log('DONE'); })();
