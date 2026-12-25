/* v2.0.19 🏦 PRIME X II · ZONE 1R lane (owner: "Sniper prime x and xll and gap run full comprehensive advance everything with the two charts indicator
   and make it very very strong and functional").
   10-year bench (research/x4/pxii.js · robust.js · pxii_check.js): live lib/isd.js zones on 4H, 32 markets, 2016→2026, costs paid.
     every FRESH zone, LIMIT at the proximal line, stop = zone stop, target 1R: 18,698 trades · 53.6% · +0.009R → no edge on its own.
     + the DM Charts / Vela check that passed: Bollinger bands WIDE (width in the top 30% of the last 120 candles) AND price on the
       pullback side of EMA 50 (BUY zones only when price is below EMA 50, SELL zones only above):
       1,248 trades · 58.0% won · +134R · +0.108R a trade · PF 1.24 · worst drop 20R · paid in 2016-19, 2020-22 AND 2023-26
       (30 combos paid in all three periods vs 3-13 on shuffled labels → not luck) · 9 of 11 years and 25 of 32 markets positive.
   Plan: LIMIT at the zone line · waits 30 four-hour candles (5 days), removed if a candle closes beyond the far side first ·
   stop = zone stop · target = 1R · out after 180 four-hour candles (30 days) if neither is hit. Stop first if one candle touches both.
   OWNER TEST like the other PRIME X II lanes: alerts to the owner only, not in Forming, never auto-traded. */
