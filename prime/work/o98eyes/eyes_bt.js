// OBSIDIAN 98 × ANUBIS EYES — every closed Obsidian 98 record (o98-hist) re-checked by Anubis' eyes at its alert time.
// Which eye would have blocked which record (win / loss), and the live 🔄 turn-EXIT rule after the alert.
// node eyes_bt.js   (candles in /tmp/oe/c from fetch.js)
const fs = require('fs'), ANB = require('/home/user/prime/app/src/lib/anubis'), SMC = require('/home/user/prime/app/src/lib/goatsmc');
const M = 60e3, H = 3600e3, D = 864e5;
const HIST = Object.values(JSON.parse(fs.readFileSync('/tmp/oe/hist.json', 'utf8'))).filter(x => ['TP', 'T1', 'SL'].includes(x.res));
const ld = (s, g) => { try { return JSON.parse(fs.readFileSync(`/tmp/oe/c/${s}_${g}.json`, 'utf8')); } catch (e) { return null; } };
const agg = (cs, ms, off = 0) => { const o = []; let cur = null; for (const c of cs) { const b = Math.floor((c.t - off) / ms) * ms + off; if (!cur || cur.t !== b) { cur = { t: b, o: c.o, h: c.h, l: c.l, c: c.c }; o.push(cur); } else { cur.h = Math.max(cur.h, c.h); cur.l = Math.min(cur.l, c.l); cur.c = c.c; } } return o; };
const LANE = {   // entry tf → 4 slots (top … entry), style for the levels eye
  '4h': { st: 'swing', ms: [7 * D, D, 8 * H, 4 * H], nm: ['W1', 'D1', '8H', '4H'] },
  '1h': { st: 'day', ms: [D, 4 * H, 2 * H, H], nm: ['D1', '4H', '2H', '1H'] },
  '15m': { st: 'day', ms: [4 * H, H, 30 * M, 15 * M], nm: ['4H', '1H', '30m', '15m'] } };
const CACHE = {};
function bars(sym, tf) { const k = sym + tf; if (CACHE[k]) return CACHE[k]; const h1 = ld(sym, 'H1'), d1 = ld(sym, 'D'), m15 = ld(sym, 'M15'); let B = null;
  if (tf === '4h' && h1 && d1) B = [agg(d1, 7 * D, 4 * D), d1, agg(h1, 8 * H), agg(h1, 4 * H)];
  if (tf === '1h' && h1 && d1) B = [d1, agg(h1, 4 * H), agg(h1, 2 * H), h1];
  if (tf === '15m' && h1 && m15) B = [agg(h1, 4 * H), h1, agg(m15, 30 * M), m15];
  return (CACHE[k] = B); }
