/* VANE SENTINEL indicator math - computed on the visible slice only (no lookahead). */
(function (window) {
  'use strict';

  function smaArr(v, p) {
    const o = Array(v.length).fill(null);
    let s = 0;
    for (let i = 0; i < v.length; i++) {
      if (v[i] == null) { s = 0; continue; }
      s += v[i];
      if (i >= p && v[i - p] != null) s -= v[i - p];
      if (i >= p - 1) o[i] = s / p;
    }
    return o;
  }
  function smaNullable(v, p) {
    const o = Array(v.length).fill(null);
    for (let i = p - 1; i < v.length; i++) {
      let s = 0, ok = true;
      for (let j = i - p + 1; j <= i; j++) {
        if (v[j] == null) { ok = false; break; }
        s += v[j];
      }
      if (ok) o[i] = s / p;
    }
    return o;
  }
  function emaArr(v, p) {
    const o = Array(v.length).fill(null);
    const k = 2 / (p + 1);
    let prev = null, sum = 0, count = 0;
    for (let i = 0; i < v.length; i++) {
      const x = v[i];
      if (x == null) continue;
      if (prev == null) {
        sum += x; count++;
        if (count === p) { prev = sum / p; o[i] = prev; }
      } else {
        prev = x * k + prev * (1 - k);
        o[i] = prev;
      }
    }
    return o;
  }
  function rsiArr(c, p = 14) {
    const o = Array(c.length).fill(null);
    if (c.length <= p) return o;
    let g = 0, l = 0;
    for (let i = 1; i <= p; i++) {
      const d = c[i] - c[i - 1];
      if (d >= 0) g += d; else l -= d;
    }
    g /= p; l /= p;
    o[p] = l === 0 ? 100 : 100 - 100 / (1 + g / l);
    for (let i = p + 1; i < c.length; i++) {
      const d = c[i] - c[i - 1];
      const up = d > 0 ? d : 0;
      const dn = d < 0 ? -d : 0;
      g = (g * (p - 1) + up) / p;
      l = (l * (p - 1) + dn) / p;
      o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l);
    }
    return o;
  }
  function lastVal(arr) {
    for (let i = arr.length - 1; i >= 0; i--) if (arr[i] != null) return arr[i];
    return null;
  }
  function valAt(arr, idx) {
    for (let i = Math.min(idx, arr.length - 1); i >= 0; i--) if (arr[i] != null) return arr[i];
    return null;
  }
  function lastATR(a) {
    if (a.length < 2) return null;
    let s = 0, n = 0;
    for (let i = Math.max(1, a.length - 14); i < a.length; i++) {
      const tr = Math.max(a[i].h - a[i].l, Math.abs(a[i].h - a[i - 1].c), Math.abs(a[i].l - a[i - 1].c));
      s += tr; n++;
    }
    return n ? s / n : null;
  }

  function compute(a) {
    const c = a.map(x => x.c);
    const ema20 = emaArr(c, 20);
    const ema9 = emaArr(c, 9);
    const ema21 = emaArr(c, 21);
    const sma50 = smaArr(c, 50);
    const mid = smaArr(c, 20);
    const up = Array(c.length).fill(null);
    const dn = Array(c.length).fill(null);
    for (let i = 19; i < c.length; i++) {
      const slice = c.slice(i - 19, i + 1);
      const mean = slice.reduce((s, v) => s + v, 0) / slice.length;
      const sd = Math.sqrt(slice.reduce((s, v) => s + (v - mean) * (v - mean), 0) / slice.length);
      up[i] = mean + 2 * sd;
      dn[i] = mean - 2 * sd;
    }
    let pv = 0, vv = 0, vwDay = null;
    const vwap = a.map(x => {
      const day = Math.floor(x.t / 86400000);   /* v2.3.101: VWAP anchors to the UTC day/session, resets daily (was slice-start) */
      if (vwDay !== day) { vwDay = day; pv = 0; vv = 0; }
      const tp = (x.h + x.l + x.c) / 3;
      pv += tp * x.v; vv += x.v;
      return vv ? pv / vv : null;
    });
    const rsi = rsiArr(c, 14);
    const e12 = emaArr(c, 12), e26 = emaArr(c, 26);
    const macd = c.map((_, i) => (e12[i] == null || e26[i] == null) ? null : e12[i] - e26[i]);
    const signal = emaArr(macd, 9);
    const hist = macd.map((v, i) => (v == null || signal[i] == null) ? null : v - signal[i]);

    const raw = Array(c.length).fill(null);
    for (let i = 13; i < a.length; i++) {
      let hh = -Infinity, ll = Infinity;
      for (let j = i - 13; j <= i; j++) { hh = Math.max(hh, a[j].h); ll = Math.min(ll, a[j].l); }
      raw[i] = hh === ll ? 50 : 100 * (a[i].c - ll) / (hh - ll);
    }
    const stochK = smaNullable(raw, 3);
    const stochD = smaNullable(stochK, 3);

    return { ema20, ema9, ema21, sma50, mid, up, dn, vwap, rsi, macd, signal, hist, stochK, stochD, atr: lastATR(a) };
  }

  window.VaneIndicators = { compute, lastVal, valAt, smaArr, emaArr };
})(window);
