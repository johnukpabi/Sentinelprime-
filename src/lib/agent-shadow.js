// Three advisory-only agent reviewers. They never alter a route, quality score, gate or alert.
// They surface feed integrity, independent market-regime context and modeled execution friction
// so the desk can collect forward evidence before any decision is made to promote a check.
const med = xs => {
  const a = xs.filter(Number.isFinite).sort((x, y) => x - y);
  if (!a.length) return 0;
  const m = a.length >> 1;
  return a.length & 1 ? a[m] : (a[m - 1] + a[m]) / 2;
};
const trendAt = (pk, k) => pk && pk.trend && k >= 0 && k < pk.trend.length ? pk.trend[k] || 0 : 0;

function assess(P, meta = {}) {
  const bars = P && P.m5 || [], n = bars.length, j = n - 1, a = P && P.asset || {}, now = meta.now || Date.now();
  const tail = bars.slice(-120), invalid = tail.filter(b => ![b.t, b.o, b.h, b.l, b.c].every(Number.isFinite) || b.h < Math.max(b.o, b.c) || b.l > Math.min(b.o, b.c) || b.h < b.l).length;
  const ranges = tail.slice(-60).map(b => b.h - b.l).filter(x => Number.isFinite(x) && x > 0), medianRange = med(ranges);
  const maxRangeRatio = medianRange ? Math.max(0, ...tail.slice(-12).map(b => Math.max(0, b.h - b.l) / medianRange)) : 0;
  const times = tail.slice(1).map((b, i) => b.t - tail[i].t).filter(x => x > 0), medGap = med(times);
  const maxGapRatio = medGap ? Math.max(0, ...times.map(x => x / medGap)) : 0;
  const feedAgeMs = Number.isFinite(meta.feedAt) ? Math.max(0, now - meta.feedAt) : null;
  const delayMs = Math.max(0, +meta.delayMin || 0) * 60e3;
  const freshnessPass = !meta.live || feedAgeMs == null || feedAgeMs <= 90e3 + delayMs;
  const gapPass = !meta.live || maxGapRatio <= 6;
  const spikePass = !meta.live || maxRangeRatio <= 12;
  const dataChecks = { bars: n >= 60, ohlc: invalid === 0, freshness: freshnessPass, gaps: gapPass, spike: spikePass };
  const dataState = n < 60 ? 'WAIT' : Object.values(dataChecks).every(Boolean) ? (meta.live ? 'PASS' : 'CLOSED') : 'WARN';

  const h1 = trendAt(P && P.p1, P && P.map1 ? P.map1[j] : -1), h4 = trendAt(P && P.p4, P && P.map4 ? P.map4[j] : -1), m15 = trendAt(P && P.p15, P && P.map15 ? P.map15[j] : -1);
  const atrs = P && P.p5 && P.p5.atr ? Array.from(P.p5.atr.slice(Math.max(0, j - 199), j + 1)).filter(Number.isFinite) : [];
  const atrPct = atrs.length ? Math.round(atrs.filter(x => x <= atrs[atrs.length - 1]).length / atrs.length * 100) : null;
  const closes = bars.slice(-25).map(b => b.c).filter(Number.isFinite), moves = closes.slice(1).map((c, i) => Math.abs(c - closes[i]));
  const efficiency = moves.length && moves.reduce((x, y) => x + y, 0) ? Math.abs(closes.at(-1) - closes[0]) / moves.reduce((x, y) => x + y, 0) : 0;
  const aligned = h1 !== 0 && h1 === h4;
  const regime = aligned && efficiency >= 0.45 ? `TREND ${h1 === 1 ? 'BUY' : 'SELL'}` : efficiency < 0.2 ? 'RANGE / CHOP' : h1 !== h4 ? 'MIXED 1H/4H' : 'TRANSITION';
  const regimeConfidence = (aligned ? 1 : 0) + (m15 !== 0 && m15 === h1 ? 1 : 0) + (efficiency >= 0.45 ? 1 : 0);

  const price = n ? bars[j].c : null, k1 = P && P.map1 ? P.map1[j] : -1, atr1 = P && P.p1 && P.p1.atr && k1 >= 0 ? P.p1.atr[k1] : null;
  const spreadModel = price != null ? (Number.isFinite(meta.spreadRate) ? meta.spreadRate : 0.0003) * price : null;
  const hwTarget = atr1 > 0 ? (+meta.hwTp || 0.2) * atr1 : null;
  const spreadToTargetPct = spreadModel != null && hwTarget > 0 ? Math.round(spreadModel / hwTarget * 1000) / 10 : null;
  const costState = spreadToTargetPct == null ? 'WAIT' : spreadToTargetPct <= (+meta.hwCostTp || 0.25) * 100 ? 'WITHIN MODEL LIMIT' : 'ABOVE MODEL LIMIT';

  return {
    version: 1, advisoryOnly: true,
    data: { state: dataState, checks: dataChecks, validBars: tail.length - invalid, invalidBars: invalid, feedAgeSec: feedAgeMs == null ? null : Math.round(feedAgeMs / 1000), maxWickRangeRatio: Math.round(maxRangeRatio * 10) / 10, maxGapRatio: Math.round(maxGapRatio * 10) / 10, live: !!meta.live, synthetic: !!meta.synthetic, source: meta.source || a.src || 'unknown' },
    regime: { label: regime, confidenceChecks: regimeConfidence, h1, h4, m15, atrPercentile: atrPct, efficiency: Math.round(efficiency * 100) / 100 },
    execution: { state: costState, spreadToHiwinTargetPct: spreadToTargetPct, model: 'configured spread estimate · not a broker quote' }
  };
}

module.exports = { assess };
