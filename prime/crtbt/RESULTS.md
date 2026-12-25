# CRT back-test (Nov 2026) — OANDA M5 candles 2025-11-02 → 2026-11-12, 9 markets (XAU XAG + 7 majors)
Rules: HTF candle1 range, candle2 sweeps CRL/CRH and closes back inside, LTF MSS (turtle soup) entry, SL beyond sweep, TP1 50% (half + BE), TP2 opposite CRT. Real spread + $6/lot commission. "win" = TP1 reached.
| variant | trades | /day | win% | net R | R/trade |
|---|---|---|---|---|---|
| 1H→5m plain | 755 | 2.0 | 58.7 | -173.7 | -0.23 |
| 1H→5m + 4H trend | 382 | 1.0 | 57.1 | -97.6 | -0.26 |
| 1H→5m TP1 closer (tp1f .5) | 115 | 0.3 | 61.7 | -22.1 | -0.19 |
| 1H strict (big range, big sweep, trend, 07-18 WAT) | 55 | 0.15 | 54.5 | -14.6 | -0.27 |
| 4H→15m plain | 282 | 0.75 | 53.9 | -51.6 | -0.18 |
| 4H→15m + daily trend | 159 | 0.43 | 49.7 | -38.6 | -0.24 |
| 4H limit at CRL/CRH retest | 903 | 2.4 | 42.3 | +1.1 | 0.00 (IN +12.5 / OUT -11.4) |
| grid 144 combos: best win% | 43 | 0.11 | 58.1 | -10.8 | -0.25 |
No variant above 62% win; none clearly profitable after costs. Code: fetch.js, bt.js, one.js, grid.js. Data ~/.cache/crtbt (re-fetch with fetch.js, ~1 min).

## Round 2 (option B "hunt for better filters") — bt2.js, search.js
- Added: entry at market / limit at CRL-CRH / limit inside the sweep wick (fib), exits TP1-only / TP2-only / split, BE, range max, sweep max, close-position, c1 colour, trend & counter-trend, prev-day-level / 20-bar swing confluence, sessions, SL buffer, hold time.
- FIXED an optimistic bug: a limit fill + stop in the same bar was skipped; now it counts as a loss. The best round-2 candidate (4H limit, +0.18/+0.42R) dropped to -23R after the fix.
- 9 markets, 3000 random configs: 566 have enough trades; only 4 profitable in both halves (Nov-Jun / Jul-Nov). That's about what luck produces. All 4 have 23-47% win rates, need counter-trend, ~120-240 trades.
- Highest win rate of ANY config across the year: 69.4%, and it loses money. Zero configs ≥70%.
- Gold only, 2500 configs: 109 valid, 8 profitable in both halves (weak), best win% 72.2% (loses money).
- Conclusion: there's no reliably profitable mechanical CRT version; 98% is impossible.

## Round 3 — "super advanced intelligent thinking machine" (ml.py, ml2.py; datasets via mkds.js)
- 24 features per setup (range/ATR, sweep depth, close position, candle bodies, 4H/D trend, prev-day level, 20-bar liquidity, volatility percentile, hour, weekday, RR, spread, symbol...).
- Gradient-boosting + logistic models, walk-forward monthly (train on the past only, predict the next month). Mar–Nov 2026 out-of-sample.
- Win/loss model: pushes win% from 38% → 55–71% on its most confident 2–10%, but EVERY slice still loses money (it learns to pick small targets). Best: 4H limit top 2% = 34 trades, 71% win, -0.02R.
- Profit model: best slice h1 limit pred>0.3 = 119 trades, 29% win, +0.07R (tot +8R) but monthly -26/-6/+3/+22/-6/+2/-10/-10/+4 → not stable.
- Verdict: AI selection doesn't create a CRT edge on this data. 98% impossible; no honest basis for live/auto-trade.
