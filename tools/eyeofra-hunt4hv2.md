# Eye of Ra — SOPHISTICATED-INDICATOR Hunt on TRUE OANDA 4H

- **Research only — liveDeploymentAllowed = false.** The strict gate still decides anything live.
- Method: pattern(12) x mode(10: raw/conf/score2/conf+Stochastic/conf+ROC/conf+ADX25/conf+Supertrend3/conf+EMA50slope/conf+BollingerWidthPct30/confAll) x plan(0.5R/1R) on TRUE OANDA NY-aligned 4H (2015->now); train 65% / purge 50 / test 35%; selection by TRAIN; test untouched. All indicators causal. Candidates tested = 12240 (multiple-testing inflation declared). Replay shared/cached across modes. BASE/DOUBLE/TRIPLE demo costs.
- Candidates tested: **12240** across 51 OANDA instruments · 100% club (≥5 test trades): **73** · with ≥20 test trades: **0**
- ⚠️ With 12240 combos tried, some 100%s are luck. Trust grows with test trade count — read the n column.

## 🏆 THE 100.00% CLUB — OANDA 4H frozen test

| # | Symbol | Pattern | Mode | Plan | Train win (n) | Test trades | Test exp BASE | Test exp TRIPLE |
|---|--------|---------|------|------|---------------|-------------|----------------|-----------------|
| 1 | NZDJPY | hammer | confST | 0.5R | 58.3% (24) | **14** | 0.3668 | 0.1003 |
| 2 | USDSEK | invertedHammer | confSlope | 0.5R | 64.3% (42) | **13** | 0.3144 | -0.0569 |
| 3 | AUDUSD | threeWhiteSoldiers | confST | 0.5R | 83.3% (6) | **11** | 0.4374 | 0.3122 |
| 4 | USDSEK | invertedHammer | confST | 0.5R | 65.8% (41) | **11** | 0.3403 | 0.0208 |
| 5 | AUDCHF | hammer | confRoc | 0.5R | 68.4% (19) | **9** | 0.3487 | 0.0462 |
| 6 | CADJPY | threeWhiteSoldiers | confRoc | 0.5R | 93.3% (15) | **9** | 0.4452 | 0.3355 |
| 7 | GBPCAD | threeWhiteSoldiers | conf | 0.5R | 62.5% (8) | **9** | 0.4311 | 0.2932 |
| 8 | GBPCAD | threeWhiteSoldiers | confStoch | 0.5R | 62.5% (8) | **9** | 0.4311 | 0.2932 |
| 9 | GBPCAD | threeWhiteSoldiers | confRoc | 0.5R | 71.4% (7) | **9** | 0.4311 | 0.2932 |
| 10 | GBPNZD | hangingMan | confWide | 0.5R | 56.0% (25) | **9** | 0.3187 | -0.0440 |
| 11 | AUDUSD | threeWhiteSoldiers | confAll | 0.5R | 80.0% (5) | **8** | 0.4357 | 0.3070 |
| 12 | EURCAD | shootingStar | confWide | 0.5R | 68.4% (19) | **8** | 0.3478 | 0.0435 |
| 13 | EURUSD | threeBlackCrows | confAdx25 | 0.5R | 75.0% (4) | **8** | 0.4190 | 0.2569 |
| 14 | JP225 | piercingLine | confAll | 0.5R | 69.2% (26) | **8** | 0.4031 | 0.2092 |
| 15 | UK100 | shootingStar | confAdx25 | 0.5R | 62.5% (8) | **8** | 0.3469 | 0.0406 |
| 16 | UK100 | shootingStar | confAdx25 | 1R | 37.5% (8) | **8** | 0.8469 | 0.5406 |
| 17 | XAUUSD | threeWhiteSoldiers | conf | 0.5R | 76.5% (17) | **8** | 0.4486 | 0.3457 |
| 18 | XAUUSD | threeWhiteSoldiers | confStoch | 0.5R | 76.5% (17) | **8** | 0.4486 | 0.3457 |
| 19 | AUDJPY | invertedHammer | confStoch | 0.5R | 81.3% (16) | **7** | 0.3592 | 0.0775 |
| 20 | AUDUSD | threeWhiteSoldiers | confSlope | 0.5R | 80.0% (5) | **7** | 0.4333 | 0.2998 |
| 21 | EURUSD | threeBlackCrows | confRoc | 0.5R | 60.0% (10) | **7** | 0.4150 | 0.2449 |
| 22 | NATGAS | threeWhiteSoldiers | confST | 0.5R | 78.6% (14) | **7** | 0.4598 | 0.3795 |
| 23 | NATGAS | threeWhiteSoldiers | confAll | 0.5R | 83.3% (12) | **7** | 0.4598 | 0.3795 |
| 24 | NZDJPY | invertedHammer | confStoch | 0.5R | 63.6% (22) | **7** | 0.3832 | 0.1497 |
| 25 | USDSGD | hammer | confWide | 0.5R | 52.6% (19) | **7** | 0.2935 | -0.1195 |
| 26 | USDSGD | hammer | confWide | 1R | 42.1% (19) | **7** | 0.7935 | 0.3805 |
| 27 | XAGUSD | hangingMan | confAdx25 | 0.5R | 66.7% (15) | **7** | 0.3486 | 0.0458 |
| 28 | XAUUSD | threeWhiteSoldiers | conf | 1R | 73.3% (15) | **7** | 0.9464 | 0.8391 |
| 29 | XAUUSD | threeWhiteSoldiers | confStoch | 1R | 73.3% (15) | **7** | 0.9464 | 0.8391 |
| 30 | XAUUSD | threeWhiteSoldiers | confWide | 0.5R | 90.9% (11) | **7** | 0.4514 | 0.3542 |
| 31 | CADCHF | hammer | confAdx25 | 0.5R | 75.0% (16) | **6** | 0.3574 | 0.0722 |
| 32 | CADJPY | threeWhiteSoldiers | confAll | 0.5R | 100.0% (10) | **6** | 0.4447 | 0.3342 |
| 33 | GBPCAD | threeWhiteSoldiers | confST | 0.5R | 100.0% (3) | **6** | 0.4307 | 0.2921 |
| 34 | GBPCAD | threeWhiteSoldiers | confAll | 0.5R | 100.0% (3) | **6** | 0.4307 | 0.2921 |
| 35 | NATGAS | threeWhiteSoldiers | confSlope | 0.5R | 72.7% (11) | **6** | 0.4576 | 0.3728 |
| 36 | SPX500 | threeWhiteSoldiers | confAdx25 | 0.5R | 66.7% (6) | **6** | 0.4360 | 0.3080 |
| 37 | USDSGD | threeBlackCrows | confSlope | 0.5R | 66.7% (9) | **6** | 0.4043 | 0.2128 |
| 38 | USDSGD | threeBlackCrows | confSlope | 1R | 44.4% (9) | **6** | 0.9043 | 0.7128 |
| 39 | XAUUSD | threeWhiteSoldiers | confRoc | 0.5R | 73.3% (15) | **6** | 0.4479 | 0.3436 |
| 40 | XAUUSD | threeWhiteSoldiers | confWide | 1R | 88.9% (9) | **6** | 0.9493 | 0.8479 |
| 41 | XPDUSD | threeBlackCrows | conf | 0.5R | 75.0% (8) | **6** | 0.4537 | 0.3610 |
| 42 | XPDUSD | threeBlackCrows | confStoch | 0.5R | 75.0% (8) | **6** | 0.4537 | 0.3610 |
| 43 | AUDJPY | invertedHammer | confAll | 0.5R | 71.4% (7) | **5** | 0.3512 | 0.0535 |
| 44 | AUDNZD | hangingMan | confStoch | 0.5R | 66.7% (15) | **5** | 0.1350 | -0.5951 |
| 45 | AUDNZD | hangingMan | confStoch | 1R | 60.0% (15) | **5** | 0.6350 | -0.0951 |
| 46 | CADJPY | hammer | confAll | 0.5R | 75.0% (4) | **5** | 0.3842 | 0.1526 |
| 47 | CADJPY | hammer | confAll | 1R | 50.0% (4) | **5** | 0.8842 | 0.6526 |
| 48 | CADJPY | threeWhiteSoldiers | confAll | 1R | 87.5% (8) | **5** | 0.9415 | 0.8244 |
| 49 | CADJPY | threeBlackCrows | confWide | 0.5R | 25.0% (4) | **5** | 0.4478 | 0.3433 |
| 50 | EURCAD | hammer | confAll | 0.5R | 100.0% (2) | **5** | 0.2852 | -0.1445 |
| 51 | EURCHF | hammer | confAdx25 | 0.5R | 50.0% (14) | **5** | 0.2922 | -0.1233 |
| 52 | EURCHF | hammer | confAdx25 | 1R | 28.6% (14) | **5** | 0.7922 | 0.3767 |
| 53 | EURNZD | threeWhiteSoldiers | confST | 0.5R | 75.0% (8) | **5** | 0.4362 | 0.3085 |
| 54 | EURNZD | threeWhiteSoldiers | confAll | 0.5R | 75.0% (8) | **5** | 0.4362 | 0.3085 |
| 55 | EURUSD | threeBlackCrows | confAll | 0.5R | 42.9% (7) | **5** | 0.4101 | 0.2302 |
| 56 | GBPUSD | invertedHammer | confAll | 0.5R | 66.7% (6) | **5** | 0.3167 | -0.0499 |
| 57 | GBPUSD | invertedHammer | confAll | 1R | 50.0% (6) | **5** | 0.8167 | 0.4501 |
| 58 | GBPUSD | hangingMan | confAll | 0.5R | 75.0% (4) | **5** | 0.3045 | -0.0866 |
| 59 | GBPUSD | hangingMan | confAll | 1R | 75.0% (4) | **5** | 0.8045 | 0.4134 |
| 60 | USDJPY | threeWhiteSoldiers | confSlope | 0.5R | 90.9% (11) | **5** | 0.4188 | 0.2563 |
| 61 | USDJPY | threeWhiteSoldiers | confWide | 0.5R | 93.3% (15) | **5** | 0.4344 | 0.3033 |
| 62 | USDMXN | threeWhiteSoldiers | conf | 0.5R | 63.6% (11) | **5** | 0.4341 | 0.3023 |
| 63 | USDMXN | threeWhiteSoldiers | conf | 1R | 54.5% (11) | **5** | 0.9341 | 0.8023 |
| 64 | USDMXN | threeWhiteSoldiers | confStoch | 0.5R | 63.6% (11) | **5** | 0.4341 | 0.3023 |
| 65 | USDMXN | threeWhiteSoldiers | confStoch | 1R | 54.5% (11) | **5** | 0.9341 | 0.8023 |
| 66 | USDMXN | threeWhiteSoldiers | confWide | 0.5R | 57.1% (7) | **5** | 0.4341 | 0.3023 |
| 67 | USDMXN | threeWhiteSoldiers | confWide | 1R | 57.1% (7) | **5** | 0.9341 | 0.8023 |
| 68 | USDSEK | invertedHammer | confAdx25 | 0.5R | 64.3% (14) | **5** | 0.2976 | -0.1072 |
| 69 | XAUUSD | threeWhiteSoldiers | confRoc | 1R | 69.2% (13) | **5** | 0.9447 | 0.8340 |
| 70 | XAUUSD | threeWhiteSoldiers | confAdx25 | 0.5R | 100.0% (4) | **5** | 0.4533 | 0.3599 |
| 71 | XAUUSD | threeWhiteSoldiers | confSlope | 0.5R | 71.4% (7) | **5** | 0.4471 | 0.3413 |
| 72 | XAUUSD | threeWhiteSoldiers | confSlope | 1R | 66.7% (6) | **5** | 0.9471 | 0.8413 |
| 73 | XPDUSD | threeBlackCrows | confST | 0.5R | 66.7% (3) | **5** | 0.4561 | 0.3683 |

