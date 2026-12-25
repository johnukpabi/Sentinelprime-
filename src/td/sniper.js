/* v2.0.2 🎯 SNIPER X 90 — owner Nov 25 "I need your build to outmatch mine" → picked SNIPER X 90 (the win-rate mode).
   SAME entries as SNIPER X + ONE new entry rule: the sweep must run ≥ 0.2 ATR past the level (fake sweeps were 9 of the 17 losers).
   MANAGEMENT: stop 3× the structural stop · ½ off at 0.3× the structural risk (= +0.1R) · then the stop goes to entry + 0.15× (= +0.05R) · the rest runs to the liquidity target.
   Research (research/td/hi2.js, hi4.js, x90.js — same detect(), closed candles, stop first, costs paid, cap 3 / 2 per currency):
   2016–23 never seen 138 trades · 94.2% won · +5.1R · PF 1.63 | 2023–26 51 · 98.0% · +3.9R · PF 4.92 | all 189 · 95.2% · +9.0R · PF 2.0 · worst drop −2.5R · never 2 losses in a row.
   Head-to-head on the owner's 🧱 OB 90% plan window (Jan 2025–Oct 2026, no cap): SNIPER X 90 33 trades · 100% · +3.4R · 0 losses vs OB 90% plan 65 · 96.9% · +4.8R · 2 losses.
   Honest: an average win is +0.10R and a loss is −1R, so one loss erases about 10 wins.
   ---- v2.0.1 🎯 SNIPER X — built my way (owner Nov 25 "build it based on your full capacity … not like anything on Sentinel Prime").
   ENTRY (unchanged, validated): 4H liquidity sweep → displacement + FVG → OB ∩ FVG limit, discount/premium, target = REAL opposite liquidity (no 2R fallback).
   MANAGEMENT: ½ off at +1R, the stop moves to +0.2R (from the next candle), the rest runs to the liquidity target. Stop or target only — no time / rule exits.
   PORTFOLIO: max 3 orders/trades at once, max 2 on the same currency. SELF-CHECK: after 10+ closed trades, if the live total falls below the
   5th-percentile Monte Carlo band of the research, alerts PAUSE (paper only) until it is back inside.
   Research (research/td/sniperX.js, sniperX2.js, bands.js — same detect(), stop first, costs paid): 2016–23 never seen 181 trades · 55.2% won · +14.5R · PF 1.17 |
   2023–26 73 · 65.8% · +27.0R · PF 2.04 | all 254 · 58.3% · +41.4R · PF 1.38 · worst drop −16.2R · streak 10. 2016–18 were slightly negative (−6.4R).
   ---- v2.0.0 base: 🎯 SNIPER ENTRIES (owner Nov 25 "Combine liquidity sweeps, order blocks and FVGs for sniper entries").
   4H, 30 OANDA markets, closed candles. A setup needs ALL of:
     1. 💧 LIQUIDITY SWEEP — a candle wicks through a confirmed 4H swing low (high) ≤ 72 candles old and CLOSES back inside;
     2. ⚡ DISPLACEMENT — within 8 candles a strong candle the other way (body ≥ 0.8 ATR) that leaves a 🧲 FAIR VALUE GAP (≥ 0.1 ATR);
     3. 🧱 ORDER BLOCK — the last opposite candle between the sweep and the displacement; the entry zone = OB ∩ FVG (they must overlap);
     4. 💰 DISCOUNT / PREMIUM — BUY only below the middle of the last 60 candles' range, SELL only above it.
   Plan: LIMIT at the middle of OB∩FVG · SL beyond the sweep wick (+0.1 ATR) · TP = nearest opposite swing (liquidity) at ≥ 2R, else 2R.
   The order waits 12 candles (48 h); removed if price reaches TP first or the time runs out.
   Research (research/td/sniper4h.js · same code): never-seen 2016–23: 186 trades · 31% · +21.3R · PF 1.16 | 2023–26: 77 · 39% · +26.2R · PF 1.54.
   Every nearby setting was positive in both periods. Top-down trend filter and the 1H version LOST money → not used.
   OWNER TEST: alerts to owner + members granted 'sniper'. Not in Forming, not auto-traded. */
