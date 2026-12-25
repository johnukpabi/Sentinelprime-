// Prime v1.9.48 🧠 PRIME X II SIGNALS (owner: "Add everything prime x has into this prime x ll, I need it to be stronger").
// PRIME X II = EVERYTHING PRIME X has (💎 Plus, 🧲 Lone Gap, ↩ Daily Fade, 📒 Forming) + the upgrades that passed the deep test
// (research/PXII_RESULTS.md, closed candles only, costs in, chosen on old data and checked on unseen data):
//   ① 💠 PRIME X II · DAILY  = a PRIME X Daily setup AND the Daily 50/200 trend agrees
//        test 2020–2026: +0.76R/trade (PRIME X +0.59R) · worst drop 5.7R (PRIME X 10.7R)
//   ② ⭐ PRIME X II · STRONG FORMING = a 📒 Forming signal sitting in a 4H A/B Institutional S&D zone pointing the same way
//        test 2025-03 → 2026-11: 46 of 46 won (both halves) · small sample, honest floor ≈ 93.5% · ≈ 2 a month
//   ③ 💎 PRIME X II · PLUS = a 💎 Plus signal + Daily S&D zone with it + Daily Wyckoff NOT against + Daily 50/200 agrees (all three engines)
//        train 62 · 87.1% · +4.8R · unseen 71 · 84.5% · +2.2R (Plus alone unseen: 80.6% · −4.5R) · picked from 1,351 rules tried → may be luck
//   ALL lanes: 🛰 Jarvis Watch must not be 🔴 (news within 30 min, price inside an opposite A/B zone, stop nearly hit…) — owner: "one thing in mind: stronger signals"
//   On every signal: S&D zone grade, 🧲 Wyckoff phase and the 🧠 AI Council's view are shown as INFORMATION (they did not pass as gates).
// Owner TEST: alerts go to the owner only, members never see test signals, auto-trade never copies these until the owner says OK.
'use strict';
const DAY = 864e5;
const TEST = {
  daily: { rule: 'PRIME X Daily setup + Daily 50/200 trend agrees', train: '158 trades · +0.98R each · PF 4.23 · drop 5.3R', test: '95 trades · +0.76R each · PF 3.21 · drop 5.7R', base: 'PRIME X Daily today: test +0.59R each · drop 10.7R', win: '≈ 30% (few big winners pay)' },
  strong: { rule: '📒 Forming + FULL check (every Signal-dashboard agent) + 4H A/B zone + 7 proven markets', train: '2009-2019: 221 trades · 98.2% · +9.2R', test: 'unseen 2020-2026: 83 trades · 96.4% · +1.7R', base: 'all Forming 2009-2026: 32,553 · 91.4% · −830R', floor: '≈ 96% · about 1 a month' },
  plus: { rule: '💎 Plus signal + Daily S&D zone with it + 🧲 Wyckoff not against + 50/200 trend agrees', train: '62 trades · 87.1% win · +4.8R', test: '71 trades · 84.5% win · +2.2R', base: 'Plus alone on the same unseen months: 80.6% · −4.5R', warn: 'best of 1,351 rules tried — could be luck, must prove itself live' },
  failed: ['Making EVERY engine agree: almost no trades and no edge (Daily −0.03R, Forming 83% on unseen data)', '🧲 Wyckoff as a gate: worse on both halves (kept as a map + AI context)', '💎 Plus: no filter helped on unseen data (kept exactly as PRIME X has it)'],
};
TEST.sniper = { rule: '🎯 Signal-dashboard signal (every agent + first retest) on the 4 proven markets: AUDCAD · AUDNZD · NZDCAD · NZDCHF', train: '2009-2019: 1,740 trades · 95.3% · +14.3R', test: 'unseen 2020-2026: 203 trades · 95.1% · +1.3R · worst drop 3.0R', base: 'same rule on every other market: 10,884 · 92.7% · −193.5R', win: '≈ 95%', per: '≈ 2–3 a month' };   /* v1.9.52w */
const SNIPER = new Set(['AUDCAD', 'AUDNZD', 'NZDCAD', 'NZDCHF']), DPOF = s => /JPY/.test(s) ? 3 : s === 'XAUUSD' ? 2 : s === 'XAGUSD' ? 4 : 5;
module.exports = function makePx2({ load, save, S, EDGE, FL, PLUS = null, SIG = () => [], ai = null, watch = null, isdOne, council = () => null, priceOf, sendOwner = () => {}, log = () => {} }) {
  const ST = load('px2.json', null) || { start: Date.now(), daily: {}, form: {}, plus: {} }; ST.daily = ST.daily || {}; ST.form = ST.form || {}; ST.plus = ST.plus || {}; ST.sig = ST.sig || {};
  const persist = () => { const cut = Date.now() - 120 * DAY; for (const b of [ST.daily, ST.form, ST.plus, ST.sig]) for (const k of Object.keys(b)) if (b[k].at < cut) delete b[k]; save('px2.json', ST); };
  const sma = (B, n) => { if (B.length < n) return null; let s = 0; for (let k = B.length - n; k < B.length; k++) s += B[k].c; return s / n; };
  function info(sym, d, tf) {   // zone + Wyckoff + council (information only)
    let z = null, w = null, c = null, wa = false;
    try { const v = isdOne(sym, tf, Date.now()); if (v) { const A = v.atr || 0, px = priceOf(sym);
        const zs = (v.zones || []).filter(x => x.d === d && x.st !== 'broken' && px >= x.bot - 0.5 * A && px <= x.top + 0.5 * A).sort((a, b) => b.score - a.score);
        if (zs[0]) z = { grade: zs[0].grade, score: zs[0].score, top: zs[0].top, bot: zs[0].bot, tf, id: zs[0].id };
        if (v.wy) { w = { type: v.wy.type, phase: v.wy.phase, d: v.wy.d, with: v.wy.d === d, txt: v.wy.phTxt }; wa = v.wy.d === -d && 'CDE'.includes(v.wy.phase); } } } catch (e) { }
    try { const CO = council(); if (z && CO && CO.forZone) { const a = CO.forZone(z.id); if (a) c = a; } } catch (e) { }
    return { z, w, c, wa };
  }
  function note(bk, id, sig) {   // 🧠 Super AI writes a short note on each PRIME X II signal (in the background, never blocks)
    if (!ai) return; const v = bk[id]; if (!v || v.note || v.noteBusy) return; v.noteBusy = 1;
    Promise.resolve().then(() => ai(sig)).then(t => { v.note = String(t || '').slice(0, 1200); }).catch(e => { v.noteErr = String(e.message || e).slice(0, 100); }).finally(() => { delete v.noteBusy; persist(); });
  }
  const wOk = x => { try { const w = watch ? watch(x) : null; return w ? { red: w.lvl === 'red', lvl: w.lvl, why: w.F.filter(f => f.lvl === 'red').map(f => f.t).join(' · ') } : { red: false, lvl: null }; } catch (e) { return { red: false, lvl: null }; } };
  function tick() {
    const now = Date.now(); let ch = false;
    // ① Daily: every PRIME X Daily trade gets the 50/200 verdict from Daily candles CLOSED before its entry
    try { for (const t of (EDGE._st.trades || [])) { if (t.test || ST.daily[t.id]) continue; const st = S[t.sym]; const d1 = st && st.d1; if (!d1 || d1.length < 210) continue;
        const B = d1.filter(b => b.t + DAY <= (t.fillT || t.t)); const s50 = sma(B, 50), s200 = sma(B, 200); if (s50 == null || s200 == null) continue;
        const fresh = now - (t.seen || t.fillT || 0) < 2 * 3600e3, inf = fresh ? info(t.sym, t.d, 'D') : { z: null, w: null, c: null }, wv = fresh ? wOk({ sym: t.sym, d: t.d, entry: t.entry, sl: t.sl, tp: t.tp || null }) : { red: false, lvl: null };
        const ok = (s50 - s200) * t.d > 0 && !wv.red;
        ST.daily[t.id] = { at: now, ok, s50, s200, fresh, wl: wv.lvl, wblock: wv.red ? wv.why : null, ...inf }; ch = true;
        if (ok && fresh) { const up = t.d > 0; try { sendOwner({ edge: true, tag: 'test_tube', p: 4, id: 'px2-' + t.id, sym: t.sym, title: `🧪 💠 PRIME X II · DAILY ${up ? '🟢 BUY' : '🔴 SELL'} ${t.sym}`,
          body: `${t.type === 'LONE' ? '🧲 Lone Gap' : '↩ Daily Fade'} + 50/200 trend agrees · Entry ${t.entry} · ⛔ SL ${t.sl}${t.tp ? ' · 🎯 TP ' + t.tp : ''}${inf.w ? ' · 🧲 Wyckoff ' + inf.w.type + ' ' + inf.w.phase : ''} · owner TEST` }); } catch (e) { } log(`PX2 DAILY ${t.sym} ${t.d > 0 ? 'BUY' : 'SELL'}`); note(ST.daily, t.id, { kind: 'PRIME X II DAILY (' + (t.type === 'LONE' ? 'Lone Gap' : 'Daily Fade') + ' + 50/200 trend agrees)', sym: t.sym, d: t.d, entry: t.entry, sl: t.sl, tp: t.tp || null }); } } } catch (e) { log('[px2] daily ' + e.message); }
    // ② ⭐ STRONG Forming: a published Forming signal checked against 4H zones AT ITS ENTRY (older ones are not judged — no hindsight)
    try { const P = (FL._L().paper || []).filter(t => t.pub && !t.ext); for (const t of P) { if (ST.form[t.id]) continue;
        if (now - t.at > 10 * 60e3) { ST.form[t.id] = { at: now, late: true }; ch = true; continue; }
        const inf = info(t.sym, t.d, 'H4'), wv = wOk({ sym: t.sym, d: t.d, entry: t.entry, sl: t.sl, tp: t.tp }), strong = (t.tier ? t.tier === 'strong' : !!(inf.z && /^A|^B/.test(inf.z.grade))) && !wv.red;   /* v1.9.52l ⭐ = FULL CHECK (every agent + 4H A/B zone + proven market) */
        ST.form[t.id] = { at: now, strong, chk: t.chk || null, wl: wv.lvl, wblock: wv.red ? wv.why : null, ...inf }; ch = true;
        if (strong) { try { sendOwner({ edge: true, tag: 'star', p: 4, id: 'px2f-' + t.id, sym: t.sym, title: `⭐ PRIME X II · FULL CHECK FORMING ${t.side === 'BUY' ? '🟢 BUY' : '🔴 SELL'} ${t.sym}`,
          body: `✅ Every agent passed · 4H ${inf.z ? inf.z.grade : 'A/B'} ${t.d > 0 ? 'demand' : 'supply'} zone · proven market · Entry ${(+t.entry).toFixed(t.dp)} · ⛔ SL ${(+t.sl).toFixed(t.dp)} · 🎯 TP1 ${(+t.tp).toFixed(t.dp)}${inf.w ? ' · 🧲 ' + inf.w.type + ' ' + inf.w.phase : ''} · owner TEST` }); } catch (e) { } log(`PX2 STRONG FORMING ${t.sym} ${t.side}`); note(ST.form, t.id, { kind: 'PRIME X II FULL CHECK FORMING (every agent passed, 4H ' + (inf.z ? inf.z.grade : 'A/B') + ' zone, proven market)', sym: t.sym, d: t.d, entry: t.entry, sl: t.sl, tp: t.tp }); } } } catch (e) { log('[px2] form ' + e.message); }
    // ③ 💎 PRIME X II · PLUS: a fresh Plus signal + Daily zone with it + Wyckoff not against + 50/200 agrees (judged at its entry only)
    try { for (const x of ((PLUS && PLUS._st && PLUS._st.list) || [])) { if (!x || !x.id || ST.plus[x.id] || x.cap) continue;
        if (now - (x.t || 0) > 10 * 60e3) { ST.plus[x.id] = { at: now, late: true }; ch = true; continue; }
        const st = S[x.sym], d1 = st && st.d1, B = d1 ? d1.filter(b => b.t + DAY <= now) : [], s50 = sma(B, 50), s200 = sma(B, 200), t2 = s50 != null && s200 != null && (s50 - s200) * x.d > 0;
        const inf = info(x.sym, x.d, 'D'), wv = wOk({ sym: x.sym, d: x.d, entry: x.entry, sl: x.sl, tp: x.tp }), ok = !!(inf.z && !inf.wa && t2) && !wv.red;
        ST.plus[x.id] = { at: now, ok, t2, wl: wv.lvl, wblock: wv.red ? wv.why : null, ...inf }; ch = true;
        if (ok) { const dp = x.dp || 5; try { sendOwner({ edge: true, tag: 'gem', p: 4, id: 'px2p-' + x.id, sym: x.sym, title: `🧪 💎 PRIME X II · PLUS ${x.d > 0 ? '🟢 BUY' : '🔴 SELL'} ${x.sym}`,
          body: `Plus + Daily ${inf.z.grade} zone + 🧲 Wyckoff not against + 50/200 trend · Entry ${(+x.entry).toFixed(dp)} · ⛔ SL ${(+x.sl).toFixed(dp)} · 🎯 TP ${(+x.tp).toFixed(dp)} · owner TEST` }); } catch (e) { } log(`PX2 PLUS ${x.sym}`); note(ST.plus, x.id, { kind: 'PRIME X II PLUS (Plus + Daily zone + Wyckoff not against + 50/200)', sym: x.sym, d: x.d, entry: x.entry, sl: x.sl, tp: x.tp }); } } } catch (e) { log('[px2] plus ' + e.message); }
    // ④ 🎯 PRIME X II · SNIPER (v1.9.52w): a Signal-dashboard signal on the 4 proven markets, judged at its entry only (no hindsight)
    try { for (const g of (SIG() || [])) { if (!g || g.bt || !g.id || ST.sig[g.id] || !SNIPER.has(g.sym) || !['FVG', 'TREND', 'REVERSION'].includes(g.fam)) continue;
        if (now - (g.t || 0) > 10 * 60e3) { ST.sig[g.id] = { at: now, late: true }; ch = true; continue; }
        const tp = g.tps && g.tps[0], inf = info(g.sym, g.d, 'H4'), wv = wOk({ sym: g.sym, d: g.d, entry: g.entry, sl: g.sl, tp }), ok = !wv.red;
        ST.sig[g.id] = { at: now, ok, wl: wv.lvl, wblock: wv.red ? wv.why : null, ...inf }; ch = true;
        if (ok) { const dp = DPOF(g.sym); try { sendOwner({ edge: true, tag: 'dart', p: 4, id: 'px2s-' + g.id, sym: g.sym, title: `🎯 PRIME X II · SNIPER ${g.d > 0 ? '🟢 BUY' : '🔴 SELL'} ${g.sym}`,
          body: `Every agent + retest on a proven market (unseen years 95.1%) · Entry ${(+g.entry).toFixed(dp)} · ⛔ SL ${(+g.sl).toFixed(dp)}${tp ? ' · 🎯 TP1 ' + (+tp).toFixed(dp) : ''}${inf.z ? ' · 🏦 4H ' + inf.z.grade + ' zone' : ''} · owner TEST` }); } catch (e) { } log(`PX2 SNIPER ${g.sym}`); note(ST.sig, g.id, { kind: 'SNIPER', sym: g.sym, d: g.d, entry: g.entry, sl: g.sl, tp }); } } } catch (e) { log('px2 sniper ' + e.message); }
    if (ch) persist();
  }
  const rec = L => { const c = L.filter(x => x.r != null); return { n: c.length, w: c.filter(x => x.r > 0).length, be: c.filter(x => x.r === 0).length, r: +c.reduce((s, x) => s + x.r, 0).toFixed(2), open: L.filter(x => x.r == null).length,
    win: c.length ? +(100 * c.filter(x => x.r > 0).length / c.length).toFixed(1) : null }; };
  function payload(own) {
    const dpOf = s => /JPY/.test(s) ? 3 : s === 'XAUUSD' ? 2 : s === 'XAGUSD' ? 4 : 5;
    const daily = (EDGE._st.trades || []).filter(t => !t.test && ST.daily[t.id]).slice(0, 80).map(t => { const v = ST.daily[t.id];
      return { src: t.type, id: t.id, sym: t.sym, d: t.d, exit: t.exitPx != null ? t.exitPx : t.exit != null ? t.exit : null, end: t.end || null, t: t.fillT || t.t, entry: t.entry, sl: t.sl, slNow: t.slNow, tp: t.tp || null, edge: t.edge || null, dp: dpOf(t.sym), st: t.st, r: t.r != null && t.st !== 'open' ? t.r : null,
        ii: v.ok, s50: v.s50, s200: v.s200, z: v.z, w: v.w, c: v.c, note: v.note || null, wl: v.wl || null, wblock: v.wblock || null, now: t.st === 'open' ? priceOf(t.sym) : null }; });
    const P = (FL._L().paper || []).filter(t => t.pub && !t.ext && ST.form[t.id] && !ST.form[t.id].late).sort((a, b) => b.at - a.at).slice(0, 80);
    const form = P.map(t => { const v = ST.form[t.id]; return { id: t.id, sym: t.sym, d: t.d, side: t.side, fam: t.fam || null, exit: t.exit != null ? t.exit : null, t: t.at, entry: t.entry, sl: t.sl, tp: t.tp, dp: t.dp, q: t.q, end: t.end || null, r: t.end && t.R != null ? +(+t.R).toFixed(3) : null,
      strong: v.strong, chk: v.chk || null, z: v.z, w: v.w, c: v.c, note: v.note || null, wl: v.wl || null, wblock: v.wblock || null, now: t.end ? null : priceOf(t.sym) }; });
    const plus = (((PLUS && PLUS._st && PLUS._st.list) || []).filter(x => ST.plus[x.id] && !ST.plus[x.id].late)).slice(-80).reverse().map(x => { const v = ST.plus[x.id], open = x.status === 'OPEN';
      return { src: 'PLUS', id: x.id, sym: x.sym, d: x.d, fam: x.fam || null, exit: x.exitPx != null ? x.exitPx : x.exit != null ? x.exit : null, end: x.end || x.closedAt || null, t: x.t, entry: x.entry, sl: x.sl, tp: x.tp, dp: x.dp || dpOf(x.sym), st: open ? 'open' : 'x', r: open ? null : (x.r != null ? +(+x.r).toFixed(3) : null), ok: v.ok, t2: v.t2, z: v.z, w: v.w, c: v.c, note: v.note || null, wl: v.wl || null, wblock: v.wblock || null, now: open ? priceOf(x.sym) : null }; });
    const sniper = (SIG() || []).filter(g => g && ST.sig[g.id] && !ST.sig[g.id].late).sort((a, b) => b.t - a.t).slice(0, 80).map(g => { const v = ST.sig[g.id], open = ['OPEN', 'TP1', 'TP2'].includes(g.status), risk = Math.abs(g.entry - g.sl) || 1, ex = g.exitPx != null ? g.exitPx : null, tp = g.tps ? g.tps[0] : null;
      return { src: 'SIG', id: g.id, sym: g.sym, d: g.d, fam: g.fam || null, grade: g.grade || null, q: g.q, t: g.t, entry: g.entry, sl: g.sl, tp, dp: DPOF(g.sym), st: open ? 'open' : 'closed', end: open ? null : (g.closed || null), exit: ex, why: g.exitWhy || g.status,
        r: open ? null : ex != null ? +((ex - g.entry) * g.d / risk).toFixed(3) : g.tpHit && g.tpHit[0] && tp != null ? +(Math.abs(tp - g.entry) / risk).toFixed(3) : null,
        ok: v.ok, z: v.z, w: v.w, c: v.c, note: v.note || null, wl: v.wl || null, wblock: v.wblock || null, now: open ? priceOf(g.sym) : null }; });
    const dII = daily.filter(x => x.ii), fS = form.filter(x => x.strong), pII = plus.filter(x => x.ok), sII = sniper.filter(x => x.ok);
    return { at: Date.now(), since: ST.start, test: own ? TEST : null, owner: !!own,
      signals: own ? { daily: dII, strong: fS, plus: pII, sniper: sII } : null,
      record: own ? { daily: rec(dII), dailyAll: rec(daily), strong: rec(fS), formAll: rec(form), plus: rec(pII), plusAll: rec(plus), sniper: rec(sII), sniperAll: rec(sniper) } : null,
      verdicts: own ? { daily: daily.slice(0, 30), form: form.slice(0, 30), plus: plus.slice(0, 30), sniper: sniper.slice(0, 30) } : null };
  }
  function start() { setTimeout(tick, 100e3).unref?.(); setInterval(tick, 60e3).unref?.(); }
  return { info, start, tick, payload, TEST, setAi: f => { ai = f; }, setWatch: f => { watch = f; }, _st: ST };
};