## Indicator-stack lift (per mode, test ≥15 trades)

| Mode | Combos | Club (≥5) | Club ≥20 | Best test win | Positive triple-exp combos |
|------|--------|-----------|----------|---------------|----------------------------|
| raw | 1224 | 0 | 0 | 85.00% | 32/1216 |
| conf | 1224 | 6 | 0 | 93.33% | 11/946 |
| score2 | 1224 | 0 | 0 | 83.33% | 28/1175 |
| confStoch | 1224 | 10 | 0 | 93.75% | 12/671 |
| confRoc | 1224 | 6 | 0 | 93.33% | 6/762 |
| confAdx25 | 1224 | 10 | 0 | 86.67% | 13/533 |
| confST | 1224 | 7 | 0 | 88.24% | 6/763 |
| confSlope | 1224 | 8 | 0 | 88.89% | 7/814 |
| confWide | 1224 | 10 | 0 | 90.91% | 10/700 |
| confAll | 1224 | 16 | 0 | 94.44% | 16/398 |

## Top 25 by OANDA 4H test win rate (≥15 test trades)

| Symbol | Pattern | Mode | Plan | Train win (n) | Test win | Test n | Test exp TRIPLE |
|--------|---------|------|------|---------------|----------|--------|-----------------|
| USDCAD | piercingLine | confAll | 0.5R | 55.0% (20) | 94.44% | 18 | 0.0440 |
| EURPLN | invertedHammer | confStoch | 0.5R | 51.8% (27) | 93.75% | 16 | -0.2621 |
| AUDCHF | hammer | conf | 0.5R | 66.7% (27) | 93.33% | 15 | -0.0648 |
| EURUSD | invertedHammer | confRoc | 0.5R | 45.2% (31) | 93.33% | 15 | -0.2520 |
| XCUUSD | darkCloudCover | confWide | 0.5R | 67.2% (64) | 90.91% | 33 | 0.0476 |
| USOIL | morningStar | confAll | 0.5R | 48.1% (27) | 90.48% | 21 | 0.1374 |
| UKOIL | morningStar | confAll | 0.5R | 57.7% (26) | 90.00% | 20 | 0.1356 |
| USDMXN | piercingLine | confStoch | 0.5R | 72.0% (50) | 89.47% | 19 | -0.0785 |
| AUDUSD | threeWhiteSoldiers | conf | 0.5R | 83.3% (12) | 88.89% | 18 | 0.1512 |
| AUDUSD | threeWhiteSoldiers | confStoch | 0.5R | 83.3% (12) | 88.89% | 18 | 0.1512 |
| NZDJPY | hammer | confSlope | 0.5R | 53.6% (28) | 88.89% | 18 | -0.0966 |
| UK100 | eveningStar | confAll | 0.5R | 71.0% (38) | 88.89% | 18 | 0.0765 |
| CADJPY | hammer | confST | 0.5R | 76.2% (21) | 88.24% | 17 | -0.1511 |
| EURPLN | invertedHammer | confWide | 0.5R | 70.6% (34) | 87.50% | 16 | -0.3935 |
| USDCHF | piercingLine | confAll | 0.5R | 66.7% (21) | 87.50% | 16 | -0.0367 |
| USOIL | hammer | confSlope | 0.5R | 72.2% (36) | 87.50% | 16 | 0.0379 |
| GBPCAD | darkCloudCover | confAll | 0.5R | 71.0% (31) | 86.67% | 15 | -0.0863 |
| GBPNZD | hangingMan | conf | 0.5R | 61.5% (39) | 86.67% | 15 | -0.2251 |
| UK100 | morningStar | confAdx25 | 0.5R | 58.8% (34) | 86.67% | 15 | 0.0193 |
| UKOIL | hammer | conf | 0.5R | 53.1% (32) | 86.67% | 15 | 0.0458 |
| XAGUSD | hangingMan | confST | 0.5R | 70.6% (34) | 86.67% | 15 | -0.2276 |
| XCUUSD | piercingLine | confAdx25 | 0.5R | 59.5% (37) | 86.67% | 15 | 0.0043 |
| USDSGD | darkCloudCover | confAdx25 | 0.5R | 85.4% (41) | 85.71% | 28 | -0.2391 |
| EURUSD | invertedHammer | conf | 0.5R | 45.2% (42) | 85.71% | 21 | -0.3745 |
| EURSGD | threeBlackCrows | raw | 0.5R | 68.8% (32) | 85.00% | 20 | 0.0570 |

_Runtime 1590s · generated by `tools/eyeofra-hunt4hv2.js` · research only._
