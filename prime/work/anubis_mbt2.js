// ANUBIS backtest on the real weigh() — guards ON vs OFF, plus the live 🔄 turn-EXIT rule.
// node anubis_bt.js <style> [SYMS]   (Yahoo candles in /tmp/xd)
const fs = require('fs'), ANB = require('/home/user/prime/app/src/lib/anubis'), SMC = require('/home/user/prime/app/src/lib/goatsmc');
const STYLE = process.argv[2] || 'day';
const SY = process.argv[3] ? process.argv[3].split(',') : ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD', 'EURJPY', 'GBPJPY', 'EURGBP', 'AUDJPY', 'EURAUD', 'EURCAD', 'GBPCAD', 'GBPCHF', 'CADJPY', 'CHFJPY', 'NZDJPY', 'AUDCAD', 'EURCHF'];
const load = (s, iv) => { try { const j = JSON.parse(fs.readFileSync(`/tmp/xd/${s}_${iv}.json`)).chart.result[0], q = j.indicators.quote[0];
  return j.timestamp.map((t, i) => ({ t: t * 1000, o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i] })).filter(x => x.o != null && x.c != null && x.h != null && x.l != null && x.h >= x.l); } catch (e) { return []; } };
const agg = (cs, ms, off = 0) => { const o = []; let cur = null; for (const c of cs) { const b = Math.floor((c.t - off) / ms) * ms + off; if (!cur || cur.t !== b) { cur = { t: b, o: c.o, h: c.h, l: c.l, c: c.c }; o.push(cur); } else { cur.h = Math.max(cur.h, c.h); cur.l = Math.min(cur.l, c.l); cur.c = c.c; } } return o; };
const M = 60e3, H = 3600e3, D = 86400e3, C = ANB.CFG[STYLE];
const MNs = {}, mon = d => { const o = []; let cur = null; for (const c of d) { const dt = new Date(c.t), b = Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), 1); if (!cur || cur.t !== b) { cur = { t: b, o: c.o, h: c.h, l: c.l, c: c.c }; o.push(cur); } else { cur.h = Math.max(cur.h, c.h); cur.l = Math.min(cur.l, c.l); cur.c = c.c; } } return o; };
const SLOTS = { scalp: ['1H', '30m', '15m', '5m'], day: ['4H', '1H', '30m', '15m'], swing: ['W1', 'D1', '4H', '1H'] }[STYLE];
function tfs(s) {
  if (STYLE === 'day') { const m15 = load(s, '15m'), h1 = load(s, '1h'); return [agg(h1, 4 * H), h1, agg(m15, 30 * M), m15]; }
  if (STYLE === 'scalp') { const m5 = load(s, '5m'), m15 = load(s, '15m'), h1 = load(s, '1h'); return [h1, agg(m15, 30 * M), m15, m5]; }
  const h1 = load(s, '1h'), d1 = load(s, '1d'); return [agg(d1, 7 * D, 4 * D), d1, agg(h1, 4 * H), h1];
}
const pip = s => /JPY/.test(s) ? 0.01 : 0.0001;
const S = { off: { w: 0, l: 0, pips: 0 }, on: { w: 0, l: 0, pips: 0 }, onX: { w: 0, l: 0, x: 0, xw: 0, pips: 0 }, blk: {} };
for (const s of SY) {
  const B = tfs(s); if (B.some(b => b.length < 100)) continue; const st = B[3], dp = /JPY/.test(s) ? 3 : 5, spr = pip(s) * 1.2;
  const idx = [0, 0, 0, 0]; let busyOff = 0, busyOn = 0;
  for (let i = 300; i < st.length - 1; i++) {
    const now = st[i].t + C.ms[3];
    for (let k = 0; k < 4; k++) while (idx[k] < B[k].length && B[k][idx[k]].t + C.ms[k] <= now) idx[k]++;
    if (st[i].t < busyOff && st[i].t < busyOn) continue;
    const get = slot => { if (slot === 'MN') return MNs[s] || (MNs[s] = mon(load(s, '1d'))); const k = SLOTS.indexOf(slot); return B[k].slice(Math.max(0, idx[k] - 330), idx[k]); };
    let W; try { W = ANB.weigh({ style: STYLE, slots: SLOTS, get, livePx: st[i].c, dp, now, guards: false }); } catch (e) { continue; }
    if (!W.trade) continue;
    const E = W.best, g = W.engines[E].guard, t = W.trade, d = t.side;
    /* outcome: walk the entry-TF bars, stop first */
    let res = null, j = i + 1, xRes = null;
    for (; j < st.length; j++) { const b = st[j];
      const hitSL = d > 0 ? b.l <= t.sl : b.h + spr >= t.sl, hitT = d > 0 ? b.h >= t.p1 + spr : b.l + spr <= t.p1;
      if (hitSL) { res = 'L'; break; } if (hitT) { res = 'W'; break; }
      if (!xRes) { const XK = +(process.env.XK || 3); let r, n;
        if (XK === 3) { r = SMC.read(st.slice(Math.max(0, j - 319), j + 1)); n = j - i; }
        else { const BB = B[XK], tt = b.t + C.ms[3]; let q = BB.length; while (q > 0 && BB[q - 1].t + C.ms[XK] > tt) q--; const q0 = BB.findIndex(x => x.t + C.ms[XK] > now); n = q - (q0 < 0 ? q : q0); if (n > 0) r = SMC.read(BB.slice(Math.max(0, q - 320), q)); }
        if (r && ANB.turned(r, d, n)) xRes = { j, px: b.c }; }
    }
    if (!res) break;
    const endT = st[j].t, pw = Math.abs(t.p1 - t.entry) / pip(s), pl = Math.abs(t.sl - t.entry) / pip(s);
    if (st[i].t >= busyOff) { busyOff = endT; S.off[res === 'W' ? 'w' : 'l']++; S.off.pips += res === 'W' ? pw : -pl; }
    if (g) { S.blk[g.k] = S.blk[g.k] || { w: 0, l: 0 }; S.blk[g.k][res === 'W' ? 'w' : 'l']++; }
    if (!g && st[i].t >= busyOn) { busyOn = endT; S.on[res === 'W' ? 'w' : 'l']++; S.on.pips += res === 'W' ? pw : -pl;
      (S.T = S.T || []).push({ t: now, sym: s, side: d, entry: t.entry, p1: t.p1, sl: t.sl, res, pw, pl, x: xRes && xRes.j < j ? +((xRes.px - t.entry) * d / pip(s) - 1.2).toFixed(1) : null });
      if (xRes && xRes.j < j) { const xp = (xRes.px - t.entry) * d / pip(s) - 1.2; S.onX.x++; if (res === 'W') S.onX.xw++; S.onX.pips += xp; }
      else { S.onX[res === 'W' ? 'w' : 'l']++; S.onX.pips += res === 'W' ? pw : -pl; } }
  }
}
const pc = o => o.w + o.l ? (o.w * 100 / (o.w + o.l)).toFixed(1) + '% (' + o.w + '/' + (o.w + o.l) + ')' : '—';
console.log(STYLE, 'OFF', pc(S.off), 'pips', S.off.pips.toFixed(0), '| ON', pc(S.on), 'pips', S.on.pips.toFixed(0), '| ON+EXIT', pc(S.onX), 'exits', S.onX.x, '(would-be wins', S.onX.xw + ')', 'pips', S.onX.pips.toFixed(0), '| blocked', JSON.stringify(S.blk));
require('fs').writeFileSync('/tmp/al/mt2_' + STYLE + '.json', JSON.stringify(S.T || []));
