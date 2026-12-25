// ANUBIS AUTO-HUNT backtest (v2.3.49 idea) — Anubis weighs EVERY market by himself at every entry-candle close,
// exactly like a live watch (real weigh(), guards ON, session rule, 98 %+ engines only via CFG ok flags).
// node anubis_auto_bt.js <style> <INS,INS,...>   (OANDA candles in /tmp/ab : [t,o,h,l,c])  → appends JSON lines to /tmp/ab/res_<style>.jsonl
const fs = require('fs'), ANB = require('/home/user/prime/app/src/lib/anubis'); const SMC = require('/home/user/prime/app/src/lib/goatsmc');
const STYLE = process.argv[2] || 'day', LIST = (process.argv[3] || 'EUR_USD').split(',');
const XON = STYLE === 'day', M = 60e3, H = 3600e3, D = 86400e3, C = ANB.CFG[STYLE];
const SLOTS = { scalp: ['1H', '30m', '15m', '5m'], day: ['4H', '1H', '30m', '15m'], swing: ['W1', 'D1', '4H', '1H'] }[STYLE];
const load = (s, g) => { try { return JSON.parse(fs.readFileSync(`/tmp/ab/${s}_${g}.json`)).map(a => ({ t: a[0], o: a[1], h: a[2], l: a[3], c: a[4] })); } catch (e) { return []; } };
const agg = (cs, ms, off = 0) => { const o = []; let cur = null; for (const c of cs) { const b = Math.floor((c.t - off) / ms) * ms + off; if (!cur || cur.t !== b) { cur = { t: b, o: c.o, h: c.h, l: c.l, c: c.c }; o.push(cur); } else { cur.h = Math.max(cur.h, c.h); cur.l = Math.min(cur.l, c.l); cur.c = c.c; } } return o; };
const mon = d => { const o = []; let cur = null; for (const c of d) { const dt = new Date(c.t), b = Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), 1); if (!cur || cur.t !== b) { cur = { t: b, o: c.o, h: c.h, l: c.l, c: c.c }; o.push(cur); } else { cur.h = Math.max(cur.h, c.h); cur.l = Math.min(cur.l, c.l); cur.c = c.c; } } return o; };
function tfs(s) {
  if (STYLE === 'day') { const m15 = load(s, 'M15'), h1 = load(s, 'H1'); return [agg(h1, 4 * H), h1, agg(m15, 30 * M), m15]; }
  if (STYLE === 'scalp') { const m5 = load(s, 'M5'), m15 = load(s, 'M15'), h1 = load(s, 'H1'); return [h1, agg(m15, 30 * M), m15, m5]; }
  const h1 = load(s, 'H1'), d1 = load(s, 'D'); return [agg(d1, 7 * D, 4 * D), d1, agg(h1, 4 * H), h1];
}
const cls = s => /^(XAU|XAG|XPT|XPD)/.test(s) ? 'metal' : /^(WTICO|BCO|NATGAS)/.test(s) ? 'energy' : /^(SPX|NAS|US30|UK100|DE30|JP225)/.test(s) ? 'index' : /^(BTC|ETH)/.test(s) ? 'crypto' : 'fx';
const sprOf = (s, px) => px * (cls(s) === 'crypto' ? 0.0006 : cls(s) === 'energy' ? 0.0004 : cls(s) === 'fx' ? 0.00012 : 0.00015);
const dpOf = (s, px) => px > 1000 ? 1 : px > 50 ? 2 : px > 5 ? 3 : 5;
for (const s of LIST) {
  const B = tfs(s); if (B.some(b => b.length < 100)) { fs.appendFileSync(`/tmp/ab/res_${STYLE}.jsonl`, JSON.stringify({ s, skip: B.map(b => b.length) }) + '\n'); continue; }
  const d1 = load(s, 'D'), MN = mon(d1), st = B[3], idx = [0, 0, 0, 0]; let busy = 0, mi = 0;
  const T = [], t0 = Date.now();
  const startT = Math.max(...B.map(b => b[Math.min(b.length - 1, 60)].t)) + 2 * D;
  for (let i = 0; i < st.length - 1; i++) {
    const now = st[i].t + C.ms[3]; if (st[i].t < startT || st[i].t < busy) continue;
    const hr = new Date(now).getUTCHours(); if (STYLE !== 'swing' && !(hr >= C.ses[0] && hr < C.ses[1])) continue;   /* outside the session weigh() always waits */
    for (let k = 0; k < 4; k++) while (idx[k] < B[k].length && B[k][idx[k]].t + C.ms[k] <= now) idx[k]++;
    while (mi < MN.length && MN[mi].t <= now) mi++;
    const get = slot => { if (slot === 'MN') return MN.slice(0, Math.max(0, mi - 1)).concat(mi ? [MN[mi - 1]] : []); const k = SLOTS.indexOf(slot); return B[k].slice(Math.max(0, idx[k] - 330), idx[k]); };
    const px = st[i].c, dp = dpOf(s, px), spr = sprOf(s, px);
    let W; try { W = ANB.weigh({ style: STYLE, slots: SLOTS, get, livePx: px, dp, now, guards: true }); } catch (e) { continue; }
    if (!W.trade) continue;
    const E = W.best, t = W.trade, d = t.side, sl = t.sl != null ? t.sl : t.stop;
    let res = null, j = i + 1, tp2 = false, xr = null;
    for (; j < st.length; j++) { const b = st[j];
      const hitSL = d > 0 ? b.l <= sl : b.h + spr >= sl, hitT = d > 0 ? b.h >= t.p1 + spr : b.l + spr <= t.p1;
      if (hitSL) { res = 'L'; break; } if (hitT) { res = 'W'; break; }
      if (XON && !xr) { const r = SMC.read(st.slice(Math.max(0, j - 319), j + 1)); if (r && ANB.turned(r, d, j - i)) xr = { j, p: (b.c - t.entry) * d - spr }; } }
    if (!res) break;
    if (res === 'W' && t.tp != null) { for (let q = j; q < Math.min(st.length, j + 400); q++) { const b = st[q]; if (d > 0 ? b.l <= t.entry : b.h + spr >= t.entry) break; if (d > 0 ? b.h >= t.tp + spr : b.l + spr <= t.tp) { tp2 = true; break; } } }
    let ex = null; if (xr && xr.j < j) { ex = xr.p >= 0 ? 'XW' : 'XL'; j = xr.j; }
    if (process.env.DBG && T.length < 6) console.log(JSON.stringify({ e: t.entry, sl, p1: t.p1, tp: t.tp, d, res, ex }));
    busy = st[j].t;
    const sd = Math.abs(sl - t.entry), r1 = Math.abs(t.p1 - t.entry) / sd, r2 = t.tp != null ? Math.abs(t.tp - t.entry) / sd : r1;
    const p1 = ex ? xr.p / sd : res === 'W' ? r1 : -1 - spr / sd, p2 = ex || res === 'L' ? p1 : r1 / 2 + (tp2 ? r2 / 2 : 0);
    T.push({ p1, p2, r2, at: now, E, d, res, ex, xR: xr && xr.j <= j ? xr.p / Math.abs(sl - t.entry) : null, tp2, rr: Math.abs(t.p1 - t.entry) / Math.abs(sl - t.entry) });
  }
  const sum = k => { const x = T.filter(r => !k || r.E === k); return { w: x.filter(r => r.res === 'W' && !r.ex).length, l: x.filter(r => r.res === 'L' && !r.ex).length, tp2: x.filter(r => r.tp2).length, xw: x.filter(r => r.ex === 'XW').length, xl: x.filter(r => r.ex === 'XL').length, xlW: x.filter(r => r.ex && r.res === 'W').length, savedL: x.filter(r => r.ex && r.res === 'L').length, xR: +x.filter(r => r.ex).reduce((a, r) => a + r.xR, 0).toFixed(2), rr: +(x.reduce((a, r) => a + r.rr, 0) / (x.length || 1)).toFixed(3), P1: +x.reduce((a, r) => a + r.p1, 0).toFixed(3), P2: +x.reduce((a, r) => a + r.p2, 0).toFixed(3), r2: +(x.reduce((a, r) => a + r.r2, 0) / (x.length || 1)).toFixed(3), n: x.length }; };
  fs.appendFileSync(`/tmp/ab/res_${STYLE}.jsonl`, JSON.stringify({ s, cls: cls(s), from: startT, to: st[st.length - 1].t, all: sum(), A: sum('A'), B: sum('B'), losses: T.filter(r => r.res === 'L' && !r.ex).map(r => ({ at: new Date(r.at).toISOString().slice(0, 16), E: r.E, d: r.d })), secs: Math.round((Date.now() - t0) / 1000) }) + '\n');
  console.log(STYLE, s, JSON.stringify(sum()), Math.round((Date.now() - t0) / 1000) + 's');
}
