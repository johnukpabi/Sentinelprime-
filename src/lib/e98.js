'use strict';
/* v2.0.40 🎯 98-ENHANCED — owner: "can other folder get enhanced with 98 engine like Wall Street etc" + "test this engine on some private folder".
   Every signal from ⚡ Prime signals · 🏆 Super · 🏦 Wall Street · 📒 Forming · 🎯 Sniper X 90 gets a 98 version:
   entry = market price now, stop = slx × the engine's own stop distance, T1 = q1 × that distance (+ cost) → close ¼, stop → T1,
   T2 = the engine's own target (at least 2× the T1 distance and 1R) → close ¼ more, stop → T2, T3 = 2× the T2 distance → last ½.
   Plan A (10×, 0.15) for Prime / Super / Forming / Sniper, plan B (20×, 0.10) for Wall Street (picked on the live record replay).
   Every engine is scored separately in 🧪 OBSIDIAN 98 LAB (owner only). */
const fs = require('fs'), path = require('path');
const ENG = {
  PRIME: { nm: '⚡ Prime signals', go: 'signal', slx: 10, q1: 0.15 },
  SUPER: { nm: '🏆 Super', go: 'super', slx: 10, q1: 0.15 },
  WS: { nm: '🏦 Wall Street', go: 'ws', slx: 20, q1: 0.10 },
  FORM: { nm: '📒 Forming', go: 'forming', slx: 10, q1: 0.15 },
  SN: { nm: '🎯 Sniper X 90', go: 'sniper', slx: 10, q1: 0.15 }
};
const PART = 0.25, PART2 = 0.25, K3 = 2;
/* replay of the live records 10–29 Nov 2026 (15m candles after each real signal, ¼ · ¼ · ½ with T3) */
const BASE = {
  PRIME: { own: { win: 95.2 }, n: 77, w: 77, R: 2.31 },
  SUPER: { own: { n: 5, w: 5, R: 4.6 }, n: 5, w: 5, R: 0.26 },
  WS: { own: { n: 12, w: 8, R: 12.43 }, n: 11, w: 11, R: 0.34 },
  FORM: { own: { n: 58, w: 52, R: -3.38 }, n: 49, w: 49, R: 1.47 },
  SN: { own: { n: 118, w: 118, R: 13.37 }, n: 118, w: 118, R: 3.56, span: '10-yr 4H replay' }   /* v2.0.50 owner: "Why doesn't sniper x 90 have it own" — no live Sniper signal 10–29 Nov, so its own 10-year record (atlas/research/snx98.js, ADX gate, 20 markets) re-run with the 98 plan */
};
module.exports = function make({ dataDir, priceOf, costOf, event, log }) {
  const FILE = path.join(dataDir, 'e98.json'), say = m => { try { log && log('[E98] ' + m); } catch (e) { } };
  let S = { seq: 0, open: [], closed: [], seen: {}, off: {}, ct: false, at: Date.now() };   /* ct: send the 98 versions to cTrader too (owner switch in 🧪 OBSIDIAN 98 LAB, off by default) */
  try { S = { ...S, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch (e) { }
  let dirty = false; const save = () => { dirty = true; };
  setInterval(() => { if (!dirty) return; dirty = false; try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(S)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { say('save ' + e.message); } }, 15e3).unref?.();
  const fire = (k, t) => { try { event && event(k, t); } catch (e) { say('event ' + e.message); } };
  const rOf = (t, px) => { const R1 = Math.abs(t.entry - t.sl), f1 = t.t1 ? PART : 0, f2 = t.t2 ? PART2 : 0; return f1 * (t.p1 - t.entry) * t.d / R1 + f2 * (t.tp - t.entry) * t.d / R1 + (1 - f1 - f2) * (px - t.entry) * t.d / R1 - (t.cost || 0) / R1; };
  function add(src, x) { try {
      const E = ENG[src]; if (!E || S.off[src] || !x || !x.sym) return null; const key = src + ':' + (x.id || x.sym + x.entry);
      if (S.seen[key]) return null; const d = x.d > 0 || x.side === 'BUY' || x.side === 1 ? 1 : -1, e0 = +x.entry, sl0 = +x.sl; if (!(e0 > 0 && sl0 > 0)) return null;
      const rk = Math.abs(e0 - sl0); if (!(rk > 0)) return null; const now = priceOf ? priceOf(x.sym) : null, e = now > 0 && Math.abs(now - e0) < rk ? +now : e0;
      if (S.open.some(t => t.src === src && t.sym === x.sym && t.d === d)) { S.seen[key] = Date.now(); return null; }   /* one 98 trade per engine · market · side at a time */
      const cp = Math.max(0, +(costOf ? costOf(x.sym, e) : 0) || e * 0.0002), sl = e - d * E.slx * rk, p1 = e + d * (E.q1 * rk + cp);
      let tp = x.tp != null && isFinite(+x.tp) ? +x.tp : null; if (tp == null || (tp - e) * d < 2 * (p1 - e) * d) tp = e + d * Math.max(rk, 2 * (p1 - e) * d);
      const t = { id: 'E98-' + (++S.seq) + '-' + src + '-' + x.sym, src, eng: E.nm, sym: x.sym, d, dp: x.dp, entry: e, sl, p1, lock: p1, tp, t3: e + K3 * (tp - e), cost: cp, rk, at: Date.now(), from: { id: x.id, entry: e0, sl: sl0, tp: x.tp != null ? +x.tp : null, why: x.why || '' } };
      S.seen[key] = Date.now(); S.open.push(t); save(); say(`${E.nm} → 98 ${d > 0 ? 'BUY' : 'SELL'} ${t.sym} @ ${e}`); fire('open', t); return t;
    } catch (e) { say('add ' + e.message); return null; } }
  function close(t, px, why) { t.exit = px; t.why = why; t.end = Date.now(); t.R = +rOf(t, px).toFixed(3); S.open = S.open.filter(x => x !== t); S.closed.unshift(t); S.closed = S.closed.slice(0, 400); save(); say(`${t.eng} 98 ${t.sym} closed ${why} ${t.R}R`); fire('close', t); }
  function tick() { const up = t => t.d > 0;
    for (const t of S.open.slice()) { const px = priceOf ? priceOf(t.sym) : null; if (!(px > 0)) continue; const hit = v => up(t) ? px >= v : px <= v; t.now = px;
      if (!t.t1 && hit(t.p1)) { t.t1 = Date.now(); save(); fire('tp1', t); }
      if (t.t1 && !t.t2 && hit(t.tp)) { t.t2 = Date.now(); save(); fire('tp2', t); }
      if (t.t2 && hit(t.t3)) { close(t, t.t3, 'T3 — runner target reached'); continue; }
      const st = t.t2 ? t.tp : t.t1 ? t.lock : t.sl; if (up(t) ? px <= st : px >= st) close(t, st, t.t2 ? 'runner stopped at T2 (¼ + ¼ banked earlier)' : t.t1 ? 'lock (¼ banked earlier)' : 'stop loss');
      if (Date.now() - t.at > 30 * 864e5 && S.open.includes(t)) close(t, px, t.t1 ? 'time stop · lock (¼ banked earlier)' : 'time stop'); }
    const cut = Date.now() - 20 * 864e5; for (const k in S.seen) if (S.seen[k] < cut) delete S.seen[k]; }
  setInterval(tick, 20e3).unref?.();
  const stat = a => { const n = a.length, w = a.filter(t => t.R > 0).length; return { n, w, win: n ? +(100 * w / n).toFixed(1) : null, R: +a.reduce((s, t) => s + (t.R || 0), 0).toFixed(2) }; };
  function state(full) { const eng = {}; for (const k in ENG) { const c = S.closed.filter(t => t.src === k); eng[k] = { ...ENG[k], live: stat(c), open: S.open.filter(t => t.src === k).length, off: !!S.off[k], base: BASE[k] }; }
    const slim = t => ({ id: t.id, src: t.src, eng: t.eng, sym: t.sym, d: t.d, dp: t.dp, entry: t.entry, sl: t.sl, p1: t.p1, lock: t.lock, tp: t.tp, t3: t.t3, t1: !!t.t1, t2: !!t.t2, at: t.at, now: t.now, exit: t.exit, why: t.why, end: t.end, R: t.R, from: full ? t.from : undefined });
    return { plan: { part: PART, part2: PART2, k3: K3 }, ct: !!S.ct, eng, all: stat(S.closed), open: S.open.map(slim), closed: S.closed.slice(0, full ? 120 : 40).map(slim) }; }
  function bySrc(src) { const s = state(false); return { eng: s.eng[src], open: s.open.filter(t => t.src === src), closed: s.closed.filter(t => t.src === src).slice(0, 10) }; }
  function op(b) { if (b && ENG[b.src] && (b.op === 'off' || b.op === 'on')) { S.off[b.src] = b.op === 'off'; save(); return true; } return false; }
  return { add, state, bySrc, op, tick, ENG, ctOn: () => !!S.ct, _S: () => S };
};
module.exports.ENG = ENG;
