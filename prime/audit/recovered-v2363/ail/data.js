// 🧬 AI LAB · 02 DATA FACTORY — "No clean data, no edge."  (v2.0.6, owner Nov 25: build the self-upgrading trading AI from the ARWAZ AZ slides)
// INGEST (OANDA bid/ask M15 → UTC, de-duplicated, real spread per bar) → QUALITY GATES (gap check · spike filter · session/DST · spread sanity → QUARANTINE)
// → BAR BUILDER (M15 · H1 · H4 · D) → FEATURE STORE → REGIME LABELER (trend · range · high vol) → VERSIONED SNAPSHOTS (frozen, reproducible).
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const M15 = 900e3, H1 = 36e5, H4 = 4 * H1, D1 = 864e5;
const INST = s => ({ USOIL: 'WTICO_USD', UKOIL: 'BCO_USD', BTCUSD: 'BTC_USD', ETHUSD: 'ETH_USD' }[s] || s.slice(0, 3) + '_' + s.slice(3));
// DST-aware sessions (UTC hours): London opens 08:00 London time, New York 09:30 New York time
const lastSun = (y, m) => { const d = new Date(Date.UTC(y, m + 1, 0)); return d.getUTCDate() - d.getUTCDay(); };
const euDST = t => { const d = new Date(t), y = d.getUTCFullYear(), a = Date.UTC(y, 2, lastSun(y, 2), 1), b = Date.UTC(y, 9, lastSun(y, 9), 1); return t >= a && t < b; };
const nthSun = (y, m, n) => { const f = new Date(Date.UTC(y, m, 1)).getUTCDay(); return 1 + ((7 - f) % 7) + 7 * (n - 1); };
const usDST = t => { const y = new Date(t).getUTCFullYear(), a = Date.UTC(y, 2, nthSun(y, 2, 2), 7), b = Date.UTC(y, 10, nthSun(y, 10, 1), 6); return t >= a && t < b; };
const londonOpen = t => (euDST(t) ? 7 : 8), nyOpen = t => (usDST(t) ? 13.5 : 14.5);
const dayOf = t => Math.floor(t / D1) * D1;

