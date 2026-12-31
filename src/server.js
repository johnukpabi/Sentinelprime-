// SENTINEL FX PRIME by Greg Ballerz (GB_FX) — 4-agent signal desk server (28 forex pairs + gold + silver, OANDA).
const http = require('http'), fs = require('fs'), path = require('path');
try { const _otf = path.join(__dirname, 'data', 'oanda-token.txt'); if (fs.existsSync(_otf)) { const _ot = fs.readFileSync(_otf, 'utf8').trim(); if (_ot) { process.env.OANDA_API_TOKEN = _ot; if (!process.env.OANDA_ENV) process.env.OANDA_ENV = 'practice'; } } } catch (_e) {} /* v2.2.89 OANDA token file override: the panel-env token returned HTTP 401 on Dec19 (OBSIDIAN98 dead + Top-Down down to BTC/ETH only); data/oanda-token.txt (owner's fresh practice token) wins over env; token file is the practice token, so it defaults OANDA_ENV=practice when unset */
try { const _oe = String(process.env.OANDA_ENV || '').replace(/["'\s]/g, '').toLowerCase(); process.env.OANDA_ENV = _oe === 'live' ? 'live' : 'practice'; if (process.env.OANDA_API_TOKEN) process.env.OANDA_API_TOKEN = String(process.env.OANDA_API_TOKEN).trim().replace(/^["']+|["']+$/g, ''); } catch (_e) {} /* v2.3.61 OANDA env normalize: desks disagreed on the unset default (d98/feeds/m98/flow = live, ocandles/trend98 = practice) — owner token is practice-type, so default practice unless explicitly live; strip quotes/spaces a panel value may carry */
/* v2.0.82 Alwaysdata fix: the launcher's 120 MB heap was too small, so the app re-launched itself with a roomier one.
   v2.1.40 tried to size that heap from the box (cgroup) — but this host has NO cgroup and NO ulimit: it reports the
   shared machine's memory (128,664 MB), so the heap came out at the 224 MB ceiling and the child died near 200 MB,
   before its own 205 MB guard could fire. That is the real shape of the crash loop.
   v2.1.41 JOHN (2026-12-09) — ONE PROCESS, SIZED FROM THE PLAN:
     · The size comes from SERVER_MEMORY (the plan, set in the site panel), never from the shared machine.
     · The app stays in the process the launcher already started. Its 160 MB heap is the right size for a 256 MB
       plan; a second copy of the app (≈60 MB) sitting next to it was memory the box could not spare.
     · The garbage-collector nudge keeps working (gc was already exposed in v2.1.37) — but note rss minus heap is
       mostly buffers and native memory, which a V8 collection cannot give back, so this is a helper, not the cure.
     · The guard now hands over at 76% of the plan (195 MB on 256 MB), leaving room for the last second. */
const BOXMB = (() => {
  const e = +process.env.SERVER_MEMORY; if (e > 0) return e;
  for (const f of ['/sys/fs/cgroup/memory.max', '/sys/fs/cgroup/memory/memory.limit_in_bytes']) {
    try { const v = +fs.readFileSync(f, 'utf8').trim(); if (v > 0 && v < 1e13) return v / 1048576; } catch (e) { }
  }
  return 0;
})();
/* 2.1.51: this must be read AFTER the limit is raised below, so the log tells the truth on every host. */
let HEAPCAP = 0;
const capMB = () => { try { return Math.round(require('v8').getHeapStatistics().heap_size_limit / 1048576); } catch (e) { return 0; } };
/* This host cannot report its own limit (no cgroup, no ulimit): it shows the shared machine's 128 GB. The plan here is
   256 MB, so when the size is unreadable we use the plan we know instead of a number that is 500x too big. */
/* 2.1.50/2.1.53: when the box cannot report its size we assume the 256 MB plan — the answer this host has trusted since
   v1.9.x. We do NOT guess from os.totalmem: this host reports the shared machine's 128 GB, which would quietly raise the
   guard to 349 MB and switch the two desks back on. A reading above 8 GB is treated as "not our box". */
const _rpm = BOXMB > 0 ? Math.round(BOXMB) : (() => {
  /* v2.2.06: this host cannot report a limit; size the plan from real memory instead of a 256 MB guess */
  try { const f = require('fs'); if (f.existsSync('/proc/meminfo')) {
    const mm = /MemAvailable:\s+(\d+) kB/.exec(f.readFileSync('/proc/meminfo', 'utf8'));
    if (mm && +mm[1] > 0) return Math.min(1024, Math.max(256, Math.floor(+mm[1] / 1024))); } } catch (e) { }
  return 256; })();
const PLANMB = _rpm > 8192 ? 256 : _rpm;
const KNOWNMB = BOXMB > 0 && BOXMB <= 8192 ? Math.round(BOXMB) : 256;   /* 2.1.53: the size the box really reported, or the plan */
if (!process.env.PRIME_HEAP_OK) {
  process.env.PRIME_HEAP_OK = '1'; process.env.PRIME_SPLIT = '0';   /* one process, always */
  try { require('v8').setFlagsFromString('--expose_gc'); global.gc = require('vm').runInNewContext('gc'); } catch (e) { }
  console.log('[MEM] plan ' + PLANMB + ' MB' + (BOXMB > 0 ? '' : ' (host cannot report it — using the plan)') + ' · heap cap ' + capMB() + ' MB · one process · gc ' + (typeof global.gc === 'function' ? 'on' : 'off'));
}

const PRIME_LITE = process.env.PRIME_LITE === '1' || (process.env.PRIME_LITE !== '0' && !!(process.env.P_SERVER_UUID || process.env.SERVER_PORT));   /* v1.9.69 free backup host (Wispbyte / SillyDev): keep CPU low */
/* 2.1.51 Wispbyte: the '≥400 MB host → re-launch Prime as a child' desk is GONE. It was already dead here (the heap
   fix above sets PRIME_SPLIT=0), but on a panel host it is what produced MODULE_NOT_FOUND '/home/container/prime.js'
   and a restart every 20 s. Prime now always runs as ONE process — the heap is chosen by the start command instead,
   on Wispbyte: node --max-old-space-size=384 prime.js. No self-relaunch = nothing left to crash-loop. */
/* v2.0.26 owner Nov 29 (screenshot): remove ONLY Liquidity · Prime Plus · X90 ALL+ · 90 LAB · AI LAB · Nine Agents · Order Flow · FVG · Order Blocks (v2.0.25 had switched off too much).
   Kept: main signals, Forming, cTrader, John, members, News, 🏆 Super, 🎯 Sniper X 90 + Top-Down, 🏦 Wall Street (+ Lab), 🏦 PRIME X II zones, 🖤 Obsidian 98, PRIME X, Gap Sniper.
   Nothing is deleted: to bring one back set its env to 0 (e.g. X90E_OFF=0) or remove it from this list. */
/* v2.1.48 JOHN — the note above has always said to remove X90 ALL+ and 90 LAB, but this list never contained them, so
   both kept running. X90 ALL+ is the single heaviest thing on the box: its first scan loads 32 markets and needs
   ~45 MB, and on the free 256 MB plan the app already idles at ~200 MB (measured live 22:08 → 255 MB → hand-over).
   So on THIS box it now obeys the owner's note. It is paper-only (no orders, no cTrader), nothing is deleted: set
   X90E_OFF=0 to bring it back the moment the site is on a bigger plan. 90 LAB stays on (16 markets, light). */
const FOLDERS_OFF = ['SP', 'LIQ', 'FVGX', 'OB', 'AIL', 'OF', 'PLUS'];
for (const k of FOLDERS_OFF) { const v = process.env[k + '_OFF']; if (v == null || v === '') process.env[k + '_OFF'] = '1'; else if (v === '0') delete process.env[k + '_OFF']; }
/* v2.1.48: X90 ALL+ off on the free 256 MB plan (owner's v2.0.26 note + a measured ~45 MB first scan). X90E_OFF=0 overrides. */
if (PLANMB < 400 && process.env.X90E_OFF == null) process.env.X90E_OFF = '1';
if (PRIME_LITE && process.env.X90E_OFF !== '0') process.env.X90E_OFF = '1'; /* v2.3.62 CPU lockout fix (lockout 2026-12-26 07:58): PLANMB is guessed from /proc/meminfo on the shared Wispbyte host and can exceed 400, defeating the auto-off above, so X90E still started (heaviest desk, 32-market first scan) and the box was stopped 4x in 24h. On the free LITE host X90E stays folded unless the owner explicitly sets X90E_OFF=0 */   /* v2.2.07b: the enforced plan, not the 256 MB guess */   /* v2.1.50: only off on a box this small */
/* v2.1.49: Top-Down is off by default on the free plan for the same reason — it loads 32 markets (4H+1H+15m) in one
   go and measured 227 -> 241 MB in a single minute. TD_OFF=0 brings it back on a bigger plan. It is analysis only, never trades. */
if (KNOWNMB < 400 && process.env.TD_OFF == null) process.env.TD_OFF = '0';   /* v2.2.86 owner: the TOP-DOWN table must run — v2.1.50 switched it off on this plan and the Sniper X90 page froze on09 Dec; td/desk.js is slimmed (fewer bars · gc) to fit */
if (PRIME_LITE) { process.env.PRIME_LITE = '1'; if (process.env.SP_OFF == null) process.env.SP_OFF = '1'; console.log('[LITE] free backup host: light mode on (slower price polls, slower live rotation, Nine Agents desk runs on the main host only)'); }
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
const PR = require('./lib/prime-route');
const FLOWM = require('./lib/flow');   // v1.6.5 FLOW agent · money flow (display only)   // SENTINEL FX PRIME: REVERSION family + HTF agent
const FR = require('./lib/fvg-route');   // SENTINEL METALS (Nov 8): signals run strictly on FVG / iFVG + Risk Guardian + News Shield   // ALCHEMIST signal family (own signals, own book, own gate — approved Nov 6)   // Agent 8 · top-level · shadow unless settings.alchemistLive

const PORT = (process.env.PORT && +process.env.PORT > 0 ? +process.env.PORT : 0) || (process.env.SERVER_PORT && +process.env.SERVER_PORT > 0 ? +process.env.SERVER_PORT : 0) || 3000;   /* 2.1.51: Pterodactyl allocates SERVER_PORT */
const STARTED = Date.now();
const DATA = process.env.DATA_DIR || path.join(__dirname, 'data');   /* owner Dec27: subscribers were asked for password again after every deploy — Railway's disk is wiped per deploy, so logins/settings saved in src/data vanished. DATA_DIR can point at a persistent volume; boot seeds missing files only, never overwrites */
fs.mkdirSync(DATA, { recursive: true });
try { const SNAP = path.join(__dirname, 'data'); if (path.resolve(DATA) !== path.resolve(SNAP)) { (function walk(d, r) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const rel = r ? r + '/' + e.name : e.name, dst = path.join(DATA, rel); if (e.isDirectory()) { fs.mkdirSync(dst, { recursive: true }); walk(path.join(d, e.name), rel); } else if (!fs.existsSync(dst)) fs.copyFileSync(path.join(d, e.name), dst); } })(SNAP, ''); } } catch (e) { console.error('data seed', e.message); }
const SESS_ENV = process.env.SESS_SECRET || process.env.SESSION_SECRET || '';   /* signed stay-signed-in cookie secret (env survives deploys, disk does not) */
const SESS_SECRET = SESS_ENV || (process.env.ASSISTANT_CODE ? 'sfx-sess:' + process.env.ASSISTANT_CODE : '') || (process.env.OANDA_API_TOKEN ? 'sfx-sess-oanda:' + process.env.OANDA_API_TOKEN : '');
const SESS_ON = !!SESS_SECRET;
const SESS_SRC = SESS_ENV ? 'env' : process.env.ASSISTANT_CODE ? 'assistant' : process.env.OANDA_API_TOKEN ? 'oanda' : 'off';   /* health-only source label, never the secret */
if (!SESS_ON) console.log('[SESS] no SESSION_SECRET/ASSISTANT_CODE/OANDA token on this host - stay-signed-in cookies are OFF until the owner sets SESSION_SECRET in Railway Variables');
const load = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')); } catch { return d; } };
const save = (f, v) => { try { fs.writeFileSync(path.join(DATA, f), JSON.stringify(v)); } catch (e) { console.error('save', f, e.message); } };

let settings = { ...E.DEFAULTS, alertGrades: ['A+', 'B+'], ...load('settings.json', {}) };
// v1.5.9 QUALITY PASS MARK (owner Nov 11: "A signal should pass quality score before being released"). A Prime signal is published
// (app, push alerts, owner + member cTrader copies) only when its Prime Quality (4 agents x 25) reaches the pass mark. 0 = off.
// Default OFF (owner: "Put back the 69 a month"). The owner changes it in Owner panel → Quality pass mark. 2-year OANDA test (spread included): off ≈ 69/month 93.8% −7.2R ·
// 85+ ≈ 11/month 95.9% +6.9R · 90+ ≈ 6.5/month 98.5% +7.1R. Agents, stop, TP1 and caps are unchanged.
const PQ_MARKS = [0, 60, 65, 70, 75, 80, 85, 90, 95];
if (settings.primeQMin == null || !PQ_MARKS.includes(+settings.primeQMin)) settings.primeQMin = 0;   // owner Nov 11: "Put back the 69 a month" → pass mark OFF by default (every 4-agent signal released)
const pqFail = r => { const m = +settings.primeQMin || 0; if (!m) return null; const q = r && r.pq && r.pq.q != null ? +r.pq.q : null;
  return q == null ? `Prime Quality not available — pass mark ${m}` : q < m ? `Prime Quality ${Math.round(q)}/100 is under the ${m} pass mark` : null; };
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
if ((settings.v || 1) < 17) {   // v17 (v1.8.7): oil added by the owner — make sure the Energy class is on
  settings.classesOff = settings.classesOff.filter(c => c !== 'energy'); settings.v = 17;
}
if ((settings.v || 1) < 18) {   // v18 (v1.9.25): owner "I need synthetics added also" — Deriv synthetics back for watch + charts; signals stay OFF (no tested edge)
  settings.classesOff = settings.classesOff.filter(c => c !== 'synthetic'); settings.synthSignals = false; settings.v = 18;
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
const RNG = a => a.cls === 'synthetic' && settings.synthSignals !== true;
const synWant = a => !RNG(a) || Date.now() - ((S[a.sym] && S[a.sym].wantAt) || 0) < 15 * 60e3;   // v1.9.25 memory   // v1.9.25 synthetics: watch + charts only — no signal, plan, Plus or history test
let signals = load('signals.json', []).filter(s => !s.bt && BY[s.sym]);   // markets that were removed (e.g. platinum, palladium, copper) are dropped      // history test is re-run on every boot
let revSignals = load('rev-signals.json', []).filter(s => !s.bt && BY[s.sym]);
let tdSignals = load('td-signals.json', []).filter(s => !s.bt && BY[s.sym]);   // TOP-DOWN lane (TEST): own list + own stats, never mixed with the desk   // REVERSAL tab: separate list + own stats (never mixed with the main desk)
Push.init(DATA);

const S = {};   // sym -> series/state
for (const a of MARKETS) S[a.sym] = { a, m5: null, h1: null, h4: null, m5At: 0, htfAt: 0, err: null, tries: 0, snap: null, ov: null, lastEval: 0, btDone: false, joined: false };
const FLOW = FLOWM({ MARKETS, S, F, load, save, log: m => console.log(m), E, getNews: () => news }); FLOW.start();   // v1.6.5: CFTC big money + OANDA crowd + OKX dollars + candle pressure
// Display-only forming-plan lock: levels refresh at a 15m boundary, never sooner than 15m after display/first appearance.
const FORM_PLAN_LOCK_MS = 15 * 60e3, FORM_PLAN_HOLD_MS = 60 * 60e3;   // v1.9.52: plan levels held 1 hour (re-priced only at a 15m close after the hour)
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
    if (FR.fvgGate(P, r, ctx).length || pqFail(r)) continue;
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
  signals.push(s); saveSignals(); e98Hook('PRIME', { id: s.id, sym: s.sym, d: s.d, entry: s.entry, sl: s.sl, tp: s.tps && s.tps[s.tps.length - 1], dp: a.dp });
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
  if (!RNG(a) && settings.revOn !== false && closedScan && barT > (st.revEval || 0) && F.isLive(a) && Date.now() - (barT + F.TF.m5) < (6 + (a.delay || 0) + 2) * 60e3) {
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
const OWNER_HASH = process.env.OWNER_KEY_HASH || settings.ownerKeyHash || '6fc3692bf439a60997fd8455f62a4f42f454b389d2d30488cf1f28e9c27e810f';   /* v2.0.83: file-based hash so the key can be rotated without the Alwaysdata UI */   // scrypt (salted, slow) fingerprint — the key itself is never in the code
const crypto = require('crypto');
let devices = load('devices.json', {}), owner = load('owner.json', { endpoints: [], topic: null, notifyNew: true, notifyAlerts: true, events: [] });
/* v2.3.38 whose Anubis eye: John's phones (the ones carrying owner alerts) share the main eye (null); any other phone on the owner panel gets its own */
if (!owner.mainSet2112) { owner.mainSet2112 = 1; owner.mainDids = ['dmxet5oy1puc12yy5']; }
if (!owner.odevFix2112) { owner.odevFix2112 = 1; owner.odevSet = 0; }
/* Remove the one-off build-browser entry left by the old weak device-id scheme. It was never a John device. */
if (!owner.odevEnrollMigration2363) { owner.odevEnrollMigration2363 = 1; owner.mainDids = (owner.mainDids || []).filter(d => d !== 'darenaagent0001'); try { save('owner.json', owner); } catch (e) {} }
/* OWNER DEVICE ENROLLMENT v2.3.63
   A browser's local device id is public/client-controlled and is therefore never an authenticator.
   Existing owner devices keep their signed HttpOnly sfx_odev cookie. A new device must receive a short-lived,
   one-use enrolment link from one of those already-signed devices and then enter the owner key itself. */
const ODEV = 'sfx_odev', OENROLL = 'sfx_oen', OENROLL_TTL = 10 * 60e3;
const ownDid = x => String(x || '').replace(/[^a-z0-9-]/gi, '').slice(0, 40);
const odevSig = d => require('crypto').createHmac('sha256', 'odev|' + ownerHashNow()).update(String(d)).digest('hex').slice(0, 32);
const odevOk = req => { const v = cookieOf(req, ODEV), i = v.lastIndexOf('.'); if (i < 1) return false; const d = v.slice(0, i); return v.slice(i + 1) === odevSig(d) && (owner.mainDids || []).includes(d); };
const odevCk = did => `${ODEV}=${encodeURIComponent(did + '.' + odevSig(did))}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax`;
const oenrollCk = tok => `${OENROLL}=${encodeURIComponent(tok)}; Path=/; Max-Age=${Math.ceil(OENROLL_TTL / 1000)}; HttpOnly; SameSite=Lax`;
const oenrollClear = () => `${OENROLL}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`;
const ODEV_NO = '🔒 This device is not enrolled for owner access. On an owner phone already signed in, open Owner panel → Alerts → Add owner device, then open the one-use link here and enter the owner password.';
function ownerTried(did, req, how) { try { const ip = realIp(req), d = devices[did] || {};
  owner.tried = [{ did: String(did || '').slice(0, 40), ip, os: d.os || '', kind: d.kind || '', how, at: Date.now() }, ...(owner.tried || []).filter(x => x.did !== did)].slice(0, 30); saveDev(); } catch (e) { } }
function anbBy(did, req) { let d = String(did || '').replace(/[^a-z0-9]/gi, '').slice(0, 40); const M = owner.mainDids || [];
  if (!d && req) { const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(); if (ip) d = 'ip' + require('crypto').createHash('sha1').update(ip).digest('hex').slice(0, 14); }
  if (!d || M.includes(d)) return null; return d; }
let devSaveT = null; const saveDev = () => { clearTimeout(devSaveT); devSaveT = setTimeout(() => { save('devices.json', devices); save('owner.json', owner); }, 1500); };
const oenrollHash = tok => crypto.createHash('sha256').update(String(tok)).digest('hex');
function pruneOwnerEnroll(now) { now = now || Date.now(); const a = Array.isArray(owner.enrollTokens) ? owner.enrollTokens : []; owner.enrollTokens = a.filter(x => x && x.h && x.exp > now && !x.used); return owner.enrollTokens; }
function createOwnerEnroll(req) { const now = Date.now(), a = pruneOwnerEnroll(now); const tok = crypto.randomBytes(32).toString('base64url');
  a.push({ h: oenrollHash(tok), exp: now + OENROLL_TTL, at: now }); owner.enrollTokens = a.slice(-4); saveDev();
  return { url: originOf(req) + '/?owner-device-enroll=' + encodeURIComponent(tok), exp: now + OENROLL_TTL };
}
function acceptOwnerEnroll(req, res, url) { const tok = String(url.searchParams.get('owner-device-enroll') || ''); if (!tok) return false;
  const now = Date.now(), a = pruneOwnerEnroll(now), hit = a.find(x => x.h === oenrollHash(tok)); if (!hit) { send(res, 410, { error: 'This owner-device link expired or has already been used. Make a new one on an enrolled owner device.' }); return true; }
  owner.enrollTokens = a; saveDev(); res.writeHead(302, { Location: '/?owner-device=1', 'Cache-Control': 'no-store', 'Set-Cookie': oenrollCk(tok) }); res.end(); return true;
}
function redeemOwnerEnroll(req, did) { did = ownDid(did); if (!did) return false; if (!owner.odevSet) { const known0 = new Set(owner.mainDids || []); if (!known0.has(did) && known0.size >= 8) return false; known0.add(did); owner.mainDids = [...known0]; owner.odevSet = 1; saveDev(); return true; } /* v2.3.64 fresh-server first-device bootstrap (owner order Dec26, Railway domain migration): callers reach redeem only after ownerOk(password) passed, and odevSet=0 means no device has ever enrolled on THIS install — enroll once instead of deadlocking a migrated domain behind an enroll link only the old server can mint */ const tok = cookieOf(req, OENROLL); if (!tok) return false;
  const now = Date.now(), a = pruneOwnerEnroll(now), hit = a.find(x => x.h === oenrollHash(tok)); if (!hit) return false;
  const known = new Set(owner.mainDids || []); if (!known.has(did) && known.size >= 8) return false;
  known.add(did); owner.mainDids = [...known]; owner.odevSet = 1; owner.enrollTokens = a.filter(x => x !== hit); saveDev(); return true;
}
const OWNER_SALT = 'sfx-owner-v26|gbfx', SCRYPT = { N: 1 << 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const okCache = new Map();   // remembers a key once verified so the 5-second refresh doesn't redo the slow check
/* v2.0.84 the owner key can now be CHANGED FROM THE OWNER PANEL — so it must be read live,
   never captured once at boot. Alwaysdata Environment still wins if it is set (that stays the escape hatch). */
const ownerHashNow = () => process.env.OWNER_KEY_HASH || settings.ownerKeyHash || '6fc3692bf439a60997fd8455f62a4f42f454b389d2d30488cf1f28e9c27e810f';
const ownerOk = k => {
  if (typeof k !== 'string') return false; k = k.trim().toUpperCase(); if (k.length < 6 || k.length > 64) return false;
  if (okCache.has(k)) return okCache.get(k);
  const kh = crypto.scryptSync(k, OWNER_SALT, 32, SCRYPT), ok = crypto.timingSafeEqual(kh, Buffer.from(ownerHashNow(), 'hex')) || OWNER_EXTRA.some(h => crypto.timingSafeEqual(kh, Buffer.from(h, 'hex')));
  if (ok) okCache.set(k, true); return ok;
};
const ownerHashOf = k => crypto.scryptSync(String(k).trim().toUpperCase(), OWNER_SALT, 32, SCRYPT).toString('hex');
const KEY_BAD = /[^A-Z0-9#@!$*_-]/;
/* v2.3.39 John Dec 21: "Use this as my new password … kept yours too" — his new owner password works alongside the original (both still owner-phone only) */
const OWNER_EXTRA = ['9943d2ea8e27ef688134f9c9da678063efc9586bd7ed2deeccfba917cf38faee'];
let topicMemo = null; const ownerTopic = k => topicMemo || (topicMemo = (typeof owner === 'object' && owner && owner.topic) || 'sfxp-' + crypto.scryptSync('fxprime-owner-topic|' + k.trim().toUpperCase(), OWNER_SALT, 16, SCRYPT).toString('hex').slice(0, 22));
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
const RV = require('./lib/reviews')({ dataDir: DATA });   /* v2.3.12 ⭐ real member reviews (owner approves) */
let RVW = null; function rvWin(s) { try { RVW = { at: Date.now(), sym: s.sym, side: s.side }; } catch (e) { } }   /* last real 98 TP hit → members are asked for a review */
const ACC = require('./lib/accounts').create({ dataDir: DATA });   /* v1.9.43 email + password accounts */
const MAIL = require('./lib/mailer').create({ dataDir: DATA, log: m => console.log(m) });
const JOHN = require('./lib/aibot').create({ load, save, log: m => console.log(m) });
/* v2.3.29 John · 🐐 OBSIDIAN 98 SCAN · G.O.A.T (owner) — every engine is read at scan time, so these are closures */
const OC = require('./lib/ocandles').make({ log: m => console.log(m) });   /* v2.3.38 ⚖️ Anubis sees every OANDA market */
/* v2.3.41 John: "clear the scans trades on Anubis — it starts keeping watch once they upload their own pictures". One-time clean start, old files kept in data/anubis-bak-2112/ */
(function anbClear2112() { const F = path.join(DATA, 'anubis-clear-2112.done'); if (fs.existsSync(F)) return; try {
  const B = path.join(DATA, 'anubis-bak-2112'); fs.mkdirSync(B, { recursive: true });
  for (const f of ['anubis-watch.json', 'anubis-alerts.json', 'anubis-trades.json', 'goat-hist.json']) { const src = path.join(DATA, f); try { if (fs.existsSync(src)) fs.copyFileSync(src, path.join(B, f)); } catch (e) { } fs.writeFileSync(src, '[]'); }
  const SH = path.join(DATA, 'anubis-shots'); try { for (const f of fs.readdirSync(SH)) { try { fs.renameSync(path.join(SH, f), path.join(B, f)); } catch (e) { } } } catch (e) { }
  fs.writeFileSync(F, String(Date.now())); console.log('[anubis] clean start — scans, trades, alerts and watches cleared (backup in anubis-bak-2112)');
} catch (e) { console.error('[anubis-clear]', e.message); } })();
const GOAT = require('./lib/goat').create({ councilFor: sym => anbCouncil(sym), dataDir: DATA, oc: OC, normSym: require('./lib/lotpro').normSym, BY, priceOf: s => { let p = null; try { p = BY[s] ? priceOf(s) : null; } catch (e) { } return p > 0 ? p : OC.px(s); },
  candles: (sym, slot) => {   /* v2.3.30 real candles of the uploaded timeframe for the X-RAY reader */
    if (slot === 'MN') return OC.get(sym, 'MN');   /* 🌕 the month, for every market */
    const st = S[sym]; if (!st) return OC.get(sym, slot); const m5 = st.m5 || [];
    if (slot === '5m') return m5;
    if (slot === '15m') return F.aggregate(m5, 900e3);
    if (slot === '30m') return F.aggregate(m5, 1800e3);
    if (slot === '1H') { const h = alcHist(st); return h ? h.h1 : (st.h1 || F.aggregate(m5, 3600e3)); }
    if (slot === '4H') return st.h4 && st.h4.length >= 60 ? st.h4 : (st.h1 ? F.aggregate(st.h1, 14400e3) : null);
    if (slot === 'D1') return st.d1;
    if (slot === 'W1') { const d = st.d1 || [], o = []; let cur = null; for (const c of d) { const k = Math.floor((c.t - 4 * 86400e3) / 604800e3); if (!cur || cur.k !== k) { cur = { k, t: c.t, o: c.o, h: c.h, l: c.l, c: c.c }; o.push(cur); } else { cur.h = Math.max(cur.h, c.h); cur.l = Math.min(cur.l, c.l); cur.c = c.c; } }
      if (o.length < 60) { let w = null; try { w = OC.get(sym, 'W1'); } catch (e) { } if (w && w.length >= 60) return w; }   /* 2.3.50 full scan: ETH's own feed has < 60 weeks → use OANDA weekly so Swing weighs it too */
      return o; }
    return null; },
  getO98: () => o98Forming(),
  oracleOne: sym => ORACLE ? ORACLE.analyseOne(sym) : null,
  newsCal: () => news.calendar || [],
  pushOwner: x => { try { if (x && x.by && /^v/.test(x.by)) { const vm = MB.all().find(q => 'v' + q.id === x.by); if (vm && (vm.endpoints || []).length) Push.sendTo({ tag: 'scales', p: 4, ...x }, vm.endpoints, null).catch(() => {}); try { Push.logOwn({ tag: 'scales', p: 4, ...x, forV: x.by }); } catch (e) { } return; }   /* v2.3.48 + the viewer's Android app checker (closed app → middle-screen card) — only THAT viewer sees it */
    if (x && x.by) return; /* a subscriber's own Anubis watch never rings John's phone */ Push.sendOwner({ tag: 'scales', p: 4, ...x }, owner.endpoints || [], owner.topic).catch(() => {}); } catch (e) { } },
  superRow: sym => { const p = SUPER.payload(true); return ((p && p.board) || []).find(b => b.sym === sym) || null; },
  sniperRow: sym => { const p = sniperPayload(true); return ((p && p.td && p.td.rows) || []).find(r => r.sym === sym) || null; },
  wsFor: sym => { if (!WSD) return null; const p = WSD.payload(true) || {}; return { open: (p.open || []).filter(x => x.sym === sym), forming: (p.forming || []).filter(x => x.sym === sym) }; },
  primeFor: sym => signals.filter(x => x.sym === sym && isOpen(x)).map(x => ({ side: x.side === 'BUY' || x.side === 1 ? 1 : -1, status: x.status })) });
const LOTPRO = require('./lib/lotpro').create({ dataDir: DATA, BY, liveOf: s => F.live[s], priceOf, usdPerPtLot, levels: (sym, side, entry) => {   /* v2.2.98 */
  const a = BY[sym]; if (!a) return null; const dp = a.dp;
  const sg = signals.filter(x => x.sym === sym && (!side || x.side === side) && isOpen(x) && Date.now() - x.t < 3 * 864e5).sort((x, y) => y.t - x.t)[0];
  if (!side) { if (sg) side = sg.side; else { const h0 = (S[sym] && S[sym].h1) || []; if (h0.length < 50) return null; const ema = (n) => { let k = 2 / (n + 1), e = h0[h0.length - 120 > 0 ? h0.length - 120 : 0].c; for (const b of h0.slice(-120)) e = b.c * k + e * (1 - k); return e; }; side = ema(20) >= ema(50) ? 'BUY' : 'SELL'; } }
  const d = side === 'SELL' ? -1 : 1;
  if (sg && sg.sl && sg.tps && sg.tps[0]) return { side, src: 'Sentinel signal', sl: +(+sg.sl0 || +sg.sl).toFixed(dp), tp: +(+sg.tps[0]).toFixed(dp), tp2: sg.tps[1] && sg.tps[1] !== sg.tps[0] ? +(+sg.tps[1]).toFixed(dp) : null, dp };
  const h = (S[sym] && S[sym].h1) || []; if (h.length < 20) return null;
  const bars = h.slice(-60); let tr = 0; for (let i = bars.length - 14; i < bars.length; i++) { const b = bars[i], pc = bars[i - 1].c; tr += Math.max(b.h - b.l, Math.abs(b.h - pc), Math.abs(b.l - pc)); } const atr = tr / 14;
  const sw = bars.slice(-12), ext = d === 1 ? Math.min(...sw.map(b => b.l)) : Math.max(...sw.map(b => b.h));
  let dist = Math.abs(entry - ext) + 0.25 * atr; if (d === 1 ? ext >= entry : ext <= entry) dist = 1.5 * atr; dist = Math.min(Math.max(dist, 1.0 * atr), 3 * atr);
  return { side, src: 'H1 trend + structure', sl: +(entry - d * dist).toFixed(dp), tp: null, tp2: null, dp, atr };
} });   /* v2.2.97 John · AI scanner + lot calculator */
const LP_RL = new Map();   // v1.6.9 🤖 John AI helper
const NGV = require('./lib/ngvoice').create({ log: m => console.log(m) }), NGU = { d: '', n: {}, v: 0, all: 0 };   // v1.7.2 🇳🇬 real Nigerian voices (John = Abeo, Jane = Ezinne)
const NG_LIM = { owner: 1e9, member: 700, visitor: 80 };
function ngAllow(who, uid) { const d = new Date(Date.now() + 3600e3).toISOString().slice(0, 10); if (NGU.d !== d) { NGU.d = d; NGU.n = {}; NGU.v = 0; NGU.all = 0; }
  if ((NGU.n[uid] || 0) >= (NG_LIM[who] || 0)) return false; if (who === 'visitor' && NGU.v >= 3000) return false; NGU.n[uid] = (NGU.n[uid] || 0) + 1; NGU.all++; if (who === 'visitor') NGU.v++; return true; }
const ngClean = t => String(t || '').replace(/\[\[[^\]]*\]\]/g, '').replace(/\*\*|__|[*_#`>]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/https?:\/\/\S+/g, '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
const CHAT = require('./lib/chat').create({ dataDir: DATA, realName: id => { const m = MB.all().find(x => x.id === id); return m ? m.name : null; }, notify: (k, it, to) => chatNotify(k, it, to), subscribe: sub => Push.subscribe(sub, true) });
// v1.6.0 chat notifications (owner: "Your messages + replies to them"). Owner post → every active member's phones · reply → the author's phones.
// Web push goes only to the listed phones (never the public ntfy topic). The Android app gets the same items through /api/alerts.
function chatNotify(kind, it, toUid) {
  const live = m => m && !m.off && !(m.exp && m.exp < Date.now()) && m.did;
  const go = (eps) => { eps = [...new Set(eps)].filter(Boolean); if (eps.length) Push.sendTo(it, eps, null).catch(() => {}); };
  if (kind === 'owner') { const eps = []; for (const m of MB.all()) if (live(m)) eps.push(...(m.endpoints || []), ...CHAT.endpointsOf('m:' + m.id)); return go(eps); }
  if (toUid === 'owner') return Push.sendOwner({ ...it, tag: it.tag || 'chat', p: 3 }, [...new Set([...(owner.endpoints || []), ...CHAT.endpointsOf('owner')])], owner.topic).catch(() => {});
  const m = MB.all().find(x => 'm:' + x.id === toUid); if (live(m)) go([...(m.endpoints || []), ...CHAT.endpointsOf(toUid)]);
}   // v1.5.9 group chat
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
  return { now, started: STARTED, notifyNew: owner.notifyNew, notifyAlerts: owner.notifyAlerts, topic: owner.topic, lockOn: isLocked(), phones: owner.endpoints.length, pushOk: Push.count(), ownerLive: owner.endpoints.filter(e => Push.has(e)).length, ntfy: Push.ntStat(),
    totals: { all: list.length, online: cnt(d => now - d.last < 5 * 60e3), today: cnt(d => d.last >= +day), newToday: cnt(d => d.first >= +day), alerts: cnt(d => d.alerts),
      apk: cnt(d => d.kind === 'apk'), android: cnt(d => d.os === 'android' && d.kind !== 'apk'), ios: cnt(d => d.os === 'ios'), desktop: cnt(d => d.os === 'desktop') },
    events: owner.events.slice(0, 30), devices: list.slice(0, 300),
    me: (() => { const L = Object.values(devices).filter(d => d.owner).sort((x, y) => y.last - x.last); return { n: L.length, online: L.filter(d => now - d.last < 5 * 60e3).length, last: L.length ? L[0].last : null, devices: L.slice(0, 8).map(d => ({ id: d.id, os: d.os, kind: d.kind, last: d.last, alerts: d.alerts, tz: d.tz })) }; })() };   /* v1.9.79 👑 the owner shows as online too */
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

// v1.6.0 BROKER TP SYNC: the owner's cTrader copy of this signal was closed BY THE BROKER at / through TP1 → TP1 truly reached
// (on his broker's price; OANDA can stop a fraction short). Exit price = the real deal price, else derived from the $ result.
function brokerTP(s, a) {
  if (!s || s.bt || !isOpen(s) || s.tpHit[0] || !(s.tps && s.tps[0])) return false;
  let t = null; try { t = CT.tradeOf(s.id); } catch { t = null; }
  if (!t || t.status !== 'closed' || (t.kind && t.kind !== 'signal') || !(t.fill > 0) || /Prime exit|time stop/i.test(t.why || '')) return false;
  const tp = s.tps[0], pip = a.pt; let ex = +t.exitPx || null, how = 'deal';
  if (!ex && t.pnl != null && t.lots > 0 && s.usdPt > 0) { ex = t.fill + s.d * (t.pnl / (t.lots * s.usdPt)) * pip; how = 'pnl'; }   // $ result (after commission) → price
  if (!ex) return false;
  if (s.d * (ex - tp) < -(how === 'deal' ? 0.5 : 1.5) * pip) return false;   // must really be at / beyond TP1
  const closed = t.closedAt || Date.now(), hm = new Date(closed + 3600e3).toISOString().slice(11, 16);
  s.tpHit = [true, true, true]; s.tpT = [closed, closed, closed];
  s.pts = Math.round(s.d * (tp - s.entry) / pip * 10) / 10; s.pnl = Math.round(s.lots * s.pts * s.usdPt * 100) / 100;
  s.status = 'TP1 WIN'; s.exitPx = tp; s.closed = closed;
  s.exitWhy = `TP1 hit on your cTrader broker at ${hm} WAT (${t.env === 'live' ? 'LIVE' : 'DEMO'} trade closed at TP) — OANDA's price stopped a fraction short`;
  s.brokerTP = { at: closed, px: +(+ex).toFixed(a.dp), how, env: t.env || null };
  return true;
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
  if (!RNG(a) && !st.btDone && (syn || !isCross || (st.btWait = (st.btWait || 0) + 1) > 4)) { st.btDone = true; const n = PRIME_LITE ? 0 : historyTest(st, P); if (n) say('SYS', `${a.sym}: history test seeded ${n} BT signal(s)`, a.sym); }
  if (false && !st.revBt) { st.revBt = true; try { revHistory(st, P); } catch (e) { console.error('revHistory', a.sym, e.message); } }
  // step open live trades on every newly closed bar
  for (const s of signals) {
    if (s.bt || s.sym !== a.sym || !isOpen(s)) continue;
    if (brokerTP(s, a)) {   // v1.6.0
      say('A2', `${a.sym} ${s.side} TP1 WIN — hit on the owner's cTrader broker (exit ${s.brokerTP.px}); OANDA came up a fraction short`, a.sym, 'ok');
      if (s.traded) Push.sendAll({ id: s.id + '-x', sym: a.sym, dir: s.side, exit: true, feed: 'broker', status: s.status, pts: s.pts, px: s.exitPx, why: s.exitWhy }).catch(() => {});
      saveSignals(); continue;
    }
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
  if (!RNG(a) && closedScan && barT > st.lastEval && F.isLive(a) && Date.now() - (barT + F.TF.m5) < (6 + (a.delay || 0) + 2) * 60e3) {
    st.lastEval = barT; st.evAt = Date.now(); evals++;
    // PRIME: TREND family first (HTF + SMC + session + 15m FVG/iFVG), else REVERSION family on cross pairs (1H stretch ≥ 3 ATR)
    let r = FR.fvgRoute(P, j, { news }, alcHist(st));
    if (!r) { const lastRev = Math.max(0, ...signals.filter(x => !x.bt && x.sym === a.sym && x.fam === 'REVERSION').map(x => x.t)); try { r = PR.reversionRoute(P, j, { news }, alcHist(st), lastRev); } catch (e) { r = null; } }
    if (r) {
      try { PLUS.onRoute(a, st, r, alcHist(st)); } catch (e) { console.error('plus', a.sym, e.message); }   // v1.9.8 💎 Prime Plus
      const ctx = ctxFor(st, P, false); ctx.todayCount = todayCount(a.sym, r.t, false, false); ctx.openAll = signals.filter(x => !x.bt && isOpen(x)).length;
      const today = dayKey(r.t), closedToday = signals.filter(x => !x.bt && !isAlc(x) && !isOpen(x) && x.closed && dayKey(x.closed) === today);
      ctx.lossesToday = closedToday.filter(x => x.sym === a.sym && x.pts < 0).length;
      { const mine = signals.filter(x => !x.bt && !isAlc(x) && x.sym === a.sym); Object.assign(ctx, { lastClosed: Math.max(0, ...mine.filter(s => !isOpen(s)).map(s => s.closed || 0)), lastDir: (mine.filter(s => !isOpen(s)).sort((x, y) => (x.closed || 0) - (y.closed || 0)).pop() || {}).d }); }
      ctx.dayPnl = closedToday.filter(x => x.traded).reduce((t, x) => t + x.pnl, 0);
      const why = FR.fvgGate(P, r, ctx);
      { const qf = pqFail(r); if (qf) why.push(qf); }   // v1.5.9 quality pass mark
      const alc = null && alchemistFor(st, r.d, r.entry, r.sl, r.tps && r.tps[0], r.t);
      // Agent 8 · Alchemist: advisory (shadow) by default; vetoes only when the owner switches alchemistLive on
      if (settings.alchemistLive === true && alc && !alc.wait && alc.score < (settings.alchemistMin || 3)) why.push(`Alchemist ${alc.score}/4 (needs ${settings.alchemistMin || 3}): ${alc.why.slice(0, 2).join('; ')}`);
      if (why.length) { st.lastBlock = { at: Date.now(), route: r.route, d: r.d, q: r.q, grade: r.grade, why: why.slice(0, 3).map(w => String(w).slice(0, 160)) }; say('A2', `${a.sym} ${r.d === 1 ? 'BUY' : 'SELL'} ${r.route} (Q${r.q}) blocked: ${why.join(' · ')}`, a.sym, 'warn'); }
      else {
        const s = E.makeSignal(P, r, ctx); s.n = signals.filter(x => !x.bt).length + 1; if (a.delay) s.delay = a.delay; if (r.tsH) s.tsH = r.tsH; if (r.prime) s.prime = r.prime; if (r.pq) s.pq = r.pq;
        try { s.td = TD.badge(tdCtx(st), s.t, s.d); } catch {}
        s.shadow = st.shadow;   // shadow-only agent snapshot at entry; never changes the signal gate
        s.alchemist = slimAlc(alc);   // Agent 8 verdict at entry
        signals.push(s); saveSignals(); e98Hook('PRIME', { id: s.id, sym: s.sym, d: s.d, entry: s.entry, sl: s.sl, tp: s.tps && s.tps[s.tps.length - 1], dp: a.dp });   /* v2.0.40 🎯 98 version */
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
    const nextForm = RNG(a) ? null : FR.fvgForming(P, alcHist(st), { news }), nextPlan = nextForm && nextForm.plan, previousPlan = st.form && st.form.plan;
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
  if (RNG(a)) st.P = null;   // v1.9.25 memory: synthetics keep only their snapshot; the chart data is rebuilt on request
}
let saveT = null, evals = 0;
let revSaveT = null; function saveRev() { clearTimeout(revSaveT); revSaveT = setTimeout(() => save('rev-signals.json', revSignals.filter(s => !s.bt).slice(-300)), 500); }
function saveSignals() { clearTimeout(saveT); saveT = setTimeout(() => save('signals.json', signals.filter(s => !s.bt).slice(-500)), 500); }

// ── scheduler
let batch = 0, cursor = null, lastBoundary = 0, scanning = false, scanAll = true, closedScans = 0;
const BATCHES = 12; let tickN = 0;
async function boot() {
  F.startLive();
  say('SYS', 'STANDALONE mode: connecting straight to the exchanges (OKX · Yahoo' + (F.deriv.enabled() ? ' · Deriv' : '') + (MARKETS.some(a => a.src === 'oanda') ? (F.liveStatus.oanda.configured ? ' · OANDA metals price feed' : ' · OANDA metals feed paused; token required, no OKX fallback') : '') + ')…');
  refreshNews();
  const order = ON().sort((x, y) => ({ oanda: 0, okx: 1, deriv: 2, yahoo: 3 })[x.src] - ({ oanda: 0, okx: 1, deriv: 2, yahoo: 3 })[y.src]);
  let joined = [];
  const flush = () => { if (joined.length) { say('SYS', `⚡ ${joined.length} more market(s) joined: ${joined.join(', ')}`, null, 'ok'); joined = []; } };
  const fl = setInterval(flush, 4000);
  await new Promise(r => setTimeout(r, 2500));         // let Deriv connect
  await pool(order, PRIME_LITE ? 2 : 6, async a => { if (PRIME_LITE) await new Promise(r => setTimeout(r, 400)); const st = S[a.sym]; await refresh(st, { m5: true, htf: true }); if (st.m5) { analyse(st, false); st.joined = true; joined.push(a.sym); } });
  clearInterval(fl); flush();
  const n = ON().filter(a => S[a.sym].snap).length;
  say('SYS', `STANDALONE LIVE: ${n}/${ON().length} markets streaming (OANDA ${MARKETS.filter(a => a.src === 'oanda' && S[a.sym].snap).length} · OKX ${ON().filter(a => a.src === 'okx' && S[a.sym].snap).length} · Yahoo ${MARKETS.filter(a => a.src === 'yahoo' && S[a.sym].snap).length} · Deriv ${MARKETS.filter(a => a.src === 'deriv' && S[a.sym].snap).length}) — agents running on live candles`, null, 'ok');
  setInterval(tick, 5000);
}
async function tick() {
  // 5-minute close: refresh every market's 5m candles, then run the signal routes on the closed bar
  const STEP = PRIME_LITE ? 3 * F.TF.m5 : F.TF.m5, boundary = Math.floor((Date.now() - 4000) / STEP) * STEP;   // v1.9.69 LITE: full scan every 15 min
  if (boundary > lastBoundary && !scanning) {
    lastBoundary = boundary; scanning = true;
    try {
      const list = ON().filter(a => (scanAll || starred.has(a.sym)) && synWant(a));
      await pool(list, PRIME_LITE ? 2 : 8, async a => { if (PRIME_LITE) await new Promise(r => setTimeout(r, 250)); const st = S[a.sym];   /* v1.9.85 LITE: 2 at a time, spread out */ if (F.isLive(a) || !st.m5 || Date.now() - st.m5At > 30 * 60e3) await refresh(st, { m5: true, htf: Date.now() - st.htfAt > 10 * 60e3 }); analyse(st, true); if (!st.joined && st.snap) { st.joined = true; say('SYS', `⚡ ${a.sym} joined`, a.sym, 'ok'); } });
      closedScans++;
    } finally { scanning = false; }
    return;
  }
  // rotating cursor: one batch every 15 s keeps every market's live view fresh (v1.9.53b light mode: was every 5 s)
  if ((tickN = (tickN + 1) % (PRIME_LITE ? 9 : 3)) !== 0) return;   // v1.9.69 LITE: one batch every 45 s
  batch = (batch + 1) % BATCHES;
  const list = MARKETS.filter((a, i) => i % BATCHES === batch && F.on(a));
  for (const a of list) {
    const st = S[a.sym]; cursor = a.sym;
    if (!synWant(a)) { if (st.m5) { st.m5 = st.h1 = st.h4 = null; st.snap = st.ov = st.rw = st.rvp = st.form = st.alcForm = st.P = null; } continue; }   // v1.9.25 idle synthetic: free it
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
  news.at = Date.now(); mergeFast().catch(() => {});
  checkNewsPrealerts().catch(e => console.error('[news pre-alert]', e.message));
}
setInterval(refreshNews, 6 * 60e3);
// v1.9.18 📰 real-time lane: new headlines merged every minute (the full 37-source sweep still runs every 6 min)
const nKey = t => String(t || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').slice(0, 70);
async function mergeFast() {
  try { const f = await News.getFast(); if (!f || !f.length) return; const seen = new Set(news.items.map(x => nKey(x.title))), add = f.filter(x => !seen.has(nKey(x.title)));
    news.fastAt = Date.now(); if (!add.length) return;
    news.items = [...add, ...news.items].sort((a, b) => b.t - a.t).slice(0, 600); news.entities = News.entityScores(news.items); news.at = Date.now();
    try { nimpPush(add); } catch (e) { console.error('[news impact push]', e.message); }   // v1.9.27
  } catch (e) { console.error('[news fast]', e.message); }
}
setInterval(mergeFast, 60e3); setTimeout(mergeFast, 25e3);
// v1.9.27 📰 big-news alert: 🔥 HIGH-impact wire headlines only · max 4 a day · at least 60 min apart · a heads-up, never a signal
let NIMP = load('news-impact-push.json', { day: '', n: 0, last: 0, keys: [] });
const NIMP_NAME = { GOLD: 'Gold', SILVER: 'Silver', OIL: 'Oil', NATGAS: 'Gas', STOCKS: 'Stocks', CRYPTO: 'Crypto' };
function nimpPush(add) {
  if (settings.newsImpactPush === false) return;
  const now = Date.now(), day = dayKey(now); if (NIMP.day !== day) NIMP = { day, n: 0, last: NIMP.last || 0, keys: NIMP.keys || [] };
  if (NIMP.n >= 4 || now - NIMP.last < 60 * 60e3) return;
  const x = add.filter(x => x.fast && x.imp && x.imp.s === 'HIGH' && x.imp.m.some(m => m[1]) && now - x.t < 15 * 60e3 && x.t <= now + 60e3 && !NIMP.keys.includes(nKey(x.title))).sort((a, b) => b.t - a.t)[0]; if (!x) return;
  NIMP.n++; NIMP.last = now; NIMP.keys = [nKey(x.title), ...(NIMP.keys || [])].slice(0, 60); save('news-impact-push.json', NIMP);
  const tags = x.imp.m.filter(m => m[1]).map(([k, d]) => (NIMP_NAME[k] || k) + (d > 0 ? ' ▲' : ' ▼')).join(' · ');
  Push.sendPlus({ nimp: true, id: 'nimp-' + now, title: '📰 HIGH-IMPACT NEWS · ' + tags, body: String(x.title).slice(0, 180) + ' (' + (x.source || '') + ') · News read, not a signal.', p: 4 }).catch(() => {});
}
// v1.9.27 🔑 KEY LEVELS (OHP · OLP · FVG · Order Block · Rejection Block) · display only, same rules as research/levels
const KL = require('./lib/keylevels'), KLC = {};
// v1.9.28 🤖 KEY LEVEL AGENTS: 5 agents + Chief · OHP/OLP sweep + shift = owner-only 🧪 live test (alerts to the owner, never trades)
function kaEmit(x) { try { const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['agents', 'alerts'])])]; Push.sendTo({ ka: true, tag: 'robot_face', p: 4, ...x }, eps, owner.topic).catch(() => {}); } catch (e) { console.error('keyagents emit', e.message); } }   // v1.9.29 LIVE: owner + 🤖 Agents members
const KA = require('./lib/keyagents')({ load, save, emit: kaEmit, oandaCandles: F.oandaCandles, detect: KL.detect, priceOf, log: m => console.log(m),
  emitOwner: x => { try { Push.sendOwner({ edge: true, tag: 'test_tube', p: 4, ...x }, owner.endpoints || [], owner.topic).catch(() => {}); } catch (e) { console.error('keyagents emit', e.message); } },
  costOf: sym => { const a = BY[sym]; return a && a.sprPx != null ? a.sprPx * 1.3 : 0; },
  lotsOf: (sym, entry, sl, x) => { const a = BY[sym]; if (!a) return null; const riskUSD = (settings.account || 5000) * (settings.riskPct || 0.25) / 100 * (x || 1), u = usdPerPtLot(a, entry, priceOf), pts = Math.abs(entry - sl) / a.pt;
    return { lots: u > 0 && pts > 0 ? Math.max(0.01, Math.floor(riskUSD / (pts * u) * 100) / 100) : null, riskUSD: Math.round(riskUSD * 100) / 100 }; } }); KA.start();
const klSrc = (st, tf) => (tf === 'D' ? st.d1 : tf === 'H4' ? st.h4 : st.h1);
function keysPayload(url) {
  const q = url.searchParams.get('tf'), tf = ['D', 'H4', 'H1'].includes(q) ? q : 'D', now = Date.now();
  if (url.pathname === '/api/keys/scan') {
    const c = KLC[tf]; if (c && now - c.at < 60e3) return c.v;
    const rows = [];
    for (const a of ON()) { const st = S[a.sym]; if (!st || st.syn || a.src === 'deriv') continue; let r = null; try { r = KL.detect(klSrc(st, tf), tf, now, priceOf(a.sym)); } catch (e) { r = null; } if (!r) continue;
      for (const z of r.levels) if (z.dist <= 0.25) rows.push({ sym: a.sym, dp: a.dp, k: z.k, d: z.d, st: z.st, dist: z.dist, top: z.top, bot: z.bot, lvl: z.lvl, h: z.h }); }
    rows.sort((x, y) => x.dist - y.dist || x.sym.localeCompare(y.sym));
    const v = { tf, at: now, rows: rows.slice(0, 80), honest: KL.HONEST }; KLC[tf] = { at: now, v }; return v;
  }
  const sym = url.searchParams.get('s'), a = MARKETS.find(m => m.sym === sym), st = a && S[a.sym];
  if (!a || !st) return { error: 'Unknown market', honest: KL.HONEST };
  if (st.syn || a.src === 'deriv') return { sym, error: 'Key Levels are for forex, metals, oil and crypto (synthetics are watch-only).', honest: KL.HONEST };
  let r = null; try { r = KL.detect(klSrc(st, tf), tf, now, priceOf(sym)); } catch (e) { r = null; }
  if (!r) return { sym, dp: a.dp, error: 'Candles for ' + sym + ' are still loading. Try again in a minute.', honest: KL.HONEST };
  return { sym, name: a.name, dp: a.dp, ...r, honest: KL.HONEST };
}
/* v1.9.48 🏦 PRIME X II · INSTITUTIONAL S&D PRO + 🧠 JARVIS AI COUNCIL (inside PRIME X · its signals say PRIME X II · owner 🧪 test, members see the zone map when the owner allows) */
const ISD = require('./lib/isd'), WY = require('./lib/wyckoff'), ISDC = {}, ISDS = {};
const COUNCIL = require('./lib/aicouncil')({ dataDir: DATA, load, save, log: m => console.log(m), emitOwner: x => { try { Push.sendOwner({ edge: true, tag: 'test_tube', p: 4, ...x }, owner.endpoints || [], owner.topic).catch(() => {}); } catch (e) { console.error('council emit', e.message); } } });
// v2.0.6 🧬 AI LAB — "the trading AI that upgrades itself" (owner only): data factory → brain + agents → 1,000-variant backtest grid → gauntlet → paper → micro → half → full (owner signs off) · risk engine · drift detector · kill switch
/* v2.0.11 ✨ SIMPLE APP (owner Nov 26 "My app is confusing me alot" → "Simple screen + remove weak engines"): phone alerts from the HIDDEN engines are muted
   (💧 Liquidity −15R live · 🛡 Nine · 🪤 WYW lane · 🏦 Wall Street · 🧲 FVG · 🎯 old gap sniper · key agents · 💠 PRIME X daily) — the engines still run and keep their record.
   Owner: ☰ More → "Phone alerts from hidden engines" (settings.simple = false) turns them back on. */
/* v2.0.12 📂 owner Nov 26 "very very strong and active": 🏦 Wall Street (gold + BTC rules only) and 💧 Liquidity (crypto daily sweep, strong coins only) are re-focused → their alerts are ON again. */
{ const _sendTo = Push.sendTo, MUTE = ['nine', 'wyw', 'fvgx', 'gs', 'ka'];
  Push.sendTo = function (p, ...a) { try { if (settings.simple !== false && p && (MUTE.some(k => p[k]) || p.tag === 'diamond_shape_with_a_dot_inside')) return Promise.resolve({ muted: true }); } catch (e) { } return _sendTo.call(this, p, ...a); }; }
let AIL = null; try { if (!process.env.AIL_OFF) { AIL = require('./ail/lab').create({ dataDir: DATA, log: m => console.log(m), news: () => news.calendar || [], CT, BY,
  pushOwner: x => { try { Push.sendOwner({ edge: true, tag: 'dna', p: 4, ...x }, owner.endpoints || [], owner.topic).catch(() => {}); } catch (e) { } },
  ai: (sys, user) => COUNCIL.ask(sys, user, false),
  form: {   /* v2.0.10 owner "Where is it showing signals and forming" → "90": 🎯90-grade AI Lab trades → 📒 FORMING (every phone, own lane, NOT auto-traded from Forming) */
    open: x => FL.extOpen(x),
    part: (ref, px, frac, sl, txt, sym) => { const t = FL.extPart(ref, px, frac, sl, txt); if (t) { const a = BY[sym], dp = a ? a.dp : 5, f = v => (+v).toFixed(dp);
      Push.sendAll({ fsig: true, id: t.id + '-p', sym, dir: t.side, exit: false, title: `✂️ FORMING ${t.side} ${sym} · 🧬 AI Lab 90 · close HALF now`, body: `Quick target ${f(px)} reached. Close half and move your stop to ${f(sl)}. The trade can no longer lose.` }).catch(() => {}); } return t; },
    close: (ref, exit, why, sym) => FL.extClose(ref, exit > 0 ? exit : priceOf(sym), why) } }); AIL.start(+process.env.AIL_DELAY_MS || 120e3); } } catch (e) { console.error('ai-lab', e.message); }
let isdFlow = { at: 0, mk: {} };
function isdMoney(sym) { const now = Date.now(); if (now - isdFlow.at > 120e3) { try { const fp = FLOW.payload(false); isdFlow = { at: now, mk: Object.fromEntries((fp.mk || []).map(x => [x.sym, x.sc || {}])) }; } catch (e) { isdFlow = { at: now, mk: {} }; } } const q = isdFlow.mk[sym]; return q ? { big: q.big, crowd: q.crowd } : {}; }
function isdOne(sym, tf, now) {
  const ck = sym + '|' + tf, c = ISDC[ck]; if (c && now - c.at < 60e3) return c.v;
  const a = MARKETS.find(m => m.sym === sym), st = a && S[a.sym]; if (!a || !st || a.cls === 'synthetic' || a.src === 'deriv') return null;
  const src = tf === 'D' ? st.d1 : tf === 'H4' ? st.h4 : st.h1; if (!src || !src.length) return null;
  const htf = tf === 'D' ? [] : tf === 'H4' ? ((isdOne(sym, 'D', now) || {}).zones || []) : [...((isdOne(sym, 'H4', now) || {}).zones || []), ...((isdOne(sym, 'D', now) || {}).zones || [])];
  let kl = []; try { const k = KL.detect(src, tf, now, priceOf(sym)); kl = k ? k.levels : []; } catch (e) { kl = []; }
  const cost = BY[sym] && BY[sym].sprPx != null && isFinite(BY[sym].sprPx) ? BY[sym].sprPx * 1.3 : 0;
  let wy = null; try { wy = WY.detect(src, tf, now, ISD.TFMS[tf]); } catch (e) { wy = null; }
  let v = null; try { v = ISD.detect(src, tf, now, priceOf(sym), { htf, money: isdMoney(sym), kl, cost, wy }); if (v) v.wy = wy; } catch (e) { console.error('isd', sym, tf, e.message); }
  if (v) for (const z of v.zones) { z.sym = sym; z.dp = a.dp; z.cost = cost; }
  ISDC[ck] = { at: now, v }; return v;
}
const isdSlim = z => ({ id: z.id, sym: z.sym, dp: z.dp, tf: z.tf, d: z.d, form: z.form, type: z.type, grade: z.grade, score: z.score, st: z.st, tests: z.tests, dist_atr: z.dist_atr, top: z.top, bot: z.bot, prox: z.prox, dist: z.dist, stop: z.stop, opp: z.opp, rr: z.rr, mult: z.mult, comps: z.comps });
function isdPayload(url, who) {
  const own = who === 'owner', now = Date.now(), q = url.searchParams.get('tf'), tf = ['D', 'H4', 'H1'].includes(q) ? q : 'H4';
  if (url.pathname === '/api/isd/scan') {
    const c = ISDS[tf]; let rows;
    if (c && now - c.at < 90e3) rows = c.rows; else { rows = [];
      for (const a of ON()) { const st = S[a.sym]; if (!st || a.cls === 'synthetic' || a.src === 'deriv') continue; const r = isdOne(a.sym, tf, now); if (!r) continue;
        for (const z of r.zones) if (z.dist_atr <= 0.6 && z.score >= 55) rows.push(isdSlim(z)); }
      rows.sort((x, y) => y.score - x.score || x.dist_atr - y.dist_atr); rows = rows.slice(0, 60);
      const wys = []; for (const a of ON()) { const x = ISDC[a.sym + '|' + tf]; const w = x && x.v && x.v.wy; if (w && 'CDE'.includes(w.phase)) wys.push({ sym: a.sym, dp: a.dp, type: w.type, phase: w.phase, phTxt: w.phTxt, sup: w.sup, res: w.res, target: w.target, pos: w.pos, last: w.ev.length ? w.ev[w.ev.length - 1].k : null, ago: w.ev.length ? w.ev[w.ev.length - 1].ago : null }); }
      wys.sort((x, y) => 'CDE'.indexOf(x.phase) - 'CDE'.indexOf(y.phase) || (x.ago || 0) - (y.ago || 0)); ISDS[tf] = { at: now, rows, wys: wys.slice(0, 30) }; }
    return { tf, at: now, rows: rows.map(z => own ? { ...z, ai: COUNCIL.forZone(z.id) } : z), wys: (ISDS[tf] && ISDS[tf].wys) || [], research: ISD.RESEARCH };
  }
  const sym = url.searchParams.get('s'), a = MARKETS.find(m => m.sym === sym);
  if (!a) return { error: 'Unknown market', research: ISD.RESEARCH };
  if (a.cls === 'synthetic' || a.src === 'deriv') return { sym, error: 'PRIME X II zones are for forex, metals, oil and crypto (synthetics are watch-only).', research: ISD.RESEARCH };
  const r = isdOne(sym, tf, now); if (!r) return { sym, dp: a.dp, error: 'Candles for ' + sym + ' are still loading. Try again in a minute.', research: ISD.RESEARCH };
  const mtf = {}, mz = z => z ? { g: z.grade, s: z.score, top: z.top, bot: z.bot, da: z.dist_atr, st: z.st } : null;
  for (const t of ['D', 'H4', 'H1']) { const x = isdOne(sym, t, now); if (!x) continue; const nz = d => x.zones.filter(z => z.d === d).sort((p, q2) => p.dist_atr - q2.dist_atr)[0]; mtf[t] = { trend: x.trend, pos: x.curve.pos, dem: mz(nz(1)), sup: mz(nz(-1)) }; }
  return { sym, name: a.name, dp: a.dp, ...r, zones: r.zones.map(z => own ? { ...isdSlim(z), ai: COUNCIL.forZone(z.id) } : isdSlim(z)), mtf, research: ISD.RESEARCH };
}
function isdCandidates(now, force) { const out = [];
  for (const a of ON()) { const st = S[a.sym]; if (!st || a.cls === 'synthetic' || a.src === 'deriv') continue;
    for (const tf of ['H4', 'D']) { const r = isdOne(a.sym, tf, now); if (!r) continue;
      for (const z of r.zones) { if (!z.side || z.st === 'in' || z.dist_atr > 1.0 || z.score < 55) continue; const rv = COUNCIL.forZone(z.id); if (!force && rv && now - rv.t < 6 * 3600e3) continue;
        const cp = k => (z.comps.find(c => c.k === k) || {}).txt;
        out.push(Object.assign({}, z, { trendTxt: r.trend > 0 ? 'up' : r.trend < 0 ? 'down' : 'flat', curvePos: r.curve.pos, htfTxt: cp('htf'), moneyTxt: cp('money'), wyTxt: r.wy ? r.wy.type + ' ' + r.wy.phTxt + ' · ' + cp('wy') : 'no Wyckoff range' })); } } }
  return out.sort((x, y) => y.score - x.score || x.dist_atr - y.dist_atr).slice(0, 8); }
{ COUNCIL._D.next = Date.now() + 4 * 60e3; const tick = () => { COUNCIL._D.next = Date.now() + 30 * 60e3; try { if (COUNCIL._D.on) COUNCIL.run(isdCandidates(Date.now()), 'auto').catch(e => console.error('council', e.message)); } catch (e) { console.error('council', e.message); } };
  setTimeout(tick, 4 * 60e3).unref?.(); setInterval(tick, 30 * 60e3).unref?.();
  setInterval(() => { try { COUNCIL.track(sym => (S[sym] && S[sym].m5) || null); } catch (e) { console.error('council track', e.message); } }, 120e3).unref?.(); }
setInterval(() => checkNewsPrealerts().catch(e => console.error('[news pre-alert]', e.message)), 30e3);
const starred = new Set(load('starred.json', []));


// ── API payloads
const r = (v, dp) => (v == null || !isFinite(v) ? null : +(+v).toFixed(dp));
function marketRow(a) {
  const st = S[a.sym], p = F.live[a.sym], sn = st.snap, last = st.m5 && st.m5.length ? st.m5[st.m5.length - 1].c : null;
  const price = p ? p.price : last, ref = p && p.ref ? p.ref : null;
  return { sym: a.sym, name: a.name, cls: a.cls, src: a.src, dp: a.dp, price: r(price, a.dp), bid: p && p.bid ? r(p.bid, a.dp) : null, ask: p && p.ask ? r(p.ask, a.dp) : null, sprd: p && p.bid && p.ask ? +(+p.ask - +p.bid).toFixed(8) : null, chg: ref ? r((price / ref - 1) * 100, 2) : null, live: F.isLive(a), ready: !!sn, ev: st.lastEval || 0, evAt: st.evAt || 0, err: st.err ? String(st.err).slice(0, 80) : null,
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
function markFormPlanReset(sym, now, why) {
  if (!formPlanLocks[sym] || !formPlanLocks[sym].reset) { const old = formPlanLocks[sym] && formPlanLocks[sym].plan; formPlanLocks[sym] = { reset: true, resetAt: now, why: why || null, old: old ? { side: old.side, d: old.d, entry: old.entry, sl: old.sl } : null }; saveFormPlanLocks(); }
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
    if ((lock && lock.plan) || (form && form.plan)) { let why = null; try { const lp = lock && lock.plan; if (lp && Number.isFinite(livePrice)) why = (lp.d === 1 ? livePrice <= lp.sl : livePrice >= lp.sl) ? 'SL' : 'TP'; } catch (e) { } markFormPlanReset(sym, now, why); }
    return null;
  }
  if (lock && lock.reset && !(form && form.plan)) return null;
  if (lock && lock.reset && now < nextFormPlanClose(lock.resetAt + 1)) return null;   /* closed on SL/target: a new plan can only start at the next 15m close */
  const veto = formPlanVeto(form);
  if (veto) {   // hold cancelled immediately; show the current provisional plan unlocked so it is never silently hidden
    if (lock && lock.plan) clearFormPlanLock(sym);
    const raw0 = form && form.plan; if (!raw0) return null;
    return { ...raw0, locked: false, lockUntil: null, unheld: veto, label: `${raw0.label} · ${veto} veto — not held` };
  }
  if (lock && lock.plan && now < lock.refreshAt) {   /* held: levels never move; a direction change only raises a WARNING */
    const raw1 = form && form.plan, fl = raw1 && (raw1.d === 1 || raw1.d === -1) && raw1.d !== lock.plan.d ? raw1.d : null;
    if (fl && !lock.flipAt) { lock.flipAt = now; saveFormPlanLocks(); } else if (!fl && lock.flipAt) { lock.flipAt = 0; saveFormPlanLocks(); }
    return { ...lock.plan, locked: true, lockUntil: lock.refreshAt, flip: fl, flipAt: fl ? lock.flipAt : null };
  }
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
  const refreshAt = nextFormPlanClose(now + FORM_PLAN_HOLD_MS);   /* v1.9.52: 1 hour hold, ends at a 15m close */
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
  return { day: w.day, at: now, items, title: `☀️ Daily Briefing · ${w.day.slice(8)}/${w.day.slice(5, 7)} · 26 FX + Gold, Silver & Oil`,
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
function formingPayload() {
  const now = Date.now();
  const rows = ON().map(a => {
    const st = S[a.sym], p = F.live[a.sym], last = st.m5 && st.m5.length ? st.m5[st.m5.length - 1].c : null;
    const open = signals.find(x => !x.bt && x.sym === a.sym && isOpen(x));
    const lb = st.lastBlock && now - st.lastBlock.at < 6 * 3600e3 ? st.lastBlock : null;
    let form = st.form || null;
    const livePrice = p && Number.isFinite(p.price) ? p.price : last;
    const shownPlan = lockedFormPlan(a.sym, form, livePrice, now);
    if (form) form = { ...form, plan: shownPlan };
    else if (shownPlan) form = { plan: shownPlan, stage: shownPlan.stage || 'forming', agents: null, nAg: 0, q: null, qMin: settings.qMinAll, pct: shownPlan.progress || 0, d: shownPlan.d, best: shownPlan.fam, setups: [], trend: false };
    return { rv: lockedRevPlan(a.sym, st.rvp || null, now), sym: a.sym, name: a.name, cls: a.cls, dp: a.dp, pt: a.pt, usdPt: uPt(a), price: r(p ? p.price : last, a.dp), live: F.isLive(a), ready: !!st.snap, at: st.formAt || 0,
      today: todayCount(a.sym, now, false), open: open ? { side: open.side, grade: open.grade, route: open.route, t: open.t } : null, block: lb, f: form, af: alcProvSlim(st, a.sym) };
  });
  return { now, mode: settings.mode, cap: settings.dailyCap, qMin: settings.qMinAll, smcMin: settings.smcMin, trendMin: settings.trendMin, hwRsiL: settings.hwRsiL,
    on: { smc: settings.smcOn !== false, trend: settings.trendOn !== false, hw: settings.hwOn !== false }, markets: rows };
}
/* v2.1.24 owner: "Fix everything wrong" — desk() rebuilt every market row on EVERY request, so /api/desk and
   everything layered on it cost seconds instead of milliseconds. A 2 s shared snapshot fixes it: callers reuse the
   same object, so nothing below has permission to mutate it. Refresh happens off the request path. */
const DESKC = { at: 0, v: null };
setInterval(() => { try { deskFresh(); } catch (e) { } }, 30e3).unref?.();
function deskCached() { return DESKC.v && Date.now() - DESKC.at < 2000 ? DESKC.v : null; }
function deskFresh() { const v = desk(); DESKC.at = Date.now(); DESKC.v = v; return v; }
/* serve the snapshot; if it is cold, build once into it (never hand out a half-built object) */
function deskS() { return deskCached() || deskFresh(); }
function desk() {
  const rows = ON().map(marketRow), live = rows.filter(x => x.live).length, ready = rows.filter(x => x.ready).length;
  const deriv = MARKETS.filter(a => a.src === 'deriv'), dLive = deriv.filter(a => F.live[a.sym] && Date.now() - F.live[a.sym].at < 30e3).length;
  const cur = cursor && S[cursor] && S[cursor].snap ? { sym: cursor, price: marketRow(BY[cursor]).price, h4: S[cursor].snap.a3.tiles.h4, age: F.live[cursor] ? Date.now() - F.live[cursor].at : null, live: F.isLive(BY[cursor]) } : null;
  const h4 = rows.reduce((o, x) => { if (x.ready) o[x.h4 === 1 ? 'up' : x.h4 === -1 ? 'dn' : 'flat']++; return o; }, { up: 0, dn: 0, flat: 0 });
  const liveSig = signals.filter(s => !s.bt && sigOn(s)), all = signals.filter(sigOn).sort((x, y) => y.t - x.t);
  const eq = equity();
  const curve = []; let e = settings.account; liveSig.filter(s => s.traded && !isOpen(s)).sort((x, y) => x.closed - y.closed).forEach(s => { e += s.pnl; curve.push([s.closed, Math.round(e * 100) / 100]); });
  return {
    now: Date.now(), started: STARTED, markets: rows, total: rows.length, all: MARKETS.length, live, ready, arriving: rows.filter(x => !x.ready && !(x.cls === 'synthetic' && settings.synthSignals !== true)).length,
    classes: CLASSES.map(c => ({ cls: c, n: MARKETS.filter(a => a.cls === c).length, on: !F.off.has(c) })), batch: batch + 1, batches: BATCHES, scanAll, closedScans, evals,
    deriv: { n: deriv.length, live: dLive, connected: F.deriv.status.connected, err: F.deriv.status.err }, cursor: cur, h4,
    feeds: { okx: F.liveStatus.okx, yahoo: F.liveStatus.yahoo, oanda: F.liveStatus.oanda, deriv: { connected: F.deriv.status.connected, at: F.deriv.status.at } },
    signals: all.slice(0, 150).map(slimSig), openCount: liveSig.filter(isOpen).length, openTraded: liveSig.filter(s => isOpen(s) && s.traded).length,
    equity: Math.round(eq * 100) / 100, curve, settings, stats: { live: stats(liveSig), bt: stats(signals.filter(s => s.bt && sigOn(s))) },
    console: log.slice(0, 150), td: (() => { try { return tdPayload(); } catch (e) { return null; } })(), push: { phones: Push.count(), ntfy: Push.ntfyTopic() }, news: { sources: news.sources, total: news.total, headlines: news.items.length, moving: news.items.filter(x => x.moving).length },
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
  const st = S[sym];
  if (RNG(a)) { st.wantAt = Date.now(); if (!st.snap && !st.lazyBusy) { st.lazyBusy = true; refresh(st, { m5: true, htf: true }).then(() => analyse(st, false)).catch(() => {}).finally(() => { st.lazyBusy = false; }); } }   // v1.9.25 load on demand
  let P0 = st.P; if (!P0 && st.snap && RNG(a) && st.m5 && st.h1) { try { P0 = E.prepare(a, withLive(st), st.h1, st.h4, settings); } catch (e) { P0 = null; } }   // v1.9.25
  if (!st.snap || !P0) return { sym, pending: true, err: st.err, row: marketRow(a) };
  const P = P0, j = P.m5.length - 1;
  let candles, stLine = null, ema = null, ind = null;
  const pick = (bars, n) => bars.slice(-n), TI = require('./lib/topind'), cry = a.cls === 'crypto';   /* v2.0.16 📊 top indicators */
  if (tf === '5m') {
    const n = 160, from = Math.max(0, P.m5.length - n);
    candles = P.m5.slice(from).map((c, i) => [c.t, c.o, c.h, c.l, c.c, P.ha.o[from + i], P.ha.h[from + i], P.ha.l[from + i], P.ha.c[from + i]]);
    stLine = Array.from(P.st.line.slice(from)).map((v, i) => [r(v, a.dp + 1), P.st.dir[from + i]]);
    ema = Array.from(P.p5.ema.slice(from)).map(v => r(v, a.dp + 1));
    try { ind = TI.compute(P.m5, from, a.dp, { crypto: cry }); } catch (e) { ind = null; }
    if (P.forming) { const f = P.forming, hO = (P.ha.o[j] + P.ha.c[j]) / 2, hC = (f.o + f.h + f.l + f.c) / 4; candles.push([f.t, f.o, f.h, f.l, f.c, hO, Math.max(f.h, hO, hC), Math.min(f.l, hO, hC), hC, 1]); }
  } else {
    const pk = tf === '15m' ? P.p15 : tf === '1h' ? P.p1 : P.p4, bars = pick(pk.b, 140), off = pk.b.length - bars.length;
    const ha = require('./lib/indicators').heikin(pk.b), stt = require('./lib/indicators').supertrend(pk.b, pk.atr, settings.stMult);
    candles = bars.map((c, i) => [c.t, c.o, c.h, c.l, c.c, ha.o[off + i], ha.h[off + i], ha.l[off + i], ha.c[off + i]]);
    stLine = Array.from(stt.line.slice(off)).map((v, i) => [r(v, a.dp + 1), stt.dir[off + i]]);
    ema = Array.from(pk.ema.slice(off)).map(v => r(v, a.dp + 1));
    try { ind = TI.compute(pk.b, off, a.dp, { crypto: cry, week: tf === '4h' }); } catch (e) { ind = null; }
  }
  if (ind) try { ind.keys = TI.keyLevels(P.p4 && P.p4.b && P.p4.b.length > 150 ? P.p4.b : P.p1 && P.p1.b, a.dp, cry); } catch (e) { }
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
  return { sym, a: { sym: a.sym, name: a.name, cls: a.cls, dp: a.dp, pt: a.pt, unit: a.unit, tv: a.tv, src: a.src, delay: a.delay || 0, contract: a.contract }, row: marketRow(a), tf, candles, stLine, ema, ind, ov: tf === '5m' ? st.ov : htfOverlays(st, P, tf), snap: st.snap, sigs, plans, planNote, alc: st.form && st.form.alc || null, today, usdPt,
    headlines: News.relevantHeadlines ? news.items.filter(it => (a.ccy || []).some(c => it.effects[c] !== undefined) || (a.ent && it.effects[a.ent] !== undefined)).slice(0, 8) : [],
    mnews: (() => { const cc = a.ccy || [], now = Date.now(); return { ccy: cc, at: news.fastAt || news.at, cal: (news.calendar || []).filter(e => cc.includes(e.country) && (e.impact === 'High' || e.impact === 'Medium') && e.t > now - 2 * 3600e3 && e.t < now + 72 * 3600e3).sort((x, y) => x.t - y.t).slice(0, 6) }; })() };   // v1.9.18 📰
}
function newsPayload() {
  const ent = news.entities || {}, g = e => Math.round(((ent[e] && ent[e].score) || 0) * 10);
  const chips = ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'NZD'].map(c => ({ k: c, v: g(c) })).concat([{ k: 'Gold', v: g('GOLD') }, { k: 'Oil', v: g('OIL') }, { k: 'US stocks', v: g('STOCKS') }, { k: 'Crypto', v: g('CRYPTO') }]);
  const now = Date.now(), day = dayKey(now);
  const cal = news.calendar.filter(e => e.t > now - 6 * 3600e3 && e.t < now + 6 * 86400e3).sort((x, y) => x.t - y.t);
  const hi = news.calendar.filter(e => dayKey(e.t) === day && e.impact === 'High').length, med = news.calendar.filter(e => dayKey(e.t) === day && e.impact === 'Medium').length;
  const tone = Object.values(ent).reduce((x, v) => x + v.score, 0);
  return { sources: news.sources, total: news.total, status: news.status, at: news.at, fastAt: news.fastAt || null, preAlertMin: NEWS_PREALERT_MIN, voicePreAlertMin: NEWS_VOICE_PREALERT_MIN, items: news.items.slice(0, 250).map(({ effects, ents, ...x }) => ({ ...x, ents })), chips, calendar: cal, high: hi, med, tone: tone > 1 ? 'RISK-ON' : tone < -1 ? 'RISK-OFF' : 'NEUTRAL', calSrc: news.calendar[0] && news.calendar[0].src };
}

// ── HTTP
// v1.5.8 Education video lessons — stored in the GitLab repo, fetched once to data/edu, then served from disk with Range (seeking) support
const EDU_SRC = process.env.EDU_SRC || 'https://gitlab.com/gregballerz/sentinel-fx-prime/-/raw/main/edu/', EDU_DIR = path.join(DATA, 'edu'), eduGet = {};
function eduFetch(name) {
  const f = path.join(EDU_DIR, name);
  if (fs.existsSync(f)) return Promise.resolve(f);
  return eduGet[name] || (eduGet[name] = (async () => {
    fs.mkdirSync(EDU_DIR, { recursive: true });
    for (let k = 0; k < 3; k++) {
      try { const r = await fetch(EDU_SRC + name); if (r.ok) { const b = Buffer.from(await r.arrayBuffer()); if (b.length > 100000) { fs.writeFileSync(f + '.part', b); fs.renameSync(f + '.part', f); return f; } } } catch {}
      await new Promise(z => setTimeout(z, 2000 * (k + 1)));
    }
    throw new Error('lesson video unavailable');
  })().finally(() => { delete eduGet[name]; }));
}
async function eduVideo(name, req, res) {
  let vf; try { vf = await eduFetch(name); } catch { return send(res, 503, 'The lesson video is still loading. Try again in a minute.', 'text/plain'); }
  const size = fs.statSync(vf).size, rg = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  const h = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=604800' };
  if (rg) {
    const a = rg[1] === '' ? Math.max(0, size - (+rg[2] || 0)) : +rg[1], b = rg[1] !== '' && rg[2] !== '' ? Math.min(+rg[2], size - 1) : size - 1;
    if (a >= size || a > b) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); return res.end(); }
    res.writeHead(206, { ...h, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': b - a + 1 });
    return req.method === 'HEAD' ? res.end() : fs.createReadStream(vf, { start: a, end: b }).pipe(res);
  }
  res.writeHead(200, { ...h, 'Content-Length': size });
  return req.method === 'HEAD' ? res.end() : fs.createReadStream(vf).pipe(res);
}
/* v2.3.05 owner: "real Christmas songs" — full recordings live in data/xmas-songs (kept out of the packed build) */
function xmasSong(n, req, res, dir) {
  const f = path.join(DATA, dir || 'xmas-songs', n + '.mp3');   /* v2.3.45 also serves data/folder-songs */
  if (!fs.existsSync(f)) return send(res, 404, 'not found', 'text/plain');
  const size = fs.statSync(f).size, rg = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  const h = { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=604800' };
  if (rg) {
    const a = rg[1] === '' ? Math.max(0, size - (+rg[2] || 0)) : +rg[1], b = rg[1] !== '' && rg[2] !== '' ? Math.min(+rg[2], size - 1) : size - 1;
    if (a >= size || a > b) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); return res.end(); }
    res.writeHead(206, { ...h, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': b - a + 1 });
    return req.method === 'HEAD' ? res.end() : fs.createReadStream(f, { start: a, end: b }).pipe(res);
  }
  res.writeHead(200, { ...h, 'Content-Length': size });
  return req.method === 'HEAD' ? res.end() : fs.createReadStream(f).pipe(res);
}
setTimeout(() => { (async () => { for (let i = 1; i <= 6; i++) await eduFetch(`edu${i}-v1.mp4`).catch(() => {}); })(); }, 90e3);   // warm the cache after boot
const MIME = { '.jpg': 'image/jpeg', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.apk': 'application/vnd.android.package-archive', '.woff2': 'font/woff2', '.woff': 'font/woff', '.pdf': 'application/pdf', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.csv': 'text/csv; charset=utf-8' };
const zlib = require('zlib');
const GZC = new Map();   /* v2.1.3 gzip memo for static assets */
const send = (res, code, body, type = 'application/json') => {
  if (res._addItems && res._addItems.length && body && typeof body === 'object' && Array.isArray(body.items)) body = { ...body, items: body.items.concat(res._addItems) };   // v1.6.0 chat items
  let buf = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  const h = { 'Content-Type': type, 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*', 'Vary': 'Accept-Encoding' };
  const ae = (res.req && res.req.headers['accept-encoding']) || '';
  if (code === 200 && !/android/.test(type) && res.req && res.req.method === 'GET') {   // v1.4.2 data saver: same data -> 304 (a few bytes)
    const et = 'W/"' + require('crypto').createHash('md5').update(buf).digest('base64').slice(0, 22) + '"';
    h['ETag'] = et; h['Cache-Control'] = 'no-cache';
    if (res.req.headers['if-none-match'] === et) { res.writeHead(304, { 'ETag': et, 'Cache-Control': 'no-cache', 'Vary': 'Accept-Encoding' }); res.end(); return; }
  }
  if (/gzip/.test(ae) && buf.length > 1400 && !/image\/|android/.test(type)) { try {
    /* v2.1.3 gzip result kept per asset: re-compressing app.js on every open was stalling the event loop */
    const ck = /^(text\/javascript|text\/css)/.test(type) ? type + '|' + buf.length + '|' + (h.ETag || '') : null;
    if (ck && GZC.has(ck)) { buf = GZC.get(ck); }
    else { buf = zlib.gzipSync(buf, { level: 6 }); if (ck) { if (GZC.size > 12) GZC.clear(); GZC.set(ck, buf); } }
    h['Content-Encoding'] = 'gzip';
  } catch {} }
  if (/android/.test(type)) h['Content-Length'] = String(buf.length);
  res.writeHead(code, h); res.end(buf);
};
async function readBodyBig(req, max) { const parts = []; let n = 0; for await (const c of req) { n += c.length; if (n > max) return { _tooBig: true }; parts.push(c); } try { return JSON.parse(Buffer.concat(parts).toString('utf8') || '{}'); } catch { return {}; } }   // v1.7.0 John files
async function readBody(req) { let b = ''; for await (const c of req) { b += c; if (b.length > 1e5) break; } try { return JSON.parse(b || '{}'); } catch { return {}; } }

// ───────── OWNER LOCK: the whole app opens only with the owner password (owner request, Nov 6).
// Lock is set in code so a redeploy or restart can never unlock it early.
// SENTINEL METALS: private (owner password) until the owner says to open it. Set in code so a restart can never unlock it.
const UNLOCK_AT = Infinity;
const OPEN_TILL = settings.openTill || 0;   /* v2.1.13 🗓 30-day open window — auto re-locks */
const openDays = () => OPEN_TILL ? Math.max(0, Math.ceil((OPEN_TILL - Date.now()) / 86400000)) : 0;
const isLocked = () => (settings.lockOn === false || (OPEN_TILL && Date.now() < OPEN_TILL)) ? false : true;   /* v2.0.81 👑 owner switch: Owner panel → Lock OFF / Lock ON (persists in settings.json) */
const LOCK_COOKIE = 'sfx_own';
/* v2.1.13 🗓 owner entry link during the open window: /own?k=<token> sets the cookie, then loads the desk */
function openWindowLink(url, res) {
  const k = String(url.searchParams.get('k') || '');
  if (!k || !OPEN_TOKEN || k !== OPEN_TOKEN || !(Date.now() < (settings.openTill || 0))) return false;
  res.writeHead(302, { 'Set-Cookie': `${LOCK_COOKIE}=${encodeURIComponent(k)}; Path=/; Max-Age=${30*86400}; HttpOnly; SameSite=Lax`, Location: '/' });
  res.end(); return true;
}
const lockFails = new Map();   // ip -> { n, until }
/* 2.1.56 Wispbyte: every Set-Cookie used to carry `Secure`. On a plain-http host (78.154.103.39:11113) browsers
   drop those cookies silently, so the PIN was accepted, the redirect fired, and the page never saw a session —
   'Welcome back, Boss' on repeat. Cookies still work on https without the flag; they now work on http too. */
const cookieOf = (req, k) => { const m = String(req.headers.cookie || '').split(/;\s*/).find(x => x.startsWith(k + '=')); return m ? decodeURIComponent(m.slice(k.length + 1)) : ''; };
const OPEN_TOKEN = settings.openToken || null;   /* v2.1.13 🗓 private key for the open window — never shown to members */
const isOwnerReq = req => {
  const k = cookieOf(req, LOCK_COOKIE);
  if (k && ownerOk(k)) return odevOk(req);   /* owner key + server-signed enrolled-device cookie */
  /* v2.1.13 🗓 during the open window the owner link /own?k=<token> grants the owner panel without the password */
  if (k && OPEN_TOKEN && k === OPEN_TOKEN && Date.now() < (settings.openTill || 0)) return true;
  return false;
};
/* clears a stale member-account cookie so the browser cannot sit on "member" while holding a valid owner key */
const RESET_ACC = res => { try { res.setHeader('Set-Cookie', [`sfx_acc=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`, `sfx_mem=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`, `sfx_sess=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`]); } catch (e) { } };
// ── v1.5.2 FORMING ALERTS (owner Nov 10: "alerts on a forming on a quality score from 60% upward"). Display alert only — never a
// signal, never sent to cTrader. Once per setup (market + direction); re-arms when quality falls under 55 or the setup goes away.
// Max 3 per market per Lagos day. Goes to the owner's phones + owner ntfy + members with Push alerts AND Forming fully unlocked.
const FORM_ALERT_Q = 60, FORM_ALERT_RESET = 55, FORM_ALERT_DAY = 3, FA = { seeded: !!process.env.FA_TEST, on: {}, day: '', n: {}, boot: Date.now() };   /* v2.2.23: boot stamp — the first pass after a restart only silences formations that are already OLD; fresh ones stay eligible */
function formAlerts() {
  if (!S || !Object.keys(S).length) return; let rows; try { rows = formingPayload().markets; } catch { return; }
  const now = Date.now(), day = new Date(now + 3600e3).toISOString().slice(0, 10); if (FA.day !== day) { FA.day = day; FA.n = {}; }
  const fire = [];
  for (const m of rows) {
    const f = m.f, q = f && f.pq && f.pq.q != null ? +f.pq.q : null, pl = f && f.plan, live = f && f.d && pl && q != null && !['closed', 'off', 'go'].includes(f.stage) && !m.open;
    const rec = FA.on[m.sym];
    const fid = pl && pl.formedAt ? +pl.formedAt : 0;   /* v2.2.23: a formation is d + formedAt — a same-direction rebuild must be re-eligible */
    if (!live || q < FORM_ALERT_RESET || (rec && (rec.d !== f.d || (fid && rec.f !== fid)))) { if (rec && (!live || q < FORM_ALERT_RESET || rec.d !== f.d || (fid && rec.f !== fid))) delete FA.on[m.sym]; if (!live || q < FORM_ALERT_RESET) continue; }
    if (q < FORM_ALERT_Q || FA.on[m.sym]) continue;
    const px = +m.price, dd = f.d, tp1 = pl.tps && pl.tps[0] != null ? +pl.tps[0] : null;
    if (!isFinite(px) || (px - pl.sl) * dd <= 0 || (tp1 != null && (px - tp1) * dd >= 0)) continue;   // v1.5.3: no alert if price is beyond the SL or already past TP1
    if (!FA.seeded) { if (+pl.formedAt < FA.boot - 2 * 3600e3) FA.on[m.sym] = { d: f.d, f: fid, at: now, q }; continue; }   /* v2.2.23 first pass: silence only formations already ≥2h old at boot (no restart blast); never fire on the very first pass */
    if (!m.live || (FA.n[m.sym] || 0) >= FORM_ALERT_DAY) continue;   /* v2.2.23: a dead feed or a spent daily cap must NOT mark the formation seen — retry next minute */
    FA.on[m.sym] = { d: f.d, f: fid, at: now, q };
    FA.n[m.sym] = (FA.n[m.sym] || 0) + 1;
    fire.push({ forming: true, rel: Number.isFinite(+pl.formedAt) && +pl.formedAt > 0 ? +pl.formedAt : now, id: 'form-' + m.sym + '-' + now, sym: m.sym, dir: f.d === 1 ? 'BUY' : 'SELL', pq: Math.round(q), band: f.pq.band || '', fam: pl.fam || f.best || 'PRIME', pct: Math.round(f.pct || pl.progress || 0),
      now: +(+m.price).toFixed(m.dp), pend: Math.abs(m.price - pl.entry) > 0.12 * Math.abs(pl.entry - pl.sl) ? (f.d === 1 ? 'down' : 'up') : '',
      entry: +(+pl.entry).toFixed(m.dp), sl: +(+pl.sl).toFixed(m.dp), tp1: pl.tps && pl.tps[0] != null ? +(+pl.tps[0]).toFixed(m.dp) : null });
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
  onPub: t => { const a = BY[t.sym]; const dp = a ? a.dp : (t.dp || 5), x = n => +(+n).toFixed(dp);   /* v1.9.34 📒 FORMING SIGNAL → every phone */
    setImmediate(() => { try { SUPER.onSignal('F', { id: t.id, sym: t.sym, d: t.d, entry: t.entry, sl: t.sl, tp: t.tp, q: t.q, dp }); } catch (e) { console.error('[super F]', e.message); } });   /* v1.9.55 🏆 */
    say('FSIG', `📒 FORMING SIGNAL ${t.side} ${t.sym} @ ${x(t.entry)} · SL ${x(t.sl)} · TP1 ${x(t.tp)} · Q ${t.q} · ${t.pct}%`, t.sym, 'ok');
    Push.sendAll({ fsig: true, id: t.id, sym: t.sym, dir: t.side, fam: 'FORMING', o98: /^(D98|C98|M98):/.test(t.src || '') ? t.src.slice(0, 3).toLowerCase() + '|' + t.src.slice(4) : undefined, pq: t.q, entry: x(t.entry), sl: x(t.sl), tp1: x(t.tp), title: `📒 FORMING SIGNAL · ${t.side === 'BUY' ? '🟢' : '🔴'} ${t.side} ${t.sym} · Q${t.q}`, body: `🕒 Released ${watHM(Date.now())} WAT\nEntry ${x(t.entry)} (market now) · ⛔ SL ${x(t.sl)} · 🎯 TP1 ${x(t.tp)} — close all at TP1\nSmall target, full stop: use small lots and keep the stop loss.` }).catch(e => console.error('[fsig push]', e.message)); },
  onPubClose: t => { const a = BY[t.sym]; const dp = a ? a.dp : (t.dp || 5); try { SUPER.onClose('F', t.id, t.R, t.exit, t.why); } catch (e) { }   /* v1.9.55 🏆 */
    Push.sendAll({ fsig: true, id: t.id + '-x', sym: t.sym, dir: t.side, exit: false, title: `${t.R >= 0 ? '✅' : '❌'} FORMING ${t.side} ${t.sym} · ${t.why} · ${t.R >= 0 ? '+' : ''}${(+t.R).toFixed(2)}R`, body: `Closed at ${(+t.exit).toFixed(dp)} (${t.why}). Every result is counted in the Forming signals record.` }).catch(() => {}); if (t.ext === 'D98' || t.ext === 'C98' || t.ext === 'M98') p98Also({ fsig: true, id: t.id + '-x', sym: t.sym, dir: t.side, exit: false, title: `${t.R >= 0 ? '✅' : '❌'} FORMING ${t.side} ${t.sym} · ${t.why} · ${t.R >= 0 ? '+' : ''}${(+t.R).toFixed(2)}R`, body: `Closed at ${(+t.exit).toFixed(dp)} (${t.why}).` }); },   /* v2.0.33 💳 98 members */
  onGuard: (g, s) => { Push.sendOwner({ owner: true, title: '⏸ Forming signals PAUSED (safety switch)', body: g.why + ' No new forming signals or auto-trades until you resume them on the Signals page.', tag: 'warning', p: 5 }, owner.endpoints || [], owner.topic).catch(() => {}); },
  onExtPub: t => { const a = BY[t.sym]; const dp = a ? a.dp : (t.dp || 5), x = n => (+n).toFixed(dp);   /* v1.9.75 🏦/💧 → 📒 FORMING · every phone */
    Push.sendAll({ fsig: true, id: t.id, sym: t.sym, dir: t.side, fam: 'FORMING', o98: /^(D98|C98|M98):/.test(t.src || '') ? t.src.slice(0, 3).toLowerCase() + '|' + t.src.slice(4) : undefined, entry: +x(t.entry), sl: +x(t.sl), tp1: t.tp != null ? +x(t.tp) : null, title: `📒 FORMING SIGNAL · ${t.side === 'BUY' ? '🟢' : '🔴'} ${t.side} ${t.sym} · ${t.fam}`, body: `🕒 Released ${watHM(Date.now())} WAT\nEntry ${x(t.entry)} (market now) · ⛔ SL ${x(t.sl)} · ` + (t.tp != null ? `🎯 TP ${x(t.tp)}` : `🎯 exit: ${t.exitTxt || 'by the rule'}`) + ((t.ext === 'D98' || t.ext === 'C98' || t.ext === 'M98') && t.exitTxt ? `\n${t.exitTxt}` : '') + `\n${t.why0 || ''}` }).catch(() => {}); if (t.ext === 'D98' || t.ext === 'C98' || t.ext === 'M98') p98Also({ fsig: true, id: t.id, sym: t.sym, dir: t.side, fam: 'FORMING', entry: +x(t.entry), sl: +x(t.sl), tp1: t.tp != null ? +x(t.tp) : null, title: `📒 FORMING SIGNAL · ${t.side === 'BUY' ? '🟢' : '🔴'} ${t.side} ${t.sym} · ${t.fam}`, body: `Entry ${x(t.entry)} (market now) · ⛔ SL ${x(t.sl)} · 🎯 TP ${t.tp != null ? x(t.tp) : '-'}` + (t.exitTxt ? `\n${t.exitTxt}` : '') }); },   /* v2.0.33 💳 98 members */
  onRuleDel: t => { const a = BY[t.sym]; const dp = a ? a.dp : (t.dp || 5);   /* v1.9.99 rule-exit drop → deleted: tell every phone + close the cTrader copy */
    if (!t.ext) try { CT.extClose(t.id, 'exit rule: ' + t.why).catch(() => {}); } catch (e) { }   // 🏦/💧/🧱 rows: extForm already closes the cTrader copy
    Push.sendAll({ fsig: true, id: t.id + '-x', sym: t.sym, dir: t.side, exit: false, title: `🗑 FORMING ${t.side} ${t.sym} · signal removed (exit rule)`, body: `Dropped by its exit rule (${t.why}) at ${(+t.exit).toFixed(dp)}. Close it now if you are in. Deleted from the board, not counted in the record.` }).catch(() => {}); },
  onExtGuard: (g) => { Push.sendOwner({ owner: true, title: '⏸ 🏦/💧 → Forming lane PAUSED (safety switch)', body: g.why + ' Wall Street + Liquidity signals stop going to Forming and auto-trade until you resume them.', tag: 'warning', p: 5 }, owner.endpoints || [], owner.topic).catch(() => {}); },
  onEntry: t => { const a = BY[t.sym]; if (a && !t.ext) e98Hook('FORM', { id: t.id, sym: t.sym, d: t.d, entry: t.entry, sl: t.sl, tp: t.tp, dp: a.dp });   /* v2.0.40 🎯 98 version of every 📒 Forming signal */
    if (!a || t.noCT) return; CT.onSignal({ forming: true, ext: t.ext || undefined, ref: t.src || undefined, id: t.id, sym: t.sym, side: t.side, d: t.d, grade: 'FORM', t: t.at, entry: t.entry, sl: t.sl, tps: [t.tp], p1: t.plan ? t.plan.p1 : undefined, lock: t.plan ? t.plan.lock : undefined, prime: null }, a).catch(() => {}); } });
/* v1.9.52k FULL CHECK (owner Nov 16 "Both 1 and 2"). Deep test 2009-2026, 30 markets: Forming 32,553 · 91.4% · −830R; + full check −511R;
   + full check + 4H A/B zone on the 7 markets chosen on 2009-2019 → unseen 2020-2026: 83 · 96.4% · +1.7R (research/FULL_CHECK_TEST.md). */
const FC_MKTS = new Set(['AUDCAD', 'CADJPY', 'EURCHF', 'EURGBP', 'EURJPY', 'EURNZD', 'NZDJPY']);
function fullCheck(t, f) {
  const s = (f && f.setups && f.setups[0] && f.setups[0].s) || [], g = k => { const v = s.find(x => x[0] === k); return v ? v[1] : null; };
  const rev = t.fam === 'REVERSION', rv = f && f.rev;
  const chk = rev ? [['1H stretch ≥ 3 ATR', !!(rv && Math.abs(+rv.z) >= 3)], ['spread ≤ 3% of stop', !!(rv && rv.spreadOk)], ['no high-impact news', g('news') !== 0]]
    : [['Weekly + Daily agree', g('w1d1') === 1], ['4H + 1H trend agree', g('t4h') === 1 && g('t1h') === 1], ['SMC 1H break', g('smc1h') === 1], ['SMC 4H break', g('smc4h') === 1], ['London / New York session', g('session') === 1], ['spread ≤ 3% of stop', g('spread') === 1], ['no high-impact news', g('news') !== 0]];
  const full = chk.every(c => c[1]);
  let star = false; try { const v = isdOne(t.sym, 'H4', Date.now()), A = v && v.atr; if (A) star = (v.zones || []).some(x => x.d === t.d && x.st !== 'broken' && x.st !== 'dead' && /^[AB]/.test(x.grade || '') && t.entry >= x.bot - 0.5 * A && t.entry <= x.top + 0.5 * A); } catch (e) { }
  chk.push(['⭐ strong 4H A/B zone with it', star], ['proven market (1 of 7)', FC_MKTS.has(t.sym)]);
  return { tier: full && star && FC_MKTS.has(t.sym) ? 'strong' : full ? 'full' : 'watch', chk };
}
FL.setGate(fullCheck);
setTimeout(() => setInterval(() => { try { if (S && Object.keys(S).length) FL.scan(formingPayload().markets); } catch (e) { console.error('[formlog]', e.message); } }, 60e3), 150e3);
try { Push.setViewers(() => MB.endpointsWith(['oview', 'ov_alerts'])); } catch (e) { }   /* v2.0.68 👁 */
const pushGate98 = () => isLocked() ? { endpoints: [...(owner.endpoints || []), ...MB.alertEndpoints()], topic: owner.topic || null } : null; Push.setGate(pushGate98);   // v1.5: + members with Push alerts unlocked (web push only; the ntfy topic stays the owner's)   // alerts: owner only while locked
async function payRoute(req, res, url) {   /* v2.0.33 💳 OBSIDIAN 98 sales */
  const p = url.pathname, site = (String(req.headers['x-forwarded-proto'] || 'https').split(',')[0]) + '://' + (req.headers.host || 'gbfxprime.alwaysdata.net');
  try {
    if (p === '/join' || p === '/join/' || p === '/buy') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); return res.end(PAY.page()); }
    if (p === '/pay/return') { const o = String(url.searchParams.get('o') || url.searchParams.get('reference') || '').replace(/[^A-Z0-9-]/gi, '').slice(0, 40); if (o) await PAY.psVerify(o).catch(e => console.log('[PAY] verify ' + e.message)); res.writeHead(302, { Location: '/join?o=' + encodeURIComponent(o), 'Cache-Control': 'no-store' }); return res.end(); }
    if (p === '/api/pay/info' && req.method === 'GET') return send(res, 200, PAY.info());
    if (p === '/api/pay/status' && req.method === 'GET') { const o = String(url.searchParams.get('o') || ''); let st = PAY.status(o); if (st.status === 'pending' && st.kind === 'paystack') { await PAY.psVerify(o).catch(() => {}); st = PAY.status(o); } return send(res, 200, st); }
    if (p === '/api/pay/hook' && req.method === 'POST') { const parts = []; let n = 0; for await (const c of req) { n += c.length; if (n > 2e5) break; parts.push(c); } const ok = await PAY.psHook(Buffer.concat(parts).toString('utf8'), req.headers['x-paystack-signature']).catch(e => { console.log('[PAY] hook ' + e.message); return false; }); return send(res, ok ? 200 : 401, { ok }); }
    if (p === '/api/pay/start' && req.method === 'POST') { if (payRL(req)) return send(res, 429, { error: 'Too many tries — wait 10 minutes' }); return send(res, 200, await PAY.psStart(await readBody(req), site)); }
    if (p === '/api/pay/bank' && req.method === 'POST') { if (payRL(req)) return send(res, 429, { error: 'Too many tries — wait 10 minutes' }); return send(res, 200, PAY.bankClaim(await readBody(req), site)); }
    return send(res, 404, { error: 'not found' });
  } catch (e) { return send(res, 400, { error: e.message }); }
}
/* v2.0.96 + v2.1.35: static assets MUST load while the app is locked, otherwise /app.js answered with the login HTML (200) and the
   phone cached that as the script. IMPORTANT: '/' and '/index.html' MUST NOT be in LOCK_OPEN — when locked, '/' must show LOCK_PAGE2
   (Sign in / 👑 Owner panel) instead of stranding the phone on a dead 'Loading markets…' shell! */
const LOCK_OPEN = new Set(['/oracle', '/oracle/', '/oracle.html', '/api/oracle', '/app.js', '/xmas.js', 'xmas.js', '/xmas.js', 'xmas.js', '/dress.js', 'dress.js', '/xmas.js', 'xmas.js', '/dress.js', 'dress.js', '/xmas.js', 'xmas.js', '/dress.js', 'dress.js', '/xmas.js', 'xmas.js', '/dress.js', 'dress.js', '/app.css', '/fonts/inter.woff2', '/fonts/orbitron.woff2', '/favicon.ico', '/privacy', '/privacy/', '/privacy.html', '/terms', '/terms/', '/terms.html', '/ctrader/callback', '/SentinelFXPrime.apk', '/SentinelFXPrime-owner.apk', '/download', '/download/', '/download.html', '/api/health', '/api/agent-status', '/api/unlock', '/sw.js', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png', '/icon-maskable-512.png']);
const LOCK_ASSET = /\.(?:js|css|woff2?|png|jpe?g|webp|svg|ico|webmanifest|apk|mp3|ogg|m4a)$/i;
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
 try{const r=await fetch('/api/unlock',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({key:v,did:(function(){try{return JSON.parse(localStorage.getItem('sfx.did')||'""')}catch(e){return''}})()})});const j=await r.json().catch(()=>({}));
  if(r.ok&&j.ok){try{localStorage.setItem('sfx.owKey',JSON.stringify(v))}catch(e){}m.style.color='#86efac';m.textContent='Welcome back.';location.replace(location.pathname+location.search);return}
  m.style.color='#fca5a5';m.textContent=auto?'':(j.error||'Wrong password');}catch(e){m.style.color='#fca5a5';m.textContent='No connection — try again';}}
f.onsubmit=e=>{e.preventDefault();const v=k.value.trim();if(v)go(v)};
try{const s=JSON.parse(localStorage.getItem('sfx.owKey')||'""');if(s)go(s,true)}catch(e){}
</script></body></html>`;
const MEM_COOKIE = 'sfx_mem', ACC_COOKIE = 'sfx_acc';
/* v1.9.43 who is this phone: old code login → account with a working code → FREE account (Forming preview only) */
function memOfLive(req) {
  /* v1.9.45: code-only login ended — everyone uses an account (old sfx_mem cookies are ignored) */
  const a = ACC.fromCookie(cookieOf(req, ACC_COOKIE)); if (!a) { const cm = MB.fromCookie(cookieOf(req, MEM_COOKIE)); return cm || null; }   /* v2.3.47 code-only login is back: the owner's code opens at once (one phone per code) */
  const needVer = MAIL.ready() && !a.ver, o = needVer ? {} : MB.ofAcc(a);
  if (o.m) { Object.defineProperty(o.m, '_acc', { value: a, configurable: true, writable: true, enumerable: false }); return o.m; }   /* never saved into members.json */
  return { id: 'a:' + a.id, free: true, needVer, _acc: a, name: a.fname ? a.fname + ' ' + a.lname : a.email.split('@')[0], email: a.email, code: null, feats: [], endpoints: [], why: o.why || '' };
}
/* 🔑 signed stay-signed-in cookie (owner Dec27: "subscribers are being asked for password over again") — a deploy wipes accounts.json/members.json, killing the stored-token cookies. At login the server also sets sfx_sess: an HMAC-signed snapshot (feats frozen at login, 30 days) keyed by an env secret that survives deploys. Live records always win when they exist (owner pause/feats/moves apply at once); the signed snapshot only fills in after a wipe. An account that still exists live but whose token no longer matches (logged in on another phone) is NOT resurrected. */
const SESS_COOKIE = 'sfx_sess', SESS_TTL = 30 * 864e5;
function sessMake(p) { if (!SESS_ON || !p) return ''; p.exp = Date.now() + SESS_TTL; const b = Buffer.from(JSON.stringify(p)).toString('base64url'); const sig = crypto.createHmac('sha256', SESS_SECRET).update(b).digest('hex'); return `${SESS_COOKIE}=${b}.${sig}; Path=/; Max-Age=${Math.round(SESS_TTL / 1000)}; HttpOnly; SameSite=Lax`; }
function sessAcc(a) { const o = MB.ofAcc(a), m = o && o.m; return sessMake({ k: 'acc', id: a.id, email: a.email, name: a.fname ? a.fname + ' ' + a.lname : String(a.email || '').split('@')[0], code: (m && m.code) || a.code || null, feats: m ? (m.feats || []) : [], ver: !!a.ver, did: a.did || '', fname: a.fname || '', lname: a.lname || '', country: a.country || '', tel: a.tel || '', dob: a.dob || '', terms: a.terms || 0 }); }
function sessMem(m) { return sessMake({ k: 'mem', id: m.id, code: m.code, name: m.name, feats: m.feats || [], did: m.did || '' }); }
function sessRead(req) { try { if (!SESS_ON) return null; const v = cookieOf(req, SESS_COOKIE), i = v.lastIndexOf('.'); if (i < 1) return null; const b = v.slice(0, i), sig = v.slice(i + 1); const want = crypto.createHmac('sha256', SESS_SECRET).update(b).digest('hex'); const A = Buffer.from(want, 'hex'), B = Buffer.from(sig, 'hex'); if (A.length !== B.length || !crypto.timingSafeEqual(A, B)) return null; const p = JSON.parse(Buffer.from(b, 'base64url').toString('utf8')); return p && p.exp > Date.now() ? p : null; } catch (e) { return null; } }
function sessUser(req) {
  const p = sessRead(req); if (!p) return null;
  if (p.k === 'mem') {
    const live = MB.byCode(p.code);
    if (live) { if (live.off || MB.expired(live) || (live.did && live.did !== p.did)) return null; return live; }
    return { id: p.id, code: p.code, name: p.name || 'Member', feats: Array.isArray(p.feats) ? p.feats : [], did: p.did, endpoints: [], _sess: true };
  }
  if (p.k === 'acc') {
    if (ACC.byId(p.id)) return null;   /* account exists live: a mismatched token means another phone took the login — never resurrect */
    const needVer = MAIL.ready() && !p.ver;
    const base = { id: 'a:' + p.id, _acc: { id: p.id, email: p.email, signed: true, ver: !!p.ver, fname: p.fname || '', lname: p.lname || '', country: p.country || '', tel: p.tel || '', dob: p.dob || '', terms: p.terms || 0 }, name: p.name || String(p.email || '').split('@')[0], email: p.email, code: p.code || null, endpoints: [] };
    if (needVer) return { ...base, free: true, needVer: true, feats: [] };
    return { ...base, feats: Array.isArray(p.feats) ? p.feats : [] };
  }
  return null;
}
function memOf(req) { return memOfLive(req) || sessUser(req); }
/* v1.9.45 🎟 owner → "Send code": make a code, link it to the account (unlocks now) and email it */
async function accSendCode(b, site) {
  const a = ACC.byId(String(b.id || '')); if (!a) throw new Error('unknown account');
  let m = a.code ? MB.byCode(a.code) : null; if (m && m.acc !== a.id) m = null; let made = false;
  if (!m) { const P = ACC.profOf(a), r = MB.ownerOp('create', { name: P ? P.name : a.email.split('@')[0], days: +b.days || 0 }); const L = MB.linkAcc(r.made.code, a); if (!L.ok) throw new Error(L.error); ACC.setCode(a, r.made.code); m = L.m; made = true; }
  const exp = m.exp ? new Date(m.exp).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' }) : '';
  let sent = false, mailErr = '';
  if (MAIL.ready()) { try { await MAIL.sendAccess(a.email, (ACC.profOf(a) || {}).first || '', m.code, exp, site); sent = true; } catch (e) { mailErr = e.message; } } else mailErr = 'Email is not set up';
  return { code: m.code, email: a.email, exp, sent, made, mailErr };
}
const realIp = req => { const h = req.headers; let v = h['x-forwarded-for'] || h['x-real-ip'] || h['cf-connecting-ip'] || h['true-client-ip'] || h['x-client-ip'] || ''; if (!v && h.forwarded) { const m = /for="?\[?([^;,\]"]+)/i.exec(h.forwarded); if (m) v = m[1]; } return String(v || req.socket.remoteAddress || '').split(',')[0].trim(); };
let _hdrLogged = 0;
const APKIP = new Map(), apkIp = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
function apkSeen(req) { try { const ua = String(req.headers['user-agent'] || ''); if (!/SentinelFXApp/.test(ua) || !req.headers.cookie) return; const ip = apkIp(req); if (!ip) return; APKIP.delete(ip); APKIP.set(ip, { ck: req.headers.cookie, at: Date.now() }); if (APKIP.size > 800) APKIP.delete(APKIP.keys().next().value); } catch {} }
function lockGate(req, res, url) {      // returns true when the request was answered by the lock
  const isLoginPath = url.pathname === '/login' || url.pathname === '/login/';
  if (!isLocked()) {
    if (isLoginPath) { res.writeHead(302, { Location: '/' + (url.search || ''), 'Cache-Control': 'no-store' }); res.end(); return true; }
    return false;
  }
  if (LOCK_OPEN.has(url.pathname) || (!url.pathname.startsWith('/api/') && !url.pathname.startsWith('/gs/') && LOCK_ASSET.test(url.pathname))) return false;
  if (url.pathname === '/api/alerts' && !req.headers.cookie && /SentinelFX-Android/.test(String(req.headers['user-agent'] || ''))) { const e = APKIP.get(apkIp(req)); if (e && Date.now() - e.at < 7 * 864e5) req.headers.cookie = e.ck; }   /* v1.9.70 Android alert checker */
  if (isOwnerReq(req)) {
    req.who = 'owner'; apkSeen(req);
    if (isLoginPath) { res.writeHead(302, { Location: '/' + (url.search || ''), 'Cache-Control': 'no-store' }); res.end(); return true; }
    return false;
  }
  const m = memOf(req);
  if (m) {
    req.who = 'member'; req.member = m; apkSeen(req);
    if (isLoginPath) { res.writeHead(302, { Location: '/' + (url.search || ''), 'Cache-Control': 'no-store' }); res.end(); return true; }
    return false;
  }
  if (url.pathname.startsWith('/api/owner/') && req.method === 'POST') return false;   /* v2.1.35: /api/owner/* validates body.key itself & sets sfx_own */
  if (url.pathname === '/api/hello' && req.method === 'POST') return false;   /* v2.3.80 owner Dec28: hello validates body.okey itself — it must reach the handler after a deploy wipe or the owner's phone can never re-enrol/re-register its alerts (notifications dead until manual password login) */
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/gs/api/')) { send(res, 401, { error: 'locked', locked: true }); return true; }
  const why = (cookieOf(req, MEM_COOKIE) && !cookieOf(req, ACC_COOKIE) ? (MB.whyInvalid(cookieOf(req, MEM_COOKIE)) || '') : ACC.whyInvalid(cookieOf(req, ACC_COOKIE))).replace(/[<>&"]/g, '');
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store, must-revalidate', 'X-Lock-Page': '1' }); res.end(LOCK_PAGE2.replace('%%WHY%%', why)); return true;
}
// v1.5 lock page: members log in with the access code the owner gave them (locks to this phone); the owner uses the password.
const LOCK_PAGE2 = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#000000"><title>Sentinel FX Prime · Login</title><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icon-192.png"><style>
@font-face{font-family:Inter;src:url(/fonts/inter.woff2) format('woff2');font-weight:100 900;font-display:swap}
@font-face{font-family:Orbitron;src:url(/fonts/orbitron.woff2) format('woff2');font-weight:400 900;font-display:swap}
*{box-sizing:border-box}html{background:#000}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:28px 14px 90px;background:#000;color:#e8e8e8;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;position:relative;overflow-x:hidden}
body:before{content:'';position:fixed;inset:0;pointer-events:none;background:radial-gradient(640px 420px at 50% -8%,rgba(212,175,55,.26),transparent 70%),radial-gradient(520px 420px at 105% 105%,rgba(59,158,255,.12),transparent 70%),radial-gradient(420px 360px at -10% 80%,rgba(212,175,55,.10),transparent 70%)}
body:after{content:'';position:fixed;inset:0;pointer-events:none;background-image:linear-gradient(rgba(212,175,55,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(212,175,55,.06) 1px,transparent 1px);background-size:34px 34px;-webkit-mask-image:radial-gradient(ellipse at 50% 40%,#000 25%,transparent 75%);mask-image:radial-gradient(ellipse at 50% 40%,#000 25%,transparent 75%)}
.bgc{position:fixed;left:0;right:0;bottom:0;width:100%;height:34vh;opacity:.13;pointer-events:none;z-index:0}
#f{position:relative;z-index:1;width:min(400px,100%);padding:26px 22px 20px;border-radius:22px;text-align:center;background:linear-gradient(180deg,rgba(20,18,12,.90),rgba(6,6,8,.94));-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 24px 70px rgba(0,0,0,.7),0 0 60px rgba(212,175,55,.08)}
#f:before{content:'';position:absolute;inset:0;border-radius:22px;padding:1.2px;background:linear-gradient(140deg,#f8dc85,#8a6210 35%,rgba(138,98,16,.15) 60%,#d4af37);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none}
#f.anim{animation:pop .35s ease}@keyframes pop{from{opacity:.55;transform:translateY(6px) scale(.99)}to{opacity:1;transform:none}}
.logo{width:74px;height:74px;margin:0 auto;border-radius:50%;padding:3px;background:conic-gradient(from 0deg,#f8dc85,#8a6210,#d4af37,#f8dc85);box-shadow:0 0 0 6px rgba(212,175,55,.08),0 0 34px rgba(212,175,55,.35);animation:glow 3.2s ease-in-out infinite}
.logo img{width:100%;height:100%;border-radius:50%;display:block;background:#000;object-fit:cover}
@keyframes glow{50%{box-shadow:0 0 0 9px rgba(212,175,55,.05),0 0 48px rgba(212,175,55,.5)}}
h1{font-family:Orbitron,Inter,sans-serif;font-size:21px;font-weight:800;letter-spacing:.14em;margin:14px 0 2px;background:linear-gradient(180deg,#fff3c4,#f6cc4c 45%,#b8901f);-webkit-background-clip:text;background-clip:text;color:transparent}
.by{font-size:11.5px;color:#8f8462;letter-spacing:.08em}
#tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:18px 0 12px;padding:4px;border-radius:13px;background:#0a0a0c;border:1px solid #2a2410}
#tabs button{border:0;background:transparent;color:#9b8b5a;font:700 12.5px Inter,sans-serif;padding:10px 2px;min-width:0;white-space:nowrap;border-radius:10px;cursor:pointer;transition:all .2s}
#tabs button.on{background:linear-gradient(180deg,#f8dc85,#d4af37);color:#1a1300;box-shadow:0 4px 16px rgba(212,175,55,.35)}
#sub{margin:4px 0 14px;color:#a49a7e;font-size:13.5px;line-height:1.5}
#why{margin:0 0 12px;color:#ff9b9b;font-size:13px;line-height:1.45}#why:empty{display:none}
#perk{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:-4px 0 14px}
#perk span{font-size:11.5px;color:#e8d9ae;padding:5px 9px;border-radius:999px;background:rgba(212,175,55,.08);border:1px solid rgba(212,175,55,.25)}
.in{display:block;width:100%;padding:13px 14px 13px 42px;margin:0 0 10px;border-radius:12px;border:1px solid #2b2b30;background:#0a0a0c no-repeat 14px center/18px;color:#fff;font:500 16px Inter,sans-serif;outline:none;transition:border-color .2s,box-shadow .2s}
.in::placeholder{color:#6f6a5a}.in:focus{border-color:#d4af37;box-shadow:0 0 0 3px rgba(212,175,55,.18)}
#em{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23a8925a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='2' y='4' width='20' height='16' rx='2'/%3E%3Cpath d='m22 6-10 7L2 6'/%3E%3C/svg%3E")}#pw,#pw2{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23a8925a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='3' y='11' width='18' height='11' rx='2'/%3E%3Cpath d='M7 11V7a5 5 0 0 1 10 0v4'/%3E%3C/svg%3E")}#fn,#ln{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23a8925a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='8' r='4'/%3E%3Cpath d='M4 21v-1a7 7 0 0 1 16 0v1'/%3E%3C/svg%3E")}#rc{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23a8925a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'/%3E%3Cpath d='m9 12 2 2 4-4'/%3E%3C/svg%3E");letter-spacing:.25em;text-align:center}#k{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23a8925a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='7.5' cy='15.5' r='4.5'/%3E%3Cpath d='m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3'/%3E%3C/svg%3E")}
#co{-webkit-appearance:none;appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23a8925a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='10'/%3E%3Cpath d='M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20'/%3E%3C/svg%3E"),url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23d4af37' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");background-position:14px center,right 14px center;background-size:18px,16px;padding-right:38px}
#co option{background:#0a0a0c;color:#fff}
#tl,#db{padding-left:14px}#db{color-scheme:dark;min-height:50px}
#dc{flex:none;display:flex;align-items:center;padding:0 13px;margin-bottom:10px;border-radius:12px;border:1px solid #2b2b30;background:#12100a;color:#f6cc4c;font-weight:800;font-size:15px}
.lbl{color:#a49a7e;font-size:12px;margin:0 0 5px 3px;text-align:left}
#shw{display:flex;align-items:center;gap:7px;justify-content:flex-end;margin:-4px 2px 10px;color:#8f8462;font-size:12px;cursor:pointer}#shw input{accent-color:#d4af37;margin:0}
#pr{margin:-2px 0 12px;padding:10px 12px;border-radius:12px;background:#08080a;border:1px solid #232018;text-align:left}
#pr .t{font-size:12px;color:#a49a7e;display:flex;justify-content:space-between;align-items:center}
#pr .bar{height:5px;border-radius:9px;background:#1b1a16;margin:7px 0 8px;overflow:hidden}#pbar{height:100%;width:0;border-radius:9px;transition:width .25s,background .25s}
#pr .g{display:grid;grid-template-columns:1fr 1fr;gap:5px 10px}
#pr [data-r]{font-size:12px;color:#7d7766;display:flex;align-items:center;gap:6px}#pr [data-r]:before{content:'○';color:#4a463b;font-weight:700}
#pr [data-r].ok{color:#b8f5c8}#pr [data-r].ok:before{content:'✓';color:#27ed60}
#pfC{gap:9px;align-items:flex-start;text-align:left;margin:2px 0 6px;color:#a49a7e;font-size:12.5px;line-height:1.5}#pfC input{flex:none;width:18px;height:18px;margin:1px 0 0;accent-color:#d4af37}
a{color:#f6cc4c}
#go{position:relative;overflow:hidden;width:100%;margin-top:8px;padding:14px;border:0;border-radius:12px;background:linear-gradient(180deg,#f8dc85,#d4af37 55%,#b8901f);color:#1a1300;font:800 15px Inter,sans-serif;letter-spacing:.08em;cursor:pointer;box-shadow:0 10px 26px rgba(212,175,55,.32),inset 0 1px 0 rgba(255,255,255,.55)}
#go:after{content:'';position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.55),transparent);transform:skewX(-20deg);animation:shine 3.6s ease-in-out infinite}
@keyframes shine{0%,60%{left:-60%}100%{left:130%}}#go:active{transform:translateY(1px)}
#sg{width:100%;margin-top:10px;padding:12px;border-radius:12px;border:1px solid #3a3115;background:transparent;color:#e8c766;font:700 14px Inter,sans-serif;cursor:pointer}
#m{min-height:0;margin:12px 0 0;font-size:13px;line-height:1.45}#m:not(:empty){padding:10px 12px;border-radius:11px;background:rgba(255,255,255,.035);border:1px solid #2b2b30}
#ios{margin:14px 0 0;padding:10px 12px;border-radius:11px;background:#141005;border:1px solid #5a4a17;color:#e8d9ae;font-size:12.5px;line-height:1.45;text-align:left}
#fp{display:inline-block;margin-top:14px;color:#f6cc4c;font-size:13.5px;font-weight:700;text-decoration:none}
.trust{display:flex;justify-content:center;flex-wrap:wrap;gap:6px 12px;margin:16px 0 0;padding-top:14px;border-top:1px solid #1d1b14;color:#8f8462;font-size:11.5px}
#opB .ow{flex:1;border:1px solid #3a3115;background:#0a0a0c;color:#c9b27a;font:700 13px Inter,sans-serif;padding:9px 6px;border-radius:10px;cursor:pointer}#opB .ow.on{border-color:#e8b72c;color:#ffe9a8;background:#171204;box-shadow:0 0 12px rgba(232,183,44,.25)}
.foot{margin-top:10px;color:#6f6a5a;font-size:11px;line-height:1.55}.foot a{color:#a8925a;text-decoration:none}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style></head>
<body><svg class='bgc' viewBox='0 0 590 120' preserveAspectRatio='none' aria-hidden='true'><line x1='12' y1='52.6' x2='12' y2='61.8' stroke='#27ed60' stroke-width='1.2'/><rect x='8' y='56.8' width='8' height='3.2' fill='#27ed60' rx='1'/><line x1='29' y1='46.3' x2='29' y2='60.5' stroke='#27ed60' stroke-width='1.2'/><rect x='25' y='49.1' width='8' height='7.7' fill='#27ed60' rx='1'/><line x1='46' y1='40.0' x2='46' y2='52.7' stroke='#27ed60' stroke-width='1.2'/><rect x='42' y='41.2' width='8' height='8.0' fill='#27ed60' rx='1'/><line x1='63' y1='38.5' x2='63' y2='42.5' stroke='#27ed60' stroke-width='1.2'/><rect x='59' y='40.0' width='8' height='1.5' fill='#27ed60' rx='1'/><line x1='80' y1='37.0' x2='80' y2='45.1' stroke='#27ed60' stroke-width='1.2'/><rect x='76' y='38.6' width='8' height='1.5' fill='#27ed60' rx='1'/><line x1='97' y1='27.9' x2='97' y2='42.8' stroke='#27ed60' stroke-width='1.2'/><rect x='93' y='33.6' width='8' height='5.0' fill='#27ed60' rx='1'/><line x1='114' y1='27.8' x2='114' y2='38.0' stroke='#ff4d4f' stroke-width='1.2'/><rect x='110' y='33.6' width='8' height='1.5' fill='#ff4d4f' rx='1'/><line x1='131' y1='24.4' x2='131' y2='40.3' stroke='#27ed60' stroke-width='1.2'/><rect x='127' y='26.9' width='8' height='8.2' fill='#27ed60' rx='1'/><line x1='148' y1='17.9' x2='148' y2='28.5' stroke='#27ed60' stroke-width='1.2'/><rect x='144' y='20.5' width='8' height='6.4' fill='#27ed60' rx='1'/><line x1='165' y1='16.6' x2='165' y2='28.1' stroke='#ff4d4f' stroke-width='1.2'/><rect x='161' y='20.5' width='8' height='5.7' fill='#ff4d4f' rx='1'/><line x1='182' y1='22.4' x2='182' y2='31.5' stroke='#ff4d4f' stroke-width='1.2'/><rect x='178' y='26.2' width='8' height='2.5' fill='#ff4d4f' rx='1'/><line x1='199' y1='18.8' x2='199' y2='30.0' stroke='#27ed60' stroke-width='1.2'/><rect x='195' y='20.8' width='8' height='7.9' fill='#27ed60' rx='1'/><line x1='216' y1='18.2' x2='216' y2='27.2' stroke='#ff4d4f' stroke-width='1.2'/><rect x='212' y='20.8' width='8' height='3.2' fill='#ff4d4f' rx='1'/><line x1='233' y1='21.5' x2='233' y2='28.8' stroke='#ff4d4f' stroke-width='1.2'/><rect x='229' y='24.0' width='8' height='1.5' fill='#ff4d4f' rx='1'/><line x1='250' y1='23.4' x2='250' y2='35.4' stroke='#ff4d4f' stroke-width='1.2'/><rect x='246' y='25.6' width='8' height='5.3' fill='#ff4d4f' rx='1'/><line x1='267' y1='25.5' x2='267' y2='35.8' stroke='#ff4d4f' stroke-width='1.2'/><rect x='263' y='30.9' width='8' height='1.5' fill='#ff4d4f' rx='1'/><line x1='284' y1='26.3' x2='284' y2='38.8' stroke='#ff4d4f' stroke-width='1.2'/><rect x='280' y='32.2' width='8' height='4.1' fill='#ff4d4f' rx='1'/><line x1='301' y1='24.7' x2='301' y2='39.4' stroke='#27ed60' stroke-width='1.2'/><rect x='297' y='29.5' width='8' height='6.9' fill='#27ed60' rx='1'/><line x1='318' y1='22.0' x2='318' y2='32.9' stroke='#27ed60' stroke-width='1.2'/><rect x='314' y='23.2' width='8' height='6.3' fill='#27ed60' rx='1'/><line x1='335' y1='19.3' x2='335' y2='31.1' stroke='#ff4d4f' stroke-width='1.2'/><rect x='331' y='23.2' width='8' height='3.0' fill='#ff4d4f' rx='1'/><line x1='352' y1='21.8' x2='352' y2='35.6' stroke='#ff4d4f' stroke-width='1.2'/><rect x='348' y='26.2' width='8' height='6.8' fill='#ff4d4f' rx='1'/><line x1='369' y1='29.7' x2='369' y2='38.6' stroke='#ff4d4f' stroke-width='1.2'/><rect x='365' y='33.0' width='8' height='1.7' fill='#ff4d4f' rx='1'/><line x1='386' y1='31.3' x2='386' y2='46.5' stroke='#ff4d4f' stroke-width='1.2'/><rect x='382' y='34.7' width='8' height='6.1' fill='#ff4d4f' rx='1'/><line x1='403' y1='36.3' x2='403' y2='45.1' stroke='#ff4d4f' stroke-width='1.2'/><rect x='399' y='40.8' width='8' height='3.0' fill='#ff4d4f' rx='1'/><line x1='420' y1='38.7' x2='420' y2='52.4' stroke='#ff4d4f' stroke-width='1.2'/><rect x='416' y='43.8' width='8' height='2.6' fill='#ff4d4f' rx='1'/><line x1='437' y1='38.2' x2='437' y2='49.3' stroke='#27ed60' stroke-width='1.2'/><rect x='433' y='42.5' width='8' height='3.9' fill='#27ed60' rx='1'/><line x1='454' y1='32.1' x2='454' y2='45.8' stroke='#27ed60' stroke-width='1.2'/><rect x='450' y='33.9' width='8' height='8.6' fill='#27ed60' rx='1'/><line x1='471' y1='22.2' x2='471' y2='35.2' stroke='#27ed60' stroke-width='1.2'/><rect x='467' y='27.0' width='8' height='6.9' fill='#27ed60' rx='1'/><line x1='488' y1='17.4' x2='488' y2='29.3' stroke='#27ed60' stroke-width='1.2'/><rect x='484' y='20.4' width='8' height='6.7' fill='#27ed60' rx='1'/><line x1='505' y1='17.1' x2='505' y2='28.5' stroke='#ff4d4f' stroke-width='1.2'/><rect x='501' y='20.4' width='8' height='6.7' fill='#ff4d4f' rx='1'/><line x1='522' y1='22.0' x2='522' y2='33.4' stroke='#ff4d4f' stroke-width='1.2'/><rect x='518' y='27.1' width='8' height='1.5' fill='#ff4d4f' rx='1'/><line x1='539' y1='24.9' x2='539' y2='36.9' stroke='#ff4d4f' stroke-width='1.2'/><rect x='535' y='28.0' width='8' height='6.6' fill='#ff4d4f' rx='1'/><line x1='556' y1='26.2' x2='556' y2='39.9' stroke='#27ed60' stroke-width='1.2'/><rect x='552' y='32.0' width='8' height='2.5' fill='#27ed60' rx='1'/><line x1='573' y1='23.5' x2='573' y2='33.8' stroke='#27ed60' stroke-width='1.2'/><rect x='569' y='25.7' width='8' height='6.3' fill='#27ed60' rx='1'/></svg>
<form id="f" autocomplete="on">
<div class="logo"><img src="/icon-192.png" alt=""></div>
<h1>SENTINEL FX PRIME</h1><div class="by">by Greg Ballerz · GB_FX</div>
<div id="tabs"><button type="button" data-m="code" class="on">🔑 Code</button><button type="button" data-m="login">Log in</button><button type="button" data-m="signup">Sign up</button><button type="button" data-m="opanel">👑 Owner</button></div>
<div id="opB" style="display:none;gap:6px;margin:0 0 10px"><button type="button" data-w="o" class="ow on">👑 Owner</button><button type="button" data-w="v" class="ow">👁 Viewer</button></div>
<p id="sub">Log in with your email and password.</p>
<p id="why">%%WHY%%</p>
<div id="perk" style="display:none"><span>📒 Free Forming preview</span><span>🤖 John AI helper</span><span>🔑 Code unlocks the rest</span></div>
<div id="pfA" style="display:none;gap:8px"><input id="fn" class="in" autocomplete="given-name" placeholder="First name" style="min-width:0"><input id="ln" class="in" autocomplete="family-name" placeholder="Last name" style="min-width:0"></div>
<input id="em" class="in" type="email" autocomplete="email" inputmode="email" placeholder="Email address">
<input id="rc" class="in" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6-digit code from the email" style="display:none">
<div id="pfB" style="display:none;text-align:left"><select id="co" class="in"></select><div style="display:flex;gap:8px"><span id="dc">+234</span><input id="tl" class="in" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="Phone number" style="min-width:0"></div><div class="lbl">Date of birth</div><input id="db" class="in" type="date"></div>
<input id="pw" class="in" type="password" autocomplete="current-password" placeholder="Password">
<label id="shw"><input id="shwc" type="checkbox"> Show password</label>
<input id="pw2" class="in" type="password" autocomplete="new-password" placeholder="Type the password again" style="display:none">
<div id="pr" style="display:none"><div class="t"><span>🔐 Strong password</span><span id="pn">0 / 5</span></div><div class="bar"><div id="pbar"></div></div><div class="g"><span data-r="0">8+ characters</span><span data-r="1">A–Z capital</span><span data-r="2">a–z small</span><span data-r="3">0–9 number</span><span data-r="4" style="grid-column:1/3">Symbol like ! @ # $ %</span></div></div>
<label id="pfC" style="display:none"><input id="tc" type="checkbox"><span>I am 18 or older and I agree to the <a href="/terms" target="_blank">Terms</a> and <a href="/privacy" target="_blank">Privacy Policy</a>.</span></label>
<input id="k" class="in" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="numeric" placeholder="1234-5678" style="display:none;text-align:center;letter-spacing:.08em;text-transform:uppercase">
<button id="go">LOG IN</button>
<button id="sg" type="button" style="display:none">Back to log in</button>
<p id="m"></p>
<p id="ios" style="display:none">📱 <b>iPhone:</b> install Prime first. Tap <b>Share ⬆</b> → <b>Add to Home Screen</b>, open Prime from the new icon and log in <b>there</b>. Need help? <a href="/download">Install guide</a></p>
<a id="fp" href="#">🔑 Forgot password?</a><a id="oc" href="#" style="display:none"></a>
<div class="trust"><span>🔒 Secure log-in</span><span>✉️ Email confirmed</span><span>📱 1 phone per account</span></div>
<div class="foot">Trading carries a high risk of loss. Signals are not financial advice.<br><a href="/terms" target="_blank">Terms</a> · <a href="/privacy" target="_blank">Privacy</a> · <a id="sw" href="#">Owner login</a></div>
</form>
<script>
const f=document.getElementById('f'),k=document.getElementById('k'),m=document.getElementById('m'),sw=document.getElementById('sw'),sub=document.getElementById('sub'),E=i=>document.getElementById(i);let own=false,mode='login';
const L={g:(x,d)=>{try{const v=localStorage.getItem('sfx.'+x);return v==null?d:JSON.parse(v)}catch(e){return d}},s:(x,v)=>{try{localStorage.setItem('sfx.'+x,JSON.stringify(v))}catch(e){}}};
let did=L.g('did','');if(!did){const a=new Uint8Array(12);(self.crypto||{}).getRandomValues?crypto.getRandomValues(a):a.forEach((_,i)=>a[i]=Math.random()*256|0);did='d'+Array.from(a,b=>b.toString(16).padStart(2,'0')).join('');L.s('did',did);L.s('didFirst',Date.now())}
function setMode(x){mode=x;own=x==='owner';const acc=x==='login'||x==='signup';E('em').style.display=acc?'':'none';E('pw').style.display=acc?'':'none';E('pw2').style.display=x==='signup'?'':'none';E('pfA').style.display=x==='signup'?'flex':'none';E('pfB').style.display=x==='signup'?'block':'none';E('pfC').style.display=x==='signup'?'flex':'none';E('pw').autocomplete=x==='signup'?'new-password':'current-password';k.style.display=acc?'none':'';k.value='';k.type=own?'password':'text';k.placeholder=own?'Owner password':'1234-5678';k.inputMode=own?'text':'numeric';k.style.textTransform=own?'none':'uppercase';k.style.letterSpacing=own?'0':'.08em';sub.textContent=x==='signup'?'Create your free account. You get the 📒 Forming preview for free. Got an access code from the owner? Type it once after you sign up.':x==='login'?'Log in with your email and password.':own?'Owner access.':'Type the access code the owner gave you. It opens at once — no sign-up. One code = one phone.';E('go').textContent=x==='signup'?'CREATE ACCOUNT':x==='code'?'🔑 OPEN':'LOG IN';E('sg').textContent=x==='login'?'Create a free account':'Back to log in';sw.textContent=own?'Member login':'Owner login';m.textContent='';const fg=x==='forgot'||x==='reset';E('rc').style.display=x==='reset'?'':'none';E('fp').style.display=fg||own||x==='code'?'none':'';E('pw').placeholder=x==='reset'?'New password':'Password';if(fg){E('em').style.display='';E('pw').style.display=x==='reset'?'':'none';E('pw2').style.display=x==='reset'?'':'none';E('pw').autocomplete='new-password';k.style.display='none';sub.textContent=x==='forgot'?'Type your account email. We will email you a 6-digit reset code.':'Type the 6-digit code from the email and your new password.';E('go').textContent=x==='forgot'?'SEND RESET CODE':'SET NEW PASSWORD';E('sg').textContent='Back to log in'}}
const CO='Nigeria:234|Ghana:233|Kenya:254|South Africa:27|Cameroon:237|Benin:229|Togo:228|Niger:227|Chad:235|Senegal:221|Ivory Coast:225|Liberia:231|Sierra Leone:232|Gambia:220|Guinea:224|Mali:223|Burkina Faso:226|Uganda:256|Tanzania:255|Rwanda:250|Ethiopia:251|Egypt:20|Morocco:212|Algeria:213|Tunisia:216|Libya:218|Sudan:249|Zambia:260|Zimbabwe:263|Malawi:265|Mozambique:258|Angola:244|Botswana:267|Namibia:264|DR Congo:243|Congo:242|Gabon:241|Equatorial Guinea:240|Somalia:252|Madagascar:261|Mauritius:230|Lesotho:266|Eswatini:268|Burundi:257|South Sudan:211|Eritrea:291|Djibouti:253|Cape Verde:238|Guinea-Bissau:245|Mauritania:222|Central African Republic:236|Sao Tome and Principe:239|Seychelles:248|Comoros:269|United Kingdom:44|United States:1|Canada:1|Ireland:353|France:33|Germany:49|Netherlands:31|Belgium:32|Luxembourg:352|Switzerland:41|Austria:43|Italy:39|Spain:34|Portugal:351|Sweden:46|Norway:47|Denmark:45|Finland:358|Iceland:354|Poland:48|Czechia:420|Slovakia:421|Hungary:36|Romania:40|Bulgaria:359|Greece:30|Cyprus:357|Malta:356|Croatia:385|Slovenia:386|Serbia:381|Bosnia and Herzegovina:387|Montenegro:382|North Macedonia:389|Albania:355|Kosovo:383|Estonia:372|Latvia:371|Lithuania:370|Ukraine:380|Moldova:373|Belarus:375|Russia:7|Georgia:995|Armenia:374|Azerbaijan:994|Turkey:90|Israel:972|Palestine:970|Lebanon:961|Jordan:962|Syria:963|Iraq:964|Iran:98|Saudi Arabia:966|United Arab Emirates:971|Qatar:974|Kuwait:965|Bahrain:973|Oman:968|Yemen:967|India:91|Pakistan:92|Bangladesh:880|Sri Lanka:94|Nepal:977|Bhutan:975|Maldives:960|Afghanistan:93|Kazakhstan:7|Uzbekistan:998|Turkmenistan:993|Kyrgyzstan:996|Tajikistan:992|China:86|Hong Kong:852|Macau:853|Taiwan:886|Japan:81|South Korea:82|Mongolia:976|Philippines:63|Vietnam:84|Thailand:66|Malaysia:60|Singapore:65|Indonesia:62|Cambodia:855|Laos:856|Myanmar:95|Brunei:673|Timor-Leste:670|Australia:61|New Zealand:64|Papua New Guinea:675|Fiji:679|Mexico:52|Brazil:55|Argentina:54|Chile:56|Colombia:57|Peru:51|Venezuela:58|Ecuador:593|Bolivia:591|Paraguay:595|Uruguay:598|Guyana:592|Suriname:597|Panama:507|Costa Rica:506|Guatemala:502|Honduras:504|El Salvador:503|Nicaragua:505|Belize:501|Cuba:53|Dominican Republic:1|Haiti:509|Jamaica:1|Trinidad and Tobago:1|Barbados:1|Bahamas:1|Puerto Rico:1|Other:0'.split('|').map(x=>x.split(':'));
function dial(){const o=E('co').selectedOptions[0];const d=o?(o.getAttribute('data-d')||''):'';return d==='0'?'':d}
(function(){const s=E('co');s.innerHTML='<option value="">Country</option>'+CO.map(c=>'<option value="'+c[0]+'" data-d="'+c[1]+'">'+c[0]+'</option>').join('');s.value='Nigeria';s.onchange=()=>{E('dc').textContent='+'+dial()};const t=new Date();t.setFullYear(t.getFullYear()-18);E('db').max=t.toISOString().slice(0,10);E('db').min='1910-01-01'})();
function pv(){const g=i=>E(i).value.trim(),fn=g('fn'),ln=g('ln'),co=E('co').value,tl=g('tl'),db=E('db').value;if(!fn||!ln)return 'Enter your first name and last name';if(!co)return 'Choose your country';let d=tl.split('').filter(c=>c>='0'&&c<='9').join('');const dc=dial();if(tl.charAt(0)!=='+'&&dc&&!(d.indexOf(dc)===0&&d.length>=dc.length+8)){while(d.charAt(0)==='0')d=d.slice(1);d=dc+d}if(d.length<7||d.length>15)return 'Enter a real phone number';if(!db)return 'Enter your date of birth';const b=new Date(db+'T00:00:00'),n=new Date();let a=n.getFullYear()-b.getFullYear();if(n.getMonth()<b.getMonth()||(n.getMonth()===b.getMonth()&&n.getDate()<b.getDate()))a--;if(!(a>=0&&a<=110))return 'Enter your date of birth';if(a<18)return 'You must be 18 or older to use Sentinel FX Prime';if(!E('tc').checked)return 'Tick the box to agree to the Terms and Privacy Policy';return{first:fn,last:ln,country:co,tel:'+'+d,dob:db,terms:true}}
function rules(){const p=E('pw').value,t=[p.length>=8,/[A-Z]/.test(p),/[a-z]/.test(p),/[0-9]/.test(p),/[^A-Za-z0-9]/.test(p)],n=t.filter(Boolean).length;document.querySelectorAll('#pr [data-r]').forEach(e=>e.classList.toggle('ok',t[+e.dataset.r]));E('pbar').style.width=(n*20)+'%';E('pbar').style.background=n<3?'#ff4d4f':n<5?'#f6cc4c':'#27ed60';E('pn').textContent=n+' / 5';return n===5}
E('pw').addEventListener('input',rules);E('shwc').onchange=()=>{const t=E('shwc').checked?'text':'password';E('pw').type=t;E('pw2').type=t};
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>setMode(b.dataset.m));
function hook(x){const ac=x==='login'||x==='signup'||x==='code';E('tabs').style.display=ac?'':'none';document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.m===x));E('sg').style.display=ac?'none':'';E('perk').style.display=x==='signup'?'':'none';E('pr').style.display=(x==='signup'||x==='reset')?'':'none';E('shw').style.display=E('pw').style.display==='none'?'none':'';const c=E('f');c.classList.remove('anim');void c.offsetWidth;c.classList.add('anim');rules()}
const _sm=setMode;setMode=function(x){_sm(x);hook(x)};
E('fp').onclick=e=>{e.preventDefault();setMode('forgot')};
const _dest=()=>(((location.pathname==='/login'||location.pathname==='/login/')?'/':location.pathname)+location.search);
async function goFg(){const em=E('em').value.trim(),bad=t=>{m.style.color='#fca5a5';m.textContent=t};if(!em)return bad('Enter your email');let b={op:'forgot',email:em};if(mode==='reset'){const c=E('rc').value.trim(),pw=E('pw').value;if(c.length!==6)return bad('Type the 6 numbers from the email');if(!rules())return bad('Make your password stronger: 8+ characters with a capital letter, a small letter, a number and a symbol');if(pw!==E('pw2').value)return bad('The two passwords are not the same');b={op:'reset',email:em,code:c,pw,did}}m.style.color='#8ea4b8';m.textContent='Please wait…';try{const r=await fetch('/api/unlock',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(b)});const j=await r.json().catch(()=>({}));if(r.ok&&j.ok){if(mode==='forgot'){setMode('reset');m.style.color='#86efac';m.textContent='📨 If '+em+' has an account, the code is on its way. Look in Spam too.';return}m.style.color='#86efac';m.textContent='✅ Password changed. Logging you in…';location.replace(_dest());return}bad(j.error||'Try again')}catch(e){bad('No connection — try again')}}
sw.onclick=e=>{e.preventDefault();setMode(own?'login':'opanel')};E('oc').onclick=e=>{e.preventDefault();setMode(mode==='code'?'login':'code')};E('sg').onclick=()=>setMode(mode==='login'?'signup':'login');
async function goAcc(){const em=E('em').value.trim(),pw=E('pw').value;if(!em||!pw){m.style.color='#fca5a5';m.textContent='Enter your email and password';return}if(mode==='signup'&&!rules()){m.style.color='#fca5a5';m.textContent='Make your password stronger: 8+ characters with a capital letter, a small letter, a number and a symbol';return}if(mode==='signup'&&pw!==E('pw2').value){m.style.color='#fca5a5';m.textContent='The two passwords are not the same';return}let prof=null;if(mode==='signup'&&!rules()){m.style.color='#fca5a5';m.textContent='Make your password stronger: 8+ characters with a capital letter, a small letter, a number and a symbol';return}if(mode==='signup'){prof=pv();if(typeof prof==='string'){m.style.color='#fca5a5';m.textContent=prof;return}}m.style.color='#8ea4b8';m.textContent=mode==='signup'?'Creating your account…':'Checking…';try{const r=await fetch('/api/unlock',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({op:mode,email:em,pw,did,prof})});const j=await r.json().catch(()=>({}));if(r.ok&&j.ok){L.s('memCode','');m.style.color='#86efac';m.textContent=mode==='signup'?'Account created.':'Welcome back.';location.replace(_dest());return}m.style.color='#fca5a5';m.textContent=j.error||'Try again';}catch(e){m.style.color='#fca5a5';m.textContent='No connection — try again';}}
async function go(v,auto,isOwn){m.style.color='#8ea4b8';m.textContent='Checking…';
 try{const r=await fetch('/api/unlock',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(isOwn?{key:v,did:(function(){try{return JSON.parse(localStorage.getItem('sfx.did')||'""')}catch(e){return''}})()}:{code:v,did})});const j=await r.json().catch(()=>({}));
  if(r.ok&&j.ok){L.s(isOwn?'owKey':'memCode',v);if(isOwn){L.s('meOwn',1);try{sessionStorage.setItem('sfx.txIn','1')}catch(e){}}m.style.color='#86efac';m.textContent=isOwn?'Welcome back, Boss.':'Welcome'+(j.name?', '+j.name:'')+'.';location.replace(isOwn&&!auto?'/?tab=owner':_dest());return}
  if(auto&&r.status===403)L.s(isOwn?'owKey':'memCode','');m.style.color='#fca5a5';m.textContent=auto&&isOwn?'':(j.error||'Wrong code');}catch(e){m.style.color='#fca5a5';m.textContent='No connection — try again';}}
f.onsubmit=e=>{e.preventDefault();if(mode==='forgot'||mode==='reset')return goFg();if(mode==='login'||mode==='signup')return goAcc();const v=k.value.trim();if(v)go(v,false,own)};
if((/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))&&!navigator.standalone)document.getElementById('ios').style.display='block';
/* v2.0.75 + v2.1.35 owner: 👑 Owner panel tab defaults straight to 👑 Owner (one tap -> Owner password -> OPEN OWNER PANEL -> /?tab=owner) */
let opW='o';const _smO=setMode,_osO=f.onsubmit;
function opPaint(){const v=opW==='v';document.querySelectorAll('#opB .ow').forEach(b=>b.classList.toggle('on',b.dataset.w===opW));E('em').style.display=v?'':'none';E('pw').style.display=v?'':'none';E('shw').style.display=v?'':'none';E('fp').style.display=v?'':'none';k.style.display='';k.value='';k.type=v?'text':'password';k.placeholder=v?'Owner Viewer code (first time only)':'Owner password';k.style.textTransform=v?'uppercase':'none';k.style.letterSpacing=v?'.06em':'0';sub.textContent=v?'Log in to the Owner panel (view only). Use your account email and password. First time: also type the 👁 Owner Viewer code the owner gave you.':'Owner: type your owner password to open your Owner panel.';E('go').textContent='OPEN OWNER PANEL';m.textContent=''}
setMode=function(x){if(x!=='opanel'){E('opB').style.display='none';_smO(x);return}_smO('login');mode='opanel';own=opW==='o';E('tabs').style.display='';document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.m==='opanel'));E('opB').style.display='flex';E('sg').style.display='none';opPaint()};
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>setMode(b.dataset.m));
document.querySelectorAll('#opB .ow').forEach(b=>b.onclick=()=>{opW=b.dataset.w;own=opW==='o';opPaint()});
const opGo=()=>{try{sessionStorage.setItem('sfx.txIn','1')}catch(e){}location.replace('/?tab=owner')},opBad=t=>{m.style.color='#fca5a5';m.textContent=t};
async function opPost(u,b){const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(b)});const j=await r.json().catch(()=>({}));return{ok:r.ok&&!!j.ok,j}}
async function goOp(){try{m.style.color='#8ea4b8';m.textContent='Checking…';
 if(opW==='o'){const v=k.value.trim();if(!v)return opBad('Type your owner password');const a=await opPost('/api/unlock',{key:v,did:(function(){try{return JSON.parse(localStorage.getItem('sfx.did')||'""')}catch(e){return''}})()});if(!a.ok)return opBad(a.j.error||'Wrong password');L.s('owKey',v);L.s('meOwn',1);m.style.color='#86efac';m.textContent='Welcome back, Boss. Opening your Owner panel…';return opGo()}
 const em=E('em').value.trim(),pw=E('pw').value,code=k.value.trim().toUpperCase();if(!em||!pw)return opBad('Enter your email and password');
 const a=await opPost('/api/unlock',{op:'login',email:em,pw,did});if(!a.ok)return opBad(a.j.error||'Wrong email or password');L.s('memCode','');
 if(code){const c=await opPost('/api/account/code',{code});if(!c.ok&&!c.j.already){opBad('Logged in, but the code did not work: '+(c.j.error||'wrong code'));return setTimeout(()=>location.replace('/'),3500)}}
 let me={};try{me=await (await fetch('/api/me',{credentials:'same-origin',cache:'no-store'})).json()}catch(e){}
 if(me&&me.viewer){m.style.color='#86efac';m.textContent='👁 Opening the Owner panel (view only)…';return opGo()}
 m.style.color='#fcd34d';m.textContent='✅ Logged in — but this account has no 👁 Owner Viewer access yet. Type the code the owner gave you above, or ask the owner.';
}catch(e){opBad('No connection — try again')}}
f.onsubmit=e=>{if(mode!=='opanel')return _osO(e);e.preventDefault();goOp()};
if(new URLSearchParams(location.search).get('tab')==='owner')setMode('opanel');
const so=L.g('owKey',''),sm=L.g('memCode','');if(so)go(so,true,true);if(sm)L.s('memCode','');setMode('code');
</script>
<button id="jb" type="button" style="position:fixed;right:10px;bottom:calc(14px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:8px;padding:11px 15px;border-radius:999px;border:1.5px solid #6b571d;background:#0b1520;color:#f6cc4c;font:700 14px system-ui;box-shadow:0 8px 24px #0009">🤖 Ask John (AI)</button>
<div id="jw" style="display:none;position:fixed;inset:0;z-index:50;background:#05090f;flex-direction:column;color:#e6edf5">
<div style="display:flex;align-items:center;gap:10px;padding:14px;border-bottom:1px solid #1b2836"><div style="font-size:26px">🤖</div><div style="flex:1"><b style="display:block;font-size:16px">John · AI helper</b><small style="color:#8ea4b8">Ask about Sentinel FX Prime</small></div><select id="jg" title="Language" style="max-width:96px;padding:8px 4px;border-radius:10px;border:1px solid #2a3a4a;background:#0b1520;color:#fff;font-size:12.5px"><option>Auto</option><option>English</option><option>Nigerian Pidgin</option><option>Yoruba</option><option>Hausa</option><option>Igbo</option><option>French</option><option>Arabic</option><option>Swahili</option><option>Portuguese</option><option>Spanish</option></select><button id="jv" type="button" title="Voice" style="width:38px;height:38px;border-radius:10px;border:1px solid #2a3a4a;background:#0b1520;color:#fff;font-size:16px">🔇</button><button id="jx" type="button" style="width:38px;height:38px;border-radius:10px;border:1px solid #2a3a4a;background:#0b1520;color:#fff;font-size:17px">✕</button></div>
<div id="jl" style="flex:1;overflow-y:auto;padding:14px 12px"></div>
<div id="jc" style="display:flex;gap:7px;overflow-x:auto;padding:4px 12px 8px"></div>
<form id="jf" style="display:flex;gap:8px;padding:8px 10px calc(10px + env(safe-area-inset-bottom));border-top:1px solid #1b2836"><button id="jm" type="button" style="display:none;width:46px;border-radius:12px;border:1px solid #2a3a4a;background:#0b1520;color:#f6cc4c;font-size:18px">🎤</button><input id="jq" maxlength="600" autocomplete="off" placeholder="Ask John anything…" style="flex:1;min-width:0;padding:12px;border-radius:12px;border:1px solid #2a3a4a;background:#0b1520;color:#fff;font-size:15px"><button id="js" style="width:50px;border:0;border-radius:12px;background:#f6cc4c;color:#1a1300;font-size:19px;font-weight:900">➤</button></form>
<div style="text-align:center;color:#5d6f80;font-size:11px;padding:0 10px 8px">John is AI and can make mistakes · not financial advice</div></div>
<script>
(function(){var $=function(i){return document.getElementById(i)},H=[],busy=false,G=function(k,d){try{var v=localStorage.getItem('sfx.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},P=function(k,v){try{localStorage.setItem('sfx.'+k,JSON.stringify(v))}catch(e){}},
 LG=G('johnLang','Auto'),VO=!!G('johnVoice',false),SS=window.speechSynthesis,SR=window.SpeechRecognition||window.webkitSpeechRecognition,
 LC={'English':'en-GB','Nigerian Pidgin':'en-NG','Yoruba':'yo-NG','Hausa':'ha-NG','Igbo':'ig-NG','French':'fr-FR','Arabic':'ar-SA','Swahili':'sw-KE','Portuguese':'pt-BR','Spanish':'es-ES','German':'de-DE','Chinese':'zh-CN','Hindi':'hi-IN'},
 code=function(){return LG&&LG!='Auto'?(LC[LG]||'en-NG'):(navigator.language||'en-NG')},
 say=function(t){if(!SS)return;try{SS.cancel();var u=new SpeechSynthesisUtterance(String(t).replace(/[*_#\\x60]/g,'').replace(/\\n+/g,'. ').slice(0,3000)),c=code(),vs=SS.getVoices(),p=c.split('-')[0].toLowerCase(),M=/male|guy|david|mark|george|james|daniel|thomas|alex|fred|ryan|christopher|eric|brian|andrew|william|abeo|paul|-x-(iol|iom|tpd|rjs|gbb|gbd|aub|aud|end)/i,F=/female|zira|hazel|susan|samantha|victoria|karen|moira|tessa|fiona|ezinne|aria|jenny|libby|sonia/i,L=vs.filter(function(x){return x.lang.toLowerCase().indexOf(p)==0}),v=L.filter(function(x){return M.test(x.name+' '+x.voiceURI)})[0]||L.filter(function(x){return !F.test(x.name+' '+x.voiceURI)})[0]||L[0];u.lang=v?v.lang:c;if(v)u.voice=v;u.pitch=v&&M.test(v.name+' '+v.voiceURI)?0.85:0.7;u.rate=0.93;SS.speak(u)}catch(e){}},
 setL=function(l){LG=l||'Auto';P('johnLang',LG);var s=$('jg'),f=false;for(var i=0;i<s.options.length;i++)if(s.options[i].value==LG)f=true;if(!f){var o=document.createElement('option');o.textContent=LG;s.appendChild(o)}s.value=LG},
 setV=function(on){VO=!!on;P('johnVoice',VO);$('jv').textContent=VO?'🔊':'🔇';$('jv').style.borderColor=VO?'#f6cc4c':'#2a3a4a';if(!VO&&SS)SS.cancel()},C=['What is Sentinel FX Prime?','How do I get an access code?','What markets does it cover?','Does it work on iPhone?'];
function e(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function md(t){return e(t).replace(/\\*\\*(.+?)\\*\\*/g,'<b style="color:#f6cc4c">$1</b>').replace(/\\n/g,'<br>')}
function b(cls,html){return '<div style="max-width:86%;margin:0 0 10px;padding:10px 12px;border-radius:14px;font-size:14.5px;line-height:1.5;'+(cls=='u'?'margin-left:auto;background:#f6cc4c;color:#1a1300;font-weight:600':cls=='e'?'background:#2a1212;color:#ffd6d6':'background:#0b1520;border:1px solid #1b2836')+'">'+html+'</div>'}
function paint(){var h=b('a','Hi 👋 I\\'m <b style="color:#f6cc4c">John</b>, Prime\\'s AI helper. Ask me what the app does or how to get access.');H.forEach(function(m){h+=b(m.err?'e':m.role=='user'?'u':'a',m.role=='user'?e(m.content):md(m.content))});if(busy)h+=b('a','…');$('jl').innerHTML=h;$('jl').scrollTop=1e9;
 $('jc').innerHTML=H.length?'':C.map(function(c){return '<button type="button" style="flex:none;border:1px solid #6b571d;background:#0b1520;color:#f0dca0;border-radius:999px;padding:8px 12px;font-size:12.5px">'+e(c)+'</button>'}).join('');
 Array.prototype.forEach.call($('jc').querySelectorAll('button'),function(x){x.onclick=function(){ask(x.textContent)}})}
function ask(q){q=String(q||'').trim();if(!q||busy)return;$('jq').value='';var past=H.filter(function(m){return!m.err}).slice(-6).map(function(m){return{role:m.role,content:m.content}});H.push({role:'user',content:q});busy=true;paint();
 fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({q:q,hist:past,lang:LG})}).then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j}})}).then(function(x){H.push(x.ok&&x.j.a?{role:'assistant',content:x.j.a}:{role:'assistant',content:x.j.error||'Try again.',err:1});if(x.ok&&x.j.lang)setL(x.j.lang);if(x.ok&&x.j.a&&VO)say(x.j.a)}).catch(function(){H.push({role:'assistant',content:'No connection — try again.',err:1})}).then(function(){busy=false;paint()})}
$('jb').onclick=function(){$('jw').style.display='flex';paint()};setL(LG);setV(VO);$('jg').onchange=function(){setL($('jg').value)};$('jv').onclick=function(){setV(!VO)};
 if(SR){$('jm').style.display='';$('jm').onclick=function(){try{if(SS)SS.cancel();var r=new SR();r.lang=code();r.interimResults=true;var fin='';$('jm').textContent='⏺';$('jm').style.background='#b3261e';r.onresult=function(e){var s='';for(var i=0;i<e.results.length;i++){s+=e.results[i][0].transcript;if(e.results[i].isFinal)fin=s}$('jq').value=s};r.onend=function(){$('jm').textContent='🎤';$('jm').style.background='#0b1520';var v=(fin||$('jq').value).trim();if(v)ask(v)};r.start()}catch(e){}}}
 if(SS)try{SS.getVoices()}catch(e){}$('jx').onclick=function(){$('jw').style.display='none'};$('jf').onsubmit=function(ev){ev.preventDefault();ask($('jq').value)};})();
</script>
</body></html>`;
async function unlock(req, res) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(), f = lockFails.get(ip) || { n: 0, until: 0 };
  if (f.until > Date.now()) return send(res, 429, { error: `Too many attempts — try again in ${Math.ceil((f.until - Date.now()) / 60e3)} min` });
  const body = await readBody(req), key = typeof body.key === 'string' ? body.key.trim() : '';
  if (body.op === 'forgot' || body.op === 'reset') {   // v1.9.45 🔑 forgot password → code by email
    if (!MAIL.ready()) return send(res, 503, { error: 'Password reset by email is not switched on yet. Message the owner to reset it.' });
    if (body.op === 'forgot') {
      const k = 'fp|' + ip, s = lockFails.get(k) || { n: 0, until: Date.now() + 3600e3 }; if (s.until < Date.now()) { s.n = 0; s.until = Date.now() + 3600e3; }
      if (s.n >= 8) return send(res, 429, { error: 'Too many reset requests — try again in an hour' }); s.n++; lockFails.set(k, s);
      const r = ACC.resetStart(body.email); if (r.wait) return send(res, 429, { error: r.wait });
      if (r.code) { try { await MAIL.sendReset(r.a.email, r.code); } catch (e) { return send(res, 503, { error: 'Could not send the email right now — try again later' }); } }
      return send(res, 200, { ok: true });
    }
    const r = ACC.resetFinish(body.email, body.code, body.pw, String(body.did || ''), req.headers['user-agent']);
    if (!r.ok) { f.n++; if (f.n >= 8) { f.until = Date.now() + 15 * 60e3; f.n = 0; } lockFails.set(ip, f); return send(res, 403, { error: r.error }); }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Set-Cookie': [`${ACC_COOKIE}=${encodeURIComponent(r.cookie)}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax`, `${MEM_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`, ...[sessAcc(r.a)].filter(Boolean)] });
    return res.end(JSON.stringify({ ok: true }));
  }
  if (body.op === 'signup' || body.op === 'login') {   // v1.9.43 email + password
    const did = String(body.did || ''), ua = req.headers['user-agent'];
    if (body.op === 'signup') { const k = 'su|' + ip, s = lockFails.get(k) || { n: 0, until: Date.now() + 864e5 }; if (s.until < Date.now()) { s.n = 0; s.until = Date.now() + 864e5; } if (s.n >= 5) return send(res, 429, { error: 'Too many new accounts from this network today' }); }
    const r = body.op === 'signup' ? ACC.signup(body.email, body.pw, did, ua, body.prof) : ACC.login(body.email, body.pw, did, ua);
    if (!r.ok) { if (r.bad) { f.n++; if (f.n >= 8) { f.until = Date.now() + 15 * 60e3; f.n = 0; } lockFails.set(ip, f); } return send(res, 403, { error: r.error }); }
    lockFails.delete(ip);
    if (body.op === 'signup') { const k = 'su|' + ip, s = lockFails.get(k) || { n: 0, until: Date.now() + 864e5 }; s.n++; lockFails.set(k, s);
      if (MAIL.ready()) { const v = ACC.newVerify(r.a); if (v.code) MAIL.sendCode(r.a.email, v.code).catch(() => {}); }
      const wat = new Date(Date.now() + 3600e3).toISOString().slice(0, 16).replace('T', ' ') + ' WAT';
      const P = ACC.profOf(r.a) || {}, who = P.name || r.a.email;
      ownerEvent({ kind: 'member', name: '👤 ' + who + ' · ' + r.a.email, phone: r.a.phone });
      Push.sendOwner({ title: '👤 New sign-up: ' + who, body: `${who} · ${P.country || ''} · ${P.tel || ''} · ${r.a.email} · ${ACC.count()} accounts. Owner → Members → 🎟 Send code to unlock them.`, tag: 'crown', p: 4 }, owner.endpoints, owner.topic).catch(() => {});
      MAIL.notifyOwner('👤 New Prime sign-up: ' + who, ['Name: ' + (P.name || '—'), 'Email: ' + r.a.email, 'Phone number: ' + (P.tel || '—'), 'Country: ' + (P.country || '—'), 'Date of birth: ' + (P.dob ? P.dob + ' (' + P.age + ' years)' : '—'), 'Device: ' + r.a.phone, 'Time: ' + wat, 'Total accounts: ' + ACC.count(), '', 'They see the free 📒 Forming preview.', 'To unlock them: Owner panel → Members → 👤 Accounts → 🎟 Send code. Prime emails them the code and unlocks their account.']);
    }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Set-Cookie': [`${ACC_COOKIE}=${encodeURIComponent(r.cookie)}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax`, `${MEM_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`, ...[sessAcc(r.a)].filter(Boolean)] });
    return res.end(JSON.stringify({ ok: true, verify: MAIL.ready() && !r.a.ver }));
  }
  if (typeof body.code === 'string' && body.code.trim()) {   // v1.5 member login — v1.9.45: ended, accounts only
    /* v2.3.47 John: "they don't need to sign up — the code I give them is unique per user, it opens immediately" */
    const r = MB.login(body.code, String(body.did || ''), req.headers['user-agent']);
    if (!r.ok) { if (/Wrong/.test(r.error)) { f.n++; if (f.n >= 6) { f.until = Date.now() + 15 * 60e3; f.n = 0; } lockFails.set(ip, f); } return send(res, 403, { error: r.error }); }
    lockFails.delete(ip);
    if (r.first) { ownerEvent({ kind: 'member', name: r.m.name, phone: r.m.phone }); Push.sendOwner({ title: '🎟 New phone logged in', body: `${r.m.name} · ${r.m.phone} · code ${r.m.code}. Unlock more sections in Owner panel → Member access.`, tag: 'crown', p: 4 }, owner.endpoints, owner.topic).catch(() => {}); }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Set-Cookie': [`${MEM_COOKIE}=${encodeURIComponent(r.m.code + '|' + r.m.did)}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax`, ...[sessMem(r.m)].filter(Boolean)] });
    return res.end(JSON.stringify({ ok: true, name: r.m.name }));
  }
  if (!ownerOk(key)) { f.n++; if (f.n >= 6) { f.until = Date.now() + 15 * 60e3; f.n = 0; } lockFails.set(ip, f); return send(res, 403, { error: 'Wrong password' }); }
  lockFails.delete(ip);
  const enrolled = !odevOk(req) && redeemOwnerEnroll(req, body.did);
  if (!odevOk(req) && !enrolled) { ownerTried(body.did, req, 'login'); return send(res, 403, { error: ODEV_NO, ownerPhoneOnly: true }); }
  res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Set-Cookie': [...(enrolled ? [odevCk(ownDid(body.did)), oenrollClear()] : []), `${LOCK_COOKIE}=${encodeURIComponent(key.toUpperCase())}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax`, `${ACC_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`, `${MEM_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`] });
  res.end(JSON.stringify({ ok: true, enrolled }));
}

// v1.5 member gate: locked sections are refused by the SERVER (not just hidden in the app); owner-only actions are blocked.
const FEAT_GET = { '/api/news': 'news', '/api/flow': 'flow', '/api/of': 'flow', '/api/fsig': 'signal' };   /* v1.9.34 forming signals = Live signals lock */   // v1.6.5: Money Flow locked for members until the owner unlocks it   // fully locked only when the owner removes it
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
const MEM_FEATS = () => MB.FEATS.filter(f => !/^(oview|ov_)/.test(f.k));   /* v2.0.72 members never see the 👁 Owner Viewer rows in My access */
const mePayload = m => ({ owner: false, name: m.name, code: m.code, exp: m.exp || null, feats: (m.feats || []).filter(k => isViewer(m) || !/^(oview|ov_)/.test(k)), all: isViewer(m) ? MB.FEATS : MEM_FEATS(), phone: m.phone || null, pvLow: PV_LOW });
function memberDesk(m) {
  const d = deskS(), H = k => MB.has(m, k), v = pvView(m), hid = new Set([...v.chart.keys(), ...v.SL.keys()]);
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
/* v1.9.43 FREE accounts: only setups still early (under the owner's % limit, default 30%) are shown; everything else is a 🔒 card */
function freeMe(m) { return { owner: false, free: true, needVer: !!m.needVer, mailOn: MAIL.ready(), email: m.email, name: m.name, code: null, exp: null, feats: [], all: MEM_FEATS(), phone: m._acc ? m._acc.phone : null, prof: m._acc ? ACC.profOf(m._acc) : null, needProf: !!(m._acc && !m._acc.fname), pvLow: PV_LOW, freePct: ACC.freePct(), why: m.why || '' }; }
function freeForming(p) {
  const lim = ACC.freePct(); let n = 0;
  const markets = p.markets.map(x => { const o = { ...x, rv: null, open: null, block: null, af: null }, f = x.f, pc = f && f.pct != null ? Math.round(+f.pct) : null;
    if (f && f.d && !['closed', 'off'].includes(f.stage) && (pc == null || pc >= lim)) { n++; return { ...lockStub(x, { q: null, band: '', pct: pc }, `Forming setup · ${pc == null ? '?' : pc}% formed`), at: x.at, today: x.today, open: null, block: null, f: null, rv: null, af: null }; }
    return o; });
  return { ...p, markets, preview: { strongLocked: n, low: PV_LOW, free: true, freePct: lim } };
}
function freeDesk(m) {
  const d = memberDesk({ feats: [] });
  return { ...d, free: true, signals: [], lockedSigs: [], stats: { live: stats([]), bt: stats([]) }, curve: [], td: null, console: [], equity: 0, openCount: 0, openTraded: 0, markets: d.markets.map(x => ({ ...x, q: null, rev: null, mlock: null })) };
}
/* v1.9.47 ✉️ after Sign up the phone gets ONLY this email-code page — the app and charts never load until the email is confirmed */
const VERIFY_PAGE = "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"theme-color\" content=\"#000000\"><title>Sentinel FX Prime \u00b7 Confirm your email</title><link rel=\"icon\" href=\"/icon-192.png\">\n<style>\n*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:#000;color:#eee;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}\nbody{display:flex;align-items:center;justify-content:center;padding:22px;background:radial-gradient(900px 500px at 50% -10%,rgba(212,175,55,.16),transparent 60%),#000}\n.c{width:100%;max-width:400px;border:1px solid rgba(212,175,55,.35);border-radius:22px;padding:26px 22px;background:linear-gradient(180deg,rgba(212,175,55,.08),rgba(255,255,255,.02));box-shadow:0 20px 60px rgba(0,0,0,.6)}\n.lg{font:800 13px Inter,system-ui;letter-spacing:3px;color:#d4af37;text-align:center}\nh1{margin:14px 0 6px;text-align:center;font:800 22px Inter,system-ui;letter-spacing:1.5px;color:#fff}\n.st{display:flex;gap:6px;justify-content:center;margin:12px 0 16px}.st i{width:34px;height:5px;border-radius:3px;background:#d4af37}.st i.o{background:rgba(255,255,255,.15)}\np{margin:0 0 14px;text-align:center;color:#bdb8a6;font-size:14px;line-height:1.55}p b{color:#f6dc8a;word-break:break-all}\ninput{width:100%;padding:15px;border-radius:14px;border:1px solid rgba(212,175,55,.45);background:#0b0b0b;color:#fff;font:800 26px Inter,system-ui;letter-spacing:10px;text-align:center;outline:none}\ninput:focus{border-color:#d4af37;box-shadow:0 0 0 3px rgba(212,175,55,.2)}\nbutton{width:100%;margin-top:12px;padding:14px;border:0;border-radius:14px;font:800 15px Inter,system-ui;cursor:pointer}\n#ok{background:linear-gradient(135deg,#f6dc8a,#d4af37);color:#1a1300}#re{background:rgba(255,255,255,.07);color:#f6dc8a;border:1px solid rgba(212,175,55,.35)}\n#out{background:none;color:#8c887a;font-weight:600;font-size:13px;margin-top:6px}\n#m{min-height:20px;margin-top:12px;text-align:center;font-size:13.5px;color:#ff8a8a}#m.g{color:#7be3a4}\n.n{margin-top:10px;font-size:12px;color:#8c887a;text-align:center;line-height:1.5}\n</style></head><body><div class=\"c\">\n<div class=\"lg\">SENTINEL FX PRIME</div>\n<h1>CONFIRM YOUR EMAIL</h1>\n<div class=\"st\"><i></i><i></i><i class=\"o\"></i></div>\n<p>Step 2 of 3 \u00b7 We sent a 6-digit code to<br><b id=\"em\">your email</b></p>\n<input id=\"cd\" inputmode=\"numeric\" autocomplete=\"one-time-code\" maxlength=\"6\" placeholder=\"------\">\n<button id=\"ok\">Confirm email</button>\n<button id=\"re\">Send a new code</button>\n<div id=\"m\"></div>\n<div class=\"n\">Can't find it? Check Spam / Promotions. The code works for 15 minutes.</div>\n<button id=\"out\">Log out \u00b7 use another email</button>\n</div>\n<script>\n(function(){\nvar $=function(i){return document.getElementById(i)},m=$('m');\nfunction say(t,g){m.textContent=t;m.className=g?'g':''}\nfunction post(u,b){return fetch(u,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(b||{})}).then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok)throw new Error(j.error||'Something went wrong \u2014 try again');return j})})}\nfetch('/api/me',{credentials:'same-origin'}).then(function(r){return r.json()}).then(function(j){if(j&&j.email)$('em').textContent=j.email;if(j&&(j.owner||!j.needVer))location.replace('/')}).catch(function(){});\n$('cd').addEventListener('input',function(e){e.target.value=e.target.value.replace(/\\D/g,'').slice(0,6)});\n$('cd').addEventListener('keydown',function(e){if(e.key==='Enter')$('ok').click()});\n$('ok').onclick=function(){var c=$('cd').value.trim();if(!/^\\d{6}$/.test(c))return say('Enter the 6-digit code from your email');say('Checking\u2026',true);\npost('/api/account/verify',{code:c}).then(function(){say('\u2705 Email confirmed! Opening Prime\u2026',true);setTimeout(function(){location.replace('/')},800)}).catch(function(e){say(e.message)})};\n$('re').onclick=function(){say('Sending\u2026',true);post('/api/account/verify',{op:'send'}).then(function(r){say(r.skip?'Done':'\ud83d\udce8 New code sent to '+(r.sent||'your email'),true)}).catch(function(e){say(e.message)})};\n$('out').onclick=function(){fetch('/api/me/logout',{method:'POST',credentials:'same-origin'}).finally(function(){location.replace('/')})};\nsetTimeout(function(){try{$('cd').focus()}catch(e){}},300);\n})();\n</script></body></html>\n";
/* ───────── v2.0.68 👁 OWNER VIEWER: a member code the owner marks 👁 sees a VIEW-ONLY copy of the owner panel (the owner ticks which parts).
   Nothing can be changed: every /api/owner/* call from a viewer is answered read-only here, and private details are always hidden. */
const VKEY = /^(key|keys|okey|secret|sk|pk|token|tokens|pass|password|pwd|bk|ctBk|topic|ntfy|email|phone|whatsapp|acct|accountId|accounts|login|bank|bankName|accName|accNo|accountNumber|acctNo|clientId|clientSecret|clientIdTail|redirect|webhook|endpoint|endpoints|ip|ua|psTail|psSecret|psPublic|apiKey|apiKeys|authorization|p256dh|refresh|did)$/i, VKEY2 = /(secret|token|password|apikey|api_key)$/i;
function vRedact(o, d = 0) { if (o == null || d > 14) return o; if (Array.isArray(o)) return o.map(x => vRedact(x, d + 1)); if (typeof o !== 'object') return o; const r = {};
  for (const [k, v] of Object.entries(o)) { if (VKEY.test(k) || VKEY2.test(k)) { r[k] = v == null || v === '' || typeof v === 'boolean' ? v : typeof v === 'number' ? null : Array.isArray(v) ? [] : typeof v === 'object' ? null : '•••• hidden'; continue; }
    if (k === 'code' && typeof v === 'string' && /^(GB-|\d{4}-?\d{4}$)/i.test(v)) { r[k] = '••••-••••'; continue; } r[k] = vRedact(v, d + 1); } return r; }
const isViewer = m => !!m && !m.free && !m.off && MB.has(m, 'oview');
async function viewerOwner(req, res, p, m) {
  const b = (await readBody(req)) || {}, H = k => MB.has(m, k), name = p.slice('/api/owner/'.length);
  const extra = Object.keys(b).filter(k => !['key', 'did', 'endpoint', 'op', 'ctBk'].includes(k));
  const mut = (b.op && !['list', 'get', 'status'].includes(String(b.op))) || extra.length > 0 || name === 'test' || name === 'forget';
  const lock = sec => send(res, 200, mut ? { viewOnly: true, locked: sec, error: '👁 View only — only the owner can change the owner panel' } : { viewOnly: true, locked: sec, note: '🔒 The owner has not shared this part with you', members: [], accounts: [], feats: MB.FEATS, defFeats: [] });
  const out = o => { const r = vRedact({ ...o, viewOnly: true }); if (mut) r.error = '👁 View only — only the owner can change the owner panel'; return send(res, 200, r); };
  const ctS = () => { try { return CT.status(null); } catch (e) { return null; } };
  try {
    if (name.startsWith('ctrader')) return H('ov_ct') ? out({ ct: ctS() }) : lock('ov_ct');
    if (name === 'members') return H('ov_members') ? out({ members: MB.list(), feats: MB.FEATS, defFeats: MB.defFeats() }) : lock('ov_members');
    if (name === 'accounts') return H('ov_members') ? out({ accounts: ACC.list(), freePct: ACC.freePct() }) : lock('ov_members');
    if (name === 'pay98') return H('ov_pay') ? out({ pay: PAY.ownerView() }) : lock('ov_pay');
    if (name === 'pop') return H('ov_alerts') ? out({ pop: settings.pop || { on: true, style: 'auto' } }) : lock('ov_alerts');
    if (name === 'ct98') return H('ov_ct') ? out({ ct98: CT.st98() }) : lock('ov_ct');
    if (name === 'plus') return out({ ok: true, public: !!settings.plusPublic });
    if (name === 'formlog') return H('ov_settings') ? out({ fl: FL.payload(CT.formTrades()) }) : lock('ov_settings');
    const DS = { v98: () => V98 && { v98: { ...V98.state(), owner: true } }, m98: () => M98 && { m98: { ...M98.state(), desk: m98Desk() } }, c98: () => C98 && { c98: C98.state() }, d98: () => D98 && { d98: D98.state() },
      e98: () => E98 && { e98: { ...E98.state(true), owner: true } }, x90e: () => X90E && { x90e: X90E.payload() }, n90: () => N90 && { n90: N90.payload() }, ail: () => AIL && (b.op === 'status' ? { st: AIL.status() } : { ail: AIL.view() }), isd: () => ({}) };
    if (DS[name]) return H('ov_desks') || H('ov_settings') ? out(DS[name]() || { error: 'This desk is off' }) : lock('ov_desks');
    const o = ownerPayload();   /* login / settings / anything else → the panel overview */
    return out({ ...o, devices: H('ov_members') ? o.devices : [], events: H('ov_members') ? o.events : [], ct: H('ov_ct') ? ctS() : null, fl: H('ov_settings') ? FL.payload(CT.formTrades()) : null, viewer: true, vsec: (m.feats || []).filter(k => /^ov_/.test(k)) });
  } catch (e) { return send(res, 200, { viewOnly: true, error: e.message }); }
}
async function memberGate(req, res, url) {
  const m = req.member, p = url.pathname, V = isViewer(m);
  if (V) req.viewer = m;
  if (p === '/api/me') { const pp = m._acc ? ACC.profOf(m._acc) : null; send(res, 200, m.free ? freeMe(m) : { ...mePayload(m), ...(V ? { owner: true, viewer: true, vsec: (m.feats || []).filter(k => /^ov_/.test(k)), all: MB.FEATS } : {}), email: m._acc ? m._acc.email : null, ...(m._acc ? { prof: pp, needProf: !pp, ...(pp ? { name: pp.name } : {}) } : {}) }); return true; }
  if (m._acc && p === '/api/account/profile' && req.method === 'POST') { const b = await readBody(req), r = ACC.setProfile(m._acc, b); r.ok ? send(res, 200, { ok: true, prof: ACC.profOf(m._acc) }) : send(res, 403, { error: r.error }); return true; }   /* v1.9.45 my details */
  if (p === '/api/review/mine') { send(res, 200, RV.mine(m, { viewer: V, win: RVW })); return true; }   /* v2.3.12 ⭐ */
  if (p === '/api/review' && req.method === 'POST') { const b = await readBody(req), r = V ? { error: 'View-only codes cannot post reviews' } : RV.add(m, b || {}, { p98: MB.has(m, 'p98') });
    if (r.ok && !r.later) Push.sendOwner({ tag: 'star', go: 'owner', p: 3, id: 'rv-' + r.id + '-' + Date.now(), title: `⭐ ${r.edited ? 'Review edited' : 'New review'} · ${'★'.repeat(r.stars)} from ${r.name}`, body: r.text.slice(0, 160) + ' — approve it in 👑 Owner panel › Members › ⭐ Reviews' }, owner.endpoints || [], owner.topic).catch(() => {});
    send(res, r.error ? 400 : 200, r); return true; }
  if (p === '/api/me/logout') { if (m._acc) ACC.logout(m._acc); res.writeHead(200, { 'Content-Type': 'application/json', 'Set-Cookie': [`${MEM_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`, `${ACC_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`, `${SESS_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`] }); res.end('{"ok":true}'); return true; }
  if (m._acc && p === '/api/account/verify' && req.method === 'POST') {   // ✉️ 6-digit email code
    const b = await readBody(req), a = m._acc;
    if (b.op === 'send') { if (!MAIL.ready()) { send(res, 200, { ok: true, skip: true }); return true; } const v = ACC.newVerify(a); if (v.error) { send(res, 429, { error: v.error }); return true; }
      try { await MAIL.sendCode(a.email, v.code); send(res, 200, { ok: true, sent: a.email }); } catch (e) { send(res, 503, { error: 'Could not send the email right now — try again later' }); } return true; }
    const r = ACC.checkVerify(a, b.code); r.ok ? send(res, 200, { ok: true }) : send(res, 403, { error: r.error }); return true;
  }
  if (m.free && m.needVer && req.method === 'GET' && (p === '/' || p === '/index.html')) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(VERIFY_PAGE); return true; }   /* v1.9.47 */
  const isApi = p.startsWith('/api/') || p.startsWith('/gs/');   /* pages, scripts and icons always load */
  if (m.free && m.needVer && isApi) { send(res, 403, { error: '✉️ Check your email first', locked: 'verify' }); return true; }
  if (m._acc && p === '/api/account/code' && req.method === 'POST') {   // 🔑 access code ONCE → unlock (stays on this phone)
    const b = await readBody(req), a = m._acc, ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(), f = lockFails.get('ac|' + ip) || { n: 0, until: 0 };
    if (f.until > Date.now()) { send(res, 429, { error: 'Too many wrong codes — try again in 15 min' }); return true; }
    if (!m.free) { send(res, 200, { ok: true, already: true }); return true; }
    if (a.code) { const old = MB.byCode(a.code); if (old && old.acc === a.id) { send(res, 403, { error: m.why || 'Your account already has a code — ask the owner' }); return true; } }
    const r = MB.linkAcc(String(b.code || ''), a);
    if (!r.ok) { if (/Wrong/.test(r.error)) { f.n++; if (f.n >= 6) { f.until = Date.now() + 15 * 60e3; f.n = 0; } lockFails.set('ac|' + ip, f); } send(res, 403, { error: r.error }); return true; }
    lockFails.delete('ac|' + ip); ACC.setCode(a, r.m.code);
    ownerEvent({ kind: 'member', name: r.m.name + ' · ' + a.email, phone: a.phone });
    Push.sendOwner({ title: '🎟 Access code used', body: `${a.email} unlocked with ${r.m.code} (${r.m.name}) · ${a.phone}. Change sections in Owner panel → Member access.`, tag: 'crown', p: 4 }, owner.endpoints, owner.topic).catch(() => {});
    MAIL.notifyOwner('🎟 Access code used: ' + a.email, ['Account: ' + a.email, 'Code: ' + r.m.code + ' (' + r.m.name + ')', 'Phone: ' + a.phone]);
    send(res, 200, { ok: true, name: r.m.name }); return true;
  }
  if (m.free && isApi) {   // FREE = 📒 Forming preview only
    if (p.startsWith('/api/owner/') && req.method === 'POST') return false;   /* v2.1.35: allow owner key unlock from free session */
    if (p === '/api/forming' && req.method === 'GET') { send(res, 200, freeForming(formingPayload())); return true; }
    if (p === '/api/desk') { send(res, 200, freeDesk(m)); return true; }
    if (p === '/api/market') { const mp = marketPayload(url.searchParams.get('sym') || 'EURUSD', url.searchParams.get('tf') || '5m'); if (!mp || mp.pending) { mp ? send(res, 200, mp) : send(res, 404, { error: 'unknown market' }); return true; } send(res, 200, { ...mp, plans: [], sigs: [], mlock: { q: null, band: '', pct: null, free: true } }); return true; }
    send(res, 403, { error: '🔑 Enter your access code to unlock this', locked: 'code' }); return true;
  }
  if (p === '/api/keyagents' && false && !MB.has(m, 'agents')) { send(res, 403, { error: '🔒 Key Level Agents are locked by the owner', locked: 'agents' }); return true; }   // v1.9.29
  if (V && MB.has(m, 'ov_desks') && req.method === 'GET' && (p === '/api/isd/council' || p === '/api/wslab')) { req.who = 'owner'; return false; }   /* v2.0.68 👁 */
  if (p === '/api/isd/council') { send(res, 403, { error: 'Owner only' }); return true; }   // v1.9.48
  if (p === '/api/sniper' && false && !MB.has(m, 'sniper')) { send(res, 403, { error: '🔒 SNIPER + TOP-DOWN is locked by the owner', locked: 'sniper' }); return true; }   // v2.0.0
  if (p === '/api/ob' && false && !MB.has(m, 'ob')) { send(res, 403, { error: '🔒 ORDER BLOCKS is locked by the owner', locked: 'ob' }); return true; }   // v1.9.80
  if (p === '/api/fvgx' && false && !MB.has(m, 'fvgx')) { send(res, 403, { error: '🔒 FVG · iFVG ELITE is locked by the owner', locked: 'fvgx' }); return true; }   // v1.9.76
  if (p === '/api/wslab') { send(res, 403, { error: 'Owner only' }); return true; }   // v1.9.87
  if (p === '/api/ws' && false && !MB.has(m, 'ws')) { send(res, 403, { error: '🔒 WALL STREET is locked by the owner', locked: 'ws' }); return true; }   // v1.9.71
  if (p === '/api/liq' && false && !MB.has(m, 'liq')) { send(res, 403, { error: '🔒 LIQUIDITY is locked by the owner', locked: 'liq' }); return true; }   // v1.9.69
  if (p === '/api/nine' && false && !MB.has(m, 'nine')) { send(res, 403, { error: '🔒 NINE AGENTS are locked by the owner', locked: 'nine' }); return true; }   // v1.9.66
  if (p === '/api/super' && false && !MB.has(m, 'super')) { send(res, 403, { error: '🔒 SUPER SIGNAL is locked by the owner', locked: 'super' }); return true; }   // v1.9.55
  if (p.startsWith('/api/px2') && false && !MB.has(m, 'isd')) { send(res, 403, { error: '🔒 PRIME X II is locked by the owner', locked: 'isd' }); return true; }   // v1.9.48
  if (p.startsWith('/api/pxz') && false && !MB.has(m, 'isd')) { send(res, 403, { error: '🔒 PRIME X II is locked by the owner', locked: 'isd' }); return true; }   // v2.0.19
  if (p.startsWith('/api/isd') && false && !MB.has(m, 'isd')) { send(res, 403, { error: '🔒 PRIME X II is locked by the owner', locked: 'isd' }); return true; }   // v1.9.48
  if (p.startsWith('/api/keys') && p !== '/api/keyagents' && false && !MB.has(m, 'keys')) { send(res, 403, { error: '🔒 Key Levels are locked by the owner', locked: 'keys' }); return true; }   // v1.9.27
  if (p === '/api/edge' && false && !MB.has(m, 'edge')) { send(res, 403, { error: '🔒 PRIME X is locked by the owner', locked: 'edge' }); return true; }   // v1.9.22
  if ((p.startsWith('/gs/api/') || p === '/gs/guide.html') && false && !MB.has(m, 'gapsniper')) { send(res, 403, { error: '🔒 Gap Sniper is locked by the owner', locked: 'gapsniper' }); return true; }   // v1.9.12
  if ((p === '/api/d98' || p === '/api/o98td' || p === '/api/c98' || p === '/api/m98' || p === '/api/o98card' || p === '/api/o98forming') && false && !MB.has(m, 'p98')) { send(res, 403, { error: '🔒 OBSIDIAN 98 — subscribe to unlock', locked: 'p98', buy: '/join', price: PAY.info().priceTxt }); return true; }   /* v2.0.33 💳 */
  if (p === '/api/fsig' && req.method === 'GET' && !MB.has(m, 'signal') && MB.has(m, 'p98')) { send(res, 200, p98Fsig()); return true; }   /* v2.0.33 💳 98 members see the 98 Forming signals */
  if (req.method === 'GET' && FEAT_GET[p] && false && !MB.has(m, FEAT_GET[p])) { send(res, 403, { error: '🔒 Locked by the owner', locked: FEAT_GET[p] }); return true; }
  if (V && req.method === 'POST' && p.startsWith('/api/owner/')) { await viewerOwner(req, res, p, m); return true; }   /* v2.0.68 👁 view only */
  if (req.method === 'POST' && p.startsWith('/api/owner/')) return false;   /* v2.1.35: /api/owner/* validates body.key & promotes phone to owner */
  if (req.method === 'POST' && OWNER_ONLY.has(p)) { send(res, 403, { error: 'Owner only' }); return true; }
  if (V && req.method === 'GET' && p === '/api/alerts' && MB.has(m, 'ov_alerts')) { req.who = 'owner'; return false; }   /* 👁 the owner's alerts (private ones removed in /api/alerts) */
  if (V && req.method === 'GET' && MB.has(m, 'ov_desks') && p === '/api/desk') {   /* v2.0.69 👁 the owner's own main desk (locked set-ups included) — private details hidden, cTrader lines only if 🤖 cTrader is ticked */
    const d = desk(), ct = MB.has(m, 'ov_ct'), o = vRedact({ ...d, console: (d.console || []).filter(l => ct || (l.tag !== 'CT' && !/cTrader/i.test(String(l.text || '')))), push: { phones: 0, ntfy: null } });
    if (!ct) (o.signals || []).forEach(x => { if (x && typeof x === 'object') { delete x.ct; delete x.ctId; delete x.ctPos; delete x.ctErr; } });
    send(res, 200, o); return true; }
  if (V && req.method === 'GET' && MB.has(m, 'ov_desks') && p !== '/api/alerts' && p !== '/api/push/latest') { req.who = 'owner'; return false; }   /* 👁 owner desks + the owner's main desk pages (charts, forming, signals…) */
  if (p === '/api/desk') { send(res, 200, memberDesk(m)); return true; }
  if (req.method === 'GET') {   // LITE filters (nothing to do when the owner fully unlocked the section)
    if (p === '/api/forming') { send(res, 200, MB.has(m, 'forming') && !pvView(m).SL.size && !pvView(m).RL.size ? formingPayload() : pvForming(formingPayload(), pvView(m))); return true; }
    if (p === '/api/reversals') { send(res, 200, MB.has(m, 'reversal') && !pvView(m).SL.size ? reversalPayload() : pvRev(reversalPayload(), pvView(m))); return true; }
    if (p === '/api/signals') { const v = pvView(m); send(res, 200, { signals: pvSigs(signals.filter(sigOn).sort((x, y) => y.t - x.t).map(slimSig), v), locked: pvLockedSigs(v) }); return true; }
    if (p === '/api/alerts' || p === '/api/push/latest') { const v = pvView(m); if (!v.SL.size) return false; if (p === '/api/push/latest') { const l = Push.getLatest() || {}; send(res, 200, (l.sym && v.SL.has(l.sym)) || (l.p98 && !MB.has(m, 'p98')) ? {} : l); return true; }
      const since = +url.searchParams.get('since') || 0, items = (since ? Push.since(since) : []).filter(e => !(e.sym && v.SL.has(e.sym)) && (!e.p98 || MB.has(m, 'p98')) && !e.ownOnly); send(res, 200, { now: Date.now(), strict: !!settings.strict, grades: settings.alertGrades, items }); return true; }
    if (['/api/fvg', '/api/topdown', '/api/alchemist'].includes(p) && !MB.has(m, 'analysis')) { const v = pvView(m); send(res, 200, pvScrub(p === '/api/fvg' ? fvgPayload() : p === '/api/topdown' ? tdPayload() : alchemistPayload(), v)); return true; }
  }
  if (p === '/api/market') { const mp = marketPayload(url.searchParams.get('sym') || 'EURUSD', url.searchParams.get('tf') || '5m'); mp ? send(res, 200, memberMarket(m, mp)) : send(res, 404, { error: 'unknown market' }); return true; }
  if (p === '/api/push/subscribe' && req.method === 'POST') {
    if (false && !MB.has(m, 'alerts') && false && !MB.has(m, 'p98') && !(V && MB.has(m, 'ov_alerts'))) { send(res, 403, { error: '🔒 Push alerts are locked by the owner', locked: 'alerts' }); return true; }   /* v2.0.33 💳 98 members: 98 pushes only */
    const body = await readBody(req); try { if (Push.subscribe(body) === -1) { send(res, 200, { ok: false, renew: true }); return true; } MB.addEndpoint(m, body.endpoint); send(res, 200, { ok: true, phones: 1 }); } catch (e) { send(res, 400, { error: e.message }); } return true;
  }
  if (p.startsWith('/api/me/ctrader') && req.method === 'POST') {
    if (false && !MB.has(m, 'ctrader')) { send(res, 403, { error: '🔒 cTrader auto-trade is locked by the owner', locked: 'ctrader' }); return true; }
    const body = await readBody(req), c = memberCT(m, true);
    const r = await c.ownerApi(p.replace('/api/me/ctrader', '/api/owner/ctrader'), body, null); MB.setCt(m, c.brief());
    send(res, 200, { ct: { ...r, bk: null } }); return true;
  }
  return false;
}

// ───────── v1.6.9 🤖 JOHN AI: live data handed to John = only what THIS user may see (members: their unlocked sections). Owner TEST data never included.
function aiCtx(who, m, q) {
  const wat = t => new Date(t + 3600e3).toISOString().slice(5, 16).replace('T', ' ') + ' WAT', now = Date.now(), L = ['Now: ' + wat(now)];
  if (who === 'visitor') return L.concat(['Markets covered: ' + MARKETS.length + ' (26 forex pairs: 7 majors + crosses + USDSGD; wide-spread pairs removed).', 'Visitor: no signals or member data.']).join('\n');
  const own = who === 'owner', can = k => own || MB.has(m, k), fx = (v, dp) => v == null || !Number.isFinite(+v) ? '—' : (+v).toFixed(dp);
  if (!own) L.push('Sections open for this member: ' + (m.feats || []).join(', ') + '. Anything else is 🔒 locked by the owner.' + (m.exp ? ' Access ends ' + wat(m.exp) + '.' : ''));
  const Q = String(q || '').toUpperCase(), QS = Q.replace(/[\s\/\-]/g, '');
  const AL = { GOLD: 'XAUUSD', XAU: 'XAUUSD', SILVER: 'XAGUSD', XAG: 'XAGUSD', BITCOIN: 'BTCUSD', BTC: 'BTCUSD', ETHEREUM: 'ETHUSD', ETH: 'ETHUSD', BRENT: 'UKOIL', XBRUSD: 'UKOIL', UKOIL: 'UKOIL', OIL: 'USOIL', WTI: 'USOIL', CRUDE: 'USOIL', XTIUSD: 'USOIL', RAND: 'USDZAR', PESO: 'USDMXN', FIBER: 'EURUSD', CABLE: 'GBPUSD', GU: 'GBPUSD', EU: 'EURUSD', UJ: 'USDJPY', GJ: 'GBPJPY' };
  let sym = (MARKETS.find(a => QS.includes(a.sym)) || {}).sym; if (!sym) for (const k in AL) if (new RegExp('\\b' + k + '\\b').test(Q)) { sym = AL[k]; break; }
  if (sym) { const a = BY[sym]; L.push(`Asked market ${sym} (${a.name}): price now ${fx(priceOf(sym), a.dp)}.`); }
  const sg = signals.filter(x => !x.bt && sigOn(x)).sort((x, y) => y.t - x.t);
  const line = x => `${x.sym} ${x.side} grade ${x.grade || '—'} · entry ${fx(x.entry, x.dp)} · SL ${fx(x.sl, x.dp)} · TP1 ${fx((x.tps || [])[0], x.dp)} · lots ${x.lots ?? '—'} (for the app's account size) · status ${x.status || 'OPEN'} · given ${wat(x.t)}`;
  if (can('signal')) {
    const op = sg.filter(isOpen); L.push('OPEN SIGNALS NOW: ' + (op.length ? '\n' + op.slice(0, 8).map(line).join('\n') : 'none'));
    L.push('LAST SIGNALS GIVEN (newest first):\n' + (sg.slice(0, 8).map(line).join('\n') || 'none yet'));
    if (sym) { const ls = sg.find(x => x.sym === sym); L.push(`Last ${sym} signal: ` + (ls ? line(ls) : 'none recently')); }
  } else L.push('Live signals: LITE/locked for this member (the owner opens full signals).');
  if (can('stats')) {
    const c = sg.filter(x => !isOpen(x) && x.closed && now - x.closed < 30 * 864e5), w = c.filter(x => /WIN|TP/i.test(x.status || '')).length, lo = c.filter(x => /SL|LOSS|STOP/i.test(x.status || '') && !/WIN/i.test(x.status || '')).length;
    L.push(`RESULTS last 30 days (closed signals, from the app): ${c.length} closed · ${w} TP wins · ${lo} stop-loss · ${c.length - w - lo} other (breakeven/closed). Full numbers: Stats page.`);
  }
  if (can('forming') && sym) { try { const fr = formingPayload().markets; const row = (fr || []).find(x => x.sym === sym); const p = row && row.f && row.f.plan; if (p) L.push(`Forming plan ${sym}: ${p.side || (p.d === 1 ? 'BUY' : 'SELL')} · stage ${p.stage || row.f.stage || 'forming'} · ready ${row.f.pct || p.progress || 0}% · entry ${fx(p.entry, row.dp)} · SL ${fx(p.sl, row.dp)} · TP1 ${fx(p.tp1 ?? (p.tps || [])[0], row.dp)} (not a signal yet)`); else L.push(`Forming plan ${sym}: none right now`); } catch {} }
  if (can('flow')) { try { const fp = FLOW.payload(false), mk = (fp.mk || []).filter(x => x.flow != null); const fl = x => `${x.sym} flow ${x.flow > 0 ? '+' : ''}${x.flow} (${x.verdict})`;
    L.push('MONEY FLOW strongest now (+ = money backing buyers, − = sellers; display only): ' + mk.slice().sort((x, y) => Math.abs(y.flow) - Math.abs(x.flow)).slice(0, 6).map(fl).join(' · '));
    if (sym) { const f = (fp.mk || []).find(x => x.sym === sym); if (f) L.push(`Money Flow ${sym}: ${fl(f)} · big money ${f.sc.big ?? '—'}, crowd ${f.sc.crowd ?? '—'}, pressure ${f.sc.press ?? '—'}`); } } catch {} }
  else L.push('Money Flow: locked for this member.');
  if (can('news')) { const hi = (news.calendar || []).filter(e => e.impact === 'High' && e.t > now - 30 * 60e3 && e.t < now + 48 * 3600e3).sort((x, y) => x.t - y.t).slice(0, 6);
    L.push('RED (High) NEWS next 48h: ' + (hi.length ? hi.map(e => `${e.country} ${e.title} at ${wat(e.t)}`).join(' · ') : 'none on the calendar')); }
  /* v1.9.29 John sees every section: the owner sees EVERYTHING; a member only what their code opens (the server refuses the rest anyway) */
  try { if (own || can('edge')) { const pl = (PLUS._st.list || []).filter(g => g.status === 'OPEN').slice(-6); L.push('💎 PRIME PLUS open now: ' + (pl.length ? pl.map(g => `${g.sym} ${g.side} · entry ${fx(g.entry, g.dp)} · SL ${fx(g.sl, g.dp)} · TP ${fx(g.tp, g.dp)} · lots ${g.lots ?? '—'}`).join(' | ') : 'none')); } } catch (e) { }
  try { if (can('reversal')) { const rv = revSignals.filter(s => !s.bt && sigOn(s) && isOpen(s)).slice(0, 6); L.push('🔄 REVERSAL plans open (display only): ' + (rv.length ? rv.map(s => `${s.sym} ${s.side} · entry ${fx(s.entry, s.dp)} · SL ${fx(s.sl0 || s.sl, s.dp)}`).join(' | ') : 'none')); } } catch (e) { }
  try { if (can('edge')) { const ep = EDGE.payload(PLUS._st.list, priceOf, [], own), op = (ep.daily || []).filter(t => t.st === 'open'), fm = (ep.forming && ep.forming.daily) || [];
    L.push('💠 PRIME X open: ' + (op.length ? op.slice(0, 6).map(t => `${t.test ? '🧪 TEST ' : ''}${t.sym} ${t.d > 0 ? 'BUY' : 'SELL'} ${t.src} · entry ${fx(t.entry, t.dp)} · SL ${fx(t.slNow ?? t.sl, t.dp)} · TP ${fx(t.tp ?? t.t1, t.dp)} · lots ${t.lots ?? '—'}`).join(' | ') : 'none') + ' · forming: ' + (fm.length ? fm.slice(0, 5).map(f => `${f.sym} ${f.d > 0 ? 'BUY' : 'SELL'} ${f.type || ''}`).join(', ') : 'none')); } } catch (e) { }
  /* v2.0.37 owner: "I hope John AI is equally having access to information on the new folders" — 🖤 OBSIDIAN 98 + 🖤 OBSIDIAN 98 · ₿ BTC · ETH live data (owner + 💳 98 members; no test numbers) */
  try { if (own || MB.has(m, 'p98')) { const dpO = (sym, d) => BY[sym] ? BY[sym].dp : d != null ? d : /BTC/.test(sym) ? 1 : /ETH/.test(sym) ? 2 : /JPY/.test(sym) ? 3 : 5, sd = v => v > 0 || v === 'BUY' ? 'BUY' : 'SELL';
      const op98 = (x, lab) => { const dp = dpO(x.sym, x.dp); return `${lab} ${sd(x.side)} ${x.sym}${x.tf ? ' ' + x.tf : ''} · entry ${fx(x.pubPx || x.entry, dp)} · ⛔ SL ${fx(x.sl, dp)} · 🎯 T1 ${fx(x.p1, dp)} (close ¼ there) · 🔒 then the stop on the rest → ${fx(x.lock, dp)} · 🎯 T2 ${fx(x.tp, dp)}${x.tp1 ? ' · ✂️ ¼ already banked, rest locked' : ''} · price now ${fx(priceOf(x.sym), dp)} · sent ${wat(x.t || x.at || now)}`; };
      const cl98 = (x, lab) => { const dp = dpO(x.sym, x.dp); return `${lab} ${sd(x.side)} ${x.sym}${x.tf ? ' ' + x.tf : ''} · entry ${fx(x.pubPx || x.entry, dp)} · SL ${fx(x.sl, dp)} · T1 ${fx(x.p1, dp)} · T2 ${fx(x.tp, dp)} · closed ${fx(x.exit, dp)} (${x.why2 || ''}) · ${x.r > 0 ? 'WON' : 'closed'} ${x.r >= 0 ? '+' : ''}${(+x.r || 0).toFixed(3)}R${x.end ? ' · ' + wat(x.end) : ''}`; };
      L.push('98 PLAN (both 98 folders: 🖤 Obsidian 98 — which also holds the 🥇 metals + 🛢 oil 15m/1H lanes — and 🖤 OBSIDIAN 98 · ₿ BTC · ETH): open in 2 parts at the market price — ¼ of the size with TP = T1 and ¾ with TP = T2, both with the same stop; when T1 is hit the ¼ is banked and the stop on the rest moves to T1 (the lock), so the rest can no longer lose; the rest runs to T2 (the liquidity target) or closes at the lock. Size every 98 trade from the stop, max 1% of the account. 98 signals also go to 📒 OBSIDIAN 98 FORMING inside each folder and to the phone. Home shows only won 98 trades.');
      if (D98) { const D = D98.state(), O = D.pend.map(x => ({ ...x, _p: 1 })).concat(D.open).filter(x => !x.replay), C = (D.closed || []).filter(x => x.st === 'closed' && !x.replay).slice(0, 6);
        L.push(`🖤 OBSIDIAN 98 (4H · 54 markets: 51 OANDA forex/metals/energy + BTC, ETH, SOL · 4 agents Neon → Hydrogen → Argon → Carbon say GO / GO SMALLER / NO-GO on the SNIPER X 98 setup: stop-hunt sweep → displacement + FVG at an order block → BUY/SELL NOW)${D.benched ? ' · PAUSED' : ''}${D.kill ? ' · STOPPED by the owner' : ''} · live closed ${D.live.n || 0}${D.live.n ? ', ' + D.live.win + '% won' : ''}`);
        L.push('OBSIDIAN 98 OPEN NOW: ' + (O.length ? '\n' + O.slice(0, 8).map(x => op98(x, x._p ? '⏳ LIMIT' : '🎯')).join('\n') : 'none (it checks every new 4H candle)'));
        L.push('OBSIDIAN 98 LAST CLOSED: ' + (C.length ? '\n' + C.map(x => cl98(x, '✅')).join('\n') : 'none yet')); }
      if (C98) { const S9 = C98.state(), C = (S9.closed || []).filter(x => !x.dup).slice(0, 6);
        L.push(`🖤 OBSIDIAN 98 · ₿ BTC · ETH (Bitcoin + Ethereum only · lanes 15m, 1H, 4H · same SNIPER X 98 setup)${S9.kill ? ' · STOPPED by the owner' : ''} · lanes: ${S9.lanes.map(l => `${l.tf} ${l.bench ? 'paused' : 'watching'}${l.open ? ' (' + l.open + ' open)' : ''}`).join(', ')} · live closed ${S9.live.n || 0}${S9.live.n ? ', ' + S9.live.win + '% won' : ''}`);
        L.push('OBSIDIAN · BTC·ETH OPEN NOW: ' + (S9.open.length ? '\n' + S9.open.slice(0, 6).map(x => op98(x, '₿')).join('\n') : 'none (BTC and ETH are checked on every 15m, 1H and 4H close)'));
        L.push('OBSIDIAN · BTC·ETH LAST CLOSED: ' + (C.length ? '\n' + C.map(x => cl98(x, '✅')).join('\n') : 'none yet')); }
      if (M98) { const S9 = M98.state(), C = (S9.closed || []).filter(x => !x.dup).slice(0, 6), DK = m98Desk();
        L.push(`🖤 OBSIDIAN 98 · 🥇 METALS + 🛢 OIL lanes — inside the 🖤 OBSIDIAN 98 folder, not a separate folder (Gold XAUUSD, Silver XAGUSD, Platinum XPTUSD, Palladium XPDUSD · metal lanes 15m (with the 800-EMA trend + ADX > 22) and 1H (with the 800-EMA trend) · 🛢 OIL 98: WTI USOIL + Brent UKOIL · oil lanes 15m (with the 50-EMA trend) and 1H (every setup) · same SNIPER X 98 setup · the 4H metal and oil trades come from 🖤 OBSIDIAN 98)${S9.kill ? ' · STOPPED by the owner' : ''}${S9.mktClosed ? ' · metals + oil market closed now' : ''} · lanes: ${S9.lanes.map(l => `${l.grp === 'oil' ? 'oil ' : 'metals '}${l.tfl} ${l.bench ? 'paused' : 'watching'}${l.open ? ' (' + l.open + ' open)' : ''}`).join(', ')} · prices: ${S9.coins.map(c => c.sym + ' ' + fx(c.px, c.dp)).join(', ')} · live closed ${S9.live.n || 0}${S9.live.n ? ', ' + S9.live.win + '% won' : ''}`);
        L.push('OBSIDIAN 98 · METALS + OIL LANES OPEN NOW: ' + (S9.open.length || (DK && DK.open.length) ? '\n' + S9.open.slice(0, 8).map(x => op98(x, /OIL/.test(x.sym) ? '🛢' : '🥇')).concat(DK ? DK.open.slice(0, 4).map(x => op98(x, x.pend ? '⏳ 🖤 Obsidian 98 4H LIMIT' : '🖤 Obsidian 98 4H')) : []).join('\n') : 'none (gold, silver, platinum, palladium, WTI and Brent oil are checked on every 15m and 1H close; 4H by Obsidian 98)'));
        L.push('OBSIDIAN 98 · METALS + OIL LANES LAST CLOSED: ' + (C.length ? '\n' + C.map(x => cl98(x, '✅')).join('\n') : 'none yet')); }
      if (own) { try { const c = CT.st98(); L.push(`🤖 98 AUTO-TRADE on cTrader: ${c.on ? 'ON' : 'OFF'} · ${c.connected ? 'connected' : 'NOT connected'} · ${c.env || '—'} account ${c.acct || '—'} · risk ${c.riskPct}% of $${c.base} per trade (0.01 lot allowed up to ${c.maxPct}%) · max ${c.max} open 98 trades · last: ${c.trades.slice(0, 4).map(t => `${t.side} ${t.sym} ${t.status}${t.lots ? ' ' + t.lots + ' lots' : ''}${t.pnl != null ? ' $' + t.pnl : ''}${t.status === 'skipped' || t.status === 'error' ? ' (' + t.why + ')' : ''}`).join(' | ') || 'none yet'}`); const ps = PAY.info(); L.push(`💳 OBSIDIAN 98 sales: ${ps.priceTxt || ''} for 30 days · buyers page /join · members with 98 access: ${MB.all().filter(x => MB.has(x, 'p98') && !x.off && !MB.expired(x)).length}`); } catch (e) { } }
    } else L.push('🖤 OBSIDIAN 98 (with metals + oil) and 🖤 OBSIDIAN 98 · ₿ BTC · ETH: 🔒 locked for this member (💳 OBSIDIAN 98 subscription, page /join).'); } catch (e) { }
  /* v2.0.67 owner: "Is John AI fully updated" — John now sees 📒 98 FORMING (live list), 🎯 SNIPER X 90 + 📐 TOP-DOWN, 🏆 SUPER, 🏦 WALL STREET, VeloPerps 98 (owner) and the 📲 middle-screen owner alerts */
  const jSd = x => (x.side > 0 || x.side === 'BUY' || x.d > 0) ? 'BUY' : 'SELL', jDp = x => x.dp != null ? x.dp : BY[x.sym] ? BY[x.sym].dp : 2;
  const jT = x => { const dp = jDp(x); return `${jSd(x)} ${x.sym}${x.tf ? ' ' + x.tf : ''} · entry ${fx(x.entry, dp)} · ⛔ SL ${fx(x.sl0 != null ? x.sl0 : x.sl, dp)} · 🎯 ${x.p1 != null ? 'T1 ' + fx(x.p1, dp) + (x.tp != null ? ' · T2 ' + fx(x.tp, dp) : '') : 'TP ' + fx(x.tp != null ? x.tp : x.t1 != null ? x.t1 : (x.tps || [])[0], dp)}${x.st === 'closed' || x.end ? ` · closed ${fx(x.exit, dp)} (${x.why2 || ''}) ${x.r >= 0 ? '+' : ''}${(+x.r || 0).toFixed(2)}R` : ''} · ${wat(x.end || x.filled || x.t || x.at || now)}`; };
  try { if (own || MB.has(m, 'p98')) { const F = o98Forming(), DL = { d98: '🖤 Obsidian 98 4H', c98: '₿ BTC·ETH 98', m98: '🥇 Metals/🛢 Oil 98', v98: '📊 VeloPerps indices 98 (owner)' }, li = (F.list || []).filter(x => own || x.desk !== 'v98').slice().sort((x, y) => (y.pct || 0) - (x.pct || 0));
      L.push(`📒 OBSIDIAN 98 FORMING (live, inside the 98 folders; set-ups still building — NOT trades yet; they become 98 signals when every step is done): ${li.length} building now, ${F.watched || '—'} markets watched.` + (li.length ? '\n' + li.slice(0, 12).map(x => `${DL[x.desk] || x.desk} · ${x.grade === 'A+' ? '⭐ A+ READY · ' : ''}${jSd(x)} ${x.sym} ${x.tf} · ${x.pct}% built (${x.stage || ''}) · grade ${x.grade || '—'} · entry ${fx(x.entry, jDp(x))} · ⛔ SL ${fx(x.sl, jDp(x))} · 🎯 T1 ${fx(x.p1, jDp(x))}${x.tp != null ? ' · T2 ' + fx(x.tp, jDp(x)) : ''}${x.wait && x.wait.length ? ' · waiting for: ' + x.wait.slice(0, 2).join(', ') : ''}`).join('\n') : ''));
      const dn = (F.done || []).filter(x => x.st === 'won' || /won|TP/i.test(x.why || '')).slice(0, 5); if (dn.length) L.push('98 FORMING recently finished: ' + dn.map(x => `${jSd(x)} ${x.sym} ${x.tf} → ${String(x.why || x.st).slice(0, 60)}`).join(' | ')); } } catch (e) { }
  try { if (can('sniper')) { const P = sniperPayload(own), S = P.sn, T = P.td;
      if (S) { L.push(`🎯 SNIPER X 90 (premium owner desk · 4H limit orders: Top-Down bias → sweep → limit entry · ${S.markets} markets: forex + BTC · ETH + gold/silver${own && (S.hlSyms || []).length ? ' + VeloPerps commodities (owner only)' : ''})${S.paused ? ' · PAUSED' : ''} · live record ${S.stats && S.stats.n ? S.stats.n + ' closed, ' + S.stats.win + '% won, ' + (S.stats.r >= 0 ? '+' : '') + S.stats.r + 'R' : 'no closed trades yet'}`);
        L.push('SNIPER X 90 PENDING LIMITS: ' + (S.pend.length ? '\n' + S.pend.slice(0, 6).map(x => '⏳ ' + jT(x)).join('\n') : 'none'));
        L.push('SNIPER X 90 OPEN: ' + (S.open.length ? '\n' + S.open.slice(0, 6).map(x => '🎯 ' + jT(x)).join('\n') : 'none'));
        const C = S.closed.filter(x => x.st === 'closed').slice(0, 5); if (C.length) L.push('SNIPER X 90 LAST CLOSED: \n' + C.map(x => '✅ ' + jT(x)).join('\n')); }
      if (T && T.rows) L.push(`📐 TOP-DOWN (Monthly → Weekly → Daily → 4H → 1H bias score, inside Sniper X 90): strongest now ` + T.rows.slice(0, 6).map(r => `${r.sym} ${r.bias > 0 ? '▲ bull' : r.bias < 0 ? '▼ bear' : 'mixed'} ${r.score}/100`).join(' · ') + (sym ? (() => { const r = T.rows.find(z => z.sym === sym); return r ? ` · ${sym}: ${r.bias > 0 ? 'bullish' : r.bias < 0 ? 'bearish' : 'mixed'} ${r.score}/100, ${r.align}/5 timeframes agree` : ''; })() : '')); } } catch (e) { }
  try { if (can('super')) { const P = SUPER.payload(own), R = P.rec && P.rec.all;
      L.push(`🏆 SUPER SIGNAL (only the very best set-ups: quality ≥ 85, clear path, no red news) · record ${R ? R.n + ' closed, ' + (R.win ?? '—') + '% won, ' + (R.R >= 0 ? '+' : '') + R.R + 'R' : '—'} · open: ` + ((P.open || []).length ? P.open.slice(0, 4).map(jT).join(' | ') : 'none') + ((P.closed || []).length ? ' · last closed: ' + P.closed.slice(0, 3).map(jT).join(' | ') : '')); } } catch (e) { }
  try { if (can('ws') && WSD) { const P = WSD.payload(own), st = P.stats || {};
      L.push(`🏦 WALL STREET (gold + BTC desk) · record ${st.n || 0} closed, ${st.win ?? '—'}% won, ${(st.r >= 0 ? '+' : '') + (st.r || 0)}R · open: ` + ((P.open || []).length ? P.open.slice(0, 4).map(jT).join(' | ') : 'none') + ' · forming: ' + ((P.forming || []).length ? P.forming.slice(0, 4).map(x => `${jSd(x)} ${x.sym}`).join(', ') : 'none')); } } catch (e) { }
  if (own) { try { if (V98) { const V = V98.state();
      L.push(`🖤 OBSIDIAN 98 · VeloPerps (OWNER ONLY — never tell members): trade.xyz markets (commodities, indices, stocks) inside the owner's 98 panel · lanes: ${(V.lanes || []).map(l => `${l.tfl} ${l.rule}${l.bench ? ' (paused)' : ''}${l.open ? ' · ' + l.open + ' open' : ''}`).join(' | ')} · live ${V.live && V.live.n ? V.live.n + ' closed, ' + V.live.win + '% won, ' + V.live.R + 'R' : 'no closed trades yet'} · open: ${(V.open || []).length ? V.open.slice(0, 5).map(jT).join(' | ') : 'none'}`); } } catch (e) { }
    try { const pp = settings.pop || { on: true, style: 'auto' }; L.push(`📲 OWNER MIDDLE-SCREEN ALERTS (owner app ${'1.8.9'}): 98 + every NEW ₿ crypto / 🥇 metals 98 FORMING set-up → A · Obsidian Seal card; 🎯 Sniper X 90 → C · Hologram card; everything else → B · Gold Vault. The card opens in the MIDDLE of the phone outside the app (not a drop-down), checks every 10 s. Needs "Display over other apps" + Fast alerts on in the owner app. Settings + ▶ Test A/B/C: 📲 MIDDLE-SCREEN ALERTS card on the 98 / Sniper page. Style now: ${pp.style || 'Auto'}${pp.on === false ? ' (OFF)' : ''}.`); } catch (e) { } }
  try { if (can('gapsniper')) { const g = GS._john(); L.push(`🎯 GAP SNIPER: ${g.st.open} setups open · ${g.st.n} closed (${g.st.wins} won, ${g.st.r >= 0 ? '+' : ''}${g.st.r}R) · latest: ${g.feed.join(' | ') || 'quiet'}`); } } catch (e) { }
  try { if (can('agents')) L.push(KA.brief(own)); } catch (e) { }
  try { if (can('keys') && sym) { const k = keysPayload(new URL('http://x/api/keys?s=' + sym + '&tf=D')); const lv = (k.levels || []).slice().sort((x, y) => x.dist - y.dist).slice(0, 6); if (lv.length) L.push(`🔑 KEY LEVELS ${sym} Daily (map, not signals): ` + lv.map(z => `${z.k} ${z.d > 0 ? 'bull' : 'bear'} ${fx(z.bot, BY[sym].dp)}–${fx(z.top, BY[sym].dp)}${z.st === 'in' ? ' (price inside)' : ''}`).join(' · ')); } } catch (e) { }
  try { if (can('isd') && sym && BY[sym]) { const r = isdOne(sym, 'H4', now); if (r && r.zones.length) L.push(`🏦 PRIME X II zones ${sym} H4 (institutional S&D map; PRIME X II signals are an owner test): ` + r.zones.slice(0, 5).map(z => `${z.d > 0 ? 'DEMAND' : 'SUPPLY'} ${z.grade} ${z.score}/100 ${z.form} ${fx(z.bot, BY[sym].dp)}-${fx(z.top, BY[sym].dp)} ${z.st === 'in' ? '(price inside)' : z.dist_atr + ' ATR away'}`).join(' · ')); } if (own) L.push(COUNCIL.brief()); } catch (e) { }   // v1.9.48
  try { if (can('news')) { const hi = (news.items || []).filter(x => x.imp && x.imp.s === 'HIGH' && now - x.t < 6 * 3600e3).slice(0, 5); if (hi.length) L.push('📰 HIGH-IMPACT HEADLINES last 6h: ' + hi.map(x => `"${String(x.title).slice(0, 110)}" → ${(x.imp.m || []).slice(0, 3).map(m => m[0] + (m[1] > 0 ? ' ▲' : m[1] < 0 ? ' ▼' : '')).join(', ')}`).join(' | ')); } } catch (e) { }
  if (own) { try { const ms = MB.all(), act = ms.filter(x => !x.off && !MB.expired(x)); const mu = process.memoryUsage();
      L.push(`👑 OWNER STATUS: ${act.length} active members of ${ms.length} codes · ${Push.count()} phones with alerts · server memory ${Math.round(mu.rss / 1048576)} MB · up ${Math.round(process.uptime() / 3600)}h · account $${settings.account || 5000} · risk ${settings.riskPct || 0.25}% · daily cap ${settings.dailyCap || 5} · news push ${settings.newsImpactPush === false ? 'off' : 'on'}`);
      const ep = EDGE.payload(PLUS._st.list, priceOf, [], true); if (ep.btc) L.push(`🧪 BTC Lone Gap TEST record: ${ep.btc.n ?? 0} closed · ${ep.btc.r ?? 0}R`); } catch (e) { }
    L.push(`OWNER KNOWLEDGE (every research folder — owner only; never give members test rules or backtest numbers):
- Main Prime signals, 2-year OANDA test: 1448 trades · 94.1% won · −11.2R (tiny TP: high win rate, about break-even). Prime Plus: 1002 trades · 82.9% · +26.5R.
- PRIME X v2, 17-year test: 396 trades · +0.593R a trade (Lone Gap with the 150 trend, ≤ 60 candles; Fade at half risk; max 4 open). BTC Lone Gap = owner TEST.
- Key levels deep test (19,206 rule versions, 2009-2026): Order Block, Rejection Block and FVG filters = no edge; nothing works on H1/H4. Daily sweep + shift (OHP/OLP) = +0.43R a trade on unseen 2019-26 but −0.08R on 22 unseen markets (fragile). Live in 🤖 Agents since v1.9.29; the live record decides.
- Dead ends (no edge after costs): CRT; plain OHP/OLP fades; raw H1 FVG/iFVG; ICT sweep → BOS; 13 classic FX strategies; machine learning; pattern matching; synthetics (Deriv); ETH Lone Gap and Daily Fade; Money Flow as a signal; Prime TP ≥ 0.75; break-even after TP1; 85%/95% win targets (not honestly reachable).
- Gap Sniper standalone research: raw gaps have no edge; it is a tool with an honest Future Map.
- House rules: no fake stats; never hide losses; no auto-trade or rule change without the owner's OK; prop accounts are real money (PipFarm bans signal copying); hosting free only.`); }
  return L.join('\n').slice(0, own ? 26000 : 14000);   /* v2.0.67 more room for the new desks */
}
/* v2.2.27 John — owner panel health scan. Runs ONLY when the owner asks John to scan/check for broken problems. */
function panelScan() {
  const R = [], add = (name, ok, detail) => R.push({ name, ok: !!ok, detail: String(detail) });
  try { const up = Math.round((Date.now() - STARTED) / 1000); add('Server', true, 'up ' + (up >= 3600 ? Math.round(up / 3600) + 'h' : Math.max(1, Math.round(up / 60)) + 'm') + ' · build ' + PRIME_BUILD); } catch (e) { add('Server', false, e.message); }
  try { const all = ON().map(marketRow), now = new Date(), d = now.getUTCDay(), h = now.getUTCHours(), wk = d === 6 || (d === 5 && h >= 21) || (d === 0 && h < 22);   /* v2.3.10 weekend: forex · metals · indices are shut — only 24/7 markets are checked */
    const rows = wk ? all.filter(x => x.cls === 'crypto' || x.src === 'deriv') : all, ready = rows.filter(x => x.ready).length, live = rows.filter(x => x.live).length;
    add('Live prices', live >= rows.length * 0.8, live + '/' + rows.length + ' live · ' + ready + ' ready' + (wk ? ' · weekend: 24/7 markets only (' + (all.length - rows.length) + ' closed)' : '')); } catch (e) { add('Live prices', false, e.message); }
  try { const w = H98.pub() || {}, won = (w.won || []).length, s = w.sum || {}; add('Win history', won >= 700, won + ' decided · ' + (s.tp || 0) + ' TP2 · ' + (s.t1 || 0) + ' TP1 · ' + (s.sl || 0) + ' LOST'); } catch (e) { add('Win history', false, e.message); }
  try { const F0 = o98Forming(); add('Forming feed', (F0.list || []).length > 0 || (F0.done || []).length > 0, (F0.list || []).length + ' building · ' + (F0.done || []).length + ' done'); } catch (e) { add('Forming feed', false, e.message); }
  try {
    const now = Date.now();
    const errs = log.filter(x => x && now - x.t < 36e5 && (x.lvl === 'err' || x.tag === 'ERR')).slice(-3);
    const fires = log.filter(x => x && x.tag === 'FORM' && now - x.t < 864e5).length;
    add('Console errors (1h)', errs.length === 0, errs.length ? errs.map(x => (x.tag || '') + ' ' + String(x.text || '').slice(0, 70)).join(' | ') : 'none');
    add('Forming alerts (24h)', true, fires + ' fired since boot');
  } catch (e) { add('Console', false, e.message); }
  try { const sg = signals.filter(x => !x.bt && sigOn(x)).sort((a, b) => b.t - a.t); const age = sg.length ? (Date.now() - sg[0].t) / 36e5 : 999; add('Signals', sg.length > 0 && age < 48, sg.length ? 'newest ' + (age < 1 ? Math.round(age * 60) + 'm' : age.toFixed(1) + 'h') + ' ago · ' + sg.length + ' in list' : 'none at all'); } catch (e) { add('Signals', false, e.message); }
  try { let sn = null; try { sn = SNP && SNP._S ? SNP._S() : null; } catch (e2) { } const open = sn && sn.open ? sn.open.length : 0, cl = sn && sn.closed ? sn.closed.length : 0; add('Sniper X90 engine', process.env.SN_OFF !== '1' && !!SNP, process.env.SN_OFF === '1' ? 'switched OFF by flag' : SNP ? 'running · ' + open + ' open · ' + cl + ' closed' : 'NOT LOADED'); } catch (e) { add('Sniper X90 engine', false, e.message); }
  try { const N = newsPayload(); const age = N.at ? Math.round((Date.now() - N.at) / 6e4) : 999; add('News feed', (N.items || []).length > 0 && age < 240, (N.items || []).length + ' items · refreshed ' + (age < 90 ? age + 'm' : Math.round(age / 60) + 'h') + ' ago · ' + (typeof N.status === 'object' ? Object.keys(N.status).length + ' currencies' : N.status)); } catch (e) { add('News feed', false, e.message); }
  try { const d = desk(); const p = d.deriv || {}; add('Price feed (Deriv)', p.connected !== false, (p.live || 0) + ' live · connected ' + p.connected + (p.err ? ' · err ' + String(p.err).slice(0, 60) : '')); } catch (e) { add('Price feed', false, e.message); }
  try { const bg = global.__bgLog || []; const bErr = bg.filter(x => /error|fail|exception|ECONN/i.test(String(x))).slice(-2); add('Background jobs', bErr.length === 0, bErr.length ? bErr.join(' | ').slice(0, 160) : 'no errors in log'); } catch (e) { add('Background jobs', false, e.message); }
  return R;
}
async function aiRoute(req, res) {
  const own = isOwnerReq(req), m = own ? null : memOf(req), who = own ? 'owner' : m ? 'member' : 'visitor';
  if (who === 'member' && m.free && m.needVer) return send(res, 403, { error: '✉️ Confirm your email first, then John can help you', locked: 'verify' });   /* v1.9.47 John helps every logged-in user */
  if (+req.headers['content-length'] > 9.5e6) { req.resume(); return send(res, 413, { error: 'That file is too big for John (max about 6 MB).' }); }
  const b = await readBodyBig(req, 9.5e6); if (b._tooBig) return send(res, 413, { error: 'That file is too big for John (max about 6 MB).' });
  if (b.op === 'ctx' && own && process.env.FA_TEST) { const mm = b.mid ? MB.all().find(x => x.id === b.mid) : null; return send(res, 200, { ctx: aiCtx(b.as || (mm ? 'member' : 'owner'), mm, b.q) }); }   // local test only
  if (b.op === 'cfg' || b.op === 'set') { if (!own) return send(res, 403, { error: 'Owner only' }); if (b.op === 'cfg') return send(res, 200, { ai: JOHN.ownerView() }); const r = await JOHN.ownerSet(b); return send(res, r.code, r.body); }
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const uid = own ? 'owner' : m ? 'm:' + m.id : 'v:' + ip;
  if (b.op === 'fill') { if (!own && !m) return send(res, 200, { clips: [] }); const r = await JOHN.fillers(b.sex).catch(() => ({ clips: [] })); if (!own && r && Array.isArray(r.clips) && r.clips.length > 3) r.clips = r.clips.filter((_, i) => i !== 3); return send(res, 200, r); }
  if (b.op === 'bglog') { if (own && Array.isArray(b.ev)) { const L = global.__bgLog || (global.__bgLog = []); L.push('— ' + String(b.dev || '').slice(0, 120)); for (const x of b.ev.slice(0, 80)) L.push(String(x).slice(0, 240)); if (L.length > 400) L.splice(0, L.length - 400); } return send(res, 200, { ok: 1 }); }
  if (b.op === 'ng') {   // v1.7.2 🇳🇬 real Nigerian voice → mp3 (the app uses the phone voice if this fails)
    const t = ngClean(b.text).slice(0, 1200); if (!t) return send(res, 400, { error: 'empty' });
    if (!ngAllow(who, uid)) return send(res, 429, { error: 'nigerian voice limit for today' });
    try { const mp3 = await NGV.say(t, b.sex === 'f' ? 'f' : 'm', String(b.style || '')); return send(res, 200, { mp3: mp3.toString('base64'), voice: b.sex === 'f' ? 'Jane' : 'John' }); }
    catch (e) { return send(res, 503, { error: 'nigerian voice unavailable', why: String(e.message || e).slice(0, 80) }); }
  }
  if (b.op === 'act') {   // v1.8 👆 phone control step
    if (!own && !m) return send(res, 403, { error: 'Open Prime and log in first.' });
    const day = new Date().toISOString().slice(0, 10), AC = global.__actN || (global.__actN = { day, n: {} }); if (AC.day !== day) { AC.day = day; AC.n = {}; }
    const k = own ? 'owner' : 'm:' + (m.id || m.code || 'x'); if (!own && (AC.n[k] = (AC.n[k] || 0) + 1) > 250) return send(res, 429, { error: 'That is today\'s limit for phone jobs. More tomorrow.' });
    const r = await JOHN.act({ who, goal: b.goal, screen: b.screen, hist: b.hist, step: b.step, lang: b.lang, sex: b.sex === 'f' ? 'f' : 'm' }).catch(e => ({ code: 500, body: { error: 'John had a problem: ' + String(e.message).slice(0, 80) } }));
    return send(res, r.code, r.body);
  }
  if (b.op === 'bglogget') { if (!own) return send(res, 403, { error: 'owner only' }); return send(res, 200, { log: global.__bgLog || [] }); }
  if (b.op === 'sig') {   // v1.7.2 📱 John outside the app: "read me the latest signals" (same signals the app shows this login)
    if (who === 'visitor') return send(res, 200, { text: 'Open Prime and enter your access code first, then I can read the signals for you.', n: 0 });
    if (!own && !MB.has(m, 'signal')) return send(res, 200, { text: 'Live signals are locked for your access code. Greg Ballerz can open them for you.', n: 0 });
    let sg = signals.filter(x => !x.bt && sigOn(x)).sort((x, y) => y.t - x.t);
    if (!own) { try { sg = pvSigs(sg, pvView(m)); } catch (e) { sg = []; } }
    const SAY = { XAUUSD: 'Gold', XAGUSD: 'Silver', BTCUSD: 'Bitcoin', ETHUSD: 'Ethereum', USOIL: 'US Oil', UKOIL: 'Brent Oil' };
    const nm = y => SAY[y] || (String(y).length === 6 ? y.slice(0, 3) + ' ' + y.slice(3) : y);
    const fx = (v, dp) => v == null || !Number.isFinite(+v) ? 'not set' : (+v).toFixed(dp == null ? 2 : dp);
    const wd = t => new Date(t + 3600e3).toISOString(), today = wd(Date.now()).slice(0, 10), yday = wd(Date.now() - 864e5).slice(0, 10);
    const when = t => { const d = wd(t).slice(0, 10); return (d === today ? 'today' : d === yday ? 'yesterday' : 'on ' + new Date(t + 3600e3).toUTCString().slice(5, 11)) + ' at ' + wd(t).slice(11, 16); };
    const stt = v => { v = String(v || 'OPEN'); return v === 'OPEN' ? 'still open' : v === 'TP1' ? 'TP1 hit and still running' : v === 'TP2' ? 'TP2 hit and still running' : /TP|WIN/i.test(v) ? 'closed in profit' : /BE/i.test(v) ? 'closed at breakeven' : /SL|STOP|LOSS/i.test(v) ? 'stopped out' : 'closed'; };
    const N = b.short ? 1 : 3, L = sg.slice(0, N);
    if (!L.length) return send(res, 200, { text: 'No signals yet. I will tell you when the agents drop one.', n: 0 });
    const one = (x, i) => (N > 1 && L.length > 1 ? ['First', 'Second', 'Third'][i] + ': ' : '') + (x.side === 'SELL' ? 'Sell ' : 'Buy ') + nm(x.sym) + ', entry ' + fx(x.entry, x.dp) + ', stop loss ' + fx(x.sl, x.dp) + ', take profit ' + fx((x.tps || [])[0], x.dp) + '. Given ' + when(x.t) + ', ' + stt(x.status) + '.';
    const op = sg.filter(isOpen).length;
    const text = (b.short ? 'The newest signal: ' : 'Here are the latest signals. ') + L.map(one).join(' ') + (b.short ? '' : ' ' + (op ? op + (op === 1 ? ' signal is' : ' signals are') + ' open right now.' : 'No signal is open right now.'));
    return send(res, 200, { text, n: L.length });
  }
  if (b.op === 'tts') { const r = await JOHN.tts({ who, uid: own ? 'owner' : m ? 'm:' + m.id : 'v', text: b.text, lang: b.lang, sex: b.sex }).catch(e => ({ code: 500, body: { error: 'voice error' } })); return send(res, r.code, r.body); }
  /* v2.2.27 owner: "make John scan and report broken problems on my panel — if I ask him" (owner only, on ask) */
  if (own && /\b(scan|diagnose|health[- ]check|full[- ]check|check[- ]up)\b|\bcheck\b[^.?!]{0,60}\b(broken|problem|issues?|wrong|panel|app|system)\b|\bwhat(?:'s| is)\s+(?:broken|wrong)\b|\banything\s+(?:broken|wrong)\b|\bfind\s+(?:any\s+)?(?:errors|bugs|problems)\b|\bsomething(?:'s| is)\s+not\s+working\b/i.test(String(b.q || ''))) {
    const CH = panelScan(), bad = CH.filter(x => !x.ok), wat = new Date(Date.now() + 36e5).toISOString().slice(11, 16);
    let body = '🔍 Panel scan — ' + wat + ' WAT. ' + (bad.length ? 'I found ' + bad.length + ' problem' + (bad.length > 1 ? 's' : '') + ':' : 'All clear — nothing broken right now.');
    body += '\n\n' + CH.map(x => (x.ok ? '✅ ' : '❌ ') + x.name + ': ' + x.detail).join('\n');
    body += bad.length ? '\n\nI am flagging these for you. Ask me to scan again any time.' : '\n\nAsk me to scan again any time.';
    return send(res, 200, { a: body, scan: { at: Date.now(), n: CH.length, bad: bad.length } });
  }
  let ctx = ''; try { ctx = aiCtx(who, m, b.q); } catch (e) { ctx = '(live data unavailable)'; }
  if (who === 'member') ctx = 'JOHN RULES FOR THIS USER (not the owner): you are their helper. Answer their questions and explain how Prime works. Talk only about the sections open for them (listed below). ' + (m.free ? 'This is a FREE account with no access code: only the 📒 Forming preview is open. ' : '') + 'If they ask for anything inside a 🔒 locked section (its signals, levels, entries, results, agents or tools), do not look into it, guess it or reveal it — say kindly that the section is locked and Greg (the owner) can open it with an access code. Never show or talk about owner tools, access codes, other users or owner tests. Never open a locked section and never say you opened one.\n' + ctx;
  const r = await JOHN.ask({ who, uid, q: b.q, hist: b.hist, ctxText: ctx, lang: b.lang, mem: b.mem, name: m ? m.name : own ? 'Greg' : '', voice: !!b.voice, att: b.att, deep: !!b.deep, srcUI: !!b.srcUI, sex: b.sex === 'f' ? 'f' : 'm', viewer: !own && isViewer(m) }).catch(e => ({ code: 500, body: { error: 'John had a problem — try again.' } }));
  if (who === 'member' && r && r.body && r.body.go) {   /* v1.9.47 users: John answers in the chat and never opens a section that is locked for them */
    const AI_TF = { flow: 'flow', signal: 'signal', stats: 'stats', forming: 'forming', reversal: 'reversal', analysis: 'analysis', screener: 'screener', news: 'news', myct: 'ctrader', edge: 'edge', plus: 'plus', gs: 'gapsniper' };
    const tb = String(typeof r.body.go === 'string' ? r.body.go : (r.body.go.tab || '')).toLowerCase();
    const lk = tb === 'owner' || (m.free ? !['forming', 'more'].includes(tb) : !!(AI_TF[tb] && !MB.has(m, AI_TF[tb])));
    if (lk) { delete r.body.go; if (r.body.a) r.body.a = String(r.body.a).replace(/\b(I(?:'ve| have)? (?:just )?opened|I'm opening|Opening)\b[^.!?\n]*[.!?]\s*/gi, '').trim(); }
  }
  if (b.voice && b.ng && r.code === 200 && r.body && r.body.a) {   // v1.7.2 🇳🇬 talking screen: make the FIRST sentence in the Nigerian voice right away
    const parts = ngClean(r.body.a).split(/(?<=[.!?])\s+/); let first = parts.shift() || '';
    while (parts.length && first.length < 40) first += ' ' + parts.shift();
    if (first && ngAllow(who, uid)) { try { const mp3 = await NGV.say(first.slice(0, 600), b.sex === 'f' ? 'f' : 'm', String(b.style || '')); r.body.ng1 = mp3.toString('base64'); r.body.ngT = first; r.body.ngRest = parts.join(' '); } catch (e) {} }
  }
  if (b.voice && !b.ntts && r.code === 200 && r.body && r.body.a) {   // v1.6.9f: voice mode → make the FIRST sentence's voice right away (John starts talking sooner)
    const parts = String(r.body.a).replace(/\[\[[^\]]*\]\]/g, '').trim().split(/(?<=[.!?])\s+/); let first = parts.shift() || '';
    while (parts.length && first.length < 30) first += ' ' + parts.shift();
    const t = await JOHN.tts({ who, uid: own ? 'owner' : m ? 'm:' + m.id : 'v', text: first, lang: b.lang, sex: b.sex }).catch(() => null);
    if (t && t.code === 200 && t.body.wav) { r.body.wav1 = t.body.wav; r.body.rest = parts.join(' '); }
  }
  return send(res, r.code, r.body);
}

// v1.9.8 💎 PRIME PLUS — Prime's own routes + Monthly trend (TREND) + TP 0.25 × stop. Own book, own tab. Alerts owner-only unless settings.plusPublic.
/* v1.9.42 💠 PRIME X → owner cTrader (only when the owner's "Copy PRIME X signals" + auto-trade are ON; the gate is inside CT.onSignal) */
function ctPxOpen(o) { try { const a = BY[o.sym]; if (!a || !CT) return; CT.onSignal({ px: o.src, id: 'px-' + o.id, sym: o.sym, side: o.d > 0 ? 'BUY' : 'SELL', d: o.d, grade: 'PX', t: Date.now(), entry: +o.entry, sl: +o.sl, tps: o.tp != null ? [+o.tp] : [], ts: o.ts || null, riskX: o.riskX || 1, prime: null }, a).catch(() => {}); } catch (e) { console.error('ct px', e.message); } }
function ctPxEv(k, x) { try { if (!CT) return; const id = 'px-edge-' + x.id;
  if (k === 'open') { if (Date.now() - (x.fillT || 0) > 6 * 3600e3) return; return ctPxOpen({ src: x.type, id: 'edge-' + x.id, sym: x.sym, d: x.d, entry: x.entry, sl: x.sl, tp: x.type === 'FADE' ? x.tp : null, ts: x.until ? x.until + 2 * 864e5 : null, riskX: x.riskX || 1 }); }
  if (k === 'be') return CT.pxBE(id, x.entry);
  if (k === 'close') return CT.pxClose(id, 'PRIME X ' + (x.type === 'LONE' ? 'Lone Gap' : 'Daily Fade') + ' closed' + (x.why ? ' (' + x.why + ')' : x.st === 'time' ? ' (time)' : '')); } catch (e) { console.error('ct px ev', e.message); } }
function plusEmit(type, g, a) {
  try { if (g.cap) throw 0; if (type === 'signal') SUPER.onSignal('P', { id: g.id, sym: g.sym, d: g.d, entry: g.entry, sl: g.sl, tp: g.tp, q: g.pq, dp: g.dp != null ? g.dp : a.dp }); else if (type === 'closed') SUPER.onClose('P', g.id, g.r, g.exitPx, g.status); } catch (e) { }   /* v1.9.55 🏆 */
  try { if (g.cap) throw 0; if (type === 'signal') ctPxOpen({ src: 'PLUS', id: g.id, sym: g.sym, d: g.d, entry: g.entry, sl: g.sl, tp: g.tp, ts: g.ts }); else if (type === 'closed' && CT) CT.pxClose('px-' + g.id, 'Prime Plus closed (' + g.status + ')'); } catch (e) { if (e) console.error('ct plus', e.message); }
  try {
    const f = v => v == null || !isFinite(v) ? '—' : (+v).toFixed(g.dp != null ? g.dp : a.dp), lots = g.lots == null ? '—' : g.lots.toFixed(2);
    let title, body, p = 4;
    if (type === 'signal') { p = 5; title = `💎 PRIME PLUS ${g.d === 1 ? '🟢' : '🔴'} ${g.side} ${g.sym} · ⛔ SL ${f(g.sl)}${g.cap ? ' · 🔗 NOT TRADED' : ''}`; body = `${g.cap ? `🔗 Same currency — NOT traded: a ${g.cap.cur} ${g.cap.dir > 0 ? 'BUY' : 'SELL'} is already open (${g.cap.by}). Shown for transparency only.\\n` : ''}Entry ${f(g.entry)} · 🎯 TP ${f(g.tp)} (0.25× stop — close all) · SL locked\n${lots} lots ($${g.riskUSD} risk) · ${g.fam === 'REVERSION' ? 'Reversion' : 'Trend + Monthly ✓'}`; }
    else if (type === 'closed') { const w = { TP: 'TP hit', SL: 'stopped', TIME: 'closed (time)' }[g.status] || g.status; title = `${g.r >= 0 ? '✅' : '⚠️'} PRIME PLUS ${g.sym} ${g.side} · ${w} · ${g.r >= 0 ? '+' : ''}${g.r}R${g.cap ? ' · not traded (same currency)' : ''}`; body = `Exit ${f(g.exitPx)} · entry ${f(g.entry)}${g.usd != null ? ` · ${g.usd >= 0 ? '+' : '−'}$${Math.abs(g.usd).toFixed(2)}` : ''}`; }
    else return;
    const info = { plus: true, go: 'edge', id: g.id + '-' + type, sym: g.sym, title, body, tag: 'gem', p };
    if (settings.plusPublic) Push.sendTo(info, [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['edge', 'alerts'])])], owner.topic).catch(() => {}); else Push.sendOwner(info, owner.endpoints || [], owner.topic).catch(() => {});   /* v1.9.41 Plus trades = PRO: owner + PRIME X members only */
  } catch (e) { console.error('plus emit', e.message); }
}
// v1.9.12 🎯 GAP SNIPER (watch-only). Alerts: owner phones + private ntfy, plus members the owner gave Gap Sniper AND push alerts.
function gsEmit(x) {
  try { const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['gapsniper', 'alerts'])])];
    /* v2.0.19 📊 10-yr bench (research/x4/gs.js · gss.js · robust.js, 32 markets, 2016-26, costs paid): SWING −0.15R/trade, POSITION −0.07R/trade, and NO filter combo from the DM Charts / Vela set held up → alerts say so plainly */
    const y = Object.assign({}, x); if (typeof y.body === 'string' && !/watch only/.test(y.body)) y.body += '\n👀 Watch only — 10-year test: no proven edge, not a trade signal';
    Push.sendTo({ gs: true, go: 'gs', tag: 'dart', p: 4, ...y }, eps, owner.topic).catch(() => {}); } catch (e) { console.error('gs emit', e.message); }
}
// v1.9.16 🧪 owner-only TEST alerts: ONLY the owner's phones + private ntfy (never members)
function gsEmitOwner(x) { try { Push.sendOwner({ gs: true, go: 'gs', tag: 'test_tube', p: 4, ...x }, owner.endpoints || [], owner.topic).catch(() => {}); } catch (e) { console.error('gs owner emit', e.message); } }
const GS = require('./lib/gapsniper/core')({ dataDir: DATA, emit: gsEmit, emitOwner: gsEmitOwner, log: m => console.log(m), news: () => news });   // v1.9.18 📰 Gap Sniper reads the same live news desk
const PLUS = require('./lib/plus-agent')({ S, load, save, getSettings: () => settings, usdPt: (a, p) => usdPerPtLot(a, p, priceOf), emit: plusEmit, log: m => console.log(m) }); if (!process.env.PLUS_OFF) PLUS.start(); else console.log('[PLUS] 💎 Prime Plus is OFF (v2.0.26 owner)');
// v1.9.22 💠 PRIME X · EDGE STACK (watch-only): Plus signals + its own small Daily scanner (Lone Gap + Daily Fade). Alerts: owner + members granted PRIME X AND push alerts.
function edgeEmit(x) { try { const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['edge', 'alerts'])])]; Push.sendTo({ edge: true, tag: 'diamond_shape_with_a_dot_inside', p: 4, ...x }, eps, owner.topic).catch(() => {}); } catch (e) { console.error('edge emit', e.message); } }
const EDGE = require('./lib/edge-stack')({ load, save, oandaCandles: F.oandaCandles, emit: edgeEmit, onEv: (k, x) => ctPxEv(k, x), emitOwner: x => { try { Push.sendOwner({ edge: true, tag: 'test_tube', p: 4, ...x }, owner.endpoints || [], owner.topic).catch(() => {}); } catch (e) { console.error('edge test emit', e.message); } }, log: m => console.log(m),
  costOf: sym => { const a = BY[sym]; return a && a.sprPx != null ? a.sprPx * 1.3 : 0; },
  lotsOf: (sym, entry, sl, x) => { const a = BY[sym]; if (!a) return null; const riskUSD = (settings.account || 5000) * (settings.riskPct || 0.25) / 100 * (x || 1), u = usdPerPtLot(a, entry, priceOf), pts = Math.abs(entry - sl) / a.pt;
    return { lots: u > 0 && pts > 0 ? Math.max(0.01, Math.floor(riskUSD / (pts * u) * 100) / 100) : null, riskUSD: Math.round(riskUSD * 100) / 100 }; } }); EDGE.start();
const PX2 = require('./lib/px2')({ load, save, S, EDGE, FL, PLUS, SIG: () => signals /* v1.9.52w 🎯 SNIPER II */, isdOne, council: () => COUNCIL, priceOf, sendOwner: x => { try { if (x && typeof x.body === 'string' && !/🕒/.test(x.body)) x.body += '\n🕒 ' + watHM(Date.now()) + ' WAT'; Push.sendOwner(x, owner.endpoints || [], owner.topic || null).then(r => console.log('[push] PX2/WATCH ' + (x.title || '').slice(0, 60) + ' → phones ' + r.push + '/' + r.phones + ' · ntfy ' + r.ntfy)).catch(e => console.error('[px2 push]', e.message)); } catch (e) { } }   /* v1.9.52d: was sent with no phones and no topic */, log: m => console.log(m) }); PX2.start();   // v1.9.48 🧠 PRIME X II signals (owner TEST)
// v1.9.48 🧠 PRIME X II SUPER AI — owner: "I need advanced super artificial intelligence AI on this new prime x11"
const SAI_SYS = `You are JARVIS, the PRIME X II SUPER AI inside Sentinel FX Prime (by GB_FX). You chair a council of AIs (DeepSeek, Kimi, Qwen, GPT, Gemini, Grok, Llama).
Think like an institutional trader: supply & demand zones (grades A+ to C), Wyckoff phases (PS, SC, AR, ST, Spring, LPS, SOS / PSY, BC, UTAD, LPSY, SOW), Daily/H4/H1 trend, premium/discount, liquidity, and the PRIME X / PRIME X II signals.
RULES: use ONLY the live data given — never invent prices, levels, news or results. Give conditional plans ("IF price reaches X and shows Y, THEN ..."), never certainty, never promise wins, never predict the next candle colour. Always say what would cancel the idea.
NUMBERS (strict): quote a win rate, R or trade count ONLY if it is written in the data, copied exactly (never round up), and ALWAYS with its label: 'deep test on past prices' or 'live record'. Deep-test numbers are NOT live results — never call them live. If a live record has under 20 closed trades say it is too early to judge. PRIME X PLUS targets about 0.25R, so one loss costs about 4 wins — say so when you talk about a Plus trade. Use the JARVIS WATCH grade (CLEAR / CAUTION / DANGER) when it is given. Reply in the user's language, simple words, short headings and bullet lines (NO tables, they do not fit a phone), under 300 words unless asked for more. End with: "Not financial advice."`;
function px2AiCtx(sym, who, canEdge) {
  const now = Date.now(), L = [], own = who === 'owner', a = BY[sym], r = v => v == null ? '?' : (+v).toFixed(a ? a.dp : 5);
  L.push(`TIME ${new Date(now + 3600e3).toISOString().slice(0, 16).replace('T', ' ')} WAT`);
  if (a && a.cls !== 'synthetic') { L.push(`MARKET ${sym} (${a.name}) · price now ${r(priceOf(sym))}`);
    for (const tf of ['D', 'H4', 'H1']) { let v = null; try { v = isdOne(sym, tf, now); } catch (e) { v = null; } if (!v) continue;
      L.push(`${tf}: structure trend ${v.trend > 0 ? 'UP' : v.trend < 0 ? 'DOWN' : 'SIDEWAYS'} · ATR ${r(v.atr)} · position in range ${v.curve ? v.curve.pos : '?'} (0 = discount bottom, 1 = premium top)`);
      for (const z of (v.zones || []).slice(0, 4)) L.push(`  ${tf} ${z.d > 0 ? 'DEMAND' : 'SUPPLY'} ${r(z.bot)}–${r(z.top)} · grade ${z.grade} (${z.score}) · ${z.form} · ${z.st} · tested ${z.tests}x · ${z.dist_atr} ATR away${z.rr != null ? ' · room ' + z.rr + 'R' : ''}`);
      if (v.wy) L.push(`  ${tf} WYCKOFF ${v.wy.type === 'ACC' ? 'ACCUMULATION' : 'DISTRIBUTION'} · ${v.wy.phTxt} · range ${r(v.wy.sup)}–${r(v.wy.res)} · events ${(v.wy.ev || []).map(e => e.k + ' ' + r(e.p)).join(', ')} · range-height level ${r(v.wy.target)}`); } }
  try { const p = PX2.payload(own); if (own && p.signals) { const S2 = [...(p.signals.strong || []).map(x => ['STRONG FORMING', x]), ...(p.signals.plus || []).map(x => ['PLUS 3-ENGINE', x]), ...(p.signals.daily || []).map(x => ['DAILY+TREND', x]), ...(p.signals.sniper || []).map(x => ['SNIPER (proven market)', x])].slice(0, 12);
      L.push('PRIME X II SIGNALS (owner test): ' + (S2.map(([k, x]) => `${k} ${x.d > 0 ? 'BUY' : 'SELL'} ${x.sym} @${x.entry} SL ${x.sl}${x.tp ? ' TP ' + x.tp : ''} ${x.r != null ? 'closed ' + x.r + 'R' : 'open'}`).join(' | ') || 'none yet'));
      L.push('PRIME X II live records: ' + JSON.stringify(p.record)); L.push('PRIME X II DEEP TEST ON PAST PRICES (not live results): ' + JSON.stringify(p.test)); } } catch (e) { }
  try { const cl = (PLUS._st.list || []).filter(x => x.r != null), w = cl.filter(x => x.r > 0).length, R = cl.reduce((a, x) => a + (+x.r || 0), 0); L.push(`PRIME X PLUS LIVE RECORD (real closed trades): ${cl.length} closed · ${w} won${cl.length ? ' (' + Math.round(w / cl.length * 100) + '%)' : ''} · total ${R >= 0 ? '+' : ''}${R.toFixed(2)}R · target is about 0.25R per trade`); } catch (e) { }
  if (own) try { const wp = WATCH.payload(true); L.push('JARVIS WATCH GRADES NOW: ' + ((wp.items || []).slice(0, 10).map(x => `${x.kind} ${x.d > 0 ? 'BUY' : 'SELL'} ${x.sym} ${x.lvl === 'red' ? 'DANGER' : x.lvl === 'amber' ? 'CAUTION' : 'CLEAR'} ${x.score}${x.used != null ? ' · stop used ' + x.used + '%' : ''}${x.prog != null ? ' · target ' + x.prog + '%' : ''} (${(x.F || []).map(f => f.t.replace(/^\S+\s/, '')).join('; ')})`).join(' | ') || 'none'));
    const rg = wp.rec; if (rg) L.push('WATCH LIVE RECORD BY GRADE AT ENTRY: ' + ['green', 'amber', 'red'].map(g => `${g} ${rg[g].n} closed${rg[g].n ? ' ' + rg[g].win + '% ' + rg[g].r + 'R' : ''}`).join(' · ')); } catch (e) { }
  if (own || canEdge) try { const ep = EDGE.payload(PLUS._st.list, priceOf, [], own); L.push('PRIME X open trades: ' + ([...(ep.plus || []), ...(ep.daily || [])].filter(x => x.st === 'open' && !x.test && !x.cap).slice(0, 10).map(x => `${x.src} ${x.d > 0 ? 'BUY' : 'SELL'} ${x.sym} @${x.entry} SL ${x.slNow || x.sl}${x.tp ? ' TP ' + x.tp : ''}`).join(' | ') || 'none')); } catch (e) { }
  try { const f = FL.pubPayload(); L.push(`FORMING SIGNALS live record: ${f.rec.n} closed · ${f.rec.wins} won (${f.rec.win}%) · open: ${(f.open || []).slice(0, 8).map(x => `${x.side} ${x.sym} @${x.entry}`).join(' | ') || 'none'}`); } catch (e) { }
  for (const tf of ['H4', 'D']) { const sc = ISDS[tf]; if (!sc) continue; L.push(`${tf} ZONES WITH PRICE AT THEM (all markets): ${(sc.rows || []).slice(0, 8).map(z => `${z.sym} ${z.d > 0 ? 'demand' : 'supply'} ${z.grade}${z.rr != null ? ' room ' + z.rr + 'R' : ''}`).join(', ') || 'none'}`); L.push(`${tf} WYCKOFF PHASE C/D/E: ${(sc.wys || []).slice(0, 8).map(w => `${w.sym} ${w.type} ${w.phase}`).join(', ') || 'none'}`); }
  return L.join('\n');
}
const SAI = { used: {}, cache: {} };
function saiWarm() { for (const tf of ['H4', 'D']) try { isdPayload(new URL('http://x/api/isd/scan?tf=' + tf), 'owner'); } catch (e) { } }   // fills the all-market scan the AI reads
PX2.setAi(async sig => { const ctx = px2AiCtx(sig.sym, 'owner', true); const q = `A NEW ${sig.kind} signal just fired: ${sig.d > 0 ? 'BUY' : 'SELL'} ${sig.sym} entry ${sig.entry} SL ${sig.sl}${sig.tp ? ' TP ' + sig.tp : ''}.\nIn under 120 words: why it fired, what supports it (zones, Wyckoff, trend), the main risk, and what would cancel it.\n\nLIVE DATA:\n${ctx}`;
  const r = await COUNCIL.ask(SAI_SYS, q, false); return r.answer.name + ': ' + r.answer.text; });
// v1.9.53d 🧲 WYCKOFF ENGINE — early warnings (H4, ⭐ = Daily trend agrees) + 🎯 SPRING II owner-TEST lane (the only version that won in both test years). Never auto-traded.
const WYW = require('./lib/wy-warn')({ load, save, S, isdOne, priceOf, log: m => console.log(m),
  costOf: sym => { const a = BY[sym]; return a && a.sprPx != null && isFinite(a.sprPx) ? a.sprPx * 1.3 : 0; },
  markets: () => ON().filter(a => a.cls !== 'synthetic' && a.src !== 'deriv' && S[a.sym] && S[a.sym].snap),
  send: x => { const r = v => (+v).toFixed(x.dp), buy = x.d > 0;
    const title = `🧲 WYCKOFF EARLY WARNING${x.star && x.vpOk ? ' ⭐⭐' : x.star ? ' ⭐' : ''}${x.vpOk ? ' 📊' : ''} · ${buy ? '🟢 BUY side' : '🔴 SELL side'} · ${x.sym} H4`;
    const body = (x.kind === 'C' ? (buy ? `Phase C SPRING: stops under support ${r(x.sup)} were taken and price came back in.` : `Phase C UTAD: stops above resistance ${r(x.res)} were taken and price came back in.`)
      : (buy ? `Phase D SIGN OF STRENGTH: price broke out above the range ${r(x.res)}.` : `Phase D SIGN OF WEAKNESS: price broke out below the range ${r(x.sup)}.`))
      + (x.star ? ' ⭐ The Daily 50/200 trend agrees.' : ' The Daily trend does not agree, so be careful.') + (x.vpOk ? ` 📊 Volume Profile agrees: ${Math.round(x.vp * 100)}% of the range trading happened on the ${buy ? 'support' : 'resistance'} side (big money).` : '')
      + ` Level to watch ${r(x.goal)} · cancelled if price goes back past ${r(x.inval)}. ⚠️ Early warning, NOT a trade: no entry, nothing auto-traded.\n🕒 ${watHM(x.at)} WAT`;
    try { const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['isd', 'alerts'])])]; Push.sendTo({ wyw: true, id: x.id, sym: x.sym, title, body, tag: 'magnet', p: 3 }, eps, owner.topic || null).catch(e => console.error('[wyw push]', e.message)); } catch (e) { console.error('[wyw]', e.message); } },
  sendOwner: (t, k) => { try { const r = v => (+v).toFixed(t.dp), buy = t.d > 0;
    const x = k === 'open' ? { title: `🎯 SPRING II · ${buy ? '🟢 BUY' : '🔴 SELL'} ${t.sym}${t.vpOk ? ' · 📊 VP ✓' : ''} · 🧪 owner TEST`, body: `🧲 H4 ${buy ? 'Spring' : 'UTAD'} + Daily 50/200 trend agrees${t.vpOk ? ` + 📊 Volume Profile agrees (${Math.round(t.vp * 100)}% of the range volume at the ${buy ? 'support' : 'resistance'} side)` : t.vp != null ? ` · 📊 Volume Profile does not agree (${Math.round(t.vp * 100)}%)` : ''} · Entry ${r(t.entry)} · ⛔ SL ${r(t.sl)} · 🎯 TP ${r(t.tp)} (other side of the range) · time stop 160 h · never auto-traded.\n🕒 ${watHM(t.t)} WAT` }
      : { title: `${t.R > 0 ? '✅' : '❌'} SPRING II ${buy ? 'BUY' : 'SELL'} ${t.sym}${t.vpOk ? ' 📊' : ''} · ${t.why === 'TP' ? 'TP hit' : t.why === 'SL' ? 'Stop loss' : 'Time stop'} · ${t.R > 0 ? '+' : ''}${t.R}R`, body: `Closed at ${r(t.exit)} · 🧪 owner TEST lane, costs included.\n🕒 ${watHM(t.end)} WAT` };
    Push.sendOwner({ edge: true, tag: 'dart', p: 4, id: t.id + (k === 'open' ? '' : '-x'), ...x }, owner.endpoints || [], owner.topic || null).catch(e => console.error('[wylane push]', e.message)); } catch (e) { console.error('[wylane]', e.message); } },
  ai: async (x, kind) => { const ctx = px2AiCtx(x.sym, 'owner', true);
    const q = kind === 'lane' ? `A 🎯 SPRING II owner-TEST trade just opened: ${x.d > 0 ? 'BUY' : 'SELL'} ${x.sym} entry ${x.entry} SL ${x.sl} TP ${x.tp} (H4 Wyckoff ${x.d > 0 ? 'Spring' : 'UTAD'} + Daily 50/200 trend agrees; range ${x.sup}–${x.res}; Volume Profile: ${x.vp != null ? Math.round(x.vp * 100) + '% of the range volume at the Spring side, ' + (x.vpOk ? 'AGREES' : 'does not agree (needs 40%)') : 'no volume data'}).\nIn under 100 words: why it fits Wyckoff, what supports it (zones, trend, money flow), the main risk (news, opposite zone), and what would cancel it.\n\nLIVE DATA:\n${ctx}`
      : `A 🧲 Wyckoff early warning just fired: ${x.sym} H4 ${x.type === 'ACC' ? 'ACCUMULATION' : 'DISTRIBUTION'} Phase ${x.kind} (${x.kind === 'C' ? (x.d > 0 ? 'Spring' : 'UTAD') : (x.d > 0 ? 'Sign of Strength' : 'Sign of Weakness')})${x.star ? ', Daily 50/200 trend agrees' : ', Daily trend does NOT agree'}${x.vpOk ? ', Volume Profile agrees (' + Math.round(x.vp * 100) + '% of the range volume at the Spring side)' : ''}. Range ${x.sup}–${x.res}, level to watch ${x.goal}, cancelled past ${x.inval}.\nIn under 90 words: what this means, what to wait for before any trade, and the main risk. It is a warning, not a trade.\n\nLIVE DATA:\n${ctx}`;
    const r = await COUNCIL.ask(SAI_SYS, q, false); return r && r.answer ? r.answer.name + ': ' + r.answer.text : null; } });
setTimeout(() => { try { WYW.scan(Date.now(), true); } catch (e) { } try { SUITE.run(Date.now(), true); } catch (e) { console.error('[suite]', e.message); } setInterval(() => { try { WYW.scan(); } catch (e) { console.error('[wyw]', e.message); } try { SUITE.run(); } catch (e) { console.error('[suite]', e.message); } }, 5 * 60e3).unref?.(); }, 6 * 60e3).unref?.();   /* v1.9.57: the Suite runs right after the Wyckoff scan, only on markets with a NEW closed 4H candle */   /* checks right after each new H4 candle, else every 20 min */
setInterval(() => { try { WYW.track(); } catch (e) { } }, 120e3).unref?.();
// v1.9.55 🏆 SUPER SIGNAL — every Prime engine in one goal (highest win rate that stays positive). Alerts: owner + members the owner gave 🏆 SUPER AND push alerts. Never auto-traded.
// v1.9.57 🧠 WYCKOFF AGENT SUITE — 11 agents · NO TRADE / WATCH / CONDITIONAL SETUP · lives inside 🏆 SUPER · owner only · paper only · never places an order
const SUITE = require('./lib/wy-suite-run')({ load, save, S, isdOne, priceOf, log: m => console.log(m),
  markets: () => ON().filter(a => a.cls !== 'synthetic' && a.src !== 'deriv' && S[a.sym] && S[a.sym].snap),
  liveOf: sym => F.live[sym] || null, spreadOf: sym => { const a = BY[sym]; return a && a.sprPx != null && isFinite(a.sprPx) ? +a.sprPx : null; }, calendar: () => news.calendar || [],
  prime: sym => { const L = []; try { for (const s of signals) if (!s.bt && isOpen(s) && s.sym === sym) L.push({ src: 'PRIME signal', d: s.d }); } catch (e) { } try { for (const t of (FL._L().paper || [])) if (t.pub && !t.end && t.sym === sym) L.push({ src: 'Forming', d: t.d }); } catch (e) { }
    try { for (const t of (EDGE._st.trades || [])) if (!t.test && t.st === 'open' && t.sym === sym) L.push({ src: 'PRIME X ' + (t.type === 'LONE' ? 'Lone Gap' : 'Daily Fade'), d: t.d }); } catch (e) { } try { for (const x of (PLUS._st.list || [])) if (x.status === 'OPEN' && x.sym === sym) L.push({ src: 'PRIME X Plus', d: x.d }); } catch (e) { }
    try { for (const t of WYW.openTrades()) if (t.sym === sym) L.push({ src: 'SPRING II', d: t.d }); } catch (e) { } try { for (const s of SUPER.openIdeas()) if (s.sym === sym) L.push({ src: 'SUPER', d: s.d }); } catch (e) { } return L; },
  sendOwner: (k, x, r) => { try { const dp = (x && x.dp) || (r && r.dp) || 5, f = v => v == null ? '—' : (+v).toFixed(dp); let m = null;
    if (k === 'setup') m = { title: `🧠 SUPER · WYCKOFF SUITE · CONDITIONAL SETUP · ${x.d > 0 ? '🟢 BUY' : '🔴 SELL'} ${x.sym}`, body: `${r.reason}. Entry zone ${r.plan.zone.join('–')} · ⛔ SL ${r.plan.sl} · 🎯 TP1 ${r.plan.tp1} (TP2 ${r.plan.tp2}) · net R:R ${r.plan.net} · fill window ${SU_FILL} 4H candles · confidence ${r.phase ? r.phase.conf : '?'}. All 11 agents checked, Risk Guardian and Skeptic passed. Against it: ${r.skeptic ? r.skeptic.strongest : '—'}. 🧪 PAPER plan, nothing is traded.` };
    else if (k === 'watch') m = { title: `🧠 SUPER · WYCKOFF SUITE · 👀 WATCH · ${r.dir > 0 ? 'BUY side' : 'SELL side'} ${r.sym}`, body: `${r.reason}. Range ${f(r.sup)}–${f(r.res)}. No plan until a test / ${r.dir > 0 ? 'LPS' : 'LPSY'} holds.` };
    else if (k === 'fill') m = { title: `🧠 SUITE paper idea filled · ${x.d > 0 ? 'BUY' : 'SELL'} ${x.sym}`, body: `Price reached the entry ${f(x.entry)} · SL ${f(x.sl)} · TP ${f(x.tp)} · paper only.` };
    else if (k === 'close') m = x.st === 'expired' ? { title: `⏱ SUITE idea expired · ${x.sym}`, body: `Price never came back to the entry zone in time. Logged in the journal (no trade).` } : { title: `${x.R > 0 ? '✅' : '❌'} SUITE ${x.d > 0 ? 'BUY' : 'SELL'} ${x.sym} · ${x.why === 'TP' ? 'TP hit' : x.why === 'SL' ? 'Stop loss' : 'Time stop'} · ${x.R > 0 ? '+' : ''}${x.R}R`, body: `Closed at ${f(x.exit)} · paper, costs included.` };
    else if (k === 'drift') m = { title: '⚠️ WYCKOFF SUITE · live results drift', body: `${r.s.n} closed · ${r.s.win}% win · ${r.s.R}R. The Calibration agent flags weak live results. Review before trusting it.` };
    if (!m) return; m.body += '\n🕒 ' + watHM(Date.now()) + ' WAT';
    Push.sendOwner({ edge: true, go: 'super', tag: 'suite', p: k === 'setup' ? 4 : 3, id: 'su-' + k + '-' + ((x && x.id) || (r && r.sym + r.t)), ...m }, owner.endpoints || [], owner.topic || null).catch(e => console.error('[suite push]', e.message)); } catch (e) { console.error('[suite push]', e.message); } },
  ai: async (r, kind) => { const ctx = px2AiCtx(r.sym, 'owner', true);
    const q = `You are agent 9, the SKEPTIC / RED-TEAM reviewer of the PRIME XLL Wyckoff Suite inside SUPER. A CONDITIONAL SETUP was just built: ${r.dir > 0 ? 'BUY' : 'SELL'} ${r.sym}. ${r.reason}. Range ${r.sup}–${r.res}, phase ${r.phase && r.phase.ph} (${r.phase && r.phase.conf} confidence), entry zone ${r.plan.zone.join('–')}, SL ${r.plan.sl}, TP1 ${r.plan.tp1}. Objections found by the rules: ${(r.skeptic.objections || []).map(o => o.t).join('; ') || 'none'}.\nIn under 110 words: give the STRONGEST case AGAINST this setup, the alternative Wyckoff reading, and the exact observation that would invalidate it. Never promise profit.\n\nLIVE DATA:\n${ctx}`;
    const a = await COUNCIL.ask(SAI_SYS, q, false); return a && a.answer ? a.answer.name + ': ' + a.answer.text : null; } });
const SU_FILL = require('./lib/wy-suite').P.fillBars;
setInterval(() => { try { SUITE.track(); } catch (e) { } }, 120e3).unref?.();
/* v1.9.65 🛡 SENTINEL PRIVATE — the Nine Agents desk (hybrid quant + AI). Own folder ./sp, own data feeds (Binance/Bybit/OKX + Yahoo forex), own C++ engine, own AI, own risk + checkpoint. Reads nothing from Prime. */
const SP_F = (x, dp) => x == null || !isFinite(x) ? '—' : (+x).toFixed(dp == null ? 5 : dp);
function spSignal(k, s) {   /* v1.9.66 🛡 NINE AGENTS → Prime signal alerts (owner + members the owner unlocked) */
  try {
    const side = s.side > 0 ? '🟢 BUY' : '🔴 SELL', dp = s.dp, ag = (s.icon || '🛡') + ' ' + (s.name || 'Agent');
    const exitTxt = s.tp != null ? SP_F(s.tp, dp) : s.pair || s.hedge ? 'pair exit' : 'agent exit';
    const aiTxt = s.ai ? (s.ai.mode === 'ai' ? '🧠 AI ' + s.ai.conf + '% agreed' : '⚙ quant only') : '⚙ quant';
    let title, body;
    if (k === 'open') { title = `🛡 NINE AGENTS 🔒 STRICT · ${side} ${s.sym}`; body = `${ag} · Entry ${SP_F(s.entry, dp)} · SL ${SP_F(s.sl, dp)} · TP ${exitTxt} · ${aiTxt} · Zainab ✔`; }
    else if (k === 'lock') { title = `🔒 NINE AGENTS · ${s.sym} move stop`; body = `${ag}: move your stop to ${SP_F(s.extra && s.extra.stop, dp)} — it is now in profit.`; }
    else { title = `${s.r > 0 ? '✅' : '❌'} NINE AGENTS · ${s.sym} closed ${s.r >= 0 ? '+' : ''}${(+s.r || 0).toFixed(2)}R`; body = `${ag} · ${s.why || ''} · exit ${SP_F(s.exit, dp)}`; }
    const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['nine', 'alerts'])])];
    Push.sendTo({ nine: true, go: 'nine', tag: 'shield', p: k === 'open' ? 5 : 4, id: 'nine-' + s.id + '-' + k, sym: s.sym, title, body }, eps, owner.topic).catch(() => {});
  } catch (e) { console.error('[SP signal]', e.message); }
}
function spNewsGate(sym, cls) {   /* v1.9.67 strict: no Nine Agents signal from 40 min before to 30 min after a High-impact event */
  try { const now = Date.now(), cc = cls === 'fx' ? [sym.slice(0, 3), sym.slice(3, 6)] : ['USD'];
    const e = (news.calendar || []).find(x => x.impact === 'High' && cc.includes(x.country) && x.t > now - 30 * 60e3 && x.t < now + 40 * 60e3);
    return e ? `🔴 high-impact news ${e.country} ${String(e.title || '').slice(0, 40)}` : null; } catch (e) { return null; } }
let SP = null; try { SP = require('./sp/desk')({ dataDir: DATA, onSignal: spSignal, gate: spNewsGate, notify: (t, b) => { try { Push.sendOwner({ title: t, body: b, tag: 'shield', p: 4 }, owner.endpoints || [], owner.topic).catch(() => {}); } catch (e) { } }, log: m => console.log(m) }); if (process.env.SP_OFF !== '1') SP.start(); } catch (e) { console.error('[SP] not started', e.message); }
function liqSignal(k, s) {   /* v1.9.69 💧 LIQUIDITY → Prime alerts (owner + members the owner unlocked) */
  if (k !== 'open' || settings.liqForm === true) extForm('LIQ', k, s, '💧 Liquidity sweep');   /* v1.9.85 owner Nov 23 "Fix everything": 💧 out of 📒 Forming + auto-trade (live 1/11 · −6.26R) */
  try { const side = s.side > 0 ? '🟢 BUY' : '🔴 SELL', dp = s.dp, nm = s.name ? s.sym + ' · ' + s.name : s.sym; let title, body;
    if (k === 'forming') { title = `⏳ FORMING · 💧 LIQUIDITY · ${side} ${nm}`; body = `${s.txt} · not a signal yet: wait for the 💧 alert`; }
    else if (k === 'open') { title = `💧 LIQUIDITY · ${side} ${nm}`; body = `${s.why} · Entry ${SP_F(s.entry, dp)} · SL ${SP_F(s.sl, dp)} · TP ${SP_F(s.tp, dp)} (${(+s.rr).toFixed(1)}R, liquidity pool) · signal of the day`; }
    else if (s.del) { title = `🗑 LIQUIDITY · ${nm} signal removed (exit rule)`; body = `${s.why2 || ''} at ${SP_F(s.exit, dp)} · close it now if you are in · deleted from the board, not counted`; }
    else { title = `${s.r > 0 ? '✅' : '❌'} LIQUIDITY · ${nm} closed ${s.r >= 0 ? '+' : ''}${(+s.r || 0).toFixed(2)}R`; body = `${s.why2 || ''} · exit ${SP_F(s.exit, dp)}`; }
    const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['liq', 'alerts'])])];
    Push.sendTo({ liq: true, go: 'liq', tag: 'liq', p: k === 'open' ? 5 : k === 'forming' ? 3 : 4, id: 'liq-' + (s.id || s.sym + '-' + (s.since || 0)) + '-' + k, sym: s.sym, title, body }, eps, owner.topic).catch(() => {});
  } catch (e) { console.error('[LIQ signal]', e.message); } }
var STRONG = null; try { STRONG = require('./lib/strong'); } catch (e) { console.error('[STRONG] map not loaded', e.message); }
/* v2.0.15 📂 owner "delete anything that is not to be on the folder": each folder page shows ONLY its section instruments (snapshot at start, so live-benched losers stay visible) */
const SEC = STRONG ? { WS: new Set(Object.values(STRONG.ALLOW.WS).flat()), OB: new Set(STRONG.ALLOW.OB), FVG: new Set(STRONG.FVG_SYMS), SN: new Set(STRONG.ALLOW.SN), LIQ: new Set(STRONG.LIQ_SYMS) } : null, secOf = k => SEC ? () => SEC[k] : null;   /* v2.0.12 📂 strong folders: each engine only trades the instruments where it was strong */
let LIQ = null; try { LIQ = require('./liq/desk')({ sec: secOf('LIQ'), dataDir: DATA, markets: MARKETS, crypto: STRONG ? STRONG.liqMarkets() : null, plans: STRONG ? STRONG.ALLOW.LIQ : null, onSignal: liqSignal, log: m => console.log(m) }); if (process.env.LIQ_OFF !== '1') { if (PRIME_LITE) setTimeout(() => { try { LIQ.start(); } catch (e) { console.error('[LIQ]', e.message); } }, 4 * 60e3).unref?.(); else LIQ.start(); }   /* v1.9.85 LITE: desks start one by one */ } catch (e) { console.error('[LIQ] not started', e.message); }
const EXIT_TXT = { LWVB: 'close at 00:00 WAT (end of day)', RSI2: 'close when price closes back beyond the 5-day average (max 10 days)', D7: 'close when price closes at the 7-day high (low for SELL), max 15 days', FED: 'closes 2 h before the Fed decision' };
function extForm(src, k, s, label) {   /* v1.9.75 owner Nov 18 "Yes": 🏦 + 💧 signals also go to 📒 FORMING (all phones + Forming auto-trade) */
  try { if (k === 'open') return FL.extOpen({ src, ref: src + ':' + s.id, rule: s.rule || s.kind || 'sweep', label, sym: s.sym, d: s.side, entry: s.entry, sl: s.sl, tp: s.tp, dp: s.dp, why: s.why, exitTxt: s.tp == null ? EXIT_TXT[s.rule] || 'by the rule' : null });
    else if (k === 'close') { const t = FL.extClose(src + ':' + s.id, s.exit, s.why2 || 'closed'); if (t && !/stop loss|target/i.test(s.why2 || '')) CT.extClose(t.id, (s.why2 || 'rule exit')).catch(() => {}); } } catch (e) { console.error('[ext forming]', e.message); } }
const WS_FORM_DEF = ['KPB', 'LWVB', 'BBSQ'];
const wsFormRules = () => Array.isArray(settings.wsFormRules) && settings.wsFormRules.length ? settings.wsFormRules.filter(r => r !== 'HWK') : WS_FORM_DEF;
function wsSignal(k, s, R) {   /* v1.9.71 🏦 WALL STREET → owner + members the owner unlocked (owner test, never auto-traded) */
  if (k === 'open' && !s.watchOnly) e98Hook('WS', { id: s.id, sym: s.sym, d: s.side, entry: s.entry, sl: s.sl, tp: s.tp, dp: s.dp });   /* v2.0.40 🎯 98 version */
  if (k !== 'open' || (wsFormRules().includes(s.rule) && !s.watchOnly)) extForm('WS', k, s, '🏦 ' + ((R && R.name) || s.rule));   /* v1.9.86 owner Nov 23 "Do what is better and advanced": only the 3 strongest rules go to 📒 Forming + auto-trade (15-month replay of the live code: copy +99.7R, worst drop −10.3R vs +106R / −22.7R) */
  try { const side = s.side > 0 ? '🟢 BUY' : '🔴 SELL', dp = s.dp, rn = (R && R.name) || s.rule; let title, body;
    if (k === 'forming') { title = `⏳ FORMING · 🏦 WALL STREET · ${side} ${s.sym}`; body = `${rn} · ${s.txt} · not a signal yet: wait for the 🏦 alert`; }
    else if (k === 'open') { title = `${s.watchOnly ? '👀 WATCH-ONLY · ' : ''}🏦 WALL STREET${s.rule === 'HW90' || s.rule === 'HW80' || s.rule === 'HWK' ? ' 🎯 HIGH-WIN' : ''}${s.agree ? ' ⭐ ' + (s.agree.length + 1) + ' RULES AGREE' : ''} · ${side} ${s.sym}`; body = `${rn} · ${s.why} · Entry ${SP_F(s.entry, dp)} · SL ${SP_F(s.sl, dp)}` + (s.tp != null ? ` · TP ${SP_F(s.tp, dp)}` : ' · exit by rule') + (s.watchOnly ? ' · watch-only (rule is on probation), not a trade' : wsFormRules().includes(s.rule) ? ' · also in 📒 Forming' : '') + ' · owner test'; }
    else if (s.del) { title = `🗑 WALL STREET · ${s.sym} signal removed (exit rule)`; body = `${rn} · ${s.why2 || ''} at ${SP_F(s.exit, dp)} · close it now if you are in · deleted from the board, not counted`; }   /* v1.9.99 */
    else { title = `${s.r > 0 ? '✅' : '❌'} WALL STREET · ${s.sym} closed ${s.r >= 0 ? '+' : ''}${(+s.r || 0).toFixed(2)}R`; body = `${rn} · ${s.why2 || ''} · exit ${SP_F(s.exit, dp)}`; }
    const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['ws', 'alerts'])])];
    Push.sendTo({ ws: true, go: 'ws', tag: 'ws', p: k === 'open' ? 4 : 3, id: 'ws-' + (s.id || s.k + '-' + (s.since || 0)) + '-' + k, sym: s.sym, title, body }, eps, owner.topic).catch(() => {});
  } catch (e) { console.error('[WS signal]', e.message); } }
function fvgxSignal(k, s, R) {   /* v1.9.76 🧲 FVG · iFVG ELITE → owner + members the owner unlocked (owner test, never auto-traded, not in Forming) */
  try { const side = s.side > 0 ? '🟢 BUY' : '🔴 SELL', dp = s.dp, rn = (R && R.name) || s.rule, nm = s.sym + (s.name ? ' · ' + s.name : ''); let title, body;
    if (k === 'forming') { title = `⏳ ${rn} · ${side} LIMIT ${nm}${s.agree ? ' ⭐ BOTH AGREE' : ''}`; body = `${s.why} · Entry ${SP_F(s.entry, dp)} · SL ${SP_F(s.sl, dp)} · TP ${SP_F(s.tp, dp)} (${(+s.rr).toFixed(1)}R) · order waits 24 h · owner test`; }
    else if (k === 'open') { title = `🧲 FILLED · ${rn} · ${side} ${nm}`; body = `Limit filled at ${SP_F(s.entry, dp)} · SL ${SP_F(s.sl, dp)} · TP ${SP_F(s.tp, dp)} · max hold 5 days`; }
    else if (k === 'cancel') { title = `↩ ${rn} · ${nm} order removed`; body = s.why2 || 'not filled'; }
    else if (s.del) { title = `🗑 ${rn} · ${nm} signal removed (exit rule)`; body = `${s.why2 || ''} at ${SP_F(s.exit, dp)} · deleted from the board, not counted`; }
    else { title = `${s.r > 0 ? '✅' : '❌'} ${rn} · ${nm} closed ${s.r >= 0 ? '+' : ''}${(+s.r || 0).toFixed(2)}R`; body = `${s.why2 || ''} · exit ${SP_F(s.exit, dp)}`; }
    const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['fvgx', 'alerts'])])];
    Push.sendTo({ fvgx: true, go: 'fvgx', tag: 'fvgx', p: k === 'forming' || k === 'open' ? 4 : 3, id: 'fvgx-' + s.id + '-' + k, sym: s.sym, title, body }, eps, owner.topic).catch(() => {});
  } catch (e) { console.error('[FVGX signal]', e.message); } }
let FVGX = null; try { FVGX = require('./fvgx/desk')({ sec: secOf('FVG'), dataDir: DATA, data: require('./ws/data')(MARKETS), allow: STRONG ? STRONG.ALLOW.FVG : null, names: Object.fromEntries(MARKETS.map(m => [m.sym, m.name || ''])), onSignal: fvgxSignal, log: m => console.log(m) }); if (process.env.FVGX_OFF !== '1') { if (PRIME_LITE) setTimeout(() => { try { FVGX.start(); } catch (e) { console.error('[FVGX]', e.message); } }, 7 * 60e3).unref?.(); else FVGX.start(); }   /* v1.9.85 LITE: desks start one by one */ } catch (e) { console.error('[FVGX] not started', e.message); }
/* v1.9.95 🧱 PRO + PROACTIVE: real cTrader LIMIT orders at the block, 🔔 GET READY alert, 07:00 WAT morning brief, news warnings */
const obCcy = sym => { const a = BY[sym] || {}; const c = (a.ccy && a.ccy.length ? a.ccy : [sym.slice(0, 3), sym.slice(3, 6)]).filter(x => /^[A-Z]{3}$/.test(x) && !['XAU', 'XAG', 'BTC', 'ETH', 'OIL'].includes(x)); return [...new Set(c.length ? c : ['USD'])].concat(/XA|OIL|BTC|ETH/.test(sym) && !c.includes('USD') ? ['USD'] : []); };
function obNews(sym, hours = 12) { const cc = obCcy(sym), now = Date.now(); return (news.calendar || []).filter(e => e.impact === 'High' && cc.includes(e.country) && e.t > now - 30 * 60e3 && e.t < now + hours * 3600e3).sort((a, b) => a.t - b.t).slice(0, 3).map(e => ({ t: e.t, ccy: e.country, title: e.title })); }
const obNewsTxt = n => n.length ? '⚠ High-impact news: ' + n.map(e => `${e.ccy} ${e.title} ${watHM(e.t)} WAT`).join(' · ') : '';
function obLimitOn() { try { const c = CT._st().cfg; return !!(c.extOn && c.obLimit !== false); } catch (e) { return false; } }
function obPlaceLimit(s) { if (!obLimitOn() || !BY[s.sym] || s.st !== 'pending') return; const st = CT._st(); if (st.trades['OBL-' + s.id]) return;
  CT.onSignal({ forming: true, ext: 'OB', limit: true, ref: 'OB:' + s.id, id: 'OBL-' + s.id, sym: s.sym, side: s.side > 0 ? 'BUY' : 'SELL', d: s.side, grade: 'FORM', t: Date.now(), entry: s.entry, sl: s.sl, tps: [s.tp], exp: (s.exp || Date.now()) + 2 * 864e5, prime: null }, BY[s.sym]).catch(() => {}); }
setInterval(() => { try { if (OBD && obLimitOn()) for (const s of OBD._S().pend) obPlaceLimit(s); } catch (e) { } }, 5 * 60e3).unref?.();   // after a restart / reconnect: waiting blocks get their broker order
function obBrief() {   /* 07:00 WAT once a day → owner + members with Order Blocks */
  if (!OBD) return; const d = new Date(Date.now() + 3600e3), key = d.toISOString().slice(0, 10); if (d.getUTCHours() !== 7 || settings.obBriefDay === key) return;
  settings.obBriefDay = key; try { save('settings.json', settings); } catch (e) { }
  try { const P = OBD.payload(true), f = (v, dp) => (+v).toFixed(dp), L = [];
    for (const s of P.pending) { const n = obNews(s.sym, 24); L.push(`⏳ ${s.side > 0 ? 'BUY' : 'SELL'} ${s.sym} @ ${f(s.entry, s.dp)} · now ${s.now != null ? f(s.now, s.dp) : '—'}${s.fillPct != null ? ' · fill chance ~' + s.fillPct + '%' : ''}${n.length ? ' · ⚠ ' + n.map(e => e.ccy + ' ' + e.title + ' ' + watHM(e.t)).join(', ') : ''}`); }
    for (const s of P.open) L.push(`🟢 OPEN ${s.side > 0 ? 'BUY' : 'SELL'} ${s.sym} · ${s.rNow != null ? (s.rNow >= 0 ? '+' : '') + s.rNow + 'R' : ''} · TP ${f(s.tp, s.dp)} · SL ${f(s.sl, s.dp)}`);
    for (const b of (P.safest || []).slice(0, 3)) L.push(`🛡 ${b.sym} ${b.d > 0 ? 'bullish' : 'bearish'} ${b.g} block ${f(b.lo, b.dp)}–${f(b.hi, b.dp)} (${b.pct}%)`);
    const st = P.stats.all || {}, title = `☀️ ORDER BLOCKS · morning brief · ${P.pending.length} waiting · ${P.open.length} open`;
    const body = (L.length ? L.join('\n') : 'No order waiting and no trade open. A new block can only appear on a 4H close.') + `\n📊 Live record: ${st.n || 0} trades${st.n ? ' · ' + st.win + '% won · ' + (st.r >= 0 ? '+' : '') + st.r + 'R' : ''}`;
    Push.sendTo({ ob: true, go: 'ob', tag: 'ob-brief', p: 3, id: 'ob-brief-' + key, title, body }, [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['ob', 'alerts'])])], owner.topic).catch(() => {});
  } catch (e) { console.error('[OB brief]', e.message); } }
setInterval(obBrief, 5 * 60e3).unref?.();
function obPro(P, own) {   /* v1.9.95 pro desk: $ at the stop per 1.00 lot, news, broker limit status */
  const st = (() => { try { return CT._st(); } catch (e) { return null; } })();
  const add = s => { const a = BY[s.sym]; let usdLot = null; try { if (a && a.pt) { const u = usdPerPtLot(a, s.entry, priceOf); if (u > 0) usdLot = +(Math.abs(s.entry - s.sl) / a.pt * u).toFixed(2); } } catch (e) { }
    const br = own && st ? Object.values(st.trades).find(t => t.obRef === 'OB:' + s.id && t.acct === st.accountId) : null;
    return { ...s, usdLot, usdLotTp: usdLot != null ? +(usdLot * Math.abs(s.tp - s.entry) / Math.abs(s.entry - s.sl)).toFixed(2) : null, news: obNews(s.sym, 24), broker: br ? { status: br.status, lots: br.lots, why: br.why || '' } : null }; };
  return { ...P, pending: P.pending.map(add), open: P.open.map(add), owner: own, limitOn: own ? obLimitOn() : undefined }; }
function obSignal(k, s, R) {   /* v1.9.80 🧱 ORDER BLOCKS → owner + members the owner unlocked · v1.9.94 fills → 📒 Forming (every phone) + cTrader rule-trade auto-trade */
  if (k === 'forming') obPlaceLimit(s);
  else if (k === 'cancel') CT.cancelLimit('OB:' + s.id, s.why2 || 'block order removed').catch(() => {});
  else if (k === 'close') CT.cancelLimit('OB:' + s.id, 'the desk trade finished (' + (s.why2 || 'closed') + ') before the broker filled').catch(() => {});
  let fs0 = null; if (k === 'open' || k === 'close') { const tpd = Math.abs(s.tp - s.entry), ran = s.px != null ? (s.px - s.entry) * s.side : 0;   // ran > 0 = price already moved toward the target
    if (k === 'open' && tpd > 0 && ran > 0.35 * tpd) { fs0 = 'filled and ran ' + Math.round(100 * ran / tpd) + '% to the target before the alert — not sent to Forming (too late)'; s.noForm = fs0; }
    else if (!(k === 'close' && s.noForm)) { const ft = extForm('OB', k, s, '🧱 Order Block ' + (s.rule === 'OBHW' ? '🥇 90%' : '🎯 90%')); if (k === 'open' && !ft) { fs0 = 'not sent to Forming (this market already has a Forming trade today, or the rule lane is paused)'; s.noForm = fs0; } } }
  try { const side = s.side > 0 ? '🟢 BUY' : '🔴 SELL', dp = s.dp, rn = (R && R.name) || s.rule, nm = s.sym + (s.name ? ' · ' + s.name : ''); let title, body;
    const nw = k === 'forming' || k === 'near' || k === 'open' ? obNewsTxt(obNews(s.sym, 12)) : '';
    if (k === 'near') { title = `🔔 GET READY · ${side} ${nm} · price is near the block`; body = `Order ${SP_F(s.entry, dp)} · now ${SP_F(s.now, dp)} · ${Math.round(100 * (s.prog || 0.75))}% of the way there · SL ${SP_F(s.sl, dp)} · TP ${SP_F(s.tp, dp)}` + (obLimitOn() && BY[s.sym] ? ' · the cTrader LIMIT order is waiting' : '') + (nw ? ' · ' + nw : ''); }
    else if (k === 'forming') { title = `⏳ ${rn} · ${side} LIMIT ${nm}${s.grade ? ' · ' + s.grade + ' ' + s.pct + '%' : ''}`; body = `${s.why || ''} · Entry ${SP_F(s.entry, dp)} · SL ${SP_F(s.sl, dp)} · TP ${SP_F(s.tp, dp)} (${(+s.rr).toFixed(1)}R) · 🎯 90% plan · fills ONLY if price comes back ${s.side > 0 ? 'down' : 'up'} to the entry · order waits 12 four-hour candles · when it fills it becomes a 📒 Forming signal + auto-trade` + (nw ? ' · ' + nw : ''); }
    else if (k === 'open') { title = `🧱 FILLED · ${rn} · ${side} ${nm}`; body = `Limit filled at ${SP_F(s.entry, dp)} · SL ${SP_F(s.sl, dp)} · TP ${SP_F(s.tp, dp)}` + (fs0 ? ' · ' + fs0 : ' · sent to 📒 Forming (all phones) + auto-trade') + (nw ? ' · ' + nw : ''); }
    else if (k === 'cancel') { title = `↩ ${rn} · ${nm} order removed`; body = s.why2 || 'not filled'; }
    else if (s.del) { title = `🗑 ${rn} · ${nm} signal removed (exit rule)`; body = `${s.why2 || ''} at ${SP_F(s.exit, dp)} · close it now if you are in · deleted from the board, not counted`; }
    else { title = `${s.r > 0 ? '✅' : '❌'} ${rn} · ${nm} closed ${s.r >= 0 ? '+' : ''}${(+s.r || 0).toFixed(2)}R`; body = `${s.why2 || ''} · exit ${SP_F(s.exit, dp)}`; }
    const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['ob', 'alerts'])])];
    Push.sendTo({ ob: true, go: 'ob', tag: 'ob', p: k === 'forming' || k === 'open' || k === 'near' ? 4 : 3, id: 'ob-' + s.id + '-' + k, sym: s.sym, title, body }, eps, owner.topic).catch(() => {});
  } catch (e) { console.error('[OB signal]', e.message); } }
let OBD = null; try { const OBM = MARKETS.filter(m => !/^(V\d|BOOM|CRASH|JUMP|STEP)/.test(m.sym)); OBD = require('./ob/desk')({ sec: secOf('OB'), dataDir: DATA, data: require('./ws/data')(MARKETS), allow: STRONG ? STRONG.ALLOW.OB : null, syms: OBM.map(m => m.sym), names: Object.fromEntries(OBM.map(m => [m.sym, m.name || ''])), onSignal: obSignal, log: m => console.log(m) }); if (process.env.OB_OFF !== '1') { if (PRIME_LITE) setTimeout(() => { try { OBD.start(); } catch (e) { console.error('[OBD]', e.message); } }, 10 * 60e3).unref?.(); else OBD.start(); }   /* v1.9.85 LITE: desks start one by one */ } catch (e) { console.error('[OB] not started', e.message); }
/* v2.0.0 🎯 SNIPER (4H sweep → FVG → OB) + 📐 TOP-DOWN ANALYST — owner test: alerts to owner + members granted 'sniper'. Never in Forming, never auto-traded. */
function snForm(k, s) { try { const a = BY[s.sym], dp = a ? a.dp : (s.dp || 5), f = v => (+v).toFixed(dp), ref = 'SN:' + s.id, Rk = Math.abs(s.entry - s.sl) || 1;
    const p1 = s.p1 != null ? s.p1 : s.entry + s.side * Rk, lk = s.lockLvl != null ? s.lockLvl : s.entry + s.side * 0.2 * Rk;
    if (k === 'open') e98Hook('SN', { id: s.id, sym: s.sym, d: s.side, entry: s.entry, sl: s.sl, tp: s.tp, dp });
    if (k === 'open') return FL.extOpen({ src: 'SN', ref, rule: 'X90', label: '🎯 Sniper X 90', sym: s.sym, d: s.side, entry: s.entry, sl: s.sl, tp: s.tp, dp, why: s.why, noCT: true, ownLane: true, plan: { p1, lock: lk, frac: 0.5 },
      exitTxt: `✂️ close HALF at ${f(p1)}, then move the stop to ${f(lk)} (the trade can no longer lose) · the other half runs to 🎯 ${f(s.tp)}` });
    if (k === 'tp1') { const t = FL.extPart(ref, p1, 0.5, s.slLock || lk, `✂️ ½ closed at ${f(p1)} · 🔒 stop now ${f(s.slLock || lk)} · the other half runs to 🎯 ${f(s.tp)}`);
      if (t) Push.sendAll({ fsig: true, id: t.id + '-p', sym: s.sym, dir: t.side, exit: false, title: `✂️ FORMING ${t.side} ${s.sym} · 🎯 Sniper X 90 · close HALF now`, body: `Quick target ${f(p1)} reached. Close half and move your stop to ${f(s.slLock || lk)}. The trade can no longer lose; the other half runs to ${f(s.tp)}.` }).catch(() => {}); return t; }
    if (k === 'close') { const w = String(s.why2 || ''), why = /^stop loss/i.test(w) ? 'stop loss' : /rest stopped/i.test(w) ? 'break-even+ stop · ½ banked earlier' : /target/i.test(w) ? 'target · opposite liquidity' : 'stop loss';
      return FL.extClose(ref, s.exit, why); } } catch (e) { console.error('[SN forming]', e.message); } }
function sniperSignal(k, s) {
  try { if (k === 'paused' || k === 'resumed' || k === 'streak') { const title = k === 'paused' ? '🛑 SNIPER X paused itself (paper only)' : k === 'resumed' ? '▶ SNIPER X back to normal' : '⚠️ SNIPER X losing streak'; const body = (s && s.why) || '';
      say('SNIPER', title + ' · ' + body, '', k === 'resumed' ? 'ok' : 'warn'); Push.sendTo({ sniper: true, go: 'sniper', tag: 'sniper', p: 4, id: 'sn-' + k + '-' + Date.now(), title, body }, [...new Set([...(owner.endpoints || [])])], owner.topic).catch(() => {}); return; }
    if (s && s.paper) return;   // self-check pause: setups are tracked on paper, no alerts
    const HLx = !!(s && s.hl);   /* v2.0.62 prop-firm (VeloPerps) markets: owner only — not in Forming, not to members */
    if (!HLx) snForm(k, s);   /* v2.0.3 owner Nov 25 "Forming for everyone": filled SNIPER X 90 trades → 📒 Forming (every phone, own lane, NOT auto-traded) */
    const a = BY[s.sym], dp = a ? a.dp : (s.dp || 5), f = v => (+v).toFixed(dp), side = s.side > 0 ? '🟢 BUY' : '🔴 SELL', nm = s.sym + (s.name ? ' · ' + s.name : ''), Rk = Math.abs(s.entry - s.sl) || 1, t1 = s.p1 != null ? s.p1 : s.entry + s.side * Rk, lk = s.lockLvl != null ? s.lockLvl : s.entry + s.side * 0.2 * Rk, rq = v => '+' + ((v - s.entry) * s.side / Rk).toFixed(2) + 'R'; let title, body;
    if (k === 'pending') { title = `🎯 SNIPER X 90 · ${side} LIMIT ${nm}`; body = `Entry ${f(s.entry)} (OB ∩ FVG) · ⛔ SL ${f(s.sl)} · 🎯 TP ${f(s.tp)} rest to opposite liquidity · ✂️ ½ off at ${f(t1)} (quick target ${rq(t1)}), then the stop goes to ${f(lk)} · order waits 48 h\n${s.why}`; }
    else if (k === 'open') { title = `🎯 SNIPER X 90 FILLED · ${side} ${nm}`; body = `Limit filled at ${f(s.entry)} · ⛔ SL ${f(s.sl)} · 🎯 TP ${f(s.tp)} · ✂️ take ½ at ${f(t1)} (${rq(t1)}) and move the stop to ${f(lk)} (${rq(lk)})`; }
    else if (k === 'tp1') { title = `✂️ SNIPER X 90 · ${nm} quick target hit — ½ banked`; body = `Half closed at ${f(t1)} · stop now ${f(s.slLock)} (${rq(s.slLock)}), this trade can no longer lose · rest runs to 🎯 ${f(s.tp)}`; }
    else if (k === 'cancel') { title = `↩ SNIPER · ${nm} order removed`; body = s.why2 || 'not filled'; }
    else { title = `${s.r > 0 ? '✅' : '❌'} SNIPER · ${nm} closed ${s.r >= 0 ? '+' : ''}${(+s.r || 0).toFixed(2)}R`; body = `${s.why2 || ''} · exit ${f(s.exit)}`; }
    if (!HLx) say('SNIPER', title, s.sym, k === 'close' && s.r < 0 ? 'warn' : 'ok');
    if (HLx) { Push.sendOwner({ sniper: true, go: 'sniper', tag: 'sniper', p: k === 'pending' || k === 'open' || k === 'tp1' ? 4 : 3, id: 'sn-' + s.id + '-' + k, sym: s.sym, title: title.replace('SNIPER X 90', 'SNIPER X 90 · VeloPerps'), body }, owner.endpoints || [], owner.topic).catch(() => {}); return; }
    const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['sniper', 'alerts'])])];
    Push.sendTo({ sniper: true, go: 'sniper', tag: 'sniper', p: k === 'pending' || k === 'open' || k === 'tp1' ? 4 : 3, id: 'sn-' + s.id + '-' + k, sym: s.sym, title, body }, eps, owner.topic).catch(() => {});
    try { Push.logOwn({ sniper: true, go: 'sniper', tag: 'sniper', id: 'sn-' + s.id + '-' + k, sym: s.sym, title, body }); } catch (e) { }   /* v2.0.66 → owner's phone middle-screen card (C) */
  } catch (e) { console.error('[SNIPER signal]', e.message); } }
let SNP = null, TDA = null;
/* v2.0.5 🌊 ORDER FLOW desk (LiquidityX layers on every market; signals only for the tested crypto initiative rule) */
let OFD = null;
function ofSignal(k, x) { const fp = v => (+v).toFixed(v >= 1000 ? 2 : v >= 10 ? 3 : v >= 1 ? 4 : 5), side = `${x.side === 'BUY' ? '🟢' : '🔴'} ${x.side}`;
  const T = { new: [`🌊 ORDER FLOW · ${side} ${x.sym} · LIMIT`, `Buy/sell limit at ${fp(x.entry)} (the broken level, 4 h to fill) · ⛔ SL ${fp(x.sl)} · 🎯 TP ${fp(x.tp)} (2R)\n${x.why}`],
    fill: [`🌊 ORDER FLOW · ${x.sym} ${x.side} FILLED`, `Filled at ${fp(x.entry)} · SL ${fp(x.sl)} · TP ${fp(x.tp)} · time stop 48 h`],
    expired: [`🌊 ORDER FLOW · ${x.sym} ${x.side} cancelled`, `Price never came back to ${fp(x.entry)} within 4 h. Cancel the limit order.`],
    close: [`🌊 ORDER FLOW · ${x.sym} ${x.side} closed · ${x.why} · ${x.R >= 0 ? '+' : ''}${x.R}R`, `Exit ${fp(x.exit)}`] }[k];
  if (T) Push.sendAll({ fsig: true, id: x.id + '-' + k, sym: x.sym, dir: x.side, title: T[0], body: T[1] }).catch(() => {}); }
try { OFD = require('./of/desk')({ dataDir: DATA, feeds: F, onSignal: ofSignal, log: m => console.log(m) }); if (process.env.OF_OFF !== '1') OFD.start(); } catch (e) { console.error('[OF]', e.message); }
try { SNP = require('./td/sniper')({ sec: secOf('SN'), dataDir: DATA, markets: MARKETS, data: (() => { try { return require('./ws/data')(MARKETS); } catch (e) { return null; } })(), allow: STRONG ? STRONG.ALLOW.SN : null, hl: process.env.SN_HL_OFF ? [] : (() => { try { return require('./v98/desk').SNIPER_MK; } catch (e) { return []; } })(), onSignal: sniperSignal, log: m => console.log(m) }); if (process.env.SN_OFF !== '1') setTimeout(() => { try { SNP.start(); } catch (e) { console.error('[SNIPER]', e.message); } }, PRIME_LITE ? 6 * 60e3 : 1000).unref?.(); } catch (e) { console.error('[SNIPER] not started', e.message); }
try { TDA = require('./td/desk')({ dataDir: DATA, markets: MARKETS, log: m => console.log(m) }); if (process.env.TD_OFF !== '1') setTimeout(() => { try { TDA.start(); } catch (e) { console.error('[TD]', e.message); } }, PRIME_LITE ? 2 * 60e3 : 1000   /* v2.2.88 was 19 min (v2.2.86 tried 5) — the box recycles every ~8-30 min, so start at 2 min + run at +150 s = table fresh ~5 min after boot, inside every observed cycle */).unref?.(); }   /* v2.1.49: was 8 min — it landed at 10 min with X90's old slot and its 32-market load cost ~20 MB in one minute (measured 227 -> 241 -> hand-over) */ catch (e) { console.error('[TD] not started', e.message); }
function sniperPayload(own) { let sn = SNP ? SNP.payload() : null; const td = TDA ? TDA.payload() : null;
  if (sn && !own) { const hx = x => !x.hl; sn = { ...sn, pend: sn.pend.filter(hx), open: sn.open.filter(hx), closed: sn.closed.filter(hx), syms: sn.syms.filter(x => !(sn.hlSyms || []).includes(x)), hlSyms: [], markets: sn.markets - (sn.hlSyms || []).length }; }   /* v2.0.62 VeloPerps markets: owner only */
  if (td && sn) { const live = new Set([...sn.pend, ...sn.open].map(x => x.sym)); td.rows = td.rows.map(r => live.has(r.sym) ? { ...r, sniper: true } : r); }
  return { sn, td, owner: !!own }; }
let WSD = null, LAB = null; const WS_DATA = (() => { try { return require('./ws/data')(MARKETS); } catch (e) { return null; } })();
const VANE = (() => { try { const e = new (require('./lib/vanelive').LiveEngine)(); e.start(); return e; } catch (e) { console.error('[VANE] off:', e.message); return null; } })();   /* v2.3.89 Vane Sentinel live desk engine (own engine, /vane page) */
const VANEFWD = (() => { try {
  const vaneIds = new Set(['BTC', 'ETH', 'SOL', 'NVDA', 'AAPL', 'SPX', 'EURUSD', 'GBPUSD', 'GOLD', 'USDJPY', 'INDEX']);
  const extra = MARKETS.filter(m => !vaneIds.has(m.sym) && m.cls !== 'synthetic').map(m => ({ sym: m.sym, cls: m.cls, session: m.session }));   /* v2.3.112 owner order: NO synthetics in VANE scan (was 18 Deriv random-number markets) */
  const fetchExtra = async (sym, tf) => { try { const p = marketPayload(sym, tf); if (!p || p.pending || !p.candles || !p.candles.length) return []; return p.candles.filter(r => r && r.length >= 5 && r[9] !== 1).map(r => ({ t: r[0], o: r[1], h: r[2], l: r[3], c: r[4], v: 0 })); } catch (e) { return []; } };
  const costFor = sym => { const m = BY[sym]; if (!m) return 0; const jpy = /JPY$/.test(sym);
    return { forex: jpy ? 0.0003 : 0.0002, metals: 0.0003, energy: 0.0004, indices: 0.0004, stocks: 0.0006, crypto: 0.0020, synthetic: 0.0020 }[m.cls] || 0.0005; };
  const sessionFor = (sym, tMs) => { const m = BY[sym]; if (!m) return null; const mm = ((Math.floor(tMs / 60000)) + 60) % 1440;
    if (m.session === '24') return true;
    if (m.session === 'us') return mm >= 930 && mm < 1350;
    if (m.session === 'asia') return mm < 600;
    return mm >= 480 && mm < 1320; };
  const lastPushBySym = {};
  const onSignal = e => { const now = Date.now(); const pk = e.sym + '|' + e.tf; if (lastPushBySym[pk] && now - lastPushBySym[pk] < 600000) return; lastPushBySym[pk] = now;   /* v2.3.106 per-symbol alert cooldown 10m */
    try { Push.sendOwner({ vane: true, tag: 'vane', p: 5, id: e.id, sym: e.sym, title: '\u{1F4E1} VANE SIGNAL \u00B7 ' + e.dir + ' ' + e.sym + ' ' + e.tf, body: 'Entry ' + (+e.entry.toFixed(5)) + ' \u00B7 Stop ' + (+e.stop.toFixed(5)) + ' \u00B7 TP1 ' + (+e.tp1.toFixed(5)) + ' (paper signal, study only)' }, [...(owner.endpoints || [])], owner.topic).then(r => console.log('[VANEFWD] alert -> phones ' + (r && r.push) + '/' + (r && r.phones))).catch(() => {}); } catch (err) {} };
  const f = require('./lib/vaneforward').create({ vane: VANE, dataDir: DATA, log: m => console.log(m), extra, fetchExtra, costFor, sessionFor, onSignal });
  f.start(); return f;
} catch (e) { console.error('[VANEFWD] off:', e.message); return null; } })();   /* v2.3.105 whole-universe auto-scan + phone alerts */
const EYEFEED = (() => { try { return require('./lib/eyefeed').create({ MARKETS, BY, wsCandles: WS_DATA && WS_DATA.candles ? WS_DATA.candles : null, payloadCandles: async (sym, tf) => { try { const p = marketPayload(sym, tf); if (!p || p.pending || !p.candles) return null; return p.candles.filter(r => r && r.length >= 5 && r[9] !== 1).map(r => ({ t: r[0], o: r[1], h: r[2], l: r[3], c: r[4] })); } catch (e) { return null; } }, onLocked: row => { try { const sideTxt = row.side > 0 ? 'BUY' : 'SELL'; Push.sendOwner({ eye: true, tag: 'eye', p: 5, id: 'eye-' + row.sym + '-' + row.side + '-' + row.patT, sym: row.sym, title: '👁 EYE LIVE SIGNAL · ' + sideTxt + ' ' + row.sym, body: (row.pattern || 'Eye pattern') + ' — LOCKED, everything agrees (4H + 1H + 15m, confirmed). Strength ' + Math.round((row.strength || 0) * 100) + '%' + (row.close ? ' · Price ' + row.close : '') + (row.inv != null ? ' · Invalidation ' + row.inv : '') + '. Open the Eye for levels.' }, [...(owner.endpoints || [])], owner.topic).then(r => console.log('[eye] LIVE SIGNAL ' + sideTxt + ' ' + row.sym + ' -> phones ' + r.push + '/' + r.phones)).catch(e => console.error('[eye] push', e.message)); } catch (e) { console.error('[eye] onLocked', e.message); } }, log: m => console.log(m) }); } catch (e) { console.error('[EYEFEED] off:', e.message); return null; } })();   /* v2.3.68 Eye scan-everything: app markets + extra instruments */ const EYEFORWARD = (() => { try { return require('./lib/eyeforward').create({ log: m => console.log(m) }); } catch (e) { console.error('[EYEFORWARD] off:', e.message); return null; } })();   /* v2.3.72 forward tracker live in app */
let SLAB = null; try { SLAB = require('./lib/lab').create({ dataDir: DATA, log: m => console.log(m) }); } catch (e) { console.error('[SLAB] off:', e.message); }   /* v2.3.114 Strategy Lab (SLAB: LAB name already taken by Real Desks lab) */
try { WSD = require('./ws/desk')({ sec: secOf('WS'), dataDir: DATA, formRules: () => wsFormRules(), brain: process.env.WS_BRAIN === '0' ? null : require('./ws/cot')(m => console.log(m)), data: WS_DATA, fx: MARKETS.filter(m => m.cls === 'forex').map(m => m.sym), allow: STRONG ? STRONG.ALLOW.WS : null, onSignal: wsSignal, log: m => console.log(m) }); if (process.env.WS_OFF !== '1') { if (PRIME_LITE) setTimeout(() => { try { WSD.start(); } catch (e) { console.error('[WSD]', e.message); } }, 6 * 60e3).unref?.(); else WSD.start(); }   /* v2.1.47: staggered (was 13 min, same minute as Top-Down) */   /* v1.9.85 LITE: desks start one by one */ } catch (e) { console.error('[WS] not started', e.message); }
/* v2.0.17 🎯 90 LAB — 22 setups with 90%+ wins AND profit in all 3 test periods · PAPER ONLY · setups benched the moment their live total is below 0R */
function n90Signal(k, t) { try { const side = t.dir > 0 ? '🟢 BUY' : '🔴 SELL', dp = t.dp; let title, body;
    if (k === 'open') { title = `🎯 90 LAB · ${side} ${t.sym}`; body = `${t.k} · Entry ${SP_F(t.entry, dp)} · SL ${SP_F(t.sl, dp)} · TP ${SP_F(t.tp, dp)} · max 48 h`; }
    else { title = `${t.r > 0 ? '✅' : '❌'} 90 LAB · ${t.sym} ${t.why} ${t.r >= 0 ? '+' : ''}${(+t.r).toFixed(2)}R`; body = `${t.k} · exit ${SP_F(t.exit, dp)}`; }
    const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['alerts'])])];
    Push.sendTo({ tag: 'dart', go: 'n90', p: k === 'open' ? 4 : 3, id: 'n90-' + t.id + '-' + k, sym: t.sym, title, body }, eps, owner.topic).catch(() => {}); } catch (e) { console.error('[N90 push]', e.message); } }
/* v2.0.18 🎯 90 LAB → 📒 FORMING (owner: "it should come with forming also") · own lane (never pauses 🏦/💧, never paused by them) · no cTrader */
function n90Form(k, t) { try { const ref = 'N90:' + t.id;
    if (k === 'open') { const r = FL.extOpen({ src: 'N90', ref, rule: t.k, label: '🎯 90 LAB · ' + t.k, sym: t.sym, d: t.dir, entry: t.entry, sl: t.sl, tp: t.tp, dp: t.dp, why: '🎯 90 LAB ' + t.k + ' · ' + t.rule, noCT: true, ownLane: true, exitTxt: 'Close at the target 🎯 · if neither the stop nor the target is hit, close after 48 hours (alert sent)' });
      t.inForm = r ? r.id : null; if (!r) t.formWhy = 'not in Forming: this market already has a Forming trade or hit its daily cap'; return r; }
    if (k === 'close' && t.inForm) return FL.extClose(ref, t.exit, t.why === 'target' ? 'target' : t.why === 'stop loss' ? 'stop loss' : t.why); } catch (e) { console.error('[N90 forming]', e.message); } }
function n90Notify(k, t) { n90Form(k, t); if (!t.inForm) n90Signal(k, t); }   /* in Forming → the Forming push reaches every phone (no double alert) */
/* v2.0.19 🏦 PRIME X II · ZONE 1R lane (owner test, owner alerts only, never auto-traded) — pxii/desk.js */
function pxzSignal(k, s) { try { if (!['pending', 'open', 'close', 'cancel'].includes(k)) return; const dp = s.dp != null ? s.dp : 5, f = v => v == null ? '—' : (+v).toFixed(dp), side = s.d > 0 ? '🟢 BUY' : '🔴 SELL', ch = s.chips ? ` · 📊 ${s.chips.n}/${s.chips.of} chart tools agree` : '';
    let title, body;
    if (k === 'pending') { title = `🏦 PRIME X II ZONE ${side} LIMIT ${s.sym} @ ${f(s.entry)}`; body = `⛔ SL ${f(s.sl)} · 🎯 TP ${f(s.tp)} (1R)${ch}\n${s.why}\nWaits 5 days · 🧪 owner test (10-yr: 58% · +0.11R a trade)`; }
    else if (k === 'open') { title = `🏦 PRIME X II ZONE ${side} ${s.sym} FILLED @ ${f(s.entry)}`; body = `⛔ SL ${f(s.sl)} · 🎯 TP ${f(s.tp)} (1R)`; }
    else if (k === 'close') { title = `${s.r > 0 ? '✅' : '⚠️'} PRIME X II ZONE ${s.sym} ${s.d > 0 ? 'BUY' : 'SELL'} · ${s.why} · ${s.r >= 0 ? '+' : ''}${s.r}R`; body = `Exit ${f(s.exit)} · entry ${f(s.entry)}`; }
    else { title = `🗑 PRIME X II ZONE ${s.sym} ${s.d > 0 ? 'BUY' : 'SELL'} LIMIT removed`; body = s.why; }
    if (typeof body === 'string') body += '\n🕒 ' + watHM(Date.now()) + ' WAT';
    Push.sendOwner({ tag: 'bank', go: 'isd', p: k === 'pending' ? 4 : 3, id: 'pxz-' + s.id + '-' + k, sym: s.sym, title, body }, owner.endpoints || [], owner.topic).catch(() => {}); } catch (e) { console.error('[PXZ push]', e.message); } }
let PXZ = null; try { if (!process.env.PXZ_OFF) { PXZ = require('./pxii/desk').create({ dataDir: DATA, markets: MARKETS, data: (() => { try { return require('./ws/data')(MARKETS); } catch (e) { return null; } })(), onSignal: pxzSignal, log: m => console.log(m) }); setTimeout(() => { try { PXZ.start(); } catch (e) { console.error('[PXZ]', e.message); } }, PRIME_LITE ? 8 * 60e3 : 1500).unref?.(); } } catch (e) { console.error('[PXZ] off:', e.message); PXZ = null; }
/* v2.0.20 🎯 X90 ALL — SNIPER X 90 plan on PRIME X / PRIME X II / GAP SNIPER entries · paper only · 📒 Forming own lane · lanes benched below 0R (x90e/desk.js) */
function x90Notify(k, s) { try { const a = BY[s.sym], dp = a ? a.dp : (s.dp || 5), f = v => v == null ? '—' : (+v).toFixed(dp), side = s.d > 0 ? '🟢 BUY' : '🔴 SELL', ref = 'X90E:' + s.id, L = (X90E_LANES[s.lane] || {}).name || s.lane, eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['alerts'])])];
    if (k === 'bench') { Push.sendOwner({ tag: 'shield', go: 'x90', p: 3, id: 'x90-bench-' + s.lane + Date.now(), title: `🛡 X90 ALL · ${s.name} benched`, body: s.why }, owner.endpoints || [], owner.topic).catch(() => {}); return; }
    if (k === 'open') { const t = FL.extOpen({ src: 'X90E', ref, rule: s.lane, label: '🎯 X90 · ' + L, sym: s.sym, d: s.d, entry: s.entry, sl: s.sl, tp: s.tp, dp, why: s.why, noCT: true, ownLane: true, stack: true, ts: Date.now() + ((X90E_LANES[s.lane] || {}).hold || 180) * ({ H1: 3600e3, H4: 14400e3, D: 864e5 }[s.tf] || 14400e3) + 3 * 864e5, plan: s.p1 != null ? { p1: s.p1, lock: s.lock, frac: 0.5 } : undefined,
        exitTxt: s.p1 != null ? `✂️ close HALF at ${f(s.p1)}, then move the stop to ${f(s.lock)} · the other half runs to 🎯 ${f(s.tp)}` : `close all at 🎯 ${f(s.tp)}` }); s.inForm = !!t;
      if (t) return; Push.sendTo({ tag: 'dart', go: 'x90', p: 4, id: 'x90-' + s.id + '-open', sym: s.sym, title: `🎯 X90 · ${L} · ${side} ${s.sym} @ ${f(s.entry)}`, body: `⛔ SL ${f(s.sl)} (wide) · ✂️ ½ at ${f(s.p1)} then stop → ${f(s.lock)} · 🎯 ${f(s.tp)}\n${s.why}\n(not in 📒 Forming: that market already has a Forming trade)` }, eps, owner.topic).catch(() => {}); return; }
    if (k === 'tp1') { if (s.inForm) { const t = FL.extPart(ref, s.p1, 0.5, s.lock, `✂️ ½ closed at ${f(s.p1)} · 🔒 stop now ${f(s.lock)} · the other half runs to 🎯 ${f(s.tp)}`);
        if (t) Push.sendAll({ fsig: true, id: t.id + '-p', sym: s.sym, dir: t.side, exit: false, title: `✂️ FORMING ${t.side} ${s.sym} · 🎯 X90 · close HALF now`, body: `Quick target ${f(s.p1)} reached. Close half and move your stop to ${f(s.lock)}. The other half runs to ${f(s.tp)}.` }).catch(() => {}); } return; }
    if (k === 'close') { if (s.inForm) FL.extClose(ref, s.exit, /target/i.test(s.why2 || '') ? 'target' : /profit/i.test(s.why2 || '') ? 'break-even+ stop · ½ banked earlier' : /time/i.test(s.why2 || '') ? 'time stop' : 'stop loss'); return; }
    if (k === 'pending' || k === 'cancel') Push.sendOwner({ tag: 'dart', go: 'x90', p: 3, id: 'x90-' + s.id + '-' + k, sym: s.sym, title: k === 'pending' ? `⏳ X90 · ${L} · ${side} LIMIT ${s.sym} @ ${f(s.entry)}` : `🗑 X90 · ${s.sym} LIMIT removed`, body: k === 'pending' ? `⛔ SL ${f(s.sl)} · ✂️ ½ at ${f(s.p1)} · 🎯 ${f(s.tp)} · waits 5 days\n${s.why}` : (s.why2 || '') }, owner.endpoints || [], owner.topic).catch(() => {});
  } catch (e) { console.error('[X90E notify]', e.message); } }
const X90E_LANES = (() => { try { return require('./x90e/desk').LANES; } catch (e) { return {}; } })();
let X90E = null; try { if (process.env.X90E_OFF !== '1') { X90E = require('./x90e/desk').create({ dataDir: DATA, markets: MARKETS, data: (() => { try { return require('./ws/data')(MARKETS); } catch (e) { return null; } })(), notify: x90Notify, log: m => console.log(m) }); /* v2.1.47 JOHN — THE BOOT HERD. On this free box every desk waits ~10 min so the boot is cheap, and then X90 ALL+,
       Top-Down and Wall Street all load 32 markets in the SAME minute: measured live rss 211 -> 217 -> 226 -> 242 in 4 min,
       which was the hand-over that kept restarting the app. They are now spread 3 minutes apart, X90 first, so each load
       finishes before the next begins. */
    try { if (PRIME_LITE && !process.env.TD_DELAY_MS) process.env.TD_DELAY_MS = '780000'; } catch (e) { }   /* v2.1.47: Top-Down 13 min (was 2.5) so it no longer lands with X90 ALL+ */
    setTimeout(() => { try { X90E.start(); } catch (e) { console.error('[X90E]', e.message); } }, PRIME_LITE ? 10 * 60e3 : 2000).unref?.(); } } catch (e) { console.error('[X90E] off:', e.message); X90E = null; }
/* v2.0.24 🖤 OBSIDIAN 98 (owner Nov 29: "I don't have the app yet so can you add it into sentinel prime") — the Atlas Obsidian 98: GTA 4 agents (Neon · Hydrogen · Argon · Carbon)
   on SNIPER X 90 entries with the 98 plan (stop 10× · ¼ banked at +0.15× + costs · lock +0.1× + costs) · 51 OANDA markets · 4H · PAPER ONLY · 📒 Forming own lane (30 Prime markets), never cTrader · benched below 0R (d98/desk.js) */
/* v2.0.40 T3 on every 98 desk: ¼ at T1 · ¼ at T2 · ½ runs to T3 (= 2× the T2 distance), stop → T1 after T1 and → T2 after T2 */
function how98(s, f) { return s.t3 != null ? `Open it in 3 parts NOW: ¼ of your size with 🎯 TP ${f(s.p1)} (T1), ¼ with 🎯 TP ${f(s.tp)} (T2) and ½ with 🎯 TP ${f(s.t3)} (T3), all ⛔ SL ${f(s.sl)}. When T1 is hit, move the stop on the rest to ${f(s.lock)} (= T1, locked win). When T2 is hit, move the stop on the last ½ to ${f(s.tp)} (= T2).` : `Open it in 2 parts NOW: ¼ of your size with 🎯 TP ${f(s.p1)} and ¾ with 🎯 TP ${f(s.tp)}, both ⛔ SL ${f(s.sl)}. When the ¼ closes at its TP, move the ¾\u2019s stop to ${f(s.lock)} (= T1, locked win).`; }
function rest98(s, f) { return s.t3 != null ? `¼ more closes at T2 ${f(s.tp)} and the last ½ runs to T3 ${f(s.t3)}` : `the rest (¾) runs to 🎯 ${f(s.tp)}`; }
function plan98(s) { return { p1: s.p1, lock: s.lock, frac: 0.25, ...(s.t3 != null ? { p2: s.tp, frac2: 0.25, t3: s.t3 } : {}) }; }
function ct98Part2(t, sl2) { try { if (t && CT && CT.p98Part2) CT.p98Part2(t.id, 0.25, sl2).catch(() => {}); } catch (e) { } }
function ct98DPart2(s) { try { if (s && s.ctId && CT.p98Part2) CT.p98Part2(s.ctId, 0.25, s.tp).catch(() => {}); } catch (e) { } }
function tp2_98(s, ref, f, eps, go, lab) { try { if (s.dup) return;
    if (s.inForm) { const t = FL.extPart2(ref, s.tp, 0.25, s.tp, `✂️ ¼ at T1 ${f(s.p1)} + ¼ at T2 ${f(s.tp)} closed · 🔒 stop now ${f(s.tp)} (T2) · the last ½ runs to 🎯 T3 ${f(s.t3)}`);
      if (t) { ct98Part2(t, s.tp); [x => Push.sendAll(x).catch(() => {}), p98Also].forEach(fn => fn({ fsig: true, id: t.id + '-p2', sym: s.sym, dir: t.side, exit: false, title: `✂️ FORMING ${t.side} ${s.sym} · ${lab} · T2 hit · close ¼ more`, body: `T2 ${f(s.tp)} reached. Close another ¼ and move the stop on the last ½ to ${f(s.tp)} (T2). The last ½ runs to T3 ${f(s.t3)}.` })); } }
    else { ct98DPart2(s); p98To({ tag: 'dart', go, p: 4, id: go + '-' + s.id + '-t2', sym: s.sym, title: `💰💰 ${lab} · ${s.sym} · T2 · close ¼ more`, body: `¼ at T2 ${f(s.tp)} · move the stop on the last ½ to ${f(s.tp)} · 🎯 T3 ${f(s.t3)}` }, eps, owner.topic).catch(() => {}); } } catch (e) { console.error('[98 tp2]', e.message); } }
/* v2.3.38 🖤 OBSIDIAN 98 · NEVER AGAINST THE DAY + 15m OFF — John: "Obsidian 98 is built not to lose, fix that" · "15m seems not to be working well … stop it".
   Tested on every finished Obsidian 98 set-up since 29 Nov (992 replayed on OANDA candles):
     4H  all 472/31 (93.8 %) → with the daily trend 195/0 (100 %)
     1H  all 131/2  (98.5 %) → with the daily trend  91/1 (98.9 %)
     15m all 330/26 (92.7 %) → even with the trend 177/7 (96.2 %), losers sat ≈ 51 h · switched OFF
   A new trade / forming alert is held back when price is on the wrong side of the daily EMA 50, and nothing on 15m is sent.
   Trades that were already sent keep every follow-up alert. */
const T98 = require('./lib/trend98').make({ log: m => console.log(m) }), HOLD98 = new Set(load('o98-held.json', []) || []), PASS98 = new Set();
/* v2.3.43 👑 Anubis' hidden sight = Obsidian 98, unseen on Anubis (only what it would SEND: held / benched / 15m / against the day never count). Sniper X90 is out of Anubis. */
function anbSide(s) { const v = s.d != null ? +s.d : s.side; return v === 'BUY' || +v > 0 ? 1 : -1; }   /* X90E keeps side as 'BUY'/'SELL' + d ±1; the 98 desks + Sniper keep side ±1 */
function anbP1(s, side) { const R = Math.abs(+s.entry - +s.sl) || 0; return s.p1 != null && +s.p1 > 0 ? +s.p1 : +s.entry + side * 0.2 * R; }
function anbCouncil(sym) { const out = [];
  try { const add = (eng, dk, st, s) => { if (!s || s.sym !== sym || !(+s.entry > 0) || !(+s.sl > 0)) return; const side = anbSide(s); out.push({ eng, dk, st, id: dk + ':' + s.id, sym, side, entry: +s.entry, sl: +s.sl, p1: anbP1(s, side), tp: s.tp != null && +s.tp > 0 ? +s.tp : null, tf: s.tf || null, grade: s.final || s.grade || null, pct: s.pct != null ? s.pct : null, why: String(s.why || '').slice(0, 300) }); };
    const ok98 = (dk, s) => !HOLD98.has(dk + ':' + s.id) && !/^15m$/i.test(String(s.tf || '')) && T98.ok(s.sym, anbSide(s)) !== false;
    try { for (const s of ((D98 && D98._S && D98._S().open) || [])) if (ok98('D98', s)) add('C', 'D98', 'open', s); } catch (e) { }
    for (const [dk, X] of [['C98', typeof C98 !== 'undefined' ? C98 : null], ['M98', typeof M98 !== 'undefined' ? M98 : null]]) { try { for (const s of ((X && X.state && X.state().open) || [])) if (ok98(dk, s)) add('C', dk, 'open', s); } catch (e) { } }
    try { for (const r of Object.values(F98R || {})) if (r.sym === sym && r.desk !== 'v98' && !r.gone && !r.ct && !r.sup && r.st === 'live' && r.grade !== 'C' && !/^15m$/i.test(String(r.tf || '')) && T98.ok(r.sym, r.side) !== false && !out.some(o => o.eng === 'C' && o.side === r.side)) out.push({ eng: 'C', dk: 'F98', st: 'forming', id: 'F98:' + r.key, sym, side: r.side > 0 ? 1 : -1, entry: +r.entry || null, sl: +r.sl || null, p1: +r.p1 || null, tp: +r.tp || null, tf: r.tf, grade: r.grade, pct: r.pct, why: '' }); } catch (e) { }
  } catch (e) { }
  return out; }
function anbHook(eng, dk, k, s) { if (eng !== 'C' || k !== 'open' || !s || !s.sym) return; try { if (eng === 'C' && /^15m$/i.test(String(s.tf || ''))) return; if (dk === 'X90E' && (s.lane === 'PXA' || (X90E && X90E._S && (X90E._S().bench || {})[s.lane]))) return; if (s.paper || s.replay || s.late || s.tooLate) return;
  const side = anbSide(s); GOAT.absorb({ eng, dk, id: dk + ':' + s.id, sym: s.sym, side, entry: +s.entry, sl: +s.sl, p1: anbP1(s, side), tp: s.tp != null ? +s.tp : null, tf: s.tf || null, dp: s.dp, why: String(s.why || '').slice(0, 300) }); } catch (e) { console.error('[anubis absorb hook]', e.message); } }
setInterval(() => { try { for (const sym of GOAT.eyeSyms()) { const F = anbCouncil(sym).filter(x => x.st === 'forming'); if (F.length) GOAT.formC(sym, F); } } catch (e) { console.error('[anubis formC loop]', e.message); } }, 60e3).unref?.();   /* ⚡ v2.3.43 proactive: forming set-ups of the hidden sight on markets under the eye */
function hold98(dk, k, s) { try { const id = dk + ':' + s.id; if (HOLD98.has(id)) return true; if (PASS98.has(id) || (k !== 'pending' && k !== 'open')) return false;
  let why = null; if (dk !== 'D98' && String(s.tf || '').toLowerCase() === '15m') why = '15m lane is off'; else if (T98.ok(s.sym, s.side) === false) why = 'against the daily trend';
  if (!why) { PASS98.add(id); return false; } HOLD98.add(id); save('o98-held.json', [...HOLD98].slice(-600)); console.log(`[98 hold] ${dk} ${s.sym} ${s.side > 0 ? 'BUY' : 'SELL'} ${s.tf || '4H'} not sent — ${why}`); return true; } catch (e) { return false; } }
setTimeout(() => { try { const L = new Set([...((D98 && D98.state().list) || []).map(m => m.sym), ...((C98 && C98.COINS) || []).map(c => c.sym), ...((M98 && M98.COINS) || []).map(c => c.sym)]); let i = 0; for (const sym of L) setTimeout(() => T98.load(sym), 1500 * i++); } catch (e) { } }, 20e3).unref?.();
setInterval(() => { try { for (const r of Object.values(F98R || {})) if (r.st === 'live') T98.ok(r.sym, r.side); } catch (e) { } }, 30 * 60e3).unref?.();
function d98Event(k, s, benched) { if (hold98('D98', k, s)) return; if (!benched) anbHook('C', 'D98', k, s); try { const a = BY[s.sym], dp = a ? a.dp : s.dp != null ? s.dp : (s.sym && /JPY/.test(s.sym) ? 3 : 5), f = v => v == null ? '—' : (+v).toFixed(dp), side = s.side > 0 ? '🟢 BUY' : '🔴 SELL', ref = 'D98:' + s.id, eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['alerts']), ...MB.endpointsWith(['p98'])])];
    if (k === 'bench') { Push.sendOwner({ tag: 'shield', go: 'd98', p: 3, id: 'd98-bench-' + Date.now(), title: '🛡 OBSIDIAN 98 paused', body: s.why }, owner.endpoints || [], owner.topic).catch(() => {}); return; }
    if (k === 'pending') { if (benched) return; Push.sendOwner({ tag: 'dart', go: 'd98', p: 3, id: 'd98-' + s.id + '-pend', sym: s.sym, title: `⏳ OBSIDIAN 98 · ${s.final} · ${side} LIMIT ${s.sym} @ ${f(s.entry)}`, body: `⛔ SL ${f(s.sl)} (wide) · ✂️ ¼ at ${f(s.p1)} then stop → ${f(s.lock)} · 🎯 ${f(s.tp)} · ${s.riskPct}% risk · waits 12 four-hour candles` }, owner.endpoints || [], owner.topic).catch(() => {}); return; }
    if (k === 'cancel') return;
    if (k === 'open') { if (benched) return; const how = `${how98(s, f)} ⚠️ The stop is wide: size it from the stop (max 1% of your account).`;
      if (s.tooLate) { Push.sendOwner({ tag: 'dart', go: 'd98', p: 3, id: 'd98-' + s.id + '-late', sym: s.sym, title: `⏭ OBSIDIAN 98 · ${s.sym} not sent (too late)`, body: s.tooLate }, owner.endpoints || [], owner.topic).catch(() => {}); return; }   /* v2.0.30 */
      const px = s.pubPx || s.entry, t = a ? FL.extOpen({ src: 'D98', ref, rule: 'D98', label: '🖤 Obsidian 98 · ' + s.final + (s.mkt ? ' · market' : ''), sym: s.sym, d: s.side, entry: px, sl: s.sl, tp: s.t3 != null ? s.t3 : s.tp, dp, why: s.why, noCT: false, ownLane: true, stack: true, ts: Date.now() + 40 * 864e5, plan: plan98(s),
        exitTxt: how }) : null; s.inForm = !!t;
      if (t) return; ct98Direct('D98', s); p98To({ tag: 'dart', go: 'd98', p: 4, id: 'd98-' + s.id + '-open', o98: 'd98|' + s.id, sym: s.sym, title: `🖤 OBSIDIAN 98 · ${s.final} · ${side} ${s.mkt ? 'NOW (market)' : ''} ${s.sym} @ ${f(px)}`, body: how }, eps, owner.topic).catch(() => {}); return; }
    if (k === 'tp1') { rvWin(s); if (s.inForm) { const t = FL.extPart(ref, s.p1, 0.25, s.lock, `✂️ ¼ closed at ${f(s.p1)} · 🔒 stop now ${f(s.lock)} · ${rest98(s, f)}`);
        if (t) ct98Part(t, s.lock);
        if (t) [x => Push.sendAll(x).catch(() => {}), p98Also].forEach(fn => fn({ fsig: true, id: t.id + '-p', sym: s.sym, dir: t.side, exit: false, title: `✂️ FORMING ${t.side} ${s.sym} · 🖤 Obsidian 98 · close ¼ now`, body: `Quick target ${f(s.p1)} reached. Close ¼ and move the stop on the rest to ${f(s.lock)}. ${s.t3 != null ? '¼ more closes at T2 ' + f(s.tp) + ', the last ½ runs to T3 ' + f(s.t3) : 'The rest (¾) runs to ' + f(s.tp)}.` })); }
      else { ct98DPart(s); p98To({ tag: 'dart', go: 'd98', p: 3, id: 'd98-' + s.id + '-t1', sym: s.sym, title: `💰 OBSIDIAN 98 · ${s.sym} · close ¼`, body: `¼ at ${f(s.p1)} · move the stop on the rest to ${f(s.lock)} · 🎯 ${f(s.tp)}` }, eps, owner.topic).catch(() => {}); } return; }
    if (k === 'hit') { const h = s.hitSent || {}, why = h.kind === 'tp' || h.kind === 'tp3' ? 'target' : h.kind === 'lock2' ? 'break-even+ stop · ¼ + ¼ banked earlier' : h.kind === 'lock' ? 'break-even+ stop · ¼ banked earlier' : 'stop loss';   /* v2.0.30 live price touched T2 / stop → close in Forming now */
      if (s.inForm) ct98Close(FL.extClose(ref, h.px, why), why);
      else { ct98DClose(s, why); p98To({ tag: 'dart', go: 'd98', p: 4, id: 'd98-' + s.id + '-hit', sym: s.sym, title: `${h.kind === 'sl' ? '⛔' : '✅'} OBSIDIAN 98 · ${s.sym} ${h.kind === 'tp' ? 'reached 🎯 T2' : h.kind === 'tp3' ? 'reached 🎯 T3' : h.kind === 'lock2' ? 'hit the raised stop (¼ + ¼ banked)' : h.kind === 'lock' ? 'hit the lock (¼ already banked)' : 'hit the STOP'} ${f(h.px)}`, body: h.kind === 'tp' || h.kind === 'tp3' ? 'Target reached — close the rest.' : h.kind === 'lock2' ? 'The runner closed at T2 — still a win.' : h.kind === 'lock' ? 'The rest closed at the lock — still a win.' : 'Stop loss — the trade is closed.' }, eps, owner.topic).catch(() => {}); } return; }
    if (k === 'tp2') return tp2_98(s, ref, f, eps, 'd98', '🖤 Obsidian 98');
    if (k === 'close') { if (s.inForm) { const w = /runner/i.test(s.why2 || '') && !/T3/.test(s.why2 || '') ? 'break-even+ stop · ¼ + ¼ banked earlier' : /T2|T3|liquidity/i.test(s.why2 || '') ? 'target' : /lock/i.test(s.why2 || '') ? 'break-even+ stop · ¼ banked earlier' : 'stop loss'; ct98Close(FL.extClose(ref, s.exit, w), w); }
      else if (!s.hitSent) { ct98DClose(s, /runner/i.test(s.why2 || '') && !/T3/.test(s.why2 || '') ? 'lock' : /T2|T3|liquidity/i.test(s.why2 || '') ? 'target' : /lock/i.test(s.why2 || '') ? 'lock' : 'stop loss'); p98To({ tag: 'dart', go: 'd98', p: 3, id: 'd98-' + s.id + '-close', sym: s.sym, title: `${s.r > 0 ? '✅' : '❌'} OBSIDIAN 98 · ${s.sym} ${s.r >= 0 ? '+' : ''}${(+s.r).toFixed(3)}R`, body: `${s.why2} · exit ${f(s.exit)}` }, eps, owner.topic).catch(() => {}); } return; }
  } catch (e) { console.error('[D98 event]', e.message); } }
let D98 = null; try { if (!process.env.D98_OFF) { D98 = require('./d98/desk').make({ DATA, event: d98Event, log: m => console.log(m) }); D98.start(PRIME_LITE ? 12 * 60e3 : 30e3); } } catch (e) { console.error('[D98] off:', e.message); D98 = null; }
/* v2.0.32 🖤 OBSIDIAN 98 · ₿ BTC · ETH — owner Nov 29 "build a folder fully focused on BTC eth, win rate must be 98%": 15m · 1H · 4H lanes → 📒 Forming (own lane per timeframe, never cTrader) + push to every phone. */
function c98Event(k, s, benched) { if (hold98('C98', k, s)) return; if (!benched) anbHook('C', 'C98', k, s); try { const a = BY[s.sym], dp = a ? a.dp : (s.sym === 'BTCUSD' ? 1 : 2), f = v => v == null ? '—' : (+v).toFixed(dp), side = s.side > 0 ? '🟢 BUY' : '🔴 SELL', TF = s.tf === '15m' ? '15m' : String(s.tf || '').toUpperCase(), ref = 'C98:' + s.id, eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['alerts']), ...MB.endpointsWith(['p98'])])];
    if (k === 'bench') { Push.sendOwner({ tag: 'shield', go: 'c98', p: 3, id: 'c98-bench-' + Date.now(), title: '⏸ 🖤 OBSIDIAN 98 · ₿ BTC · ETH · ' + TF + ' lane paused', body: s.why }, owner.endpoints || [], owner.topic).catch(() => {}); return; }
    if (k === 'open') { if (benched) return; const how = `${how98(s, f)} Size it from the stop (${s.slPct}% away): max 1% of your account.`;
      try { if (s.tf === '4h' && D98 && D98.state().open.some(x => !x.replay && x.sym === s.sym && x.side === s.side)) { s.dup = true; Push.sendOwner({ tag: 'dart', go: 'c98', p: 2, id: 'c98-' + s.id + '-dup', sym: s.sym, title: `₿ ${s.sym} 4H ${side} = the same trade as 🖤 Obsidian 98`, body: 'Already sent by Obsidian 98 — not sent twice.' }, owner.endpoints || [], owner.topic).catch(() => {}); return; } } catch (e) { }
      const t = a ? FL.extOpen({ src: 'C98', ref, rule: 'C98-' + s.tf, label: '🖤 OBSIDIAN · ₿ BTC·ETH · ' + TF, sym: s.sym, d: s.side, entry: s.entry, sl: s.sl, tp: s.t3 != null ? s.t3 : s.tp, dp, why: s.why, noCT: false, ownLane: true, stack: true, ts: Date.now() + 40 * 864e5, plan: plan98(s), exitTxt: how }) : null; s.inForm = !!t;
      if (t) return; ct98Direct('C98', s); p98To({ tag: 'dart', go: 'c98', p: 4, id: 'c98-' + s.id + '-open', o98: 'c98|' + s.id, sym: s.sym, title: `🖤 OBSIDIAN · ₿ BTC·ETH · ${TF} · ${side} NOW ${s.sym} @ ${f(s.entry)}`, body: how }, eps, owner.topic).catch(() => {}); return; }
    if (s.dup) return;
    if (k === 'tp1') { rvWin(s); if (s.inForm) { const t = FL.extPart(ref, s.p1, 0.25, s.lock, `✂️ ¼ closed at ${f(s.p1)} · 🔒 stop now ${f(s.lock)} · ${rest98(s, f)}`);
        if (t) ct98Part(t, s.lock);
        if (t) [x => Push.sendAll(x).catch(() => {}), p98Also].forEach(fn => fn({ fsig: true, id: t.id + '-p', sym: s.sym, dir: t.side, exit: false, title: `✂️ FORMING ${t.side} ${s.sym} · ₿ ${TF} · close ¼ now`, body: `First target ${f(s.p1)} reached. Close ¼ and move the stop on the rest to ${f(s.lock)}. ${s.t3 != null ? '¼ more closes at T2 ' + f(s.tp) + ', the last ½ runs to T3 ' + f(s.t3) : 'The rest (¾) runs to ' + f(s.tp)}.` })); }
      else p98To({ tag: 'dart', go: 'c98', p: 4, id: 'c98-' + s.id + '-t1', sym: s.sym, title: `💰 ₿ ${TF} ${s.sym} · close ¼ now`, body: `¼ at ${f(s.p1)} · move the stop on the rest to ${f(s.lock)} · 🎯 ${f(s.tp)}` }, eps, owner.topic).catch(() => {}); return; }
    if (k === 'tp2') return tp2_98(s, ref, f, eps, 'c98', '🖤 OBSIDIAN · ₿ BTC·ETH · ' + TF);
    if (k === 'close') { const why = /runner stop/.test(s.why2 || '') ? 'break-even+ stop · ¼ + ¼ banked earlier' : /target/.test(s.why2 || '') ? 'target' : /lock/.test(s.why2 || '') ? 'break-even+ stop · ¼ banked earlier' : 'stop loss';
      if (s.inForm) ct98Close(FL.extClose(ref, s.exit, why), why);
      else p98To({ tag: 'dart', go: 'c98', p: 3, id: 'c98-' + s.id + '-close', sym: s.sym, title: `${s.r > 0 ? '✅' : '❌'} ₿ ${TF} ${s.sym} closed · ${s.r >= 0 ? '+' : ''}${(+s.r).toFixed(3)}R`, body: `${s.why2} at ${f(s.exit)}` }, eps, owner.topic).catch(() => {}); return; }
  } catch (e) { console.error('[C98 event]', e.message); } }
/* v2.0.33 💳 OBSIDIAN 98 sales + 'p98' members: both 98 folders, their Forming signals and pushes */
const PAY = require('./lib/pay')({ DATA, MB, log: m => console.log(m), mail: MAIL, notifyOwner: (title, body) => Push.sendOwner({ tag: 'shield', go: 'pay98', p: 4, id: 'pay-' + Date.now(), title, body }, owner.endpoints || [], owner.topic).catch(() => {}) });
function p98To(info, eps, topic) { try { Push.record({ ...info, p98: true, id: info.id || ('p98-' + Date.now()) }); } catch (e) { } return Push.sendTo(info, eps, topic); }   /* v2.0.37 98 alerts also land in /api/alerts (Android app + bell), members need 'p98' */
function ct98Mk(sym) { if (BY[sym]) return BY[sym]; if (/^X(AU|PT|PD)USD$/.test(sym)) return { sym, cls: 'metals', contract: 100, quote: 'USD' }; if (sym === 'XAGUSD') return { sym, cls: 'metals', contract: 5000, quote: 'USD' };
  if (/^[A-Z]{6}$/.test(sym) && !/^X/.test(sym)) return { sym, cls: 'forex', contract: 100000, quote: sym.slice(3) }; return null; }
function ct98Direct(ext, s) { try { const a = ct98Mk(s.sym); if (!a || !CT) return; const id = ext + '-' + s.id; s.ctId = id; CT.onSignal({ forming: true, ext, id, sym: s.sym, side: s.side > 0 ? 'BUY' : 'SELL', d: s.side > 0 ? 1 : -1, grade: 'FORM', t: Date.now(), entry: +(s.pubPx || s.entry), sl: s.sl, tps: [s.t3 != null ? s.t3 : s.tp], p1: s.p1, lock: s.lock, prime: null }, a).catch(() => {}); } catch (e) { } }   /* v2.0.38 98 trades outside 📒 Forming (markets not in Prime) still go to cTrader */
function ct98DPart(s) { try { if (s && s.ctId && CT.p98Part) CT.p98Part(s.ctId, 0.25, s.lock).catch(() => {}); } catch (e) { } }
function ct98DClose(s, why) { try { if (s && s.ctId && !/^(stop loss|target)$/.test(why || '')) CT.extClose(s.ctId, '98 ' + why).catch(() => {}); } catch (e) { } }
function ct98Part(t, lock) { try { if (t && CT && CT.p98Part) CT.p98Part(t.id, 0.25, lock).catch(() => {}); } catch (e) { } }   /* v2.0.37 🎯 98 → cTrader: ¼ at T1 + stop → T1 */
function ct98Close(t, why) { try { if (t && CT && !/^(stop loss|target)$/.test(why || '')) CT.extClose(t.id, '98 ' + why).catch(() => {}); } catch (e) { } }   /* stop / T2 = the broker's own SL / TP */
function p98Also(info) { try { const al = new Set(MB.alertEndpoints()), eps = MB.endpointsWith(['p98']).filter(e => !al.has(e)); if (eps.length) Push.sendTo(info, eps, null).catch(() => {}); } catch (e) { } }
const MET98 = new Set(['XAUUSD', 'XAGUSD', 'XPTUSD', 'XPDUSD', 'USOIL', 'UKOIL']);   /* v2.0.39 + oil */
function m98Desk() { try { if (!D98) return null; const D = D98.state(), k = x => MET98.has(x.sym) && !x.replay; return { open: D.pend.map(x => ({ ...x, pend: 1 })).concat(D.open).filter(k), closed: (D.closed || []).filter(x => k(x) && x.st === 'closed').slice(0, 20), benched: D.benched, kill: D.kill }; } catch (e) { return null; } }   /* v2.0.38 🖤 Obsidian 98 metals (4H) inside 🥇 METALS 98 */
function p98Fsig() { const P = FL.pubPayload(), k = t => t.ext === 'D98' || t.ext === 'C98' || t.ext === 'M98'; return { ...P, u98: o98U(), gate: null, open: P.open.filter(k), done: P.done.filter(k), hist: P.hist.filter(k), p98: true }; }
const PAYRL = new Map(); function payRL(req) { const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(), now = Date.now(), e = PAYRL.get(ip) || { n: 0, t: now }; if (now - e.t > 10 * 60e3) { e.n = 0; e.t = now; } e.n++; PAYRL.set(ip, e); if (PAYRL.size > 5000) PAYRL.clear(); return e.n > 12; }
let C98 = null; try { if (!process.env.C98_OFF) { C98 = require('./c98/desk').make({ DATA, event: c98Event, log: m => console.log(m) }); C98.start(PRIME_LITE ? 6 * 60e3 : 40e3); console.log('[C98] 🖤 OBSIDIAN 98 · ₿ BTC · ETH started (15m · 1H · 4H · Forming + push)'); } } catch (e) { console.error('[C98] off:', e.message); C98 = null; }
/* v2.0.38 🥇 METALS 98 — owner: "Metal on 98" · "Add it on 98 also" */
function m98Event(k, s, benched) { if (hold98('M98', k, s)) return; if (!benched) anbHook('C', 'M98', k, s); try { const a = BY[s.sym], dp = a ? a.dp : (s.sym === 'XAGUSD' ? 3 : 2), f = v => v == null ? '—' : (+v).toFixed(dp), side = s.side > 0 ? '🟢 BUY' : '🔴 SELL', TF = s.tf === '15m' ? '15m' : String(s.tf || '').toUpperCase(), ref = 'M98:' + s.id, OIL = /OIL/.test(s.sym), NM = OIL ? '🖤 OBSIDIAN 98 · 🛢 Oil' : '🖤 OBSIDIAN 98 · 🥇 Metals', IC = OIL ? '🎯 🛢' : '🎯 🥇', eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['alerts']), ...MB.endpointsWith(['p98'])])];
    if (k === 'bench') { Push.sendOwner({ tag: 'shield', go: 'd98', p: 3, id: 'm98-bench-' + Date.now(), title: '⏸ ' + (s.lk && /oil/.test(s.lk) ? '🖤 OBSIDIAN 98 · 🛢 Oil' : '🖤 OBSIDIAN 98 · 🥇 Metals') + ' · ' + TF + ' lane paused', body: s.why }, owner.endpoints || [], owner.topic).catch(() => {}); return; }
    if (k === 'open') { if (benched) return; const how = `${how98(s, f)} Size it from the stop (${s.slPct}% away): max 1% of your account.`;
      const t = a ? FL.extOpen({ src: 'M98', ref, rule: 'M98-' + s.tf, label: NM + ' · ' + TF, sym: s.sym, d: s.side, entry: s.entry, sl: s.sl, tp: s.t3 != null ? s.t3 : s.tp, dp, why: s.why, noCT: false, ownLane: true, stack: true, ts: Date.now() + 40 * 864e5, plan: plan98(s), exitTxt: how }) : null; s.inForm = !!t;
      if (t) return; ct98Direct('M98', s); p98To({ tag: 'dart', go: 'd98', p: 4, id: 'm98-' + s.id + '-open', o98: 'm98|' + s.id, sym: s.sym, title: `${NM} · ${TF} · ${side} NOW ${s.sym} @ ${f(s.entry)}`, body: how }, eps, owner.topic).catch(() => {}); return; }
    if (s.dup) return;
    if (k === 'tp1') { rvWin(s); if (s.inForm) { const t = FL.extPart(ref, s.p1, 0.25, s.lock, `✂️ ¼ closed at ${f(s.p1)} · 🔒 stop now ${f(s.lock)} · ${rest98(s, f)}`);
        if (t) ct98Part(t, s.lock);
        if (t) [x => Push.sendAll(x).catch(() => {}), p98Also].forEach(fn => fn({ fsig: true, id: t.id + '-p', sym: s.sym, dir: t.side, exit: false, title: `✂️ FORMING ${t.side} ${s.sym} · ${IC} ${TF} · close ¼ now`, body: `First target ${f(s.p1)} reached. Close ¼ and move the stop on the rest to ${f(s.lock)}. ${s.t3 != null ? '¼ more closes at T2 ' + f(s.tp) + ', the last ½ runs to T3 ' + f(s.t3) : 'The rest (¾) runs to ' + f(s.tp)}.` })); }
      else { ct98DPart(s); p98To({ tag: 'dart', go: 'd98', p: 4, id: 'm98-' + s.id + '-t1', sym: s.sym, title: `💰 ${IC} ${TF} ${s.sym} · close ¼ now`, body: `¼ at ${f(s.p1)} · move the stop on the rest to ${f(s.lock)} · 🎯 ${f(s.tp)}` }, eps, owner.topic).catch(() => {}); } return; }
    if (k === 'tp2') return tp2_98(s, ref, f, eps, 'd98', NM + ' · ' + TF);
    if (k === 'close') { const why = /runner stop/.test(s.why2 || '') ? 'break-even+ stop · ¼ + ¼ banked earlier' : /target/.test(s.why2 || '') ? 'target' : /lock/.test(s.why2 || '') ? 'break-even+ stop · ¼ banked earlier' : 'stop loss';
      if (s.inForm) ct98Close(FL.extClose(ref, s.exit, why), why);
      else { ct98DClose(s, why); p98To({ tag: 'dart', go: 'd98', p: 3, id: 'm98-' + s.id + '-close', sym: s.sym, title: `${s.r > 0 ? '✅' : '❌'} ${IC} ${TF} ${s.sym} closed · ${s.r >= 0 ? '+' : ''}${(+s.r).toFixed(3)}R`, body: `${s.why2} at ${f(s.exit)}` }, eps, owner.topic).catch(() => {}); } return; }
  } catch (e) { console.error('[M98 event]', e.message); } }
let M98 = null; try { if (!process.env.M98_OFF) { /* v2.1.84 the oil desk gets the exchange contract (ICE Brent / NYMEX WTI) instead of a raw OANDA call
      that 400s/504s on this host, and the app's own live tick instead of a blind candle close. */
    try { const YS = require('./lib/yahoo-src');
      global.__M98_FEED = async (c, g, n) => {
        if (!YS || !YS.YMAP || !YS.YMAP[c.sym]) return null;                 // only the mapped oil contracts
        const tf = g === 'M15' ? 'm15' : 'h1';                               // v2.1.84b: 15m bars exist now
        const want = Math.max(n || 0, g === 'M15' ? 2600 : 1300);            // >=1200 closed bars or the lane refuses
        const bars = await YS.pull(c, tf, Math.min(3000, want));
        /* the desk reads closed bars only and marks them with done:true — the exchange pull already drops the
           forming bar, so every bar it returns is closed. Omitting this flag made the lane see 0 bars. */
        return (bars || []).filter(b => b && Number.isFinite(b.c) && Number.isFinite(b.t)).map(b => ({ ...b, done: true }));
      };
      global.__M98_FEED_FIRST = sym => !!(YS && YS.YMAP && YS.YMAP[sym]);   // v2.1.85 exchange contract → no OANDA attempt
      global.__M98_PX = sym => { const L = F.live[sym]; if (L && Number.isFinite(L.price) && Date.now() - L.at < 10 * 60e3) return { px: L.price, src: L.src || 'live' }; return null; };
    } catch (e) { console.error('[M98 wire]', e.message); }
    /* v2.1.84 the oil desk gets the exchange contract (ICE Brent / NYMEX WTI) instead of a raw OANDA call
      that 400s/504s on this host, and the app's own live tick instead of a blind candle close. */
    try { const YS = require('./lib/yahoo-src');
      global.__M98_FEED = async (c, g, n) => {
        if (!YS || !YS.YMAP || !YS.YMAP[c.sym]) return null;                 // only the mapped oil contracts
        const tf = g === 'M15' ? 'm15' : 'h1';                               // v2.1.84b: 15m bars exist now
        const want = Math.max(n || 0, g === 'M15' ? 2600 : 1300);            // >=1200 closed bars or the lane refuses
        const bars = await YS.pull(c, tf, Math.min(3000, want));
        /* the desk reads closed bars only and marks them with done:true — the exchange pull already drops the
           forming bar, so every bar it returns is closed. Omitting this flag made the lane see 0 bars. */
        return (bars || []).filter(b => b && Number.isFinite(b.c) && Number.isFinite(b.t)).map(b => ({ ...b, done: true }));
      };
      global.__M98_FEED_FIRST = sym => !!(YS && YS.YMAP && YS.YMAP[sym]);   // v2.1.85 exchange contract → no OANDA attempt
      global.__M98_PX = sym => { const L = F.live[sym]; if (L && Number.isFinite(L.price) && Date.now() - L.at < 10 * 60e3) return { px: L.price, src: L.src || 'live' }; return null; };
    } catch (e) { console.error('[M98 wire]', e.message); }
    /* v2.1.84 the oil desk gets the exchange contract (ICE Brent / NYMEX WTI) instead of a raw OANDA call
      that 400s/504s on this host, and the app's own live tick instead of a blind candle close. */
    try { const YS = require('./lib/yahoo-src');
      global.__M98_FEED = async (c, g, n) => {
        if (!YS || !YS.YMAP || !YS.YMAP[c.sym]) return null;                 // only the mapped oil contracts
        const tf = g === 'M15' ? 'm15' : 'h1';                               // v2.1.84b: 15m bars exist now
        const want = Math.max(n || 0, g === 'M15' ? 2600 : 1300);            // >=1200 closed bars or the lane refuses
        const bars = await YS.pull(c, tf, Math.min(3000, want));
        /* the desk reads closed bars only and marks them with done:true — the exchange pull already drops the
           forming bar, so every bar it returns is closed. Omitting this flag made the lane see 0 bars. */
        return (bars || []).filter(b => b && Number.isFinite(b.c) && Number.isFinite(b.t)).map(b => ({ ...b, done: true }));
      };
      global.__M98_FEED_FIRST = sym => !!(YS && YS.YMAP && YS.YMAP[sym]);   // v2.1.85 exchange contract → no OANDA attempt
      global.__M98_PX = sym => { const L = F.live[sym]; if (L && Number.isFinite(L.price) && Date.now() - L.at < 10 * 60e3) return { px: L.price, src: L.src || 'live' }; return null; };
    } catch (e) { console.error('[M98 wire]', e.message); }
    /* v2.1.84 the oil desk gets the exchange contract (ICE Brent / NYMEX WTI) instead of a raw OANDA call
      that 400s/504s on this host, and the app's own live tick instead of a blind candle close. */
    try { const YS = require('./lib/yahoo-src');
      global.__M98_FEED = async (c, g, n) => {
        if (!YS || !YS.YMAP || !YS.YMAP[c.sym]) return null;                 // only the mapped oil contracts
        const tf = g === 'M15' ? 'm15' : 'h1';                               // v2.1.84b: 15m bars exist now
        const want = Math.max(n || 0, g === 'M15' ? 2600 : 1300);            // >=1200 closed bars or the lane refuses
        const bars = await YS.pull(c, tf, Math.min(3000, want));
        /* the desk reads closed bars only and marks them with done:true — the exchange pull already drops the
           forming bar, so every bar it returns is closed. Omitting this flag made the lane see 0 bars. */
        return (bars || []).filter(b => b && Number.isFinite(b.c) && Number.isFinite(b.t)).map(b => ({ ...b, done: true }));
      };
      global.__M98_FEED_FIRST = sym => !!(YS && YS.YMAP && YS.YMAP[sym]);   // v2.1.85 exchange contract → no OANDA attempt
      global.__M98_PX = sym => { const L = F.live[sym]; if (L && Number.isFinite(L.price) && Date.now() - L.at < 10 * 60e3) return { px: L.price, src: L.src || 'live' }; return null; };
    } catch (e) { console.error('[M98 wire]', e.message); }
    /* v2.1.84 the oil desk gets the exchange contract (ICE Brent / NYMEX WTI) instead of a raw OANDA call
      that 400s/504s on this host, and the app's own live tick instead of a blind candle close. */
    try { const YS = require('./lib/yahoo-src');
      global.__M98_FEED = async (c, g, n) => {
        if (!YS || !YS.YMAP || !YS.YMAP[c.sym]) return null;                 // only the mapped oil contracts
        const tf = g === 'M15' ? 'm15' : 'h1';                               // v2.1.84b: 15m bars exist now
        const want = Math.max(n || 0, g === 'M15' ? 2600 : 1300);            // >=1200 closed bars or the lane refuses
        const bars = await YS.pull(c, tf, Math.min(3000, want));
        /* the desk reads closed bars only and marks them with done:true — the exchange pull already drops the
           forming bar, so every bar it returns is closed. Omitting this flag made the lane see 0 bars. */
        return (bars || []).filter(b => b && Number.isFinite(b.c) && Number.isFinite(b.t)).map(b => ({ ...b, done: true }));
      };
      global.__M98_FEED_FIRST = sym => !!(YS && YS.YMAP && YS.YMAP[sym]);   // v2.1.85 exchange contract → no OANDA attempt
      global.__M98_PX = sym => { const L = F.live[sym]; if (L && Number.isFinite(L.price) && Date.now() - L.at < 10 * 60e3) return { px: L.price, src: L.src || 'live' }; return null; };
    } catch (e) { console.error('[M98 wire]', e.message); }
    M98 = require('./m98/desk').make({ DATA, event: m98Event, log: m => console.log(m) }); M98.start(PRIME_LITE ? 8 * 60e3 : 50e3); console.log('[M98] 🥇 METALS · 🛢 OIL 98 started (gold · silver · platinum · palladium · WTI · Brent · 15m · 1H)'); } } catch (e) { console.error('[M98] off:', e.message); M98 = null; }
/* v2.0.62 📈 OBSIDIAN 98 · VELOPERPS (owner only) — owner Dec 1: "I need them to be in my owner panel because am trading with it on my propfirm and it will be on 98 and sniper x90" · "Do it".
   Commodities · indices · stocks from his VeloPerps screenshots, Hyperliquid trade.xyz candles, the 98 setup + tested lanes (v98/desk.js). Signals → owner phone + this page only (no Forming, no cTrader). */
function v98Event(k, s, benched) { try { const V = V98 ? V98.COINS.find(c => c.sym === s.sym) : null, dp = V ? V.dp : 2, f = v => v == null ? '—' : (+v).toFixed(dp), side = s.side > 0 ? '🟢 BUY' : '🔴 SELL', TF = s.tf === '15m' ? '15m' : String(s.tf || '').toUpperCase(), GI = { cmd: '🛢', idx: '📊', stk: '📈' }[V ? V.grp : s.grp] || '📈', NM = '🖤 OBSIDIAN 98 · ' + GI + ' VeloPerps', E = owner.endpoints || [], go = (o) => Push.sendOwner({ tag: 'dart', go: 'd98', sym: s.sym, ...o }, E, owner.topic).catch(() => {});
    if (k === 'bench') return go({ tag: 'shield', p: 3, id: 'v98-bench-' + Date.now(), title: '⏸ ' + NM + ' · ' + TF + ' lane paused', body: s.why });
    if (k === 'open') { if (benched) return; return go({ p: 4, id: 'v98-' + s.id + '-open', title: `${NM} · ${TF} · ${side} NOW ${s.sym} @ ${f(s.entry)}`, body: `${how98(s, f)} Size it from the stop (${s.slPct}% away): max 1% of your account.` }); }
    if (k === 'tp1') return go({ p: 4, id: 'v98-' + s.id + '-t1', title: `💰 ${GI} ${TF} ${s.sym} · close ¼ now`, body: `¼ at ${f(s.p1)} · move the stop on the rest to ${f(s.lock)} · ¼ more at T2 ${f(s.tp)} · last ½ to T3 ${f(s.t3)}` });
    if (k === 'tp2') return go({ p: 4, id: 'v98-' + s.id + '-t2', title: `💰💰 ${GI} ${TF} ${s.sym} · T2 hit · close ¼ more`, body: `¼ more at ${f(s.tp)} · stop on the last ½ → ${f(s.tp)} · runner to T3 ${f(s.t3)}` });
    if (k === 'close') return go({ p: 3, id: 'v98-' + s.id + '-close', title: `${s.r > 0 ? '✅' : '❌'} ${GI} ${TF} ${s.sym} closed · ${s.r >= 0 ? '+' : ''}${(+s.r).toFixed(3)}R`, body: `${s.why2} at ${f(s.exit)}` });
  } catch (e) { console.error('[V98 event]', e.message); } }
let V98 = null; try { if (!process.env.V98_OFF) { V98 = require('./v98/desk').make({ DATA, event: v98Event, log: m => console.log(m) }); V98.start(PRIME_LITE ? 9 * 60e3 : 60e3); console.log('[V98] 📈 OBSIDIAN 98 · VELOPERPS started (commodities · indices · stocks · 15m · 1H · Hyperliquid)'); } } catch (e) { console.error('[V98] off:', e.message); V98 = null; }
/* v2.0.44 🖤 OBSIDIAN 98 watchdog — owner: "why is 98 not sending any signals and forming". A Brent 15m BUY at 02:00 UTC was found at 05:01 (the scan had not run for ~3h) and dropped.
   Now: every minute the server writes a heartbeat; on boot a gap > 10 min is reported to the owner; a 98 desk that has not finished a scan for 12 min is kicked (and the owner is told, max once an hour). */
(function () { const F = path.join(DATA, 'alive98.json'); let A = {}; try { A = JSON.parse(fs.readFileSync(F, 'utf8')); } catch (e) { }
  const was = A.t || 0, gap = was ? Date.now() - was : 0; if (gap > 10 * 60e3) { A.gaps = [{ from: was, to: Date.now() }, ...(A.gaps || [])].slice(0, 30); console.log('[98] ⚠️ server was offline ' + Math.round(gap / 60e3) + ' min');
    setTimeout(() => { try { const w = t => new Date(t + 3600e3).toISOString().slice(11, 16); Push.sendOwner({ tag: 'shield', go: 'd98', p: 3, id: 'w98-boot-' + Date.now(), title: '⚠️ Server was offline ' + Math.round(gap / 60e3) + ' min', body: 'From ' + w(was) + ' to ' + w(Date.now()) + ' WAT. 🖤 Obsidian 98 is scanning again and catches up on setups that are still at the entry price.' }, owner.endpoints || [], owner.topic).catch(() => { }); } catch (e) { } }, 90e3); }
  /* v2.1.38 JOHN: anything the owner should have been told while this process was dead is sent now,
     instead of being lost with the heap. 90 s after boot so the desks have warmed. */
  setTimeout(() => { try { Promise.resolve(Push.sendMissedCatchUp && Push.sendMissedCatchUp(6 * 3600e3)).catch(() => { }); } catch (e) { } }, 90e3);
  let kickAt = 0; const beat = () => { A.t = Date.now(); try { const mu = process.memoryUsage(); A.mem = { rss: Math.round(mu.rss/1048576), heap: Math.round(mu.heapUsed/1048576), peakRss: Math.max((A.mem&&A.mem.peakRss)||0, Math.round(mu.rss/1048576)), peakHeap: Math.max((A.mem&&A.mem.peakHeap)||0, Math.round(mu.heapUsed/1048576)), up: Math.round(process.uptime()) }; } catch (e) {} try { fs.writeFileSync(F, JSON.stringify(A)); } catch (e) { }
    for (const [nm, D] of [['d98', D98], ['c98', C98], ['m98', M98]]) { try { if (!D || !D._S || process.uptime() < 900) continue; const S9 = D._S(), age = Date.now() - (S9.scanAt || 0); if (S9.scanAt && age > 12 * 60e3) { console.log('[98] ' + nm + ' scan is ' + Math.round(age / 60e3) + ' min old — kicking it'); Promise.resolve(D.cycle()).catch(() => { });
        if (Date.now() - kickAt > 3600e3) { kickAt = Date.now(); Push.sendOwner({ tag: 'shield', go: 'd98', p: 3, id: 'w98-kick-' + Date.now(), title: '⚠️ 🖤 Obsidian 98 scan restarted', body: nm + ' had not finished a scan for ' + Math.round(age / 60e3) + ' min — restarted automatically.' }, owner.endpoints || [], owner.topic).catch(() => { }); } } } catch (e) { } } };
  beat(); setInterval(beat, 60e3); global.W98 = () => ({ gaps: A.gaps || [] });
  /* v2.1.33 owner: "Anything to make it more active" - the process was being stopped every couple of hours
     and coming back with no explanation. Two things now happen:
       1. SELF KEEPALIVE - a lightweight timer touches the process every 20 s so an idle-reaper never sees it
          asleep. Cheap (no network, no disk) and does not change any engine behaviour.
       2. MEMORY WITNESS - the heap is recorded on every beat, so when the process dies we can tell from the
          saved file whether it was growing into a limit before it went. That is the diagnostic the gaps list
          could never give us. */
  let peakRss = 0, peakHeap = 0, beats = 0;
  /* v2.1.37 JOHN — MEMORY GUARD (owner chose "C": full speed, less fat).
     The host allows 256 MB. This process was reaching a 273 MB peak and being killed ~90 times a day, every
     time losing whatever scan it was in the middle of. Three things now happen, none of which slow a desk:
       1. GC NUDGE  — when RSS passes 190 MB, a nudge asks V8 to collect. Cheap, and it releases the dead
          candles the old cache kept. Never inside a scan.
       2. GRACEFUL HANDOFF — above 235 MB the app stops taking new work, pushes the owner a notice with its
          numbers, and exits cleanly so the host restarts it on a FRESH heap. A clean exit costs ~3 s; a kill
          costs up to 90 min (two today were 41 and 81 min).
       3. THE WITNESS — every beat records rss/heap/peak, so the next death is explainable from this file. */
  let lastNudge = 0, dying = false;
  /* v2.1.41: thresholds come from the PLAN, not from a fixed guess. 256 MB -> nudge 159, hand over 195. */
  /* v2.1.43: THE GUARD WAS THE CRASH. A 12-minute bench with every desk live showed the app does not leak fatally —
     it works around 190 MB and slowly climbs. v2.1.38-42 handed over at 195-205, i.e. it restarted a HEALTHY process
     every few minutes and lost whatever scan it was in. Measured on the bench: one process ran 12 min at 235 MB and
     never died, so 234 is under the 256 wall with ~20 MB of headroom. The nudge stays low so V8 collects early. */
  /* 2.1.52 Wispbyte: these were capped at 234 / 170 MB — right for the 256 MB plan, but on a 512 MB free box they
     would hand over at 234 MB (46% of the box) and throw away the desks we had just switched back on. They now
     scale with the box: 256 MB -> hand over 233, nudge 159 (exactly as before, the live site does not change);
     512 MB -> hand over 466, nudge 317. */
  /* 2.1.54: the formula below is the ONLY thing that runs. 256 MB box -> hand over 233, nudge 159: byte-for-byte the
     numbers 2.1.49 has been running on this host all day, so nothing about the live behaviour changes. 512 MB box ->
     hand over 466, nudge 317, which is what lets X90 + Top-Down stay on there. No guessing, no special cases. */
  const OVER  = Math.round(PLANMB * 0.91);
  const NUDGE = Math.round(PLANMB * 0.62);
  try { console.log('[MEM] hand-over at ' + OVER + ' MB · nudge at ' + NUDGE + ' MB'); } catch (e) { }
  const guard = () => { try {
      const mu = process.memoryUsage(), rss = mu.rss / 1048576, heap = mu.heapUsed / 1048576;
      A.mem = { rss: Math.round(rss), heap: Math.round(heap), peakRss: Math.round(peakRss / 1048576), peakHeap: Math.round(peakHeap / 1048576), up: Math.round(process.uptime()) };
      if (rss > OVER && !dying) { dying = true;   /* v2.1.41: 76% of the plan, so the exit is always clean */
        console.log('[MEM] ' + Math.round(rss) + ' MB — handing over to a fresh process before the host kills us');
        try { fs.writeFileSync(F, JSON.stringify(A)); } catch (e) { }
        if (!A.memPushAt || Date.now() - A.memPushAt > 6 * 3600e3) { A.memPushAt = Date.now(); try { Push.sendOwner({ tag: 'shield', go: 'd98', p: 2, id: 'mem-' + Date.now(), title: '🧠 Server handed over cleanly', body: 'Memory reached ' + Math.round(rss) + ' MB of the ' + PLANMB + ' MB plan — restarted on a fresh heap in about 3 seconds. No scan was lost.' }, owner.endpoints || [], owner.topic).catch(() => { }); } catch (e) { } }
        wakeMe(4); setTimeout(() => process.exit(0), 900); return; }
      if (rss > NUDGE && Date.now() - lastNudge > 60e3) { lastNudge = Date.now();   /* v2.1.41: plan-based, no blind start-up window */
        console.log('[MEM] ' + Math.round(rss) + ' MB — freeing dead candles');
        try { if (typeof global.gc === 'function') global.gc(); } catch (e) { } } } catch (e) { } };
  if (guard) setInterval(guard, 30e3).unref?.();
  /* v2.1.45b: if a file named restart-now appears in data/, exit cleanly so the site starts the new build.
     This is how a deploy is finished over SSH (the only account that can write prime.js). */
  setInterval(() => { try { const f = path.join(DATA, 'restart-now'); if (fs.existsSync(f)) { fs.unlinkSync(f); console.log('[MEM] restart-now seen — exiting for a fresh process'); wakeMe(4); setTimeout(() => process.exit(0), 400); } } catch (e) { } }, 20e3).unref?.();
  /* v2.1.41: one honest memory line every 5 min — rss is what the box sees, not what V8 wishes it were. */
  setInterval(() => { try { const m = process.memoryUsage(), MB = v => Math.round((v || 0) / 1048576);
    console.log('[MEM] rss ' + MB(m.rss) + ' · heap ' + MB(m.heapUsed) + '/' + MB(m.heapTotal) + ' · ext ' + MB(m.external) + ' · buf ' + MB(m.arrayBuffers) + ' · up ' + Math.round(process.uptime() / 60) + ' min');
    A.memX = { rss: MB(m.rss), heap: MB(m.heapUsed), htotal: MB(m.heapTotal), ext: MB(m.external), ab: MB(m.arrayBuffers), at: Date.now() }; } catch (e) { } }, 300e3).unref?.();
  const keep = () => { try {
      const mu = process.memoryUsage();
      peakRss = Math.max(peakRss, mu.rss); peakHeap = Math.max(peakHeap, mu.heapUsed); beats++;
      A.mem = { rss: Math.round(mu.rss / 1048576), heap: Math.round(mu.heapUsed / 1048576),
                htotal: Math.round(mu.heapTotal / 1048576), ext: Math.round((mu.external || 0) / 1048576),
                ab: Math.round((mu.arrayBuffers || 0) / 1048576),
                peakRss: Math.round(peakRss / 1048576), peakHeap: Math.round(peakHeap / 1048576),
                up: Math.round(process.uptime()) };
      A.memAt = Date.now();
    } catch (e) { } };
  keep(); setInterval(keep, 20e3).unref?.();
  global.W98MEM = () => ({ ...(A.mem || {}), beats, alive: (Date.now() - (A.memAt || 0)) < 60e3 }); })();
/* v2.0.43 🖤 OBSIDIAN 98 SIGNAL CARD — owner "Yes": one premium card per Obsidian signal (score · view · scenarios · levels · plan · what to do now) from the desk's own candles */
const O98C = require('./lib/o98card'), O98CC = new Map();
/* v2.0.46 ⏳ OBSIDIAN 98 · FORMING NOW (watch-list of set-ups being built on every Obsidian market · signals still fire only on the full original rules) */
const F98N = require('./lib/f98now'), SN98 = require('./d98/sniper90'), O98 = require('./lib/o98plan');   /* v2.2.17 geometry authority */ let F98C = { at: 0, v: null };
/* v2.0.47 owner "is it not supposed to be showing lot size": USD per 1.0 price move per 1 lot for every Obsidian 98 market → the phone works out the lot from ITS account size + risk % */
let U98C = { at: 0, v: null };
function o98U() { if (U98C.v && Date.now() - U98C.at < 60e3) return U98C.v; const v = {};
  const pxOf = s => { try { const n = D98 && D98.nowOf && D98.nowOf(s); if (n && n.px) return n.px; } catch (e) { } try { const n = M98 && M98.nowOf && M98.nowOf(s); if (n && n.px) return n.px; } catch (e) { } try { const n = C98 && C98.nowOf && C98.nowOf(s); if (n && n.px) return n.px; } catch (e) { } return priceOf(s); };
  const QF = { EUR: 1.08, GBP: 1.27, AUD: 0.66, NZD: 0.6, JPY: 1 / 150, CAD: 1 / 1.37, CHF: 1 / 0.88, SGD: 1 / 1.34, NOK: 1 / 10.8, SEK: 1 / 10.5, ZAR: 1 / 18, MXN: 1 / 18.5, PLN: 1 / 4 };
  const qUSD = q => { if (q === 'USD') return 1; const d = pxOf(q + 'USD'); if (d) return d; const i = pxOf('USD' + q); if (i) return 1 / i; if (q === 'PLN') { const a = pxOf('EURUSD'), b = pxOf('EURPLN'); if (a && b) return a / b; } return QF[q] || null; };
  const syms = new Set(); try { for (const m of (D98 ? D98.state().list || [] : [])) syms.add(m.sym); } catch (e) { } try { (M98 ? M98.COINS : []).forEach(c => syms.add(c.sym)); } catch (e) { } try { (C98 ? C98.COINS : []).forEach(c => syms.add(c.sym)); } catch (e) { }
  for (const s of syms) { try { let u = null; const a = BY[s];
      if (a && !/^(BTC|ETH|SOL)USD$/.test(s)) { const px = pxOf(s); if (px) u = usdPerPtLot(a, px, pxOf) / a.pt; }
      else if (/^(BTC|ETH|SOL)USD$/.test(s)) u = 1;
      else if (/^X(AU|PT|PD)USD$/.test(s)) u = 100; else if (s === 'XAGUSD') u = 5000; else if (/^(USOIL|UKOIL)$/.test(s)) u = 100;
      else if (/^(US30|NAS100|SPX500|JP225)$/.test(s)) u = 1; else if (s === 'GER40') u = qUSD('EUR'); else if (s === 'UK100') u = qUSD('GBP');
      else if (/^[A-Z]{6}$/.test(s) && !/^X/.test(s)) { const q = qUSD(s.slice(3, 6)); if (q) u = 100000 * q; }
      if (u > 0 && isFinite(u)) v[s] = +u.toPrecision(6); } catch (e) { } }
  U98C = { at: Date.now(), v }; return v; }
function o98Scan() { const out = [], seen = new Set(), t0 = Date.now();
  const add = (desk, lane, sym, tf, C, o) => { try { if (!C || C.length < 150) return; seen.add(desk + '|' + sym + '|' + tf); const a = desk === 'v98' ? null : BY[sym], dp = a ? a.dp : o.dp != null ? o.dp : 2; const f = F98N.one(C.slice(-1500), { ...o, dp, lane, sym });   /* v2.2.17: the scan passes the symbol so the forming plan can be clamped */ if (f && o.maxSl) { const sl0 = f.ready ? f.ready.sl : f.sl; if (100 * Math.abs(f.entry - sl0) / f.entry > o.maxSl) return; if (o.cost) { const cp = f.entry * o.cost * f.side; f.p1 += cp; if (f.ready) f.ready.p1 += cp; } } if (f) { if (desk === 'd98' && !f.ready) f.wait.push('the 4 agents say GO'); out.push({ desk, lane, sym, tf, dp, ...f }); } } catch (e) { } };
  try { if (D98 && D98.barsOf) for (const m of (D98.state().list || [])) add('d98', '🌍 4 agents · 4H', m.sym, '4H', D98.barsOf(m.sym), { slx: /^(BTC|ETH|SOL)USD$/.test(m.sym) ? 10 : 8, q1: 0.15, dp: m.dp }); } catch (e) { }
  try { if (C98 && C98.barsOf) for (const c of C98.COINS) for (const tf of Object.keys(C98.LANES)) { if (tf === '15m') continue; const L = C98.LANES[tf]; add('c98', '₿ ' + (tf === '15m' ? '15m' : tf.toUpperCase()), c.sym, tf, C98.barsOf(tf, c.sym), { slx: L.slx, q1: L.q1, ok: L.ok, adx: tf === '15m', dp: c.dp }); } } catch (e) { }
  try { if (M98 && M98.barsOf) for (const c of M98.COINS) for (const tf of ['1h']) { const lk = M98.lkOf(c.sym, tf), L = M98.LANES[lk]; add('m98', (L.grp === 'oil' ? '🛢 ' : '🥇 ') + (tf === '15m' ? '15m' : '1H'), c.sym, tf, M98.barsOf(tf, c.sym), { slx: L.slx, q1: L.q1, ok: L.ok, adx: lk === '15m', ema: lk === 'oil15m' ? 50 : L.grp === 'metal' ? 800 : 0, dp: c.dp }); } } catch (e) { }
  /* v2.0.76: VeloPerps indices stay on their own 📊 desk; never add them to 🖤 OBSIDIAN 98 Forming. */
  return { out, seen, ms: Date.now() - t0 }; }
/* v2.0.48 owner: "Why is the forming process changing in 98" → "It is wrong to be doing that".
   Every Obsidian 98 forming set-up is now LOCKED the moment it first appears: entry, stop, T1, T2 never move, its % only goes up,
   and it never just disappears — it stays on the list until it ends as ✅ FIRED (signal sent) or ❌ / ⌛ with the reason, shown for 6 h.
   Signal rules are untouched (signals still come only from the desks on the closed candle). */
let F98R = load('o98-forming-reg.json', {}) || {}, F98RS = 0;
/* v2.2.17 purge absurd rows — records a sane gate would never publish: levels missing,
   sides inverted, a target inside T1. The class cap does NOT apply to history: the owner's
   win record is a record of what happened (cap only governs plans built from now on). */
try { let _pg = 0; for (const _k of Object.keys(F98R)) { const _r = F98R[_k]; const _e = +_r.entry, _sl = +_r.sl, _p1 = +_r.p1, _s = _r.side > 0 ? 1 : -1; const _bad = !(_e > 0) || !(_sl > 0) || !(_p1 > 0) || !((_e - _sl) * _s > 0) || !((_p1 - _e) * _s > 0) || (100 * Math.abs(_e - _sl) / _e > O98.capOf(_r.sym) + 1e-9); if (_bad) { delete F98R[_k]; _pg++; } } if (_pg) console.log('[f98] 🗑 purged ' + _pg + ' absurd row(s) from the forming registry'); } catch (e) { console.error('[f98purge]', e.message); }
const f98Save = () => { clearTimeout(F98RS); F98RS = setTimeout(() => save('o98-forming-reg.json', F98R), 800); };
function f98Desk(d) { return d === 'c98' ? C98 : d === 'm98' ? M98 : d === 'v98' ? V98 : D98; }
function f98Bars(r) { try { const D = f98Desk(r.desk); return r.desk === 'd98' ? D.barsOf(r.sym) : D.barsOf(r.tf, r.sym); } catch (e) { return null; } }
/* v2.1.7 owner: "it should automatically move to history once it has touched its target, and give room to other
   set-ups". f98Fired() only looked for a SIGNAL the desk had placed. A set-up whose target price was already reached
   kept sitting in the list as 'live', holding the market's slot, so nothing new could appear on it. */
function f98Hit(r) { try {
  if (!r || r.p1 == null || r.entry == null) return null;
  const C = f98Bars(r); if (!C || !C.length) return null;
  const side = r.side > 0 ? 1 : -1, target = +r.p1;
  if (!(target > 0)) return null;
  for (let i = C.length - 1; i >= 0; i--) { const b = C[i];
    if (b.t + 1000 < (r.sweptT || 0)) break;
    const best = side > 0 ? b.h : b.l;
    if (side > 0 ? best >= target : best <= target) return { at: b.t, px: target };
  }
  return null; } catch (e) { return null; } }
function f98Fired(r) { try { const D = f98Desk(r.desk); if (!D || !D._S) return null; const S9 = D._S();
    return [...(S9.open || []), ...(S9.closed || []), ...(S9.pend || [])].find(x => x && !x.replay && x.sym === r.sym && x.side === r.side && (r.desk === 'd98' || String(x.tf) === String(r.tf)) && (x.barT || x.t || 0) >= r.sweptT - 2 * (r.desk === 'd98' ? 4 * 3600e3 : /1h/i.test(String(r.tf)) ? 3600e3 : 900e3)) || null;   /* v2.0.61 2-candle tolerance */ } catch (e) { return null; } }
function f98Why(r) { try {
    const C = f98Bars(r); if (!C || C.length < 100) return '❌ set-up ended — no trade';
    const n = C.length - 1, side = r.side, A = SN98.atrA(C);
    if (side > 0 ? C[n].c < r.swept : C[n].c > r.swept) return `❌ price went back through the swept level ${(+r.swept).toFixed(r.dp)} — set-up broken, no trade`;
    let i0 = C.findIndex(b => b.t >= r.sweptT); if (i0 < 0) i0 = n;
    for (let i = Math.max(i0, 72); i <= n; i++) { const g = SN98.detect(C, i, A, null); if (g && g.side === side && g.sweep && g.sweep.t === r.sweptT) {
        if (r.desk === 'd98') { const run = D98 && D98._S ? (D98._S().runs || {})[r.sym + ':setup'] : null; if (run && run.final === 'NO-GO' && run.t >= r.sweptT) return '⛔ set-up completed but the 4 agents said NO-GO' + (run.why ? ': ' + String(run.why).slice(0, 140) : '') + ' — no trade'; }
        return '⛔ set-up completed but it was outside the tested 98 rules (lane filter / price already too far) — no trade'; } }
    const age = n - i0; if (r.stage && /displacement ✓/.test(r.stage)) return '❌ no fair-value gap formed after the strong candle — no trade';
    if (age >= SN98.P.look) return `⌛ expired — the strong candle didn't come within ${SN98.P.look} candles — no trade`;
    return '❌ set-up broke (no clean stop zone or liquidity target any more) — no trade'; } catch (e) { return '❌ set-up ended — no trade'; } }
/* v2.0.66 owner: "Make alerts on crypto and metals forming drop same on my screen from 98 and sniper x90 instantly a new one gets to the desk".
   Every NEW 🖤 98 forming set-up on ₿ crypto or 🥇 metals (and the moment it turns ⭐ A+ READY) → owner middle-screen card (style A), checked every 15 s.
   🎯 Sniper X 90 crypto/metals set-ups (limit order placed / filled) already pop as style C. The Android app now checks every 10 s. Owner only. */
const F98POP_RE = /^(BTC|ETH|SOL|XRP|LTC|BNB|DOGE|ADA)USD$|^X(AU|AG|PT|PD)USD$/, F98POP_T0 = Date.now(), F98POP_SEED = Object.keys(F98R).length === 0;
function f98Pop(r, k) { try { if (!F98POP_RE.test(r.sym)) return true; if (F98POP_SEED && !process.env.F98POP_NOW && Date.now() - F98POP_T0 < 5 * 60e3) return true;   /* v2.2.17: true = pq consumed, false = try again next scan */   /* first ever run: fill the list quietly */
  const a = BY[r.sym], dp = r.dp != null ? r.dp : a ? a.dp : 2, f = v => v == null || !isFinite(+v) ? '—' : (+v).toFixed(dp), A = k === 'ready' && r.aPlus ? { ...r, ...r.aPlus } : r;
  if (A.p1 != null && isFinite(+A.p1)) { try { const _px = priceOf(r.sym); if (_px > 0) { const _s = r.side > 0 ? 1 : -1; if ((_px - A.entry) * _s >= (A.p1 - A.entry) * _s || (_px - A.sl) * _s <= 0) return true; } } catch (e0) { } }   /* v2.2.22: stale only when T1 already hit or the stop is gone — the old half-T1 guard silently ate fresh alerts; tp-null rows alert too (the body omits T2, no false claim) */
  const nm = { XAUUSD: 'Gold', XAGUSD: 'Silver', XPTUSD: 'Platinum', XPDUSD: 'Palladium', BTCUSD: 'Bitcoin', ETHUSD: 'Ethereum', SOLUSD: 'Solana' }[r.sym] || r.sym, grp = /^X/.test(r.sym) ? '🥇 Metals' : '₿ Crypto';
  const side = r.side > 0 ? '🟢 BUY' : '🔴 SELL', tf = r.tf === '15m' ? '15m' : String(r.tf || '').toUpperCase();
  const title = k === 'ready' ? `🖤 OBSIDIAN 98 · ⭐ A+ READY · ${side} ${r.sym} · ${tf}` : `🖤 OBSIDIAN 98 · ⏳ NEW FORMING · ${side} ${r.sym} · ${tf}`;
  const body = `${grp} · ${nm} · ${k === 'ready' ? 'plan locked, A+ ready' : (r.pct != null ? r.pct + '% built' : 'new set-up')} · Entry ${f(A.entry)} · ⛔ SL ${f(A.sl)} · 🎯 T1 ${f(A.p1)}${A.tp != null ? ' · 🎯 T2 ' + f(A.tp) : ''}${k !== 'ready' && r.wait && r.wait.length ? '\nWaiting for: ' + r.wait.slice(0, 3).join(' · ') : ''}`;
  r.pushedAt = Date.now(); try { f98Save(); } catch (e1) { }   /* v2.3.06 the real time the phone alert went out */
  Push.sendOwner({ tag: 'hourglass', go: 'd98', p: 4, id: 'f98-' + k + '-' + r.key, sym: r.sym, o98f: true, desk: 'OBSIDIAN 98 · FORMING', title, body }, owner.endpoints || [], owner.topic).catch(() => {}); return true; } catch (e) { console.error('[f98Pop]', e.message); return true; } }
function o98Forming() { if (F98C.v && Date.now() - F98C.at < 12e3) return F98C.v; const T = Date.now(); let sc;
  try { sc = o98Scan(); } catch (e) { sc = { out: [], seen: new Set(), ms: 0 }; }
  const live = new Set();
  for (const f of sc.out) { const key = [f.desk, f.sym, f.tf, f.side, f.sweptT].join('|'); live.add(key); let r = F98R[key];
    if (!r) { r = F98R[key] = { key, desk: f.desk, lane: f.lane, sym: f.sym, tf: f.tf, dp: f.dp, side: f.side, swept: f.swept, sweptT: f.sweptT, entry: f.entry, sl: f.sl, p1: f.p1, tp: f.tp, pct: f.pct, stage: f.stage, wait: f.wait, grade: f.grade, first: T, seen: T, st: 'live' }; if (T98.ok(f.sym, f.side) === false) r.ct = T; else if (r.grade !== 'C') { r.alerted = T; (r.pq = r.pq || 'new'); } }   /* v2.0.71 owner "Yes": alert only for stronger set-ups (grade B or better) — no more grade C alerts */
    else if (r.st === 'live') { r.seen = T; r.gone = 0; if (r.ct && T98.ok(r.sym, r.side) === true) { r.ct = 0; if (r.grade !== 'C' && !r.alerted) { r.alerted = T; r.pq = r.pq || 'new'; } } /* v2.2.11: a fresh sweep on the same level re-plans the row — the old levels were kept forever and the hit test then looked at candles that no longer exist */ if (f.sweptT && r.sweptT && f.sweptT > r.sweptT) { r.sweptT = f.sweptT; r.sweptT = f.sweptT; r.swept = f.swept; r.entry = f.entry; r.sl = f.sl; r.p1 = f.p1; r.tp = f.tp; r.first = T; r.aPlus = null; } if (f.pct >= r.pct) { r.pct = f.pct; r.stage = f.stage; r.wait = f.wait; } if (r.tp == null && f.tp != null) r.tp = f.tp; const GR = { C: 0, B: 1, 'A+': 2 }; if ((GR[f.grade] || 0) > (GR[r.grade] || 0)) r.grade = f.grade; if (r.grade === 'B' && !r.alerted && !r.aPlus) { r.alerted = T; (r.pq = r.pq || 'new'); } }   /* v2.0.71 C → B = alert now */
    if (f.ready && r.st === 'live' && !r.aPlus) { r.aPlus = { at: T, ...f.ready }; r.grade = 'A+'; r.stage = f.stage; r.wait = f.wait; r.alerted = r.alerted || T; (r.pq = 'ready'); }   /* v2.0.49 ⭐ A+ plan locked the moment it becomes A+ READY */ }
  for (const r of Object.values(F98R)) if (r.st === 'live' && r.desk !== 'v98' && String(r.tf).toLowerCase() === '15m') { r.st = 'off'; r.end = T; r.why = '⏸ the 15-minute lane is switched off on Obsidian 98 — no trade'; }
  for (const r of Object.values(F98R)) { if (r.st !== 'live' || live.has(r.key)) continue;
    if (!sc.seen.has(r.desk + '|' + r.sym + '|' + r.tf)) continue;   /* no fresh candles for this market (data hiccup / market closed) → keep it as it is */
    const hit98 = f98Hit(r);
    if (hit98 && r.st === 'live') {   /* v2.1.7 target reached → leave the live list at once, next set-up takes the slot */
      r.st = 'off'; r.end = T; r.won = true; r.hitAt = hit98.at;
      r.why = `🎯 TARGET REACHED — ${r.side > 0 ? 'BUY' : 'SELL'} ${r.sym} hit ${(+hit98.px).toFixed(r.dp)}`; continue; }
    const x = f98Fired(r);
    if (!x && !r.gone) { r.gone = T; continue; } if (!x && T - r.gone < 3 * 60e3) continue;   /* v2.0.61 the desk may log the trade a scan later — wait 3 min before calling it "no trade" */
    if (x) { r.st = 'fired'; r.why = `✅ FIRED — signal sent: ${r.side > 0 ? 'BUY' : 'SELL'} at ${(+x.entry).toFixed(r.dp)} · stop ${(+x.sl).toFixed(r.dp)}`; }
    else { const nw = sc.out.find(f => f.desk === r.desk && f.sym === r.sym && f.tf === r.tf && f.side === r.side);
      r.st = 'off'; r.why = nw ? `➡️ replaced by a fresher sweep at ${(+nw.swept).toFixed(r.dp)} (it is on the list)` : f98Why(r); }
    r.end = T; }
  /* v2.1.8 owner: "it is in your very very care". Six markets (XAUUSD, ETHUSD, US500, NAS100, XPDUSD, USOIL) were each
     holding TWO live set-ups at once, because the 4H desk and the indices/crypto lane register the same market
     independently and neither one ever released its slot. A market may now hold ONE live set-up: when a fresher sweep
     arrives, the older row closes with a stated reason and frees the slot immediately. */
  let n98 = 0;
  try { const BYM = {};
    for (const r of Object.values(F98R)) if (r.st === 'live') (BYM[r.sym] = BYM[r.sym] || []).push(r);
    for (const sym of Object.keys(BYM)) { const grp = BYM[sym]; if (grp.length < 2) continue;
      grp.sort((a, b) => (b.sweptT || 0) - (a.sweptT || 0) || (b.first || 0) - (a.first || 0));
      for (let i = 1; i < grp.length; i++) { const r = grp[i];
        r.st = 'off'; r.end = T; n98++;
        r.why = `➡️ replaced by a fresher ${grp[0].tf} set-up on ${sym} (it is on the list)`; }
      console.log(`[f98dup] ${sym}: kept ${grp[0].tf}, closed ${grp.length - 1} older row(s)`); }
    if (n98) { f98Save(); console.log(`[f98dup] closed ${n98} duplicate live row(s) and saved`); } }
  catch (e) { console.error('[f98dup]', e); }
  for (const r of Object.values(F98R)) if (r.st === 'off' && T - r.end < 6 * 3600e3 && !/replaced/.test(r.why || '')) { const x = f98Fired(r); if (x) { r.st = 'fired'; r.why = `✅ FIRED — signal sent: ${r.side > 0 ? 'BUY' : 'SELL'} at ${(+x.entry).toFixed(r.dp)} · stop ${(+x.sl).toFixed(r.dp)}`; } }   /* v2.0.61 late fill → ✅ FIRED */
  /* v2.0.76 owner: "how can silver show sell and then the next minute showing buy … I don't want it on 98 — fix the bug".
     ONE DIRECTION PER MARKET on 98: the first set-up shown on a market sets its direction. While it is building — and for 3 h after it ends —
     any set-up the OTHER way on that market (any lane / timeframe) is held back: not shown, no phone alert, no pop-up. Same time → the higher timeframe wins.
     Signal rules are untouched (signals still come only from the desks). */
  try { const COOL = 3 * 3600e3, TFR = { '4H': 3, '1h': 2, '1H': 2, '15m': 1 }, mk = r => (r.desk === 'v98' ? 'V:' : '') + r.sym, BY2 = {};
    for (const r of Object.values(F98R)) if (!r.ct) (BY2[mk(r)] = BY2[mk(r)] || []).push(r);
    for (const L2 of Object.values(BY2)) { const LV = r => r.st === 'live', ok = r => LV(r) || T - (r.end || 0) < COOL, bt = (a, b) => (TFR[b.tf] || 0) - (TFR[a.tf] || 0);
      const cs = L2.filter(r => r.shown && !r.sup && ok(r)), lv = cs.filter(LV).sort((a, b) => (a.shown - b.shown) || bt(a, b)), ed = cs.filter(r => !LV(r)).sort((a, b) => (b.end || 0) - (a.end || 0));
      const nw = L2.filter(r => LV(r) && !r.shown && !r.sup).sort((a, b) => (a.first - b.first) || bt(a, b));   /* a set-up that was never shown cannot set the direction while a shown one is still in force */
      const side = lv.length ? lv[0].side : ed.length ? ed[0].side : nw.length ? nw[0].side : 0;
      for (const r of L2) { if (!LV(r)) continue; if (side && r.side !== side) { if (!r.sup) r.sup = T; } else { if (r.sup) r.sup = 0; r.shown = r.shown || T; } } } } catch (e) { console.error('[98 lock]', e.message); }
  for (const r of Object.values(F98R)) if (r.st === 'live' && !r.sup && !r.ct && r.pq) { const k = r.pq; if (f98Pop(r, k)) delete r.pq; }   /* v2.2.17 a false alarm (already at T1) keeps its pq and retries next scan */   /* alerts only for the direction that is shown */
  /* v2.2.11 owner: "No new obsidian 98 forming" — a live set-up may not outlive its own sweep. f98Hit only
     walks candles back to sweptT, so once that sweep is older than the candles the desk still keeps, the row
     can never resolve; left alone it sat 'live' for days and took a slot in every publish. 4H = 6 days,
     1h = 2 days, 15m = 12 h. A retired row says why, so it leaves honestly. */
  const F98LIFE = { '4H': 6 * 864e5, '1H': 2 * 864e5 }; const f98Life = r => F98LIFE[String(r.tf)] || F98LIFE[String(r.tf).toUpperCase()] || 12 * 3600e3;
  for (const [k, r] of Object.entries(F98R)) {
    if (r.st === 'live' && r.sweptT && T - r.sweptT > f98Life(r)) { r.st = 'off'; r.end = T; r.why = `\u23f3 EXPIRED \u2014 the sweep at ${(+r.swept || r.entry).toFixed(r.dp || 2)} is older than ${Math.round(f98Life(r) / 3600e3)} h; the desk is watching for a fresh one`; }
    if ((r.st !== 'live' && T - r.end > 24 * 3600e3) || (r.st === 'live' && T - r.seen > 3 * 864e5)) delete F98R[k];
  }
  f98Save();
  /* v2.2.11 owner: the publish order was newest-first by `first` — when the row was CREATED — so a row made
     three days ago outranked a sweep that just happened and the list showed the same names every scan. Order
     is now how alive the set-up is: fresh sweep first, then the ones that have progressed. */
  const _F98ALIVE = r => (r.sweptT || r.first || 0) + Math.min(r.pct || 0, 100) * 6e5 + (r.aPlus ? 4 * 3600e3 : 0);
  const L = Object.values(F98R).filter(r => !r.sup && !r.ct), act = L.filter(r => r.st === 'live').sort((a, b) => _F98ALIVE(b) - _F98ALIVE(a)), done = L.filter(r => r.st !== 'live' && (T - r.end < 6 * 3600e3 || (r.alerted && T - r.alerted < 24 * 3600e3))).sort((a, b) => b.end - a.end);
  /* v2.1.21 owner: "why is live price not reaching" — the browser was reading price lookups too early in
     its load cycle (D98S still null), so rows fell through to NO LIVE PRICE even though a price existed.
     The price is now stamped SERVER-SIDE onto every 98 set-up before it leaves the box: no lookup race,
     no fallback chain. px === null here means the market genuinely has no quote. */
  try {
    for (const r of act.concat(done)) {
      if (r.px != null && isFinite(+r.px)) { r.px = +r.px; continue; }
      try {
        const D = f98Desk(r.desk), n = D && D.nowOf ? D.nowOf(r.sym) : null;
        r.px = n && n.px != null && isFinite(+n.px) ? +n.px : null;
        if (r.dp == null) { try { const L2 = D && D.LIST ? D.LIST() : null, m2 = (L2 || []).find(z => z && z.sym === r.sym); if (m2 && m2.dp != null) r.dp = m2.dp; } catch (e2) { } }
      } catch (e) { if (r.px == null) r.px = null; }
    }
  } catch (e) { }
  const v = { at: T, ms: sc.ms, n: act.length, watched: (D98 ? (D98.state().list || []).length : 0) + 6 + 12 + (V98 ? V98.COINS.filter(c => c.grp === 'idx').length : 0), locked: true, list: act, done };
  F98C = { at: T, v }; return v; }
setInterval(() => { try { F98C.at = 0; o98Forming(); } catch (e) { } }, 15e3).unref?.();
/* v2.0.78 🏆 OBSIDIAN 98 · WIN HISTORY (owner: "only 98 win history on 98 … iconic premium history badge") — every alerted 98 Forming set-up kept for good; price decides TP / stop */
const H98 = require('./lib/h98').make({ DATA, seed: path.join(DATA, 'h98seed.json') });   /* v2.2.19: the boot launcher re-extracts lib/ on EVERY start and kept resetting the seed — it lives in data/ now */
function h98Tick() { try { H98.add(Object.values(F98R).filter(r => !r.ct)); H98.track(x => { const b = f98Bars(x); return b ? b.filter(c => c.t >= x.al - 864e5) : []; }, x => { try { const n = f98Desk(x.desk).nowOf(x.sym); return n && n.px; } catch (e) { return null; } }, F98R); } catch (e) { console.error('[h98]', e.message); } }
setTimeout(h98Tick, 90e3); setInterval(h98Tick, 60e3).unref?.();   /* v2.0.66 every 15 s (scan ≈ 25 ms) */   /* the list keeps its own record even when nobody has the app open */
function o98Card(desk, id) { try { if (!id) return { error: 'no signal id' }; const ck = desk + ':' + id, c = O98CC.get(ck); if (c && Date.now() - c.at < 60e3) return c.v;
    const D = desk === 'c98' ? C98 : desk === 'm98' ? M98 : D98; if (!D || !D._S) return { error: 'OBSIDIAN 98 is not running' }; const S9 = D._S();
    const s = [...(S9.pend || []), ...(S9.open || []), ...(S9.closed || [])].find(x => x.id === id) || (typeof F98R !== 'undefined' && F98R && id.indexOf('|') >= 0 ? (F98R[id] ? (() => { const ap = F98R[id].aPlus || {}; return { id, sym: F98R[id].sym, side: F98R[id].side, dp: F98R[id].dp, entry: ap.entry || F98R[id].entry, sl: ap.sl || F98R[id].sl, p1: ap.p1 || F98R[id].p1, tp: ap.tp || F98R[id].tp, tf: F98R[id].tf, st: 'open' }; })() : null) : null); if (!s) return { error: 'signal not found' };
    const t = desk === 'd98' ? { ...s, t1: !!(s.tp1 || s.t1Sent), t2: !!(s.tp2 || s.t2Sent), end: s.st === 'closed' ? s.end : null } : { ...s, end: s.st === 'closed' ? s.end : null };
    const a = BY[s.sym], tf = desk === 'd98' ? '4H' : s.tf === '15m' ? '15m' : String(s.tf || '').toUpperCase(), bars = desk === 'd98' ? D.barsOf(s.sym) : D.barsOf(s.tf, s.sym), px = priceOf(s.sym) || (D.nowOf && D.nowOf(s.sym) ? D.nowOf(s.sym).px : null);
    const nm = { XAUUSD: 'Gold', XAGUSD: 'Silver', XPTUSD: 'Platinum', XPDUSD: 'Palladium', USOIL: 'WTI Oil', UKOIL: 'Brent Oil', BTCUSD: 'Bitcoin', ETHUSD: 'Ethereum', SOLUSD: 'Solana' }[s.sym] || (a && a.name) || s.sym;
    const v = O98C.build(t, bars, { dp: a ? a.dp : s.dp, tf, now: t.end ? null : px, name: nm, desk: desk === 'c98' ? 'Obsidian 98 · BTC · ETH' : desk === 'm98' ? 'Obsidian 98 · ' + (/OIL/.test(s.sym) ? 'Oil' : 'Metals') : 'Obsidian 98 · 4 agents' });
    v.id = id; v.deskK = desk; O98CC.set(ck, { at: Date.now(), v }); if (O98CC.size > 200) O98CC.delete(O98CC.keys().next().value); return v; } catch (e) { console.error('[o98card]', e.message); return { error: 'card not ready: ' + e.message }; } }
/* v2.0.40 🎯 98-ENHANCED: every ⚡ Prime · 🏆 Super · 🏦 Wall Street · 📒 Forming · 🎯 Sniper X 90 signal also gets a 98 version (¼ T1 · ¼ T2 · ½ T3) → 📒 Forming, phone, cTrader; scored per engine in 🧪 OBSIDIAN 98 LAB */
function e98Hook(src, x) { try { if (E98) E98.add(src, x); } catch (e) { } }
function e98Event(k, t) { try { const a = BY[t.sym], dp = a ? a.dp : t.dp != null ? t.dp : 5, f = v => v == null ? '—' : (+v).toFixed(dp), ref = 'E98:' + t.id, E = (E98 && E98.ENG[t.src]) || {}, lab = '🖤 Obsidian 98 · ' + t.eng, s = { id: t.id, side: t.d, sym: t.sym, sl: t.sl, p1: t.p1, lock: t.lock, tp: t.tp, t3: t.t3, inForm: t.inForm, ctId: t.ctId },
      eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['alerts'])])];
    if (k === 'open') { const how = `${how98(s, f)} ⚠️ The stop is wide: size it from the stop (max 1% of your account).`;
      const r = a ? FL.extOpen({ src: 'E98', ref, rule: 'E98-' + t.src, label: lab, sym: t.sym, d: t.d, entry: t.entry, sl: t.sl, tp: t.t3, dp, why: `98 version of a ${t.eng} signal${t.from && t.from.why ? ' · ' + t.from.why : ''}`, noCT: !E98.ctOn(), ownLane: true, stack: true, ts: Date.now() + 40 * 864e5, plan: plan98(s), exitTxt: how }) : null;
      t.inForm = !!r; if (!r) p98To({ tag: 'dart', go: E.go || 'forming', p: 3, id: 'e98-' + t.id + '-open', sym: t.sym, title: `${lab} · ${t.d > 0 ? '🟢 BUY' : '🔴 SELL'} NOW ${t.sym} @ ${f(t.entry)}`, body: how }, eps, owner.topic).catch(() => {}); return; }
    if (k === 'tp1') { rvWin(s); if (!t.inForm) return; const r = FL.extPart(ref, t.p1, 0.25, t.lock, `✂️ ¼ closed at ${f(t.p1)} · 🔒 stop now ${f(t.lock)} · ${rest98(s, f)}`);
      if (r) { ct98Part(r, t.lock); Push.sendAll({ fsig: true, id: r.id + '-p', sym: t.sym, dir: r.side, exit: false, title: `✂️ FORMING ${r.side} ${t.sym} · ${lab} · close ¼ now`, body: `T1 ${f(t.p1)} reached. Close ¼ and move the stop on the rest to ${f(t.lock)}. ¼ more closes at T2 ${f(t.tp)}, the last ½ runs to T3 ${f(t.t3)}.` }).catch(() => {}); } return; }
    if (k === 'tp2') { if (!t.inForm) return; return tp2_98(s, ref, f, eps, E.go || 'forming', lab); }
    if (k === 'close') { if (!t.inForm) return; const w = /runner stopped/.test(t.why || '') ? 'break-even+ stop · ¼ + ¼ banked earlier' : /T3/.test(t.why || '') ? 'target' : /time/.test(t.why || '') ? 'time stop' : /lock/.test(t.why || '') ? 'break-even+ stop · ¼ banked earlier' : 'stop loss'; ct98Close(FL.extClose(ref, t.exit, w), w); }
  } catch (e) { console.error('[E98 ev]', e.message); } }
let E98 = null; try { if (!process.env.E98_OFF) E98 = require('./lib/e98')({ dataDir: DATA, priceOf, costOf: sym => { const a = BY[sym]; return a && a.sprPx != null && isFinite(a.sprPx) ? a.sprPx : 0; }, event: () => { }, log: m => console.log(m) }); }   /* v2.0.42 owner: "If you can't make it unique remove the engine from the other folders and return it back the way they are" → 98 versions are private paper rows for the owner's 🧪 lab only: no 📒 Forming, no push, no cTrader, nothing in the folders */ catch (e) { console.error('[E98] off:', e.message); E98 = null; }
let N90 = null; try { if (!process.env.N90_OFF) { N90 = require('./n90/desk')({ dataDir: DATA, feeds: F, log: m => console.log(m), notify: n90Notify }); N90.start(); console.log('[N90] 🎯 90 LAB started (22 setups · 16 markets · paper only · hourly)'); } } catch (e) { console.error('[N90] off:', e.message); N90 = null; }
function labSignal(k, s, R) {   /* v1.9.90 owner Nov 24 "Let it have signal and forming" → "All": 🗽 Fed day + 🗓 Monthly open → ⏳ heads-up to every phone · open → 📒 Forming (every phone + auto-trade) */
  try { const a = BY[s.sym], dp = a ? a.dp : (s.dp || 5), f = v => (+v).toFixed(dp), rn = (R && R.name) || s.rule, side = s.side > 0 ? '🟢 BUY' : '🔴 SELL';
    if (k === 'forming') { Push.sendAll({ fsig: true, id: 'lab-' + s.id + '-f', sym: s.sym, title: `⏳ FORMING · ${rn} · ${s.rule === 'FED' ? '🟢 BUY XAUUSD + EURUSD' : side + ' ' + s.sym}`, body: `${s.txt} · not a signal yet: wait for the 📒 FORMING SIGNAL alert` }).catch(() => {}); return null; }
    if (k === 'open') { const t = FL.extOpen({ src: 'LAB', ref: 'LAB:' + s.id, rule: s.rule, label: rn, sym: s.sym, d: s.side, entry: s.entry, sl: s.sl, tp: s.tp, dp, why: s.why, exitTxt: s.tp == null ? EXIT_TXT[s.rule] || 'by the rule' : null });
      if (!t) Push.sendAll({ fsig: true, id: 'lab-' + s.id + '-o', sym: s.sym, title: `📡 ${rn} · ${side} ${s.sym}`, body: `🕒 ${watHM(Date.now())} WAT · Entry ${f(s.entry)} · ⛔ SL ${f(s.sl)} · ` + (s.tp != null ? `🎯 TP ${f(s.tp)}` : `exit: ${EXIT_TXT[s.rule] || 'by the rule'}`) + `\n${s.why} · not auto-traded (this market already has a Forming trade, or the lane is paused)` }).catch(() => {});
      return t; }
    if (k === 'close') { const t = FL.extClose('LAB:' + s.id, s.exit, s.why2 || 'closed'); if (t) { if (!/stop loss|target/i.test(s.why2 || '')) CT.extClose(t.id, s.why2 || 'rule exit').catch(() => {}); }
      else if (!s.form && s.del) Push.sendAll({ fsig: true, id: 'lab-' + s.id + '-x', sym: s.sym, title: `🗑 ${rn} · ${s.sym} signal removed (exit rule)`, body: `${s.why2 || ''} at ${f(s.exit)} · close it now if you are in · deleted, not counted` }).catch(() => {});
      else if (!s.form) Push.sendAll({ fsig: true, id: 'lab-' + s.id + '-x', sym: s.sym, title: `${s.r >= 0 ? '✅' : '❌'} ${rn} · ${s.sym} closed ${s.r >= 0 ? '+' : ''}${(+s.r || 0).toFixed(2)}R`, body: `${s.why2 || ''} · exit ${f(s.exit)}` }).catch(() => {}); }
  } catch (e) { console.error('[LAB signal]', e.message); } return null; }
try { if (process.env.LAB_OFF !== '1') { LAB = require('./wslab/desk')({ dataDir: DATA, data: WS_DATA, onSignal: labSignal, signals: process.env.LAB_SIG !== '0', syms: MARKETS.map(m => m.sym), moSyms: MARKETS.filter(m => m.cls !== 'synthetic').map(m => m.sym), log: m => console.log(m) });   /* v1.9.87 🧪 Real Desks lab (owner only, paper, never a signal) */
  setTimeout(() => { try { LAB.start(); } catch (e) { console.error('[LAB]', e.message); } }, +process.env.LAB_DELAY_MS || (PRIME_LITE ? 16 : 3) * 60e3).unref?.(); } } catch (e) { console.error('[LAB] not started', e.message); }
function ctSuper(k, s, p) {   /* v1.9.92 owner Nov 24 "Fix everything": 🏆 Super → owner cTrader (own switch 'superOn'). Copies the FIRST plan (🚀 MAX when present); the broker stop follows Super's lock / trail; time stop + rule exits close it. */
  try { if (!CT || !s) return; const q = (s.plans || [])[0], id = 'su-' + s.id; if (!q) return;
    if (k === 'signal') { const a = BY[s.sym]; if (a) CT.onSignal({ px: 'SUPER', id, sym: s.sym, side: s.d > 0 ? 'BUY' : 'SELL', d: s.d, grade: 'SUPER', t: s.at || Date.now(), entry: q.entry, sl: q.sl, tps: [q.tp], ts: (s.at || Date.now()) + 10 * 864e5, prime: null }, a).catch(() => {}); }
    else if ((k === 'lock' || k === 'stop') && p && p.k === q.k) CT.superSL(id, p.sl).catch(() => {});
    else if (k === 'pclose' && p && p.k === q.k && !/target/i.test(p.why || '')) CT.pxClose(id, 'Super exit: ' + String(p.why || '').replace(/[^\w +().:-]/g, '').trim()).catch(() => {});
  } catch (e) { console.error('[ct super]', e.message); } }
const SUPER = require('./lib/super')({ load, save, S, isdOne, priceOf, log: m => console.log(m), suite: SUITE,
  markets: () => ON().filter(a => a.cls !== 'synthetic' && a.src !== 'deriv' && S[a.sym] && S[a.sym].snap),
  calendar: () => news.calendar || [], forming: () => formingPayload(), plusList: () => (PLUS._st && PLUS._st.list) || [], edgeList: () => EDGE._st.trades || [],
  px2: () => PX2.payload(true), wyw: () => WYW.payload(false), money: sym => isdMoney(sym),
  costOf: sym => { const a = BY[sym]; return a && a.sprPx != null && isFinite(a.sprPx) ? a.sprPx * 1.3 : 0; },
  send: (k, s, p) => { ctSuper(k, s, p); try { const f = v => (+v).toFixed(s.dp), buy = s.d > 0, el = s.tier === 'ELITE', nm = q => q.k === 'MAX' ? '🚀 MAX' : q.k === 'HTF' ? '🔭 HTF' : '🛡 LOCK';
    let title, body;
    if (k === 'signal') { e98Hook('SUPER', { id: s.id, sym: s.sym, d: s.d, entry: s.entry, sl: s.sl, tp: s.tp, dp: s.dp }); title = `🏆 SUPER SIGNAL${el ? ' 👑' : ''} · ${buy ? '🟢 BUY' : '🔴 SELL'} ${s.sym} · ${s.plans.map(nm).join(' + ')}`;
      body = `🕒 Released ${watHM(s.at)} WAT · entry ${f(s.plans[0].entry)} (market now)\n` + s.plans.map(q => `${nm(q)}: ⛔ SL ${f(q.sl)} · 🎯 TP ${f(q.tp)} (${q.tpR}R) · stop moves into profit at +${q.lockAt}R`).join('\n') + (s.htf ? `\n🔭 Higher timeframe: Weekly ${s.htf.st.w === s.d ? '✓' : '✗'} · Daily ${s.htf.st.d === s.d ? '✓' : '✗'} · 4H ${s.htf.st.h4 === s.d ? '✓' : '✗'} · ADX ${s.htf.adx}` : '') + (s.wy ? `\n🧠 Wyckoff Suite: ${s.wy.decision} · ${String(s.wy.reason).slice(0, 60)}` : '') + `\nFrom ${s.src === 'F' ? '📒 Forming' : '💎 Plus'} Q${s.q} + every Super check passed. You get an alert when the stop is locked into profit.`; }
    else if (k === 'lock') { title = `🔒 SUPER ${nm(p)} ${s.sym}: stop moved into PROFIT`; body = `New stop ${f(p.sl)} (+${p.lockTo}R). Move your stop loss now — from here this trade keeps a small profit even if price turns.${p.k === 'MAX' ? ' From +1R the stop trails 1R behind the best price.' : ''}`; }
    else if (k === 'pclose') { title = `${p.R > 0 ? '✅' : '❌'} SUPER ${nm(p)} ${s.side} ${s.sym} · ${p.why} · ${p.R >= 0 ? '+' : ''}${(+p.R).toFixed(2)}R`; body = `Closed at ${f(p.exit)}. Every Super result is counted in the record.`; }
    else return;
    const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['super', 'alerts'])])];
    Push.sendTo({ super: true, go: 'super', tag: 'trophy', p: k === 'signal' ? 5 : 4, id: s.id + '-' + k + (p ? p.k : ''), sym: s.sym, title, body }, eps, owner.topic).catch(() => {}); say('SUPER', title, s.sym, k === 'pclose' && p.R <= 0 ? 'warn' : 'ok');
    if (k === 'signal' && s.mxp && s.mxp.ok) { const mq = s.plans.find(q => q.k === 'MAX'); if (mq) Push.sendOwner({ edge: true, go: 'super', tag: 'maxp', p: 4, id: s.id + '-maxp', sym: s.sym, title: `🧪 🚀 MAX+ owner TEST · ${buy ? '🟢 BUY' : '🔴 SELL'} ${s.sym}`, body: `${s.mxp.info}. Same 🚀 MAX plan: ⛔ SL ${f(mq.sl)} · 🎯 TP ${f(mq.tp)}. TradingView scout test: 152 trades · 72% · PF 3.21 (MAX alone PF 1.63). Owner test only · not sent to members · never auto-traded.\n🕒 ${watHM(Date.now())} WAT` }, owner.endpoints || [], owner.topic || null).catch(() => {}); }   /* v1.9.58 */
    } catch (e) { console.error('[super push]', e.message); } },
  ai: async s => { const q = `A 🏆 SUPER SIGNAL just fired: ${s.side} ${s.sym} entry ${s.plans[0].entry} plans ${s.plans.map(q => q.k + ' SL ' + q.sl + ' TP ' + q.tp).join(' / ')} (from ${s.src === 'F' ? 'Forming' : 'Plus'} Q${s.q}). Checks: ${(s.chk || []).concat(s.el || []).map(c => c.l + ' ' + (c.ok ? 'yes' : 'no') + ' (' + c.txt + ')').join('; ')}. In 2 short plain-English sentences: the main reason it can work and the main risk. No guarantees, no hype.`;
    const r = await COUNCIL.ask(SAI_SYS, q, false); return r && r.answer ? r.answer.name + ': ' + r.answer.text : null; } });
if (process.env.SUPER_OFF) { SUPER.onSignal = () => {}; console.log('[SUPER] 🏆 Super Signal is OFF (SUPER_OFF set)'); }   /* v2.0.25 */
else { setInterval(() => { try { SUPER.boardStep(); } catch (e) { } }, PRIME_LITE ? 60e3 : 20e3).unref?.();
setInterval(() => { try { SUPER.track(); } catch (e) { console.error('[super track]', e.message); } }, 60e3).unref?.(); }
// v1.9.48 🛰 JARVIS WATCH — every open signal and building Forming plan, checked by itself every 2 minutes
const WATCH = require('./lib/watch')({ load, save, isdOne, priceOf, BY, ai: (x, w) => saiWatchAi(x, w), calendar: () => news.calendar || [], sendOwner: x => { try { if (x && typeof x.body === 'string' && !/🕒/.test(x.body)) x.body += '\n🕒 ' + watHM(Date.now()) + ' WAT'; Push.sendOwner(x, owner.endpoints || [], owner.topic || null).then(r => console.log('[push] PX2/WATCH ' + (x.title || '').slice(0, 60) + ' → phones ' + r.push + '/' + r.phones + ' · ntfy ' + r.ntfy)).catch(e => console.error('[px2 push]', e.message)); } catch (e) { } }   /* v1.9.52d: was sent with no phones and no topic */, log: m => console.log(m),
  items: () => { const L = [], now = Date.now();
    try { for (const t of SUITE.openIdeas()) if (t.st === 'open') L.push({ key: 'U:' + t.id, kind: 'WYCKOFF SUITE (paper)', sym: t.sym, d: t.d, entry: t.entry, sl: t.sl, tp: t.tp, open: true, pub: false }); } catch (e) { }   /* v1.9.57 */
    try { for (const t of WYW.openTrades()) L.push({ key: 'W:' + t.id, kind: 'SPRING II (Wyckoff)' + (t.vpOk ? ' 📊 VP ✓' : ''), sym: t.sym, d: t.d, entry: t.entry, sl: t.sl, tp: t.tp, open: true, pub: false }); } catch (e) { }   /* v1.9.53d Jarvis Watch guards the Spring II trades */
    try { for (const s of signals) if (!s.bt && isOpen(s)) L.push({ key: 'S:' + (s.id || s.sym + s.t), kind: 'PRIME SIGNAL', sym: s.sym, d: s.d, entry: s.entry, sl: s.sl, tp: s.tps ? s.tps[0] : null, open: true, pub: true }); } catch (e) { }
    try { for (const t of (FL._L().paper || [])) { if (!t.pub) continue; if (!t.end) L.push({ key: 'F:' + t.id, kind: 'FORMING SIGNAL', sym: t.sym, d: t.d, entry: t.entry, sl: t.sl, tp: t.tp, open: true, pub: true }); else if (t.R != null) WATCH.recResult('F:' + t.id, t.R); } } catch (e) { }
    try { for (const t of (EDGE._st.trades || [])) { if (t.test) continue; if (t.st === 'open') L.push({ key: 'E:' + t.id, kind: 'PRIME X ' + (t.type === 'LONE' ? 'LONE GAP' : 'DAILY FADE'), sym: t.sym, d: t.d, entry: t.entry, sl: t.slNow || t.sl, tp: t.tp || null, open: true, pub: false }); else if (t.r != null) WATCH.recResult('E:' + t.id, t.r); } } catch (e) { }
    try { for (const x of (PLUS._st.list || [])) { if (x.status === 'OPEN') L.push({ key: 'P:' + x.id, kind: 'PRIME X PLUS', sym: x.sym, d: x.d, entry: x.entry, sl: x.sl, tp: x.tp, open: true, pub: false }); else if (x.r != null) WATCH.recResult('P:' + x.id, x.r); } } catch (e) { }
    try { for (const m of (formingPayload().markets || [])) { const f = m.f, pl = f && f.plan; if (!f || !pl || !f.d || ['closed', 'off', 'go'].includes(f.stage)) continue; const pct = +(f.pct || pl.progress || 0); if (pct < 50) continue;
        L.push({ key: 'FP:' + m.sym + '|' + f.d, kind: 'FORMING PLAN', sym: m.sym, d: f.d, entry: +pl.entry, sl: +pl.sl, tp: pl.tps && pl.tps[0] != null ? +pl.tps[0] : null, open: false, pct, pub: true }); } } catch (e) { }
    return L; } });
WATCH.start(); PX2.setWatch(x => WATCH.check(x, Date.now()));
// the Super AI explains every grade change by itself
const saiWatchAi = async (x, w) => { const q = `🛰 JARVIS WATCH graded this ${x.kind} ${w.lvl.toUpperCase()}: ${x.d > 0 ? 'BUY' : 'SELL'} ${x.sym}${x.entry != null ? ' entry ' + x.entry : ''}${x.sl != null ? ' SL ' + x.sl : ''}${x.tp != null ? ' TP ' + x.tp : ''}${x.pct ? ' (plan ' + x.pct + '% built)' : ''}.\nFactors found in the live data:\n${w.F.map(f => '- [' + f.lvl + '] ' + f.t).join('\n')}\nIn under 80 words: what these mean for it, what to watch next, and the options (never order to close or open).\n\nLIVE DATA:\n${px2AiCtx(x.sym, 'owner', true)}`;
  const r = await COUNCIL.ask(SAI_SYS, q, false); return r.answer.name + ': ' + r.answer.text; };
// 🧠 automatic Super AI briefing every hour (no button needed) — member-safe data, shown to everyone with PRIME X II
async function saiBrief() { try { saiWarm(); const q = 'Write the hourly JARVIS BRIEFING. 1) The 3 best opportunities across ALL markets right now (A/B zones with price at them, Wyckoff Phase C/D, Forming signals and plans), each with side, level to watch, why, and what cancels it. 2) The biggest risk in the next hours (news, crowded trades). Short.';
    const r = await COUNCIL.ask(SAI_SYS, `${q}\n\nLIVE DATA:\n${px2AiCtx('XAUUSD', 'member', false)}`, false); SAI.brief = { at: Date.now(), by: r.answer.name, model: r.answer.model, text: r.answer.text }; save('sai-brief.json', SAI.brief); } catch (e) { SAI.briefErr = String(e.message || e).slice(0, 120); } }
SAI.brief = load('sai-brief.json', null); setTimeout(() => { saiBrief(); setInterval(saiBrief, 60 * 60e3).unref?.(); }, 7 * 60e3).unref?.();
/* v1.9.49 🏆 PRIME X II BEST SET-UPS — built by itself from the 3 PRIME X II rules that passed the deep test (owner: "best set-ups should automatically display as cards") */
const SU = { c: {} };
/* v1.9.52e 🕒 RELEASE TIME for every Forming card: the plan's own formed time when it has one, else the first time it was seen (kept on disk) */
const REL = load('forming-rel.json', {}); let relSv = null;
function relAt(k, fa) { const now = Date.now(); let r = REL[k]; if (!r || now - r.s > 30 * 60e3) r = REL[k] = { t: now, s: now }; r.s = now;
  if (!relSv) relSv = setTimeout(() => { relSv = null; const n2 = Date.now(); for (const x in REL) if (n2 - REL[x].s > 864e5) delete REL[x]; save('forming-rel.json', REL); }, 60e3);
  return Number.isFinite(+fa) && +fa > 0 && +fa <= now ? +fa : r.t; }
function relEdge(p) { try { if (p && p.forming) { (p.forming.daily || []).forEach(x => { x.rel = relAt('DF:' + x.sym + '|' + x.type, null); }); (p.forming.plus || []).forEach(x => { x.rel = relAt('PF:' + x.sym + '|' + x.d, x.formedAt); }); } } catch (e) { } return p; }
{ const fp0 = formingPayload; formingPayload = function () { const p = fp0.apply(this, arguments); try { for (const m of (p && p.markets) || []) { const f = m.f; if (f && f.d && !['closed', 'off'].includes(f.stage) && !m.mlock) m.rel = relAt('FM:' + m.sym + '|' + f.d, f.plan && f.plan.formedAt); } } catch (e) { } return p; }; }   /* v1.9.52e every Forming row gets its release time */
const watHM = t => new Date(t).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const PX2R = {};   /* v1.9.52z /api/px2 answer cached 8 s per access level (owner / PRO member / member) */
function px2Resp(req, mk) { const own = req.who === 'owner'; let ck = own ? 'o' : 'm'; try { if (!own) { const m = memOf(req); ck = m && MB.has(m, 'edge') ? 'e' : 'm'; } } catch (e) { }
  const c = PX2R[ck], now = Date.now(); if (c && now - c.at < 8e3) return c.v; const v = mk(); PX2R[ck] = { at: now, v }; return v; }
function px2Setups(req) {
  const own = req.who === 'owner'; let canEdge = own; try { if (!own) { const m = memOf(req); canEdge = !!(m && MB.has(m, 'edge')); } } catch (e) { canEdge = false; }
  const ck = own ? 'o' : canEdge ? 'e' : 'm', now = Date.now(); if (SU.c[ck] && now - SU.c[ck].at < 30e3) return SU.c[ck];
  const out = [], dpOf = s2 => BY[s2] ? BY[s2].dp : 5;
  const t5 = (sym, d) => { try { const d1 = S[sym] && S[sym].d1; if (!d1) return null; const Bq = d1.filter(b => b.t + 864e5 <= now); if (Bq.length < 200) return null; const sm = n => Bq.slice(-n).reduce((a, b) => a + b.c, 0) / n; return (sm(50) - sm(200)) * d > 0; } catch (e) { return null; } };
  const add = (x, checks) => { let w = null; try { w = WATCH.check({ sym: x.sym, d: x.d, entry: x.entry, sl: x.sl, tp: x.tp, open: false }, now); } catch (e) { w = null; }
    const iiOk = checks.filter(c => c[2]).every(c => c[1]);
    out.push({ ...x, rel: relAt(x.key, x.formedAt), dp: dpOf(x.sym), now: priceOf(x.sym), checks: checks.map(c => [c[0], !!c[1]]), iiOk, done: Math.round(100 * checks.filter(c => c[1]).length / checks.length), lvl: w ? w.lvl : null, score: w ? w.score : null, F: w ? w.F : [] }); };
  let FM = []; try { FM = formingPayload().markets || []; } catch (e) { FM = []; }
  try { for (const m of FM) { const f = m.f, pl = f && f.plan; if (!f || !pl || !f.d || ['closed', 'off', 'go'].includes(f.stage) || !(+pl.entry) || !(+pl.sl)) continue; const pct = Math.round(+(f.pct || pl.progress || 0)); if (pct < 40) continue;
      const inf = PX2.info(m.sym, pl.d || f.d, 'H4'), zOk = !!(inf.z && /^A|^B/.test(inf.z.grade));
      let fc = null; try { fc = fullCheck({ sym: m.sym, d: pl.d || f.d, fam: pl.fam || f.best, entry: +pl.entry }, f); } catch (e) { fc = null; }   /* v1.9.52l ⭐ = FULL CHECK */
      const agMiss = fc ? fc.chk.slice(0, -2).filter(c => !c[1]).map(c => c[0]) : ['full check not read'];
      add({ lane: 'strong', key: 'FP:' + m.sym + '|' + (pl.d || f.d), sym: m.sym, d: pl.d || f.d, flip: pl.flip || null, lockUntil: pl.lockUntil || null, formedAt: pl.formedAt || null, entry: +pl.entry, sl: +pl.sl, tp: pl.tps && pl.tps[0] != null ? +pl.tps[0] : null, pct, z: inf.z, w: inf.w },
        [['📒 Forming plan ' + pct + '% built', pct >= 100, false], ['✅ Full check · every agent passes' + (agMiss.length ? ' (missing: ' + agMiss.join(', ') + ')' : ''), !agMiss.length, true], ['🏦 4H A/B zone with it' + (inf.z ? ' · ' + inf.z.grade + ' ' + inf.z.score : ' (none yet)'), zOk, true], ['🎯 Proven market (1 of 7)', FC_MKTS.has(m.sym), true]]); } } catch (e) { }
  if (canEdge) {
    try { for (const f of (PLUS.forming(FM) || [])) { if (!f || !f.sym || !f.d) continue; const inf = PX2.info(f.sym, f.d, 'D'), t2 = t5(f.sym, f.d);
        const fmr = FM.find(r0 => r0.sym === f.sym), fpl = fmr && fmr.f && fmr.f.plan; add({ lane: 'plus', key: 'PF:' + f.sym + '|' + f.d, sym: f.sym, d: f.d, flip: fpl && fpl.d === f.d ? fpl.flip || null : null, lockUntil: fpl ? fpl.lockUntil || null : null, formedAt: f.formedAt || (fpl && fpl.d === f.d ? fpl.formedAt : null) || null, entry: f.entry, sl: f.sl, tp: f.tp, pct: f.pct, lots: f.lots != null ? f.lots : null, miss: f.miss || [], z: inf.z, w: inf.w },
          [['💎 Plus checklist ' + f.pct + '%', f.pct >= 100, false], ['🏦 Daily S&D zone with it' + (inf.z ? ' · ' + inf.z.grade + ' ' + inf.z.score : ''), !!inf.z, true], ['🧲 Wyckoff not against', !inf.wa, true], ['📈 Daily 50/200 trend agrees', t2, true]]); } } catch (e) { }
    try { for (const f of (EDGE.forming(priceOf) || [])) { if (!f || (f.test && !own)) continue; const t2 = t5(f.sym, f.d), inf = PX2.info(f.sym, f.d, 'D');
        add({ lane: 'daily', key: 'DF:' + f.sym + '|' + f.type, src: f.type, sym: f.sym, d: f.d, entry: f.entry, sl: f.sl, tp: f.tp != null ? f.tp : null, t1: f.t1 != null ? f.t1 : null, edge: f.edge || null, pct: f.pct, ready: !!f.ready, closeAt: f.closeAt || null, lots: f.lots != null ? f.lots : null, z: inf.z, w: inf.w },
          [[(f.type === 'LONE' ? '🧲 Lone Gap' : '↩ Daily Fade') + (f.ready ? ' ready' : ' building ' + f.pct + '%'), !!f.ready, false], ['📈 Daily 50/200 trend agrees', t2, true]]); } } catch (e) { }
  }
  out.sort((a, b) => (+b.iiOk - +a.iiOk) || (+(a.lvl === 'red') - +(b.lvl === 'red')) || (b.done - a.done) || ((b.pct || 0) - (a.pct || 0)) || ((b.score || 0) - (a.score || 0)));
  return (SU.c[ck] = { at: now, list: out.slice(0, 12), n: out.length, ok: out.filter(x => x.iiOk && x.lvl !== 'red').length });
}
async function saiRoute(req, res, who) {
  const b = await readBody(req), op = String(b.op || 'ask'), deep = !!b.deep, sym = String(b.sym || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  const m = who === 'member' ? memOf(req) : null, uk = m ? m.id : 'owner', day = new Date(Date.now() + 3600e3).toISOString().slice(0, 10);
  const u = SAI.used[uk] && SAI.used[uk].d === day ? SAI.used[uk] : (SAI.used[uk] = { d: day, n: 0 });
  if (who !== 'owner' && u.n >= 25) return send(res, 429, { error: 'You used today\'s 25 Super AI questions. More tomorrow.' });
  let q = String(b.q || '').trim().slice(0, 1500);
  if (op === 'analyse') q = `Full institutional analysis of ${sym}: Daily → H4 → H1 story, the zones that matter, the Wyckoff phase, where smart money is likely positioned, then a BUY plan and a SELL plan written as IF/THEN with the levels from the data, and which one the data favours and why. Mention any PRIME X / PRIME X II signal on it.`;
  else if (op === 'best') q = 'Scan everything in the data across ALL markets: rank the 3 best opportunities right now (PRIME X II signals first, then PRIME X trades, then A/B zones with price at them and Wyckoff Phase C/D). For each: market, side, the level to watch, why, and what would cancel it.';
  else if (!q) return send(res, 400, { error: 'Type your question first' });
  if (op === 'best' || /all markets|best|scan|every market/i.test(q)) saiWarm();
  const ck = op + '|' + sym + '|' + deep + '|' + who; if (op !== 'ask' && SAI.cache[ck] && Date.now() - SAI.cache[ck].at < 5 * 60e3) return send(res, 200, { ...SAI.cache[ck].v, cached: true });
  try { u.n++; const t0 = Date.now(); const r = await COUNCIL.ask(SAI_SYS, `${q}\n\nLIVE DATA:\n${px2AiCtx(sym || 'XAUUSD', who, who === 'owner' || !!(m && MB.has(m, 'edge')))}`, deep);
    const v = { ok: true, mode: r.mode, by: r.answer.name, model: r.answer.model, text: r.answer.text, views: (r.views || []).map(x => ({ name: x.name, model: x.model, ms: x.ms })), ms: Date.now() - t0, left: who === 'owner' ? null : 25 - u.n };
    if (op !== 'ask') SAI.cache[ck] = { at: Date.now(), v }; return send(res, 200, v);
  } catch (e) { u.n = Math.max(0, u.n - 1); return send(res, 502, { error: 'The AIs are busy (' + String(e.message || e).slice(0, 90) + '). Try again in a minute. Adding free keys in the owner panel makes Super AI much faster.' }); }
}
// v1.9.25 💠 → Signal board (owner: "send one signal per day from my edge to signal board on prime · mine"): the single best PRIME X signal per
/* v2.0.15 📂 LIVE AUTO-BENCH: every 10 minutes, any folder rule × instrument that is net losing live after 3+ closed trades is removed from its folder (lib/strong.js) */
function liveBenchRun() { if (!STRONG || !STRONG.liveBench) return; try { const C = d => { try { return d ? d._S().closed || [] : []; } catch (e) { return []; } };
  const before = Object.keys(STRONG.LB).length, r = STRONG.liveBench({ WS: C(WSD), OB: C(OBD), FVG: C(FVGX), SN: C(SNP), LIQ: C(LIQ) });
  for (const x of r.slice(before)) say('SYS', `📂 auto-bench: ${x.eng} ${x.rule === 'all' ? '' : x.rule + ' '}${x.sym} removed from its folder — net ${x.r}R after ${x.n} live trades`, null, 'warn'); } catch (e) { console.error('[BENCH]', e.message); } }
setTimeout(liveBenchRun, 20e3); setInterval(liveBenchRun, 10 * 60e3);
// trading day (NY 17:00 → 17:00, the Daily candle). Order: 🧲 Lone Gap ⭐ STRONG → Lone Gap → the best 💎 Plus (highest quality). Daily Fade is never
// picked (≈0R in the test). Picked 40 min into the day (after the Daily scan) or later when the first one opens; once picked it is never swapped. OWNER ONLY.
const EB = load('edge-board.json', { picks: [] }); if (!Array.isArray(EB.picks)) EB.picks = [];
const ebFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }), tday = t => ebFmt.format(new Date(t + 7 * 3600e3));
function edgeBoard() { try {
  const now = Date.now(), day = tday(now); if (EB.picks.some(p => p.day === day) || tday(now - 40 * 60e3) !== day) return;
  const C = [];
  for (const t of EDGE._st.trades) if (t.type === 'LONE' && t.st === 'open' && tday(t.fillT || t.t) === day) C.push({ src: 'LONE', id: t.id, sym: t.sym, d: t.d, t: t.fillT || t.t, entry: t.entry, sl: t.sl, tp: t.t1 || null, edge: t.edge || null, strong: !!t.strong, lots: t.lots, rank: t.strong ? 3 : 2, q: null });
  for (const x of PLUS._st.list || []) if (x.status === 'OPEN' && tday(x.t) === day && now - x.t < 3 * 3600e3) C.push({ src: 'PLUS', id: x.id, sym: x.sym, d: x.d, t: x.t, entry: x.entry, sl: x.sl, tp: x.tp, lots: x.lots, rank: 1, q: x.pq != null ? x.pq : x.q != null ? x.q : null, fam: x.fam || null });
  C.sort((a, b) => (b.rank - a.rank) || ((b.q || 0) - (a.q || 0)) || (a.t - b.t)); const p = C[0]; if (!p) return;
  const pick = { day, at: now, dp: (BY[p.sym] || {}).dp || 5, ...p }; delete pick.rank; EB.picks.push(pick); if (EB.picks.length > 60) EB.picks.splice(0, EB.picks.length - 60); save('edge-board.json', EB);
  say('SYS', `💠 PRIME X best of the day → Signal board (owner): ${p.sym} ${p.d > 0 ? 'BUY' : 'SELL'} · ${p.src === 'LONE' ? 'Lone Gap' + (p.strong ? ' ⭐' : '') : 'Plus'}`, p.sym, 'ok');
  Push.sendOwner({ id: 'eb-' + day, title: `💠 TODAY'S BEST · ${p.d > 0 ? '🟢 BUY' : '🔴 SELL'} ${p.sym} · ${p.src === 'LONE' ? '🧲 Lone Gap' + (p.strong ? ' ⭐' : '') : '💎 Plus'}`, body: `Entry ${p.entry} · ⛔ SL ${p.sl}${p.tp ? ' · 🎯 ' + (p.src === 'LONE' ? 'T1 ' : 'TP ') + p.tp : ''}${p.lots ? ' · ' + p.lots + ' lots' : ''}. On your Signal board (only you see it). Watch-only · no auto-trade.`, tag: 'diamond_shape_with_a_dot_inside', p: 4 }, owner.endpoints || [], owner.topic).catch(() => {});
} catch (e) { console.error('edge board', e.message); } }
function ebPayload() { const day = tday(Date.now()); return { day, picks: EB.picks.slice(-15).reverse().map(p => { let st = 'open', r = null;
  if (p.src === 'LONE') { const t = EDGE._st.trades.find(x => x.id === p.id); if (t) { st = t.st; r = t.r != null ? t.r : null; } }
  else { const x = (PLUS._st.list || []).find(y => y.id === p.id); if (x) { st = x.status === 'OPEN' ? 'open' : x.status === 'TP' ? 'win' : x.status === 'SL' ? 'loss' : 'time'; r = x.r != null ? x.r : null; } }
  return { ...p, st, r, now: priceOf(p.sym) }; }) }; }
setTimeout(edgeBoard, 100e3).unref?.(); setInterval(edgeBoard, 5 * 60e3).unref?.();
/* v2.0.65 📲 owner: "Can the notification of my owner panel be in my middle screen … very premium" → "All" + "Outside the app and not drop down".
   The Prime Android app v1.8.7 shows items marked { pop: A|B|C, desk } as a centre card over any app (A Obsidian Seal · B Gold Vault · C Hologram).
   Auto: 🖤 98 → A · 🎯 Sniper X 90 → C · 📒 Forming, 📈 VeloPerps and other owner alerts → B. Owner only; members never get "pop". */
function popOf(e) { try { const P = settings.pop || {}; if (P.on === false && !e.popTest) return null; if (e.chat || e.voiceOnly || (e.test && !e.popTest)) return null;
  const T = String(e.title || ''); if (!T) return null; let st, desk;
  if (e.ann) return { pop: 'A', desk: e.desk || 'SENTINEL FX PRIME' };   /* v2.3.38 📣 owner notices drop as the gold middle-screen card */
  if (/VeloPerps/i.test(T)) { st = 'B'; desk = 'OBSIDIAN 98 · VELOPERPS'; }
  else if (e.o98 || e.p98 || ['d98', 'c98', 'm98'].includes(e.go) || /OBSIDIAN 98/i.test(T)) { st = 'A'; desk = 'OBSIDIAN 98'; }
  else if (e.sniper || e.go === 'sniper' || /SNIPER X/i.test(T)) { st = 'C'; desk = 'SNIPER X 90'; }
  else if (e.fsig || /FORMING/i.test(T)) { st = 'B'; desk = 'FORMING'; }
  else if (e.ownOnly || e.owner) { st = 'B'; desk = (T.split(' · ')[0].replace(/^[^A-Za-z0-9]+/, '').trim().slice(0, 24) || 'OWNER PANEL').toUpperCase(); }
  else return null;
  return { pop: e.popTest || (['A', 'B', 'C'].includes(P.style) ? P.style : st), desk: e.desk || desk }; } catch (err) { return null; } }
const PRIME_BUILD = '2.3.60';   /* v1.9.32 phones reload themselves when this changes */
// Build identity is contractually fixed for this recovery release. Keep the
// asset revision separate so a same-build public repair still reaches browsers
// which cached the old immutable app.js URL.
const PUBLIC_ASSET_REV = 'public-20261022-2';
let ORACLE = null; try { const SN = require('./td/sniper'), RD = require('./oracle/entry'); const OD = require('./ws/data')(MARKETS);   /* the app's own feed: yahoo FX + okx crypto, id-resolved, cached */ ORACLE = RD.create({ markets: MARKETS, candles: OD.candles, detect: SN.detect, atrA: SN.atrA, swingIdx: SN.swingIdx, rules: SN.P, log: m => console.log('[ORACLE] ' + m) }); } catch (e) { console.error('[ORACLE] off:', e.message); }   /* ORACLE analyst */
/* v2.3.31 John · 🔒 MAINTENANCE LOCK. Owner (Dec 21): "lock everyone out on the App until you are done just you will be the only one to
   unlock it create a short code of 2020". While ON, every page shows the lock screen and every API answers 423 — except the build check,
   the Paystack webhook, push wake-ups and plain static files. Code 2020 opens THIS phone only (cookie). 5 wrong tries = 15 min block.
   The server engines, 98 desks, auto-trading and alerts keep running underneath. */
const MLOCK = (() => {
  const FILE = path.join(DATA, 'mlock.json'), CODE = '2020', CK = 'sfx_mlk', fails = new Map();
  let st = { on: false, since: Date.now(), toks: [] }; let _mlHad = false; try { st = Object.assign(st, JSON.parse(fs.readFileSync(FILE, 'utf8'))); _mlHad = true; } catch (e) { } /* v2.3.63 remove Upgrading lock on fresh hosts (owner order Dec26, Railway go-live): the Dec21 forced-lock migrations below now run only on an existing install with a prior mlock.json; a fresh server starts OPEN */
  const save = () => { try { fs.writeFileSync(FILE, JSON.stringify(st)); } catch (e) { } };
  /* v2.3.38 ⏳ John Dec 21: "make a countdown of the app opening by 1.30pm" — the lock lifts by itself at 13:30 Lagos */
  if (_mlHad) {
  if (!st.openSet2112b) { st.openSet2112 = 1; st.openSet2112b = 1; st.on = true; st.openAt = Date.UTC(2026, 11, 21, 13, 0); }
  if (!st.openSet2112c) { st.openSet2112c = 1; st.on = true; st.openAt = Date.UTC(2026, 11, 21, 13, 30); }
  if (!st.openSet2112d) { st.openSet2112d = 1; st.on = true; st.openAt = Date.UTC(2026, 11, 21, 15, 0); }   /* John: "Just make the countdown 4pm" */   /* John: "shift the time to 2.30pm" */   /* John: "Extend the time to 2pm" */
  if (!st.openSet2112e) { st.openSet2112e = 1; st.on = true; st.openAt = Date.UTC(2026, 11, 21, 17, 0); }   /* John: "move the 4pm to 6pm" */
  if (!st.openSet2112f) { st.openSet2112f = 1; st.on = true; st.openAt = Date.UTC(2026, 11, 21, 17, 30); }   /* John: "move it to 6.30pm" */
  /* v2.3.50 🔒 John Dec 21: "lock the viewer just tell them anything until we are done" — viewers locked, the owner's own phone walks through.
     The old 2020 code no longer opens it (subscribers know it); every phone opened before is closed again. Only the owner password opens another phone. */
  if (!st.lockV2112) { st.lockV2112 = 1; st.on = true; st.openAt = null; st.toks = []; st.ownOnly = true; }
  } else { st.openSet2112 = 1; st.openSet2112b = 1; st.openSet2112c = 1; st.openSet2112d = 1; st.openSet2112e = 1; st.openSet2112f = 1; st.lockV2112 = 1; }
  const opened = () => { if (st.on && st.openAt && Date.now() >= st.openAt) { st.on = false; st.since = Date.now(); st.openAt = null; save(); console.log('[MLOCK] ⏳ countdown reached — the app is OPEN'); } };
  setInterval(opened, 5e3).unref();
  save();
  const tokOf = req => { const m = /(?:^|;\s*)sfx_mlk=([a-f0-9]{32})/.exec(req.headers.cookie || ''); return m && st.toks.includes(m[1]) ? m[1] : null; };
  const ipOf = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#000"><title>Sentinel FX Prime · Upgrading</title></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:radial-gradient(80% 60% at 50% 0%,rgba(232,183,44,.22),transparent 60%),#000;color:#f3ead2;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif">
<form id="f" style="width:min(350px,88vw);text-align:center;padding:28px 22px;border-radius:22px;border:1.8px solid #e8b72c;background:linear-gradient(180deg,#0d0b06,#030303);box-shadow:0 0 34px rgba(232,183,44,.3)">
<img src="/o98-goat.jpg" alt="" style="width:120px;height:120px;border-radius:50%;object-fit:cover;border:2px solid rgba(232,183,44,.8);box-shadow:0 0 30px rgba(232,183,44,.45)">
<div style="margin-top:14px;font-weight:900;font-size:11px;letter-spacing:.2em;color:#f2c94c">SENTINEL FX PRIME</div>
<h1 style="margin:8px 0 0;font-size:25px;line-height:1.1;font-weight:900;background:linear-gradient(180deg,#fff6d0,#f2c94c 55%,#b8860b);-webkit-background-clip:text;background-clip:text;color:transparent">🔒 UPGRADING</h1>
<p style="margin:10px 0 18px;color:#cfc4a8;font-size:13.5px;line-height:1.45">We are building something powerful.<br>The app is locked until the upgrade is finished.</p>
<input id="k" autocomplete="off" maxlength="40" placeholder="Access code" style="box-sizing:border-box;width:100%;padding:13px 14px;border-radius:12px;border:1.4px solid #6b5a2a;background:#000;color:#fff;font-size:18px;text-align:center;letter-spacing:.3em">
<button style="margin-top:12px;width:100%;padding:13px;border:0;border-radius:12px;background:linear-gradient(180deg,#fff0b0,#f2c94c 45%,#c4901d);color:#121006;font-weight:900;font-size:15px;letter-spacing:.06em">UNLOCK</button>
<div id="e" style="margin-top:10px;min-height:18px;color:#ff8a8a;font-size:13px;font-weight:700"></div></form>__CD__
<script>document.getElementById('f').onsubmit=function(ev){ev.preventDefault();var e=document.getElementById('e');e.textContent='';fetch('/api/mlock/open',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:document.getElementById('k').value})}).then(function(r){return r.json()}).then(function(j){if(j&&j.ok){location.replace('/')}else{e.textContent=(j&&j.error)||'Wrong code'}}).catch(function(){e.textContent='No connection'})};</script></body></html>`;
  const CDH = at => `<div id="cd" data-at="${at}" style="position:fixed;left:0;right:0;top:0;padding:16px 10px 14px;text-align:center;background:linear-gradient(180deg,rgba(0,0,0,.92),rgba(0,0,0,.6));border-bottom:1.5px solid rgba(232,183,44,.5);box-shadow:0 6px 30px rgba(232,183,44,.18)">
<div style="font-weight:900;font-size:11px;letter-spacing:.24em;color:#f2c94c">⏳ THE APP OPENS AT ${new Date(at).toLocaleTimeString('en-US', { timeZone: 'Africa/Lagos', hour: 'numeric', minute: '2-digit' })}</div>
<div id="cdt" style="margin-top:6px;font:900 40px/1 Georgia,serif;letter-spacing:.06em;background:linear-gradient(180deg,#fff6d0,#f2c94c 55%,#b8860b);-webkit-background-clip:text;background-clip:text;color:transparent">--:--:--</div>
<div style="margin-top:6px;height:3px;border-radius:3px;background:linear-gradient(90deg,#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff)"></div>
<div style="margin-top:6px;font-size:12px;color:#cfc4a8">Obsidian 98 · ⚖️ Anubis · everything is coming back — stay close</div></div>
<script>(function(){var el=document.getElementById('cdt'),at=+document.getElementById('cd').dataset.at;function z(n){return(n<10?'0':'')+n}function t(){var d=Math.max(0,at-Date.now()),s=Math.floor(d/1e3);el.textContent=z(Math.floor(s/3600))+':'+z(Math.floor(s%3600/60))+':'+z(s%60);if(d<=0){el.textContent='OPEN';setTimeout(function(){location.replace('/')},2500);return}setTimeout(t,1000)}t()})();</script>
<style>body{padding-top:150px;box-sizing:border-box}</style>`;
  const OPEN = /^\/(?:api\/build|api\/pay\/hook|api\/push\/|api\/mlock\/|sw\.js$|manifest\.webmanifest$)/;
  const ASSET = /\.(?:js|css|woff2?|png|jpe?g|webp|svg|ico|webmanifest|mp3|ogg|m4a)$/i;
  function gate(req, res, url) {
    const p = url.pathname;
    if (p === '/api/mlock/open' && req.method === 'POST') {
      const ip = ipOf(req), f = fails.get(ip) || { n: 0, until: 0 };
      if (f.until > Date.now()) { send(res, 429, { error: 'Too many wrong codes — wait 15 minutes' }); return true; }
      readBody(req).then(b => {
        const cd = String((b && b.code) || '').trim(); if (st.ownOnly ? !ownerOk(cd) : cd !== CODE) { f.n++; if (f.n >= 5) { f.until = Date.now() + 15 * 60e3; f.n = 0; } fails.set(ip, f); return send(res, 403, { error: 'Wrong code' }); }
        fails.delete(ip); const t = require('crypto').randomBytes(16).toString('hex'); st.toks = st.toks.concat(t).slice(-40); save();
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Set-Cookie': `${CK}=${t}; Path=/; Max-Age=${60 * 86400}; HttpOnly; SameSite=Lax; Secure` }); res.end(JSON.stringify({ ok: true }));
      }).catch(() => send(res, 400, { error: 'bad request' }));
      return true;
    }
    if (p === '/api/mlock/state') { opened(); send(res, 200, { on: st.on, since: st.since, openAt: st.openAt || null, me: !!tokOf(req) }); return true; }
    if (p === '/api/mlock/set' && req.method === 'POST') {   /* lift / re-lock: needs an opened phone AND the code */
      if (!tokOf(req) && !isOwnerReq(req)) { send(res, 403, { error: 'locked' }); return true; }
      if (!isOwnerReq(req)) { send(res, 403, { error: '👑 Only the owner can lock or open the app' }); return true; }   /* v2.3.40 subscribers know 2020 — the switch is the owner's alone */
      readBody(req).then(b => { if (String((b && b.code) || '') !== CODE) return send(res, 403, { error: 'Wrong code' }); st.on = !!b.on; st.since = Date.now(); if (!st.on) { st.toks = []; st.ownOnly = false; } save(); send(res, 200, { ok: true, on: st.on }); }).catch(() => send(res, 400, { error: 'bad request' }));
      return true;
    }
    opened(); if (!st.on || OPEN.test(p) || tokOf(req) || isOwnerReq(req)) return false;   /* 👑 the owner's own phone is never locked out */
    if (req.method === 'GET' && ASSET.test(p) && !p.startsWith('/api/')) return false;
    if (p.startsWith('/api/') || p.startsWith('/gs/')) { send(res, 423, { error: '🔒 Sentinel FX Prime is upgrading — back soon', locked: 'maint' }); return true; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'x-lock-page': '1' }); res.end(PAGE.replace('__CD__', st.openAt && st.openAt > Date.now() ? CDH(st.openAt) : '')); return true;
  }
  return { gate, on: () => st.on };
})();
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/build') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ b: PRIME_BUILD })); }
  if (acceptOwnerEnroll(req, res, url)) return;   /* accept a valid one-use device link even while the public maintenance lock is on */
  if (MLOCK.gate(req, res, url)) return;   /* v2.3.31 🔒 maintenance lock — owner order Dec 21 */
  if (url.pathname === '/api/unlock' && req.method === 'POST') return unlock(req, res);
  if (url.pathname === '/api/reviews' && req.method === 'GET') return send(res, 200, RV.pub());   /* v2.3.12 ⭐ approved real reviews (public, for /join) */
  if (url.pathname === '/join' || url.pathname === '/join/' || url.pathname === '/buy' || url.pathname === '/pay/return' || url.pathname.startsWith('/api/pay/')) return payRoute(req, res, url);   /* v2.0.33 💳 OBSIDIAN 98 (public: no login) */
  if (url.pathname === '/api/ai' && req.method === 'POST') return aiRoute(req, res);
  if (url.pathname.startsWith('/api/lotpro/')) {   /* v2.2.97 John · SENTINEL FX AI scanner & lot calculator (owner + members) */
    const own = isOwnerReq(req), m = own ? null : memOf(req);
    if (!own && !m) return send(res, 403, { error: 'Log in to use the calculator' });
    try {
      if (url.pathname === '/api/lotpro/quote') return send(res, 200, LOTPRO.quote(String(url.searchParams.get('sym') || '').slice(0, 40)));
      if (url.pathname === '/api/lotpro/rates') return send(res, 200, { rates: LOTPRO.rates(), at: Date.now() });
      if (url.pathname === '/api/lotpro/scan' && req.method === 'POST') {
        const who = own ? 'owner' : 'm' + m.id, now = Date.now(), q = (LP_RL.get(who) || []).filter(t => now - t < 3600e3);
        if (!own && q.length >= 40) return send(res, 429, { error: 'Scan limit reached — try again in an hour' });
        q.push(now); LP_RL.set(who, q);
        const b = await readBodyBig(req, 8e6); if (b._tooBig) return send(res, 413, { error: 'Image too big' });
        const img = String(b.img || '').replace(/^data:[^,]+,/, ''); if (img.length < 200) return send(res, 400, { error: 'No image' });
        const mime = /^image\/(png|jpeg|webp)$/.test(b.mime) ? b.mime : 'image/jpeg';
        return send(res, 200, await LOTPRO.scan(img, mime, who));
      }
      if (url.pathname === '/api/lotpro/goat' && req.method === 'POST' && !own && isViewer(m)) {   /* v2.3.39 👁 a viewer's own charts — locked to THEIR account, never mixed with the owner's */
        const who = 'v' + m.id, now = Date.now(), q = (LP_RL.get('g' + who) || []).filter(t => now - t < 3600e3);
        if (q.length >= 20) return send(res, 429, { error: 'Anubis has weighed 20 of your charts this hour — rest a little and try again' });
        q.push(now); LP_RL.set('g' + who, q);
        const b = await readBodyBig(req, 9e6); if (b._tooBig) return send(res, 413, { error: 'Charts too big — try smaller screenshots' });
        b.did = who; return send(res, 200, await GOAT.scan(b));
      }
      if (url.pathname === '/api/lotpro/goat' && req.method === 'POST') {   /* v2.3.29 🐐 GOAT scan — owner only */
        if (!own) return send(res, 403, { error: 'The GOAT scan is owner-only' });
        const b = await readBodyBig(req, 9e6); if (b._tooBig) return send(res, 413, { error: 'Charts too big — try smaller screenshots' });
        b.did = anbBy(b.did, req); return send(res, 200, await GOAT.scan(b));
      }
      if (url.pathname === '/api/lotpro/goathist' && !own && isViewer(m)) return send(res, 200, GOAT.histAll('v' + m.id));   /* 👁 viewers see what John sees + their own */
    if (url.pathname === '/api/lotpro/anubis/watch' && !own && isViewer(m)) return send(res, 200, Object.assign(GOAT.watchAll('v' + m.id), { main: false, viewer: true }));
    if (url.pathname === '/api/lotpro/anubis/unwatch' && !own && isViewer(m) && req.method === 'POST') { const b = await readBody(req).catch(() => ({})); return send(res, 200, GOAT.unwatch(b && b.id, 'v' + m.id)); }
    if (url.pathname === '/api/lotpro/anubis/shot' && !own && isViewer(m)) { const B = GOAT.shot(url.searchParams.get('id'), url.searchParams.get('s')); if (!B) return send(res, 404, { error: 'no picture' }); res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=86400' }); return res.end(B); }
      if (url.pathname === '/api/lotpro/goathist' && own) return send(res, 200, GOAT.histAll(anbBy(url.searchParams.get('did'), req)));
    if (url.pathname === '/api/lotpro/goathist/restore' && own && req.method === 'POST') { const b = await readBody(req).catch(() => ({})); return send(res, 200, GOAT.restoreTrades(anbBy((b && b.did) || url.searchParams.get('did'), req), b && b.trades)); }   /* v2.3.83 owner Dec28: phone puts back its Anubis won-history backup after a deploy wipe (merge by id, never overwrites live tracker state) */
    if (url.pathname === '/api/lotpro/anubis/watch' && own) return send(res, 200, Object.assign(GOAT.watchAll(anbBy(url.searchParams.get('did'), req)), { main: anbBy(url.searchParams.get('did'), req) === null }));
    if (url.pathname === '/api/lotpro/anubis/unwatch' && own && req.method === 'POST') { const b = await readBody(req).catch(() => ({})); return send(res, 200, GOAT.unwatch(b && b.id, anbBy(b && b.did, req))); }
    if (url.pathname === '/api/lotpro/anubis/shot' && own) { const B = GOAT.shot(url.searchParams.get('id'), url.searchParams.get('s')); if (!B) return send(res, 404, { error: 'no picture' }); res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=86400' }); return res.end(B); }
      if (url.pathname === '/api/lotpro/stat' && own) return send(res, 200, LOTPRO.stat());
      if (url.pathname === '/api/lotpro/scans' && own) return send(res, 200, { stat: LOTPRO.stat(), scans: LOTPRO.shots() });
      if (url.pathname === '/api/lotpro/shot' && own) { const b = LOTPRO.shot(url.searchParams.get('id')); if (!b) return send(res, 404, { error: 'gone' }); res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store' }); return res.end(b); }
      return send(res, 404, { error: 'not found' });
    } catch (e) { return send(res, 200, { error: e.message || 'scan failed' }); }
  }   // v1.6.9 John (decides owner/member/visitor itself)
  if (url.pathname === '/john' || url.pathname === '/john/') { res.writeHead(302, { Location: '/?john=1', 'Cache-Control': 'no-store' }); return res.end(); }   // v1.7.0 John's own web link (works in any browser)
  /* v2.1.34 FIX: my v2.1.33 endpoint was placed inside the FREE MEMBER block, so it returned 404 for the owner -
     the only person it was written for. Moved onto the main request path. Owner-only witness of the outages and
     the process footprint, so a death can be explained instead of guessed at. */
  if (url.pathname === '/api/alive') {
    if (req.who !== 'owner' && !isOwnerReq(req)) { send(res, 403, { error: 'owner only' }); return; }
    const w = (global.W98 && global.W98()) || {}, m2 = (global.W98MEM && global.W98MEM()) || {};
    return send(res, 200, { gaps: (w.gaps || []).slice(0, 12), mem: m2, up: Math.round(process.uptime()), build: PRIME_BUILD });
  }
  if (openWindowLink(url, res)) return;   /* v2.1.13 🗓 /own?k=token → owner cookie, then the desk */
  /* v2.1.14 🪪 identify the owner on EVERY request, not only while the password lock is on */
  if (!req.who && isOwnerReq(req)) { req.who = "owner"; try { apkSeen(req); } catch (e) {} }
  if (lockGate(req, res, url)) return;
  if (req.who === 'member' && await memberGate(req, res, url)) return;
  if (url.pathname === '/api/px2/ai' && req.method === 'POST' && (req.who === 'owner' || req.who === 'member')) return saiRoute(req, res, req.who);   // v1.9.48 🧠 PRIME X II SUPER AI
  if (url.pathname === '/api/alerts' && req.method === 'GET') { const sn = +url.searchParams.get('since') || 0; if (sn) try { res._addItems = CHAT.alertItems(req, sn); } catch {} }
  if (url.pathname.startsWith('/api/file/') && (req.method === 'GET' || req.method === 'HEAD')) return CHAT.serveFile(req, res, url);   // v1.7.0 chat files
  if (url.pathname === '/api/chat' || url.pathname.startsWith('/api/chat/')) { const cr = await CHAT.route(req, url, readBody).catch(e => ({ code: 500, body: { error: e.message } })); if (cr) return send(res, cr.code, cr.body); }
  if (req.headers.host && !/^(localhost|127\.|0\.0)/.test(req.headers.host)) Push.setOrigin((req.headers['x-forwarded-proto'] || 'https').split(',')[0] + '://' + req.headers.host);
  try {
    if (url.pathname === '/ctrader/callback') {
      let ok = true, msg = '';
      try { const inst = await require('./lib/ctrader').routeCallback(url.searchParams); for (const [id, c] of MCT) if (c === inst) { const mm = MB.all().find(x => x.id === id); if (mm) MB.setCt(mm, c.brief()); } msg = 'cTrader is connected to Sentinel FX Prime. Auto-trade stays <b>OFF</b> until you switch it on in the app.'; } catch (e) { ok = false; msg = 'Could not connect: ' + String(e.message).replace(/[<>&]/g, ''); }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>cTrader · Sentinel FX Prime</title><body style="background:#0b0b0c;color:#eee;font:16px system-ui;padding:28px;text-align:center"><div style="font-size:54px">${ok ? '✅' : '⚠️'}</div><h2 style="color:#f6cc4c">${ok ? 'Connected' : 'Not connected'}</h2><p style="line-height:1.5">${msg}</p><a href="/" style="display:inline-block;margin-top:14px;padding:12px 22px;border-radius:12px;background:#f6cc4c;color:#000;font-weight:700;text-decoration:none">Back to Sentinel FX Prime</a></body>`);
    }
    if (url.pathname === '/api/health') return send(res, 200, { ok: true, ver: '2.3.120'   /* v2.3.120 FX AI shortcut on owner More tab */ /* v2.3.119 FX AI section in owner panel (owner-gated /api/fxai -> FXAI_URL) */ /* v2.3.114 STRATEGY LAB (plain-words idea -> OANDA-first real backtest -> house verdict) */   /* v2.3.113 VANE other-instruments rows restyled to watchlist artifact */   /* v2.3.112 VANE synthetics excluded from scan universe (40 real instruments) */   /* v2.3.111 VANE other-instruments universe list (58 scan rows visible) */   /* v2.3.110 VANE visibility+alerts fix (spider card top, SW vane push branch, in-page instant alert) */   /* v2.3.109 Meridian 50-bar swing stop (stronger config, research-tested damage reduction) */   /* v2.3.108 SIGNAL BOARD orbit seat + FX flow fix */, vaneFwd: !!VANEFWD, lab: !!SLAB, up: Math.round((Date.now() - STARTED) / 1000), ready: ON().filter(a => S[a.sym].snap).length, locked: isLocked(), sess: SESS_SRC, openDays: openDays(), openTill: OPEN_TILL || null, opensAt: isFinite(UNLOCK_AT) ? new Date(UNLOCK_AT).toISOString() : null, grades: `${settings.smcMin}/${settings.trendMin}` });
    // Public, read-only, sanitized telemetry for the user's external status monitor.
    // No signals, account data, settings, logs, or credentials are included.
    if (url.pathname === '/api/agent-status' && req.method === 'GET') {
      const moduleInfo = (flag, instance) => ({ configuredOn: process.env[flag + '_OFF'] !== '1', instanceLoaded: !!instance });
      const markets = ON();
      return send(res, 200, {
        service: 'sentinel-fx-prime', build: PRIME_BUILD, at: Date.now(),
        uptimeSeconds: Math.round((Date.now() - STARTED) / 1000),
        markets: { configured: markets.length, ready: markets.filter(a => S[a.sym].snap).length, live: markets.filter(a => F.isLive(a)).length },
        modules: {
          sp: moduleInfo('SP', SP), liq: moduleInfo('LIQ', LIQ), n90: moduleInfo('N90', N90), x90e: moduleInfo('X90E', X90E),
          fvgx: moduleInfo('FVGX', FVGX), ob: moduleInfo('OB', OBD), ail: moduleInfo('AIL', AIL), orderFlow: moduleInfo('OF', OFD),
          sniper: moduleInfo('SN', SNP), topDown: moduleInfo('TD', TDA), wallStreet: moduleInfo('WS', WSD), pxii: moduleInfo('PXZ', PXZ),
          d98: moduleInfo('D98', D98), c98: moduleInfo('C98', C98), m98: moduleInfo('M98', M98), v98: moduleInfo('V98', V98), e98: moduleInfo('E98', E98),
          primePlus: moduleInfo('PLUS', PLUS), lab: moduleInfo('LAB', LAB)
        }
      });
    }
    /* v2.0.85 owner: "It keeps taking back to the member board" — the owner key authenticates the BROWSER (sfx_own cookie,
       set by /api/unlock) but /api/me only answered from req.who, which an account cookie can overwrite as 'member'.
       An owner cookie now always wins, and it clears any stale member account so both identity stores agree. */
    if (url.pathname === '/api/me') {
      if (req.who !== 'owner' && isOwnerReq(req)) { req.who = 'owner'; RESET_ACC(res); }
      /* Lock-off mode is deliberately a public, read-only desk. Mark an
         unauthenticated browser explicitly so the client never starts member-
         only polls (chat, reviews, and premium desks) just because the lock is
         disabled. A real owner/member response remains unchanged. */
      const guest = !req.who && !isLocked();
      return send(res, 200, { owner: req.who === 'owner', all: MB.FEATS, ...(guest ? { guest: true, publicDesk: true } : {}) });
    }
    if (url.pathname === '/api/desk') return send(res, 200, desk());
    if (url.pathname === '/api/signals') return send(res, 200, { signals: signals.filter(sigOn).sort((x, y) => y.t - x.t).map(slimSig) });
    if (url.pathname === '/api/market') { const p = marketPayload(url.searchParams.get('sym') || 'EURUSD', url.searchParams.get('tf') || '5m'); return p ? send(res, 200, p) : send(res, 404, { error: 'unknown market' }); }
    if (url.pathname === '/api/eye/universe') return EYEFEED ? send(res, 200, EYEFEED.universe()) : send(res, 503, { error: 'eye feed off' });   /* v2.3.68 */
    if (url.pathname === '/api/eye/market') { if (!EYEFEED) return send(res, 503, { error: 'eye feed off' }); try { const d = await EYEFEED.detail(url.searchParams.get('sym') || 'EURUSD', url.searchParams.get('tf') || '15m'); return d ? send(res, 200, d) : send(res, 404, { error: 'unknown instrument' }); } catch (e) { return send(res, 502, { error: 'eye feed: ' + e.message }); } }   /* v2.3.68 */
    if (url.pathname === '/api/eye/scan') return EYEFEED ? send(res, 200, EYEFEED.getScan(url.searchParams.get('tf') || '15m')) : send(res, 503, { error: 'eye feed off' });   /* v2.3.68 */
    if (url.pathname === '/api/eye/stable') return EYEFEED ? send(res, 200, EYEFEED.getStable()) : send(res, 503, { error: 'eye feed off' });   /* v2.3.69 stable lock: 4h+1h agree, 15m fresh, confirmed next close */
    if (url.pathname === '/api/eye/finds') return EYEFEED ? send(res, 200, EYEFEED.getFinds(Number(url.searchParams.get('limit') || 30))) : send(res, 503, { error: 'eye feed off' });   /* v2.3.84 auto-find tracker: the Eye's own found board, Anubis-style */
    if (url.pathname === '/api/eye/forward') return EYEFORWARD ? send(res, 200, EYEFORWARD.getState()) : send(res, 503, { error: 'eye forward off' });   /* v2.3.72 forward tracker: frozen rules on fresh 4H closes */
    if (url.pathname === '/vane') { res.writeHead(302, { Location: '/vane/' }); return res.end(); }   /* v2.3.89 Vane Sentinel page */
    if (url.pathname === '/lab') { res.writeHead(302, { Location: '/lab/' }); return res.end(); }   /* v2.3.114 Strategy Lab page */
    if (url.pathname === '/duel') { res.writeHead(302, { Location: '/duel/' }); return res.end(); }   /* v2.3.115 */
    if (url.pathname === '/api/fxai') { if (req.who !== 'owner') return send(res, 403, { error: 'owner only' }); const u = String(process.env.FXAI_URL || '').trim(); return send(res, 200, { url: /^https?:\/\/\S+$/.test(u) ? u : '' }); }   /* v2.3.119 owner panel -> Sentinel FX AI app (FXAI_URL env; empty = honest not-set) */
    if (url.pathname === '/s3') { res.writeHead(302, { Location: '/s3/' }); return res.end(); }   /* v2.3.107 sentinelprime3 live signal board */
    if (url.pathname === '/api/vane/health') return send(res, 200, { ok: true, app: 'vane-sentinel', version: '1.13.0', live: true, engine: !!VANE, instruments: VANE ? VANE.summaries().length : 0, time: new Date().toISOString() });
    if (url.pathname === '/api/vane/meta') return VANE ? send(res, 200, VANE.meta()) : send(res, 503, { error: 'vane engine off' });
    if (url.pathname === '/api/vane/summary') return VANE ? send(res, 200, { at: Date.now(), summaries: VANE.summaries() }) : send(res, 503, { error: 'vane engine off' });
    if (url.pathname === '/api/vane/candles') { if (!VANE) return send(res, 503, { error: 'vane engine off' }); try { return send(res, 200, await VANE.getCandles(url.searchParams.get('symbol') || 'BTC', url.searchParams.get('tf') || '1m')); } catch (e) { return send(res, 502, { error: 'vane candles: ' + e.message }); } }
    if (url.pathname === '/api/vane/stream') {
      if (!VANE) return send(res, 503, { error: 'vane engine off' });
      res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', 'Connection': 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write(': vane-sentinel live stream connected\n\n');
      res.write('event: snapshot\ndata: ' + JSON.stringify({ type: 'snapshot', at: Date.now(), summaries: VANE.summaries(), meta: VANE.meta() }) + '\n\n');
      const vaneOnTick = payload => { try { res.write('event: tick\ndata: ' + JSON.stringify(payload) + '\n\n'); } catch (e) {} };
      VANE.on('tick', vaneOnTick);
      const vaneHb = setInterval(() => { try { res.write(': ping\n\n'); } catch (e) {} }, 15000);
      req.on('close', () => { clearInterval(vaneHb); VANE.removeListener('tick', vaneOnTick); try { res.end(); } catch (e) {} });
      return;
    }
    if (url.pathname === '/api/vane/forward') return VANEFWD ? send(res, 200, VANEFWD.getState()) : send(res, 503, { error: 'vane forward off' });   /* v2.3.102 forward proof summary */
    if (url.pathname === '/api/vane/forward/journal') return VANEFWD ? send(res, 200, VANEFWD.getJournal(url.searchParams.get('limit'))) : send(res, 503, { error: 'vane forward off' });   /* v2.3.102 */
    if (url.pathname === '/api/lab/parse') { if (req.who !== 'owner') return send(res, 403, { error: 'owner only' }); const b = await readBody(req).catch(() => ({})); return send(res, 200, SLAB ? SLAB.parseIdea((b && b.idea) || '') : { error: 'lab off' }); }   /* v2.3.114 */
    if (url.pathname === '/api/lab/run') { if (req.who !== 'owner') return send(res, 403, { error: 'owner only' }); const b = await readBody(req).catch(() => ({})); if (!SLAB) return send(res, 503, { error: 'lab off' }); const job = SLAB.startJob((b && b.params) || {}, (b && b.idea) || ''); return send(res, 200, { ok: true, jobId: job.id }); }
    if (url.pathname === '/api/lab/job') { if (req.who !== 'owner') return send(res, 403, { error: 'owner only' }); const j = SLAB && SLAB.getJob(url.searchParams.get('id') || ''); return j ? send(res, 200, { ok: true, status: j.status, error: j.error, result: j.result, params: j.params, idea: j.idea }) : send(res, 404, { error: 'job not found' }); }
    if (url.pathname === '/api/lab/history') { if (req.who !== 'owner') return send(res, 403, { error: 'owner only' }); return send(res, 200, { ok: true, runs: SLAB ? SLAB.getHistory() : [] }); }
    if (url.pathname === '/api/lab/duel/run') { if (req.who !== 'owner') return send(res, 403, { error: 'owner only' }); const b = await readBody(req).catch(() => ({})); if (!SLAB) return send(res, 503, { error: 'lab off' }); const job = SLAB.startDuelJob(b || {}); return send(res, 200, { ok: true, jobId: job.id }); }   /* v2.3.115 DUEL */
    if (url.pathname === '/api/lab/duel/job') { if (req.who !== 'owner') return send(res, 403, { error: 'owner only' }); const j = SLAB && SLAB.getDuelJob(url.searchParams.get('id') || ''); return j ? send(res, 200, { ok: true, status: j.status, error: j.error, result: j.result }) : send(res, 404, { error: 'job not found' }); }
    if (url.pathname === '/api/lab/duel/tournament') { if (req.who !== 'owner') return send(res, 403, { error: 'owner only' }); const b = await readBody(req).catch(() => ({})); if (!SLAB) return send(res, 503, { error: 'lab off' }); const job = SLAB.startTournamentJob(b || {}); return send(res, 200, { ok: true, jobId: job.id }); }   /* v2.3.116 TOURNAMENT */
    if (url.pathname === '/api/lab/duel/tournament/job') { if (req.who !== 'owner') return send(res, 403, { error: 'owner only' }); const j = SLAB && SLAB.getTournamentJob(url.searchParams.get('id') || ''); return j ? send(res, 200, { ok: true, status: j.status, error: j.error, result: j.result }) : send(res, 404, { error: 'job not found' }); }
    if (url.pathname === '/api/s3/prices') { const o = {}; for (const a of ON()) { const p = F.live[a.sym]; if (p && p.price > 0) o[a.sym] = p.price; } if (VANE) for (const s of VANE.summaries()) { o[s.id] = s.price; const alias = { BTC: 'BTCUSD', ETH: 'ETHUSD', SOL: 'SOLUSD', GOLD: 'XAUUSD', SPX: 'US500', INDEX: 'NAS100' }[s.id]; if (alias) o[alias] = s.price; } return send(res, 200, { now: Date.now(), p: o }); }   /* v2.3.107 sentinelprime3 live board prices */
    if (url.pathname === '/api/s3/candles') {   /* v2.3.107 live board candles: app markets / Vane engine / Binance fallback */
      const sym = String(url.searchParams.get('sym') || 'EURUSD').toUpperCase();
      const tf3 = String(url.searchParams.get('tf') || '5m');
      const mpTf = { '1m': '5m', '5m': '5m', '15m': '15m', '1H': '1h', '4H': '4h' }[tf3] || '5m';
      const norm = rows => (rows || []).filter(r => r && r.length >= 5).map(r => ({ t: +r[0], o: +r[1], h: +r[2], l: +r[3], c: +r[4], v: 0 }));   /* v2.3.107: r[5] in marketPayload rows is HA-open, not volume - honest 0 */
      try {
        if (BY[sym]) { const p = marketPayload(sym, mpTf); if (p && p.candles && p.candles.length) return send(res, 200, { sym, tf: tf3, candles: norm(p.candles), at: Date.now() }); return send(res, 200, { sym, tf: tf3, candles: [], pending: true, at: Date.now() }); }
        const vaneMap = { BTC: 'BTC', ETH: 'ETH', SOL: 'SOL', BTCUSD: 'BTC', ETHUSD: 'ETH', SOLUSD: 'SOL', GOLD: 'GOLD', XAUUSD: 'GOLD', SPX: 'SPX', US500: 'SPX', INDEX: 'INDEX', NAS100: 'INDEX', NVDA: 'NVDA', AAPL: 'AAPL' };
        if (VANE && vaneMap[sym]) {
          const vtf = { '1m': '1m', '5m': '5m', '15m': '15m', '1H': '1H', '4H': '1H' }[tf3] || '5m';
          const d = await VANE.getCandles(vaneMap[sym], vtf);
          let cs = (d.candles || []).map(c => ({ t: +c.t, o: +c.o, h: +c.h, l: +c.l, c: +c.c, v: +c.v || 0 }));
          if (tf3 === '4H') { const out = []; for (let i = 0; i + 3 < cs.length; i += 4) { const g = cs.slice(i, i + 4); out.push({ t: g[0].t, o: g[0].o, h: Math.max(...g.map(x => x.h)), l: Math.min(...g.map(x => x.l)), c: g[3].c, v: g.reduce((s2, x) => s2 + (x.v || 0), 0) }); } cs = out; }
          return send(res, 200, { sym, tf: tf3, candles: cs, at: Date.now() });
        }
        if (/^[A-Z]{3,6}USD$/.test(sym)) {   /* v2.3.107 crypto fallback: XRP/BNB/DOGE/ADA/AVAX/LINK/LTC/DOT/ATOM are not in app MARKETS - real Binance klines */
          const pair = sym.replace(/USD$/, '') + 'USDT';
          const iv = { '1m': '1m', '5m': '5m', '15m': '15m', '1H': '1h', '4H': '4h' }[tf3] || '5m';
          const rr = await fetch('https://data-api.binance.vision/api/v3/klines?symbol=' + pair + '&interval=' + iv + '&limit=200');
          if (!rr.ok) return send(res, 502, { error: 'upstream ' + rr.status });
          const rows = await rr.json();
          return send(res, 200, { sym, tf: tf3, candles: rows.map(r => ({ t: +r[0], o: +r[1], h: +r[2], l: +r[3], c: +r[4], v: +r[5] })), at: Date.now() });
        }
        return send(res, 404, { error: 'unknown symbol ' + sym });
      } catch (e) { return send(res, 502, { error: 's3 candles: ' + e.message }); }
    }
    if (url.pathname === '/api/prices') { const o = {}; for (const a of ON()) { const p = F.live[a.sym]; if (p) o[a.sym] = [p.price, p.ref ? +((p.price / p.ref - 1) * 100).toFixed(2) : null, F.isLive(a) ? 1 : 0, p.at]; } return send(res, 200, { now: Date.now(), p: o }); }
    if (url.pathname.startsWith('/gs/api/')) { const b = req.method === 'POST' ? await readBody(req) : {}; const r = GS.route(url.pathname, url.searchParams, req.who, req.method, b || {}); return r ? send(res, r.code, r.body) : send(res, 404, { error: 'unknown' }); }   // v1.9.12 🎯 Gap Sniper
    if (url.pathname === '/api/edge-board') return req.who === 'owner' ? send(res, 200, ebPayload()) : send(res, 403, { error: 'Owner only' });   // v1.9.25
    if (url.pathname === '/api/edge') return send(res, 200, relEdge(req.who === 'member' ? Object.assign(EDGE.payload(PLUS._st.list, priceOf, (() => { try { return PLUS.forming(formingPayload().markets); } catch (e) { return []; } })()), { bt: null }) : req.who === 'owner' ? EDGE.payload(PLUS._st.list, priceOf, (() => { try { return PLUS.forming(formingPayload().markets); } catch (e) { return []; } })(), true) : { hidden: true }));   // v1.9.22 💠 PRIME X (members pass memberGate first)
    if (url.pathname === '/api/fsig') return send(res, 200, { ...FL.pubPayload(), u98: o98U() });   /* v2.0.47 lot sizes */   // v1.9.34 📒 forming signals
    if (url.pathname === '/api/plus') { const pp = PLUS.payload((() => { try { return formingPayload().markets; } catch (e) { return []; } })()); return send(res, 200, req.who === 'owner' ? pp : { k: pp.k, monthly: pp.monthly, forming: pp.forming || [], formingOnly: true }); }   /* v1.9.41 members: forming only — confirmed Plus trades are PRO (PRIME X) */   // v1.9.8 💎 Prime Plus (+ v1.9.10 forming)
    if (url.pathname === '/api/news') return send(res, 200, newsPayload());
    if (url.pathname === '/api/keyagents') return req.who === 'owner' || req.who === 'member' ? send(res, 200, KA.payload(req.who === 'owner')) : send(res, 403, { error: 'Locked', locked: 'keys' });   // v1.9.28
    if (url.pathname === '/api/isd/council') return req.who === 'owner' ? send(res, 200, COUNCIL.payload(true)) : send(res, 403, { error: 'Owner only' });   // v1.9.48
    if (url.pathname === '/private' || url.pathname === '/private/') { res.writeHead(302, { Location: '/', 'Cache-Control': 'no-store' }); return res.end(); }   // v1.9.76 Sentinel Private deleted (owner Nov 18)
    if (url.pathname === '/api/of') return send(res, 200, OFD ? OFD.payload(String(url.searchParams.get('sym') || 'BTCUSD').toUpperCase().slice(0, 10)) : { off: true });   // v2.0.5 🌊
    if (url.pathname === '/api/sniper') return req.who === 'owner' || req.who === 'member' ? send(res, 200, sniperPayload(req.who === 'owner')) : send(res, 403, { error: 'Locked', locked: 'sniper' });   // v2.0.0
    if (url.pathname === '/api/ob') return req.who === 'owner' || req.who === 'member' ? (OBD ? send(res, 200, obPro(OBD.payload(req.who === 'owner'), req.who === 'owner')) : send(res, 503, { error: 'The Order Block desk is not running' })) : send(res, 403, { error: '🔑 Log in to see ORDER BLOCKS', locked: 'code' });   // v1.9.80
    if (url.pathname === '/api/fvgx') return req.who === 'owner' || req.who === 'member' ? (FVGX ? send(res, 200, { ...FVGX.payload(req.who === 'owner'), owner: req.who === 'owner' }) : send(res, 503, { error: 'The FVG desk is not running' })) : send(res, 403, { error: '🔑 Log in to see FVG · iFVG ELITE', locked: 'code' });   // v1.9.76
    if (url.pathname === '/api/wslab') return req.who === 'owner' ? (LAB ? send(res, 200, LAB.payload()) : send(res, 503, { error: 'The lab is not running' })) : send(res, 403, { error: 'Owner only' });   // v1.9.87
    if (url.pathname === '/api/pxz') return req.who === 'owner' || req.who === 'member' ? (PXZ ? send(res, 200, { ...PXZ.payload(), owner: req.who === 'owner' }) : send(res, 503, { error: 'The PRIME X II zone lane is not running' })) : send(res, 403, { error: 'Locked', locked: 'isd' });   /* v2.0.19 */
    if (url.pathname === '/api/d98/pine') { if (!(req.who === 'owner' || req.who === 'member')) return send(res, 403, { error: 'Log in to see OBSIDIAN 98' }); if (!D98 || !D98.pine) return send(res, 503, { error: 'OBSIDIAN 98 is not running' });
      const sym = String(url.searchParams.get('sym') || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); const pine = D98.pine(sym); return pine ? send(res, 200, { sym, pine }) : send(res, 404, { error: 'No Obsidian 98 signal on ' + sym }); }   /* v2.0.27 📈 TradingView script (GTA pine.py) */
    if (url.pathname === '/api/c98') return req.who === 'owner' || req.who === 'member' ? (C98 ? send(res, 200, { ...C98.state(), u98: o98U(), owner: req.who === 'owner', ct98: req.who === 'owner' && CT.st98 ? CT.st98() : undefined }) : send(res, 503, { error: 'OBSIDIAN 98 · BTC · ETH is not running' })) : send(res, 403, { error: 'Log in to see OBSIDIAN 98 · BTC · ETH' });   /* v2.0.32 */
    if (url.pathname === '/api/e98') { if (req.who !== 'owner' && req.who !== 'member') return send(res, 401, { error: 'locked' }); if (!E98) return send(res, 503, { error: '98-enhanced is off' }); const src = url.searchParams.get('src'); return send(res, 200, src ? { ...E98.bySrc(src), owner: req.who === 'owner' } : req.who === 'owner' ? { ...E98.state(true), owner: true } : { error: 'owner only' }); }   /* v2.0.40 */
    if (url.pathname === '/api/v98') return req.who === 'owner' ? (V98 ? send(res, 200, { ...V98.state(), owner: true }) : send(res, 503, { error: 'VeloPerps 98 is not running' })) : send(res, 403, { error: 'Owner only' });   /* v2.0.62 owner only */
    if (url.pathname === '/api/m98') return req.who === 'owner' || req.who === 'member' ? (M98 ? send(res, 200, { ...M98.state(), u98: o98U(), owner: req.who === 'owner', ct98: req.who === 'owner' && CT.st98 ? CT.st98() : undefined, desk: m98Desk() }) : send(res, 503, { error: 'METALS 98 is not running' })) : send(res, 403, { error: 'Log in to see METALS 98' });   /* v2.0.38 */
    if (url.pathname === '/api/o98forming') { if (!(req.who === 'owner' || req.who === 'member')) return send(res, 403, { error: 'Log in to see OBSIDIAN 98' }); const F0 = o98Forming(), vp = f => f.desk !== 'v98'; return send(res, 200, { ...F0, list: (F0.list || []).filter(vp), done: (F0.done || []).filter(vp), n: (F0.list || []).filter(vp).length, u98: o98U(), wins: (() => { try { return H98.pub(); } catch (e) { return null; } })() }); }   /* v2.0.74 📊 VeloPerps forming: owner + 👁 viewers only */   /* v2.0.46 ⏳ · v2.0.47 lot sizes */
    if (url.pathname === '/api/o98card') { if (!(req.who === 'owner' || req.who === 'member')) return send(res, 403, { error: 'Log in to see OBSIDIAN 98' }); return send(res, 200, o98Card(url.searchParams.get('desk'), url.searchParams.get('id'))); }   /* v2.0.43 🖤 signal card */
    /* v2.0.51 owner "98 get the same thing": Top-Down ranking (98 markets) + the 98 record for the Obsidian 98 page kit */
    if (url.pathname === '/api/o98td') { if (req.who !== 'owner' && req.who !== 'member') return send(res, 403, { error: 'Log in to see OBSIDIAN 98' });
      try { const td = TDA ? TDA.payload() : null, dS = D98 ? D98.state() : null, cS = C98 ? C98.state() : null, mS = M98 ? M98.state() : null;
        const ok = new Set([...((dS && dS.list) || []).map(x => x.sym), ...((cS && cS.coins) || []).map(x => x.sym), ...((mS && mS.coins) || []).map(x => x.sym)]);
        const rows = td && td.rows ? td.rows.filter(r => !ok.size || ok.has(r.sym)) : [];
        const parts = [dS && dS.all, cS && cS.live, mS && mS.live].filter(Boolean), n = parts.reduce((a, x) => a + (x.n || 0), 0), w = parts.reduce((a, x) => a + (x.w || 0), 0), R = parts.reduce((a, x) => a + (x.R || 0), 0);
        const cl = [...((dS && dS.closed) || []).filter(x => x.st === 'closed'), ...((cS && cS.closed) || []).filter(x => !x.dup), ...((mS && mS.closed) || []).filter(x => !x.dup)], gw = cl.reduce((a, x) => a + Math.max(0, +x.r || 0), 0), gl = cl.reduce((a, x) => a + Math.max(0, -(+x.r || 0)), 0);
        const act = [...((dS && dS.pend) || []), ...((dS && dS.open) || []), ...((cS && cS.open) || []), ...((mS && mS.open) || [])].filter(x => !x.replay).map(x => x.sym);
        const lane = (st, op) => ({ n: (st && st.n) || 0, win: st ? st.win : null, open: (op || []).filter(x => !x.replay).length });
        const lanes = { fx: lane(dS && dS.all, [...((dS && dS.pend) || []), ...((dS && dS.open) || [])]), cr: lane(cS && cS.live, cS && cS.open), mt: lane(mS && mS.live, mS && mS.open) };
        let eng = {}; try { const su = SUPER ? SUPER.payload(true) : null, wd = WSD ? WSD.payload(true) : null, sp = SNP ? SNP.payload() : null, L2 = (st, op) => ({ n: (st && st.n) || 0, win: st && st.win != null ? st.win : null, open: Array.isArray(op) ? op.length : (+op || 0) });   /* v2.0.54 home orbs = the 4 engines, like the owner's picture */
          eng = { su: su && su.rec ? { ...L2(su.rec.all, su.rec.all && su.rec.all.open), board: (su.board || []).length } : null, ws: wd ? { ...L2(wd.stats, wd.open), forming: Array.isArray(wd.forming) ? wd.forming.length : (+wd.forming || 0), scanAt: wd.scanAt || 0 } : null, sn: sp ? { ...L2(sp.stats, [...(sp.open || []), ...(sp.pend || [])]), pend: (sp.pend || []).length, scanAt: sp.scanAt || 0 } : null, or: (() => { try { const r = ORACLE && ORACLE.payload().record; return r && r.trades ? { n: r.trades, win: r.win, open: 0 } : null; } catch (e) { return null; } })() }; } catch (e) { }   /* v2.3.23 home wheel: Oracle's real record, not a typed number */
        let fk = {}; try { const have = new Set(rows.filter(r => (r.k && r.k.H4) || (r.k4 && r.k4.length >= 20)).map(r => r.sym)); for (const f of (o98Forming().list || [])) { if (f.desk === 'v98') continue; if (fk[f.sym] || have.has(f.sym)) continue; let bs = null; try { if (f.desk === 'c98' && C98) bs = C98.barsOf('4h', f.sym); else if (f.desk === 'm98' && M98) bs = M98.barsOf('1h', f.sym); } catch (e) { } if (!bs || bs.length < 10) bs = f98Bars(f); if (bs && bs.length) fk[f.sym] = bs.slice(-30).map(b => [b.o, b.h, b.l, b.c]); } } catch (e) { }   /* v2.0.60 owner: "not all is showing this demand zone or supply zone" — candles for every 98 Forming market */
        /* v2.0.93 owner: "the arrow one should add the performance of everything won and rate it" — the panel used to read
           only the three desk states (11 trades). It now reads the WHOLE 98 record: every alerted set-up that is finished,
           scored by what actually happened. TP2 = a full win, TP1-only = a partial (NOT a win), stop = a loss. */
        let pf98 = null;
        try {
          const H = H98.pub(), sm = H.sum || {};
          const tp2 = +sm.tp || 0, tp1 = +sm.t1 || 0, sl = +sm.sl || 0, run = Math.max(0, +sm.run || 0);
          const decided = tp2 + tp1 + sl;                       // finished set-ups only
          const rs = H.won || [];
          const rOf = x => { const risk = Math.abs((+x.entry) - (+x.sl)); if (!(risk > 0) || x.when == null) return null;
            const tgt = x.hit === 2 ? x.tp : x.p1; if (tgt == null) return null;
            return Math.abs((+tgt) - (+x.entry)) / risk * (x.hit === 2 ? 1 : 0.25); };   // TP1-only banks a quarter
          let sumR = 0; for (const x of rs) { const r = rOf(x); if (r != null) sumR += r; }
          const gWin = +(sm.win != null ? sm.win / 100 : 0), gLoss = 1 - gWin;
          const pf = gLoss > 0 && gWin > 0 ? +(gWin / gLoss).toFixed(2) : (gWin > 0 ? '∞' : null);
          pf98 = { n: decided, win: sm.win != null ? +sm.win : null, pf, avg: tp2 ? +(sumR / tp2).toFixed(3) : null,
                   tp2, tp1, sl, run, all: +sm.alerted || 0, sumR: +sumR.toFixed(2) };
        } catch (e) { }
        return send(res, 200, { eng, lanes, td: td ? { ...td, rows } : null, act: [...new Set(act)], fk, perf: pf98 || { n, win: n ? +(100 * w / n).toFixed(1) : null, pf: gl > 0 ? +(gw / gl).toFixed(2) : (n ? '∞' : null), avg: n ? +(R / n).toFixed(3) : null } });
      } catch (e) { return send(res, 500, { error: e.message }); } }
    if (url.pathname === '/api/d98') return req.who === 'owner' || req.who === 'member' ? (D98 ? send(res, 200, { ...D98.state(), u98: o98U(), owner: req.who === 'owner', ct98: req.who === 'owner' && CT.st98 ? CT.st98() : undefined }) : send(res, 503, { error: 'OBSIDIAN 98 is not running' })) : send(res, 403, { error: 'Log in to see OBSIDIAN 98' });   /* v2.0.24 */
    if (url.pathname === '/api/x90e') return req.who === 'owner' || req.who === 'member' ? (X90E ? send(res, 200, { ...X90E.payload(), owner: req.who === 'owner' }) : send(res, 503, { error: 'X90 ALL is not running' })) : send(res, 403, { error: 'Log in to see X90 ALL' });   /* v2.0.20 */
    if (url.pathname === '/api/oracle') return (req.who === 'owner' || req.who === 'member') ? (ORACLE ? send(res, 200, ORACLE.payload()) : send(res, 503, { error: 'The ORACLE analyst is not running' })) : send(res, 403, { error: 'Log in to use the analyst' });   /* v2.1.61 */
    if (url.pathname === '/api/oracle/forming') return (req.who === 'owner' || req.who === 'member') ? (ORACLE ? send(res, 200, await ORACLE.formingAll({ max: 50 })) : send(res, 503, { error: 'The ORACLE analyst is not running' })) : send(res, 403, { error: 'Log in to use the analyst' });   /* v2.1.69 forming */
    if (url.pathname === '/api/oracle/analyse' && req.method === 'POST') { if (!(req.who === 'owner' || req.who === 'member')) return send(res, 403, { error: 'Log in to use the analyst' }); if (!ORACLE) return send(res, 503, { error: 'The ORACLE analyst is not running' }); const ob = await readBody(req); const orr = ob && ob.all ? await ORACLE.scanAll({ max: Math.min(80, +ob.max || 40) }) : ob && ob.forming ? await ORACLE.formingOne(String(ob.sym || 'EURUSD')) : await ORACLE.analyseOne(String((ob && ob.sym) || 'EURUSD')); return send(res, 200, orr); }   /* v2.1.61 */

    if (url.pathname === '/api/n90') return req.who === 'owner' || req.who === 'member' ? (N90 ? send(res, 200, { ...N90.payload(), owner: req.who === 'owner' }) : send(res, 503, { error: 'The 90 LAB is not running' })) : send(res, 403, { error: 'Log in to see the 90 LAB' });   /* v2.0.17 */
    if (url.pathname === '/api/ws') return req.who === 'owner' || req.who === 'member' ? (WSD ? send(res, 200, { ...WSD.payload(req.who === 'owner'), owner: req.who === 'owner' }) : send(res, 503, { error: 'The Wall Street desk is not running' })) : send(res, 403, { error: '🔑 Log in to see WALL STREET', locked: 'code' });   // v1.9.71
    if (url.pathname === '/api/strong') { if (!(req.who === 'owner' || req.who === 'member')) return send(res, 403, { error: '🔑 Log in to see the folders' });   /* v2.0.12 📂 strong folders */
      if (!STRONG) return send(res, 503, { error: 'Strong map not loaded' }); const v = STRONG.view(); const live = {};
      try { const rec = (L, f) => { for (const x of L || []) { if (x.st && x.st !== 'closed') continue; if (x.r == null || !isFinite(+x.r)) continue; const k = f(x) + '|' + x.sym; const o = live[k] = live[k] || { n: 0, w: 0, r: 0 }; o.n++; if (+x.r > 0) o.w++; o.r = +(o.r + +x.r).toFixed(2); } };
        if (SNP) rec(SNP._S().closed, () => 'SN'); if (OBD) rec(OBD._S().closed, () => 'OB'); if (WSD) rec(WSD._S().closed, x => 'WS.' + x.rule); if (LIQ) rec(LIQ._S().closed.filter(x => x.kind === 'dsweep'), x => 'LIQ.' + x.plan); } catch (e) { }
      const open = []; try { if (SNP) SNP._S().open.forEach(x => open.push({ e: 'SN', sym: x.sym })); if (OBD) OBD._S().open.forEach(x => open.push({ e: 'OB', sym: x.sym })); if (WSD) WSD._S().open.forEach(x => open.push({ e: 'WS.' + x.rule, sym: x.sym })); if (LIQ) LIQ._S().open.forEach(x => open.push({ e: 'LIQ.' + (x.plan || ''), sym: x.sym })); } catch (e) { }
      return send(res, 200, { ...v, live, open }); }
    if (url.pathname === '/api/liq') return req.who === 'owner' || req.who === 'member' ? (LIQ ? send(res, 200, { ...LIQ.payload(req.who === 'owner'), owner: req.who === 'owner' }) : send(res, 503, { error: 'The Liquidity engine is not running' })) : send(res, 403, { error: '🔑 Log in to see LIQUIDITY', locked: 'code' });   // v1.9.69
    if (url.pathname === '/api/nine') return req.who === 'owner' || req.who === 'member' ? (SP ? send(res, 200, { ...SP.signals(), owner: req.who === 'owner' }) : send(res, 503, { error: 'The Nine Agents desk is not running' })) : send(res, 403, { error: 'Locked', locked: 'nine' });   // v1.9.66 🛡 signals
    if (url.pathname === '/api/private') return send(res, 410, { error: 'Sentinel Private was deleted' });   // v1.9.76
    if (url.pathname === '/api/super') return req.who === 'owner' || req.who === 'member' ? send(res, 200, SUPER.payload(req.who === 'owner')) : send(res, 403, { error: 'Locked', locked: 'super' });   // v1.9.55 🏆
    if (url.pathname === '/api/px2') return req.who === 'owner' || req.who === 'member' ? send(res, 200, px2Resp(req, () => Object.assign(PX2.payload(req.who === 'owner'), { watch: WATCH.payload(req.who === 'owner'), wyw: (() => { try { return WYW.payload(req.who === 'owner'); } catch (e) { return null; } })(), brief: SAI.brief || null, setups: (() => { try { return px2Setups(req); } catch (e) { return { at: Date.now(), list: [], n: 0, ok: 0, err: String(e.message || e).slice(0, 80) }; } })() }))) : send(res, 403, { error: 'Locked', locked: 'isd' });   // v1.9.48 🧠 PRIME X II signals
    if (url.pathname === '/api/isd' || url.pathname === '/api/isd/scan') return req.who === 'owner' || req.who === 'member' ? send(res, 200, isdPayload(url, req.who)) : send(res, 403, { error: 'Locked', locked: 'isd' });   // v1.9.48
    if (url.pathname === '/api/keys' || url.pathname === '/api/keys/scan') return req.who === 'owner' || req.who === 'member' ? send(res, 200, keysPayload(url)) : send(res, 403, { error: 'Locked', locked: 'keys' });   // v1.9.27
    if (url.pathname === '/api/forming') return send(res, 200, formingPayload());
    if (url.pathname === '/api/alchemist') return send(res, 200, alchemistPayload());
    if (url.pathname === '/api/fvg') return send(res, 200, fvgPayload());
    if (url.pathname === '/api/reversals') return send(res, 200, reversalPayload());
    if (url.pathname === '/api/flow') return send(res, 200, FLOW.payload(req.who === 'owner'));   // v1.6.8: Flow TEST signals go to the owner only   // v1.6.5 FLOW agent (display only)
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
        if (Array.isArray(body.wsFormRules) && body.wsFormRules.every(r => WSD && WSD.RULES[r] && r !== 'HWK')) settings.wsFormRules = [...new Set(body.wsFormRules)];   /* v1.9.86 which 🏦 rules feed 📒 Forming (empty = default 3) */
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
          const okKey = ownerOk(body.okey), enrolled = okKey && !odevOk(req) && redeemOwnerEnroll(req, body.did);   /* v2.3.80 owner Dec28: on a fresh/wiped server (odevSet=0) the owner's own phone re-enrols itself with its saved key — the same first-device bootstrap as explicit login — instead of dead-ending at ODEV_NO, clearing its saved key and losing alerts after every deploy */
          if (t.n < 8 && okKey && (odevOk(req) || enrolled)) { isOwner = true; owner.topic = ownerTopic(body.okey); body.owner = true; if (enrolled) { try { res.setHeader('Set-Cookie', [odevCk(ownDid(body.did)), `${LOCK_COOKIE}=${encodeURIComponent(String(body.okey).trim().toUpperCase())}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax`, oenrollClear()]); } catch (e) { } }
            if (typeof body.endpoint === 'string' && /^https:\/\//.test(body.endpoint) && !owner.endpoints.includes(body.endpoint)) { owner.endpoints.push(body.endpoint); owner.endpoints = owner.endpoints.slice(-10); }
            /* A hello keeps alerts alive only after the device has already been cryptographically enrolled (or just re-enrolled above on a fresh server). */
          } else if (t.n < 8 && okKey) { body.owner = false; ownerTried(body.did, req, 'app'); try { res.setHeader('Set-Cookie', `${LOCK_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`); } catch (e) { } }
          else { t.n++; body.owner = false; }
        } else body.owner = false;
        if (isOwner && typeof body.ctBk === 'string') CT.restore(body.ctBk, body.okey);
        body._ip = realIp(req).slice(0, 64); if (_hdrLogged < 2) { _hdrLogged++; console.log('[hello] ip headers: ' + Object.keys(req.headers).filter(k => /ip|forward|client|real/i.test(k)).join(',') + ' → ' + body._ip); }
        const d = deviceHello(body); try { if (d && body._ip) { d.ip = body._ip; d.ips = [body._ip, ...(d.ips || []).filter(x => x !== body._ip)].slice(0, 6); d.ipAt = Date.now(); } } catch (e) { }
        return send(res, 200, { ok: !!d, owner: isOwner, ownerPhoneOnly: !isOwner && !!body.okey && ownerOk(body.okey) ? ODEV_NO : undefined, sub: isOwner && typeof body.endpoint === 'string' ? Push.has(body.endpoint) : undefined, ctBk: isOwner ? CT.backupBlob(body.okey) : undefined });
      }
      if (url.pathname.startsWith('/api/owner/')) {
        const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(), t = tries[ip] = tries[ip] && Date.now() - tries[ip].at < 15 * 60e3 ? tries[ip] : { n: 0, at: Date.now() };
        if (t.n >= 8) return send(res, 429, { error: 'Too many wrong keys — wait 15 minutes' });
        const byCk = isOwnerReq(req), rawK = typeof body.key === 'string' ? body.key.trim() : '';
        if (!ownerOk(rawK) && !(byCk && (!rawK || rawK === '__cookie__'))) { t.n++; return send(res, 403, { error: 'Wrong owner key' }); }
        /* A new device may redeem the one-use link only at the explicit owner-login endpoint. */
        const enrolled = !byCk && url.pathname === '/api/owner/login' && ownerOk(rawK) && redeemOwnerEnroll(req, body.did);
        if (!byCk && !enrolled) { ownerTried(body.did, req, 'panel'); return send(res, 403, { error: ODEV_NO, ownerPhoneOnly: true }); }
        const effKey = ownerOk(rawK) ? rawK : (cookieOf(req, LOCK_COOKIE) || '');
        if (url.pathname === '/api/owner/forget') {
          try { res.setHeader('Set-Cookie', `${LOCK_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`); } catch (e) {}
        } else if (ownerOk(effKey)) {
          owner.topic = ownerTopic(effKey);
          try { res.setHeader('Set-Cookie', [...(enrolled ? [odevCk(ownDid(body.did)), oenrollClear()] : []), `${LOCK_COOKIE}=${encodeURIComponent(effKey.toUpperCase())}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax`, `${ACC_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`, `${MEM_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`]); } catch (e) {}
        }
        t.n = 0; req.who = 'owner';
        if (body.endpoint && typeof body.endpoint === 'string' && /^https:\/\//.test(body.endpoint) && !owner.endpoints.includes(body.endpoint)) { owner.endpoints.push(body.endpoint); owner.endpoints = owner.endpoints.slice(-5); }
        if (body.did && !devices[body.did]) deviceHello({ did: body.did, owner: true });   /* v1.9.79 owner activity counts as online */
        if (body.did && devices[body.did]) { devices[body.did].owner = true; devices[body.did].last = Date.now(); }
        if (url.pathname === '/api/owner/phones') {   /* enrolled owner devices only */
          const did = ownDid(body.id), mine = ownDid(body.did);
          if (body.op === 'enroll') { if (!byCk) return send(res, 403, { error: ODEV_NO }); const e = createOwnerEnroll(req); return send(res, 200, { ok: true, enroll: e }); }
          if (body.op === 'add') return send(res, 400, { error: 'Use the one-use owner-device link instead of adding a browser id.' });
          if (body.op === 'remove' && did && did !== mine) { owner.mainDids = (owner.mainDids || []).filter(x => x !== did); saveDev(); }
          const dv = id => { const d = devices[id] || {}; return { id, os: d.os || '', kind: d.kind || '', last: d.last || 0, visits: d.visits || 0, me: id === mine }; };
          return send(res, 200, { phones: (owner.mainDids || []).map(dv), tried: (owner.tried || []).slice(0, 20) });
        }
        if (url.pathname.startsWith('/api/owner/ctrader')) { saveDev(); return send(res, 200, { ct: await CT.ownerApi(url.pathname, body, effKey, originOf(req)) }); }
        if (url.pathname === '/api/owner/members') {   // v1.5 access codes
          let r = {}; try { r = MB.ownerOp(String(body.op || 'list'), body); } catch (e) { r = { error: e.message }; }
          if (r.deleted) { const c = MCT.get(r.deleted); if (c) { c.destroy(true); MCT.delete(r.deleted); } }
          return send(res, 200, { ...r, members: MB.list().map(x => { const c = MCT.get(x.id); return { ...x, ct: c ? c.brief() : null }; }), feats: MB.FEATS, defFeats: MB.defFeats() });
        }
        if (url.pathname === '/api/owner/accounts') {   // v1.9.43 👤 accounts + ✉️ email
          let r = {}; try {
            if (body.op === 'mail') r = await MAIL.ownerSet(body.mail || {});
            else if (body.op === 'sendcode') r = await accSendCode(body, originOf(req));
            else { r = ACC.ownerOp(String(body.op || 'list'), body); if (r.code && (body.op === 'delete' || body.op === 'unlink')) MB.unlinkAcc(r.code); if (r.unlinked) MB.unlinkAcc(r.unlinked); }
          } catch (e) { r = { error: e.message }; }
          return send(res, 200, { ...r, accounts: ACC.list(), freePct: ACC.freePct(), mail: MAIL.view() });
        }
        if (url.pathname === '/api/owner/isd') { let r = {}; try { if (body.op === 'keys') r.keys = COUNCIL.setKeys(body.keys || {}); else if (body.op === 'run') r.run = await COUNCIL.run(isdCandidates(Date.now(), true), 'owner'); else if (body.op === 'test') r.test = await COUNCIL.test(); else if (body.op === 'set') COUNCIL.set(body); } catch (e) { r.error = e.message; } return send(res, 200, { ...r, council: COUNCIL.payload(true) }); }   // v1.9.48
        if (url.pathname === '/api/owner/reviews') { let err = null; try { if (body.op && body.op !== 'list') RV.op(body); } catch (e) { err = e.message; } return send(res, 200, { rv: RV.ownerView(), error: err || undefined }); }   /* v2.3.12 ⭐ */
        if (url.pathname === '/api/owner/pay98') { let err = null; try { if (body.op) await PAY.ownerOp(body); } catch (e) { err = e.message; } return send(res, 200, { pay: PAY.ownerView(), error: err || undefined }); }   /* v2.0.33 💳 */
        if (url.pathname === '/api/owner/e98') { if (!E98) return send(res, 200, { error: '98-enhanced is off' }); const r = process.env.FA_TEST && body && body.op === 'test' ? !!E98.add(body.src, body.x) : E98.op(body || {}); return send(res, 200, { ok: r, e98: { ...E98.state(true), owner: true } }); }   /* v2.0.40 🧪 OBSIDIAN 98 LAB */
        if (url.pathname === '/api/owner/pop') { const P = settings.pop = settings.pop || { on: true, style: 'auto' };   /* v2.0.65 📲 middle-screen alerts */
          if (body.op === 'set') { if (typeof body.on === 'boolean') P.on = body.on; if (['auto', 'A', 'B', 'C'].includes(body.style)) P.style = body.style; save('settings.json', settings); }
          if (body.op === 'test') { const st = ['A', 'B', 'C'].includes(body.style) ? body.style : 'A', px = (sym, d) => { const v = +priceOf(sym); return v > 0 ? v : d; };
            const g = px('XAUUSD', 3639.72), u = px('GBPUSD', 1.30324), n = px('NAS100', 21450.5), f2 = v => (+v).toFixed(2), f5 = v => (+v).toFixed(5);
            const ex = { A: { go: 'd98', sym: 'XAUUSD', title: `🖤 OBSIDIAN 98 · TEST · 🔴 SELL NOW XAUUSD @ ${f2(g)}`, body: `⛔ SL ${f2(g + 48.7)} · 15m · 0.05 lots · 🎯 T1 ${f2(g - 5.6)} (bank ¼) · 🎯 T2 ${f2(g - 13.2)} · 🎯 T3 ${f2(g - 29.7)} · this is a test card` },
              B: { go: 'd98', sym: 'NAS100', title: `🖤 OBSIDIAN 98 · 📊 VeloPerps · TEST · 🟢 BUY NOW NAS100 @ ${f2(n)}`, body: `⛔ SL ${f2(n - 270)} · 15m · 🎯 T1 ${f2(n + 21.5)} · 🎯 T2 ${f2(n + 44.5)} · 🎯 T3 ${f2(n + 79.5)} · this is a test card` },
              C: { go: 'sniper', sym: 'GBPUSD', title: `🎯 SNIPER X 90 · TEST · 🟢 BUY GBPUSD`, body: `Entry ${f5(u)} · ⛔ SL ${f5(u - 0.00814)} · 🎯 TP ${f5(u + 0.00896)} · ✂️ ½ off at ${f5(u + 0.00366)} · this is a test card` } }[st];
            Push.sendOwner({ tag: 'dart', p: 4, id: 'poptest-' + st + '-' + Date.now(), popTest: st, ...ex }, owner.endpoints || [], owner.topic).catch(() => {}); }
          return send(res, 200, { pop: P }); }
        if (url.pathname === '/api/owner/v98') { if (!V98) return send(res, 200, { error: 'VeloPerps 98 is off' }); const r = V98.op(body || {}); return send(res, 200, { ok: r, v98: { ...V98.state(), owner: true } }); }   /* v2.0.62 */
        if (url.pathname === '/api/owner/m98') { if (!M98) return send(res, 200, { error: 'METALS 98 is off' }); const r = M98.op(body || {}); return send(res, 200, { ok: r, m98: { ...M98.state(), desk: m98Desk() } }); }   /* v2.0.38 */
        if (url.pathname === '/api/owner/c98') { if (!C98) return send(res, 200, { error: 'OBSIDIAN 98 · BTC · ETH is off' }); const r = C98.op(body || {}); return send(res, 200, { ok: r, c98: C98.state() }); }   /* v2.0.32 */
        if (url.pathname === '/api/owner/ct98') return send(res, 200, { ct98: CT.set98(body || {}) });   /* v2.0.37 98 auto-trade switch */
        if (url.pathname === '/api/owner/d98') { if (!D98) return send(res, 200, { error: 'OBSIDIAN 98 is off' }); const r = D98.op(body || {}); return send(res, 200, { ok: r, d98: D98.state() }); }   /* v2.0.24 */
        if (url.pathname === '/api/owner/restart') {   /* v2.1.45b: restart the app from the owner panel or an SSH file */
          try { fs.unlinkSync(path.join(DATA, 'restart-now')); } catch (e) { }
          console.log('[MEM] restart requested by the owner — exiting for a fresh process');
          setTimeout(() => process.exit(0), 600);
          return send(res, 200, { restart: true, build: PRIME_BUILD }); }
        if (url.pathname === '/api/owner/x90e') { if (!X90E) return send(res, 200, { error: 'X90 ALL is off' }); const r = X90E.op(body || {}); return send(res, 200, { ok: r, x90e: X90E.payload() }); }   /* v2.0.20 */
        if (url.pathname === '/api/owner/n90') { if (!N90) return send(res, 200, { error: '90 LAB is off' }); const r = N90.op(body || {}); return send(res, 200, { ok: r, n90: N90.payload() }); }   /* v2.0.17 */
        if (url.pathname === '/api/owner/ail') { let err = null; if (!AIL) return send(res, 200, { ail: null, error: 'AI lab is off' }); try { await AIL.op(body); } catch (e) { err = e.message; } return send(res, 200, body.op === 'status' ? { st: AIL.status() } : { ail: AIL.view(), error: err || undefined }); }   // v2.0.6 🧬
        if (url.pathname === '/api/owner/formlog') { let err = null; try { FL.ownerOp(body); } catch (e) { err = e.message; } return send(res, 200, { fl: FL.payload(CT.formTrades()), error: err || undefined }); }
        if (url.pathname === '/api/owner/key') {   /* v2.0.84 🔑 change the owner key from the Owner panel */
          if (body.op === 'set') {
            const cur = String(body.key || '').trim().toUpperCase(), nw = String(body.newKey || '').trim().toUpperCase();
            if (process.env.OWNER_KEY_HASH) return send(res, 409, { error: 'OWNER_KEY_HASH is set in the Alwaysdata Environment — change it there (or remove it) before editing the key here.' });
            if (nw.length < 8 || nw.length > 64) return send(res, 400, { error: 'The new key must be 8–64 characters.' });
            if (KEY_BAD.test(nw)) return send(res, 400, { error: 'Use only letters, numbers and dashes.' });
            if (nw === cur) return send(res, 400, { error: 'That is already your key.' });
            settings.ownerKeyHash = ownerHashOf(nw); save('settings.json', settings);
            okCache.clear(); okCache.set(nw, true);          // this session stays valid on the new key
            topicMemo = null; owner.topic = ownerTopic(nw); saveDev();   // private notification topic follows the new key
            say('SYS', '🔑 Owner key changed from the Owner panel', null, 'ok');
            return send(res, 200, { ok: true, key: nw, topic: owner.topic });
          }
          return send(res, 200, { ok: true });
        }
        if (url.pathname === '/api/owner/lock') {   /* v2.0.81 👑 owner switch: turn the password lock OFF / ON from the Owner panel */
          if (body.op === 'set' && typeof body.on === 'boolean') {
            settings.lockOn = body.on; save('settings.json', settings);
            say('SYS', body.on ? '🔒 Password lock switched ON by the owner — the app asks for a key again' : '🔓 Password lock switched OFF by the owner — the app is open to anyone with the link', null, 'ok');
          }
          return send(res, 200, { lockOn: isLocked(), locked: isLocked() });
        }
        if (url.pathname === '/api/owner/settings' && typeof body.lockOn === 'boolean') { settings.lockOn = body.lockOn; save('settings.json', settings); say('SYS', body.lockOn ? '🔒 Password lock switched ON by the owner' : '🔓 Password lock switched OFF by the owner — the app is open to anyone with the link', null, 'ok'); }
        if (url.pathname === '/api/owner/settings' && body.primeQMin != null && PQ_MARKS.includes(+body.primeQMin) && +body.primeQMin !== settings.primeQMin) { settings.primeQMin = +body.primeQMin; save('settings.json', settings); say('SYS', settings.primeQMin ? `Quality pass mark set to ${settings.primeQMin} by the owner — only signals scoring ${settings.primeQMin}+ are released` : 'Quality pass mark switched OFF by the owner', null, 'ok'); }
        if (url.pathname === '/api/owner/settings' && typeof body.simple === 'boolean') { settings.simple = body.simple; save('settings.json', settings); say('SYS', body.simple ? '✨ Simple app: alerts from hidden engines OFF' : '🔔 Alerts from hidden engines back ON (owner)', null, 'ok'); }
        if (url.pathname === '/api/owner/settings') { if (body.ui === 'new' || body.ui === 'old') { settings.ui = body.ui; save('settings.json', settings); say('SYS', 'App look switched to ' + (body.ui === 'old' ? 'CLASSIC' : 'NEW') + ' by the owner', null, 'ok'); } if (typeof body.notifyNew === 'boolean') owner.notifyNew = body.notifyNew; if (typeof body.notifyAlerts === 'boolean') owner.notifyAlerts = body.notifyAlerts; }
        if (url.pathname === '/api/owner/plus') { if (typeof body.public === 'boolean') { settings.plusPublic = body.public; save('settings.json', settings); say('SYS', 'Prime Plus alerts → ' + (body.public ? 'everyone' : 'owner only'), null, 'ok'); } return send(res, 200, { ok: true, public: !!settings.plusPublic }); }   // v1.9.8
        if (url.pathname === '/api/owner/announce' && req.method === 'POST') {   /* v2.3.37 📣 owner notice to EVERY phone with alerts on (web push + ntfy + the Android app's alert list), lock or not */
          const title = String(body.title || '').slice(0, 120).trim(), text = String(body.body || '').slice(0, 600).trim(); if (!title || !text) return send(res, 400, { error: 'title and body needed' });
          Push.setGate(null); let r; try { r = await Push.sendAll({ brief: true, ann: true, o98: true, go: 'd98', desk: 'SENTINEL FX PRIME', popTest: 'A', id: 'ann-' + Date.now(), title, body: text, p: 5 }); } finally { Push.setGate(pushGate98); }
          say('SYS', '📣 Owner notice sent to every phone: ' + title, null, 'ok'); return send(res, 200, r); }
        if (url.pathname === '/api/owner/test') { const r = await Push.sendOwner({ title: '👑 Owner alerts are working', body: 'You will be notified here when a new device connects to Sentinel FX Prime.', tag: 'crown' }, owner.endpoints, owner.topic); saveDev(); return send(res, 200, r); }
        if (url.pathname === '/api/owner/forget') { owner.endpoints = owner.endpoints.filter(e => e !== body.endpoint); }
        saveDev(); return send(res, 200, { ...ownerPayload(), ct: CT.status(body.key), fl: FL.payload(CT.formTrades()) });
      }
      if (url.pathname === '/api/push/subscribe') { if (Push.subscribe(body) === -1) return send(res, 200, { ok: false, renew: true });
        /* v1.9.52v: an owner-session phone is an OWNER phone → it gets every signal / forming alert (alerts go to owner phones + members) */
        if (req.who === 'owner' && body && typeof body.endpoint === 'string' && /^https:\/\//.test(body.endpoint)) { const ep = body.endpoint, had = owner.endpoints.includes(ep);
          owner.endpoints = owner.endpoints.filter(e => e !== ep && Push.has(e)).concat(ep).slice(-10); Push.ownerPhone && Push.ownerPhone(ep); if (!had) { say('SYS', '👑 Owner phone registered for alerts (' + owner.endpoints.length + ' owner phone' + (owner.endpoints.length > 1 ? 's' : '') + ')', null, 'ok'); } saveDev(); }
        return send(res, 200, { ok: true, phones: Push.count() }); }
      if (url.pathname === '/api/push/unsubscribe') { Push.unsubscribe(body); MB.dropEndpoint(body.endpoint); return send(res, 200, { ok: true }); }
      if (url.pathname === '/api/push/test') { const dl = Math.min(60, Math.max(0, +body.delay || 0)); if (dl) { setTimeout(() => Push.sendAll({ test: true, bg: true, id: 'test-' + Date.now() }).catch(() => {}), dl * 1000); return send(res, 200, { ok: true, delay: dl, phones: Push.count() }); } return send(res, 200, await Push.sendAll({ test: true, id: 'test-' + Date.now() })); }
    }
    if (url.pathname === '/api/push/key') return send(res, 200, { key: Push.publicKey(), phones: Push.count() });
    if (url.pathname === '/api/push/latest') { const l = Push.getLatest() || {}; return send(res, 200, l.p98 && !(req.who === 'owner' || (req.member && MB.has(req.member, 'p98'))) ? {} : l); }
    if (url.pathname === '/api/alerts') { const since = +url.searchParams.get('since') || 0, ok98 = req.who === 'owner' || (req.member && MB.has(req.member, 'p98')); return send(res, 200, { now: Date.now(), strict: !!settings.strict, grades: settings.alertGrades, items: since ? Push.since(since).filter(e => (ok98 || !e.p98) && (req.who === 'owner' || !e.ownOnly) && !(req.viewer && e.ownOnly && Push.ownPriv(e)) && (!e.forV || (req.member && 'v' + req.member.id === e.forV))).map(e => { const pp = req.who === 'owner' || e.ann ? popOf(e) : null; return pp ? { ...e, ...pp } : e; }) : [] }); }   /* v2.0.65 owner items carry the middle-screen card style */
    { const m = /^\/edu\/(edu[1-6]-v\d+\.mp4)$/.exec(url.pathname); if (m) return eduVideo(m[1], req, res); }
    { const m = /^\/xmas\/song\/(\d{2})\.mp3$/.exec(url.pathname); if (m) return xmasSong(m[1], req, res); }
    { const m = /^\/fsong\/([a-z]{3,12})\.mp3$/.exec(url.pathname); if (m) return xmasSong(m[1], req, res, 'folder-songs'); }   /* v2.3.45 John: each folder plays its own song */   /* v2.3.05 real Christmas songs */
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
    // SentinelFXPrime-owner.apk allowed for download manager
    // static
    let f = url.pathname === '/' ? '/index.html' : /^\/(download|get|install)\/?$/i.test(url.pathname) ? '/download.html' : /^\/privacy\/?$/i.test(url.pathname) ? '/privacy.html' : /^\/terms\/?$/i.test(url.pathname) ? '/terms.html' : /^\/oracle\/?$/.test(url.pathname) ? '/oracle.html' : /^\/gs\/?$/.test(url.pathname) ? '/gs/index.html' : /^\/pattern-sniper\/?$/.test(url.pathname) ? '/pattern-sniper/index.html' : /^\/vane\/?$/.test(url.pathname) ? '/vane/index.html' : /^\/lab\/?$/.test(url.pathname) ? '/lab/index.html' :   /* v2.3.114 */ /^\/duel\/?$/.test(url.pathname) ? '/duel/index.html' : /^\/s3\/?$/.test(url.pathname) ? '/s3/index.html'   /* duel v2.3.115 */ : url.pathname;   /* v2.3.107 */
    f = path.join(__dirname, 'public', path.normalize(f).replace(/^(\.\.[/\\])+/, ''));
    if (!f.startsWith(path.join(__dirname, 'public'))) return send(res, 403, 'forbidden', 'text/plain');
    if (/\.apk$/.test(f)) res.setHeader('Content-Disposition', 'attachment; filename="' + path.basename(f) + '"');
    /* v2.0.96 owner: "Am still using the old version" — two faults here:
       1. index.html loaded `app.js` with no version, and the file is served from the phone's cache forever.
          The HTML is now rewritten on the way out so the URL carries the real build number.
       2. when the lock is ON, /app.js fell through to the login page and returned HTML with a 200 —
          the browser cached THAT as the script. A .js path now always gets JavaScript. */
    fs.readFile(f, (err, buf) => {
      if (err) return send(res, 404, 'not found', 'text/plain');
      if (/\.html$/.test(f)) {
        let h = buf.toString('utf8');
        if (/\.js["']/.test(h)) h = h.replace(/src="app\.js"/g, `src="app.js?v=${PRIME_BUILD}&r=${PUBLIC_ASSET_REV}"`);
        res.setHeader('Cache-Control', 'no-store, must-revalidate');
        return send(res, 200, h, 'text/html; charset=utf-8');
      }
      /* v2.1.3 owner: "why is it taking time to load markets" — the phone re-downloaded 452 KB of app.js on every
         single open because the script was only ever revalidated. The HTML already stamps the URL with ?v=BUILD,
         so a versioned script can be kept on the device for ever; a new build is a new URL. */
      const stamp = String(url.searchParams.get('v') || '');
      if (/\.(js|css)$/.test(f) && stamp && stamp === PRIME_BUILD) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      else if (/\.(js|css)$/.test(f)) res.setHeader('Cache-Control', 'no-cache');
      send(res, 200, buf, MIME[path.extname(f)] || 'application/octet-stream');
    });
  } catch (e) { console.error(e); send(res, 500, { error: e.message }); }
});
server.listen(PORT, process.env.IP || '0.0.0.0', () => { console.log(`SENTINEL FX PRIME desk on http://${process.env.IP || '0.0.0.0'}:${PORT}`); boot(); });

// keep the free host awake (Render spins down after 15 idle minutes)
const SELF_URL = (process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_URL || '').replace(/\/+$/, '');
if (SELF_URL && process.env.RENDER) setInterval(() => fetch(SELF_URL + '/api/health').catch(() => {}), 10 * 60e3);   /* v1.9.53c low traffic: self-ping only on Render */
process.on('unhandledRejection', e => console.error('unhandled', e && (e.stack || e.message)));
/* v2.3.36 ⚖️ 24/7 — John: "It has to run 24/7". This host only starts the app again when a request arrives, so after any
   exit at night the god eye slept for hours (19 Dec: 01:42→03:48, 04:25→06:28 …). Three guards:
   1 · a heartbeat through the public address every 4 min (no idle stop while alive);
   2 · before ANY exit a small detached waker calls the site a few seconds later, so the host starts a fresh process at once;
   3 · the heap is watched every 10 s — at 90 % of its cap the app hands over cleanly (with the waker) instead of dying of OOM. */
function wakeMe(sec) {
  if (wakeMe.done) return; wakeMe.done = true;
  const U = (process.env.PUBLIC_URL || '').replace(/\/+$/, ''); if (!U) return;
  try { require('child_process').spawn(process.execPath, ['-e', `setTimeout(async()=>{for(let i=0;i<8;i++){try{const r=await fetch(${JSON.stringify(U + '/api/health')},{signal:AbortSignal.timeout(25000)});if(r.status<500)break;}catch(e){}await new Promise(o=>setTimeout(o,15000));}process.exit(0)},${(sec || 4) * 1000})`],
    { detached: true, stdio: 'ignore', env: { PATH: process.env.PATH || '' } }).unref(); console.log('[24/7] waker armed — the site restarts itself in ' + (sec || 4) + ' s'); } catch (e) { console.log('[24/7] waker failed', e.message); }
}
process.on('exit', () => wakeMe(3));
/* the keeper (~/keeper.sh, started over SSH) knocks every 60 s so the host never leaves the site down; if its heartbeat is stale, start it again */
function keeperCheck() { try { const H = process.env.HOME || '', K = path.join(H, 'keeper.sh'); if (!H || !fs.existsSync(K)) return; let age = 1e12; try { age = Date.now() - fs.statSync(path.join(H, '.keeper.beat')).mtimeMs; } catch (e) { }
  if (age > 4 * 60e3) { require('child_process').spawn('setsid', ['nohup', K], { detached: true, stdio: 'ignore' }).unref(); console.log('[24/7] keeper restarted (heartbeat ' + Math.round(age / 1000) + ' s old)'); } } catch (e) { } }
setTimeout(keeperCheck, 90e3).unref?.(); setInterval(keeperCheck, 5 * 60e3).unref?.();
['SIGTERM', 'SIGINT'].forEach(sg => process.on(sg, () => { wakeMe(6); setTimeout(() => process.exit(0), 300); }));
if (process.env.PUBLIC_URL && !process.env.RENDER) setInterval(() => { try { fetch(process.env.PUBLIC_URL.replace(/\/+$/, '') + '/api/health', { signal: AbortSignal.timeout(20000) }).catch(() => { }); } catch (e) { } }, 4 * 60e3).unref?.();
let _hgAt = 0; setInterval(() => { try { const v8 = require('v8'); let h = v8.getHeapStatistics(); if (h.used_heap_size < h.heap_size_limit * 0.9 || Date.now() - _hgAt < 60e3) return; _hgAt = Date.now();
  try { if (typeof global.gc === 'function') global.gc(); } catch (e) { } h = v8.getHeapStatistics();
  if (h.used_heap_size >= h.heap_size_limit * 0.95) { console.log('[24/7] heap ' + Math.round(h.used_heap_size / 1048576) + '/' + Math.round(h.heap_size_limit / 1048576) + ' MB — clean hand-over before an out-of-memory crash'); wakeMe(4); setTimeout(() => process.exit(0), 500); } } catch (e) { } }, 10e3).unref?.();
process.on('uncaughtException', e => console.error('uncaught', e && (e.stack || e.message)));
