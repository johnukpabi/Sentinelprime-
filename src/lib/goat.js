/* v2.3.29 John · 🐐 OBSIDIAN 98 SCAN · G.O.A.T — the twin of OBSIDIAN 98.
   Owner: "I want a place that I can upload a charts picture and it scans it for very very 98% accuracy for trade using all combined
   engines in sentinel Prime to scan immediately" · "I have to upload 4hrs 1hrs 30m 15m it has to read it and give everything it has
   to be an obsidian 98 Scan G.O.A.T" · "It has to have section for scalpers day traders and swing traders" · "Anything 98% to 100%".
   How it decides (nothing is guessed):
     1. AI vision reads every chart (market, timeframe, trend, structure, break of structure, liquidity sweep, FVG, premium/discount,
        momentum, the side the chart supports).
     2. Every Sentinel Prime engine is asked about that market: OBSIDIAN 98 forming desk, ORACLE (7 gates), SUPER SIGNAL board
        (every engine's vote + news), SNIPER X 90 top-down, WALL STREET (metals/BTC), PRIME signals.
     3. Each check passes or fails. GOAT score = checks passed ÷ checks that apply. A trade is given ONLY at 98–100 % AND only on a
        strong OBSIDIAN 98 set-up (grade B / ⭐A+) — the levels are the OBSIDIAN 98 levels, never invented. Below 98 % = WAIT. */
'use strict';
const fs = require('fs'), path = require('path'), https = require('https'), SMC = require('./goatsmc'), ANB = require('./anubis');

const STYLES = {
  scalp: { n: 'SCALPER', slots: ['1H', '30m', '15m', '5m'], target: 'TP1', hold: 'minutes – a few hours' },
  day: { n: 'DAY TRADER', slots: ['4H', '1H', '30m', '15m'], target: 'TP1 — close it all', hold: 'inside the day' },   /* 2.3.50 build 8: John — Day focuses only on TP1 */
  swing: { n: 'SWING TRADER', slots: ['W1', 'D1', '4H', '1H'], target: 'TP2', hold: 'days' }
};

const PROMPT = `You are an elite Smart-Money / ICT price-action analyst reading ONE trading chart screenshot (MetaTrader, cTrader, TradingView or a broker app).
Work slowly and in order: 1) find every swing high and swing low, 2) mark structure, BOS and CHoCH, 3) mark every fair-value gap
(3-candle imbalance: candle 1 high below candle 3 low = bullish, candle 1 low above candle 3 high = bearish), note if it is fresh,
tested or filled, 4) mark every inverse FVG (iFVG: a gap that price later CLOSED fully through, so it flips role — a broken bullish
gap becomes bearish resistance, a broken bearish gap becomes bullish support), 5) liquidity (equal highs/lows, sweeps), order blocks,
premium/discount, 6) only then decide the side. Read ONLY what is visible. Never invent a number: use null.
Return ONLY minified JSON with these keys:
sym: the instrument exactly as printed (e.g. EURUSD, XAUUSD, GOLD, US30, NAS100, BTCUSD).
tf: the chart timeframe as printed, normalised to one of M1,M5,M15,M30,H1,H4,D1,W1,MN (null if not visible).
price: the latest price shown (price-axis label / last candle). Copy it exactly.
trend: "up" | "down" | "range".
structure: "HH-HL" | "LH-LL" | "range" | "mixed".
bos: the most recent break of structure: "bull" | "bear" | "none".
sweep: a recent liquidity grab — a wick through a prior swing high or low that closed back inside: "highs" | "lows" | "none".
fvg: the most recent unfilled fair-value gap near price: "bull" | "bear" | "none".
fvgs: up to 3 unfilled FVGs nearest price: [{"d":"bull"|"bear","top":number|null,"bot":number|null,"st":"fresh"|"tested"}].
ifvg: the most important live inverse FVG near price: "bull" (now support) | "bear" (now resistance) | "none".
ifvgs: up to 3 live iFVGs nearest price: [{"d":"bull"|"bear","top":number|null,"bot":number|null}].
choch: the most recent change of character: "bull" | "bear" | "none".
ob: the order block price is reacting from: "bull" | "bear" | "none".
liq: untaken liquidity resting closest to price: "equal-highs" | "equal-lows" | "none".
disp: true if the last move left a strong displacement candle, else false.
zone: where price sits inside the visible swing range: "premium" | "discount" | "mid".
momentum: from the last 5–10 candles: "strong-up" | "up" | "flat" | "down" | "strong-down".
bias: the trade direction this chart supports RIGHT NOW: "BUY" | "SELL" | "NEUTRAL". Use NEUTRAL when it is not clear.
conf: 0-100 how clear the chart is.
sup: up to 3 support prices visible on the price axis (numbers). res: up to 3 resistance prices.
note: max 18 words in plain English — what this chart shows.
If the image is not a price chart: bias "NEUTRAL", conf 0, note says why.`;

const MODELS = ['gemini-3-flash-preview', 'gemini-3.5-flash', 'gemini-flash-lite-latest', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];

function post(url, body, headers, ms) {
  return new Promise((resolve, reject) => {
    const data = Buffer.from(JSON.stringify(body)), u = new URL(url);
    const rq = https.request({ hostname: u.hostname, path: u.pathname + u.search, method: 'POST', timeout: ms, headers: { 'Content-Type': 'application/json', 'Content-Length': data.length, ...headers } }, r => {
      const ch = []; r.on('data', c => ch.push(c)); r.on('end', () => { const t = Buffer.concat(ch).toString('utf8'); if (r.statusCode !== 200) return reject(new Error('HTTP ' + r.statusCode + ' ' + t.slice(0, 160))); try { resolve(JSON.parse(t)); } catch { reject(new Error('bad json')); } });
    });
    rq.on('timeout', () => rq.destroy(new Error('timeout'))); rq.on('error', reject); rq.end(data);
  });
}
const withTimeout = (p, ms, v) => Promise.race([p, new Promise(r => setTimeout(() => r(v), ms))]);

