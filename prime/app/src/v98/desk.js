'use strict';
/* v2.0.62 📈 OBSIDIAN 98 · VELOPERPS (owner only). Dec 1 owner request: "I need them to be in my owner panel because am trading with it on my propfirm and it will be on 98 and sniper x90", then "Do it".
   The owner's prop-firm markets from his VeloPerps screenshots: commodities, indices and stocks (gold, silver, platinum, palladium, WTI and Brent are already in 🥇 METALS · 🛢 OIL 98).
   Prices and candles come from Hyperliquid trade.xyz (HIP-3), the same feed VeloPerps lists (checked Dec 1: SP500 7393 · XYZ100 27358 · JP225 61040 · COPPER 5.64 …).
   Same SNIPER X 98 setup and 98 plan as 🥇 METALS · 🛢 OIL. One rule set per group and timeframe, picked on history before 2022 (OANDA / Yahoo) and
   checked on unseen 2022-26 and on the Hyperliquid candles (atlas/research/vx: cand.js · sim.js · g3.js · g4.js · fin.js · fin2.js):
     commodities 1H : stop 10× · T1 0.05 · lock = T1 · with the 800-EMA trend · stop ≤ 30% of price  → 23 trades · all won · double costs still all won
     indices 15m    : stop 20× · T1 0.25 · lock = T1 · with the 800-EMA trend · stop ≤ 12% of price  → 181 trades · all won · double costs still all won
     indices 1H     : stop 15× · T1 0.15 · lock = T1 · every setup · stop ≤ 12% of price            → 76 trades · all won · double costs 98.6%
     stocks 15m     : stop 15× · T1 0.20 · lock = T1 · every setup · stop ≤ 25% of price            → 20 trades · all won · double costs still all won
     stocks 1H      : stop  8× · T1 0.20 · lock = T1 · with the 200-EMA trend · stop ≤ 35% of price → 11 trades · all won · double costs still all won
   NOT used (lost money with double costs): commodities 15m, indices 15m without the trend filter.
   The stop cap: without it a few stock setups asked for a stop wider than the price itself — those setups are skipped (exactly as tested).
   Always: costs inside T1 and the lock, ¼ closed at T1 (stop on the rest → T1), ¼ more at T2, the last ½ runs to T3, 1 trade per market per timeframe.
   Owner only: signals go to the owner's phone and this page. Not in 📒 Forming, not sent to cTrader (these markets are traded by hand on the prop firm). */
