'use strict';
/* v2.0.32 🖤 OBSIDIAN 98 · ₿ BTC · ETH — owner Nov 29: "build a folder for me that is fully focused on BTC eth and it win rate must be 98%"
   Owner choices: inside Sentinel FX Prime · 15m + 1H + 4H · 📒 Forming + phone push (own lane, never cTrader).
   Engine = the SNIPER X 98 setup (stop-hunt sweep → displacement + FVG → order block → real liquidity target), market entry,
   v2.0.33: ¼ at a small first target, the rest (¾) locked at that target and run to the liquidity target.
   One rule set per timeframe, picked on 2017-22 Binance data and checked on unseen 2023-26 (research/cx*.js in Atlas):
     15m : stop 20× the structure risk · T1 0.20 · lock 0.133 · only when ADX(14) > 22 and price is within 1 ATR of the setup
     1H  : stop 10× · T1 0.15 · lock 0.10 · only when the setup's own reward:risk to the liquidity target is ≥ 3
     4H  : stop 10× · T1 0.15 · lock 0.10 (the Obsidian 98 plan)
   Always: T2 must lie beyond T1, cost 0.14 % round trip is inside T1 and the lock, 1 trade per coin per timeframe.
   Data: Binance spot klines (UTC) with OKX perpetual as backup — the same candles the plan was tested on. */
const fs = require('fs'), path = require('path'), SN = require('../d98/sniper90'), CC = require('../lib/chartcheck'), P = SN.P, O98 = require('../lib/o98plan');   /* v2.2.17 */
const COINS = [{ sym: 'BTCUSD', id: 'BTCUSDT', coin: 'BTC', dp: 1 }, { sym: 'ETHUSD', id: 'ETHUSDT', coin: 'ETH', dp: 2 }, { sym: 'SOLUSD', id: 'SOLUSDT', coin: 'SOL', dp: 2 }];
const COST = 0.0014, PART = 0.25, PART2 = 0.25, K3 = 3;   /* v2.0.40 T3: lanes tested best with T3 = 3× the T2 distance (665 trades · 7.04R → 7.82R, same win rate) */   /* v2.0.33: ¼ closed at T1, the stop on the rest → T1 (lock = T1) */
const LANES = {
  '15m': { ms: 9e5, okx: '15m', slx: 20, q1: 0.2, ql: 0.2, rule: 'ADX > 22 · price within 1 ATR of the setup', ok: g => g.chase < 1 && g.adx > 22 },
  '1h': { ms: 36e5, okx: '1H', slx: 10, q1: 0.15, ql: 0.15, rule: 'setup reward:risk ≥ 3', ok: g => g.rr >= 3 },
  '4h': { ms: 144e5, okx: '4H', slx: 10, q1: 0.15, ql: 0.15, rule: 'the 98 plan', ok: () => true } };
const TFS = Object.keys(LANES), NB = 1000, H = 3600e3;

