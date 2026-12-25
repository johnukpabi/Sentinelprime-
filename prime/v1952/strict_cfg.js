  /* v1.9.67 🔒 STRICT SIGNAL GATE (owner: "stronger than anything and very strict").
     The desk still paper-trades every approved trade; only a trade that passes ALL rules becomes a Prime signal.
     Rules chosen from an honest 1-year OKX test (17 markets, closed candles, fees + slippage paid):
       Hugo score>=7 (desk rule) 1187 trades 38% +13R PF 1.03 · Hugo score>=9 + daily momentum 215 trades 44% +56.7R PF 1.65 (both halves +).
       Bella lost in every version (best -8.9R) · Victor break-even over 3 months of funding history (70 trades -0.1R) → paper only. */
  const STRICT = { agents: { hugo: 1 }, hugoScore: 9, aiConf: 80, rr: 2, perDay: 1, maxOpen: 3, dd: -0.02, corr: 0.8,
    tested: new Set(['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'XRPUSDT', 'DOGEUSDT', 'BNBUSDT', 'ADAUSDT', 'LINKUSDT', 'AVAXUSDT', 'SUIUSDT', 'LTCUSDT', 'DOTUSDT', 'TRXUSDT', 'NEARUSDT', 'XAUUSDT', 'XAGUSDT', 'XPTUSDT']) };
  const STRICT_RULES = [
    'Only 🚀 Hugo (momentum) sends signals: it is the only agent that made money in the 1-year test. Bella, Victor, Mike, Ola and Azeez keep trading on paper only.',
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
