// v1.9.48 🧲 WYCKOFF for 🏦 PRIME X II (owner Nov 15: "Can you make this also into it" — the XAUUSD H1 Wyckoff accumulation picture).
// ACCUMULATION: PS · SC (selling climax) · AR (automatic rally) · ST (secondary test) · SPRING (liquidity grab under support) · LPS · SOS
// DISTRIBUTION (mirror): PSY · BC (buying climax) · AR · ST · UTAD (grab above resistance) · LPSY · SOW
// Phases A (stop the trend) · B (build the range) · C (Spring / UTAD) · D (LPS / SOS — leaving the range) · E (trend out of the range).
// DISPLAY ONLY. No look-ahead: only CLOSED candles; swing points count after 2 more candles. Never draws a guessed candle direction —
// it shows the range, the events and the range-height level ("if it breaks out"), nothing more.
'use strict';
function atrArr(cs, n = 14) { const o = new Array(cs.length).fill(null); let a = null; for (let i = 1; i < cs.length; i++) { const p = cs[i - 1], c = cs[i], tr = Math.max(c.h - c.l, Math.abs(c.h - p.c), Math.abs(c.l - p.c)); a = a == null ? tr : (a * (n - 1) + tr) / n; o[i] = i >= n ? a : null; } return o; }
const NAMES = { PS: 'Preliminary Support', SC: 'Selling Climax', AR: 'Automatic Rally', ST: 'Secondary Test', SPRING: 'Spring (liquidity grab)', LPS: 'Last Point of Support', SOS: 'Sign of Strength',
  PSY: 'Preliminary Supply', BC: 'Buying Climax', ARD: 'Automatic Reaction', STD: 'Secondary Test', UTAD: 'Upthrust After Distribution', LPSY: 'Last Point of Supply', SOW: 'Sign of Weakness' };

