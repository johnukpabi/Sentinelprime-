// v1.9.27 🔑 KEY LEVELS (owner Nov 14: "Do all and can you create another folder on it").
// The five key levels from the Anees Trades / @crthunter3 image: OHP · OLP · FVG · Order Block · Rejection Block.
// DISPLAY ONLY: never makes a signal, never trades, never changes a Prime rule.
// The rules are the SAME ones used in the honest test (prime/research/levels/RESULTS.md, 2009-2026, 30 markets):
//   OB, RB and OHP/OLP had NO edge (H1/H4/D). Daily FVG +0.11R a trade (thin), H4 FVG ≈ 0, H1 FVG loses.
// No look-ahead: only CLOSED candles; swings count after 3 more candles; a zone is "broken" when a candle CLOSES through it.
'use strict';
const TFMS = { D: 864e5, H4: 4 * 3600e3, H1: 3600e3 };
const HONEST = {   // what the 17-year test found (shown next to every level)
  OB: { D: '❌ no edge', H4: '❌ lost', H1: '❌ lost', v: 'Order Block: no edge on any timeframe after the deep test (19,206 rule versions).' },
  RB: { D: '❌ no edge', H4: '❌ lost', H1: '❌ lost', v: 'Rejection Block: best Daily rule no better than luck; lost on unseen markets.' },
  OHP: { D: '🧪 live test', H4: '❌ lost', H1: '❌ lost', v: 'Old high purged: the plain fade loses; sweep + SHIFT + trend + calm on Daily is in an owner live test.' },
  OLP: { D: '🧪 live test', H4: '❌ lost', H1: '❌ lost', v: 'Old low purged: the plain fade loses; sweep + SHIFT + trend + calm on Daily is in an owner live test.' },
  FVG: { D: '⚠️ tiny edge', H4: '❌ ≈ 0', H1: '❌ lost', v: 'Daily FVG: +0.11R a trade, 0 losing years of 18 (thin, needs good fills). H4 ≈ 0. H1 lost.' },
};
function atrArr(cs, n = 14) { const o = new Array(cs.length).fill(null); let a = null; for (let i = 1; i < cs.length; i++) { const p = cs[i - 1], c = cs[i], tr = Math.max(c.h - c.l, Math.abs(c.h - p.c), Math.abs(c.l - p.c)); a = a == null ? tr : (a * (n - 1) + tr) / n; o[i] = a; } return o; }

