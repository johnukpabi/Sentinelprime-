'use strict';
/* v2.0.38 🥇 METALS 98 — owner Nov 29: "Metal on 98" · "Add it on 98 also": a folder fully focused on metals, same SNIPER X 98 setup + 98 plan as 🖤 OBSIDIAN 98 · ₿ BTC · ETH.
   Gold XAUUSD · Silver XAGUSD · Platinum XPTUSD · Palladium XPDUSD · OANDA candles (the same candles the rules were tested on).
   One rule set per timeframe, picked on OANDA history before 2022 and checked on unseen 2022-26 (atlas/research/msim*.js, mchk.js):
     15m : stop 40× the structure risk · T1 0.05 · lock = T1 · only with the 800-EMA trend and ADX(14) > 22   → 163 trades 2016-26, all won (IS 91/91 · unseen 72/72)
     1H  : stop 20× · T1 0.15 · lock = T1 · only with the 800-EMA trend                                     → 72 trades 2012-26, all won (IS 49/49 · unseen 23/23)
     4H  : no metal-only 4H rule held 98% on unseen data → the metals of 🖤 OBSIDIAN 98 (4H) are shown in this folder instead.
   v2.0.39 🛢 OIL — owner Nov 30: "Oil and add it too": WTI USOIL (WTICO_USD) + Brent UKOIL (BCO_USD) join this folder with their own lanes,
   picked on OANDA oil history before 2022 and checked on unseen 2022-26 (atlas/research/ox.js, osim*.js, ochk2.js):
     oil 15m : stop 10× · T1 0.10 · lock = T1 · only with the 50-EMA trend   → 81 trades 2016-26, all won (IS 44/44 · unseen 37/37)
     oil 1H  : stop 20× · T1 0.15 · lock = T1 · every setup                    → 93 trades 2012-26, all won (IS 62/62 · unseen 31/31 · costs ×2 still 100%)
     oil 4H  : 🖤 OBSIDIAN 98 already watches USOIL + UKOIL on 4H → shown in this folder.
   Always: T2 beyond T1, costs per metal inside T1 and the lock, ¼ closed at T1, the stop on the rest → T1, 1 trade per metal per timeframe. */
const fs = require('fs'), path = require('path'), SN = require('../d98/sniper90'), CC = require('../lib/chartcheck'), P = SN.P, O98 = require('../lib/o98plan');   /* v2.2.17 */
/* v2.1.87 the exchange contract module, loaded here so this file never depends on server boot order */
const YSX = (() => { try { return require('../lib/yahoo-src'); } catch (e) { return null; } })();
const LAST = {};   /* v2.1.88 last closed candle per symbol — the price of last resort */
const COINS = [{ sym: 'XAUUSD', id: 'XAU_USD', dp: 2, cost: 0.0004, name: 'Gold' }, { sym: 'XAGUSD', id: 'XAG_USD', dp: 3, cost: 0.0012, name: 'Silver' }, { sym: 'XPTUSD', id: 'XPT_USD', dp: 2, cost: 0.003, name: 'Platinum' }, { sym: 'XPDUSD', id: 'XPD_USD', dp: 2, cost: 0.0045, name: 'Palladium' },
  { sym: 'USOIL', id: 'WTICO_USD', dp: 3, cost: 0.0012, name: 'WTI Oil', grp: 'oil' }, { sym: 'UKOIL', id: 'BCO_USD', dp: 3, cost: 0.0012, name: 'Brent Oil', grp: 'oil' }];
