// v1.9.55 🏆 SUPER SIGNAL — owner order Nov 17: "one section … putting together everything in sentinel prime in one goal … a very very super advanced
// super super signal" · "the final top level true signal dashboard" · goal chosen by the owner: HIGHEST WIN RATE · members only after the 2-year test
// AND after the owner grants the 'super' key.
// Never trades and never auto-trades. Every Super Signal is born from a REAL Prime signal (📒 Forming or 💎 Plus) and must pass the checks that the
// 2-year replay of 4,344 real engine trades showed keep the win rate high AND stay positive after costs in BOTH years.
// The EVERYTHING BOARD shows what every Prime tool says on every market (information only — the replay showed "all tools agree" does NOT win more).
const H4 = 4 * 3600e3, DAY = 864e5;
const VERSION = 'super-3.1';
const HT = require('./htf');   // v1.9.57 🔭 advanced higher timeframe
const TEST = {
  span: '2025-01-13 → 2026-11-16 · 33 markets · 4,344 real Prime trades (Forming 2,466 · Plus 1,616 · PRIME X 55 · Wyckoff 207) + 10 outside strategies · costs counted · stop first if stop and target touch in the same 15-min candle',
  super: { rule: 'ENTRY: a real 📒 Forming or 💎 Plus signal + quality ≥ 85 + no opposite 4H supply/demand zone within 1 ATR + no High news from 30 min before to 4 h after',
    all: 'with the engines\' own tiny target: 684 trades · 91.2% win · only +7.1R', perWeek: '≈ 7 a week' },
  max: { rule: '🚀 SUPER MAX (big profit) · needs Supertrend 10/3 (4H) WITH the trade · stop 1 × 4H ATR · at +0.5R the stop moves to +0.05R (can no longer lose) · from +1R the stop trails 1R behind the best price · target 4R · 10-day time stop',
    all: '623 trades · 68% win · +123.2R · PF 1.63 · full stop reached 30%', y1: 'Year 1: 70% · +66.1R', y2: 'Year 2 (unseen): 65% · +57.0R' },
  lock: { rule: '🛡 SUPER LOCK (high win) · needs Daily RSI-2 NOT stretched against the trade (not > 90 for a BUY / < 10 for a SELL) · stop 1 × 4H ATR · at +0.3R the stop moves to +0.15R (locked profit) · from +1R it trails 1R behind · target 3R · 10-day time stop',
    all: '407 trades · 82% win · +71.0R · PF 1.92 · full stop reached 18%', y1: 'Year 1: 85% · +46.6R', y2: 'Year 2 (unseen): 79% · +24.4R' },
  elite: { rule: '👑 ELITE badge = a 4H zone WITH the trade + ≥ 40% of the range volume on its side', all: '22 trades · 95.5% win (engine target) — rare, small sample' },
  outside: 'Outside strategies tested alone with the same exits (Turtle 20/55, Supertrend, Ichimoku, Keltner, RSI-2 Connors, Bollinger fade, London & New York opening-range breakouts, 20-day momentum): ALL lost except RSI-2 Connors with a 3R target (+204R but only 35% win, 65% full stops). Used as FILTERS on the Super entries, only Supertrend and RSI-2 improved BOTH years — so only those two were added.',
  base: '📒 Forming alone: 2,466 · 91.0% · −65.5R · 💎 Plus alone: 1,616 · 81.8% · +17.4R',
  htf: HT.TEST,   // v1.9.57
  suite: '🧠 The Wyckoff Agent Suite (11 agents, owner spec) reads every market after each 4H close. Its verdict is shown on every Super Signal as a council. By itself Wyckoff has no proven edge (replay: 19 paper trades · 37% · −2.9R), so it never creates a Super Signal on its own.',
  honest: 'The extra money comes from the exit: same Super entries, but the stop is locked into profit early and winners are allowed to run. No plan can promise the stop is never hit — in the test 18–30% still reached the full stop. The newest quarter (Oct–Nov 2026) was negative for both plans (MAX −14.6R, LOCK −3.3R), so the live record is the real judge. The levels were picked on Year 1 and checked on Year 2, but they were tuned on this data, so live results may be lower.'
};
module.exports = function makeSuper({ load, save, S, markets = () => [], isdOne, priceOf, calendar = () => [], forming = () => ({ markets: [] }), plusList = () => [], edgeList = () => [],
  px2 = () => null, wyw = () => null, money = () => ({}), costOf = () => 0, send = () => {}, ai = null, suite = null, log = () => {} }) {
  const F = 'super.json';
  const ST = Object.assign({ sig: [], rej: [], board: {}, boardAt: 0, rot: 0, day: '', n: {} }, load(F) || {});
  const keep = () => { if (ST.sig.length > 300) ST.sig = ST.sig.slice(-300); if (ST.rej.length > 120) ST.rej = ST.rej.slice(-120); save(F, ST); };
  const mk = s => markets().find(m => m.sym === s);
  const ccyOf = s => { const m = mk(s); const c = (m && m.ccy) || [s.slice(0, 3), s.slice(3)]; return c.map(x => ['XAU', 'XAG', 'OIL', 'BTC', 'WTI', 'BCO', 'SPX', 'NAS'].includes(x) ? 'USD' : x); };
  const atrOf = (cs, n = 14) => { if (!cs || cs.length < n + 2) return null; let a = null; for (let i = 1; i < cs.length; i++) { const p = cs[i - 1], c = cs[i], tr = Math.max(c.h - c.l, Math.abs(c.h - p.c), Math.abs(c.l - p.c)); a = a == null ? tr : (a * (n - 1) + tr) / n; } return a; };
  const sma = (a, n) => a.length < n ? null : a.slice(-n).reduce((s, x) => s + x, 0) / n;
  function vpSide(sym, d, wy) {   // share of the last 60 closed H4 candles' volume traded in the range third on the trade's side
    const h4 = (S[sym] && S[sym].h4) || []; if (!wy || !(wy.sup > 0) || !(wy.res > 0) || h4.length < 20) return null;
    const lo = Math.min(wy.sup, wy.res), hi = Math.max(wy.sup, wy.res), th = (hi - lo) / 3; let tot = 0, side = 0;
    for (const c of h4.slice(-61, -1)) { const tp = (c.h + c.l + c.c) / 3, v = +c.v || 0; tot += v; if (d > 0 ? tp <= lo + th : tp >= hi - th) side += v; }
    return tot > 0 ? side / tot : null;
  }
  function superTrend(h4) { const cs = h4.slice(0, -1); if (cs.length < 30) return 0; let dir = 0, up = null, dn = null, a = null;
    for (let i = 1; i < cs.length; i++) { const p = cs[i - 1], c = cs[i], tr = Math.max(c.h - c.l, Math.abs(c.h - p.c), Math.abs(c.l - p.c)); a = a == null ? tr : (a * 9 + tr) / 10; if (i < 10) continue;
      const mid = (c.h + c.l) / 2; up = up == null || p.c < up ? mid - 3 * a : Math.max(up, mid - 3 * a); dn = dn == null || p.c > dn ? mid + 3 * a : Math.min(dn, mid + 3 * a); dir = c.c > dn ? 1 : c.c < up ? -1 : dir; } return dir; }
  function rsi2(d1) { const c = d1.slice(0, -1).map(x => x.c); if (c.length < 10) return null; let g = 0, l = 0; for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1], u = Math.max(d, 0), w = Math.max(-d, 0); if (i <= 2) { g += u / 2; l += w / 2; } else { g = (g + u) / 2; l = (l + w) / 2; } } return l ? 100 - 100 / (1 + g / l) : 100; }
  function mxPlus(h1, d) {   /* v1.9.58 🧪 MAX+ · 1H RSI-2 dip WITH the trade in the last 6 closed 1H candles */
    const c = (h1 || []).slice(0, -1).map(x => +x.c); const n = c.length; if (n < 230) return { ok: false, info: 'not enough 1H candles' };
    const r = new Array(n).fill(null); let g = null, l = null; for (let i = 1; i < n; i++) { const dd = c[i] - c[i - 1], u = Math.max(dd, 0), w = Math.max(-dd, 0); g = g == null ? u : (g + u) / 2; l = l == null ? w : (l + w) / 2; if (i >= 2) r[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); }
    let s = 0; for (let i = 0; i < 200; i++) s += c[i]; let last = 0, lastI = -1, low = null;
    for (let i = 200; i < n; i++) { if (i > 200) s += c[i] - c[i - 200]; const m = s / 200; if (r[i] == null || r[i - 1] == null) continue;
      if (c[i] > m && r[i] < 10 && r[i - 1] >= 10) { last = 1; lastI = i; low = r[i]; } else if (c[i] < m && r[i] > 90 && r[i - 1] <= 90) { last = -1; lastI = i; low = r[i]; } }
    const ago = lastI < 0 ? null : n - 1 - lastI, ok = last === d && ago != null && ago < 6;
    return { ok, ago, r2: r[n - 1] == null ? null : +r[n - 1].toFixed(1), at: low == null ? null : +low.toFixed(1), info: ok ? `1H RSI-2 ${d > 0 ? 'dipped under 10 in an uptrend' : 'spiked over 90 in a downtrend'} ${ago} candle${ago === 1 ? '' : 's'} ago` : last ? `last 1H RSI-2 signal was ${last === d ? ago + ' candles ago (too old)' : 'against the trade'}` : 'no 1H RSI-2 dip yet' };
  }
  const PLAN = { MAX: { lockAt: 0.5, lockTo: 0.05, trAt: 1, trail: 1, tpR: 4 }, LOCK: { lockAt: 0.3, lockTo: 0.15, trAt: 1, trail: 1, tpR: 3 }, HTF: { lockAt: 0.3, lockTo: 0.15, trAt: 1, trail: 1, tpR: 3 } };   // v1.9.57 🔭 HTF = LOCK exits
  function plans(t, now) { const st = S[t.sym] || {}, h4 = st.h4 || [], d1 = st.d1 || [], a = atrOf(h4.slice(-60, -1)); const px = priceOf(t.sym) || +t.entry; if (!(a > 0) || !(px > 0)) return { list: [], why: 'no 4H ATR / price', st: 0, r2: null };
    const stv = superTrend(h4), r = rsi2(d1), e = px, out = []; let mxp = null; try { mxp = mxPlus(st.h1, t.d); } catch (e) { }
    const mk = k => { const P = PLAN[k], sl = e - t.d * a; return { k, ...P, entry: e, risk: a, sl0: sl, sl, tp: e + t.d * P.tpR * a, best: 0, lockOn: false, lastT: now, st: 'open' }; };
    if (stv === t.d) out.push(mk('MAX')); if (r != null && !(t.d > 0 ? r > 90 : r < 10)) out.push(mk('LOCK'));
    let hr = null, hg = null; try { hr = HT.read(h4, d1, now, px); hg = HT.agree(hr, t.d); } catch (e) { }
    if (hg && hg.htfOk && r != null && !(t.d > 0 ? r > 90 : r < 10)) out.push(mk('HTF'));   // v1.9.57 🔭 Weekly + Daily + 4H Supertrend agree + Daily ADX > 20
    return { list: out, mxp, st: stv, r2: r == null ? null : +r.toFixed(1), htf: hg ? { tri: hg.tri, ok: hg.htfOk, score: hg.score, of: hg.of, chk: hg.chk, info: hg.info, discount: hg.discount, room: hg.room, adx: hr.adx, pos: hr.pos, st: hr.st } : null, why: out.length ? '' : `Supertrend ${stv > 0 ? 'up' : stv < 0 ? 'down' : 'flat'} (not with it) and RSI-2 ${r == null ? '—' : r.toFixed(0)} stretched against` }; }
  function newsNear(sym, now) { const cc = ccyOf(sym); return (calendar() || []).filter(e => e && e.impact === 'High' && cc.includes(e.country) && e.t >= now - 30 * 60e3 && e.t <= now + 4 * 3600e3).sort((a, b) => a.t - b.t); }
  // ── the Super checks (exactly the replay rule)
  function check(src, t, now) {
    const chk = [], z4 = isdOne(t.sym, 'H4', now) || null, zones = (z4 && z4.zones) || [], wy = z4 && z4.wy;
    const q = +t.q; chk.push({ k: 'q', l: 'Quality ≥ 85', ok: q >= 85, txt: 'quality ' + (isFinite(q) ? q : '—') });
    const opp = zones.filter(z => z.d === -t.d && z.dist_atr < 1.0).sort((a, b) => a.dist_atr - b.dist_atr)[0];
    chk.push({ k: 'opp', l: 'No opposite 4H zone within 1 ATR', ok: !!z4 && !opp, txt: !z4 ? 'no 4H zone data' : opp ? `${opp.d > 0 ? 'demand' : 'supply'} zone ${opp.grade || ''} only ${opp.dist_atr} ATR away` : 'path is clear' });
    const nn = newsNear(t.sym, now);
    chk.push({ k: 'news', l: 'No High news −30 min / +4 h', ok: !nn.length, txt: nn.length ? `${nn[0].country} ${String(nn[0].title || '').slice(0, 40)} at ${new Date(nn[0].t).toISOString().slice(11, 16)} UTC` : 'clear' });
    const ok = chk.every(c => c.ok);
    const zw = zones.filter(z => z.d === t.d && z.dist_atr <= 0.7).sort((a, b) => a.dist_atr - b.dist_atr)[0], vp = vpSide(t.sym, t.d, wy);
    const el = [{ k: 'zone', l: '4H zone WITH the trade', ok: !!zw, txt: zw ? `${zw.d > 0 ? 'demand' : 'supply'} ${zw.grade || ''} · ${zw.dist_atr} ATR` : 'none near' },
      { k: 'vp', l: 'Volume Profile ≥ 40% on its side', ok: vp != null && vp >= 0.4, txt: vp == null ? 'no range' : Math.round(vp * 100) + '%' }];
    return { ok, tier: ok ? (el.every(c => c.ok) ? 'ELITE' : 'SUPER') : null, chk, el, vp: vp == null ? null : +vp.toFixed(2) };
  }
  const watDay = t => new Date(t + 3600e3).toISOString().slice(0, 10);
  function onSignal(src, t) {   // t: { id, sym, d, entry, sl, tp, q, dp }
    try { const now = Date.now(); if (!t || !t.sym || !(t.d === 1 || t.d === -1)) return; if (ST.sig.some(x => x.src === src && x.sid === t.id)) return;
      const c = check(src, t, now), dp = t.dp != null ? t.dp : 5, base = { src, sid: t.id, sym: t.sym, d: t.d, side: t.d > 0 ? 'BUY' : 'SELL', entry: +t.entry, sl: +t.sl, tp: +t.tp, q: t.q, dp, at: now, chk: c.chk, el: c.el, vp: c.vp };
      if (!c.ok) { ST.rej.push({ ...base, why: c.chk.filter(x => !x.ok).map(x => x.l + ' ✗ (' + x.txt + ')').join(' · ') }); keep(); return; }
      const day = watDay(now); if (ST.day !== day) { ST.day = day; ST.n = {}; } if ((ST.n[t.sym] || 0) >= 2) { ST.rej.push({ ...base, why: 'already 2 Super Signals on ' + t.sym + ' today' }); keep(); return; }
      if (ST.sig.some(x => !x.end && x.sym === t.sym)) { ST.rej.push({ ...base, why: 'a Super Signal on ' + t.sym + ' is still open' }); keep(); return; }
      const pl = plans(t, now); if (!pl.list.length) { ST.rej.push({ ...base, why: 'no plan: ' + pl.why }); keep(); return; }
      ST.n[t.sym] = (ST.n[t.sym] || 0) + 1;
      const s = { ...base, id: 'SU' + now.toString(36) + t.sym, tier: c.tier, st: 'open', plans: pl.list, stDir: pl.st, r2: pl.r2, cost: costOf(t.sym) || 0, htf: pl.htf, wy: (() => { try { return suite ? suite.verdict(t.sym) : null; } catch (e) { return null; } })(), mxp: pl.mxp ? Object.assign({}, pl.mxp, { ok: !!(pl.mxp.ok && pl.list.some(p => p.k === 'MAX')) }) : null };   /* v1.9.57 + v1.9.58 fix */
      ST.sig.push(s); keep();
      log(`[super] ${s.tier} ${s.side} ${s.sym} from ${src} q${s.q} plans ${s.plans.map(p => p.k).join('+')}`);
      send('signal', s);
      if (ai) Promise.resolve().then(() => ai(s)).then(txt => { if (txt) { s.ai = String(txt).slice(0, 400); keep(); } }).catch(() => {});
    } catch (e) { console.error('[super] onSignal', e.message); }
  }
  function onClose(src, sid, R, exit, why) {   // the engine's own small-target result is kept as INFO; the Super record = its own plans
    try { const s = ST.sig.find(x => x.src === src && x.sid === sid); if (!s || s.eng || !isFinite(+R)) return; s.eng = { R: +(+R).toFixed(3), why: why || '' }; keep(); } catch (e) { console.error('[super] onClose', e.message); }
  }
  // ── live plan manager: walks every 5-min candle since the last check (stop first, then the best price), moves the stop into profit, trails it, closes at target / stop / 10 days
  function step(s, p, bars, now) {
    const d = s.d, e = p.entry, risk = p.risk, fin = (px, why) => { const R = (px - e) * d / risk - (s.cost || 0) / risk; Object.assign(p, { st: R > 0 ? 'won' : 'lost', end: now, exit: px, R: +R.toFixed(3), why, costR: +((s.cost || 0) / risk).toFixed(3) }); send('pclose', s, p); };
    for (const b of bars) { if (p.st !== 'open') return; const adv = (d > 0 ? b.l : b.h), fav = (d > 0 ? b.h : b.l);
      if ((adv - p.sl) * d <= 0) return fin(p.sl, p.lockOn ? (p.best >= p.trAt ? '🔒 trailing stop (profit kept)' : '🔒 locked stop (profit kept)') : 'stop loss');
      if ((fav - p.tp) * d >= 0) return fin(p.tp, '🎯 target ' + (p.k === 'MAX' ? '4R' : '3R'));
      p.best = Math.max(p.best, (fav - e) * d / risk);
      if (p.best >= p.lockAt) { const v = e + d * p.lockTo * risk; if ((v - p.sl) * d > 0) { p.sl = v; if (!p.lockOn) { p.lockOn = true; send('lock', s, p); } } }
      if (p.best >= p.trAt) { const v = e + d * (p.best - p.trail) * risk; if ((v - p.sl) * d > 0) p.sl = v; }
      if (!b.live) p.lastT = b.t + 5 * 60e3; }
    if (p.st === 'open' && now - s.at > 10 * DAY) { const px = priceOf(s.sym); if (px > 0) fin(px, '⏱ 10-day time stop'); }
  }
  function track(now = Date.now()) {
    let ch = false;
    for (const s of ST.sig) { if (s.end || !s.plans) continue; const m5 = ((S[s.sym] && S[s.sym].m5) || []); const px = priceOf(s.sym);
      for (const p of s.plans) { if (p.st !== 'open') continue; const bars = m5.filter(b => b.t >= p.lastT && b.t + 5 * 60e3 <= now).map(b => ({ t: b.t, h: b.h, l: b.l }));
        if (px > 0) bars.push({ t: now, h: px, l: px, live: true }); const before = JSON.stringify([p.sl, p.st]), sl0 = p.sl; step(s, p, bars, now); if (JSON.stringify([p.sl, p.st]) !== before) ch = true; if (p.st === 'open' && p.sl !== sl0) send('stop', s, p); }   /* v1.9.92 'stop' → cTrader follows the stop */
      if (s.plans.every(p => p.st !== 'open')) { s.end = now; s.st = s.plans.some(p => p.R > 0) ? 'won' : 'lost'; s.R = +(s.plans.reduce((a, p) => a + p.R, 0) / s.plans.length).toFixed(3); ch = true; } }
    if (ch) keep();
  }
  // ── EVERYTHING BOARD: one market every 20 s (low CPU), every Prime tool's vote
  let FC = { at: 0, f: {}, px: {}, w: {} };
  function caches(now) { if (now - FC.at < 120e3) return FC; const f = {}, px = {}, w = {};
    try { for (const m of (forming().markets || [])) if (m && m.f) f[m.sym] = m.f; } catch (e) { }
    try { const p = px2(); const sg = (p && p.signals) || {}; for (const [k, a] of Object.entries(sg)) for (const x of a || []) if (x && (x.st === 'open' || !x.end)) px[x.sym] = { d: x.d, k }; } catch (e) { }
    try { const p = wyw(); for (const x of ((p && p.list) || [])) if (x.st === 'watch' && !w[x.sym]) w[x.sym] = x; } catch (e) { }
    return (FC = { at: now, f, px, w }); }
  function boardOne(sym, now) {
    const st = S[sym]; if (!st || !st.d1 || !st.h4 || st.d1.length < 60 || st.h4.length < 60) return null; const V = [], C = caches(now);
    const add = (k, l, d, txt) => V.push({ k, l, d: d || 0, txt });
    const f = C.f[sym]; add('form', '📒 Forming', f && f.d && +(f.pct || 0) >= 50 && !['closed', 'off'].includes(f.stage) ? f.d : 0, f && f.d ? `${f.d > 0 ? 'BUY' : 'SELL'} ${Math.round(+f.pct || 0)}%` : 'nothing forming');
    const pl = (plusList() || []).find(x => x.sym === sym && x.status === 'OPEN'); add('plus', '💎 Plus', pl ? pl.d : 0, pl ? `${pl.d > 0 ? 'BUY' : 'SELL'} open` : 'no trade');
    const ed = (edgeList() || []).find(x => x.sym === sym && x.st === 'open' && !x.test); add('px', '💠 PRIME X', ed ? ed.d : 0, ed ? `${ed.type === 'LONE' ? 'Lone Gap' : 'Daily'} ${ed.d > 0 ? 'BUY' : 'SELL'} open` : 'no trade');
    const p2 = C.px[sym]; add('px2', '🔬 PRIME X II', p2 ? p2.d : 0, p2 ? `${p2.k} ${p2.d > 0 ? 'BUY' : 'SELL'}` : 'no lane signal');
    const z4 = isdOne(sym, 'H4', now) || {}, zs = z4.zones || [], wy = z4.wy;
    add('wy', '🧲 Wyckoff', wy && 'CD'.includes(wy.phase) ? wy.d : 0, wy ? `${wy.type} phase ${wy.phase}${wy.spring ? ' · ' + wy.spring.k : ''}` : 'no range');
    const ww = C.w[sym]; add('wyw', '🧲 H4 warning', ww ? ww.d : 0, ww ? `${ww.ev || ww.k || 'Spring/UTAD'}${ww.star ? ' ⭐' : ''}` : 'none');
    const zn = zs.filter(z => z.dist_atr <= 0.7).sort((a, b) => a.dist_atr - b.dist_atr)[0]; add('zone', '🧱 S&D zone', zn ? zn.d : 0, zn ? `${zn.d > 0 ? 'demand' : 'supply'} ${zn.grade || ''} ${zn.dist_atr} ATR` : 'no zone near');
    const dc = st.d1.slice(0, -1).map(c => c.c), s50 = sma(dc, 50), s200 = sma(dc, 200); add('dtr', '📈 Daily trend', s50 && s200 ? (s50 > s200 ? 1 : -1) : 0, s50 && s200 ? (s50 > s200 ? 'up (50 > 200)' : 'down (50 < 200)') : 'not enough data');
    const wk = []; let cw = null; for (const c of st.d1.slice(0, -1)) { const k = Math.floor((c.t + 3 * DAY) / (7 * DAY)); if (cw !== k) { wk.push(c.c); cw = k; } else wk[wk.length - 1] = c.c; } const w20 = sma(wk, 20); add('wtr', '📅 Weekly trend', w20 ? (wk[wk.length - 1] > w20 ? 1 : -1) : 0, w20 ? (wk[wk.length - 1] > w20 ? 'above 20-week' : 'below 20-week') : '—');
    let e = null; const kk = 2 / 51; for (const c of st.h4.slice(-151, -1)) e = e == null ? c.c : c.c * kk + e * (1 - kk); const hc = st.h4[st.h4.length - 2].c; add('h4', '⏱ 4H trend', e ? (hc > e ? 1 : -1) : 0, e ? (hc > e ? 'above EMA50' : 'below EMA50') : '—');
    const mo = money(sym) || {}; add('cot', '🏦 Big money (COT)', mo.big != null && Math.abs(mo.big) >= 20 ? Math.sign(mo.big) : 0, mo.big == null ? 'no CFTC data' : 'score ' + mo.big);
    let vpd = 0, vtx = 'no range'; if (wy) { const b = vpSide(sym, 1, wy), s = vpSide(sym, -1, wy); if (b != null && s != null) { vpd = b >= 0.4 && b > s ? 1 : s >= 0.4 && s > b ? -1 : 0; vtx = `low third ${Math.round(b * 100)}% · high third ${Math.round(s * 100)}%`; } } add('vp', '📊 Volume Profile', vpd, vtx);
    // v1.9.57 🔭 higher timeframe · 🧠 Wyckoff Suite · outside tools (information votes)
    let hb = null; try { const hr = HT.read(st.h4, st.d1, now, priceOf(sym)), gb = HT.agree(hr, 1), gs = HT.agree(hr, -1), ar = v => v > 0 ? '↑' : v < 0 ? '↓' : '·';
      if (hr) { const hd = gb && gb.htfOk ? 1 : gs && gs.htfOk ? -1 : 0; hb = { st: hr.st, adx: hr.adx, pos: hr.pos, trend: hr.trend, room: hr.room, d: hd }; add('htf', '🔭 HTF W·D·4H', hd, `W${ar(hr.st.w)} D${ar(hr.st.d)} 4H${ar(hr.st.h4)} · ADX ${hr.adx}${hd ? ' · ALL AGREE' : ''}`); } } catch (e) { }
    try { const v = suite && suite.verdict(sym); add('suite', '🧠 Wyckoff Suite', v && v.decision !== 'NO TRADE' ? v.dir : 0, v ? `${v.decision} · ${String(v.reason).slice(0, 44)}` : 'waits for the next 4H close'); } catch (e) { }
    try { const dd = st.d1.slice(0, -1), cc = dd.map(c => c.c), n = cc.length, r2 = rsi2(st.d1), s2 = sma(cc, 200);
      add('rsi2', '🌍 RSI-2 Connors', s2 && r2 != null ? (cc[n - 1] > s2 && r2 < 10 ? 1 : cc[n - 1] < s2 && r2 > 90 ? -1 : 0) : 0, r2 == null ? '—' : `RSI-2 ${r2.toFixed(0)} · ${s2 ? (cc[n - 1] > s2 ? 'above' : 'below') + ' 200-day' : ''}`);
      const hh = Math.max(...dd.slice(-21, -1).map(c => c.h)), ll = Math.min(...dd.slice(-21, -1).map(c => c.l)); add('turtle', '🌍 Turtle 20-day', cc[n - 1] > hh ? 1 : cc[n - 1] < ll ? -1 : 0, cc[n - 1] > hh ? 'broke the 20-day high' : cc[n - 1] < ll ? 'broke the 20-day low' : 'inside the 20-day channel');
      const mid = (a, b) => { const s = dd.slice(a, b); return (Math.max(...s.map(c => c.h)) + Math.min(...s.map(c => c.l))) / 2; };
      if (n > 80) { const sa = (mid(n - 35, n - 26) + mid(n - 52, n - 26)) / 2, sb = mid(n - 78, n - 26), px = cc[n - 1]; add('ichi', '🌍 Ichimoku cloud', px > Math.max(sa, sb) ? 1 : px < Math.min(sa, sb) ? -1 : 0, px > Math.max(sa, sb) ? 'above the cloud' : px < Math.min(sa, sb) ? 'below the cloud' : 'inside the cloud'); }
      const em = (a, k) => { let e = null; const q = 2 / (k + 1); return a.map(v => (e = e == null ? v : v * q + e * (1 - q))); }, mc = em(cc, 12).map((v, i) => v - em(cc, 26)[i]), sg = em(mc, 9), hgm = mc[n - 1] - sg[n - 1];
      add('macd', '🌍 MACD 12/26/9', hgm > 0 ? 1 : hgm < 0 ? -1 : 0, hgm > 0 ? 'above its signal line' : 'below its signal line'); } catch (e) { }
    const nn = newsNear(sym, now); add('news', '📰 News', 0, nn.length ? `⚠️ ${nn[0].country} ${String(nn[0].title || '').slice(0, 34)} soon` : 'clear for 4 h');
    const bu = V.filter(v => v.d > 0).length, be = V.filter(v => v.d < 0).length, a4 = atrOf(st.h4.slice(-60, -1));
    return { sym, at: now, price: priceOf(sym), V, bu, be, lean: bu > be ? 1 : be > bu ? -1 : 0, news: nn.length > 0, atr: a4, htf: hb };
  }
  function boardStep(now = Date.now()) {
    try { const L = markets().filter(m => m.cls !== 'synthetic' && m.src !== 'deriv'); if (!L.length) return; ST.rot = (ST.rot + 1) % L.length; const m = L[ST.rot];
      const b = boardOne(m.sym, now); if (b) { b.dp = m.dp; ST.board[m.sym] = b; ST.boardAt = now; }
      if (ST.rot === 0) save(F, ST);
    } catch (e) { console.error('[super] board', e.message); }
  }
  const rec = L => { const d = L.filter(x => x.end && x.R != null), w = d.filter(x => x.R > 0).length, R = d.reduce((a, x) => a + x.R, 0); return { n: d.length, wins: w, win: d.length ? +(100 * w / d.length).toFixed(1) : null, R: +R.toFixed(2), open: L.filter(x => !x.end).length,
    cost: +d.reduce((a, x) => a + (x.costR != null ? +x.costR || 0 : (x.plans || []).reduce((b, p) => b + (+p.costR || 0), 0)), 0).toFixed(2) }; };   /* v1.9.64 */
  function payload(own) {
    const now = Date.now(), open = ST.sig.filter(x => !x.end).map(x => ({ ...x, now: priceOf(x.sym), mxp: own ? x.mxp : undefined }));
    const board = Object.values(ST.board).filter(b => now - b.at < 3 * 3600e3).sort((a, b) => Math.max(b.bu, b.be) - Math.max(a.bu, a.be));
    const P = k => { const L = []; for (const s of ST.sig) for (const p of s.plans || []) if (p.k === k) L.push({ end: p.st === 'open' ? null : p.end, R: p.R }); return rec(L); };
    return { v: VERSION, at: now, test: TEST, rec: { all: rec(ST.sig.filter(x => x.plans)), max: P('MAX'), lock: P('LOCK'), htf: P('HTF'), elite: rec(ST.sig.filter(x => x.plans && x.tier === 'ELITE')), maxp: own ? (() => { const L = []; for (const s of ST.sig) if (s.mxp && s.mxp.ok) for (const p of s.plans || []) if (p.k === 'MAX') L.push({ end: p.st === 'open' ? null : p.end, R: p.R }); return rec(L); })() : undefined },
      open, closed: ST.sig.filter(x => x.end).slice(-40).reverse().map(x => own ? x : { ...x, mxp: undefined }), rej: ST.rej.slice(-25).reverse(), rejN: ST.rej.length, board, boardAt: ST.boardAt, own: !!own, suite: own && suite ? (() => { try { return suite.payload(); } catch (e) { return null; } })() : undefined };   // v1.9.57 🧠 Suite = owner only
  }
  const openIdeas = () => ST.sig.filter(x => !x.end);
  return { onSignal, onClose, boardStep, track, payload, check, openIdeas, TEST, VERSION, _ST: ST };
};
