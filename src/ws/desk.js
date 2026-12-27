/* v2.0.14 🏦 GOLD + CRYPTO SECTION (owner Nov 26 "Wall Street should focus more on metals and btc exclusively" · "Wall Street Gold and cryptos section"):
   Gold → LWVB · BBSQ · RSI2 · HW80 · ALCM | Bitcoin → RSI2 · HW80 · D7 | Ethereum → RSI2 · HW80 (each strong in the 2016/17→2026 replay). Non-strong rules removed from the folder.
   (v2.0.13 gold-only was replaced.)
   v2.0.12 📂 FOCUS: METALS + BTC ONLY (owner Nov 26). Each rule now fires only where it was STRONG in the live-code replay 2016→2026
   (≥5 trades, 90%+ won and a profit, OR a profit in both halves): Gold → ⚡ LWVB · 🎯 BBSQ · 🔄 RSI2 · 🎯 HW80 · ⚗️ ALCM | Bitcoin → 🔄 RSI2 · 🎯 HW80 · 7️⃣ D7.
   Silver: no rule was strong over 10 years → no new signals. KPB / HWK / HW90 lost over 10 years on all three → off. Forex / oil: off. Open trades finish normally.
   v1.9.72: + ⚗️ Alchemist strict (gold & silver) · RSI(2) volatility filter · squeeze long-term trend filter (each beat the old rule in BOTH halves)
   🏦 WALL STREET desk: classic institutional / CTA rules, own folder, own data, own state, own section. OWNER TEST (shadow) — never auto-traded.
   Only the rules that made money in BOTH halves of a 1-year test on the app's own markets (costs paid, closed candles, stop counted first) are live:
   • VOLATILITY BREAKOUT (Larry Williams) · gold, silver, WTI, Brent · 1H
   • TREND PULLBACK to EMA20 (4H) in the daily trend · gold, silver, WTI, Brent
   • BOLLINGER SQUEEZE breakout (4H) · gold, silver, WTI, Brent
   • RSI(2) PULLBACK (Connors) in the 200-day trend · 26 forex pairs · daily */
