// v1.9.53d 🧲 WYCKOFF ENGINE (owner Nov 17: "Wyckoff make the agents proactive… no longer watch only" → "Go on test Both" → "Then let it do it work very very advanced").
// Runs by itself on every forex / metals / oil / crypto market, on the H4 chart, using the same live Wyckoff detector as the 🧲 map.
// It checks right after every new H4 candle closes (and every 20 minutes anyway).
//  🧲 EARLY WARNINGS (everyone with PRIME X II): Phase C = fresh SPRING / UTAD · Phase D = fresh Sign of Strength / Weakness breakout.
//     ⭐ = the Daily 50/200 trend agrees. A warning, NOT a trade. H1 was dropped: in the 2-year test every H1 version lost money.
//  🎯 SPRING II LANE (owner TEST, never auto-traded): the only version that made money in BOTH test years (WYCKOFF_TEST.md):
//     H4 Spring / UTAD (fresh, first one of the range) + Daily 50/200 trend agrees → entry now · SL = Spring/UTAD extreme ± 0.3 ATR(H4)
//     · TP = the other side of the range · stop must be under 4 ATR · time stop 160 h (40 H4 candles), all as in the test.
//     Test: 192 trades · 40% win · +24.2R (+0.13R each) · Year 1 +13.2R · Year 2 +11.0R · worst drop 15.5R. Best of 54 → could partly be luck.
// Every warning and every lane trade is tracked honestly on 5-minute candles (SL first when both are touched in the same candle), costs included.
'use strict';
const DAY = 864e5, H4 = 4 * 3600e3;
module.exports = function makeWyWarn({ load, save, S, markets = () => [], isdOne, priceOf, costOf = () => 0, send = () => {}, sendOwner = () => {}, ai = null, log = () => {} }) {
  const ST = load('wywarn.json', null) || {}; ST.seen = ST.seen || {}; ST.list = ST.list || []; ST.lane = ST.lane || [];
  const persist = () => { const cut = Date.now() - 21 * DAY; for (const k of Object.keys(ST.seen)) if (ST.seen[k] < cut) delete ST.seen[k]; ST.list = ST.list.slice(0, 120); ST.lane = ST.lane.slice(0, 300); save('wywarn.json', ST); };
  let busy = false, lastScan = 0, lastKey = '';
  const dayKey = t => new Date(t + 3600e3).toISOString().slice(0, 10);   // WAT day
  function trendD(sym, now) {   // Daily 50/200 from Daily candles CLOSED before now: +1 up · −1 down · 0 unknown
    const d1 = S[sym] && S[sym].d1; if (!d1 || d1.length < 200) return 0; const B = []; for (const b of d1) if (b.t + DAY <= now) B.push(b.c); if (B.length < 200) return 0;
    const avg = n => { let s = 0; for (let k = B.length - n; k < B.length; k++) s += B[k]; return s / n; }; const a = avg(50), b = avg(200); return a > b ? 1 : a < b ? -1 : 0; }
  function atrH4(sym, now) {   // Wilder ATR 14 on CLOSED H4 candles (as in the test)
    const h4 = S[sym] && S[sym].h4; if (!h4 || h4.length < 20) return 0; let a = null, p = null, n = 0;
    for (const c of h4) { if (c.t + H4 > now) break; if (p) { const tr = Math.max(c.h - c.l, Math.abs(c.h - p.c), Math.abs(c.l - p.c)); a = a == null ? tr : (a * 13 + tr) / 14; n++; } p = c; } return n >= 14 ? a : 0; }
  // v1.9.53e 📊 VOLUME PROFILE of the range (from the climax candle to now, CLOSED H4 candles, OANDA tick volume):
  // share of the volume traded in the third of the range on the Spring side. Test (33 markets, 2 years): ≥ 40% = 52% win · +0.40R/trade vs +0.18R.
  function vpShare(sym, t0, now, d, sup, res) {
    const h4 = S[sym] && S[sym].h4; if (!h4 || !h4.length || !(res > sup)) return null; const third = (res - sup) / 3; let tot = 0, side = 0;
    for (const c of h4) { if (c.t < t0) continue; if (c.t + H4 > now) break; const tp = (c.h + c.l + c.c) / 3, v = +c.v || 0; tot += v; if (d > 0 ? tp <= sup + third : tp >= res - third) side += v; }
    return tot > 0 ? +(side / tot).toFixed(3) : null; }
  const h4Key = () => { let k = 0; for (const a of markets()) { const h = S[a.sym] && S[a.sym].h4; if (h && h.length) k = Math.max(k, h[h.length - 1].t); } return String(k); };
  function scan(now = Date.now(), force = false) {
    if (busy) return 0; const key = h4Key(); if (!force && key === lastKey && now - lastScan < 20 * 60e3) return 0;
    busy = true; lastKey = key; lastScan = now; let made = 0;
    try {
      const today = dayKey(now), sentToday = ST.list.filter(x => dayKey(x.at) === today).length;
      for (const a of markets()) {
        const tf = 'H4'; let v = null; try { v = isdOne(a.sym, tf, now); } catch (e) { v = null; } const w = v && v.wy; if (!w || !w.ev) continue;
        const sp = w.spring, so = w.ev.find(e => e.k === 'SOS' || e.k === 'SOW');
        let kind = null, ev = null;
        if (sp && so && so.ago <= 1 && so.t > sp.t) { kind = 'D'; ev = so; } else if (sp && sp.ago <= 2) { kind = 'C'; ev = sp; }
        if (!kind) continue;
        const key2 = [a.sym, tf, w.type, w.t0, kind].join('|'); if (ST.seen[key2]) continue; ST.seen[key2] = now;   // first one of this range only (as in the test)
        const px = priceOf(a.sym); if (!(px > 0)) continue;
        const d = w.d, tr = trendD(a.sym, now), star = tr === d, goal = kind === 'C' ? (d > 0 ? w.res : w.sup) : w.target, vp = vpShare(a.sym, w.t0, now, d, w.sup, w.res), vpOk = vp != null && vp >= 0.4;
        // 🎯 SPRING II lane (owner TEST)
        if (kind === 'C' && star && !ST.lane.some(t => t.sym === a.sym && !t.end)) {
          const A = atrH4(a.sym, now), sl = sp.p - d * 0.3 * A, risk = (px - sl) * d;
          if (A > 0 && risk > 0 && risk < 4 * A && (goal - px) * d > 0) {
            const t = { id: 'wl' + now.toString(36) + a.sym, sym: a.sym, dp: a.dp, d, t: now, entry: px, sl, tp: goal, cost: +costOf(a.sym) || 0, sup: w.sup, res: w.res, atr: A, vp, vpOk };
            ST.lane.unshift(t); made++;
            try { sendOwner(t, 'open'); } catch (e) { log('wylane send ' + e.message); }
            if (ai) Promise.resolve().then(() => ai(t, 'lane')).then(s => { if (s) { t.ai = String(s).slice(0, 900); persist(); } }).catch(() => {});
          } }
        // 🧲 early warning
        if (ST.list.some(x => x.sym === a.sym && now - x.at < 12 * 3600e3)) continue;   // max 1 per market per 12 h
        if (sentToday + made >= 16) continue;                                         // max 16 a day
        if ((goal - px) * d <= 0) continue;                                           // the level is already behind the price
        const x = { id: 'wy' + now.toString(36) + made, sym: a.sym, dp: a.dp, tf, d, type: w.type, kind, phase: w.phase, star, at: now, evT: ev.t, px, sup: w.sup, res: w.res, inval: sp.p, goal, st: 'watch', vp, vpOk };
        ST.list.unshift(x); made++;
        try { send(x); } catch (e) { log('wywarn send ' + e.message); }
        if (ai) Promise.resolve().then(() => ai(x, 'warn')).then(s => { if (s) { x.ai = String(s).slice(0, 900); persist(); } }).catch(() => {});
      }
    } catch (e) { log('wywarn scan ' + e.message); }
    busy = false; if (made) persist(); return made;
  }
  function track(now = Date.now()) {
    let ch = false;
    const walk = (x, from, onBar) => { const m = S[x.sym] && S[x.sym].m5; if (!m || !m.length) return; for (const b of m) { if (b.t < from) continue; if (b.t + 300e3 > now) break; if (onBar(b)) return; } };
    for (const x of ST.list) { if (x.st !== 'watch') continue;
      walk(x, Math.max(x.last || 0, Math.ceil(x.at / 300e3) * 300e3), b => { x.last = b.t + 300e3;
        if ((x.d > 0 ? b.l : b.h) * x.d <= x.inval * x.d) { x.st = 'failed'; x.end = b.t; x.exit = x.inval; ch = true; return true; }
        if ((x.d > 0 ? b.h : b.l) * x.d >= x.goal * x.d) { x.st = 'reached'; x.end = b.t; x.exit = x.goal; ch = true; return true; }
        if (b.t - x.at > 5 * DAY) { x.st = 'expired'; x.end = b.t; x.exit = b.c; ch = true; return true; } return false; }); }
    for (const t of ST.lane) { if (t.end) continue; const risk = (t.entry - t.sl) * t.d;
      walk(t, Math.max(t.last || 0, Math.ceil(t.t / 300e3) * 300e3), b => { t.last = b.t + 300e3; let ex = null, why = null;
        if ((t.d > 0 ? b.l <= t.sl : b.h >= t.sl)) { ex = t.sl; why = 'SL'; } else if ((t.d > 0 ? b.h >= t.tp : b.l <= t.tp)) { ex = t.tp; why = 'TP'; } else if (b.t + 300e3 - t.t >= 40 * H4) { ex = b.c; why = 'TIME'; }
        if (ex == null) return false; t.end = b.t + 300e3; t.exit = ex; t.why = why; t.R = +(((ex - t.entry) * t.d - t.cost) / risk).toFixed(2); ch = true;
        try { sendOwner(t, 'close'); } catch (e) { } return true; }); }
    if (ch) persist();
  }
  const rec = L => { const c = L.filter(t => t.end && t.R != null), w = c.filter(t => t.R > 0); return { n: c.length, wins: w.length, losses: c.length - w.length, win: c.length ? Math.round(100 * w.length / c.length) : null, R: +c.reduce((s, t) => s + t.R, 0).toFixed(2), open: L.filter(t => !t.end).length }; };
  function payload(own) {
    const done = ST.list.filter(x => x.st !== 'watch');
    const out = { list: ST.list.slice(0, 30), rec: { n: done.length, reached: done.filter(x => x.st === 'reached').length, failed: done.filter(x => x.st === 'failed').length, expired: done.filter(x => x.st === 'expired').length, open: ST.list.filter(x => x.st === 'watch').length, vp: done.filter(x => x.vpOk).length, vpReached: done.filter(x => x.vpOk && x.st === 'reached').length } };
    if (own) out.lane = { list: ST.lane.slice(0, 30), rec: rec(ST.lane), recVp: rec(ST.lane.filter(t => t.vpOk)), test: '222 trades · 43% win · +40.1R (+0.18R each) · Year 1 +25.3R · Year 2 +14.9R · worst drop 15.4R (33 markets incl. oil)', testVp: '95 trades · 52% win · +37.5R (+0.40R each) · Year 1 +18.5R · Year 2 +19.0R · worst drop 5R · best of ~24 partner tools, must prove itself live' };
    return out;
  }
  const openTrades = () => ST.lane.filter(t => !t.end);
  return { scan, track, payload, openTrades, _ST: ST };
};
