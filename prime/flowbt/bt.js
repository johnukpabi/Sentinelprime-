// Money Flow signal back-test — replays Prime's live FLOW TEST rules (lib/flow.js scan/track) on past data.
// Inputs: data/m5_*.json [t,o,h,l,c,v,spread], data/pb_*.json [t, buy%], data/cot.json (CFTC rows).
// Same scoring as live: big money (CFTC 1-year gauge + weekly change) 0.4 · crowd (OANDA, opposite) 0.3 · pressure (5m candles) 0.3.
// Not replayable: red-news block (live skips news windows) → live will give slightly FEWER signals than this.
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, 'data');
const SYMS = 'EURUSD GBPUSD USDJPY AUDUSD USDCAD USDCHF NZDUSD EURGBP EURJPY GBPJPY AUDJPY CADJPY CHFJPY NZDJPY EURAUD EURCAD EURCHF EURNZD GBPAUD GBPCAD GBPCHF GBPNZD AUDCAD AUDCHF AUDNZD NZDCAD NZDCHF CADCHF XAUUSD XAGUSD'.split(' ');
const COT = { EUR: '099741', GBP: '096742', JPY: '097741', CHF: '092741', CAD: '090741', AUD: '232741', NZD: '112741', XAU: '088691', XAG: '084691', USD: '098662' };
const M5 = 300e3, M15 = 900e3, H1 = 3600e3;
const clamp = v => Math.max(-100, Math.min(100, v));
const START = Date.parse(process.env.START || '2026-09-01T00:00:00Z');

// ── CFTC: score per currency at time t (report usable from Friday 21:00 UTC of its week)
const rows = JSON.parse(fs.readFileSync(path.join(DIR, 'cot.json')));
const byCode = {}; for (const r of rows) (byCode[r.cftc_contract_market_code] = byCode[r.cftc_contract_market_code] || []).push(r);
for (const k in byCode) byCode[k].sort((a, b) => String(a.report_date_as_yyyy_mm_dd).localeCompare(String(b.report_date_as_yyyy_mm_dd)));
const cotMemo = {};
function cotSc(c, t) {
  const code = COT[c]; const R = byCode[code]; if (!R) return null;
  let k = -1; for (let i = 0; i < R.length; i++) { const rel = Date.parse(String(R[i].report_date_as_yyyy_mm_dd).slice(0, 10) + 'T21:00:00Z') + 3 * 864e5; if (rel <= t) k = i; else break; }
  if (k < 0) return null; const key = code + ':' + k; if (cotMemo[key] != null) return cotMemo[key];
  const net = R.slice(0, k + 1).reverse().slice(0, 52).map(x => (+x.noncomm_positions_long_all || 0) - (+x.noncomm_positions_short_all || 0));
  const mn = Math.min(...net), mx = Math.max(...net), chg = net.length > 1 ? net[0] - net[1] : null;
  const chs = net.slice(0, -1).map((v, i) => Math.abs(v - net[i + 1])), big = chs.length ? Math.max(...chs) : 0;
  const idx = mx > mn ? Math.round((net[0] - mn) / (mx - mn) * 100) : 50, chgSc = chg == null || !big ? 0 : clamp(Math.round(chg / big * 100));
  return cotMemo[key] = Math.round(0.6 * (idx - 50) * 2 + 0.4 * chgSc);
}
const ema = (v, n) => { const k = 2 / (n + 1); let e = v[0]; for (let i = 1; i < v.length; i++) e = v[i] * k + e * (1 - k); return e; };
function agg(m5, tf) { const out = []; let cur = null; for (const b of m5) { const t = Math.floor(b[0] / tf) * tf; if (!cur || cur.t !== t) { if (cur) out.push(cur); cur = { t, o: b[1], h: b[2], l: b[3], c: b[4], n: 1 }; } else { cur.h = Math.max(cur.h, b[2]); cur.l = Math.min(cur.l, b[3]); cur.c = b[4]; cur.n++; } } if (cur) out.push(cur); return out; }