'use strict';
const fs = require('fs'), path = require('path');
const H = 3600e3, H4 = 4 * H;
const CC = require('../lib/chartcheck');   /* v2.0.19 📊 DM Charts / Vela indicator set (same code as the 10-yr bench) */
const P = { body: 0.8, gap: 0.1, slBuf: 0.1, minRR: 2, wait: 12, pdN: 60, K: 3, look: 8, swAge: 72, tpLook: 240, part: 0.5, partAt: 1, lock: 0.2, maxOpen: 3, maxCcy: 2, minDepth: 0.2, slx: 3, q1: 0.3, qLock: 0.15 };   // v2.0.2 X90: depth + slx/q1/qLock (× structural risk)
const CCY = s => /^XA/.test(s) ? [s.slice(0, 3), 'USD'] : /OIL/.test(s) ? ['OIL', 'USD'] : [s.slice(0, 3), s.slice(3, 6)];
const BAND = { 5: -0.75, 10: -1.16, 15: -1.17, 20: -1.13, 25: -1.24, 30: -1.18, 40: -1.04, 50: -0.81, 60: -0.77, 80: -0.26, 100: 0.26 };   // X90 research p5 of the total R after n trades (x90.js, 10,000 runs)
const MED = { 5: 0.33, 10: 0.65, 15: 0.96, 20: 1.07, 25: 1.33, 30: 1.61, 40: 1.96, 50: 2.5, 60: 2.92, 80: 3.91, 100: 4.93 };
const bandAt = (n, T) => { const ks = Object.keys(T).map(Number).sort((a, b) => a - b); let k = ks[0]; for (const x of ks) if (x <= n) k = x; return T[k]; };

function atrA(b, p = 14) { const o = new Array(b.length).fill(NaN); let a = null; for (let i = 1; i < b.length; i++) { const tr = Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c)); a = a == null ? tr : (a * (p - 1) + tr) / p; o[i] = a; } return o; }
function swingIdx(b, upto, K) { const H_ = [], L_ = []; for (let c = K + 1; c <= upto - K; c++) { let hi = true, lo = true; for (let j = c - K; j <= c + K; j++) { if (b[j].h > b[c].h) hi = false; if (b[j].l < b[c].l) lo = false; } if (hi) H_.push(c); if (lo) L_.push(c); } return { H: H_, L: L_ }; }
/** detect(b, i): setup confirmed at the close of candle i (the FVG is complete). Same rules as the research replay. */
function detect(b, i, A, done, ALL) {   // ALL = optional precomputed swingIdx(b, b.length-1) (research speed-up; same result)
  A = A || atrA(b); const j = i - 1, a = A[j]; if (!(a > 0) || i < 70) return null;
  const sw = ALL ? { H: ALL.H.filter(c => c <= i - P.K && c >= i - P.tpLook - 10), L: ALL.L.filter(c => c <= i - P.K && c >= i - P.tpLook - 10) } : swingIdx(b, i, P.K);
  for (const side of [1, -1]) {
    const disp = side > 0 ? b[j].c > b[j].o : b[j].c < b[j].o; if (!disp || Math.abs(b[j].c - b[j].o) < P.body * a) continue;
    const gapLo = side > 0 ? b[j - 1].h : b[i].h, gapHi = side > 0 ? b[i].l : b[j - 1].l; if (!(gapHi - gapLo >= P.gap * a)) continue;
    let s = -1, lvl = null, swT = null; const SW = side > 0 ? sw.L : sw.H;
    for (let x = j; x >= j - P.look && s < 0; x--) for (let q = SW.length - 1; q >= 0; q--) { const z = SW[q]; if (z + P.K >= x) continue; if (x - z > P.swAge) break;
      const lv = side > 0 ? b[z].l : b[z].h; if (side > 0 ? b[x].l < lv && b[x].c > lv : b[x].h > lv && b[x].c < lv) { s = x; lvl = lv; swT = b[z].t; break; } }
    if (s < 0) continue; const key = b[s].t + ':' + side; if (done && done.has(key)) continue;
    let ob = -1; for (let x = j - 1; x >= s; x--) if (side > 0 ? b[x].c < b[x].o : b[x].c > b[x].o) { ob = x; break; } if (ob < 0) continue;
    const lo = Math.max(b[ob].l, gapLo), hi = Math.min(b[ob].h, gapHi); if (!(hi > lo)) continue;
    const entry = (lo + hi) / 2; let ext = side > 0 ? Infinity : -Infinity; for (let x = s; x <= i; x++) ext = side > 0 ? Math.min(ext, b[x].l) : Math.max(ext, b[x].h);
    const sl = ext - side * P.slBuf * a, risk = Math.abs(entry - sl); if (risk < 0.3 * a || risk > 4 * a) continue;
    let rh = -Infinity, rl = Infinity; for (let x = Math.max(0, i - P.pdN); x <= i; x++) { rh = Math.max(rh, b[x].h); rl = Math.min(rl, b[x].l); } const mid = (rh + rl) / 2; if (side > 0 ? entry > mid : entry < mid) continue;
    const OP = side > 0 ? sw.H : sw.L; let tp = null; for (let q = OP.length - 1; q >= 0 && i - OP[q] <= P.tpLook; q--) { const p = side > 0 ? b[OP[q]].h : b[OP[q]].l; if ((p - entry) * side >= P.minRR * risk && (tp == null || (p - tp) * side < 0)) tp = p; }
    const liq = tp != null; if (!liq) continue;   // v2.1.0 real opposite liquidity only (helped in both test periods)
    return { key, side, entry, sl, tp, liq, rr: Math.abs(tp - entry) / risk, risk, atr: a, zone: [lo, hi], ob: [b[ob].l, b[ob].h], obT: b[ob].t, fvg: [gapLo, gapHi], dispT: b[j].t, sweep: { lvl, t: b[s].t, swT, ext }, mid, range: [rl, rh], barT: b[i].t };
  }
  return null;
}

