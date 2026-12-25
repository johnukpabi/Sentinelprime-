// v1.9.57 🧠 WYCKOFF AGENT SUITE — built from the owner's Dropbox spec /Prime_XLL_Wyckoff_Agent_Suite.md ("Now l am giving you an order build it").
// Lives INSIDE 🏆 SUPER (owner Nov 18: "Everything you are building will be all in one in super").
// 11 agents. Each agent answers PASS / FAIL / INSUFFICIENT_DATA. Final decision: NO TRADE · WATCH · CONDITIONAL SETUP.
// Rules: closed candles only (no look-ahead) · a range needs 2 confirmed tests of EACH side · a Spring / UTAD stays a CANDIDATE until it is confirmed ·
// entry only after a confirmed event + a test / LPS · net reward:risk after costs ≥ 1.5 · tick volume is a PROXY (said on every report) ·
// SMC / supply-demand zones are optional confluence only · any hard-gate FAIL blocks · the Risk Guardian has an ABSOLUTE veto · the Skeptic can veto.
// Analysis + alerts + PAPER only. Never places an order. Synthetics are never evaluated.
'use strict';
const VERSION = 'suite-1.0', H4 = 4 * 3600e3, DAY = 864e5;
const P = { rrMin: 1.5, riskPct: 0.25, maxCorr: 2, dayStop: 1, pauseLosses: 2, fillBars: 10, holdH: 160, maxRiskAtr: 4, newsPre: 120, newsPost: 30,
  spreadMaxStop: 0.10, spreadMaxAtr: 0.25, minTests: 2, minAge: 10, costMult: 1.3, quoteMaxAgeMin: 15 };
const AG = [
  { n: 0, k: 'orch', l: 'Orchestrator', job: 'runs the agents in order, applies hard gates and vetoes, writes the final decision' },
  { n: 1, k: 'data', l: 'Data Integrity', job: 'closed candles only, enough history, no big gaps, fresh quote, normal spread; tick volume = proxy' },
  { n: 2, k: 'struct', l: 'Structure', job: 'trading range with 2 confirmed tests of support AND resistance, old enough, tall enough' },
  { n: 3, k: 'event', l: 'Event Classifier', job: 'SC/BC · AR · ST · Spring/UTAD (candidate → confirmed) · LPS/LPSY · SOS/SOW · failed breakouts' },
  { n: 4, k: 'phase', l: 'Phase Sequencer', job: 'Phase A–E in the right order, confidence, campaign still valid' },
  { n: 5, k: 'mtf', l: 'MTF / Relative Strength', job: 'Daily and Weekly context must not fight the idea' },
  { n: 6, k: 'plan', l: 'Entry Plan', job: 'trigger, entry zone, invalidation, targets, expiry, net reward:risk after costs' },
  { n: 7, k: 'bridge', l: 'Prime Bridge', job: 'what every Prime engine says on this market (confluence or conflict), SMC zones as optional confluence' },
  { n: 8, k: 'risk', l: 'Risk Guardian', job: '0.25% per idea · 1 per market · max 2 correlated · daily stop −1% · pause after 2 losses · news blackout — ABSOLUTE veto' },
  { n: 9, k: 'skeptic', l: 'Skeptic / Red Team', job: 'strongest case AGAINST · alternative reading · veto at 2 serious objections (or 1 serious + 3 total)' },
  { n: 10, k: 'journal', l: 'Journal / Calibration', job: 'logs every decision including rejects, compares live results with the replay' }];
const atrArr = (cs, n = 14) => { const o = new Array(cs.length).fill(null); let a = null; for (let i = 1; i < cs.length; i++) { const p = cs[i - 1], c = cs[i], tr = Math.max(c.h - c.l, Math.abs(c.h - p.c), Math.abs(c.l - p.c)); a = a == null ? tr : (a * (n - 1) + tr) / n; o[i] = i >= n ? a : null; } return o; };
const sma = (a, n, i) => { if (i + 1 < n) return null; let s = 0; for (let k = i - n + 1; k <= i; k++) s += a[k]; return s / n; };
const rnd = (v, dp) => v == null || !isFinite(v) ? null : +(+v).toFixed(dp);
const PASS = 'PASS', FAIL = 'FAIL', INS = 'INSUFFICIENT_DATA';

