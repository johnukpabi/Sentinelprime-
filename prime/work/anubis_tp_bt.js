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
  const B = tfs(s); if (B.some(b => b.length < 100)) { fs.appendFileSync(`/tmp/ab/tp_${STYLE}.jsonl`, JSON.stringify({ s, skip: B.map(b => b.length) }) + '\n'); continue; }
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
    const sd = Math.abs(sl - t.entry); if (!(sd > 0)) continue;
    const K = { tp1: Math.abs(t.p1 - t.entry) / sd, k10: 0.1, k25: 0.25, k50: 0.5, k100: 1, k150: 1.5, k200: 2, tp2: t.tp != null ? Math.abs(t.tp - t.entry) / sd : 0.15 };
    const BEV = { be10_50: [0.1, 0.5], be25_100: [0.25, 1], be50_200: [0.5, 2] }, BS = {}; for (const k in BEV) K[k] = BEV[k][1];
    const R = {}; let left = Object.keys(K).length, xr = null, j = i + 1, base = null;
    for (; j < st.length && left; j++) { const b = st[j];
      const fav = (d > 0 ? b.h - t.entry : t.entry - b.l) - spr, hitSL = d > 0 ? b.l <= sl : b.h + spr >= sl;
      for (const k in K) if (!R[k]) { if (BEV[k]) { const adv = d > 0 ? b.l - t.entry : t.entry - b.h - spr; if (BS[k] && adv <= 0) { R[k] = { r: 'B', j }; left--; continue; } }
        if (hitSL && !BS[k]) { R[k] = { r: 'L', j }; left--; } else if (fav >= K[k] * sd) { R[k] = { r: 'W', j }; left--; } else if (BEV[k] && fav >= BEV[k][0] * sd) BS[k] = 1; }
      if (XON && !xr) { const r = SMC.read(st.slice(Math.max(0, j - 319), j + 1)); if (r && ANB.turned(r, d, j - i)) xr = { j, p: ((b.c - t.entry) * d - spr) / sd }; }
    }
    if (!R.tp1) break;
    const out = {}; for (const k in K) { const o = R[k]; if (!o) { out[k] = null; continue; }
      const raw = o.r === 'W' ? K[k] : o.r === 'B' ? 0 : -1 - spr / sd, ex = xr && xr.j < o.j;
      out[k] = { raw, ex: ex ? xr.p : raw, w: o.r === 'W', xw: ex ? null : o.r === 'W', h: (o.j - i) * C.ms[3] / 36e5, hx: ((ex ? xr.j : o.j) - i) * C.ms[3] / 36e5 }; }
    busy = st[XON && xr && xr.j < R.tp1.j ? xr.j : R.tp1.j].t;   /* the same trades as the live engine (one at a time on TP1) */
    T.push(out);
  }
  const S = {}; for (const k of Object.keys(T[0] || {})) { const x = T.map(o => o[k]).filter(Boolean);
    S[k] = { n: x.length, w: x.filter(o => o.w).length, be: x.filter(o => o.raw === 0).length, P: +x.reduce((a, o) => a + o.raw, 0).toFixed(3), PX: +x.reduce((a, o) => a + o.ex, 0).toFixed(3), wx: x.filter(o => o.xw).length, h: +(x.reduce((a, o) => a + o.h, 0) / (x.length || 1)).toFixed(1) }; }
  fs.appendFileSync(`/tmp/ab/tp_${STYLE}.jsonl`, JSON.stringify({ s, cls: cls(s), from: startT, to: st[st.length - 1].t, S }) + '\n');
  console.log(STYLE, s, T.length, Math.round((Date.now() - t0) / 1000) + 's');
}
