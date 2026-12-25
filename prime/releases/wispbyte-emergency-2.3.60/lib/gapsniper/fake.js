// GB_FX GAP SNIPER — v1.9.18 ⚠ FAKE-CANDLE filter + 📰 news candles.
// Tested on 2009–2026 OANDA candles, 30 markets (gapsniper/research/fake): a candle is "fake" when its move is not real trading —
// very low volume, a spread spike (bad price), the daily rollover hour (1H) or the weekend open (1H/4H).
// 1H: a fake candle 2 → next-candle gap only 60%/54% (old/new data) vs 70% normal. 4H: gaps with a fake candle −0.44R vs −0.34R per trade.
// Big news candles (≥ 3 ATR or a red-folder release inside the candle) are REAL: their gaps failed far less (57% vs 77%).
// Uses candle j and older only (no look-ahead).
'use strict';
const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: '2-digit', hour12: false });
const nyH = t => +fmt.format(new Date(t)) % 24;
const med = a => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
const WHY = { thin: 'very low volume', spread: 'spread spike (bad price)', roll: 'daily rollover hour', sunday: 'weekend open' };
function scan(b, atr, tf, cal, dur) {
  const out = new Map(), n = b.length, from = Math.max(1, n - 400), show = n - 250, hv = {};
  for (let j = from; j < n; j++) { const x = b[j], hk = tf === 'D' || tf === 'W' ? 0 : new Date(x.t).getUTCHours();
    if (j >= show && j >= from + 30) { const f = [];
      const h = hv[hk] || []; if (x.v > 0 && h.length >= 10 && x.v <= 0.35 * med(h.slice(-20))) f.push('thin');
      if (x.sp > 0 && (tf === 'H1' || tf === 'H4')) { const sp = med(b.slice(Math.max(0, j - 50), j).map(y => y.spc).filter(v => v > 0)); if (sp > 0 && x.sp >= 4 * sp) f.push('spread'); }
      if (tf === 'H1') { const hh = nyH(x.t); if (hh === 16 || hh === 17) f.push('roll'); }
      if ((tf === 'H1' || tf === 'H4') && x.t - b[j - 1].t > 30 * 3600e3) f.push('sunday');
      const a = atr[j - 1] || atr[j], big = a && x.h - x.l >= 3 * a, ev = (cal || []).find(e => e.t >= x.t && e.t < x.t + dur);
      const news = ev ? `${ev.country} ${ev.title}` : big ? 'very big candle (3+ ATR), news-type move' : null;
      if (f.length || news) out.set(j, { fake: f.map(k => WHY[k]), news });
    }
    if (x.v > 0) (hv[hk] = hv[hk] || []).push(x.v);
  }
  return out;
}
module.exports = { scan, WHY };
