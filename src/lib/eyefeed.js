/* EYE OF RA · scan-everything feed (owner order 2026-12-27: "eye should scan everything
   even if instruments are not on my app" + "signal not stable, 1h another, 4h another —
   it has to produce signals forming, very strong ones, not random").
   Universe = every app market (MARKETS) + EXTRA instruments the app does not carry,
   fed directly from Yahoo chart candles. Server-side sweeps run the SAME causal
   Eye core pipeline the browser hunt uses (eyeofra-core).
   STABLE LOCK (v2.3.69): one decision per market, never per timeframe —
   4H bias must agree with 1H bias, 15m must print a fresh full-confluence pattern
   in that direction at the last closed bar, and the SAME setup must still be alive
   on the next 15m close before it locks. Once locked it stays locked until the
   pattern extreme is broken, the higher timeframes flip, or it expires — so the
   signal can never flicker between timeframes. FORMING = lining up, not locked.
   Owner order 2026-12-28 ("remove it from research only and push it live" + "Everything"):
   a fully LOCKED setup — fresh strong 15m pattern, all confluence families, 4H+1H+15m
   aligned and confirmed on the next close — is pushed to the owner's phone once per
   lock. Nothing looser ever pushes. (Research promotion gate still says not proven;
   this live push is the owner's explicit decision over that gate.) */
'use strict';
const CORE = require('../public/eyeofra-core');

