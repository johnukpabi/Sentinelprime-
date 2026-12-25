// OBSIDIAN 98 — what the losing set-ups had in common at the moment of the alert (entry filters; same stop, same targets)
const fs = require('fs'), H = 36e5, D = 864e5;
const A = Object.values(JSON.parse(fs.readFileSync('/tmp/oe/hist.json', 'utf8'))).filter(x => ['TP', 'T1', 'SL'].includes(x.res) && x.al);
const ld = (s, g) => { try { return JSON.parse(fs.readFileSync(`/tmp/oe/c/${s}_${g}.json`, 'utf8')); } catch (e) { return null; } };
const agg = (cs, ms, off = 0) => { const o = []; let cur = null; for (const c of cs) { const b = Math.floor((c.t - off) / ms) * ms + off; if (!cur || cur.t !== b) { cur = { t: b, o: c.o, h: c.h, l: c.l, c: c.c }; o.push(cur); } else { cur.h = Math.max(cur.h, c.h); cur.l = Math.min(cur.l, c.l); cur.c = c.c; } } return o; };
const ema = (v, n) => { if (v.length < n) return null; let e = v.slice(0, n).reduce((a, b) => a + b, 0) / n; const k = 2 / (n + 1); for (let i = n; i < v.length; i++) e = v[i] * k + e * (1 - k); return e; };
const atr = (b, n = 14) => { if (b.length < n + 1) return null; let s = 0; for (let i = b.length - n; i < b.length; i++) s += Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c)); return s / n; };
const upTo = (b, ms, t) => { let i = b.length; while (i > 0 && b[i - 1].t + ms > t) i--; return b.slice(0, i); };
const rows = [];
for (const x of A) { const d1 = ld(x.sym, 'D'), h1 = ld(x.sym, 'H1'); if (!d1 || !h1) continue;
  const D1 = upTo(d1, D, x.al), H1 = upTo(h1, H, x.al), H4 = upTo(agg(h1, 4 * H), 4 * H, x.al), W1 = upTo(agg(d1, 7 * D, 4 * D), 7 * D, x.al); if (D1.length < 210 || H4.length < 210) continue;
  const px = H1[H1.length - 1].c, s = x.side, aD = atr(D1); if (!aD || Math.abs(x.E - px) > 3 * aD) continue;   // feed must match the desk prices
  const c = b => b.map(z => z.c), f = {
    'D1 above/below EMA50 with the trade': (px - ema(c(D1), 50)) * s > 0,
    'D1 above/below EMA200 with the trade': (px - ema(c(D1), 200)) * s > 0,
    'D1 EMA20 vs EMA50 with the trade': (ema(c(D1), 20) - ema(c(D1), 50)) * s > 0,
    'W1 above/below EMA20 with the trade': W1.length > 25 ? (px - ema(c(W1), 20)) * s > 0 : null,
    '4H above/below EMA200 with the trade': (px - ema(c(H4), 200)) * s > 0,
    '4H EMA50 vs EMA200 with the trade': (ema(c(H4), 50) - ema(c(H4), 200)) * s > 0,
    'last 5 days moved WITH the trade': (px - D1[D1.length - 6].c) * s > 0,
    'last 20 days moved WITH the trade': (px - D1[D1.length - 21].c) * s > 0,
    'stop ≤ 3 daily ATR': Math.abs(x.E - x.SL) <= 3 * aD,
    'stop ≤ 5 daily ATR': Math.abs(x.E - x.SL) <= 5 * aD,
    'T2 ≤ 1 daily ATR away': Math.abs(x.TP - x.E) <= aD,
    'D1 + 4H EMA200 both with the trade': (px - ema(c(D1), 200)) * s > 0 && (px - ema(c(H4), 200)) * s > 0,
    'D1 EMA50 + 4H EMA200 both with': (px - ema(c(D1), 50)) * s > 0 && (px - ema(c(H4), 200)) * s > 0,
    'D1 EMA20>50 + W1 with': (ema(c(D1), 20) - ema(c(D1), 50)) * s > 0 && W1.length > 25 && (px - ema(c(W1), 20)) * s > 0,
  };
  rows.push({ x, win: x.res !== 'SL', f }); }
