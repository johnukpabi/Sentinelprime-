// Replay of lib/keyagents.js v1.9.29 (LIVE mode) over 2019-2026 with the clock rewound: counts signals, forming alerts, close alerts.
process.env.EDGE_FAST = 1;
const fs = require('fs'), https = require('https'), KAmk = require('./keyagents.js');
const SY = ['EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD','EURGBP','EURJPY','GBPJPY','AUDJPY','CADJPY','CHFJPY','NZDJPY','EURAUD','EURCAD','EURCHF','EURNZD','GBPAUD','GBPCAD','GBPCHF','GBPNZD','AUDCAD','AUDCHF','AUDNZD','NZDCAD','NZDCHF','CADCHF','XAUUSD','XAGUSD'];
const TOK = fs.readFileSync('/home/user/prime/.oanda-token', 'utf8').trim();
const get = s => new Promise((res, rej) => https.get({ host: 'api-fxpractice.oanda.com', path: `/v3/instruments/${s.slice(0, 3)}_${s.slice(3)}/candles?granularity=D&price=M&from=2017-01-01T00:00:00Z&count=4000`, headers: { Authorization: 'Bearer ' + TOK } }, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => { try { res(JSON.parse(d).candles.filter(c => c.complete).map(c => ({ t: Date.parse(c.time), o: +c.mid.o, h: +c.mid.h, l: +c.mid.l, c: +c.mid.c }))); } catch (e) { rej(e); } }); }).on('error', rej));
(async () => { const H = {};
  for (const s of SY) { const f = '/tmp/lv/' + s + '_Dr.json'; H[s] = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : await get(s); fs.writeFileSync(f, JSON.stringify(H[s])); }
  let NOW = Date.parse('2019-01-02T00:00:00Z'); Date.now = () => NOW; const ev = { sig: 0, form: 0, close: 0, owner: 0 };
  const KA = KAmk({ load: () => null, save: () => {}, detect: () => null, log: () => {}, emit: x => { if (/^kaf-/.test(x.id)) ev.form++; else if (/-x$/.test(x.id)) ev.close++; else ev.sig++; }, emitOwner: () => ev.owner++,
    oandaCandles: async (ins, g, n) => { const b = H[ins.replace('_', '')]; let k = b.findIndex(x => x.t > NOW); if (k < 0) k = b.length; return b.slice(Math.max(0, k - n), k).map(x => ({ ...x })); },
    costOf: s => H[s][H[s].length - 1].c * (/XA/.test(s) ? 0.00015 : 0.00012) * 1.5, lotsOf: () => ({ lots: 0.1, riskUSD: 12.5 }), priceOf: () => null });
  for (const end = Date.parse('2026-11-01'); NOW < end; NOW += 864e5) await KA.run();
  const T = KA._st.trades, cl = T.filter(t => t.st !== 'open' && t.st !== 'void');
  const p = KA.payload(false), po = KA.payload(true);
  console.log({ trades: T.length, wins: cl.filter(t => t.r > 0).length, avgR: +(cl.reduce((a, t) => a + t.r, 0) / cl.length).toFixed(3), ...ev, memberResearch: p.chief.research, ownerResearch: !!po.chief.research, memberNotes: p.agents.map(a => a.note.slice(0, 40)) });
  console.log(KA.brief(true).slice(0, 600));
})();
