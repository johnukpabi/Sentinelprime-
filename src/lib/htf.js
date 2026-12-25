// v1.9.57 🔭 ADVANCED HIGHER TIMEFRAME reader for 🏆 SUPER (owner Nov 18: "Super should work with an advanced higher timeframe").
// Same math as the 2-year test research/htf_bt.js: Weekly (built from Daily) · Daily · 4H — Supertrend 10/3 (ATR 14), EMA trend, swing structure,
// Daily ADX, position in the 26-week range (discount / premium), room to the next Daily swing level. CLOSED candles only, no look-ahead.
'use strict';
const H4 = 4 * 3600e3, DAY = 864e5;
const atrA = (cs, n = 14) => { const o = new Array(cs.length).fill(null); let a = null; for (let i = 1; i < cs.length; i++) { const p = cs[i - 1], c = cs[i], tr = Math.max(c.h - c.l, Math.abs(c.h - p.c), Math.abs(c.l - p.c)); a = a == null ? tr : (a * (n - 1) + tr) / n; if (i >= n) o[i] = a; } return o; };
const emaA = (v, n) => { const o = []; let e = null; const k = 2 / (n + 1); for (let i = 0; i < v.length; i++) { e = e == null ? v[i] : v[i] * k + e * (1 - k); o.push(i >= n - 1 ? e : null); } return o; };
const stDir = cs => { const A = atrA(cs); let dir = 0, up = null, dn = null; for (let i = 1; i < cs.length; i++) { const a = A[i]; if (!a) continue; const mid = (cs[i].h + cs[i].l) / 2; up = up == null || cs[i - 1].c < up ? mid - 3 * a : Math.max(up, mid - 3 * a); dn = dn == null || cs[i - 1].c > dn ? mid + 3 * a : Math.min(dn, mid + 3 * a); dir = cs[i].c > dn ? 1 : cs[i].c < up ? -1 : dir; } return dir; };
const weeks = d1 => { const o = []; for (const c of d1) { const wk = Math.floor((c.t + 3 * 3600e3 - 4 * DAY) / (7 * DAY)); const l = o[o.length - 1]; if (l && l.wk === wk) { l.h = Math.max(l.h, c.h); l.l = Math.min(l.l, c.l); l.c = c.c; l.end = c.t + DAY; } else o.push({ wk, t: c.t, o: c.o, h: c.h, l: c.l, c: c.c, end: c.t + DAY }); } return o; };
function struct(cs) { const i = cs.length - 1, H = [], L = []; for (let k = i - 2; k >= Math.max(2, i - 120) && (H.length < 2 || L.length < 2); k--) { const c = cs[k]; if (H.length < 2 && c.h >= cs[k - 1].h && c.h >= cs[k - 2].h && c.h >= cs[k + 1].h && c.h >= cs[k + 2].h) H.push(c.h); if (L.length < 2 && c.l <= cs[k - 1].l && c.l <= cs[k - 2].l && c.l <= cs[k + 1].l && c.l <= cs[k + 2].l) L.push(c.l); }
  if (H.length < 2 || L.length < 2) return 0; return H[0] > H[1] && L[0] > L[1] ? 1 : H[0] < H[1] && L[0] < L[1] ? -1 : 0; }
function adx(cs, n = 14) { let tr = 0, p = 0, m = 0, a = null; for (let i = 1; i < cs.length; i++) { const c = cs[i], q = cs[i - 1], up = c.h - q.h, dn = q.l - c.l, t = Math.max(c.h - c.l, Math.abs(c.h - q.c), Math.abs(c.l - q.c));
  tr = tr - tr / n + t; p = p - p / n + (up > dn && up > 0 ? up : 0); m = m - m / n + (dn > up && dn > 0 ? dn : 0); if (i < n) continue; const pdi = 100 * p / tr, mdi = 100 * m / tr, dx = 100 * Math.abs(pdi - mdi) / Math.max(1e-9, pdi + mdi); a = a == null ? dx : (a * (n - 1) + dx) / n; } return a; }
