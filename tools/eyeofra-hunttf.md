# Eye of Ra — ALL-TIMEFRAME Sophisticated Hunt (TRUE OANDA)

- **Research only — liveDeploymentAllowed = false.** The strict gate still decides anything live.
- Method: pattern(12) x mode(11 incl confHTF completed-HigherTF EMA50 agreement) x plan(0.5R/1R) on TRUE OANDA data: 4H native + 1D/1W aggregated from 4H (17:00 ET trading days), 2015->now; per-TF frozen split train 65% / purge 50 / test 35%; selection by TRAIN; test untouched. All indicators causal. Candidates tested = 40238 (multiple-testing inflation declared). Replay shared/cached across modes. BASE/DOUBLE/TRIPLE demo costs.
- Candidates tested: **40238** across 51 instruments × 1D/1W/4H · 100% club (≥5 test trades): **251** · ≥20 test trades: **0** · by TF: 1D=77 · 1W=90 · 4H=84
- ⚠️ With 40238 combos tried, some 100%s are luck. Trust grows with test trade count — read the n column.

## 🏆 THE 100.00% CLUB — all timeframes, frozen tests

| # | Symbol | TF | Pattern | Mode | Plan | Train win (n) | Test trades | Test exp BASE | Test exp TRIPLE |
|---|--------|----|---------|------|------|---------------|-------------|----------------|-----------------|
| 1 | USDSEK | 1D | morningStar | conf | 0.5R | 62.1% (29) | **16** | 0.4147 | 0.2440 |
| 2 | AUDUSD | 1D | bullishEngulfing | confAll | 0.5R | 68.8% (16) | **15** | 0.4221 | 0.2663 |
| 3 | NZDJPY | 4H | hammer | confST | 0.5R | 58.3% (24) | **14** | 0.3668 | 0.1003 |
| 4 | USDSEK | 1D | morningStar | confSlope | 0.5R | 64.0% (25) | **13** | 0.4161 | 0.2482 |
| 5 | USDSEK | 4H | invertedHammer | confSlope | 0.5R | 64.3% (42) | **13** | 0.3144 | -0.0569 |
| 6 | GBPNZD | 1D | piercingLine | confST | 0.5R | 62.5% (8) | **12** | 0.3912 | 0.1737 |
| 7 | AUDCHF | 4H | hammer | confHTF | 0.5R | 66.7% (18) | **12** | 0.3367 | 0.0100 |
| 8 | USDSEK | 1D | morningStar | confStoch | 0.5R | 65.0% (20) | **11** | 0.4138 | 0.2413 |
| 9 | USDSEK | 1D | morningStar | confST | 0.5R | 61.1% (18) | **11** | 0.4181 | 0.2544 |
| 10 | USDSEK | 1D | morningStar | confHTF | 0.5R | 66.7% (24) | **11** | 0.4160 | 0.2480 |
| 11 | USDSGD | 1D | eveningStar | confRoc | 0.5R | 85.7% (14) | **11** | 0.3854 | 0.1563 |
| 12 | USDSGD | 1D | eveningStar | confST | 0.5R | 79.0% (19) | **11** | 0.3860 | 0.1580 |
| 13 | GBPJPY | 1W | bullishEngulfing | conf | 0.5R | 83.3% (6) | **11** | 0.4362 | 0.3085 |
| 14 | GBPJPY | 1W | bullishEngulfing | confHTF | 0.5R | 83.3% (6) | **11** | 0.4362 | 0.3085 |
| 15 | AUDUSD | 4H | threeWhiteSoldiers | confST | 0.5R | 83.3% (6) | **11** | 0.4374 | 0.3122 |
| 16 | USDSEK | 4H | invertedHammer | confST | 0.5R | 65.8% (41) | **11** | 0.3403 | 0.0208 |
| 17 | USDSEK | 1D | morningStar | confRoc | 0.5R | 61.1% (18) | **10** | 0.4182 | 0.2547 |
| 18 | XAGUSD | 1D | darkCloudCover | confST | 0.5R | 77.8% (27) | **10** | 0.4253 | 0.2760 |
| 19 | XAUUSD | 1D | morningStar | confStoch | 0.5R | 89.5% (19) | **10** | 0.4421 | 0.3264 |
| 20 | GBPJPY | 1W | bullishEngulfing | conf | 1R | 50.0% (6) | **10** | 0.9338 | 0.8015 |
| 21 | GBPJPY | 1W | bullishEngulfing | confHTF | 1R | 50.0% (6) | **10** | 0.9338 | 0.8015 |
| 22 | USDJPY | 1W | bullishEngulfing | raw | 0.5R | 73.9% (23) | **10** | 0.4385 | 0.3154 |
| 23 | USDJPY | 1W | bullishEngulfing | score2 | 0.5R | 68.4% (19) | **10** | 0.4385 | 0.3154 |
| 24 | GBPAUD | 1D | eveningStar | confRoc | 0.5R | 69.2% (13) | **9** | 0.4113 | 0.2340 |
| 25 | NATGAS | 1D | eveningStar | confRoc | 0.5R | 47.6% (21) | **9** | 0.4220 | 0.2661 |
| 26 | XAGUSD | 1D | darkCloudCover | confRoc | 0.5R | 72.2% (18) | **9** | 0.4220 | 0.2661 |
| 27 | GBPJPY | 1W | bullishEngulfing | confStoch | 0.5R | 75.0% (4) | **9** | 0.4397 | 0.3190 |
| 28 | AUDCHF | 4H | hammer | confRoc | 0.5R | 68.4% (19) | **9** | 0.3487 | 0.0462 |
| 29 | AUDJPY | 4H | threeWhiteSoldiers | confHTF | 0.5R | 50.0% (8) | **9** | 0.4432 | 0.3297 |
| 30 | CADJPY | 4H | threeWhiteSoldiers | confRoc | 0.5R | 93.3% (15) | **9** | 0.4452 | 0.3355 |
| 31 | GBPCAD | 4H | threeWhiteSoldiers | conf | 0.5R | 62.5% (8) | **9** | 0.4311 | 0.2932 |
| 32 | GBPCAD | 4H | threeWhiteSoldiers | confStoch | 0.5R | 62.5% (8) | **9** | 0.4311 | 0.2932 |
| 33 | GBPCAD | 4H | threeWhiteSoldiers | confRoc | 0.5R | 71.4% (7) | **9** | 0.4311 | 0.2932 |
| 34 | GBPNZD | 4H | hangingMan | confWide | 0.5R | 56.0% (25) | **9** | 0.3187 | -0.0440 |
| 35 | AUDNZD | 1D | shootingStar | score2 | 0.5R | 79.2% (24) | **8** | 0.3598 | 0.0794 |
| 36 | USDJPY | 1D | hammer | conf | 0.5R | 85.7% (7) | **8** | 0.3931 | 0.1792 |
| 37 | USDJPY | 1D | hammer | confST | 0.5R | 75.0% (4) | **8** | 0.3931 | 0.1792 |
| 38 | USDJPY | 1D | hammer | confSlope | 0.5R | 83.3% (6) | **8** | 0.3931 | 0.1792 |
| 39 | USDSEK | 1D | morningStar | confWide | 0.5R | 68.8% (16) | **8** | 0.4206 | 0.2618 |
| 40 | USDSEK | 1D | morningStar | confWide | 1R | 62.5% (16) | **8** | 0.9206 | 0.7618 |
| 41 | XAGUSD | 1D | darkCloudCover | confWide | 0.5R | 70.6% (17) | **8** | 0.4289 | 0.2867 |
| 42 | AUDUSD | 1W | bullishEngulfing | raw | 0.5R | 63.0% (27) | **8** | 0.4315 | 0.2946 |
| 43 | AUDUSD | 1W | bullishEngulfing | score2 | 0.5R | 64.0% (25) | **8** | 0.4315 | 0.2946 |
| 44 | GBPJPY | 1W | bullishEngulfing | confStoch | 1R | 75.0% (4) | **8** | 0.9372 | 0.8116 |
| 45 | GBPJPY | 1W | bullishEngulfing | confRoc | 0.5R | 83.3% (6) | **8** | 0.4286 | 0.2859 |
| 46 | GBPJPY | 1W | bullishEngulfing | confRoc | 1R | 50.0% (6) | **8** | 0.9286 | 0.7859 |
| 47 | GBPJPY | 1W | bullishEngulfing | confST | 0.5R | 80.0% (5) | **8** | 0.4286 | 0.2859 |
| 48 | GBPJPY | 1W | bullishEngulfing | confST | 1R | 40.0% (5) | **8** | 0.9286 | 0.7859 |
| 49 | GBPJPY | 1W | bullishEngulfing | confSlope | 0.5R | 100.0% (4) | **8** | 0.4286 | 0.2859 |
| 50 | GBPJPY | 1W | bullishEngulfing | confSlope | 1R | 50.0% (4) | **8** | 0.9286 | 0.7859 |
| 51 | USDMXN | 1W | morningStar | raw | 0.5R | 77.8% (9) | **8** | 0.4054 | 0.2161 |
| 52 | XAUUSD | 1W | bullishEngulfing | raw | 0.5R | 70.0% (20) | **8** | 0.4291 | 0.2874 |
| 53 | XAUUSD | 1W | bullishEngulfing | raw | 1R | 52.6% (19) | **8** | 0.9291 | 0.7874 |
| 54 | AUDUSD | 4H | threeWhiteSoldiers | confAll | 0.5R | 80.0% (5) | **8** | 0.4357 | 0.3070 |
| 55 | EURCAD | 4H | shootingStar | confWide | 0.5R | 68.4% (19) | **8** | 0.3478 | 0.0435 |
| 56 | EURUSD | 4H | threeBlackCrows | confAdx25 | 0.5R | 75.0% (4) | **8** | 0.4190 | 0.2569 |
| 57 | JP225 | 4H | piercingLine | confAll | 0.5R | 69.2% (26) | **8** | 0.4031 | 0.2092 |
| 58 | UK100 | 4H | shootingStar | confAdx25 | 0.5R | 62.5% (8) | **8** | 0.3469 | 0.0406 |
| 59 | UK100 | 4H | shootingStar | confAdx25 | 1R | 37.5% (8) | **8** | 0.8469 | 0.5406 |
| 60 | XAUUSD | 4H | threeWhiteSoldiers | conf | 0.5R | 76.5% (17) | **8** | 0.4486 | 0.3457 |
| 61 | XAUUSD | 4H | threeWhiteSoldiers | confStoch | 0.5R | 76.5% (17) | **8** | 0.4486 | 0.3457 |
| 62 | CHFJPY | 1D | piercingLine | confRoc | 0.5R | 40.0% (15) | **7** | 0.3846 | 0.1539 |
| 63 | JP225 | 1D | eveningStar | confRoc | 0.5R | 84.2% (19) | **7** | 0.4174 | 0.2522 |
| 64 | UK100 | 1D | bullishEngulfing | confAdx25 | 0.5R | 71.4% (7) | **7** | 0.4429 | 0.3288 |
| 65 | UK100 | 1D | bullishEngulfing | confAdx25 | 1R | 42.9% (7) | **7** | 0.9429 | 0.8288 |
| 66 | US30 | 1D | bearishEngulfing | confST | 0.5R | 65.0% (20) | **7** | 0.4300 | 0.2900 |
| 67 | USDCHF | 1D | piercingLine | confSlope | 0.5R | 58.3% (24) | **7** | 0.3806 | 0.1418 |
| 68 | USDJPY | 1D | hammer | confHTF | 0.5R | 75.0% (4) | **7** | 0.3904 | 0.1713 |
| 69 | XAGUSD | 1D | darkCloudCover | confSlope | 0.5R | 76.9% (26) | **7** | 0.4183 | 0.2550 |
| 70 | XPDUSD | 1D | morningStar | confWide | 0.5R | 65.0% (20) | **7** | 0.4220 | 0.2659 |
| 71 | USDMXN | 1W | morningStar | score2 | 0.5R | 77.8% (9) | **7** | 0.3985 | 0.1954 |
| 72 | USDZAR | 1W | piercingLine | raw | 0.5R | 88.9% (9) | **7** | 0.3775 | 0.1326 |
| 73 | XPDUSD | 1W | bullishEngulfing | raw | 0.5R | 77.3% (22) | **7** | 0.4346 | 0.3039 |
| 74 | AUDJPY | 4H | invertedHammer | confStoch | 0.5R | 81.3% (16) | **7** | 0.3592 | 0.0775 |
| 75 | AUDUSD | 4H | threeWhiteSoldiers | confSlope | 0.5R | 80.0% (5) | **7** | 0.4333 | 0.2998 |
| 76 | EURNZD | 4H | threeWhiteSoldiers | confHTF | 0.5R | 50.0% (10) | **7** | 0.4305 | 0.2916 |
| 77 | EURUSD | 4H | threeBlackCrows | confRoc | 0.5R | 60.0% (10) | **7** | 0.4150 | 0.2449 |
| 78 | NATGAS | 4H | threeWhiteSoldiers | confST | 0.5R | 78.6% (14) | **7** | 0.4598 | 0.3795 |
| 79 | NATGAS | 4H | threeWhiteSoldiers | confAll | 0.5R | 83.3% (12) | **7** | 0.4598 | 0.3795 |
| 80 | NZDJPY | 4H | invertedHammer | confStoch | 0.5R | 63.6% (22) | **7** | 0.3832 | 0.1497 |
| 81 | USDSGD | 4H | hammer | confWide | 0.5R | 52.6% (19) | **7** | 0.2935 | -0.1195 |
| 82 | USDSGD | 4H | hammer | confWide | 1R | 42.1% (19) | **7** | 0.7935 | 0.3805 |
| 83 | XAGUSD | 4H | hangingMan | confAdx25 | 0.5R | 66.7% (15) | **7** | 0.3486 | 0.0458 |
| 84 | XAUUSD | 4H | threeWhiteSoldiers | conf | 1R | 73.3% (15) | **7** | 0.9464 | 0.8391 |
| 85 | XAUUSD | 4H | threeWhiteSoldiers | confStoch | 1R | 73.3% (15) | **7** | 0.9464 | 0.8391 |
| 86 | XAUUSD | 4H | threeWhiteSoldiers | confWide | 0.5R | 90.9% (11) | **7** | 0.4514 | 0.3542 |
| 87 | XAUUSD | 4H | threeWhiteSoldiers | confHTF | 0.5R | 71.4% (7) | **7** | 0.4497 | 0.3490 |
| 88 | CHFJPY | 1D | piercingLine | confWide | 0.5R | 30.0% (10) | **6** | 0.3792 | 0.1375 |
| 89 | EURCAD | 1D | piercingLine | confST | 0.5R | 61.5% (13) | **6** | 0.3813 | 0.1439 |
| 90 | EURSGD | 1D | morningStar | confStoch | 0.5R | 70.8% (24) | **6** | 0.4064 | 0.2191 |
| 91 | GBPAUD | 1D | eveningStar | confWide | 0.5R | 75.0% (8) | **6** | 0.4080 | 0.2241 |
| 92 | GBPNZD | 1D | threeWhiteSoldiers | raw | 0.5R | 71.4% (7) | **6** | 0.4592 | 0.3777 |
| 93 | GER40 | 1D | bullishEngulfing | confAdx25 | 0.5R | 80.0% (5) | **6** | 0.4347 | 0.3042 |
| 94 | NZDUSD | 1D | bullishEngulfing | confAll | 0.5R | 73.7% (19) | **6** | 0.4278 | 0.2835 |
| 95 | USDCHF | 1D | piercingLine | confRoc | 0.5R | 52.9% (17) | **6** | 0.3833 | 0.1498 |
| 96 | USDSEK | 1D | morningStar | confAll | 0.5R | 60.0% (5) | **6** | 0.4205 | 0.2616 |
| 97 | USOIL | 1D | piercingLine | confStoch | 0.5R | 100.0% (6) | **6** | 0.4179 | 0.2538 |
| 98 | USOIL | 1D | piercingLine | confST | 0.5R | 85.7% (14) | **6** | 0.4145 | 0.2435 |
| 99 | CHFJPY | 1W | hammer | raw | 0.5R | 28.6% (7) | **6** | 0.3833 | 0.1499 |
| 100 | EURPLN | 1W | invertedHammer | raw | 0.5R | 66.7% (6) | **6** | 0.2199 | -0.3404 |
| 101 | EURPLN | 1W | invertedHammer | raw | 1R | 50.0% (6) | **6** | 0.7199 | 0.1596 |
| 102 | GBPJPY | 1W | bullishEngulfing | confAll | 0.5R | 66.7% (3) | **6** | 0.4314 | 0.2942 |
| 103 | GBPJPY | 1W | bullishEngulfing | confAll | 1R | 66.7% (3) | **6** | 0.9314 | 0.7942 |
| 104 | USDJPY | 1W | bullishEngulfing | conf | 0.5R | 75.0% (4) | **6** | 0.4414 | 0.3241 |
| 105 | USDJPY | 1W | bullishEngulfing | confSlope | 0.5R | 75.0% (4) | **6** | 0.4414 | 0.3241 |
| 106 | USDJPY | 1W | bullishEngulfing | confHTF | 0.5R | 75.0% (4) | **6** | 0.4414 | 0.3241 |
| 107 | USDZAR | 1W | piercingLine | score2 | 0.5R | 88.9% (9) | **6** | 0.3775 | 0.1325 |
| 108 | XCUUSD | 1W | bullishEngulfing | raw | 0.5R | 64.7% (17) | **6** | 0.4311 | 0.2933 |
| 109 | XCUUSD | 1W | bullishEngulfing | conf | 0.5R | 75.0% (8) | **6** | 0.4311 | 0.2933 |
| 110 | XCUUSD | 1W | bullishEngulfing | score2 | 0.5R | 62.5% (16) | **6** | 0.4311 | 0.2933 |
| 111 | XCUUSD | 1W | bullishEngulfing | confHTF | 0.5R | 75.0% (8) | **6** | 0.4311 | 0.2933 |
| 112 | XPDUSD | 1W | bullishEngulfing | score2 | 0.5R | 81.0% (21) | **6** | 0.4376 | 0.3127 |
| 113 | CADCHF | 4H | hammer | confAdx25 | 0.5R | 75.0% (16) | **6** | 0.3574 | 0.0722 |
| 114 | CADJPY | 4H | threeWhiteSoldiers | confAll | 0.5R | 100.0% (10) | **6** | 0.4447 | 0.3342 |
| 115 | GBPCAD | 4H | threeWhiteSoldiers | confST | 0.5R | 100.0% (3) | **6** | 0.4307 | 0.2921 |
| 116 | GBPCAD | 4H | threeWhiteSoldiers | confAll | 0.5R | 100.0% (3) | **6** | 0.4307 | 0.2921 |
| 117 | GBPCAD | 4H | threeWhiteSoldiers | confHTF | 0.5R | 100.0% (1) | **6** | 0.4232 | 0.2696 |
| 118 | NATGAS | 4H | threeWhiteSoldiers | confSlope | 0.5R | 72.7% (11) | **6** | 0.4576 | 0.3728 |
| 119 | SPX500 | 4H | threeWhiteSoldiers | confAdx25 | 0.5R | 66.7% (6) | **6** | 0.4360 | 0.3080 |
| 120 | USDJPY | 4H | threeWhiteSoldiers | confHTF | 0.5R | 90.0% (10) | **6** | 0.4232 | 0.2695 |
| 121 | USDSGD | 4H | threeBlackCrows | confSlope | 0.5R | 66.7% (9) | **6** | 0.4043 | 0.2128 |
| 122 | USDSGD | 4H | threeBlackCrows | confSlope | 1R | 44.4% (9) | **6** | 0.9043 | 0.7128 |
| 123 | XAUUSD | 4H | threeWhiteSoldiers | confRoc | 0.5R | 73.3% (15) | **6** | 0.4479 | 0.3436 |
| 124 | XAUUSD | 4H | threeWhiteSoldiers | confWide | 1R | 88.9% (9) | **6** | 0.9493 | 0.8479 |
| 125 | XAUUSD | 4H | threeWhiteSoldiers | confHTF | 1R | 71.4% (7) | **6** | 0.9473 | 0.8419 |
| 126 | XPDUSD | 4H | threeBlackCrows | conf | 0.5R | 75.0% (8) | **6** | 0.4537 | 0.3610 |
| 127 | XPDUSD | 4H | threeBlackCrows | confStoch | 0.5R | 75.0% (8) | **6** | 0.4537 | 0.3610 |
| 128 | AUDNZD | 1D | threeWhiteSoldiers | conf | 0.5R | 0.0% (1) | **5** | 0.4577 | 0.3730 |
| 129 | AUDNZD | 1D | threeWhiteSoldiers | confStoch | 0.5R | 0.0% (1) | **5** | 0.4577 | 0.3730 |
| 130 | AUDNZD | 1D | threeWhiteSoldiers | confWide | 0.5R | — (0) | **5** | 0.4577 | 0.3730 |
| 131 | CHFJPY | 1D | invertedHammer | score2 | 0.5R | 61.9% (21) | **5** | 0.3369 | 0.0108 |
| 132 | CHFJPY | 1D | piercingLine | confAdx25 | 0.5R | 42.9% (7) | **5** | 0.3801 | 0.1404 |
| 133 | EURNOK | 1D | morningStar | confSlope | 0.5R | 75.0% (20) | **5** | 0.4072 | 0.2215 |
| 134 | EURPLN | 1D | bearishEngulfing | confAdx25 | 0.5R | 68.4% (19) | **5** | 0.3982 | 0.1946 |
| 135 | GBPAUD | 1D | threeWhiteSoldiers | score2 | 0.5R | 80.0% (5) | **5** | 0.4517 | 0.3552 |
| 136 | GBPCHF | 1D | bullishEngulfing | confAdx25 | 0.5R | 75.0% (8) | **5** | 0.4130 | 0.2390 |
| 137 | GBPJPY | 1D | piercingLine | confWide | 0.5R | 42.9% (7) | **5** | 0.4021 | 0.2062 |
| 138 | GBPJPY | 1D | piercingLine | confWide | 1R | 28.6% (7) | **5** | 0.9021 | 0.7062 |
| 139 | GBPNZD | 1D | hammer | conf | 0.5R | 66.7% (3) | **5** | 0.3700 | 0.1099 |
| 140 | GBPNZD | 1D | hammer | confSlope | 0.5R | 0.0% (1) | **5** | 0.3700 | 0.1099 |
| 141 | GBPNZD | 1D | hammer | confHTF | 0.5R | 0.0% (1) | **5** | 0.3700 | 0.1099 |
| 142 | GBPUSD | 1D | darkCloudCover | confRoc | 0.5R | 58.3% (12) | **5** | 0.3910 | 0.1730 |
| 143 | GBPUSD | 1D | darkCloudCover | confRoc | 1R | 50.0% (12) | **5** | 0.8910 | 0.6730 |
| 144 | GBPUSD | 1D | darkCloudCover | confST | 0.5R | 40.0% (10) | **5** | 0.3910 | 0.1730 |
| 145 | GBPUSD | 1D | darkCloudCover | confST | 1R | 40.0% (10) | **5** | 0.8910 | 0.6730 |
| 146 | JP225 | 1D | eveningStar | confSlope | 0.5R | 83.3% (18) | **5** | 0.3935 | 0.1804 |
| 147 | NZDCAD | 1D | piercingLine | confAdx25 | 0.5R | 100.0% (3) | **5** | 0.3865 | 0.1596 |
| 148 | NZDCAD | 1D | darkCloudCover | confAdx25 | 0.5R | 70.0% (10) | **5** | 0.4012 | 0.2036 |
| 149 | UKOIL | 1D | piercingLine | confAdx25 | 0.5R | 71.4% (7) | **5** | 0.4232 | 0.2697 |
| 150 | USDCHF | 1D | piercingLine | confAdx25 | 0.5R | 100.0% (3) | **5** | 0.3899 | 0.1698 |
| 151 | USDCHF | 1D | piercingLine | confHTF | 0.5R | 47.1% (17) | **5** | 0.3973 | 0.1919 |
| 152 | USDCHF | 1D | piercingLine | confHTF | 1R | 23.5% (17) | **5** | 0.8973 | 0.6919 |
| 153 | USDJPY | 1D | hangingMan | conf | 0.5R | 40.0% (5) | **5** | 0.1710 | -0.4870 |
| 154 | USDJPY | 1D | hammer | confStoch | 0.5R | 100.0% (4) | **5** | 0.4085 | 0.2254 |
| 155 | USDJPY | 1D | hammer | confRoc | 0.5R | 83.3% (6) | **5** | 0.4050 | 0.2151 |
| 156 | USDSGD | 1D | eveningStar | confAll | 0.5R | 83.3% (6) | **5** | 0.3819 | 0.1456 |
| 157 | USDSGD | 1D | eveningStar | confAll | 1R | 66.7% (6) | **5** | 0.8819 | 0.6456 |
| 158 | XAGUSD | 1D | eveningStar | confHTF | 0.5R | 47.4% (19) | **5** | 0.4287 | 0.2861 |
| 159 | XAUUSD | 1D | morningStar | confAdx25 | 0.5R | 83.3% (12) | **5** | 0.4453 | 0.3360 |
| 160 | XPDUSD | 1D | bullishEngulfing | confHTF | 0.5R | 69.2% (39) | **5** | 0.4366 | 0.3098 |
| 161 | XPDUSD | 1D | bullishEngulfing | confHTF | 1R | 60.5% (38) | **5** | 0.9366 | 0.8098 |
| 162 | XPDUSD | 1D | darkCloudCover | confAdx25 | 0.5R | 25.0% (4) | **5** | 0.4118 | 0.2353 |
| 163 | AUDCAD | 1W | morningStar | raw | 0.5R | 60.0% (5) | **5** | 0.4239 | 0.2717 |
| 164 | CHFJPY | 1W | hammer | score2 | 0.5R | 16.7% (6) | **5** | 0.3790 | 0.1371 |
| 165 | EURCHF | 1W | bearishEngulfing | conf | 0.5R | 75.0% (12) | **5** | 0.4200 | 0.2600 |
| 166 | EURCHF | 1W | bearishEngulfing | confStoch | 0.5R | 75.0% (12) | **5** | 0.4200 | 0.2600 |
| 167 | EURCHF | 1W | bearishEngulfing | confSlope | 0.5R | 81.8% (11) | **5** | 0.4200 | 0.2600 |
| 168 | EURCHF | 1W | bearishEngulfing | confHTF | 0.5R | 75.0% (12) | **5** | 0.4200 | 0.2600 |
| 169 | EURSGD | 1W | bearishEngulfing | conf | 0.5R | 77.8% (9) | **5** | 0.4074 | 0.2223 |
| 170 | EURSGD | 1W | bearishEngulfing | confRoc | 0.5R | 100.0% (4) | **5** | 0.4074 | 0.2223 |
| 171 | EURSGD | 1W | bearishEngulfing | confHTF | 0.5R | 77.8% (9) | **5** | 0.4074 | 0.2223 |
| 172 | EURSGD | 1W | morningStar | raw | 0.5R | 33.3% (6) | **5** | 0.3934 | 0.1801 |
| 173 | GBPCAD | 1W | morningStar | raw | 0.5R | 50.0% (8) | **5** | 0.4135 | 0.2405 |
| 174 | GBPCAD | 1W | morningStar | raw | 1R | 28.6% (7) | **5** | 0.9135 | 0.7405 |
| 175 | GBPCAD | 1W | morningStar | conf | 0.5R | 75.0% (4) | **5** | 0.4135 | 0.2405 |
| 176 | GBPCAD | 1W | morningStar | conf | 1R | 66.7% (3) | **5** | 0.9135 | 0.7405 |
| 177 | GBPCAD | 1W | morningStar | score2 | 0.5R | 50.0% (8) | **5** | 0.4135 | 0.2405 |
| 178 | GBPCAD | 1W | morningStar | score2 | 1R | 28.6% (7) | **5** | 0.9135 | 0.7405 |
| 179 | GBPCAD | 1W | morningStar | confST | 0.5R | 66.7% (3) | **5** | 0.4135 | 0.2405 |
| 180 | GBPCAD | 1W | morningStar | confST | 1R | 50.0% (2) | **5** | 0.9135 | 0.7405 |
| 181 | GBPCAD | 1W | morningStar | confSlope | 0.5R | 100.0% (1) | **5** | 0.4135 | 0.2405 |
| 182 | GBPCAD | 1W | morningStar | confSlope | 1R | — (0) | **5** | 0.9135 | 0.7405 |
| 183 | GBPCAD | 1W | morningStar | confHTF | 0.5R | 75.0% (4) | **5** | 0.4135 | 0.2405 |
| 184 | GBPCAD | 1W | morningStar | confHTF | 1R | 66.7% (3) | **5** | 0.9135 | 0.7405 |
| 185 | GBPJPY | 1W | invertedHammer | raw | 0.5R | 57.1% (7) | **5** | 0.3831 | 0.1493 |
| 186 | GBPJPY | 1W | invertedHammer | raw | 1R | 28.6% (7) | **5** | 0.8831 | 0.6493 |
| 187 | GBPJPY | 1W | invertedHammer | score2 | 0.5R | 60.0% (5) | **5** | 0.3831 | 0.1493 |
| 188 | GBPJPY | 1W | invertedHammer | score2 | 1R | 40.0% (5) | **5** | 0.8831 | 0.6493 |
| 189 | GBPJPY | 1W | bullishEngulfing | confAdx25 | 0.5R | 100.0% (2) | **5** | 0.4440 | 0.3321 |
| 190 | GBPNZD | 1W | hammer | raw | 0.5R | 46.2% (13) | **5** | 0.3711 | 0.1133 |
| 191 | GBPNZD | 1W | hammer | score2 | 0.5R | 50.0% (10) | **5** | 0.3711 | 0.1133 |
| 192 | GER40 | 1W | morningStar | raw | 0.5R | 38.5% (13) | **5** | 0.4287 | 0.2862 |
| 193 | GER40 | 1W | morningStar | raw | 1R | 23.1% (13) | **5** | 0.9287 | 0.7862 |
| 194 | GER40 | 1W | morningStar | score2 | 0.5R | 41.7% (12) | **5** | 0.4287 | 0.2862 |
| 195 | GER40 | 1W | morningStar | score2 | 1R | 25.0% (12) | **5** | 0.9287 | 0.7862 |
| 196 | NAS100 | 1W | bullishEngulfing | raw | 0.5R | 77.8% (27) | **5** | 0.4372 | 0.3116 |
| 197 | NAS100 | 1W | bullishEngulfing | score2 | 0.5R | 80.0% (25) | **5** | 0.4372 | 0.3116 |
| 198 | NZDJPY | 1W | bullishEngulfing | conf | 0.5R | 50.0% (8) | **5** | 0.4194 | 0.2583 |
| 199 | NZDJPY | 1W | bullishEngulfing | confRoc | 0.5R | 50.0% (4) | **5** | 0.4194 | 0.2583 |
| 200 | NZDJPY | 1W | bullishEngulfing | confHTF | 0.5R | 50.0% (8) | **5** | 0.4194 | 0.2583 |
| 201 | UK100 | 1W | bullishEngulfing | confWide | 0.5R | 71.4% (7) | **5** | 0.4269 | 0.2808 |
| 202 | UK100 | 1W | bullishEngulfing | confWide | 1R | 71.4% (7) | **5** | 0.9269 | 0.7808 |
| 203 | US30 | 1W | bullishEngulfing | confRoc | 0.5R | 66.7% (12) | **5** | 0.4362 | 0.3086 |
| 204 | US30 | 1W | bullishEngulfing | confRoc | 1R | 58.3% (12) | **5** | 0.9362 | 0.8086 |
| 205 | US30 | 1W | bullishEngulfing | confWide | 0.5R | 72.7% (11) | **5** | 0.4354 | 0.3061 |
| 206 | USDJPY | 1W | bullishEngulfing | confStoch | 0.5R | 66.7% (3) | **5** | 0.4432 | 0.3295 |
| 207 | USDMXN | 1W | morningStar | conf | 0.5R | 85.7% (7) | **5** | 0.4114 | 0.2341 |
| 208 | USDMXN | 1W | morningStar | confHTF | 0.5R | 85.7% (7) | **5** | 0.4114 | 0.2341 |
| 209 | XAUUSD | 1W | bullishEngulfing | score2 | 0.5R | 70.6% (17) | **5** | 0.4101 | 0.2303 |
| 210 | XAUUSD | 1W | bullishEngulfing | score2 | 1R | 50.0% (16) | **5** | 0.9101 | 0.7303 |
| 211 | XAUUSD | 1W | threeWhiteSoldiers | raw | 0.5R | 100.0% (2) | **5** | 0.4731 | 0.4192 |
| 212 | XAUUSD | 1W | piercingLine | raw | 0.5R | 100.0% (5) | **5** | 0.4160 | 0.2481 |
| 213 | XCUUSD | 1W | bullishEngulfing | confStoch | 0.5R | 75.0% (8) | **5** | 0.4268 | 0.2805 |
| 214 | XCUUSD | 1W | bullishEngulfing | confSlope | 0.5R | 66.7% (6) | **5** | 0.4403 | 0.3210 |
| 215 | XCUUSD | 1W | bullishEngulfing | confWide | 0.5R | 75.0% (4) | **5** | 0.4324 | 0.2971 |
| 216 | XCUUSD | 1W | bullishEngulfing | confWide | 1R | 50.0% (4) | **5** | 0.9324 | 0.7971 |
| 217 | AUDJPY | 4H | invertedHammer | confAll | 0.5R | 71.4% (7) | **5** | 0.3512 | 0.0535 |
| 218 | AUDNZD | 4H | hangingMan | confStoch | 0.5R | 66.7% (15) | **5** | 0.1350 | -0.5951 |
| 219 | AUDNZD | 4H | hangingMan | confStoch | 1R | 60.0% (15) | **5** | 0.6350 | -0.0951 |
| 220 | CADJPY | 4H | hammer | confAll | 0.5R | 75.0% (4) | **5** | 0.3842 | 0.1526 |
| 221 | CADJPY | 4H | hammer | confAll | 1R | 50.0% (4) | **5** | 0.8842 | 0.6526 |
| 222 | CADJPY | 4H | threeWhiteSoldiers | confAll | 1R | 87.5% (8) | **5** | 0.9415 | 0.8244 |
| 223 | CADJPY | 4H | threeBlackCrows | confWide | 0.5R | 25.0% (4) | **5** | 0.4478 | 0.3433 |
| 224 | EURCAD | 4H | hammer | confAll | 0.5R | 100.0% (2) | **5** | 0.2852 | -0.1445 |
| 225 | EURCHF | 4H | hammer | confAdx25 | 0.5R | 50.0% (14) | **5** | 0.2922 | -0.1233 |
| 226 | EURCHF | 4H | hammer | confAdx25 | 1R | 28.6% (14) | **5** | 0.7922 | 0.3767 |
| 227 | EURNZD | 4H | threeWhiteSoldiers | confST | 0.5R | 75.0% (8) | **5** | 0.4362 | 0.3085 |
| 228 | EURNZD | 4H | threeWhiteSoldiers | confAll | 0.5R | 75.0% (8) | **5** | 0.4362 | 0.3085 |
| 229 | EURUSD | 4H | threeBlackCrows | confAll | 0.5R | 42.9% (7) | **5** | 0.4101 | 0.2302 |
| 230 | GBPUSD | 4H | invertedHammer | confAll | 0.5R | 66.7% (6) | **5** | 0.3167 | -0.0499 |
| 231 | GBPUSD | 4H | invertedHammer | confAll | 1R | 50.0% (6) | **5** | 0.8167 | 0.4501 |
| 232 | GBPUSD | 4H | hangingMan | confAll | 0.5R | 75.0% (4) | **5** | 0.3045 | -0.0866 |
| 233 | GBPUSD | 4H | hangingMan | confAll | 1R | 75.0% (4) | **5** | 0.8045 | 0.4134 |
| 234 | NZDUSD | 4H | threeWhiteSoldiers | confHTF | 0.5R | 80.0% (5) | **5** | 0.4539 | 0.3616 |
| 235 | US30 | 4H | threeWhiteSoldiers | confHTF | 0.5R | 88.9% (9) | **5** | 0.4531 | 0.3594 |
| 236 | USDJPY | 4H | threeWhiteSoldiers | confSlope | 0.5R | 90.9% (11) | **5** | 0.4188 | 0.2563 |
| 237 | USDJPY | 4H | threeWhiteSoldiers | confWide | 0.5R | 93.3% (15) | **5** | 0.4344 | 0.3033 |
| 238 | USDJPY | 4H | threeWhiteSoldiers | confHTF | 1R | 66.7% (9) | **5** | 0.9155 | 0.7464 |
| 239 | USDMXN | 4H | threeWhiteSoldiers | conf | 0.5R | 63.6% (11) | **5** | 0.4341 | 0.3023 |
| 240 | USDMXN | 4H | threeWhiteSoldiers | conf | 1R | 54.5% (11) | **5** | 0.9341 | 0.8023 |
| 241 | USDMXN | 4H | threeWhiteSoldiers | confStoch | 0.5R | 63.6% (11) | **5** | 0.4341 | 0.3023 |
| 242 | USDMXN | 4H | threeWhiteSoldiers | confStoch | 1R | 54.5% (11) | **5** | 0.9341 | 0.8023 |
| 243 | USDMXN | 4H | threeWhiteSoldiers | confWide | 0.5R | 57.1% (7) | **5** | 0.4341 | 0.3023 |
| 244 | USDMXN | 4H | threeWhiteSoldiers | confWide | 1R | 57.1% (7) | **5** | 0.9341 | 0.8023 |
| 245 | USDSEK | 4H | invertedHammer | confAdx25 | 0.5R | 64.3% (14) | **5** | 0.2976 | -0.1072 |
| 246 | USDSEK | 4H | threeBlackCrows | confHTF | 0.5R | 50.0% (4) | **5** | 0.4529 | 0.3587 |
| 247 | XAUUSD | 4H | threeWhiteSoldiers | confRoc | 1R | 69.2% (13) | **5** | 0.9447 | 0.8340 |
| 248 | XAUUSD | 4H | threeWhiteSoldiers | confAdx25 | 0.5R | 100.0% (4) | **5** | 0.4533 | 0.3599 |
| 249 | XAUUSD | 4H | threeWhiteSoldiers | confSlope | 0.5R | 71.4% (7) | **5** | 0.4471 | 0.3413 |
| 250 | XAUUSD | 4H | threeWhiteSoldiers | confSlope | 1R | 66.7% (6) | **5** | 0.9471 | 0.8413 |
| 251 | XPDUSD | 4H | threeBlackCrows | confST | 0.5R | 66.7% (3) | **5** | 0.4561 | 0.3683 |

