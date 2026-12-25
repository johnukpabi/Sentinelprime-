/* v1.9.80 🧱 ORDER BLOCKS · BULL & BEAR — own folder, own state, own section (owner Nov 18: "another top folder with order blocks
   bearish and bullish with a very very strong strict advanced winnable" + "percentage of the order blocks and grade the highest safest level").
   v1.9.94: FILLED 90%-plan orders go to 📒 Forming (every phone) + cTrader rule-trade auto-trade (extOn). Owner sees it; members only after the owner unlocks 'ob'.
   Every block gets a GRADE (A+ safest → D avoid), a STRENGTH % and "price inside %". Only A+ blocks are traded.
   Research: research/ws/obbt.js, obgrade.js, obgcheck.js, obreplay.js (2 years, 32 markets, closed candles, stop first, costs paid). */
'use strict';
const fs = require('fs'), path = require('path');
const H = 3600e3, DAY = 864e5, H4 = 4 * H;
const METALS = new Set(['XAUUSD', 'XAGUSD']);
const ema = (B, n) => { const o = []; let v; const k = 2 / (n + 1); B.forEach((b, i) => { v = i ? v + k * (b.c - v) : b.c; o.push(v); }); return o; };
const atr = (B, n) => { const o = []; let v = 0; B.forEach((b, i) => { const tr = i ? Math.max(b.h - b.l, Math.abs(b.h - B[i - 1].c), Math.abs(b.l - B[i - 1].c)) : b.h - b.l; v = i < n ? (v * i + tr) / (i + 1) : v + (tr - v) / n; o.push(v); }); return o; };
const hh = (B, i, n) => { let m = -Infinity; for (let k = Math.max(0, i - n); k < i; k++) m = Math.max(m, B[k].h); return m; };
const ll = (B, i, n) => { let m = Infinity; for (let k = Math.max(0, i - n); k < i; k++) m = Math.min(m, B[k].l); return m; };
const RULES = {
  OBA: { name: '🛡 A+ 2R lane (stopped Nov 25 · replaced by the 90% plan)', tf: '4H', test: 'live code replayed on 2 years, one trade per market at a time: 60 trades · 48.3% won · +22.9R · PF 1.69 · worst drop −7.5R · both years in profit (+8.0R / +14.9R) · 16 of 23 months positive · longest losing run 6 · about 1 trade every 2 weeks',
    how: 'Only A+ blocks are traded. A 4H candle CLOSES through the last confirmed swing (break of structure) within 10 candles, the move is at least 1 ATR from the block and leaves a Fair Value Gap. A+ also needs ALL of: (1) the move first ran the 20-candle stops (a stop hunt) — or the market is gold/silver, (2) a BIG block, at least 1.3 ATR tall, (3) the Daily trend agrees (close above/below the 50-day EMA, the 50-day EMA sloping that way and the 20-day EMA on the same side). BUY LIMIT at the top of a bullish block / SELL LIMIT at the bottom of a bearish block, stop 0.1 ATR beyond the other side, target 2R (3R for gold/silver blocks without a stop hunt). Removed if price runs to the target first or there is no fill within 12 four-hour candles. Max hold 60 four-hour candles.' },
  OBW: { name: '🎯 90% plan · 💪 very strong A+ block', tf: '4H', test: 'live code replay, 2 years: 36 trades · 94.4% won · +0.8R (wins are tiny) · 2 losses · both years in profit (v1.9.93 all A+: 50 trades · 90% · −0.3R)',
    how: '💪 VERY STRONG blocks only: A+ (stop hunt first, big block, Daily trend agrees) AND on the good side of the range (buy in the cheaper half / sell in the dearer half) OR the break candle is a strong push of at least 1 ATR. Plan: stop 1.5× further away, target only 0.2× the normal risk. Removed if price runs to the normal 2R target first or no fill in 12 four-hour candles. Wins about 9 in 10, but each win is about 0.1R and ONE loss costs about 1R (wipes about 9 wins).' },
  OBHW: { name: '🎯 90% plan · gold/silver block', tf: '4H', test: 'gold + silver: 29 trades · 100% won in the replay (96.4% in the first test) · only +3.9R · one loss wipes out about 6 wins · small sample, so the real win rate can be lower',
    how: 'Gold and silver order blocks (any Daily trend), same limit entry at the block, different plan: stop 2× further away, target only 0.3× the normal risk. The order is removed if price runs to the normal 2R target first. Wins very often, but each win is tiny and ONE loss wipes about 6 wins. Separate record.' }
};
const GRADES = [{"g": "A+", "label": "🛡 SAFEST", "n": 67, "win": 49, "R": 32.3, "avg": 0.48, "pf": 1.91, "y1": 11, "y2": 21.3}, {"g": "A", "label": "💪 STRONG", "n": 73, "win": 44, "R": 14.3, "avg": 0.2, "pf": 1.34, "y1": 15.8, "y2": -1.5}, {"g": "B", "label": "⚖ AVERAGE", "n": 304, "win": 33, "R": -36.5, "avg": -0.12, "pf": 0.83, "y1": -2.5, "y2": -34}, {"g": "C", "label": "⚠ WEAK", "n": 209, "win": 25, "R": -76.6, "avg": -0.37, "pf": 0.56, "y1": -47, "y2": -29.6}, {"g": "D", "label": "⛔ AVOID", "n": 91, "win": 16, "R": -56.9, "avg": -0.63, "pf": 0.33, "y1": -35.2, "y2": -21.7}];   // every 4H block of 2 years graded by this code and traded on its own (2R, costs paid)
const TEST = [
  'Test: OANDA (forex, metals, oil) + OKX (BTC, ETH) 4H candles, Nov 2024 → Nov 2026 (2 years), 32 app markets, closed candles only, swings confirmed only after their candles closed, limit fill, stop checked first, spread + slippage paid.',
  'Grades: 744 order blocks, each traded on its own. A+ 67 · 49% won · +32.3R | A 73 · 44% · +14.3R | B 304 · 33% · −36.5R | C 209 · 25% · −76.6R | D 91 · 16% · −56.9R. All blocks together LOST (−123R): only A+ is traded.',
  'Each strength point helped in both years on its own: stop hunt first, big block (≥1.3 ATR), Daily trend agrees, strong volume, good side of the range. For blocks WITH a stop hunt, volume and range side added nothing, so A+ does not use them.',
  'A+ lane (live code, one trade per market at a time): 60 trades · 48.3% won · +22.9R · PF 1.69 · worst drop −7.5R · both years in profit. Every nearby block-size rule (1.0 to 1.7 ATR) was also profitable.',
  'Old version (gold lane + sweep lane): 95 trades · +27.0R · PF 1.47. A+ makes a little less in total but each trade is stronger (PF 1.69 vs 1.47, 48% vs 43% won) with fewer losing trades.',
  '🎯 90% PLAN v1.9.94 (💪 very strong A+ + gold/silver plan, live code replay): 65 trades · 96.9% won · +4.8R · PF 3.29 · worst drop −1.8R · 2 losses (CHFJPY, GBPUSD) · both years in profit (+2.0R / +2.8R). Before (all A+): 79 · 93.7% · +3.6R · PF 1.87 · 5 losses. Also tested and REJECTED (made it weaker): London/New York-only blocks, Daily 200-EMA filter, waiting for a 1H confirmation candle after the tap (win rate fell to 64–71%). Wins are tiny (about 0.1R each) and a loss is about −1R, so the profit is small: about +4.6% in 2 years at 1% risk. The A+ lane (48% won) made +22.9R.',
  'Honest notes: about 1 in 2 A+ lane trades still loses — the profit comes from 2R winners. Gold inside A+ was only 11 trades. Rules were picked from the same 2 years, so this stays an owner test until it proves itself live. Past results do not guarantee future results.'];