'use strict';
const fs = require('fs'), path = require('path'), ISD = require('../lib/isd'), CC = require('../lib/chartcheck');
const H = 3600e3, H4 = 4 * H, P = { wait: 30, hold: 180, look: 420, bwp: 0.7, need: 451 };
const CRY = s => /BTC|ETH/.test(s);
const TESTED = ['EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD','EURGBP','EURJPY','GBPJPY','AUDJPY','CADJPY','CHFJPY','NZDJPY','EURAUD','EURCAD','EURCHF','GBPCAD','GBPCHF','AUDCAD','AUDCHF','AUDNZD','NZDCAD','NZDCHF','CADCHF','USDSGD','XAUUSD','XAGUSD','USOIL','UKOIL','BTCUSD','ETHUSD'];
const costPx = (s, px) => px * (CRY(s) ? 0.0014 : /XA|OIL/.test(s) ? 0.00035 : /JPY/.test(s) ? 0.00012 : 0.0001);
/** the tested gate on the closed candle i: f.px_ema50 === −1 (pullback side of EMA 50) and f.bb_wide === 1 */
function gateOf(b, I, i, d) { const f = CC.checks(b, I, i, d, null); if (!f) return null; return { ok: f.px_ema50 === -1 && f.bb_wide === 1, f, chips: CC.chips(f) }; }
/** one market, one new CLOSED candle. M = per-market state { seen:[], pend:[], open:[] }. b = closed candles (oldest → newest). Returns events. */
function step(M, sym, b, opt = {}) { const ev = [], i = opt.i != null ? opt.i : b.length - 1, B = b[i], cost = opt.cost || (px => costPx(sym, px));
  if (!M.seen) M.seen = []; if (!M.pend) M.pend = []; if (!M.open) M.open = [];
  if (M.lastT && B.t <= M.lastT) return ev; const first = !M.lastT; M.lastT = B.t;
  // ① manage open trades on this candle (stop first · target counts on the fill candle only if it closed past the entry)
  for (const s of M.open.slice()) { s.nb = (s.nb || 0) + 1; const d = s.d, risk = Math.abs(s.entry - s.sl); let ex = null, why = null;
    if (d > 0 ? B.l <= s.sl : B.h >= s.sl) { ex = s.sl; why = 'stop loss'; }
    else if ((B.t !== s.fillT || (d > 0 ? B.c > s.entry : B.c < s.entry)) && (d > 0 ? B.h >= s.tp : B.l <= s.tp)) { ex = s.tp; why = 'target 1R'; }
    else if (s.nb >= P.hold) { ex = B.c; why = '30-day time exit'; }
    if (ex != null) { s.exit = ex; s.why = why; s.end = B.t + H4; s.r = +((ex - s.entry) * d / risk - s.cost / risk).toFixed(3); M.open = M.open.filter(x => x !== s); ev.push(['close', s]); } }
  // ② pending limit orders
  for (const s of M.pend.slice()) { s.nb = (s.nb || 0) + 1; const d = s.d;
    if (d > 0 ? B.l <= s.entry : B.h >= s.entry) { s.fillT = B.t; s.nb = 0; s.cost = cost(s.entry); M.pend = M.pend.filter(x => x !== s); M.open.push(s); ev.push(['open', s]);
      const risk = Math.abs(s.entry - s.sl); s.nb = 1;   // the fill candle counts as candle 1 of the hold (as in the bench)
      if (d > 0 ? B.l <= s.sl : B.h >= s.sl) { s.exit = s.sl; s.why = 'stop loss'; s.end = B.t + H4; s.r = +((s.sl - s.entry) * d / risk - s.cost / risk).toFixed(3); M.open = M.open.filter(x => x !== s); ev.push(['close', s]); }
      else if ((d > 0 ? B.c > s.entry : B.c < s.entry) && (d > 0 ? B.h >= s.tp : B.l <= s.tp)) { s.exit = s.tp; s.why = 'target 1R'; s.end = B.t + H4; s.r = +((s.tp - s.entry) * d / risk - s.cost / risk).toFixed(3); M.open = M.open.filter(x => x !== s); ev.push(['close', s]); }
      continue; }
    if (d > 0 ? B.c < s.dist : B.c > s.dist) { s.why = 'a candle closed beyond the zone before the order filled'; s.end = B.t + H4; M.pend = M.pend.filter(x => x !== s); ev.push(['cancel', s]); continue; }
    if (s.nb >= P.wait) { s.why = 'not filled within 30 four-hour candles (5 days)'; s.end = B.t + H4; M.pend = M.pend.filter(x => x !== s); ev.push(['cancel', s]); } }
  // ③ new fresh zones on this close
  if (i + 1 < P.need) return ev;
  const now = B.t + H4, v = ISD.detect(b.slice(i - P.look, i + 1), 'H4', now, B.c, { cost: cost(B.c) * 1.3 }); if (!v) return ev;
  let I = null;
  for (const z of v.zones) { if (z.tests !== 0 || M.seen.includes(z.id) || z.st === 'in') continue; M.seen.push(z.id); if (M.seen.length > 3000) M.seen = M.seen.slice(-3000);
    if (!(z.rr > 0)) continue; const d = z.d, entry = z.prox, sl = z.stop, risk = Math.abs(entry - sl); if (!(risk > 0)) continue;
    I = I || opt.I || CC.indic(b.length > i + 1 ? b.slice(0, i + 1) : b); const g = gateOf(b, I, i, d); if (!g || !g.ok) { if (g && !first) ev.push(['held', { sym, d, entry, grade: z.grade, chips: g.chips }]); continue; }
    if (first && opt.live) continue;   // first live pass only learns the zones already on the chart (no stale orders)
    const s = { id: 'PZ' + (sym + B.t.toString(36) + (d > 0 ? 'b' : 's')), sym, d, side: d > 0 ? 'BUY' : 'SELL', entry, sl, tp: entry + d * risk, dist: z.dist, top: z.top, bot: z.bot, grade: z.grade, score: z.score, form: z.form, type: z.type,
      t: now, nb: 0, bwp: +(I.bwp[i]).toFixed(2), ema50: +I.e50[i].toFixed(6), chips: g.chips,
      why: `${d > 0 ? 'Demand' : 'Supply'} zone ${z.form} (${z.type}, grade ${z.grade}) seen fresh · 📊 Bollinger bands wide (${Math.round(100 * I.bwp[i])}% of the last 120 candles) · price ${d > 0 ? 'below' : 'above'} EMA 50 (pullback) → LIMIT at the zone line` };
    M.pend.push(s); ev.push(['pending', s]); }
  return ev; }

