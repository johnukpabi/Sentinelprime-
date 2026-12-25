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
    const sd = Math.abs(sl - t.entry); if (!(sd > 0)) continue;
    /* forward path for 400 entry bars (100 h on 15m): favourable high, adverse low, close — all in stop units, spread inside */
    const N = Math.min(st.length - 1, i + 400), P = []; let turn = -1, hitSL = -1, hitP1 = -1;
    for (let j = i + 1; j <= N; j++) { const b = st[j];
      const f = ((d > 0 ? b.h - t.entry : t.entry - b.l) - spr) / sd, a = ((d > 0 ? t.entry - b.l : b.h + spr - t.entry)) / sd, c = ((b.c - t.entry) * d - spr) / sd;
      P.push([+f.toFixed(4), +a.toFixed(4), +c.toFixed(4)]);
      if (hitSL < 0 && a >= 1) hitSL = j - i; if (hitP1 < 0 && f * sd >= Math.abs(t.p1 - t.entry)) hitP1 = j - i;
      if (XON && turn < 0 && hitP1 < 0) { const r = SMC.read(st.slice(Math.max(0, j - 319), j + 1)); if (r && ANB.turned(r, d, j - i)) turn = j - i; }
      if (hitSL >= 0) break; }
    if (hitP1 < 0 && hitSL < 0 && N < i + 400) break;
    const atr = (() => { let s2 = 0; for (let q = i - 13; q <= i; q++) s2 += st[q].h - st[q].l; return s2 / 14; })();
    T.push({ at: now, E, d, sd: +(sd / atr).toFixed(3), r1: +(Math.abs(t.p1 - t.entry) / sd).toFixed(4), r2: +((t.tp != null ? Math.abs(t.tp - t.entry) : 0) / sd).toFixed(4), turn, P });
    /* same trade sequence as live: one at a time on TP1 / stop / turn-exit */
    const endK = [hitP1, hitSL, turn].filter(x => x > 0).sort((a, b) => a - b)[0] || P.length; busy = st[Math.min(st.length - 1, i + endK)].t;
  }
  fs.appendFileSync((process.env.OUT || `/tmp/ab/path_${STYLE}.jsonl`), JSON.stringify({ s, cls: cls(s), T }) + '\n');
  console.log(STYLE, s, T.length, Math.round((Date.now() - t0) / 1000) + 's');
}