const cut = (b, ms, now) => { let hi = b.length; while (hi > 0 && b[hi - 1].t + ms > now) hi--; return hi; };
const EYES = ['turn', 'hunt', 'spike', 'path', 'level'];
const S = { n: 0, skip: { nodata: 0, mismatch: 0 }, base: { w: 0, l: 0 }, eye: {}, lane: {}, X: { x: 0, xw: 0, xl: 0, rW: 0, rL: 0 }, rows: [] };
for (const e of EYES) S.eye[e] = { w: 0, l: 0 };
for (const x of HIST) {
  const tf = String(x.tf).toLowerCase(), L = LANE[tf]; if (!L) { S.skip.nodata++; continue; }
  const B = bars(x.sym, tf); if (!B) { S.skip.nodata++; continue; }
  const now = x.al, idx = B.map((b, k) => cut(b, L.ms[k], now)); if (idx.some(i => i < 60)) { S.skip.nodata++; continue; }
  const st = B[3], i3 = idx[3];
  /* the feed must match the desk's prices: entry within the entry-tf range of the 12 candles around the alert ± 1 ATR */
  const win = st.slice(Math.max(0, i3 - 6), i3 + 6), R3pre = SMC.read(st.slice(Math.max(0, i3 - 320), i3)), A = R3pre && R3pre.atr;
  if (!A || !win.length || x.E > Math.max(...win.map(b => b.h)) + 2 * A || x.E < Math.min(...win.map(b => b.l)) - 2 * A) { S.skip.mismatch++; continue; }
  const Bk = B.map((b, k) => b.slice(Math.max(0, idx[k] - 330), idx[k])), R = Bk.map(b => SMC.read(b.slice(-320)));
  if (R.some(r => !r)) { S.skip.nodata++; continue; }
  let g; try { g = ANB.guard({ side: x.side, entry: x.E, p1: x.P1, R, B: Bk, slots: L.nm, dp: x.dp, style: L.st, now }); } catch (e) { S.skip.nodata++; continue; }
  const win1 = x.res !== 'SL', ln = x.desk + ' ' + tf; S.n++; S.base[win1 ? 'w' : 'l']++;
  const lane = S.lane[ln] = S.lane[ln] || { w: 0, l: 0, eye: {} };
  lane[win1 ? 'w' : 'l']++;
  const shut = g.eyes.filter(e => !e.ok).map(e => e.k);
  for (const k of shut) { S.eye[k][win1 ? 'w' : 'l']++; (lane.eye[k] = lane.eye[k] || { w: 0, l: 0 })[win1 ? 'w' : 'l']++; }
  /* 🔄 turn-EXIT: after the alert, a fresh CHoCH against the side on the entry tf before T1 (or before the stop) → exit at that close */
  const endT = win1 ? (x.t1 || x.when) : x.when; let xr = null;
  if (endT) for (let j = i3; j < st.length && st[j].t + L.ms[3] < endT; j++) { const r = SMC.read(st.slice(Math.max(0, j - 319), j + 1)); if (ANB.turned(r, x.side, j - i3 + 1)) { xr = { px: st[j].c }; break; } }
  const risk = Math.abs(x.E - x.SL), rT1 = Math.abs(x.P1 - x.E) / risk, rTP = x.TP != null ? Math.abs(x.TP - x.E) / risk : rT1, rBase = x.res === 'TP' ? (rT1 + rTP) / 2 : x.res === 'T1' ? rT1 / 2 : (x.t1 ? rT1 / 2 + ((x.LK != null ? (x.LK - x.E) * x.side / risk : 0)) / 2 : -1);
  S.R0 = (S.R0 || 0) + rBase; const rX = xr ? (xr.px - x.E) * x.side / risk : rBase; S.R1 = (S.R1 || 0) + rX;
  const g2 = xr ? (rX >= -0.05 ? 'w' : 'l') : (win1 ? 'w' : 'l'); S.wx = S.wx || { w: 0, l: 0 }; S.wx[g2]++;
  if (xr) { const rr = (xr.px - x.E) * x.side / risk; S.X.x++; if (win1) { S.X.xw++; S.X.rW += rr; } else { S.X.xl++; S.X.rL += rr; } }
  S.rows.push({ k: x.key, res: x.res, shut, exit: !!xr });
}
const pc = o => o.w + o.l ? (o.w * 100 / (o.w + o.l)).toFixed(1) + '% (' + o.w + '/' + (o.w + o.l) + ')' : '—';
console.log('records tested', S.n, 'skipped', JSON.stringify(S.skip), '| Obsidian 98 as it is:', pc(S.base));
for (const k of EYES) console.log('eye', k.padEnd(6), 'would block  wins', S.eye[k].w, ' losses', S.eye[k].l);
for (const [ln, o] of Object.entries(S.lane)) console.log('lane', ln.padEnd(9), pc(o), JSON.stringify(o.eye));
console.log('turn-EXIT: exits', S.X.x, '| on wins', S.X.xw, 'avg R', (S.X.rW / (S.X.xw || 1)).toFixed(2), '| on losses', S.X.xl, 'avg R', (S.X.rL / (S.X.xl || 1)).toFixed(2));
console.log('R (half at T1, half at T2):', S.R0.toFixed(1), '→ with turn-EXIT', S.R1.toFixed(1), '| win% with exit (exit ≥ break-even = win)', pc(S.wx));
fs.writeFileSync('/tmp/oe/rows.json', JSON.stringify(S.rows));