## Indicator-stack lift (all TFs, test ≥15 trades)

| Mode | Combos | Club (≥5) | Club ≥20 | Best test win | Positive triple-exp |
|------|--------|-----------|----------|---------------|--------------------|
| raw | 3658 | 24 | 0 | 93.75% | 58/2114 |
| conf | 3658 | 21 | 0 | 100.00% | 45/1233 |
| score2 | 3658 | 20 | 0 | 93.75% | 56/1905 |
| confStoch | 3658 | 21 | 0 | 93.75% | 38/847 |
| confRoc | 3658 | 23 | 0 | 93.33% | 32/954 |
| confAdx25 | 3658 | 23 | 0 | 86.67% | 13/533 |
| confST | 3658 | 21 | 0 | 95.65% | 23/928 |
| confSlope | 3658 | 22 | 0 | 93.33% | 32/1014 |
| confWide | 3658 | 24 | 0 | 94.74% | 33/823 |
| confAll | 3658 | 23 | 0 | 100.00% | 21/425 |
| confHTF | 3658 | 29 | 0 | 93.33% | 31/890 |

## Top 25 by test win rate (≥15 test trades)

| Symbol | TF | Pattern | Mode | Plan | Train win (n) | Test win | Test n | Test exp TRIPLE |
|--------|----|---------|------|------|---------------|----------|--------|-----------------|
| USDSEK | 1D | morningStar | conf | 0.5R | 62.1% (29) | 100.00% | 16 | 0.2440 |
| AUDUSD | 1D | bullishEngulfing | confAll | 0.5R | 68.8% (16) | 100.00% | 15 | 0.2663 |
| AUDUSD | 1D | bullishEngulfing | confST | 0.5R | 67.7% (34) | 95.65% | 23 | 0.1998 |
| AUDUSD | 1D | bullishEngulfing | confWide | 0.5R | 68.8% (32) | 94.74% | 19 | 0.2149 |
| USDCAD | 4H | piercingLine | confAll | 0.5R | 55.0% (20) | 94.44% | 18 | 0.0440 |
| GBPJPY | 1W | bullishEngulfing | raw | 0.5R | 66.7% (12) | 93.75% | 16 | 0.2114 |
| GBPJPY | 1W | bullishEngulfing | score2 | 0.5R | 72.7% (11) | 93.75% | 16 | 0.2114 |
| EURPLN | 4H | invertedHammer | confStoch | 0.5R | 51.8% (27) | 93.75% | 16 | -0.2621 |
| AUDCHF | 1D | bearishEngulfing | confHTF | 0.5R | 61.8% (34) | 93.33% | 15 | 0.1287 |
| XAUUSD | 1D | bearishEngulfing | confSlope | 0.5R | 46.3% (41) | 93.33% | 15 | 0.1739 |
| XPDUSD | 1D | bullishEngulfing | conf | 0.5R | 70.6% (51) | 93.33% | 15 | 0.1953 |
| AUDCHF | 4H | hammer | conf | 0.5R | 66.7% (27) | 93.33% | 15 | -0.0648 |
| EURUSD | 4H | invertedHammer | confRoc | 0.5R | 45.2% (31) | 93.33% | 15 | -0.2520 |
| AUDUSD | 1D | bullishEngulfing | confStoch | 0.5R | 71.0% (38) | 92.31% | 26 | 0.1622 |
| NAS100 | 1D | bullishEngulfing | confST | 0.5R | 63.3% (49) | 91.67% | 24 | 0.1982 |
| USDJPY | 1D | hammer | score2 | 0.5R | 66.7% (24) | 91.67% | 24 | 0.0311 |
| USOIL | 1D | piercingLine | raw | 0.5R | 72.2% (36) | 91.30% | 23 | 0.0725 |
| XCUUSD | 4H | darkCloudCover | confWide | 0.5R | 67.2% (64) | 90.91% | 33 | 0.0476 |
| NZDJPY | 1D | bullishEngulfing | confHTF | 0.5R | 56.3% (16) | 90.91% | 22 | 0.1280 |
| USOIL | 1D | piercingLine | score2 | 0.5R | 72.2% (36) | 90.48% | 21 | 0.0636 |
| USOIL | 4H | morningStar | confAll | 0.5R | 48.1% (27) | 90.48% | 21 | 0.1374 |
| AUDUSD | 1D | bullishEngulfing | confRoc | 0.5R | 64.9% (37) | 90.00% | 30 | 0.1279 |
| GBPCHF | 1D | bullishEngulfing | confST | 0.5R | 71.4% (28) | 90.00% | 20 | 0.0536 |
| UKOIL | 4H | morningStar | confAll | 0.5R | 57.7% (26) | 90.00% | 20 | 0.1356 |
| NZDCAD | 1D | darkCloudCover | conf | 0.5R | 75.0% (24) | 89.47% | 19 | 0.0595 |

_Runtime 1672s · generated by `tools/eyeofra-hunttf.js` (data: eyeofra-agg.js) · research only._