const COSTOF = sym => (COINS.find(c => c.sym === sym) || { cost: 0.002 }).cost, PART = 0.25, PART2 = 0.25, K3 = 3;   /* v2.0.40 T3: lanes tested best with T3 = 3× the T2 distance (665 trades · 7.04R → 7.82R, same win rate) */   /* v2.0.33: ¼ closed at T1, the stop on the rest → T1 (lock = T1) */
const LANES = {
  '15m': { tf: '15m', grp: 'metal', ms: 9e5, g: 'M15', slx: 40, q1: 0.05, ql: 0.05, rule: 'metals · with the 800-EMA trend · ADX > 22', ok: g => g.tr800 === g.side && g.adx > 22 },
  '1h': { tf: '1h', grp: 'metal', ms: 36e5, g: 'H1', slx: 20, q1: 0.15, ql: 0.15, rule: 'metals · with the 800-EMA trend', ok: g => g.tr800 === g.side },
  'oil15m': { tf: '15m', grp: 'oil', ms: 9e5, g: 'M15', slx: 10, q1: 0.1, ql: 0.1, rule: '🛢 oil · with the 50-EMA trend', ok: g => g.tr50 === g.side },
  'oil1h': { tf: '1h', grp: 'oil', ms: 36e5, g: 'H1', slx: 20, q1: 0.15, ql: 0.15, rule: '🛢 oil · every setup', ok: () => true } };
const TFS = ['15m', '1h'], LKS = Object.keys(LANES), NB = 3000, H = 3600e3;
const lkOf = (sym, tf) => ((COINS.find(c => c.sym === sym) || {}).grp === 'oil' ? 'oil' : '') + tf, lkS = s => s.lk || lkOf(s.sym, s.tf), TFMS = { '15m': 9e5, '1h': 36e5 }, TFG = { '15m': 'M15', '1h': 'H1' };   /* v2.0.39 lane key = group + timeframe */

