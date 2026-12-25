// SENTINEL FX PRIME by Greg Ballerz (GB_FX) — 4-agent signal desk server (28 forex pairs + gold + silver, OANDA).
const http = require('http'), fs = require('fs'), path = require('path');
const MOVED_TO = 'https://gbfxprime.alwaysdata.net';
if (process.env.RENDER && !process.env.PRIME_STAY_ON_RENDER) {   // v1.4.4: the Render copy is retired — never scan / push / trade here
  const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#05090f"><title>Sentinel FX Prime has moved</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#05090f;color:#e8e8e8;font:16px/1.5 system-ui,sans-serif;text-align:center}.b{max-width:360px;padding:26px}.g{font:italic 900 42px/1 system-ui,sans-serif;color:#f6cc4c}a{display:block;margin:14px 0;padding:13px 18px;border-radius:14px;border:2px solid #f6cc4c;color:#fff;text-decoration:none;font-weight:700;background:#1a1405}a.s{border-color:#555;background:#111}small{color:#999}</style></head>
<body><div class="b"><div class="g">GB_FX</div><h2>Sentinel FX Prime has moved</h2><p>Prime now runs at<br><b>${MOVED_TO.replace('https://', '')}</b></p>
<a href="${MOVED_TO}/SentinelFXPrime.apk">⬇ Download the new Prime app</a><a class="s" href="${MOVED_TO}/">Open Prime in the browser</a>
<small>Install the new app over the old one — nothing is lost. Your owner password stays the same.</small></div></body></html>`;
  http.createServer((req, res) => {
    const u = String(req.url || '/');
    if (/\.apk(\?|$)/i.test(u)) { res.writeHead(302, { Location: MOVED_TO + '/SentinelFXPrime.apk' }); return res.end(); }
    if (u.startsWith('/api/')) { res.writeHead(410, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ moved: MOVED_TO, items: [], now: Date.now() })); }
    if (u === '/sw.js') { res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' }); return res.end("self.addEventListener('install',e=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.map(x=>caches.delete(x)))).then(()=>self.clients.claim())));"); }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(page);
  }).listen(process.env.PORT || 3000, '0.0.0.0', () => console.log('SENTINEL FX PRIME: moved to ' + MOVED_TO + ' — Render copy shows the moved page only (no scanning, no alerts, no trading).'));
  return;
}
const { MARKETS, BY, CLASSES, usdPerPtLot } = require('./lib/markets');
const TD = require('./lib/topdown');   // TOP-DOWN agent: 4H direction · 1H analysis · 15m entry (lane in TEST + card badge)
const F = require('./lib/feeds');
const E = require('./lib/engine');
const News = require('./lib/news');
const Push = require('./lib/push');
const NewsPre = require('./lib/news-prealert');
const ShadowAgents = require('./lib/agent-shadow');
const Alchemist = require('./lib/alchemist');
const AlcRoute = require('./lib/alchemist-route');
const PR = require('./lib/prime-route');   // SENTINEL FX PRIME: REVERSION family + HTF agent
const FR = require('./lib/fvg-route');   // SENTINEL METALS (Nov 8): signals run strictly on FVG / iFVG + Risk Guardian + News Shield   // ALCHEMIST signal family (own signals, own book, own gate — approved Nov 6)   // Agent 8 · top-level · shadow unless settings.alchemistLive

const PORT = process.env.PORT || 3000;
const STARTED = Date.now();
const DATA = path.join(__dirname, 'data');
fs.mkdirSync(DATA, { recursive: true });
const load = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')); } catch { return d; } };
const save = (f, v) => { try { fs.writeFileSync(path.join(DATA, f), JSON.stringify(v)); } catch (e) { console.error('save', f, e.message); } };

let settings = { ...E.DEFAULTS, alertGrades: ['A+', 'B+'], ...load('settings.json', {}) };
if (settings.alcSignals === undefined) settings.alcSignals = true;   // ALCHEMIST signal family on (owner-approved Nov 6)
if (!Array.isArray(settings.alcGrades)) settings.alcGrades = ['A+', 'B+'];   // 94% mode (owner asked for a 94% win rate, Nov 6): A+ and B+ under SNR ≥ 3
if ((settings.v || 1) < 2) {   // v2 "tighten everything": move old loose values to the new strict defaults once
  for (const k of ['qualityBar', 'aPlus', 'ictMin', 'guardAt']) settings[k] = Math.max(+settings[k] || 0, E.DEFAULTS[k]);
  settings.guardAt = E.DEFAULTS.guardAt; settings.strict = true; settings.v = 2;
}
if (settings.v < 15 && settings.v >= 8) { Object.assign(settings, E.MODES.strict); settings.v = 15; }   // v15: STRICT — HI-WIN (94%) + SMC A+ + Trend A+ · Quality 75+ · 7/7 agents · stop ≥ 1.5 × 1H ATR
if (settings.v < 3) {   // v3 "loss control": stop a market after 1 loss, max 3 signals per market per day
  settings.dailyCap = Math.min(+settings.dailyCap || 3, E.DEFAULTS.dailyCap); settings.ictMin = E.DEFAULTS.ictMin;
  settings.maxLossMkt = E.DEFAULTS.maxLossMkt; if (settings.dayLossPct == null) settings.dayLossPct = E.DEFAULTS.dayLossPct; settings.v = 3;
}
if (settings.v < 4) {   // v4 "super agents": research-validated SMC Sniper + Spread agent; RNG synthetics watch-only
  settings.engine = 'sniper'; settings.maxCostPct = E.DEFAULTS.maxCostPct; settings.synthSignals = false; settings.sniperLadder = E.DEFAULTS.sniperLadder; settings.v = 4;
}
if (settings.v < 5) {   // v5 "top gate": specialist agents (FVG/iFVG, OB, BOS/CHoCH, sweeps, SMC) — PRIME level by default
  settings.gateLevel = E.DEFAULTS.gateLevel; settings.v = 5;
}
if (settings.v < 6) {   // v6 "SMC first, Trend second": SMC A+ (PRIME) / B+ (Sniper), then Trend A+/B+ · Deriv synthetics switched off
  settings.gateLevel = 1; settings.smcMin = 'B+'; settings.trendOn = true; settings.trendMin = 'B+'; settings.trendMaxCost = E.DEFAULTS.trendMaxCost;
  settings.aOnlyCls = ['crypto']; settings.classesOff = ['synthetic']; settings.v = 6;
}
if (settings.v < 7) {   // v7 "HI-WIN": 5 signals per instrument per day · SMC → TREND → HI-WIN (small target, wide stop)
  settings.dailyCap = 5; settings.hwOn = true; settings.hwMin = 'B+'; settings.v = 7;
}
if (settings.v < 8) {   // v8 "94% mode": HI-WIN only — RSI-2 ≤ 3 dip in trend, target 0.25 × 1H ATR, stop 5 × 1H ATR
  Object.assign(settings, E.MODES.strict); settings.v = 15;
}
if (!Array.isArray(settings.classesOff)) settings.classesOff = [];
if ((settings.v || 1) < 16) {   // v16: stocks + indices switched off (owner request) — can be turned back on from the class toggles
  for (const c of ['stocks', 'indices']) if (!settings.classesOff.includes(c)) settings.classesOff.push(c);
  settings.v = 16;
}
F.off.clear(); for (const c of settings.classesOff) F.off.add(c);
// Owner's standing choice: SMC and Trend minimum grade B+. Applied when the server starts with no saved settings
// (Render's disk is wiped on every deploy), so a deploy no longer resets them to A+. Changing them in Settings still works.
if (!fs.existsSync(path.join(DATA, 'settings.json'))) { settings.smcMin = 'B+'; settings.trendMin = 'B+'; }
// SENTINEL METALS (owner, Nov 8): signals run strictly on FVG / iFVG. Re-applied after every settings change so nothing switches the other lanes back on.
const fvgLock = () => Object.assign(settings, { mode: 'fvg', smcOn: false, trendOn: false, hwOn: false, revOn: false, revAlerts: false, alcSignals: false, alchemistLive: false, exitMode: 'ladder', strict: false, allAgents: false });
fvgLock();
const ON = () => MARKETS.filter(F.on);
// Stop-loss distance text for alerts: pips on forex, $ and % on gold / silver.
function slRisk(a, entry, sl) { const d = Math.abs(entry - sl); if (!(d > 0)) return ''; if (a.cls === 'forex') return (d / a.pt).toFixed(1) + ' pips'; return '$' + d.toFixed(Math.min(a.dp, 2)) + ' · ' + (100 * d / entry).toFixed(2) + '%'; }
const sigOn = s => !F.off.has(s.cls);
let signals = load('signals.json', []).filter(s => !s.bt && BY[s.sym]);   // markets that were removed (e.g. platinum, palladium, copper) are dropped      // history test is re-run on every boot
let revSignals = load('rev-signals.json', []).filter(s => !s.bt && BY[s.sym]);
let tdSignals = load('td-signals.json', []).filter(s => !s.bt && BY[s.sym]);   // TOP-DOWN lane (TEST): own list + own stats, never mixed with the desk   // REVERSAL tab: separate list + own stats (never mixed with the main desk)
Push.init(DATA);

const S = {};   // sym -> series/state
for (const a of MARKETS) S[a.sym] = { a, m5: null, h1: null, h4: null, m5At: 0, htfAt: 0, err: null, tries: 0, snap: null, ov: null, lastEval: 0, btDone: false, joined: false };
// Display-only forming-plan lock: levels refresh at a 15m boundary, never sooner than 15m after display/first appearance.
const FORM_PLAN_LOCK_MS = 15 * 60e3;
let formPlanLocks = load('forming-plan-locks.json', {});
let news = { items: [], entities: {}, calendar: [], sources: 0, total: 34, status: [] };
const NEWS_PREALERT_MIN = NewsPre.PREALERT_MIN; // Existing push alert stays at 40 minutes.
const NEWS_VOICE_PREALERT_MIN = NewsPre.VOICE_PREALERT_MIN; // Separate one-shot spoken warning at 45 minutes.
const NEWS_ACTIVE_WINDOW_MIN = 30; // Spoken active-event reminder follows the existing +30m high-impact blackout; signal gates are unchanged.
const newsPrealerted = new Set(load('news-prealerts.json', []));
const newsVoicePrealerted = new Set(load('news-voice-prealerts.json', []));
const newsActiveAlerted = new Set(load('news-active-alerts.json', []));
const newsVoiceId = (phase, country, t) => `news-${phase}-${String(country || 'calendar').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)}-${Math.trunc(+t)}`;
let newsPrealertBusy = false;
const log = [];
function say(tag, text, sym = null, lvl = 'info') { log.unshift({ t: Date.now(), tag, sym, text, lvl }); if (log.length > 250) log.length = 250; if (lvl === 'err') console.error(tag, sym || '', text); }
say('SYS', 'Sentinel FX Prime by Greg Ballerz (GB_FX) booting · 4 agents: HTF (W/D/4H/1H) · Structure (SMC + FVG / cross reversion) · Risk Guardian · News Shield · OANDA × ' + ON().length + ' active markets' + (F.off.size ? ' (off: ' + [...F.off].join(', ') + ')' : ''));

const priceOf = sym => { const p = F.live[sym]; if (p) return p.price; const s = S[sym]; return s && s.m5 && s.m5.length ? s.m5[s.m5.length - 1].c : null; };
const dayKey = t => new Date(t).toISOString().slice(0, 10);
const isAlc = s => s && s.fam === 'ALC';
const todayCount = (sym, t, bt, alc) => signals.filter(s => s.sym === sym && !!s.bt === !!bt && dayKey(s.t) === dayKey(t) && (alc === undefined || isAlc(s) === !!alc)).length;
const isOpen = s => s.status === 'OPEN' || s.status === 'TP1' || s.status === 'TP2';
function equity() { return settings.account + signals.filter(s => !s.bt && s.traded).reduce((x, s) => x + (s.pnl || 0), 0); }

// merge the live price into the forming 5m bar
function withLive(st) {
  const m5 = st.m5; if (!m5 || !m5.length) return m5;
  const p = F.live[st.a.sym]; if (!p || Date.now() - p.at > 30e3 || !F.isLive(st.a)) return m5;
  const bucket = Math.floor(Date.now() / F.TF.m5) * F.TF.m5, last = m5[m5.length - 1];
  if (last.t === bucket) { const b = { ...last, h: Math.max(last.h, p.price), l: Math.min(last.l, p.price), c: p.price }; return m5.slice(0, -1).concat([b]); }
  if (bucket > last.t) return m5.concat([{ t: bucket, o: last.c, h: Math.max(last.c, p.price), l: Math.min(last.c, p.price), c: p.price, v: 0 }]);
  return m5;
}

// ── clean FX crosses: Yahoo's cross candles (AUDCHF, CADCHF, NZDCHF …) carry fake spike wicks (5m range ≈ 9× the real move), which inflated
// their ATR and let them pass the spread agent alone → most forex signals landed on AUDCHF. Crosses are now built from the 7 USD majors
// (e.g. AUDCHF = AUDUSD ÷ USDCHF), which have clean candles. Falls back to the cross's own candles if a major is missing or stale.
const MAJ = { EUR: ['EURUSD', 1], GBP: ['GBPUSD', 1], AUD: ['AUDUSD', 1], NZD: ['NZDUSD', 1], JPY: ['USDJPY', -1], CHF: ['USDCHF', -1], CAD: ['USDCAD', -1] };
function synthCross(st) {
  const a = st.a; if (settings.synthX === false || a.cls !== 'forex' || a.sym.includes('USD') || !MAJ[a.base] || !MAJ[a.quote]) return null;
  const A = S[MAJ[a.base][0]], B = S[MAJ[a.quote][0]]; if (!A || !B || !A.m5 || !B.m5 || !A.h1 || !B.h1 || !st.m5) return null;
  const leg = (c, arr, tf) => { const k = MAJ[c][1], m = new Map(); for (const b of arr) if (b.t % tf === 0) m.set(b.t, k === 1 ? b : { t: b.t, o: 1 / b.o, c: 1 / b.c, h: 1 / b.l, l: 1 / b.h }); return m; };
  const mk = (xa, xb, tf) => { const X = leg(a.base, xa, tf), Y = leg(a.quote, xb, tf), out = [];
    for (const [t, x] of X) { const y = Y.get(t); if (!y) continue; const o = x.o / y.o, c = x.c / y.c, mA = (x.o + x.c) / 2, mB = (y.o + y.c) / 2;
      out.push({ t, o, h: Math.max(o, c, x.h / mB, mA / y.l), l: Math.min(o, c, x.l / mB, mA / y.h), c, v: 0 }); }
    return out.sort((u, v) => u.t - v.t); };
  const m5 = mk(A.m5, B.m5, F.TF.m5), h1 = mk(A.h1, B.h1, F.TF.h1);
  const own = st.m5.filter(b => b.t % F.TF.m5 === 0), lastOwn = own.length ? own[own.length - 1].t : 0;
  if (m5.length < 0.8 * own.length || h1.length < 100 || !m5.length || m5[m5.length - 1].t < lastOwn - F.TF.m5) return null;   // stale / gaps → use own candles
  return { m5, h1, h4: F.aggregate(h1, F.TF.h4) };
}

async function pool(items, n, fn) { const q = [...items]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) { const x = q.shift(); try { await fn(x); } catch {} } })); }

async function refresh(st, { m5 = true, htf = false } = {}) {
  const a = st.a;
  try {
    if (htf || !st.h1) { const r = await F.withTimeout(F.fetchHTF(a), 30e3, a.sym + ' htf'); st.h1 = r.h1; st.h4 = r.h4; st.htfAt = Date.now(); }
    if (!st.d1 || Date.now() - (st.d1At || 0) > 6 * 3600e3) { try { const d = await F.withTimeout(F.fetchDaily(a), 30e3, a.sym + ' d1'); if (d && d.length >= 30) { st.d1 = d; st.d1At = Date.now(); } } catch (e) { st.d1Err = e.message; st.d1At = Date.now() - 5.5 * 3600e3; } }
    if (m5 || !st.m5) { const m = await F.withTimeout(F.fetchM5(a), 30e3, a.sym + ' m5'); if (m.length > 80) { st.m5 = m; st.m5At = Date.now(); if (m.ba && m.ba.ask.length && m.ba.bid.length) st.ba = m.ba; } else throw new Error('only ' + m.length + ' bars'); }
    if (st.err) say('SYS', `${a.sym}: feed restored`, a.sym, 'ok');
    st.err = null; st.tries = 0;
  } catch (e) {
    st.tries++;
    if (!st.err || st.tries % 10 === 1) say('SYS', `${a.sym}: no feed yet (${String(e.message).slice(0, 60)}) — retrying every 30 s`, a.sym, 'warn');
    st.err = e.message;
  }
  // Optional second feed for post-signal tracker checks only; signal generation remains on a.src.
  if (a.tpSrc === 'oanda') {
    const needM5 = m5 || !st.tpM5, needHtf = htf || !st.tpH1 || !st.tpH4;
    if (needM5 || needHtf) try {
      const v = await F.withTimeout(F.fetchOandaTracker(a, { m5: needM5, htf: needHtf }), 30e3, a.sym + ' OANDA TP tracker');
      if (v.m5) st.tpM5 = v.m5; if (v.h1) st.tpH1 = v.h1; if (v.h4) st.tpH4 = v.h4;
      if (st.tpM5 && st.tpH1 && st.tpH4 && st.tpM5.length > 80) { st.tpP = E.prepare(a, st.tpM5, st.tpH1, st.tpH4, settings); st.tpAt = Date.now(); st.tpErr = null; F.liveStatus.oanda = { at: st.tpAt, err: null, configured: true }; }
      else throw new Error('OANDA tracker returned insufficient candles');
    } catch (e) {
      st.tpErr = e.message; F.liveStatus.oanda = { at: Date.now(), err: String(e.message).slice(0, 120), configured: !!String(process.env.OANDA_API_TOKEN || '').trim() };
      if (!st.tpWarnAt || Date.now() - st.tpWarnAt > 5 * 60e3) { st.tpWarnAt = Date.now(); say('SYS', `${a.sym}: OANDA TP tracker unavailable (${String(e.message).slice(0, 75)}); OKX signal analysis is unchanged`, a.sym, 'warn'); }
    }
  }
}

function alchemistFor(st, d, entry, sl, tp1, t) {
  if (!d || !st.d1 || !st.h1 || !st.h4) return null;
  const pk = Alchemist.peerOf(st.a.sym), ps = pk && S[pk.sym];
  const peer = ps && ps.h1 && ps.h1.length > 40 ? { sym: pk.sym, inv: pk.inv, h1: ps.h1 } : null;   // SMT peer (only if that market is loaded)
  try { return Alchemist.evaluate({ d, entry, sl, tp1, t: t || Date.now(), h1: st.h1, h4: st.h4, d1: st.d1, peer, peerSym: pk && pk.sym }); } catch { return null; }
}
const slimAlc = v => v && { pass: v.pass, score: v.score, ch: v.ch, why: v.why, bias: v.bias, poi: v.poi ? v.poi.kind : null, trigger: v.trigger || null, room: v.room, wait: !!v.wait, live: settings.alchemistLive === true, min: settings.alchemistMin || 3,
  full: !!v.full, snr: v.snr ? { ch: v.snr.ch, score: v.snr.score, avail: v.snr.avail, why: v.snr.why, msnr: v.snr.msnr, fib: v.snr.fib, qt: v.snr.qt, smt: v.snr.smt } : null };
// ── ALCHEMIST signal family ──────────────────────────────────────────────────────────────────────────────────
// Fresh 1H/4H history: the 10-minute HTF fetch plus the latest closed hours rebuilt from 5m candles.
function alcHist(st) {
  if (!st.h1 || !st.h4 || !st.d1 || !st.m5) return null;
  let agg = F.aggregate(st.m5, F.TF.h1); if (agg.length && st.m5[0].t % F.TF.h1 !== 0) agg = agg.slice(1);
  const h1 = agg.length ? st.h1.filter(b => b.t < agg[0].t).concat(agg) : st.h1;
  const pk = Alchemist.peerOf(st.a.sym), ps = pk && S[pk.sym];
  return { h1, h4: st.h4 && st.h4.length >= 60 ? st.h4 : F.aggregate(h1, F.TF.h4), d1: st.d1, peer: ps && ps.h1 && ps.h1.length > 40 ? { sym: pk.sym, inv: pk.inv, h1: ps.h1 } : null };
}
// Own gate (approved Nov 6): Alchemist checks replace the momentum agents; Risk Guardian + News Shield + daily cap,
// 1-loss pause, cooldown and spread limit still apply. SMC / Trend / HI-WIN keep all 7 agents + quality 75.
const alcGateSettings = () => ({ ...settings, allAgents: false, qMinAll: 0 });
function alcGate(P, r, ctx) {
  const why = E.gate({ ...P, settings: alcGateSettings() }, r, ctx);
  if (!r.council.agents.risk.pass) why.push('Risk Guardian: ' + Object.entries(r.council.agents.risk.ch).filter(([, ok]) => !ok).map(([k]) => k).join(', '));
  if (!r.council.agents.news.pass) why.push('News Shield: high-impact news window');
  return why;
}
function alcBookCtx(st, P, t, bt, mine) {
  const ctx = ctxFor(st, P, bt, true), list = mine || signals.filter(x => !!x.bt === !!bt && x.sym === st.a.sym && isAlc(x));
  const closed = list.filter(x => !isOpen(x)), day = dayKey(t);
  return Object.assign(ctx, { openOnSym: list.some(isOpen), todayCount: list.filter(x => dayKey(x.t) === day).length, dayPnl: 0,
    lossesToday: closed.filter(x => x.pts < 0 && x.closed && dayKey(x.closed) === day).length,
    lastClosed: Math.max(0, ...closed.map(x => x.closed || 0)), lastDir: (closed.sort((x, y) => (x.closed || 0) - (y.closed || 0)).pop() || {}).d });
}
const alcOn = () => false;   // Sentinel FX Prime: the Alchemist family is out (FVG / iFVG only)
const alcOpt = () => ({ k: settings.alcK || 0.1, snrMin: settings.alcSnrMin || 3 });   // 94% mode: TP1 0.1 × stop, SNR ≥ 3 of 4 (tested 95.3%)
// Alchemist PROVISIONAL setups (display only). Levels are held like the other forming plans: same side keeps its
// Entry/SL/TP until the next 1H close (Alchemist's trigger timeframe) and never less than 15 min after first appearing.
// A News Shield / Risk Guardian veto shows the plan unlocked and "not held"; price touching the SL or TP1 drops the hold.
const H1MS = 3600e3;
function alcProvLock(st, pv, T, px) {
  const p = pv && pv.plan, prev = st.alcForm && st.alcForm.plan;
  if (!p) return pv;
  if (p.unheld) { p.locked = false; p.lockUntil = null; p.formedAt = prev && prev.d === p.d ? prev.formedAt : T; p.label += ` · ${p.unheld} veto — not held`; return pv; }
  const played = prev && Number.isFinite(px) && (prev.d === 1 ? (px <= prev.sl || px >= prev.tps[0]) : (px >= prev.sl || px <= prev.tps[0]));
  const until = (fa, la) => Math.max(Math.floor(la / H1MS) * H1MS + H1MS, Math.ceil((fa + 15 * 60e3) / H1MS) * H1MS);
  if (prev && prev.d === p.d && prev.locked && !played && T < prev.lockUntil) {
    Object.assign(p, { entry: prev.entry, sl: prev.sl, tps: prev.tps, risk: prev.risk, formedAt: prev.formedAt, lockAt: prev.lockAt, lockUntil: prev.lockUntil, locked: true });
  } else {
    const fa = prev && prev.d === p.d && !played ? prev.formedAt : T;
    Object.assign(p, { formedAt: fa, lockAt: T, lockUntil: until(fa, T), locked: true });
  }
  return pv;
}
const alcProvSlim = (st, sym) => {
  const v = st.alcForm; if (!v || !alcOn()) return null;
  if (signals.some(x => !x.bt && x.sym === sym && isAlc(x) && isOpen(x))) return { ...v, plan: null, open: true };   // a live Alchemist signal supersedes it
  return v;
};
const alcGradeOk = r => (Array.isArray(settings.alcGrades) ? settings.alcGrades : ['A+', 'B+']).includes(r.grade);

function ctxFor(st, P, bt, alc = false) {
  const opens = signals.filter(s => isOpen(s) && !!s.bt === !!bt && isAlc(s) === alc);   // Alchemist and the other families never block each other
  return { news: bt ? null : news, bt, equity: bt ? settings.account : equity(), usdPerPtLot: usdPerPtLot(st.a, P.m5[P.m5.length - 1].c, priceOf),
    openOnSym: opens.some(s => s.sym === st.a.sym), openCount: opens.filter(s => s.traded).length };
}

// history test: walk the closed bars we have and record what the desk would have published (marked BT)
function historyTest(st, P) {
  const from = Math.max(80, P.m5.length - 864);           // up to 3 days of 5m bars
  const mine = [], fh = alcHist(st);
  for (let j = from; j < P.m5.length; j++) {
    for (const s of mine) if (isOpen(s)) E.step(s, P, j);
    const r = FR.fvgRoute(P, j, {}, fh); if (!r) continue;
    const ctx = ctxFor(st, P, true);
    ctx.openOnSym = mine.some(isOpen); ctx.todayCount = mine.filter(s => dayKey(s.t) === dayKey(r.t)).length;
    ctx.lossesToday = mine.filter(s => !isOpen(s) && s.pts < 0 && dayKey(s.closed) === dayKey(r.t)).length; ctx.dayPnl = 0;
    Object.assign(ctx, { lastClosed: Math.max(0, ...mine.filter(s => !isOpen(s)).map(s => s.closed || 0)), lastDir: (mine.filter(s => !isOpen(s)).sort((x, y) => (x.closed || 0) - (y.closed || 0)).pop() || {}).d });
    if (FR.fvgGate(P, r, ctx).length) continue;
    const alcB = null;
    if (settings.alchemistLive === true && alcB && !alcB.wait && alcB.score < (settings.alchemistMin || 3)) continue;
    const sg = E.makeSignal(P, r, ctx); try { sg.td = TD.badge(tdCtx(st), sg.t, sg.d); } catch {} sg.alchemist = slimAlc(alcB); mine.push(sg);
  }
  // ALCHEMIST family replay — its own book, its own gate
  const hist = alcOn() ? alcHist(st) : null;
  if (hist) {
    const mineA = [], memo = {};
    for (let j = from; j < P.m5.length; j++) {
      for (const s of mineA) if (isOpen(s)) E.step(s, P, j);
      let r = null; try { r = AlcRoute.alcRoute(P, j, {}, hist, { ...alcOpt(), memo }); } catch {} if (!r || !alcGradeOk(r)) continue;
      const ctx = alcBookCtx(st, P, r.t, true, mineA);
      if (alcGate(P, r, ctx).length) continue;
      const sg = E.makeSignal(P, r, ctx); sg.alchemist = slimAlc(r.verdict); mineA.push(sg);
    }
    mine.push(...mineA);
  }
  // keep stepping closed BT trades for "after exit" target notes
  for (const s of mine) if (!isOpen(s)) for (let j = P.m5.findIndex(b => b.t >= s.closed); j >= 0 && j < P.m5.length; j++) E.step(s, P, j);
  signals.push(...mine);
  return mine.length;
}
function revCtx(list, st, P, t, bt) {
  const mine = list.filter(s => s.sym === st.a.sym && !!s.bt === !!bt), day = dayKey(t);
  return { news: bt ? null : news, bt, equity: settings.account, usdPerPtLot: usdPerPtLot(st.a, P.m5[P.m5.length - 1].c, priceOf), openOnSym: mine.some(isOpen), openCount: 0,
    todayCount: mine.filter(s => dayKey(s.t) === day).length, lastClosed: Math.max(0, ...mine.filter(s => !isOpen(s)).map(s => s.closed || 0)) };
}
function revHistory(st, P) {
  const from = Math.max(80, P.m5.length - 864), mine = [];
  for (let j = from; j < P.m5.length; j++) {
    for (const s of mine) if (isOpen(s)) E.step(s, P, j);
    const r = E.revRoute(P, j, {}); if (!r) continue;
    const ctx = revCtx(mine, st, P, r.t, true);
    if (E.revGate(P, r, ctx).length) continue;
    const sg = E.makeSignal(P, r, ctx); sg.stretch = r.stretch; sg.sweep = r.sweep; mine.push(sg);
  }
  revSignals.push(...mine);
  return mine.length;
}

// ALCHEMIST live scan: once per closed 1H candle, own book, own gate; never blocks or is blocked by the other families
function alchemistScan(st, P, a, j) {
  const hist = alcHist(st); if (!hist) return;
  const r = AlcRoute.alcRoute(P, j, { news }, hist, alcOpt()); if (!r || !alcGradeOk(r)) return;
  const ctx = alcBookCtx(st, P, r.t, false), why = alcGate(P, r, ctx);
  if (why.length) { st.alcBlock = { at: Date.now(), d: r.d, grade: r.grade, why: why.slice(0, 3).map(w => String(w).slice(0, 160)) }; say('A2', `${a.sym} ${r.d === 1 ? 'BUY' : 'SELL'} ALCHEMIST ${r.grade} blocked: ${why.join(' · ')}`, a.sym, 'warn'); return; }
  const s = E.makeSignal(P, r, ctx); s.n = signals.filter(x => !x.bt).length + 1; if (a.delay) s.delay = a.delay;
  s.alchemist = slimAlc(r.verdict);
  signals.push(s); saveSignals();
  say('SIG', `⚗ ${s.grade} ALCHEMIST ${s.side} ${a.sym} @ ${s.entry.toFixed(a.dp)} · SL ${s.sl.toFixed(a.dp)} · TP1 ${s.tps[0].toFixed(a.dp)} · core ${r.alc.score}/4 · SNR ${r.alc.snr}/${r.alc.snrAvail}`, a.sym, 'ok');
  if ((settings.alertGrades || []).includes(s.grade)) Push.sendAll({ id: s.id, sym: a.sym, dir: s.side, grade: s.grade, route: 'ALCHEMIST', q: s.q, entry: +s.entry.toFixed(a.dp), sl: +s.sl.toFixed(a.dp), slRisk: slRisk(a, s.entry, s.sl), fam: s.fam || null, tp1: +s.tps[0].toFixed(a.dp), tp2: +s.tps[1].toFixed(a.dp), tp3: null }).catch(() => {});
}

// REVERSAL signals: own list, own gate, own stats, own alerts (marked REVERSAL)
function reversalScan(st, P, a, closedScan, trackerP = P) {
  for (const s of revSignals) {
    if (s.bt || s.sym !== a.sym || !isOpen(s)) continue;
    const stepP = s.tpFeed === 'oanda' ? (a.src === 'oanda' ? P : a.tpSrc === 'oanda' ? trackerP : null) : P;
    if (!stepP) continue;
    const before = s.status, hits = s.tpHit.join();
    for (let j = 0; j < stepP.m5.length; j++) if (stepP.m5[j].t > (s.lastStep || s.barT)) { E.step(s, stepP, j); s.lastStep = stepP.m5[j].t; }
    if (s.tpHit.join() !== hits) { const k = s.tpHit.lastIndexOf(true), feed = s.tpFeed || a.src; if (settings.revAlerts !== false) Push.sendAll({ id: s.id + '-rtp' + (k + 1), sym: a.sym, dir: s.side + ' REVERSAL', tp: true, k: k + 1, tpMode: s.tpMode || settings.exitMode, feed, px: +s.tps[k].toFixed(a.dp), tp2: +s.tps[1].toFixed(a.dp), sl: +(s.sl0 || s.sl).toFixed(a.dp) }).catch(() => {}); say('REV', `🔄 ${a.sym} reversal ${s.side} ${feed} TP${k + 1} tracker touch`, a.sym, 'ok'); }
    if (s.status !== before && !isOpen(s)) { say('REV', `🔄 ${a.sym} reversal ${s.side} ${s.status} · ${s.pts > 0 ? '+' : ''}${s.pts} ${a.unit}`, a.sym, s.pts >= 0 ? 'ok' : 'warn'); if (settings.revAlerts !== false) Push.sendAll({ id: s.id + '-rx', sym: a.sym, dir: s.side + ' REVERSAL', exit: true, feed: s.tpFeed || a.src, status: s.status, pts: s.pts, px: s.exitPx, why: s.exitWhy }).catch(() => {}); saveRev(); }
  }
  const j = P.m5.length - 1, barT = P.m5[j].t;
  if (settings.revOn !== false && closedScan && barT > (st.revEval || 0) && F.isLive(a) && Date.now() - (barT + F.TF.m5) < (6 + (a.delay || 0) + 2) * 60e3) {
    st.revEval = barT;
    const r = E.revRoute(P, j, { news });
    if (r) {
      const ctx = revCtx(revSignals, st, P, r.t, false), why = E.revGate(P, r, ctx);
      if (why.length) { st.revBlock = { at: Date.now(), d: r.d, grade: r.grade, why: why.slice(0, 3) }; say('REV', `🔄 ${a.sym} reversal ${r.d === 1 ? 'BUY' : 'SELL'} blocked: ${why.join(' · ')}`, a.sym, 'warn'); }
      else {
        const s = E.makeSignal(P, r, ctx); s.stretch = r.stretch; s.sweep = r.sweep; if (a.delay) s.delay = a.delay;
        revSignals.push(s); saveRev();
        say('REV', `🔄 ${s.grade} REVERSAL ${s.side} ${a.sym} @ ${s.entry.toFixed(a.dp)} · SL ${s.sl.toFixed(a.dp)} · TP1 ${s.tps[0].toFixed(a.dp)} · TP2 ${s.tps[1].toFixed(a.dp)}`, a.sym, 'ok');
        if (settings.revAlerts !== false) Push.sendAll({ id: s.id + '-rev', sym: a.sym, dir: s.side, grade: s.grade, route: 'REVERSAL', q: s.q, entry: +s.entry.toFixed(a.dp), sl: +s.sl.toFixed(a.dp), slRisk: slRisk(a, s.entry, s.sl), fam: s.fam || null, tp1: +s.tps[0].toFixed(a.dp), tp2: +s.tps[1].toFixed(a.dp), tp3: null }).catch(() => {});
      }
    }
  }
  st.rw = E.revWatch(P);
}


// ───────── TOP-DOWN lane (TEST): 4H direction → 1H FVG/OB in discount/premium → 15m break. Metals only. Own list + stats, no phone alerts.
function tdCtx(st) { const src = st.syn || st; return st.tdC || (st.tdC = TD.build(src.m5 || [], src.h1 || [], src.h4 || [], { now: Date.now() })); }
const tdOnFor = a => settings.tdOn !== false && (settings.tdCls || TD.TD_DEF.cls).includes(a.cls);
function tdMake(st, P, a, e, bt) {
  const price = e.entry, usdPt = usdPerPtLot(a, price, priceOf), riskUSD = settings.account * (settings.riskPct || 1) / 100, slPts = e.dist / a.pt;
  const lots = slPts > 0 && usdPt > 0 ? Math.round(riskUSD / (slPts * usdPt) * 100) / 100 : 0;
  const k = P.m5.findIndex(b => b.t + F.TF.m5 >= e.t), barT = k >= 0 ? P.m5[k].t : e.t - F.TF.m5;
  return { id: `TD-${a.sym}-${e.t}`, sym: a.sym, cls: a.cls, dp: a.dp, pt: a.pt, unit: a.unit, side: e.d === 1 ? 'BUY' : 'SELL', d: e.d, route: 'TOPDOWN', fam: 'TOP-DOWN', grade: 'TEST', traded: false,
    t: e.t, barT, entry: e.entry, sl: e.sl, sl0: e.sl, tps: [e.tp1, e.tp2, e.tp2], hw2: true, p1: 0.5, noGuard: true, lots, usdPt, riskUSD: Math.round(riskUSD * 100) / 100,
    zone: e.zone ? { kind: e.zone.kind, top: e.zone.top, bot: e.zone.bot } : null, swing: e.swing, status: 'OPEN', tpHit: [false, false, false], tpAfter: [false, false, false], closed: 0, exitPx: null, exitWhy: '', pts: 0, pnl: 0, be: false, bt: !!bt };
}
function tdStep(s, P) { for (let j = 0; j < P.m5.length; j++) if (P.m5[j].t > (s.lastStep || s.barT)) { E.step(s, P, j); s.lastStep = P.m5[j].t; } }
function tdHistory(st, P, a) {
  const C = tdCtx(st), mine = []; let busy = 0;
  for (let j = 30; j < C.m15.length; j++) {
    const tC = C.m15[j].t + TD.TF15; if (tC <= busy) continue;
    const e = TD.entryAt(C, j); if (!e) continue;
    if (mine.filter(s => dayKey(s.t) === dayKey(e.t)).length >= C.P.cap) continue;
    const s = tdMake(st, P, a, e, true); tdStep(s, P); mine.push(s); busy = isOpen(s) ? Infinity : s.closed;
  }
  tdSignals.push(...mine); return mine.length;
}
function topDownScan(st, P, a, closedScan) {
  if (!tdOnFor(a)) { st.tdw = null; return; }
  for (const s of tdSignals) {
    if (s.bt || s.sym !== a.sym || !isOpen(s)) continue;
    const before = s.status; tdStep(s, P);
    if (s.status !== before && !isOpen(s)) { say('TD', `🧭 ${a.sym} top-down ${s.side} ${s.status} · ${s.pts > 0 ? '+' : ''}${s.pts} ${a.unit} (test lane)`, a.sym, s.pts >= 0 ? 'ok' : 'warn'); saveTd(); }
  }
  const C = tdCtx(st); if (C.m15.length < 40) return;
  if (!st.tdBt) { st.tdBt = true; try { tdHistory(st, P, a); } catch (e) { console.error('tdHistory', a.sym, e.message); } }
  const j = C.m15.length - 1, tC = C.m15[j].t + TD.TF15, d4 = TD.dir4(C, Date.now());
  const h = d4 ? TD.h1Check(C, j, d4) : { ok: false }, m15 = d4 ? TD.m15Bias(C, j) === d4 : false;
  st.tdw = { d4, h1: !!h.ok, disc: !!h.disc, tap: h.tapJ >= 0, zone: h.zone ? h.zone.kind : null, m15, at: Date.now() };
  if (!closedScan || tC <= (st.tdEval || 0) || !F.isLive(a) || Date.now() - tC > (10 + (a.delay || 0)) * 60e3) return;
  st.tdEval = tC;
  const e = TD.entryAt(C, j); if (!e) return;
  const mine = tdSignals.filter(s => !s.bt && s.sym === a.sym), why = [];
  if (mine.some(isOpen)) why.push('position already open');
  if (mine.filter(s => dayKey(s.t) === dayKey(e.t)).length >= C.P.cap) why.push(`daily cap ${C.P.cap}`);
  const nw = news ? E.newsContext(a, news, e.t) : null; if (nw && nw.block) why.push('news window');
  if (why.length) { st.tdBlock = { at: Date.now(), d: e.d, why }; say('TD', `🧭 ${a.sym} top-down ${e.d === 1 ? 'BUY' : 'SELL'} blocked: ${why.join(' · ')}`, a.sym, 'warn'); return; }
  const s = tdMake(st, P, a, e, false); if (a.delay) s.delay = a.delay; tdSignals.push(s); saveTd();
  say('TD', `🧭 TOP-DOWN (test) ${s.side} ${a.sym} @ ${s.entry.toFixed(a.dp)} · SL ${s.sl.toFixed(a.dp)} · TP1 ${s.tps[0].toFixed(a.dp)} · TP2 ${s.tps[1].toFixed(a.dp)} · 1H ${s.zone ? s.zone.kind : ''}`, a.sym, 'ok');
}
let tdSaveT = null; function saveTd() { clearTimeout(tdSaveT); tdSaveT = setTimeout(() => save('td-signals.json', tdSignals.filter(s => !s.bt).slice(-300)), 500); }
function tdPayload() {
  const on = tdSignals.filter(s => BY[s.sym] && tdOnFor(BY[s.sym])), live = on.filter(s => !s.bt), bt = on.filter(s => s.bt);
  const cls = settings.tdCls || TD.TD_DEF.cls;
  return { on: settings.tdOn !== false, cls, cfg: TD.TD_DEF, tested: { n: 28, tp1: 78.6, pf: 1.7, days: 84, net: 4.7 },
    stats: { live: stats(live), bt: stats(bt) }, signals: on.slice().sort((x, y) => y.t - x.t).slice(0, 30),
    watch: Object.values(S).filter(st => cls.includes(st.a.cls) && st.tdw).map(st => ({ sym: st.a.sym, dp: st.a.dp, ...st.tdw, open: live.some(s => s.sym === st.a.sym && isOpen(s)), block: st.tdBlock && Date.now() - st.tdBlock.at < 30 * 60e3 ? st.tdBlock.why : null })) };
}

// ───────── OWNER: anonymous device registry + private owner notifications
// Devices report only: random device id, phone type, app type, alerts on/off, time zone, language. No names, numbers, IPs or locations are stored.
// The owner key is NOT in this code — only a salted scrypt fingerprint. The owner's private ntfy topic is derived from the key at login.
const OWNER_HASH = process.env.OWNER_KEY_HASH || '6fc3692bf439a60997fd8455f62a4f42f454b389d2d30488cf1f28e9c27e810f';   // scrypt (salted, slow) fingerprint — the key itself is never in the code
const crypto = require('crypto');
let devices = load('devices.json', {}), owner = load('owner.json', { endpoints: [], topic: null, notifyNew: true, notifyAlerts: true, events: [] });
let devSaveT = null; const saveDev = () => { clearTimeout(devSaveT); devSaveT = setTimeout(() => { save('devices.json', devices); save('owner.json', owner); }, 1500); };
const OWNER_SALT = 'sfx-owner-v26|gbfx', SCRYPT = { N: 1 << 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const okCache = new Map();   // remembers a key once verified so the 5-second refresh doesn't redo the slow check
const ownerOk = k => {
  if (typeof k !== 'string') return false; k = k.trim().toUpperCase(); if (k.length < 6 || k.length > 64) return false;
  if (okCache.has(k)) return okCache.get(k);
  const ok = crypto.timingSafeEqual(crypto.scryptSync(k, OWNER_SALT, 32, SCRYPT), Buffer.from(OWNER_HASH, 'hex'));
  if (ok) okCache.set(k, true); return ok;
};
let topicMemo = null; const ownerTopic = k => topicMemo || (topicMemo = 'sfxp-' + crypto.scryptSync('fxprime-owner-topic|' + k.trim().toUpperCase(), OWNER_SALT, 16, SCRYPT).toString('hex').slice(0, 22));
const tries = {};
const OSN = { android: 'Android', ios: 'iPhone', desktop: 'Computer', other: 'Device' }, KN = { apk: 'Android app (APK)', pwa: 'installed web app', browser: 'browser' };
function devLabel(d) { return `${OSN[d.os] || 'Device'} · ${KN[d.kind] || d.kind}`; }
const CT_OPT = { dataDir: DATA, say: (tag, text, sym, lvl) => say(tag, text, sym, lvl), priceOf: sym => priceOf(sym), usdPerPtLot, BY, markets: () => ON(),
  typicalStop: sym => { const xs = signals.filter(s => s.sym === sym && s.entry > 0 && (s.sl0 != null ? s.sl0 : s.sl) > 0).sort((x, y) => y.t - x.t).slice(0, 40).map(s => Math.abs(s.entry - (s.sl0 != null ? s.sl0 : s.sl))).filter(x => x > 0).sort((x, y) => x - y); if (xs.length >= 3) return xs[xs.length >> 1];
    const st = S[sym], h = st && st.h4 && st.h4.length > 20 ? st.h4.filter(b => b.t + 4 * 3600e3 <= Date.now()) : null; if (!h || h.length < 16) return xs.length ? xs[xs.length >> 1] : null;   // fallback: Prime stop = 2.5 × 4H ATR(14)
    let a = null; for (let i = 1; i < h.length; i++) { const tr = Math.max(h[i].h - h[i].l, Math.abs(h[i].h - h[i - 1].c), Math.abs(h[i].l - h[i - 1].c)); a = a == null ? tr : (a * 13 + tr) / 14; } return a > 0 ? 2.5 * a : null; },   // v1.4.6 lot preview: median Prime stop
  notifyOwner: (title, body) => Push.sendOwner({ title, body, tag: 'robot', p: 4 }, owner.endpoints, owner.topic).catch(() => {}) };
const CT = require('./lib/ctrader').create(CT_OPT);   // v1.2 cTrader auto-execution (owner switch, OFF by default)
// ───────── v1.5 MEMBERS (owner request Nov 10): access code per person, 1 code = 1 phone, ≈70% of the app locked until the owner unlocks it for that phone.
const MB = require('./lib/members').create({ dataDir: DATA });
const MCT = new Map();   // member id -> that member's own cTrader account (uses the owner's Open API app; the owner's account is never shared)
function memberCT(m, make) {
  let c = MCT.get(m.id); if (c || !make) return c || null;
  c = require('./lib/ctrader').create({ ...CT_OPT, say: () => {}, file: 'ctrader-' + m.id + '.json', member: true, sharedCreds: () => CT._st().creds,
    notifyOwner: (title, body) => Push.sendOwner({ title, body, tag: 'robot', p: 4 }, m.endpoints || [], null).catch(() => {}) });
  MCT.set(m.id, c); return c;
}
for (const m of MB.all()) { try { if (fs.existsSync(path.join(DATA, 'ctrader-' + m.id + '.json'))) memberCT(m, true); } catch {} }
const memberLive = m => !!m && !m.off && !MB.expired(m) && !!m.did;
function membersOnSignal(s, a) { for (const [id, c] of MCT) { const m = MB.all().find(x => x.id === id); if (memberLive(m) && MB.has(m, 'ctrader')) c.onSignal(s, a).then(() => MB.setCt(m, c.brief())).catch(() => {}); } }
function membersOnClosed(s) { for (const c of MCT.values()) c.onSignalClosed(s).catch(() => {}); }
const originOf = req => process.env.PUBLIC_URL || (/^(localhost|127\.)/.test(String(req.headers.host || '')) ? 'http://' : 'https://') + (req.headers['x-forwarded-host'] || req.headers.host || 'sentinel-fx-prime.onrender.com');
function ownerEvent(ev) { owner.events.unshift({ at: Date.now(), ...ev }); owner.events.length = Math.min(owner.events.length, 60); }
function deviceHello(b) {
  const id = String(b.did || '').replace(/[^a-z0-9-]/gi, '').slice(0, 40); if (id.length < 8) return null;
  const now = Date.now(), cf = Math.min(now, +b.first || now), os = ['android', 'ios', 'desktop'].includes(b.os) ? b.os : 'other', kind = ['apk', 'pwa', 'browser'].includes(b.kind) ? b.kind : 'browser';
  let d = devices[id], isNew = false, alertsOn = false;
  if (!d) {
    if (Object.keys(devices).length >= 5000) { const old = Object.entries(devices).sort((x, y) => x[1].last - y[1].last)[0]; if (old) delete devices[old[0]]; }
    d = devices[id] = { id, first: cf, last: now, os, kind, alerts: !!b.alerts, tz: String(b.tz || '').slice(0, 40), lang: String(b.lang || '').slice(0, 12), visits: 0, owner: false };
    isNew = now - cf < 15 * 60e3 && !b.owner;          // really new (first seen on the phone in the last 15 min) — not just re-reporting after a server update
  } else { alertsOn = !d.alerts && !!b.alerts && !d.owner; Object.assign(d, { os, kind, alerts: !!b.alerts, tz: String(b.tz || d.tz).slice(0, 40), lang: String(b.lang || d.lang).slice(0, 12), first: Math.min(d.first, cf) }); }
  d.last = now; d.visits++; d.ver = String(b.ver || '').slice(0, 10); if (b.owner) d.owner = true;
  if (isNew) { ownerEvent({ type: 'new', id, label: devLabel(d), tz: d.tz }); if (owner.notifyNew) Push.sendOwner({ title: `👑 New device connected · ${OSN[d.os]}`, body: `${devLabel(d)}${d.tz ? ' · ' + d.tz : ''}${d.alerts ? ' · alerts ON' : ''} · ${Object.values(devices).filter(x => !x.owner).length} devices total`, tag: 'iphone' }, owner.endpoints, owner.topic).catch(() => {}); }
  if (alertsOn) { ownerEvent({ type: 'alerts', id, label: devLabel(d), tz: d.tz }); if (owner.notifyAlerts) Push.sendOwner({ title: `🔔 A device turned on alerts`, body: `${devLabel(d)}${d.tz ? ' · ' + d.tz : ''}`, tag: 'bell', p: 3 }, owner.endpoints, owner.topic).catch(() => {}); }
  saveDev();
  return d;
}
function ownerPayload() {
  const now = Date.now(), list = Object.values(devices).filter(d => !d.owner).sort((x, y) => y.last - x.last), day = new Date(); day.setHours(0, 0, 0, 0);
  const cnt = f => list.filter(f).length;
  return { now, started: STARTED, notifyNew: owner.notifyNew, notifyAlerts: owner.notifyAlerts, topic: owner.topic, phones: owner.endpoints.length, pushOk: Push.count(),
    totals: { all: list.length, online: cnt(d => now - d.last < 5 * 60e3), today: cnt(d => d.last >= +day), newToday: cnt(d => d.first >= +day), alerts: cnt(d => d.alerts),
      apk: cnt(d => d.kind === 'apk'), android: cnt(d => d.os === 'android' && d.kind !== 'apk'), ios: cnt(d => d.os === 'ios'), desktop: cnt(d => d.os === 'desktop') },
    events: owner.events.slice(0, 30), devices: list.slice(0, 300) };
}

function replayOandaMetalRecords(a, P) {
  if (a.src !== 'oanda' || !['XAUUSD', 'XAGUSD'].includes(a.sym) || !P.m5.length) return;
  const oldest = P.m5[0].t, replayable = new Set(['OPEN', 'TP1', 'TP2', 'TP1 WIN', 'TP2 WIN', 'TP3 WIN', 'TP1 · BE', 'TP1 · rest SL', 'TP1 · SESSION EXIT', 'TP2 · BE', 'STOPPED', 'BREAK-EVEN', 'REVERSAL EXIT', 'EXPIRED', 'WEEKEND CLOSE']);
  let count = 0;
  for (const s of [...signals, ...revSignals]) {
    if (s.bt || s.sym !== a.sym || s.status === 'CLOSED' || s.tpFeed === 'oanda' || !replayable.has(s.status) || !s.barT || s.barT < oldest) continue;
    s.tpHit = [false, false, false]; s.tpAfter = [false, false, false]; s.be = false; s.status = 'OPEN'; s.closed = 0; s.exitPx = null; s.exitWhy = ''; s.pts = 0; s.pnl = 0; s.lastStep = 0; s.tpFeed = 'oanda';
    for (let j = 0; j < P.m5.length; j++) if (P.m5[j].t > (s.lastStep || s.barT)) { E.step(s, P, j); s.lastStep = P.m5[j].t; }
    count++;
  }
  if (count) { saveSignals(); saveRev(); say('SYS', `${a.sym}: rechecked ${count} prior tracker record(s) on OANDA candles; original OKX signal levels retained`, a.sym, 'ok'); }
}

// ── v1.2 ACCURATE TRACKER (owner Nov 10: "I need everything to be accurate"). A target or stop counts ONLY when the price the
// trade really closes at reaches it: a SELL closes on the ASK, a BUY closes on the BID (spread included). Judged on the
// market's OWN OANDA candles (never the synthetic EURUSD×USDJPY-style crosses) and on COMPLETED 5m bars only.
// Signal levels and signal rules are unchanged — this only decides TP / SL / exit honestly.
const TRK = 'ba1';
function sideP(st, P, d) {
  const ba = st.ba, src = ba && (d === 1 ? ba.bid : ba.ask); if (!src || !src.length || !P || !P.m5 || !P.m5.length) return null;
  const key = P.m5.length + ':' + P.m5[0].t + ':' + P.m5[P.m5.length - 1].t + ':' + src.length + ':' + src[src.length - 1].t;
  st._side = st._side || {}; const c = st._side[d]; if (c && c.key === key) return c.P;
  const map = new Map(src.map(b => [b.t, b])), lastT = src[src.length - 1].t;
  const m5 = P.m5.map(b => (b.t > lastT ? null : map.get(b.t) || null));
  const p = Object.assign(Object.create(P), { m5, base: P, lastT, side: d === 1 ? 'BID' : 'ASK' });
  st._side[d] = { key, P: p }; return p;
}
function trackSide(s, sp) {
  for (let j = 0; j < sp.m5.length; j++) {
    const b = sp.m5[j]; if (!b) { if (sp.base.m5[j].t > sp.lastT) break; continue; }   // no real bar for that time → nothing to judge
    if (b.t > (s.lastStep || s.barT)) { E.step(s, sp, j); s.lastStep = b.t; }
  }
}
// Re-check every live record once on BID/ASK (fixes records judged earlier on OANDA mid / synthetic cross candles).
function reverifyBA(st, P) {
  const a = st.a; if (a.src !== 'oanda' || !st.ba) return;
  const first = Math.max(st.ba.ask[0].t, st.ba.bid[0].t); let changed = 0;
  for (const s of signals) {
    if (s.bt || s.sym !== a.sym || s.trk === TRK || s.trk === 'old') continue;
    if (!s.barT || s.barT < first) { s.trk = 'old'; continue; }   // older than the loadable bid/ask history: left as recorded
    const sp = sideP(st, P, s.d); if (!sp) return;
    const was = s.status, wasClosed = s.closed, before = [s.status, s.tpHit.join(), s.exitPx, s.closed].join('|');
    Object.assign(s, { tpHit: [false, false, false], tpAfter: [false, false, false], be: false, status: 'OPEN', closed: 0, exitPx: null, exitWhy: '', pts: 0, pnl: 0, lastStep: 0, sl: s.sl0 != null ? s.sl0 : s.sl });
    delete s.tpT;
    trackSide(s, sp); s.trk = TRK; s.tpFeed = 'oanda';
    if ([s.status, s.tpHit.join(), s.exitPx, s.closed].join('|') !== before) {
      changed++; s.corrected = { at: Date.now(), was, wasClosed: wasClosed || 0, side: sp.side };
      say('SYS', `${a.sym} ${s.side} @ ${s.entry.toFixed(a.dp)} re-checked on real OANDA ${sp.side} prices: ${was} → ${s.status}`, a.sym, 'warn');
    }
  }
  if (changed) saveSignals();
}

function analyse(st, closedScan) {
  const a = st.a; if (!st.m5 || !st.h1) return;
  let syn = null; try { syn = synthCross(st); } catch { syn = null; } st.syn = syn;
  const P = E.prepare(a, withLive(syn ? { a, m5: syn.m5 } : st), syn ? syn.h1 : st.h1, syn ? syn.h4 : st.h4, settings);
  if (P.m5.length < 80) return;
  st.P = P; st.tdC = null;
  if (a.src === 'oanda' && !st.oandaReplayDone) { replayOandaMetalRecords(a, P); st.oandaReplayDone = true; }
  try { reverifyBA(st, P); } catch (e) { console.error('reverifyBA', a.sym, e.message); }
  const trackerP = a.src === 'oanda' ? P : a.tpSrc === 'oanda' ? (st.tpP && Date.now() - (st.tpAt || 0) < 15 * 60e3 ? st.tpP : null) : P;
  const feedTick = F.live[a.sym];
  st.shadow = ShadowAgents.assess(P, { live: F.isLive(a), feedAt: feedTick && F.isLive(a) ? feedTick.at : null, delayMin: a.delay || 0, source: a.src, synthetic: !!syn,
    spreadRate: E.SPREAD[a.cls] || 0.0003, hwTp: settings.hwTp || 0.2, hwCostTp: settings.hwCostTp || 0.25 });
  const isCross = a.cls === 'forex' && !a.sym.includes('USD') && settings.synthX !== false;
  if (!st.btDone && (syn || !isCross || (st.btWait = (st.btWait || 0) + 1) > 4)) { st.btDone = true; const n = historyTest(st, P); if (n) say('SYS', `${a.sym}: history test seeded ${n} BT signal(s)`, a.sym); }
  if (false && !st.revBt) { st.revBt = true; try { revHistory(st, P); } catch (e) { console.error('revHistory', a.sym, e.message); } }
  // step open live trades on every newly closed bar
  for (const s of signals) {
    if (s.bt || s.sym !== a.sym || !isOpen(s)) continue;
    if (a.src === 'oanda' && s.trk !== TRK) continue;   // v1.2: OANDA markets are judged on BID/ASK only — never on mid prices
    const sp = a.src === 'oanda' ? sideP(st, P, s.d) : null;
    const stepP = sp || (a.src === 'oanda' ? null : s.tpFeed === 'oanda' ? (a.tpSrc === 'oanda' ? trackerP : null) : P);
    if (!stepP) continue; // Never silently use OKX for an OANDA-configured tracker.
    const before = s.status, hits = s.tpHit.join();
    if (sp) trackSide(s, sp); else for (let j = 0; j < stepP.m5.length; j++) if (stepP.m5[j].t > (s.lastStep || s.barT)) { E.step(s, stepP, j); s.lastStep = stepP.m5[j].t; }
    if (s.tpHit.join() !== hits) {
      const k = s.tpHit.lastIndexOf(true), tpMode = s.tpMode || settings.exitMode || 'ladder', feedRaw = s.tpFeed || a.src;
      const basis = tpMode === 'gb' ? 'completed 5m close' : a.src === 'oanda' ? `completed 5m ${s.d === 1 ? 'BID' : 'ASK'} bar reached it` : '5m candle high/low touch';
      const feed = feedRaw === 'oanda' ? 'OANDA' : feedRaw === 'okx' ? 'OKX' : feedRaw === 'deriv' ? 'Deriv' : feedRaw === 'yahoo' ? 'Yahoo' : 'signal';
      if (s.traded && isOpen(s) && (settings.alertGrades || []).includes(s.grade)) Push.sendAll({ id: s.id + '-tp' + (k + 1), sym: a.sym, dir: s.side, tp: true, k: k + 1, tpMode, feed: feedRaw || null, px: +s.tps[k].toFixed(a.dp), tp2: +s.tps[1].toFixed(a.dp), sl: +(s.sl0 || s.sl).toFixed(a.dp) }).catch(() => {});
      say('A2', `${a.sym} ${s.side} TP${k + 1} target registered (${basis} on ${feed} tracker feed; signal setup from ${s.feed || a.src}; broker orders untouched)${k === 0 && s.be ? ' — modeled stop moved to break-even' : ''}`, a.sym, 'ok');
    }
    if (s.status !== before && !isOpen(s)) {
      say('A2', `${a.sym} ${s.side} tracker ${s.status} @ ${s.exitPx.toFixed(a.dp)} — ${s.exitWhy} · ${s.pts > 0 ? '+' : ''}${s.pts} ${a.unit}; no broker order was placed or closed`, a.sym, s.pts >= 0 ? 'ok' : 'warn');
      CT.onSignalClosed(s); membersOnClosed(s);
      if (s.traded) Push.sendAll({ id: s.id + '-x', sym: a.sym, dir: s.side, exit: true, feed: s.tpFeed || a.src, status: s.status, pts: s.pts, px: s.exitPx, why: s.exitWhy }).catch(() => {});
      saveSignals();
    }
  }
  // new signal on the latest closed bar (live markets only)
  const j = P.m5.length - 1, barT = P.m5[j].t;
  // judge each newly closed 5m bar once; delayed feeds (futures ~10–15 min) get their delay added to the freshness window
  if (closedScan && barT > st.lastEval && F.isLive(a) && Date.now() - (barT + F.TF.m5) < (6 + (a.delay || 0) + 2) * 60e3) {
    st.lastEval = barT; st.evAt = Date.now(); evals++;
    // PRIME: TREND family first (HTF + SMC + session + 15m FVG/iFVG), else REVERSION family on cross pairs (1H stretch ≥ 3 ATR)
    let r = FR.fvgRoute(P, j, { news }, alcHist(st));
    if (!r) { const lastRev = Math.max(0, ...signals.filter(x => !x.bt && x.sym === a.sym && x.fam === 'REVERSION').map(x => x.t)); try { r = PR.reversionRoute(P, j, { news }, alcHist(st), lastRev); } catch (e) { r = null; } }
    if (r) {
      const ctx = ctxFor(st, P, false); ctx.todayCount = todayCount(a.sym, r.t, false, false); ctx.openAll = signals.filter(x => !x.bt && isOpen(x)).length;
      const today = dayKey(r.t), closedToday = signals.filter(x => !x.bt && !isAlc(x) && !isOpen(x) && x.closed && dayKey(x.closed) === today);
      ctx.lossesToday = closedToday.filter(x => x.sym === a.sym && x.pts < 0).length;
      { const mine = signals.filter(x => !x.bt && !isAlc(x) && x.sym === a.sym); Object.assign(ctx, { lastClosed: Math.max(0, ...mine.filter(s => !isOpen(s)).map(s => s.closed || 0)), lastDir: (mine.filter(s => !isOpen(s)).sort((x, y) => (x.closed || 0) - (y.closed || 0)).pop() || {}).d }); }
      ctx.dayPnl = closedToday.filter(x => x.traded).reduce((t, x) => t + x.pnl, 0);
      const why = FR.fvgGate(P, r, ctx);
      const alc = null && alchemistFor(st, r.d, r.entry, r.sl, r.tps && r.tps[0], r.t);
      // Agent 8 · Alchemist: advisory (shadow) by default; vetoes only when the owner switches alchemistLive on
      if (settings.alchemistLive === true && alc && !alc.wait && alc.score < (settings.alchemistMin || 3)) why.push(`Alchemist ${alc.score}/4 (needs ${settings.alchemistMin || 3}): ${alc.why.slice(0, 2).join('; ')}`);
      if (why.length) { st.lastBlock = { at: Date.now(), route: r.route, d: r.d, q: r.q, grade: r.grade, why: why.slice(0, 3).map(w => String(w).slice(0, 160)) }; say('A2', `${a.sym} ${r.d === 1 ? 'BUY' : 'SELL'} ${r.route} (Q${r.q}) blocked: ${why.join(' · ')}`, a.sym, 'warn'); }
      else {
        const s = E.makeSignal(P, r, ctx); s.n = signals.filter(x => !x.bt).length + 1; if (a.delay) s.delay = a.delay; if (r.tsH) s.tsH = r.tsH; if (r.prime) s.prime = r.prime; if (r.pq) s.pq = r.pq;
        try { s.td = TD.badge(tdCtx(st), s.t, s.d); } catch {}
        s.shadow = st.shadow;   // shadow-only agent snapshot at entry; never changes the signal gate
        s.alchemist = slimAlc(alc);   // Agent 8 verdict at entry
        signals.push(s); saveSignals();
        CT.onSignal(s, a); membersOnSignal(s, a);   // v1.2 owner · v1.5 members with the cTrader section unlocked: copy the published signal to cTrader (only when the owner switched auto-trade ON)
        say('SIG', `${s.grade === 'A+' ? '🔒' : s.grade === 'B+' ? '⭐' : '👁'} ${s.grade} ${s.route} ${s.side} ${a.sym} @ ${s.entry.toFixed(a.dp)} · SL ${s.sl.toFixed(a.dp)} · Q${s.q}${s.traded ? ' · traded' : ' · watch only'}`, a.sym, 'ok');
        if ((settings.alertGrades || []).includes(s.grade)) Push.sendAll({ id: s.id, sym: a.sym, dir: s.side, grade: s.grade, route: s.route, q: s.q, pq: s.pq ? s.pq.q : null, entry: +s.entry.toFixed(a.dp), sl: +s.sl.toFixed(a.dp), slRisk: slRisk(a, s.entry, s.sl), fam: s.fam || null, tp1: +s.tps[0].toFixed(a.dp), tp2: +s.tps[1].toFixed(a.dp), tp3: s.hw ? null : +s.tps[2].toFixed(a.dp) }).catch(() => {});
      }
    }
  }
  if (st.alcEval !== barT && closedScan && alcOn() && F.isLive(a) && Date.now() - (barT + F.TF.m5) < (6 + (a.delay || 0) + 2) * 60e3) {
    st.alcEval = barT;
    try { alchemistScan(st, P, a, j); } catch (e) { console.error('alchemist', a.sym, e.message); }
  }
  // Sentinel FX Prime: Reversal and Top-Down lanes are out (FVG / iFVG only)
  st.snap = E.snapshot(P, { news }); if (st.snap) st.snap.shadow = st.shadow || null;
  try {
    try { st.rw = E.revWatch(P); st.rvp = E.revPlan(P, st.rw); } catch { st.rvp = null; }   // provisional reversal (display only; reversal signals stay off)
    const nextForm = FR.fvgForming(P, alcHist(st), { news }), nextPlan = nextForm && nextForm.plan, previousPlan = st.form && st.form.plan;
    if (nextPlan) {
      const sameSetup = previousPlan && previousPlan.fam === nextPlan.fam && previousPlan.d === nextPlan.d;
      nextPlan.formedAt = sameSetup && Number.isFinite(previousPlan.formedAt)
        ? previousPlan.formedAt : (Number.isFinite(nextPlan.barT) ? nextPlan.barT + F.TF.m5 : Date.now());
    }
    if (false && nextForm && nextForm.d) {
      const pl = nextForm.plan, a1 = P.p1.atr[P.map1[P.m5.length - 1]] || 0, px = P.m5[P.m5.length - 1].c;
      nextForm.alc = slimAlc(alchemistFor(st, nextForm.d, pl ? pl.entry : px, pl ? pl.sl : px - nextForm.d * 1.5 * a1, pl && pl.tps ? pl.tps[0] : null));
    }
    st.form = nextForm; st.formAt = Date.now();
  } catch (e) { st.form = null; }
  try {        // Alchemist provisional — once per new closed 5m bar
    const jb = P.m5.length - 1, bt = P.m5[jb].t;
    if (!alcOn()) st.alcForm = null;
    else if (st.alcFormBar !== bt) {
      st.alcFormBar = bt; const hist = alcHist(st);
      const pv = hist ? AlcRoute.alcProvisional(P, jb, hist, { ...alcOpt(), news, now: Date.now() }) : null;
      const px = F.live[a.sym] && Number.isFinite(F.live[a.sym].price) ? F.live[a.sym].price : P.m5[jb].c;
      st.alcForm = alcProvLock(st, pv, Math.min(bt + F.TF.m5, Date.now()), px);
    }
  } catch (e) { st.alcForm = null; console.error('alchemist provisional', a.sym, e.message); }
  st.ov = E.overlays(P);
  if (false && st.snap && !st.revWarn && st.snap.a4.radar >= 50 && F.isLive(a)) { st.revWarn = true; say('A2', `reversal watch: ${a.sym} radar ${st.snap.a4.radar}/100 ${st.snap.a4.radarDir === 1 ? '▲' : '▼'}`, a.sym, 'warn'); }
  if (st.snap && st.snap.a4.radar < 40) st.revWarn = false;
}
let saveT = null, evals = 0;
let revSaveT = null; function saveRev() { clearTimeout(revSaveT); revSaveT = setTimeout(() => save('rev-signals.json', revSignals.filter(s => !s.bt).slice(-300)), 500); }
function saveSignals() { clearTimeout(saveT); saveT = setTimeout(() => save('signals.json', signals.filter(s => !s.bt).slice(-500)), 500); }

// ── scheduler
let batch = 0, cursor = null, lastBoundary = 0, scanning = false, scanAll = true, closedScans = 0;
const BATCHES = 12;
async function boot() {
  F.startLive();
  say('SYS', 'STANDALONE mode: connecting straight to the exchanges (OKX · Yahoo' + (F.deriv.enabled() ? ' · Deriv' : '') + (MARKETS.some(a => a.src === 'oanda') ? (F.liveStatus.oanda.configured ? ' · OANDA metals price feed' : ' · OANDA metals feed paused; token required, no OKX fallback') : '') + ')…');
  refreshNews();
  const order = ON().sort((x, y) => ({ oanda: 0, okx: 1, deriv: 2, yahoo: 3 })[x.src] - ({ oanda: 0, okx: 1, deriv: 2, yahoo: 3 })[y.src]);
  let joined = [];
  const flush = () => { if (joined.length) { say('SYS', `⚡ ${joined.length} more market(s) joined: ${joined.join(', ')}`, null, 'ok'); joined = []; } };
  const fl = setInterval(flush, 4000);
  await new Promise(r => setTimeout(r, 2500));         // let Deriv connect
  await pool(order, 6, async a => { const st = S[a.sym]; await refresh(st, { m5: true, htf: true }); if (st.m5) { analyse(st, false); st.joined = true; joined.push(a.sym); } });
  clearInterval(fl); flush();
  const n = ON().filter(a => S[a.sym].snap).length;
  say('SYS', `STANDALONE LIVE: ${n}/${ON().length} markets streaming (OANDA ${MARKETS.filter(a => a.src === 'oanda' && S[a.sym].snap).length} · OKX ${ON().filter(a => a.src === 'okx' && S[a.sym].snap).length} · Yahoo ${MARKETS.filter(a => a.src === 'yahoo' && S[a.sym].snap).length} · Deriv ${MARKETS.filter(a => a.src === 'deriv' && S[a.sym].snap).length}) — agents running on live candles`, null, 'ok');
  setInterval(tick, 5000);
}
async function tick() {
  // 5-minute close: refresh every market's 5m candles, then run the signal routes on the closed bar
  const boundary = Math.floor((Date.now() - 4000) / F.TF.m5) * F.TF.m5;
  if (boundary > lastBoundary && !scanning) {
    lastBoundary = boundary; scanning = true;
    try {
      const list = ON().filter(a => scanAll || starred.has(a.sym));
      await pool(list, 8, async a => { const st = S[a.sym]; if (F.isLive(a) || !st.m5 || Date.now() - st.m5At > 30 * 60e3) await refresh(st, { m5: true, htf: Date.now() - st.htfAt > 10 * 60e3 }); analyse(st, true); if (!st.joined && st.snap) { st.joined = true; say('SYS', `⚡ ${a.sym} joined`, a.sym, 'ok'); } });
      closedScans++;
    } finally { scanning = false; }
    return;
  }
  // rotating cursor: one batch every 5 s keeps every market's live view fresh
  batch = (batch + 1) % BATCHES;
  const list = MARKETS.filter((a, i) => i % BATCHES === batch && F.on(a));
  for (const a of list) {
    const st = S[a.sym]; cursor = a.sym;
    if (!st.m5 || st.err) { if (Date.now() - (st.retryAt || 0) > 30e3) { st.retryAt = Date.now(); await refresh(st, { m5: true, htf: !st.h1 }); } }
    else if (Date.now() - st.htfAt > 10 * 60e3) await refresh(st, { m5: false, htf: true });
    analyse(st, false);
  }
}
async function checkNewsPrealerts() {
  if (newsPrealertBusy) return;
  newsPrealertBusy = true;
  try {
    const now = Date.now(), lagos = t => new Date(+t).toLocaleTimeString('en-NG', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit' });
    // Record a native-Android-only voice event at 45m; do not send an extra web/ntfy push.
    // The Android foreground service polls /api/alerts and speaks this once. Browser speech is foreground-only.
    for (const due of NewsPre.due(news.calendar, now, newsVoicePrealerted, NEWS_VOICE_PREALERT_MIN)) {
      const e = due.event, mins = due.minutes, id = newsVoiceId('pre', e.country, e.t), end = +e.t + NEWS_ACTIVE_WINDOW_MIN * 60e3;
      newsVoicePrealerted.add(due.key);
      while (newsVoicePrealerted.size > 500) newsVoicePrealerted.delete(newsVoicePrealerted.values().next().value);
      save('news-voice-prealerts.json', [...newsVoicePrealerted]);
      Push.record({ id, eventId: id, voiceId: id, phase: 'pre', newsAlert: true, voiceOnly: true, impact: 'High', country: e.country || 'Calendar', event: e.title || 'High-impact economic release', minutes: mins, timeLagos: lagos(e.t), eventTime: +e.t, blackoutUntil: end, blackoutUntilLagos: lagos(end), durationMin: NEWS_ACTIVE_WINDOW_MIN });
      say('A3', `🔊 RED-FOLDER spoken warning · ${e.country || 'Calendar'} ${e.title || 'High-impact economic release'} in about ${mins} min (${NEWS_VOICE_PREALERT_MIN}-min target)`, null, 'warn');
    }
    for (const due of NewsPre.due(news.calendar, now, newsPrealerted, NEWS_PREALERT_MIN)) {
      const e = due.event, mins = due.minutes;
      // Mark before sending so a slow push / overlapping timer cannot produce duplicates.
      newsPrealerted.add(due.key);
      while (newsPrealerted.size > 500) newsPrealerted.delete(newsPrealerted.values().next().value);
      save('news-prealerts.json', [...newsPrealerted]);
      const id = newsVoiceId('pre', e.country, e.t), end = +e.t + NEWS_ACTIVE_WINDOW_MIN * 60e3;
      const alert = { id, eventId: id, voiceId: id, phase: 'pre', newsAlert: true, pushOnly: true, impact: 'High', country: e.country || 'Calendar', event: e.title || 'High-impact economic release', minutes: mins, timeLagos: lagos(e.t), eventTime: +e.t, blackoutUntil: end, blackoutUntilLagos: lagos(end), durationMin: NEWS_ACTIVE_WINDOW_MIN };
      say('A3', `🔴 RED-FOLDER pre-alert · ${alert.country} ${alert.event} in ${mins} min (${NEWS_PREALERT_MIN}-min notice)`, null, 'warn');
      Push.sendAll(alert).catch(err => console.error('[news pre-alert]', err.message));
    }

    // One spoken/push reminder when the release becomes due; lasts through the existing +30m blackout window.
    // The signal blackout itself remains unchanged at -15m/+30m in Agent 3.
    const active = new Map();
    for (const e of news.calendar || []) {
      const t = +e.t; if (String(e.impact || '').toLowerCase() !== 'high' || !Number.isFinite(t) || now < t || now >= t + NEWS_ACTIVE_WINDOW_MIN * 60e3) continue;
      const key = NewsPre.keyOf(e);
      if (!active.has(key)) active.set(key, { key, t, country: e.country || 'Calendar', titles: [] });
      const g = active.get(key), title = String(e.title || 'High-impact economic release').trim(); if (!g.titles.includes(title)) g.titles.push(title);
    }
    for (const g of active.values()) {
      if (newsActiveAlerted.has(g.key)) continue;
      newsActiveAlerted.add(g.key);
      while (newsActiveAlerted.size > 500) newsActiveAlerted.delete(newsActiveAlerted.values().next().value);
      save('news-active-alerts.json', [...newsActiveAlerted]);
      const event = g.titles.length > 1 ? `${g.titles[0]} +${g.titles.length - 1} related release${g.titles.length === 2 ? '' : 's'}` : (g.titles[0] || 'High-impact economic release');
      const end = g.t + NEWS_ACTIVE_WINDOW_MIN * 60e3, id = newsVoiceId('start', g.country, g.t);
      const alert = { id, eventId: id, voiceId: id, phase: 'start', newsAlert: true, impact: 'High', country: g.country, event, minutes: 0, timeLagos: lagos(g.t), eventTime: g.t, blackoutUntil: end, blackoutUntilLagos: lagos(end), durationMin: NEWS_ACTIVE_WINDOW_MIN };
      say('A3', `🔴 RED-FOLDER event live · ${g.country} ${event} · blackout through ${alert.blackoutUntilLagos} WAT`, null, 'warn');
      Push.sendAll(alert).catch(err => console.error('[news active alert]', err.message));
    }
  } finally { newsPrealertBusy = false; }
}
async function refreshNews() {
  const [h, c] = await Promise.allSettled([News.getHeadlines(), News.getCalendar()]);
  if (h.status === 'fulfilled') { const prevN = news.items.length; news.items = h.value.items; news.entities = News.entityScores(h.value.items); news.sources = h.value.sources; news.total = h.value.total; news.status = h.value.status; if (!prevN) say('A3', `World News Desk live: ${news.sources}/${news.total} sources · ${news.items.length} headlines`, null, 'ok'); }
  if (c.status === 'fulfilled') news.calendar = c.value;
  news.at = Date.now();
  checkNewsPrealerts().catch(e => console.error('[news pre-alert]', e.message));
}
setInterval(refreshNews, 6 * 60e3);
setInterval(() => checkNewsPrealerts().catch(e => console.error('[news pre-alert]', e.message)), 30e3);
const starred = new Set(load('starred.json', []));

// Agent 8: CRT-only historical test on three spot FX pairs (~1 month of 5m bars)
let crtTest = null;
async function runCrtTest() {
  const syms = ['AUDUSD', 'USDCAD', 'USDCHF'];
  const out = { syms, bars: 0, scans: 0, best: 0, setups: 0, passed: 0, entries: 0, closed: 0, wins: 0, tp1: 0, from: null, to: null, at: Date.now() };
  for (const sym of syms) {
    try {
      const a = BY[sym];
      const m5 = await F.yahoo(a.id, '5m', '1mo'), h1 = await F.yahoo(a.id, '60m', '3mo');
      const P = E.prepare(a, m5, h1, F.aggregate(h1, F.TF.h4), settings);
      out.bars += P.m5.length;
      out.from = Math.min(out.from || Infinity, P.m5[100].t); out.to = Math.max(out.to || 0, P.m5[P.m5.length - 1].t);
      const mine = [];
      for (let j = 100; j < P.m5.length; j++) {
        for (const s of mine) if (isOpen(s)) E.step(s, P, j);
        for (const d of [1, -1]) { out.scans++; const c = E.crtChecks(P, j, d); out.best = Math.max(out.best, c.count); if (c.count === 9) out.setups++; }
        const r = E.routes(P, j, { only: 'CRT' }); if (!r) continue;
        const ctx = { equity: settings.account, usdPerPtLot: usdPerPtLot(a, P.m5[j].c, priceOf), openOnSym: mine.some(isOpen), openCount: 0, todayCount: mine.filter(s => dayKey(s.t) === dayKey(r.t)).length };
        const why = E.gate(P, r, ctx).filter(w => !w.startsWith('quality'));
        if (why.length) continue;
        out.passed++; mine.push(E.makeSignal(P, r, ctx)); out.entries++;
      }
      for (const s of mine) { if (s.tpHit[0]) out.tp1++; if (!isOpen(s)) { out.closed++; if (s.pts > 0) out.wins++; } }
    } catch (e) { out.err = e.message; }
  }
  crtTest = out;
  say('A4', `CRT-only historical test: ${out.bars.toLocaleString()} bars · ${out.setups} 9/9 setups · ${out.entries} entries · ${out.closed} closed`, null, 'info');
}
setTimeout(() => runCrtTest().catch(() => {}), 60e3); setInterval(() => runCrtTest().catch(() => {}), 6 * 3600e3);

// ── API payloads
const r = (v, dp) => (v == null || !isFinite(v) ? null : +(+v).toFixed(dp));
function marketRow(a) {
  const st = S[a.sym], p = F.live[a.sym], sn = st.snap, last = st.m5 && st.m5.length ? st.m5[st.m5.length - 1].c : null;
  const price = p ? p.price : last, ref = p && p.ref ? p.ref : null;
  return { sym: a.sym, name: a.name, cls: a.cls, src: a.src, dp: a.dp, price: r(price, a.dp), chg: ref ? r((price / ref - 1) * 100, 2) : null, live: F.isLive(a), ready: !!sn, ev: st.lastEval || 0, evAt: st.evAt || 0, err: st.err ? String(st.err).slice(0, 80) : null,
    h4: sn ? sn.a3.tiles.h4 : 0, st: sn ? sn.a2.dir : 0, atr: sn ? r(sn.a1.atr / (a.cls === 'forex' ? a.pt : a.pt), 1) : null, unit: a.unit, syn: !!st.syn, today: todayCount(a.sym, Date.now(), false),
    rev: sn && sn.a4.radar >= 50 ? { s: sn.a4.radar, d: sn.a4.radarDir } : null, q: sn ? sn.quality : null, star: starred.has(a.sym) };
}
// Phone backup of the live record (Render's free disk is wiped on every redeploy/restart).
// Each live signal carries a signature; phones keep a copy and send it back after a restart.
const BK_KEY = 'sentinel-fxprime-backup-gbfx-2026-p1';
const bkSig = s => require('crypto').createHmac('sha256', BK_KEY).update(JSON.stringify([s.id, s.sym, s.side, s.t, s.entry, s.sl, s.sl0, s.tps, s.status, s.tpHit, s.closed, s.exitPx, s.pts, s.pnl, s.lastStep, s.traded, s.grade, s.q])).digest('hex').slice(0, 32);
function slimSig(s) { const { strong, smc, ...rest } = s; const o = { ...rest, strong, smc }; if (!s.bt) o.bk = bkSig(s); return o; }
const isStop = s => s.status === 'STOPPED' || /rest SL/.test(s.status || '');
function extra(list) {    // win-rate performance: last 7 days, stop-losses this week per instrument, average win / loss
  const now = Date.now(), d0 = new Date(now); d0.setUTCHours(0, 0, 0, 0);
  const wkStart = d0.getTime() - ((d0.getUTCDay() + 6) % 7) * 864e5;
  const days = Array.from({ length: 7 }, (_, i) => { const a = d0.getTime() - (6 - i) * 864e5, b = a + 864e5, c = list.filter(s => !isOpen(s) && s.closed >= a && s.closed < b); return { t: a, closed: c.length, wins: c.filter(s => s.pts > 0).length }; });
  const stopsWk = {}; list.filter(s => isStop(s) && s.closed >= wkStart).forEach(s => (stopsWk[s.sym] = (stopsWk[s.sym] || 0) + 1));
  const cl = list.filter(s => !isOpen(s)), w = cl.filter(s => s.pts > 0 && s.traded), l = cl.filter(s => s.pts < 0 && s.traded);
  return { days, stopsWk, stops: cl.filter(isStop).length, avgWin: w.length ? Math.round(w.reduce((x, s) => x + s.pnl, 0) / w.length * 100) / 100 : null, avgLoss: l.length ? Math.round(l.reduce((x, s) => x + s.pnl, 0) / l.length * 100) / 100 : null };
}
function stats(list) {
  const closed = list.filter(s => !isOpen(s)), wins = closed.filter(s => s.pts > 0), tp1 = list.filter(s => s.tpHit[0]);
  const by = k => { const o = {}; for (const s of list) { const key = typeof k === 'function' ? k(s) : s[k]; const g = o[key] = o[key] || { n: 0, closed: 0, wins: 0, pts: 0, pnl: 0 }; g.n++; if (!isOpen(s)) { g.closed++; if (s.pts > 0) g.wins++; } g.pts += s.pts || 0; g.pnl += s.traded ? s.pnl || 0 : 0; } return o; };
  return { n: list.length, open: list.filter(isOpen).length, closed: closed.length, wins: wins.length, winRate: closed.length ? Math.round(wins.length / closed.length * 100) : null, tp1Rate: list.length ? Math.round(tp1.length / list.length * 100) : null,
    pnl: Math.round(list.filter(s => s.traded).reduce((x, s) => x + (s.pnl || 0), 0) * 100) / 100, byGrade: by('grade'), byRoute: by('route'), byCls: by('cls'),
    byFam: by(s => (s.fam || (['PRIME', 'SNIPER'].includes(s.route) ? 'SMC' : s.route)) + ' ' + s.grade), bySym: by('sym'), ...extra(list) };
}
// Reversal tab payload: signals (live + history test), own stats, and the watch list
const uPt = a => { try { const v = usdPerPtLot(a, priceOf(a.sym), priceOf); return Number.isFinite(v) && v > 0 ? +v.toPrecision(6) : null; } catch { return null; } };   // v1.5.4 $ per point per lot (lot size on plans)
function reversalPayload() {
  const now = Date.now(), slim = s => ({ id: s.id, sym: s.sym, cls: s.cls, dp: s.dp, unit: s.unit, side: s.side, d: s.d, grade: s.grade, t: s.t, entry: s.entry, sl: s.sl0 || s.sl, tps: s.tps.slice(0, 2), status: s.status, tpHit: s.tpHit, closed: s.closed,
    exitPx: s.exitPx, pts: s.pts, pnl: s.pnl, bt: !!s.bt, pq: s.pq || null, prime: s.prime ? { fam: s.prime.fam, z: s.prime.z } : null, stretch: s.stretch != null ? +(+s.stretch).toFixed(1) : null, sweep: s.sweep ? s.sweep.side : null, q: s.q, council: s.council ? Object.values(s.council).map(v => [v.name, v.pass ? 1 : 0]) : null });
  const on = revSignals.filter(sigOn), live = on.filter(s => !s.bt), bt = on.filter(s => s.bt);
  const rows = ON().map(a => { const st = S[a.sym], p = F.live[a.sym], last = st.m5 && st.m5.length ? st.m5[st.m5.length - 1].c : null;
    return { rv: lockedRevPlan(a.sym, st.rvp || null, now), sym: a.sym, name: a.name, cls: a.cls, dp: a.dp, pt: a.pt, usdPt: uPt(a), price: r(p ? p.price : last, a.dp), live: F.isLive(a), w: st.rw || null, block: st.revBlock && now - st.revBlock.at < 6 * 3600e3 ? st.revBlock : null,
      open: revSignals.some(s => !s.bt && s.sym === a.sym && isOpen(s)) }; });
  return { now, on: settings.revOn !== false, alerts: settings.revAlerts !== false, cfg: { ...E.REV_DEF, ...(settings.rev || {}) }, test: { n: 54, win: 92.6, net: 360, pf: 3.7, stops: 1, testN: 24, testWin: 95.8 },
    stats: { live: stats(live), bt: stats(bt) }, signals: on.sort((x, y) => y.t - x.t).slice(0, 80).map(slim), markets: rows };
}
function saveFormPlanLocks() { save('forming-plan-locks.json', formPlanLocks); }
function clearFormPlanLock(sym) { if (formPlanLocks[sym]) { delete formPlanLocks[sym]; saveFormPlanLocks(); } }
function markFormPlanReset(sym, now) {
  if (!formPlanLocks[sym] || !formPlanLocks[sym].reset) { formPlanLocks[sym] = { reset: true, resetAt: now }; saveFormPlanLocks(); }
}
function nextFormPlanClose(t) { return Math.ceil(t / FORM_PLAN_LOCK_MS) * FORM_PLAN_LOCK_MS; }
function formPlanSafetyInvalidated(sym, form, price, lock) {
  const a = BY[sym];
  if (!a || !F.isLive(a) || (form && (form.off || form.closed))) return true;
  return formPlanTouched(form, price, lock);
}
// Agent vetoes (News Shield / Risk Guardian) cancel the hold only; the plan stays visible with live levels.
function formPlanVeto(form) {
  const agents = Array.isArray(form && form.agents) ? form.agents : [];
  const news = agents.find(x => /news shield/i.test(String(x && x[0])));
  const risk = agents.find(x => /risk guardian/i.test(String(x && x[0])));
  // The live news blackout and hard risk vetoes always override a display lock.
  return news && !news[1] ? 'News Shield' : risk && !risk[1] ? 'Risk Guardian' : null;
}
function formPlanTouched(form, price, lock) {
  const p = lock && lock.plan;
  if (p && Number.isFinite(price)) {
    const d = p.d || (p.side === 'BUY' ? 1 : -1), tps = p.tps || [];
    const first = typeof tps[0] === 'number' ? tps[0] : tps[0] && tps[0].price;
    if ((d === 1 && price <= p.sl) || (d === -1 && price >= p.sl) ||
        (Number.isFinite(first) && ((d === 1 && price >= first) || (d === -1 && price <= first)))) return true;
  }
  return false;
}
function lockedFormPlan(sym, form, livePrice, now = Date.now()) {
  let lock = formPlanLocks[sym] || null;
  if (formPlanSafetyInvalidated(sym, form, livePrice, lock)) {
    if ((lock && lock.plan) || (form && form.plan)) markFormPlanReset(sym, now);
    return null;
  }
  if (lock && lock.reset && !(form && form.plan)) return null;
  const veto = formPlanVeto(form);
  if (veto) {   // hold cancelled immediately; show the current provisional plan unlocked so it is never silently hidden
    if (lock && lock.plan) clearFormPlanLock(sym);
    const raw0 = form && form.plan; if (!raw0) return null;
    return { ...raw0, locked: false, lockUntil: null, unheld: veto, label: `${raw0.label} · ${veto} veto — not held` };
  }
  if (lock && lock.plan && now < lock.refreshAt) return { ...lock.plan, locked: true, lockUntil: lock.refreshAt };
  const raw = form && form.plan;
  if (!raw) { if (lock && lock.plan) clearFormPlanLock(sym); return null; }
  const risk = Number.isFinite(raw.risk) ? raw.risk : Math.abs(raw.entry - raw.sl);
  const entry = Number.isFinite(livePrice) ? livePrice : raw.entry;
  const display = { ...raw, entry, sl: entry - raw.d * risk,
    tps: (raw.tps || []).map(v => entry + raw.d * Math.abs(v - raw.entry)), label: `${raw.label} · levels locked`, locked: true };
  const formedAt = Number(raw.formedAt || (Number.isFinite(raw.barT) ? raw.barT + F.TF.m5 : now));
  const sameSetup = lock && lock.plan && lock.plan.fam === raw.fam && lock.plan.d === raw.d;
  // Initial appearance waits for 15m plus a 15m close. The same setup may then refresh on subsequent 15m closes; a newly displayed side/route starts its own hold.
  const startAt = sameSetup ? lock.startAt : lock ? now : (Number.isFinite(formedAt) && formedAt > 0 ? formedAt : now);
  const refreshAt = sameSetup ? nextFormPlanClose(now + 1) : nextFormPlanClose(Math.max(startAt + FORM_PLAN_LOCK_MS, now + 1));
  display.lockUntil = refreshAt;
  formPlanLocks[sym] = { plan: display, refreshAt, startAt };
  saveFormPlanLocks();
  return display;
}
// Forming view: every market's progress toward a signal (same checks as the scanner — read-only)
// Alchemist tab: Agent 8's own book (live records only), live provisional setups across all markets, and the mode
// ☀️ DAILY BRIEFING (owner Nov 8 "I need daily signal"): every trading morning (Mon–Fri 07:30 WAT) a short analysis per metal —
// bias, structure, fresh zones and the locked provisional plan. ANALYSIS ONLY: never a signal, never a trade, never invented.
let briefing = load('briefing.json', null);
const watNow = t => { const d = new Date(t + 3600e3); return { day: d.toISOString().slice(0, 10), wd: d.getUTCDay(), h: d.getUTCHours(), m: d.getUTCMinutes() }; };
function buildBriefing(now) {
  const w = watNow(now), arw = d => d === 1 ? '▲' : d === -1 ? '▼' : '—';
  const items = ON().map(a => {
    const st = S[a.sym], f = st && st.form, px = st && st.snap ? st.snap.price : (st && st.m5 && st.m5.length ? st.m5[st.m5.length - 1].c : null);
    const b = (f && f.bias) || {}, mt = (f && f.metals) || {}, d = b.d || 0;
    const lp = f && f.plan && Number.isFinite(px) ? lockedFormPlan(a.sym, f, px) : null;
    const zones = ((f && f.zones) || []).filter(z => !d || z.d === d).slice(-2).map(z => ({ kind: z.kind, d: z.d, bot: z.bot, top: z.top }));
    const smcOk = d && mt.smc1 === d && mt.smc4 === d;
    const verdict = !d ? 'WAIT — 4H and 1H disagree' : smcOk ? (d === 1 ? 'BUY bias — trend + SMC aligned' : 'SELL bias — trend + SMC aligned') : (d === 1 ? 'BUY lean — waiting for SMC structure' : 'SELL lean — waiting for SMC structure');
    return { sym: a.sym, name: a.name, dp: a.dp, price: px, d, verdict, trend: { h4: b.d4 || 0, h1: b.d1 || 0 }, smc: { h1: mt.smc1 || 0, h4: mt.smc4 || 0 }, zones,
      plan: lp ? { side: lp.side, entry: lp.entry, sl: lp.sl, tp: lp.tps && lp.tps[0], unheld: lp.unheld || null } : null };
  });
  const lines = items.map(x => `${x.sym} ${x.price != null ? x.price.toFixed(x.dp) : ''}: ${x.verdict}` + (x.plan ? ` · plan ${x.plan.side} ${x.plan.entry.toFixed(x.dp)} SL ${x.plan.sl.toFixed(x.dp)} TP ${x.plan.tp.toFixed(x.dp)}` : x.zones.length ? ` · zone ${x.zones[x.zones.length - 1].bot.toFixed(x.dp)}–${x.zones[x.zones.length - 1].top.toFixed(x.dp)}` : ''));
  return { day: w.day, at: now, items, title: `☀️ Daily Briefing · ${w.day.slice(8)}/${w.day.slice(5, 7)} · 28 FX + Gold & Silver`,
    body: (() => { const top = lines.filter((l, i) => items[i].plan || /aligned/.test(items[i].verdict)); const show = (top.length ? top : lines).slice(0, 10); return show.join('\n') + (lines.length > show.length ? `\n…all ${lines.length} markets in the app` : ''); })() + '\nSession 08:00–17:00 WAT. Analysis only — signals fire only when every agent passes.' };
}
function briefTick() {
  const now = Date.now(), w = watNow(now);
  if (w.wd === 0 || w.wd === 6 || w.h !== 7 || w.m < 30) return;          // Mon–Fri, 07:30–07:59 WAT window only
  if (briefing && briefing.day === w.day && briefing.sent) return;
  if (!ON().every(a => S[a.sym] && S[a.sym].form)) return;              // wait until every market is analysed
  const b = buildBriefing(now); b.sent = true; briefing = b; save('briefing.json', b);
  say('SYS', `☀️ Daily Briefing sent · ${b.items.map(x => x.sym + ' ' + x.verdict.split(' — ')[0]).join(' · ')}`, null, 'ok');
  Push.sendAll({ brief: true, id: 'brief-' + b.day, title: b.title, body: b.body }).catch(e => console.error('[briefing]', e.message));
}
setInterval(() => { try { briefTick(); } catch (e) { console.error('[briefing]', e.message); } }, 60e3);
function fvgPayload() {   // Sentinel FX Prime FVG / iFVG desk card
  const now = Date.now(), day = dayKey(now);
  const mine = signals.filter(x => !x.bt && ['FVG', 'TREND', 'REVERSION'].includes(x.fam) && sigOn(x)).sort((x, y) => y.t - x.t);
  const closed = mine.filter(x => !isOpen(x)), wins = closed.filter(x => x.tp1Hit || (x.res || 0) > 0).length;
  const markets = ON().map(a => {
    const st = S[a.sym], f = st && st.form, px = st && st.snap ? st.snap.price : null;
    return { sym: a.sym, name: a.name, dp: a.dp, live: F.isLive(a), price: px, bias: f && f.bias ? f.bias : null, stage: f ? f.stage : 'wait',
      zones: f && f.zones ? f.zones : [], plan: (() => { const lp = f && f.plan && Number.isFinite(px) ? lockedFormPlan(a.sym, f, px) : null; return lp ? { side: lp.side, entry: lp.entry, sl: lp.sl, tps: lp.tps, label: lp.label, locked: !!lp.locked, unheld: lp.unheld || null } : null; })(),   // same locked plan as Forming tab + chart
      today: mine.filter(x => x.sym === a.sym && dayKey(x.t) === day).length };
  });
  return { at: now, rules: { agents: '① HTF · ② Structure · ③ Risk Guardian · ④ News Shield — every one must pass', trend: 'Weekly + Daily + 4H + 1H all agree (TREND family)', smc: 'SMC 1H AND 4H break of structure in the trade direction', session: 'London open → New York lunch: 02:00–11:00 NY (08:00–17:00 WAT in winter)', entry: 'TREND: 15m retest of a FRESH FVG / iFVG · REVERSION (21 cross pairs): 1H close ≥ 3 × ATR(1H) from the 1H EMA50, fade it', sl: 'TREND beyond zone 5–8 × ATR15 · REVERSION 2.5 × ATR(4H) · LOCKED (never moves)', tp1: '0.08 × stop — the whole trade closes at TP1', tp2: 'none', spread: 'spread ≤ 3% of the stop', cap: settings.dailyCap || 5, tested: '2-year OANDA test, spread included, both families: n1491 · 94.0% wins · −4.7R (≈ break-even; year 2 alone n619 · 94.8% · +2.5R). A test, not a guarantee' },
    briefing: (() => { const w = watNow(now); return briefing && briefing.day === w.day ? briefing : { ...buildBriefing(now), live: true }; })(),
    markets, open: mine.filter(isOpen).slice(0, 10), recent: closed.slice(0, 20), stats: { n: closed.length, wins, open: mine.filter(isOpen).length } };
}

function alchemistPayload() {
  const now = Date.now(), day = dayKey(now), o = alcOpt();
  const live = signals.filter(x => !x.bt && isAlc(x) && sigOn(x)).sort((x, y) => y.t - x.t);
  const closed = live.filter(x => !isOpen(x)), ord = { ready: 0, forming: 1, watch: 2 };
  let scanned = 0;
  const prov = ON().map(a => {
    const st = S[a.sym]; if (!st) return null; if (st.alcForm && st.alcForm.stage && !['wait', 'closed'].includes(st.alcForm.stage)) scanned++;
    const v = alcProvSlim(st, a.sym); return v && v.plan ? { sym: a.sym, name: a.name, cls: a.cls, dp: a.dp, live: F.isLive(a), af: v } : null;
  }).filter(Boolean).sort((x, y) => (ord[x.af.stage] - ord[y.af.stage]) || (y.af.pct - x.af.pct));
  const lastDays = []; for (let i = 6; i >= 0; i--) { const k = dayKey(now - i * 864e5), L = closed.filter(x => x.closed && dayKey(x.closed) === k); lastDays.push({ day: k, n: L.length, w: L.filter(x => x.pts > 0).length, opened: live.filter(x => dayKey(x.t) === k).length }); }
  return { at: now, on: alcOn(), mode: { grades: settings.alcGrades || ['A+', 'B+'], k: o.k, snrMin: o.snrMin, cap: settings.dailyCap || 5 },
    stats: stats(live), today: live.filter(x => dayKey(x.t) === day).length, lastDays, scanned, markets: ON().length,
    open: live.filter(isOpen).map(slimSig), recent: closed.slice(0, 60).map(slimSig), prov };
}
// Provisional reversal plan lock (display only): side + levels held for at least 15 minutes, then refreshed at a 15m close.
const revPlanLocks = {};
function lockedRevPlan(sym, rp, now = Date.now()) {
  if (!rp) { delete revPlanLocks[sym]; return null; }
  if (!rp.spreadOk) { delete revPlanLocks[sym]; return { ...rp, locked: false }; }
  const L = revPlanLocks[sym];
  if (L && L.d === rp.d && now < L.until) return { ...L.plan, progress: rp.progress, missing: rp.missing, label: `${rp.label} · levels locked`, locked: true, lockUntil: L.until };
  const until = Math.ceil((now + 15 * 60e3) / (15 * 60e3)) * 15 * 60e3;
  revPlanLocks[sym] = { d: rp.d, until, plan: rp };
  return { ...rp, label: `${rp.label} · levels locked`, locked: true, lockUntil: until };
}
// v1.5.6 plan check: cost = spread (Risk Guardian table) + $6/lot commission; TP must be >= 5 x cost from the price; tested profit setup
const TP_MIN_X = 5, PRO = { k: 0.5, q: 60, p: 80, tsH: 120 };
const commPx = a => a.sym === 'XAUUSD' ? 0.06 : a.sym === 'XAGUSD' ? 0.0012 : a.cls === 'forex' ? (/JPY$/.test(a.sym) ? 0.009 : 0.00006) : 0;
function planChk(a, plan, form) {
  if (!a || !plan || plan.entry == null || plan.sl == null) return null;
  const risk = Math.abs(plan.entry - plan.sl); if (!(risk > 0)) return null;
  const cost = PR.costOf(a, risk) * risk + commPx(a), f = form || {}, q = f.pq && f.pq.q != null ? +f.pq.q : null, pct = +(f.pct || plan.progress || 0);
  const s = (f.setups && f.setups[0] && f.setups[0].s) || [], ck = k => { const v = s.find(x => x[0] === k); return v ? v[1] : null; };
  const pro = plan.fam === 'REVERSION' && !!a.cross && q != null && q >= PRO.q && pct >= PRO.p && ck('spread') === 1 && ck('news') !== 0;
  return { cost: +cost.toPrecision(4), min: +(TP_MIN_X * cost).toPrecision(4), x: TP_MIN_X, pro: pro ? { k: PRO.k, tsH: PRO.tsH } : null };
}
function formingPayload() {
  const now = Date.now();
  const rows = ON().map(a => {
    const st = S[a.sym], p = F.live[a.sym], last = st.m5 && st.m5.length ? st.m5[st.m5.length - 1].c : null;
    const open = signals.find(x => !x.bt && x.sym === a.sym && isOpen(x));
    const lb = st.lastBlock && now - st.lastBlock.at < 6 * 3600e3 ? st.lastBlock : null;
    let form = st.form || null;
    const livePrice = p && Number.isFinite(p.price) ? p.price : last;
    const shownPlan0 = lockedFormPlan(a.sym, form, livePrice, now), shownPlan = shownPlan0 ? { ...shownPlan0, chk: planChk(a, shownPlan0, form) } : null;
    if (form) form = { ...form, plan: shownPlan };
    else if (shownPlan) form = { plan: shownPlan, stage: shownPlan.stage || 'forming', agents: null, nAg: 0, q: null, qMin: settings.qMinAll, pct: shownPlan.progress || 0, d: shownPlan.d, best: shownPlan.fam, setups: [], trend: false };
    return { rv: lockedRevPlan(a.sym, st.rvp || null, now), sym: a.sym, name: a.name, cls: a.cls, dp: a.dp, pt: a.pt, usdPt: uPt(a), price: r(p ? p.price : last, a.dp), live: F.isLive(a), ready: !!st.snap, at: st.formAt || 0,
      today: todayCount(a.sym, now, false), open: open ? { side: open.side, grade: open.grade, route: open.route, t: open.t } : null, block: lb, f: form, af: alcProvSlim(st, a.sym) };
  });
  return { now, mode: settings.mode, cap: settings.dailyCap, qMin: settings.qMinAll, smcMin: settings.smcMin, trendMin: settings.trendMin, hwRsiL: settings.hwRsiL,
    on: { smc: settings.smcOn !== false, trend: settings.trendOn !== false, hw: settings.hwOn !== false }, markets: rows };
}
function desk() {
  const rows = ON().map(marketRow), live = rows.filter(x => x.live).length, ready = rows.filter(x => x.ready).length;
  const deriv = MARKETS.filter(a => a.src === 'deriv'), dLive = deriv.filter(a => F.live[a.sym] && Date.now() - F.live[a.sym].at < 30e3).length;
  const cur = cursor && S[cursor] && S[cursor].snap ? { sym: cursor, price: marketRow(BY[cursor]).price, h4: S[cursor].snap.a3.tiles.h4, age: F.live[cursor] ? Date.now() - F.live[cursor].at : null, live: F.isLive(BY[cursor]) } : null;
  const h4 = rows.reduce((o, x) => { if (x.ready) o[x.h4 === 1 ? 'up' : x.h4 === -1 ? 'dn' : 'flat']++; return o; }, { up: 0, dn: 0, flat: 0 });
  const liveSig = signals.filter(s => !s.bt && sigOn(s)), all = signals.filter(sigOn).sort((x, y) => y.t - x.t);
  const eq = equity();
  const curve = []; let e = settings.account; liveSig.filter(s => s.traded && !isOpen(s)).sort((x, y) => x.closed - y.closed).forEach(s => { e += s.pnl; curve.push([s.closed, Math.round(e * 100) / 100]); });
  return {
    now: Date.now(), started: STARTED, markets: rows, total: rows.length, all: MARKETS.length, live, ready, arriving: rows.length - ready,
    classes: CLASSES.map(c => ({ cls: c, n: MARKETS.filter(a => a.cls === c).length, on: !F.off.has(c) })), batch: batch + 1, batches: BATCHES, scanAll, closedScans, evals,
    deriv: { n: deriv.length, live: dLive, connected: F.deriv.status.connected, err: F.deriv.status.err }, cursor: cur, h4,
    feeds: { okx: F.liveStatus.okx, yahoo: F.liveStatus.yahoo, oanda: F.liveStatus.oanda, deriv: { connected: F.deriv.status.connected, at: F.deriv.status.at } },
    signals: all.slice(0, 150).map(slimSig), openCount: liveSig.filter(isOpen).length, openTraded: liveSig.filter(s => isOpen(s) && s.traded).length,
    equity: Math.round(eq * 100) / 100, curve, settings, stats: { live: stats(liveSig), bt: stats(signals.filter(s => s.bt && sigOn(s))) },
    console: log.slice(0, 150), crtTest, td: (() => { try { return tdPayload(); } catch (e) { return null; } })(), push: { phones: Push.count(), ntfy: Push.ntfyTopic() }, news: { sources: news.sources, total: news.total, headlines: news.items.length, moving: news.items.filter(x => x.moving).length },
  };
}
// Higher-timeframe SMC zones for the Desk chart (display only; cached per closed bar).
function htfOverlays(st, P, tf) {
  const pk = tf === '15m' ? P.p15 : tf === '1h' ? P.p1 : tf === '4h' ? P.p4 : null; if (!pk || !pk.b || !pk.b.length) return null;
  const ms = tf === '15m' ? F.TF.m15 : tf === '1h' ? F.TF.h1 : F.TF.h4, now = Date.now();
  let n = pk.b.length; while (n > 0 && pk.b[n - 1].t + ms > now - 2000) n--;   // closed bars only
  if (n < 10) return null;
  const key = tf + '|' + pk.b[n - 1].t + '|' + n; st.htfOv = st.htfOv || {};
  if (st.htfOv[tf] && st.htfOv[tf].key === key) return st.htfOv[tf].ov;
  let ov = null; try { ov = E.overlaysTF(pk.b.slice(0, n), pk.atr, tf.toUpperCase()); } catch (e) { console.error('htf overlays', tf, e.message); }
  st.htfOv[tf] = { key, ov }; return ov;
}
function marketPayload(sym, tf) {
  const a = BY[sym]; if (!a) return null;
  const st = S[sym]; if (!st.snap || !st.P) return { sym, pending: true, err: st.err, row: marketRow(a) };
  const P = st.P, j = P.m5.length - 1;
  let candles, stLine = null, ema = null;
  const pick = (bars, n) => bars.slice(-n);
  if (tf === '5m') {
    const n = 160, from = Math.max(0, P.m5.length - n);
    candles = P.m5.slice(from).map((c, i) => [c.t, c.o, c.h, c.l, c.c, P.ha.o[from + i], P.ha.h[from + i], P.ha.l[from + i], P.ha.c[from + i]]);
    stLine = Array.from(P.st.line.slice(from)).map((v, i) => [r(v, a.dp + 1), P.st.dir[from + i]]);
    ema = Array.from(P.p5.ema.slice(from)).map(v => r(v, a.dp + 1));
    if (P.forming) { const f = P.forming, hO = (P.ha.o[j] + P.ha.c[j]) / 2, hC = (f.o + f.h + f.l + f.c) / 4; candles.push([f.t, f.o, f.h, f.l, f.c, hO, Math.max(f.h, hO, hC), Math.min(f.l, hO, hC), hC, 1]); }
  } else {
    const pk = tf === '15m' ? P.p15 : tf === '1h' ? P.p1 : P.p4, bars = pick(pk.b, 140), off = pk.b.length - bars.length;
    const ha = require('./lib/indicators').heikin(pk.b), stt = require('./lib/indicators').supertrend(pk.b, pk.atr, settings.stMult);
    candles = bars.map((c, i) => [c.t, c.o, c.h, c.l, c.c, ha.o[off + i], ha.h[off + i], ha.l[off + i], ha.c[off + i]]);
    stLine = Array.from(stt.line.slice(off)).map((v, i) => [r(v, a.dp + 1), stt.dir[off + i]]);
    ema = Array.from(pk.ema.slice(off)).map(v => r(v, a.dp + 1));
  }
  const sigs = [...signals, ...revSignals].filter(s => s.sym === sym && !s.bt).sort((x, y) => y.t - x.t).slice(0, 30).map(s => ({ t: s.barT || s.t, side: s.side || (s.d === 1 ? 'BUY' : 'SELL'), entry: s.entry, grade: s.grade, bt: false }));
  const allForPlan = [...signals, ...revSignals].filter(s => s.sym === sym && !s.bt).sort((x, y) => y.t - x.t);
  const openPlans = allForPlan.filter(isOpen).slice(0, 2), pickedPlans = openPlans.length ? openPlans : allForPlan.filter(s => Date.now() - s.t < 72 * 3600e3).slice(0, 1);
  const confirmedPlans = pickedPlans.map(s => {
    const tps = []; (s.tps || []).forEach((v, i) => { if (Number.isFinite(v) && !tps.some(z => z.price === v)) tps.push({ price: v, hit: !!(s.tpHit && s.tpHit[i]) }); });
    return { id: s.id, provisional: false, fam: s.fam || s.route, route: s.route, side: s.side || (s.d === 1 ? 'BUY' : 'SELL'), d: s.d,
      entry: s.entry, sl: s.sl, initialSl: s.sl0, tps, status: s.status, open: isOpen(s), grade: s.grade, t: s.barT || s.t, formedAt: s.t || s.barT,
      label: isOpen(s) ? 'CONFIRMED · LIVE' : `LAST SIGNAL · ${s.status}` };
  });
  const livePrice = F.live[sym] && Number.isFinite(F.live[sym].price) ? F.live[sym].price : P.m5[j].c;
  const formingPlan = lockedFormPlan(sym, st.form || null, livePrice, Date.now());
  const alcPv = alcProvSlim(st, sym), alcPlan = alcPv && alcPv.plan && F.isLive(a) ? alcPv.plan : null;
  const plans = [...(formingPlan ? [formingPlan] : []), ...(alcPlan ? [alcPlan] : []), ...confirmedPlans];
  let planNote = null;
  if (!formingPlan) {
    const lastBar = P.m5[j] ? P.m5[j].t + F.TF.m5 : 0, mins = Math.round((Date.now() - lastBar) / 60e3);
    const fm = st.form;
    if (fm && fm.closed) planNote = `${sym} market is closed — no forming levels.`;
    else if (!F.isLive(a)) planNote = `${sym} price feed is not live (last candle ${mins} min old). Forming levels are hidden until fresh prices arrive.`;
    else if (fm && fm.best && fm.d) planNote = `${sym} is being watched for an FVG / iFVG retest. A provisional plan appears when a fresh with-trend zone forms.`;
  }
  const today = signals.filter(s => s.sym === sym && !s.bt && dayKey(s.t) === dayKey(Date.now())).length;
  const usdPt = usdPerPtLot(a, P.m5[j].c, priceOf);
  return { sym, a: { sym: a.sym, name: a.name, cls: a.cls, dp: a.dp, pt: a.pt, unit: a.unit, tv: a.tv, src: a.src, delay: a.delay || 0, contract: a.contract }, row: marketRow(a), tf, candles, stLine, ema, ov: tf === '5m' ? st.ov : htfOverlays(st, P, tf), snap: st.snap, sigs, plans, planNote, alc: st.form && st.form.alc || null, today, usdPt,
    headlines: News.relevantHeadlines ? news.items.filter(it => (a.ccy || []).some(c => it.effects[c] !== undefined) || (a.ent && it.effects[a.ent] !== undefined)).slice(0, 8) : [] };
}
function newsPayload() {
  const ent = news.entities || {}, g = e => Math.round(((ent[e] && ent[e].score) || 0) * 10);
  const chips = ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'NZD'].map(c => ({ k: c, v: g(c) })).concat([{ k: 'Gold', v: g('GOLD') }, { k: 'Oil', v: g('OIL') }, { k: 'US stocks', v: g('STOCKS') }, { k: 'Crypto', v: g('CRYPTO') }]);
  const now = Date.now(), day = dayKey(now);
  const cal = news.calendar.filter(e => e.t > now - 6 * 3600e3 && e.t < now + 6 * 86400e3).sort((x, y) => x.t - y.t);
  const hi = news.calendar.filter(e => dayKey(e.t) === day && e.impact === 'High').length, med = news.calendar.filter(e => dayKey(e.t) === day && e.impact === 'Medium').length;
  const tone = Object.values(ent).reduce((x, v) => x + v.score, 0);
  return { sources: news.sources, total: news.total, status: news.status, at: news.at, preAlertMin: NEWS_PREALERT_MIN, voicePreAlertMin: NEWS_VOICE_PREALERT_MIN, items: news.items.slice(0, 250).map(({ effects, ents, ...x }) => ({ ...x, ents })), chips, calendar: cal, high: hi, med, tone: tone > 1 ? 'RISK-ON' : tone < -1 ? 'RISK-OFF' : 'NEUTRAL', calSrc: news.calendar[0] && news.calendar[0].src };
}

// ── HTTP
const MIME = { '.jpg': 'image/jpeg', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.apk': 'application/vnd.android.package-archive' };
const zlib = require('zlib');
const send = (res, code, body, type = 'application/json') => {
  let buf = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  const h = { 'Content-Type': type, 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*', 'Vary': 'Accept-Encoding' };
  const ae = (res.req && res.req.headers['accept-encoding']) || '';
  if (code === 200 && !/android/.test(type) && res.req && res.req.method === 'GET') {   // v1.4.2 data saver: same data -> 304 (a few bytes)
    const et = 'W/"' + require('crypto').createHash('md5').update(buf).digest('base64').slice(0, 22) + '"';
    h['ETag'] = et; h['Cache-Control'] = 'no-cache';
    if (res.req.headers['if-none-match'] === et) { res.writeHead(304, { 'ETag': et, 'Cache-Control': 'no-cache', 'Vary': 'Accept-Encoding' }); res.end(); return; }
  }
  if (/gzip/.test(ae) && buf.length > 1400 && !/image\/|android/.test(type)) { try { buf = zlib.gzipSync(buf, { level: 6 }); h['Content-Encoding'] = 'gzip'; } catch {} }
  if (/android/.test(type)) h['Content-Length'] = String(buf.length);
  res.writeHead(code, h); res.end(buf);
};
async function readBody(req) { let b = ''; for await (const c of req) { b += c; if (b.length > 1e5) break; } try { return JSON.parse(b || '{}'); } catch { return {}; } }

// ───────── OWNER LOCK: the whole app opens only with the owner password (owner request, Nov 6).
// Lock is set in code so a redeploy or restart can never unlock it early.
// SENTINEL METALS: private (owner password) until the owner says to open it. Set in code so a restart can never unlock it.
const UNLOCK_AT = Infinity;
const isLocked = () => true;
const LOCK_COOKIE = 'sfx_own';
const lockFails = new Map();   // ip -> { n, until }
const cookieOf = (req, k) => { const m = String(req.headers.cookie || '').split(/;\s*/).find(x => x.startsWith(k + '=')); return m ? decodeURIComponent(m.slice(k.length + 1)) : ''; };
const isOwnerReq = req => { const k = cookieOf(req, LOCK_COOKIE); return !!k && ownerOk(k); };
// ── v1.5.2 FORMING ALERTS (owner Nov 10: "alerts on a forming on a quality score from 60% upward"). Display alert only — never a
// signal, never sent to cTrader. Once per setup (market + direction); re-arms when quality falls under 55 or the setup goes away.
// Max 3 per market per Lagos day. Goes to the owner's phones + owner ntfy + members with Push alerts AND Forming fully unlocked.
const FORM_ALERT_Q = 60, FORM_ALERT_RESET = 55, FORM_ALERT_DAY = 3, FA = { seeded: !!process.env.FA_TEST, on: {}, day: '', n: {} };
function formAlerts() {
  if (!S || !Object.keys(S).length) return; let rows; try { rows = formingPayload().markets; } catch { return; }
  const now = Date.now(), day = new Date(now + 3600e3).toISOString().slice(0, 10); if (FA.day !== day) { FA.day = day; FA.n = {}; }
  const fire = [];
  for (const m of rows) {
    const f = m.f, q = f && f.pq && f.pq.q != null ? +f.pq.q : null, pl = f && f.plan, live = f && f.d && pl && q != null && !['closed', 'off', 'go'].includes(f.stage) && !m.open;
    const rec = FA.on[m.sym];
    if (!live || q < FORM_ALERT_RESET || (rec && rec.d !== f.d)) { if (rec && (!live || q < FORM_ALERT_RESET || rec.d !== f.d)) delete FA.on[m.sym]; if (!live || q < FORM_ALERT_RESET) continue; }
    if (q < FORM_ALERT_Q || FA.on[m.sym]) continue;
    const px = +m.price, dd = f.d, tp1 = pl.tps && pl.tps[0] != null ? +pl.tps[0] : null;
    if (!isFinite(px) || (px - pl.sl) * dd <= 0 || (tp1 != null && (px - tp1) * dd >= 0)) continue;   // v1.5.3: no alert if price is beyond the SL or already past TP1
    const ck = pl.chk, isPro = !!(ck && ck.pro); if (ck && !isPro && tp1 != null && (tp1 - px) * dd < ck.min) continue;   // v1.5.6: TP1 too close to the price → no alert
    FA.on[m.sym] = { d: f.d, at: now, q };
    if (!FA.seeded || !m.live || (FA.n[m.sym] || 0) >= FORM_ALERT_DAY) continue;   // first pass after a restart only remembers what is already up
    FA.n[m.sym] = (FA.n[m.sym] || 0) + 1;
    fire.push({ forming: true, id: 'form-' + m.sym + '-' + now, sym: m.sym, dir: f.d === 1 ? 'BUY' : 'SELL', pq: Math.round(q), band: f.pq.band || '', fam: pl.fam || f.best || 'PRIME', pct: Math.round(f.pct || pl.progress || 0),
      now: +(+m.price).toFixed(m.dp), pend: Math.abs(m.price - pl.entry) > 0.12 * Math.abs(pl.entry - pl.sl) ? (f.d === 1 ? 'down' : 'up') : '',
      entry: +(+pl.entry).toFixed(m.dp), sl: +(+pl.sl).toFixed(m.dp), tp1: pl.tps && pl.tps[0] != null ? +(+pl.tps[0]).toFixed(m.dp) : null,
      pro: isPro ? { sl: +(px - dd * Math.abs(pl.entry - pl.sl)).toFixed(m.dp), tp: +(px + dd * PRO.k * Math.abs(pl.entry - pl.sl)).toFixed(m.dp), k: PRO.k } : null });
  }
  FA.seeded = true;
  for (const info of fire) {
    say('FORM', `🧩 ${info.sym} ${info.dir} forming · Quality ${info.pq}/100 → alert sent (not a signal)`, info.sym, 'info');
    Push.sendTo(info, [...(owner.endpoints || []), ...MB.endpointsWith(['alerts', 'forming'])], owner.topic || null).catch(e => console.error('[form alert]', e.message));
  }
}
setTimeout(() => setInterval(formAlerts, 60e3), 120e3);
// v1.5.5 FORMING TRADE LOG — paper tracker (never trades) + owner's own trades; each paper entry also goes to the owner's cTrader
// only when "Forming auto-trade (DEMO)" is switched on and a DEMO account is connected.
const FL = require('./lib/forming-log').create({ dataDir: DATA, BY, priceOf, bars: sym => (S[sym] && S[sym].m5 ? S[sym].m5.slice(-80) : []),
  costPx: (sym, dist) => { const a = BY[sym]; if (!a) return 0; return PR.costOf(a, dist) * dist + (a.cls === 'forex' ? 0.8 * a.pt : 6 / (a.contract || 100)); },
  riskUSD: () => +(CT._st().cfg.maxLossUSD) || 45, say: (tag, text, sym, lvl) => say(tag, text, sym, lvl),
  onEntry: t => { const a = BY[t.sym]; if (!a) return; CT.onSignal({ forming: true, id: t.id, sym: t.sym, side: t.side, d: t.d, grade: 'FORM', t: t.at, entry: t.entry, sl: t.sl, tps: [t.tp], prime: null, tsAt: t.ts, minTp: t.minTp }, a).catch(() => {}); } });
setTimeout(() => setInterval(() => { try { if (S && Object.keys(S).length) FL.scan(formingPayload().markets); } catch (e) { console.error('[formlog]', e.message); } }, 60e3), 150e3);
Push.setGate(() => isLocked() ? { endpoints: [...(owner.endpoints || []), ...MB.alertEndpoints()], topic: owner.topic || null } : null);   // v1.5: + members with Push alerts unlocked (web push only; the ntfy topic stays the owner's)   // alerts: owner only while locked
const LOCK_OPEN = new Set(['/ctrader/callback', '/SentinelFXPrime.apk', '/download', '/download/', '/download.html', '/api/health', '/api/unlock', '/sw.js', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png', '/icon-maskable-512.png', '/favicon.ico']);
const LOCK_PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#05090f"><title>Sentinel FX Prime · Private</title><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/apple-touch-icon.png"></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#05090f;color:#e6edf5;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif">
<form id="f" style="width:min(340px,88vw);background:#0b1520;border:1px solid #6b571d;border-radius:14px;padding:26px 22px;text-align:center;box-shadow:0 10px 40px #0008">
<div style="font-size:34px">🔒</div><h1 style="font-size:19px;letter-spacing:.06em;margin:8px 0 4px;color:#f6cc4c">SENTINEL FX PRIME</h1>
<p style="margin:0 0 18px;color:#8ea4b8;font-size:13.5px">28 forex pairs + Gold &amp; Silver · 4 strict agents · private. Owner access only.</p>
<input id="k" type="password" autocomplete="current-password" placeholder="Owner password" style="box-sizing:border-box;width:100%;padding:12px 14px;border-radius:9px;border:1px solid #2a3a4a;background:#05090f;color:#fff;font-size:16px">
<button style="margin-top:12px;width:100%;padding:12px;border:0;border-radius:9px;background:#f6cc4c;color:#1a1300;font-weight:700;font-size:15px;letter-spacing:.04em">UNLOCK</button>
<p id="m" style="min-height:18px;margin:12px 0 0;color:#fca5a5;font-size:13px"></p></form>
<script>
const f=document.getElementById('f'),k=document.getElementById('k'),m=document.getElementById('m');
async function go(v,auto){m.style.color='#8ea4b8';m.textContent='Checking…';
 try{const r=await fetch('/api/unlock',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({key:v})});const j=await r.json().catch(()=>({}));
  if(r.ok&&j.ok){try{localStorage.setItem('sfx.owKey',JSON.stringify(v))}catch(e){}m.style.color='#86efac';m.textContent='Welcome back.';location.replace(location.pathname+location.search);return}
  m.style.color='#fca5a5';m.textContent=auto?'':(j.error||'Wrong password');}catch(e){m.style.color='#fca5a5';m.textContent='No connection — try again';}}
f.onsubmit=e=>{e.preventDefault();const v=k.value.trim();if(v)go(v)};
try{const s=JSON.parse(localStorage.getItem('sfx.owKey')||'""');if(s)go(s,true)}catch(e){}
</script></body></html>`;
const MEM_COOKIE = 'sfx_mem';
function lockGate(req, res, url) {      // returns true when the request was answered by the lock
  if (!isLocked() || LOCK_OPEN.has(url.pathname)) return false;
  if (isOwnerReq(req)) { req.who = 'owner'; return false; }
  const m = MB.fromCookie(cookieOf(req, MEM_COOKIE)); if (m) { req.who = 'member'; req.member = m; return false; }
  if (url.pathname.startsWith('/api/')) { send(res, 401, { error: 'locked', locked: true }); return true; }
  const why = MB.whyInvalid(cookieOf(req, MEM_COOKIE)).replace(/[<>&"]/g, '');
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(LOCK_PAGE2.replace('%%WHY%%', why)); return true;
}
// v1.5 lock page: members log in with the access code the owner gave them (locks to this phone); the owner uses the password.
const LOCK_PAGE2 = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#05090f"><title>Sentinel FX Prime · Login</title><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icon-192.png"></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#05090f;color:#e6edf5;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif">
<form id="f" style="width:min(350px,88vw);background:#0b1520;border:1px solid #6b571d;border-radius:14px;padding:26px 22px;text-align:center;box-shadow:0 10px 40px #0008">
<div style="font-size:34px">🔐</div><h1 style="font-size:19px;letter-spacing:.06em;margin:8px 0 4px;color:#f6cc4c">SENTINEL FX PRIME</h1>
<p id="sub" style="margin:0 0 16px;color:#8ea4b8;font-size:13.5px;line-height:1.45">Enter the access code you got from the owner. A code works on <b>one phone only</b>.</p>
<p id="why" style="margin:0 0 12px;color:#fca5a5;font-size:13px">%%WHY%%</p>
<input id="k" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="GB-XXXX-XXXX" style="box-sizing:border-box;width:100%;padding:12px 14px;border-radius:9px;border:1px solid #2a3a4a;background:#05090f;color:#fff;font-size:17px;letter-spacing:.08em;text-align:center;text-transform:uppercase">
<button style="margin-top:12px;width:100%;padding:12px;border:0;border-radius:9px;background:#f6cc4c;color:#1a1300;font-weight:700;font-size:15px;letter-spacing:.04em">LOG IN</button>
<p id="m" style="min-height:18px;margin:12px 0 0;color:#fca5a5;font-size:13px"></p>
<a id="sw" href="#" style="display:inline-block;margin-top:10px;color:#6b7f93;font-size:12px">Owner login</a></form>
<script>
const f=document.getElementById('f'),k=document.getElementById('k'),m=document.getElementById('m'),sw=document.getElementById('sw'),sub=document.getElementById('sub');let own=false;
const L={g:(x,d)=>{try{const v=localStorage.getItem('sfx.'+x);return v==null?d:JSON.parse(v)}catch(e){return d}},s:(x,v)=>{try{localStorage.setItem('sfx.'+x,JSON.stringify(v))}catch(e){}}};
let did=L.g('did','');if(!did){const a=new Uint8Array(12);(self.crypto||{}).getRandomValues?crypto.getRandomValues(a):a.forEach((_,i)=>a[i]=Math.random()*256|0);did='d'+Array.from(a,b=>b.toString(16).padStart(2,'0')).join('');L.s('did',did);L.s('didFirst',Date.now())}
sw.onclick=e=>{e.preventDefault();own=!own;k.value='';k.type=own?'password':'text';k.placeholder=own?'Owner password':'GB-XXXX-XXXX';k.style.textTransform=own?'none':'uppercase';k.style.letterSpacing=own?'0':'.08em';sub.textContent=own?'Owner access.':'Enter the access code you got from the owner. A code works on one phone only.';sw.textContent=own?'I have an access code':'Owner login';m.textContent=''};
async function go(v,auto,isOwn){m.style.color='#8ea4b8';m.textContent='Checking…';
 try{const r=await fetch('/api/unlock',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(isOwn?{key:v}:{code:v,did})});const j=await r.json().catch(()=>({}));
  if(r.ok&&j.ok){L.s(isOwn?'owKey':'memCode',v);m.style.color='#86efac';m.textContent=isOwn?'Welcome back.':'Welcome'+(j.name?', '+j.name:'')+'.';location.replace(location.pathname+location.search);return}
  if(auto&&!isOwn&&r.status===403)L.s('memCode','');m.style.color='#fca5a5';m.textContent=auto&&isOwn?'':(j.error||'Wrong code');}catch(e){m.style.color='#fca5a5';m.textContent='No connection — try again';}}
f.onsubmit=e=>{e.preventDefault();const v=k.value.trim();if(v)go(v,false,own)};
const so=L.g('owKey',''),sm=L.g('memCode','');if(so)go(so,true,true);else if(sm&&!document.getElementById('why').textContent)go(sm,true,false);
</script></body></html>`;
async function unlock(req, res) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(), f = lockFails.get(ip) || { n: 0, until: 0 };
  if (f.until > Date.now()) return send(res, 429, { error: `Too many attempts — try again in ${Math.ceil((f.until - Date.now()) / 60e3)} min` });
  const body = await readBody(req), key = typeof body.key === 'string' ? body.key.trim() : '';
  if (typeof body.code === 'string' && body.code.trim()) {   // v1.5 member login: the code locks to this phone
    const r = MB.login(body.code, String(body.did || ''), req.headers['user-agent']);
    if (!r.ok) { if (/Wrong/.test(r.error)) { f.n++; if (f.n >= 6) { f.until = Date.now() + 15 * 60e3; f.n = 0; } lockFails.set(ip, f); } return send(res, 403, { error: r.error }); }
    lockFails.delete(ip);
    if (r.first) { ownerEvent({ kind: 'member', name: r.m.name, phone: r.m.phone }); Push.sendOwner({ title: '🎟 New phone logged in', body: `${r.m.name} · ${r.m.phone} · code ${r.m.code}. Unlock more sections in Owner panel → Member access.`, tag: 'crown', p: 4 }, owner.endpoints, owner.topic).catch(() => {}); }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Set-Cookie': `${MEM_COOKIE}=${encodeURIComponent(r.m.code + '|' + r.m.did)}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax` });
    return res.end(JSON.stringify({ ok: true, name: r.m.name }));
  }
  if (!ownerOk(key)) { f.n++; if (f.n >= 6) { f.until = Date.now() + 15 * 60e3; f.n = 0; } lockFails.set(ip, f); return send(res, 403, { error: 'Wrong password' }); }
  lockFails.delete(ip);
  res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Set-Cookie': `${LOCK_COOKIE}=${encodeURIComponent(key.toUpperCase())}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax` });
  res.end(JSON.stringify({ ok: true }));
}

// v1.5 member gate: locked sections are refused by the SERVER (not just hidden in the app); owner-only actions are blocked.
const FEAT_GET = { '/api/news': 'news' };   // fully locked only when the owner removes it
// ───────── v1.5.1 LITE preview (owner Nov 10): without a FULL unlock a member sees ONE strong setup (Prime Quality ≥ 50) + every low-score one;
// the other strong setups are sent as 🔒 cards (market + score only — no direction, entry, SL or TP ever leaves the server).
const PV_LOW = 50, PV_BAND = [50, 60];   // v1.5.2 owner: in LITE also lock setups at 50–60% setup progress
let PVC = { at: 0 };
function pvSets() {
  if (Date.now() - PVC.at < 8000) return PVC;
  const pick = xs => { xs.sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))); return new Map(xs.slice(1).map(x => [x[0], { q: x[1] < 0 ? null : x[1], band: x[2] || '', pct: x[3] == null ? null : x[3] }])); };
  const fx = [], rx = [], sx = [];
  for (const a of ON()) {
    const st = S[a.sym], f = st.form, q = f && f.pq && f.pq.q != null ? +f.pq.q : null;
    const fp = f && f.pct != null ? Math.round(+f.pct) : null, inBand = fp != null && fp >= PV_BAND[0] && fp < PV_BAND[1];
    if (f && f.d && !['closed', 'off'].includes(f.stage) && ((q != null && q >= PV_LOW) || inBand)) fx.push([a.sym, q == null ? -1 : q, f.pq && f.pq.band, fp]);
    const w = st.rw; if (w && !w.off && !w.closed && +w.pct >= PV_LOW) rx.push([a.sym, +w.pct, +w.pct >= 75 ? 'STRONG' : 'GOOD']);
  }
  for (const s of signals) if (!s.bt && sigOn(s) && isOpen(s)) { const q = s.pq && s.pq.q != null ? +s.pq.q : 100; if (q >= PV_LOW) sx.push([s.id, q, s.pq ? s.pq.band : s.grade, s]); }
  const FL = pick(fx), RL = pick(rx), SLid = pick(sx.map(x => x.slice(0, 3))), SL = new Map();
  for (const [id, v] of SLid) { const s = signals.find(x => x.id === id); if (s) SL.set(s.sym, { ...v, id, t: s.t, fam: s.fam || s.route }); }
  PVC = { at: Date.now(), FL, RL, SL, SLid }; return PVC;
}
function pvView(m) {   // per member: empty maps for sections the owner fully unlocked
  const P = pvSets(), full = k => MB.has(m, k), E = new Map();
  const v = { FL: full('forming') ? E : P.FL, RL: full('reversal') ? E : P.RL, SL: full('signal') ? E : P.SL, SLid: full('signal') ? E : P.SLid };
  v.chart = full('analysis') && full('screener') ? E : new Map([...P.FL, ...P.SL]);   // charts/agents of locked strong setups are covered
  v.any = v.FL.size + v.RL.size + v.SL.size + v.chart.size > 0; return v;
}
const lockStub = (m, lk, kind) => ({ sym: m.sym, name: m.name, cls: m.cls, dp: m.dp, price: m.price, live: m.live, ready: m.ready, mlock: { q: lk.q, band: lk.band, kind, pct: lk.pct == null ? null : lk.pct } });
function pvForming(p, v) {
  return { ...p, preview: v.FL.size || v.RL.size ? { strongLocked: v.FL.size, low: PV_LOW, band: PV_BAND } : null, markets: p.markets.map(x => {
    const lk = v.FL.get(x.sym); if (lk) return { ...lockStub(x, lk, lk.pct != null ? `Forming setup · ${lk.pct}% formed` : 'Forming setup'), at: x.at, today: x.today, open: null, block: null, f: null, rv: null, af: null };
    const o = { ...x }; if (v.RL.has(x.sym)) o.rv = null; if (v.SL.has(x.sym)) o.open = null; return o; }) };
}
function pvRev(p, v) {
  return { ...p, preview: v.RL.size ? { strongLocked: v.RL.size, low: PV_LOW } : null, signals: (p.signals || []).filter(s => !v.SL.has(s.sym)), markets: p.markets.map(x => {
    const lk = v.RL.get(x.sym); if (!lk) return x;
    return { ...lockStub(x, lk, 'Reversal setup'), rv: null, block: null, open: false, w: { pct: lk.q, closed: false, off: false, d: 0, mlock: true } }; }) };
}
const pvSigs = (arr, v) => (arr || []).filter(s => !v.SLid.has(s.id));
const pvLockedSigs = v => [...v.SL.entries()].map(([sym, x]) => ({ sym, name: BY[sym] ? BY[sym].name : '', cls: BY[sym] ? BY[sym].cls : '', q: x.q, band: x.band, t: x.t, fam: x.fam }));
function pvScrub(p, v) {   // analysis cards (FVG desk, top-down, alchemist): drop locked strong markets/signals
  if (!p || typeof p !== 'object' || !v.chart.size) return p; const o = { ...p };
  for (const k of Object.keys(o)) if (Array.isArray(o[k])) o[k] = o[k].filter(x => !(x && typeof x === 'object' && ((x.id && v.SLid.has(x.id)) || (x.sym && v.chart.has(x.sym) && !x.closed))));   // closed results stay visible
  return o;
}
const OWNER_ONLY = new Set(['/api/settings', '/api/markets', '/api/star', '/api/scanall', '/api/retry', '/api/signal/be', '/api/signal/close', '/api/push/test', '/api/restore']);
const mePayload = m => ({ owner: false, name: m.name, code: m.code, exp: m.exp || null, feats: m.feats || [], all: MB.FEATS, phone: m.phone || null, pvLow: PV_LOW });
function memberDesk(m) {
  const d = desk(), H = k => MB.has(m, k), v = pvView(m), hid = new Set([...v.chart.keys(), ...v.SL.keys()]);
  const o = { ...d, member: true, console: (d.console || []).filter(l => l.tag !== 'CT' && !/cTrader|owner/i.test(String(l.text || '')) && !(l.sym && hid.has(l.sym))), push: { phones: 0, ntfy: null } };
  o.signals = pvSigs(d.signals, v); o.lockedSigs = pvLockedSigs(v); o.pvLow = PV_LOW;
  if (!H('screener')) o.markets = d.markets.map(x => v.chart.has(x.sym) ? { ...x, q: null, rev: null, mlock: { q: v.chart.get(x.sym).q, band: v.chart.get(x.sym).band, pct: v.chart.get(x.sym).pct == null ? null : v.chart.get(x.sym).pct } } : x);
  if (!H('stats')) { o.stats = { live: stats([]), bt: stats([]) }; o.curve = []; }
  if (o.td && !H('analysis')) o.td = pvScrub(o.td, v);
  return o;
}
function memberMarket(m, p) {
  if (!p || p.pending) return p; const o = { ...p }, v = pvView(m), lk = v.chart.get(p.sym) || v.FL.get(p.sym) || v.SL.get(p.sym);
  if (v.FL.has(p.sym)) { o.plans = (o.plans || []).filter(x => !x.provisional); o.planNote = '🔒 This strong forming setup is locked by the owner.'; }
  if (v.SL.has(p.sym)) { o.sigs = (o.sigs || []).filter(s => !v.SLid.has(s.id)); o.plans = (o.plans || []).filter(x => x.provisional || !v.SLid.has(x.id)); }
  if (lk && v.chart.has(p.sym)) { o.plans = []; o.sigs = []; o.mlock = { q: lk.q, band: lk.band, pct: lk.pct == null ? null : lk.pct }; }
  return o;
}
async function memberGate(req, res, url) {
  const m = req.member, p = url.pathname;
  if (p === '/api/me') { send(res, 200, mePayload(m)); return true; }
  if (p === '/api/me/logout') { res.writeHead(200, { 'Content-Type': 'application/json', 'Set-Cookie': `${MEM_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` }); res.end('{"ok":true}'); return true; }
  if (req.method === 'GET' && FEAT_GET[p] && !MB.has(m, FEAT_GET[p])) { send(res, 403, { error: '🔒 Locked by the owner', locked: FEAT_GET[p] }); return true; }
  if (req.method === 'POST' && (OWNER_ONLY.has(p) || p.startsWith('/api/owner/'))) { send(res, 403, { error: 'Owner only' }); return true; }
  if (p === '/api/desk') { send(res, 200, memberDesk(m)); return true; }
  if (req.method === 'GET') {   // LITE filters (nothing to do when the owner fully unlocked the section)
    if (p === '/api/forming') { send(res, 200, MB.has(m, 'forming') && !pvView(m).SL.size && !pvView(m).RL.size ? formingPayload() : pvForming(formingPayload(), pvView(m))); return true; }
    if (p === '/api/reversals') { send(res, 200, MB.has(m, 'reversal') && !pvView(m).SL.size ? reversalPayload() : pvRev(reversalPayload(), pvView(m))); return true; }
    if (p === '/api/signals') { const v = pvView(m); send(res, 200, { signals: pvSigs(signals.filter(sigOn).sort((x, y) => y.t - x.t).map(slimSig), v), locked: pvLockedSigs(v) }); return true; }
    if (p === '/api/alerts' || p === '/api/push/latest') { const v = pvView(m); if (!v.SL.size) return false; if (p === '/api/push/latest') { const l = Push.getLatest() || {}; send(res, 200, l.sym && v.SL.has(l.sym) ? {} : l); return true; }
      const since = +url.searchParams.get('since') || 0, items = (since ? Push.since(since) : []).filter(e => !(e.sym && v.SL.has(e.sym))); send(res, 200, { now: Date.now(), strict: !!settings.strict, grades: settings.alertGrades, items }); return true; }
    if (['/api/fvg', '/api/topdown', '/api/alchemist'].includes(p) && !MB.has(m, 'analysis')) { const v = pvView(m); send(res, 200, pvScrub(p === '/api/fvg' ? fvgPayload() : p === '/api/topdown' ? tdPayload() : alchemistPayload(), v)); return true; }
  }
  if (p === '/api/market') { const mp = marketPayload(url.searchParams.get('sym') || 'EURUSD', url.searchParams.get('tf') || '5m'); mp ? send(res, 200, memberMarket(m, mp)) : send(res, 404, { error: 'unknown market' }); return true; }
  if (p === '/api/push/subscribe' && req.method === 'POST') {
    if (!MB.has(m, 'alerts')) { send(res, 403, { error: '🔒 Push alerts are locked by the owner', locked: 'alerts' }); return true; }
    const body = await readBody(req); try { Push.subscribe(body); MB.addEndpoint(m, body.endpoint); send(res, 200, { ok: true, phones: 1 }); } catch (e) { send(res, 400, { error: e.message }); } return true;
  }
  if (p.startsWith('/api/me/ctrader') && req.method === 'POST') {
    if (!MB.has(m, 'ctrader')) { send(res, 403, { error: '🔒 cTrader auto-trade is locked by the owner', locked: 'ctrader' }); return true; }
    const body = await readBody(req), c = memberCT(m, true);
    const r = await c.ownerApi(p.replace('/api/me/ctrader', '/api/owner/ctrader'), body, null); MB.setCt(m, c.brief());
    send(res, 200, { ct: { ...r, bk: null } }); return true;
  }
  return false;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/unlock' && req.method === 'POST') return unlock(req, res);
  if (lockGate(req, res, url)) return;
  if (req.who === 'member' && await memberGate(req, res, url)) return;
  if (req.headers.host && !/^(localhost|127\.|0\.0)/.test(req.headers.host)) Push.setOrigin((req.headers['x-forwarded-proto'] || 'https').split(',')[0] + '://' + req.headers.host);
  try {
    if (url.pathname === '/ctrader/callback') {
      let ok = true, msg = '';
      try { const inst = await require('./lib/ctrader').routeCallback(url.searchParams); for (const [id, c] of MCT) if (c === inst) { const mm = MB.all().find(x => x.id === id); if (mm) MB.setCt(mm, c.brief()); } msg = 'cTrader is connected to Sentinel FX Prime. Auto-trade stays <b>OFF</b> until you switch it on in the app.'; } catch (e) { ok = false; msg = 'Could not connect: ' + String(e.message).replace(/[<>&]/g, ''); }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>cTrader · Sentinel FX Prime</title><body style="background:#0b0b0c;color:#eee;font:16px system-ui;padding:28px;text-align:center"><div style="font-size:54px">${ok ? '✅' : '⚠️'}</div><h2 style="color:#f6cc4c">${ok ? 'Connected' : 'Not connected'}</h2><p style="line-height:1.5">${msg}</p><a href="/" style="display:inline-block;margin-top:14px;padding:12px 22px;border-radius:12px;background:#f6cc4c;color:#000;font-weight:700;text-decoration:none">Back to Sentinel FX Prime</a></body>`);
    }
    if (url.pathname === '/api/health') return send(res, 200, { ok: true, up: Math.round((Date.now() - STARTED) / 1000), ready: ON().filter(a => S[a.sym].snap).length, locked: isLocked(), opensAt: isFinite(UNLOCK_AT) ? new Date(UNLOCK_AT).toISOString() : null, grades: `${settings.smcMin}/${settings.trendMin}` });
    if (url.pathname === '/api/me') return send(res, 200, { owner: req.who === 'owner', all: MB.FEATS });
    if (url.pathname === '/api/desk') return send(res, 200, desk());
    if (url.pathname === '/api/signals') return send(res, 200, { signals: signals.filter(sigOn).sort((x, y) => y.t - x.t).map(slimSig) });
    if (url.pathname === '/api/market') { const p = marketPayload(url.searchParams.get('sym') || 'EURUSD', url.searchParams.get('tf') || '5m'); return p ? send(res, 200, p) : send(res, 404, { error: 'unknown market' }); }
    if (url.pathname === '/api/prices') { const o = {}; for (const a of ON()) { const p = F.live[a.sym]; if (p) o[a.sym] = [p.price, p.ref ? +((p.price / p.ref - 1) * 100).toFixed(2) : null, F.isLive(a) ? 1 : 0, p.at]; } return send(res, 200, { now: Date.now(), p: o }); }
    if (url.pathname === '/api/news') return send(res, 200, newsPayload());
    if (url.pathname === '/api/forming') return send(res, 200, formingPayload());
    if (url.pathname === '/api/alchemist') return send(res, 200, alchemistPayload());
    if (url.pathname === '/api/fvg') return send(res, 200, fvgPayload());
    if (url.pathname === '/api/reversals') return send(res, 200, reversalPayload());
    if (url.pathname === '/api/topdown') return send(res, 200, tdPayload());
    if (req.method === 'POST') {
      const body = await readBody(req);
      if (url.pathname === '/api/settings') {
        const BTK = ['alcSignals', 'alcK', 'alcGrades', 'alcSnrMin', 'slMinH1', 'qHwOnly', 'allAgents', 'qMinAll', 'coolReset', 'coolMin', 'hwCls', 'hwSlCls', 'cryptoWeekend', 'mode', 'smcOn', 'hwTp', 'hwTp2', 'hwPart1', 'hwSl', 'hwRsiL', 'gateLevel', 'smcMin', 'trendOn', 'trendMin', 'hwOn', 'hwMin', 'engine', 'maxCostPct', 'synthSignals', 'qualityBar', 'aPlus', 'ictMin', 'dailyCap', 'maxOpen', 'guardAt', 'stMult', 'maxLossMkt', 'strictNews', 'guard', 'autoBE', 'alchemistLive', 'alchemistMin'], btBefore = JSON.stringify(BTK.map(k => settings[k]));
        const num = (k, lo, hi) => { if (body[k] != null && isFinite(+body[k])) settings[k] = Math.min(hi, Math.max(lo, +body[k])); };
        num('account', 100, 1e9); num('riskPct', 0.1, 5); num('qualityBar', 40, 100); if (body.qualityBar != null) settings.qMinAll = settings.qualityBar; num('aPlus', 50, 100); num('ictMin', 0, 7); num('dailyCap', 1, 20); num('maxOpen', 1, 50); num('guardAt', 40, 100); num('stMult', 1, 6); num('maxLossMkt', 0, 5); num('dayLossPct', 0, 20); num('maxCostPct', 1, 20); num('gateLevel', 1, 3);
        if (['sniper', 'classic'].includes(body.engine)) settings.engine = body.engine;
        const wasStrict = settings.strict;
        if (E.MODES[body.mode] && body.mode !== settings.mode) { Object.assign(settings, E.MODES[body.mode]); for (const k of ['smcOn', 'trendOn', 'hwOn', 'smcMin', 'trendMin', 'hwMin']) delete body[k]; }
        for (const g of ['smcMin', 'trendMin', 'hwMin']) if (['A+', 'B+'].includes(body[g])) settings[g] = body[g];
        for (const k of ['allAgents', 'strictNews', 'guard', 'autoBE', 'strict', 'synthSignals', 'trendOn', 'hwOn', 'smcOn', 'revOn', 'revAlerts', 'alchemistLive', 'alcSignals']) if (typeof body[k] === 'boolean') settings[k] = body[k];
        if ([3, 4].includes(+body.alchemistMin)) settings.alchemistMin = +body.alchemistMin; if ([0.1, 0.15, 0.2, 0.25, 0.33, 0.5, 1].includes(+body.alcK)) settings.alcK = +body.alcK; if ([2, 3].includes(+body.alcSnrMin)) settings.alcSnrMin = +body.alcSnrMin;
        if (Array.isArray(body.alcGrades) && body.alcGrades.length && body.alcGrades.every(g => g === 'A+' || g === 'B+')) settings.alcGrades = [...new Set(body.alcGrades)];
        const wasExit = settings.exitMode;
        if (['ladder', 'tp1', 'gb'].includes(body.exitMode)) settings.exitMode = body.exitMode;
        if (settings.exitMode !== wasExit) { signals = signals.filter(x => !x.bt); for (const k in S) S[k].btDone = false; say('SYS', settings.exitMode === 'gb' ? '📋 GB_FX board exits — TPs at 1/6, 1/3, 2/3 of the stop, 5m close-confirmed, SL never moves' : settings.exitMode === 'tp1' ? '🎯 HIGH WIN-RATE mode — whole position closes at TP1' : 'Ladder exits — 1/3 at TP1, TP2, TP3', null, 'ok'); }
        if (settings.strict !== wasStrict) {   // re-run the history test under the new rules
          signals = signals.filter(x => !x.bt); for (const k in S) S[k].btDone = false;
          say('SYS', settings.strict ? '🔒 EXTREME STRICT ON — only A+ and very strong SMC B+ signals · max ' + settings.dailyCap + ' per market per day' : 'Extreme strict OFF — A+, B+ and B grades publish', null, 'ok');
        }
        if (Array.isArray(body.alertGrades)) settings.alertGrades = body.alertGrades.filter(g => ['A+', 'B+', 'B'].includes(g));
        if (JSON.stringify(BTK.map(k => settings[k])) !== btBefore) { signals = signals.filter(x => !x.bt); for (const k in S) S[k].btDone = false; say('SYS', 'Rules changed — re-running the history test (about 1 minute)', null, 'ok'); }
        fvgLock(); save('settings.json', settings); say('SYS', 'Settings saved · risk ' + settings.riskPct + '% · quality bar ' + settings.qualityBar + ' · A+ ' + settings.aPlus, null, 'ok');
        return send(res, 200, settings);
      }
      if (url.pathname === '/api/markets') {   // Markets dashboard: switch whole classes on/off
        const c = String(body.cls || ''); if (!CLASSES.includes(c)) return send(res, 400, { error: 'unknown class' });
        const want = body.on == null ? F.off.has(c) : !!body.on;
        if (want) F.off.delete(c); else F.off.add(c);
        settings.classesOff = [...F.off]; save('settings.json', settings);
        const list = MARKETS.filter(a => a.cls === c);
        if (want) {
          if (list.some(a => a.src === 'deriv')) F.deriv.connect();
          say('SYS', `✅ ${c.toUpperCase()} switched ON — ${list.length} markets loading`, null, 'ok');
          setTimeout(() => pool(list, 4, async a => { const st = S[a.sym]; await refresh(st, { m5: true, htf: true }); if (st.m5) { analyse(st, false); if (!st.joined) { st.joined = true; } } }), list.some(a => a.src === 'deriv') ? 2500 : 10);
        } else {
          if (!F.deriv.enabled()) F.deriv.disconnect();
          say('SYS', `⏸ ${c.toUpperCase()} switched OFF — no feeds, no signals (re-enable in More › Markets)`, null, 'ok');
        }
        return send(res, 200, { classesOff: settings.classesOff });
      }
      if (url.pathname === '/api/restore') {   // phone sends back its signed copy of the live record after a server restart
        const have = new Set(signals.map(s => s.id)); let n = 0;
        for (const s of (Array.isArray(body.signals) ? body.signals : []).slice(0, 80)) {
          if (!s || typeof s !== 'object' || s.bt || !s.id || have.has(s.id) || !BY[s.sym] || s.bk !== bkSig(s)) continue;
          const { bk, ...rest } = s; signals.push(rest); have.add(s.id); n++;
        }
        if (n) { signals.sort((x, y) => x.t - y.t); saveSignals(); say('SYS', `♻ restored ${n} live signal(s) from a phone backup`, null, 'ok'); }
        return send(res, 200, { ok: true, restored: n });
      }
      if (url.pathname === '/api/star') { const s = String(body.sym || ''); if (BY[s]) { starred.has(s) ? starred.delete(s) : starred.add(s); save('starred.json', [...starred]); } return send(res, 200, { starred: [...starred] }); }
      if (url.pathname === '/api/scanall') { scanAll = !scanAll; say('SYS', 'Scan all ' + (scanAll ? 'ON' : 'OFF (starred markets only)'), null, 'ok'); return send(res, 200, { scanAll }); }
      if (url.pathname === '/api/retry') {
        say('SYS', 'Retry live: reconnecting feeds and reloading markets with no data…');
        F.deriv.connect();
        pool(ON().filter(a => S[a.sym].err || !S[a.sym].m5), 6, async a => { await refresh(S[a.sym], { m5: true, htf: true }); analyse(S[a.sym], false); });
        return send(res, 200, { ok: true });
      }
      const sig = body.id && signals.find(s => s.id === body.id && !s.bt);
      if (url.pathname === '/api/signal/be') {
        return send(res, 400, { error: 'stop-loss is locked — it is never moved' });
        sig.sl = sig.entry; sig.be = true; saveSignals(); say('A2', `${sig.sym} stop moved to break-even @ ${sig.entry.toFixed(sig.dp)} (manual)`, sig.sym, 'ok');
        return send(res, 200, sig);
      }
      if (url.pathname === '/api/signal/close') {
        if (!sig || !isOpen(sig)) return send(res, 400, { error: 'no open position' });
        const px = priceOf(sig.sym), d = sig.d, ptsOf = x => (x - sig.entry) * d / sig.pt;
        let pts = 0; sig.tpHit.forEach((h, i) => { pts += (1 / 3) * (h ? ptsOf(sig.tps[i]) : ptsOf(px)); });
        sig.pts = Math.round(pts * 10) / 10; sig.pnl = Math.round(sig.lots * pts * sig.usdPt * 100) / 100;
        sig.status = 'CLOSED'; sig.exitPx = px; sig.exitWhy = 'closed manually'; sig.closed = Date.now(); saveSignals();
        say('A2', `${sig.sym} ${sig.side} closed manually @ ${px.toFixed(sig.dp)} · ${sig.pts} ${sig.unit}`, sig.sym, 'ok');
        return send(res, 200, sig);
      }
      if (url.pathname === '/api/hello') {
        let isOwner = false;
        if (body.okey) {   // the owner's phone quietly re-registers for owner alerts (server updates wipe the list)
          const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(), t = tries[ip] = tries[ip] && Date.now() - tries[ip].at < 15 * 60e3 ? tries[ip] : { n: 0, at: Date.now() };
          if (t.n < 8 && ownerOk(body.okey)) { isOwner = true; owner.topic = ownerTopic(body.okey); body.owner = true; if (typeof body.endpoint === 'string' && /^https:\/\//.test(body.endpoint) && !owner.endpoints.includes(body.endpoint)) { owner.endpoints.push(body.endpoint); owner.endpoints = owner.endpoints.slice(-10); } }
          else { t.n++; body.owner = false; }
        } else body.owner = false;
        if (isOwner && typeof body.ctBk === 'string') CT.restore(body.ctBk, body.okey);
        const d = deviceHello(body); return send(res, 200, { ok: !!d, owner: isOwner, ctBk: isOwner ? CT.backupBlob(body.okey) : undefined });
      }
      if (url.pathname.startsWith('/api/owner/')) {
        const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(), t = tries[ip] = tries[ip] && Date.now() - tries[ip].at < 15 * 60e3 ? tries[ip] : { n: 0, at: Date.now() };
        if (t.n >= 8) return send(res, 429, { error: 'Too many wrong keys — wait 15 minutes' });
        if (!ownerOk(body.key)) { t.n++; return send(res, 403, { error: 'Wrong owner key' }); }
        t.n = 0; owner.topic = ownerTopic(body.key);
        if (body.endpoint && typeof body.endpoint === 'string' && /^https:\/\//.test(body.endpoint) && !owner.endpoints.includes(body.endpoint)) { owner.endpoints.push(body.endpoint); owner.endpoints = owner.endpoints.slice(-5); }
        if (body.did && devices[body.did]) devices[body.did].owner = true;
        if (url.pathname.startsWith('/api/owner/ctrader')) { saveDev(); return send(res, 200, { ct: await CT.ownerApi(url.pathname, body, body.key, originOf(req)) }); }
        if (url.pathname === '/api/owner/members') {   // v1.5 access codes
          let r = {}; try { r = MB.ownerOp(String(body.op || 'list'), body); } catch (e) { r = { error: e.message }; }
          if (r.deleted) { const c = MCT.get(r.deleted); if (c) { c.destroy(true); MCT.delete(r.deleted); } }
          return send(res, 200, { ...r, members: MB.list().map(x => { const c = MCT.get(x.id); return { ...x, ct: c ? c.brief() : null }; }), feats: MB.FEATS, defFeats: MB.defFeats() });
        }
        if (url.pathname === '/api/owner/formlog') { let err = null; try { FL.ownerOp(body); } catch (e) { err = e.message; } return send(res, 200, { fl: FL.payload(CT.formTrades()), error: err || undefined }); }
        if (url.pathname === '/api/owner/settings') { if (typeof body.notifyNew === 'boolean') owner.notifyNew = body.notifyNew; if (typeof body.notifyAlerts === 'boolean') owner.notifyAlerts = body.notifyAlerts; }
        if (url.pathname === '/api/owner/test') { const r = await Push.sendOwner({ title: '👑 Owner alerts are working', body: 'You will be notified here when a new device connects to Sentinel FX Prime.', tag: 'crown' }, owner.endpoints, owner.topic); saveDev(); return send(res, 200, r); }
        if (url.pathname === '/api/owner/forget') { owner.endpoints = owner.endpoints.filter(e => e !== body.endpoint); }
        saveDev(); return send(res, 200, { ...ownerPayload(), ct: CT.status(body.key), fl: FL.payload(CT.formTrades()) });
      }
      if (url.pathname === '/api/push/subscribe') { Push.subscribe(body); return send(res, 200, { ok: true, phones: Push.count() }); }
      if (url.pathname === '/api/push/unsubscribe') { Push.unsubscribe(body); MB.dropEndpoint(body.endpoint); return send(res, 200, { ok: true }); }
      if (url.pathname === '/api/push/test') { const dl = Math.min(60, Math.max(0, +body.delay || 0)); if (dl) { setTimeout(() => Push.sendAll({ test: true, bg: true, id: 'test-' + Date.now() }).catch(() => {}), dl * 1000); return send(res, 200, { ok: true, delay: dl, phones: Push.count() }); } return send(res, 200, await Push.sendAll({ test: true, id: 'test-' + Date.now() })); }
    }
    if (url.pathname === '/api/push/key') return send(res, 200, { key: Push.publicKey(), phones: Push.count() });
    if (url.pathname === '/api/push/latest') return send(res, 200, Push.getLatest() || {});
    if (url.pathname === '/api/alerts') { const since = +url.searchParams.get('since') || 0; return send(res, 200, { now: Date.now(), strict: !!settings.strict, grades: settings.alertGrades, items: since ? Push.since(since) : [] }); }
    // in-app video tutorial: streamed with seeking (Range) support; the file sits next to server.js (repo root on Render)
    if (url.pathname === '/tutorial.mp4') {
      const vf = [path.join(__dirname, 'tutorial.mp4'), path.join(__dirname, '..', 'tutorial.mp4'), path.join(__dirname, 'public', 'tutorial.mp4')].find(x => fs.existsSync(x));
      if (!vf) { res.writeHead(302, { Location: 'https://raw.githubusercontent.com/chukwujohnukpabi-source/Super-sixs/main/tutorial.mp4' }); return res.end(); }
      const size = fs.statSync(vf).size, rg = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
      const h = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=86400' };
      if (rg) {
        let a = rg[1] === '' ? Math.max(0, size - (+rg[2] || 0)) : +rg[1], b = rg[1] !== '' && rg[2] !== '' ? Math.min(+rg[2], size - 1) : size - 1;
        if (a >= size || a > b) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); return res.end(); }
        res.writeHead(206, { ...h, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': b - a + 1 });
        return req.method === 'HEAD' ? res.end() : fs.createReadStream(vf, { start: a, end: b }).pipe(res);
      }
      res.writeHead(200, { ...h, 'Content-Length': size });
      return req.method === 'HEAD' ? res.end() : fs.createReadStream(vf).pipe(res);
    }
    // static
    let f = url.pathname === '/' ? '/index.html' : /^\/(download|get|install)\/?$/i.test(url.pathname) ? '/download.html' : url.pathname;
    f = path.join(__dirname, 'public', path.normalize(f).replace(/^(\.\.[/\\])+/, ''));
    if (!f.startsWith(path.join(__dirname, 'public'))) return send(res, 403, 'forbidden', 'text/plain');
    if (/\.apk$/.test(f)) res.setHeader('Content-Disposition', 'attachment; filename="' + path.basename(f) + '"');
    fs.readFile(f, (err, buf) => { if (err) return send(res, 404, 'not found', 'text/plain'); send(res, 200, buf, MIME[path.extname(f)] || 'application/octet-stream'); });
  } catch (e) { console.error(e); send(res, 500, { error: e.message }); }
});
server.listen(PORT, process.env.IP || '0.0.0.0', () => { console.log(`SENTINEL FX PRIME desk on http://${process.env.IP || '0.0.0.0'}:${PORT}`); boot(); });

// keep the free host awake (Render spins down after 15 idle minutes)
const SELF_URL = (process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_URL || '').replace(/\/+$/, '');
if (SELF_URL) setInterval(() => fetch(SELF_URL + '/api/health').catch(() => {}), 10 * 60e3);
process.on('unhandledRejection', e => console.error('unhandled', e && e.message));
process.on('uncaughtException', e => console.error('uncaught', e && e.message));
