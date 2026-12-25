/* v2.2.97 John · SENTINEL FX — AI TRADING SCANNER & LOT SIZE CALCULATOR (tab 'lotz', nav "Lots")
   Owner Dec 20: "remove the agent lot calculator and build your own to be super advanced and accurate exactly like this picture".
   • AI Scanner   – upload / take a screenshot → Gemini vision reads pair · side · entry · SL · TP · spread (server /api/lotpro/scan)
   • Lot Size Calc – type the trade in by hand (live price button)
   • Risk Manager – daily / total loss limits, losing-streak table, risk ladder for this setup
   • Profit/Loss  – P/L for any lots and exit price, at SL / TP1 / TP2
   • Settings     – balance, ₦ rate, lot step, spread, commission, leverage, contract sizes
   Maths (deterministic, no AI): loss per lot = (|entry−SL| + spread) × contract × USD-per-quote + commission;
   lots = risk$ ÷ loss-per-lot, rounded DOWN to the lot step (never risks more than asked). */
(function () {
  'use strict';
  if (window.LOTPRO) return;
  var LS = { get: function (k, d) { try { var v = localStorage.getItem('lp.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem('lp.' + k, JSON.stringify(v)); } catch (e) { } } };
  var DEF = { goalLo: 250000, goalHi: 300000, n98: 3, dd98: 300000, dd98m: 'one', ccy: 'USD', balN: 0, myLot: 0.01, bal: 100000, risk: 1, mode: 'pct', riskUsd: 50, step: 0.01, minLot: 0.01, maxLot: 100, incSpread: true, comm: 0, lev: 100, oil: 100, idx: 1, ngn: 0, dayLoss: 5, maxDD: 10, maxOpen: 3 };
  var C = Object.assign({}, DEF, LS.get('cfg', {}));
  if (!LS.get('b100k', 0)) { C.bal = 100000; C.ccy = 'USD'; LS.set('cfg', C); LS.set('b100k', 1); }   /* v2.3.02 owner: balance 100k, no $/₦ account switch */
  C.ccy = 'USD';
  var T = Object.assign({ sym: 'EURUSD', side: 'BUY', entry: null, sl: null, tp: null, tp2: null, spread: null, tf: 'M15' }, LS.get('trade', {}));
  var ST = { tab: LS.get('tab', 'scan'), img: null, scanning: false, scanned: false, scanMsg: '', scanErr: '', warn: '', rates: {}, ngnLive: 0, q: {}, pl: { lots: null, exit: null } };
  try { ST.img = sessionStorage.getItem('lp.img') || null; ST.scanned = !!ST.img && T.entry != null; } catch (e) { }
  var saveC = function () { LS.set('cfg', C); }, saveT = function () { LS.set('trade', T); };

  /* ───────── symbols + contract specs */
  var FXC = ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'NZD', 'CAD', 'CHF', 'SGD', 'ZAR', 'MXN', 'SEK', 'NOK', 'PLN', 'HKD', 'TRY', 'CNH'];
  var ALIAS = [[/^(XAUUSD|GOLD|XAU|GOLDUSD)$/, 'XAUUSD'], [/^(XAGUSD|SILVER|XAG)$/, 'XAGUSD'], [/^(XPTUSD|PLATINUM)$/, 'XPTUSD'], [/^(XPDUSD|PALLADIUM)$/, 'XPDUSD'],
    [/^(USOIL|WTI|XTIUSD|USOUSD|WTIUSD|USCRUDE|CRUDE|CRUDEOIL|OILUSD)$/, 'USOIL'], [/^(UKOIL|BRENT|XBRUSD|UKOUSD|BRENTUSD|UKBRENT|UKBRENTOIL)$/, 'UKOIL'], [/^(NATGAS|NGAS|XNGUSD|NATURALGAS)$/, 'NATGAS'],
    [/^(US30|DJ30|DOW|WALLSTREET|WALLSTREET30|USA30)$/, 'US30'], [/^(NAS100|USTEC|NDX|USTECH|USTECH100|NASDAQ|US100)$/, 'NAS100'], [/^(US500|SPX500|SP500|USSP500|SPX)$/, 'US500'],
    [/^(GER40|DE40|DE30|GER30|DAX|GERMANY40)$/, 'GER40'], [/^(UK100|FTSE|FTSE100)$/, 'UK100'], [/^(JP225|JPN225|NIKKEI|JAPAN225)$/, 'JP225'], [/^(HK50|HSI)$/, 'HK50'],
    [/^(BTCUSD|BTCUSDT|BTC|BITCOIN)$/, 'BTCUSD'], [/^(ETHUSD|ETHUSDT|ETH)$/, 'ETHUSD'], [/^(SOLUSD|SOLUSDT|SOL)$/, 'SOLUSD']];
  function norm(raw) {
    var s = String(raw || '').toUpperCase().trim(); if (!s) return '';
    var m = /VOLATILITY ?(10|25|50|75|100) ?\(1S\)/.exec(s); if (m) return 'V' + m[1] + '(1s)';
    m = /VOLATILITY ?(10|25|50|75|100)/.exec(s); if (m) return 'V' + m[1];
    if (/^V(10|25|50|75|100)(\(1S\))?$/.test(s)) return s.replace('(1S)', '(1s)');
    m = /(BOOM|CRASH) ?(500|1000)/.exec(s); if (m) return m[1] + m[2];
    s = s.replace(/[\s\/_\-.#!+]/g, '');
    var cands = [s, s.replace(/(MICRO|MINI|ECN|PRO|RAW|CASH|SPOT)$/, ''), s.replace(/[MCZIKRX]$/, '')];
    for (var i = 0; i < cands.length; i++) { var c = cands[i]; for (var j = 0; j < ALIAS.length; j++) if (ALIAS[j][0].test(c)) return ALIAS[j][1]; if (/^[A-Z]{6}$/.test(c) && FXC.indexOf(c.slice(0, 3)) >= 0 && FXC.indexOf(c.slice(3)) >= 0) return c; }
    return s.slice(0, 16);
  }
  var STOCKS = ['NVDA', 'AAPL', 'TSLA', 'MSFT', 'AMZN', 'META', 'GOOGL', 'AMD', 'NFLX', 'COIN'];
  function spec(sym) {
    var s = norm(sym), q = ST.q[s] || {};
    var o = { sym: s, cls: 'other', contract: 1, quote: 'USD', base: null, pip: 0.01, unit: 'points' };
    if (/^[A-Z]{6}$/.test(s) && FXC.indexOf(s.slice(0, 3)) >= 0 && FXC.indexOf(s.slice(3)) >= 0) o = { sym: s, cls: 'forex', contract: 100000, base: s.slice(0, 3), quote: s.slice(3), pip: s.slice(3) === 'JPY' ? 0.01 : 0.0001, unit: 'pips' };
    else if (s === 'XAUUSD') o = { sym: s, cls: 'metals', contract: 100, quote: 'USD', pip: 0.1, unit: 'pips' };
    else if (s === 'XAGUSD') o = { sym: s, cls: 'metals', contract: 5000, quote: 'USD', pip: 0.01, unit: 'pips' };
    else if (s === 'XPTUSD' || s === 'XPDUSD') o = { sym: s, cls: 'metals', contract: 100, quote: 'USD', pip: 0.1, unit: 'pips' };
    else if (s === 'USOIL' || s === 'UKOIL') o = { sym: s, cls: 'energy', contract: +C.oil || 100, quote: 'USD', pip: 0.01, unit: 'pips' };
    else if (s === 'NATGAS') o = { sym: s, cls: 'energy', contract: 10000, quote: 'USD', pip: 0.001, unit: 'pips' };
    else if (/^(US30|NAS100|US500|GER40|UK100|JP225|HK50)$/.test(s)) o = { sym: s, cls: 'indices', contract: +C.idx || 1, quote: s === 'GER40' ? 'EUR' : s === 'UK100' ? 'GBP' : s === 'JP225' ? 'JPY' : 'USD', pip: 1, unit: 'points' };
    else if (/USD$/.test(s) && /^(BTC|ETH|SOL|XRP|BNB|DOGE|ADA|AVAX|LINK|LTC)/.test(s)) o = { sym: s, cls: 'crypto', contract: 1, quote: 'USD', pip: s === 'BTCUSD' ? 1 : s === 'ETHUSD' ? 0.1 : 0.01, unit: 'points' };
    else if (STOCKS.indexOf(s) >= 0) o = { sym: s, cls: 'stocks', contract: 1, quote: 'USD', pip: 0.01, unit: 'cents' };
    else if (/^(V\d+|BOOM|CRASH|JUMP|STEP)/.test(s)) o = { sym: s, cls: 'synthetic', contract: 1, quote: 'USD', pip: 0.01, unit: 'points' };
    if (q.known && q.contract && o.cls !== 'energy' && o.cls !== 'indices') o.contract = q.contract;   // the app's own market spec wins
    return o;
  }
  function usdPerQuote(sp, price) {
    var qc = sp.quote; if (!qc || qc === 'USD') return 1;
    if (sp.base === 'USD' && price > 0) return 1 / price;
    var R = ST.rates, d = R[qc + 'USD'], i = R['USD' + qc];
    if (d > 0) return d; if (i > 0) return 1 / i;
    var q = ST.q[sp.sym]; if (q && q.usdPerQuote > 0) return q.usdPerQuote;
    return null;
  }
  var SPR = { EURUSD: .00012, GBPUSD: .00016, USDJPY: .014, AUDUSD: .00014, USDCAD: .00018, USDCHF: .00018, NZDUSD: .00018, EURGBP: .00015, EURJPY: .02, GBPJPY: .03, AUDJPY: .02, XAUUSD: .40, XAGUSD: .035, BTCUSD: 50, ETHUSD: 3, USOIL: .05, UKOIL: .05, US30: 3, NAS100: 2, US500: .6, GER40: 2, UK100: 2, JP225: 10 };
  function spreadOf(t) { t = t || T; if (t.spread != null && t.spread >= 0) return +t.spread; var q = ST.q[norm(t.sym)]; if (q && q.spread > 0) return q.spread; return SPR[norm(t.sym)] || 0; }
  /* v2.3.08 ticket fill: entry == ask on a BUY / == bid on a SELL → the spread is already inside the entry price */
  function filled(t) { t = t || T; var e = +t.entry, b = +t.bid, a = +t.ask; if (!(e > 0 && b > 0 && a > b)) return false; var eps = (a - b) * 0.02; return t.side === 'SELL' ? Math.abs(e - b) <= eps : Math.abs(e - a) <= eps; }
  function ngn() { return +C.ngn > 0 ? +C.ngn : (ST.ngnLive || 1390); }
  function B() { return C.ccy === 'NGN' ? (+C.balN || 0) / ngn() : (+C.bal || 0); }   /* v2.3.00 balance always in USD inside the maths; naira accounts typed in ₦ */
  function nInt(v) { return Math.round(v).toLocaleString('en-US'); }
  function balInput(label, cls) { label = label || 'BALANCE'; return '<label' + (cls ? ' class="' + cls + '"' : '') + '>' + label + ' $<input data-lpbal="1" inputmode="decimal" value="' + esc(C.bal) + '"></label><label' + (cls ? ' class="' + cls + '"' : '') + '>' + label + ' ₦<input data-lpbaln="1" inputmode="decimal" value="' + nInt((+C.bal || 0) * ngn()) + '"></label>'; }
  function balInputOld(label, cls) { var n = C.ccy === 'NGN'; return '<label' + (cls ? ' class="' + cls + '"' : '') + '>' + (label || 'YOUR BALANCE') + ' ' + (n ? '₦' : '$') + '<input data-lpbal="1" inputmode="decimal" value="' + esc(n ? (C.balN || '') : C.bal) + '"></label>'; }
  function ccySeg() { return ''; return '<div class="lp-seg lp-ccy"><button class="g' + (C.ccy !== 'NGN' ? ' on' : '') + '" data-lpccy="USD">$ USD account</button><button class="g' + (C.ccy === 'NGN' ? ' on' : '') + '" data-lpccy="NGN">₦ NAIRA account</button></div>'; }

  /* ───────── the maths */
  function calc(t, riskPct, fixLots) {
    t = t || T; var sp = spec(t.sym), e = +t.entry, sl = +t.sl, tp = +t.tp, tp2 = +t.tp2;
    var r = { ok: false, sp: sp, why: '' };
    if (!(e > 0)) { r.why = 'Enter the entry price'; return r; }
    if (!(sl > 0)) { r.why = 'Enter the stop loss'; return r; }
    var d = t.side === 'SELL' ? -1 : 1;
    if ((d === 1 && sl >= e) || (d === -1 && sl <= e)) { r.why = 'Stop loss is on the wrong side for a ' + (d === 1 ? 'BUY' : 'SELL'); return r; }
    var conv = usdPerQuote(sp, e); if (!(conv > 0)) { r.why = 'Waiting for the ' + sp.quote + '→USD rate…'; return r; }
    var spr0 = spreadOf(t), inFill = filled(t), spr = C.incSpread && !inFill ? spr0 : 0, slDist = Math.abs(e - sl), riskDist = slDist + spr;   /* v2.3.08 a BUY at the ask / SELL at the bid already paid the spread — never count it twice */
    var comm = +C.comm || 0, lossPerLot = riskDist * sp.contract * conv + comm;
    var bal = B(), rp = riskPct != null ? riskPct : (C.mode === 'usd' ? (bal > 0 ? (+C.riskUsd || 0) / bal * 100 : 0) : +C.risk || 0);
    var riskUSD = riskPct != null ? bal * riskPct / 100 : (C.mode === 'usd' ? +C.riskUsd || 0 : bal * (+C.risk || 0) / 100);
    var step = +C.step || 0.01, minL = +C.minLot || step, maxL = +C.maxLot || 1000;
    var raw = riskUSD / lossPerLot, lots = Math.floor(raw / step + 1e-9) * step, minHit = false;
    if (lots < minL) { lots = minL; minHit = true; }
    lots = Math.min(lots, maxL); lots = +lots.toFixed(dpOf(step));
    if (fixLots > 0) { lots = +fixLots; minHit = false; }
    var loss = lots * lossPerLot;
    function prof(x) { if (!(x > 0)) return null; var g = d * (x - e); if (g <= 0) return null; return lots * ((g - spr) * sp.contract * conv - comm); }
    var p1 = prof(tp), p2 = prof(tp2);
    Object.assign(r, { ok: true, d: d, e: e, sl: sl, tp: tp > 0 ? tp : null, tp2: tp2 > 0 ? tp2 : null, conv: conv, spr: spr, spr0: spr0, inFill: inFill, sprUSD: lots * spr0 * sp.contract * conv, lossPerLot: lossPerLot, riskUSD: riskUSD, riskPct: rp, raw: raw, lots: lots, minHit: minHit,
      loss: loss, profit: p1, profit2: p2, actPct: bal > 0 ? loss / bal * 100 : 0, rr: p1 != null && loss > 0 ? p1 / loss : null, rr2: p2 != null && loss > 0 ? p2 / loss : null,
      slPips: slDist / sp.pip, tpPips: tp > 0 ? Math.abs(tp - e) / sp.pip : null, tp2Pips: tp2 > 0 ? Math.abs(tp2 - e) / sp.pip : null,
      pipVal: sp.pip * sp.contract * conv, units: lots * sp.contract, notional: sp.base === 'USD' ? lots * sp.contract : lots * sp.contract * e * conv });
    r.margin = r.notional / (+C.lev || 100);
    return r;
  }
  function plAt(t, lots, exit) { var sp = spec(t.sym), e = +t.entry, conv = usdPerQuote(sp, e), d = t.side === 'SELL' ? -1 : 1; if (!(e > 0 && exit > 0 && conv > 0 && lots > 0)) return null; var spr = C.incSpread && !filled(t) ? spreadOf() : 0; return { usd: lots * ((d * (exit - e) - spr) * sp.contract * conv - (+C.comm || 0)), pips: d * (exit - e) / sp.pip, sp: sp }; }

  /* ───────── formatting */
  function dpOf(x) { var s = String(x); if (/e-/.test(s)) return +s.split('e-')[1]; var i = s.indexOf('.'); return i < 0 ? 0 : s.length - i - 1; }
  function pdp() { var q = ST.q[norm(T.sym)]; var m = Math.max(dpOf(T.entry || 0), dpOf(T.sl || 0), dpOf(T.tp || 0)); if (q && q.dp != null) m = Math.max(m, q.dp); return Math.min(Math.max(m, 1), 6); }
  function fp(v) { return v == null || !isFinite(v) ? '—' : (+v).toFixed(pdp()); }
  function usd(v, sign) { if (v == null || !isFinite(v)) return '—'; var s = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return (sign ? (v >= 0 ? '+' : '-') : (v < 0 ? '-' : '')) + '$' + s; }
  function naira(v, sign) { if (v == null || !isFinite(v)) return '—'; var s = Math.round(Math.abs(v) * ngn()).toLocaleString('en-US'); return (sign ? (v >= 0 ? '+' : '-') : '') + '₦' + s; }
  function M1(v, sg) { return C.ccy === 'NGN' ? naira(v, sg) : usd(v, sg); }   /* main currency = the account's */
  function M2(v, sg) { return C.ccy === 'NGN' ? usd(v, sg) : naira(v, sg); }
  function n2(v, d) { return v == null || !isFinite(v) ? '—' : (+v).toLocaleString('en-US', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function lotTxt(l) { return n2(l, dpOf(+C.step || 0.01) || 2); }

  /* ───────── data */
  function jget(u) { return fetch(u, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }); }
  function loadRates() { return jget('/api/lotpro/rates').then(function (j) { if (j && j.rates) ST.rates = j.rates; }).catch(function () { }); }
  function loadNgn() { return jget('/api/pay/info').then(function (j) { if (j && +j.rate > 0) ST.ngnLive = +j.rate; }).catch(function () { }); }
  function loadQuote(sym) { var s = norm(sym); if (!s) return Promise.resolve(null); return jget('/api/lotpro/quote?sym=' + encodeURIComponent(s)).then(function (q) { if (q && q.sym) ST.q[q.sym] = q; return q; }).catch(function () { return null; }); }

  /* ───────── icons */
  var I = {
    scan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><circle cx="12" cy="12" r="3.6"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>',
    calc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="5" y="3" width="14" height="18" rx="2"/><rect x="8" y="6" width="8" height="3.5" rx=".6" fill="currentColor"/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01" stroke-width="2.6"/></svg>',
    risk: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="13" width="3.6" height="7" rx=".8"/><rect x="10.2" y="9" width="3.6" height="11" rx=".8"/><rect x="16.4" y="4" width="3.6" height="16" rx=".8"/></svg>',
    pl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9 4h6l-1.6 3h-2.8z" fill="currentColor"/><path d="M10.4 7C6 9.5 4.5 13 4.5 15.6 4.5 19 7.6 21 12 21s7.5-2 7.5-5.4C19.5 13 18 9.5 13.6 7"/><path d="M12 10.5v7M14 12.2c-.4-.6-1.1-.9-2-.9-1.2 0-2 .6-2 1.4 0 2 4 1 4 3 0 .8-.9 1.4-2 1.4-.9 0-1.7-.4-2.1-1"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7.6 7.6 0 0 0-1.7 1l-2.4-1-2 3.4L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.4 2.4-1c.5.4 1.1.8 1.7 1l.4 2.5h4l.4-2.5c.6-.3 1.2-.6 1.7-1l2.4 1 2-3.4zM12 15.4A3.4 3.4 0 1 1 12 8.6a3.4 3.4 0 0 1 0 6.8z"/></svg>',
    ok: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#22c55e"/><path d="M6.8 12.4l3.4 3.3 7-7.2" fill="none" stroke="#04140a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    bars: '<svg viewBox="0 0 24 24" fill="#f2c94c"><rect x="3" y="14" width="4.5" height="7" rx="1"/><rect x="9.7" y="9" width="4.5" height="12" rx="1"/><rect x="16.4" y="4" width="4.5" height="17" rx="1"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 3l7.5 8.5H15V21H9v-9.5H4.5z" fill="#22c55e"/></svg>',
    dn: '<svg viewBox="0 0 24 24"><path d="M12 21l7.5-8.5H15V3H9v9.5H4.5z" fill="#ff3b3b"/></svg>',
    tgt: '<svg viewBox="0 0 24 24" fill="none" stroke="#f2c94c" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="#f2c94c"/><path d="M17 4l2 3M19 2v5h-5" stroke-linecap="round"/></svg>',
    slI: '<svg viewBox="0 0 24 24"><path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z" fill="#e3262f"/><path d="M9 9l6 6M15 9l-6 6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
    tpI: '<svg viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="#22c55e"/><path d="M15 9l5-5M17 4h3v3" stroke-linecap="round"/></svg>',
    coins: '<svg viewBox="0 0 24 24" fill="#e8b72c"><ellipse cx="12" cy="6" rx="7" ry="2.6"/><path d="M5 6v3.2c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6c0 1.4-3.1 2.6-7 2.6S5 7.4 5 6zm0 4.7v3.2c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-3.2c0 1.4-3.1 2.6-7 2.6s-7-1.2-7-2.6zm0 4.7v3.2C5 20 8.1 21.2 12 21.2s7-1.2 7-2.6v-3.2c0 1.4-3.1 2.6-7 2.6s-7-1.2-7-2.6z" opacity=".9"/></svg>',
    img: '<svg viewBox="0 0 24 24" fill="none" stroke="#f2c94c" stroke-width="1.9"><rect x="2.5" y="4" width="19" height="16" rx="2.4"/><circle cx="8.5" cy="9.5" r="2"/><path d="M3 17.5l5.5-5 4 3.6 3-2.6 5.5 4.6" stroke-linejoin="round"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="#f2c94c"><path d="M9 4l-1.6 2H4.5A2.5 2.5 0 0 0 2 8.5v9A2.5 2.5 0 0 0 4.5 20h15a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 19.5 6h-2.9L15 4zm3 4.6a4.6 4.6 0 1 1 0 9.2 4.6 4.6 0 0 1 0-9.2zm0 2a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2z"/></svg>',
    ref: '<svg viewBox="0 0 24 24" fill="none" stroke="#0b0b0b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14.3-4.6L4 8.5M4 4v4.5h4.5M4 13a8 8 0 0 0 14.3 4.6L20 15.5M20 20v-4.5h-4.5"/></svg>',
    shield: '<svg viewBox="0 0 48 48"><defs><linearGradient id="lpSg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".5" stop-color="#e8b72c"/><stop offset="1" stop-color="#8a6210"/></linearGradient></defs><path d="M24 3l17 6v12c0 11-7.3 20-17 24C14.3 41 7 32 7 21V9z" fill="url(#lpSg)"/><path d="M24 8l12.5 4.5v8.7c0 8.2-5.3 14.8-12.5 18-7.2-3.2-12.5-9.8-12.5-18v-8.7z" fill="#0b0b0b"/><path d="M17 24l5 5 9.5-10" fill="none" stroke="url(#lpSg)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    crown: '<svg viewBox="0 0 64 40"><defs><linearGradient id="lpCg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#f6c33c"/><stop offset="1" stop-color="#a87412"/></linearGradient></defs><path d="M4 34L8 10l13 13L32 4l11 19 13-13 4 24z" fill="url(#lpCg)" stroke="#6b4a08" stroke-width="1.2"/><rect x="4" y="33" width="56" height="5" rx="2" fill="url(#lpCg)"/><circle cx="32" cy="4" r="3" fill="#fff3b0"/><circle cx="8" cy="10" r="2.6" fill="#fff3b0"/><circle cx="56" cy="10" r="2.6" fill="#fff3b0"/></svg>'
  };

  /* ───────── styles */
  var CSS = [
    '#lotPro{padding:0 8px 110px;font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#f3ead2}',
    '#lotPro *{box-sizing:border-box}',
    '#lotPro .lp-wrap{position:relative;margin:10px 0 0;border-radius:22px;padding:12px 10px 10px;background:radial-gradient(120% 60% at 50% 0%,#2a1f05 0%,#0a0906 46%,#050505 100%);border:1.6px solid #c99a2b;box-shadow:0 0 0 1px #3a2a06 inset,0 0 26px rgba(232,183,44,.18);overflow:hidden}',
    '#lotPro .lp-wrap:before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(115deg,transparent 0 46px,rgba(242,201,76,.035) 46px 48px)}',
    '#lotPro .lp-head{position:relative;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:4px;padding:2px 2px 8px}',
    '#lotPro .lp-lion{width:78px;height:auto;filter:drop-shadow(0 0 10px rgba(242,201,76,.35));margin:-4px -2px -6px -6px}',
    '#lotPro .lp-ttl{text-align:center;min-width:0}',
    '#lotPro .lp-crown{width:38px;height:24px;display:block;margin:0 auto -3px}',
    '#lotPro .lp-brand{font:italic 900 clamp(27px,8.4vw,44px)/1 "Orbitron","Arial Black",Impact,sans-serif;letter-spacing:.02em;background:linear-gradient(180deg,#fff7c9 0%,#ffd75e 38%,#d9a21c 52%,#fff0a0 70%,#b77f0e 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 #4a3204) drop-shadow(0 0 10px rgba(242,201,76,.25));white-space:nowrap}',
    '#lotPro .lp-sub{font:900 clamp(8.6px,2.55vw,13px)/1.2 Inter,system-ui;letter-spacing:.06em;color:#fff;margin-top:5px;white-space:nowrap}',
    '#lotPro .lp-tag{font:800 clamp(9.5px,2.8vw,14px)/1.2 Inter,system-ui;color:#f2c94c;margin-top:4px;white-space:nowrap}',
    '#lotPro .lp-script{position:absolute;right:4px;top:-2px;font:italic 700 13px/1 "Brush Script MT","Segoe Script","Lucida Handwriting",cursive;color:#fff;transform:rotate(-8deg);opacity:.92;text-shadow:0 0 6px rgba(255,255,255,.25)}',
    '#lotPro .lp-script:after{content:"";display:block;height:2px;margin:3px 0 0 14px;border-radius:2px;background:linear-gradient(90deg,transparent,#f2c94c)}',
    '#lotPro .lp-tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:6px 4px 8px;margin:0 -4px;border-top:1px solid rgba(201,154,43,.35);border-bottom:1px solid rgba(201,154,43,.35);background:linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,.55))}',
    '#lotPro .lp-tabs::-webkit-scrollbar{display:none}',
    '#lotPro .lp-tab{flex:0 0 auto;display:flex;align-items:center;gap:7px;padding:9px 13px;border-radius:12px;border:1px solid transparent;background:transparent;color:#e9e2cf;font:600 14px Inter,system-ui;white-space:nowrap;cursor:pointer}',
    '#lotPro .lp-tab svg{width:21px;height:21px;color:#f2c94c}',
    '#lotPro .lp-tab.on{border:1.6px solid #f2c94c;background:linear-gradient(180deg,#2b2006,#0d0a03);color:#ffe08a;font-weight:800;box-shadow:0 0 14px rgba(242,201,76,.35),inset 0 0 10px rgba(242,201,76,.12)}',
    '#lotPro .lp-grid{display:grid;grid-template-columns:1fr;gap:12px;margin-top:12px}',
    '@media(min-width:760px){#lotPro .lp-grid{grid-template-columns:1.05fr 1fr}#lotPro .lp-col{display:flex;flex-direction:column;gap:12px}}',
    '#lotPro .lp-col{display:flex;flex-direction:column;gap:12px;min-width:0}',
    '#lotPro .lp-pan{position:relative;border-radius:16px;border:1.6px solid #c99a2b;background:linear-gradient(180deg,#0e0d0a,#060606);box-shadow:0 0 16px rgba(232,183,44,.12);overflow:hidden}',
    '#lotPro .lp-ph{display:flex;align-items:center;gap:10px;padding:8px 46px 8px 10px;width:max-content;max-width:100%;background:linear-gradient(90deg,#ffe48a,#f2c94c 40%,#d6a024);clip-path:polygon(0 0,100% 0,calc(100% - 26px) 100%,0 100%);color:#121006;font:900 clamp(14.5px,4.1vw,19px)/1.15 Inter,system-ui}',
    '#lotPro .lp-n{flex:none;width:28px;height:28px;border-radius:7px;background:#0b0b0b;color:#fff;display:grid;place-items:center;font:900 16px Inter,system-ui}',
    '#lotPro .lp-pb{padding:10px}',
    '#lotPro .lp-shot{position:relative;border-radius:10px;overflow:hidden;background:#06080c;border:1px solid #1e2632;aspect-ratio:16/11;display:flex;align-items:center;justify-content:center}',
    '#lotPro .lp-shot img{width:100%;height:100%;object-fit:contain;display:block}',
    '#lotPro .lp-shot svg.demo{width:100%;height:100%;display:block}',
    '#lotPro .lp-scanline{position:absolute;left:0;right:0;height:3px;background:linear-gradient(90deg,transparent,#2bf07a,transparent);box-shadow:0 0 16px #2bf07a;animation:lpScan 1.4s ease-in-out infinite alternate}',
    '@keyframes lpScan{0%{top:4%}100%{top:94%}}',
    '#lotPro .lp-scanmsg{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);padding:6px 12px;border-radius:999px;background:rgba(0,0,0,.78);border:1px solid #2bf07a;color:#7dffb4;font:800 12px Inter,system-ui;white-space:nowrap}',
    '#lotPro .lp-tfs{display:flex;justify-content:space-between;gap:2px;margin-top:6px;padding:4px 6px;border-radius:8px;background:#07090d}',
    '#lotPro .lp-tfs span{flex:1;text-align:center;padding:4px 0;border-radius:6px;font:700 12.5px Inter,system-ui;color:#d7dbe2}',
    '#lotPro .lp-tfs span.on{background:#1d4ed8;color:#fff}',
    '#lotPro .lp-up{display:block;width:100%;margin-top:10px;padding:12px 10px 10px;border-radius:16px;border:2px solid #f2c94c;background:linear-gradient(180deg,#2a2006 0%,#0d0b05 60%,#141005 100%);box-shadow:0 0 18px rgba(242,201,76,.32),inset 0 1px 0 rgba(255,233,168,.35);color:#ffe08a;cursor:pointer;text-align:center}',
    '#lotPro .lp-up .t{display:flex;align-items:center;justify-content:center;gap:12px;font:900 clamp(19px,5.6vw,25px) Inter,system-ui}',
    '#lotPro .lp-up .t svg{width:36px;height:30px}',
    '#lotPro .lp-up .s{display:inline-flex;align-items:center;gap:8px;margin-top:6px;padding:4px 10px;border-radius:999px;color:#f3ead2;font:600 13.5px Inter,system-ui}',
    '#lotPro .lp-up .s svg{width:22px;height:20px}',
    '#lotPro .lp-feat{display:flex;flex-direction:column;gap:7px;padding:4px 4px 0}',
    '#lotPro .lp-feat div{display:flex;align-items:center;gap:10px;font:600 clamp(14px,4vw,17px) Inter,system-ui;color:#f3ead2}',
    '#lotPro .lp-feat svg{flex:none;width:26px;height:26px}',
    '#lotPro .lp-badges{display:flex;align-items:center;gap:10px;margin-top:4px}',
    '#lotPro .lp-acc{display:flex;align-items:center;gap:8px;padding:8px 14px 8px 8px;border-radius:999px;border:1.5px solid #c99a2b;background:#0a0906}',
    '#lotPro .lp-acc svg{width:40px;height:40px;flex:none}',
    '#lotPro .lp-acc b{display:block;font:800 13.5px/1.25 Inter,system-ui;color:#fff}',
    '#lotPro .lp-smart{flex:1;text-align:center;font:italic 700 clamp(17px,4.6vw,22px)/1.05 "Brush Script MT","Segoe Script","Lucida Handwriting",cursive;color:#f2c94c;transform:rotate(-6deg)}',
    '#lotPro .lp-okb{display:flex;align-items:center;gap:12px;padding:9px 11px;border-radius:12px;background:linear-gradient(180deg,#191919,#0b0b0b);border:1px solid #2b2b2b;margin-bottom:6px}',
    '#lotPro .lp-okb svg{width:38px;height:38px;flex:none}',
    '#lotPro .lp-okb b{display:block;font:800 clamp(14px,4vw,17px)/1.2 Inter,system-ui;color:#fff}',
    '#lotPro .lp-okb span{font:500 13.5px Inter,system-ui;color:#e6e6e6}',
    '#lotPro .lp-okb.wait svg circle{fill:#3a3a3a}',
    '#lotPro .lp-okb.err{border-color:#7a1f1f;background:linear-gradient(180deg,#2a0d0d,#120606)}',
    '#lotPro .lp-row{display:grid;grid-template-columns:30px 1fr minmax(0,46%);align-items:center;gap:8px;padding:6px 4px;border-bottom:1px solid #1d1d1d}',
    '#lotPro .lp-row:last-child{border-bottom:0}',
    '#lotPro .lp-row svg{width:24px;height:24px}',
    '#lotPro .lp-row .k{font:600 clamp(14px,3.9vw,16.5px) Inter,system-ui;color:#ece6d6}',
    '#lotPro .lp-in{width:100%;min-width:0;background:transparent;border:1px solid transparent;border-radius:8px;padding:4px 6px;color:#fff;font:800 clamp(16px,4.6vw,20px) Inter,system-ui;text-align:left;outline:none}',
    '#lotPro .lp-in:focus{border-color:#f2c94c;background:#141006}',
    '#lotPro .lp-in::placeholder{color:#5c5c5c}',
    '#lotPro .lp-iw{position:relative;display:flex;align-items:center;gap:6px}',
    '#lotPro .lp-in.au{color:#ffe08a}',
    '#lotPro .lp-in.miss{border:1.5px dashed #f2c94c;background:#141006;animation:lpPulse 1.6s ease-in-out infinite}',
    '#lotPro input.miss[data-lpbal]{border:1.5px dashed #ff6b6b!important;animation:lpPulse 1.6s ease-in-out infinite}',
    '#lotPro .lp-in.miss::placeholder{color:#f2c94c;font-size:14px}',
    '@keyframes lpPulse{50%{box-shadow:0 0 12px rgba(242,201,76,.45)}}',
    '#lotPro .lp-ai{flex:none;padding:2px 6px;border-radius:6px;background:linear-gradient(180deg,#ffe48a,#d6a024);color:#111;font:900 10.5px Inter,system-ui;letter-spacing:.04em}',
    '#lotPro .lp-acct3{grid-template-columns:1.35fr 1fr 0.8fr!important}',
    '#lotPro .lp-ccy{grid-column:1/-1;margin:0 0 10px}',
    '#lotPro .lpm{position:relative;margin:2px;padding:14px;border-radius:22px;background:radial-gradient(120% 50% at 100% 0%,rgba(242,201,76,.16),transparent 55%),linear-gradient(165deg,#17120a,#070707 45%,#050505);border:1px solid rgba(242,201,76,.28);box-shadow:inset 0 1px 0 rgba(255,236,170,.18),0 18px 40px rgba(0,0,0,.6)}',
    '#lotPro .lpm-hd{display:flex;align-items:center;justify-content:space-between;gap:8px}',
    '#lotPro .lpm-sym{font:900 clamp(22px,6.4vw,28px) Inter,system-ui;color:#fff;letter-spacing:.01em;display:flex;align-items:center;gap:8px}',
    '#lotPro .lpm-sym em{font:900 12px Inter,system-ui;font-style:normal;padding:5px 11px;border-radius:30px;letter-spacing:.06em}',
    '#lotPro .lpm-sym em.b{background:linear-gradient(180deg,#5dffa0,#1fd86a);color:#00290f;box-shadow:0 0 14px rgba(43,240,122,.55)}',
    '#lotPro .lpm-sym em.s{background:linear-gradient(180deg,#ff7a7a,#e52a2a);color:#2a0000;box-shadow:0 0 14px rgba(255,59,59,.55)}',
    '#lotPro .lpm-lot{font:900 14px Inter,system-ui;color:#1a1200;padding:8px 16px;border-radius:30px;background:linear-gradient(100deg,#fff4c4,#f2c94c 45%,#c9961f 75%,#ffe9a8);box-shadow:0 0 22px rgba(242,201,76,.5),inset 0 1px 0 #fff;animation:lpmGlow 2.6s ease-in-out infinite}',
    '@keyframes lpmGlow{50%{box-shadow:0 0 34px rgba(242,201,76,.8),inset 0 1px 0 #fff}}',
    '#lotPro .lpm-map{position:relative;margin-top:12px;border-radius:18px;overflow:hidden;background:#070707;border:1px solid #221c10;box-shadow:inset 0 0 40px rgba(0,0,0,.9)}',
    '#lotPro .lpm-grid{position:absolute;inset:0;background:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px) 0 0/100% 34px,linear-gradient(90deg,rgba(255,255,255,.025) 1px,transparent 1px) 0 0/48px 100%}',
    '#lotPro .lpm-z{position:absolute;left:0;right:0}',
    '#lotPro .lpm-z.win.up{background:linear-gradient(0deg,rgba(43,240,122,.06),rgba(43,240,122,.38))}#lotPro .lpm-z.win.dn{background:linear-gradient(180deg,rgba(43,240,122,.06),rgba(43,240,122,.38))}',
    '#lotPro .lpm-z.win2{background:rgba(43,240,122,.10)}',
    '#lotPro .lpm-z.loss.dn{background:linear-gradient(180deg,rgba(255,59,59,.05),rgba(255,59,59,.40))}#lotPro .lpm-z.loss.up{background:linear-gradient(0deg,rgba(255,59,59,.05),rgba(255,59,59,.40))}',
    '#lotPro .lpm-z.loss:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(135deg,rgba(255,59,59,.07) 0 2px,transparent 2px 12px)}',
    '#lotPro .lpm-ln{position:absolute;left:0;right:0;height:0;border-top:2px dashed}',
    '#lotPro .lpm-ln.tp,#lotPro .lpm-ln.tp2{border-color:#2bf07a;filter:drop-shadow(0 0 4px #2bf07a)}#lotPro .lpm-ln.sl{border-color:#ff3b3b;filter:drop-shadow(0 0 4px #ff3b3b)}',
    '#lotPro .lpm-ln.en{border-top:3px solid #f2c94c;box-shadow:0 0 16px 1px rgba(242,201,76,.8);animation:lpmPulse 2s ease-in-out infinite}',
    '@keyframes lpmPulse{50%{box-shadow:0 0 28px 3px rgba(242,201,76,1)}}',
    '#lotPro .lpm-px{position:absolute;left:10px;transform:translateY(-50%);font:900 14.5px Inter,system-ui;padding:5px 9px;border-radius:8px;background:#000;border:1px solid;letter-spacing:.01em}',
    '#lotPro .lpm-px.tp,#lotPro .lpm-px.tp2{color:#2bf07a;border-color:rgba(43,240,122,.5)}#lotPro .lpm-px.sl{color:#ff5c5c;border-color:rgba(255,59,59,.5)}#lotPro .lpm-px.en{color:#ffd75e;border-color:rgba(242,201,76,.6)}',
    '#lotPro .lpm-d{position:absolute;left:12px;transform:translateY(-50%);font:900 12px Inter,system-ui;letter-spacing:.14em}',
    '#lotPro .lpm-d.g{color:#2bf07a;text-shadow:0 0 10px rgba(43,240,122,.6)}#lotPro .lpm-d.r{color:#ff5c5c;text-shadow:0 0 10px rgba(255,59,59,.6)}',
    '#lotPro .lpm-pill{position:absolute;right:10px;transform:translateY(-50%);min-width:46%;padding:8px 13px;border-radius:14px;text-align:right;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}',
    '#lotPro .lpm-pill i{display:block;font:800 9.5px Inter,system-ui;letter-spacing:.2em;font-style:normal;opacity:.9}',
    '#lotPro .lpm-pill b{display:block;font:900 clamp(20px,6vw,25px)/1.1 Inter,system-ui;letter-spacing:-.01em}',
    '#lotPro .lpm-pill span{display:block;font:800 13.5px Inter,system-ui}',
    '#lotPro .lpm-pill.tp,#lotPro .lpm-pill.tp2{background:linear-gradient(135deg,rgba(0,60,26,.92),rgba(0,25,10,.92));border:1px solid #2bf07a;color:#2bf07a;box-shadow:0 0 22px rgba(43,240,122,.35)}',
    '#lotPro .lpm-pill.tp b,#lotPro .lpm-pill.tp2 b{text-shadow:0 0 14px rgba(43,240,122,.7)}#lotPro .lpm-pill.tp span,#lotPro .lpm-pill.tp2 span{color:#c9ffdf}',
    '#lotPro .lpm-pill.sl{background:linear-gradient(135deg,rgba(70,6,6,.94),rgba(30,2,2,.94));border:1px solid #ff3b3b;color:#ff5c5c;box-shadow:0 0 22px rgba(255,59,59,.35)}',
    '#lotPro .lpm-pill.sl b{text-shadow:0 0 14px rgba(255,59,59,.7)}#lotPro .lpm-pill.sl span{color:#ffd0d0}',
    '#lotPro .lpm-pill.en{background:linear-gradient(135deg,rgba(60,44,6,.95),rgba(20,14,2,.95));border:1px solid #f2c94c;color:#ffe9a8;box-shadow:0 0 22px rgba(242,201,76,.3)}',
    '#lotPro .lpm-pill.en b{background:linear-gradient(180deg,#fff6cf,#f2c94c 60%,#c9961f);-webkit-background-clip:text;background-clip:text;color:transparent}',
    '#lotPro .lpm-ft{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}',
    '#lotPro .lpm-ft>div{padding:10px 6px;border-radius:14px;text-align:center;background:linear-gradient(180deg,#121008,#0a0a0a);border:1px solid #2a2212}',
    '#lotPro .lpm-ft i{display:block;font:800 9.5px Inter,system-ui;letter-spacing:.2em;color:#b9a774;font-style:normal}',
    '#lotPro .lpm-ft b{display:block;font:900 18px Inter,system-ui;color:#fff;margin-top:3px}#lotPro .lpm-ft b.g{color:#2bf07a}#lotPro .lpm-ft b.r{color:#ff5c5c}#lotPro .lpm-ft b.au{color:#ffd75e}',
    '#lotPro .lpm-ft small{display:block;font:700 11px Inter,system-ui;color:#cfc5aa;margin-top:1px}',
    '#lotPro .lpm-bal{display:flex;justify-content:space-between;margin-top:12px;padding:12px 4px 2px;border-top:1px dashed rgba(242,201,76,.25)}',
    '#lotPro .lpm-bal i{display:block;font:800 9.5px Inter,system-ui;letter-spacing:.22em;color:#b9a774;font-style:normal}#lotPro .lpm-bal b{font:900 clamp(17px,5vw,21px) Inter,system-ui;color:#fff}',
    '#lotPro .lpm-bal>div:last-child{text-align:right}',
    '#lotPro .lpm-spr{margin-top:12px;padding:10px 12px;border-radius:14px;border:1px solid rgba(242,201,76,.35);background:linear-gradient(180deg,rgba(242,201,76,.08),rgba(0,0,0,.25))}',
    '#lotPro .lpm-spr .h{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}#lotPro .lpm-spr i{font:800 9.5px Inter,system-ui;letter-spacing:.22em;color:#b9a774;font-style:normal}',
    '#lotPro .lpm-spr b{font:900 18px Inter,system-ui;color:#ffe08a}#lotPro .lpm-spr span{font:700 13px Inter,system-ui;color:#f3ead2}',
    '#lotPro .lpm-spr em{margin-left:auto;font:900 10.5px Inter,system-ui;letter-spacing:.08em;font-style:normal;padding:4px 8px;border-radius:99px;border:1px solid #f2c94c;color:#f2c94c}#lotPro .lpm-spr em.ok{border-color:#2bf07a;color:#2bf07a;background:#07170d}',
    '#lotPro .lpm-spr .m{margin-top:5px;font:600 12.5px/1.45 Inter,system-ui;color:#d8cfb6}#lotPro .lpm-spr .m b{color:#fff}',
    '#lotPro .lp-ccy button{font-size:13.5px;padding:10px 4px}',
    '#lotPro .lp-kpi em{display:block;font:800 13.5px Inter,system-ui;color:#ffe9a8;font-style:normal;margin-top:1px}',
    '#lotPro .lp-lad td small{display:block;font:700 11px Inter,system-ui;opacity:.85;margin-top:1px}',
    '#lotPro .lp-lad td.r{color:#ff6b6b}#lotPro .lp-lad td.g{color:#2bf07a}',
    '#lotPro .lp-tl{margin:8px 8px 0;padding:8px 10px;border-radius:10px;background:#0d0c08;border:1px solid #3a3220;font:700 13px/1.45 Inter,system-ui;color:#f3ead2;text-align:center}',
    '#lotPro .lp-acct{display:grid;grid-template-columns:1.4fr 1fr;gap:8px;margin:0 0 10px}',
    '#lotPro .lp-acct label{display:flex;flex-direction:column;gap:4px;font:800 11px Inter,system-ui;color:#f2c94c;letter-spacing:.04em}',
    '#lotPro .lp-acct input{width:100%;padding:10px 12px;border-radius:11px;border:1.6px solid #c99a2b;background:#120e04;color:#fff;font:900 19px Inter,system-ui;outline:none}',
    '#lotPro .lp-acct input:focus{border-color:#ffe08a;box-shadow:0 0 12px rgba(242,201,76,.35)}',
    '#lotPro .lp-auto{margin:6px 2px 0;padding:8px 10px;border-radius:10px;background:#1a1405;border:1px solid #8a6a1a;color:#ffe9a8;font:700 12.5px/1.4 Inter,system-ui}',
    '#lotPro .lp-side{background:none;border:0;padding:4px 6px;font:900 clamp(17px,4.8vw,21px) Inter,system-ui;cursor:pointer;text-align:left}',
    '#lotPro .lp-side.b{color:#2bf07a}#lotPro .lp-side.s{color:#ff3b3b}',
    '#lotPro .lp-warn{margin:6px 2px 0;padding:7px 10px;border-radius:10px;background:#2a1606;border:1px solid #8a5a10;color:#ffd38a;font:700 12.5px Inter,system-ui}',
    '#lotPro .lp-ana{display:grid;grid-template-columns:1fr 1fr}',
    '#lotPro .lp-ana>div{padding:10px 8px;text-align:center;border-bottom:1px solid #2a2414}',
    '#lotPro .lp-ana>div:nth-child(odd){border-right:1px solid #2a2414}',
    '#lotPro .lp-ana .k{font:600 clamp(13px,3.7vw,16px) Inter,system-ui;color:#f3ead2}',
    '#lotPro .lp-ana .big{font:900 clamp(32px,9.6vw,50px)/1.05 Inter,system-ui;margin-top:4px;letter-spacing:-.01em}',
    '#lotPro .lp-ana .mid{font:900 clamp(25px,7.4vw,38px)/1.1 Inter,system-ui;margin-top:4px}',
    '#lotPro .lp-ana .bal{font:900 clamp(22px,6.4vw,32px)/1.1 Inter,system-ui;margin-top:4px;color:#fff}',
    '#lotPro .lp-ana .ng{font:700 clamp(14px,4vw,18px) Inter,system-ui;color:#f3ead2;margin-top:2px}',
    '#lotPro .gold{background:linear-gradient(180deg,#fff6c4,#f2c94c 55%,#c08a14);-webkit-background-clip:text;background-clip:text;color:transparent}',
    '#lotPro .grn{color:#2bf07a;text-shadow:0 0 14px rgba(43,240,122,.35)}#lotPro .red{color:#ff3b3b;text-shadow:0 0 14px rgba(255,59,59,.3)}',
    '#lotPro .lp-ana .sm{font:600 11.5px Inter,system-ui;color:#bdb39a;margin-top:3px}',
    '#lotPro .lp-chips{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:8px}',
    '#lotPro .lp-chip{padding:6px 4px;border-radius:10px;background:#0d0c08;border:1px solid #2a2414;text-align:center}',
    '#lotPro .lp-chip i{display:block;font:700 10px Inter,system-ui;color:#a99f86;font-style:normal;letter-spacing:.03em}',
    '#lotPro .lp-chip b{display:block;font:800 13.5px Inter,system-ui;color:#fff;margin-top:2px}',
    '#lotPro .lp-why{padding:18px 12px;text-align:center;color:#d8cfb6;font:600 14px Inter,system-ui}',
    '#lotPro .lp-again{display:flex;width:100%;align-items:center;justify-content:center;gap:14px;padding:15px 10px;border-radius:16px;border:0;background:linear-gradient(180deg,#ffe48a 0%,#f2c94c 45%,#cf9a1e 100%);box-shadow:0 0 22px rgba(242,201,76,.38),inset 0 2px 0 rgba(255,255,255,.5);color:#0b0b0b;font:900 clamp(19px,5.4vw,25px) Inter,system-ui;cursor:pointer}',
    '#lotPro .lp-again svg{width:34px;height:34px}',
    '#lotPro .lp-foot{margin-top:12px;padding:10px 4px 2px;border-top:1px solid rgba(201,154,43,.4);text-align:center;font:800 clamp(9.5px,2.7vw,13px) Inter,system-ui;letter-spacing:.18em;color:#f2c94c}',
    '#lotPro .lp-f{display:grid;grid-template-columns:1fr 1fr;gap:9px}',
    '#lotPro .lp-f label{display:flex;flex-direction:column;gap:5px;font:700 12px Inter,system-ui;color:#cfc5aa;letter-spacing:.02em}',
    '#lotPro .lp-f label.w{grid-column:1/-1}',
    '#lotPro .lp-f input,#lotPro .lp-f select{width:100%;padding:11px 11px;border-radius:11px;border:1.4px solid #3a3220;background:#0b0a07;color:#fff;font:800 16px Inter,system-ui;outline:none}',
    '#lotPro .lp-f input:focus,#lotPro .lp-f select:focus{border-color:#f2c94c}',
    '#lotPro .lp-seg{display:flex;gap:6px}',
    '#lotPro .lp-seg button{flex:1;padding:11px 6px;border-radius:11px;border:1.4px solid #3a3220;background:#0b0a07;color:#d8cfb6;font:900 15px Inter,system-ui;cursor:pointer}',
    '#lotPro .lp-seg button.on.b{background:#0d2a17;border-color:#2bf07a;color:#2bf07a}#lotPro .lp-seg button.on.s{background:#2a0d0d;border-color:#ff3b3b;color:#ff5c5c}#lotPro .lp-seg button.on.g{background:#2a2006;border-color:#f2c94c;color:#ffe08a}',
    '#lotPro .lp-live{padding:0 12px;border-radius:11px;border:1.4px solid #2bf07a;background:#07170d;color:#7dffb4;font:900 12px Inter,system-ui;cursor:pointer}',
    '#lotPro .lp-inl{display:flex;gap:6px}#lotPro .lp-inl input{flex:1}',
    '#lotPro .lp-kpis{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
    '#lotPro .lp-kpi{padding:10px;border-radius:12px;background:#0b0a07;border:1px solid #2a2414}',
    '#lotPro .lp-kpi i{display:block;font:700 11px Inter,system-ui;color:#a99f86;font-style:normal}',
    '#lotPro .lp-kpi b{display:block;font:900 20px Inter,system-ui;margin-top:3px;color:#fff}',
    '#lotPro .lp-kpi span{display:block;font:600 11.5px Inter,system-ui;color:#cfc5aa;margin-top:2px}',
    '#lotPro table.lp-t{width:100%;border-collapse:collapse;font:600 13px Inter,system-ui}',
    '#lotPro .lp-t th{font:800 11px Inter,system-ui;color:#f2c94c;text-align:right;padding:7px 5px;border-bottom:1px solid #3a3220;letter-spacing:.03em}',
    '#lotPro .lp-t td{text-align:right;padding:7px 5px;border-bottom:1px solid #1d1a12;color:#f3ead2}',
    '#lotPro .lp-t th:first-child,#lotPro .lp-t td:first-child{text-align:left}',
    '#lotPro .lp-t tr.on td{background:rgba(242,201,76,.08);color:#ffe08a;font-weight:900}',
    '#lotPro .lp-sw{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px;border-radius:11px;border:1.4px solid #3a3220;background:#0b0a07;font:700 14px Inter,system-ui;color:#f3ead2;grid-column:1/-1;cursor:pointer}',
    '#lotPro .lp-sw i{width:46px;height:26px;border-radius:99px;background:#333;position:relative;flex:none}#lotPro .lp-sw i:after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#bbb;transition:.2s}',
    '#lotPro .lp-sw.on i{background:#1f7a43}#lotPro .lp-sw.on i:after{left:23px;background:#2bf07a}',
    '#lotPro .lp-note{font:600 12px/1.45 Inter,system-ui;color:#b9af95;padding:2px 2px 0}',
    '#lotPro .lp-btn2{padding:11px 14px;border-radius:11px;border:1.4px solid #f2c94c;background:#1a1405;color:#ffe08a;font:900 14px Inter,system-ui;cursor:pointer}'
  ].join('\n');

  /* ───────── demo chart (before a screenshot is loaded) */
  function demoChart() {
    var c = [], x = 10, y = 150, i, seed = 7; function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (i = 0; i < 46; i++) { var up = i > 18 ? rnd() > 0.32 : rnd() > 0.55, o = y, cl = y + (up ? -1 : 1) * (4 + rnd() * 12); var hi = Math.min(o, cl) - rnd() * 7, lo = Math.max(o, cl) + rnd() * 7; c.push('<line x1="' + (x + 3) + '" x2="' + (x + 3) + '" y1="' + hi.toFixed(1) + '" y2="' + lo.toFixed(1) + '" stroke="' + (up ? '#22c55e' : '#ef4444') + '"/><rect x="' + x + '" y="' + Math.min(o, cl).toFixed(1) + '" width="6" height="' + Math.max(1.5, Math.abs(cl - o)).toFixed(1) + '" fill="' + (up ? '#22c55e' : '#ef4444') + '"/>'); y = Math.max(40, Math.min(200, cl)); x += 8; }
    var g = ''; for (i = 1; i < 6; i++) g += '<line x1="0" x2="400" y1="' + i * 46 + '" y2="' + i * 46 + '" stroke="#152030"/>';
    return '<svg class="demo" viewBox="0 0 400 276" preserveAspectRatio="none">' + g + c.join('') +
      '<line x1="0" x2="330" y1="62" y2="62" stroke="#22c55e" stroke-width="2"/><rect x="330" y="52" width="70" height="20" fill="#22c55e"/><text x="365" y="66" text-anchor="middle" font-size="11" font-weight="800" fill="#04140a">TP</text>' +
      '<line x1="0" x2="330" y1="150" y2="150" stroke="#3b82f6" stroke-width="2"/><rect x="330" y="140" width="70" height="20" fill="#3b82f6"/><text x="365" y="154" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">Entry</text>' +
      '<line x1="0" x2="330" y1="214" y2="214" stroke="#ef4444" stroke-width="2"/><rect x="330" y="204" width="70" height="20" fill="#ef4444"/><text x="365" y="218" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">SL</text>' +
      '<text x="12" y="22" font-size="14" font-weight="700" fill="#e5e7eb">YOUR CHART HERE ▾</text></svg>';
  }

  /* ───────── views */
  var TABS = [['t98', '98 Target', 'crown'], ['scan', 'AI Scanner', 'scan'], ['calc', 'Lot Size Calc', 'calc'], ['risk', 'Risk Manager', 'risk'], ['pl', 'Profit/Loss', 'pl'], ['set', 'Settings', 'gear']];
  function head() {
    return '<div class="lp-head"><img class="lp-lion" src="lotpro-lion.png" alt=""><div class="lp-ttl">' + I.crown.replace('<svg', '<svg class="lp-crown"') +
      '<div class="lp-brand">SENTINEL FX</div><div class="lp-sub">AI TRADING SCANNER &amp; LOT SIZE CALCULATOR</div><div class="lp-tag">Upload • Scan • Calculate • Trade Smart</div></div>' +
      '<div class="lp-script">Trade Like a Pro!</div></div>' +
      '<div class="lp-tabs">' + TABS.map(function (t) { return '<button class="lp-tab' + (ST.tab === t[0] ? ' on' : '') + '" data-lpt="' + t[0] + '">' + I[t[2]] + t[1] + '</button>'; }).join('') + '</div>';
  }
  function pan(n, title, body, id) { return '<div class="lp-pan"' + (id ? ' id="' + id + '"' : '') + '><div class="lp-ph"><span class="lp-n">' + n + '</span>' + title + '</div><div class="lp-pb">' + body + '</div></div>'; }

  function shotHTML() {
    var tf = (T.tf || '').toUpperCase();
    return '<div class="lp-shot" id="lpShot">' + (ST.img ? '<img src="' + ST.img + '" alt="screenshot">' : demoChart()) +
      (ST.scanning ? '<div class="lp-scanline"></div><div class="lp-scanmsg">🤖 AI scanning your chart…</div>' : '') + '</div>' +
      '<div class="lp-tfs">' + ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1'].map(function (x) { return '<span class="' + (x === tf ? 'on' : '') + '">' + x + '</span>'; }).join('') + '</div>' +
      '<button class="lp-up" data-lpup="1"><div class="t">' + I.img + 'Tap to Upload</div><div class="s" data-lpcam="1">' + I.cam + 'or Take Screenshot</div></button>' +
      '<input type="file" accept="image/*" hidden id="lpFile"><input type="file" accept="image/*" capture="environment" hidden id="lpCam">';
  }
  function resultsHTML() {
    var st = ST.scanning ? '<div class="lp-okb wait">' + I.ok + '<div><b>Scanning…</b><span>Reading pair, entry, SL and TP</span></div></div>'
      : ST.scanErr ? '<div class="lp-okb err">' + I.slI + '<div><b>Could not read it</b><span>' + esc(ST.scanErr) + '</span></div></div>'
      : ST.scanned ? '<div class="lp-okb">' + I.ok + '<div><b>Screenshot Scanned Successfully!</b><span>Trade Details Captured Below:</span></div></div>'
      : '<div class="lp-okb wait">' + I.ok + '<div><b>Waiting for your screenshot</b><span>Upload a chart — or type the trade below</span></div></div>';
    var sd = T.side === 'SELL';
    function row(icon, k, html) { return '<div class="lp-row">' + icon + '<div class="k">' + k + '</div><div>' + html + '</div></div>'; }
    function inp(f, ph) { var au = (ST.auto || []).indexOf(f) >= 0, miss = ST.scanned && T[f] == null && (f === 'sl' || f === 'tp'); return '<div class="lp-iw">' + '<input class="lp-in' + (au ? ' au' : '') + (miss ? ' miss' : '') + '" data-lpf="' + f + '" inputmode="decimal" autocomplete="off" placeholder="' + (miss ? 'tap to type' : (ph || '—')) + '" value="' + (T[f] == null ? '' : esc(fp(T[f]))) + '">' + (au ? '<span class="lp-ai">AI</span>' : '') + '</div>'; }
    return st +
      row(I.bars, 'Currency Pair:', '<input class="lp-in" data-lpf="sym" autocomplete="off" autocapitalize="characters" spellcheck="false" list="lpSyms" value="' + esc(T.sym || '') + '">') +
      row(sd ? I.dn : I.up, 'Trade Direction:', '<div class="lp-iw"><button class="lp-side ' + (sd ? 's' : 'b') + '" data-lpside="1">' + (sd ? 'SELL' : 'BUY') + '</button>' + ((ST.auto || []).indexOf('side') >= 0 ? '<span class="lp-ai">AI</span>' : '') + '</div>') +
      row(I.tgt, 'Entry Price:', inp('entry')) + row(I.slI, 'Stop Loss (SL):', inp('sl')) + row(I.tpI, 'Take Profit (TP):', inp('tp')) +
      (T.tp2 != null || ST.tab === 'calc' ? row(I.tpI, 'TP2:', inp('tp2', 'optional')) : '') +
      row(I.coins, 'Spread (≈):', '<input class="lp-in" data-lpf="spread" inputmode="decimal" autocomplete="off" placeholder="' + fp(spreadOf()) + '" value="' + (T.spread == null ? '' : esc(T.spread)) + '">') +
      ((ST.auto || []).length ? '<div class="lp-auto"><span class="lp-ai">AI</span> ' + (ST.auto.indexOf('sl') >= 0 ? 'No SL' : ST.auto.indexOf('tp') >= 0 ? 'No TP' : 'No direction') + ' on your picture — John set ' + ST.auto.map(function (x) { return x === 'side' ? 'direction' : x.toUpperCase(); }).join(' · ') + ' from the ' + esc(ST.autoSrc || 'chart') + '. Tap to change.</div>' : '') +
      (ST.scanned && T.sl == null ? '<div class="lp-warn">⚠️ No stop loss on the picture — tap Stop Loss and type it.</div>' : '') +
      (ST.warn ? '<div class="lp-warn">⚠️ ' + esc(ST.warn) + '</div>' : '');
  }
  /* v2.3.04 TRADE MAP — the owner's chosen look for the scan result */
  function fpc(v) { if (v == null || !isFinite(v)) return '—'; var d = pdp(); return (+v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function mapHTML(r) {
    var buy = r.d === 1, H = 460, pad = 46, MIN = 84;
    var lv = [{ k: 'sl', p: r.sl }, { k: 'en', p: r.e }];
    if (r.tp) lv.push({ k: 'tp', p: r.tp });
    if (r.tp2 && r.profit2 != null) lv.push({ k: 'tp2', p: r.tp2 });
    lv.sort(function (a, b) { return b.p - a.p; });                  /* top = highest price */
    var segs = [], tot = 0, i; for (i = 0; i < lv.length - 1; i++) { var dd = Math.abs(lv[i].p - lv[i + 1].p); segs.push(dd); tot += dd; }
    var avail = H - 2 * pad, hs = segs.map(function (d) { return Math.max(MIN, avail * d / (tot || 1)); }), hsum = hs.reduce(function (a, b) { return a + b; }, 0);
    var big = hs.reduce(function (m, h, j) { return h > hs[m] ? j : m; }, 0); hs[big] -= (hsum - avail); if (hs[big] < MIN) hs[big] = MIN;
    var y = pad; lv[0].y = y; for (i = 0; i < hs.length; i++) { y += hs[i]; lv[i + 1].y = y; }
    H = Math.max(H, y + pad);
    var by = {}; lv.forEach(function (o) { by[o.k] = o; });
    var u = r.sp.unit.toUpperCase(), html = '';
    /* zones */
    function zone(a, b, cls) { if (!a || !b) return ''; var t = Math.min(a.y, b.y), h = Math.abs(a.y - b.y); return '<div class="lpm-z ' + cls + (a.y < b.y ? ' dn' : ' up') + '" style="top:' + t + 'px;height:' + h + 'px"></div>'; }
    html += zone(by.en, by.sl, 'loss') + zone(by.en, by.tp, 'win') + zone(by.tp, by.tp2, 'win2');
    /* distance labels in the middle of each zone */
    function dist(a, b, txt, cls) { if (!a || !b) return ''; return '<div class="lpm-d ' + cls + '" style="top:' + ((a.y + b.y) / 2) + 'px">' + txt + '</div>'; }
    html += dist(by.en, by.tp, (buy ? '▲ +' : '▼ +') + n2(r.tpPips, 1) + ' ' + u, 'g') + dist(by.en, by.sl, (buy ? '▼ −' : '▲ −') + n2(r.slPips, 1) + ' ' + u, 'r') + dist(by.tp, by.tp2, '+' + n2(r.tp2Pips, 1) + ' ' + u, 'g');
    /* lines + price tags */
    lv.forEach(function (o) { html += '<div class="lpm-ln ' + o.k + '" style="top:' + o.y + 'px"></div><div class="lpm-px ' + o.k + '" style="top:' + o.y + 'px">' + fpc(o.p) + '</div>'; });
    /* pills, kept apart so they never overlap */
    var pills = lv.map(function (o) {
      var body = o.k === 'tp' ? '<i>TAKE PROFIT' + (r.tp2 ? ' 1' : '') + '</i><b>' + usd(r.profit, true) + '</b><span>' + naira(r.profit, true) + '</span>'
        : o.k === 'tp2' ? '<i>TAKE PROFIT 2</i><b>' + usd(r.profit2, true) + '</b><span>' + naira(r.profit2, true) + '</span>'
        : o.k === 'sl' ? '<i>STOP LOSS</i><b>' + usd(-r.loss, true) + '</b><span>' + naira(-r.loss, true) + '</span>'
        : '<i>ENTRY · RISK ' + n2(r.actPct) + '%</i><b>' + lotTxt(r.lots) + ' LOT</b>';
      return { k: o.k, y: o.y, body: body };
    });
    var G = 82; for (i = 1; i < pills.length; i++) if (pills[i].y - pills[i - 1].y < G) pills[i].y = pills[i - 1].y + G;
    var lim = H - 40; if (pills[pills.length - 1].y > lim) { pills[pills.length - 1].y = lim; for (i = pills.length - 2; i >= 0; i--) if (pills[i + 1].y - pills[i].y < G) pills[i].y = pills[i + 1].y - G; }
    pills.forEach(function (p) { if (p.y < 40) p.y = 40; html += '<div class="lpm-pill ' + p.k + '" style="top:' + p.y + 'px">' + p.body + '</div>'; });
    var over = r.actPct > (+C.risk || 1) + 1e-9;
    return '<div class="lpm">' +
      '<div class="lpm-hd"><div class="lpm-sym">' + esc(norm(T.sym)) + '<em class="' + (buy ? 'b' : 's') + '">' + (buy ? '▲ BUY' : '▼ SELL') + '</em></div><div class="lpm-lot">' + lotTxt(r.lots) + ' LOT</div></div>' +
      '<div class="lpm-map" style="height:' + H + 'px"><div class="lpm-grid"></div>' + html + '</div>' +
      '<div class="lpm-ft">' +
        '<div><i>RISK</i><b class="' + (over ? 'r' : 'g') + '">' + n2(r.actPct) + '%</b><small>' + (over ? 'over your ' + n2(+C.risk || 1) + '%' : 'limit ' + n2(+C.risk || 1) + '%') + '</small></div>' +
        '<div><i>R : R</i><b class="au">' + (r.rr != null ? '1 : ' + n2(r.rr) : '—') + '</b><small>' + (r.rr != null ? (r.rr >= 1 ? 'good' : 'SL ' + n2(1 / r.rr, 1) + '× TP') : 'add a TP') + '</small></div>' +
        '<div><i>PER ' + (r.sp.unit === 'pips' ? 'PIP' : 'POINT') + '</i><b>' + usd(r.pipVal * r.lots) + '</b><small>' + naira(r.pipVal * r.lots) + '</small></div>' +
      '</div>' +
      sprHTML(r) +
      '<div class="lpm-bal"><div><i>ACCOUNT $</i><b>' + usd(B()) + '</b></div><div><i>ACCOUNT ₦</i><b>' + naira(B()) + '</b></div></div>' +
      '</div>';
  }
  function sprHTML(r) {
    if (!(r.spr0 > 0)) return '';
    var buy = r.d === 1, msg = r.inFill
      ? (buy ? 'You BUY at the ask <b>' + fpc(T.ask) + '</b>, not the sell price ' + fpc(T.bid) : 'You SELL at the bid <b>' + fpc(T.bid) + '</b>, not the buy price ' + fpc(T.ask)) + ' — the spread is already inside your entry. SL and TP are counted from ' + fpc(r.e) + '.'
      : C.incSpread ? 'Added to your stop loss and taken from your take profit.' : 'Not counted (switched off in Settings).';
    return '<div class="lpm-spr"><div class="h"><i>SPREAD</i><b>' + fpc(r.spr0) + '</b><span>= ' + usd(r.sprUSD) + ' · ' + naira(r.sprUSD) + '</span><em class="' + (r.inFill ? 'ok' : '') + '">' + (r.inFill ? '✓ PAID AT ENTRY' : C.incSpread ? '+ COUNTED' : 'OFF') + '</em></div><div class="m">' + msg + '</div></div>';
  }
  function myLot() { return ST.myLot > 0 ? ST.myLot : (ST.tLots > 0 ? ST.tLots : (+C.myLot || 0.01)); }
  function anaHTML() {
    var own = ST.tab === 'scan', r = own ? calc(T, null, myLot()) : calc();
    if (!r.ok) return '<div class="lp-why">🧮 ' + esc(r.why) + '</div>' + balRow();
    if (own) return mapHTML(r);
    return '<div class="lp-ana">' +
      '<div><div class="k">' + (own ? 'Your Lot Size' : 'Lot Size (Recommended)') + '</div><div class="big gold">' + lotTxt(r.lots) + ' LOT</div>' + (own ? '<div class="sm">' + n2(r.units, r.units < 10 ? 2 : 0) + (r.sp.cls === 'crypto' ? ' coins' : r.sp.cls === 'metals' ? ' oz' : ' units') + (ST.tLots > 0 && !(ST.myLot > 0) ? ' · from your ticket' : '') + '</div>' : '') + (own ? '' : r.minHit ? '<div class="sm" style="color:#ffb45c">min lot — risks ' + n2(r.actPct) + '%</div>' : '<div class="sm">' + n2(r.units, r.units < 10 ? 2 : 0) + (r.sp.cls === 'crypto' ? ' coins' : r.sp.cls === 'metals' ? ' oz' : ' units') + '</div>') + '</div>' +
      (own ? '<div><div class="k">Risk Percentage</div><div class="big ' + (r.actPct > (+C.risk || 1) + 1e-9 ? 'red' : 'grn') + '">' + n2(r.actPct) + '%</div><div class="sm">of ' + usd(B()) + ' · ' + naira(B()) + '</div></div>'
        : '<div><div class="k">Risk Percentage</div><div class="big grn">' + n2(r.riskPct) + '%</div><div class="sm">real ' + n2(r.actPct) + '% after rounding</div></div>') +
      '<div><div class="k">Potential Profit</div><div class="mid grn">' + (r.profit != null ? M1(r.profit, true) : '—') + '</div><div class="ng">' + (r.profit != null ? '≈ ' + M2(r.profit) : 'add a TP') + '</div>' + (r.profit2 != null ? '<div class="sm">TP2 ' + usd(r.profit2, true) + ' · ' + naira(r.profit2) + '</div>' : '') + '</div>' +
      '<div><div class="k">Potential Loss</div><div class="mid red">' + M1(-r.loss, true) + '</div><div class="ng">≈ ' + M2(r.loss) + '</div></div>' +
      '</div>' + balRow() +
      (!own && ST.tLots > 0 ? (function () { var tl = ST.tLots, lossT = tl * r.lossPerLot, prT = r.profit != null && r.lots > 0 ? r.profit / r.lots * tl : null; return '<div class="lp-tl">Your ticket: <b>' + lotTxt(tl) + ' lot</b> → loses <b class="red">' + M1(lossT) + '</b> <span class="red">(' + M2(lossT) + ')</span> (' + n2(lossT / (B() || 1) * 100) + '%)' + ' · fits ' + n2(+C.risk || 1) + '% risk on a <b>' + M1(lossT / ((+C.risk || 1) / 100)) + '</b> account' + (prT != null ? ' · wins <b class="grn">' + M1(prT) + '</b> <span class="grn">(' + M2(prT) + ')</span>' : '') + '</div>'; })() : '') +
      (r.rr != null && r.rr < 1 ? '<div class="lp-warn" style="margin:8px">⚠️ Your stop loss is ' + n2(1 / r.rr, 1) + '× bigger than your take profit (R:R 1 : ' + n2(r.rr) + ').</div>' : '') +
      '<div class="lp-chips"><div class="lp-chip"><i>R : R</i><b>' + (r.rr != null ? '1 : ' + n2(r.rr) : '—') + '</b></div><div class="lp-chip"><i>SL ' + r.sp.unit.toUpperCase() + '</i><b>' + n2(r.slPips, 1) + '</b></div><div class="lp-chip"><i>TP ' + r.sp.unit.toUpperCase() + '</i><b>' + (r.tpPips != null ? n2(r.tpPips, 1) : '—') + '</b></div><div class="lp-chip"><i>$ / ' + (r.sp.unit === 'pips' ? 'PIP' : 'PT') + '</i><b>' + usd(r.pipVal * r.lots) + '<small style="display:block;font-size:11px;color:#ffe9a8">' + naira(r.pipVal * r.lots) + '</small></b></div></div>';
  }
  function acctBar() {
    return '<div class="lp-acct">' + balInput('BALANCE') + '</div><div class="lp-acct">' + '<label>YOUR LOT<input data-lplot="1" inputmode="decimal" value="' + esc(myLot()) + '"></label><label>RISK %<input data-lpc="risk" inputmode="decimal" value="' + esc(C.risk) + '"></label></div>';
  }
  function balRow() { return '<div class="lp-ana" style="border-top:1px solid #2a2414"><div style="border-bottom:0"><div class="k">Account Balance (USD)</div><div class="bal">' + usd(B()) + '</div></div><div style="border-bottom:0"><div class="k">Account Balance (NGN)</div><div class="bal">' + naira(B()) + '</div></div></div>'; }
  function featHTML() {
    return '<div class="lp-feat"><div>' + I.ok + 'Automatically reads TP, SL &amp; Pair</div><div>' + I.ok + 'Calculates Lot Size &amp; P/L</div><div>' + I.ok + 'Shows Results in USD &amp; NGN</div></div>' +
      '<div class="lp-badges"><div class="lp-acc">' + I.shield + '<div><b>100% Accurate</b><b>AI Powered</b></div></div><div class="lp-smart">Smarter Analysis.<br>Better Trading.</div></div>';
  }
  function datalist() { var L = ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD', 'EURGBP', 'EURJPY', 'GBPJPY', 'AUDJPY', 'XAUUSD', 'XAGUSD', 'USOIL', 'UKOIL', 'BTCUSD', 'ETHUSD', 'SOLUSD', 'US30', 'NAS100', 'US500', 'GER40', 'UK100', 'JP225', 'V75', 'V100', 'BOOM1000', 'CRASH1000']; return '<datalist id="lpSyms">' + L.map(function (s) { return '<option value="' + s + '">'; }).join('') + '</datalist>'; }

  function viewScan() {
    return '<div class="lp-grid"><div class="lp-col">' + pan(1, 'Upload Your Trading Screenshot', shotHTML()) + featHTML() + '</div>' +
      '<div class="lp-col">' + pan(2, 'Scan Results', '<div id="lpRes">' + resultsHTML() + '</div>') + pan(3, 'Your Trade Analysis', acctBar() + '<div id="lpAna" style="margin:-10px">' + anaHTML() + '</div>') +
      pan(4, 'Risk Overview', '<div class="lpKpi">' + kpiHTML() + '</div>') + pan(5, 'Risk Ladder · This Setup', '<div class="lpLad">' + ladderHTML() + '</div>') +
      '<button class="lp-again" data-lpup="1">' + I.ref + (ST.scanned ? 'Scan Another Image' : 'Scan an Image') + '</button></div></div>';
  }
  function viewCalc() {
    var sd = T.side === 'SELL';
    var f = '<div class="lp-f"><label class="w">PAIR / SYMBOL<input data-lpf="sym" list="lpSyms" autocapitalize="characters" spellcheck="false" value="' + esc(T.sym || '') + '"></label>' +
      '<div class="lp-seg" style="grid-column:1/-1"><button class="b' + (!sd ? ' on' : '') + '" data-lpset="BUY">▲ BUY</button><button class="s' + (sd ? ' on' : '') + '" data-lpset="SELL">▼ SELL</button></div>' +
      '<label class="w">ENTRY PRICE<div class="lp-inl"><input data-lpf="entry" inputmode="decimal" value="' + (T.entry == null ? '' : esc(T.entry)) + '" placeholder="price"><button class="lp-live" data-lplive="1">● LIVE</button></div></label>' +
      '<label>STOP LOSS<input data-lpf="sl" inputmode="decimal" value="' + (T.sl == null ? '' : esc(T.sl)) + '" placeholder="price"></label>' +
      '<label>…OR SL IN ' + spec(T.sym).unit.toUpperCase() + '<input data-lpslp="1" inputmode="decimal" placeholder="e.g. 30"></label>' +
      '<label>TAKE PROFIT 1<input data-lpf="tp" inputmode="decimal" value="' + (T.tp == null ? '' : esc(T.tp)) + '" placeholder="price"></label>' +
      '<label>TAKE PROFIT 2<input data-lpf="tp2" inputmode="decimal" value="' + (T.tp2 == null ? '' : esc(T.tp2)) + '" placeholder="optional"></label>' +
      '<label class="w">SPREAD (price units · blank = live)<input data-lpf="spread" inputmode="decimal" value="' + (T.spread == null ? '' : esc(T.spread)) + '" placeholder="' + fp(spreadOf()) + '"></label></div>';
    var rk = '<div class="lp-f"><div class="lp-seg" style="grid-column:1/-1"><button class="g' + (C.mode !== 'usd' ? ' on' : '') + '" data-lpmode="pct">RISK %</button><button class="g' + (C.mode === 'usd' ? ' on' : '') + '" data-lpmode="usd">FIXED $</button></div>' +
      (C.mode === 'usd' ? '<label>RISK IN $<input data-lpc="riskUsd" inputmode="decimal" value="' + esc(C.riskUsd) + '"></label>' : '<label>RISK % PER TRADE<input data-lpc="risk" inputmode="decimal" value="' + esc(C.risk) + '"></label>') +
      balInput('ACCOUNT BALANCE') + '</div>';
    return '<div class="lp-grid"><div class="lp-col">' + pan(1, 'Trade Setup', f) + pan(2, 'Your Risk', rk) + '</div><div class="lp-col">' + pan(3, 'Your Trade Analysis', '<div id="lpAna" style="margin:-10px">' + anaHTML() + '</div>') + detailHTML() + '</div></div>';
  }
  function detailHTML() {
    var r = calc(); if (!r.ok) return '';
    return pan('i', 'Full Breakdown', '<div id="lpDet"><table class="lp-t"><tr><td>Exact lots (before rounding)</td><td>' + n2(r.raw, 4) + '</td></tr><tr><td>Loss per 1.00 lot at SL</td><td>' + usd(r.lossPerLot) + '</td></tr><tr><td>Value of 1 ' + r.sp.unit.replace(/s$/, '') + ' (1.00 lot)</td><td>' + usd(r.pipVal) + '</td></tr><tr><td>Contract size</td><td>' + n2(r.sp.contract, 0) + '</td></tr><tr><td>Spread counted</td><td>' + fp(r.spr) + '</td></tr><tr><td>' + r.sp.quote + ' → USD</td><td>' + n2(r.conv, 6) + '</td></tr><tr><td>Position value</td><td>' + usd(r.notional) + '</td></tr><tr><td>Margin needed (1:' + (+C.lev || 100) + ')</td><td>' + usd(r.margin) + '</td></tr>' + (r.rr2 != null ? '<tr><td>R:R to TP2</td><td>1 : ' + n2(r.rr2) + '</td></tr>' : '') + '</table></div>');
  }
  function kpiHTML() {
    var bal = B(), rp = +C.risk || 1, riskUSD = bal * rp / 100, dl = bal * (+C.dayLoss || 0) / 100, dd = bal * (+C.maxDD || 0) / 100, mo = riskUSD * (+C.maxOpen || 1);
    return '<div class="lp-kpis"><div class="lp-kpi"><i>RISK PER TRADE</i><b class="gold">' + M1(riskUSD) + '</b><em>' + M2(riskUSD) + '</em><span>' + n2(rp) + '% of the account</span></div>' +
      '<div class="lp-kpi"><i>DAILY LOSS LIMIT</i><b class="red">' + M1(dl) + '</b><em>' + M2(dl) + '</em><span>' + (riskUSD > 0 ? Math.floor(dl / riskUSD + 1e-9) : 0) + ' full losses allowed today</span></div>' +
      '<div class="lp-kpi"><i>MAX DRAWDOWN</i><b class="red">' + M1(dd) + '</b><em>' + M2(dd) + '</em><span>' + (riskUSD > 0 ? Math.floor(dd / riskUSD + 1e-9) : 0) + ' losses in a row to the limit</span></div>' +
      '<div class="lp-kpi"><i>OPEN RISK AT MAX TRADES</i><b>' + M1(mo) + '</b><em>' + M2(mo) + '</em><span>' + n2(rp * (+C.maxOpen || 1)) + '% of the account</span></div></div>';
  }
  function ladderHTML() {
    var rp = +C.risk || 1, base = calc(), lad = '';
    if (!base.ok) return '<div class="lp-why">Scan or type a trade first — ' + esc(base.why) + '</div>';
    var L = [0.25, 0.5, 1, 2, 3, 5]; if (L.indexOf(rp) < 0) { L.push(rp); L.sort(function (x, y) { return x - y; }); }
    L.forEach(function (p) { var r = calc(T, p); lad += '<tr' + (Math.abs(p - rp) < 1e-9 ? ' class="on"' : '') + '><td>' + p + '%</td><td>' + lotTxt(r.lots) + '</td><td class="r">' + M1(-r.loss, true) + '<small>' + M2(-r.loss, true) + '</small></td><td class="g">' + (r.profit != null ? M1(r.profit, true) + '<small>' + M2(r.profit, true) + '</small>' : '—') + '</td></tr>'; });
    return '<div class="lp-note" style="margin-bottom:6px">' + esc(norm(T.sym)) + ' ' + T.side + ' · entry ' + fp(T.entry) + ' · SL ' + fp(T.sl) + (T.tp ? ' · TP ' + fp(T.tp) : '') + '</div><table class="lp-t lp-lad"><tr><th>RISK</th><th>LOTS</th><th>AT SL</th><th>AT TP1</th></tr>' + lad + '</table>';
  }
  function viewRisk() {
    var bal = B(), rp = +C.risk || 1;
    var f = ccySeg() + '<div class="lp-f">' + balInput('BALANCE') + '<label>RISK % / TRADE<input data-lpc="risk" inputmode="decimal" value="' + esc(C.risk) + '"></label>' +
      '<label>DAILY LOSS LIMIT %<input data-lpc="dayLoss" inputmode="decimal" value="' + esc(C.dayLoss) + '"></label><label>MAX DRAWDOWN %<input data-lpc="maxDD" inputmode="decimal" value="' + esc(C.maxDD) + '"></label>' +
      '<label class="w">MAX OPEN TRADES<input data-lpc="maxOpen" inputmode="numeric" value="' + esc(C.maxOpen) + '"></label></div>';
    var rows = '', b = bal; for (var i = 1; i <= 10; i++) { b = b * (1 - rp / 100); var ddp = (1 - b / bal) * 100; rows += '<tr' + (ddp >= (+C.maxDD || 1e9) ? ' style="color:#ff8a8a"' : '') + '><td>' + i + ' loss' + (i > 1 ? 'es' : '') + '</td><td>' + usd(b) + '<small>' + naira(b) + '</small></td><td>-' + n2(ddp) + '%</td><td>+' + n2(bal / b * 100 - 100) + '%</td></tr>'; }
    var streak = '<table class="lp-t lp-lad"><tr><th>STREAK</th><th>BALANCE</th><th>DRAWDOWN</th><th>TO RECOVER</th></tr>' + rows + '</table>';
    return '<div class="lp-grid"><div class="lp-col">' + pan(1, 'Your Limits', f) + pan(2, 'Risk Overview', '<div class="lpKpi">' + kpiHTML() + '</div>') + '</div><div class="lp-col">' + pan(3, 'Risk Ladder · This Setup', '<div class="lpLad">' + ladderHTML() + '</div>') + pan(4, 'Losing Streak Test', streak) + '</div></div>';
  }
  function viewPL() {
    var r = calc(), lots = ST.pl.lots != null ? ST.pl.lots : (r.ok ? r.lots : 0.1), exit = ST.pl.exit;
    var f = '<div class="lp-f"><label class="w">PAIR / SYMBOL<input data-lpf="sym" list="lpSyms" value="' + esc(T.sym || '') + '"></label>' +
      '<div class="lp-seg" style="grid-column:1/-1"><button class="b' + (T.side !== 'SELL' ? ' on' : '') + '" data-lpset="BUY">▲ BUY</button><button class="s' + (T.side === 'SELL' ? ' on' : '') + '" data-lpset="SELL">▼ SELL</button></div>' +
      '<label>LOTS<input data-lppl="lots" inputmode="decimal" value="' + esc(lots) + '"></label><label>ENTRY<input data-lpf="entry" inputmode="decimal" value="' + (T.entry == null ? '' : esc(T.entry)) + '"></label>' +
      '<label class="w">CLOSE / EXIT PRICE<div class="lp-inl"><input data-lppl="exit" inputmode="decimal" value="' + (exit == null ? '' : esc(exit)) + '" placeholder="price you close at"><button class="lp-live" data-lpexit="1">● LIVE</button></div></label></div>';
    return '<div class="lp-grid"><div class="lp-col">' + pan(1, 'Trade', f) + '</div><div class="lp-col">' + pan(2, 'Profit / Loss', '<div id="lpPL">' + plHTML(lots, exit) + '</div>') + '</div></div>';
  }
  function plHTML(lots, exit) {
    var x = exit > 0 ? plAt(T, +lots, +exit) : null, out = '';
    if (x) out += '<div class="lp-ana" style="margin:-10px -10px 8px"><div><div class="k">At ' + fp(exit) + '</div><div class="mid ' + (x.usd >= 0 ? 'grn' : 'red') + '">' + usd(x.usd, true) + '</div><div class="ng">' + naira(x.usd, true) + '</div></div><div><div class="k">' + x.sp.unit.toUpperCase() + '</div><div class="mid ' + (x.pips >= 0 ? 'grn' : 'red') + '">' + (x.pips >= 0 ? '+' : '') + n2(x.pips, 1) + '</div><div class="ng">' + n2(x.usd / (B() || 1) * 100) + '% of balance</div></div></div>';
    var rows = [['Stop loss', T.sl], ['Take profit 1', T.tp], ['Take profit 2', T.tp2]].filter(function (a) { return +a[1] > 0; }).map(function (a) { var y = plAt(T, +lots, +a[1]); return y ? '<tr><td>' + a[0] + ' · ' + fp(a[1]) + '</td><td style="color:' + (y.usd >= 0 ? '#2bf07a' : '#ff6b6b') + '">' + usd(y.usd, true) + '</td><td>' + naira(y.usd, true) + '</td></tr>' : ''; }).join('');
    out += rows ? '<table class="lp-t"><tr><th>LEVEL</th><th>USD</th><th>NGN</th></tr>' + rows + '</table>' : (x ? '' : '<div class="lp-why">Type the exit price — or scan a trade to see P/L at SL and TP</div>');
    var sp = spec(T.sym), conv = usdPerQuote(sp, +T.entry || 1); if (conv > 0) out += '<div class="lp-note" style="margin-top:8px">1 ' + sp.unit.replace(/s$/, '') + ' on ' + n2(+lots, 2) + ' lots = <b style="color:#ffe08a">' + usd(sp.pip * sp.contract * conv * lots) + '</b> (' + naira(sp.pip * sp.contract * conv * lots) + ')</div>';
    return out;
  }
  function viewSet() {
    function inp(k, l, w) { return '<label' + (w ? ' class="w"' : '') + '>' + l + '<input data-lpc="' + k + '" inputmode="decimal" value="' + esc(C[k]) + '"></label>'; }
    var f = '<div class="lp-f">' + ccySeg() + balInput('ACCOUNT BALANCE') + inp('risk', 'DEFAULT RISK %') +
      '<label>₦ PER $1 (0 = live)<input data-lpc="ngn" inputmode="decimal" value="' + esc(C.ngn) + '"></label><label>LIVE ₦ RATE<input disabled value="' + (ST.ngnLive ? '₦' + n2(ST.ngnLive) : '…') + '"></label>' +
      inp('step', 'LOT STEP') + inp('minLot', 'MIN LOT') + inp('maxLot', 'MAX LOT') + inp('lev', 'LEVERAGE 1:') +
      inp('comm', 'COMMISSION $ / LOT (round turn)') + inp('oil', 'OIL BARRELS / LOT') + inp('idx', 'INDEX $ PER POINT / LOT', true) +
      '<div class="lp-sw' + (C.incSpread ? ' on' : '') + '" data-lpsw="incSpread"><span>Count the spread in risk &amp; profit</span><i></i></div></div>' +
      '<div class="lp-note" style="margin-top:10px">Lots are always rounded <b>down</b> to your lot step, so a trade never risks more than you set. Contract sizes: Forex 100,000 · Gold 100 oz · Silver 5,000 oz · Oil ' + (+C.oil || 100) + ' bbl · Indices ' + (+C.idx || 1) + ' per point · Crypto 1 coin. Match these to your broker (cTrader → symbol info).</div>' +
      '<div style="display:flex;gap:8px;margin-top:10px"><button class="lp-btn2" data-lpreset="1">↺ Reset defaults</button></div>';
    return '<div class="lp-grid"><div class="lp-col">' + pan(1, 'Settings', f) + '</div></div>';
  }

  function sec() {
    var el = document.getElementById('lotPro'); if (el) return el;
    if (!document.getElementById('lpCss')) { var st = document.createElement('style'); st.id = 'lpCss'; st.textContent = CSS + '\n' + CSS98; document.head.appendChild(st); }
    el = document.createElement('section'); el.id = 'lotPro'; el.dataset.tabs = 'lotz';
    el.style.display = (typeof tab !== 'undefined' && tab === 'lotz') ? '' : 'none';
    (document.querySelector('main') || document.body).appendChild(el);
    bind(el); return el;
  }
  function render() {
    var el = sec(), body = ST.tab === 't98' ? viewT98() : ST.tab === 'calc' ? viewCalc() : ST.tab === 'risk' ? viewRisk() : ST.tab === 'pl' ? viewPL() : ST.tab === 'set' ? viewSet() : viewScan();
    el.innerHTML = '<div class="lp-wrap">' + head() + body + '<div class="lp-foot">SENTINEL FX — SCAN • CALCULATE • TRADE WITH CONFIDENCE</div></div>' + datalist();
  }
  function paint() {   // refresh numbers without touching the field being typed in
    var b98 = document.getElementById('lp98'); if (b98 && ST.tab === 't98') b98.innerHTML = t98Inner();
    var a = document.getElementById('lpAna'); if (a) a.innerHTML = anaHTML();
    var d = document.getElementById('lpDet'); if (d) { var w = document.createElement('div'); w.innerHTML = detailHTML(); var nd = w.querySelector('#lpDet'); if (nd) d.innerHTML = nd.innerHTML; }
    Array.prototype.forEach.call(document.querySelectorAll('#lotPro .lpKpi'), function (x) { x.innerHTML = kpiHTML(); });
    Array.prototype.forEach.call(document.querySelectorAll('#lotPro .lpLad'), function (x) { x.innerHTML = ladderHTML(); });
    var p = document.getElementById('lpPL'); if (p) { var r = calc(); p.innerHTML = plHTML(ST.pl.lots != null ? ST.pl.lots : (r.ok ? r.lots : 0.1), ST.pl.exit); }
  }
  var symT = null;
  function setSym(v) { T.sym = norm(v) || String(v || '').toUpperCase(); T.bid = T.ask = null; saveT(); clearTimeout(symT); symT = setTimeout(function () { loadQuote(T.sym).then(paint); }, 350); }
  function numOrNull(v) { v = String(v == null ? '' : v).replace(/,/g, '.').replace(/[^\d.\-]/g, ''); if (v === '' || v === '.' || v === '-') return null; var n = parseFloat(v); return isFinite(n) ? n : null; }

  function bind(el) {
    el.addEventListener('click', function (ev) {
      var t98 = ev.target.closest('[data-lp98n],[data-lp98m],[data-lp98r],[data-lp98use]'); if (t98 && el.contains(t98)) { if (t98.dataset.lp98m) { C.dd98m = t98.dataset.lp98m; saveC(); var bm = document.getElementById('lp98'); if (bm) bm.innerHTML = t98Inner(); } else if (t98.dataset.lp98n) { C.n98 = +t98.dataset.lp98n; saveC(); var b98 = document.getElementById('lp98'); if (b98) b98.innerHTML = t98Inner(); } else if (t98.dataset.lp98r) { loadF98(true).then(render); render(); } else if (t98.dataset.lp98use) { var P98 = plan98(), r98 = P98.rows[+t98.dataset.lp98use]; if (r98) { var x98 = r98.x, lot98 = r98.lot; T = Object.assign({}, T, { sym: norm(x98.sym) || x98.sym, side: x98.side < 0 ? 'SELL' : 'BUY', entry: +x98.entry, sl: +x98.sl, tp: +x98.p1, tp2: +x98.tp || null, spread: r98.m ? r98.m.spr : null, bid: null, ask: null }); saveT(); if (lot98 > 0) { ST.myLot = lot98; C.myLot = lot98; saveC(); } ST.tLots = 0; ST.auto = []; ST.autoSrc = 'OBSIDIAN 98'; ST.warn = ''; ST.scanErr = ''; ST.scanned = false; ST.img = null; try { sessionStorage.removeItem('lp.img'); } catch (e) { } ST.tab = 'scan'; LS.set('tab', 'scan'); render(); window.scrollTo(0, 0); } } return; }
      var t = ev.target.closest('[data-lpt],[data-lpup],[data-lpcam],[data-lpside],[data-lpset],[data-lpmode],[data-lplive],[data-lpexit],[data-lpsw],[data-lpreset],[data-lpccy]'); if (!t || !el.contains(t)) return;
      if (t.dataset.lpt) { ST.tab = t.dataset.lpt; LS.set('tab', ST.tab); render(); window.scrollTo(0, 0); return; }
      if (t.dataset.lpcam) { ev.stopPropagation(); var c = document.getElementById('lpCam'); if (c) c.click(); return; }
      if (t.dataset.lpup) { if (ST.tab !== 'scan') { ST.tab = 'scan'; LS.set('tab', 'scan'); render(); } var f = document.getElementById('lpFile'); if (f) f.click(); return; }
      if (t.dataset.lpside) { var wasF = filled(T); T.side = T.side === 'SELL' ? 'BUY' : 'SELL'; if (wasF) T.entry = T.side === 'SELL' ? T.bid : T.ask; saveT(); ST.warn = ''; var rr = document.getElementById('lpRes'); if (rr) rr.innerHTML = resultsHTML(); paint(); return; }
      if (t.dataset.lpset) { T.side = t.dataset.lpset; saveT(); render(); return; }
      if (t.dataset.lpmode) { C.mode = t.dataset.lpmode; saveC(); render(); return; }
      if (t.dataset.lplive || t.dataset.lpexit) {
        var isExit = !!t.dataset.lpexit; t.textContent = '…';
        loadQuote(T.sym).then(function (q) {
          var px = q ? (isExit ? (T.side === 'SELL' ? q.ask : q.bid) : (T.side === 'SELL' ? q.bid : q.ask)) || q.price : null;
          if (px) { if (isExit) ST.pl.exit = px; else { T.entry = px; if (q.bid > 0 && q.ask > q.bid) { T.bid = +q.bid; T.ask = +q.ask; T.spread = null; } } saveT(); }
          else alert('No live price for ' + norm(T.sym) + ' — type it in.');
          render();
        }); return;
      }
      if (t.dataset.lpccy) { var was = C.ccy; C.ccy = t.dataset.lpccy; if (was !== C.ccy) { if (C.ccy === 'NGN' && !(+C.balN > 0)) C.balN = Math.round((+C.bal || 0) * ngn()); if (C.ccy === 'USD' && was === 'NGN') C.bal = +((+C.balN || 0) / ngn()).toFixed(2); } saveC(); render(); return; }
      if (t.dataset.lpsw) { C[t.dataset.lpsw] = !C[t.dataset.lpsw]; saveC(); render(); return; }
      if (t.dataset.lpreset) { C = Object.assign({}, DEF); saveC(); render(); return; }
    });
    el.addEventListener('input', function (ev) {
      var t = ev.target;
      if (t.dataset.lpf) { var f = t.dataset.lpf; if (f === 'sym') setSym(t.value); else { T[f] = numOrNull(t.value); saveT(); } ST.warn = ''; if (ST.auto && ST.auto.indexOf(f) >= 0) { ST.auto = ST.auto.filter(function (x) { return x !== f; }); t.classList.remove('au'); var b = t.parentNode.querySelector('.lp-ai'); if (b) b.remove(); } if (T[f] != null) t.classList.remove('miss'); paint(); return; }
      if (t.dataset.lpc) { var v = numOrNull(t.value); if (v != null && v >= 0) { C[t.dataset.lpc] = v; saveC(); if (t.dataset.lpc === 'bal') LS.set('balSet', 1); } paint(); return; }
      if (t.dataset.lpbaln) { var nv = numOrNull(String(t.value).replace(/[,₦\s]/g, '')); if (nv != null && nv >= 0) { C.bal = +(nv / ngn()).toFixed(2); saveC(); LS.set('balSet', 1); var bx = el.querySelector('[data-lpbal]'); if (bx) bx.value = C.bal; } paint(); return; }
      if (t.dataset.lpbal) { var nb = el.querySelector('[data-lpbaln]'), bv0 = numOrNull(t.value); if (nb && bv0 != null) nb.value = nInt(bv0 * ngn()); }
      if (t.dataset.lpbal) { var bv = numOrNull(t.value); if (bv != null && bv >= 0) { if (C.ccy === 'NGN') C.balN = bv; else C.bal = bv; saveC(); LS.set('balSet', 1); t.classList.remove('miss'); } paint(); return; }
      if (t.dataset.lplot) { var lv = numOrNull(t.value); if (lv > 0) { ST.myLot = lv; C.myLot = lv; saveC(); } paint(); return; }
      if (t.dataset.lppl) { ST.pl[t.dataset.lppl] = numOrNull(t.value); paint(); return; }
      if (t.dataset.lpslp) { var p = numOrNull(t.value), sp = spec(T.sym); if (p > 0 && +T.entry > 0) { T.sl = +((+T.entry) - (T.side === 'SELL' ? -1 : 1) * p * sp.pip).toFixed(pdp()); saveT(); var s2 = el.querySelector('[data-lpf="sl"]'); if (s2) s2.value = T.sl; paint(); } }
    });
    el.addEventListener('change', function (ev) {
      var t = ev.target;
      if (t.id === 'lpFile' || t.id === 'lpCam') { var file = t.files && t.files[0]; t.value = ''; if (file) doScan(file); }
      if (t.dataset.lpf === 'sym') { t.value = T.sym; }
    });
  }
  var debT = null; function deb(fn) { clearTimeout(debT); debT = setTimeout(function () { var a = document.activeElement, k = a && (a.dataset.lpc || ''), pos = a && a.selectionStart; fn(); if (k) { var n = document.querySelector('#lotPro [data-lpc="' + k + '"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { } } } }, 700); }

  /* ───────── the scan */
  function shrink(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onerror = function () { rej(new Error('could not read the picture')); };
      fr.onload = function () {
        var im = new Image();
        im.onload = function () { var M = 1600, w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, M / Math.max(w, h)); var cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k); var cx = cv.getContext('2d'); cx.fillStyle = '#000'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height); res(cv.toDataURL('image/jpeg', 0.88)); };
        im.onerror = function () { rej(new Error('that file is not a picture')); };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function doScan(file) {
    ST.scanning = true; ST.scanErr = ''; ST.warn = ''; ST.auto = []; ST.tLots = 0; ST.myLot = 0;
    shrink(file).then(function (url) {
      ST.img = url; try { sessionStorage.setItem('lp.img', url); } catch (e) { }
      render();
      return fetch('/api/lotpro/scan', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ img: url, mime: 'image/jpeg' }) }).then(function (r) { return r.json(); });
    }).then(function (j) {
      ST.scanning = false;
      if (!j || j.error) { ST.scanErr = (j && j.error) || 'scan failed'; ST.scanned = false; render(); return; }
      if (!j.entry && !j.sl && !j.tp) { ST.scanErr = 'No entry / SL / TP found in that picture — try a clearer screenshot, or type the numbers below.'; ST.scanned = false; render(); return; }
      T = { sym: j.sym || T.sym, side: j.side || T.side, entry: j.entry, sl: j.sl, tp: j.tp, tp2: j.tp2 || null, spread: j.spread != null ? j.spread : null, tf: j.tf || null, bid: j.bid > 0 ? +j.bid : null, ask: j.ask > 0 ? +j.ask : null };
      ST.auto = j.auto || []; ST.autoSrc = j.autoSrc || ''; ST.tLots = j.lots > 0 ? +j.lots : 0;
      if (j.quote && j.quote.sym) ST.q[j.quote.sym] = j.quote;
      if (j.balance > 0 && !(LS.get('balSet', 0))) { /* a balance printed on the shot is only a hint — the owner's own setting wins */ }
      ST.warn = j.warn || ''; ST.scanned = true; saveT(); render();
      loadQuote(T.sym).then(paint);
    }).catch(function (e) { ST.scanning = false; ST.scanErr = (e && e.message) || 'scan failed'; render(); });
  }


  /* ───────── v2.3.27 John · 🖤 98 TARGET — owner Dec 20: "Can obsidian 98 good setup forming appear on lotsize the plan is to make more
     than 250-300k naira a day make the calculator do that with the forming that are strong with it". Answers: strong set-ups that can reach
     the goal · TP1 AND TP2 · goal split across today's set-ups · balance $100,000.
     Data = /api/o98forming (the same OBSIDIAN 98 forming list as the 98 page; B and ⭐A+ only, one per market).
     Lot = goal share ÷ profit per lot at the target, rounded UP to the lot step so the goal is reached. Profit per lot uses the 98 desk's own
     $-per-point table (u98) minus the spread, so the numbers match the 98 page. */
  var F98 = { d: null, at: 0, busy: false, err: '', locked: false };
  function loadF98(force) {
    /* The public lock-off desk is read-only and has no 98 entitlement. */
    if (typeof ME === 'undefined' || !ME || ME.guest) return Promise.resolve();
    if (F98.busy || (!force && F98.d && Date.now() - F98.at < 60e3)) return Promise.resolve();
    F98.busy = true;
    return jget('/api/o98forming').then(function (j) { F98.busy = false; if (j && j.locked && !j.list) { F98.locked = true; F98.d = null; } else if (j && j.list) { F98.d = j; F98.at = Date.now(); F98.locked = false; F98.err = ''; } else F98.err = (j && j.error) || 'no data'; })
      .catch(function () { F98.busy = false; F98.err = 'could not load the set-ups'; });
  }
  var EXO = /(SEK|NOK|ZAR|PLN|MXN|TRY|HUF|CZK|HKD|SGD|CNH)/;
  function spr98(sym, px) { var s = norm(sym); if (SPR[s] != null) return SPR[s]; if (/^[A-Z]{6}$/.test(s)) return px * (EXO.test(s) ? 0.0004 : 0.00015); return px * 0.0003; }
  function r2of(x) { var r = Math.abs(+x.entry - +x.sl); return r > 0 && +x.tp > 0 ? Math.abs(+x.tp - +x.entry) / r : 0; }
  function strong98() {   /* v2.3.28 — strong only (B / ⭐A+), one per market, best profit per ₦ of drawdown first */
    var L = (F98.d && F98.d.list) || [], by = {};
    L.forEach(function (x) {
      if (x.gone || (x.st && x.st !== 'live')) return;
      var g = String(x.grade || ''); if (!(g === 'B' || /^A/.test(g) || x.aPlus)) return;
      if (!(+x.entry > 0 && +x.sl > 0 && +x.p1 > 0 && +x.tp > 0)) return;
      if (r2of(x) > 5) return;   /* a TP2 more than 5× the stop is a bad level — never size a lot on it */
      var o = by[x.sym]; if (!o || (+x.pct || 0) > (+o.pct || 0) || (/^A/.test(g) && !/^A/.test(o.grade))) by[x.sym] = x;   /* one per market — never a BUY and a SELL on the same market */
    });
    return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return (/^A/.test(b.grade) ? 1 : 0) - (/^A/.test(a.grade) ? 1 : 0) || r2of(b) - r2of(a) || (+b.pct || 0) - (+a.pct || 0); });
  }
  function m98(x) {   /* same maths as the Trade Map / calculator, so the numbers match everywhere */
    try { var sp0 = C.incSpread ? spr98(x.sym, +x.entry) : 0, r = calc({ sym: norm(x.sym) || x.sym, side: x.side < 0 ? 'SELL' : 'BUY', entry: +x.entry, sl: +x.sl, tp: +x.p1, tp2: +x.tp || null, spread: sp0, bid: null, ask: null }, null, 1);
      if (r && r.ok && r.loss > 0) return { u: null, spr: sp0, t1: r.profit > 0 ? r.profit : null, t2: r.profit2 > 0 ? r.profit2 : null, sl: r.loss, src: 'calc' }; } catch (e) { }
    var u = (F98.d && F98.d.u98 && F98.d.u98[x.sym]) || null, e = +x.entry;
    if (!(u > 0)) { var sp = spec(x.sym), cv = usdPerQuote(sp, e); if (cv > 0) u = sp.contract * cv; }
    if (!(u > 0)) return null;
    var spr = C.incSpread ? spr98(x.sym, e) : 0, comm = +C.comm || 0;
    var t1 = (Math.abs(+x.p1 - e) - spr) * u - comm, t2 = +x.tp > 0 ? (Math.abs(+x.tp - e) - spr) * u - comm : null, sl = (Math.abs(e - +x.sl) + spr) * u + comm;
    return { u: u, spr: spr, t1: t1 > 0 ? t1 : null, t2: t2 > 0 ? t2 : null, sl: sl };
  }
  function lotFor(usdGoal, perLot) { if (!(perLot > 0) || !(usdGoal > 0)) return null; var st = +C.step || 0.01, mn = +C.minLot || st, mx = +C.maxLot || 1000, l = Math.ceil(usdGoal / perLot / st - 1e-9) * st; l = Math.max(mn, Math.min(mx, l)); return +l.toFixed(dpOf(st)); }
  function nk(v) { var a = Math.abs(v * ngn()); return (v < 0 ? '−' : '+') + '₦' + (a >= 1e6 ? (a / 1e6).toFixed(a >= 1e7 ? 1 : 2) + 'M' : Math.round(a).toLocaleString('en-US')); }
  function f98(v, dp) { return v == null || !isFinite(v) ? '—' : (+v).toFixed(dp == null ? 5 : dp); }
  /* v2.3.28 — owner: "My daily drawdown is 300k". The drawdown is a hard wall: the lot is the biggest that keeps the stop inside it,
     and never bigger than the lot that already reaches the goal at TP2.
     ONE AT A TIME = one trade open; its stop may use the whole drawdown; the next opens after it closes (a stop ends the day).
     ALL TOGETHER  = trades open at the same time; the drawdown is shared, so all the stops together stay inside it. */
  function floorLot(usd, perLot) { if (!(perLot > 0) || !(usd > 0)) return 0; var st = +C.step || 0.01, mx = +C.maxLot || 1000, l = Math.floor(usd / perLot / st + 1e-9) * st; return +Math.min(mx, l).toFixed(dpOf(st)); }
  function plan98() {
    var S = strong98(), N = Math.max(1, Math.min(+C.n98 || 3, S.length || 1)), pick = S.slice(0, N), one = C.dd98m !== 'all';
    var lo = +C.goalLo || 250000, hi = +C.goalHi || Math.max(lo, 300000), dd = +C.dd98 || 300000, R = ngn();
    var ddEach = (one ? dd : dd / N) / R, goalEach = hi / N / R, mn = +C.minLot || +C.step || 0.01;
    var rows = pick.map(function (x) { var m = m98(x); if (!m) return { x: x, m: null };
      var guard = floorLot(ddEach, m.sl), goalLot = lotFor(goalEach, m.t2), lot = goalLot ? Math.min(guard, goalLot) : guard;
      lot = +(+lot).toFixed(dpOf(+C.step || 0.01));
      return { x: x, m: m, guard: guard, goalLot: goalLot, lot: lot >= mn ? lot : 0, capped: goalLot && guard < goalLot, minLoss: mn * m.sl };
    });
    var T = { tp1: 0, tp2: 0, worst: 0, maxStop: 0 };
    rows.forEach(function (r) { if (!r.m || !r.lot) return; var s = r.lot * r.m.sl; T.tp1 += r.lot * (r.m.t1 || 0); T.tp2 += r.lot * r.m.t2; T.worst += s; T.maxStop = Math.max(T.maxStop, s); });
    if (one) T.worst = T.maxStop;   /* one trade at a time — a stop ends the day, so the most you can lose is the biggest single stop */
    return { S: S, N: N, rows: rows, lo: lo, hi: hi, dd: dd, one: one, T: T };
  }
  function t98Inner() {
    if (F98.locked) return '<div class="t98-lock"><b>🖤 OBSIDIAN 98</b><span>The 98 set-ups unlock with the OBSIDIAN 98 package — $500 · 30 days.</span><a href="/join" target="_top">GET OBSIDIAN 98</a></div>';
    if (!F98.d) return '<div class="lp-why">' + (F98.err ? esc(F98.err) + ' · <button class="t98-rf" data-lp98r="1">try again</button>' : 'Loading the OBSIDIAN 98 forming set-ups…') + '</div>';
    var P = plan98(), h = '';
    if (!P.S.length) return '<div class="lp-why">No strong OBSIDIAN 98 set-up is forming right now. This page fills in by itself the moment one is.</div>';
    var chips = ''; for (var i = 1; i <= Math.min(6, P.S.length); i++) chips += '<button class="' + (i === P.N ? 'on' : '') + '" data-lp98n="' + i + '">' + i + '</button>';
    h += '<div class="t98-mode"><button class="' + (P.one ? 'on' : '') + '" data-lp98m="one"><b>ONE AT A TIME</b><span>each stop up to ₦' + nInt(P.dd) + '</span></button><button class="' + (!P.one ? 'on' : '') + '" data-lp98m="all"><b>ALL TOGETHER</b><span>₦' + nInt(P.dd / P.N) + ' stop each</span></button></div>';
    h += '<div class="t98-sum"><div class="t98-goal"><i>GOAL · DRAWDOWN</i><b>₦' + nInt(P.lo) + ' – ₦' + nInt(P.hi) + '</b><em>max loss today ₦' + nInt(P.dd) + ' · ₦' + nInt(ngn()) + '/$</em></div>' +
      '<div class="t98-n"><i>SET-UPS TODAY</i><div class="t98-chips">' + chips + '</div><em>goal share ₦' + nInt(P.hi / P.N) + ' each</em></div></div>';
    var T = P.T, reach = T.tp2 * ngn() >= P.lo - 1, inDD = T.worst * ngn() <= P.dd + 1;
    h += '<div class="t98-tot b"><div class="h">🛡 YOUR PLAN · inside your ₦' + nInt(P.dd) + ' drawdown</div><div class="g3"><div><small>ALL AT TP1</small><b class="g">' + nk(T.tp1) + '</b></div><div><small>ALL AT TP2</small><b class="g">' + nk(T.tp2) + '</b></div><div><small>MOST YOU CAN LOSE</small><b class="r">' + nk(-T.worst) + '</b><s>' + n2(B() > 0 ? T.worst / B() * 100 : 0, 1) + '% of balance</s></div></div>' +
      '<div class="lim ' + (inDD ? 'k' : 'o') + '">' + (inDD ? '✓ Inside your ₦' + nInt(P.dd) + ' daily drawdown' : '▲ Over your drawdown') + '</div>' +
      '<div class="lim ' + (reach ? 'k' : 'o') + '">' + (reach ? '✓ Goal reached at TP2' : '◎ At TP2 this makes ' + nk(T.tp2) + ' — your goal is ₦' + nInt(P.lo) + '. More set-ups or a bigger drawdown reach it.') + '</div></div>';
    h += P.rows.map(function (r, i) { var x = r.x, m = r.m, dp = x.dp != null ? x.dp : 5, sd = x.side < 0 ? 'SELL' : 'BUY';
      var top = '<div class="t98-top"><span class="rk">' + (i + 1) + '</span><span class="sd ' + (x.side < 0 ? 's' : 'b') + '">' + sd + '</span><b>' + esc(x.sym) + '</b><span class="gr' + (/^A/.test(x.grade) ? ' a' : '') + '">' + (/^A/.test(x.grade) || x.aPlus ? '⭐ A+' : esc(x.grade)) + '</span><em>' + (+x.pct || 0) + '%</em></div>' +
        '<div class="t98-st">' + esc(x.lane || '') + ' · ' + esc(x.stage || '') + (x.wait && x.wait.length ? ' · next: ' + esc(x.wait[0]) : '') + '</div>' +
        '<div class="t98-lv"><span><small>ENTRY</small>' + f98(x.entry, dp) + '</span><span class="r"><small>STOP</small>' + f98(x.sl, dp) + '</span><span class="g"><small>TP1</small>' + f98(x.p1, dp) + '</span><span class="g"><small>TP2</small>' + f98(x.tp, dp) + '</span></div>';
      if (!m) return '<div class="t98-c">' + top + '<div class="lp-note">No $ value for ' + esc(x.sym) + ' yet.</div></div>';
      if (!r.lot) return '<div class="t98-c">' + top + '<div class="t98-one"><div class="lp-note">The smallest lot (' + lotTxt(+C.minLot || 0.01) + ') loses ' + nk(-r.minLoss) + ' at the stop — more than this set-up’s share of your drawdown.</div></div></div>';
      var why = r.capped ? 'biggest lot inside your drawdown' : 'reaches your ₦' + nInt(P.hi / P.N) + ' share at TP2';
      return '<div class="t98-c">' + top + '<div class="t98-one"><div class="lot"><b>' + lotTxt(r.lot) + '</b><small>LOTS</small><em>' + why + '</em></div>' +
        '<div class="o3"><span>TP1 <b class="g">' + nk(r.lot * (m.t1 || 0)) + '</b></span><span>TP2 <b class="g">' + nk(r.lot * m.t2) + '</b></span><span>STOP <b class="r">' + nk(-r.lot * m.sl) + '</b></span></div></div>' +
        '<div class="t98-bt1"><button data-lp98use="' + i + '">USE ' + lotTxt(r.lot) + ' LOT · TRADE MAP</button></div>' +
        '<div class="t98-ft">spread ' + f98(m.spr, dp) + ' counted · same maths as the Trade Map</div></div>';
    }).join('');
    if (P.S.length > P.N) h += '<div class="lp-note" style="text-align:center;margin-top:8px">' + (P.S.length - P.N) + ' more strong set-up' + (P.S.length - P.N > 1 ? 's' : '') + ' forming · tap a bigger number above to add them</div>';
    return h;
  }
  function viewT98() {
    var f = '<div class="lp-f">' + balInput('BALANCE') + '<label>DAILY DRAWDOWN ₦<input data-lpc="dd98" inputmode="numeric" value="' + esc(C.dd98) + '"></label><label>GOAL FROM ₦<input data-lpc="goalLo" inputmode="numeric" value="' + esc(C.goalLo) + '"></label><label>GOAL TO ₦<input data-lpc="goalHi" inputmode="numeric" value="' + esc(C.goalHi) + '"></label></div>';
    var stamp = F98.d && +F98.d.at > 0 ? 'updated ' + new Date(+F98.d.at).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit' }) : '';
    return '<div class="t98-hero"><img src="o98-goat.jpg" alt=""><div><b>🖤 OBSIDIAN 98 · DAILY TARGET</b><span>Strong forming set-ups → lots that chase your goal and never pass your drawdown</span></div><button class="t98-rf" data-lp98r="1">↻</button></div>' +
      pan(1, 'Your Goal & Drawdown', f) + pan(2, 'Strong 98 Set-ups · ' + stamp, '<div id="lp98">' + t98Inner() + '</div>');
  }
  var CSS98 = [
    '.t98-hero{display:flex;align-items:center;gap:10px;margin:10px 0;padding:10px;border-radius:16px;border:1.6px solid #e8b72c;background:radial-gradient(80% 120% at 0% 0%,rgba(232,183,44,.2),transparent 60%),#070604;box-shadow:0 0 18px rgba(232,183,44,.25)}',
    '.t98-hero img{flex:0 0 58px;height:58px;border-radius:50%;object-fit:cover;border:2px solid #e8b72c;box-shadow:0 0 12px rgba(232,183,44,.6)}.t98-hero>div{flex:1;min-width:0}.t98-hero b{display:block;font:900 16px/1.15 Inter,system-ui;color:#ffe9a8}.t98-hero span{display:block;margin-top:3px;font:600 12px/1.35 Inter,system-ui;color:#cfc4a8}',
    '.t98-rf{flex:0 0 auto;width:36px;height:36px;border-radius:50%;border:1.4px solid #c99a2b;background:#0b0a07;color:#f2c94c;font:900 16px Inter,system-ui;cursor:pointer}button.t98-rf:not([style]){}',
    '.t98-sum{display:grid;grid-template-columns:1fr 1fr;gap:8px}.t98-sum>div{padding:10px;border-radius:12px;background:#0b0a07;border:1px solid #3a3220}.t98-sum i{display:block;font:800 10.5px Inter,system-ui;letter-spacing:.06em;color:#f2c94c;font-style:normal}.t98-sum b{display:block;margin-top:4px;font:900 17px/1.15 Inter,system-ui;color:#fff}.t98-sum em{display:block;margin-top:4px;font:600 11px/1.3 Inter,system-ui;color:#b9af95;font-style:normal}',
    '.t98-chips{display:flex;gap:4px;margin-top:5px}.t98-chips button{flex:1;min-width:0;padding:7px 0;border-radius:9px;border:1.2px solid #3a3220;background:#060606;color:#e9e2cf;font:900 14px Inter,system-ui;cursor:pointer}.t98-chips button.on{background:linear-gradient(180deg,#ffe48a,#d6a024);color:#121006;border-color:#ffe48a}',
    '.t98-tots{display:grid;grid-template-columns:1fr;gap:8px;margin-top:8px}.t98-tot{padding:10px;border-radius:12px;background:#0b0a07;border:1.4px solid #3a3220}.t98-tot.a{border-color:rgba(43,240,122,.45)}.t98-tot.b{border-color:rgba(232,183,44,.55)}.t98-tot .h{font:900 13px Inter,system-ui;color:#ffe9a8}',
    '.t98-tot .g3{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:7px}.t98-tot .g3>div{text-align:center;padding:7px 2px;border-radius:9px;background:#060606;border:1px solid #1d1a12}.t98-tot small{display:block;font:800 9.5px Inter,system-ui;color:#b9af95;letter-spacing:.04em}.t98-tot b{display:block;margin-top:3px;font:900 15px Inter,system-ui}.t98-tot s{display:block;margin-top:2px;font:600 10px Inter,system-ui;color:#b9af95;text-decoration:none}',
    '.t98-tot .lim{margin-top:7px;font:800 11.5px Inter,system-ui}.t98-tot .lim.k{color:#2bf07a}.t98-tot .lim.o{color:#ffb86b}',
    '#lotPro .g{color:#2bf07a}#lotPro .r{color:#ff6b6b}',
    '.t98-c{margin-top:10px;padding:11px;border-radius:14px;border:1.6px solid #c99a2b;background:linear-gradient(180deg,#100e08,#060606);box-shadow:0 0 12px rgba(232,183,44,.15)}',
    '.t98-top{display:flex;align-items:center;gap:7px}.t98-top .rk{flex:0 0 24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:900 12px Inter,system-ui;color:#121006;background:linear-gradient(180deg,#ffe48a,#d6a024)}.t98-top b{font:900 18px Inter,system-ui;color:#fff}.t98-top em{margin-left:auto;font:900 14px Inter,system-ui;color:#ffe9a8;font-style:normal}',
    '.t98-top .sd{padding:4px 8px;border-radius:7px;font:900 11.5px Inter,system-ui}.t98-top .sd.b{color:#b9ffd6;background:rgba(43,240,122,.14);border:1px solid rgba(43,240,122,.5)}.t98-top .sd.s{color:#ffc2c2;background:rgba(255,59,59,.14);border:1px solid rgba(255,90,90,.55)}.t98-top .gr{padding:4px 7px;border-radius:7px;font:900 11.5px Inter,system-ui;color:#ffe9a8;border:1px solid #c99a2b}.t98-top .gr.a{color:#121006;background:linear-gradient(180deg,#ffe48a,#d6a024)}',
    '.t98-st{margin-top:5px;font:600 11.5px/1.35 Inter,system-ui;color:#b9af95}.t98-lv{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-top:8px}.t98-lv span{text-align:center;padding:6px 2px;border-radius:9px;background:#060606;border:1px solid #2a2414;font:800 12.5px Inter,system-ui;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.t98-lv small{display:block;font:800 9px Inter,system-ui;color:#b9af95;margin-bottom:2px}.t98-lv .r{color:#ff9a9a}.t98-lv .g{color:#8dffbf}',
    '.t98-aims{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:9px}.t98-aim{padding:9px 8px;border-radius:12px;background:#0b0a07;border:1.4px solid #3a3220}.t98-aim.a{border-color:rgba(43,240,122,.5)}.t98-aim.b{border-color:rgba(232,183,44,.6)}.t98-aim .al{font:900 11.5px Inter,system-ui;color:#ffe9a8}',
    '.t98-aim .lot{display:flex;align-items:baseline;gap:5px;margin-top:4px}.t98-aim .lot b{font:900 26px/1 Inter,system-ui;background:linear-gradient(180deg,#fff6d0,#f2c94c 55%,#b8860b);-webkit-background-clip:text;background-clip:text;color:transparent}.t98-aim .lot small{font:800 10px Inter,system-ui;color:#b9af95}.t98-aim .lr{margin-top:3px;font:600 10.5px/1.3 Inter,system-ui;color:#b9af95}',
    '.t98-aim .o3{display:flex;flex-direction:column;gap:2px;margin-top:6px;font:700 11.5px Inter,system-ui;color:#d8cfb6}.t98-aim .o3 b{float:right}',
    '.t98-bt{display:grid;grid-template-columns:1.4fr 1fr;gap:6px;margin-top:8px}.t98-bt button{padding:10px 4px;border-radius:11px;border:1.4px solid #c99a2b;background:#0b0a07;color:#ffe9a8;font:900 11.5px Inter,system-ui;cursor:pointer}.t98-bt button:first-child{background:linear-gradient(180deg,#ffe48a,#d6a024);color:#121006;border-color:#ffe48a}',
    '.t98-mode{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:8px}.t98-mode button{padding:9px 6px;border-radius:12px;border:1.4px solid #3a3220;background:#060606;color:#e9e2cf;cursor:pointer;text-align:center}.t98-mode b{display:block;font:900 13px Inter,system-ui}.t98-mode span{display:block;margin-top:3px;font:600 11px Inter,system-ui;color:#b9af95}.t98-mode button.on{background:linear-gradient(180deg,#ffe48a,#d6a024);border-color:#ffe48a;color:#121006}.t98-mode button.on span{color:#3a2c08}',
    '.t98-tot{margin-top:8px}.t98-one{margin-top:9px;padding:10px;border-radius:12px;background:#0b0a07;border:1.4px solid rgba(232,183,44,.6)}.t98-one .lot{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}.t98-one .lot b{font:900 30px/1 Inter,system-ui;background:linear-gradient(180deg,#fff6d0,#f2c94c 55%,#b8860b);-webkit-background-clip:text;background-clip:text;color:transparent}.t98-one .lot small{font:800 10.5px Inter,system-ui;color:#b9af95}.t98-one .lot em{margin-left:auto;font:700 11px Inter,system-ui;color:#ffe9a8;font-style:normal}',
    '.t98-one .o3{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}.t98-one .o3 span{text-align:center;padding:7px 2px;border-radius:9px;background:#060606;border:1px solid #1d1a12;font:800 10px Inter,system-ui;color:#b9af95}.t98-one .o3 b{display:block;margin-top:3px;font:900 14.5px Inter,system-ui}',
    '.t98-bt1{margin-top:8px}.t98-bt1 button{width:100%;padding:11px 4px;border-radius:11px;border:1.4px solid #ffe48a;background:linear-gradient(180deg,#ffe48a,#d6a024);color:#121006;font:900 12.5px Inter,system-ui;cursor:pointer}',
    '.t98-ft{margin-top:6px;font:600 10px Inter,system-ui;color:#857c66;text-align:right}',
    '.t98-lock{text-align:center;padding:18px 10px}.t98-lock b{display:block;font:900 18px Inter,system-ui;color:#ffe9a8}.t98-lock span{display:block;margin:6px 0 12px;font:600 13px/1.4 Inter,system-ui;color:#cfc4a8}.t98-lock a{display:inline-block;padding:11px 18px;border-radius:12px;background:linear-gradient(180deg,#ffe48a,#d6a024);color:#121006;font:900 14px Inter,system-ui;text-decoration:none}'
  ].join('\n');

  /* ───────── wiring */
  function onTab() { try { if (typeof tab !== 'undefined' && tab === 'lotz') { sec(); render(); loadRates().then(paint); loadNgn().then(paint); loadQuote(T.sym).then(paint); loadF98().then(function () { if (ST.tab === 't98') render(); }); } } catch (e) { console.error('[lotpro]', e); } }
  var _set = window.setTab;
  if (typeof _set === 'function') window.setTab = function (t) { if (t === 'lotz') sec(); var r = _set.apply(this, arguments); if (t === 'lotz') onTab(); return r; };
  window.LOTPRO = {
    open: function (t) { if (t) { T = Object.assign({}, T, { sym: norm(t.sym) || T.sym, side: t.side === 'SELL' ? 'SELL' : 'BUY', entry: +t.entry || null, sl: +t.sl || null, tp: +t.tp || null, tp2: +t.tp2 || null, spread: null, bid: null, ask: null }); saveT(); ST.tab = 'calc'; LS.set('tab', 'calc'); }
      if (typeof window.setTab === 'function') window.setTab('lotz'); else { sec(); render(); } },
    calc: calc, spec: spec, norm: norm,
    /* v2.3.29 🐐 GOAT scan — the same drawdown lot as 98 Target (₦ drawdown wall, capped at the goal share) */
    lot98: function (x) { var m = m98(x); if (!m) return null; var R = ngn(), N = Math.max(1, +C.n98 || 3), dd = (+C.dd98 || 300000) / R, goal = (+C.goalHi || 300000) / N / R;
      var guard = floorLot(dd, m.sl), gl = lotFor(goal, m.t2), lot = gl ? Math.min(guard, gl) : guard; lot = +(+lot).toFixed(dpOf(+C.step || 0.01));
      return { lot: lot >= (+C.minLot || 0.01) ? lot : 0, t1: m.t1, t2: m.t2, sl: m.sl, spr: m.spr, ngn: R, dd: +C.dd98 || 300000 }; },
    use98: function (x, lot, spr) { T = Object.assign({}, T, { sym: norm(x.sym) || x.sym, side: x.side < 0 ? 'SELL' : 'BUY', entry: +x.entry, sl: +x.sl, tp: +x.p1, tp2: +x.tp || null, spread: spr != null ? spr : null, bid: null, ask: null }); saveT();
      if (lot > 0) { ST.myLot = lot; C.myLot = lot; saveC(); } ST.tLots = 0; ST.auto = []; ST.warn = ''; ST.scanErr = ''; ST.scanned = false; ST.img = null; try { sessionStorage.removeItem('lp.img'); } catch (e) { }
      ST.tab = 'scan'; LS.set('tab', 'scan'); if (typeof window.setTab === 'function') window.setTab('lotz'); else { sec(); render(); } }
  };
  setTimeout(function () { try { sec(); if (typeof tab !== 'undefined' && tab === 'lotz') onTab(); } catch (e) { } }, 200);
  setInterval(function () { if (typeof tab !== 'undefined' && tab === 'lotz' && !document.hidden) { if (ST.tab === 't98') loadF98().then(function () { var a = document.activeElement; if (!(a && a.closest && a.closest('#lotPro input'))) { var b = document.getElementById('lp98'); if (b) b.innerHTML = t98Inner(); } }); loadRates(); loadQuote(T.sym).then(function () { var a = document.activeElement; if (!(a && a.closest && a.closest('#lotPro'))) paint(); }); } }, 30000);
})();