function make({ DATA, event = () => { }, log = () => { } }) {
  const FILE = path.join(DATA, 'c98.json');
  let S = { v: 1, lanes: {}, open: [], closed: [], log: [], bench: {}, kill: false, scanAt: 0, err: '', start: Date.now() };
  try { S = Object.assign(S, JSON.parse(fs.readFileSync(FILE, 'utf8'))); } catch (e) { }
  const save = () => { try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(S)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { log('[C98] save ' + e.message); } };
  const say = (kind, txt, t = Date.now()) => { S.log.unshift({ t, kind, txt }); if (S.log.length > 200) S.log.length = 200; log('[C98] ' + txt); };
  const ev = (k, s) => { try { event(k, s, !!S.bench[s.tf]); } catch (e) { log('[C98] event ' + e.message); } };
  const BARS = {}, NOW = {}, LAST = {};   /* v2.1.89 LAST = the last closed candle, the price of last resort */
  const fmt = (s, v) => v == null ? '—' : (+v).toFixed((COINS.find(c => c.sym === s.sym) || { dp: 2 }).dp);
  /* v2.1.89 one price authority: live app tick → desk tick → last closed candle. Never null while we hold a candle. */
  function nowOf(sym) {
    try { const LP = global.__C98_PX; const q = LP && LP(sym); if (q && Number.isFinite(q.px)) return q.px; } catch (e) { }
    const n = NOW[sym]; if (n && Number.isFinite(n.px)) return n.px;
    const l = LAST[sym]; if (l && Number.isFinite(l.c)) return l.c;
    return null;
  }
  /* v2.1.89 boot prices: one cheap recent candle per market so the desk has a price in seconds, not minutes */
  async function warmPrices() { for (const c of COINS) { try {
      const got = await fetchBars(c, '15m', 3);
      const last = got && got[got.length - 1]; if (last) { LAST[c.sym] = last; NOW[c.sym] = { px: last.c, t: Date.now(), src: 'warm' }; }
    } catch (e) { } } try { save(); } catch (e) { } }
  /* v2.1.89 one price authority: live app tick → desk tick → last closed candle. Never null while we hold a candle. */
  function nowOf(sym) {
    try { const LP = global.__C98_PX; const q = LP && LP(sym); if (q && Number.isFinite(q.px)) return q.px; } catch (e) { }
    const n = NOW[sym]; if (n && Number.isFinite(n.px)) return n.px;
    const l = LAST[sym]; if (l && Number.isFinite(l.c)) return l.c;
    return null;
  }
  /* v2.1.89 boot prices: one cheap recent candle per market so the desk has a price in seconds, not minutes */
  async function warmPrices() { for (const c of COINS) { try {
      const got = await fetchBars(c, '15m', 3);
      const last = got && got[got.length - 1]; if (last) { LAST[c.sym] = last; NOW[c.sym] = { px: last.c, t: Date.now(), src: 'warm' }; }
    } catch (e) { } } try { save(); } catch (e) { } }
  /* v2.1.89 one price authority: live app tick → desk tick → last closed candle. Never null while we hold a candle. */
  function nowOf(sym) {
    try { const LP = global.__C98_PX; const q = LP && LP(sym); if (q && Number.isFinite(q.px)) return q.px; } catch (e) { }
    const n = NOW[sym]; if (n && Number.isFinite(n.px)) return n.px;
    const l = LAST[sym]; if (l && Number.isFinite(l.c)) return l.c;
    return null;
  }
  /* v2.1.89 boot prices: one cheap recent candle per market so the desk has a price in seconds, not minutes */
  async function warmPrices() { for (const c of COINS) { try {
      const got = await fetchBars(c, '15m', 3);
      const last = got && got[got.length - 1]; if (last) { LAST[c.sym] = last; NOW[c.sym] = { px: last.c, t: Date.now(), src: 'warm' }; }
    } catch (e) { } } try { save(); } catch (e) { } }
  /* v2.1.89 one price authority: live app tick → desk tick → last closed candle. Never null while we hold a candle. */
  function nowOf(sym) {
    try { const LP = global.__C98_PX; const q = LP && LP(sym); if (q && Number.isFinite(q.px)) return q.px; } catch (e) { }
    const n = NOW[sym]; if (n && Number.isFinite(n.px)) return n.px;
    const l = LAST[sym]; if (l && Number.isFinite(l.c)) return l.c;
    return null;
  }
  /* v2.1.89 boot prices: one cheap recent candle per market so the desk has a price in seconds, not minutes */
  async function warmPrices() { for (const c of COINS) { try {
      const got = await fetchBars(c, '15m', 3);
      const last = got && got[got.length - 1]; if (last) { LAST[c.sym] = last; NOW[c.sym] = { px: last.c, t: Date.now(), src: 'warm' }; }
    } catch (e) { } } try { save(); } catch (e) { } }
  /* v2.1.89 one price authority: live app tick → desk tick → last closed candle. Never null while we hold a candle. */
  function nowOf(sym) {
    try { const LP = global.__C98_PX; const q = LP && LP(sym); if (q && Number.isFinite(q.px)) return q.px; } catch (e) { }
    const n = NOW[sym]; if (n && Number.isFinite(n.px)) return n.px;
    const l = LAST[sym]; if (l && Number.isFinite(l.c)) return l.c;
    return null;
  }
  /* v2.1.89 boot prices: one cheap recent candle per market so the desk has a price in seconds, not minutes */
  async function warmPrices() { for (const c of COINS) { try {
      const got = await fetchBars(c, '15m', 3);
      const last = got && got[got.length - 1]; if (last) { LAST[c.sym] = last; NOW[c.sym] = { px: last.c, t: Date.now(), src: 'warm' }; }
    } catch (e) { } } try { save(); } catch (e) { } }

  async function getJ(u) { let last = ''; for (let k = 0; k < 3; k++) { try { const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 SentinelPrimeC98/1.0' }, signal: AbortSignal.timeout(20000) }); if (r.ok) return await r.json(); last = 'HTTP ' + r.status; } catch (e) { last = e.message; } await new Promise(r => setTimeout(r, 700 * (k + 1))); } throw new Error(last); }
  async function fetchBars(c, tf, n) { const L = LANES[tf];
    try { const j = await getJ(`https://data-api.binance.vision/api/v3/klines?symbol=${c.id}&interval=${tf}&limit=${n}`); return j.map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], done: +x[6] < Date.now() })); }
    catch (e) { const out = []; let after = '';   /* backup: OKX perpetual, same UTC boundaries */
      while (out.length < n) { const j = await getJ(`https://www.okx.com/api/v5/market/${after ? 'history-' : ''}candles?instId=${c.coin}-USDT-SWAP&bar=${L.okx}&limit=${after ? 100 : 300}${after ? '&after=' + after : ''}`); const d = j.data || []; if (!d.length) break;
        for (const x of d) out.push({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], done: x[8] === '1' }); after = d[d.length - 1][0]; if (n <= 300) break; }
      return out.sort((a, b) => a.t - b.t); } }
  async function bars(c, tf) { const k = tf + ':' + c.sym; let B = BARS[k];
    const got = await fetchBars(c, tf, B && B.length >= 400 ? 6 : NB); if (!got.length) throw new Error('no candles');
    if (!B || got.length >= 400) B = got; else { const m = new Map(B.map(b => [b.t, b])); for (const b of got) m.set(b.t, b); B = [...m.values()].sort((a, b) => a.t - b.t).slice(-NB); }
    BARS[k] = B; const last = B[B.length - 1]; LAST[c.sym] = last; if (tf === '15m' || !NOW[c.sym] || Date.now() - NOW[c.sym].t > 120e3) NOW[c.sym] = { px: last.c, t: Date.now() };
    return B.filter(b => b.done); }

  /* setup at closed candle i → features exactly as in the research (cx.js) */
  function setupAt(C, i, A, ALL, DX, done) { const g = SN.detect(C, i, A, done, ALL); if (!g) return null; done.add(g.key);
    const dep = Math.abs(g.sweep.ext - g.sweep.lvl) / g.atr; if (dep < P.minDepth) return null;
    return { key: g.key, side: g.side, sl: g.sl, tp: g.tp, c: C[i].c, rr: g.rr, dep, adx: DX[i] || 0, chase: Math.abs(C[i].c - g.entry) / g.atr, t: C[i].t }; }
  function planOf(g, tf, sym) { const L = LANES[tf], side = g.side, e = g.c, rk = (e - g.sl) * side; if (!(rk > 0) || (g.tp - e) * side <= 0) return null;
    const cp = e * COST, fx = O98.fix(sym, e, side, rk, L.slx, L.q1, cp); if (!fx) return null; const sl = fx.sl, p1 = fx.p1, lock = e + side * (L.ql * rk + cp); if ((g.tp - p1) * side <= 0) return null; if (!O98.ok(sym, e, side, sl, p1, g.tp)) return null;   /* v2.2.17 geometry authority */
    return { entry: e, sl, p1, lock, tp: g.tp }; }

  function rOf(s, exit) { const R1 = Math.abs(s.entry - s.sl), d = s.side, f1 = s.t1 ? PART : 0, f2 = s.t2 ? PART2 : 0; return f1 * (s.p1 - s.entry) * d / R1 + f2 * (s.tp - s.entry) * d / R1 + (1 - f1 - f2) * (exit - s.entry) * d / R1 - s.entry * COST / R1; }   /* v2.0.40 + ¼ at T2 */
  function close(s, exit, why, now) { s.exit = exit; s.why2 = why; s.r = +rOf(s, exit).toFixed(4); s.end = now; s.st = 'closed';
    S.open = S.open.filter(x => x !== s); S.closed.unshift(s); if (S.closed.length > 300) S.closed.length = 300;
    say(s.r > 0 ? 'win' : 'loss', `${s.r > 0 ? '✅' : '❌'} ${s.tf} ${s.sym} ${s.side > 0 ? 'BUY' : 'SELL'} closed · ${why} at ${fmt(s, exit)} · ${s.r >= 0 ? '+' : ''}${s.r.toFixed(3)}R`, now);
    ev('close', s); const lane = S.closed.filter(x => x.tf === s.tf && !x.dup && x.end > (S.resumeAt && S.resumeAt[s.tf] || 0)), tot = lane.reduce((a, x) => a + x.r, 0);
    if (tot < 0 && !S.bench[s.tf]) { S.bench[s.tf] = { t: now, why: `${s.tf} lane total ${tot.toFixed(3)}R is below 0R — new ${s.tf} signals paused (owner can resume)` }; say('bench', '⏸ ' + S.bench[s.tf].why, now); ev('bench', { tf: s.tf, why: S.bench[s.tf].why }); } }
  function t2(s, now, how) { if (!s.t1) t1(s, now, how); s.t2 = true; s.t2At = now; say('t2', `💰💰 ${s.tf} ${s.sym} T2 ${fmt(s, s.tp)} reached${how} — close ¼ more, stop on the last ½ → ${fmt(s, s.tp)} · runner to T3 ${fmt(s, s.t3)}`, now); ev('tp2', s); }   /* v2.0.40 T3 */
  function t1(s, now, how) { s.t1 = true; s.t1At = now; say('t1', `💰 ${s.tf} ${s.sym} T1 ${fmt(s, s.p1)} reached${how} — close ¼, stop on the rest → ${fmt(s, s.lock)}`, now); ev('tp1', s); }

  /* manage one open trade: closed candles of its own timeframe (exactly as tested) + the live price between closes */
  function manage(s, C) { const L = LANES[s.tf], up = s.side > 0, now = Date.now(), R3 = s.t3 != null;   /* v2.0.40: ¼ T1 · ¼ T2 · ½ runner to T3 (stop → T2) */
    const RW = 'runner stop at T2 (¼ + ¼ banked earlier)', LW = 'lock (¼ banked earlier)', hit = (b, v) => up ? b.h >= v : b.l <= v;
    for (const b of C) { if (b.t <= s.chkT) continue; s.chkT = b.t; const r2 = s.t2 && b.t > s.t2At, r1 = s.t1 && b.t > s.t1At, stop = r2 ? s.tp : r1 ? s.lock : s.sl;
      if (up ? b.l <= stop : b.h >= stop) { close(s, stop, r2 ? RW : r1 ? LW : 'stop loss', b.t + L.ms); return; }
      const ok = b.t !== s.barT + L.ms || (up ? b.c >= s.entry : b.c <= s.entry);
      if (ok && !s.t1 && hit(b, s.p1)) t1(s, b.t + L.ms - 1, ' on the candle');
      if (ok && hit(b, s.tp)) { if (!R3) { close(s, s.tp, 'target (liquidity)', b.t + L.ms); return; } if (!s.t2) t2(s, b.t + L.ms - 1, ' on the candle'); }
      if (ok && R3 && s.t2 && hit(b, s.t3)) { close(s, s.t3, 'T3 (runner target)', b.t + L.ms); return; } }
    const n = NOW[s.sym]; if (!n || now - n.t > 180e3) return; const px = n.px, hp = v => up ? px >= v : px <= v;
    if (!s.t1 && hp(s.p1)) { t1(s, now, ' (live price)'); return; }
    if (!R3 && hp(s.tp)) { close(s, s.tp, 'target (liquidity)', now); return; }
    if (R3 && !s.t2 && hp(s.tp)) { t2(s, now, ' (live price)'); return; }
    if (R3 && s.t2 && hp(s.t3)) { close(s, s.t3, 'T3 (runner target)', now); return; }
    const stop = s.t2 ? s.tp : s.t1 ? s.lock : s.sl; if (up ? px <= stop : px >= stop) close(s, stop, s.t2 ? RW : s.t1 ? LW : 'stop loss', now); }

  async function lane(c, tf) { const L = LANES[tf], k = tf + ':' + c.sym, C = await bars(c, tf); if (C.length < 400) throw new Error(`${k}: only ${C.length} candles`);
    const st = S.lanes[k] || (S.lanes[k] = { done: [], lastT: 0 }), done = new Set(st.done), last = C[C.length - 1];
    if (Date.now() - (last.t + L.ms) > 3 * L.ms + 15 * 60e3) throw new Error(`${k}: candles are stale`);
    for (const s of S.open.filter(x => x.tf === tf && x.sym === c.sym)) manage(s, C);
    if (st.lastT >= last.t) return;
    const A = SN.atrA(C), ALL = SN.swingIdx(C, C.length - 1, P.K), DX = CC.adx(C).ADX, warm = !st.lastT;
    for (let i = 81; i < C.length; i++) { if (C[i].t <= st.lastT) continue; const g = setupAt(C, i, A, ALL, DX, done); if (!g || warm) continue;
      const nm = `${tf} ${c.sym} ${g.side > 0 ? 'BUY' : 'SELL'}`;
      if (!L.ok(g)) { say('skip', `· ${nm} setup skipped — needs ${L.rule}`, C[i].t + L.ms); continue; }
      const pl = planOf(g, tf, c.sym); if (!pl) { say('skip', `· ${nm} setup skipped — target too close`, C[i].t + L.ms); continue; }
      if (S.open.some(x => x.tf === tf && x.sym === c.sym)) { say('skip', `· ${nm} setup skipped — a ${tf} ${c.sym} trade is already open`, C[i].t + L.ms); continue; }
      if (Date.now() - (C[i].t + L.ms) > Math.min(4 * L.ms, 4 * H)) {   /* v2.0.44 catch-up: a setup found up to 4 candles late (max 4h) is still sent IF the price is still near the entry (the <50%-to-T1 check below) */
        say('skip', `· ${nm} setup at ${new Date(C[i].t + L.ms).toISOString().slice(5, 16)} UTC not sent — found too late (server was offline)`); continue; }
      if (S.kill) { say('skip', `· ${nm} setup not sent — signals are stopped (owner)`); continue; }
      if (S.bench[tf]) { say('skip', `· ${nm} setup not sent — the ${tf} lane is paused`); continue; }
      const n = NOW[c.sym], px = n && Date.now() - n.t < 180e3 ? n.px : pl.entry, prog = (px - pl.entry) * g.side / ((pl.p1 - pl.entry) * g.side);
      if (prog >= 0.5) { say('skip', `· ${nm} not sent — price ${fmt({ sym: c.sym }, px)} already ${Math.round(100 * prog)}% of the way to T1`); continue; }
      if ((px - pl.sl) * g.side <= 0) continue;
      const s = { id: tf + c.sym + Date.now().toString(36), tf, sym: c.sym, side: g.side, entry: +px, close0: pl.entry, sl: pl.sl, p1: pl.p1, lock: pl.lock, tp: pl.tp, t3: +px + K3 * (pl.tp - +px), barT: C[i].t, chkT: C[i].t, t: Date.now(), st: 'open',
        adx: +g.adx.toFixed(1), rr: +g.rr.toFixed(2), slPct: +(100 * Math.abs(px - pl.sl) / px).toFixed(2), why: `SNIPER X 98 on ${tf}: sweep ${g.dep.toFixed(2)} ATR past the level → displacement + FVG → order block · ADX ${g.adx.toFixed(0)} · target = opposite liquidity` };
      S.open.push(s); say('open', `🎯 ${nm} NOW @ ${fmt(s, s.entry)} · ⛔ ${fmt(s, s.sl)} · T1 ${fmt(s, s.p1)} · lock ${fmt(s, s.lock)} · T2 ${fmt(s, s.tp)} · T3 ${fmt(s, s.t3)}`); ev('open', s); }
    st.done = [...done].slice(-400); st.lastT = last.t; if (warm) say('warm', `● ${tf} ${c.sym} watching (${C.length} candles loaded)`); }

  let busy = false, iv = null;
  let busyAt = 0;
  async function cycle() { if (busy && Date.now() - busyAt < 5 * 60e3) return; busy = true; busyAt = Date.now(); const errs = [];   /* v2.0.44 a stuck scan can never block the desk for more than 5 min */
    try { for (const c of COINS) for (const tf of TFS) { try { await lane(c, tf); } catch (e) { errs.push(e.message); } } S.err = errs.join(' · '); S.scanAt = Date.now(); if (errs.length && Date.now() - (S.errLogAt || 0) > 30 * 60e3) { S.errLogAt = Date.now(); say('err', '⚠️ data feed: ' + S.err.slice(0, 200)); } save(); }
    finally { busy = false; } }
  function stats(a) { const n = a.length, w = a.filter(x => x.r > 0).length; return { n, w, win: n ? +(100 * w / n).toFixed(1) : null, R: +a.reduce((s, x) => s + x.r, 0).toFixed(3) }; }
  function state() { const live = S.closed.filter(x => !x.dup);
    return { coins: COINS.map(c => ({ sym: c.sym, dp: c.dp, px: nowOf(c.sym) })), lanes: TFS.map(tf => ({ tf, rule: LANES[tf].rule, plan: { slx: LANES[tf].slx, q1: LANES[tf].q1, ql: LANES[tf].ql }, bench: S.bench[tf] || null, open: S.open.filter(x => x.tf === tf).length, ...stats(live.filter(x => x.tf === tf)) })),
      open: S.open.map(s => ({ ...s, now: NOW[s.sym] ? NOW[s.sym].px : null, rNow: NOW[s.sym] ? +rOf(s, NOW[s.sym].px).toFixed(3) : null })), closed: S.closed.slice(0, 60), live: stats(live), log: S.log.slice(0, 60), kill: S.kill, scanAt: S.scanAt, err: S.err }; }
  function op(b) { const o = b.op;
    if (o === 'kill') { S.kill = true; say('owner', '🛑 Signals stopped by the owner'); }
    else if (o === 'unkill') { S.kill = false; say('owner', '▶ Signals switched back on by the owner'); }
    else if (o === 'resume') { const tf = TFS.includes(b.tf) ? [b.tf] : TFS; S.resumeAt = S.resumeAt || {}; for (const t of tf) { if (S.bench[t]) { delete S.bench[t]; S.resumeAt[t] = Date.now(); say('owner', `▶ ${t} lane resumed by the owner`); } } }
    else return false; save(); return true; }
  return { cycle, state, op, barsOf: (tf, sym) => (BARS[tf + ':' + sym] || []).filter(b => b.done !== false), nowOf: sym => NOW[sym], start(delay = 20e3) { warmPrices().catch(() => { }); setTimeout(() => { cycle(); iv = setInterval(cycle, (+process.env.C98_EVERY_SEC || 60) * 1e3); }, delay); }, stop() { clearInterval(iv); },
    _S: () => S, _set: (k, v) => { NOW[k] = v; }, LANES, COINS, planOf, setupAt }; }
module.exports = { make, LANES, COINS };