function dailyCtx(d1, now) {   // Daily 50/200 + Weekly direction (built from Daily) — closed candles only
  const cs = (d1 || []).filter(c => c && isFinite(c.c) && c.t + DAY <= now); if (cs.length < 60) return null; const c = cs.map(x => x.c), i = c.length - 1;
  const s50 = sma(c, 50, i), s50p = sma(c, 50, i - 10), s200 = sma(c, 200, i); let wk = []; for (const x of cs) { const w = Math.floor((x.t + 3 * 3600e3 - 4 * DAY) / (7 * DAY)); const l = wk[wk.length - 1]; if (l && l.w === w) l.c = x.c; else wk.push({ w, c: x.c }); }
  const wc = wk.map(x => x.c), w10 = sma(wc, 10, wc.length - 1), w20 = sma(wc, 20, wc.length - 1);
  const up = s50 != null && c[i] > s50 && s50 > s50p && (s200 == null || s50 > s200), dn = s50 != null && c[i] < s50 && s50 < s50p && (s200 == null || s50 < s200);
  return { trend: up ? 1 : dn ? -1 : 0, wTrend: w10 != null && w20 != null ? Math.sign(w10 - w20) : 0, s50, s200, close: c[i] };
}
function vpShare(h4, sup, res, d) { const L = h4.slice(-60), h = res - sup; if (!(h > 0)) return null; let tot = 0, side = 0;
  for (const c of L) { const v = c.v || 0, m = (c.h + c.l + c.c) / 3; if (!(v > 0) || m < sup - 0.2 * h || m > res + 0.2 * h) continue; tot += v; const p = (m - sup) / h; if (d > 0 ? p <= 1 / 3 : p >= 2 / 3) side += v; } return tot > 0 ? side / tot : null; }
function tests(h4, i0, lvl, a, side) {   // confirmed touches of one side of the range, at least 3 candles apart, candle closed back inside
  let n = 0, last = -9; for (let i = i0; i < h4.length; i++) { const c = h4[i]; const touch = side < 0 ? c.l <= lvl + 0.25 * a && c.c > lvl - 0.1 * a : c.h >= lvl - 0.25 * a && c.c < lvl + 0.1 * a; if (touch && i - last >= 3) { n++; last = i; } } return n; }