function make({ DATA, event = () => { }, log = () => { } }) {
  const FILE = path.join(DATA, 'm98.json');
  let S = { v: 1, lanes: {}, open: [], closed: [], log: [], bench: {}, kill: false, scanAt: 0, err: '', start: Date.now() };
  try { S = Object.assign(S, JSON.parse(fs.readFileSync(FILE, 'utf8'))); } catch (e) { }
  const save = () => { try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(S)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { log('[M98] save ' + e.message); } };
  const say = (kind, txt, t = Date.now()) => { S.log.unshift({ t, kind, txt }); if (S.log.length > 200) S.log.length = 200; log('[M98] ' + txt); };
  const ev = (k, s) => { try { event(k, s, !!S.bench[s.lk || s.tf]); } catch (e) { log('[M98] event ' + e.message); } };
  const BARS = {}, NOW = {};
  const fmt = (s, v) => v == null ? '—' : (+v).toFixed((COINS.find(c => c.sym === s.sym) || { dp: 2 }).dp);
  /* v2.1.89 boot prices: one cheap candle per market, so a restart shows a price at once */
  async function warmPrices() { for (const c of COINS) { try {
      let got = null;
      if (YSX && YSX.YMAP && YSX.YMAP[c.sym]) { const b1 = await YSX.pull(c, 'm15', 3); got = (b1 || []).filter(b => b && Number.isFinite(b.c)).map(b => ({ ...b, done: true })); }
      if (!got || !got.length) got = await fetchBars(c, '15m', 3);
      const last = got && got[got.length - 1]; if (last) { LAST[c.sym] = last; NOW[c.sym] = { px: last.c, t: Date.now(), src: 'warm' }; }
    } catch (e) { } } try { save(); } catch (e) { } }
  /* v2.1.88 one price authority: the app's live tick, else the desk's own tick, else the last closed candle */
  function nowOf(sym) {
    try { const LP = global.__M98_PX; const q = LP && LP(sym); if (q && Number.isFinite(q.px)) return q.px; } catch (e) { }
    const n = NOW[sym]; if (n && Number.isFinite(n.px)) return n.px;
    const l = LAST[sym]; if (l && Number.isFinite(l.c)) return l.c;
    return null;
  }
  /* v2.1.89 boot prices: one cheap candle per market, so a restart shows a price at once */
  async function warmPrices() { for (const c of COINS) { try {
      let got = null;
      if (YSX && YSX.YMAP && YSX.YMAP[c.sym]) { const b1 = await YSX.pull(c, 'm15', 3); got = (b1 || []).filter(b => b && Number.isFinite(b.c)).map(b => ({ ...b, done: true })); }
      if (!got || !got.length) got = await fetchBars(c, '15m', 3);
      const last = got && got[got.length - 1]; if (last) { LAST[c.sym] = last; NOW[c.sym] = { px: last.c, t: Date.now(), src: 'warm' }; }
    } catch (e) { } } try { save(); } catch (e) { } }
  /* v2.1.88 one price authority: the app's live tick, else the desk's own tick, else the last closed candle */
  function nowOf(sym) {
    try { const LP = global.__M98_PX; const q = LP && LP(sym); if (q && Number.isFinite(q.px)) return q.px; } catch (e) { }
    const n = NOW[sym]; if (n && Number.isFinite(n.px)) return n.px;
    const l = LAST[sym]; if (l && Number.isFinite(l.c)) return l.c;
    return null;
  }
  /* v2.1.89 boot prices: one cheap candle per market, so a restart shows a price at once */
  async function warmPrices() { for (const c of COINS) { try {
      let got = null;
      if (YSX && YSX.YMAP && YSX.YMAP[c.sym]) { const b1 = await YSX.pull(c, 'm15', 3); got = (b1 || []).filter(b => b && Number.isFinite(b.c)).map(b => ({ ...b, done: true })); }
      if (!got || !got.length) got = await fetchBars(c, '15m', 3);
      const last = got && got[got.length - 1]; if (last) { LAST[c.sym] = last; NOW[c.sym] = { px: last.c, t: Date.now(), src: 'warm' }; }
    } catch (e) { } } try { save(); } catch (e) { } }
  /* v2.1.88 one price authority: the app's live tick, else the desk's own tick, else the last closed candle */
  function nowOf(sym) {
    try { const LP = global.__M98_PX; const q = LP && LP(sym); if (q && Number.isFinite(q.px)) return q.px; } catch (e) { }
    const n = NOW[sym]; if (n && Number.isFinite(n.px)) return n.px;
    const l = LAST[sym]; if (l && Number.isFinite(l.c)) return l.c;
    return null;
  }
  /* v2.1.89 boot prices: one cheap candle per market, so a restart shows a price at once */
  async function warmPrices() { for (const c of COINS) { try {
      let got = null;
      if (YSX && YSX.YMAP && YSX.YMAP[c.sym]) { const b1 = await YSX.pull(c, 'm15', 3); got = (b1 || []).filter(b => b && Number.isFinite(b.c)).map(b => ({ ...b, done: true })); }
      if (!got || !got.length) got = await fetchBars(c, '15m', 3);
      const last = got && got[got.length - 1]; if (last) { LAST[c.sym] = last; NOW[c.sym] = { px: last.c, t: Date.now(), src: 'warm' }; }
    } catch (e) { } } try { save(); } catch (e) { } }
  /* v2.1.88 one price authority: the app's live tick, else the desk's own tick, else the last closed candle */
  function nowOf(sym) {
    try { const LP = global.__M98_PX; const q = LP && LP(sym); if (q && Number.isFinite(q.px)) return q.px; } catch (e) { }
    const n = NOW[sym]; if (n && Number.isFinite(n.px)) return n.px;
    const l = LAST[sym]; if (l && Number.isFinite(l.c)) return l.c;
    return null;
  }
  /* v2.1.89 boot prices: one cheap candle per market, so a restart shows a price at once */
  async function warmPrices() { for (const c of COINS) { try {
      let got = null;
      if (YSX && YSX.YMAP && YSX.YMAP[c.sym]) { const b1 = await YSX.pull(c, 'm15', 3); got = (b1 || []).filter(b => b && Number.isFinite(b.c)).map(b => ({ ...b, done: true })); }
      if (!got || !got.length) got = await fetchBars(c, '15m', 3);
      const last = got && got[got.length - 1]; if (last) { LAST[c.sym] = last; NOW[c.sym] = { px: last.c, t: Date.now(), src: 'warm' }; }
    } catch (e) { } } try { save(); } catch (e) { } }
  /* v2.1.88 one price authority: the app's live tick, else the desk's own tick, else the last closed candle */
  function nowOf(sym) {
    try { const LP = global.__M98_PX; const q = LP && LP(sym); if (q && Number.isFinite(q.px)) return q.px; } catch (e) { }
    const n = NOW[sym]; if (n && Number.isFinite(n.px)) return n.px;
    const l = LAST[sym]; if (l && Number.isFinite(l.c)) return l.c;
    return null;
  }

  const OHOST = () => process.env.OANDA_ENV === 'practice' ? 'https://api-fxpractice.oanda.com' : 'https://api-fxtrade.oanda.com';
  async function getJ(u) { if (!String(process.env.OANDA_API_TOKEN || '').trim()) throw new Error('waiting for OANDA_API_TOKEN on server'); let last = ''; for (let k = 0; k < 2; k++) { try { const r = await fetch(OHOST() + u, { headers: { Authorization: 'Bearer ' + String(process.env.OANDA_API_TOKEN || '').trim() }, signal: AbortSignal.timeout(8000) }); if (r.ok) return await r.json(); last = 'HTTP ' + r.status; } catch (e) { last = e.message; } await new Promise(r => setTimeout(r, 500 * (k + 1))); } throw new Error(last); }
  async function fetchBars(c, tf, n) { const j = await getJ(`/v3/instruments/${c.id}/candles?granularity=${TFG[tf]}&price=M&count=${Math.min(5000, n)}`);
    return (j.candles || []).map(x => ({ t: Date.parse(x.time), o: +x.mid.o, h: +x.mid.h, l: +x.mid.l, c: +x.mid.c, done: !!x.complete })); }
  async function bars(c, tf) { const k = tf + ':' + c.sym; let B = BARS[k];
    /* v2.1.84/87 FEED ORDER — for a symbol with an exchange contract (ICE Brent / NYMEX WTI) the exchange
       is the ONLY source tried: OANDA has been answering this host with HTTP 400/504 for days, and a dead
       endpoint must never cost a lane 40 seconds, let alone stall the whole scan. Everything else keeps OANDA. */
    let got = [], _why = '';
    const _exch = YSX && YSX.YMAP && YSX.YMAP[c.sym];
    if (_exch) {
      try { const g2 = TFG[tf] === 'M15' ? 'm15' : 'h1';
        const barsE = await YSX.pull(c, g2, Math.min(3000, Math.max(NB, g2 === 'm15' ? 2600 : 1300)));
        got = (barsE || []).filter(b => b && Number.isFinite(b.c) && Number.isFinite(b.t)).map(b => ({ ...b, done: true }));
      } catch (e) { _why = 'exchange ' + (e.message || e); }
    }
    if (!got.length) { try { got = await fetchBars(c, tf, B && B.length >= 2000 ? 8 : NB); } catch (e) { _why = (e.message || 'oanda'); } }
    if (!got.length) { try { const FB = global.__M98_FEED; const alt = FB && await FB(c, TFG[tf], B && B.length >= 2000 ? 8 : NB); if (alt && alt.length) { got = alt; say('feed', `· ${tf} ${c.sym} candles from the shared feed`); } } catch (e2) { _why += ' / feed ' + (e2.message || e2); } }
    if (!got.length) throw new Error('no candles' + (_why ? ' — ' + _why : ''));
    if (!B || got.length >= 2000) B = got; else { const m = new Map(B.map(b => [b.t, b])); for (const b of got) m.set(b.t, b); B = [...m.values()].sort((a, b) => a.t - b.t).slice(-NB); }
    BARS[k] = B; const last = B[B.length - 1]; LAST[c.sym] = last;
    if (tf === '15m' || !NOW[c.sym] || Date.now() - NOW[c.sym].t > 120e3) {
      let px = last.c, src = 'candle';
      try { const LP = global.__M98_PX; const q = LP && LP(c.sym); if (q && Number.isFinite(q.px)) { px = q.px; src = q.src || 'live'; } } catch (e) { }
      NOW[c.sym] = { px, t: Date.now(), src };
    }
    return B.filter(b => b.done); }

  /* setup at closed candle i → features exactly as in the research (cx.js) */
  function setupAt(C, i, A, ALL, DX, done, E8, E5) { const g = SN.detect(C, i, A, done, ALL); if (!g) return null; done.add(g.key);
    const dep = Math.abs(g.sweep.ext - g.sweep.lvl) / g.atr; if (dep < P.minDepth) return null;
    return { key: g.key, side: g.side, sl: g.sl, tp: g.tp, c: C[i].c, rr: g.rr, dep, adx: DX[i] || 0, tr800: E8 ? Math.sign(C[i].c - E8[i]) : 0, tr50: E5 ? Math.sign(C[i].c - E5[i]) : 0, chase: Math.abs(C[i].c - g.entry) / g.atr, t: C[i].t }; }
  function planOf(g, lk) { const L = LANES[lk], side = g.side, e = g.c, rk = (e - g.sl) * side; if (!(rk > 0) || (g.tp - e) * side <= 0) return null;
    const cp = e * COSTOF(g.sym), fx = O98.fix(g.sym, e, side, rk, L.slx, L.q1, cp); if (!fx) return null; const sl = fx.sl, p1 = fx.p1, lock = e + side * (L.ql * rk + cp); if ((g.tp - p1) * side <= 0) return null; if (!O98.ok(g.sym, e, side, sl, p1, g.tp)) return null;   /* v2.2.17 geometry authority */
    return { entry: e, sl, p1, lock, tp: g.tp }; }

  function rOf(s, exit) { const R1 = Math.abs(s.entry - s.sl), d = s.side, f1 = s.t1 ? PART : 0, f2 = s.t2 ? PART2 : 0; return f1 * (s.p1 - s.entry) * d / R1 + f2 * (s.tp - s.entry) * d / R1 + (1 - f1 - f2) * (exit - s.entry) * d / R1 - s.entry * COSTOF(s.sym) / R1; }   /* v2.0.40 + ¼ at T2 */
  function close(s, exit, why, now) { s.exit = exit; s.why2 = why; s.r = +rOf(s, exit).toFixed(4); s.end = now; s.st = 'closed';
    S.open = S.open.filter(x => x !== s); S.closed.unshift(s); if (S.closed.length > 300) S.closed.length = 300;
    say(s.r > 0 ? 'win' : 'loss', `${s.r > 0 ? '✅' : '❌'} ${s.tf} ${s.sym} ${s.side > 0 ? 'BUY' : 'SELL'} closed · ${why} at ${fmt(s, exit)} · ${s.r >= 0 ? '+' : ''}${s.r.toFixed(3)}R`, now);
    ev('close', s); const K = lkS(s), nmL = (LANES[K].grp === 'oil' ? 'oil ' : '') + s.tf, lane = S.closed.filter(x => lkS(x) === K && !x.dup && x.end > (S.resumeAt && S.resumeAt[K] || 0)), tot = lane.reduce((a, x) => a + x.r, 0);
    if (tot < 0 && !S.bench[K]) { S.bench[K] = { t: now, why: `${nmL} lane total ${tot.toFixed(3)}R is below 0R — new ${nmL} signals paused (owner can resume)` }; say('bench', '⏸ ' + S.bench[K].why, now); ev('bench', { tf: s.tf, lk: K, why: S.bench[K].why }); } }
  function t2(s, now, how) { if (!s.t1) t1(s, now, how); s.t2 = true; s.t2At = now; say('t2', `💰💰 ${s.tf} ${s.sym} T2 ${fmt(s, s.tp)} reached${how} — close ¼ more, stop on the last ½ → ${fmt(s, s.tp)} · runner to T3 ${fmt(s, s.t3)}`, now); ev('tp2', s); }   /* v2.0.40 T3 */
  function t1(s, now, how) { s.t1 = true; s.t1At = now; say('t1', `💰 ${s.tf} ${s.sym} T1 ${fmt(s, s.p1)} reached${how} — close ¼, stop on the rest → ${fmt(s, s.lock)}`, now); ev('tp1', s); }

  /* manage one open trade: closed candles of its own timeframe (exactly as tested) + the live price between closes */
  function manage(s, C) { const L = LANES[lkS(s)], up = s.side > 0, now = Date.now(), R3 = s.t3 != null;   /* v2.0.40: ¼ T1 · ¼ T2 · ½ runner to T3 (stop → T2) */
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

  async function lane(c, tf) { const LK = lkOf(c.sym, tf), L = LANES[LK], k = tf + ':' + c.sym, C = await bars(c, tf); if (C.length < 1200) throw new Error(`${k}: only ${C.length} candles`);
    const st = S.lanes[k] || (S.lanes[k] = { done: [], lastT: 0 }), done = new Set(st.done), last = C[C.length - 1];
    const stale = Date.now() - (last.t + L.ms) > 3 * L.ms + 15 * 60e3;   /* metals close at the weekend: no error, nothing new */
    for (const s of S.open.filter(x => x.tf === tf && x.sym === c.sym)) manage(s, C);
    if (stale) { S.closedMk = (+S.closedMk || 0) + 1; return; }
    if (st.lastT >= last.t) return;
    const A = SN.atrA(C), ALL = SN.swingIdx(C, C.length - 1, P.K), DX = CC.adx(C).ADX, E8 = CC.ema(C.map(b => b.c), 800), E5 = CC.ema(C.map(b => b.c), 50), warm = !st.lastT;
    for (let i = 81; i < C.length; i++) { if (C[i].t <= st.lastT) continue; const g = setupAt(C, i, A, ALL, DX, done, E8, E5); if (!g || warm) continue; g.sym = c.sym;
      const nm = `${tf} ${c.sym} ${g.side > 0 ? 'BUY' : 'SELL'}`;
      if (!L.ok(g)) { say('skip', `· ${nm} setup skipped — needs ${L.rule}`, C[i].t + L.ms); continue; }
      const pl = planOf(g, LK); if (!pl) { say('skip', `· ${nm} setup skipped — target too close`, C[i].t + L.ms); continue; }
      if (S.open.some(x => x.tf === tf && x.sym === c.sym)) { say('skip', `· ${nm} setup skipped — a ${tf} ${c.sym} trade is already open`, C[i].t + L.ms); continue; }
      if (Date.now() - (C[i].t + L.ms) > Math.min(4 * L.ms, 4 * H)) {   /* v2.0.44 catch-up: a setup found up to 4 candles late (max 4h) is still sent IF the price is still near the entry (the <50%-to-T1 check below) */
        say('skip', `· ${nm} setup at ${new Date(C[i].t + L.ms).toISOString().slice(5, 16)} UTC not sent — found too late (server was offline)`); continue; }
      if (S.kill) { say('skip', `· ${nm} setup not sent — signals are stopped (owner)`); continue; }
      if (S.bench[LK]) { say('skip', `· ${nm} setup not sent — the ${L.grp === 'oil' ? 'oil ' : ''}${tf} lane is paused`); continue; }
      const n = NOW[c.sym], px = n && Date.now() - n.t < 180e3 ? n.px : pl.entry, prog = (px - pl.entry) * g.side / ((pl.p1 - pl.entry) * g.side);
      if (prog >= 0.5) { say('skip', `· ${nm} not sent — price ${fmt({ sym: c.sym }, px)} already ${Math.round(100 * prog)}% of the way to T1`); continue; }
      if ((px - pl.sl) * g.side <= 0) continue;
      const s = { id: tf + c.sym + Date.now().toString(36), tf, lk: LK, sym: c.sym, side: g.side, entry: +px, close0: pl.entry, sl: pl.sl, p1: pl.p1, lock: pl.lock, tp: pl.tp, t3: +px + K3 * (pl.tp - +px), barT: C[i].t, chkT: C[i].t, t: Date.now(), st: 'open',
        adx: +g.adx.toFixed(1), rr: +g.rr.toFixed(2), slPct: +(100 * Math.abs(px - pl.sl) / px).toFixed(2), why: `SNIPER X 98 on ${tf}: sweep ${g.dep.toFixed(2)} ATR past the level → displacement + FVG → order block · ADX ${g.adx.toFixed(0)} · ${L.rule.replace(/^.*? · /, '')} · target = opposite liquidity` };
      S.open.push(s); say('open', `🎯 ${nm} NOW @ ${fmt(s, s.entry)} · ⛔ ${fmt(s, s.sl)} · T1 ${fmt(s, s.p1)} · lock ${fmt(s, s.lock)} · T2 ${fmt(s, s.tp)} · T3 ${fmt(s, s.t3)}`); ev('open', s); }
    st.done = [...done].slice(-400); st.lastT = last.t; if (warm) say('warm', `● ${tf} ${c.sym} watching (${C.length} candles loaded)`); }

  let busy = false, iv = null;
  let busyAt = 0;
  async function cycle() { if (busy && Date.now() - busyAt < 5 * 60e3) return; busy = true; busyAt = Date.now(); const errs = [];   /* v2.0.44 a stuck scan can never block the desk for more than 5 min */ S.closedMk = 0;
    try { for (const c of COINS) for (const tf of TFS) { try { await lane(c, tf); } catch (e) { errs.push(e.message); } } save(); S.err = errs.join(' · '); S.scanAt = Date.now(); if (errs.length && Date.now() - (S.errLogAt || 0) > 30 * 60e3) { S.errLogAt = Date.now(); say('err', '⚠️ data feed: ' + S.err.slice(0, 200)); } save(); }
    finally { busy = false; } }
  function stats(a) { const n = a.length, w = a.filter(x => x.r > 0).length; return { n, w, win: n ? +(100 * w / n).toFixed(1) : null, R: +a.reduce((s, x) => s + x.r, 0).toFixed(3) }; }
  function state() { const live = S.closed.filter(x => !x.dup);
    return { coins: COINS.map(c => ({ sym: c.sym, dp: c.dp, px: nowOf(c.sym) })), lanes: LKS.map(lk => ({ tf: lk, tfl: LANES[lk].tf, grp: LANES[lk].grp, rule: LANES[lk].rule, plan: { slx: LANES[lk].slx, q1: LANES[lk].q1, ql: LANES[lk].ql }, bench: S.bench[lk] || null, open: S.open.filter(x => lkS(x) === lk).length, ...stats(live.filter(x => lkS(x) === lk)) })),
      open: S.open.map(s => ({ ...s, now: NOW[s.sym] ? NOW[s.sym].px : null, rNow: NOW[s.sym] ? +rOf(s, NOW[s.sym].px).toFixed(3) : null })), closed: S.closed.slice(0, 60), live: stats(live), log: S.log.slice(0, 60), kill: S.kill, scanAt: S.scanAt, err: S.err, mktClosed: (+S.closedMk || 0) >= COINS.length * TFS.length }; }
  function op(b) { const o = b.op;
    if (o === 'kill') { S.kill = true; say('owner', '🛑 Signals stopped by the owner'); }
    else if (o === 'unkill') { S.kill = false; say('owner', '▶ Signals switched back on by the owner'); }
    else if (o === 'resume') { const tf = LKS.includes(b.tf) ? [b.tf] : LKS; S.resumeAt = S.resumeAt || {}; for (const t of tf) { if (S.bench[t]) { delete S.bench[t]; S.resumeAt[t] = Date.now(); say('owner', `▶ ${LANES[t].grp === 'oil' ? 'oil ' : ''}${LANES[t].tf} lane resumed by the owner`); } } }
    else return false; save(); return true; }
  return { cycle, state, op, barsOf: (tf, sym) => (BARS[tf + ':' + sym] || []).filter(b => b.done !== false), nowOf: sym => NOW[sym], start(delay = 20e3) { warmPrices().catch(() => { }); setTimeout(() => { cycle(); iv = setInterval(cycle, (+process.env.M98_EVERY_SEC || 60) * 1e3); }, delay); }, stop() { clearInterval(iv); },
    _S: () => S, _set: (k, v) => { NOW[k] = v; }, LANES, COINS, planOf, setupAt, lkOf }; }
module.exports = { make, LANES, COINS, lkOf };