const fs = require('fs'), path = require('path'), SN = require('../d98/sniper90'), CC = require('../lib/chartcheck'), P = SN.P;
const HL = 'https://api.hyperliquid.xyz/info';
const GC = { cmd: 0.0015, idx: 0.0004, stk: 0.001 };
const COINS = [
  ['COPPER', 'xyz:COPPER', 'cmd', 4, 'Copper'], ['NATGAS', 'xyz:NATGAS', 'cmd', 3, 'Natural Gas'], ['HO', 'xyz:HO', 'cmd', 4, 'Heating Oil'],
  ['US500', 'xyz:SP500', 'idx', 1, 'S&P 500'], ['NAS100', 'xyz:XYZ100', 'idx', 0, 'Nasdaq 100'], ['JP225', 'xyz:JP225', 'idx', 0, 'Nikkei 225'], ['KR200', 'xyz:KR200', 'idx', 2, 'KOSPI 200'],
  ['EWY', 'xyz:EWY', 'idx', 2, 'Korea ETF'], ['EWZ', 'xyz:EWZ', 'idx', 2, 'Brazil ETF'], ['TLT', 'xyz:TLT', 'idx', 2, '20Y Treasury ETF'],
  ['SOXL', 'xyz:SOXL', 'stk', 2, 'Semis 3×'], ['KORU', 'xyz:KORU', 'stk', 3, 'Korea 3×'], ['ANT', 'xyz:ANT', 'stk', 2, 'ANT'], ['SKHX', 'xyz:SKHX', 'stk', 2, 'SK hynix'],
  ['NVDA', 'xyz:NVDA', 'stk', 2, 'Nvidia'], ['GOOGL', 'xyz:GOOGL', 'stk', 2, 'Alphabet'], ['SNDK', 'xyz:SNDK', 'stk', 2, 'SanDisk'], ['SKHY', 'xyz:SKHY', 'stk', 2, 'SKHY'],
  ['MU', 'xyz:MU', 'stk', 2, 'Micron'], ['DRAM', 'xyz:DRAM', 'stk', 2, 'DRAM'], ['SPCX', 'xyz:SPCX', 'stk', 2, 'SPCX'], ['TSLA', 'xyz:TSLA', 'stk', 2, 'Tesla']
].map(([sym, coin, grp, dp, name]) => ({ sym, coin, grp, dp, name, cost: GC[grp] }));
const GN = { cmd: '🛢 Commodities', idx: '📊 Indices', stk: '📈 Stocks' }, GI = { cmd: '🛢', idx: '📊', stk: '📈' };
const COSTOF = sym => (COINS.find(c => c.sym === sym) || { cost: 0.0015 }).cost, PART = 0.25, PART2 = 0.25, K3 = 3;
const LANES = {
  cmd1h: { tf: '1h', grp: 'cmd', ms: 36e5, slx: 10, q1: 0.05, ql: 0.05, maxSl: 30, rule: 'commodities · with the 800-EMA trend', ok: g => g.tr800 === g.side },
  idx15m: { tf: '15m', grp: 'idx', ms: 9e5, slx: 20, q1: 0.25, ql: 0.25, maxSl: 12, rule: 'indices · with the 800-EMA trend', ok: g => g.tr800 === g.side },
  idx1h: { tf: '1h', grp: 'idx', ms: 36e5, slx: 15, q1: 0.15, ql: 0.15, maxSl: 12, rule: 'indices · every setup', ok: () => true },
  stk15m: { tf: '15m', grp: 'stk', ms: 9e5, slx: 15, q1: 0.2, ql: 0.2, maxSl: 25, rule: 'stocks · every setup', ok: () => true },
  stk1h: { tf: '1h', grp: 'stk', ms: 36e5, slx: 8, q1: 0.2, ql: 0.2, maxSl: 35, rule: 'stocks · with the 200-EMA trend', ok: g => g.tr200 === g.side } };
const LKS = Object.keys(LANES), NB = 2400, H = 3600e3, TFMS = { '15m': 9e5, '1h': 36e5 };
const grpOf = sym => (COINS.find(c => c.sym === sym) || {}).grp, lkOf = (sym, tf) => grpOf(sym) + tf, lkS = s => s.lk || lkOf(s.sym, s.tf);
const JOBS = []; for (const c of COINS) for (const tf of ['15m', '1h']) if (LANES[c.grp + tf]) JOBS.push([c, tf]);
/* 🎯 SNIPER X 90 (4H) on these markets — atlas/research/vx/snx.js · snx2.js (production detect, same fills):
   commodities with the production SNIPER X 90 plan + ADX gate: 9 trades · all won · +0.81R  → live
   stocks with stop 5× · ½ at 0.2× · lock 0.2× (no ADX gate): 19 · 94.7% · +1.35R            → OFF (v2.0.63, below 98%)
   indices: best 92.9% · +0.11R (28 trades) — too thin, kept on 🖤 OBSIDIAN 98 only. */
/* v2.0.63 owner "Yes": stocks OFF Sniper X 90 (94.7% < 98%) — stocks stay on 🖤 OBSIDIAN 98 only. off = no new setups; a stock order already open is still followed to the end. */
const SNIPER_MK = COINS.filter(c => c.grp === 'cmd' || c.grp === 'stk').map(c => ({ sym: c.sym, name: c.name, dp: c.dp, src: 'hl', cls: 'hl', coin: c.coin, grp: c.grp, cost: c.cost, off: c.grp === 'stk', P: c.grp === 'stk' ? { slx: 5, q1: 0.2, qLock: 0.2, noAdx: true } : null }));