// read(h4, d1, now, price) → the HTF picture for one market (direction-free). agree(r, d) → the checks for a BUY (d=1) or SELL (d=-1).
function read(h4in, d1in, now = Date.now(), price = null) {
  const h4 = (h4in || []).filter(c => c && isFinite(c.c) && c.t + H4 <= now), d1 = (d1in || []).filter(c => c && isFinite(c.c) && c.t + DAY <= now);
  if (h4.length < 60 || d1.length < 120) return null; const w1 = weeks(d1).filter(w => w.end <= now); if (w1.length < 30) return null;
  const dc = d1.map(c => c.c), wc = w1.map(c => c.c), e50 = emaA(dc, 50), w10 = emaA(wc, 10), w20 = emaA(wc, 20), id = d1.length - 1, iw = w1.length - 1;
  const px = price > 0 ? price : h4[h4.length - 1].c, a4 = atrA(h4)[h4.length - 1];
  const dT = e50[id] != null && e50[id - 10] != null ? (dc[id] > e50[id] && e50[id] > e50[id - 10] ? 1 : dc[id] < e50[id] && e50[id] < e50[id - 10] ? -1 : 0) : 0;
  const wT = w10[iw] != null && w20[iw] != null ? Math.sign(w10[iw] - w20[iw]) : 0;
  let wh = -Infinity, wl = Infinity; for (let k = Math.max(0, iw - 25); k <= iw; k++) { wh = Math.max(wh, w1[k].h); wl = Math.min(wl, w1[k].l); }
  const lv = { up: Infinity, dn: Infinity }; for (let k = Math.max(2, id - 60); k <= id - 2; k++) { const c = d1[k];
    if (c.h >= d1[k - 1].h && c.h >= d1[k - 2].h && c.h >= d1[k + 1].h && c.h >= d1[k + 2].h && c.h > px) lv.up = Math.min(lv.up, (c.h - px) / a4);
    if (c.l <= d1[k - 1].l && c.l <= d1[k - 2].l && c.l <= d1[k + 1].l && c.l <= d1[k + 2].l && c.l < px) lv.dn = Math.min(lv.dn, (px - c.l) / a4); }
  return { at: now, st: { w: stDir(w1), d: stDir(d1), h4: stDir(h4) }, trend: { w: wT, d: dT }, struct: { w: struct(w1), d: struct(d1), h4: struct(h4) }, adx: +((adx(d1) || 0).toFixed(1)),
    pos: +((px - wl) / Math.max(1e-12, wh - wl)).toFixed(2), room: { up: isFinite(lv.up) ? +lv.up.toFixed(1) : null, dn: isFinite(lv.dn) ? +lv.dn.toFixed(1) : null } };
}
function agree(r, d) {
  if (!r) return null; const tri = r.st.w === d && r.st.d === d && r.st.h4 === d, score = [r.st.w === d, r.st.d === d, r.st.h4 === d, r.trend.w === d, r.trend.d === d, r.adx > 25].filter(Boolean).length;
  const room = d > 0 ? r.room.up : r.room.dn;
  return { tri, adxOk: r.adx > 20, htfOk: tri && r.adx > 20, score, of: 6, discount: d > 0 ? r.pos < 0.5 : r.pos > 0.5, room,
    chk: [{ k: 'w', l: 'Weekly Supertrend', ok: r.st.w === d }, { k: 'd', l: 'Daily Supertrend', ok: r.st.d === d }, { k: 'h4', l: '4H Supertrend', ok: r.st.h4 === d }, { k: 'adx', l: 'Daily ADX > 20 (a real trend)', ok: r.adx > 20, txt: String(r.adx) }],
    info: [{ l: 'Weekly EMA 10/20', v: r.trend.w }, { l: 'Daily EMA 50', v: r.trend.d }, { l: 'Weekly structure', v: r.struct.w }, { l: 'Daily structure', v: r.struct.d }, { l: '4H structure', v: r.struct.h4 }] };
}
// tested numbers (2025-01-13 → 2026-11-16, real Super entries, costs counted, stop first) — research/htf_combo.txt
const TEST = { rule: '🔭 SUPER HTF · Weekly + Daily + 4H Supertrend ALL agree with the trade + Daily ADX > 20 · same exits as 🛡 LOCK (stop 1 × 4H ATR · at +0.3R the stop moves to +0.15R · trails 1R from +1R · target 3R · 10-day stop)',
  all: '224 trades · 88% win · +76.1R · PF 3.65 · full stop reached 13% · biggest drop 6.1R', y1: 'Year 1: 91% · +46.7R', y2: 'Year 2 (unseen): 84% · +29.4R',
  q: 'Every quarter positive: 25Q1 +7.4 · 25Q2 +24.6 · 25Q3 +10.6 · 25Q4 +5.3 · 26Q1 +4.5 · 26Q2 +17.2 · 26Q3 +5.8 · 26Q4 +0.7',
  how: 'Weekly/Daily/4H Supertrend agreement was picked on Year 1 and held on Year 2 by itself (86% · +77.7R). ADX > 20 also passed the Year-1 → Year-2 check alone; combining both was decided after seeing both years — so treat the exact numbers as optimistic. For 🚀 MAX the higher timeframe did NOT add much (+5R), so MAX was left unchanged.' };
module.exports = { read, agree, TEST };