function create({ dir, log = () => {} }) {
  fs.mkdirSync(dir, { recursive: true });
  const base = () => process.env.OANDA_ENV === 'practice' ? 'https://api-fxpractice.oanda.com' : 'https://api-fxtrade.oanda.com';
  const tok = () => String(process.env.OANDA_API_TOKEN || '').trim();
  const file = s => path.join(dir, s + '_M15.json');
  const CACHE = {};
  async function pull(sym, from) {
    if (!tok()) throw new Error('OANDA_API_TOKEN missing'); const out = []; let f = from;
    for (let k = 0; k < 40; k++) {
      let r = null; for (let a = 0; a < 4; a++) {   // v2.0.10 OANDA 502/503/504 (XAGUSD run died on a 504) → retry with backoff
        try { r = await fetch(`${base()}/v3/instruments/${INST(sym)}/candles?granularity=M15&price=BA&count=5000&from=${new Date(f).toISOString()}`, { headers: { Authorization: 'Bearer ' + tok() }, signal: AbortSignal.timeout(30e3) }); } catch (e) { r = { ok: false, status: 'net ' + (e.name || 'error') }; }
        if (r.ok || !(r.status >= 500 || String(r.status).startsWith('net') || r.status === 429)) break; await new Promise(z => setTimeout(z, 2000 * (a + 1) ** 2)); }
      if (!r.ok) throw new Error('OANDA ' + r.status); const j = await r.json(), C = (j.candles || []).filter(x => x.complete && x.bid && x.ask);
      for (const x of C) { const b = x.bid, a = x.ask; out.push([Date.parse(x.time), +((+b.o + +a.o) / 2).toFixed(6), +((+b.h + +a.h) / 2).toFixed(6), +((+b.l + +a.l) / 2).toFixed(6), +((+b.c + +a.c) / 2).toFixed(6), +(+a.c - +b.c).toFixed(6), x.volume || 0]); }
      if ((j.candles || []).length < 5000 || !C.length) break; f = Date.parse(C[C.length - 1].time) + 1000; await new Promise(r => setTimeout(r, 120)); }
    return out;
  }
  // QUALITY GATES
  function clean(raw) {
    const seen = new Set(), rows = raw.filter(r => r && r.length >= 6 && r.slice(1, 5).every(Number.isFinite) && !seen.has(r[0]) && seen.add(r[0])).sort((a, b) => a[0] - b[0]);
    const Q = { gaps: 0, missing: 0, spikes: 0, spread: 0, dst: 0, quarantine: [] }, out = [];
    const trs = [], sps = []; let prevC = null, medTR = null, medSp = null;
    for (let i = 0; i < rows.length; i++) { const r = rows[i], tr = prevC == null ? r[2] - r[3] : Math.max(r[2] - r[3], Math.abs(r[2] - prevC), Math.abs(r[3] - prevC));
      if (trs.length > 50 && i % 50 === 0) { medTR = trs.slice().sort((a, b) => a - b)[trs.length >> 1]; medSp = sps.slice().sort((a, b) => a - b)[sps.length >> 1]; }
      let bad = '';
      if (!(r[2] >= Math.max(r[1], r[4]) && r[3] <= Math.min(r[1], r[4]))) bad = 'broken OHLC';
      else if (medTR && tr > 15 * medTR && (prevC == null || Math.abs(r[4] - prevC) > 10 * medTR)) {   // v2.0.10 a SPIKE snaps back next bar; a real GAP (e.g. USDJPY after the Oct 2025 election weekend) stays → keep it
        const nx = rows[i + 1]; if (nx && Math.abs(nx[4] - prevC) < 4 * medTR) bad = 'spike (bad print)'; else Q.jumps = (Q.jumps || 0) + 1; }
      else if (!(r[5] > 0) || (medSp && r[5] > 25 * medSp)) bad = 'spread sanity (broken quote)';
      if (bad) { Q.quarantine.push([r[0], bad]); if (/spike/.test(bad)) Q.spikes++; else Q.spread++; continue; }
      const last = out[out.length - 1]; if (last) { const g = r[0] - last[0], wd = new Date(last[0]).getUTCDay(), wkend = (wd === 5 && g < 3.2 * D1) || wd === 6 || wd === 0;
        const hb = new Date(last[0]).getUTCHours(), brk = g <= 2.5 * H1 && hb >= 20 && hb <= 23;   // the broker's daily maintenance break is not a gap
        if (g > M15 && !wkend && !brk && g < 3 * D1) { Q.gaps++; Q.missing += Math.round(g / M15) - 1; } }
      out.push(r); prevC = r[4]; trs.push(tr); if (trs.length > 400) trs.shift(); sps.push(r[5]); if (sps.length > 400) sps.shift(); }
    if (Q.quarantine.length > 300) Q.quarantine = Q.quarantine.slice(-300);
    return { rows: out, Q };
  }
  async function ingest(sym, years = 2) {
    let have = []; try { have = JSON.parse(fs.readFileSync(file(sym))); } catch {}
    const from = have.length ? have[have.length - 1][0] + 1000 : Date.now() - years * 365 * D1;
    const add = await pull(sym, from); const { rows, Q } = clean(have.concat(add));
    const keep = rows.filter(r => r[0] >= Date.now() - (years * 365 + 30) * D1);
    fs.writeFileSync(file(sym), JSON.stringify(keep)); delete CACHE[sym];
    return { sym, n: keep.length, added: add.length, Q, t0: keep[0] && keep[0][0], t1: keep.length ? keep[keep.length - 1][0] : null };
  }
  const has = s => fs.existsSync(file(s));
  function rows(sym) { return JSON.parse(fs.readFileSync(file(sym))); }
  // BAR BUILDER + FEATURE STORE + REGIME LABELER (all causal: a value at bar i only uses bars ≤ i)
  function build(R) {
    const n = R.length, F = { n, t: new Float64Array(n), o: new Float64Array(n), h: new Float64Array(n), l: new Float64Array(n), c: new Float64Array(n), sp: new Float64Array(n),
      atr: new Float64Array(n), atrL: new Float64Array(n), atrH: new Float64Array(n), ema20: new Float64Array(n), ema50: new Float64Array(n), bbm: new Float64Array(n), bbs: new Float64Array(n),
      hTr: new Int8Array(n), hSlope: new Float64Array(n), rsiH: new Float64Array(n), hRsi2: new Float64Array(n), dnH: [], hHi: null, hLo: null, hIdx: new Int32Array(n),
      asH: new Float64Array(n), asL: new Float64Array(n), dHi: new Float64Array(n), dLo: new Float64Array(n), pdH: new Float64Array(n), pdL: new Float64Array(n), hr: new Float64Array(n), lo: new Float64Array(n), ny: new Float64Array(n),
      rg: new Int8Array(n), mom: new Float64Array(n), bbwP: new Float64Array(n) };
    let a = null, aL = null, e20 = null, e50 = null; const win = []; let sw = 0, sw2 = 0;
    // H1 aggregates
    const H = []; let cur = null;
    // daily
    let day = null, dh = -Infinity, dl = Infinity, pdh = NaN, pdl = NaN, ah = -Infinity, al = Infinity;
    const D = []; // completed days {h,l,c,atr}
    let rgCur = 0;
    for (let i = 0; i < n; i++) { const r = R[i], t = r[0];
      F.t[i] = t; F.o[i] = r[1]; F.h[i] = r[2]; F.l[i] = r[3]; F.c[i] = r[4]; F.sp[i] = r[5];
      const pc = i ? R[i - 1][4] : r[4], tr = Math.max(r[2] - r[3], Math.abs(r[2] - pc), Math.abs(r[3] - pc));
      a = a == null ? tr : (a * 13 + tr) / 14; aL = aL == null ? tr : (aL * 99 + tr) / 100; F.atr[i] = a; F.atrL[i] = aL;
      e20 = e20 == null ? r[4] : e20 + (r[4] - e20) * 2 / 21; e50 = e50 == null ? r[4] : e50 + (r[4] - e50) * 2 / 51; F.ema20[i] = e20; F.ema50[i] = e50;
      win.push(r[4]); sw += r[4]; sw2 += r[4] * r[4]; if (win.length > 20) { const x = win.shift(); sw -= x; sw2 -= x * x; }
      const m = sw / win.length; F.bbm[i] = m; F.bbs[i] = Math.sqrt(Math.max(0, sw2 / win.length - m * m));
      // day
      const dd = dayOf(t); if (dd !== day) { if (day != null) { D.push({ h: dh, l: dl, c: pc }); pdh = dh; pdl = dl; rgCur = regime(D); } day = dd; dh = -Infinity; dl = Infinity; ah = -Infinity; al = Infinity; }
      const hr = (t - dd) / H1, lo = londonOpen(t), ny = nyOpen(t); F.hr[i] = hr; F.lo[i] = lo; F.ny[i] = ny;
      if (hr < lo) { ah = Math.max(ah, r[2]); al = Math.min(al, r[3]); }
      F.asH[i] = ah; F.asL[i] = al; dh = Math.max(dh, r[2]); dl = Math.min(dl, r[3]); F.dHi[i] = dh; F.dLo[i] = dl; F.pdH[i] = pdh; F.pdL[i] = pdl; F.rg[i] = rgCur;
      // H1 bar closes when the next M15 bar starts a new hour; features are taken from the LAST COMPLETED H1 bar
      const hk = Math.floor(t / H1); if (!cur || cur.k !== hk) { if (cur) H.push(cur); cur = { k: hk, o: r[1], h: r[2], l: r[3], c: r[4] }; } else { cur.h = Math.max(cur.h, r[2]); cur.l = Math.min(cur.l, r[3]); cur.c = r[4]; }
      if (i + 1 < n && Math.floor(R[i + 1][0] / H1) !== hk) { /* this bar completes the hour */ }
      F.hIdx[i] = H.length - 1;   // last completed H1 bar index (strictly before the current hour)
    }
    // H1 features over completed H1 bars
    const HN = H.length, hc = H.map(x => x.c), hE50 = [], hAtr = [], rsi2 = []; let he = null, ha = null, up = 0, dn = 0;
    for (let k = 0; k < HN; k++) { const x = H[k], p = k ? H[k - 1].c : x.c, tr = Math.max(x.h - x.l, Math.abs(x.h - p), Math.abs(x.l - p));
      he = he == null ? x.c : he + (x.c - he) * 2 / 51; ha = ha == null ? tr : (ha * 13 + tr) / 14; hE50.push(he); hAtr.push(ha);
      const ch = x.c - p; up = (up * 1 + Math.max(0, ch)) / 2; dn = (dn * 1 + Math.max(0, -ch)) / 2; rsi2.push(dn === 0 ? 100 : 100 - 100 / (1 + up / dn)); }
    // BB width percentile on H1 (20,2) over 200 H1 bars
    const bbw = new Float64Array(HN); { const w = []; let s1 = 0, s2 = 0; for (let k = 0; k < HN; k++) { w.push(hc[k]); s1 += hc[k]; s2 += hc[k] * hc[k]; if (w.length > 20) { const x = w.shift(); s1 -= x; s2 -= x * x; } const mm = s1 / w.length; bbw[k] = mm ? 4 * Math.sqrt(Math.max(0, s2 / w.length - mm * mm)) / mm : 0; } }
    const bbwP = new Float64Array(HN); for (let k = 0; k < HN; k++) { const lo2 = Math.max(0, k - 200); let c = 0; for (let j = lo2; j < k; j++) if (bbw[j] < bbw[k]) c++; bbwP[k] = k - lo2 ? c / (k - lo2) : 0.5; }
    F.H = { n: HN, k: H.map(x => x.k), h: H.map(x => x.h), l: H.map(x => x.l), c: hc, e50: hE50, atr: hAtr, rsi2, bbwP };
    for (let i = 0; i < n; i++) { const k = F.hIdx[i]; if (k < 1) continue; F.atrH[i] = hAtr[k]; const sl = k >= 6 ? (hE50[k] - hE50[k - 6]) / (hAtr[k] || 1) : 0; F.hSlope[i] = sl; F.hTr[i] = sl > 0.15 ? 1 : sl < -0.15 ? -1 : 0;
      F.hRsi2[i] = rsi2[k]; F.mom[i] = k >= 8 ? (hc[k] - hc[k - 8]) / (hAtr[k] || 1) : 0; F.bbwP[i] = bbwP[k]; }
    return F;
  }
  function regime(D) {   // label of the last completed day (used the NEXT day → causal): high vol / trend / range
    const k = D.length; if (k < 30) return 0; const L = D.slice(-20), net = Math.abs(L[L.length - 1].c - L[0].c), path = L.reduce((s, x, j) => s + (j ? Math.abs(x.c - L[j - 1].c) : 0), 0), er = path ? net / path : 0;
    const rng = D.slice(-120).map(x => x.h - x.l), r5 = D.slice(-5).reduce((s, x) => s + x.h - x.l, 0) / 5, pct = rng.filter(x => x < r5).length / rng.length;
    return pct > 0.85 ? 3 : er > 0.3 ? 1 : 2;   // 1 trend · 2 range · 3 high vol
  }
  function features(sym) { const st = fs.statSync(file(sym)).mtimeMs; if (CACHE[sym] && CACHE[sym].st === st) { CACHE[sym].at = Date.now(); return CACHE[sym].F; } const F = build(rows(sym)); CACHE[sym] = { st, F, at: Date.now() };
    const ks = Object.keys(CACHE).sort((a, b) => CACHE[b].at - CACHE[a].at); for (const k of ks.slice(2)) delete CACHE[k];   // v2.0.8 keep at most 2 markets in memory
    return F; }
  // VERSIONED SNAPSHOT: a frozen range of bars, identified by a hash → any result can be reproduced
  function snapshot(sym) { const F = features(sym), h = crypto.createHash('sha1'); h.update(sym + F.n + F.t[0] + F.t[F.n - 1]); for (let i = 0; i < F.n; i += 97) h.update(String(F.c[i]));
    return { id: h.digest('hex').slice(0, 6), sym, n: F.n, t0: F.t[0], t1: F.t[F.n - 1] }; }
  function profile(sym) {   // session stats · vol regimes · spread profile (task-graph branch outputs)
    const F = features(sym), ses = { asia: [], london: [], ny: [] }, sp = new Array(24).fill(0), spn = new Array(24).fill(0), rg = [0, 0, 0, 0];
    for (let i = 1; i < F.n; i++) { const hr = F.hr[i], k = hr < F.lo[i] ? 'asia' : hr < F.ny[i] ? 'london' : 'ny'; ses[k].push(F.h[i] - F.l[i]); sp[Math.floor(hr)] += F.sp[i] / (F.atr[i] || 1); spn[Math.floor(hr)]++; rg[F.rg[i]]++; }
    const av = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0, tot = rg.reduce((s, x) => s + x, 0) || 1;
    return { sessions: Object.fromEntries(Object.entries(ses).map(([k, v]) => [k, +(av(v) / (av(ses.asia) || 1)).toFixed(2)])), spreadByHour: sp.map((x, j) => +(spn[j] ? x / spn[j] : 0).toFixed(3)),
      regimes: { trend: +(100 * rg[1] / tot).toFixed(0), range: +(100 * rg[2] / tot).toFixed(0), highVol: +(100 * rg[3] / tot).toFixed(0) }, avgSpreadATR: +av(Array.from(F.sp).map((s, i) => s / (F.atr[i] || 1))).toFixed(3) };
  }
  return { ingest, has, rows, features, build, snapshot, profile, clean, file };
}
module.exports = { create, londonOpen, nyOpen, euDST, usDST, M15, H1, D1 };