function evaluate(ctx) {
  const { sym, dp = 5, now = Date.now(), price, spread, quoteAt, src = 'OANDA', ccy = [], calendar = [], calOk = true, zones = [], prime = null, open = [], closed = [], wy } = ctx;
  const A = [], ag = (n, st, txt) => { A.push({ n, l: AG[n].l, st, txt }); return st; };
  const out = (decision, reason, extra = {}) => ({ v: VERSION, decision, reason, sym, t: now, dp, agents: A, volNote: 'Volume = OANDA tick volume (a PROXY for real volume, not exchange volume)', src, dataAt: quoteAt || null, ...extra });
  // ── 1 DATA INTEGRITY
  const h4 = (ctx.h4 || []).filter(c => c && isFinite(c.h) && isFinite(c.l) && c.t + H4 <= now);
  if (h4.length < 120) { ag(1, INS, `only ${h4.length} closed 4H candles (need 120)`); return out('NO TRADE', 'Data: not enough closed 4H history'); }
  let gap = 0; for (let i = Math.max(1, h4.length - 120); i < h4.length; i++) if (h4[i].t - h4[i - 1].t > 80 * 3600e3) gap++;
  const AT = atrArr(h4), a = AT[h4.length - 1]; if (!(a > 0)) { ag(1, INS, 'no ATR'); return out('NO TRADE', 'Data: no ATR'); }
  if (gap > 1) { ag(1, FAIL, `${gap} gaps over 80 h in the last 120 candles`); return out('NO TRADE', 'Data: candle gaps'); }
  const qAge = quoteAt ? (now - quoteAt) / 60e3 : null; if (qAge != null && qAge > P.quoteMaxAgeMin) { ag(1, INS, `quote is ${qAge.toFixed(0)} min old`); return out('NO TRADE', 'Data: stale quote'); }
  const sp = +spread || 0; if (sp > P.spreadMaxAtr * a) { ag(1, FAIL, `spread ${rnd(sp, dp)} = ${(sp / a).toFixed(2)} ATR`); return out('NO TRADE', `Data: abnormal spread ${(sp / a).toFixed(2)} = ${(sp / a).toFixed(2)} ATR`); }
  ag(1, PASS, `${h4.length} closed 4H candles · spread ${(sp / a * 100).toFixed(0)}% of ATR · tick volume = proxy`);
  // ── 2 STRUCTURE
  if (!wy) { ag(2, FAIL, 'no Wyckoff trading range on 4H'); return out('NO TRADE', 'no Wyckoff range'); }
  const d = wy.d, sup = wy.sup, res = wy.res, ht = res - sup; let i0 = h4.findIndex(c => c.t >= wy.t0); if (i0 < 0) i0 = 0;
  const age = h4.length - 1 - i0, tS = tests(h4, i0, sup, a, -1), tR = tests(h4, i0, res, a, 1), D1 = dailyCtx(ctx.d1, now);
  const kind = d > 0 ? (D1 && D1.trend > 0 ? 're-accumulation (inside a Daily uptrend)' : 'accumulation') : (D1 && D1.trend < 0 ? 'redistribution (inside a Daily downtrend)' : 'distribution');
  const base = { dir: d, sup: rnd(sup, dp), res: rnd(res, dp), kind, rk: `${wy.type}:${Math.round(wy.t0 / H4)}`, tests: { sup: tS, res: tR }, age, atr: rnd(a, dp) };
  if (tS < P.minTests || tR < P.minTests || age < P.minAge || ht < 2 * a) { ag(2, FAIL, `tests support ${tS} / resistance ${tR} (need ${P.minTests} each) · age ${age} candles (need ${P.minAge}) · height ${(ht / a).toFixed(1)} ATR`); return out('NO TRADE', 'range/context unconfirmed', base); }
  ag(2, PASS, `qualified ${kind} range ${rnd(sup, dp)}–${rnd(res, dp)} · ${tS}+${tR} tests · ${age} candles · ${(ht / a).toFixed(1)} ATR tall`);
  // ── 3 EVENT CLASSIFIER
  const ev = wy.ev || [], has = k => ev.find(e => e.k === k), sprK = d > 0 ? 'SPRING' : 'UTAD', lpsK = d > 0 ? 'LPS' : 'LPSY', sosK = d > 0 ? 'SOS' : 'SOW';
  const spr = has(sprK), lps = has(lpsK), sos = has(sosK), last = h4[h4.length - 1];
  let sprSt = null; if (spr) { const after = h4.filter(c => c.t > spr.t); const back = after.some(c => (c.c - sup) * d > 0); const brokeBeyond = after.some(c => (c.c - spr.p) * d < 0);
    sprSt = brokeBeyond ? 'failed' : back && (lps && lps.t > spr.t || sos && sos.t > spr.t) ? 'confirmed' : 'candidate'; }
  let sosFail = false; if (sos) { const after = h4.filter(c => c.t > sos.t); if (after.some(c => (c.c - (d > 0 ? res : sup)) * d < -0.25 * a)) sosFail = true; }
  const evTxt = ev.map(e => e.k).join(' → ') || 'none';
  if (sprSt === 'failed') { ag(3, FAIL, `${sprK} failed: price closed beyond its extreme · events ${evTxt}`); return out('NO TRADE', 'campaign invalidated', base); }
  if (sosFail && !(lps && lps.t > sos.t)) { ag(3, FAIL, `${sosK} failed: price fell back into the range · events ${evTxt}`); return out('NO TRADE', `failed ${sosK}`, base); }
  ag(3, PASS, `events ${evTxt}${spr ? ` · ${sprK} ${sprSt}` : ''}`);
  // ── 4 PHASE SEQUENCER
  const order = ['SC', 'AR', 'ST'].map(k => d > 0 ? k : { SC: 'BC', AR: 'ARD', ST: 'STD' }[k]); let okSeq = true, pt = 0; for (const k of order) { const e = has(k); if (!e) { okSeq = false; break; } if (e.t < pt) okSeq = false; pt = e.t; }
  const conf = okSeq && sprSt === 'confirmed' ? 'high' : okSeq ? 'medium' : 'low', phase = { ph: wy.phase, conf, txt: wy.phTxt };
  if (wy.phase === 'E') { ag(4, FAIL, 'Phase E — price already left the range (no chasing)'); return out('NO TRADE', 'Phase E', { ...base, phase }); }
  if ((last.c - (d > 0 ? sup - 0.5 * a : res + 0.5 * a)) * d < 0) { ag(4, FAIL, 'price closed through the far side of the range'); return out('NO TRADE', 'campaign invalidated', { ...base, phase }); }
  ag(4, conf === 'low' ? INS : PASS, `Phase ${wy.phase} · confidence ${conf}${okSeq ? '' : ' (climax / AR / ST sequence incomplete)'}`);
  // ── 5 MTF / RELATIVE STRENGTH
  if (!D1) ag(5, INS, 'not enough Daily history'); else if (D1.trend === -d && D1.wTrend === -d) { ag(5, FAIL, `Daily AND Weekly trend both ${d > 0 ? 'down' : 'up'} — against the idea`); return out('NO TRADE', 'higher-timeframe conflict', { ...base, phase }); }
  else ag(5, PASS, `Daily trend ${D1.trend > 0 ? 'up' : D1.trend < 0 ? 'down' : 'flat'} · Weekly ${D1.wTrend > 0 ? 'up' : D1.wTrend < 0 ? 'down' : 'flat'}`);
  // ── 6 ENTRY PLAN (only after a CONFIRMED event + test / LPS)
  const trig = (wy.phase === 'C' || wy.phase === 'D') && sprSt === 'confirmed' && lps && (!spr || lps.t > spr.t) ? 'spring' : wy.phase === 'D' && lps && (!sos || !sosFail) ? 'lps' : null;
  if (!trig) { const why = spr && sprSt === 'candidate' ? `${sprK} is a CANDIDATE — waiting for a test / ${lpsK} to confirm it` : `qualified ${kind} range, Phase ${wy.phase}`;
    ag(6, INS, `no confirmed trigger yet: ${why}`); return out('WATCH', why, { ...base, phase }); }
  const ref = lps.p, ext = spr ? spr.p : (d > 0 ? sup : res), z1 = ref, z2 = ref + d * 0.35 * a, em = (z1 + z2) / 2;
  const sl = (d > 0 ? Math.min(ext, ref) : Math.max(ext, ref)) - d * 0.3 * a, tp1 = d > 0 ? res : sup, tp2 = wy.target, cost = sp * P.costMult;
  const risk = (em - sl) * d, rew = (tp1 - em) * d, net = risk > 0 ? (rew - cost) / (risk + cost) : -1;
  const plan = { zone: [rnd(Math.min(z1, z2), dp), rnd(Math.max(z1, z2), dp)], entry: rnd(em, dp), sl: rnd(sl, dp), tp1: rnd(tp1, dp), tp2: rnd(tp2, dp), net: +net.toFixed(2), trig, expiry: now + P.fillBars * H4, riskAtr: +(risk / a).toFixed(2) };
  if (!(risk > 0) || net < P.rrMin || risk > P.maxRiskAtr * a || cost > P.spreadMaxStop * risk || (price != null && (price - tp1) * d > -0.25 * rew)) {
    ag(6, FAIL, `plan rejected: net R:R ${net.toFixed(2)} (min ${P.rrMin}) · risk ${(risk / a).toFixed(1)} ATR · cost ${(risk > 0 ? cost / risk * 100 : 0).toFixed(0)}% of stop${price != null && (price - tp1) * d > -0.25 * rew ? ' · price already ran too far' : ''}`);
    return out('NO TRADE', 'plan rejected', { ...base, phase, plan }); }
  ag(6, PASS, `${trig === 'spring' ? sprK + ' confirmed + ' + lpsK : lpsK + ' in Phase D'} · zone ${plan.zone.join('–')} · SL ${plan.sl} · TP1 ${plan.tp1} · net R:R ${plan.net} · fill within ${P.fillBars} candles`);
  // ── 7 PRIME BRIDGE (confluence only, never a reason to trade by itself)
  const pv = Array.isArray(prime) ? prime : [], withP = pv.filter(x => x.d === d), agP = pv.filter(x => x.d === -d);
  const zW = (zones || []).filter(z => z.d === d && z.dist_atr != null && z.dist_atr <= 1).sort((x, y) => x.dist_atr - y.dist_atr)[0], zA = (zones || []).filter(z => z.d === -d && z.dist_atr != null && z.dist_atr < 1).sort((x, y) => x.dist_atr - y.dist_atr)[0];
  const vp = vpShare(h4, sup, res, d);
  ag(7, prime == null ? INS : PASS, `${withP.length ? 'with it: ' + withP.map(x => x.src).join(', ') : 'no Prime engine with it'}${agP.length ? ' · AGAINST: ' + agP.map(x => x.src).join(', ') : ''} · SMC ${zW ? (d > 0 ? 'demand' : 'supply') + ' zone ' + zW.dist_atr + ' ATR' : 'no zone'} (optional) · VP ${vp == null ? '—' : Math.round(vp * 100) + '%'} on its side`);
  // ── 8 RISK GUARDIAN (absolute veto)
  const today = new Date(now + 3600e3).toISOString().slice(0, 10), dayR = closed.filter(x => x.end && new Date(x.end + 3600e3).toISOString().slice(0, 10) === today).reduce((s, x) => s + (x.R || 0), 0) * P.riskPct;
  const recent = closed.filter(x => x.end).sort((x, y) => x.end - y.end).slice(-P.pauseLosses), paused = recent.length === P.pauseLosses && recent.every(x => x.R <= 0) && now - recent[recent.length - 1].end < DAY;
  const cc = c => (c === 'XAU' || c === 'XAG' || c === 'OIL') ? 'USD' : c, ex = (s, dd) => { const b = [cc(s.slice(0, 3)), cc(s.slice(3, 6))]; return [[b[0], dd], [b[1], -dd]]; };
  const mine = ex(sym, d), corr = open.filter(x => x.sym !== sym && ex(x.sym, x.d).some(([c, s]) => mine.some(([c2, s2]) => c === c2 && s === s2))).length;
  const nn = calOk ? (calendar || []).filter(e => e && e.impact === 'High' && ccy.includes(e.country) && e.t >= now - P.newsPost * 60e3 && e.t <= now + P.newsPre * 60e3) : [];
  const veto = open.some(x => x.sym === sym) ? 'already 1 idea open on this market' : corr >= P.maxCorr ? `${corr} correlated ideas already open (max ${P.maxCorr})` : dayR <= -P.dayStop ? `daily stop reached (${dayR.toFixed(2)}%)` : paused ? `paused after ${P.pauseLosses} losses in a row (24 h)` : !calOk ? 'news calendar not available — cannot check the blackout' : nn.length ? `High news ${nn[0].country} ${String(nn[0].title || '').slice(0, 40)} inside the blackout (−${P.newsPre}/+${P.newsPost} min)` : null;
  if (veto) { ag(8, FAIL, 'VETO: ' + veto); return out('NO TRADE', 'Risk Guardian veto — ' + veto, { ...base, phase, plan }); }
  ag(8, PASS, `${P.riskPct}% risk · ${corr} correlated open · day ${dayR.toFixed(2)}% · news clear`);
  // ── 9 SKEPTIC / RED TEAM
  const O = [], ob = (t, serious) => O.push({ t, serious });
  if (agP.length) ob(`Prime engine against it: ${agP.map(x => x.src).join(', ')}`, true);
  if (zA) ob(`opposite ${d > 0 ? 'supply' : 'demand'} zone only ${zA.dist_atr} ATR away`, true);
  if (vp != null && vp < 0.25) ob(`volume sits on the OTHER side of the range (only ${Math.round(vp * 100)}% on its side)`, true);
  if (spr) { const sc = h4.find(c => c.t === spr.t); if (sc) { const pos = (sc.c - sc.l) / Math.max(1e-12, sc.h - sc.l); if (d > 0 ? pos < 0.33 : pos > 0.67) ob(`the ${sprK} candle closed weak (no rejection)`, true); } }
  if (D1 && D1.trend === -d) ob(`Daily trend is ${d > 0 ? 'down' : 'up'}`, false);
  if (D1 && D1.wTrend === -d) ob(`Weekly trend is ${d > 0 ? 'down' : 'up'}`, false);
  if (conf !== 'high') ob(`phase confidence only ${conf}`, false);
  if (net < 2) ob(`net R:R only ${net.toFixed(2)}`, false);
  if (age > 200) ob(`old range (${age} candles) — the campaign may be over`, false);
  ob('volume is tick volume (proxy), not real exchange volume', false);
  const ser = O.filter(o => o.serious).length, skeptic = { objections: O, serious: ser, strongest: (O.find(o => o.serious) || O[0]).t, alt: d > 0 ? 'Alternative reading: this is a pause inside a markdown (re-distribution) and the low will break.' : 'Alternative reading: this is a pause inside a markup (re-accumulation) and the high will break.' };
  if (ser >= 2 || (ser >= 1 && O.length >= 3)) { ag(9, FAIL, `VETO: ${ser} serious / ${O.length} total objections — ${skeptic.strongest}`); return out('NO TRADE', 'Skeptic veto — ' + skeptic.strongest, { ...base, phase, plan, skeptic, vp: vp == null ? null : +vp.toFixed(2) }); }
  ag(9, PASS, `${O.length} objection(s), ${ser} serious — strongest: ${skeptic.strongest}`);
  ag(10, PASS, 'logged in the journal (paper only)');
  ag(0, PASS, 'all hard gates passed · no veto');
  const reason = `${trig === 'spring' ? `${sprK} confirmed, then ${lpsK} held` : `${lpsK} held in Phase D`} in a qualified ${kind} range`;
  return out('CONDITIONAL SETUP', reason, { ...base, phase, plan, skeptic, vp: vp == null ? null : +vp.toFixed(2), conf,
    bull: d > 0 ? reason : `Bulls: ${skeptic.alt.replace('Alternative reading: ', '')}`, bear: d < 0 ? reason : `Bears: ${skeptic.alt.replace('Alternative reading: ', '')}`, rk: base.rk + ':' + (spr ? spr.t : lps.t) });
}
function ideaFrom(r, ctx) {
  const p = r.plan; return { id: 'U' + r.t.toString(36) + r.sym, sym: r.sym, d: r.dir, entry: p.entry, sl: p.sl, tp: p.tp1, tp2: p.tp2, zone: p.zone, dp: r.dp, t: r.t, st: 'pending', fillBy: r.t + P.fillBars * H4,
    vp: r.vp, conf: r.conf, net: p.net, cost: (+ctx.spread || 0) * P.costMult, reason: r.reason, strongest: r.skeptic && r.skeptic.strongest, kind: r.kind };
}
function step(x, bars, ms = 15 * 60e3, now = Date.now()) {   // walk closed candles; stop is checked first in every candle
  const risk = Math.abs(x.entry - x.sl), d = x.d, fin = (px, why, t) => { x.st = 'closed'; x.exit = px; x.why = why; x.end = t; x.R = +(((px - x.entry) * d - (x.cost || 0)) / risk).toFixed(3); };
  for (const b of bars) { if (b.t + ms > now) break; if (x.last && b.t < x.last) continue; x.last = b.t + ms;
    if (x.st === 'pending') { if (b.t > x.fillBy) { x.st = 'expired'; x.end = b.t; return x; } if ((d > 0 ? b.l <= x.entry : b.h >= x.entry)) { x.st = 'open'; x.openT = b.t; } else continue; }
    if (x.st === 'open') { if ((d > 0 ? b.l <= x.sl : b.h >= x.sl)) { fin(x.sl, 'SL', b.t); return x; } if ((d > 0 ? b.h >= x.tp : b.l <= x.tp)) { fin(x.tp, 'TP', b.t); return x; }
      if (b.t - x.openT >= P.holdH * 3600e3) { fin(b.c, 'time', b.t); return x; } } }
  return x;
}
function stats(ideas) { const L = (ideas || []).filter(x => x.st === 'closed' && x.R != null).sort((a, b) => a.end - b.end); let w = 0, R = 0, gp = 0, gl = 0, pk = 0, dd = 0;
  for (const x of L) { if (x.R > 0) { w++; gp += x.R; } else gl -= x.R; R += x.R; pk = Math.max(pk, R); dd = Math.max(dd, pk - R); }
  return { n: L.length, win: L.length ? Math.round(100 * w / L.length) : 0, R: +R.toFixed(2), avg: L.length ? +(R / L.length).toFixed(3) : 0, pf: gl ? +(gp / gl).toFixed(2) : (gp ? 99 : 0), dd: +dd.toFixed(2) }; }
module.exports = { evaluate, step, ideaFrom, stats, P, AG, VERSION };
