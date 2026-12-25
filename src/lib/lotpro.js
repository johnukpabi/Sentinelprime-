// v2.2.97 John · SENTINEL FX AI Trading Scanner & Lot Size Calculator (owner Dec 20: "remove the agent lot calculator and
// build your own to be super advanced and accurate exactly like this picture").
//   POST /api/lotpro/scan   {img: base64 jpeg/png}  → Gemini vision reads pair · side · entry · SL · TP(s) · TF · spread
//   GET  /api/lotpro/quote?sym=XAUUSD              → live bid/ask/spread + contract spec + USD conversion for the quote currency
//   GET  /api/lotpro/rates                          → every live FX rate (client converts any quote currency to USD)
// The vision model only READS numbers; all lot / money maths is deterministic (client + this file's spec table).
'use strict';
const fs = require('fs'), path = require('path'), https = require('https');

const ALIAS = [
  [/^(XAUUSD|GOLD|XAU|GOLDUSD|XAUUSDT)$/, 'XAUUSD'], [/^(XAGUSD|SILVER|XAG|SILVERUSD)$/, 'XAGUSD'], [/^(XPTUSD|PLATINUM)$/, 'XPTUSD'], [/^(XPDUSD|PALLADIUM)$/, 'XPDUSD'],
  [/^(USOIL|WTI|XTIUSD|USOUSD|WTIUSD|USCRUDE|CRUDE|CRUDEOIL|CL|OILUSD|USOILSPOT|WTICOUSD|SPOTCRUDE)$/, 'USOIL'], [/^(UKOIL|BRENT|XBRUSD|UKOUSD|BRENTUSD|UKBRENT|UKBRENTOIL|BCOUSD|SPOTBRENT)$/, 'UKOIL'],
  [/^(NATGAS|NGAS|XNGUSD|NATURALGAS|NG)$/, 'NATGAS'],
  [/^(US30|DJ30|DOW|DOWJONES|WALLSTREET|WALLSTREET30|USA30|US30CASH|DJI|YM|US30USD)$/, 'US30'], [/^(NAS100|USTEC|NDX|USTECH|USTECH100|NASDAQ|NASDAQ100|US100|NAS100USD|NQ)$/, 'NAS100'],
  [/^(US500|SPX500|SP500|USSP500|SPX|US500CASH|SPX500USD|ES)$/, 'US500'], [/^(GER40|DE40|DE30|GER30|DAX|DAX40|GERMANY40|DE30EUR)$/, 'GER40'], [/^(UK100|FTSE|FTSE100|UK100GBP)$/, 'UK100'],
  [/^(JP225|JPN225|NIKKEI|NIKKEI225|JAPAN225|JP225USD)$/, 'JP225'], [/^(HK50|HSI|HANGSENG)$/, 'HK50'],
  [/^(BTCUSD|BTCUSDT|BTC|BITCOIN|XBTUSD|BTCUSDC)$/, 'BTCUSD'], [/^(ETHUSD|ETHUSDT|ETH|ETHEREUM)$/, 'ETHUSD'], [/^(SOLUSD|SOLUSDT|SOL|SOLANA)$/, 'SOLUSD'],
  [/^(XRPUSD|XRPUSDT|XRP)$/, 'XRPUSD'], [/^(BNBUSD|BNBUSDT)$/, 'BNBUSD'], [/^(LTCUSD|LTCUSDT)$/, 'LTCUSD'], [/^(DOGEUSD|DOGEUSDT)$/, 'DOGEUSD']
];
const SYNTH = [[/VOLATILITY ?(10|25|50|75|100) ?\(1S\)|^V(10|25|50|75|100)\(1S\)$|^(10|25|50|75|100)1S$/, m => 'V' + (m[1] || m[2] || m[3]) + '(1s)'],
  [/VOLATILITY ?(10|25|50|75|100)\b|^V(10|25|50|75|100)$|^VIX(10|25|50|75|100)$/, m => 'V' + (m[1] || m[2] || m[3])], [/BOOM ?(500|1000)/, m => 'BOOM' + m[1]], [/CRASH ?(500|1000)/, m => 'CRASH' + m[1]],
  [/JUMP ?(25|50|75)/, m => 'JUMP' + m[1]], [/STEP ?INDEX|^STEP$/, () => 'STEP']];
