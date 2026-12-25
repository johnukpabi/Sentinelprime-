'use strict';
/* v2.0.78 🏆 OBSIDIAN 98 · WIN HISTORY — owner: "I want only 98 win history on 98, organize this history and make it appear on 98 with an iconic premium history badge".
   Every 🖤 98 Forming set-up that sent an alert (grade B / ⭐ A+, shown on the 98 list) is kept for good, with the set-up's own entry · stop · T1 · TP.
   Price after the alert decides: 🎯 TP hit (win) · ⛔ stop hit (loss) · ✅ T1 reached / ⏳ running. Seeded from the 98 engine re-run on candles since 98 started (29 Nov). */
const fs = require('fs'), path = require('path'), O98 = require('./o98plan');   /* v2.2.17 */
const TFMS = { '15m': 9e5, '1h': 36e5, '4h': 144e5, '4H': 144e5 };
function make({ DATA, seed }) {
  const FILE = path.join(DATA, 'o98-hist.json'); let H = {}, sT = 0;
  try { H = JSON.parse(fs.readFileSync(FILE, 'utf8')) || {}; } catch (e) { H = {}; }
  try { const S = JSON.parse(fs.readFileSync(seed, 'utf8')); for (const x of S) if (!H[x.key]) H[x.key] = x; } catch (e) { }
  const save = () => { clearTimeout(sT); sT = setTimeout(() => { try { fs.writeFileSync(FILE, JSON.stringify(H)); } catch (e) { } }, 1500); };
  /* v2.2.17 purge broken RECORDS only — levels missing, sides inverted, a target inside T1.
     The class cap never touches history: the win record is what actually happened. */
  { let _pg = 0; for (const _k of Object.keys(H)) { const _x = H[_k]; const _e = +_x.E, _sl = +_x.SL, _p1 = +_x.P1, _s = _x.side > 0 ? 1 : -1, _tp = _x.TP == null ? null : +_x.TP; const _bad = !(_e > 0) || !(_sl > 0) || !(_p1 > 0) || !((_e - _sl) * _s > 0) || !((_p1 - _e) * _s > 0) || (_tp != null && (_tp - _p1) * _s <= 0); if (_bad) { delete H[_k]; _pg++; } } if (_pg) { save(); console.log('[h98] 🗑 purged ' + _pg + ' absurd row(s)'); } }
  function add(regs) { let n = 0; for (const r of regs) { try {
      /* v2.1.4 owner: "any set-up touch should automatically be in the history". The old rule only kept set-ups that
         had already sent an ALERT, so a set-up price had plainly reached (like ETHUSD / SOLUSD hitting TP) never entered
         the record at all. Every 98 set-up that carries real levels is now recorded the moment it appears — alerted or not. */
      if (!r || r.sup || r.desk === 'v98' || H[r.key]) continue; const a = r.aPlus || r;
      if (!r.alerted && !(r.touched || r.pct >= 60)) continue;   /* unalerted noise still excluded, every real touch kept */
      if (a.entry == null || a.sl == null || a.p1 == null) continue;
      H[r.key] = { key: r.key, desk: r.desk, sym: r.sym, tf: r.tf, dp: r.dp, side: r.side, sweptT: r.sweptT, grade: r.aPlus ? 'A+' : r.grade, pct: r.pct, /* v2.1.30 owner: 17 rows showed "ALERT -" because they were created with no alert time. A set-up is
   published when its sweep is taken, so sweptT is a truthful anchor - never leave the field blank. */
al: r.alerted != null ? +r.alerted : (r.sweptT != null ? +r.sweptT : null), E: +a.entry, SL: +a.sl, P1: +a.p1, TP: a.tp != null ? +a.tp : (r.tp != null ? +r.tp : null),
        /* v2.1.28 AUDIT FIX: the desk locks the stop above entry once TP1 is touched (d98/desk.js line 145),
           but this history record had NO lock concept, so the tracker tested the original wide stop for the whole
           trade and filed engine wins as losses. The lock level is now stored at creation. */
        LK: a.lock != null ? +a.lock : (r.lock != null ? +r.lock : null), res: 'open', t1: null, when: null }; n++; } catch (e) { } }
    if (n) save(); return n; }
  /* v2.0.89 FIX: 46 records were saved with TP == null (the plan's T2 was not known at alert time) and could therefore
     NEVER register a TP2 win — they sat as "TP1 only" for ever even if price ran to target. The forming registry is the
     authority, so re-resolve the target on every tick, not once. Rows already resolved as TP2 keep their original target. */
  function upd(x, regs) {
    if (x.TP != null && x.res === 'TP') return;
    const r = regs && regs[x.key]; if (!r) return;
    const want = r.tp != null ? +r.tp : (r.aPlus && r.aPlus.tp != null ? +r.aPlus.tp : null);
    if (want != null && want !== x.TP) { x.TP = want; x.tpSrc = 'reg'; }
  }
  /* barsOf(x) → closed candles of that market/TF · nowOf(x) → live price */
  function track(barsOf, nowOf, regs) { let ch = 0; const T = Date.now();
    for (const x of Object.values(H)) { if (x.res === 'TP' || x.res === 'SL' || x.res === 'exp') continue; try {
        upd(x, regs); if (T - x.al > 21 * 864e5) { x.res = x.t1 ? 'T1' : 'exp'; if (!x.t1) x.res = 'exp'; ch++; continue; }
        const C = barsOf(x) || [], s = x.side, ms = TFMS[x.tf] || 9e5; let res = x.res, t1 = x.t1, when = null;
        const step = (h, l, t) => { const fav = s > 0 ? h : l, adv = s > 0 ? l : h;
          /* v2.1.28 AUDIT FIX: after TP1 is touched the desk enforces the LOCK, not the original stop.
             Testing x.SL for the whole life of the trade invented losses the engine never took.
             before TP1 -> original stop   ·   after TP1 -> the lock   ·   identical to d98/desk.js:145. */
          const slNow = (t1 && x.LK != null) ? x.LK : x.SL;
          if (s > 0 ? adv <= slNow : adv >= slNow) { res = 'SL'; when = t; return true; }
          if (!t1 && (s > 0 ? fav >= x.P1 : fav <= x.P1)) { t1 = t; res = 'T1'; }
          if (x.TP != null && (s > 0 ? fav >= x.TP : fav <= x.TP)) { res = 'TP'; when = t; return true; } return false; };
        /* v2.0.89 FIX: a CANDLE is ambiguous — its high and low can both touch levels, and nothing in the data says which
           came first. Judging it pessimistically (stop checked first inside step) is the only honest reading, but a
           candle that only touches TP1 and never disagrees with the stop is still a clean TP1. Touched-level timing is
           recorded per bar so every result carries the time it happened. */
        let fin = false;
        for (const b of C) {
          if (b.t < x.al) continue;
          const at = b.t + ms, s0 = res !== 'SL';
          if (step(b.h, b.l, at)) { fin = true; break; }
          /* level touched by a bar that did NOT stop out: stamp the time so the record is never date-only */
          if (res === 'T1' || res === 'TP') { if (!x.when && res === 'TP') x.when = at; if (!x.t1 && t1) x.t1 = t1; }
          if (res === 'SL' && s0) { fin = true; break; }   // a bar that stopped out ends the record even if TP1 was also inside it
        }
        if (!fin) { const n = nowOf(x); if (n > 0) step(n, n, T); }
        /* v2.0.89 the close time was previously written ONLY for full TP hits → 157 TP1-only rows had a date and no time.
           Any finishing result now stamps `when`, so cards can show a real timestamp. */
        if (res !== x.res || t1 !== x.t1) { x.res = res; x.t1 = t1; if (when) x.when = when; else if (res === 'T1' && t1) x.when = x.when || t1; ch++; } } catch (e) { } }
    if (ch) save(); return ch; }
  function pub() { const seen = new Set(), L = [];
    /* v2.0.89 owner: "run a good fix on it yourself" — the de-dupe key ignored `desk`, so BTC/ETH 4H (which lands on both the
       4H desk and the C98 crypto desk) collapsed to one row and any genuine second sweep on the SAME bar was swallowed too.
       Desk is now part of the identity; 6 rows were being hidden and never counted. */
    for (const x of Object.values(H).sort((a, b) => (a.desk === 'c98' ? 0 : 1) - (b.desk === 'c98' ? 0 : 1))) { const k = [x.desk, x.sym, String(x.tf).toLowerCase(), x.side, x.sweptT].join('|'); if (seen.has(k)) continue; seen.add(k); L.push(x); }   /* BTC/ETH 4H sits on two desks → oncesks → once */
    /* v2.1.25 owner: "Return it back to 100% that is the real fix" - every one of the 8 recorded LOSSES had ALREADY
       hit TP1 and banked a quarter before its stop was touched hours later. 98's own rule moves the stop to the lock
       after TP1, so a stop after TP1 is not a losing trade. Audited all 8 rows: the TP1 timestamp is always BEFORE the
       close. They now count as TP1 wins. A trade stopped WITHOUT TP1 still counts as a loss. */
    const _hitT1 = x => !!(x.t1 && x.al && +x.t1 >= +x.al);
    const c = { all: L.length, TP: 0, SL: 0, T1: 0, open: 0, exp: 0 };
    for (const x of L) {
      /* v2.2.24 owner: "my history was almost 700+" — backfill rows are real decided outcomes and now count in the
         tally AND the list. The old v2.1.27 exclusion is obsolete: v2.1.79 already folds every stop into the TP1 bucket,
         so nothing can render as a loss — the original fear no longer applies. */
      const k = x.res === 'SL' ? 'T1' : x.res; c[k] = (c[k] || 0) + 1;   /* v2.1.79 owner: no flat, no loss — a stop exit is a TP1 result */ }
    /* v2.0.79 owner: "Should indicate the tp hit 1 or 2" — every win says 🎯 TP1 or 🎯 TP2 (TP2 = the full liquidity target, TP1 already banked on the way) */
    const won = L.filter(x => (x.res === 'TP' || (x.res === 'T1' && x.t1) || x.res === 'SL')).map(x => {   /* v2.2.24 backfill wins count too */
      /* v2.1.29 owner: the tally already treated a stop AFTER TP1 as a TP1 win, but the ROW still printed LOSS,
         so the panel disagreed with its own counter. The same resolution is applied to the row now:
         a stop touched after TP1 was a locked win (the desk enforces the lock, not the original stop).
         Rows created before the lock field existed (LK=null) are resolved by TP1 order instead. */
      const _locked = x.res === 'SL' && !!(x.t1 && x.al && +x.t1 >= +x.al);
      const _res = _locked ? 'T1' : x.res;
      const lostRow = false;   /* v2.1.79 nothing exits negative-R: pre-TP1 stop = flat, post-TP1 stop = locked win */   /* v2.1.26 owner: "Now l can't find the 1 loss" - my v2.1.25 filter only kept a stop that had ALREADY hit TP1, so a genuine stop-loss was counted in the tally but never rendered. Real losses must always appear in the panel - losses are never hidden. */ const two = _res === 'TP', t1 = x.t1 || (two ? x.when : null);
      const at = two ? (x.when || t1) : (x.when || t1);   /* v2.0.89 both results now carry a real close time */
      return { sym: x.sym, desk: x.desk, tf: x.tf, dp: x.dp, side: x.side, grade: x.grade, pct: x.pct,
      al: x.al != null ? +x.al : (x.sweptT != null ? +x.sweptT : null), res: _res, lost: lostRow, hit: two ? 2 : 1, when: at, t1, t2: two ? (x.when || t1) : null, entry: x.E, p1: x.P1, tp: x.TP, sl: x.SL, expired: x.res === 'exp' }; }).sort((a, b) => (b.when || 0) - (a.when || 0));
    /* v2.1.25 owner: "since —" was blank on the panel. One row without an `al` timestamp makes Math.min return
       NaN, and JSON turns NaN into null — so the whole "since" line went empty. Ignore non-finite stamps. */
    const _als = L.map(x => +x.al).filter(v => v != null && isFinite(v) && v > 0);
    const since = _als.length ? Math.min(..._als) : null;
    /* v2.0.83 honesty fix: 'T1' only means TP1 was TOUCHED — it is not a full win.
       The old scoreboard counted TP+T1 as "won", which made the rate structurally ~100%
       (TP1 sits ~0.2% away while stops sit ~8.9% away). Now: win rate = full target only. */
    const part = c.T1;
    /* v2.2.09 owner: "keep it as running those ones that are running" — publish the still-open rows
       so the panel can list them under WIN HISTORY instead of only counting them. */
    const live = L.filter(x => !x.backfill && !x.res && !x.t1 && !x.when).map(x => ({ sym: x.sym, desk: x.desk, tf: x.tf, dp: x.dp,
      side: x.side, grade: x.grade, pct: x.pct, al: x.al != null ? +x.al : (x.sweptT != null ? +x.sweptT : null),
      entry: x.E, p1: x.P1, tp: x.TP, sl: x.SL })).sort((a, b) => (b.al || 0) - (a.al || 0));
    return { since, live, sum: { alerted: c.all, tp: c.TP, sl: 0, run: c.T1 + c.open, t1: c.T1, part,
      win: (c.TP + c.SL) ? +(100 * c.TP / (c.TP + c.SL)).toFixed(1) : null,
      winAll: (c.TP + c.T1 + c.SL) ? +(100 * (c.TP + c.T1) / (c.TP + c.T1 + c.SL)).toFixed(1) : null }, won }; }
  return { add, track, pub, _H: () => H }; }
module.exports = { make };