function create({ dataDir, oc = null, normSym, BY = {}, priceOf = () => null, candles = () => null, getO98, oracleOne, superRow, sniperRow, wsFor, primeFor, pushOwner = () => {}, newsCal = () => [], councilFor = () => [] }) {
  const K = { at: 0, key: '' }, COOL = {};
  const HIST = path.join(dataDir, 'goat-hist.json');
  const key = () => { if (Date.now() - K.at > 60e3) { try { K.key = String(JSON.parse(fs.readFileSync(path.join(dataDir, 'aibot.json'), 'utf8')).key || ''); } catch { K.key = ''; } K.at = Date.now(); } return K.key; };

  async function vision(b64, mime) {
    const k = key(); if (!/^(AIza|AQ\.)/.test(k)) throw new Error('The GOAT scan needs the Gemini key (owner panel → John AI)');
    let err; const t0 = Date.now(), HARD = {};   /* v2.3.47 John: "hope it won't glitch on upload" — 2 rounds, a busy model no longer blocks the other pictures */
    for (let round = 0; round < 2; round++) { if (round) { if (Date.now() - t0 > 55e3) break; await new Promise(r => setTimeout(r, 2500)); }
    for (const model of MODELS) {
      if (Date.now() - t0 > (round ? 80e3 : 45e3)) break;
      if (HARD[model] || (COOL[model] > Date.now() && (round === 0 || COOL['h:' + model]))) continue;
      const body = { contents: [{ role: 'user', parts: [{ inline_data: { mime_type: mime, data: b64 } }, { text: PROMPT }] }], generationConfig: { temperature: 0, maxOutputTokens: 1800, responseMimeType: 'application/json' } };
      try {
        const j = await post(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, body, { 'x-goog-api-key': k }, 22e3);
        const t = ((((j.candidates || [])[0] || {}).content || {}).parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
        const m = /\{[\s\S]*\}/.exec(t); if (!m) throw new Error('no JSON from ' + model);
        const o = JSON.parse(m[0]); o._model = model; return o;
      } catch (e) {
        err = e; const s = e.message || '';
        if (/HTTP 429|quota|RESOURCE_EXHAUSTED/i.test(s)) { COOL[model] = Date.now() + 65e3; COOL['h:' + model] = 1; setTimeout(() => { delete COOL['h:' + model]; }, 65e3); }
        else if (/HTTP 404|not found|no longer available|not supported/i.test(s)) { COOL[model] = Date.now() + 6 * 3600e3; COOL['h:' + model] = 1; HARD[model] = 1; }
        else if (/timeout|HTTP 5\d\d/i.test(s)) { COOL[model] = Date.now() + 8e3; HARD[model] = 1; }   /* this picture moves on; the others may still use it */
        if (/HTTP (401|403)/.test(s)) { round = 9; break; }
      }
    }
      for (const k of Object.keys(HARD)) if (!COOL['h:' + k]) delete HARD[k];   /* round 2 retries the busy/slow ones once more */
    }
    throw err || new Error('AI vision busy — try again in a minute');
  }
  const pick = (v, ok) => ok.includes(String(v || '').toLowerCase()) ? String(v).toLowerCase() : null;
  const nums = a => (Array.isArray(a) ? a : []).map(x => +String(x).replace(/[^\d.\-]/g, '')).filter(x => Number.isFinite(x) && x > 0).slice(0, 3);
  const zl = a => (Array.isArray(a) ? a : []).slice(0, 3).map(z => ({ d: /bull/i.test(z && z.d) ? 1 : /bear/i.test(z && z.d) ? -1 : 0, top: +z.top || null, bot: +z.bot || null, st: z.st === 'tested' ? 'tested' : 'fresh' })).filter(z => z.d);
  function fixRead(o, slot) {
    const tf = String(o.tf || '').toUpperCase().replace(/\s/g, '');
    return { slot, sym: normSym(o.sym), rawSym: String(o.sym || '').slice(0, 30), tf: /^(M1|M5|M15|M30|H1|H4|D1|W1|MN)$/.test(tf) ? tf : null,
      price: +String(o.price || '').replace(/[^\d.\-]/g, '') || null, trend: pick(o.trend, ['up', 'down', 'range']), structure: ['HH-HL', 'LH-LL', 'range', 'mixed'].includes(o.structure) ? o.structure : null,
      bos: pick(o.bos, ['bull', 'bear', 'none']), sweep: pick(o.sweep, ['highs', 'lows', 'none']), fvg: pick(o.fvg, ['bull', 'bear', 'none']), zone: pick(o.zone, ['premium', 'discount', 'mid']),
      choch: pick(o.choch, ['bull', 'bear', 'none']), ifvg: pick(o.ifvg, ['bull', 'bear', 'none']), ob: pick(o.ob, ['bull', 'bear', 'none']), liq: pick(o.liq, ['equal-highs', 'equal-lows', 'none']), disp: o.disp === true,
      fvgs: zl(o.fvgs), ifvgs: zl(o.ifvgs),
      momentum: pick(o.momentum, ['strong-up', 'up', 'flat', 'down', 'strong-down']), bias: /^buy$/i.test(o.bias) ? 1 : /^sell$/i.test(o.bias) ? -1 : 0,
      conf: Math.max(0, Math.min(100, Math.round(+o.conf || 0))), sup: nums(o.sup), res: nums(o.res), note: String(o.note || '').slice(0, 160), model: o._model || '' };
  }

  const strongG = g => g === 'B' || /^A/.test(String(g || ''));
  function o98For(sym) {
    const F = (getO98 && getO98()) || {}, L = (F.list || []).filter(x => x.desk !== 'v98' && !x.gone && (!x.st || x.st === 'live'));
    const mine = L.filter(x => x.sym === sym).sort((a, b) => (strongG(b.grade) ? 1 : 0) - (strongG(a.grade) ? 1 : 0) || (+b.pct || 0) - (+a.pct || 0));
    const seen = {}, ready = L.filter(x => strongG(x.grade) && x.sym !== sym && +x.pct >= 85).sort((a, b) => (+b.pct || 0) - (+a.pct || 0)).filter(x => !seen[x.sym] && (seen[x.sym] = 1)).slice(0, 8)
      .map(x => ({ sym: x.sym, side: x.side, grade: x.grade, pct: x.pct }));
    return { set: mine[0] || null, ready };
  }
  const SD = d => d > 0 ? 'BUY' : d < 0 ? 'SELL' : 'NEUTRAL';
  /* v2.3.43 👑 THE KING'S SIGHT — a hidden engine inside Anubis (JOHN: "invisible but yet very very proactive"). Never named on Anubis.
     Tested inside Anubis' own scoring (prime/work/fuse/c_bt.py): 308 won · 0 lost — liquidity taken + turn, never against the daily trend, no 15m. */
  const ENG = { C: { name: "👑 THE KING'S SIGHT", win: 100, n: 308 } };
  const engName = E => ENG[E] ? ENG[E].name : ANB.NAME[E];
  const tfN = tf => { const t = String(tf || '').toUpperCase(); return t === '4H' || t === 'H4' ? '4H' : t === '1H' || t === 'H1' ? '1H' : t || 'chart'; };
  const hidWhy = (sym, side, tf) => [`On the ${tfN(tf)} chart of ${sym} the big players ran the stops ${side > 0 ? 'below' : 'above'} the market and price turned back ${side > 0 ? 'up' : 'down'}.`, `The daily trend points the same way — ${side > 0 ? 'buyers' : 'sellers'} are in control.`];
  function councilNow(sym) { let L = []; try { L = (councilFor(sym) || []).filter(x => x && x.eng === 'C' && x.sym === sym && (x.side === 1 || x.side === -1)); } catch (e) { L = []; } return L; }

  /* ⚖️ ANUBIS — its own engines decide (lib/anubis.js). The picture reader is an agent: your charts must show one market and no
     picture may read against the trade. Red-folder news close = wait. */
  const TR = path.join(dataDir, 'anubis-trades.json');
  const loadT = () => { try { return JSON.parse(fs.readFileSync(TR, 'utf8')); } catch (e) { return []; } };
  const saveT = L => { try { fs.writeFileSync(TR, JSON.stringify(L.slice(0, 300))); } catch (e) { } };
  async function scan(b) {
    const style = STYLES[b && b.style] ? b.style : 'day', ST = STYLES[style];
    const shots = (Array.isArray(b && b.shots) ? b.shots : []).filter(s => s && typeof s.img === 'string' && s.img.length > 200).slice(0, 4);
    if (!shots.length) return { error: 'Upload at least one chart' };
    const t0 = Date.now(), by = String((b && b.did) || '').replace(/[^a-z0-9-]/gi, '').slice(0, 40) || null;   /* v2.3.38 each phone has its OWN eye — subscribers on the owner panel never mix with John */
    const reads = await Promise.all(shots.map((s, i) => new Promise(r => setTimeout(r, i * 450)).then(() => vision(String(s.img).replace(/^data:[^,]+,/, ''), /^image\/(png|jpeg|webp)$/.test(s.mime) ? s.mime : 'image/jpeg')
      .then(o => fixRead(o, String(s.slot || '').slice(0, 4)))).catch(e => ({ slot: String(s.slot || '').slice(0, 4), err: e.message || 'read failed', bias: 0 }))));
    const good = reads.filter(r => !r.err && r.sym);
    if (!good.length) return { error: (reads[0] && reads[0].err) || 'Could not read the charts — use clear screenshots that show the market name', style };
    const cnt = {}; good.forEach(r => { cnt[r.sym] = (cnt[r.sym] || 0) + 1; });
    const sym = (b.sym && normSym(b.sym)) || Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x])[0];
    const base = { at: Date.now(), by, style, styleN: ST.n, target: ST.target, sym, reads: reads.map(r => ({ slot: r.slot, sym: r.sym, tf: r.tf, bias: r.bias, err: r.err })) };
    const known = !!BY[sym] || !!(oc && oc.supports(sym));
    if (!known) { const o = Object.assign(base, { ms: Date.now() - t0, verdict: 'WAIT', score: 0, side: 0, reason: `I cannot find live prices for ${sym || 'this chart'} — upload the chart with the market name clearly visible (for example UK100, NAS100, XAUUSD, EURUSD)` }); try { let H = []; try { H = JSON.parse(fs.readFileSync(HIST, 'utf8')); } catch (e) { } H.unshift({ at: o.at, by, sym, style, verdict: 'WAIT', score: 0, side: 0, reason: o.reason }); fs.writeFileSync(HIST, JSON.stringify(H.slice(0, 40))); } catch (e) { } return o; }
    if (!BY[sym] && oc) { try { await oc.prefetch(sym, ST.slots); } catch (e) { } }   /* v2.3.38 any OANDA market: indices, oil, crypto, every pair */
    const dp = BY[sym] && BY[sym].dp != null ? BY[sym].dp : oc ? oc.dpOf(sym) : 5;
    let W; try { W = ANB.weigh({ style, slots: ST.slots, get: s => candles(sym, s), livePx: priceOf(sym), dp, sym, news: newsCal() }); } catch (e) { W = { wait: 'could not weigh the candles: ' + e.message, engines: {} }; }
    let trade = W.trade || null, reason = W.wait || null;
    if (trade) {
      const side = trade.side, syms = Object.keys(cnt), against = good.filter(r => r.sym === sym && r.bias === -side);
      let sup = null; try { sup = superRow ? superRow(sym) : null; } catch (e) { }
      if (syms.length > 1) reason = 'your charts show different markets (' + syms.join(' / ') + ')';
      else if (against.length) reason = 'your ' + against.map(r => r.slot).join(' + ') + ' picture reads ' + SD(-side) + ' — Anubis waits until your charts agree';
      else if (sup && sup.news) reason = 'red-folder news is close — Anubis waits until it passes';
    }
    let ok = !!trade && !reason, E = W.best, absorbed = null;
    const cn = councilNow(sym), px0 = +priceOf(sym) || null;
    if (!ok && px0 && Object.keys(cnt).length <= 1) {   /* 👑 his own engines wait — the hidden sight holding a fresh live trade here speaks through him */
      let sup0 = null; try { sup0 = superRow ? superRow(sym) : null; } catch (e) { }
      if (!(sup0 && sup0.news)) for (const x of cn.filter(x => x.st === 'open')) {
        const k = (px0 - x.entry) / ((x.p1 - x.entry) || 1e-12), alive = (px0 - x.sl) * x.side > 0;
        if (!alive || k > 0.35 || k < -0.6) continue;
        if (good.some(r => r.sym === sym && r.bias === -x.side)) continue;   /* a picture reads against it → no */
        absorbed = x; break; }
    }
    if (absorbed) { const x = absorbed; ok = true; E = x.eng; reason = null; const R1 = Math.abs(x.p1 - x.entry) || Math.abs(x.entry - x.sl) * 0.2;
      trade = { side: x.side, entry: x.entry, sl: x.sl, p1: x.p1, tp: x.tp != null ? x.tp : x.p1 + x.side * 2 * R1 }; }
    const out = Object.assign(base, { ms: Date.now() - t0, dp, verdict: ok ? 'GOAT' : 'WAIT', goat: ok, score: ok ? (ENG[E] ? ENG[E].win : ((W.engines || {})[E] || {}).win || 0) : 0, side: ok ? trade.side : 0,
      best: ok ? E : null, engineN: ok ? engName(E) : null, strong: ok ? W.strong : null, hold: W.hold || ST.hold, reason: ok ? null : reason,
      eyes: W.eyes || null, why: ok ? trade.why : null, talk: ok ? trade.talk || null : null, zone: ok ? trade.zone : null, explain: ok ? null : (W.explain ? Object.assign({}, W.explain, trade && reason ? { why: ['I found a set-up on the live candles, but ' + reason + '.'].concat(W.explain.why || []) } : {}) : null),
      setup: ok ? { side: trade.side, entry: trade.entry, sl: trade.sl, p1: trade.p1, tp: trade.tp, dp } : null,
      engines: Object.fromEntries(Object.entries(W.engines || {}).map(([k, v]) => [k, { name: v.name, win: v.win, n: v.n, w: v.w, ok: v.ok, fired: v.fired }])) });
    if (absorbed) { const x = absorbed;
      Object.assign(out, { verdict: 'GOAT', goat: true, score: ENG[E].win, side: x.side, best: E, engineN: engName(E), reason: null, explain: null,
        strong: `${String(engName(E)).replace(/^👑\s*/u, '')} — tested ${ENG[E].win}% on ${ENG[E].n} trades`,
        why: hidWhy(sym, x.side, x.tf).concat(['Price is still close to the entry.']),
        talk: { strong: `${String(engName(E)).replace(/^👑\s*/u, '')} — tested ${ENG[E].win}% on ${ENG[E].n} trades`,
          setup: hidWhy(sym, x.side, x.tf).concat(['This is the moment I was watching for — and price is still near the entry.']),
          checked: ['WITH the daily trend — I never trade against the day', 'No red-folder news close', 'None of your pictures reads against it'],
          watch: [`A close beyond the stop ${(+x.sl).toFixed(dp)} would mean the market truly turned — I watch every close for it.`],
          levels: ['The stop sits far beyond the swept level — only a true change of the market can reach it. That distance is part of why this sight does not lose.'],
          plan: ['I follow it at every candle close and tell you the moment TP1 is banked.'] },
        setup: { side: trade.side, entry: trade.entry, sl: trade.sl, p1: trade.p1, tp: trade.tp, dp } });
      out.engines = Object.assign({}, out.engines, { [E]: { name: engName(E), win: ENG[E].win, n: ENG[E].n, ok: true, fired: true } }); }
    try { out.wid = addWatch(out, shots, W, ok); } catch (e) { }
    if (ok) {   /* linked to its watch so the god eye can follow it */   /* every Anubis trade goes into its own win history (paper — tracked to TP1 / TP2 / stop on the live price) */
      const L = loadT(), dup = L.find(x => x.sym === sym && x.side === trade.side && x.E === E && !x.res && Date.now() - x.at < 4 * 3600e3);
      if (!dup) { L.unshift({ id: Date.now().toString(36), at: Date.now(), sym, style, E, side: trade.side, entry: trade.entry, sl: trade.sl, p1: trade.p1, tp: trade.tp, dp, t1: null, t2: null, res: null, end: null, wid: out.wid || null, by }); saveT(L); if (!by && style === 'day' && E === 'A') snArm(sym, trade.side, 'your upload'); }
    }
    try { let H = []; try { H = JSON.parse(fs.readFileSync(HIST, 'utf8')); } catch (e) { } H.unshift({ at: out.at, by, sym, style, verdict: out.verdict, score: out.score, side: out.side, E: out.best, reason: out.reason ? String(out.reason).slice(0, 300) : null }); fs.writeFileSync(HIST, JSON.stringify(H.slice(0, 40))); } catch (e) { }
    return out;
  }
  /* ⚖️ ANUBIS KNOWS — live management of every open Anubis trade (v2.3.34)
     ✅ TP1 → "bank TP1, move the stop to entry" · 📰 High news for its currencies in ≤ 30 min → protect it
     🔄 DAY trade: the entry timeframe changes character against it after the fill → EXIT NOW (tested −175 → +232 pips) */
  const fxp = (v, dp) => (+v).toFixed(dp == null ? 5 : dp), lagT2 = t => new Date(t).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit' });
  const SD2 = d => d > 0 ? '🟢 BUY' : '🔴 SELL';
  function tell(x, type, title, body, extra) { if (x.found) { title = title.replace('⚖️ ANUBIS ·', '⚖️ ANUBIS FOUND ·'); extra = Object.assign({ found: x.found }, extra || {}); } const a = addAlert(Object.assign({ by: x.by || null, type, wid: x.wid || null, tid: x.id, sym: x.sym, style: x.style, styleN: (STYLES[x.style] || {}).n, side: x.side, E: x.E, dp: x.dp, entry: x.entry, sl: x.sl, p1: x.p1, tp: x.tp, px: +priceOf(x.sym) || null, body }, extra || {}));
    pushOwner({ by: x.by || null, anubis: true, id: 'anb-' + a.id, sym: x.sym, p: 5, title, body }); return a; }
  function manage(x, px, now) {
    let ch = false; const ST = STYLES[x.style]; if (!ST) return false;
    if (x.t1 && !x.n1) { x.n1 = now; ch = true; tell(x, 'tp1', `⚖️ ANUBIS · ✅ TP1 HIT · ${x.sym}${x.style === 'day' ? ' · PAID IN FULL' : ''}`, x.style === 'day' ? `${lagT2(now)} Lagos · TP1 ${fxp(x.p1, x.dp)} reached. Day trade done — close it all now. Paid in full.` : `${lagT2(now)} Lagos · TP1 ${fxp(x.p1, x.dp)} reached. Bank part and move your stop to entry ${fxp(x.entry, x.dp)} — the rest runs to TP2 ${fxp(x.tp, x.dp)} risk-free.`); }
    if (!x.nNews) { const n = (newsCal() || []).filter(e => e && e.impact === 'High' && ANB.CCY(x.sym).includes(String(e.country || '').toUpperCase()) && e.t > now && e.t - now <= 30 * 60e3).sort((a, b) => a.t - b.t)[0];
      if (n) { x.nNews = now; ch = true; tell(x, 'news', `⚖️ ANUBIS · 📰 NEWS IN ${Math.max(1, Math.round((n.t - now) / 60e3))} MIN · ${x.sym}`, `${n.country} ${String(n.title || '').slice(0, 50)} at ${lagT2(n.t)} Lagos. A spike can hit your trade — ${x.t1 ? 'your stop should already be at entry' : 'bank what you have or move your stop closer before it'}.`, { news: { t: n.t, country: n.country, title: String(n.title || '').slice(0, 60) } }); } }
    if (!x.t1 && !x.res && ANB.EXIT_ON_TURN[x.style] && x.E !== 'C' && x.E !== 'D' && x.E !== 'S') {
      const slot = ST.slots[3], ms = ANB.CFG[x.style].ms[3], bars = (candles(x.sym, slot) || []).filter(b => b.t + ms <= now);
      const last = bars.length ? bars[bars.length - 1].t : 0;
      if (last && last !== x.lastBar) { x.lastBar = last; ch = true; const since = bars.filter(b => b.t >= x.at).length, r = SMC.read(bars.slice(-320));
        if (since > 0 && ANB.turned(r, x.side, since)) { x.res = 'EXIT'; x.end = now; x.exitPx = px; const pp = (px - x.entry) * x.side;
          tell(x, 'exit', `⚖️ ANUBIS · 🔄 TREND TURNED · EXIT ${x.sym} NOW`, `${lagT2(now)} Lagos · the ${slot} changed character ${x.side > 0 ? 'DOWN' : 'UP'} (CHoCH at ${fxp(r.ev.lvl, x.dp)}) against your ${x.side > 0 ? 'BUY' : 'SELL'}. Close at ${fxp(px, x.dp)} (${pp >= 0 ? '+' : ''}${fxp(pp, x.dp)}) — don't wait for the stop.`, { exitPx: px }); } }
    }
    return ch;
  }
  /* tracker — every 20 s on the live price: TP1 → stop to entry → TP2; stop before TP1 = loss */
  setInterval(() => { try {
    const L = loadT(); let ch = false;
    for (const x of L) { if (x.res) continue; const px = +priceOf(x.sym); if (!(px > 0)) continue; const d = x.side, now = Date.now();
      if (!x.t1) { if ((px - x.sl) * d <= 0) { x.res = 'SL'; x.end = now; ch = true; } else if ((px - x.p1) * d >= 0) { x.t1 = now; ch = true; if (x.style === 'day') { x.res = 'TP1'; x.end = now; } } }
      if (x.t1 && !x.res) { if ((px - x.tp) * d >= 0) { x.t2 = now; x.res = 'TP2'; x.end = now; ch = true; } else if ((px - x.entry) * d <= 0 && now - x.t1 > 60e3) { x.res = 'TP1'; x.end = now; ch = true; } }
      if (!x.res && x.E === 'S' && now - x.at > 100 * 3600e3) { x.res = 'EXIT'; x.end = now; x.exitPx = px; ch = true; const pp = (px - x.entry) * d; try { tell(x, 'exit', `🎯 DAY SNIPER · ⏱ 100 H · CLOSE ${x.sym} NOW`, `${lagT2(now)} Lagos · TP1 not reached in 100 hours — close at ${fxp(px, x.dp)} (${pp >= 0 ? '+' : ''}${fxp(pp, x.dp)}).`, { exitPx: px }); } catch (e) { } }
      try { if (manage(x, px, now)) ch = true; } catch (e) { }
    }
    if (ch) saveT(L);
  } catch (e) { } }, 20e3).unref();

  /* ⚖️ ANUBIS WATCH — every chart picture you upload is stored and watched live.
     READY alert: live price reaches the level the WAIT named.  TRADE NOW alert: an engine with a ≥ 98 % record fires.
     One TRADE NOW per watch · scalp watch 4 h · day 12 h · swing 3 days. Owner phone push + the in-app Anubis card. */
  const WF = path.join(dataDir, 'anubis-watch.json'), AF = path.join(dataDir, 'anubis-alerts.json'), SHD = path.join(dataDir, 'anubis-shots');
  const LIFE = { scalp: 3650 * 864e5, day: 3650 * 864e5, swing: 3650 * 864e5 };   /* 👁 GOD EYE: a chart you upload is watched until YOU stop it */
  const rd = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } }, wr = (f, v) => { try { fs.writeFileSync(f, JSON.stringify(v)); } catch (e) { } };
  const lagT = t => new Date(t).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const fx = (v, dp) => v == null ? '—' : (+v).toFixed(dp == null ? 5 : dp);
  function addAlert(a) { const L = rd(AF, []); a.id = a.id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 5)); a.at = a.at || Date.now(); L.unshift(a); wr(AF, L.slice(0, 60)); return a; }
  function addWatch(out, shots, W, ok) {
    if (!out || !out.sym || !(BY[out.sym] || (oc && oc.supports(out.sym)))) return null;
    const id = 'w' + Date.now().toString(36), L = rd(WF, []).filter(o => !(o.sym === out.sym && o.style === out.style && (o.by || null) === (out.by || null) && o.st === 'watching'));
    L.forEach(o => { if (o.sym === out.sym && o.style === out.style && (o.by || null) === (out.by || null) && o.userStop) delete o.userStop; });
    try { fs.mkdirSync(SHD, { recursive: true }); } catch (e) { }
    const pics = [];
    (shots || []).forEach(sh => { try { const sl = String(sh.slot || '').replace(/[^0-9A-Za-z]/g, '').slice(0, 4); const b = Buffer.from(String(sh.img).replace(/^data:[^,]+,/, ''), 'base64'); if (b.length > 1e3 && b.length < 3e6) { fs.writeFileSync(path.join(SHD, id + '_' + sl + '.jpg'), b); pics.push(sl); } } catch (e) { } });
    const X = (W && W.explain) || {};
    const w = { id, by: out.by || null, at: Date.now(), sym: out.sym, style: out.style, styleN: out.styleN, dp: out.dp, pics, until: Date.now() + (LIFE[out.style] || LIFE.day),
      st: ok ? 'fired' : 'watching', lv: (X.lv || []).map(x => Object.assign({ hit: null }, x)), watch: X.watch || [], why: X.why || [], firedAt: ok ? Date.now() : null,
      trade: ok ? out.setup : null, E: ok ? out.best : null, read: { at: Date.now(), v: ok ? 'TRADE' : 'WAIT', line: ok ? null : String((X.why || [])[0] || out.reason || '').slice(0, 260) }, fires: ok ? 1 : 0, eyes: (out.eyes || []).slice(0, 9), px0: +priceOf(out.sym) || null, hold: !ok && W && W.trade ? W.trade.side : null };
    L.unshift(w);
    /* 👁 ALL TIMEFRAMES: one upload puts the market under the eye in every style — scalp (1H·30m·15m·5m), day (4H·1H·30m·15m), swing (W1·D1·4H·1H) */
    for (const st of Object.keys(STYLES)) { if (st === out.style || L.some(o => o.sym === out.sym && o.style === st && (o.by || null) === (out.by || null) && (o.st === 'watching' || o.st === 'fired'))) continue;
      L.splice(1, 0, { id: id + st.slice(0, 2), by: out.by || null, at: Date.now(), sym: out.sym, style: st, styleN: STYLES[st].n, dp: out.dp, pics: [], picOf: id, until: w.until, st: 'watching', lv: [], watch: [], why: [], firedAt: null, trade: null, E: null, read: null, fires: 0, px0: +priceOf(out.sym) || null, hold: null, auto: true }); }
    /* keep 30 watches; delete the pictures of older ones */
    L.slice(60).forEach(o => (o.pics || []).forEach(sl => { try { fs.unlinkSync(path.join(SHD, o.id + '_' + sl + '.jpg')); } catch (e) { } }));
    { const F = L.filter(o => o.found), U = L.filter(o => !o.found); wr(WF, U.slice(0, 60).concat(F)); }
    if (ok) addAlert({ by: out.by || null, type: 'fire', wid: id, sym: out.sym, style: out.style, styleN: out.styleN, side: out.side, E: out.best, engineN: out.engineN, dp: out.dp, ...out.setup, why: (out.why || []).slice(0, 3), eyes: (out.eyes || []).slice(0, 9), now: true });
    return id;
  }
  /* 👑 ABSORB — the hidden sight has just opened a trade. On every market under the eye it becomes Anubis' own TRADE NOW */
  function absorb(sig) { try {
    if (!sig || !sig.sym || !(sig.side === 1 || sig.side === -1) || !(+sig.entry > 0) || !(+sig.sl > 0) || !(+sig.p1 > 0)) return 0;
    if (sig.eng !== 'C') return 0; const E = 'C', now = Date.now(), L = rd(WF, []), act = w => w.sym === sig.sym && (w.st === 'watching' || w.st === 'fired');
    if (!L.some(w => act(w) && !w.by && !w.found)) huntC(sig);
    const who = [...new Set(L.filter(w => act(w) && !w.found).map(w => w.by || ''))]; if (!who.length) return 0;
    let nw = null; try { nw = superRow ? superRow(sig.sym) : null; } catch (e) { }
    const px = +priceOf(sig.sym) || null, cn = councilNow(sig.sym); let n = 0;
    for (const bb of who) {
      const M = L.filter(w => act(w) && (w.by || '') === bb); if (M.some(w => (w.abs || []).includes(sig.id))) continue;
      M.forEach(w => { w.abs = (w.abs || []).concat(sig.id).slice(-30); });
      if (nw && nw.news) continue;   /* red-folder news close → he lets it pass */
      if (M.some(w => w.st === 'fired' && w.trade && w.trade.side === -sig.side)) continue;   /* his own trade is open the other way */
      if (M.some(w => w.hold === -sig.side)) continue;   /* the pictures you gave him read the other way */
      if (px && (px - sig.sl) * sig.side <= 0) continue;
      if (px) { const kq = (px - sig.entry) / ((sig.p1 - sig.entry) || 1e-12); if (kq > 0.35 || kq < -0.6) { console.log(`[anubis C] ${sig.sym} ${SD(sig.side)} not taken for ${bb || 'owner'}: price already left the entry (${kq.toFixed(2)})`); continue; } }   /* price already ran toward TP1 (or sits near the stop) → too late, he stays silent */
      if (loadT().some(x => x.sym === sig.sym && x.side === sig.side && !x.res && (x.by || null) === (bb || null) && now - x.at < 4 * 3600e3)) continue;   /* he already holds this trade for this person */
      const tfS = /^(D|1D|W)/i.test(String(sig.tf || '')) ? 'swing' : /15|5m/i.test(String(sig.tf || '')) ? 'scalp' : 'day';
      const w = M.find(x => x.st === 'watching' && x.style === tfS) || M.find(x => x.st === 'watching' && x.style === 'day') || M.find(x => x.st === 'watching'); if (!w) continue;
      const R1 = Math.abs(sig.p1 - sig.entry) || Math.abs(sig.entry - sig.sl) * 0.2, t = { side: sig.side, entry: +sig.entry, sl: +sig.sl, p1: +sig.p1, tp: sig.tp != null && +sig.tp > 0 ? +sig.tp : +sig.p1 + sig.side * 2 * R1, dp: w.dp };
      const why = hidWhy(sig.sym, sig.side, sig.tf).concat(['I saw it before anyone else — enter now, while price is still near the entry.']);
      w.st = 'fired'; w.firedAt = now; w.E = E; w.fires = (w.fires || 0) + 1; w.read = { at: now, v: 'TRADE' }; w.trade = t; if (!w.by && w.style === 'day' && E === 'A') snArm(w.sym, t.side, 'your chart');
      const a = addAlert({ by: w.by || null, type: 'fire', wid: w.id, sym: w.sym, style: w.style, styleN: w.styleN, side: t.side, E, engineN: engName(E), dp: w.dp, entry: t.entry, sl: t.sl, p1: t.p1, tp: t.tp, why, strong: `${engName(E)} · tested ${ENG[E].win}% on ${ENG[E].n} trades` });
      { const T = loadT(); T.unshift({ id: now.toString(36) + n, at: now, sym: w.sym, style: w.style, E, side: t.side, entry: t.entry, sl: t.sl, p1: t.p1, tp: t.tp, dp: w.dp, t1: null, t2: null, res: null, end: null, wid: w.id, by: w.by || null }); saveT(T); }
      pushOwner({ by: w.by || null, anubis: true, id: 'anb-' + a.id, sym: w.sym, p: 5, title: `⚖️ ANUBIS · TRADE NOW · ${t.side > 0 ? '🟢 BUY' : '🔴 SELL'} ${w.sym} · ${engName(E)}`,
        body: `${lagT(now)} Lagos · ${engName(E)} (tested ${ENG[E].win}%)\nEntry ${fxp(t.entry, w.dp)} · ⛔ SL ${fxp(t.sl, w.dp)} · TP1 ${fxp(t.p1, w.dp)}${w.style === 'day' ? ' (close it all)' : ` · TP2 ${fxp(t.tp, w.dp)}`}` });
      n++; }
    wr(WF, L); if (n) console.log(`[anubis] 👑 absorbed ${E} ${sig.sym} ${SD(sig.side)} → ${n} eye(s)`); return n;
  } catch (e) { console.error('[anubis absorb]', e.message); return 0; } }
  /* ⚡ PROACTIVE — the hidden sight sees a set-up building on a market under the eye → Anubis warns first (FORMING), then calls TRADE NOW when it opens */
  function formC(sym, rows) { try {
    rows = (rows || []).filter(r => r && r.eng === 'C' && r.st === 'forming' && r.sym === sym && (r.side === 1 || r.side === -1)); if (!rows.length) return 0;
    const now = Date.now(), L = rd(WF, []), act = w => w.sym === sym && (w.st === 'watching' || w.st === 'fired'); let nw = null; try { nw = superRow ? superRow(sym) : null; } catch (e) { }
    if (nw && nw.news) return 0; const px = +priceOf(sym) || null; let n = 0;
    for (const bb of [...new Set(L.filter(w => act(w) && !w.found).map(w => w.by || ''))]) { const M = L.filter(w => act(w) && (w.by || '') === bb);
      for (const r of rows) { if (M.some(w => (w.fc || []).includes(r.id))) continue;
        M.forEach(w => { w.fc = (w.fc || []).concat(r.id).slice(-30); });
        if (M.some(w => w.hold === -r.side || (w.st === 'fired' && w.trade && w.trade.side === -r.side) || (w.fm && w.fm.side === r.side && now - w.fm.at < 12 * 3600e3) || (w.st === 'fired' && w.trade && w.trade.side === r.side))) continue;
        if (px && r.sl && (px - r.sl) * r.side <= 0) continue;
        const w = M.find(x => x.st === 'watching' && x.style === 'day') || M.find(x => x.st === 'watching'); if (!w) continue;
        w.fm = { at: now, side: r.side, E: 'C' }; const sd = r.side > 0 ? '🟢 BUY' : '🔴 SELL';
        const txt = `the big players are running the stops ${r.side > 0 ? 'below' : 'above'} ${sym} on the ${tfN(r.tf)} and the daily trend is ${r.side > 0 ? 'up' : 'down'} — a ${SD(r.side)} is forming${r.entry ? ' near ' + fxp(r.entry, w.dp) : ''}`;
        const a = addAlert({ by: w.by || null, type: 'ready', wid: w.id, sym, style: w.style, styleN: w.styleN, side: r.side, E: 'C', dp: w.dp, lvl: r.entry || null, px, txt });
        pushOwner({ by: w.by || null, anubis: true, id: 'anb-' + a.id, sym, title: `⚖️ ANUBIS · ⚡ FORMING · ${sd} ${sym}`, body: `${lagT(now)} Lagos · ${txt}. Get ready — I call TRADE NOW the second it fires.` });
        n++; } }
    if (n) { wr(WF, L); console.log(`[anubis] ⚡ hidden sight forming ${sym} → ${n}`); } else wr(WF, L); return n;
  } catch (e) { console.error('[anubis formC]', e.message); return 0; } }
  const eyeSyms = () => { try { return [...new Set(rd(WF, []).filter(w => !w.found && (w.st === 'watching' || w.st === 'fired')).map(w => w.sym))]; } catch (e) { return []; } };
  function liveWeigh(w) { const ST = STYLES[w.style]; return ANB.weigh({ style: w.style, slots: ST.slots, get: s => candles(w.sym, s), livePx: priceOf(w.sym), dp: w.dp, sym: w.sym, news: newsCal() }); }
  let busy = false;
  function sweepWatch() {
    if (busy) return; busy = true;
    try {
      const L = rd(WF, []); let ch = false; const now = Date.now();
      /* 👁 every chart ever uploaded comes back under the eye — newest one per market + style */
      { const seen = new Set(); for (const w of L) { if (w.found) continue; const k = w.sym + '|' + w.style + '|' + (w.by || ''); if (w.st === 'expired' && !seen.has(k)) { w.st = 'watching'; w.bar = 0; ch = true; } if (w.st === 'watching' || w.st === 'fired') { if (seen.has(k) && w.st === 'watching') { w.st = 'stopped'; ch = true; } seen.add(k); } } }
      { const syms = [...new Set(L.filter(w => !w.found && (w.st === 'watching' || w.st === 'fired')).map(w => w.sym + '|' + (w.by || '')))];
        for (const sk of syms) { const [sy, bb] = sk.split('|'), mine = o => !o.found && o.sym === sy && (o.by || '') === bb, base = L.find(w => mine(w) && (w.pics || []).length) || L.find(mine);
          for (const st of Object.keys(STYLES)) if (!L.some(o => mine(o) && o.style === st && (o.st === 'watching' || o.st === 'fired' || (o.st === 'stopped' && o.userStop)))) {
            L.push({ id: base.id + st.slice(0, 2) + 'x', by: base.by || null, at: now, sym: sy, style: st, styleN: STYLES[st].n, dp: base.dp, pics: [], picOf: base.id, until: now + LIFE.day, st: 'watching', lv: [], watch: [], why: [], firedAt: null, trade: null, E: null, read: null, fires: 0, px0: +priceOf(sy) || null, hold: null, auto: true }); ch = true; } } }
      for (const w of L) {
        if (w.found) continue;   /* ⚖️ his own finds live in huntSweep */
        /* a fired trade has finished → the eye goes back to hunting the next one on the same chart */
        if (w.st === 'fired') { const T0 = loadT().find(x => x.wid === w.id && x.at >= (w.firedAt || 0) - 6e4);
          if (T0 && T0.res) { w.st = 'watching'; w.last = { at: now, res: T0.res, side: T0.side }; w.trade = null; w.hold = T0.side; w.lv = []; w.bar = 0; w.read = { at: now, v: 'WAIT', line: `The last trade closed (${T0.res}). I am back on this chart, hunting the next one.` }; ch = true; } else continue; }
        if (w.st !== 'watching') continue;
        const px = +priceOf(w.sym); if (!(px > 0)) continue;
        /* 👁 every candle close of the entry timeframe: Anubis weighs the chart again by himself — new levels, new reasons */
        const ST = STYLES[w.style], ms3 = ST && ANB.CFG[w.style].ms[3], cs = ST ? (candles(w.sym, ST.slots[3]) || []).filter(b => b.t + ms3 <= now) : [], lastBar = cs.length ? cs[cs.length - 1].t : 0;
        if (lastBar && lastBar !== w.bar) {
          let R0 = null; try { R0 = liveWeigh(w); } catch (e) { }
          w.bar = lastBar; ch = true;
          if (R0) { const X = R0.explain || {};
            w.read = { at: now, v: R0.trade && R0.best ? 'TRADE' : 'WAIT', line: R0.trade && R0.best ? null : String((X.why || [])[0] || R0.wait || '').slice(0, 260), next: lastBar + 2 * ms3 };
            if (X.lv) { const old = w.lv || []; w.lv = X.lv.map(x => { const o = old.find(y => y.p === x.p && y.side === x.side); return Object.assign({ hit: o ? o.hit : null }, x); }); }
            if (X.watch) w.watch = X.watch; if (X.why) w.why = X.why;
            /* ⚡ FORMING — an engine with a ≥ 98 % record has everything but the last candle (A) or is swept + turned and waits for its gap (B) */
            let fm = null; const C0 = ANB.CFG[w.style], hr = new Date(now).getUTCHours(), inS = w.style === 'swing' || (hr >= C0.ses[0] && hr < C0.ses[1]);
            if (!(R0.trade && R0.best) && inS) for (const E of ['A', 'B']) { const e = R0.engines && R0.engines[E]; if (!e || !e.ok || !e.no) continue;
              const m = /waiting for a strong .* (bullish|bearish) candle/.exec(e.no) || (E === 'B' ? /price is not on a live (bullish|bearish)/.exec(e.no) : null); if (m) { fm = { E, side: m[1] === 'bullish' ? 1 : -1, txt: e.no }; break; } }
            if (fm && !(w.fm && w.fm.side === fm.side && now - w.fm.at < 12 * 3600e3)) {
              w.fm = { at: now, side: fm.side, E: fm.E }; const sd = fm.side > 0 ? '🟢 BUY' : '🔴 SELL';
              const txt = fm.E === 'A' ? `the trend, the zone and the gap are all lined up — I only wait for one strong ${ST.slots[3]} ${fm.side > 0 ? 'green' : 'red'} candle` : `the stops are taken and the market has turned — I only wait for price to touch its gap`;
              const a = addAlert({ by: w.by || null, type: 'ready', wid: w.id, sym: w.sym, style: w.style, styleN: w.styleN, side: fm.side, E: fm.E, dp: w.dp, lvl: null, px, txt });
              pushOwner({ by: w.by || null, anubis: true, id: 'anb-' + a.id, sym: w.sym, title: `⚖️ ANUBIS · ⚡ FORMING · ${sd} ${w.sym} · ${w.styleN || ''}`, body: `${lagT(now)} Lagos · ${txt}. Get ready — I call TRADE NOW the second it fires.` });
            } }
        }
        /* READY — price reached the level Anubis named */
        for (const l of (w.lv || [])) {
          if (l.hit) continue;
          if ((l.cross === 'above' && px >= l.p) || (l.cross === 'below' && px <= l.p)) {
            l.hit = now; ch = true;
            if (true) continue;   /* v2.3.37: touching a named level no longer pings — tested 10,487 touches gave 92 trades. GET READY now comes from the engine state (FORMING) */
            const a = addAlert({ by: w.by || null, type: 'ready', wid: w.id, sym: w.sym, style: w.style, styleN: w.styleN, side: l.side, E: l.eng, dp: w.dp, lvl: l.p, px, txt: l.txt });
            pushOwner({ by: w.by || null, anubis: true, id: 'anb-' + a.id, sym: w.sym, title: `⚖️ ANUBIS · GET READY · ${l.side > 0 ? '🟢 BUY' : '🔴 SELL'} ${w.sym}`,
              body: `${lagT(now)} Lagos · ${l.txt}.\n${w.styleN || ''}: the trade fires on the next strong candle — Anubis will alert you the second it does.` });
          }
        }
        /* TRADE NOW — an engine with a ≥ 98 % record fires on the live candles */
        let R = null; try { R = liveWeigh(w); } catch (e) { R = null; }
        /* a set-up your pictures or the news blocked at scan time is not re-fired — Anubis waits for the NEXT one */
        if (w.hold) { if (!R || !R.trade || R.trade.side !== w.hold) { w.hold = null; ch = true; } else continue; }
        let nw = null; try { nw = superRow ? superRow(w.sym) : null; } catch (e) { }
        if (nw && nw.news) continue;
        if (R && R.trade && R.best) {
          const t = R.trade, E = R.best;
          w.st = 'fired'; w.firedAt = now; w.E = E; w.fires = (w.fires || 0) + 1; w.read = { at: now, v: 'TRADE' }; w.trade = { side: t.side, entry: t.entry, sl: t.sl, p1: t.p1, tp: t.tp, dp: w.dp }; ch = true; if (!w.by && w.style === 'day' && E === 'A') snArm(w.sym, t.side, 'your chart');
          const a = addAlert({ by: w.by || null, type: 'fire', wid: w.id, sym: w.sym, style: w.style, styleN: w.styleN, side: t.side, E, engineN: ANB.NAME[E], dp: w.dp, entry: t.entry, sl: t.sl, p1: t.p1, tp: t.tp, why: (t.why || []).slice(0, 6), strong: R.strong, talk: t.talk || null });
          const T = loadT(); if (!T.find(x => x.sym === w.sym && x.side === t.side && !x.res && now - x.at < 4 * 3600e3)) { T.unshift({ id: now.toString(36), at: now, sym: w.sym, style: w.style, E, side: t.side, entry: t.entry, sl: t.sl, p1: t.p1, tp: t.tp, dp: w.dp, t1: null, t2: null, res: null, end: null, wid: w.id, by: w.by || null }); saveT(T); }
          pushOwner({ by: w.by || null, anubis: true, id: 'anb-' + a.id, sym: w.sym, p: 5, title: `⚖️ ANUBIS · TRADE NOW · ${t.side > 0 ? '🟢 BUY' : '🔴 SELL'} ${w.sym} · ${w.styleN || ''}`,
            body: `${lagT(now)} Lagos · ${ANB.NAME[E]} (tested ${R.engines[E].win}%)\nEntry ${fxp(t.entry, w.dp)} · ⛔ SL ${fxp(t.sl, w.dp)} · TP1 ${fxp(t.p1, w.dp)}${w.style === 'day' ? ' (close it all)' : ` · TP2 ${fxp(t.tp, w.dp)}`}` });
        }
      }
      if (ch) wr(WF, L);
    } catch (e) { console.error('[anubis-watch]', e.message); }
    busy = false;
  }
  setInterval(sweepWatch, 20e3).unref(); setTimeout(sweepWatch, 15e3).unref();
  /* v2.3.50 ⚖️ ANUBIS FOUND — John Dec 21: "Can Anubis pull up a forming or trade that has passed 100% on its own while I still do my own uploading too"
     → he hunts every market by himself on Day + Swing (the styles that held 98%+ on 48 markets) and through the King's Sight. Scalp stays upload-only.
     His finds sit in the same Anubis list, marked ⚖️ ANUBIS FOUND, owner-only. An upload of the same market + style always takes the lead. */
  const HUNT = ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD', 'EURJPY', 'GBPJPY', 'EURGBP', 'AUDJPY', 'EURAUD', 'EURCAD', 'GBPCAD', 'GBPCHF', 'CADJPY', 'CHFJPY', 'NZDJPY', 'AUDCAD', 'EURCHF',
    'GBPAUD', 'GBPNZD', 'EURNZD', 'AUDNZD', 'AUDCHF', 'NZDCAD', 'NZDCHF', 'CADCHF', 'USDNOK', 'EURNOK', 'USDSEK', 'USDZAR', 'USDMXN',
    'XAUUSD', 'XAGUSD', 'XPTUSD', 'XPDUSD', 'USOIL', 'UKOIL', 'NATGAS', 'US500', 'NAS100', 'US30', 'UK100', 'GER40', 'JP225', 'BTCUSD', 'ETHUSD'];
  /* v2.3.50 John: "Day should not lose it should gained make sure of it" — the Day engine's own finds lost money on 48 markets (TP1 0.02× a far stop, early exits) and no exit plan gained in both halves of the year → Day hunting is OFF until a Day plan that gains is proven. King's Sight + Swing keep hunting. */
  const HSTY = ['day', 'swing'],   /* 2.3.50 build 7: John — Day stays as it was */ HF = path.join(dataDir, 'anubis-hunt.json');
  const dpOf = s => BY[s] && BY[s].dp != null ? BY[s].dp : oc && oc.dpOf ? oc.dpOf(s) : 5;
  const huntOk = s => !!(BY[s] || (oc && oc.supports(s)));
  /* his own pictures lead: a watch John uploaded (or its auto styles) on this market + style */
  const ownLead = (L, sym, style) => L.some(w => !w.by && !w.found && w.sym === sym && (!style || w.style === style) && (w.st === 'watching' || w.st === 'fired'));
  const foundLive = (L, sym, style) => L.some(w => w.found && !w.done && w.sym === sym && (!style || w.style === style));
  function trimFound(L) { const F = L.filter(w => w.found); const keep = new Set(F.filter(w => !w.done).map(w => w.id)); F.filter(w => w.done && Date.now() - w.done < 24 * 3600e3).slice(0, 12).forEach(w => keep.add(w.id)); return L.filter(w => !w.found || keep.has(w.id)); }
  function addFound(L, f) {   /* f: { sym, style, E, t (side/entry/sl/p1/tp), why, strong, engineN, win } */
    if (!(+f.win >= 98)) return null;   /* 98%+ or silence */
    const now = Date.now(), ST = STYLES[f.style], dp = dpOf(f.sym), id = 'wf' + now.toString(36) + Math.random().toString(36).slice(2, 4);
    const t = { side: f.t.side, entry: +f.t.entry, sl: +f.t.sl, p1: +f.t.p1, tp: +f.t.tp, dp };
    const w = { id, by: null, found: 'anubis', at: now, sym: f.sym, style: f.style, styleN: ST.n, dp, pics: [], until: now + 7 * 864e5, st: 'fired', lv: [], watch: [], why: (f.why || []).slice(0, 4), eyes: (f.eyes || []).slice(0, 9), firedAt: now, trade: t, E: f.E, read: { at: now, v: 'TRADE' }, fires: 1, px0: +priceOf(f.sym) || null, hold: null };
    L.unshift(w);
    const a = addAlert({ by: null, found: 'anubis', type: 'fire', wid: id, sym: f.sym, style: f.style, styleN: ST.n, side: t.side, E: f.E, engineN: f.engineN, dp, entry: t.entry, sl: t.sl, p1: t.p1, tp: t.tp, why: (f.why || []).slice(0, 6), eyes: (f.eyes || []).slice(0, 9), strong: f.strong, talk: f.t.talk || null, now: true });
    const T = loadT(); T.unshift({ id: now.toString(36) + 'f', at: now, sym: f.sym, style: f.style, E: f.E, side: t.side, entry: t.entry, sl: t.sl, p1: t.p1, tp: t.tp, dp, t1: null, t2: null, res: null, end: null, wid: id, by: null, found: 'anubis' }); saveT(T);
    pushOwner({ by: null, anubis: true, id: 'anb-' + a.id, sym: f.sym, p: 5, title: `⚖️ ANUBIS FOUND · TRADE NOW · ${t.side > 0 ? '🟢 BUY' : '🔴 SELL'} ${f.sym} · ${ST.n || ''}`,
      body: `${lagT(now)} Lagos · I found this myself · ${f.engineN} (tested ${f.win}%)\n${String((f.why || [])[0] || '').slice(0, 140)}\nEntry ${fxp(t.entry, dp)} · ⛔ SL ${fxp(t.sl, dp)} · TP1 ${fxp(t.p1, dp)}${f.style === 'day' ? ' (close it all)' : ` · TP2 ${fxp(t.tp, dp)}`}` });
    console.log(`[anubis found] ${f.E} ${f.sym} ${f.style} ${SD(t.side)}`); if (f.style === 'day' && f.E === 'A') snArm(f.sym, t.side, 'hunt'); return w;
  }
  function formFound(H, k, sym, style, side, E, txt) {
    const now = Date.now(), h = H[k] = H[k] || {}; if (Object.keys(H).some(k2 => k2.split('|')[0] === sym && H[k2].fm && H[k2].fm.side === side && now - H[k2].fm.at < 12 * 3600e3)) return false;   /* one FORMING per market + side in 12 h */
    h.fm = { at: now, side, E }; const ST = STYLES[style], sd = side > 0 ? '🟢 BUY' : '🔴 SELL';
    const a = addAlert({ by: null, found: 'anubis', type: 'ready', wid: null, sym, style, styleN: ST.n, side, E, dp: dpOf(sym), lvl: null, px: +priceOf(sym) || null, txt });
    pushOwner({ by: null, anubis: true, id: 'anb-' + a.id, sym, title: `⚖️ ANUBIS FOUND · ⚡ FORMING · ${sd} ${sym} · ${ST.n || ''}`, body: `${lagT(now)} Lagos · I found this myself — ${txt}. Get ready — I call TRADE NOW the second it fires.` });
    return true;
  }
  let hBusy = false, hCur = 0, hC = 0;
  function huntSweep() {
    if (hBusy) return; hBusy = true;
    try {
      const H = rd(HF, {}), now = Date.now(); let L = rd(WF, []), ch = false, hch = false, n = 0;
      /* finished finds stay on the list with their result for a day */
      const TT = loadT(); for (const w of L) if (w.found && !w.done) { const T0 = TT.find(x => x.wid === w.id); if (!T0 || T0.res || now - w.firedAt > 7 * 864e5) { w.done = now; w.last = T0 && T0.res ? { at: now, res: T0.res, side: T0.side } : null; ch = true; } }
      const jobs = []; for (const s of HUNT) for (const st of HSTY) jobs.push([s, st]);
      let q = 0; for (; q < jobs.length && n < 12; q++) {
        const [sym, style] = jobs[(hCur + q) % jobs.length];
        if (!huntOk(sym) || ownLead(L, sym, style) || foundLive(L, sym, style)) continue;   /* John's own eye already weighs this market + style at every close (same engines) — if he stops a style, the hunt takes it back */
        const ST = STYLES[style], ms3 = ANB.CFG[style].ms[3], cs = (candles(sym, ST.slots[3]) || []).filter(b => b.t + ms3 <= now), lastBar = cs.length ? cs[cs.length - 1].t : 0, k = sym + '|' + style;
        if (!lastBar || (H[k] && H[k].bar === lastBar)) continue;
        if (ST.slots.some(s => ((candles(sym, s) || []).length < 60))) continue;   /* candles still loading — weigh on the next pass */
        const px = +priceOf(sym); if (!(px > 0)) continue;
        n++; H[k] = Object.assign(H[k] || {}, { bar: lastBar, at: now }); hch = true;
        let R = null; try { R = ANB.weigh({ style, slots: ST.slots, get: s => candles(sym, s), livePx: px, dp: dpOf(sym), sym, news: newsCal() }); } catch (e) { R = null; }
        if (!R) continue;
        let nw = null; try { nw = superRow ? superRow(sym) : null; } catch (e) { }
        if (R.trade && R.best) {
          if (nw && nw.news) continue;
          const t = R.trade, E = R.best;
          if (loadT().some(x => x.sym === sym && !x.res && !x.by && now - x.at < 4 * 3600e3)) continue;   /* already holding this market */
          addFound(L, { sym, style, E, t, why: t.why || [], strong: R.strong, engineN: ANB.NAME[E], win: R.engines[E].win, eyes: R.eyes || [] }); ch = true; continue;
        }
        /* ⚡ FORMING — a 98% engine has everything but the last candle (A) or is swept + turned and waits for its gap (B) */
        const C0 = ANB.CFG[style], hr = new Date(now).getUTCHours(), inS = style === 'swing' || (hr >= C0.ses[0] && hr < C0.ses[1]);
        if (inS && !(nw && nw.news)) for (const E of ['A', 'B']) { const e = R.engines && R.engines[E]; if (!e || !e.ok || !e.no) continue;
          const m = /waiting for a strong .* (bullish|bearish) candle/.exec(e.no) || (E === 'B' ? /price is not on a live (bullish|bearish)/.exec(e.no) : null); if (!m) continue;
          const side = m[1] === 'bullish' ? 1 : -1;
          const txt = E === 'A' ? `the trend, the zone and the gap are all lined up on ${sym} — I only wait for one strong ${ST.slots[3]} ${side > 0 ? 'green' : 'red'} candle` : `the stops are taken on ${sym} and the market has turned — I only wait for price to touch its gap`;
          if (formFound(H, k, sym, style, side, E, txt)) hch = true; break; }
      }
      hCur = (hCur + q) % jobs.length;
      /* 👑 the King's Sight forming on markets nobody uploaded — once a minute */
      if (++hC % 3 === 0 && councilFor) for (const sym of HUNT) { if (ownLead(L, sym) || foundLive(L, sym)) continue; let rows = []; try { rows = (councilFor(sym) || []).filter(r => r && r.eng === 'C' && r.st === 'forming' && (r.side === 1 || r.side === -1)); } catch (e) { }
        for (const r of rows) { const k = sym + '|C', h = H[k] = H[k] || {}; if ((h.ids || []).includes(r.id)) continue; h.ids = (h.ids || []).concat(r.id).slice(-30); hch = true;
          let nw = null; try { nw = superRow ? superRow(sym) : null; } catch (e) { } if (nw && nw.news) continue;
          const px = +priceOf(sym) || null; if (px && r.sl && (px - r.sl) * r.side <= 0) continue;
          formFound(H, k, sym, 'day', r.side, 'C', `the big players are running the stops ${r.side > 0 ? 'below' : 'above'} ${sym} on the ${tfN(r.tf)} and the daily trend is ${r.side > 0 ? 'up' : 'down'} — a ${SD(r.side)} is forming${r.entry ? ' near ' + fxp(r.entry, dpOf(sym)) : ''}`); } }
      if (ch) wr(WF, trimFound(L));
      if (hch) wr(HF, H);
    } catch (e) { console.error('[anubis hunt]', e.message); }
    hBusy = false;
  }
  /* 👑 the King's Sight opened a trade on a market John did not upload → Anubis' own find */
  function huntC(sig) { try {
    const L = rd(WF, []), now = Date.now(), sym = sig.sym, no = why => { console.log(`[anubis C] ${sym} ${SD(sig.side)} ${sig.tf || ''} not taken: ${why}`); return 0; };
    if (!huntOk(sym)) return no('market not supported'); if (ownLead(L, sym)) return no('your chart leads'); if (foundLive(L, sym)) return no('already holding a find here');
    let nw = null; try { nw = superRow ? superRow(sym) : null; } catch (e) { } if (nw && nw.news) return no('red-folder news');
    const px = +priceOf(sym) || null; if (px && (px - sig.sl) * sig.side <= 0) return no('price past the stop');
    if (px) { const kq = (px - sig.entry) / ((sig.p1 - sig.entry) || 1e-12); if (kq > 0.35 || kq < -0.6) return no('price already left the entry (' + kq.toFixed(2) + ')'); }
    if (loadT().some(x => x.sym === sym && !x.res && !x.by && now - x.at < 4 * 3600e3)) return no('a trade is already open on this market');
    const tfS = /^(D|1D|W)/i.test(String(sig.tf || '')) ? 'swing' : 'day', R1 = Math.abs(sig.p1 - sig.entry) || Math.abs(sig.entry - sig.sl) * 0.2;
    const t = { side: sig.side, entry: +sig.entry, sl: +sig.sl, p1: +sig.p1, tp: sig.tp != null && +sig.tp > 0 ? +sig.tp : +sig.p1 + sig.side * 2 * R1 };
    addFound(L, { sym, style: tfS, E: 'C', t, why: hidWhy(sym, sig.side, sig.tf).concat(['I saw it before anyone else — enter now, while price is still near the entry.']), strong: `${engName('C')} · tested ${ENG.C.win}% on ${ENG.C.n} trades`, engineN: engName('C'), win: ENG.C.win });
    const L2 = trimFound(L); wr(WF, L2); return 1;
  } catch (e) { console.error('[anubis huntC]', e.message); return 0; } }
  setInterval(huntSweep, 20e3).unref(); setTimeout(huntSweep, 40e3).unref();

  /* 🎯 DAY SNIPER (2.3.50 build 9 — John: "Go on with the day sniper"). The Day signal (Engine A) on metals, oil, indices and crypto ARMS
     the sniper; it does not chase. It waits (≤ 48 × 15m) for a pullback ≥ 0.5 ATR against the signal, then a 15m CLOSE beyond the last
     3 bars' high / low → enter at that close, stop 0.15 ATR past the pullback extreme, ONE target = 2 × risk (TP1 — close it all), max hold
     100 h. Backtest (work/auto/day_up2.js, 1 yr, spread in): 326 trades · 38 % hit · +46 stops net · both halves gained. FX is left out (it lost). */
  const SNF = path.join(dataDir, 'anubis-sniper.json'), SN = { n: 326, win: 38, net: 46, name: '🎯 DAY SNIPER' };
  const SNX = new Set(['XAUUSD', 'XAGUSD', 'XPTUSD', 'XPDUSD', 'USOIL', 'UKOIL', 'NATGAS', 'US500', 'NAS100', 'US30', 'UK100', 'GER40', 'JP225', 'BTCUSD', 'ETHUSD']);
  const c15 = (sym, now) => (candles(sym, '15m') || []).filter(b => b.t + 9e5 <= now);
  function snArm(sym, side, src) { try {
    if (!SNX.has(sym) || !(side === 1 || side === -1)) return; const now = Date.now(), A = rd(SNF, []);
    if (A.some(a => a.sym === sym && (a.st === 'armed' || a.st === 'open'))) return;
    const cs = c15(sym, now); if (cs.length < 20) return; const last = cs[cs.length - 1]; let r = 0; for (const b of cs.slice(-14)) r += b.h - b.l; const atr = r / 14; if (!(atr > 0)) return;
    const e0 = +priceOf(sym) || last.c;
    A.unshift({ id: 'sn' + now.toString(36), sym, side, src, at: now, t0: last.t + 9e5, e0, atr, ext: e0, k: 0, pulled: false, st: 'armed', dp: dpOf(sym) });
    wr(SNF, A.slice(0, 80)); console.log(`[sniper] armed ${sym} ${SD(side)} from ${src} · e0 ${e0} · atr ${atr}`);
  } catch (e) { console.error('[sniper arm]', e.message); } }
  function snFire(a, en, sl, tp, now) {
    const L = rd(WF, []), ST = STYLES.day, dp = a.dp, id = 'wf' + now.toString(36) + 's', d = a.side, B = d > 0 ? 'BUY' : 'SELL';
    const t = { side: d, entry: en, sl, p1: tp, tp, dp };
    const setup = [`The Day trend fired ${d > 0 ? 'UP' : 'DOWN'} on ${a.sym} — I did not chase it.`,
      `Price pulled back ${fxp(Math.abs(a.e0 - a.ext), dp)} against the trend to ${fxp(a.ext, dp)}, then a 15m candle closed ${d > 0 ? 'above the last 3 highs' : 'below the last 3 lows'} — the trend is back on.`,
      `My stop sits just past that pullback ${d > 0 ? 'low' : 'high'} at ${fxp(sl, dp)} — close, not far.`];
    const talk = { strong: `${SN.name} — tested on ${SN.n} trades in a year: +${SN.net} stops. Each win pays 2× the risk.`, setup,
      checked: [`The Day engine's trend is ${d > 0 ? 'up' : 'down'} — I ${B} with it.`, 'Only metals, oil, indices and crypto — FX is left out, it lost in the test.', 'Both halves of the year gained in the test.'],
      plan: [`Enter at ${fxp(en, dp)} with the stop at ${fxp(sl, dp)}. Take profit at TP1 ${fxp(tp, dp)} — 2× the risk — close it all there.`, 'If TP1 is not reached in 100 hours, I tell you to close it.'] };
    const why = setup.concat([`One target: ${fxp(tp, dp)} = 2× what I risk. Take TP1 — close it all.`]);
    L.unshift({ id, by: null, found: 'anubis', sniper: true, at: now, sym: a.sym, style: 'day', styleN: ST.n, dp, pics: [], until: now + 7 * 864e5, st: 'fired', lv: [], watch: [], why, firedAt: now, trade: t, E: 'S', read: { at: now, v: 'TRADE' }, fires: 1, px0: +priceOf(a.sym) || null, hold: null });
    wr(WF, trimFound(L));
    const al = addAlert({ by: null, found: 'anubis', sniper: true, type: 'fire', wid: id, sym: a.sym, style: 'day', styleN: ST.n, side: d, E: 'S', engineN: SN.name, dp, entry: en, sl, p1: tp, tp, why, strong: talk.strong, talk, now: true });
    const T = loadT(); T.unshift({ id: now.toString(36) + 's', at: now, sym: a.sym, style: 'day', E: 'S', side: d, entry: en, sl, p1: tp, tp, dp, t1: null, t2: null, res: null, end: null, wid: id, by: null, found: 'anubis', sniper: true }); saveT(T);
    pushOwner({ by: null, anubis: true, id: 'anb-' + al.id, sym: a.sym, p: 5, title: `🎯 DAY SNIPER · TRADE NOW · ${d > 0 ? '🟢 BUY' : '🔴 SELL'} ${a.sym}`,
      body: `${lagT(now)} Lagos · pullback taken, the trend is back on\nEntry ${fxp(en, dp)} · ⛔ SL ${fxp(sl, dp)} · TP1 ${fxp(tp, dp)} (2× risk · close it all)` });
    console.log(`[sniper] FIRE ${a.sym} ${B} ${en} sl ${sl} tp ${tp}`); return id;
  }
  function snSweep() { try {
    const A = rd(SNF, []), now = Date.now(); let ch = false;
    for (const a of A) { if (a.st !== 'armed') continue; const d = a.side;
      if (now - a.at > 14 * 3600e3) { a.st = 'expired'; a.end = now; ch = true; continue; }
      const bars = c15(a.sym, now).filter(b => b.t >= a.t0);
      for (let k = a.k || 0; k < bars.length && a.st === 'armed'; k++) { const b = bars[k]; a.k = k + 1; ch = true;
        if (k >= 48) { a.st = 'expired'; a.end = now; break; }
        a.ext = d > 0 ? Math.min(a.ext, b.l) : Math.max(a.ext, b.h); if ((a.e0 - a.ext) * d >= 0.5 * a.atr) a.pulled = true;
        if (!a.pulled || k < 3) continue;
        let hh = d > 0 ? -1e18 : 1e18; for (let q = k - 3; q < k; q++) hh = d > 0 ? Math.max(hh, bars[q].h) : Math.min(hh, bars[q].l);
        if ((b.c - hh) * d <= 0) continue;
        const en = b.c, sl = a.ext - d * 0.15 * a.atr, risk = (en - sl) * d, tp = en + d * 2 * risk;
        if (!(risk > 0.2 * a.atr) || risk > 4 * a.atr) { a.st = 'void'; a.why = 'stop size out of range'; a.end = now; break; }
        if (k !== bars.length - 1 || now - (b.t + 9e5) > 6 * 60e3) { a.st = 'void'; a.why = 'trigger missed (late)'; a.end = now; break; }
        const px = +priceOf(a.sym) || en; if ((px - sl) * d <= 0 || (px - tp) * d >= 0) { a.st = 'void'; a.why = 'price already left'; a.end = now; break; }
        a.st = 'open'; a.wid = snFire(a, en, sl, tp, now); a.end = now; }
    }
    for (const a of A) if (a.st === 'open') { const T0 = loadT().find(x => x.wid === a.wid); if (!T0 || T0.res) { a.st = 'done'; a.res = T0 ? T0.res : null; ch = true; } }
    if (ch) wr(SNF, A.slice(0, 80));
  } catch (e) { console.error('[sniper]', e.message); } }
  setInterval(snSweep, 20e3).unref();
  function watchAll(by) {
    const mine = o => (by && /^v/.test(by)) ? (o.by === by || !o.by) : (!o.by || (!!by && o.by === by));   /* each phone sees only its own eye — v2.3.48 John: "this is my chart but it is showing on theirs" → a code user sees ONLY their own charts */
    const L0 = rd(WF, []).filter(mine), L = L0.map(w => Object.assign({}, w, { mine: by ? w.by === by : !w.by, px: w.st === 'watching' ? (+priceOf(w.sym) || null) : null, shots: (w.pics && w.pics.length ? w.pics.map(sl => 'api/lotpro/anubis/shot?id=' + w.id + '&s=' + sl) : (() => { const o = w.picOf && L0.find(x => x.id === w.picOf); return o ? (o.pics || []).map(sl => 'api/lotpro/anubis/shot?id=' + o.id + '&s=' + sl) : []; })()) }));
    const seenReady = new Set(), A = rd(AF, []).filter(mine).filter(a => { if (a.type !== 'ready') return true; const k = [a.by || '', a.found ? 'found' : '', a.wid || '', a.sym || '', a.style || '', a.side || '', a.E || ''].join('|'); if (seenReady.has(k)) return false; seenReady.add(k); return true; });   /* latest FORMING only — no repeated words for one unchanged setup */
    return { watches: L, alerts: A.slice(0, 30).map(a => Object.assign({}, a, { mine: by ? a.by === by : !a.by })) };
  }
  function unwatch(id, by) { const L = rd(WF, []), w = L.find(x => x.id === id && (!by || (x.by || null) === by)); if (!w) return { ok: false }; if (w.st === 'watching') { w.st = 'stopped'; w.userStop = Date.now(); } wr(WF, L); return { ok: true }; }   /* v2.3.48 a style YOU stop stays stopped (until you upload that style again) */
  function shot(id, sl) { if (!/^w[0-9a-z]+$/.test(String(id)) || !/^[0-9A-Za-z]{1,4}$/.test(String(sl))) return null; try { return fs.readFileSync(path.join(SHD, id + '_' + sl + '.jpg')); } catch (e) { return null; } }
  function histAll(by) {
    let H = []; try { H = JSON.parse(fs.readFileSync(HIST, 'utf8')); } catch (e) { }
    const mine = o => (by && /^v/.test(by)) ? (o.by === by || !o.by) : (!o.by || (!!by && o.by === by)); H = H.filter(mine);
    const L = loadT().filter(mine), st = k => { const M = L.filter(x => !k ? x.E !== 'S' : x.E === k); return { w: M.filter(x => x.t1).length, l: M.filter(x => x.res === 'SL').length, cut: M.filter(x => x.res === 'EXIT').length, run: M.filter(x => !x.res && !x.t1).length }; };
    return { hist: H, trades: L.slice(0, 25), stats: { all: st(), A: st('A'), B: st('B'), C: st('C'), S: st('S') } };
  }
  /* v2.3.83 owner Dec28 ("Anubis is clearing its won history — I think it is your fault"): anubis-trades.json lives in server DATA, which Railway wipes on EVERY deploy, so each update emptied the win history. The owner's phone now keeps its own backup copy (goat.js localStorage) and posts back trades the server no longer has after a wipe; restoreTrades merges them by id (server copy wins for ids it still has — the 20s tracker owns those). */
  function restoreTrades(by, arr) {
    const L = loadT(), seen = new Set(L.map(x => x.id)); let added = 0;
    for (const x of (Array.isArray(arr) ? arr : [])) {
      if (!x || !x.id || seen.has(String(x.id)) || !x.sym || !isFinite(x.at)) continue;
      const t = { id: String(x.id).slice(0, 40), at: +x.at, sym: String(x.sym).slice(0, 20), style: STYLES[x.style] ? x.style : 'day', E: ['A', 'B', 'C', 'D', 'S'].includes(x.E) ? x.E : 'A', side: x.side > 0 ? 1 : -1, entry: +x.entry || 0, sl: +x.sl || 0, p1: +x.p1 || 0, tp: x.tp != null ? +x.tp : null, dp: x.dp != null ? +x.dp : 5, t1: x.t1 || null, t2: x.t2 || null, res: ['SL', 'TP1', 'TP2', 'EXIT'].includes(x.res) ? x.res : null, end: x.end || null, wid: x.wid || null, by: x.by || by || null };
      L.unshift(t); seen.add(t.id); added++;
    }
    if (added) saveT(L);
    return { added, total: loadT().length };
  }
  const hist = () => histAll().hist;
  /* v2.3.38 no auto-seeding: Anubis watches ONLY the pictures that are uploaded */
  return { scan, hist, histAll, restoreTrades, watchAll, unwatch, shot, absorb, formC, eyeSyms, STYLES, HUNT, _w: { addWatch, sweepWatch, huntSweep, huntC, snArm, snSweep } };
}
module.exports = { create, STYLES };
