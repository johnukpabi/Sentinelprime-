// X90E lane PX2 inside ANUBIS — replay of the LIVE x90e/desk.js detectPX2 (ISD zones on a 421-bar window, fresh zones only, chartcheck
// flags px_ema50 & !rsi50 & !vol_hi), LIMIT at the zone line, cancelled on a close beyond the zone or after 30 x 4H, then ANUBIS scoring:
// WIN = TP1 (p1 = e + 0.5R) before the wide stop (e - 4R). Stop first. Fill candle: 'desk' = counts if it closed past the entry, 'strict' = never.
// node px2_bt.js <mode> [SYMS]
const fs = require('fs'), ISD = require('/home/user/prime/app/src/lib/isd'), CC = require('/home/user/prime/app/src/lib/chartcheck'), MG = require('/home/user/prime/app/src/x90e/manage');
const { LANES } = require('/home/user/prime/app/src/x90e/desk'); const L = LANES.PX2, ok = f => !!f && f.px_ema50 === 1 && f.rsi50 === -1 && f.vol_hi === -1;
const MODE = process.argv[2] || 'desk', H4 = 4 * 36e5;
const P2 = ['EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD','EURGBP','EURJPY','GBPJPY','AUDJPY','CADJPY','CHFJPY','NZDJPY','EURAUD','EURCAD','EURCHF','GBPCAD','GBPCHF','AUDCAD','AUDCHF','AUDNZD','NZDCAD','NZDCHF','CADCHF','USDSGD','XAUUSD','XAGUSD','USOIL','UKOIL','BTCUSD','ETHUSD'];
const SY = process.argv[3] ? process.argv[3].split(',') : P2;
const CRY = s => /BTC|ETH/.test(s), costPx = (s, px) => px * (CRY(s) ? 0.0014 : /XA|OIL/.test(s) ? 0.00035 : /JPY/.test(s) ? 0.00012 : 0.0001);
const T = []; let miss = [];
for (const sym of SY) { let B; try { B = JSON.parse(fs.readFileSync(`/tmp/fz/${sym}_H4.json`)).filter(x => x.done); } catch (e) { miss.push(sym); continue; }
  const I = CC.indic(B), seen = new Set(), t0 = Date.now();
  for (let k = 450; k < B.length - 1; k++) {
    let v; try { v = ISD.detect(B.slice(k - 420, k + 1), 'H4', B[k].t + H4, B[k].c, { cost: costPx(sym, B[k].c) * 1.3 }); } catch (e) { continue; } if (!v) continue;
    for (const z of v.zones) { if (z.tests !== 0 || seen.has(z.id) || z.st === 'in') continue; seen.add(z.id); if (!(z.rr > 0)) continue;
      const d = z.d, R = Math.abs(z.prox - z.stop); if (!(R > 0)) continue;
      const f = CC.checks(B, I, k, d, null); if (!ok(f)) continue;
      const p = { d, e: z.prox, R, tp0: z.opp }; let fill = -1, nb = 0, j = k + 1;
      for (; j < B.length; j++) { const x = B[j]; nb++; if (d > 0 ? x.l <= p.e : x.h >= p.e) { fill = j; break; } if (d > 0 ? x.c < z.dist : x.c > z.dist) break; if (nb >= 30) break; }
      if (fill < 0) continue;
      const m = MG.make({ ...p, mk: 0 }, L.v, costPx(sym, p.e)); let res = null, q = fill;
      for (; q < B.length; q++) { const x = B[q];
        if (d > 0 ? x.l <= m.W : x.h >= m.W) { res = 'SL'; break; }
        const okb = q !== fill || (MODE === 'desk' && (d > 0 ? x.c >= p.e : x.c <= p.e));
        if (okb && (d > 0 ? x.h >= m.p1 : x.l <= m.p1)) { res = 'TP1'; break; }
        if (q - fill >= L.hold) { res = (x.c - p.e) * d > 0 ? 'TIMEW' : 'TIMEL'; break; } }
      T.push({ sym, t: B[fill].t, d, res: res || 'open' }); } }
  process.stderr.write(`${sym} ${((Date.now() - t0) / 1e3).toFixed(0)}s · `); }
const yr = t => new Date(t).getUTCFullYear(), C = T.filter(x => x.res !== 'open');
const rep = (nm, X) => { const w = X.filter(x => x.res === 'TP1').length, l = X.filter(x => x.res === 'SL').length, o = X.length - w - l; console.log(nm.padEnd(30), `${w} won / ${l} lost${o ? ' / ' + o + ' timed out' : ''}`.padEnd(30), X.length ? (100 * w / (w + l || 1)).toFixed(1) + '%' : '-'); };
console.log('\nPX2 [' + MODE + ']' + (miss.length ? ' (no data: ' + miss.join(',') + ')' : ''));
rep('ALL', C); rep('  2016-2022', C.filter(x => yr(x.t) <= 2022)); rep('  2023-2026', C.filter(x => yr(x.t) >= 2023)); rep('  last 12 months', C.filter(x => x.t > Date.now() - 365 * 864e5));
const Y = {}; C.forEach(x => (Y[yr(x.t)] = Y[yr(x.t)] || []).push(x)); for (const k of Object.keys(Y)) rep('   ' + k, Y[k]);
console.log('losses:', C.filter(x => x.res === 'SL').map(x => x.sym + ' ' + new Date(x.t).toISOString().slice(0, 10)).join(' | '), '· open', T.length - C.length);
fs.writeFileSync('/tmp/fz/px2_' + MODE + '.json', JSON.stringify(T));