'use strict';
const fs = require('fs'), path = require('path');
const H = 3600e3, DAY = 864e5, H4 = 4 * H;
const METALS = ['XAUUSD', 'XAGUSD', 'USOIL', 'UKOIL'];
let AL = null; try { AL = require('../lib/alchemist'); } catch (e) { }
const ema = (B, n) => { const o = []; let v; const k = 2 / (n + 1); B.forEach((b, i) => { v = i ? v + k * (b.c - v) : b.c; o.push(v); }); return o; };
const sma = (B, n) => { const o = []; let s = 0; B.forEach((b, i) => { s += b.c; if (i >= n) s -= B[i - n].c; o.push(i >= n - 1 ? s / n : NaN); }); return o; };
const atr = (B, n) => { const o = []; let v = 0; B.forEach((b, i) => { const tr = i ? Math.max(b.h - b.l, Math.abs(b.h - B[i - 1].c), Math.abs(b.l - B[i - 1].c)) : b.h - b.l; v = i < n ? (v * i + tr) / (i + 1) : v + (tr - v) / n; o.push(v); }); return o; };
const rsi = (B, n) => { const o = []; let g = 0, l = 0; B.forEach((b, i) => { if (!i) { o.push(50); return; } const ch = b.c - B[i - 1].c, up = Math.max(ch, 0), dn = Math.max(-ch, 0); if (i <= n) { g += up / n; l += dn / n; } else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; } o.push(l === 0 ? 100 : 100 - 100 / (1 + g / l)); }); return o; };
const std = (B, i, n) => { let s = 0, s2 = 0; for (let k = i - n + 1; k <= i; k++) { s += B[k].c; s2 += B[k].c * B[k].c; } const m = s / n; return Math.sqrt(Math.max(0, s2 / n - m * m)); };
const dTrend = d1 => { const k = d1.length - 1; if (k < 200) return 0; const e50 = ema(d1, 50), e200 = ema(d1, 200), c = d1[k].c; return e50[k] > e200[k] && c > e50[k] ? 1 : e50[k] < e200[k] && c < e50[k] ? -1 : 0; };
const RULES = {
  LWVB: { name: '⚡ Volatility breakout', who: 'Larry Williams', tf: '1H', mk: 'Gold · Silver · WTI · Brent', test: '242 trades · 51.7% won · +47.8R · PF 1.56 · both halves in profit (+38.4R / +9.4R)',
    how: 'Daily trend up (EMA50 > EMA200, close above EMA50): BUY when a 1H candle closes above today’s open + 0.5 × yesterday’s range. Mirror for SELL. Stop = today’s open. Exit at 23:00 UTC (00:00 WAT). One per market per day.' },
  KPB: { name: '🌊 Trend pullback (4H EMA20)', who: 'CTA trend desks', tf: '4H', mk: 'Gold · Silver · WTI · Brent', test: '135 trades · 42.2% won · +33.8R · PF 1.46 · both halves in profit (+13.8R / +20.0R)',
    how: 'Daily trend up: a 4H candle dips to the EMA20 and closes back above it as a bullish candle → BUY. Stop = candle low − 1 ATR. Target 3R. Max hold 5 days.' },
  BBSQ: { name: '🎯 Bollinger squeeze breakout', who: 'John Bollinger', tf: '4H', mk: 'Gold · Silver · WTI · Brent', test: 'Upgraded: 31 trades · 51.6% won · +14.6R · PF 1.95 (was 49 · 44.9% · +12.1R · PF 1.45) · both halves better (+9.7R / +4.9R)',
    how: 'The 4H Bollinger band width hit its lowest in 120 candles (squeeze), then a candle closes outside the 2σ band → trade that way, ONLY if the long-term trend (100-day average rising / falling over 5 days) points the same way. Stop = middle band. Target 2R. Max hold 5 days.' },
  HW90: { name: '🎯 HIGH-WIN squeeze (90%+ plan)', who: 'Squeeze breakout with a wide stop and a small target', tf: '4H', mk: 'Gold · Silver · WTI · Brent', test: '44 trades · 95.5% won (2 losses) · +3.0R small profit · PF 4.27 · both halves 90%+ (94.7% / 96.0%) · about 1 a week · small sample',
    how: 'Fires together with the Bollinger squeeze signal but with a different plan: stop 3× further away, target only 0.3× the normal risk (≈ 0.1R). It wins very often, but each win is small and ONE loss wipes about 10 wins. Use it only with small risk.' },
  HW80: { name: '🎯 HIGH-WIN RSI(2) quick target', who: 'Larry Connors RSI(2) with a quick profit', tf: 'Daily', mk: '26 forex pairs', test: '112 trades · 83% won · +8.1R · PF 2.13 · DD −2.9R · both halves in profit (79.3% won +4.4R / 87.0% won +3.7R)',
    how: 'Fires with the RSI(2) signal but takes a QUICK profit: target = 0.2 × the stop distance (stop 3 ATR). Exit also on a close back beyond the 5-day average or after 10 days. Wins often; each win is small.' },
  HWK: { name: '🎯 HIGH-WIN trend pullback (89% plan)', who: 'Trend pullback with a wider stop and a quick target', tf: '4H', mk: 'Gold · Silver · WTI · Brent', test: '287 trades · 89.2% won · +8.7R small profit · PF 1.33 · worst drop −4.8R · both halves 85%+ and in profit (86.7% +2.5R / 90.4% +6.2R) · about 3 a week · average win +0.14R, average loss −0.84R',
    how: 'Fires together with the 4H EMA20 trend pullback but with a different plan: stop 2× further away (candle low − 1 ATR, doubled), target only 0.3× the normal risk. It wins very often, but each win is small and ONE loss wipes about 6 wins. Most of the profit came from oil; on gold it was small and on silver slightly negative. Use it only with small risk. Not sent to 📒 Forming or auto-trade.' },
  D7: { name: '7️⃣ Double 7s pullback', who: 'Larry Connors (Double 7s)', tf: 'Daily', mk: '26 forex pairs', test: '418 trades · 69.1% won · +27.9R · PF 1.37 · DD −8.9R · both halves in profit (+22.0R / +5.9R)',
    how: 'Above the 200-day average and today closes at the LOWEST close of the last 7 days → BUY at the close (mirror for SELL below the 200-day). Exit when price closes at the highest close of 7 days (lowest for SELL). Stop 3 ATR. Max 15 days.' },
  ALCM: { name: '⚗️ Alchemist strict (gold & silver)', who: 'Alchemist SNR / storyline method', tf: '1H', mk: 'Gold · Silver', test: '265 trades · 31.3% won · +54.8R · PF 1.28 · both halves in profit (+44.2R / +10.6R) · lost on forex, so gold & silver only',
    how: 'Weekly + daily storyline agree, price taps a fresh 4H/1H order block, FVG or flip zone, and the JUST-closed 1H candle engulfs or closes back out of the zone. Stop beyond the zone (max 2% away), clear room ≥ 2R to the next obstacle, target 90% of that room (max 4R). Max hold 72 h.' },
  RSI2: { name: '🔄 RSI(2) pullback', who: 'Larry Connors', tf: 'Daily', mk: '26 forex pairs', test: 'Upgraded: 104 trades · 75% won · +9.6R · PF 2.02 · DD −2.7R (was 307 · 66% · +8.5R · PF 1.21) · both halves better (+5.0R / +4.6R)',
    how: 'Close above the 200-day average and RSI(2) under 10 → BUY at the daily close (mirror: below the 200-day and RSI(2) over 90 → SELL), ONLY when the market is moving more than usual (14-day ATR ≥ 100-day ATR). Exit on the first close back above (below) the 5-day average or after 10 days. Stop 3 ATR.' } };
