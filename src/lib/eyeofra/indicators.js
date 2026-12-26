'use strict';
/* SENTINEL PRIME · EYE OF RA — causal indicator laboratory (research only).
   Every series is aligned to bar index i and uses only bars[0..i] (no repaint).
   Families follow the confluence discipline: ONE tool per family —
   trend (EMA/ADX-DI), momentum (RSI or MACD, not both counted twice),
   volatility (Bollinger %B / ATR). Volume family is unavailable in the arsenal
   data files (no volume field), so participation is honestly absent. */
const Core = require('./core');

const closesOf = (bars) => bars.map((b) => b.c);
const isNum = (x) => Number.isFinite(x);

function sma(values, n) {
  const out = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= n) sum -= values[i - n];
    if (i >= n - 1) out[i] = sum / n;
  }
  return out;
}

/* EMA over a series that may contain nulls/NaN (e.g. MACD line): seeded by SMA
   of the first n finite values; nulls stay null until seeded. */
function emaSeries(values, n) {
  const out = new Array(values.length).fill(null);
  const k = 2 / (n + 1);
  let seed = null, sum = 0, cnt = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (!isNum(v)) continue;
    if (seed === null) {
      sum += v; cnt++;
      if (cnt === n) { seed = sum / n; out[i] = seed; }
    } else { seed = v * k + seed * (1 - k); out[i] = seed; }
  }
  return out;
}

function rsi(bars, period = 14) {
  const c = closesOf(bars);
  const out = new Array(c.length).fill(null);
  if (c.length <= period) return out;
  let gain = 0, loss = 0;
  for (let i = 1; i <= period; i++) {
    const d = c[i] - c[i - 1];
    if (d > 0) gain += d; else loss -= d;
  }
  gain /= period; loss /= period;
  out[period] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  for (let i = period + 1; i < c.length; i++) {
    const d = c[i] - c[i - 1];
    gain = (gain * (period - 1) + Math.max(d, 0)) / period;
    loss = (loss * (period - 1) + Math.max(-d, 0)) / period;
    out[i] = loss === 0 ? (gain === 0 ? 50 : 100) : 100 - 100 / (1 + gain / loss);
  }
  return out;
}

function macd(bars, { fast = 12, slow = 26, signal = 9 } = {}) {
  const c = closesOf(bars);
  const ef = Core.ema(c, fast);
  const es = Core.ema(c, slow);
  const line = c.map((_, i) => (isNum(ef[i]) && isNum(es[i]) ? ef[i] - es[i] : null));
  const sig = emaSeries(line, signal);
  const hist = line.map((v, i) => (v != null && sig[i] != null ? v - sig[i] : null));
  return { line, signal: sig, hist };
}

function bollinger(bars, period = 20, mult = 2) {
  const c = closesOf(bars);
  const mid = sma(c, period);
  const upper = new Array(c.length).fill(null);
  const lower = new Array(c.length).fill(null);
  const pctb = new Array(c.length).fill(null);
  const width = new Array(c.length).fill(null);
  for (let i = period - 1; i < c.length; i++) {
    let m = 0;
    for (let j = i - period + 1; j <= i; j++) m += c[j];
    m /= period;
    let v = 0;
    for (let j = i - period + 1; j <= i; j++) v += (c[j] - m) ** 2;
    const sd = Math.sqrt(v / period);
    upper[i] = m + mult * sd;
    lower[i] = m - mult * sd;
    pctb[i] = upper[i] > lower[i] ? (c[i] - lower[i]) / (upper[i] - lower[i]) : null;
    width[i] = m !== 0 ? (upper[i] - lower[i]) / m : null;
  }
  return { mid, upper, lower, pctb, width };
}

function stochastic(bars, period = 14, smooth = 3) {
  const raw = new Array(bars.length).fill(null);
  for (let i = period - 1; i < bars.length; i++) {
    let hi = -Infinity, lo = Infinity;
    for (let j = i - period + 1; j <= i; j++) { hi = Math.max(hi, bars[j].h); lo = Math.min(lo, bars[j].l); }
    raw[i] = hi > lo ? ((bars[i].c - lo) / (hi - lo)) * 100 : 50;
  }
  const k = sma(raw.map((v) => (v == null ? 0 : v)), smooth);
  return { raw, k: k.map((v, i) => (raw[i] == null ? null : v)) };
}

