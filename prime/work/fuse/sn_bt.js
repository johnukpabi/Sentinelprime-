// ENGINE D · SNIPER X90 inside ANUBIS — replay of the LIVE desk rules (td/sniper.js detect + depth ≥ 0.2 ATR + ADX > 22, 320-bar window,
// LIMIT at the zone, 12 x 4H wait, cancel if TP first) and ANUBIS' scoring: WIN = TP1 (p1 = entry + 0.3 × structural risk) before the stop
// (3 × structural risk). Stop first when one candle touches both. Fill candle counts only if it closed past the entry (as the desk does).
// node sn_bt.js [cap]
const fs = require('fs'), SNP = require('/home/user/prime/app/src/td/sniper.js'), CC = require('/home/user/prime/app/src/lib/chartcheck');
const SY = ['USDJPY','GBPUSD','NZDUSD','USDCHF','EURGBP','GBPJPY','AUDJPY','EURJPY','NZDJPY','EURAUD','CHFJPY','GBPCAD','GBPCHF','AUDNZD','AUDCHF','USDSGD','NZDCHF','CADCHF','BTCUSD','ETHUSD'];
const MODE = process.argv[2] || 'desk', H4 = 4 * 36e5, P = { slx: 3, q1: 0.3, wait: 12, minDepth: 0.2 }, WIN = 320;
const T = [];
for (const sym of SY) { let B; try { B = JSON.parse(fs.readFileSync(`/tmp/fz/${sym}_H4.json`)).filter(x => x.done); } catch (e) { continue; }
  const done = new Set(); let busyTo = 0;
  for (let i = WIN; i < B.length - 1; i++) { if (B[i].t < busyTo) continue;
    const b = B.slice(i - WIN + 1, i + 1), A = SNP.atrA(b), g = SNP.detect(b, b.length - 1, A, done); if (!g) continue; done.add(g.key);
    if (Math.abs(g.sweep.ext - g.sweep.lvl) / g.atr < P.minDepth) continue;
    let ax = NaN; try { ax = CC.adx(b.map(x => ({ t: x.t, o: x.o, h: x.h, l: x.l, c: x.c }))).ADX[b.length - 1]; } catch (e) { } if (!(ax > 22)) continue;
    const d = g.side, sl = g.entry - d * P.slx * g.risk, p1 = g.entry + d * P.q1 * g.risk;
    let fill = -1, j = i + 1, nb = 0;
    for (; j < B.length; j++) { const x = B[j]; if (d > 0 ? x.l <= g.entry : x.h >= g.entry) { fill = j; break; } if (d > 0 ? x.h >= g.tp : x.l <= g.tp) break; if (++nb >= P.wait) break; }
    if (fill < 0) { busyTo = B[Math.min(j, B.length - 1)].t + 1; continue; }
    let res = null, k = fill;
    for (; k < B.length; k++) { const x = B[k];
      if (d > 0 ? x.l <= sl : x.h >= sl) { res = 'SL'; break; }
      const ok = k !== fill || (MODE === 'desk' ? (d > 0 ? x.c >= g.entry : x.c <= g.entry) : MODE === 'close' ? (d > 0 ? x.c >= p1 : x.c <= p1) : false);
      if (ok && (d > 0 ? x.h >= p1 : x.l <= p1)) { res = 'TP1'; break; } }
    if (!res) { busyTo = Infinity; T.push({ sym, t: B[fill].t, d, res: 'open' }); continue; }
    T.push({ sym, t: B[fill].t, sig: B[i].t, end: B[k].t, d, res, rW: P.q1 / P.slx, bars: k - fill });
    busyTo = B[k].t + 1; } }
// portfolio cap like the live desk: max 3 at once, max 2 per currency (signal order)
const CCY = s => [s.slice(0, 3), s.slice(3, 6)];
function capped(L) { const out = [], live = []; for (const x of L.slice().sort((a, b) => a.sig - b.sig)) { for (let q = live.length - 1; q >= 0; q--) if (live[q].end <= x.sig) live.splice(q, 1);
    if (live.length >= 3) continue; const cnt = {}; live.forEach(y => CCY(y.sym).forEach(c => cnt[c] = (cnt[c] || 0) + 1)); if (CCY(x.sym).some(c => (cnt[c] || 0) >= 2)) continue; live.push(x); out.push(x); } return out; }
const C = T.filter(x => x.res !== 'open'), yr = t => new Date(t).getUTCFullYear();
const rep = (nm, L) => { const w = L.filter(x => x.res === 'TP1').length, l = L.length - w; console.log(nm.padEnd(34), `${w} won / ${l} lost`.padEnd(18), L.length ? (100 * w / L.length).toFixed(1) + '%' : '-', ' net', (w * 0.1 - l).toFixed(1) + 'R'); };
rep('['+MODE+'] ALL Dec 2015-Dec 2026', C); rep('ALL with live cap 3 / 2 per ccy', capped(C));
rep('  Dec 2015-2022', C.filter(x => yr(x.t) <= 2022)); rep('  2023-2026', C.filter(x => yr(x.t) >= 2023)); rep('  last 12 months', C.filter(x => x.t > Date.now() - 365 * 864e5));
const Y = {}; C.forEach(x => (Y[yr(x.t)] = Y[yr(x.t)] || []).push(x)); for (const k of Object.keys(Y)) rep('   ' + k, Y[k]);
console.log('losses:', C.filter(x => x.res === 'SL').map(x => x.sym + ' ' + new Date(x.t).toISOString().slice(0, 10) + (x.d > 0 ? ' BUY' : ' SELL')).join(' | '));
console.log('median bars to result', C.map(x => x.bars).sort((a, b) => a - b)[C.length >> 1], '· open now', T.length - C.length);
fs.writeFileSync('/tmp/fz/sn_trades.json', JSON.stringify(T));