// ── precompute every completed 15m candle per market: flow parts, trend, sniper, stop, spread
function prep(sym) {
  const m5 = JSON.parse(fs.readFileSync(path.join(DIR, 'm5_' + sym + '.json')));
  const pb = fs.existsSync(path.join(DIR, 'pb_' + sym + '.json')) ? JSON.parse(fs.readFileSync(path.join(DIR, 'pb_' + sym + '.json'))) : [];
  const m15 = agg(m5, M15), h1 = agg(m5, H1);
  const tIdx = new Map(m5.map((b, i) => [b[0], i]));
  // pressure prefix sums
  const pB = new Float64Array(m5.length + 1), pT = new Float64Array(m5.length + 1);
  for (let i = 0; i < m5.length; i++) { const [, , h, l, c, v0] = m5[i]; const r = h - l, v = v0 > 0 ? v0 : 1, clv = r > 0 ? ((c - l) - (h - c)) / r : 0; pB[i + 1] = pB[i] + v * (1 + clv) / 2; pT[i + 1] = pT[i] + v; }
  const press = (end, n) => { const s = Math.max(0, end - n); const t = pT[end] - pT[s]; return t ? Math.round((pB[end] - pB[s]) / t * 100) : null; };
  const isMetal = /^X/.test(sym), b = sym.slice(0, 3), q = sym.slice(3, 6);
  const out = []; let hi = 0, pi = 0;
  for (let j = 12; j < m15.length; j++) {
    const cur = m15[j], prev = m15[j - 1], tClose = cur.t + M15; if (tClose < START) continue;
    if (cur.n < 3) continue;   // all three 5m parts in
    const end = tIdx.get(cur.t + 2 * M5); if (end == null) continue; const e1 = end + 1;   // m5 bars [0, e1) completed at tClose
    // crowd: latest snapshot ≤ tClose, ≤ 6 h old
    while (pi + 1 < pb.length && pb[pi + 1][0] <= tClose) pi++;
    const snap = pb[pi] && pb[pi][0] <= tClose && tClose - pb[pi][0] < 6 * H1 ? pb[pi] : null;
    const crowd = snap ? Math.round(clamp(-(snap[1] - 50) * 2.5)) : null;
    const sb = cotSc(b, tClose), sq = isMetal ? null : cotSc(q, tClose);
    const big = sb == null && sq == null ? null : Math.round(clamp(sb != null && sq != null ? (sb - sq) / 2 : sb != null ? sb : -sq));
    const b4 = press(e1, 48), b24 = press(e1, 288), pr = b4 != null && b24 != null ? Math.round(clamp(((b4 + b24) / 2 - 50) * 4)) : null;
    const parts = [[big, 0.4], [crowd, 0.3], [pr, 0.3]].filter(x => x[0] != null); const W = parts.reduce((t, x) => t + x[1], 0);
    const flow = W ? Math.round(parts.reduce((t, x) => t + x[0] * x[1], 0) / W) : null; if (flow == null) continue;
    while (hi < h1.length && h1[hi].t + H1 <= tClose) hi++;   // h1[0..hi) completed
    if (hi < 60) continue; const hs = h1.slice(Math.max(0, hi - 150), hi), hc = hs.map(x => x.c), e50 = ema(hc, 50), last = hc[hc.length - 1];
    let atr = 0; for (let k = hi - 14; k < hi; k++) atr += Math.max(h1[k].h - h1[k].l, Math.abs(h1[k].h - h1[k - 1].c), Math.abs(h1[k].l - h1[k - 1].c)); atr /= 14;
    const sw = m15.slice(j - 7, j + 1); const swLo = Math.min(...sw.map(x => x.l)), swHi = Math.max(...sw.map(x => x.h));
    const u = new Date(tClose), mm = u.getUTCHours() * 60 + u.getUTCMinutes();
    out.push({ t: tClose, i: e1, flow, big, crowd, pr, up: last > e50, dn: last < e50, atr, entry: cur.c, swLo, swHi, spr: m5[end][6] || 0,
      pbB: prev.c < prev.o, pbS: prev.c > prev.o, goB: cur.c > cur.o && cur.c > prev.o, goS: cur.c < cur.o && cur.c < prev.o, roll: mm >= 20 * 60 + 45 && mm <= 22 * 60 + 15 });
  }
  return { sym, m5, cand: out };
}