const FXC = ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'NZD', 'CAD', 'CHF', 'SGD', 'ZAR', 'MXN', 'SEK', 'NOK', 'PLN', 'HKD', 'TRY', 'CNH'];

function normSym(raw) {
  let s = String(raw || '').toUpperCase().trim();
  if (!s) return '';
  for (const [rx, f] of SYNTH) { const m = rx.exec(s); if (m) return f(m); }
  s = s.replace(/[\s/_\-.#!+]/g, '');
  const t = s.replace(/(MICRO|MINI|ECN|PRO|RAW|STD|CASH|SPOT|ZERO|PLUS|VIP)$/,'');
  for (const c of [s, t, t.replace(/[MCZIKRX]$/, ''), s.replace(/[MCZIKRX]$/, '')]) {
    for (const [rx, v] of ALIAS) if (rx.test(c)) return v;
    if (/^[A-Z]{6}$/.test(c) && FXC.includes(c.slice(0, 3)) && FXC.includes(c.slice(3))) return c;
  }
  const m6 = /([A-Z]{3})([A-Z]{3})/.exec(t); if (m6 && FXC.includes(m6[1]) && FXC.includes(m6[2])) return m6[1] + m6[2];
  return t.slice(0, 16);
}

function post(url, body, headers, ms) {
  return new Promise((resolve, reject) => {
    const data = Buffer.from(JSON.stringify(body)), u = new URL(url);
    const rq = https.request({ hostname: u.hostname, path: u.pathname + u.search, method: 'POST', timeout: ms, headers: { 'Content-Type': 'application/json', 'Content-Length': data.length, ...headers } }, r => {
      const ch = []; r.on('data', c => ch.push(c)); r.on('end', () => { const t = Buffer.concat(ch).toString('utf8'); if (r.statusCode !== 200) return reject(new Error('HTTP ' + r.statusCode + ' ' + t.slice(0, 160))); try { resolve(JSON.parse(t)); } catch { reject(new Error('bad json')); } });
    });
    rq.on('timeout', () => rq.destroy(new Error('timeout'))); rq.on('error', reject); rq.end(data);
  });
}

const PROMPT = `You are a precise trading-screenshot reader. The image may be MetaTrader 4/5, cTrader, TradingView, a broker app, an order ticket, a position list, or a signal message/card.
Extract the ONE trade setup shown. Rules:
- sym: the instrument exactly as printed (e.g. EURUSD, XAUUSD, GOLD, US30, NAS100, BTCUSD, "Volatility 75 Index"). Remove broker suffixes only if obvious.
- side: "BUY" or "SELL". Use the words buy/sell/long/short, the order ticket, or the levels: TP above entry = BUY, TP below entry = SELL.
- bid/ask: on an order ticket (MT4/MT5 "Market Execution", cTrader new order, prop-firm web terminals) the two big prices are bid (SELL, usually left/red) and ask (BUY, usually right/blue/green) — put them in bid/ask. They may be buttons at the BOTTOM such as "SELL by Market 46502.11" and "BUY by Market 46531.07": the SELL number is bid, the BUY number is ask. Stop Loss / Take Profit may be stacked one above the other with their labels.
- MetaTrader 5 MOBILE order ticket ("Market Execution", volume row like -0.5 -0.1 -0.01 0.01 +0.01 +0.1 +0.5, two big prices, then TWO number boxes each with a "−" and "+" button): the LEFT box (orange/red underline) is the STOP LOSS and the RIGHT box (green underline) is the TAKE PROFIT — even when no label is printed. Always copy both numbers. The left big price is bid, the right big price is ask. Ignore the price-axis numbers of the tick chart below the ticket.
- If a box is empty or shows only "−  +" with no number, that level is null. The two boxes under them are Stop Loss (left, red/orange) and Take Profit (right, green). "lots" = the volume shown (e.g. 0.05).
- entry: the entry/open price (entry line label, "@ price", open price column, limit/stop price). If only the current bid/ask is visible use it.
- sl: stop loss (labels SL, S/L, Stop, red line under a BUY / over a SELL).
- tp: FIRST take profit (TP, T/P, TP1, Target, green line). tp2/tp3: further targets if printed.
- Where SL/TP hide: MT4/MT5 dashed red/green lines labelled "sl"/"tp" with the price in a pill on the right price axis; cTrader "SL"/"TP" pills; TradingView Long/Short Position tool (green box = target, red box = stop; their prices are the coloured pills on the price axis, or "Target:"/"Stop:" text); position/order lists with S/L and T/P columns; signal messages ("SL 1.0830", "TP1 ...").
- tf: chart timeframe if visible (M1,M5,M15,M30,H1,H4,D1,W1).
- spread: if a spread value is printed (in price units, e.g. 0.00020; if shown in pips/points write it as "pips:2.0" or "points:20" in spreadText). bid/ask if both printed.
- lots: volume/lot size if printed. balance: account balance/equity if printed. ccy: account currency if printed.
- Copy every number EXACTLY as printed with all its decimals. NEVER invent a number that is not visible: use null.
- conf: 0-100 how sure you are the levels are read correctly.
Return ONLY minified JSON with keys: sym, side, entry, sl, tp, tp2, tp3, tf, spread, spreadText, bid, ask, lots, balance, ccy, conf, note.`;

function create({ dataDir, BY, liveOf, priceOf, usdPerPtLot, levels = () => null, log = () => {} }) {
  const K = { at: 0, key: '' };
  const key = () => { if (Date.now() - K.at > 60e3) { try { K.key = String(JSON.parse(fs.readFileSync(path.join(dataDir, 'aibot.json'), 'utf8')).key || ''); } catch { K.key = ''; } K.at = Date.now(); } return K.key; };
  const COOL = {}, STAT = { n: 0, ok: 0, err: '', model: '' };
  const MODELS = ['gemini-flash-lite-latest', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3-flash-preview', 'gemma-4-31b-it'];

  const STRONG = ['gemini-3-flash-preview', 'gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-3.5-flash-lite'];
  async function vision(b64, mime, strong) {
    const k = key(); if (!/^(AIza|AQ\.)/.test(k)) throw new Error('The AI scanner needs the Gemini key (owner panel → John AI)');
    let err;
    const t0 = Date.now();
    for (const model of (strong ? STRONG : MODELS)) {
      if (strong && Date.now() - t0 > 9000) break;
      if (COOL[model] > Date.now()) continue;
      const gm = /^gemma/.test(model);
      const body = { contents: [{ role: 'user', parts: [{ inline_data: { mime_type: mime, data: b64 } }, { text: PROMPT }] }], generationConfig: { temperature: 0, maxOutputTokens: 700 } };
      if (!gm) body.generationConfig.responseMimeType = 'application/json';
      try {
        const j = await post(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, body, { 'x-goog-api-key': k }, strong ? 9000 : 30000);
        const t = ((((j.candidates || [])[0] || {}).content || {}).parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
        const m = /\{[\s\S]*\}/.exec(t); if (!m) throw new Error('no JSON from ' + model);
        STAT.model = model; return JSON.parse(m[0]);
      } catch (e) {
        err = e; const s = e.message || '';
        if (/HTTP 429|quota|RESOURCE_EXHAUSTED/i.test(s)) COOL[model] = Date.now() + 65e3;
        else if (/HTTP 404|not found|no longer available|not supported/i.test(s)) COOL[model] = Date.now() + 6 * 3600e3;
        else if (/timeout|HTTP 5\d\d/i.test(s)) COOL[model] = Date.now() + 30e3;
        if (/HTTP (401|403)/.test(s)) break;
      }
    }
    throw err || new Error('AI scanner busy — try again in a minute');
  }

  const num = v => { if (v == null || v === '') return null; const n = +String(v).replace(/[^\d.\-eE]/g, ''); return Number.isFinite(n) && n !== 0 ? n : null; };
  function fix(o) {
    const r = { sym: normSym(o.sym), rawSym: String(o.sym || '').slice(0, 40), side: /sell|short/i.test(o.side || '') ? 'SELL' : /buy|long/i.test(o.side || '') ? 'BUY' : null,
      entry: num(o.entry), sl: num(o.sl), tp: num(o.tp), tp2: num(o.tp2), tp3: num(o.tp3), tf: /^(M1|M5|M15|M30|H1|H4|D1|W1|MN)$/i.test(String(o.tf || '').replace(/\s/g, '')) ? String(o.tf).replace(/\s/g, '').toUpperCase() : null,
      spread: num(o.spread), spreadText: o.spreadText ? String(o.spreadText).slice(0, 30) : null, bid: num(o.bid), ask: num(o.ask), lots: num(o.lots), balance: num(o.balance), ccy: o.ccy ? String(o.ccy).slice(0, 5).toUpperCase() : null,
      conf: Math.max(0, Math.min(100, +o.conf || 0)), note: o.note ? String(o.note).slice(0, 160) : '' };
    if (!r.entry && r.bid && r.ask) r.entry = r.side === 'SELL' ? r.bid : r.ask;
    if (r.bid && r.ask && !r.spread && r.ask > r.bid) r.spread = +(r.ask - r.bid).toFixed(8);
    // direction must agree with the levels — the levels win
    const e = r.entry;
    if (e && r.tp) { const lv = r.tp > e ? 'BUY' : 'SELL'; if (!r.side) r.side = lv; else if (r.side !== lv && (!r.sl || (lv === 'BUY' ? r.sl < e : r.sl > e))) { r.side = lv; r.note = (r.note ? r.note + ' · ' : '') + 'side corrected from the levels'; } }
    else if (e && r.sl && !r.side) r.side = r.sl < e ? 'BUY' : 'SELL';
    if (r.side && r.bid && r.ask && r.ask > r.bid && (!r.entry || r.entry === r.bid || r.entry === r.ask)) r.entry = r.side === 'SELL' ? r.bid : r.ask;   /* v2.2.99 market ticket: BUY fills at the ask, SELL at the bid */
    if (r.bid && r.ask && r.ask < r.bid) { const t = r.bid; r.bid = r.ask; r.ask = t; }   /* v2.3.08 bid is always the lower one */
    if (r.side && r.bid && r.ask && r.ask > r.bid && (r.entry === r.bid || r.entry === r.ask)) { r.entry = r.side === 'SELL' ? r.bid : r.ask; r.fill = r.side === 'SELL' ? 'bid' : 'ask'; r.spread = +(r.ask - r.bid).toFixed(8); }   /* v2.3.08 owner: "is it not checking the spreads" — the fill price already contains the spread */
    if (e && r.side && r.sl && (r.side === 'BUY' ? r.sl >= e : r.sl <= e)) r.warn = 'stop loss is on the wrong side of the entry — check it';
    if (e && r.side && r.tp && (r.side === 'BUY' ? r.tp <= e : r.tp >= e)) r.warn = 'take profit is on the wrong side of the entry — check it';
    return r;
  }

  /* v2.2.98 owner Dec 20 (screenshot: BTCUSD read, SL/TP blank): when the picture has no SL/TP, John fills them in
     — first from a live Sentinel signal on that market (same side), else from the market's own H1 structure + ATR.
     They are flagged r.auto so the screen marks them "AI suggested"; anything printed on the picture always wins. */
  function suggest(r) {
    if (!r.sym || !(r.entry > 0) || (r.side && r.sl && r.tp)) return r;
    let L = null; try { L = levels(r.sym, r.side, r.entry); } catch (e) { }
    if (!L) return r;
    const auto = [];
    if (!r.side && L.side) { r.side = L.side; auto.push('side'); if (r.bid && r.ask) r.entry = r.side === 'SELL' ? r.bid : r.ask; try { L = levels(r.sym, r.side, r.entry) || L; } catch (e) { } }
    if (!r.side) return r;
    if (!r.sl && L.sl > 0 && (r.side === 'BUY' ? L.sl < r.entry : L.sl > r.entry)) { r.sl = L.sl; auto.push('sl'); }
    const risk = r.sl ? Math.abs(r.entry - r.sl) : 0;
    if (!r.tp) { const t = L.tp > 0 && (r.side === 'BUY' ? L.tp > r.entry : L.tp < r.entry) && (!risk || Math.abs(L.tp - r.entry) >= risk) ? L.tp : (risk ? r.entry + (r.side === 'BUY' ? 1 : -1) * 2 * risk : null); if (t) { r.tp = +t.toFixed(L.dp); auto.push('tp'); } }
    if (!r.tp2 && auto.includes('tp') && risk) { const t2 = L.tp2 > 0 && Math.abs(L.tp2 - r.entry) > Math.abs(r.tp - r.entry) ? L.tp2 : r.entry + (r.side === 'BUY' ? 1 : -1) * 3 * risk; r.tp2 = +t2.toFixed(L.dp); auto.push('tp2'); }
    if (auto.length) { r.auto = auto; r.autoSrc = L.src; if (r.warn && auto.includes('sl')) delete r.warn; }
    return r;
  }
  const SHOTS = path.join(dataDir, 'lotpro-scans');
  function keep(b64, r, who) {   // last 15 scans kept so a bad read can be looked at (owner only)
    try { fs.mkdirSync(SHOTS, { recursive: true }); const id = Date.now().toString(36); fs.writeFileSync(path.join(SHOTS, id + '.jpg'), Buffer.from(b64, 'base64')); fs.writeFileSync(path.join(SHOTS, id + '.json'), JSON.stringify({ who, r })); const f = fs.readdirSync(SHOTS).sort(); for (const x of f.slice(0, Math.max(0, f.length - 30))) fs.unlinkSync(path.join(SHOTS, x)); } catch (e) { }
  }
  async function scan(b64, mime, who) {
    STAT.n++;
    try {
      let raw = await vision(b64, mime || 'image/jpeg'), r = fix(raw);
      if ((!r.sl || !r.tp) && r.entry) {   // second look with a stronger model, levels only
        try { const m0 = STAT.model; const r2 = fix(await vision(b64, mime || 'image/jpeg', 'strong')); if (r2.sl && !r.sl && (!r2.entry || Math.abs(r2.entry - r.entry) / r.entry < 0.02)) r.sl = r2.sl; if (r2.tp && !r.tp) r.tp = r2.tp; if (r2.tp2 && !r.tp2) r.tp2 = r2.tp2; STAT.model = m0 + '+' + STAT.model; r = fix(r); } catch (e) { }
      }
      if ((!r.sl || !r.tp) && r.entry && r.bid && r.ask) {   /* v2.3.10 an order ticket always has its SL/TP boxes — one more look before John suggests anything */
        try { const r3 = fix(await vision(b64, mime || 'image/jpeg')); if (r3.sl && !r.sl && (!r3.entry || Math.abs(r3.entry - r.entry) / r.entry < 0.02)) r.sl = r3.sl; if (r3.tp && !r.tp) r.tp = r3.tp; r = fix(r); } catch (e) { }
      }
      r = suggest(r); r.model = STAT.model; r.quote = r.sym ? quote(r.sym) : null; STAT.ok++; keep(b64, r, who); return r;
    }
    catch (e) { STAT.err = e.message; throw e; }
  }

  function usdPerQuote(qc, price) {
    if (!qc || qc === 'USD') return 1;
    const d = priceOf(qc + 'USD'), i = priceOf('USD' + qc);
    if (d > 0) return d; if (i > 0) return 1 / i; return null;
  }
  function quote(symIn) {
    const sym = normSym(symIn), a = BY[sym], L = liveOf(sym) || {}, px = priceOf(sym);
    const o = { sym, known: !!a, cls: a ? a.cls : null, dp: a ? a.dp : null, pt: a ? a.pt : null, contract: a ? a.contract : null, base: a ? (a.base || null) : null, quote: a ? (a.quote || (a.ccy && a.ccy[0]) || 'USD') : null,
      price: px || null, bid: +L.bid || null, ask: +L.ask || null, spread: L.bid && L.ask ? +(+L.ask - +L.bid).toFixed(8) : (a && a.sprPx) || null, live: !!(L.at && Date.now() - L.at < 120e3), at: L.at || null };
    if (a && a.cls === 'synthetic') o.quote = 'USD';
    if (o.quote) o.usdPerQuote = o.base === 'USD' && px ? 1 / px : usdPerQuote(o.quote, px);
    return o;
  }
  function rates() {
    const out = {};
    for (const s of Object.keys(BY)) { const a = BY[s]; if (a.cls === 'forex' || s === 'XAUUSD' || s === 'XAGUSD' || s === 'BTCUSD' || s === 'ETHUSD' || a.cls === 'energy') { const p = priceOf(s); if (p > 0) out[s] = p; } }
    return out;
  }
  const shots = () => { try { return fs.readdirSync(SHOTS).filter(f => f.endsWith('.json')).sort().reverse().map(f => ({ id: f.slice(0, -5), ...JSON.parse(fs.readFileSync(path.join(SHOTS, f), 'utf8')) })); } catch (e) { return []; } };
  const shot = id => { try { return fs.readFileSync(path.join(SHOTS, String(id).replace(/[^a-z0-9]/g, '') + '.jpg')); } catch (e) { return null; } };
  return { scan, quote, rates, normSym, shots, shot, stat: () => ({ ...STAT }) };
}
module.exports = { create, normSym };
