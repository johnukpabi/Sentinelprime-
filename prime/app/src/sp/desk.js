/* SENTINEL PRIVATE — THE NINE AGENTS desk (crypto + metals + forex). PAPER MODE.
   HYBRID QUANT + AI: every agent = quant layer (C++ scanner + strict written rules) + its own AI brain (reviews, can only SKIP or HALF-size, never enlarge or move stops).
   Every AI skip is shadow-tracked so the owner sees if the AI really helps. Own graph, own checkpoint, own risk, own AI, own feeds. Prime only hosts it.
   Alex (PM, supervisor) -> Summy (intel) -> wake Hugo/Bella/Mike/Victor (async) -> AI reviews -> Zainab (quant gate + AI risk) -> execute.
   Ola (liquidations) and Azeez (range) run on their own fast loops. Kenny (human) = owner via page / own Telegram. */
const fs = require('fs'), path = require('path');
const M = require('./markets'), E = require('./engine'), AI = require('./ai');
const H = 3600e3, MIN = 60e3;
const EQ0 = +process.env.SP_EQUITY || 10000;
const FEE = { taker: 0.0005, maker: 0.0002 };
const LEV = { hugo: 3, bella: 3, mike: 2, victor: 2, ola: 5, azeez: 3 };
const RISK = { hugo: 0.02, hugoMax: 0.04, bella: 0.02, mike: 0.01, victor: 0.01, ola: 0.005, azeez: 0.005 };
const CAP = { exposure: 0.80, dd: -0.05, classShare: 0.50, corr: 0.80, olaDay: 0.05 };
const FUND_HI = 0.0003; /* 0.03% per funding period = 3x the normal 0.01% */
const AGENTS = {
  alex: { name: 'Alex', role: 'Portfolio Manager · supervisor', icon: '🧠', hy: 'rules allocate capital · AI writes the brief' },
  summy: { name: 'Summy', role: 'Intelligence · C++ scanner · never trades', icon: '🛰', hy: 'C++ maths · AI market notes' },
  hugo: { name: 'Hugo', role: 'Momentum · 4h, 1h entries', icon: '🚀', hy: 'quant score ≥ 7 · AI review', style: 'momentum trend-follower (4h signal, 1h entry, daily confirmation)' },
  bella: { name: 'Bella', role: 'Mean reversion · z-score', icon: '🎯', hy: 'quant |z| 2.5–4 · AI review', style: 'mean-reversion trader fading 1h z-score stretches back to the mean' },
  mike: { name: 'Mike', role: 'Beta-neutral long/short', icon: '⚖️', hy: 'quant beta pairs · AI review', style: 'market-neutral long/short trader who hedges beta' },
  victor: { name: 'Victor', role: 'Funding arbitrage', icon: '💱', hy: 'quant funding · AI review', style: 'funding-rate arbitrage trader who gets paid funding while the chart agrees' },
  ola: { name: 'Ola', role: 'Liquidation scalper', icon: '⚡', hy: 'quant liquidations · AI review', style: 'liquidation-cascade scalper holding 5 to 15 minutes' },
  azeez: { name: 'Azeez', role: 'Range scalper · limit orders', icon: '📐', hy: 'quant range + book · AI review', style: 'range scalper buying range lows / selling range highs with limit orders, 10 to 30 minute holds' },
  zainab: { name: 'Zainab', role: 'Risk · absolute veto', icon: '🛡', hy: 'hard limits · AI risk review' } };