/** live desk: every 4H close (+2 min) for each market */
function create(o) { const FILE = path.join(o.dataDir, 'pxii-zones.json'), log = o.log || (() => {}), emit = (k, s) => { try { o.onSignal && o.onSignal(k, s); } catch (e) { log('[PXZ] emit ' + e.message); } };
  let S = { v: 1, mk: {}, closed: [], held: [], scanAt: 0, err: null, start: Date.now() };
  try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (j && j.v === 1) S = Object.assign(S, j); } catch (e) { }
  const save = () => { try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(S)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { log('[PXZ] save ' + e.message); } };
  const MK = (o.markets || []).filter(m => TESTED.includes(m.sym) && (m.src === 'oanda' || (o.data && m.cls === 'crypto')));   // only the 32 markets the bench tested
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const base = () => process.env.OANDA_ENV === 'practice' ? 'https://api-fxpractice.oanda.com' : 'https://api-fxtrade.oanda.com';
  async function bars(m, n = 520) { if (m.src !== 'oanda') return (await o.data.candles(m.sym, 'h4', n)).map(b => ({ t: b.t, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v || 0, done: b.done !== false }));
    let last = ''; for (let k = 0; k < 3; k++) { try { const r = await fetch(`${base()}/v3/instruments/${m.id}/candles?granularity=H4&price=M&count=${n}`, { headers: { Authorization: 'Bearer ' + String(process.env.OANDA_API_TOKEN || '').trim() }, signal: AbortSignal.timeout(15000) });
        if (r.ok) { const j = await r.json(); return (j.candles || []).map(x => ({ t: Date.parse(x.time), o: +x.mid.o, h: +x.mid.h, l: +x.mid.l, c: +x.mid.c, v: +x.volume || 0, done: !!x.complete })); } last = 'HTTP ' + r.status; } catch (e) { last = e.message; } await sleep(700 * (k + 1)); } throw new Error(last); }
  let busy = false;
  async function scan() { if (busy) return; busy = true; const errs = [];
    for (const m of MK) { try { const all = await bars(m), b = all.filter(x => x.done); if (b.length < P.need) { errs.push(m.sym + ': only ' + b.length + ' candles'); continue; }
        const M = S.mk[m.sym] = S.mk[m.sym] || {}; const fresh = !M.lastT;
        // catch up candle by candle since the last pass (missed scans are replayed in order, same as the bench)
        const from = fresh ? b.length - 1 : b.findIndex(x => x.t > M.lastT); if (from < 0) continue;
        for (let k = Math.max(from, P.need - 1); k < b.length; k++) { const ev = step(M, m.sym, b.slice(0, k + 1), { live: true });
          for (const [kind, s] of ev) { s.dp = m.dp; s.name = m.name;
            if (kind === 'close') { S.closed.unshift(s); S.closed = S.closed.slice(0, 400); }
            if (kind === 'cancel') { s.st = 'cancelled'; S.closed.unshift(s); S.closed = S.closed.slice(0, 400); }
            if (kind === 'held') { S.held.unshift({ ...s, t: Date.now() }); S.held = S.held.slice(0, 30); continue; }
            if (kind === 'pending' && b.length - 1 - k > 2) continue;   // replaying old candles: no alert for setups older than 8 h
            log('[PXZ] ' + kind + ' ' + m.sym + ' ' + (s.side || '') + ' ' + (s.entry != null ? s.entry : '')); emit(kind, s); } }
        if (M.open.length) { const px = all[all.length - 1].c; for (const s of M.open) { s.now = px; s.rNow = +((px - s.entry) * s.d / Math.abs(s.entry - s.sl)).toFixed(2); } }
        for (const s of M.pend) s.now = all[all.length - 1].c; }
      catch (e) { errs.push(m.sym + ': ' + e.message); } await sleep(process.env.PXZ_FAST ? 0 : 150); }
    S.scanAt = Date.now(); S.err = errs.length ? errs.slice(0, 3).join(' · ') : null; save(); busy = false; }
  function start() { const tick = () => { const now = Date.now(), cur = Math.floor(now / H) * H; if (!busy && (now - S.scanAt > 4 * H + 10 * 60e3 || (cur > S.scanAt && now - cur > 120e3 && now - cur < 30 * 60e3 && new Date(now).getUTCHours() % 1 === 0 && now - S.scanAt > 50 * 60e3))) scan(); };
    const a = setInterval(tick, 60e3), b = setTimeout(scan, +process.env.PXZ_DELAY_MS || 300e3); [a, b].forEach(x => x.unref && x.unref()); log('[PXZ] 🏦 PRIME X II zone lane started (' + MK.length + ' markets · 4H · zone + DM/Vela gate · 1R)'); }
  const stat = L => { const n = L.length, w = L.filter(x => x.r > 0).length, r = L.reduce((a, x) => a + (+x.r || 0), 0); return { n, w, win: n ? +(100 * w / n).toFixed(1) : null, r: +r.toFixed(2) }; };
  function payload() { const pend = [], open = []; for (const s in S.mk) { pend.push(...(S.mk[s].pend || [])); open.push(...(S.mk[s].open || [])); }
    const done = S.closed.filter(x => x.st !== 'cancelled');
    return { at: Date.now(), scanAt: S.scanAt, err: S.err, start: S.start, markets: MK.length, pend: pend.sort((a, b) => b.t - a.t), open: open.sort((a, b) => b.fillT - a.fillT), closed: S.closed.slice(0, 60), stats: stat(done), held: S.held.slice(0, 10),
      test: { span: '2016 → 2026 · 32 markets · 4H · costs paid', base: { n: 18698, win: 53.6, exp: 0.009 }, gate: { n: 1248, win: 58.0, r: 134.4, exp: 0.108, pf: 1.24, dd: 20.2, perYear: 115 }, periods: [['2016–19', 384, 57.0, 0.08], ['2020–22', 360, 58.9, 0.127], ['2023–26', 504, 58.1, 0.115]], luck: '30 combos paid in all 3 periods vs 3–13 on shuffled labels' } }; }
  return { start, scan, payload, _S: () => S };
}
module.exports = { create, step, gateOf, P, costPx };