// one side: d = +1 accumulation (look for a selling climax low), d = -1 distribution (buying climax high). Works on a mirrored view.
function scan(cs, A, d) {
  const n = cs.length, lo = i => d > 0 ? cs[i].l : -cs[i].h, hi = i => d > 0 ? cs[i].h : -cs[i].l, cl = i => d > 0 ? cs[i].c : -cs[i].c;
  const vAvg = i => { let s = 0, k = 0; for (let q = Math.max(0, i - 20); q < i; q++) { s += cs[q].v || 0; k++; } return k ? s / k : 0; };
  const found = [];
  for (let i = n - 8; i >= Math.max(35, n - 260); i--) {
    const a = A[i]; if (!(a > 0)) continue;
    let mn = Infinity; for (let q = i - 6; q <= Math.min(n - 1, i + 6); q++) mn = Math.min(mn, lo(q)); if (lo(i) > mn) continue;   // local extreme
    let top = -Infinity; for (let q = i - 30; q < i; q++) top = Math.max(top, hi(q)); if (top - lo(i) < 4 * a) continue;   // came after a real trend
    let clim = false; for (let q = Math.max(1, i - 1); q <= Math.min(n - 1, i + 1); q++) { const r = cs[q].h - cs[q].l; if (r >= 1.3 * A[q - 1] || ((cs[q].v || 0) >= 1.5 * vAvg(q) && vAvg(q) > 0)) clim = true; } if (!clim) continue;   // climax bar
    let ar = -1, arP = -Infinity; for (let q = i + 1; q <= Math.min(n - 1, i + 18); q++) if (hi(q) > arP) { arP = hi(q); ar = q; } if (ar < 0 || arP - lo(i) < 2 * a || ar + 2 > n - 1) continue;   // automatic rally
    const sup = lo(i), res = arP, h = res - sup;
    let broke = false, far = false; for (let q = ar + 1; q < n; q++) { if (cl(q) < sup - 1.5 * a) { broke = true; break; } if (cl(q) > res + 1.5 * h) far = true; } if (broke || far) continue;   // range failed, or long finished
    const ev = [{ k: 'SC', i }, { k: 'AR', i: ar }];
    for (let q = i - 1; q >= Math.max(2, i - 25); q--) { if (lo(q) <= lo(q - 1) && lo(q) <= lo(q - 2) && lo(q) <= lo(q + 1) && lo(q) <= lo(q + 2) && lo(q) - sup <= 3 * a && lo(q) > sup) { ev.unshift({ k: 'PS', i: q }); break; } }
    let st = -1; for (let q = ar + 2; q < n; q++) { if (lo(q) <= sup + 0.5 * a) { st = q; break; } if (cl(q) > res + 0.3 * a) break; } if (st > 0) ev.push({ k: 'ST', i: st });
    let sp = -1; if (st > 0) for (let q = st + 1; q < n; q++) { if (cl(q) > res + 0.3 * a) break; if (lo(q) < sup - 0.1 * a && lo(q) > sup - 1.5 * a) { const back = [q, q + 1, q + 2].some(k => k < n && cl(k) > sup); if (back && (sp < 0 || lo(q) < lo(sp))) sp = q; } }
    if (sp > 0) ev.push({ k: 'SPRING', i: sp });
    let lps = -1, sos = -1; const from = sp > 0 ? sp : st > 0 ? st : -1;
    if (from > 0) { for (let q = from + 2; q < n - 2; q++) { if (lo(q) <= lo(q - 1) && lo(q) <= lo(q - 2) && lo(q) <= lo(q + 1) && lo(q) <= lo(q + 2) && lo(q) > (sp > 0 ? lo(sp) : sup) && lo(q) > sup - 0.2 * a) lps = q; }
    }
    { const f2 = from > 0 ? from : ar; for (let q = f2 + 1; q < n; q++) if (cl(q) > res + 0.1 * a) { sos = q; break; } }
    if (lps > 0) ev.push({ k: 'LPS', i: lps }); if (sos > 0) ev.push({ k: 'SOS', i: sos });
    let phase = 'A'; if (st > 0 && n - 1 - st >= 3) phase = 'B'; if (sp > 0) phase = 'C'; if (sp > 0 && (lps > sp || sos > 0)) phase = 'D'; if (sos < 0 && sp < 0 && lps > 0 && st > 0) phase = 'B'; if (sos > 0 && phase < 'D') phase = 'D';
    if (sos > 0) { let held = true; for (let q = sos; q < n; q++) if (cl(q) < res - 0.25 * a) { held = false; break; } if (held && cl(n - 1) > res + 0.5 * a && n - 1 - sos >= 2) phase = 'E'; }
    found.push({ i0: i, sup, res, h, ev: ev.sort((x, y) => x.i - y.i), phase, a });
  }
  return found.length ? found[found.length - 1] : null;   // the OLDEST live range = the big structure (a later low inside it is its ST / Spring, not a new range)
}
function detect(cs0, tf, now, ms) {
  if (!cs0 || cs0.length < 80) return null;
  const cs = cs0.filter(c => c && isFinite(c.h) && c.t + ms <= now).slice(-320); if (cs.length < 80) return null;
  const A = atrArr(cs), up = scan(cs, A, 1), dn = scan(cs, A, -1);
  const pick = up && dn ? (up.i0 >= dn.i0 ? [up, 1] : [dn, -1]) : up ? [up, 1] : dn ? [dn, -1] : null; if (!pick) return null;
  const [w, d] = pick, n = cs.length, price = cs[n - 1].c;
  const sup = d > 0 ? w.sup : -w.res, res = d > 0 ? w.res : -w.sup;   // back to real prices (support below, resistance above)
  const lab = k => d > 0 ? k : ({ PS: 'PSY', SC: 'BC', AR: 'ARD', ST: 'STD', SPRING: 'UTAD', LPS: 'LPSY', SOS: 'SOW' }[k] || k);
  const ev = w.ev.map(e => ({ k: lab(e.k), n: NAMES[lab(e.k)], t: cs[e.i].t, p: d > 0 ? (e.k === 'AR' || e.k === 'SOS' ? cs[e.i].h : cs[e.i].l) : (e.k === 'AR' || e.k === 'SOS' ? cs[e.i].l : cs[e.i].h), ago: n - 1 - e.i }));
  const target = d > 0 ? res + (res - sup) : sup - (res - sup);
  const ph = { A: d > 0 ? 'Phase A — the fall is stopping (PS, SC, AR, ST)' : 'Phase A — the rise is stopping (PSY, BC, AR, ST)', B: 'Phase B — big money building positions inside the range',
    C: d > 0 ? 'Phase C — SPRING: stops under support were taken, price came back in' : 'Phase C — UTAD: stops above resistance were taken, price came back in',
    D: d > 0 ? 'Phase D — LPS / SOS: higher lows, price pushing to leave the range up' : 'Phase D — LPSY / SOW: lower highs, price pushing to leave the range down',
    E: d > 0 ? 'Phase E — out of the range: markup' : 'Phase E — out of the range: markdown' }[w.phase];
  const pos = (price - sup) / ((res - sup) || 1);
  return { type: d > 0 ? 'ACC' : 'DIST', d, tf, phase: w.phase, phTxt: ph, sup, res, t0: cs[w.i0].t, ev, target, pos: +pos.toFixed(2),
    spring: ev.find(e => e.k === 'SPRING' || e.k === 'UTAD') || null, lps: ev.find(e => e.k === 'LPS' || e.k === 'LPSY') || null,
    note: 'Wyckoff map only — not tested yet in the deep test, never a signal on its own. The range-height level is where the move would reach IF it breaks out; the app never guesses the direction.' };
}
module.exports = { detect, NAMES };