async function hlPost(body, ms = 20000) { let last = ''; for (let k = 0; k < 3; k++) { try { const r = await fetch(HL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) }); if (r.ok) return await r.json(); last = 'HTTP ' + r.status; if (r.status === 429) await new Promise(r => setTimeout(r, 4000 * (k + 1))); } catch (e) { last = e.message; } await new Promise(r => setTimeout(r, 900 * (k + 1))); } throw new Error(last); }
async function hlCandles(coin, iv, n) { const ms = { '15m': 9e5, '1h': 36e5, '4h': 144e5 }[iv], now = Date.now();
  const a = await hlPost({ type: 'candleSnapshot', req: { coin, interval: iv, startTime: now - (n + 1) * ms, endTime: now } });
  return (Array.isArray(a) ? a : []).map(x => ({ t: +x.t, o: +x.o, h: +x.h, l: +x.l, c: +x.c, v: +x.v || 0, done: +x.T < Date.now() })).filter(b => isFinite(b.c)); }

function make({ DATA, event = () => { }, log = () => { } }) {
  const FILE = path.join(DATA, 'v98.json');
  let S = { v: 1, lanes: {}, open: [], closed: [], log: [], bench: {}, kill: false, scanAt: 0, err: '', start: Date.now() };
  try { S = Object.assign(S, JSON.parse(fs.readFileSync(FILE, 'utf8'))); } catch (e) { }
  const save = () => { try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(S)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { log('[V98] save ' + e.message); } };
  const say = (kind, txt, t = Date.now()) => { S.log.unshift({ t, kind, txt }); if (S.log.length > 200) S.log.length = 200; log('[V98] ' + txt); };
  const ev = (k, s) => { try { event(k, s, !!S.bench[lkS(s)]); } catch (e) { log('[V98] event ' + e.message); } };
  const BARS = {}, NOW = {}, GOT = {};
  const dpOf = sym => (COINS.find(c => c.sym === sym) || { dp: 2 }).dp, fmt = (s, v) => v == null ? '—' : (+v).toFixed(dpOf(s.sym));
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  async function mids() { try { const j = await hlPost({ type: 'allMids', dex: 'xyz' }, 12000); const t = Date.now(); for (const c of COINS) { const v = +j[c.coin]; if (v > 0) NOW[c.sym] = { px: v, t }; } } catch (e) { log('[V98] mids ' + e.message); } }
  /* candles: a full load once, then only the last few candles right after a candle closes */
  async function bars(c, tf) { const k = tf + ':' + c.sym, ms = TFMS[tf]; let B = BARS[k];
    const due = !B || Date.now() >= (GOT[k] || 0) + 4000 && Math.floor(Date.now() / ms) > Math.floor((GOT[k] || 0) / ms) || Date.now() - (GOT[k] || 0) > 30 * 60e3;
    if (!due) return { C: B.filter(b => b.done), fresh: false };
    const full = !B || B.length < 300, got = await hlCandles(c.coin, tf, full ? NB : 8); if (!got.length) throw new Error(k + ': no candles');
    if (full) B = got; else { const m = new Map(B.map(b => [b.t, b])); for (const b of got) m.set(b.t, b); B = [...m.values()].sort((a, b) => a.t - b.t).slice(-NB); }
    BARS[k] = B; GOT[k] = Date.now(); const last = B[B.length - 1]; if (!NOW[c.sym] || Date.now() - NOW[c.sym].t > 120e3) NOW[c.sym] = { px: last.c, t: Date.now() };
    return { C: B.filter(b => b.done), fresh: true, full }; }

  /* setup at closed candle i → features exactly as in the research (vx/cand.js) */
  function setupAt(C, i, A, ALL, DX, done, E8, E2) { const g = SN.detect(C, i, A, done, ALL); if (!g) return null; done.add(g.key);
    const dep = Math.abs(g.sweep.ext - g.sweep.lvl) / g.atr; if (dep < P.minDepth) return null;
    return { key: g.key, side: g.side, sl: g.sl, tp: g.tp, c: C[i].c, rr: g.rr, dep, adx: DX[i] || 0, tr800: i >= 800 ? Math.sign(C[i].c - E8[i]) : 0, tr200: Math.sign(C[i].c - E2[i]), t: C[i].t }; }
  function planOf(g, lk) { const L = LANES[lk], side = g.side, e = g.c, rk = (e - g.sl) * side; if (!(rk > 0) || (g.tp - e) * side <= 0) return null;
    const cp = e * COSTOF(g.sym), sl = e - side * L.slx * rk, p1 = e + side * (L.q1 * rk + cp), lock = e + side * (L.ql * rk + cp); if ((g.tp - p1) * side <= 0) return null;
    const slPct = 100 * Math.abs(e - sl) / e; if (slPct > L.maxSl) return { wide: true, slPct };
    return { entry: e, sl, p1, lock, tp: g.tp, slPct }; }

  function rOf(s, exit) { const R1 = Math.abs(s.entry - s.sl), d = s.side, f1 = s.t1 ? PART : 0, f2 = s.t2 ? PART2 : 0; return f1 * (s.p1 - s.entry) * d / R1 + f2 * (s.tp - s.entry) * d / R1 + (1 - f1 - f2) * (exit - s.entry) * d / R1 - s.entry * COSTOF(s.sym) / R1; }
  const lname = K => GN[LANES[K].grp].replace(/^\S+ /, '').toLowerCase() + ' ' + LANES[K].tf;
  function close(s, exit, why, now) { s.exit = exit; s.why2 = why; s.r = +rOf(s, exit).toFixed(4); s.end = now; s.st = 'closed';
    S.open = S.open.filter(x => x !== s); S.closed.unshift(s); if (S.closed.length > 300) S.closed.length = 300;
    say(s.r > 0 ? 'win' : 'loss', `${s.r > 0 ? '✅' : '❌'} ${s.tf} ${s.sym} ${s.side > 0 ? 'BUY' : 'SELL'} closed · ${why} at ${fmt(s, exit)} · ${s.r >= 0 ? '+' : ''}${s.r.toFixed(3)}R`, now);
    ev('close', s); const K = lkS(s), lane = S.closed.filter(x => lkS(x) === K && x.end > (S.resumeAt && S.resumeAt[K] || 0)), tot = lane.reduce((a, x) => a + x.r, 0);
    if (tot < 0 && !S.bench[K]) { S.bench[K] = { t: now, why: `${lname(K)} lane total ${tot.toFixed(3)}R is below 0R — new ${lname(K)} signals paused (owner can resume)` }; say('bench', '⏸ ' + S.bench[K].why, now); ev('bench', { tf: s.tf, sym: s.sym, lk: K, why: S.bench[K].why }); } }
  function t1(s, now, how) { s.t1 = true; s.t1At = now; say('t1', `💰 ${s.tf} ${s.sym} T1 ${fmt(s, s.p1)} reached${how} — close ¼, stop on the rest → ${fmt(s, s.lock)}`, now); ev('tp1', s); }
  function t2(s, now, how) { if (!s.t1) t1(s, now, how); s.t2 = true; s.t2At = now; say('t2', `💰💰 ${s.tf} ${s.sym} T2 ${fmt(s, s.tp)} reached${how} — close ¼ more, stop on the last ½ → ${fmt(s, s.tp)} · runner to T3 ${fmt(s, s.t3)}`, now); ev('tp2', s); }

  /* manage one open trade: closed candles of its own timeframe (exactly as tested) + the live price between closes */
  function manage(s, C) { const L = LANES[lkS(s)], up = s.side > 0, now = Date.now();
    const RW = 'runner stop at T2 (¼ + ¼ banked earlier)', LW = 'lock (¼ banked earlier)', hit = (b, v) => up ? b.h >= v : b.l <= v;
    for (const b of C) { if (b.t <= s.chkT) continue; s.chkT = b.t; const r2 = s.t2 && b.t > s.t2At, r1 = s.t1 && b.t > s.t1At, stop = r2 ? s.tp : r1 ? s.lock : s.sl;
      if (up ? b.l <= stop : b.h >= stop) { close(s, stop, r2 ? RW : r1 ? LW : 'stop loss', b.t + L.ms); return; }
      const ok = b.t !== s.barT + L.ms || (up ? b.c >= s.entry : b.c <= s.entry);
      if (ok && !s.t1 && hit(b, s.p1)) t1(s, b.t + L.ms - 1, ' on the candle');
      if (ok && hit(b, s.tp) && !s.t2) t2(s, b.t + L.ms - 1, ' on the candle');
      if (ok && s.t2 && hit(b, s.t3)) { close(s, s.t3, 'T3 (runner target)', b.t + L.ms); return; } }
    const n = NOW[s.sym]; if (!n || now - n.t > 180e3) return; const px = n.px, hp = v => up ? px >= v : px <= v;
    if (!s.t1 && hp(s.p1)) { t1(s, now, ' (live price)'); return; }
    if (!s.t2 && hp(s.tp)) { t2(s, now, ' (live price)'); return; }
    if (s.t2 && hp(s.t3)) { close(s, s.t3, 'T3 (runner target)', now); return; }
    const stop = s.t2 ? s.tp : s.t1 ? s.lock : s.sl; if (up ? px <= stop : px >= stop) close(s, stop, s.t2 ? RW : s.t1 ? LW : 'stop loss', now); }

  async function lane(c, tf) { const LK = c.grp + tf, L = LANES[LK], k = tf + ':' + c.sym, R = await bars(c, tf), C = R.C; if (C.length < 300) throw new Error(`${k}: only ${C.length} candles`);
    for (const s of S.open.filter(x => x.tf === tf && x.sym === c.sym)) manage(s, C);
    if (!R.fresh) return R;
    const st = S.lanes[k] || (S.lanes[k] = { done: [], lastT: 0 }), done = new Set(st.done), last = C[C.length - 1];
    if (st.lastT >= last.t) return R;
    const A = SN.atrA(C), ALL = SN.swingIdx(C, C.length - 1, P.K), DX = CC.adx(C).ADX, cl = C.map(b => b.c), E8 = CC.ema(cl, 800), E2 = CC.ema(cl, 200), warm = !st.lastT;
    for (let i = 81; i < C.length; i++) { if (C[i].t <= st.lastT) continue; const g = setupAt(C, i, A, ALL, DX, done, E8, E2); if (!g || warm) continue; g.sym = c.sym;
      const nm = `${tf} ${c.sym} ${g.side > 0 ? 'BUY' : 'SELL'}`, at = C[i].t + L.ms;
      if (!L.ok(g)) { say('skip', `· ${nm} setup skipped — needs ${L.rule}`, at); continue; }
      const pl = planOf(g, LK); if (!pl) { say('skip', `· ${nm} setup skipped — target too close`, at); continue; }
      if (pl.wide) { say('skip', `· ${nm} setup skipped — the 98 stop would be ${pl.slPct.toFixed(1)}% of the price (max ${L.maxSl}%)`, at); continue; }
      if (S.open.some(x => x.tf === tf && x.sym === c.sym)) { say('skip', `· ${nm} setup skipped — a ${tf} ${c.sym} trade is already open`, at); continue; }
      if (Date.now() - at > Math.min(4 * L.ms, 4 * H)) { say('skip', `· ${nm} setup at ${new Date(at).toISOString().slice(5, 16)} UTC not sent — found too late (server was offline)`); continue; }
      if (S.kill) { say('skip', `· ${nm} setup not sent — signals are stopped (owner)`); continue; }
      if (S.bench[LK]) { say('skip', `· ${nm} setup not sent — the ${lname(LK)} lane is paused`); continue; }
      const n = NOW[c.sym], px = n && Date.now() - n.t < 180e3 ? n.px : pl.entry, prog = (px - pl.entry) * g.side / ((pl.p1 - pl.entry) * g.side);
      if (prog >= 0.5) { say('skip', `· ${nm} not sent — price ${fmt({ sym: c.sym }, px)} already ${Math.round(100 * prog)}% of the way to T1`); continue; }
      if ((px - pl.sl) * g.side <= 0) continue;
      const s = { id: tf + c.sym + Date.now().toString(36), tf, lk: LK, grp: c.grp, sym: c.sym, name: c.name, side: g.side, entry: +px, close0: pl.entry, sl: pl.sl, p1: pl.p1, lock: pl.lock, tp: pl.tp, t3: +px + K3 * (pl.tp - +px), barT: C[i].t, chkT: C[i].t, t: Date.now(), st: 'open',
        adx: +g.adx.toFixed(1), rr: +g.rr.toFixed(2), slPct: +(100 * Math.abs(px - pl.sl) / px).toFixed(2), why: `SNIPER X 98 on ${tf}: sweep ${g.dep.toFixed(2)} ATR past the level → displacement + FVG → order block · ADX ${g.adx.toFixed(0)} · ${L.rule.replace(/^.*? · /, '')} · target = opposite liquidity` };
      S.open.push(s); say('open', `🎯 ${nm} NOW @ ${fmt(s, s.entry)} · ⛔ ${fmt(s, s.sl)} · T1 ${fmt(s, s.p1)} · lock ${fmt(s, s.lock)} · T2 ${fmt(s, s.tp)} · T3 ${fmt(s, s.t3)}`); ev('open', s); }
    st.done = [...done].slice(-400); st.lastT = last.t; if (warm) say('warm', `● ${tf} ${c.sym} watching (${C.length} candles loaded)`); return R; }

  let busy = false, iv = null, busyAt = 0;
  async function cycle() { if (busy && Date.now() - busyAt < 8 * 60e3) return; busy = true; busyAt = Date.now(); const errs = [];
    try { await mids();
      for (const [c, tf] of JOBS) { try { const R = await lane(c, tf); if (R && R.fresh) await sleep(R.full ? 3500 : 1200); } catch (e) { errs.push(e.message); await sleep(1500); } }
      S.err = errs.join(' · '); S.scanAt = Date.now(); if (errs.length && Date.now() - (S.errLogAt || 0) > 30 * 60e3) { S.errLogAt = Date.now(); say('err', '⚠️ data feed: ' + S.err.slice(0, 200)); } save(); }
    finally { busy = false; } }
  function stats(a) { const n = a.length, w = a.filter(x => x.r > 0).length; return { n, w, win: n ? +(100 * w / n).toFixed(1) : null, R: +a.reduce((s, x) => s + x.r, 0).toFixed(3) }; }
  function state() { const live = S.closed;
    return { coins: COINS.map(c => ({ sym: c.sym, name: c.name, grp: c.grp, dp: c.dp, px: NOW[c.sym] ? NOW[c.sym].px : null })), groups: GN,
      lanes: LKS.map(lk => ({ tf: lk, tfl: LANES[lk].tf, grp: LANES[lk].grp, rule: LANES[lk].rule, maxSl: LANES[lk].maxSl, plan: { slx: LANES[lk].slx, q1: LANES[lk].q1, ql: LANES[lk].ql }, bench: S.bench[lk] || null, open: S.open.filter(x => lkS(x) === lk).length, ...stats(live.filter(x => lkS(x) === lk)) })),
      open: S.open.map(s => ({ ...s, now: NOW[s.sym] ? NOW[s.sym].px : null, rNow: NOW[s.sym] ? +rOf(s, NOW[s.sym].px).toFixed(3) : null })), closed: S.closed.slice(0, 60), live: stats(live), log: S.log.slice(0, 60), kill: S.kill, scanAt: S.scanAt, err: S.err }; }
  function op(b) { const o = b.op;
    if (o === 'kill') { S.kill = true; say('owner', '🛑 Signals stopped by the owner'); }
    else if (o === 'unkill') { S.kill = false; say('owner', '▶ Signals switched back on by the owner'); }
    else if (o === 'resume') { const tf = LKS.includes(b.tf) ? [b.tf] : LKS; S.resumeAt = S.resumeAt || {}; for (const t of tf) { if (S.bench[t]) { delete S.bench[t]; S.resumeAt[t] = Date.now(); say('owner', `▶ ${lname(t)} lane resumed by the owner`); } } }
    else return false; save(); return true; }
  return { cycle, state, op, barsOf: (tf, sym) => (BARS[tf + ':' + sym] || []).filter(b => b.done !== false), nowOf: sym => NOW[sym], start(delay = 30e3) { setTimeout(() => { cycle(); iv = setInterval(cycle, (+process.env.V98_EVERY_SEC || 60) * 1e3); }, delay); }, stop() { clearInterval(iv); },
    _S: () => S, _set: (k, v) => { NOW[k] = v; }, LANES, COINS, planOf, setupAt, lkOf }; }
module.exports = { make, LANES, COINS, lkOf, SNIPER_MK, hlCandles, GN, GI };