// ── run one rule set on all markets
const dayW = t => new Date(t + 3600e3).toISOString().slice(0, 10);
function run(D, R) {
  const sigs = [];
  for (const { sym, m5, cand } of D) {
    let open = null; const perDay = {}; let lastClosed = 0;
    for (const c of cand) {
      if (open && open.closeAt <= c.t) { lastClosed = open.closeAt; open = null; }
      if (open) continue;
      if (Math.abs(c.flow) < R.flowMin) continue; const d = Math.sign(c.flow);
      if (R.needBoth) { if (c.big == null || c.crowd == null || c.big * d < R.partMin || c.crowd * d < R.partMin) continue; }
      else if (c.big == null || c.big * d < R.partMin) continue;
      if (c.pr != null && c.pr * d <= -R.partMin) continue;
      if (R.trend && (d === 1 ? !c.up : !c.dn)) continue;
      if (R.sniper && !(d === 1 ? c.pbB && c.goB : c.pbS && c.goS)) continue;
      if (!R.sniper && R.momo && !(d === 1 ? c.goB : c.goS)) continue;
      if ((perDay[dayW(c.t)] || 0) >= R.maxDay) continue;
      if (lastClosed && c.t - lastClosed < R.coolH * H1) continue;
      if (c.roll && !/^X/.test(sym)) continue;
      let sl = d === 1 ? c.swLo - 0.1 * c.atr : c.swHi + 0.1 * c.atr, risk = Math.abs(c.entry - sl);
      if (risk > R.atrMax * c.atr) continue; if (risk < R.atrMin * c.atr) { risk = R.atrMin * c.atr; sl = c.entry - d * risk; }
      const costR = c.spr / risk; if (costR > R.costMax) continue;
      const tp = c.entry + d * R.tpR * risk; let res = null;
      for (let k = c.i; k < m5.length; k++) { const b = m5[k]; if (b[0] - c.t > R.expH * H1) { res = { why: 'EXP', rr: (m5[k - 1][4] - c.entry) * d / risk, at: b[0] }; break; }
        const hitSL = d === 1 ? b[3] <= sl : b[2] >= sl, hitTP = d === 1 ? b[2] >= tp : b[3] <= tp;
        if (hitSL) { res = { why: 'SL', rr: -1, at: b[0] + M5 }; break; } if (hitTP) { res = { why: 'TP', rr: R.tpR, at: b[0] + M5 }; break; } }
      if (!res) break;   // still open at the end of the data
      const s = { sym, t: c.t, d, r: res.rr - costR, why: res.why, closeAt: res.at }; sigs.push(s); open = s; perDay[dayW(c.t)] = (perDay[dayW(c.t)] || 0) + 1;
    }
  }
  sigs.sort((a, b) => a.t - b.t);
  const n = sigs.length, w = sigs.filter(s => s.r > 0).length, tp = sigs.filter(s => s.why === 'TP').length, net = sigs.reduce((t, s) => t + s.r, 0);
  let eq = 0, pk = 0, dd = 0; for (const s of sigs) { eq += s.r; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); }
  const days = new Set(); for (const c of D[0].cand) days.add(dayW(c.t)); const wd = [...days].filter(d => { const g = new Date(d + 'T12:00:00Z').getUTCDay(); return g >= 1 && g <= 5; }).length;
  const half = sigs.length ? sigs[Math.floor(n / 2)].t : 0, h1 = sigs.filter(s => s.t < half), h2 = sigs.filter(s => s.t >= half);
  const wr = a => a.length ? Math.round(a.filter(s => s.r > 0).length / a.length * 100) : null, nr = a => +a.reduce((t, s) => t + s.r, 0).toFixed(1);
  return { n, perDay: +(n / Math.max(1, wd)).toFixed(1), win: n ? Math.round(w / n * 100) : null, tpRate: n ? Math.round(tp / n * 100) : null, netR: +net.toFixed(1), avgR: n ? +(net / n).toFixed(3) : null, ddR: +dd.toFixed(1), h1: [wr(h1), nr(h1)], h2: [wr(h2), nr(h2)], sigs };
}
module.exports = { prep, run, SYMS };
if (require.main === module) {
  const t0 = Date.now(); const D = SYMS.filter(s => fs.existsSync(path.join(DIR, 'm5_' + s + '.json'))).map(prep);
  console.log('prepared', D.length, 'markets', D.reduce((t, x) => t + x.cand.length, 0), 'candles', Math.round((Date.now() - t0) / 1000) + 's');
  const LIVE = { flowMin: 35, partMin: 15, needBoth: true, trend: true, sniper: true, momo: false, atrMin: 0.6, atrMax: 2.0, tpR: 1.0, maxDay: 2, coolH: 4, expH: 24, costMax: 0.15 };
  const show = (name, R) => { const r = run(D, R); console.log(name.padEnd(44), `n=${String(r.n).padStart(4)} /day=${String(r.perDay).padStart(4)} win=${r.win}% tp=${r.tpRate}% net=${r.netR}R avg=${r.avgR}R dd=${r.ddR}R | 1st half ${r.h1[0]}% ${r.h1[1]}R · 2nd ${r.h2[0]}% ${r.h2[1]}R`); return r; };
  show('LIVE now (35/15, trend, sniper, TP 1R)', LIVE);
  const out = [];
  for (const flowMin of [20, 25, 30, 35]) for (const partMin of [10, 15]) for (const needBoth of [true, false]) for (const trend of [true, false]) for (const entry of ['sniper', 'momo', 'none'])
    for (const tpR of [0.5, 0.75, 1, 1.5]) for (const maxDay of [2, 4]) for (const coolH of [1, 4]) {
      const R = { ...LIVE, flowMin, partMin, needBoth, trend, sniper: entry === 'sniper', momo: entry === 'momo', tpR, maxDay, coolH }; const r = run(D, R); delete r.sigs;
      out.push({ R: { flowMin, partMin, needBoth, trend, entry, tpR, maxDay, coolH }, ...r });
    }
  fs.writeFileSync(path.join(__dirname, 'grid.json'), JSON.stringify(out));
  console.log('grid', out.length, 'runs', Math.round((Date.now() - t0) / 1000) + 's');
}
