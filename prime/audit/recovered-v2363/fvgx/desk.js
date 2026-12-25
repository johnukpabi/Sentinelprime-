/* v1.9.76 🧲 FVG · iFVG ELITE — own folder, own state, own section (owner Nov 18: "enhanced a very very FVG and ifvg").
   OWNER TEST — never auto-traded, not in 📒 Forming. Owner sees it; members only after the owner unlocks 'fvgx'.
   Research (research/ws/fvgbt.js, 2 years Nov 2024 → Nov 2026, 32 app markets, closed candles, stop first, costs paid, ~150 versions):
   1H FVG / iFVG lost in every version after costs; forex lost on every timeframe. What held in BOTH halves:
   • 🧲 FVG RETEST (4H): displacement FVG with the Daily trend, limit at the middle of the gap, target = the 8-day liquidity pool
   • 🔁 iFVG FLIP (4H): an FVG that price CLOSES through (inverted) with the Daily trend, limit on the retest of the flipped zone, 3R target
   Markets: gold, silver, BTC, ETH (oil and forex lost in the test — markets picked after the test, so this is an owner test). */
'use strict';
const fs = require('fs'), path = require('path');
const H = 3600e3, DAY = 864e5, H4 = 4 * H;
const MK = ['XAUUSD', 'XAGUSD', 'BTCUSD', 'ETHUSD'];
const IFVG_MK = new Set(['XAUUSD', 'XAGUSD']);   // iFVG lost on BTC (−6.4R) and was flat on ETH → gold + silver only
const NAMES = { XAUUSD: 'Gold', XAGUSD: 'Silver', BTCUSD: 'Bitcoin', ETHUSD: 'Ethereum' };
const ema = (B, n) => { const o = []; let v; const k = 2 / (n + 1); B.forEach((b, i) => { v = i ? v + k * (b.c - v) : b.c; o.push(v); }); return o; };
const atr = (B, n) => { const o = []; let v = 0; B.forEach((b, i) => { const tr = i ? Math.max(b.h - b.l, Math.abs(b.h - B[i - 1].c), Math.abs(b.l - B[i - 1].c)) : b.h - b.l; v = i < n ? (v * i + tr) / (i + 1) : v + (tr - v) / n; o.push(v); }); return o; };
const hh = (B, i, n) => { let m = -Infinity; for (let k = Math.max(0, i - n); k < i; k++) m = Math.max(m, B[k].h); return m; };
const ll = (B, i, n) => { let m = Infinity; for (let k = Math.max(0, i - n); k < i; k++) m = Math.min(m, B[k].l); return m; };
const RULES = {
  FVG: { name: '🧲 FVG retest (4H)', tf: '4H', test: '84 trades · 42.9% won · +32.6R · PF 1.63 · worst drop −6.5R · both halves in profit (+21.9R / +10.7R)',
    how: 'Daily trend up (close above the 50-day EMA, the 50-day EMA rising and the 20-day EMA above it). A 4H candle leaves a bullish Fair Value Gap of at least 0.3 ATR after a strong displacement candle (body ≥ 1 ATR). BUY LIMIT at the middle of the gap (Consequent Encroachment). Stop below the displacement low − 0.1 ATR. Target = the 8-day high (buy-side liquidity), at least 1.5R, max 6R. The order waits 24 h; if price runs to the target first there is no trade. Max hold 5 days. Mirror for SELL.' },
  IFVGHW: { name: '🎯 HIGH-WIN iFVG (~90% plan)', tf: '4H', test: 'gold + silver: 108 trades · 91.7% won · +3.6R small profit · PF 1.68 · worst drop −1.5R · both halves 90%+ and in profit (90.7% +0.9R / 92.3% +2.7R) · longest losing run 2 · average win +0.09R, average loss −0.59R · replay of this engine on 1H candles: 107 trades · 88.8% won · +2.4R',
    how: 'Same iFVG flip and the same limit entry, different plan: stop 3× further away, target only 0.3× the normal risk. The order is removed if price runs to the normal 3R target before filling. Wins very often, but each win is tiny and ONE loss wipes about 6–10 wins. Use it only with small risk. Gold and silver only.' },
  IFVG: { name: '🔁 iFVG flip (4H)', tf: '4H', test: 'gold + silver: 93 trades · 51.6% won · +60.0R · PF 2.42 · worst drop −9.0R · both halves in profit (+40.8R / +19.1R)',
    how: 'Gold and silver only. Daily trend up (close above the 50-day EMA and the 50-day EMA rising). A bearish 4H Fair Value Gap (≥ 0.2 ATR, last 8 days) is broken: a 4H candle CLOSES above its top, so the gap flips into support (inverse FVG). BUY LIMIT at the top of the flipped gap (the retest). Stop below the lowest low since the gap formed − 0.1 ATR. Target 3R. The order waits 24 h. Max hold 5 days. Mirror for SELL.' } };