function adx(bars, period = 14) {
  const n = bars.length;
  const adxOut = new Array(n).fill(null);
  const pdi = new Array(n).fill(null);
  const mdi = new Array(n).fill(null);
  if (n <= period) return { adx: adxOut, plusDI: pdi, minusDI: mdi };
  let trS = 0, pdmS = 0, mdmS = 0;
  const dxs = new Array(n).fill(null);
  for (let i = 1; i < n; i++) {
    const b = bars[i], p = bars[i - 1];
    const tr = Math.max(b.h - b.l, Math.abs(b.h - p.c), Math.abs(b.l - p.c));
    const up = b.h - p.h;
    const dn = p.l - b.l;
    const pdm = up > dn && up > 0 ? up : 0;
    const mdm = dn > up && dn > 0 ? dn : 0;
    if (i <= period) {
      trS += tr; pdmS += pdm; mdmS += mdm;
      if (i === period) {
        const pdiV = trS ? (pdmS / trS) * 100 : 0;
        const mdiV = trS ? (mdmS / trS) * 100 : 0;
        pdi[i] = pdiV; mdi[i] = mdiV;
        dxs[i] = (pdiV + mdiV) ? (Math.abs(pdiV - mdiV) / (pdiV + mdiV)) * 100 : 0;
      }
    } else {
      trS = trS - trS / period + tr;
      pdmS = pdmS - pdmS / period + pdm;
      mdmS = mdmS - mdmS / period + mdm;
      const pdiV = trS ? (pdmS / trS) * 100 : 0;
      const mdiV = trS ? (mdmS / trS) * 100 : 0;
      pdi[i] = pdiV; mdi[i] = mdiV;
      dxs[i] = (pdiV + mdiV) ? (Math.abs(pdiV - mdiV) / (pdiV + mdiV)) * 100 : 0;
    }
  }
  let seed = null, sum = 0, cnt = 0;
  for (let i = period; i < n; i++) {
    if (dxs[i] == null) continue;
    if (seed === null) {
      sum += dxs[i]; cnt++;
      if (cnt === period) { seed = sum / period; adxOut[i] = seed; }
    } else { seed = (seed * (period - 1) + dxs[i]) / period; adxOut[i] = seed; }
  }
  return { adx: adxOut, plusDI: pdi, minusDI: mdi };
}

function roc(bars, period = 10) {
  const c = closesOf(bars);
  return c.map((v, i) => (i >= period && c[i - period] !== 0 ? ((v / c[i - period]) - 1) * 100 : null));
}

/* One-per-family confluence at bar i for a proposed side (+1 buy / -1 sell).
   ind = { closes, emaSlow, rsi, macdHist, pctb, adx, plusDI, minusDI } aligned arrays.
   Returns family verdicts + score 0..3; pass requires all three families.
   RSI and MACD are the SAME momentum family — counted once (research discipline). */
function confluenceAt(ind, i, side) {
  const at = (a) => (Array.isArray(a) ? a[i] : null);
  const prev = (a) => (Array.isArray(a) ? a[i - 1] : null);
  const close = at(ind.closes);
  const emaSlow = at(ind.emaSlow);
  const pdi = at(ind.plusDI), mdi = at(ind.minusDI);
  const diOk = pdi != null && mdi != null ? (side > 0 ? pdi > mdi : mdi > pdi) : null;
  const emaOk = close != null && emaSlow != null ? (side > 0 ? close > emaSlow : close < emaSlow) : null;
  const trend = diOk != null && emaOk != null ? (diOk || emaOk) : (diOk != null ? diOk : emaOk);

  const r = at(ind.rsi), rp = prev(ind.rsi);
  const h = at(ind.macdHist), hp = prev(ind.macdHist);
  let momentum = null;
  if (r != null) {
    if (side > 0) momentum = r < 70 && (rp == null || r >= rp || r < 45) && (h == null || hp == null || h >= hp || h > 0);
    else momentum = r > 30 && (rp == null || r <= rp || r > 55) && (h == null || hp == null || h <= hp || h < 0);
  }
  const pctb = at(ind.pctb);
  const volatility = pctb != null ? (side > 0 ? pctb < 0.95 : pctb > 0.05) : null;
  const regimeAdx = at(ind.adx);
  const score = [trend, momentum, volatility].filter((x) => x === true).length;
  return {
    trend: trend == null ? null : !!trend,
    momentum: momentum == null ? null : !!momentum,
    volatility: volatility == null ? null : !!volatility,
    adx: regimeAdx == null ? null : +regimeAdx.toFixed(2),
    trending: regimeAdx != null ? regimeAdx >= 20 : null,
    score,
    pass: trend === true && momentum === true && volatility === true,
  };
}

module.exports = { closesOf, sma, emaSeries, rsi, macd, bollinger, stochastic, adx, roc, confluenceAt };
