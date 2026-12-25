'use strict';
/* ORACLE — YAHOO CANDLE SOURCE
   Pulls the SAME contract the broker quotes (ICE Brent BZ=F, WTI CL=F), so levels line up with
   the live market instead of OANDA's own Brent curve.

   Contract: pull(m, tf, n) → [{t,o,h,l,c,v}] oldest→newest, UTC aligned, closed bars only.
   Symbol map is explicit — a market is only routed here if it appears in YMAP.            */

const https = require('https');
const H = 3600e3, DAY = 864e5;

const YMAP = {
  UKOIL: 'BZ=F',      // ICE Brent front month  ← what the world calls Brent
  USOIL: 'CL=F',      // NYMEX WTI front month
};

const YTF = { m15: '15m', h1: '1h', h4: '1h', d1: '1d' };   // yahoo has no 4h → build from 1h; v2.1.84 adds 15m for the oil desk

function fetchJson(url, tries) {
  tries = tries || 3;
  return new Promise((resolve, reject) => {
    const go = k => {
      const req = https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, timeout: 15000 }, r => {
        let d = '';
        r.on('data', c => d += c);
        r.on('end', () => {
          try { resolve(JSON.parse(d)); }
          catch (e) { if (k > 1) setTimeout(() => go(k - 1), 1200); else reject(e); }
        });
      });
      req.on('error', e => { if (k > 1) setTimeout(() => go(k - 1), 1200); else reject(e); });
      req.on('timeout', () => { req.destroy(); if (k > 1) setTimeout(() => go(k - 1), 1200); else reject(new Error('timeout')); });
    };
    go(tries);
  });
}

async function raw(sym, tf, n) {
  const y = YMAP[sym]; if (!y) return null;
  const iv = YTF[tf] || '1h';
  // ask for enough bars: 4h needs 4× the 1h bars
  const want = tf === 'h4' ? n * 4 + 40 : n + 20;
  /* v2.1.84: 15m is only served 60 days back (≈5,600 bars) — ask for the widest range Yahoo allows */
  const range = iv === '1d' ? '10y' : iv === '15m' ? '60d' : (want > 700 ? '730d' : '60d');
  const url = 'https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(y) +
    '?interval=' + iv + '&range=' + range + '&includePrePost=false';
  const j = await fetchJson(url);
  const r = j && j.chart && j.chart.result && j.chart.result[0];
  if (!r || !r.timestamp) return null;
  const q = r.indicators.quote[0];
  const bars = [];
  for (let i = 0; i < r.timestamp.length; i++) {
    const o = q.open[i], h = q.high[i], l = q.low[i], c = q.close[i];
    if (o == null || h == null || l == null || c == null) continue;
    bars.push({ t: r.timestamp[i] * 1000, o: +o, h: +h, l: +l, c: +c, v: q.volume ? +q.volume[i] || 0 : 0 });
  }
  return bars;
}

/* aggregate 1h → 4h on UTC boundaries (00,04,08,12,16,20) */
function to4h(h1) {
  const out = [];
  let cur = null;
  for (const b of h1) {
    const slot = Math.floor(b.t / (4 * H)) * 4 * H;
    if (!cur || cur.t !== slot) {
      if (cur) out.push(cur);
      cur = { t: slot, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v };
    } else {
      cur.h = Math.max(cur.h, b.h);
      cur.l = Math.min(cur.l, b.l);
      cur.c = b.c;
      cur.v += b.v;
    }
  }
  if (cur) out.push(cur);
  return out;
}

/* the LAST bar yahoo returns is the still-forming one — drop it, the desk reads closed candles only */
function closedOnly(bars, tf) {
  const ms = { m15: 9e5, h1: H, h4: 4 * H, d1: DAY }[tf] || H;
  const now = Date.now();
  return bars.filter(b => b.t + ms <= now);
}

async function pull(m, tf, n) {
  const raw1 = await raw(m.sym, tf === 'h4' ? 'h1' : tf, n);
  if (!raw1 || !raw1.length) return null;
  let bars = tf === 'h4' ? to4h(raw1) : raw1;
  bars = closedOnly(bars, tf);
  return bars.slice(-n);
}

/* live quote = the newest print yahoo has, used for the price shown on screen */
async function liveQuote(m) {
  const y = YMAP[m.sym]; if (!y) return null;
  try {
    const j = await fetchJson('https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(y) +
      '?interval=1m&range=1d&includePrePost=false');
    const r = j && j.chart && j.chart.result && j.chart.result[0];
    if (!r || !r.meta) return null;
    const px = r.meta.regularMarketPrice;
    if (!(px > 0)) return null;
    return { px: +px, t: (r.meta.regularMarketTime || Math.floor(Date.now() / 1000)) * 1000, src: 'yahoo:' + y };
  } catch (e) { return null; }
}

module.exports = { pull, liveQuote, YMAP, to4h };