function detect(raw, tf, now, price) {
  const ms = TFMS[tf]; if (!ms || !raw || raw.length < 40) return null;
  const cs = raw.filter(c => c && isFinite(c.h) && c.t + ms <= now).slice(-220).map(c => ({ t: c.t, o: +c.o, h: +c.h, l: +c.l, c: +c.c }));
  const n = cs.length; if (n < 40) return null;
  const A = atrArr(cs), lv = []; let swH = null, swL = null;
  for (let k = 7; k < n; k++) {
    const a = A[k]; if (!(a > 0)) continue;
    const p = k - 3; const win = [cs[p - 3], cs[p - 2], cs[p - 1], cs[p + 1], cs[p + 2], cs[p + 3]];
    if (win.every(x => cs[p].h >= x.h)) swH = cs[p].h; if (win.every(x => cs[p].l <= x.l)) swL = cs[p].l;
    const { o, h, l, c } = cs[k];
    for (const d of [1, -1]) {   // ORDER BLOCK: close breaks the last confirmed swing by ≥ 1 ATR past the block · block = last opposite candle in the 5 before
      const sw = d > 0 ? swH : swL; if (sw == null || (c - sw) * d <= 0 || (cs[k - 1].c - sw) * d > 0) continue;
      let j = -1; for (let q = k - 1; q >= Math.max(0, k - 5); q--) if ((cs[q].c - cs[q].o) * d < 0) { j = q; break; } if (j < 0) continue;
      const edge = d > 0 ? cs[j].h : cs[j].l; if ((c - edge) * d < a) continue;
      lv.push({ k: 'OB', d, top: cs[j].h, bot: cs[j].l, t: cs[j].t, i: k });
    }
    if (k >= 21) {
      let lo = Infinity, hi = -Infinity; for (let q = k - 20; q < k; q++) { lo = Math.min(lo, cs[q].l); hi = Math.max(hi, cs[q].h); }
      const rg = h - l;
      if (h > hi && c < hi) lv.push({ k: 'OHP', d: -1, top: h, bot: hi, lvl: hi, t: cs[k].t, i: k });   // old high taken, closed back below
      if (l < lo && c > lo) lv.push({ k: 'OLP', d: 1, top: lo, bot: l, lvl: lo, t: cs[k].t, i: k });
      if (rg >= a && l < lo && (Math.min(o, c) - l) >= 0.6 * rg && c > lo) lv.push({ k: 'RB', d: 1, top: Math.min(o, c), bot: l, t: cs[k].t, i: k });   // REJECTION BLOCK = the long wick
      if (rg >= a && h > hi && (h - Math.max(o, c)) >= 0.6 * rg && c < hi) lv.push({ k: 'RB', d: -1, top: h, bot: Math.max(o, c), t: cs[k].t, i: k });
    }
    if (k >= 2) {   // FVG ≥ 0.3 ATR
      if (l - cs[k - 2].h >= 0.3 * a) lv.push({ k: 'FVG', d: 1, top: l, bot: cs[k - 2].h, t: cs[k - 1].t, i: k });
      if (cs[k - 2].l - h >= 0.3 * a) lv.push({ k: 'FVG', d: -1, top: cs[k - 2].l, bot: h, t: cs[k - 1].t, i: k });
    }
  }
  const atr = A[n - 1], px = isFinite(price) ? +price : cs[n - 1].c, out = [];
  for (const z of lv) {   // what happened AFTER the zone formed (closed candles + live price)
    let touched = 0, broken = false;
    for (let q = z.i + 1; q < n; q++) { const b = cs[q];
      if (z.d > 0 ? b.l <= z.top : b.h >= z.bot) touched++;
      if (z.k === 'FVG' ? (z.d > 0 ? b.l <= z.bot : b.h >= z.top) : (z.d > 0 ? b.c < z.bot : b.c > z.top)) { broken = true; break; } }
    if (broken) continue;
    if (z.k === 'OHP' || z.k === 'OLP') { if (n - 1 - z.i > 30) continue; }
    const inside = px <= z.top && px >= z.bot, dist = inside ? 0 : Math.min(Math.abs(px - z.top), Math.abs(px - z.bot)) / (atr || 1);
    out.push({ k: z.k, d: z.d, top: z.top, bot: z.bot, lvl: z.lvl, t: z.t, age: n - 1 - z.i, st: inside ? 'in' : touched ? 'tested' : 'fresh', dist: +dist.toFixed(2), h: HONEST[z.k][tf] });
  }
  const pick = [];   // newest 3 per kind and direction (OHP/OLP: newest 2)
  for (const kk of ['OB', 'RB', 'FVG', 'OHP', 'OLP']) for (const d of [1, -1]) pick.push(...out.filter(x => x.k === kk && x.d === d).sort((a, b) => a.age - b.age).slice(0, kk[0] === 'O' && kk !== 'OB' ? 2 : 3));
  let oh = -Infinity, ol = Infinity; for (let q = n - 20; q < n; q++) { oh = Math.max(oh, cs[q].h); ol = Math.min(ol, cs[q].l); }
  return { tf, price: px, atr, oh, ol, levels: pick.sort((a, b) => a.dist - b.dist), candles: cs.slice(-70).map(c => [c.t, c.o, c.h, c.l, c.c]) };
}
module.exports = { detect, HONEST, TFMS };