const W = rows.filter(r => r.win).length, L = rows.length - W;
console.log('records', rows.length, 'won', W, 'lost', L, ((W * 100) / rows.length).toFixed(1) + '%');
console.log('filter (keep only when TRUE)'.padEnd(42), 'kept won/lost', '  win%', ' wins lost', 'losses removed');
for (const k of Object.keys(rows[0].f)) { const K = rows.filter(r => r.f[k] === true), kw = K.filter(r => r.win).length, kl = K.length - kw;
  console.log(k.padEnd(42), `${kw}/${kl}`.padStart(13), (kw * 100 / (K.length || 1)).toFixed(1).padStart(6), String(W - kw).padStart(10), String(L - kl).padStart(14)); }
/* combinations: all of the trend reads together */
const KEYS = ['D1 above/below EMA50 with the trade', 'D1 EMA20 vs EMA50 with the trade', 'W1 above/below EMA20 with the trade', '4H above/below EMA200 with the trade', '4H EMA50 vs EMA200 with the trade', 'last 20 days moved WITH the trade', 'D1 above/below EMA200 with the trade'];
const combos = []; for (let m = 1; m < 1 << KEYS.length; m++) { const ks = KEYS.filter((_, i) => m >> i & 1); if (ks.length < 2) continue; const K = rows.filter(r => ks.every(k => r.f[k] === true)), kw = K.filter(r => r.win).length; combos.push({ ks, kw, kl: K.length - kw }); }
combos.sort((a, b) => a.kl - b.kl || b.kw - a.kw); console.log('\nbest combinations:'); for (const c of combos.slice(0, 8)) console.log(c.kw + '/' + c.kl, (c.kw * 100 / (c.kw + c.kl)).toFixed(1) + '%', c.ks.join(' + '));
/* the strongest single read, first half vs second half of the record, and per desk */
const key = 'D1 above/below EMA50 with the trade', mid = rows.map(r => r.x.al).sort((a, b) => a - b)[rows.length >> 1];
for (const [n, f] of [['first half', r => r.x.al < mid], ['second half', r => r.x.al >= mid], ['d98', r => r.x.desk === 'd98'], ['c98', r => r.x.desk === 'c98'], ['m98', r => r.x.desk === 'm98']]) { const P = rows.filter(f), K = P.filter(r => r.f[key]), kw = K.filter(r => r.win).length, aw = P.filter(r => r.win).length;
  console.log(n.padEnd(12), 'all', aw + '/' + (P.length - aw), (aw * 100 / P.length).toFixed(1) + '%', '→ with D1 trend', kw + '/' + (K.length - kw), (kw * 100 / (K.length || 1)).toFixed(1) + '%'); }
console.log('\nlosses still left with the D1 trend:'); for (const r of rows.filter(r => !r.win && r.f[key])) console.log(new Date(r.x.al).toISOString().slice(0, 16), r.x.desk, r.x.tf, r.x.sym, r.x.side > 0 ? 'BUY' : 'SELL', r.x.grade, Object.entries(r.f).filter(([k, v]) => v === false).map(([k]) => k.split(' with')[0]).join(' | '));
console.log('\nper lane with the D1 trend:'); const LN = {}; for (const r of rows) { const k = r.x.desk + ' ' + String(r.x.tf).toLowerCase() + (/OIL/.test(r.x.sym) ? ' oil' : /USD$/.test(r.x.sym) && /^(BTC|ETH|SOL)/.test(r.x.sym) ? ' crypto' : /^X/.test(r.x.sym) ? ' metal' : ''); const o = LN[k] = LN[k] || { aw: 0, al: 0, kw: 0, kl: 0 }; o[r.win ? 'aw' : 'al']++; if (r.f[key]) o[r.win ? 'kw' : 'kl']++; }
for (const [k, o] of Object.entries(LN).sort()) console.log(k.padEnd(18), 'all', o.aw + '/' + o.al, '→ trend', o.kw + '/' + o.kl);
console.log('\nby timeframe, with the D1 trend:'); const TF = {}; for (const r of rows) { const k = String(r.x.tf).toLowerCase(); const o = TF[k] = TF[k] || { aw: 0, al: 0, kw: 0, kl: 0 }; o[r.win ? 'aw' : 'al']++; if (r.f[key]) o[r.win ? 'kw' : 'kl']++; }
for (const [k, o] of Object.entries(TF)) console.log(k.padEnd(5), 'all', o.aw + '/' + o.al, '→ trend', o.kw + '/' + o.kl, (o.kw * 100 / (o.kw + o.kl)).toFixed(1) + '%');