const TEST = [
  'Test: OANDA (gold, silver) + OKX (BTC, ETH) 4H candles, Nov 2024 → Nov 2026 (2 years), closed candles only, limit fill, stop checked first, spread + commission paid.',
  'Both lanes together: 177 trades (under 2 a week) · 47.5% won · +92.5R · PF 1.99 · worst drop −14.3R · first year +62.7R, second year +29.9R (weaker).',
  'Average win +2.22R, average loss −1.01R. Longest losing run: 10 trades. About half the trades lose: use small risk.',
  'Replay of THIS engine (1H fill/exit checks) on the same history: +59R before the iFVG market cut, a bit below the research test. Expect live results to be lower than the test.',
  'Honest notes: 1H FVG/iFVG lost in every version after costs (best −51R). Forex lost on every timeframe. Oil lost. The markets were picked AFTER the test, so this stays an owner test until it proves itself live.',
  'Per market: gold +36.0R · silver +38.3R · ETH +9.8R (FVG only) · BTC +8.4R (FVG only). iFVG on BTC lost, on ETH it was flat, so it is off there.',
  'Past results do not guarantee future results.'];
module.exports = function (o) {
  const FILE = path.join(o.dataDir, 'fvgx-state.json'), log = o.log || (() => {}), M = o.data;
  /* v2.0.14 📂 SECTION: each FVG rule only on the instruments where it was STRONG in the live-code replay 2016→2026 (o.allow from lib/strong.js).
     Result: 🧲 FVG retest + 🔁 iFVG flip + 🎯 high-win iFVG on FOREX (mostly yen pairs). Gold / silver / BTC / ETH lost or were too small over 10 years → off. */
  const AL = o.allow || null, okR = (rule, sym) => !AL || (AL[rule] || []).includes(sym), NM = o.names || {};
  const LIVE = () => AL ? [...new Set(Object.values(AL).flat().concat(S.open.map(x => x.sym), S.pend.map(x => x.sym)))] : MK;
  let S = { v: 1, open: [], pend: [], closed: [], last: {}, scanAt: 0, err: null, seq: 0, map: {}, ok: 0 };
  try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (j && j.v === 1) S = Object.assign(S, j); } catch (e) { }
  const RX = w => !/stop loss|^SL$|target|^TP|break.?even|stopped at entry/i.test(w || '');   /* v1.9.99 owner 25 Nov: a signal that drops by an EXIT RULE (time / candle / event, not SL or TP) is DELETED from the board + record */
  { const n0 = S.closed.length; S.closed = S.closed.filter(x => x.st !== 'closed' || !RX(x.why2)); if (S.closed.length < n0) { try { fs.writeFileSync(FILE, JSON.stringify(S)); } catch (e) { } (o.log || console.log)('[FVGX] 🗑 deleted ' + (n0 - S.closed.length) + ' rule-exit signals from the board'); } }
  let saveT = null; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(S)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { log('[FVGX] save ' + e.message); } }, 400); };
  const dpOf = p => p >= 1000 ? 2 : p >= 100 ? 3 : p >= 10 ? 4 : 5;
  const emit = (k, s) => { try { o.onSignal && o.onSignal(k, s, RULES[s.rule]); } catch (e) { } };
  const busy = (rule, sym) => S.open.some(x => x.rule === rule && x.sym === sym) || S.pend.some(x => x.rule === rule && x.sym === sym);
  // Daily bias from the last CLOSED daily candle at time tc
  function bias(d1, tc, mode) {
    const D = d1.filter(b => b.t + DAY <= tc); const k = D.length - 1; if (k < 60) return 0;
    const e50 = ema(D, 50), e20 = ema(D, 20), c = D[k].c;
    const a = c > e50[k] && e50[k] > e50[k - 3] ? 1 : c < e50[k] && e50[k] < e50[k - 3] ? -1 : 0;
    if (mode === 'slope') return a;
    const b = c > e50[k] && e20[k] > e50[k] ? 1 : c < e50[k] && e20[k] < e50[k] ? -1 : 0;
    return a === b ? a : 0; }
  function fvgSig(sym, B, A, d1) { const i = B.length - 1; if (i < 60) return null;
    const up = B[i].l > B[i - 2].h, dn = B[i].h < B[i - 2].l, d = up ? 1 : dn ? -1 : 0; if (!d) return null;
    const at = A[i], gap = d > 0 ? B[i].l - B[i - 2].h : B[i - 2].l - B[i].h; if (gap < 0.3 * at || Math.abs(B[i - 1].c - B[i - 1].o) < 1.0 * at) return null;
    if (bias(d1, B[i].t + H4, 'both') !== d) return null;
    const zl = d > 0 ? B[i - 2].h : B[i].h, zh = d > 0 ? B[i].l : B[i - 2].l, entry = (zl + zh) / 2;
    const sl = d > 0 ? Math.min(B[i - 2].l, B[i - 1].l) - 0.1 * at : Math.max(B[i - 2].h, B[i - 1].h) + 0.1 * at, risk = Math.abs(entry - sl);
    if (!(risk >= 0.2 * at && risk <= 4 * at)) return null;
    let tp = d > 0 ? hh(B, i + 1, 48) : ll(B, i + 1, 48); const rr = (tp - entry) * d / risk; if (!(rr >= 1.5)) return null; if (rr > 6) tp = entry + d * 6 * risk;
    return { rule: 'FVG', sym, side: d, entry, sl, tp, zone: [zl, zh], why: `4H Fair Value Gap ${fx(zl, entry)}–${fx(zh, entry)} after a strong ${d > 0 ? 'up' : 'down'} candle, with the Daily trend · limit at the middle of the gap · target = 8-day ${d > 0 ? 'high' : 'low'} (liquidity)` }; }
  function ifvgSig(sym, B, A, d1) { const i = B.length - 1; if (i < 80 || !(AL ? okR('IFVG', sym) || okR('IFVGHW', sym) : IFVG_MK.has(sym))) return null; const Z = [];
    // rebuild the 8-day FVG list bar by bar (same order as the test): add new gaps, mark a gap used once price closes through it
    let hit = null;
    for (let j = i - 60; j <= i; j++) { const at = A[j];
      const up = B[j].l > B[j - 2].h, dn = B[j].h < B[j - 2].l;
      if (up && B[j].l - B[j - 2].h >= 0.2 * at) Z.push({ d: 1, lo: B[j - 2].h, hi: B[j].l, i: j });
      if (dn && B[j - 2].l - B[j].h >= 0.2 * at) Z.push({ d: -1, lo: B[j].h, hi: B[j - 2].l, i: j });
      while (Z.length && j - Z[0].i > 48) Z.shift();
      for (let z = Z.length - 1; z >= 0; z--) { const q = Z[z]; if (q.i >= j - 1 || q.used) continue;
        const dir = q.d === -1 && B[j].c > q.hi && B[j - 1].c <= q.hi ? 1 : q.d === 1 && B[j].c < q.lo && B[j - 1].c >= q.lo ? -1 : 0; if (!dir) continue;
        q.used = true; if (j !== i) continue;
        if (bias(d1, B[j].t + H4, 'slope') !== dir) continue;
        let segLo = Infinity, segHi = -Infinity; for (let k = q.i - 2; k <= j; k++) { segLo = Math.min(segLo, B[k].l); segHi = Math.max(segHi, B[k].h); }
        const entry = dir > 0 ? q.hi : q.lo, sl = dir > 0 ? segLo - 0.1 * at : segHi + 0.1 * at, risk = Math.abs(entry - sl);
        if (risk >= 0.2 * at && risk <= 4 * at) hit = { rule: 'IFVG', sym, side: dir, entry, sl, tp: entry + dir * 3 * risk, zone: [q.lo, q.hi],
          why: `${dir > 0 ? 'Bearish' : 'Bullish'} 4H gap ${fx(q.lo, entry)}–${fx(q.hi, entry)} was broken by a 4H close ${dir > 0 ? 'above' : 'below'} it → it flips into ${dir > 0 ? 'support' : 'resistance'} (inverse FVG), with the Daily trend · limit on the retest · 3R target` };
        break; } }
    return hit; }
  const fx = (v, ref) => (+v).toFixed(dpOf(ref || v));
  // the map: open (not yet filled) and flipped 4H / 1H gaps near price
  function mapOf(sym, B, A, h1, px, d1) {
    const gaps = (X, tf) => { const out = [], n = X.length; const AA = atr(X, 14);
      for (let j = Math.max(2, n - 120); j < n; j++) { const up = X[j].l > X[j - 2].h, dn = X[j].h < X[j - 2].l; if (!up && !dn) continue;
        const d = up ? 1 : -1, lo = up ? X[j - 2].h : X[j].h, hi = up ? X[j].l : X[j - 2].l; if (hi - lo < 0.2 * AA[j]) continue;
        let st = 'fresh', touched = false; for (let k = j + 1; k < n; k++) { const b = X[k];
          if (st === 'fresh') { if (d > 0 ? b.c < lo : b.c > hi) { st = 'flipped'; continue; } if (d > 0 ? b.l <= hi : b.h >= lo) touched = true; if (d > 0 ? b.l <= lo : b.h >= hi) st = 'filled'; }
          else if (st === 'flipped') { /* stays flipped until price trades fully back through */ if (d > 0 ? b.c > hi : b.c < lo) st = 'dead'; } }
        if (st === 'filled' || st === 'dead') continue;
        out.push({ tf, d: st === 'flipped' ? -d : d, kind: st === 'flipped' ? 'iFVG' : 'FVG', lo, hi, t: X[j].t, touched, dist: px ? +(((d > 0 ? hi : lo) - px) / px * 100).toFixed(2) : null }); }
      return out; };
    const all = gaps(B, '4H').concat(gaps(h1, '1H'));
    const above = all.filter(g => g.lo > px).sort((a, b) => a.lo - b.lo).slice(0, 3), below = all.filter(g => g.hi < px).sort((a, b) => b.hi - a.hi).slice(0, 3), inside = all.filter(g => g.lo <= px && g.hi >= px).slice(0, 2);
    return { sym, name: NAMES[sym] || NM[sym] || null, px, dp: dpOf(px), dTrend: bias(d1, Date.now(), 'both'), above, below, inside, at: Date.now() }; }
  function close(s, px, why, t) { s.exit = px; s.why2 = why; s.end = t; s.st = 'closed';
    s.r = +((s.side * (px - s.entry) - M.costOf(s.sym, s.entry)) / Math.abs(s.entry - s.sl)).toFixed(2);
    S.open = S.open.filter(x => x !== s); if (RX(s.why2)) s.del = true; else { S.closed.unshift(s); S.closed = S.closed.slice(0, 400); } save(); log('[FVGX] close ' + s.id + ' ' + s.r + 'R'); emit('close', s); }
  // walk closed 1H candles: pending → (target first = cancel) / fill (same-candle stop = loss) / expiry; open → stop first, target, 5-day limit
  function walk(h1, sym) {
    for (const s of S.pend.filter(x => x.sym === sym)) { let done = false;
      for (const b of h1) { const end = b.t + H; if (end <= (s.chk || s.bar)) continue; s.chk = end;
        const tc = s.tpC != null ? s.tpC : s.tp; if (s.side > 0 ? b.h >= tc : b.l <= tc) { s.st = 'cancelled'; s.why2 = 'price ran to the target without coming back to the entry — no trade'; done = true; break; }
        if (s.side > 0 ? b.l <= s.entry : b.h >= s.entry) { s.st = 'open'; s.filled = end; s.until = end + 30 * H4; s.now = s.entry; S.open.push(s); done = true; log('[FVGX] filled ' + s.id); emit('open', s);
          if (s.side > 0 ? b.l <= s.sl : b.h >= s.sl) close(s, s.sl, 'stop loss (same hour as the fill)', end); break; }
        if (end >= s.exp) { s.st = 'cancelled'; s.why2 = 'not filled in 24 h — order removed'; done = true; break; } }
      if (done) { S.pend = S.pend.filter(x => x !== s); if (s.st === 'cancelled') { S.closed.unshift(s); S.closed = S.closed.slice(0, 400); emit('cancel', s); } save(); } }
    for (const s of S.open.filter(x => x.sym === sym)) { for (const b of h1) { const end = b.t + H; if (end <= (s.chk || s.filled)) continue; s.chk = end; s.now = b.c;
        if (s.side > 0 ? b.l <= s.sl : b.h >= s.sl) { close(s, s.sl, 'stop loss', end); break; }
        if (s.side > 0 ? b.h >= s.tp : b.l <= s.tp) { close(s, s.tp, 'target reached', end); break; }
        if (end >= s.until) { close(s, b.c, '5-day time limit', end); break; } } } }
  let scanning = false;
  async function scan(full) { if (scanning) return; scanning = true; let ok = 0;
    try { for (const sym of LIVE()) { try {
          const h4 = await M.candles(sym, 'h4', 260), d1 = await M.candles(sym, 'd1', 120), h1 = await M.candles(sym, 'h1', 200); if (h4.length < 120 || d1.length < 70) continue; ok++;
          walk(h1, sym);
          const A = atr(h4, 14), last = h4[h4.length - 1], tclose = last.t + H4;
          if (S.last[sym] !== last.t && Date.now() - tclose < 3 * H) { S.last[sym] = last.t;
            const iv = ifvgSig(sym, h4, A, d1), hw = iv ? (r0 => Object.assign({}, iv, { rule: 'IFVGHW', sl: iv.entry - iv.side * 3 * r0, tp: iv.entry + iv.side * 0.3 * r0, tpC: iv.tp, why: iv.why.replace('· 3R target', '· HIGH-WIN plan: stop 3× wider, quick target 0.3×') }))(Math.abs(iv.entry - iv.sl)) : null;
            for (const sig of [fvgSig(sym, h4, A, d1), iv, hw]) { if (!sig || busy(sig.rule, sym) || !okR(sig.rule, sym)) continue;
              const s = Object.assign(sig, { id: 'F' + (++S.seq) + '-' + sig.rule + '-' + sym, name: NAMES[sym] || NM[sym] || null, t: Date.now(), bar: tclose, exp: tclose + 6 * H4, dp: dpOf(sig.entry), st: 'pending',
                rr: +(Math.abs(sig.tp - sig.entry) / Math.abs(sig.entry - sig.sl)).toFixed(2) });
              const other = s.rule === 'IFVGHW' ? null : S.open.concat(S.pend).find(x => x.sym === sym && x.side === s.side && x.rule !== s.rule && x.rule !== 'IFVGHW'); if (other) { s.agree = true; other.agree = true; }
              S.pend.push(s); save(); log('[FVGX] pending ' + s.id); emit('forming', s);
              walk(h1.filter(b => b.t + H > tclose), sym); } }
          if (full || !S.map[sym] || Date.now() - S.map[sym].at > 50 * 60e3) S.map[sym] = mapOf(sym, h4, A, h1, h1[h1.length - 1].c, d1);
          await new Promise(r => setTimeout(r, 150)); } catch (e) { S.err = sym + ': ' + e.message; } }
      S.ok = ok; S.scanAt = Date.now(); if (ok) S.err = ok === LIVE().length ? null : S.err; save();
    } finally { scanning = false; } }
  async function watch() { for (const s of S.open) { try { const p = await M.price(s.sym); if (p) s.now = p; } catch (e) { } } }
  const timers = [];
  function start() { const tick = () => { const now = Date.now(), cur = Math.floor(now / H) * H; if (!scanning && (now - S.scanAt > 70 * 60e3 || (cur > S.scanAt && now - cur > 90e3))) scan(false); };
    const a = setInterval(tick, 60e3), b = setInterval(() => { if (S.open.length) watch(); }, 300e3), c = setTimeout(() => scan(true), 75e3); [a, b, c].forEach(x => x.unref && x.unref()); timers.push(a, b, c); }
  function stop() { timers.forEach(clearInterval); }
  function payload(owner) { const IN = x => !o.sec || !x || o.sec().has(x.sym), SC = S.closed.filter(IN), SO = S.open.filter(IN), SP = (S.pend || []).filter(IN);   /* v2.0.15 📂 owner: delete everything that is not in this folder's section */
    const done = SC.filter(x => x.st === 'closed'), rec = X => { const n = X.length, w = X.filter(x => x.r > 0).length; return { n, w, win: n ? Math.round(100 * w / n) : null, r: +X.reduce((a, x) => a + (x.r || 0), 0).toFixed(2) }; };
    const rNow = s => s.now != null ? +((s.side * (s.now - s.entry)) / Math.abs(s.entry - s.sl)).toFixed(2) : null;
    return { at: Date.now(), scanAt: S.scanAt, err: S.err, ok: S.ok, markets: LIVE().length, syms: AL ? [...new Set(Object.values(AL).flat())] : MK, rules: Object.keys(RULES).filter(k => !AL || (AL[k] || []).length).map(k => ({ id: k, ...RULES[k], mk: AL ? (AL[k] || []).join(' · ') : null, test: owner ? RULES[k].test : null })),
      open: SO.map(s => ({ ...s, rNow: rNow(s) })), pending: SP, closed: SC.slice(0, 60),
      stats: { all: rec(done.filter(x => x.rule !== 'IFVGHW')), FVG: rec(done.filter(x => x.rule === 'FVG')), IFVG: rec(done.filter(x => x.rule === 'IFVG')), IFVGHW: rec(done.filter(x => x.rule === 'IFVGHW')), cancelled: SC.filter(x => x.st === 'cancelled').length },
      map: LIVE().map(k => S.map[k]).filter(Boolean), test: owner ? TEST : null }; }
  return { start, stop, scan, payload, RULES, _S: () => S, _t: { fvgSig, ifvgSig, walk, mapOf } };
};