module.exports = function (o) {
  const FILE = path.join(o.dataDir, 'sniper-state.json'), log = o.log || (() => {}), emit = (k, s) => { try { o.onSignal && o.onSignal(k, s); } catch (e) { log('[SNIPER] emit ' + e.message); } };
  /* v2.0.12 📂 STRONG FOLDERS: only the instruments where SNIPER X 90 was strong in the 2016→2026 replay (o.allow) · BTC/ETH via OKX 4H (o.data) */
  /* v2.0.62 owner (prop firm VeloPerps): commodities + stocks from Hyperliquid trade.xyz (o.hl, owner only) — own group P, own slots, own cost */
  const HLM = (o.hl || []).filter(m => m && m.src === 'hl'), HLS = new Set(HLM.map(m => m.sym)), isHL = s => HLS.has(s), ccy = s => isHL(s) ? ['HL:' + s] : CCY(s);
  const MK = (o.markets || []).filter(m => (m.src === 'oanda' || (o.data && m.cls === 'crypto')) && (!o.allow || o.allow.includes(m.sym))).concat(HLM.filter(m => !m.off));
  let S = { v: 1, seq: 0, pend: [], open: [], closed: [], done: [], scanAt: 0, err: null, start: Date.now(), since: Date.now() };
  try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (j && j.v === 1) S = Object.assign(S, j); } catch (e) { }
  const save = () => { try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(S)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { log('[SNIPER] save ' + e.message); } };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const base = () => process.env.OANDA_ENV === 'practice' ? 'https://api-fxpractice.oanda.com' : 'https://api-fxtrade.oanda.com';
  async function bars(m, n = 320) { if (m.src === 'hl') { const a = await hlC(m.coin, '4h', n); if (!a.length) throw new Error('no candles'); return a; }   /* v2.0.62 Hyperliquid 4H (UTC-aligned, closed = T < now) */
    if (m.src !== 'oanda') return (await o.data.candles(m.sym, 'h4', n)).map(b => ({ t: b.t, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v || 0, done: true }));   /* crypto: closed OKX 4H candles (UTC-aligned, same as the test) */
    let last = ''; for (let k = 0; k < 3; k++) { try { const r = await fetch(`${base()}/v3/instruments/${m.id}/candles?granularity=H4&price=M&count=${n}`, { headers: { Authorization: 'Bearer ' + String(process.env.OANDA_API_TOKEN || '').trim() }, signal: AbortSignal.timeout(15000) });
        if (r.ok) { const j = await r.json(); return (j.candles || []).map(x => ({ t: Date.parse(x.time), o: +x.mid.o, h: +x.mid.h, l: +x.mid.l, c: +x.mid.c, v: +x.volume || 0, done: !!x.complete })); } last = 'HTTP ' + r.status; } catch (e) { last = e.message; } await sleep(700 * (k + 1)); } throw new Error(last); }
  const CRY = new Set(MK.filter(m => m.src !== 'oanda' && m.src !== 'hl').map(m => m.sym)), HLC = Object.fromEntries(HLM.map(m => [m.sym, m.cost || 0.0015]));
  const hlC = async (coin, iv, n) => { const now = Date.now(), ms = 144e5; let last = ''; for (let k = 0; k < 3; k++) { try { const r = await fetch('https://api.hyperliquid.xyz/info', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'candleSnapshot', req: { coin, interval: iv, startTime: now - (n + 1) * ms, endTime: now } }), signal: AbortSignal.timeout(15000) });
      if (r.ok) { const a = await r.json(); return (Array.isArray(a) ? a : []).map(x => ({ t: +x.t, o: +x.o, h: +x.h, l: +x.l, c: +x.c, v: +x.v || 0, done: +x.T < Date.now() })); } last = 'HTTP ' + r.status; } catch (e) { last = e.message; } await sleep(900 * (k + 1)); } throw new Error(last); };
  const costOf = (s, px) => px * (HLC[s] != null ? HLC[s] : CRY.has(s) ? 0.0014 : /XA|OIL/.test(s) ? 0.00035 : /JPY/.test(s) ? 0.00012 : 0.0001);
  const R1 = s => Math.abs(s.entry - s.sl), left = s => s.tp1 ? 1 - P.part : 1;
  const L1 = s => s.p1 != null ? s.p1 : s.entry + s.side * P.partAt * R1(s), LK = s => s.lockLvl != null ? s.lockLvl : s.entry + s.side * P.lock * R1(s);   // X90 levels (older trades: +1R / +0.2R)
  const rr = (s, v) => +((v - s.entry) * s.side / R1(s)).toFixed(2);
  const rOf = (s, px) => +((s.tp1 ? P.part * (L1(s) - s.entry) * s.side / R1(s) : 0) + left(s) * (px - s.entry) * s.side / R1(s) - costOf(s.sym, s.entry) / R1(s)).toFixed(2);
  function check() { const L = S.closed.filter(x => x.st === 'closed' && !x.paper && x.end >= (S.since || 0)), n = L.length, tot = L.reduce((a, x) => a + (+x.r || 0), 0), lo = bandAt(n, BAND);
    let st = 0; for (const x of L) { if ((+x.r || 0) < 0) st++; else break; }   // L is newest first
    S.health = { n, r: +tot.toFixed(2), low: n >= 10 ? lo : null, med: n >= 5 ? bandAt(n, MED) : null, streak: st, streakWarn: st >= 3, state: n < 10 ? 'learning' : tot < lo ? 'outside' : st >= 3 ? 'streak' : 'normal' };
    if (st === 3) emit('streak', { why: `${st} losses in a row — the research never had more than 1 in a row (95% of shuffled runs ≤ 2)` });
    if (n >= 10 && tot < lo && !S.paused) { S.paused = { at: Date.now(), why: `live total ${tot.toFixed(1)}R after ${n} trades is below the normal range (5% worst case ${lo}R)` }; log('[SNIPER] 🛑 ' + S.paused.why); emit('paused', S.paused); }
    else if (S.paused && n >= 10 && tot >= lo) { log('[SNIPER] ▶ back inside the normal range'); emit('resumed', { why: `live total ${tot.toFixed(1)}R is back inside the normal range` }); S.paused = null; } }
  function close(s, px, why, t) { s.exit = px; s.why2 = why; s.end = t; s.st = 'closed'; s.r = rOf(s, px); S.open = S.open.filter(x => x !== s); S.closed.unshift(s); S.closed = S.closed.slice(0, 300); if (!s.paper) check(); save(); log('[SNIPER] closed ' + s.id + ' ' + s.r + 'R (' + why + ')'); emit('close', s); }
  function cancel(s, why, t) { s.st = 'cancelled'; s.why2 = why; s.end = t; S.pend = S.pend.filter(x => x !== s); S.closed.unshift(s); S.closed = S.closed.slice(0, 300); save(); emit('cancel', s); }
  /* follow one market's pending + open orders on its 4H candles (the forming candle too: high/low so far) — stop first when one candle touches both */
  function follow(m, b) { const now = Date.now();
    for (const s of S.pend.filter(x => x.sym === m.sym)) { for (const B of b.filter(x => x.t > s.barT && x.t > (s.chk || 0) - H4)) {
        if (s.side > 0 ? B.l <= s.entry : B.h >= s.entry) { s.st = 'open'; s.filled = Math.max(B.t, Math.min(now, s.t)); s.fillBar = B.t; S.pend = S.pend.filter(x => x !== s); S.open.push(s); save(); log('[SNIPER] FILLED ' + s.id); emit('open', s); break; }
        if (s.side > 0 ? B.h >= s.tp : B.l <= s.tp) { cancel(s, 'price ran to the target without coming back to the zone — no trade', B.t); break; }
        if (B.done) s.nb = (s.nb || 0) + (B.t > (s.lastB || 0) ? 1 : 0), s.lastB = Math.max(s.lastB || 0, B.t);
        if ((s.nb || 0) >= P.wait) { cancel(s, 'not filled within 12 four-hour candles (48 h) — order removed', B.t + H4); break; } }
      if (s.st === 'pending') { s.chk = now; s.now = b[b.length - 1].c; } }
    for (const s of S.open.filter(x => x.sym === m.sym)) { for (const B of b.filter(x => x.t >= (s.fillBar || 0) && x.t + H4 > (s.seenT || 0))) {
        const sl = s.beFrom && B.t >= s.beFrom ? s.slLock : s.sl, e = s.entry, lv1 = L1(s);
        if (s.side > 0 ? B.l <= sl : B.h >= sl) { close(s, sl, s.tp1 && sl === s.slLock ? 'rest stopped at +' + rr(s, s.slLock) + 'R (½ already banked at +' + rr(s, lv1) + 'R) — still a win' : 'stop loss', Math.min(now, B.t + H4)); break; }
        const ok = B.t !== s.fillBar || (B.done && (s.side > 0 ? B.c >= e : B.c <= e));   // fill candle: nothing counts unless it closed past the entry (as in the research)
        if (ok && !s.tp1 && (s.side > 0 ? B.h >= lv1 : B.l <= lv1) && (lv1 - s.tp) * s.side < 0) { s.tp1 = Math.min(now, B.t + H4); s.beFrom = B.t + H4; s.slLock = LK(s); save(); log('[SNIPER] ½ banked ' + s.id); emit('tp1', s); }
        if (ok && (s.side > 0 ? B.h >= s.tp : B.l <= s.tp)) { close(s, s.tp, 'target reached (opposite liquidity)', Math.min(now, B.t + H4)); break; }
        if (B.done) s.seenT = B.t + H4; }
      if (s.st === 'open') { s.now = b[b.length - 1].c; s.rNow = rOf(s, s.now); } } }
  let busy = false;
  async function scan() { if (busy) return; busy = true; const done = new Set(S.done), errs = [];
    const ALLM = (o.markets || []).filter(m => m.src === 'oanda' || (o.data && m.cls === 'crypto')).concat(HLM), LIST = MK.concat(ALLM.filter(m => !MK.includes(m) && S.pend.concat(S.open).some(x => x.sym === m.sym)));   /* switched-off markets: open / waiting orders are still followed to the end */
    for (const m of LIST) { try { const all = await bars(m), b = all.filter(x => x.done);
        follow(m, all);
        const PP = m.P ? { ...P, ...m.P } : P;
        if (MK.includes(m) && (!o.allow || isHL(m.sym) || o.allow.includes(m.sym)) && b.length > 80 && !S.pend.some(x => x.sym === m.sym) && !S.open.some(x => x.sym === m.sym)) { const i = b.length - 1, A = atrA(b), g = detect(b, i, A, done);
          if (g && Date.now() - (b[i].t + H4) < 8 * H) { done.add(g.key); S.done.push(g.key); S.done = S.done.slice(-800);
            const dep = Math.abs(g.sweep.ext - g.sweep.lvl) / g.atr; if (dep < P.minDepth) { save(); log('[SNIPER] fake sweep skipped ' + m.sym + ' (' + dep.toFixed(2) + ' ATR past the level)'); continue; }
            /* v2.0.19 📊 ADX gate (DM Charts / Vela ADX 14 > 22 = the market is trending) — 10-yr bench research/x4/sn.js: 2016-22 63 · 100% · +0.105R, 2023-26 53 · 100% · +0.126R, worst drop 0 (no gate: 147 · 99.3% · drop 1.0R) */
            let cc = null; try { cc = CC.check(all.filter(x => x.done), g.side); } catch (e) { }
            const adxV = (() => { try { const D = CC.adx(b.map(x => ({ t: x.t, o: x.o, h: x.h, l: x.l, c: x.c }))); return D.ADX[b.length - 1]; } catch (e) { return NaN; } })();
            if (!(adxV > 22) && !process.env.SN_ADX_OFF && !PP.noAdx) { S.skip = [{ sym: m.sym, side: g.side, t: Date.now(), why: '📊 ADX ' + (isFinite(adxV) ? adxV.toFixed(1) : '?') + ' ≤ 22 (no trend — the tested gate)' }].concat(S.skip || []).slice(0, 30); save(); log('[SNIPER] ADX gate skipped ' + m.sym + ' (ADX ' + (isFinite(adxV) ? adxV.toFixed(1) : '?') + ')'); continue; }
            const live = S.pend.concat(S.open).filter(x => isHL(x.sym) === isHL(m.sym)), cnt = {}; for (const x of live) for (const k of ccy(x.sym)) cnt[k] = (cnt[k] || 0) + 1;   /* v2.0.62 prop-firm markets have their own 3 slots */
            const why0 = live.length >= P.maxOpen ? 'already ' + P.maxOpen + ' sniper orders/trades' + (isHL(m.sym) ? ' on the prop-firm markets' : '') : ccy(m.sym).find(k => (cnt[k] || 0) >= P.maxCcy) ? 'already ' + P.maxCcy + ' on ' + ccy(m.sym).find(k => (cnt[k] || 0) >= P.maxCcy) : null;
            if (why0) { S.skip = [{ sym: m.sym, side: g.side, t: Date.now(), why: why0 }].concat(S.skip || []).slice(0, 30); save(); log('[SNIPER] skipped ' + m.sym + ' · ' + why0); continue; }
            const s = { id: 'SN' + (++S.seq) + '-' + m.sym, sym: m.sym, name: m.name, dp: m.dp, ...g, mode: 'x90', hl: isHL(m.sym) ? m.grp : undefined, slS: g.sl, sl: g.entry - g.side * PP.slx * g.risk, p1: g.entry + g.side * PP.q1 * g.risk, lockLvl: g.entry + g.side * PP.qLock * g.risk, rrS: g.rr, rr: Math.abs(g.tp - g.entry) / (PP.slx * g.risk), depth: +(Math.abs(g.sweep.ext - g.sweep.lvl) / g.atr).toFixed(2), adx: +adxV.toFixed(1), chips: cc ? cc.chips : null, t: Date.now(), st: 'pending', px0: b[i].c, now: b[i].c,
              why: `💧 swept ${g.side > 0 ? 'the low' : 'the high'} ${g.sweep.lvl.toFixed(m.dp)} · ⚡ displacement left a 🧲 FVG · 🧱 order block overlaps it · 💰 ${g.side > 0 ? 'discount (lower half)' : 'premium (upper half)'} of the 60-candle range · sweep ran ${(Math.abs(g.sweep.ext - g.sweep.lvl) / g.atr).toFixed(2)} ATR past the level (a real stop hunt) · 📊 ADX ${adxV.toFixed(1)}${PP.noAdx ? '' : ' > 22 (trending)'}` };
            if (S.paused) s.paper = true;
            S.pend.push(s); save(); log('[SNIPER] 🎯 ' + s.id + ' ' + (s.side > 0 ? 'BUY' : 'SELL') + ' LIMIT ' + s.entry.toFixed(m.dp) + ' SL ' + s.sl.toFixed(m.dp) + ' TP ' + s.tp.toFixed(m.dp)); emit('pending', s); } } }
      catch (e) { errs.push(m.sym + ': ' + e.message); } await sleep(process.env.SN_FAST ? 0 : 120); }
    S.scanAt = Date.now(); S.err = errs.length ? errs.slice(0, 3).join(' · ') : null; save(); busy = false; }
  const timers = [];
  function start() { const tick = () => { const now = Date.now(), cur = Math.floor(now / H4) * H4; if (!busy && (now - S.scanAt > 20 * 60e3 || (cur > S.scanAt && now - cur > 90e3))) scan(); };
    const a = setInterval(tick, 60e3), b = setTimeout(tick, +process.env.SN_DELAY_MS || 200e3); [a, b].forEach(x => x.unref && x.unref()); timers.push(a, b); log('[SNIPER] 🎯 Sniper desk started (' + MK.length + ' markets · 4H · sweep → FVG → OB)'); }
  const stat = L => { const n = L.length, w = L.filter(x => x.r > 0).length, r = L.reduce((a, x) => a + (+x.r || 0), 0); return { n, w, win: n ? +(100 * w / n).toFixed(1) : null, r: +r.toFixed(2) }; };
  function payload() { const IN = x => !o.sec || !x || isHL(x.sym) || o.sec().has(x.sym), SC = S.closed.filter(IN), SO = S.open.filter(IN), SP = (S.pend || []).filter(IN);   /* v2.0.15 📂 owner: delete everything that is not in this folder's section */ const done = SC.filter(x => x.st === 'closed');
    return { at: Date.now(), scanAt: S.scanAt, err: S.err, start: S.start, markets: MK.length, syms: MK.map(m => m.sym), hlSyms: [...HLS], pend: SP, open: SO, closed: SC.slice(0, 60), stats: stat(done), cancelled: SC.filter(x => x.st === 'cancelled').length, rules: P,
      paused: S.paused || null, health: S.health || { n: 0, r: 0, state: 'learning' }, skip: (S.skip || []).slice(0, 8), mgmt: { part: P.part, partAt: P.partAt, lock: P.lock, maxOpen: P.maxOpen, maxCcy: P.maxCcy, slx: P.slx, q1: P.q1, qLock: P.qLock, minDepth: P.minDepth },
      x4: { gate: 'ADX 14 > 22 on the 4H signal candle', is: { span: '2016–2022', n: 63, win: 100, exp: 0.105 }, oos: { span: '2023–2026', n: 53, win: 100, r: 6.66, exp: 0.126, dd: 0 }, base: { n: 147, win: 99.3, r: 14.16, exp: 0.096, dd: 1.01 }, all: { span: '2016–2026', n: 118, w: 118, win: 100, r: 13.37, exp: 0.113, dd: 0, loss: 0 } }   /* v2.0.50 atlas/research/snx98.js: the live (gated) rules, all 10 years */, test: { mode: 'x90', old: { span: '2016–2023 (never seen)', n: 138, win: 94.2, r: 5.1, pf: 1.63, dd: -2.5 }, now: { span: '2023–2026', n: 51, win: 98.0, r: 3.9, pf: 4.92, dd: -1.0 }, all: { n: 189, win: 95.2, full: 4.8, r: 9.0, avg: 0.048, avgWin: 0.10, pf: 2.0, dd: -2.5, streak: 1, perYear: 17.5 },
        years: { 2016: [14, 92.9, -0.12], 2017: [15, 100, 1.34], 2018: [27, 88.9, -0.76], 2019: [19, 100, 2.3], 2020: [15, 93.3, 0.67], 2021: [18, 94.4, 0.71], 2022: [15, 93.3, 0.62], 2023: [19, 94.7, 0.62], 2024: [11, 100, 1.16], 2025: [20, 100, 2.53], 2026: [16, 93.8, -0.02] },
        mc50: { p5: -0.81, p50: 2.5, p95: 5.27, pLoss: 10.3, dd50: -1.01, dd95: -3.03, st50: 1, st95: 2 },
        h2h: { span: 'Jan 2025 – Oct 2026 · same months, same costs, no cap', rows: [['🧱 Your OB 90% plan', 65, '96.9%', '+4.8R', 2, '−1.8R'], ['🎯 SNIPER X 90', 33, '100%', '+3.4R', 0, '0']] },
        failed: ['without the real-sweep rule: 92.7% / 94.4% won', 'stop only 2× wider: 89.9% won in 2016–23', 'quick target at 0.5×: about 89% won', '1H version: −19.9R', 'FVG without the order block: −59.7R'] } }; }
  return { start, scan, payload, isHL, _S: () => S, _check: check, detect, atrA };
};
module.exports.detect = detect; module.exports.atrA = atrA; module.exports.P = P; module.exports.swingIdx = swingIdx;