module.exports = function (o) {
  const FILE = path.join(o.dataDir, 'ob-state.json'), log = o.log || (() => {}), M = o.data, MK = o.syms || [], NAMES = o.names || {};
  let S = { v: 2, open: [], pend: [], closed: [], last: {}, scanAt: 0, err: null, seq: 0, map: {}, ok: 0 };
  try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (j && j.v === 2) S = Object.assign(S, j); } catch (e) { }
  const RX = w => !/stop loss|^SL$|target|^TP|break.?even|stopped at entry/i.test(w || '');   /* v1.9.99 owner 25 Nov: a signal that drops by an EXIT RULE (time / candle / event, not SL or TP) is DELETED from the board + record */
  { const n0 = S.closed.length; S.closed = S.closed.filter(x => x.st !== 'closed' || !RX(x.why2)); if (S.closed.length < n0) { try { fs.writeFileSync(FILE, JSON.stringify(S)); } catch (e) { } (o.log || console.log)('[OB] 🗑 deleted ' + (n0 - S.closed.length) + ' rule-exit signals from the board'); } }
  /* v1.9.93 owner Nov 25 "Make them win 90%": ONE 🎯 90% plan per block (gold/silver → OBHW, other A+ → OBW). The 2R A+ lane (OBA) stops.
     Waiting duplicates are removed quietly (no alerts). */
  S.pend = S.pend.filter(x => x.rule !== 'OBA' && !(x.rule === 'OBW' && S.pend.some(y => y.rule === 'OBHW' && y.sym === x.sym && Math.abs(y.entry - x.entry) < 1e-9)));
  let saveT = null; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(S)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { log('[OB] save ' + e.message); } }, 400); };
  const dpOf = p => p >= 1000 ? 2 : p >= 100 ? 3 : p >= 10 ? 4 : 5, fx = (v, ref) => (+v).toFixed(dpOf(ref || v));
  const emit = (k, s) => { try { o.onSignal && o.onSignal(k, s, RULES[s.rule]); } catch (e) { } };
  const busy = (rule, sym) => S.open.some(x => x.rule === rule && x.sym === sym) || S.pend.some(x => x.rule === rule && x.sym === sym);
  function bias(d1, tc, mode) {   // last CLOSED daily candle at time tc (same as the test: 50-EMA slope AND 20/50 EMA stack)
    if (mode === 'none') return 9;
    const D = d1.filter(b => b.t + DAY <= tc); const k = D.length - 1; if (k < 60) return 0;
    const e50 = ema(D, 50), e20 = ema(D, 20), c = D[k].c;
    const a = c > e50[k] && e50[k] > e50[k - 3] ? 1 : c < e50[k] && e50[k] < e50[k - 3] ? -1 : 0;
    const b = c > e50[k] && e20[k] > e50[k] ? 1 : c < e50[k] && e20[k] < e50[k] ? -1 : 0;
    return a === b ? a : 0; }
  function lastSwing(B, i, n, hi) { for (let j = i - n; j >= Math.max(n, i - 120); j--) { let ok = true;
      for (let k = 1; k <= n && ok; k++) ok = hi ? B[j].h > B[j - k].h && B[j].h >= B[j + k].h : B[j].l < B[j - k].l && B[j].l <= B[j + k].l;
      if (ok) return j; } return -1; }
  /** the order block (if any) created by candle i: break of structure + displacement + FVG + impulsive leg (exactly the test rules) */
  function blockAt(B, A, i) { const at = A[i]; if (!(at > 0) || i < 130) return null;
    for (const dir of [1, -1]) {
      const sw = lastSwing(B, i - 1, 3, dir > 0); if (sw < 0) continue; const lvl = dir > 0 ? B[sw].h : B[sw].l;
      if (!(dir > 0 ? B[i].c > lvl && B[i - 1].c <= lvl : B[i].c < lvl && B[i - 1].c >= lvl)) continue;
      let m = sw; for (let k = sw; k <= i; k++) if (dir > 0 ? B[k].l < B[m].l : B[k].h > B[m].h) m = k;
      let j = -1; for (let k = m; k >= Math.max(m - 3, 1); k--) if (dir > 0 ? B[k].c < B[k].o : B[k].c > B[k].o) { j = k; break; }
      if (j < 0) continue;
      const hi = dir > 0 ? B[j].h : Math.max(B[j].h, B[m].h), lo = dir > 0 ? Math.min(B[j].l, B[m].l) : B[j].l;
      if (dir > 0 ? (B[i].c - hi) < at : (lo - B[i].c) < at) continue;
      let f = false; for (let k = j + 2; k <= i && !f; k++) f = dir > 0 ? B[k].l > B[k - 2].h : B[k].h < B[k - 2].l; if (!f) continue;
      if (i - m > 10) continue;
      const sweep = dir > 0 ? B[m].l < ll(B, m, 20) : B[m].h > hh(B, m, 20);
      return { dir, hi, lo, j, m, i, sweep, lvl, at }; }
    return null; }
  /** STRENGTH of a block (all known when the break candle closes). Each point was checked on 742 blocks over 2 years and helped in BOTH years:
      sweep = the move first took the 20-candle stops · big = block at least 1.3 ATR tall · trend = Daily trend agrees ·
      vol = the block candle traded at least its 20-candle average volume · zone = buy blocks in the cheaper half / sell blocks in the dearer half of the 100-candle range */
  function featOf(B, A, z, d1, sym) { const i = z.i, at = z.at, tc = B[i].t + H4; let vs = 0, vn = 0; for (let k = Math.max(0, z.j - 20); k < z.j; k++) { vs += B[k].v || 0; vn++; }
    const rh = hh(B, i + 1, 100), rl = ll(B, i + 1, 100), pos = ((z.dir > 0 ? z.hi : z.lo) - rl) / ((rh - rl) || 1);
    return { sweep: !!z.sweep, size: (z.hi - z.lo) / at, big: (z.hi - z.lo) / at >= 1.3, trend: bias(d1, tc, 'both') === z.dir, vol: vn && vs > 0 ? (B[z.j].v || 0) / (vs / vn) >= 1 : false,
      zone: (z.dir > 0 ? pos : 1 - pos) < 0.5, metal: METALS.has(sym), disp: Math.abs(B[i].c - B[i].o) / at }; }
  function grade(f) { const q3 = (f.big ? 1 : 0) + (f.vol ? 1 : 0) + (f.zone ? 1 : 0);
    const g = (f.sweep || f.metal) && f.big && f.trend ? 'A+' : !f.sweep && q3 === 3 ? 'A' : (f.sweep && !(f.trend && !f.big)) || (!f.sweep && q3 === 2) ? 'B' : (!f.sweep && q3 === 0) ? 'D' : 'C';
    const pts = (f.sweep ? 25 : 0) + (f.big ? 20 : 0) + (f.trend ? 20 : 0) + (f.vol ? 10 : 0) + (f.zone ? 10 : 0) + (f.metal ? 5 : 0) + (f.size >= 1.8 ? 10 : 0);
    const band = { 'A+': [85, 100], A: [70, 84], B: [50, 69], C: [30, 49], D: [10, 29] }[g], pct = Math.round(band[0] + (band[1] - band[0]) * Math.min(1, pts / 100));
    const why = []; if (f.sweep) why.push('💧 stop hunt first'); if (f.big) why.push('📏 big block'); if (f.trend) why.push('📈 Daily trend agrees'); else why.push('⚠ against / no Daily trend'); if (f.vol) why.push('📊 strong volume'); if (f.zone) why.push('🏷 good side of the range'); if (f.metal) why.push('🥇 gold/silver'); if (f.disp >= 1) why.push('💥 strong push (break candle ≥1 ATR)');
    return { g, pct, why, vs: g === 'A+' && (!!f.zone || f.disp >= 1) }; }   /* v1.9.94 💪 VERY STRONG = A+ AND (good side of the range OR break candle ≥ 1 ATR) */
  function orderFor(rule, sym, z, B, d1) { const i = z.i, dir = z.dir, at = z.at, tclose = B[i].t + H4;
    const mode = rule === 'OBHW' ? 'none' : 'both'; const bs = bias(d1, tclose, mode); if (bs !== 9 && bs !== dir) return null;
    const entry = dir > 0 ? z.hi : z.lo, sl0 = dir > 0 ? z.lo - 0.1 * at : z.hi + 0.1 * at, risk = Math.abs(entry - sl0);
    if (!(risk >= 0.25 * at && risk <= 3 * at)) return null;
    if ((rule === 'OBA' || rule === 'OBW') && z.gr && z.gr.g !== 'A+') return null;
    const k = rule === 'OBA' ? (z.sweep ? 2 : 3) : 2, tpC = entry + dir * (rule === 'OBW' ? 2 : k) * risk;
    const sl = rule === 'OBHW' ? entry - dir * 2 * risk : rule === 'OBW' ? entry - dir * 1.5 * risk : sl0, tp = rule === 'OBHW' ? entry + dir * 0.3 * risk : rule === 'OBW' ? entry + dir * 0.2 * risk : tpC;
    const kind = dir > 0 ? 'bullish' : 'bearish', zt = fx(z.lo, entry) + '–' + fx(z.hi, entry);
    const why = rule === 'OBA' ? `🛡 A+ ${kind} order block ${zt} · strength ${z.gr ? z.gr.pct : '—'}% · ${z.sweep ? 'price first ran the 20-candle ' + (dir > 0 ? 'lows' : 'highs') + ' (stop hunt), then' : 'gold/silver block:'} broke structure through ${fx(z.lvl, entry)} with a strong move + Fair Value Gap · big block (${(z.f ? z.f.size : 0).toFixed(1)} ATR) · Daily trend agrees · limit at the block · ${k}R`
      : rule === 'OBS' ? `4H ${kind} order block ${zt} · price first ran the 20-candle ${dir > 0 ? 'lows' : 'highs'} (stop hunt), then broke structure through ${fx(z.lvl, entry)} with a strong move and a Fair Value Gap · Daily trend agrees · limit at the block · 2R`
      : rule === 'OBG' ? `4H ${kind} order block ${zt} behind a break of structure through ${fx(z.lvl, entry)} (strong move + Fair Value Gap) · Daily trend agrees · limit at the block · 3R`
      : rule === 'OBW' ? `🎯 90% plan on an A+ ${kind} order block ${zt} · strength ${z.gr ? z.gr.pct : '—'}% · stop 1.5× wider, quick target 0.2× · removed if price reaches the normal 2R target first`
      : `4H ${kind} order block ${zt} · HIGH-WIN plan: stop 2× wider, quick target 0.3× · removed if price reaches the normal 2R target first`;
    return { rule, sym, side: dir, entry, sl, tp, tpC, zone: [z.lo, z.hi], why, grade: z.gr ? z.gr.g : null, pct: z.gr ? z.gr.pct : null, pts: z.gr ? z.gr.why : null }; }
  // walk pending + open orders on 1H candles (fill at the limit, stop first, same-hour fill + stop = loss, target never on the fill hour)
  function close(s, px, why, t) { const cost = M.costOf(s.sym, s.entry), R0 = Math.abs(s.entry - s.sl);
    s.exit = px; s.end = t; s.st = 'closed'; s.why2 = why; s.r = +(((px - s.entry) * s.side - cost) / R0).toFixed(2);
    S.open = S.open.filter(x => x !== s); if (RX(s.why2)) s.del = true; else { S.closed.unshift(s); S.closed = S.closed.slice(0, 400); } log('[OB] closed ' + s.id + ' ' + s.r + 'R'); emit('close', s); save(); }
  function walk(h1, sym) {
    for (const s of S.pend.filter(x => x.sym === sym)) { let done = false;
      for (const b of h1) { const end = b.t + H; if (end <= (s.chk || s.bar)) continue; s.chk = end;
        if (s.side > 0 ? b.h >= s.tpC : b.l <= s.tpC) { s.st = 'cancelled'; s.why2 = 'price ran to the target without coming back to the block — no trade'; done = true; break; }
        if (s.side > 0 ? b.l <= s.entry : b.h >= s.entry) { s.st = 'open'; s.filled = end; s.until = end + 60 * H4; s.nb2 = 0; s.now = h1[h1.length - 1].c; s.px = s.now; s.late = true; S.open.push(s); done = true; log('[OB] filled ' + s.id); emit('open', s);
          if (s.side > 0 ? b.l <= s.sl : b.h >= s.sl) close(s, s.sl, 'stop loss (same hour as the fill)', end); break; }
        s.nb = (s.nb || 0) + 1; if (s.nb >= 48) { s.st = 'cancelled'; s.why2 = 'not filled within 12 four-hour candles (48 market hours) — order removed'; done = true; break; } }   // counted in candles, like the test (weekends do not count)
      if (done) { S.pend = S.pend.filter(x => x !== s); if (s.st === 'cancelled') { S.closed.unshift(s); S.closed = S.closed.slice(0, 400); emit('cancel', s); } save(); } }
    for (const s of S.open.filter(x => x.sym === sym)) { for (const b of h1) { const end = b.t + H; if (end <= (s.chk || s.filled)) continue; s.chk = end; s.now = b.c;
        if (s.side > 0 ? b.l <= s.sl : b.h >= s.sl) { close(s, s.sl, end === s.fillH ? 'stop loss (same hour as the fill)' : 'stop loss', end); break; }
        if (end === s.fillH) continue;   /* v1.9.94 live fill: target never on the fill hour (the low/high before the fill does not count) */
        if (s.side > 0 ? b.h >= s.tp : b.l <= s.tp) { close(s, s.tp, 'target reached', end); break; }
        s.nb2 = (s.nb2 || 0) + 1; if (s.nb2 >= 240) { close(s, b.c, 'time limit (60 four-hour candles)', end); break; } } } }
  // map: fresh (untouched since the break) blocks from the last 30 candles, for the picture — display only
  function mapOf(sym, B, A, d1, px) { const out = []; const n = B.length;
    for (let i = Math.max(140, n - 30); i < n; i++) { const z = blockAt(B, A, i); if (!z || z.skip) continue; let touched = false;
      for (let k = i + 1; k < n && !touched; k++) touched = z.dir > 0 ? B[k].l <= z.hi : B[k].h >= z.lo;
      const broken = B.slice(i + 1).some(b => z.dir > 0 ? b.c < z.lo : b.c > z.hi); if (broken) continue; if (out.some(x => x.t === B[z.j].t && x.d === z.dir)) continue;
      let deep = 0; for (let k = i + 1; k < n; k++) deep = Math.max(deep, z.dir > 0 ? (z.hi - B[k].l) / ((z.hi - z.lo) || 1) : (B[k].h - z.lo) / ((z.hi - z.lo) || 1));
      const f = featOf(B, A, z, d1, sym), gr = grade(f), now = z.dir > 0 ? (z.hi - px) / ((z.hi - z.lo) || 1) : (px - z.lo) / ((z.hi - z.lo) || 1);
      out.push({ d: z.dir, lo: z.lo, hi: z.hi, sweep: z.sweep, touched, t: B[z.j].t, age: n - 1 - i, g: gr.g, pct: gr.pct, why: gr.why, vs: !!gr.vs, size: +f.size.toFixed(2),
        inPct: Math.round(100 * Math.max(0, Math.min(1, now))), deepPct: Math.round(100 * Math.max(0, Math.min(1, deep))), away: now < 0 ? +(-now * (z.hi - z.lo) / z.at).toFixed(2) : 0 }); }
    const dT = bias(d1, Date.now(), 'both');
    const bl = out.slice(-4).reverse(), GR = { 'A+': 5, A: 4, B: 3, C: 2, D: 1 }, best = bl.slice().sort((a, b) => (GR[b.g] - GR[a.g]) || (b.pct - a.pct) || (a.away - b.away))[0] || null;
    if (best) best.safest = true; return { sym, name: NAMES[sym] || null, px, dp: dpOf(px), dTrend: dT, blocks: bl, best: best ? best.g : null, at: Date.now() }; }
  let scanning = false;
  async function scan(full) { if (scanning) return; scanning = true; let ok = 0;
    try { for (const sym of MK) { try {
          const need = full || !S.map[sym] || Date.now() - (S.map[sym].at || 0) > 230 * 60e3 || S.pend.some(x => x.sym === sym) || S.open.some(x => x.sym === sym);
          const h4 = await M.candles(sym, 'h4', 260), d1 = await M.candles(sym, 'd1', 120); if (h4.length < 150 || d1.length < 70) continue; ok++;
          if (S.pend.some(x => x.sym === sym) || S.open.some(x => x.sym === sym)) walk(await M.candles(sym, 'h1', 120), sym);
          const A = atr(h4, 14), i = h4.length - 1, tclose = h4[i].t + H4;
          if (S.last[sym] !== h4[i].t && Date.now() - tclose < 3 * H && (!o.allow || o.allow.includes(sym))) { S.last[sym] = h4[i].t;   /* v2.0.12 📂 new orders only where the 90% plan was strong (2016→2026 replay) */
            const z = blockAt(h4, A, i);
            if (z && !z.skip) { z.f = featOf(h4, A, z, d1, sym); z.gr = grade(z.f); const lanes = METALS.has(sym) ? ['OBHW'] : z.gr.vs ? ['OBW'] : [];   /* v1.9.93 one 90% plan per block · v1.9.94 other markets: 💪 VERY STRONG A+ only */
              for (const rule of lanes) { if (busy(rule, sym)) continue;
                const sig = orderFor(rule, sym, z, h4, d1); if (!sig) continue;
                const px0 = h4[i].c, f = z.f || {};   /* v1.9.95 pro desk: placement price, ATR, distance, strength checklist */
                const s = Object.assign(sig, { id: 'B' + (++S.seq) + '-' + rule + '-' + sym, name: NAMES[sym] || null, t: Date.now(), bar: tclose, exp: tclose + 12 * H4, dp: dpOf(sig.entry), st: 'pending',
                  px0, now: px0, atr: +z.at.toPrecision(5), dist0: +(Math.abs(px0 - sig.entry) / z.at).toFixed(2), vs: !!(z.gr && z.gr.vs),
                  chk: { bos: true, fvg: true, fresh: true, sweep: !!f.sweep, big: !!f.big, trend: !!f.trend, vol: !!f.vol, zone: !!f.zone, push: (f.disp || 0) >= 1, metal: !!f.metal },
                  rr: +(Math.abs(sig.tp - sig.entry) / Math.abs(sig.entry - sig.sl)).toFixed(2) });
                S.pend.push(s); save(); log('[OB] pending ' + s.id); emit('forming', s); } } }
          if (need) S.map[sym] = mapOf(sym, h4, A, d1, h4[i].c);
          await new Promise(r => setTimeout(r, 200)); } catch (e) { S.err = sym + ': ' + e.message; } }
      S.ok = ok; S.scanAt = Date.now(); if (ok === MK.length) S.err = null; save();
    } finally { scanning = false; } }
  async function watch() { for (const s of S.open) { try { const p = await M.price(s.sym); if (p) s.now = p; } catch (e) { } } }
  /* v1.9.94 owner Nov 25 "Real signals to everyone + auto-trade": fills are caught on the LIVE price every minute (not up to ~1.5 h late on the hourly
     candle walk), so the 📒 Forming signal + cTrader order go out at the block price. Fill hour: stop counts, target does not (same as the test). */
  let lw = false;
  async function liveFill() { if (lw || !S.pend.length) return; lw = true;
    try { for (const s of S.pend.slice()) { try { const p = await M.price(s.sym); if (!(p > 0)) continue; const now = Date.now();
          if (s.st !== 'pending' || !S.pend.includes(s) || now > (s.exp || 0) + 2 * H4) continue;   // already handled by the hourly walk / stale
          s.now = p; s.nowAt = now; if (s.px0 == null) s.px0 = p;   // orders placed before v1.9.95: progress counted from the first live price seen
          if (s.side > 0 ? p > s.entry : p < s.entry) {   /* v1.9.95 🔔 GET READY: price has covered 75% of the way from where the order was placed to the entry */
            const d0 = s.px0 != null ? Math.abs(s.px0 - s.entry) : 0, left = Math.abs(p - s.entry); s.prog = d0 > 0 ? Math.max(0, Math.min(1, 1 - left / d0)) : null;
            if (!s.nearSent && d0 > 0 && left <= 0.25 * d0) { s.nearSent = now; save(); emit('near', s); }
            continue; }
          const hs = Math.floor(now / H) * H; S.pend = S.pend.filter(x => x !== s);
          Object.assign(s, { st: 'open', filled: now, fillH: hs + H, chk: hs, until: now + 60 * H4, nb2: 0, now: p, px: p, live: true });
          S.open.push(s); log('[OB] filled LIVE ' + s.id + ' @ ' + p); emit('open', s); save(); } catch (e) { } } } finally { lw = false; } }
  const timers = [];
  function start() { // runs ~37 min after each hour (staggered away from the other desks to keep CPU low); a new block can only appear after a 4H close
    const tick = () => { const now = Date.now(), cur = Math.floor(now / H) * H; if (!scanning && (now - S.scanAt > 70 * 60e3 || (cur > S.scanAt && now - cur > 37 * 60e3))) scan(false); };
    const a = setInterval(() => { tick(); liveFill(); }, 60e3), b = setInterval(() => { if (S.open.length) watch(); }, 300e3), c = setTimeout(() => scan(true), 150e3); [a, b, c].forEach(x => x.unref && x.unref()); timers.push(a, b, c);
    log('[OB] 🧱 Order Block desk started (' + MK.length + ' markets · 4H · 🎯 one 90% plan per block)'); }
  function stop() { timers.forEach(x => { clearInterval(x); clearTimeout(x); }); }
  /* v1.9.95 fill chance from the 2-year test (293 live-lane orders): placed 1–1.5 ATR away 47% filled · 1.5–2 ATR 27% · 2–3 ATR 9% · 3+ ATR 3% */
  const fillPct = (s) => { if (!(s.atr > 0) || s.now == null) return null; const d = Math.abs(s.now - s.entry) / s.atr; return d < 0.5 ? 75 : d < 1 ? 60 : d < 1.5 ? 47 : d < 2 ? 27 : d < 3 ? 9 : 3; };
  function payload(owner) { const IN = x => !o.sec || !x || o.sec().has(x.sym), SC = S.closed.filter(IN), SO = S.open.filter(IN), SP = (S.pend || []).filter(IN);   /* v2.0.15 📂 owner: delete everything that is not in this folder's section */
    const done = SC.filter(x => x.st === 'closed'), rec = X => { const n = X.length, w = X.filter(x => x.r > 0).length; return { n, w, win: n ? Math.round(100 * w / n) : null, r: +X.reduce((a, x) => a + (x.r || 0), 0).toFixed(2) }; };
    const rNow = s => s.now != null ? +((s.side * (s.now - s.entry)) / Math.abs(s.entry - s.sl)).toFixed(2) : null;
    const GR = { 'A+': 5, A: 4, B: 3, C: 2, D: 1 }; const mp = MK.map(k => S.map[k]).filter(Boolean).sort((a, b) => ((GR[b.best] || 0) - (GR[a.best] || 0)) || (b.blocks.length - a.blocks.length));
    return { at: Date.now(), scanAt: S.scanAt, err: owner ? S.err : null, ok: S.ok, markets: MK.length, rules: Object.keys(RULES).filter(k => k !== 'OBA').map(k => ({ id: k, ...RULES[k], test: owner ? RULES[k].test : null })),
      open: SO.map(s => ({ ...s, rNow: rNow(s) })), pending: SP.map(s => ({ ...s, fillPct: fillPct(s), distAtr: s.atr > 0 && s.now != null ? +(Math.abs(s.now - s.entry) / s.atr).toFixed(2) : null })), closed: SC.slice(0, 60),
      stats: { all: rec(done.filter(x => x.rule === 'OBW' || x.rule === 'OBHW')), OBA: rec(done.filter(x => x.rule === 'OBA')), OBW: rec(done.filter(x => x.rule === 'OBW')), OBHW: rec(done.filter(x => x.rule === 'OBHW')), HW90: rec(done.filter(x => x.rule === 'OBW' || x.rule === 'OBHW')), cancelled: SC.filter(x => x.st === 'cancelled').length },
      map: o.allow ? mp.filter(m => o.allow.includes(m.sym)) : mp, safest: safest(o.allow ? mp.filter(m => o.allow.includes(m.sym)) : mp), syms: o.allow || MK, grades: owner ? GRADES : GRADES.map(x => ({ g: x.g, label: x.label })), test: owner ? TEST : null }; }
  function safest(mp) { const GR = { 'A+': 5, A: 4, B: 3, C: 2, D: 1 }; const all = []; for (const m of mp) for (const b of m.blocks || []) all.push({ ...b, sym: m.sym, name: m.name, px: m.px, dp: m.dp, dTrend: m.dTrend });
    return all.sort((a, b) => (GR[b.g] - GR[a.g]) || (b.pct - a.pct) || (a.away - b.away)).slice(0, 3); }
  return { start, stop, scan, payload, RULES, _S: () => S, _t: { blockAt, orderFor, walk, mapOf, bias, featOf, grade } };
};