/* Extra instruments NOT on the app (verified live Yahoo symbols, 2026-12-27). */
const EXTRA = [
  { sym: 'XRPUSD', y: 'XRP-USD', name: 'Ripple', cls: 'crypto' },
  { sym: 'ADAUSD', y: 'ADA-USD', name: 'Cardano', cls: 'crypto' },
  { sym: 'LINKUSD', y: 'LINK-USD', name: 'Chainlink', cls: 'crypto' },
  { sym: 'LTCUSD', y: 'LTC-USD', name: 'Litecoin', cls: 'crypto' },
  { sym: 'DOTUSD', y: 'DOT-USD', name: 'Polkadot', cls: 'crypto' },
  { sym: 'AVAXUSD', y: 'AVAX-USD', name: 'Avalanche', cls: 'crypto' },
  { sym: 'NEARUSD', y: 'NEAR-USD', name: 'Near Protocol', cls: 'crypto' },
  { sym: 'DOGEUSD', y: 'DOGE-USD', name: 'Dogecoin', cls: 'crypto' },
  { sym: 'USDSEK', y: 'USDSEK=X', name: 'US Dollar / Swedish Krona', cls: 'forex' },
  { sym: 'USDNOK', y: 'USDNOK=X', name: 'US Dollar / Norwegian Krone', cls: 'forex' },
  { sym: 'USDPLN', y: 'USDPLN=X', name: 'US Dollar / Polish Zloty', cls: 'forex' },
  { sym: 'USDMXN', y: 'USDMXN=X', name: 'US Dollar / Mexican Peso', cls: 'forex' },
  { sym: 'EURPLN', y: 'EURPLN=X', name: 'Euro / Polish Zloty', cls: 'forex' },
  { sym: 'GBPPLN', y: 'GBPPLN=X', name: 'Pound / Polish Zloty', cls: 'forex' },
  { sym: 'EURSEK', y: 'EURSEK=X', name: 'Euro / Swedish Krona', cls: 'forex' },
  { sym: 'USDZAR', y: 'USDZAR=X', name: 'US Dollar / SA Rand', cls: 'forex' },
  { sym: 'COPPER', y: 'HG=F', name: 'Copper', cls: 'metals' },
  { sym: 'WHEAT', y: 'ZW=F', name: 'Wheat', cls: 'energy' },
  { sym: 'US2000', y: '^RUT', name: 'Russell 2000', cls: 'indices' },
  { sym: 'HK50', y: '^HSI', name: 'Hang Seng 50', cls: 'indices' },
  { sym: 'AUS200', y: '^AXJO', name: 'ASX 200', cls: 'indices' },
  { sym: 'AAPL', y: 'AAPL', name: 'Apple', cls: 'stocks' },
  { sym: 'NVDA', y: 'NVDA', name: 'Nvidia', cls: 'stocks' },
  { sym: 'PLTR', y: 'PLTR', name: 'Palantir', cls: 'stocks' },
];
const EXBY = Object.fromEntries(EXTRA.map(e => [e.sym, e]));
const TFS = ['5m', '15m', '1h', '4h'];
const DUR = { '5m': 300e3, '15m': 900e3, '1h': 3600e3, '4h': 14400e3 };
const TTL = { '5m': 120e3, '15m': 180e3, '1h': 300e3, '4h': 600e3 };   /* matches Eye AUTO_MS cadence */
const UA = { 'User-Agent': 'Mozilla/5.0 SentinelPrimeEye/1.0' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LOCK_LIFE = 6 * 3600e3;   /* a locked 15m setup lives at most 6h */

function create({ MARKETS = [], BY = {}, wsCandles = null, payloadCandles = null, onLocked = null, log = () => {} } = {}) {
  /* v2.3.87 owner Dec28: "Remove synthetics from eye" — the 18 Deriv synthetics (cls 'synthetic': Volatility family, Boom, Crash, Jump, Step)
     stay on the trading desk but the Eye never scans, locks or lists them. Universe 74 -> 56. */
  const isSynth = m => (m && m.cls === 'synthetic') || /^(V\d|BOOM|CRASH|JUMP|STEP)/.test((m && m.sym) || '');
  const appUni = MARKETS.filter(m => !isSynth(m)).map(m => ({ sym: m.sym, name: m.name || m.sym, cls: m.cls || '', feed: 'app' }));
  const exUni = EXTRA.filter(e => !BY[e.sym]).map(e => ({ sym: e.sym, name: e.name, cls: e.cls, feed: 'extra' }));
  const UNI = appUni.concat(exUni);
  const yCache = {};   /* sym|tf -> {at, rows} closed bars only */

  async function yahooCandles(sym, tf) {
    const e = EXBY[sym]; if (!e) return null;
    const k = sym + '|' + tf, hit = yCache[k], now = Date.now();
    if (hit && now - hit.at < 120e3) return hit.rows;
    const iv = tf === '4h' ? '1h' : tf, range = tf === '5m' ? '5d' : tf === '15m' ? '10d' : '60d';
    const u = 'https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(e.y) + '?interval=' + iv + '&range=' + range + '&includePrePost=false';
    const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error('yahoo HTTP ' + r.status);
    const j = await r.json(), res = j && j.chart && j.chart.result && j.chart.result[0];
    if (!res || !res.timestamp) throw new Error('yahoo empty ' + sym);
    const q = res.indicators.quote[0], ts = res.timestamp, rows = [];
    for (let i = 0; i < ts.length; i++) {
      const o = q.open[i], h = q.high[i], l = q.low[i], c = q.close[i];
      if (o == null || h == null || l == null || c == null) continue;
      rows.push({ t: ts[i] * 1000, o: +o, h: +h, l: +l, c: +c });
    }
    let out;
    if (tf === '4h') {   /* aggregate 1h into UTC 4h buckets, closed buckets only */
      const B = {};
      for (const b of rows) { const bk = Math.floor(b.t / DUR['4h']) * DUR['4h']; const x = B[bk] || (B[bk] = { t: bk, o: b.o, h: b.h, l: b.l, c: b.c }); x.h = Math.max(x.h, b.h); x.l = Math.min(x.l, b.l); x.c = b.c; }
      out = Object.values(B).filter(b => b.t + DUR['4h'] <= now).sort((a, b) => a.t - b.t);
    } else {
      out = rows.filter(b => b.t + DUR[tf] <= now);   /* closed bars only */
    }
    out = out.slice(-320);
    yCache[k] = { at: now, rows: out };
    return out;
  }

  const toArr = rows => (rows || []).map(b => [b.t, b.o, b.h, b.l, b.c]);

  async function appCandles(sym, tf, forScan) {
    if (forScan && (tf === '1h' || tf === '4h') && wsCandles) {
      try { const rows = await wsCandles(sym, tf, 320); const cl = (rows || []).filter(b => b && !b.live && isFinite(b.c)); if (cl.length >= 60) return cl; } catch (e) { log('[EYEFEED] ws ' + sym + ' ' + tf + ': ' + e.message); }
    }
    if (payloadCandles) { const rows = await payloadCandles(sym, tf); if (rows && rows.length >= 60) return rows; }
    if (wsCandles && (tf === '1h' || tf === '4h')) { try { const rows = await wsCandles(sym, tf, 320); return (rows || []).filter(b => b && !b.live && isFinite(b.c)); } catch (e) { return null; } }
    return null;
  }

  /* One timeframe's honest read: best recent pattern + strict trend bias at the last
     closed bar (price vs EMA50 AND DI+/DI− must agree — the soft OR in confluence
     alone is what made single-timeframe calls flip). */
  async function scanOne(u, tf) {
    let rows = null;
    try { rows = u.feed === 'extra' ? await yahooCandles(u.sym, tf) : await appCandles(u.sym, tf, true); }
    catch (e) { return { sym: u.sym, name: u.name, feed: u.feed, cls: u.cls, verdict: 'ERR', err: String(e.message || e).slice(0, 60) }; }
    if (!rows || rows.length < 60) return { sym: u.sym, name: u.name, feed: u.feed, cls: u.cls, verdict: 'NONE', bars: rows ? rows.length : 0 };
    try {
      const C = CORE, closes = C.closesOf(rows), adxO = C.adx(rows, 14), li = rows.length - 1;
      const ind = { closes, emaSlow: C.ema(closes, 50), rsi: C.rsi(rows, 14), macdHist: C.macd(rows).hist, pctb: C.bollinger(rows, 20, 2).pctb, adx: adxO.adx, plusDI: adxO.plusDI, minusDI: adxO.minusDI };
      const dets = C.detectAll(rows).filter(d => d.index >= rows.length - 40)
        .map(d => { const conf = C.confluenceAt(ind, d.index, d.side); return { pattern: d.pattern, side: d.side, strength: d.strength, index: d.index, conf, ago: rows.length - 1 - d.index }; })
        .sort((a, b) => a.index - b.index);
      const best = dets.slice().sort((a, b) => ((b.conf.pass ? 2 : 0) + b.conf.score + b.strength) - ((a.conf.pass ? 2 : 0) + a.conf.score + a.strength) || (a.ago - b.ago))[0] || null;
      /* strict bias at last closed bar */
      const close = closes[li], ema50 = ind.emaSlow[li], pdi = adxO.plusDI[li], mdi = adxO.minusDI[li];
      const emaSide = close != null && ema50 != null && close !== ema50 ? (close > ema50 ? 1 : -1) : 0;
      const diSide = pdi != null && mdi != null && pdi !== mdi ? (pdi > mdi ? 1 : -1) : 0;
      const bias = emaSide !== 0 && emaSide === diSide ? emaSide : 0;
      const biasConf = bias > 0 ? C.confluenceAt(ind, li, 1) : bias < 0 ? C.confluenceAt(ind, li, -1) : null;
      const pb = best ? rows[best.index] : null;
      /* single-timeframe verdict is now strict too: fresh (≤2 bars), full confluence,
         aligned with this timeframe's own bias, real strength — anything else waits. */
      const freshPass = !!(best && best.conf.pass && best.ago <= 2 && bias === best.side && best.strength >= 0.65);
      return {
        sym: u.sym, name: u.name, feed: u.feed, cls: u.cls, bars: rows.length, close,
        lastT: rows[li].t, bias, biasScore: biasConf ? biasConf.score : 0,
        biasTrend: biasConf ? biasConf.trend : null, adx: biasConf ? biasConf.adx : (adxO.adx[li] != null ? +adxO.adx[li].toFixed(2) : null),
        verdict: freshPass ? 'SIGNAL' : best ? 'WAIT' : 'NONE',
        pattern: best ? best.pattern : '', side: best ? best.side : 0,
        strength: best ? best.strength : 0, score: best ? best.conf.score : 0,
        pass: best ? !!best.conf.pass : false, freshPass,
        ago: best ? best.ago : -1, patT: pb ? pb.t : null, patHigh: pb ? pb.h : null, patLow: pb ? pb.l : null,
      };
    } catch (e) { return { sym: u.sym, name: u.name, feed: u.feed, cls: u.cls, verdict: 'ERR', err: String(e.message || e).slice(0, 60) }; }
  }

  const scans = {};   /* tf -> {at, scanning, rows} */
  async function sweep(tf) {
    const st = scans[tf] || (scans[tf] = { at: 0, scanning: false, rows: [] });
    if (st.scanning) return;
    st.scanning = true;
    const out = new Array(UNI.length); let idx = 0;
    const worker = async () => { while (idx < UNI.length) { const i = idx++; out[i] = await scanOne(UNI[i], tf); await sleep(60); } };
    try { await Promise.all([worker(), worker(), worker()]); } catch (e) { log('[EYEFEED] sweep ' + tf + ': ' + e.message); }
    st.rows = out.filter(Boolean); st.at = Date.now(); st.scanning = false;
  }
  function ensure(tf) {
    const st = scans[tf] || (scans[tf] = { at: 0, scanning: false, rows: [] });
    if (!st.scanning && Date.now() - st.at > (TTL[tf] || 180e3)) sweep(tf).catch(e => log('[EYEFEED] ' + e.message));
    return st;
  }

  /* ── STABLE LOCK: 4H + 1H agree, 15m fresh strong pattern, confirmed on the next
        15m close, held until invalidated/expired. One decision per market. ── */
  const stableObs = {};   /* sym -> {side, patT, pattern, firstAt, lockedAt, expiresAt, bars:{lastT:1}, patHigh, patLow} */
  const pickVote = r => r ? ({ side: r.side || 0, bias: r.bias || 0, pass: !!r.pass, freshPass: !!r.freshPass, pattern: r.pattern || '', ago: r.ago, strength: r.strength || 0, score: r.score || 0, biasScore: r.biasScore || 0 }) : null;
  function assessStable(u, r15, r1, r4, ats) {
    const base = { sym: u.sym, name: u.name, feed: u.feed, cls: u.cls, votes: { '15m': pickVote(r15), '1h': pickVote(r1), '4h': pickVote(r4) }, scansAt: ats };
    if (!r15 || !r1 || !r4 || r15.verdict === 'ERR' || r1.verdict === 'ERR' || r4.verdict === 'ERR') {
      const miss = []; if (!r15 || r15.verdict === 'ERR') miss.push('15m scan'); if (!r1 || r1.verdict === 'ERR') miss.push('1h scan'); if (!r4 || r4.verdict === 'ERR') miss.push('4h scan');
      return { ...base, state: 'PENDING', side: 0, reasons: ['waiting for ' + miss.join(' · ')] };
    }
    const now = Date.now();
    /* v2.3.88 owner Dec28 "do the best": Eye session gate — same protection Anubis has, window sized for the Eye:
       8:00–22:00 Lagos (London open → New York close, covers both DST seasons; dead Asia hours excluded).
       Outside: no new FORMING/LOCKED and no finds/pushes; a lock already earned keeps holding to invalidation/expiry. */
    const inSes = (((new Date(now).getUTCHours() + 1) % 24) >= 8) && (((new Date(now).getUTCHours() + 1) % 24) < 22);
    const invOf = (side, hi, lo) => side > 0 ? lo : hi;
    const broken = (side, hi, lo, px) => side > 0 ? (lo != null && px < lo) : (hi != null && px > hi);
    let obs = stableObs[u.sym] || null;

    /* hard blocks first — disagreement means silence, whatever a pattern says */
    if (r4.bias && r1.bias && r4.bias !== r1.bias) { delete stableObs[u.sym]; return { ...base, state: 'BLOCKED', side: r4.bias, reasons: ['4H and 1H disagree — Eye stays silent'] }; }
    if (obs && broken(obs.side, obs.patHigh, obs.patLow, r15.close)) { delete stableObs[u.sym]; return { ...base, state: 'BLOCKED', side: obs.side, reasons: ['setup broken at the pattern extreme'] }; }
    if (obs && now > obs.expiresAt) { delete stableObs[u.sym]; obs = null; }

    const side = r4.bias || 0;
    const aligned = side !== 0 && r1.bias === side && r15.bias === side;
    const entry = r15.pass && side !== 0 && r15.side === side && r15.ago >= 0 && r15.ago <= 3 ? r15 : null;
    const confirm1h = side !== 0 && ((r1.pass && r1.side === side && r1.ago <= 6) || r1.biasScore >= 3);
    const oppositeFresh = r15.pass && side !== 0 && r15.side === -side && r15.ago <= 2;
    const missing = [];
    if (!side) missing.push('4H bias not set');
    else {
      if (r1.bias !== side) missing.push('1H not aligned with 4H');
      if (r15.bias !== side) missing.push('15m not aligned');
      if (!entry) missing.push('no fresh 15m pattern in direction');
      else if (entry.ago > 0) missing.push('15m pattern must be at the last close to lock');
      else if (entry.strength < 0.8) missing.push('15m pattern strength below 0.80');
      if (!confirm1h) missing.push('1H confirmation missing');
      if (oppositeFresh) missing.push('opposite fresh 15m pattern');
    }
    const candidate = aligned && !!entry && entry.ago === 0 && entry.strength >= 0.8 && confirm1h && !oppositeFresh;
    /* confirmation: the SAME setup (same pattern bar) still alive on a later 15m close */
    const continuing = !!(obs && entry && obs.patT === entry.patT && side === obs.side && aligned && confirm1h && !oppositeFresh);

    if ((candidate || continuing) && inSes) {   /* v2.3.88: session gate — no new locks in dead hours */
      if (!obs || obs.side !== side || obs.patT !== entry.patT) {
        obs = stableObs[u.sym] = { side, patT: entry.patT, pattern: entry.pattern, firstAt: now, lockedAt: 0, expiresAt: now + LOCK_LIFE, bars: {}, patHigh: entry.patHigh, patLow: entry.patLow };
      }
      obs.bars[r15.lastT] = 1; obs.pattern = entry.pattern; obs.patHigh = entry.patHigh; obs.patLow = entry.patLow;
      const conf = Object.keys(obs.bars).length;
      if (conf >= 2 && !obs.lockedAt) obs.lockedAt = now;
      return {
        ...base, state: obs.lockedAt ? 'LOCKED' : 'FORMING', side, pattern: entry.pattern, patT: entry.patT, close: r15.close,
        ago: entry.ago, strength: entry.strength, score: entry.score, confirmations: conf,
        since: obs.lockedAt || obs.firstAt, expiresAt: obs.expiresAt, inv: invOf(side, obs.patHigh, obs.patLow),
        reasons: obs.lockedAt ? ['locked — held until invalidation or expiry, never by timeframe tap'] : ['strong forming — alive for one more 15m close to lock'],
      };
    }

    /* hold an existing lock steady: brief pattern ageing must not flicker it off */
    if (obs && obs.lockedAt && side === obs.side && r1.bias === obs.side) {
      return {
        ...base, state: 'LOCKED', side: obs.side, pattern: obs.pattern, patT: obs.patT, close: r15.close, ago: r15.ago,
        strength: r15.strength || 0, score: r15.score || 0, confirmations: Object.keys(obs.bars).length,
        since: obs.lockedAt, expiresAt: obs.expiresAt, inv: invOf(obs.side, obs.patHigh, obs.patLow),
        reasons: ['locked signal held — breaks only if the pattern extreme breaks'],
      };
    }

    const forming = side !== 0 && r1.bias === side && !!entry && entry.strength >= 0.65;
    return {
      ...base, state: (forming && inSes) ? 'FORMING' : 'NONE', side: side || r15.side || 0,
      pattern: entry ? entry.pattern : (r15.pattern || ''), patT: entry ? entry.patT : r15.patT,
      close: r15.close, inv: entry ? invOf(side, entry.patHigh, entry.patLow) : null,
      ago: r15.ago, strength: r15.strength || 0, score: r15.score || 0,
      confirmations: obs && obs.side === side ? Object.keys(obs.bars).length : 0,
      reasons: inSes ? missing.slice(0, 3) : ['outside tested session (8:00–22:00 Lagos) — thin market, Eye waits'].concat(missing.slice(0, 2)),   /* v2.3.88 */
    };
  }

  function getStable() {
    const sts = { '15m': ensure('15m'), '1h': ensure('1h'), '4h': ensure('4h') };
    const by = {}; for (const tf of ['15m', '1h', '4h']) { by[tf] = {}; for (const r of sts[tf].rows) by[tf][r.sym] = r; }
    const ats = { '15m': sts['15m'].at || null, '1h': sts['1h'].at || null, '4h': sts['4h'].at || null };
    const rows = UNI.map(u => assessStable(u, by['15m'][u.sym], by['1h'][u.sym], by['4h'][u.sym], ats));
    const rank = s => s === 'LOCKED' ? 0 : s === 'FORMING' ? 1 : s === 'BLOCKED' ? 2 : s === 'PENDING' ? 3 : 4;
    rows.sort((a, b) => rank(a.state) - rank(b.state) || (b.strength || 0) - (a.strength || 0) || (b.confirmations || 0) - (a.confirmations || 0));
    return {
      at: Math.max(sts['15m'].at || 0, sts['1h'].at || 0, sts['4h'].at || 0) || null,
      scanning: !!(sts['15m'].scanning || sts['1h'].scanning || sts['4h'].scanning),
      scanned: { '15m': sts['15m'].rows.length, '1h': sts['1h'].rows.length, '4h': sts['4h'].rows.length },
      total: UNI.length,
      locked: rows.filter(r => r.state === 'LOCKED'),
      forming: rows.filter(r => r.state === 'FORMING'),
      rows,
    };
  }

  /* LIVE push watcher (owner Dec28): once per LOCKED setup (sym|side|pattern bar),
     fire onLocked. LOCKED already means everything agrees and confirmed — see assessStable. */
  const notified = new Map();
  function watchLocked() {
    try {
      const now = Date.now();
      for (const [k, at] of notified) if (now - at > LOCK_LIFE * 2) notified.delete(k);
      const locked = getStable().locked || [];
      for (const r of locked) {
        const key = r.sym + '|' + r.side + '|' + r.patT;
        if (notified.has(key)) continue;
        notified.set(key, now);
        log('[EYEFEED] LIVE LOCK ' + r.sym + ' side ' + r.side + ' ' + (r.pattern || '') + ' strength ' + r.strength);
        if (onLocked) { try { onLocked(r); } catch (e) { log('[EYEFEED] onLocked: ' + e.message); } }
      }
    } catch (e) { log('[EYEFEED] watch: ' + e.message); }
  }
  const watchTimer = setInterval(watchLocked, 60e3);
  if (watchTimer.unref) watchTimer.unref();

  /* ── v2.3.84 AUTO-FIND tracker (owner Dec28: learn how Anubis scans and automatically finds — the Eye needs
     that pattern). Anubis runs server-side: huntSweep fires a find the moment a setup completes, then a tracker
     every 20s follows price to TP1/SL/outcome and the find lives on its board until done. The Eye's server
     sweeps already scanned every market, but a LOCKED only flashed in a tap-to-open board and died with the
     next rescan. Now every LOCKED creates a persistent TRACKED find (entry/stop/target from the pattern's own
     geometry) that the tracker follows every 60s — TP1, stopped-out, or 24h timeout — exactly the Anubis
     found()+tracker pattern, computed from live closes already in memory (no extra fetches). */
  const FINDS = [];   /* in-memory, session-lifetime (create() destructures its options — no opts object) */
  function trackFinds() {
    const now = Date.now();
    for (const f of FINDS) {
      if (f.done) continue;
      const st = state.rowOf(f.sym), ls = st && st.lastScan;
      if (!ls || ls.close == null) continue;
      const px = ls.close;
      if (f.target != null && ((f.side > 0 && px >= f.target) || (f.side < 0 && px <= f.target))) { f.done = now; f.res = 'TP1'; f.donePx = px; continue; }
      if (f.stop != null && ((f.side > 0 && px <= f.stop) || (f.side < 0 && px >= f.stop))) { f.done = now; f.res = 'STOPPED'; f.donePx = px; continue; }
      if (now - f.at > 24 * 3600e3) { f.done = now; f.res = 'EXPIRED'; f.donePx = px; }
    }
    /* trim like Anubis: keep live finds + newest 12 done finds within 24h */
    const keep = new Set(FINDS.filter(f => !f.done).map(f => f.id));
    FINDS.filter(f => f.done && Date.now() - f.done < 24 * 3600e3).slice(0, 12).forEach(f => keep.add(f.id));
    for (let i = FINDS.length - 1; i >= 0; i--) if (!keep.has(FINDS[i].id)) FINDS.splice(i, 1);
  }
  function watcherFinds() {
    const now = Date.now();
    const L = state.locked.rows || [];
    for (const r of L) {
      if (!r.sym || !r.side) continue;
      if (FINDS.some(f => !f.done && f.sym === r.sym)) continue;   /* one live find per market — Anubis's foundLive guard */
      const risk = r.inv != null ? Math.abs(r.close - r.inv) : 0;
      FINDS.unshift({ id: String(now) + r.sym, sym: r.sym, feed: r.feed || 'app', side: r.side, pattern: r.pattern, patT: r.patT,
        at: now, ago: r.ago, strength: r.strength, confirmations: r.confirmations,
        entry: r.close, stop: r.inv, target: (r.inv != null && risk > 0) ? r.close + r.side * risk : null,
        votes: r.votes || null, src: 'server-lock' });
      if (FINDS.length > 200) FINDS.length = 200;
    }
    trackFinds();
  }
  const findTimer = setInterval(() => { try { watcherFinds(); } catch (e) {} }, 60000);   /* Anubis tracks every 20s; Eye closes are 15m+ so 60s is plenty */
  if (findTimer.unref) findTimer.unref();

  return {
    universe() { return { uni: UNI, total: UNI.length, app: appUni.length, extra: exUni.length, at: Date.now() }; },
    async detail(sym, tf) {
      sym = String(sym || '').toUpperCase(); tf = TFS.includes(tf) ? tf : '15m';
      if (BY[sym]) {
        let rows = payloadCandles ? await payloadCandles(sym, tf) : null;
        if (!rows || rows.length < 60) rows = await appCandles(sym, tf, false);
        if (!rows || !rows.length) return null;
        const a = BY[sym];
        return { sym, name: a.name || sym, cls: a.cls || '', feed: 'app', tf, bars: rows.length, candles: toArr(rows) };
      }
      const e = EXBY[sym]; if (!e) return null;
      const rows = await yahooCandles(sym, tf);
      return { sym, name: e.name, cls: e.cls, feed: 'extra', yahoo: e.y, tf, bars: rows.length, candles: toArr(rows) };
    },
    getScan(tf) {
      tf = TFS.includes(tf) ? tf : '15m';
      const st = ensure(tf);
      const rank = v => v === 'SIGNAL' ? 0 : v === 'WAIT' ? 1 : 2;
      const hits = st.rows.filter(r => r.verdict === 'SIGNAL' || r.verdict === 'WAIT')
        .sort((a, b) => rank(a.verdict) - rank(b.verdict) || b.score - a.score || a.ago - b.ago);
      return { tf, at: st.at || null, scanning: !!st.scanning, scanned: st.rows.length, total: UNI.length, hits, rows: st.rows };
    },
    getStable,
    getFinds(limit) {
      trackFinds();
      const L = FINDS.slice(0, Math.min(Math.max(limit || 30, 1), 100));
      return { at: Date.now(), finds: L, total: FINDS.length,
        live: FINDS.filter(f => !f.done).length,
        wins: FINDS.filter(f => f.res === 'TP1').length,
        losses: FINDS.filter(f => f.res === 'STOPPED').length,
        rules: { stable: '4H+1H+15m agree · fresh strong 15m pattern · same pattern bar still alive at a later close' } };
    },
  };
}
module.exports = { create, EXTRA };