module.exports = function (o) {
  const FILE = path.join(o.dataDir, 'ws-state.json'), log = o.log || (() => {}), M = o.data, FXS0 = o.fx || [];
  /* v2.0.12 📂 owner Nov 26 "Make wall Street focus only on metals and btc": each rule only fires on the instruments where it was STRONG in the
     2016→2026 live-code replay (o.allow = { rule: [syms] } from lib/strong.js). Switched-off rules / markets: open trades are still walked to the end. */
  const ALLOW = o.allow || null, DAILY = new Set(['RSI2', 'HW80', 'D7']), ok = (rule, sym) => !ALLOW || (ALLOW[rule] || []).includes(sym);
  const uniq = a => [...new Set(a)];
  const hSyms = () => ALLOW ? uniq(Object.entries(ALLOW).filter(([r]) => !DAILY.has(r)).flatMap(([, v]) => v).concat(S.open.filter(x => !DAILY.has(x.rule)).map(x => x.sym))) : METALS;
  const dSyms = () => ALLOW ? uniq(Object.entries(ALLOW).filter(([r]) => DAILY.has(r)).flatMap(([, v]) => v).concat(S.open.filter(x => DAILY.has(x.rule)).map(x => x.sym))) : FXS0;
  let S = { v: 1, open: [], closed: [], fired: {}, last: {}, scanAt: 0, err: null, seq: 0, form: {}, fPush: {}, fN: {} };
  try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (j && j.v === 1) S = Object.assign(S, j); } catch (e) { }
  const RX = w => !/stop loss|^SL$|target|^TP|break.?even|stopped at entry/i.test(w || '');   /* v1.9.99 owner 25 Nov: a signal that drops by an EXIT RULE (time / candle / event, not SL or TP) is DELETED from the board + record */
  S.gone = S.gone || []; { const g = S.closed.filter(x => RX(x.why2)); if (g.length) { S.gone = g.concat(S.gone).slice(0, 300); S.closed = S.closed.filter(x => !RX(x.why2)); try { fs.writeFileSync(FILE, JSON.stringify(S)); } catch (e) { } log('[WS] 🗑 deleted ' + g.length + ' rule-exit signals from the board'); } }
  S.form = S.form || {}; S.fPush = S.fPush || {}; S.fN = S.fN || {};
  // ⏳ FORMING: a setup that is building but has NOT triggered yet (watch only — no entry until the signal fires)
  let F = {};
  function form(rule, sym, side, txt, lvl) { if (!ok(rule, sym) || S.open.some(x => x.rule === rule && x.sym === sym)) return; const k = rule + '|' + sym + '|' + side; const old = S.form[k]; F[k] = { k, rule, sym, side, txt, lvl, dp: dpOf(lvl || 1), since: old ? old.since : Date.now() };
    const day = Math.floor(Date.now() / DAY); if (!old && S.fPush[k] !== day && (S.fN[day] || 0) < 8 && !S.open.some(x => x.rule === rule && x.sym === sym)) { S.fPush[k] = day; S.fN[day] = (S.fN[day] || 0) + 1; try { o.onSignal && o.onSignal('forming', F[k], RULES[rule]); } catch (e) { } } }
  let saveT = null; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(S)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { log('[WS] save ' + e.message); } }, 400); };
  const dpOf = p => p >= 1000 ? 2 : p >= 100 ? 3 : p >= 10 ? 4 : 5;
  /* v1.9.86 7️⃣ D7 PROBATION (owner Nov 23): the 15-month replay showed D7 fading (2nd half −1.4R, last 90 days −5.2R).
     Live D7 trades closed from 23 Nov are counted for 30 days. Then it is decided ONCE: total ≥ 0 → D7 stays a normal rule;
     total < 0 → D7 becomes WATCH-ONLY (still shown, alerted and recorded with a 👀 tag, never in Forming / auto-trade). */
  const D7P = { since: Date.parse('2026-11-23T00:00:00Z'), days: 30 };
  function d7p(now = Date.now()) { const L = S.closed.concat(S.gone || []).filter(x => x.rule === 'D7' && (x.end || 0) >= D7P.since && !x.watchOnly), r = +L.reduce((a, x) => a + (+x.r || 0), 0).toFixed(2), until = D7P.since + D7P.days * DAY;
    if (now >= until) { const st = r < 0 ? 'watch' : 'ok';   /* v2.3.61 owner 27 Dec: the one-time verdict once saved n=0 while losing D7 trades sat in the book — recount from the book every scan and correct the verdict if the tally has changed */
      if (!S.d7 || S.d7.state !== st || S.d7.n !== L.length || S.d7.r !== r) { const first = !S.d7; S.d7 = { state: st, at: (S.d7 && S.d7.at) || now, n: L.length, r }; save(); log('[WS] 7️⃣ D7 probation ' + (first ? 'ended' : 'recount corrected') + ': ' + L.length + ' trades · ' + r + 'R → ' + (st === 'watch' ? 'WATCH-ONLY' : 'stays a normal rule')); } }
    return { since: D7P.since, until, n: L.length, w: L.filter(x => x.r > 0).length, r, state: S.d7 ? S.d7.state : 'probation', decidedAt: S.d7 ? S.d7.at : null }; }
  function open(rule, sym, dir, entry, sl, tp, extra, t) {
    if (!ok(rule, sym) || S.open.some(x => x.rule === rule && x.sym === sym)) return; const risk = Math.abs(entry - sl); if (!(risk > 0) || risk < 2 * M.costOf(sym, entry)) return;
    const crowd = o.brain ? o.brain.check(sym, dir) : null;   // v1.9.78 🧠 Brain: skip trades where the funds are already crowded
    if (crowd) { S.skip = S.skip || []; const key = rule + sym + dir + (t || 0); if (!S.skip.some(x => x.key === key)) { S.skip.unshift({ key, rule, sym, side: dir, entry, t: Date.now(), why: crowd }); S.skip = S.skip.slice(0, 60); save(); log('[WS brain] skipped ' + rule + ' ' + sym + ' · ' + crowd); } return; }
    const s = Object.assign({ id: 'W' + (++S.seq) + '-' + rule + '-' + sym, rule, sym, side: dir, entry, sl, tp, t: Date.now(), bar: t, dp: dpOf(entry), now: entry, st: 'open' }, extra || {});
    if (rule === 'D7' && d7p().state === 'watch') { s.watchOnly = true; s.why = '👀 Watch-only (D7 lost its 30-day probation) · ' + (s.why || ''); }
    const ag = rule === 'HW90' || rule === 'HW80' || rule === 'HWK' ? [] : S.open.concat(S.closed.slice(0, 60)).filter(x => x.rule !== rule && x.rule !== 'HW90' && x.rule !== 'HW80' && x.rule !== 'HWK' && !(rule === 'RSI2' && x.rule === 'RSI2') && x.sym === sym && x.side === dir && Date.now() - x.t <= 72 * H).map(x => x.rule); if (ag.length) { s.agree = [...new Set(ag)]; }   // ⭐ another rule agrees (test: PF 1.57 vs 1.19 alone)
    delete S.form[rule + '|' + sym + '|' + dir]; delete F[rule + '|' + sym + '|' + dir];
    S.open.push(s); save(); log('[WS] ' + rule + ' ' + sym + ' ' + (dir > 0 ? 'BUY' : 'SELL')); try { o.onSignal && o.onSignal('open', s, RULES[rule]); } catch (e) { }
  }
  function close(s, px, why, t) { s.exit = px; s.why2 = why; s.end = t; s.st = 'closed';
    s.r = +((s.side * (px - s.entry) - M.costOf(s.sym, s.entry)) / Math.abs(s.entry - s.sl)).toFixed(2);
    S.open = S.open.filter(x => x !== s); if (RX(why)) { s.del = true; S.gone.unshift(s); S.gone = S.gone.slice(0, 300); } else { S.closed.unshift(s); S.closed = S.closed.slice(0, 500); } save(); try { o.onSignal && o.onSignal('close', s, RULES[s.rule]); } catch (e) { } }
  // walk closed 1H candles since the last check: stop first, then target, then time / rule exit
  function walk(s, h1) { for (const b of h1) { const end = b.t + H; if (end <= (s.chk || s.bar)) continue;
      if (s.side > 0 ? b.l <= s.sl : b.h >= s.sl) return close(s, s.sl, 'stop loss', end);
      if (s.tp != null && (s.side > 0 ? b.h >= s.tp : b.l <= s.tp)) return close(s, s.tp, 'target reached', end);
      s.chk = end; s.now = b.c; if (s.until && end >= s.until) return close(s, b.c, s.rule === 'LWVB' ? 'end of day exit (23:00 UTC)' : 'time limit', end); } }
  let scanning = false;
  async function scan() { if (scanning) return; scanning = true; const now = Date.now(), cur = Math.floor(now / H) * H; F = {}; S.err = null;   /* v2.3.25 John: the error used to stick forever (an old Dec-19 OANDA 401 kept showing) — each scan now reports only its own errors */
    try {
      for (const sym of hSyms()) { try {
          const h1 = await M.candles(sym, 'h1', 60), h4 = await M.candles(sym, 'h4', 250), d1 = await M.candles(sym, 'd1', 260); if (h1.length < 30 || d1.length < 205) continue;
          for (const s of S.open.filter(x => x.sym === sym)) walk(s, h1);
          const d = dTrend(d1), last = h1[h1.length - 1], t = last.t + H, day = Math.floor(t / DAY), hr = new Date(last.t).getUTCHours();
          // ⚡ LWVB: day open + 0.5 × yesterday's range, checked on each new closed 1H candle 01–18 UTC
          if (d && hr >= 1 && hr <= 18 && now - t < 65 * 60e3 && S.last['LWVB' + sym] !== t && S.fired['LWVB' + sym] !== day) { S.last['LWVB' + sym] = t;
            const today = h1.filter(b => Math.floor(b.t / DAY) === day), pd = d1[d1.length - 1];
            if (today.length && pd && pd.t < day * DAY && new Date(today[0].t).getUTCHours() === 0) {
              const o0 = today[0].o, lvl = o0 + d * 0.5 * (pd.h - pd.l), first = !today.slice(0, -1).some(b => d > 0 ? b.c > lvl : b.c < lvl); if (first && (d > 0 ? last.c > lvl : last.c < lvl)) { S.fired['LWVB' + sym] = day; open('LWVB', sym, d, last.c, o0, null, { until: day * DAY + 23 * H, why: 'Closed beyond today’s open ' + (d > 0 ? '+' : '−') + ' 0.5 × yesterday’s range (' + lvl.toFixed(dpOf(lvl)) + ') with the daily trend' }, t); } } }
          try { const today = h1.filter(b => Math.floor(b.t / DAY) === day), pd = d1[d1.length - 1];   // ⏳ forming (metals)
            if (d && hr <= 17 && S.fired['LWVB' + sym] !== day && today.length && pd && pd.t < day * DAY) { const o0 = today[0].o, rg = pd.h - pd.l, lvl = o0 + d * 0.5 * rg, gap = d * (lvl - last.c);
              if (gap > 0 && gap <= 0.2 * rg) form('LWVB', sym, d, (d > 0 ? 'BUY' : 'SELL') + ' if a 1H candle closes ' + (d > 0 ? 'above ' : 'below ') + lvl.toFixed(dpOf(lvl)) + ' today (volatility breakout level)', lvl); }
            if (h4.length > 140) { const e20 = ema(h4, 20), a4 = atr(h4, 14), q = h4.length - 1, cc = h4[q].c; if (d && d * (cc - e20[q]) > 0 && Math.abs(cc - e20[q]) <= 0.6 * a4[q]) form('KPB', sym, d, 'Price is pulling back toward the 4H EMA20 (' + e20[q].toFixed(dpOf(cc)) + ') in the daily ' + (d > 0 ? 'uptrend' : 'downtrend') + ' · signal on a rejection candle', e20[q]);
              const m20 = sma(h4, 20), w = i => 4 * std(h4, i, 20) / m20[i]; let mn = Infinity; for (let k = q - 120; k < q - 4; k++) mn = Math.min(mn, w(k)); const e100 = ema(d1, 100), kd = d1.length - 1, wk = Math.sign(e100[kd] - e100[kd - 5]);
              if (wk && w(q) <= mn * 1.05) { const sd = std(h4, q, 20), lv = m20[q] + wk * 2 * sd; form('BBSQ', sym, wk, 'Squeeze building (bands at their tightest in 120 candles) · ' + (wk > 0 ? 'BUY on a 4H close above ' : 'SELL on a 4H close below ') + lv.toFixed(dpOf(lv)) + ' (also the 🎯 HIGH-WIN plan)', lv); } }
          } catch (e) { }
          // ⚗️ ALCM: the app's Alchemist as a strict engine, gold & silver only, on each new closed 1H candle
          if ((sym === 'XAUUSD' || sym === 'XAGUSD') && AL && ok('ALCM', sym) && now - t < 65 * 60e3 && S.last['ALCM' + sym] !== t && !S.open.some(x => x.rule === 'ALCM' && x.sym === sym)) { S.last['ALCM' + sym] = t;
            try { const H1 = await M.candles(sym, 'h1', 300), H4x = await M.candles(sym, 'h4', 300), D1 = await M.candles(sym, 'd1', 300), pk = AL.peerOf(sym), psym = pk && pk.sym;
              const peer = psym && METALS.includes(psym) ? { sym: psym, inv: pk.inv, h1: await M.candles(psym, 'h1', 300) } : null, j1 = H1.length - 1, c = H1[j1], p = H1[j1 - 1], A1 = atr(H1, 14);
              if (c && c.t + H === t) for (const dir of [1, -1]) { const v = AL.evaluate({ d: dir, t, h1: H1, h4: H4x, d1: D1, peer }); if (v.ch.story && v.ch.poi) form('ALCM', sym, dir, 'Storyline ' + (dir > 0 ? 'up' : 'down') + ' and price is at a fresh ' + ((v.poi && v.poi.kind) || 'zone') + ' · waiting for a 1H engulfing / close-out trigger', v.poi ? (dir > 0 ? v.poi.top : v.poi.bot) : c.c); if (!(v.ch.story && v.ch.poi && v.ch.trigger)) continue;
                const eng = dir > 0 ? c.c > c.o && p.c < p.o && c.c >= p.o && c.o <= p.c : c.c < c.o && p.c > p.o && c.c <= p.o && c.o >= p.c;
                const out1 = v.poi && (dir > 0 ? c.l <= v.poi.top && c.c > v.poi.top : c.h >= v.poi.bot && c.c < v.poi.bot); if (!eng && !out1) continue;
                const entry = c.c, sl = dir > 0 ? Math.min(v.invalidation, c.l - 0.1 * A1[j1]) : Math.max(v.invalidation, c.h + 0.1 * A1[j1]), risk = Math.abs(entry - sl);
                if (!(risk > 0) || risk / entry > 0.02 || risk < 3 * M.costOf(sym, entry)) continue; const room = v.obstacle != null ? Math.abs(v.obstacle - entry) / risk : 9; if (room < 2) continue;
                open('ALCM', sym, dir, entry, sl, entry + dir * Math.min(room * 0.9, 4) * risk, { until: t + 72 * H, why: 'Storyline W+D ' + (dir > 0 ? 'up' : 'down') + ' · ' + ((v.poi && v.poi.kind) || 'POI') + ' · ' + (eng ? 'engulfing' : 'close-out') + ' trigger · SNR ' + ((v.snr && v.snr.score) || 0) + ' · room ' + room.toFixed(1) + 'R' }, t); break; }
            } catch (e) { S.err = 'ALCM ' + sym + ': ' + e.message; } }
          // 4H rules on each new closed 4H candle
          const j = h4.length - 1, t4 = h4[j].t + H4;
          if (j > 140 && now - t4 < 65 * 60e3 && S.last['H4' + sym] !== t4) { S.last['H4' + sym] = t4; const b = h4[j], e20 = ema(h4, 20), a4 = atr(h4, 14);
            if (d) { const ok = d > 0 ? b.l <= e20[j] && b.c > e20[j] && b.c > b.o : b.h >= e20[j] && b.c < e20[j] && b.c < b.o;
              if (ok) { const sl = d > 0 ? b.l - a4[j] : b.h + a4[j]; open('KPB', sym, d, b.c, sl, b.c + d * 3 * Math.abs(b.c - sl), { until: t4 + 30 * H4, why: '4H pullback to EMA20 (' + e20[j].toFixed(dpOf(b.c)) + ') rejected with the daily trend' }, t4); const r0 = Math.abs(b.c - sl); open('HWK', sym, d, b.c, b.c - d * 2 * r0, b.c + d * 0.3 * r0, { until: t4 + 30 * H4, why: '4H pullback to EMA20 rejected with the daily trend · HIGH-WIN plan: stop 2× wider, quick target 0.3×' }, t4); } }
            const m20 = sma(h4, 20), w = i => 4 * std(h4, i, 20) / m20[i]; let mn = Infinity; for (let k = j - 120; k < j - 5; k++) mn = Math.min(mn, w(k)); let sq = false; for (let k = j - 5; k < j; k++) if (w(k) <= mn) sq = true;
            const e100 = ema(d1, 100), kd = d1.length - 1, wk = Math.sign(e100[kd] - e100[kd - 5]);
            if (sq) { const sd = std(h4, j, 20), up = b.c > m20[j] + 2 * sd, dn = b.c < m20[j] - 2 * sd; if ((up || dn) && wk === (up ? 1 : -1)) { const dd = up ? 1 : -1, sl = m20[j];                 open('BBSQ', sym, dd, b.c, sl, b.c + dd * 2 * Math.abs(b.c - sl), { until: t4 + 30 * H4, why: '4H Bollinger squeeze released ' + (dd > 0 ? 'upward' : 'downward') + ' (band width lowest in 120 candles)' }, t4); const r0 = Math.abs(b.c - sl); open('HW90', sym, dd, b.c, b.c - dd * 3 * r0, b.c + dd * 0.3 * r0, { until: t4 + 30 * H4, why: 'Same squeeze breakout, HIGH-WIN plan: wide stop (3× normal) and a small target (0.3× normal risk). Wins often, but one loss ≈ 10 wins' }, t4); } } }   // v1.9.75 main rule first (1 Forming trade per market)
        } catch (e) { S.err = sym + ': ' + e.message; } }
      // 🔄 daily forex rules (RSI2 · 🎯 HW80 · 7️⃣ D7): walk open trades, forming, new signals once per daily candle
      for (const sym of dSyms()) { try { const d1 = await M.candles(sym, 'd1', 260); if (d1.length < 210) continue; const k = d1.length - 1, td = d1[k].t + DAY, m5 = sma(d1, 5), c = d1[k].c;
          const lowC = q => { for (let z = q - 6; z < q; z++) if (d1[z].c <= d1[q].c) return false; return true; }, highC = q => { for (let z = q - 6; z < q; z++) if (d1[z].c >= d1[q].c) return false; return true; };
          for (const s of S.open.filter(x => (x.rule === 'RSI2' || x.rule === 'HW80' || x.rule === 'D7') && x.sym === sym)) { for (let q = 7; q <= k; q++) { const bd = d1[q], end = bd.t + DAY; if (end <= (s.chk || s.bar)) continue;
              if (s.side > 0 ? bd.l <= s.sl : bd.h >= s.sl) { close(s, s.sl, 'stop loss', end); break; }
              if (s.tp != null && (s.side > 0 ? bd.h >= s.tp : bd.l <= s.tp)) { close(s, s.tp, 'target reached', end); break; } s.chk = end; s.now = bd.c;
              if (s.rule === 'D7' ? (s.side > 0 ? highC(q) : lowC(q)) : (s.side > 0 ? bd.c > m5[q] : bd.c < m5[q])) { close(s, bd.c, s.rule === 'D7' ? 'closed at the 7-day ' + (s.side > 0 ? 'high' : 'low') : 'closed back beyond the 5-day average', end); break; }
              if (end >= s.until) { close(s, bd.c, 'time limit', end); break; } } }
          const r2 = rsi(d1, 2), m200 = sma(d1, 200), a20 = atr(d1, 20), a14 = atr(d1, 14), a100 = atr(d1, 100), tr = c > m200[k] ? 1 : c < m200[k] ? -1 : 0, vol = a14[k] >= a100[k];
          if (vol && tr && (tr > 0 ? r2[k] < 30 && r2[k] >= 10 : r2[k] > 70 && r2[k] <= 90)) form('RSI2', sym, tr, 'RSI(2) at ' + r2[k].toFixed(1) + ' · a ' + (tr > 0 ? 'BUY' : 'SELL') + ' fires if a daily candle closes with RSI(2) ' + (tr > 0 ? 'under 10' : 'over 90') + ' (also the 🎯 HIGH-WIN plan)', c);
          if (tr) { let ext = tr > 0 ? Infinity : -Infinity; for (let z = k - 5; z <= k; z++) ext = tr > 0 ? Math.min(ext, d1[z].c) : Math.max(ext, d1[z].c); if (Math.abs(c - ext) <= 0.3 * a20[k] && !(tr > 0 ? lowC(k) : highC(k))) form('D7', sym, tr, (tr > 0 ? 'BUY' : 'SELL') + ' fires if today closes ' + (tr > 0 ? 'below ' : 'above ') + ext.toFixed(dpOf(c)) + ' (the 7-day ' + (tr > 0 ? 'lowest' : 'highest') + ' close)', ext); }
          if (S.last['RSI2' + sym] === td || now - td > 6 * H) continue; S.last['RSI2' + sym] = td;
          let dir = 0; if (vol) { if (c > m200[k] && r2[k] < 10) dir = 1; else if (c < m200[k] && r2[k] > 90) dir = -1; }
          if (dir) { const sl = c - dir * 3 * a20[k], why = 'RSI(2) ' + r2[k].toFixed(1) + ' · ' + (dir > 0 ? 'above' : 'below') + ' the 200-day average (' + m200[k].toFixed(dpOf(c)) + ')';
            open('RSI2', sym, dir, c, sl, null, { until: td + 10 * DAY, why }, td); open('HW80', sym, dir, c, sl, c + dir * 0.2 * 3 * a20[k], { until: td + 10 * DAY, why: why + ' · quick target 0.2R' }, td); }
          let d7 = 0; if (c > m200[k] && lowC(k)) d7 = 1; else if (c < m200[k] && highC(k)) d7 = -1;
          if (d7) open('D7', sym, d7, c, c - d7 * 3 * a20[k], null, { until: td + 15 * DAY, why: 'Closed at the ' + (d7 > 0 ? 'lowest' : 'highest') + ' close of 7 days, ' + (d7 > 0 ? 'above' : 'below') + ' the 200-day average' }, td);
          await new Promise(r => setTimeout(r, 120)); } catch (e) { S.err = sym + ': ' + e.message; } }
      for (const [k, v] of Object.entries(S.form)) if (!F[k] && v.rule === 'ALCM' && now - v.since < 3 * H && !S.open.some(x => x.rule === 'ALCM' && x.sym === v.sym)) F[k] = v;   // ALCM forming lasts up to 3 h
      S.form = F; const dd = Math.floor(now / DAY); for (const k of Object.keys(S.fN)) if (+k < dd - 2) delete S.fN[k]; for (const k of Object.keys(S.fPush)) if (S.fPush[k] < dd - 2) delete S.fPush[k];
      S.scanAt = now; try { d7p(now); } catch (e) { } save();
    } catch (e) { S.err = e.message; log('[WS] scan ' + e.message); }
    scanning = false; }
  async function watch() { for (const s of S.open.slice()) { try { const px = await M.price(s.sym); if (!isFinite(px)) continue; s.now = px;
      if (s.side > 0 ? px <= s.sl : px >= s.sl) close(s, s.sl, 'stop loss', Date.now()); else if (s.tp != null && (s.side > 0 ? px >= s.tp : px <= s.tp)) close(s, s.tp, 'target reached', Date.now()); } catch (e) { } } }
  const timers = [];
  function start() { const tick = () => { const now = Date.now(), cur = Math.floor(now / H) * H; if (!scanning && (now - S.scanAt > 70 * 60e3 || (cur > S.scanAt && now - cur > 40e3))) scan(); };
    const a = setInterval(tick, 60e3), b = setInterval(() => { if (S.open.length) watch(); }, 180e3), c = setTimeout(tick, 60e3); [a, b, c].forEach(x => x.unref && x.unref()); timers.push(a, b, c);
    log('[WS] 🏦 Wall Street desk started (' + Object.keys(RULES).length + ' rules · ' + (ALLOW ? uniq(hSyms().concat(dSyms())).join(', ') : (METALS.length + FXS0.length) + ' markets') + ' · hourly)'); }
  const stat = L => { const n = L.length, w = L.filter(x => x.r > 0).length, r = L.reduce((a, x) => a + (+x.r || 0), 0); return { n, w, win: n ? +(100 * w / n).toFixed(1) : null, r: +r.toFixed(2) }; };
  function payload(owner) { const IN = x => !o.sec || !x || o.sec().has(x.sym), SC = S.closed.filter(IN), SO = S.open.filter(IN), SP = (S.pend || []).filter(IN);   /* v2.0.15 📂 owner: delete everything that is not in this folder's section */ const openL = SO.map(s => ({ ...s, rNow: s.now != null ? +((s.side * (s.now - s.entry)) / Math.abs(s.entry - s.sl)).toFixed(2) : null }));
    const fr = o.formRules ? o.formRules() : [];
    const rules = Object.entries(RULES).filter(([k]) => !ALLOW || (ALLOW[k] || []).length || SO.some(x => x.rule === k)).map(([k, r]) => ({ k, ...r, ...(ALLOW ? { mk: (ALLOW[k] || []).length ? (ALLOW[k] || []).map(s => ({ XAUUSD: 'Gold', XAGUSD: 'Silver', BTCUSD: 'Bitcoin', ETHUSD: 'Ethereum' })[s] || s).join(' · ') : '⏸ off for new signals (an open trade is finishing)', on: (ALLOW[k] || []).length > 0, syms: ALLOW[k] || [] } : {}), live: stat(SC.filter(x => x.rule === k)), open: SO.filter(x => x.rule === k).length, form: fr.includes(k) && !(k === 'D7' && S.d7 && S.d7.state === 'watch') }));
    return { at: Date.now(), scanAt: S.scanAt, err: owner ? S.err : null, forming: Object.values(S.form || {}).filter(IN).sort((a, b) => b.since - a.since), open: openL, closed: SC.slice(0, 200), stats: stat(SC), rules, d7: d7p(), formRules: fr, brain: o.brain ? { ...o.brain.view(), skipped: (S.skip || []).slice(0, 30) } : null }; }
  return { start, scan, payload, RULES, _S: () => S };
};