module.exports = function create({ dataDir, notify, log = console.log, onSignal, gate }) {
  const DIR = path.join(dataDir, 'sp'); fs.mkdirSync(DIR, { recursive: true });
  const FILE = path.join(DIR, 'state.json');
  const fresh = () => ({ v: 2, born: Date.now(), mode: 'paper', eq0: EQ0, realized: 0, peak: EQ0, kill: false, halted: null, approveMode: false,
    positions: [], orders: [], closed: [], pending: [], escalations: [], handoffs: [], log: [], brief: null, alloc: null, summyAI: null,
    shadow: [], shadowDone: [], aiCount: {},
    agents: Object.fromEntries(Object.keys(AGENTS).map(k => [k, { state: 'idle', last: null, note: '', n: 0, w: 0, pnl: 0, r: 0, rev: 0, skip: 0, half: 0 }])),
    ola: { lockUntil: 0 }, graph: { run: 0, node: 'done', at: 0, props: [], approved: [] }, nextRun: 0, intelAt: 0, seq: 1 });
  let S; try { const f = fresh(); S = { ...f, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; for (const k in f.agents) S.agents[k] = { ...f.agents[k], ...(S.agents[k] || {}) }; } catch (e) { S = fresh(); }
  S.off = ['bella', 'mike', 'victor', 'ola', 'azeez'];   // v1.9.76 owner Nov 18: "delete sentinel private" → the Private page and the paper agents are gone; only 🚀 Hugo runs, for the 🧠 Nine strict signals
  S.positions = (S.positions || []).filter(p => !S.off.includes(p.agent)); S.orders = []; S.pending = [];
  const OFFWHY = { bella: 'removed with Sentinel Private', mike: 'removed with Sentinel Private', victor: 'removed with Sentinel Private', ola: 'removed with Sentinel Private', azeez: 'removed with Sentinel Private' };
  const isOff = k => S.off.includes(k);
  let intel = null, rets = {}, px = {}, equity = EQ0, timers = [], running = false, saveT = null;
  function save(now) { clearTimeout(saveT); const w = () => { try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(S)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { log('[SP] save ' + e.message); } }; if (now) w(); else saveT = setTimeout(w, 800); }
  const ev = (who, text, lvl = 'i') => { S.log.unshift({ at: Date.now(), who, text, lvl }); S.log.length = Math.min(S.log.length, 150); };
  const ag = (k, state, note) => { const a = S.agents[k]; a.state = state; a.last = Date.now(); if (note != null) a.note = String(note).slice(0, 200); };
  const hand = (kind, from, to, text) => { S.handoffs.unshift({ at: Date.now(), kind, from, to, text: String(text).slice(0, 160) }); S.handoffs.length = Math.min(S.handoffs.length, 60); };
  /* ---- Kenny (human): own Telegram if set, else host notify ---- */
  function tell(title, body, urgent) {
    const tok = process.env.SP_TG_TOKEN, chat = process.env.SP_TG_CHAT;
    if (tok && chat) fetch(`https://api.telegram.org/bot${tok}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text: `🛡 SENTINEL PRIVATE\n${title}\n${body}` }), signal: AbortSignal.timeout(10000) }).catch(() => {});
    else if (notify && urgent !== false) { try { notify('🛡 PRIVATE · ' + title, body); } catch (e) { } }
  }
  /* v1.9.66 SIGNALS: every trade the desk takes is published to Sentinel Prime as a signal (owner rule: max 5 per market per day, never forced) */
  const SIGMAX = 5;
  const dpOf = v => { const a = Math.abs(+v || 0); return a >= 1000 ? 1 : a >= 10 ? 3 : a >= 0.1 ? 5 : 6; };
  function sigView(p, extra) { const a = AGENTS[p.agent] || {}, q = px[p.sym];
    return { id: p.id, agent: p.agent, name: a.name, icon: a.icon, role: a.role, sym: p.sym, cls: p.cls, side: p.side, entry: p.entry, sl: p.sl, slNow: p.slNow != null ? p.slNow : p.sl, tp: p.tp || null,
      exit: p.exit != null ? p.exit : null, at: p.opened, end: p.closed || null, maxH: p.maxH || null, r: p.r != null ? p.r : null, why: p.why || null, note: p.note || '', trail: p.trailPct || 0, zx: !!p.zx,
      ai: p.ai ? { mode: p.ai.mode, conf: p.ai.conf, why: p.ai.why } : null, chk: p.chk || [], now: q ? q.mid : null, dp: dpOf(p.entry), extra: extra || null, pair: !!p.pair, hedge: !!p.hedge, limit: !!p.limit }; }
/* v1.9.67 🔒 STRICT SIGNAL GATE (owner: "stronger than anything and very strict").
     The desk still paper-trades every approved trade; only a trade that passes ALL rules becomes a Prime signal.
     Rules chosen from an honest 1-year OKX test (17 markets, closed candles, fees + slippage paid):
       Hugo score>=7 (desk rule) 1187 trades 38% +13R PF 1.03 · Hugo score>=9 + daily momentum 215 trades 44% +56.7R PF 1.65 (both halves +).
       Bella lost in every version (best -8.9R) · Victor break-even over 3 months of funding history (70 trades -0.1R) → paper only. */
  const STRICT = { agents: { hugo: 1 }, hugoScore: 9, aiConf: 80, rr: 2, perDay: 1, maxOpen: 3, dd: -0.02, corr: 0.8,
    tested: new Set(['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'XRPUSDT', 'DOGEUSDT', 'BNBUSDT', 'ADAUSDT', 'LINKUSDT', 'AVAXUSDT', 'SUIUSDT', 'LTCUSDT', 'DOTUSDT', 'TRXUSDT', 'NEARUSDT', 'XAUUSDT', 'XAGUSDT', 'XPTUSDT']) };
  const STRICT_RULES = [
    'Only 🚀 Hugo (momentum) sends signals: it is the only agent that made money in the 1-year test. The other agents were removed with Sentinel Private (v1.9.76).',
    'Hugo’s 4h momentum score must be 9 or more (the desk itself trades from 7).',
    '1h agrees and the Daily momentum points the same way (higher timeframe confirmation).',
    'Only markets that were in the 1-year test (14 big coins + gold, silver, platinum).',
    'Hugo’s own AI must review it and be at least 80% sure, at full size (not cut to half).',
    'Zainab (risk) must approve it at full size: no correlation cut, inside every limit.',
    'Reward at least 2× the risk, with a hard stop loss.',
    'No signal from 40 min before to 30 min after a high-impact news event.',
    'No look-alike trades: not two metals at once, nothing that moves > 80% with an open signal.',
    'Max 1 signal per market per day and max 3 open at the same time.',
    'Desk must be healthy: no signals once the desk is down 2% (Zainab halts everything at 5%).'];
  const STRICT_TEST = [
    'Hugo, desk rule (score ≥ 7): 1187 trades · 38% won · +13.1R · PF 1.03 (about break-even).',
    'Hugo, strict (score ≥ 9 + Daily momentum): 215 trades · 44% won · +56.7R · PF 1.65 · first half +41.8R, second half +14.9R.',
    'Bella (z-score): lost in every version, best −8.9R → no signals.',
    'Victor (funding, 3 months of data): 70 trades · −0.1R (break-even) → no signals.',
    'Strict means FEW signals (about 4 a week across all markets in the test, fewer with the AI, news and look-alike checks). Wins are bigger than losses, but more than half of trades still lose.',
    'Test: OKX, Nov 2025 → Nov 2026, closed candles only, 0.14% fees + slippage per trade. The AI check and the look-alike check could not be tested on history. Past results do not guarantee future results.'];
  const METAL = s => /^(XAU|XAG|XPT|XPD|XCU)USDT$/.test(s);
  function strictCheck(p, pr) {
    const no = [], ok = [], a = A(p.sym), t1 = a && a.tf['1h'], dly = pr.extra && pr.extra.daily, d = p.side;
    if (!STRICT.agents[p.agent]) { no.push(p.agent === 'bella' ? 'Bella lost in the 1-year test — paper only' : p.agent === 'victor' ? 'Victor was break-even in the test — paper only' : p.agent === 'mike' ? 'hedge / pair legs are not stand-alone signals' : 'scalp too fast to copy by hand (5–30 min) — paper only'); return { no, ok }; }
    const sc = +pr.prio || 0; if (sc < STRICT.hugoScore) no.push(`4h score ${sc} (strict needs ${STRICT.hugoScore})`); else ok.push(`4h score ${sc}`);
    if (!dly || dly.dir !== d) no.push('Daily momentum not with it'); else ok.push('Daily momentum with it');
    if (!t1 || t1.mom_dir !== d) no.push('1h not with it'); else ok.push('1h with it');
    if (!STRICT.tested.has(p.sym)) no.push(`${p.sym} was not in the 1-year test`); else ok.push('tested market');
    if (!p.ai || p.ai.mode !== 'ai') no.push('AI did not review it'); else if ((+p.ai.conf || 0) < STRICT.aiConf) no.push(`AI only ${p.ai.conf}% sure (needs ${STRICT.aiConf}%)`); else ok.push(`AI ${p.ai.conf}% sure`);
    if ((+p.scale || 0) < 0.99) no.push('cut to smaller size by AI / Zainab'); else ok.push('Zainab ✔ full size');
    const rr = p.tp ? Math.abs(p.tp - p.entry) / Math.max(1e-12, Math.abs(p.entry - p.sl)) : 0; if (rr < STRICT.rr - 0.05) no.push(`reward ${rr.toFixed(1)}× risk (needs ${STRICT.rr}×)`); else ok.push(`reward ${rr.toFixed(1)}× risk`);
    const nw = gate ? gate(p.sym, p.cls) : null; if (nw) no.push(nw); else ok.push('no big news');
    const live = S.positions.filter(x => x.sig && x !== p);
    if (live.length >= STRICT.maxOpen) no.push(`${live.length} signals already open (max ${STRICT.maxOpen})`);
    const twin = live.find(x => (METAL(x.sym) && METAL(p.sym)) || Math.abs(corr(x.sym, p.sym)) > STRICT.corr); if (twin) no.push(`looks like open signal ${twin.sym}`); else ok.push('no look-alike open');
    calcEquity(); if (dd() <= STRICT.dd) no.push(`desk down ${(dd() * 100).toFixed(1)}% (strict stops at −2%)`);
    return { no, ok }; }
  function sig(kind, x, extra, pr) {
    try {
      if (kind === 'open') { const d = new Date(Date.now() + H).toISOString().slice(0, 10); if (!S.sigDay || S.sigDay.d !== d) S.sigDay = { d, n: {} };
        const n = S.sigDay.n[x.sym] || 0, v = strictCheck(x, pr || {}); if (n >= STRICT.perDay) v.no.unshift(`already ${n} signal today on ${x.sym} (max ${STRICT.perDay})`);
        x.chk = v.ok.slice(0, 8);
        if (v.no.length) { x.sig = false; S.held = [{ at: Date.now(), agent: x.agent, sym: x.sym, side: x.side, why: v.no.slice(0, 3) }].concat(S.held || []).slice(0, 40); ev(x.agent, `🔒 not a signal (strict): ${v.no.slice(0, 2).join(' · ')} — kept on paper`); return; }
        S.sigDay.n[x.sym] = n + 1; x.sig = true; ev(x.agent, `📡 STRICT SIGNAL sent: ${x.side > 0 ? 'BUY' : 'SELL'} ${x.sym} · ${v.ok.length} checks passed`, 'g'); }
      else if (!x.sig) return;
      if (onSignal) onSignal(kind, sigView(x, extra));
    } catch (e) { log('[SP] signal ' + e.message); } }
  function signals() {
    const live = S.positions.filter(p => p.sig).map(p => { const v = sigView(p), risk = Math.abs(p.entry - p.sl) || 1e-12; v.live = v.now != null ? +(p.side * (v.now - p.entry) / risk).toFixed(2) : null; return v; });
    const all = S.closed.filter(c => c.sig), rec = {};
    for (const k of ['hugo', 'bella', 'mike', 'victor', 'ola', 'azeez']) { const x = all.filter(c => c.agent === k); rec[k] = { name: AGENTS[k].name, icon: AGENTS[k].icon, role: AGENTS[k].role, n: x.length, w: x.filter(c => c.r > 0).length, r: +x.reduce((a, c) => a + c.r, 0).toFixed(2), open: live.filter(v => v.agent === k).length, note: (S.agents[k] || {}).note || '' }; }
    return { v: 'SP signals 1', at: Date.now(), open: live, closed: all.slice(0, 60).map(c => sigView(c)), rec,
      tot: { n: all.length, w: all.filter(c => c.r > 0).length, r: +all.reduce((a, c) => a + c.r, 0).toFixed(2) },
      brief: S.brief ? { text: S.brief.text, regime: S.brief.regime, at: S.brief.at, ai: S.brief.ai } : null, strict: STRICT_RULES, held: (S.held || []).slice(0, 25), desk: (() => { const x = S.closed.filter(c => STRICT.agents[c.agent]); return { n: x.length, w: x.filter(c => c.r > 0).length, r: +x.reduce((a, c) => a + c.r, 0).toFixed(2) }; })(), test: STRICT_TEST, kill: S.kill, halted: !!S.halted, nextRun: S.nextRun || null, running, ai: AI.status().provider, maxPerDay: STRICT.perDay }; }
  function escalate(kind, text) {
    const last = S.escalations[0]; if (last && last.kind === kind && last.text === text && Date.now() - last.at < 3 * H) return;
    S.escalations.unshift({ at: Date.now(), kind, text, open: true }); S.escalations.length = Math.min(S.escalations.length, 30);
    ev('alex', '⚠️ Escalated to Kenny: ' + text, 'w'); tell('Alex → Kenny: ' + kind, text, true); save();
  }
  /* ---- prices / conversion ---- */
  const A = s => intel && intel.assets.find(a => a.sym === s);
  const mid = s => { const q = px[s]; if (q) return q.mid; const a = A(s); return a ? a.tf['1h'].close : null; };
  function conv(sym) { if (M.cls(sym) !== 'fx') return 1; const q = sym.slice(3); if (q === 'USD') return 1; const d = mid(q + 'USD'); if (d) return d; const i = mid('USD' + q); return i ? 1 / i : 1; }
  const fmt = v => v == null ? '—' : Math.abs(v) >= 1000 ? (+v).toFixed(1) : Math.abs(v) >= 10 ? (+v).toFixed(3) : Math.abs(v) >= 0.1 ? (+v).toFixed(5) : (+v).toPrecision(5);
  /* ---- accounting ---- */
  const unreal = p => { const q = px[p.sym]; if (!q) return p.lastU || 0; const exit = p.side > 0 ? q.bid : q.ask; p.lastU = p.side * p.qty * (exit - p.entry) * (p.k || 1) - p.fee + (p.funding || 0); p.mark = q.mid; return p.lastU; };
  function calcEquity() { equity = S.eq0 + S.realized + S.positions.reduce((a, p) => a + unreal(p), 0); if (equity > S.peak) S.peak = equity; return equity; }
  const margin = () => S.positions.reduce((a, p) => a + p.notional / p.lev, 0);
  const dd = () => S.peak ? (equity - S.peak) / S.peak : 0;
  function close(p, why, exitPx) {
    const q = px[p.sym]; const exit = exitPx != null ? exitPx : q ? (p.side > 0 ? q.bid : q.ask) : p.mark || p.entry;
    const fee2 = p.cls === 'fx' ? 0 : p.qty * exit * (p.k || 1) * (p.limit && why === 'TP' ? FEE.maker : FEE.taker);
    const pnl = p.side * p.qty * (exit - p.entry) * (p.k || 1) - p.fee - fee2 + (p.funding || 0);
    S.realized += pnl; S.positions = S.positions.filter(x => x !== p);
    const r = p.riskUsd ? pnl / p.riskUsd : 0, a = S.agents[p.agent]; a.n++; if (pnl > 0) a.w++; a.pnl += pnl; a.r += r;
    const c = { id: p.id, agent: p.agent, sym: p.sym, cls: p.cls, side: p.side, entry: p.entry, exit, opened: p.opened, closed: Date.now(), pnl: +pnl.toFixed(2), r: +r.toFixed(2), why, note: p.note, ai: p.ai || null, sl: p.sl, slNow: p.slNow != null ? p.slNow : p.sl, tp: p.tp || null, maxH: p.maxH || null, sig: !!p.sig, pair: p.pair || null, hedge: p.hedge || null, trailPct: p.trailPct || 0, chk: p.chk || [] };
    S.closed.unshift(c); S.closed.length = Math.min(S.closed.length, 300);
    ev(p.agent, `${pnl >= 0 ? '✅' : '❌'} closed ${p.side > 0 ? 'LONG' : 'SHORT'} ${p.sym} · ${why} · ${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)} (${r.toFixed(2)}R)`, pnl >= 0 ? 'g' : 'r');
    if (p.agent === 'ola') olaCheck();
    sig('close', c);
    save(); return c;
  }
  function open(pr, scale = 1) {
    const q = px[pr.sym]; if (!q) return null;
    const w = S.alloc && S.alloc[pr.agent] != null ? S.alloc[pr.agent] : 1;   /* Alex's silent allocation: the trader sized for 100% */
    const entry = pr.limitPx || (pr.side > 0 ? q.ask : q.bid), aiSz = pr.ai && pr.ai.size ? pr.ai.size : 1;
    const k = conv(pr.sym); let qty = pr.qty * w * scale * aiSz / k; if (!(qty > 0)) return null;   /* agents size in USD terms; units = USD size / quote->USD */
    const notional = qty * entry * k, fee = pr.cls === 'fx' ? 0 : notional * (pr.limitPx ? FEE.maker : FEE.taker);
    const p = { id: 'P' + (S.seq++), agent: pr.agent, sym: pr.sym, cls: pr.cls, side: pr.side, qty, entry, sl: pr.sl, tp: pr.tp, trailPct: pr.trailPct || 0, ext: entry,
      opened: Date.now(), maxH: pr.maxH, minH: pr.minH || 0, lev: LEV[pr.agent] || 2, notional, fee, funding: 0, riskUsd: Math.abs(entry - pr.sl) * qty * k, k, zx: pr.zx || null, pair: pr.pair || null, hedge: pr.hedge || null, limit: !!pr.limitPx,
      fundRate: pr.fundRate || 0, nextFund: pr.nextFund || 0, note: pr.note, w: +w.toFixed(2), scale: +(scale * aiSz).toFixed(2), ai: pr.ai || null };
    S.positions.push(p); ag(pr.agent, 'in trade', `${p.side > 0 ? 'LONG' : 'SHORT'} ${p.sym} @ ${fmt(entry)}`);
    ev(pr.agent, `📥 ${p.side > 0 ? 'LONG' : 'SHORT'} ${p.sym} @ ${fmt(entry)} · SL ${fmt(p.sl)} · TP ${p.tp ? fmt(p.tp) : '—'} · ${pr.note}${p.ai ? ' · 🧠 ' + (p.ai.mode === 'ai' ? p.ai.conf + '% ' + p.ai.why : p.ai.why + ' → quant only') : ''}`, 'b');
    tell(`${AGENTS[pr.agent].name} opened ${p.side > 0 ? 'LONG' : 'SHORT'} ${p.sym}`, `@ ${fmt(entry)} SL ${fmt(p.sl)} TP ${p.tp ? fmt(p.tp) : '—'} (paper)`, false);
    sig('open', p, null, pr);
    save(); return p;
  }
  const corr = (a, b) => { const x = rets[a], y = rets[b]; if (!x || !y) return 0; const n = Math.min(x.length, y.length, 100); if (n < 30) return 0; const X = x.slice(-n), Y = y.slice(-n), mx = X.reduce((s, v) => s + v) / n, my = Y.reduce((s, v) => s + v) / n; let c = 0, vx = 0, vy = 0; for (let i = 0; i < n; i++) { c += (X[i] - mx) * (Y[i] - my); vx += (X[i] - mx) ** 2; vy += (Y[i] - my) ** 2; } return vx && vy ? c / Math.sqrt(vx * vy) : 0; };
  const blocked = () => S.kill ? 'kill switch ON' : S.halted ? 'desk halted: ' + S.halted.why : null;

  /* ======== HYBRID AI LAYER ======== */
  const tfF = t => t ? { mom: t.mom_score, dir: t.mom_dir, rsi: t.rsi, adx: t.adx, z20: t.z20, z48: t.z48, div: t.div, ema: t.ema_align, atrPct: t.atr_pct, bbw: t.bb_width, volx: t.vol_ratio } : null;
  function facts(p, i) { const a = A(p.sym) || { tf: {} }, b = A('BTCUSDT'), c = mid(p.sym) || (a.tf['1h'] || {}).close, dist = Math.abs(c - p.sl);
    return { i, sym: p.sym, market: p.cls, side: p.side > 0 ? 'LONG' : 'SHORT', price: c, stop: p.sl, target: p.tp || (p.zx ? 'z 0.5' : 'pair'), rr: p.tp ? +(Math.abs(p.tp - c) / Math.max(dist, 1e-12)).toFixed(2) : null, rule: p.note,
      h4: tfF(a.tf['4h']), h1: tfF(a.tf['1h']), m15: tfF(a.tf['15m']), funding: a.fund ? +(a.fund.rate * 100).toFixed(4) : null, beta: (a.vsBTC || a.vsXAU || a.vsUSD || {}).beta, btc4h: b ? { mom: b.tf['4h'].mom_score, dir: b.tf['4h'].mom_dir } : null, extra: p.extra || null }; }
  const RULES = 'mom=momentum score 0-10, dir=+1 up/-1 down, z=z-score vs mean, div=RSI divergence (+1 bull, -1 bear), ema=+1 bullish stack/-1 bearish, volx=volume vs average (forex has no volume, always 1).';
  /* agent reviews its quant candidates: returns the list with .ai set; skipped ones go to the shadow book */
  async function review(k, cands, opt = {}) {
    if (!cands.length) return cands;
    const A_ = AGENTS[k], groups = []; cands.forEach((p, i) => { p._i = i; });
    const sys = `You are ${A_.name}, a professional ${A_.style} on Sentinel Private, a hybrid quant + AI paper-trading desk (crypto, metals, forex). The quant engine (C++ scanner + strict written rules) already found these candidates. Judge each one with the numbers like an experienced trader: skip late, exhausted or conflicting setups; take clean ones. You may only TAKE, SKIP or HALF-size. You never change stops or targets. ${RULES} Answer {"r":[{"i":0,"take":true,"conf":0-100,"size":1 or 0.5,"why":"max 14 words"}]} with EXACTLY ${cands.length} entries (i = 0 to ${cands.length - 1}), one per candidate. Keep each why short.`;
    ag(k, 'thinking', `🧠 AI reviewing ${cands.length} quant setup(s)`); hand('consult', k, k + '·AI', `review ${cands.length} setup(s)`);
    const j = await AI.json(sys, JSON.stringify({ regime: S.brief ? S.brief.regime : null, candidates: cands.map(facts) }), 700 + 150 * cands.length, opt);
    S.aiCount[k] = (S.aiCount[k] || 0) + 1;
    const out = [];
    for (const p of cands) {
      const r = j && Array.isArray(j.r) ? j.r.find(x => +x.i === p._i) : null; S.agents[k].rev++;
      if (!j) { p.ai = { mode: 'quant-only', why: opt.skipIfBusy ? 'AI busy (fast scalp can’t wait)' : 'AI offline' }; out.push(p); continue; }
      if (!r) { p.ai = { mode: 'quant-only', why: 'AI gave no answer for it' }; out.push(p); continue; }
      const take = r.take !== false && r.take !== 'false', size = +r.size === 0.5 ? 0.5 : 1, conf = Math.max(0, Math.min(100, Math.round(+r.conf || 0))), why = String(r.why || '').slice(0, 120);
      p.ai = { mode: 'ai', take, size, conf, why };
      if (!take) { S.agents[k].skip++; shadowAdd(p, k + ' AI: ' + why); ev(k, `🧠 AI skipped ${p.side > 0 ? 'LONG' : 'SHORT'} ${p.sym}: ${why} — tracked in shadow book`); continue; }
      if (size < 1) { S.agents[k].half++; ev(k, `🧠 AI half-size ${p.sym} (${conf}%): ${why}`); }
      out.push(p);
    }
    if (opt.pairs) { const bad = new Set(cands.filter(p => p.pair && !out.includes(p)).map(p => p.pair)); return out.filter(p => !bad.has(p.pair)); }
    return out;
  }
  /* shadow book: trades the AI refused, followed on paper with the same stop/target/hold — shows if AI skips help */
  function shadowAdd(p, why) { const e = mid(p.sym); if (!e) return; S.shadow.push({ id: 'X' + (S.seq++), agent: p.agent, sym: p.sym, side: p.side, entry: e, sl: p.sl, tp: p.tp, zx: p.zx || null, trailPct: p.trailPct || 0, ext: e, opened: Date.now(), maxH: p.maxH, minH: p.minH || 0, why }); S.shadow = S.shadow.slice(-60); }
  function shadowCheck(now) { for (const x of S.shadow.slice()) { const m = mid(x.sym); if (m == null) continue; const dist = Math.abs(x.entry - x.sl) || 1e-12; if (x.side > 0 ? m > x.ext : m < x.ext) x.ext = m;
      let stop = x.sl; if (x.trailPct) { const t = x.ext * (1 - x.side * x.trailPct / 100); stop = x.side > 0 ? Math.max(stop, t) : Math.min(stop, t); }
      let why = null, ex = m; if (x.side > 0 ? m <= stop : m >= stop) { why = 'stop'; ex = stop; } else if (x.tp && now - x.opened >= x.minH && (x.side > 0 ? m >= x.tp : m <= x.tp)) { why = 'target'; ex = x.tp; }
      else if (x.zx && x.side * ((m - x.zx.m) / x.zx.sd) >= -0.5) why = 'z 0.5'; else if (x.zx && Math.abs((m - x.zx.m) / x.zx.sd) > 5) why = '|z|>5'; else if (now - x.opened > x.maxH) why = 'max hold';
      if (why) { const r = +(x.side * (ex - x.entry) / dist).toFixed(2); S.shadow = S.shadow.filter(y => y !== x); S.shadowDone.unshift({ ...x, closed: now, r, how: why }); S.shadowDone.length = Math.min(S.shadowDone.length, 200);
        ev(x.agent, `👻 shadow (AI-skipped) ${x.sym} ended ${why}: ${r >= 0 ? '+' : ''}${r}R — ${r > 0 ? 'the skip cost a win' : 'the skip saved a loss'}`, r > 0 ? 'r' : 'g'); } } }

  /* ======== SUMMY — intelligence (consult target) ======== */
  const summy = {
    async scan() { ag('summy', 'scanning', 'C++ engine · crypto + metals + forex'); const r = await M.scanAll(); rets = {}; for (const s in r.rets) rets[s] = r.rets[s].r.slice(-100); delete r.rets; intel = r; S.intelAt = r.at;
      ag('summy', 'idle', `${r.assets.length} markets in ${(r.ms / 1000).toFixed(1)}s · engine ${r.engine.mode} · crypto via ${r.feeds.crypto.using || '?'}`); return r; },
    async notes() { /* AI half of Summy: reads the C++ output and flags what matters */
      const pick = intel.assets.slice().sort((a, b) => (Math.abs(b.tf['1h'].z48) + b.tf['4h'].mom_score) - (Math.abs(a.tf['1h'].z48) + a.tf['4h'].mom_score)).slice(0, 14).map(a => ({ sym: a.sym, m: a.cls, h4: tfF(a.tf['4h']), h1: tfF(a.tf['1h']), fund: a.fund ? +(a.fund.rate * 100).toFixed(4) : null }));
      ag('summy', 'thinking', '🧠 AI reading the scanner output');
      const j = await AI.json(`You are Summy, the intelligence analyst of a hybrid quant + AI trading desk. You never trade. Read the C++ scanner output and flag what matters for the traders: exhaustion, divergences, crowded funding, regime. ${RULES} Answer {"risk":"one sentence on overall market risk","notes":[{"sym":"...","note":"max 14 words"}]} with at most 6 notes.`, JSON.stringify(pick), 1200);
      S.summyAI = j && Array.isArray(j.notes) ? { at: Date.now(), risk: String(j.risk || '').slice(0, 200), notes: j.notes.slice(0, 6).map(n => ({ sym: String(n.sym || '').slice(0, 14), note: String(n.note || '').slice(0, 120) })) } : { at: Date.now(), risk: '', notes: [], off: true };
      ag('summy', 'idle', `${intel.assets.length} markets · C++ ${intel.engine.mode} · 🧠 ${S.summyAI.off ? 'AI offline (quant only)' : S.summyAI.notes.length + ' AI notes'}`); },
    technicals(sym) { const a = A(sym); if (!a) return null; const t1 = a.tf['1h'], t4 = a.tf['4h']; return { dir1: t1.mom_dir, div1: t1.div, z1: t1.z48, rsi1: t1.rsi, dir4: t4.mom_dir, score4: t4.mom_score, adx1: t1.adx }; },
    dCache: {},
    async htf(sym) { const k = sym + Math.floor(Date.now() / (4 * H)); if (this.dCache[k]) return this.dCache[k]; const b = await M.candles(sym, '1d', 120); const r = b.length >= 60 ? E.analyseJS(sym, '1d', b) : null; this.dCache = { [k]: r, ...Object.fromEntries(Object.entries(this.dCache).slice(0, 40)) }; return r; },
    volatile() { if (!intel) return false; const btc = A('BTCUSDT'); const ext = intel.assets.filter(a => Math.abs(a.tf['1h'].z48) > 2.5).length; return !!((btc && btc.tf['1h'].atr_pct > 1.0) || ext >= intel.assets.length * 0.25); },
    regime() { if (!intel) return 'neutral'; const tr = intel.assets.filter(a => a.tf['4h'].adx > 25).length / Math.max(1, intel.assets.length); return tr > 0.55 ? 'trend' : tr < 0.30 ? 'range' : 'neutral'; } };
  const consult = async (from, to, q, fn) => { hand('consult', from, to, q); try { return await fn(); } catch (e) { return null; } };

  /* ======== HUGO — momentum (quant) ======== */
  async function hugo() { const out = [];
    for (const a of intel.assets) { if (!a.open) continue; const t4 = a.tf['4h'], t1 = a.tf['1h'], dir = t4.mom_dir; if (t4.mom_score < 7 || !dir) continue;
      if (t1.mom_dir !== dir || t1.ema_align === -dir) continue;
      const d = await consult('hugo', 'summy', `higher timeframe check ${a.sym}`, () => summy.htf(a.sym));
      if (!d || d.ema_align === -dir || (dir > 0 ? d.close < d.ema21 : d.close > d.ema21)) { ev('hugo', `${a.sym} score ${t4.mom_score} but daily disagrees — pass`); continue; }
      const c = t4.close, trailPct = Math.min(2, 2 * t4.atr_pct), dist = Math.min(1.5 * t4.atr, c * trailPct / 100), sl = c - dir * dist, tp = c + dir * Math.max(3 * t4.atr, 2 * dist);
      const risk = t4.mom_score >= 9 ? RISK.hugoMax : RISK.hugo, qty = Math.min(risk * equity / dist, LEV.hugo * equity / c);
      out.push({ agent: 'hugo', sym: a.sym, cls: a.cls, side: dir, qty, sl, tp, trailPct, maxH: 72 * H, prio: t4.mom_score, extra: { daily: tfF(d) }, note: `4h score ${t4.mom_score} · 1h aligned · daily OK · RR ${(Math.abs(tp - c) / dist).toFixed(1)}` }); }
    ag('hugo', 'idle', out.length ? out.length + ' quant setup(s)' : 'no 4h score ≥ 7 with 1h + daily agreement'); return out; }
  /* ======== BELLA — mean reversion (quant) ======== */
  async function bella() { const out = [];
    for (const a of intel.assets) { if (!a.open) continue; const t1 = a.tf['1h'], z = t1.z48, az = Math.abs(z); if (az < 2.5 || az > 4.0 || !t1.sd48) continue;
      const side = z > 0 ? -1 : 1, sg = Math.sign(z), c = t1.close, sl = t1.m48 + sg * 5 * t1.sd48, tp = t1.m48 + sg * 0.5 * t1.sd48, dist = Math.abs(sl - c);
      const qty = Math.min(RISK.bella * equity / dist, LEV.bella * equity / c);
      out.push({ agent: 'bella', sym: a.sym, cls: a.cls, side, qty, sl, tp, maxH: 24 * H, zx: { m: t1.m48, sd: t1.sd48 }, prio: az, note: `1h z ${z.toFixed(2)} · exit z 0.5 · stop z 5 · max 3×` }); }
    ag('bella', 'idle', out.length ? out.length + ' quant stretch(es)' : 'no |z| between 2.5 and 4.0'); return out; }
  /* ======== VICTOR — funding arbitrage (quant) ======== */
  async function victor() { const out = [];
    for (const a of intel.assets) { if (!a.open || !a.fund || a.cls === 'fx') continue; const f = a.fund.rate; if (Math.abs(f) < FUND_HI) continue;
      const side = f > 0 ? -1 : 1; const t = await consult('victor', 'summy', `confirm technicals ${a.sym} for ${side > 0 ? 'long' : 'short'}`, async () => summy.technicals(a.sym)); if (!t) continue;
      const ok = side < 0 ? (t.dir1 <= 0 || t.div1 === -1 || t.z1 >= 2) && !(t.dir4 > 0 && t.score4 >= 7) : (t.dir1 >= 0 || t.div1 === 1 || t.z1 <= -2) && !(t.dir4 < 0 && t.score4 >= 7);
      if (!ok) { ev('victor', `${a.sym} funding ${(f * 100).toFixed(3)}% but Summy says technicals disagree — wait`); continue; }
      const t4 = a.tf['4h'], c = t4.close, dist = 1.5 * t4.atr, qty = Math.min(RISK.victor * equity / dist, LEV.victor * equity / c);
      out.push({ agent: 'victor', sym: a.sym, cls: a.cls, side, qty, sl: c - side * dist, tp: c + side * 2 * dist, maxH: 48 * H, fundRate: f, nextFund: a.fund.next, prio: Math.abs(f) * 1e4, note: `funding ${(f * 100).toFixed(3)}% · ${side > 0 ? 'longs get paid' : 'shorts get paid'} · Summy confirmed` }); }
    ag('victor', 'idle', out.length ? out.length + ' quant funding trade(s)' : 'no funding ≥ 0.03% with technicals'); return out; }
  /* ======== MIKE — beta-neutral long/short + book hedge when beta drifts (quant) ======== */
  const BENCH = { crypto: ['BTCUSDT', 'vsBTC'], metal: ['XAUUSDT', 'vsXAU'], fx: ['EURUSD', 'vsUSD'] };
  const betaOf = a => { if (!a || !a.cls) return null; const [b, k] = BENCH[a.cls]; if (a.sym === b) return a.cls === 'fx' ? (a.vsUSD ? a.vsUSD.beta : -1) : 1; return a[k] ? a[k].beta : null; };
  function netBeta(cls) { let n = 0; for (const p of S.positions) { if (p.cls !== cls) continue; const b = betaOf(A(p.sym)); if (b != null) n += p.side * p.notional * b; } return n / Math.max(1, equity); }
  async function mike() { const out = [];
    for (const cls of ['crypto', 'metal', 'fx']) {
      const L = intel.assets.filter(a => a.open && a.cls === cls && a.tf['4h'].mom_dir === 1 && a.tf['4h'].mom_score >= 6 && betaOf(a) != null).sort((x, y) => y.tf['4h'].mom_score - x.tf['4h'].mom_score);
      const Sh = intel.assets.filter(a => a.open && a.cls === cls && a.tf['4h'].mom_dir === -1 && a.tf['4h'].mom_score >= 6 && betaOf(a) != null).sort((x, y) => y.tf['4h'].mom_score - x.tf['4h'].mom_score);
      if (!S.positions.some(p => p.agent === 'mike' && p.cls === cls && p.pair)) { let done = false;
        for (const l of L) { for (const s of Sh) { const bl = betaOf(l), bs = betaOf(s); if (!(bl / bs > 0) || Math.abs(bs) < 0.3 || Math.abs(bl) < 0.3) continue;
          const nl = Math.min(RISK.mike * equity / (1.5 * l.tf['4h'].atr_pct / 100), LEV.mike * equity * 0.5), ns = nl * bl / bs; if (ns > LEV.mike * equity * 0.5) continue;
          const pair = 'M' + (S.seq++), cl = l.tf['4h'].close, cs = s.tf['4h'].close;
          out.push({ agent: 'mike', sym: l.sym, cls, side: 1, qty: nl / cl, sl: cl - 3 * l.tf['4h'].atr, tp: null, maxH: 72 * H, pair, prio: 5, note: `pair long ${l.sym} / short ${s.sym} · β ${bl.toFixed(2)} vs ${bs.toFixed(2)} → net ≈ 0` });
          out.push({ agent: 'mike', sym: s.sym, cls, side: -1, qty: ns / cs, sl: cs + 3 * s.tf['4h'].atr, tp: null, maxH: 72 * H, pair, prio: 5, note: `pair leg · short ${s.sym} hedges ${l.sym}` });
          done = true; break; } if (done) break; } }
      const nb = netBeta(cls); if (Math.abs(nb) > 0.5 && !S.positions.some(p => p.hedge === cls)) {
        const [bs] = BENCH[cls], b = A(bs); if (b) { const bb = betaOf(b) || 1, side = -Math.sign(nb * bb), c = b.tf['1h'].close, n = Math.abs(nb) * equity / Math.abs(bb);
          hand('wake', 'alex', 'mike', `book beta ${nb.toFixed(2)} in ${cls} — hedge`);
          out.push({ agent: 'mike', sym: bs, cls, side, qty: n / c, sl: c - side * 3 * b.tf['4h'].atr, tp: null, maxH: 72 * H, hedge: cls, prio: 9, note: `beta drift ${nb.toFixed(2)} → hedge ${side > 0 ? 'long' : 'short'} ${bs}` }); } } }
    ag('mike', 'idle', out.length ? out.length + ' quant leg(s)' : 'no beta-matched pair · book beta in range'); return out; }

  /* ======== ZAINAB — hard limits (quant) + AI risk review. Absolute veto. ======== */
  function zainab(pr, extraMargin, pend = []) {
    const b = blocked(); if (b) return { ok: false, why: b };
    calcEquity(); if (dd() <= CAP.dd) { haltDesk(`drawdown ${(dd() * 100).toFixed(2)}% hit −5%`); return { ok: false, why: 'drawdown −5% halt' }; }
    const book = S.positions.concat(pend);
    if (book.some(p => p.sym === pr.sym && !(pr.hedge && p.agent !== 'mike'))) return { ok: false, why: `concentration: ${pr.sym} already open` };
    const q = px[pr.sym]; if (!q) return { ok: false, why: 'no live price' };
    const w = S.alloc && S.alloc[pr.agent] != null ? S.alloc[pr.agent] : 1, aiSz = pr.ai && pr.ai.size ? pr.ai.size : 1, mNew = pr.qty * w * aiSz * q.mid / (LEV[pr.agent] || 2);
    let scale = 1; const why = [];
    const room = CAP.exposure * equity - margin() - extraMargin; if (mNew > room) { scale = Math.max(0, room / mNew); why.push(`exposure cap 80% → size ×${scale.toFixed(2)}`); }
    const clsM = book.filter(p => p.cls === pr.cls).reduce((a, p) => a + p.notional / p.lev, 0), croom = CAP.classShare * equity - clsM;
    if (mNew * scale > croom) { scale = Math.max(0, croom / mNew); why.push(`${pr.cls} share 50% → size ×${scale.toFixed(2)}`); }
    if (!pr.pair && !pr.hedge) { const hi = book.filter(p => !p.pair && !p.hedge && p.side * pr.side * corr(p.sym, pr.sym) > CAP.corr).map(p => p.sym);
      if (hi.length >= 2) return { ok: false, why: `correlation > 0.8 with ${hi.join(', ')}` }; if (hi.length === 1) { scale *= 0.5; why.push(`correlated with ${hi[0]} → half size`); } }
    if (scale < 0.25) return { ok: false, why: why.join(' · ') || 'no room' };
    return { ok: true, scale, why: why.join(' · ') || 'within limits', margin: mNew * scale, pseudo: { sym: pr.sym, side: pr.side, cls: pr.cls, agent: pr.agent, pair: pr.pair, hedge: pr.hedge, lev: LEV[pr.agent] || 2, notional: mNew * scale * (LEV[pr.agent] || 2) } };
  }
  async function zainabAI(list) { /* AI half of Zainab: portfolio-level judgement; can only veto or halve */
    if (!list.length) return list;
    const bookNow = S.positions.map(p => ({ sym: p.sym, side: p.side > 0 ? 'LONG' : 'SHORT', agent: p.agent, market: p.cls, usd: Math.round(p.notional) }));
    ag('zainab', 'thinking', `🧠 AI risk review of ${list.length} trade(s)`); hand('consult', 'zainab', 'zainab·AI', `portfolio review ${list.length}`);
    const j = await AI.json(`You are Zainab, head of risk on a hybrid quant + AI paper-trading desk. The hard limits (80% exposure, −5% drawdown halt, correlation, concentration) have ALREADY passed. Look at the whole book plus these new trades and catch hidden risk: same bet twice through different markets, betting against a strong BTC move, trades that cancel each other, too much in one theme. You can only VETO or HALF-size; never enlarge. Answer {"r":[{"i":0,"action":"ok"|"half"|"veto","why":"max 14 words"}]} with EXACTLY ${list.length} entries.`,
      JSON.stringify({ equity: Math.round(equity), drawdownPct: +(dd() * 100).toFixed(2), openBook: bookNow, newTrades: list.map((p, i) => ({ i, agent: p.agent, sym: p.sym, market: p.cls, side: p.side > 0 ? 'LONG' : 'SHORT', rule: p.note, ai: p.ai && p.ai.why })) }), 700 + 120 * list.length);
    if (!j || !Array.isArray(j.r)) { ev('zainab', '🧠 AI risk review offline → hard limits only'); return list; }
    const out = [], badPair = new Set();
    list.forEach((p, i) => { const r = j.r.find(x => +x.i === i); const act = r ? String(r.action || 'ok') : 'ok', why = r ? String(r.why || '').slice(0, 120) : '';
      if (act === 'veto') { S.agents.zainab.skip++; if (p.pair) badPair.add(p.pair); shadowAdd(p, 'Zainab AI: ' + why); ev('zainab', `🧠⛔ AI veto ${AGENTS[p.agent].name} ${p.sym}: ${why} — tracked in shadow book`, 'r'); return; }
      if (act === 'half') { S.agents.zainab.half++; p.scale = (p.scale || 1) * 0.5; ev('zainab', `🧠 AI half-size ${p.sym}: ${why}`); }
      S.agents.zainab.rev++; out.push(p); });
    return out.filter(p => !p.pair || !badPair.has(p.pair));
  }
  function haltDesk(why) { if (S.halted) return; S.halted = { why, at: Date.now() }; ag('zainab', 'HALT', why); escalate('drawdown', `Zainab halted the desk: ${why}. New trades blocked until you press Resume.`); }

  /* ======== ALEX — supervisor graph with checkpoint (crash-resume) ======== */
  const NODES = ['summy', 'brief', 'wake', 'review', 'zainab', 'execute', 'report'];
  async function cycle() {
    if (running) return { busy: true }; running = true;
    const g = S.graph; let start = 0;
    if (g.node !== 'done' && Date.now() - g.at < 30 * MIN && intel) { start = Math.max(0, NODES.indexOf(g.node)); ev('alex', `↻ resuming run #${g.run} at "${g.node}" from checkpoint`); }
    else { if (g.node !== 'done') ev('alex', `↻ run #${g.run} stopped at "${g.node}" — restarting cleanly from Summy`); g.run++; }
    try {
      for (let i = start; i < NODES.length; i++) { g.node = NODES[i]; g.at = Date.now(); save(true); await NODE[NODES[i]](); }
      g.node = 'done'; g.at = Date.now();
    } catch (e) { ag('alex', 'error', e.message); escalate('agent error', `Run #${g.run} failed at "${g.node}": ${e.message}`); g.node = 'done'; }
    finally { running = false; S.nextRun = Date.now() + (summy.volatile() ? 30 * MIN : 2 * H); save(true); }
    return { ok: true };
  }
  let feedFails = 0;
  const NODE = {
    async summy() { ag('alex', 'working', 'asking Summy first'); hand('consult', 'alex', 'summy', 'full market scan');
      try { await summy.scan(); feedFails = 0; } catch (e) { feedFails++; ag('summy', 'error', e.message); if (feedFails >= 2) escalate('broken tools', 'Summy cannot reach the feeds: ' + e.message); throw e; }
      if (intel.assets.length < 10) escalate('broken tools', `Summy only got ${intel.assets.length} markets — feeds partly down`);
      px = { ...px, ...(await M.prices(intel.assets.map(a => a.sym).concat(S.positions.map(p => p.sym)))) }; calcEquity();
      await summy.notes(); },
    async brief() {
      const rg = summy.regime(), vol = summy.volatile();
      S.alloc = rg === 'trend' ? { hugo: .30, bella: .10, mike: .15, victor: .15, ola: .15, azeez: .15 } : rg === 'range' ? { hugo: .10, bella: .25, mike: .15, victor: .15, ola: .10, azeez: .25 } : { hugo: .20, bella: .20, mike: .15, victor: .15, ola: .15, azeez: .15 };
      const top = intel.assets.slice().sort((a, b) => b.tf['4h'].mom_score - a.tf['4h'].mom_score).slice(0, 5).map(a => `${a.sym} ${a.tf['4h'].mom_score}${a.tf['4h'].mom_dir > 0 ? '↑' : '↓'}`);
      const z = intel.assets.filter(a => Math.abs(a.tf['1h'].z48) >= 2).sort((a, b) => Math.abs(b.tf['1h'].z48) - Math.abs(a.tf['1h'].z48)).slice(0, 5).map(a => `${a.sym} z${a.tf['1h'].z48.toFixed(1)}`);
      const fund = intel.assets.filter(a => a.fund && Math.abs(a.fund.rate) >= 0.0002).sort((a, b) => Math.abs(b.fund.rate) - Math.abs(a.fund.rate)).slice(0, 4).map(a => `${a.sym} ${(a.fund.rate * 100).toFixed(3)}%`);
      const div = intel.assets.filter(a => a.tf['4h'].div).map(a => `${a.sym} ${a.tf['4h'].div > 0 ? 'bull' : 'bear'}`).slice(0, 5);
      const sn = S.summyAI && !S.summyAI.off ? ` Summy AI: ${S.summyAI.risk} ${S.summyAI.notes.map(n => n.sym + ': ' + n.note).join('; ')}.` : '';
      const facts = `Regime ${rg}${vol ? ', VOLATILE' : ''}. Top 4h momentum: ${top.join(', ') || 'none'}. Stretched (1h z): ${z.join(', ') || 'none'}. Funding: ${fund.join(', ') || 'normal'}. 4h divergences: ${div.join(', ') || 'none'}. Forex ${intel.feeds.fxOpen ? 'open' : 'closed'}. Equity $${equity.toFixed(0)}, DD ${(dd() * 100).toFixed(2)}%, ${S.positions.length} open.${sn}`;
      ag('alex', 'thinking', '🧠 AI writing the brief');
      const txt = await AI.say('You are Alex, portfolio manager of a 9-agent hybrid quant + AI paper-trading desk (crypto, metals, forex). Write a 3-sentence brief for your team: what matters now and which specialist (Hugo momentum, Bella mean reversion, Mike beta-neutral, Victor funding, Ola liquidations, Azeez ranges) should focus where. Do NOT say whether trades will or will not be opened — the specialists and Zainab decide that after your brief. Use only the facts given. No promises, no hype.', facts, 240);
      S.brief = { at: Date.now(), run: S.graph.run, regime: rg, volatile: vol, facts, text: txt || facts, ai: !!txt, top, z, fund, div };
      ev('alex', `📋 Brief #${S.graph.run}: ${rg}${vol ? ' · volatile → next run in 30 min' : ''}${txt ? ' · 🧠 AI' : ' · AI offline'}`); ag('alex', 'working', 'brief published'); },
    async wake() {
      const list = [['hugo', hugo], ['bella', bella], ['victor', victor], ['mike', mike]].filter(([k]) => { if (isOff(k)) { ag(k, 'OFF', OFFWHY[k] || 'switched off by the owner'); return false; } return true; });
      for (const [k] of list) { hand('wake', 'alex', k, 'brief #' + S.graph.run); ag(k, 'thinking', 'reading brief'); }
      const r = await Promise.allSettled(list.map(([, f]) => f())); const props = [];
      r.forEach((x, i) => { const k = list[i][0]; if (x.status === 'fulfilled') props.push(...x.value); else { ag(k, 'error', x.reason && x.reason.message); escalate('agent error', `${AGENTS[k].name} crashed: ${x.reason && x.reason.message}`); } });
      const syms = [...new Set(props.map(p => p.sym))]; if (syms.length) px = { ...px, ...(await M.prices(syms)) };
      S.graph.props = props.filter(p => !S.positions.some(x => x.sym === p.sym && !p.hedge));
      ev('alex', `🔔 woke ${list.map(([k]) => AGENTS[k].name).join(', ')} → ${props.length} quant proposal(s)`); },
    async review() { /* each trader's AI brain reviews its own quant setups */
      const props = S.graph.props || [], out = [];
      for (const k of ['hugo', 'bella', 'victor', 'mike'].filter(k => !isOff(k))) { const mine = props.filter(p => p.agent === k); if (!mine.length) continue;
        const kept = await review(k, mine, { pairs: k === 'mike' }); out.push(...kept);
        ag(k, 'idle', `${mine.length} quant → 🧠 ${kept.length} kept${mine.length - kept.length ? ', ' + (mine.length - kept.length) + ' skipped' : ''}`); }
      S.graph.props = out; },
    async zainab() {
      const approved = []; let extra = 0; const pairsOk = {}, pend = [];
      const props = (S.graph.props || []).slice().sort((a, b) => b.prio - a.prio);
      const syms = [...new Set(props.map(p => p.sym))]; if (syms.length) px = { ...px, ...(await M.prices(syms)) };
      for (const p of props) { if (p.pair && pairsOk[p.pair] === false) continue;
        hand('consult', p.agent, 'zainab', `${p.side > 0 ? 'LONG' : 'SHORT'} ${p.sym}`); const v = zainab(p, extra, pend);
        if (!v.ok) { ev('zainab', `⛔ veto ${AGENTS[p.agent].name} ${p.sym}: ${v.why}`, 'r'); if (p.pair) pairsOk[p.pair] = false; continue; }
        if (p.pair) pairsOk[p.pair] = true; extra += v.margin; pend.push(v.pseudo); approved.push({ ...p, scale: v.scale });
        ev('zainab', `✔ limits OK ${AGENTS[p.agent].name} ${p.sym}${v.scale < 1 ? ' at reduced size ×' + v.scale.toFixed(2) : ''} · ${v.why}`, 'g'); }
      let fin = approved.filter(p => !p.pair || pairsOk[p.pair] !== false);
      fin = await zainabAI(fin);
      S.graph.approved = fin; ag('zainab', 'idle', `${fin.length} approved · ${props.length - fin.length} vetoed (limits + 🧠 AI)`); },
    async execute() {
      for (const p of S.graph.approved || []) { if (S.approveMode) { const id = 'A' + (S.seq++); S.pending.push({ id, at: Date.now(), exp: Date.now() + 30 * MIN, p }); tell(`Approve? ${AGENTS[p.agent].name} ${p.side > 0 ? 'LONG' : 'SHORT'} ${p.sym}`, `${p.note}\nReply /approve ${id} or /reject ${id}`, true); ev('alex', `⏸ waiting for Kenny: ${p.sym} (${id})`); }
        else open(p, p.scale); }
      S.graph.approved = []; S.graph.props = []; },
    async report() { calcEquity(); ag('alex', 'idle', `run #${S.graph.run} done · equity $${equity.toFixed(2)}`); } };

  /* ======== OLA — liquidation scalper (own loop, skips Zainab, 5% / 24h lockout) ======== */
  function olaCheck() { const day = S.closed.filter(c => c.agent === 'ola' && c.closed > Date.now() - 24 * H).reduce((a, c) => a + c.pnl, 0);
    if (day <= -CAP.olaDay * equity && S.ola.lockUntil < Date.now()) { S.ola.lockUntil = Date.now() + 24 * H; ag('ola', 'LOCKED', `24h loss $${day.toFixed(2)} hit 5% → locked 24h`); ev('ola', '🔒 Ola locked out for 24h (5% rolling loss)', 'r'); tell('Ola locked out', `Rolling 24h loss $${day.toFixed(2)}`, true); } }
  const liqC = {};
  async function cascade(sym) { const slot = Math.floor(Date.now() / (2 * MIN)), k = sym + '@' + slot; if (liqC[k]) return liqC[k]; const l = await M.liquidations(sym, 15); if (!l) return null; const tot = l.longLiq + l.shortLiq; const a = A(sym);
    const minUsd = Math.max(20000, a && a.qvol ? a.qvol * 0.0002 : 50000); const r = { ...l, tot, minUsd, side: tot >= minUsd ? (l.longLiq / tot > 0.7 ? 'longs' : l.shortLiq / tot > 0.7 ? 'shorts' : null) : null };
    for (const x of Object.keys(liqC)) if (!x.endsWith('@' + slot)) delete liqC[x]; liqC[k] = r; return r; }
  async function olaLoop() {
    if (isOff('ola')) { ag('ola', 'OFF', 'switched off by Kenny'); return; }
    if (!intel || blocked()) return; if (S.ola.lockUntil > Date.now()) return ag('ola', 'LOCKED', 'until ' + new Date(S.ola.lockUntil).toISOString().slice(11, 16) + ' UTC');
    const watch = [...new Set(intel.assets.filter(a => a.cls !== 'fx').sort((a, b) => (b.qvol || 0) - (a.qvol || 0)).slice(0, 10).map(a => a.sym).concat(['XAUUSDT', 'XAGUSDT']))];
    ag('ola', 'watching', `liquidations on ${watch.length} markets`); let hit = 0;
    for (const sym of watch) { if (S.positions.some(p => p.sym === sym) || S.positions.filter(p => p.agent === 'ola').length >= 2) continue;
      const c = await cascade(sym).catch(() => null); if (!c || !c.side) continue; hit++;
      const side = c.side === 'longs' ? -1 : 1; const b = await M.candles(sym, '5m', 80).catch(() => []); if (b.length < 60) continue; const t5 = E.analyseJS(sym, '5m', b);
      if (t5.mom_dir !== side) { ev('ola', `${sym}: ${c.side} liquidated ($${Math.round(c.tot / 1000)}k) but 5m not following — skip`); continue; }
      px = { ...px, ...(await M.prices([sym])) }; const q = px[sym]; if (!q) continue; const a = A(sym), atr = a && a.tf['15m'] ? a.tf['15m'].atr : t5.atr * 2, e = side > 0 ? q.ask : q.bid;
      let pr = { agent: 'ola', sym, cls: M.cls(sym), side, qty: Math.min(RISK.ola * equity / atr, LEV.ola * equity / e), sl: e - side * atr, tp: e + side * 1.5 * atr, maxH: 15 * MIN, minH: 5 * MIN, extra: { m5: tfF(t5), liqUsd: Math.round(c.tot), longPct: Math.round(100 * c.longLiq / c.tot) }, note: `${c.side} = ${Math.round(100 * Math.max(c.longLiq, c.shortLiq) / c.tot)}% of $${Math.round(c.tot / 1000)}k liquidated in 15 min · market order` };
      const kept = await review('ola', [pr], { skipIfBusy: true, timeout: 20000 }); if (!kept.length) continue;
      open(kept[0]); }
    if (!hit) ag('ola', 'watching', 'no one-sided liquidations (> 70%)'); }
  /* ======== AZEEZ — range scalper (own loop, needs book + no cascade + z) ======== */
  async function azeezLoop() {
    if (isOff('azeez')) { ag('azeez', 'OFF', OFFWHY.azeez); return; }
    if (!intel || blocked()) return; if (S.positions.filter(p => p.agent === 'azeez').length + S.orders.length >= 2) return;
    const cand = intel.assets.filter(a => a.open && a.cls !== 'fx' && a.tf['1h'].adx < 20).sort((a, b) => (b.qvol || 0) - (a.qvol || 0)).slice(0, 10);
    ag('azeez', 'watching', `${cand.length} ranging markets (1h ADX < 20)`);
    for (const a of cand) { if (S.positions.some(p => p.sym === a.sym) || S.orders.some(o => o.sym === a.sym)) continue;
      const b = await M.candles(a.sym, '15m', 120).catch(() => []); if (b.length < 60) continue; const t = E.analyseJS(a.sym, '15m', b);
      const side = t.z20 <= -2 && t.close <= t.lo20 + 0.25 * t.atr ? 1 : t.z20 >= 2 && t.close >= t.hi20 - 0.25 * t.atr ? -1 : 0; if (!side) continue;
      const c = await consult('azeez', 'ola', `any cascade on ${a.sym}?`, () => cascade(a.sym)); if (c && c.side) { ev('azeez', `${a.sym}: cascade (${c.side}) — no range trade`); continue; }
      const bk = await M.book(a.sym, 50).catch(() => null); if (!bk || !bk.bids.length) continue; const md = (bk.bids[0][0] + bk.asks[0][0]) / 2, band = md * 0.005;
      const bd = bk.bids.filter(x => x[0] >= md - band).reduce((s, x) => s + x[0] * x[1], 0), ad = bk.asks.filter(x => x[0] <= md + band).reduce((s, x) => s + x[0] * x[1], 0);
      if (side > 0 ? bd < ad * 1.2 : ad < bd * 1.2) { ev('azeez', `${a.sym}: book depth does not support the bounce — skip`); continue; }
      const lim = side > 0 ? bk.bids[0][0] : bk.asks[0][0], sl = side > 0 ? t.lo20 - 0.5 * t.atr : t.hi20 + 0.5 * t.atr, tp = t.ema21, dist = Math.abs(lim - sl);
      if (Math.abs(tp - lim) < dist) { ev('azeez', `${a.sym}: target closer than stop — skip`); continue; }
      const pr = { agent: 'azeez', sym: a.sym, cls: a.cls, side, qty: Math.min(RISK.azeez * equity / dist, LEV.azeez * equity / lim), sl, tp, limitPx: lim, maxH: 30 * MIN, minH: 10 * MIN, prio: 3, extra: { m15: tfF(t), bookRatio: +(bd / Math.max(1, ad)).toFixed(2) }, note: `15m z ${t.z20.toFixed(2)} at range ${side > 0 ? 'low' : 'high'} · book ${(bd / Math.max(1, ad)).toFixed(2)}× · limit` };
      const kept = await review('azeez', [pr], { skipIfBusy: true, timeout: 20000 }); if (!kept.length) continue;
      px = { ...px, ...(await M.prices([a.sym])) }; hand('consult', 'azeez', 'zainab', `limit ${side > 0 ? 'BUY' : 'SELL'} ${a.sym}`); const v = zainab(kept[0], 0, []);
      if (!v.ok) { ev('zainab', `⛔ veto Azeez ${a.sym}: ${v.why}`, 'r'); continue; }
      S.orders.push({ id: 'O' + (S.seq++), at: Date.now(), exp: Date.now() + 10 * MIN, sym: a.sym, pr: kept[0], scale: v.scale }); ev('azeez', `🧾 limit ${side > 0 ? 'BUY' : 'SELL'} ${a.sym} @ ${fmt(lim)} (10 min)`, 'b'); save(); break; } }

  /* ======== monitor: prices, exits, trailing, funding, DD, shadow book — every minute ======== */
  let fundAt = 0;
  async function monitor() {
    const syms = [...new Set(S.positions.map(p => p.sym).concat(S.orders.map(o => o.sym), S.shadow.map(x => x.sym)))]; if (!syms.length) { calcEquity(); return; }
    try { px = { ...px, ...(await M.prices(syms)) }; } catch (e) { return; }
    const now = Date.now();
    for (const o of S.orders.slice()) { const q = px[o.sym]; if (!q) continue; const hit = o.pr.side > 0 ? q.ask <= o.pr.limitPx : q.bid >= o.pr.limitPx;
      if (hit && !blocked()) { S.orders = S.orders.filter(x => x !== o); open(o.pr, o.scale); } else if (now > o.exp) { S.orders = S.orders.filter(x => x !== o); ev('azeez', `limit ${o.sym} not filled in 10 min — cancelled`); } }
    if (now - fundAt > 30 * MIN && S.positions.length) { fundAt = now; try { const f = await M.funding(S.positions.map(p => p.sym)); for (const p of S.positions) if (f[p.sym]) { if (!p.nextFund) p.nextFund = f[p.sym].next; p.fundRate = f[p.sym].rate; } } catch (e) { } }
    for (const p of S.positions.slice()) { const q = px[p.sym]; if (!q) continue; const m = q.mid;
      if (p.cls !== 'fx' && p.nextFund && now >= p.nextFund) { p.funding -= p.side * p.fundRate * p.qty * m * (p.k || 1); p.nextFund += 8 * H; }
      if (p.side > 0 ? m > p.ext : m < p.ext) p.ext = m;
      let stop = p.sl; if (p.trailPct) { const t = p.ext * (1 - p.side * p.trailPct / 100); stop = p.side > 0 ? Math.max(stop, t) : Math.min(stop, t); }
      p.slNow = stop; if (p.trailPct && !p.lockSent && p.side * (stop - p.entry) > 0) { p.lockSent = true; sig('lock', p, { stop }); }
      const age = now - p.opened, exitPx = p.side > 0 ? q.bid : q.ask;
      if (p.side > 0 ? exitPx <= stop : exitPx >= stop) { close(p, stop !== p.sl ? 'trail stop' : 'SL'); continue; }
      if (p.tp && age >= p.minH && (p.side > 0 ? exitPx >= p.tp : exitPx <= p.tp)) { close(p, 'TP'); continue; }
      if (p.zx) { const z = (m - p.zx.m) / p.zx.sd; if (Math.abs(z) > 5) { close(p, '|z| > 5 exit'); continue; } if (p.side * z >= -0.5) { close(p, 'z back to 0.5'); continue; } }
      if (age > p.maxH) { close(p, 'max hold'); continue; } }
    for (const id of new Set(S.positions.filter(p => p.pair).map(p => p.pair))) { const L = S.positions.filter(p => p.pair === id), u = L.reduce((a, p) => a + unreal(p), 0);
      if (L.length < 2) { L.forEach(p => close(p, 'pair leg closed')); continue; } if (u <= -0.01 * equity) L.forEach(p => close(p, 'pair stop −1%')); else if (u >= 0.02 * equity) L.forEach(p => close(p, 'pair target +2%')); }
    for (const p of S.positions.filter(p => p.hedge)) if (Math.abs(netBeta(p.cls) - p.side * p.notional * (betaOf(A(p.sym)) || 1) / equity) < 0.15) close(p, 'beta back in range');
    shadowCheck(now);
    calcEquity(); if (dd() <= CAP.dd) haltDesk(`drawdown ${(dd() * 100).toFixed(2)}% hit −5%`);
    for (const x of S.pending.slice()) if (now > x.exp) { S.pending = S.pending.filter(y => y !== x); ev('alex', `approval ${x.id} expired`); }
    save(); }
  async function bellaRefresh() { for (const p of S.positions.filter(p => p.zx)) { try { const b = await M.candles(p.sym, '1h', 120); if (b.length >= 60) { const t = E.analyseJS(p.sym, '1h', b); p.zx = { m: t.m48, sd: t.sd48 }; } } catch (e) { } } }

  /* ======== own Telegram kill switch (optional: SP_TG_TOKEN + SP_TG_CHAT) ======== */
  let tgOff = 0;
  async function tgPoll() { const tok = process.env.SP_TG_TOKEN, chat = String(process.env.SP_TG_CHAT || ''); if (!tok || !chat) return;
    try { const r = await fetch(`https://api.telegram.org/bot${tok}/getUpdates?timeout=0&offset=${tgOff}`, { signal: AbortSignal.timeout(10000) }); const j = await r.json();
      for (const u of j.result || []) { tgOff = u.update_id + 1; const m = u.message; if (!m || String(m.chat.id) !== chat) continue; const [c, id] = String(m.text || '').trim().split(/\s+/);
        const res = cmd({ op: { '/kill': 'kill', '/resume': 'resume', '/run': 'run', '/approve': 'approve', '/reject': 'reject', '/status': 'status' }[String(c).toLowerCase()], id });
        tell('Command ' + c, res.msg || JSON.stringify(res).slice(0, 300)); } } catch (e) { } }

  /* ======== commands (owner page or Telegram) ======== */
  function cmd(b) { const op = b && b.op;
    if (op === 'kill') { S.kill = true; for (const p of S.positions.slice()) close(p, 'KILL SWITCH'); S.orders = []; S.pending = []; ev('alex', '🛑 KILL SWITCH — everything closed, desk stopped', 'r'); tell('KILL SWITCH ON', 'All paper positions closed. Desk stopped.', true); save(true); return { ok: true, msg: 'Kill switch ON — all closed' }; }
    if (op === 'resume') { S.kill = false; S.halted = null; S.peak = calcEquity(); S.escalations.forEach(e => e.open = false); ev('alex', '▶️ Kenny resumed the desk', 'g'); save(true); setTimeout(() => cycle(), 500); return { ok: true, msg: 'Desk resumed' }; }
    if (op === 'run') { if (blocked()) return { ok: false, msg: blocked() }; if (running) return { ok: false, msg: 'Alex is already running' }; setTimeout(() => cycle(), 10); return { ok: true, msg: 'Alex is starting a run now' }; }
    if (op === 'approveMode') { S.approveMode = !!b.on; save(); return { ok: true, msg: 'Ask before every trade: ' + (S.approveMode ? 'ON' : 'OFF') }; }
    if (op === 'approve' || op === 'reject') { const x = S.pending.find(y => y.id === b.id); if (!x) return { ok: false, msg: 'not found' }; S.pending = S.pending.filter(y => y !== x);
      if (op === 'approve') { if (blocked()) return { ok: false, msg: blocked() }; M.prices([x.p.sym]).then(q => { px = { ...px, ...q }; const v = zainab(x.p, 0); if (v.ok) open(x.p, Math.min(x.p.scale || 1, v.scale)); else ev('zainab', `⛔ veto at approval ${x.p.sym}: ${v.why}`, 'r'); }).catch(() => {}); }
      else ev('alex', `Kenny rejected ${x.p.sym}`); save(); return { ok: true, msg: op + 'd ' + b.id }; }
    if (op === 'close') { const p = S.positions.find(y => y.id === b.id); if (!p) return { ok: false, msg: 'not found' }; close(p, 'closed by Kenny'); return { ok: true, msg: 'closed' }; }
    if (op === 'agentOff' || op === 'agentOn') { return { ok: false, msg: 'Sentinel Private was deleted' }; const k = String(b.agent || ''); if (!['hugo', 'bella', 'mike', 'victor', 'ola', 'azeez'].includes(k)) return { ok: false, msg: 'unknown agent' };
      S.off = S.off.filter(x => x !== k); if (op === 'agentOff') S.off.push(k); ag(k, op === 'agentOff' ? 'OFF' : 'idle', op === 'agentOff' ? 'switched off by Kenny' : 'switched back on by Kenny'); ev('alex', `${AGENTS[k].name} ${op === 'agentOff' ? 'switched OFF' : 'switched back ON'} by Kenny`); save(true); return { ok: true, msg: AGENTS[k].name + (op === 'agentOff' ? ' is OFF' : ' is ON') }; }
    if (op === 'status') { calcEquity(); return { ok: true, msg: `Equity $${equity.toFixed(2)} · DD ${(dd() * 100).toFixed(2)}% · ${S.positions.length} open · ${S.kill ? 'KILLED' : S.halted ? 'HALTED' : 'running'}` }; }
    return { ok: false, msg: 'unknown command' }; }

  /* ======== page payload ======== */
  function payload() { calcEquity(); const st = {}; for (const k in AGENTS) st[k] = { ...AGENTS[k], ...S.agents[k], off: isOff(k), open: S.positions.filter(p => p.agent === k).length, alloc: S.alloc ? S.alloc[k] : null };
    const all = S.closed, w = all.filter(c => c.pnl > 0).length, grp = f => { const x = all.filter(f); return { n: x.length, w: x.filter(c => c.pnl > 0).length, r: +x.reduce((a, c) => a + c.r, 0).toFixed(2) }; };
    const sd = S.shadowDone;
    return { v: 'SP 1.3 hybrid + strict signals', held: (S.held || []).slice(0, 25), strict: STRICT_RULES, sigDay: S.sigDay || null, mode: S.mode, at: Date.now(), eq0: S.eq0, equity: +equity.toFixed(2), realized: +S.realized.toFixed(2), peak: +S.peak.toFixed(2), dd: +(dd() * 100).toFixed(2), exposure: +(100 * margin() / Math.max(1, equity)).toFixed(1),
      kill: S.kill, halted: S.halted, approveMode: S.approveMode, nextRun: S.nextRun, running, graph: { run: S.graph.run, node: S.graph.node, at: S.graph.at }, brief: S.brief, summyAI: S.summyAI,
      agents: st, positions: S.positions.map(p => ({ ...p, u: +(p.lastU || 0).toFixed(2) })), orders: S.orders.map(o => ({ id: o.id, sym: o.sym, side: o.pr.side, px: o.pr.limitPx, exp: o.exp })),
      closed: all.slice(0, 60), stats: { n: all.length, w, pnl: +all.reduce((a, c) => a + c.pnl, 0).toFixed(2), r: +all.reduce((a, c) => a + c.r, 0).toFixed(2) },
      hybrid: { ai: grp(c => c.ai && c.ai.mode === 'ai'), quant: grp(c => !c.ai || c.ai.mode !== 'ai'), skipped: { n: sd.length, w: sd.filter(x => x.r > 0).length, r: +sd.reduce((a, x) => a + x.r, 0).toFixed(2), open: S.shadow.length }, shadow: sd.slice(0, 20), shadowOpen: S.shadow.slice(-20) },
      pending: S.pending.map(x => ({ id: x.id, exp: x.exp, agent: x.p.agent, sym: x.p.sym, side: x.p.side, note: x.p.note })), escalations: S.escalations.slice(0, 10), handoffs: S.handoffs.slice(0, 30), log: S.log.slice(0, 60),
      feeds: intel ? intel.feeds : null, engine: E.status(), ai: AI.status(), olaLock: S.ola.lockUntil, telegram: !!(process.env.SP_TG_TOKEN && process.env.SP_TG_CHAT),
      markets: intel ? intel.assets.map(a => ({ sym: a.sym, cls: a.cls, open: a.open, m4: a.tf['4h'].mom_score, d4: a.tf['4h'].mom_dir, z1: a.tf['1h'].z48, adx1: a.tf['1h'].adx, div4: a.tf['4h'].div, f: a.fund ? a.fund.rate : null, rsi1: a.tf['1h'].rsi, px: a.tf['1h'].close })) : [] }; }

  function start() {
    E.build(DIR).then(m => log('[SP] Sentinel Private engine: ' + m + ' · ' + E.status().why));
    const T = (f, ms, first) => { const run = () => Promise.resolve().then(f).catch(e => log('[SP] ' + e.message)); const t = setInterval(run, ms); t.unref && t.unref(); timers.push(t); if (first != null) { const t2 = setTimeout(run, first); t2.unref && t2.unref(); timers.push(t2); } };
    T(() => { if (!blocked() && !running && Date.now() >= S.nextRun) return cycle(); }, MIN, 20000);
    T(monitor, MIN, 30000); T(olaLoop, 2 * MIN, 90000); T(azeezLoop, 5 * MIN, 120000); T(bellaRefresh, 15 * MIN); T(tgPoll, 20000);
    log('[SP] Sentinel Private desk started (paper, hybrid quant + AI) · next run ' + (S.nextRun > Date.now() ? new Date(S.nextRun).toISOString() : 'now'));
  }
  function stop() { timers.forEach(t => { clearInterval(t); clearTimeout(t); }); timers = []; save(true); }
  return { start, stop, payload, signals, cmd, cycle, _S: () => S, _t: { monitor, olaLoop, azeezLoop, bellaRefresh } };
};
