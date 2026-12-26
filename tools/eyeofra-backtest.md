# Eye of Ra — Candle-by-Candle Backtest (research only)

- **Research only — liveDeploymentAllowed = false.** Full-history sequential results are in-sample research, not frozen proof. Frozen proof remains the hunt100 split; the strict gate audit is in `eyeofra-gate.md`.
- Method: every bar judged at its close · patterns raw vs confluence (trend + momentum-once + volatility) · sealed 1R structural plans · replay stop-first ≤60 bars · declared demo costs BASE/DOUBLE/TRIPLE · overlapping signals counted independently (declared).

## ADAUSDT · 4H — 19040 bars (2018-04-17 → 2026-12-25, binance-spot) · 13954 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| dragonflyDoji | conf | 10 | 90.0% | 0.7143 | 0.5429 | 0 | 0 |
| threeWhiteSoldiers | conf | 11 | 81.8% | 0.5971 | 0.5186 | 3 | 0 |
| threeWhiteSoldiers | raw | 50 | 66.0% | 0.2906 | 0.2317 | 15 | 1 |
| threeBlackCrows | raw | 41 | 63.4% | 0.2314 | 0.1576 | 1 | 0 |
| gravestoneDoji | conf | 12 | 75.0% | 0.3851 | 0.1552 | 0 | 0 |
| threeBlackCrows | conf | 16 | 62.5% | 0.2048 | 0.1143 | 0 | 0 |
| darkCloudCover | conf | 281 | 59.8% | 0.0944 | -0.1082 | 1 | 0 |
| eveningStar | conf | 237 | 55.7% | 0.0305 | -0.1364 | 2 | 0 |
| bearishEngulfing | conf | 828 | 54.2% | 0.0018 | -0.1635 | 13 | 0 |
| eveningStar | raw | 509 | 53.8% | -0.0046 | -0.1671 | 5 | 1 |
| bearishEngulfing | raw | 1690 | 53.5% | -0.0097 | -0.1688 | 43 | 0 |
| darkCloudCover | raw | 687 | 56.3% | 0.0264 | -0.1740 | 5 | 1 |
| bearishHarami | conf | 565 | 57.2% | 0.0366 | -0.1769 | 2 | 0 |
| hammer | conf | 51 | 52.9% | -0.0303 | -0.2087 | 0 | 0 |
| marubozuBearish | conf | 58 | 48.3% | -0.0935 | -0.2116 | 3 | 0 |
| morningStar | conf | 219 | 49.8% | -0.0822 | -0.2376 | 4 | 0 |
| marubozuBearish | raw | 153 | 45.1% | -0.1481 | -0.2481 | 10 | 0 |
| piercingLine | conf | 216 | 51.4% | -0.0667 | -0.2557 | 1 | 0 |
| bullishEngulfing | conf | 574 | 47.9% | -0.1200 | -0.2764 | 8 | 1 |
| bearishHarami | raw | 1625 | 53.3% | -0.0512 | -0.2879 | 9 | 2 |
| tweezersTop | conf | 226 | 52.2% | -0.0678 | -0.2919 | 1 | 0 |
| marubozuBullish | conf | 74 | 43.2% | -0.1897 | -0.2989 | 5 | 0 |
| shootingStar | conf | 53 | 50.9% | -0.0880 | -0.3017 | 0 | 0 |
| gravestoneDoji | raw | 90 | 52.2% | -0.0719 | -0.3046 | 0 | 0 |
| hangingMan | conf | 79 | 53.2% | -0.0633 | -0.3164 | 0 | 0 |
| bullishHarami | conf | 483 | 49.3% | -0.1171 | -0.3222 | 8 | 0 |
| marubozuBullish | raw | 200 | 41.0% | -0.2312 | -0.3337 | 17 | 0 |
| tweezersTop | raw | 648 | 50.5% | -0.1078 | -0.3419 | 2 | 0 |
| shootingStar | raw | 379 | 49.6% | -0.1198 | -0.3435 | 1 | 0 |
| morningStar | raw | 524 | 44.5% | -0.1894 | -0.3469 | 8 | 0 |
| bullishEngulfing | raw | 1526 | 44.3% | -0.1918 | -0.3473 | 32 | 1 |
| piercingLine | raw | 686 | 47.1% | -0.1613 | -0.3674 | 4 | 1 |
| tweezersBottom | conf | 206 | 46.6% | -0.1702 | -0.3746 | 1 | 0 |
| longLeggedDoji | conf | 167 | 51.5% | -0.1078 | -0.3834 | 0 | 0 |
| dragonflyDoji | raw | 131 | 45.8% | -0.1882 | -0.3965 | 1 | 0 |
| tweezersBottom | raw | 611 | 47.0% | -0.1811 | -0.4223 | 4 | 0 |
| bullishHarami | raw | 1729 | 45.1% | -0.2138 | -0.4458 | 19 | 2 |
| longLeggedDoji | raw | 1279 | 48.5% | -0.1787 | -0.4752 | 2 | 1 |
| invertedHammer | conf | 68 | 45.6% | -0.2203 | -0.4843 | 0 | 0 |
| hammer | raw | 513 | 41.7% | -0.2724 | -0.4858 | 3 | 0 |
| hangingMan | raw | 349 | 50.1% | -0.1696 | -0.5144 | 0 | 0 |
| invertedHammer | raw | 342 | 44.1% | -0.3034 | -0.6762 | 1 | 0 |

## ASX200 · 1D — 3539 bars (2013-01-01 → 2026-12-24, yahoo-^AXJO) · 3403 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeBlackCrows | conf | 15 | 60.0% | 0.1641 | 0.0922 | 1 | 0 |
| threeWhiteSoldiers | raw | 73 | 52.0% | 0.0063 | -0.0633 | 7 | 0 |
| threeBlackCrows | raw | 38 | 50.0% | -0.0327 | -0.0981 | 2 | 0 |
| marubozuBullish | raw | 313 | 53.0% | 0.0053 | -0.1055 | 11 | 2 |
| bullishEngulfing | conf | 173 | 55.5% | 0.0344 | -0.1164 | 1 | 0 |
| bullishEngulfing | raw | 346 | 54.6% | 0.0209 | -0.1221 | 4 | 1 |
| morningStar | raw | 100 | 54.0% | 0.0043 | -0.1470 | 0 | 0 |
| hammer | conf | 16 | 56.3% | 0.0091 | -0.2227 | 0 | 0 |
| marubozuBullish | conf | 130 | 46.9% | -0.1192 | -0.2345 | 6 | 0 |
| hammer | raw | 106 | 55.7% | -0.0040 | -0.2384 | 1 | 0 |
| morningStar | conf | 49 | 49.0% | -0.0954 | -0.2454 | 0 | 0 |
| marubozuBearish | raw | 189 | 45.0% | -0.1563 | -0.2678 | 9 | 0 |
| piercingLine | raw | 149 | 51.0% | -0.0766 | -0.2702 | 0 | 1 |
| piercingLine | conf | 63 | 49.2% | -0.1114 | -0.3023 | 0 | 0 |
| bearishEngulfing | raw | 331 | 46.8% | -0.1433 | -0.3031 | 4 | 0 |
| threeWhiteSoldiers | conf | 25 | 40.0% | -0.2364 | -0.3092 | 5 | 0 |
| bullishHarami | raw | 366 | 51.6% | -0.0875 | -0.3282 | 0 | 2 |
| bullishHarami | conf | 123 | 48.8% | -0.1270 | -0.3322 | 0 | 0 |
| bearishEngulfing | conf | 118 | 43.2% | -0.2103 | -0.3596 | 2 | 0 |
| tweezersBottom | raw | 94 | 48.9% | -0.1348 | -0.3617 | 0 | 1 |
| dragonflyDoji | raw | 31 | 48.4% | -0.1455 | -0.3719 | 0 | 0 |
| darkCloudCover | conf | 47 | 46.8% | -0.1678 | -0.3759 | 0 | 0 |
| tweezersTop | conf | 36 | 50.0% | -0.1307 | -0.3922 | 1 | 0 |
| shootingStar | conf | 8 | 50.0% | -0.1316 | -0.3947 | 0 | 0 |
| marubozuBearish | conf | 74 | 37.8% | -0.2998 | -0.4129 | 3 | 0 |
| tweezersBottom | conf | 40 | 42.5% | -0.2499 | -0.4498 | 0 | 0 |
| darkCloudCover | raw | 151 | 45.7% | -0.2089 | -0.4544 | 0 | 1 |
| dragonflyDoji | conf | 7 | 42.9% | -0.2479 | -0.4578 | 0 | 0 |
| bearishHarami | conf | 97 | 45.4% | -0.2156 | -0.4614 | 0 | 0 |
| eveningStar | raw | 85 | 38.8% | -0.3031 | -0.4622 | 2 | 1 |
| tweezersTop | raw | 123 | 50.4% | -0.1546 | -0.4801 | 1 | 1 |
| bearishHarami | raw | 375 | 49.1% | -0.1745 | -0.4862 | 0 | 1 |
| gravestoneDoji | conf | 2 | 50.0% | -0.1771 | -0.5314 | 0 | 0 |
| eveningStar | conf | 34 | 32.4% | -0.4204 | -0.5552 | 0 | 0 |
| gravestoneDoji | raw | 44 | 40.9% | -0.3247 | -0.6104 | 0 | 0 |
| hangingMan | conf | 33 | 45.5% | -0.2658 | -0.6157 | 0 | 0 |
| shootingStar | raw | 111 | 37.8% | -0.3905 | -0.6851 | 0 | 0 |
| invertedHammer | conf | 19 | 36.8% | -0.4097 | -0.7029 | 0 | 0 |
| longLeggedDoji | raw | 84 | 41.7% | -0.3590 | -0.7437 | 0 | 0 |
| longLeggedDoji | conf | 9 | 33.3% | -0.4750 | -0.7583 | 0 | 0 |
| invertedHammer | raw | 105 | 47.6% | -0.2910 | -0.7777 | 0 | 0 |
| hangingMan | raw | 136 | 48.5% | -0.2966 | -0.8308 | 0 | 1 |

## ATOMUSDT · 4H — 16783 bars (2019-04-29 → 2026-12-25, binance-spot) · 12009 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| shootingStar | conf | 42 | 66.7% | 0.2260 | 0.0112 | 0 | 0 |
| dragonflyDoji | conf | 11 | 63.6% | 0.1853 | 0.0103 | 0 | 0 |
| threeBlackCrows | conf | 7 | 57.1% | 0.0968 | 0.0045 | 2 | 0 |
| hammer | conf | 39 | 64.1% | 0.1861 | -0.0058 | 0 | 0 |
| marubozuBearish | conf | 53 | 56.6% | 0.0749 | -0.0394 | 2 | 0 |
| threeBlackCrows | raw | 34 | 52.9% | 0.0226 | -0.0499 | 7 | 0 |
| eveningStar | conf | 219 | 58.5% | 0.0852 | -0.0824 | 1 | 0 |
| marubozuBearish | raw | 150 | 53.3% | 0.0126 | -0.0955 | 10 | 0 |
| bearishEngulfing | conf | 698 | 56.5% | 0.0492 | -0.1102 | 4 | 0 |
| marubozuBullish | raw | 224 | 52.2% | -0.0076 | -0.1122 | 12 | 0 |
| bullishEngulfing | conf | 496 | 54.2% | 0.0119 | -0.1337 | 1 | 0 |
| bearishEngulfing | raw | 1518 | 53.9% | 0.0011 | -0.1547 | 22 | 0 |
| eveningStar | raw | 434 | 54.1% | 0.0031 | -0.1565 | 6 | 0 |
| gravestoneDoji | conf | 7 | 57.1% | 0.0314 | -0.1916 | 0 | 0 |
| threeWhiteSoldiers | raw | 40 | 45.0% | -0.1329 | -0.1986 | 7 | 0 |
| tweezersTop | conf | 225 | 55.6% | 0.0068 | -0.2019 | 1 | 0 |
| marubozuBullish | conf | 67 | 47.8% | -0.1036 | -0.2214 | 1 | 0 |
| bullishHarami | conf | 389 | 53.5% | -0.0303 | -0.2297 | 4 | 0 |
| gravestoneDoji | raw | 89 | 53.9% | -0.0246 | -0.2311 | 0 | 0 |
| morningStar | conf | 181 | 49.7% | -0.0818 | -0.2344 | 2 | 1 |
| piercingLine | conf | 144 | 52.1% | -0.0508 | -0.2356 | 1 | 0 |
| shootingStar | raw | 375 | 54.7% | -0.0180 | -0.2407 | 0 | 0 |
| bearishHarami | conf | 421 | 53.7% | -0.0323 | -0.2441 | 3 | 0 |
| tweezersBottom | conf | 168 | 53.6% | -0.0345 | -0.2465 | 1 | 0 |
| bullishEngulfing | raw | 1309 | 48.3% | -0.1092 | -0.2587 | 14 | 3 |
| tweezersTop | raw | 580 | 54.7% | -0.0261 | -0.2645 | 2 | 0 |
| darkCloudCover | conf | 210 | 51.4% | -0.0701 | -0.2673 | 0 | 0 |
| darkCloudCover | raw | 530 | 51.5% | -0.0725 | -0.2778 | 4 | 0 |
| longLeggedDoji | conf | 127 | 54.3% | -0.0433 | -0.3031 | 1 | 0 |
| morningStar | raw | 445 | 45.8% | -0.1612 | -0.3174 | 4 | 1 |
| bearishHarami | raw | 1253 | 51.0% | -0.0983 | -0.3347 | 6 | 0 |
| dragonflyDoji | raw | 141 | 48.2% | -0.1411 | -0.3523 | 0 | 0 |
| bullishHarami | raw | 1481 | 48.9% | -0.1365 | -0.3651 | 12 | 0 |
| piercingLine | raw | 536 | 45.7% | -0.1836 | -0.3791 | 6 | 0 |
| hammer | raw | 455 | 47.3% | -0.1655 | -0.3865 | 1 | 0 |
| hangingMan | conf | 72 | 51.4% | -0.1143 | -0.3985 | 0 | 0 |
| tweezersBottom | raw | 526 | 47.1% | -0.1789 | -0.4227 | 3 | 0 |
| threeWhiteSoldiers | conf | 6 | 33.3% | -0.3709 | -0.4462 | 1 | 0 |
| invertedHammer | conf | 53 | 45.3% | -0.2214 | -0.4755 | 1 | 0 |
| longLeggedDoji | raw | 1088 | 47.9% | -0.1933 | -0.4954 | 4 | 1 |
| hangingMan | raw | 365 | 47.7% | -0.2583 | -0.6818 | 3 | 0 |
| invertedHammer | raw | 306 | 41.8% | -0.3581 | -0.7475 | 1 | 1 |

## AUDCAD · 1D — 3643 bars (2013-01-01 → 2026-12-24, yahoo-AUDCAD=X) · 2961 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| piercingLine | conf | 1 | 100.0% | 0.9066 | 0.7197 | 0 | 0 |
| piercingLine | raw | 2 | 100.0% | 0.9013 | 0.7038 | 0 | 0 |
| bullishEngulfing | conf | 2 | 100.0% | 0.8592 | 0.5775 | 0 | 0 |
| bearishEngulfing | conf | 3 | 100.0% | 0.7681 | 0.3043 | 0 | 0 |
| hangingMan | conf | 76 | 77.6% | 0.4154 | 0.1409 | 0 | 0 |
| invertedHammer | conf | 64 | 75.0% | 0.3717 | 0.1152 | 1 | 0 |
| bullishEngulfing | raw | 7 | 71.4% | 0.2735 | -0.0367 | 0 | 0 |
| invertedHammer | raw | 266 | 79.3% | 0.3503 | -0.1220 | 3 | 0 |
| hangingMan | raw | 257 | 79.4% | 0.3497 | -0.1260 | 0 | 1 |
| bullishHarami | raw | 12 | 66.7% | 0.1652 | -0.1712 | 0 | 0 |
| eveningStar | raw | 26 | 53.8% | -0.0209 | -0.2166 | 1 | 1 |
| eveningStar | conf | 8 | 50.0% | -0.0830 | -0.2491 | 0 | 0 |
| morningStar | conf | 12 | 50.0% | -0.0925 | -0.2776 | 0 | 0 |
| longLeggedDoji | conf | 229 | 50.2% | -0.1139 | -0.3505 | 0 | 0 |
| morningStar | raw | 47 | 46.8% | -0.1629 | -0.3609 | 0 | 0 |
| bearishEngulfing | raw | 5 | 60.0% | 0.0051 | -0.3846 | 0 | 0 |
| tweezersBottom | conf | 9 | 44.4% | -0.2262 | -0.4563 | 0 | 0 |
| longLeggedDoji | raw | 1097 | 51.3% | -0.1505 | -0.5043 | 1 | 3 |
| hammer | conf | 42 | 33.3% | -0.4376 | -0.6461 | 0 | 0 |
| dragonflyDoji | conf | 59 | 30.5% | -0.4915 | -0.6949 | 0 | 0 |
| tweezersBottom | raw | 26 | 38.5% | -0.3919 | -0.7142 | 0 | 0 |
| hammer | raw | 239 | 28.4% | -0.5516 | -0.7928 | 1 | 0 |
| dragonflyDoji | raw | 325 | 27.4% | -0.5709 | -0.8079 | 1 | 1 |
| gravestoneDoji | conf | 71 | 23.9% | -0.6191 | -0.8150 | 0 | 0 |
| bearishHarami | raw | 5 | 40.0% | -0.4197 | -0.8592 | 0 | 0 |
| gravestoneDoji | raw | 343 | 22.4% | -0.6671 | -0.8993 | 0 | 1 |
| tweezersTop | raw | 26 | 26.9% | -0.6085 | -0.9025 | 0 | 0 |
| shootingStar | conf | 53 | 18.9% | -0.7176 | -0.9076 | 0 | 0 |
| shootingStar | raw | 259 | 22.0% | -0.6779 | -0.9141 | 1 | 2 |
| tweezersTop | conf | 9 | 22.2% | -0.6964 | -0.9780 | 0 | 0 |
| bearishHarami | conf | 3 | 33.3% | -0.6081 | -1.1575 | 0 | 0 |
| bullishHarami | conf | 1 | 0.0% | -1.0848 | -1.2544 | 0 | 0 |
| darkCloudCover | raw | 2 | 0.0% | -1.1180 | -1.3539 | 0 | 0 |

## AUDCHF · 1D — 3643 bars (2013-01-01 → 2026-12-24, yahoo-AUDCHF=X) · 2932 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| invertedHammer | conf | 54 | 85.2% | 0.5687 | 0.2988 | 0 | 0 |
| hangingMan | conf | 73 | 83.6% | 0.5259 | 0.2352 | 1 | 0 |
| eveningStar | conf | 10 | 70.0% | 0.3086 | 0.1257 | 0 | 0 |
| bearishHarami | conf | 3 | 66.7% | 0.2312 | 0.0270 | 0 | 0 |
| invertedHammer | raw | 241 | 83.0% | 0.4240 | -0.0474 | 1 | 0 |
| hangingMan | raw | 286 | 76.2% | 0.2796 | -0.2102 | 1 | 1 |
| bullishEngulfing | conf | 5 | 60.0% | 0.0627 | -0.2119 | 0 | 0 |
| eveningStar | raw | 30 | 53.3% | -0.0295 | -0.2217 | 1 | 0 |
| morningStar | raw | 28 | 50.0% | -0.1008 | -0.3023 | 0 | 0 |
| bullishHarami | conf | 2 | 50.0% | -0.1116 | -0.3349 | 0 | 0 |
| morningStar | conf | 15 | 46.7% | -0.1648 | -0.3610 | 0 | 0 |
| tweezersTop | raw | 27 | 55.6% | -0.0644 | -0.4154 | 0 | 0 |
| longLeggedDoji | conf | 243 | 46.1% | -0.1961 | -0.4318 | 0 | 0 |
| bullishEngulfing | raw | 12 | 50.0% | -0.1476 | -0.4428 | 0 | 0 |
| piercingLine | raw | 2 | 50.0% | -0.1614 | -0.4843 | 0 | 0 |
| longLeggedDoji | raw | 1171 | 48.3% | -0.2060 | -0.5513 | 3 | 4 |
| bearishHarami | raw | 7 | 42.9% | -0.2877 | -0.5774 | 0 | 0 |
| tweezersBottom | conf | 7 | 42.9% | -0.2974 | -0.6064 | 0 | 0 |
| bullishHarami | raw | 6 | 33.3% | -0.4263 | -0.6123 | 0 | 0 |
| tweezersTop | conf | 10 | 40.0% | -0.3517 | -0.6551 | 0 | 0 |
| bearishEngulfing | raw | 6 | 50.0% | -0.2211 | -0.6632 | 0 | 1 |
| tweezersBottom | raw | 15 | 33.3% | -0.4879 | -0.7969 | 0 | 0 |
| gravestoneDoji | conf | 51 | 23.5% | -0.6290 | -0.8282 | 1 | 0 |
| dragonflyDoji | conf | 57 | 22.8% | -0.6422 | -0.8390 | 1 | 0 |
| dragonflyDoji | raw | 328 | 24.1% | -0.6260 | -0.8413 | 6 | 0 |
| hammer | raw | 251 | 22.7% | -0.6535 | -0.8688 | 4 | 0 |
| hammer | conf | 51 | 21.6% | -0.6715 | -0.8774 | 1 | 0 |
| shootingStar | conf | 42 | 19.1% | -0.7181 | -0.9161 | 1 | 0 |
| gravestoneDoji | raw | 272 | 21.0% | -0.6956 | -0.9249 | 2 | 0 |
| shootingStar | raw | 224 | 19.6% | -0.7246 | -0.9597 | 2 | 0 |

## AUDJPY · 1D — 3642 bars (2013-01-01 → 2026-12-24, yahoo-AUDJPY=X) · 3038 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| piercingLine | conf | 1 | 100.0% | 0.9369 | 0.8107 | 0 | 0 |
| darkCloudCover | raw | 2 | 100.0% | 0.8908 | 0.6723 | 0 | 0 |
| darkCloudCover | conf | 2 | 100.0% | 0.8908 | 0.6723 | 0 | 0 |
| bullishEngulfing | raw | 5 | 80.0% | 0.4846 | 0.2539 | 0 | 0 |
| hangingMan | conf | 63 | 82.5% | 0.4985 | 0.1941 | 0 | 0 |
| invertedHammer | conf | 56 | 73.2% | 0.3383 | 0.0864 | 0 | 0 |
| invertedHammer | raw | 275 | 77.5% | 0.3141 | -0.1559 | 0 | 0 |
| bullishEngulfing | conf | 2 | 50.0% | -0.0780 | -0.2341 | 0 | 0 |
| piercingLine | raw | 2 | 50.0% | -0.0840 | -0.2520 | 0 | 0 |
| morningStar | raw | 39 | 51.3% | -0.0680 | -0.2554 | 2 | 0 |
| longLeggedDoji | conf | 212 | 50.5% | -0.1075 | -0.3413 | 1 | 0 |
| hangingMan | raw | 287 | 76.0% | 0.2321 | -0.3419 | 1 | 4 |
| eveningStar | raw | 24 | 45.8% | -0.1832 | -0.3828 | 0 | 0 |
| eveningStar | conf | 7 | 42.9% | -0.2415 | -0.4387 | 0 | 0 |
| tweezersTop | conf | 10 | 50.0% | -0.1512 | -0.4535 | 0 | 0 |
| tweezersTop | raw | 22 | 54.5% | -0.0909 | -0.4546 | 0 | 0 |
| longLeggedDoji | raw | 1058 | 48.9% | -0.1926 | -0.5323 | 4 | 3 |
| morningStar | conf | 8 | 37.5% | -0.3456 | -0.5369 | 0 | 0 |
| shootingStar | conf | 56 | 33.9% | -0.4352 | -0.6626 | 0 | 0 |
| dragonflyDoji | conf | 71 | 31.0% | -0.4761 | -0.6679 | 1 | 0 |
| bullishHarami | raw | 3 | 33.3% | -0.4570 | -0.7045 | 0 | 0 |
| hammer | conf | 47 | 27.7% | -0.5424 | -0.7336 | 0 | 0 |
| tweezersBottom | raw | 18 | 33.3% | -0.4722 | -0.7501 | 0 | 0 |
| dragonflyDoji | raw | 343 | 27.4% | -0.5537 | -0.7574 | 4 | 0 |
| gravestoneDoji | conf | 74 | 28.4% | -0.5433 | -0.7650 | 0 | 0 |
| hammer | raw | 266 | 24.8% | -0.6059 | -0.8101 | 2 | 0 |
| tweezersBottom | conf | 7 | 28.6% | -0.5566 | -0.8127 | 0 | 0 |
| shootingStar | raw | 286 | 24.8% | -0.6254 | -0.8691 | 0 | 2 |
| gravestoneDoji | raw | 376 | 24.7% | -0.6267 | -0.8695 | 0 | 2 |
| bearishEngulfing | raw | 6 | 16.7% | -0.7723 | -0.9835 | 0 | 0 |
| bearishHarami | raw | 1 | 0.0% | -1.0744 | -1.2233 | 0 | 1 |
| bearishEngulfing | conf | 2 | 0.0% | -1.0948 | -1.2844 | 0 | 0 |
| bullishHarami | conf | 1 | 0.0% | -1.1400 | -1.4201 | 0 | 0 |

## AUDNZD · 1D — 3642 bars (2013-01-01 → 2026-12-24, yahoo-AUDNZD=X) · 2894 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bullishEngulfing | conf | 4 | 75.0% | 0.4081 | 0.2244 | 0 | 0 |
| invertedHammer | conf | 41 | 80.5% | 0.4812 | 0.2241 | 1 | 0 |
| bearishHarami | conf | 4 | 75.0% | 0.3922 | 0.1765 | 0 | 0 |
| hangingMan | conf | 67 | 79.1% | 0.4433 | 0.1657 | 0 | 0 |
| tweezersTop | conf | 4 | 75.0% | 0.3796 | 0.1388 | 0 | 0 |
| bearishHarami | raw | 13 | 76.9% | 0.3987 | 0.1191 | 0 | 0 |
| eveningStar | conf | 13 | 61.5% | 0.1468 | -0.0212 | 0 | 0 |
| bullishEngulfing | raw | 11 | 63.6% | 0.1590 | -0.0686 | 0 | 0 |
| morningStar | conf | 12 | 58.3% | 0.0827 | -0.0853 | 0 | 0 |
| invertedHammer | raw | 198 | 81.8% | 0.3916 | -0.0979 | 1 | 1 |
| eveningStar | raw | 43 | 55.8% | 0.0176 | -0.1798 | 0 | 0 |
| hangingMan | raw | 285 | 79.0% | 0.3155 | -0.2113 | 0 | 1 |
| bearishEngulfing | conf | 2 | 50.0% | -0.0887 | -0.2662 | 0 | 0 |
| morningStar | raw | 36 | 50.0% | -0.0940 | -0.2819 | 0 | 1 |
| tweezersBottom | conf | 7 | 57.1% | -0.0307 | -0.3778 | 0 | 0 |
| bullishHarami | raw | 17 | 52.9% | -0.1011 | -0.4209 | 0 | 0 |
| bearishEngulfing | raw | 14 | 50.0% | -0.1406 | -0.4218 | 0 | 0 |
| bullishHarami | conf | 10 | 50.0% | -0.1464 | -0.4392 | 0 | 0 |
| longLeggedDoji | conf | 193 | 47.1% | -0.1887 | -0.4521 | 0 | 0 |
| tweezersTop | raw | 22 | 50.0% | -0.1646 | -0.4938 | 0 | 0 |
| darkCloudCover | raw | 2 | 50.0% | -0.1793 | -0.5379 | 0 | 0 |
| shootingStar | conf | 28 | 35.7% | -0.3748 | -0.5531 | 0 | 0 |
| longLeggedDoji | raw | 1109 | 47.5% | -0.2404 | -0.6220 | 4 | 5 |
| shootingStar | raw | 198 | 30.3% | -0.5165 | -0.7617 | 0 | 0 |
| hammer | conf | 36 | 27.8% | -0.5556 | -0.7780 | 1 | 0 |
| dragonflyDoji | conf | 53 | 26.4% | -0.5776 | -0.7895 | 1 | 0 |
| gravestoneDoji | raw | 205 | 24.9% | -0.6238 | -0.8666 | 0 | 0 |
| tweezersBottom | raw | 27 | 29.6% | -0.5665 | -0.8848 | 0 | 0 |
| dragonflyDoji | raw | 389 | 21.9% | -0.6908 | -0.9466 | 1 | 2 |
| gravestoneDoji | conf | 29 | 17.2% | -0.7533 | -0.9496 | 0 | 0 |
| hammer | raw | 302 | 21.5% | -0.7007 | -0.9629 | 1 | 2 |
| piercingLine | raw | 4 | 25.0% | -0.6644 | -0.9931 | 0 | 0 |
| piercingLine | conf | 1 | 0.0% | -1.1213 | -1.3639 | 0 | 0 |

## AUDUSD · 1D — 3639 bars (2013-01-01 → 2026-12-24, yahoo-AUDUSD=X) · 3052 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bullishHarami | conf | 1 | 100.0% | 0.9475 | 0.8426 | 0 | 0 |
| bearishEngulfing | conf | 1 | 100.0% | 0.9001 | 0.7003 | 0 | 0 |
| bullishHarami | raw | 4 | 100.0% | 0.8772 | 0.6317 | 0 | 0 |
| hangingMan | conf | 54 | 77.8% | 0.4392 | 0.2064 | 0 | 0 |
| invertedHammer | conf | 65 | 73.9% | 0.3590 | 0.1232 | 0 | 0 |
| tweezersTop | conf | 5 | 80.0% | 0.4124 | 0.0372 | 0 | 0 |
| tweezersBottom | conf | 7 | 71.4% | 0.2543 | -0.0943 | 0 | 0 |
| hangingMan | raw | 270 | 78.9% | 0.3367 | -0.1455 | 1 | 1 |
| longLeggedDoji | conf | 199 | 58.3% | 0.0522 | -0.1750 | 0 | 0 |
| morningStar | conf | 8 | 50.0% | -0.0608 | -0.1823 | 0 | 0 |
| bearishHarami | raw | 7 | 57.1% | 0.0331 | -0.1865 | 0 | 1 |
| invertedHammer | raw | 287 | 75.6% | 0.2712 | -0.2108 | 1 | 0 |
| morningStar | raw | 34 | 50.0% | -0.0853 | -0.2559 | 0 | 1 |
| eveningStar | raw | 30 | 43.3% | -0.2201 | -0.3936 | 1 | 0 |
| tweezersBottom | raw | 27 | 55.6% | -0.0649 | -0.4170 | 0 | 0 |
| bearishEngulfing | raw | 4 | 50.0% | -0.1456 | -0.4368 | 0 | 0 |
| longLeggedDoji | raw | 1117 | 50.8% | -0.1567 | -0.5042 | 1 | 3 |
| tweezersTop | raw | 11 | 54.5% | -0.1337 | -0.5828 | 0 | 0 |
| eveningStar | conf | 12 | 33.3% | -0.4177 | -0.5864 | 0 | 0 |
| bullishEngulfing | raw | 7 | 42.9% | -0.2914 | -0.5885 | 0 | 0 |
| bullishEngulfing | conf | 3 | 33.3% | -0.4342 | -0.6359 | 0 | 0 |
| gravestoneDoji | conf | 72 | 31.9% | -0.4579 | -0.6516 | 1 | 0 |
| hammer | conf | 40 | 32.5% | -0.4518 | -0.6555 | 2 | 0 |
| dragonflyDoji | conf | 56 | 28.6% | -0.5264 | -0.7219 | 2 | 0 |
| shootingStar | conf | 53 | 28.3% | -0.5321 | -0.7284 | 1 | 0 |
| bearishHarami | conf | 4 | 25.0% | -0.5881 | -0.7644 | 0 | 0 |
| gravestoneDoji | raw | 364 | 26.1% | -0.5951 | -0.8293 | 2 | 2 |
| hammer | raw | 247 | 25.1% | -0.6120 | -0.8401 | 2 | 1 |
| shootingStar | raw | 275 | 25.4% | -0.6115 | -0.8526 | 3 | 2 |
| dragonflyDoji | raw | 342 | 23.7% | -0.6389 | -0.8641 | 2 | 1 |
| marubozuBearish | raw | 0 | — | — | — | 1 | 0 |
| marubozuBearish | conf | 0 | — | — | — | 1 | 0 |

## AVAXUSDT · 4H — 13715 bars (2020-09-22 → 2026-12-25, binance-spot) · 10019 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeWhiteSoldiers | conf | 12 | 66.7% | 0.2932 | 0.2131 | 0 | 0 |
| threeWhiteSoldiers | raw | 41 | 61.0% | 0.1868 | 0.1214 | 6 | 0 |
| threeBlackCrows | conf | 10 | 60.0% | 0.1620 | 0.0859 | 1 | 0 |
| marubozuBearish | conf | 49 | 59.2% | 0.1301 | 0.0230 | 2 | 0 |
| threeBlackCrows | raw | 35 | 54.3% | 0.0503 | -0.0204 | 2 | 0 |
| eveningStar | conf | 163 | 60.7% | 0.1349 | -0.0248 | 0 | 0 |
| marubozuBullish | raw | 159 | 53.5% | 0.0192 | -0.0807 | 6 | 0 |
| marubozuBearish | raw | 133 | 52.6% | 0.0049 | -0.0904 | 7 | 0 |
| marubozuBullish | conf | 49 | 53.1% | 0.0064 | -0.1032 | 1 | 0 |
| morningStar | conf | 138 | 55.8% | 0.0394 | -0.1137 | 0 | 0 |
| eveningStar | raw | 362 | 55.5% | 0.0327 | -0.1228 | 3 | 1 |
| bearishEngulfing | conf | 622 | 54.5% | 0.0107 | -0.1480 | 7 | 0 |
| tweezersBottom | conf | 111 | 55.9% | 0.0240 | -0.1621 | 0 | 1 |
| bearishEngulfing | raw | 1238 | 51.4% | -0.0473 | -0.2001 | 28 | 2 |
| morningStar | raw | 366 | 50.3% | -0.0723 | -0.2277 | 5 | 1 |
| piercingLine | conf | 149 | 51.7% | -0.0582 | -0.2418 | 0 | 0 |
| darkCloudCover | raw | 493 | 52.3% | -0.0507 | -0.2455 | 1 | 0 |
| hangingMan | conf | 53 | 56.6% | 0.0000 | -0.2642 | 0 | 0 |
| bullishEngulfing | conf | 447 | 47.9% | -0.1181 | -0.2694 | 3 | 1 |
| bullishEngulfing | raw | 1158 | 47.8% | -0.1203 | -0.2711 | 18 | 2 |
| bullishHarami | conf | 332 | 52.1% | -0.0623 | -0.2713 | 1 | 0 |
| bearishHarami | raw | 1211 | 52.2% | -0.0744 | -0.3107 | 6 | 0 |
| hammer | conf | 29 | 48.3% | -0.1297 | -0.3201 | 0 | 0 |
| piercingLine | raw | 467 | 48.4% | -0.1298 | -0.3253 | 3 | 0 |
| darkCloudCover | conf | 182 | 47.8% | -0.1388 | -0.3285 | 1 | 0 |
| shootingStar | raw | 264 | 49.6% | -0.1152 | -0.3304 | 0 | 0 |
| bearishHarami | conf | 384 | 49.5% | -0.1179 | -0.3327 | 2 | 0 |
| dragonflyDoji | raw | 97 | 47.4% | -0.1508 | -0.3494 | 0 | 0 |
| tweezersBottom | raw | 403 | 49.6% | -0.1245 | -0.3586 | 2 | 2 |
| shootingStar | conf | 25 | 44.0% | -0.2123 | -0.3968 | 0 | 0 |
| gravestoneDoji | raw | 64 | 45.3% | -0.1952 | -0.3981 | 0 | 0 |
| hammer | raw | 345 | 44.9% | -0.2094 | -0.4252 | 3 | 0 |
| bullishHarami | raw | 1248 | 45.6% | -0.2024 | -0.4310 | 13 | 0 |
| tweezersTop | raw | 425 | 47.1% | -0.1844 | -0.4355 | 1 | 0 |
| tweezersTop | conf | 142 | 45.1% | -0.2118 | -0.4383 | 1 | 0 |
| longLeggedDoji | conf | 115 | 47.8% | -0.1778 | -0.4466 | 0 | 0 |
| longLeggedDoji | raw | 911 | 48.0% | -0.1888 | -0.4851 | 3 | 0 |
| invertedHammer | conf | 30 | 40.0% | -0.3221 | -0.5663 | 0 | 0 |
| hangingMan | raw | 252 | 48.4% | -0.2333 | -0.6365 | 2 | 0 |
| invertedHammer | raw | 229 | 45.4% | -0.2758 | -0.6440 | 0 | 1 |
| dragonflyDoji | conf | 5 | 20.0% | -0.6831 | -0.8492 | 0 | 0 |
| gravestoneDoji | conf | 5 | 20.0% | -0.7037 | -0.9111 | 0 | 0 |

## BCHUSDT · 4H — 15507 bars (2019-11-28 → 2026-12-25, binance-spot) · 11279 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeWhiteSoldiers | raw | 33 | 60.6% | 0.1809 | 0.1185 | 6 | 0 |
| threeBlackCrows | conf | 5 | 60.0% | 0.1603 | 0.0810 | 0 | 0 |
| dragonflyDoji | conf | 9 | 66.7% | 0.2429 | 0.0621 | 1 | 0 |
| marubozuBullish | conf | 36 | 55.6% | 0.0523 | -0.0654 | 4 | 0 |
| hammer | conf | 36 | 61.1% | 0.1220 | -0.0785 | 1 | 0 |
| threeBlackCrows | raw | 18 | 50.0% | -0.0326 | -0.0979 | 4 | 0 |
| marubozuBullish | raw | 129 | 51.9% | -0.0096 | -0.1064 | 12 | 0 |
| eveningStar | conf | 213 | 55.4% | 0.0201 | -0.1558 | 6 | 0 |
| eveningStar | raw | 427 | 54.3% | 0.0046 | -0.1596 | 11 | 1 |
| marubozuBearish | raw | 129 | 47.3% | -0.1107 | -0.2235 | 6 | 0 |
| bearishEngulfing | raw | 1370 | 51.0% | -0.0610 | -0.2240 | 34 | 1 |
| bearishEngulfing | conf | 639 | 50.9% | -0.0675 | -0.2369 | 7 | 0 |
| dragonflyDoji | raw | 101 | 53.5% | -0.0338 | -0.2400 | 2 | 0 |
| shootingStar | conf | 31 | 54.8% | -0.0167 | -0.2436 | 0 | 0 |
| bullishEngulfing | conf | 531 | 49.9% | -0.0831 | -0.2454 | 4 | 0 |
| darkCloudCover | raw | 538 | 52.4% | -0.0538 | -0.2582 | 6 | 0 |
| bullishEngulfing | raw | 1329 | 48.5% | -0.1086 | -0.2671 | 35 | 1 |
| morningStar | raw | 430 | 48.4% | -0.1125 | -0.2723 | 4 | 1 |
| darkCloudCover | conf | 208 | 50.0% | -0.0993 | -0.2978 | 3 | 0 |
| morningStar | conf | 191 | 47.1% | -0.1391 | -0.3021 | 0 | 1 |
| shootingStar | raw | 336 | 51.2% | -0.0884 | -0.3128 | 2 | 0 |
| tweezersBottom | conf | 159 | 49.7% | -0.1115 | -0.3221 | 0 | 0 |
| piercingLine | conf | 159 | 48.4% | -0.1289 | -0.3238 | 0 | 0 |
| hangingMan | conf | 67 | 52.2% | -0.0784 | -0.3249 | 1 | 0 |
| bearishHarami | raw | 1329 | 50.3% | -0.1083 | -0.3384 | 14 | 0 |
| hammer | raw | 390 | 49.2% | -0.1271 | -0.3506 | 4 | 0 |
| bullishHarami | conf | 376 | 47.9% | -0.1482 | -0.3594 | 1 | 0 |
| bearishHarami | conf | 423 | 48.2% | -0.1437 | -0.3602 | 5 | 0 |
| piercingLine | raw | 515 | 45.6% | -0.1864 | -0.3844 | 6 | 1 |
| gravestoneDoji | raw | 91 | 46.2% | -0.1802 | -0.3869 | 1 | 0 |
| tweezersBottom | raw | 463 | 47.3% | -0.1693 | -0.4000 | 8 | 0 |
| invertedHammer | conf | 51 | 49.0% | -0.1496 | -0.4096 | 0 | 0 |
| bullishHarami | raw | 1362 | 46.8% | -0.1793 | -0.4117 | 8 | 0 |
| tweezersTop | raw | 481 | 46.2% | -0.1973 | -0.4381 | 5 | 1 |
| tweezersTop | conf | 172 | 43.6% | -0.2401 | -0.4645 | 2 | 0 |
| longLeggedDoji | raw | 1053 | 48.9% | -0.1722 | -0.4730 | 5 | 1 |
| longLeggedDoji | conf | 143 | 47.5% | -0.1975 | -0.4946 | 1 | 0 |
| marubozuBearish | conf | 51 | 33.3% | -0.3981 | -0.5277 | 1 | 0 |
| threeWhiteSoldiers | conf | 7 | 28.6% | -0.4651 | -0.5381 | 0 | 0 |
| hangingMan | raw | 315 | 51.4% | -0.1655 | -0.5537 | 1 | 1 |
| invertedHammer | raw | 257 | 48.3% | -0.2135 | -0.5705 | 1 | 0 |
| gravestoneDoji | conf | 7 | 28.6% | -0.5381 | -0.7571 | 0 | 0 |

## BNBUSDT · 4H — 20006 bars (2017-11-06 → 2026-12-25, binance-spot) · 14963 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| marubozuBullish | raw | 246 | 63.8% | 0.2254 | 0.1234 | 17 | 0 |
| threeWhiteSoldiers | conf | 17 | 58.8% | 0.1368 | 0.0573 | 1 | 0 |
| marubozuBullish | conf | 96 | 61.5% | 0.1709 | 0.0543 | 2 | 0 |
| threeWhiteSoldiers | raw | 84 | 56.0% | 0.0849 | 0.0165 | 8 | 0 |
| threeBlackCrows | conf | 9 | 55.6% | 0.0663 | -0.0233 | 1 | 0 |
| marubozuBearish | raw | 159 | 52.2% | -0.0125 | -0.1255 | 15 | 0 |
| threeBlackCrows | raw | 32 | 46.9% | -0.0983 | -0.1699 | 4 | 0 |
| eveningStar | raw | 507 | 53.6% | -0.0102 | -0.1766 | 8 | 0 |
| piercingLine | conf | 258 | 54.6% | -0.0023 | -0.1930 | 2 | 0 |
| bearishEngulfing | raw | 1795 | 52.3% | -0.0381 | -0.2047 | 35 | 0 |
| bearishEngulfing | conf | 754 | 52.5% | -0.0356 | -0.2077 | 7 | 0 |
| eveningStar | conf | 241 | 52.7% | -0.0345 | -0.2114 | 2 | 0 |
| marubozuBearish | conf | 60 | 48.3% | -0.1002 | -0.2341 | 4 | 0 |
| hammer | conf | 82 | 52.4% | -0.0462 | -0.2362 | 0 | 0 |
| dragonflyDoji | conf | 15 | 53.3% | -0.0358 | -0.2408 | 0 | 0 |
| shootingStar | conf | 42 | 54.8% | -0.0211 | -0.2538 | 0 | 0 |
| piercingLine | raw | 717 | 51.5% | -0.0690 | -0.2656 | 6 | 0 |
| invertedHammer | conf | 48 | 58.3% | 0.0192 | -0.2757 | 0 | 0 |
| bullishEngulfing | raw | 1561 | 47.7% | -0.1237 | -0.2802 | 38 | 2 |
| darkCloudCover | raw | 746 | 51.9% | -0.0721 | -0.2915 | 8 | 1 |
| bullishHarami | conf | 636 | 50.8% | -0.0872 | -0.2930 | 1 | 0 |
| morningStar | raw | 548 | 47.1% | -0.1408 | -0.3056 | 9 | 0 |
| gravestoneDoji | conf | 9 | 55.6% | -0.0279 | -0.3059 | 0 | 0 |
| bullishEngulfing | conf | 670 | 46.6% | -0.1481 | -0.3069 | 6 | 1 |
| tweezersBottom | conf | 226 | 50.0% | -0.1074 | -0.3221 | 0 | 0 |
| bullishHarami | raw | 1963 | 50.1% | -0.1102 | -0.3336 | 10 | 0 |
| tweezersTop | conf | 227 | 51.1% | -0.1008 | -0.3466 | 2 | 0 |
| shootingStar | raw | 377 | 50.1% | -0.1184 | -0.3606 | 1 | 0 |
| morningStar | conf | 239 | 44.8% | -0.1906 | -0.3625 | 1 | 0 |
| tweezersBottom | raw | 618 | 49.5% | -0.1292 | -0.3682 | 7 | 0 |
| hangingMan | conf | 96 | 55.2% | -0.0539 | -0.3700 | 0 | 0 |
| bearishHarami | raw | 1833 | 50.3% | -0.1233 | -0.3840 | 17 | 1 |
| darkCloudCover | conf | 263 | 46.8% | -0.1733 | -0.3908 | 2 | 0 |
| bearishHarami | conf | 580 | 48.4% | -0.1529 | -0.3966 | 5 | 0 |
| dragonflyDoji | raw | 158 | 44.9% | -0.2043 | -0.4102 | 0 | 0 |
| tweezersTop | raw | 679 | 48.9% | -0.1529 | -0.4144 | 5 | 1 |
| hammer | raw | 580 | 44.3% | -0.2203 | -0.4333 | 3 | 0 |
| longLeggedDoji | raw | 1276 | 50.2% | -0.1455 | -0.4460 | 3 | 1 |
| gravestoneDoji | raw | 90 | 43.3% | -0.2490 | -0.4802 | 0 | 0 |
| longLeggedDoji | conf | 182 | 46.7% | -0.2116 | -0.5029 | 0 | 0 |
| invertedHammer | raw | 270 | 46.7% | -0.2445 | -0.6001 | 1 | 0 |
| hangingMan | raw | 522 | 49.2% | -0.2310 | -0.6623 | 0 | 1 |

## BTCUSDT · 4H — 20491 bars (2017-08-17 → 2026-12-25, binance-spot) · 15667 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeBlackCrows | conf | 9 | 77.8% | 0.5195 | 0.4473 | 0 | 0 |
| threeBlackCrows | raw | 29 | 69.0% | 0.3495 | 0.2899 | 9 | 0 |
| threeWhiteSoldiers | conf | 12 | 66.7% | 0.2972 | 0.2250 | 1 | 0 |
| threeWhiteSoldiers | raw | 55 | 61.8% | 0.2042 | 0.1399 | 9 | 0 |
| dragonflyDoji | conf | 19 | 63.2% | 0.1447 | -0.0924 | 0 | 0 |
| marubozuBearish | conf | 43 | 53.5% | 0.0093 | -0.1117 | 1 | 0 |
| marubozuBullish | raw | 180 | 50.6% | -0.0421 | -0.1486 | 10 | 0 |
| marubozuBullish | conf | 68 | 50.0% | -0.0622 | -0.1867 | 2 | 0 |
| marubozuBearish | raw | 119 | 48.7% | -0.0808 | -0.1921 | 7 | 0 |
| bullishEngulfing | conf | 741 | 52.1% | -0.0418 | -0.2091 | 12 | 1 |
| bullishEngulfing | raw | 1799 | 50.8% | -0.0650 | -0.2274 | 42 | 2 |
| morningStar | raw | 528 | 50.4% | -0.0759 | -0.2429 | 4 | 1 |
| morningStar | conf | 217 | 50.7% | -0.0718 | -0.2432 | 1 | 1 |
| piercingLine | conf | 247 | 52.6% | -0.0474 | -0.2476 | 3 | 0 |
| gravestoneDoji | conf | 17 | 52.9% | -0.0456 | -0.2543 | 0 | 0 |
| dragonflyDoji | raw | 147 | 52.4% | -0.0567 | -0.2654 | 0 | 0 |
| tweezersBottom | conf | 192 | 52.6% | -0.0547 | -0.2683 | 0 | 1 |
| gravestoneDoji | raw | 114 | 54.4% | -0.0323 | -0.2723 | 0 | 0 |
| piercingLine | raw | 769 | 51.1% | -0.0785 | -0.2797 | 6 | 0 |
| bearishEngulfing | conf | 746 | 49.3% | -0.1027 | -0.2813 | 10 | 0 |
| bearishEngulfing | raw | 1792 | 47.8% | -0.1306 | -0.3049 | 36 | 0 |
| darkCloudCover | conf | 270 | 50.7% | -0.0923 | -0.3067 | 3 | 0 |
| eveningStar | conf | 227 | 47.1% | -0.1504 | -0.3366 | 3 | 0 |
| eveningStar | raw | 528 | 46.4% | -0.1608 | -0.3386 | 5 | 0 |
| bullishHarami | conf | 577 | 48.9% | -0.1306 | -0.3466 | 6 | 0 |
| shootingStar | raw | 393 | 51.4% | -0.0972 | -0.3475 | 0 | 0 |
| bearishHarami | conf | 626 | 49.2% | -0.1339 | -0.3697 | 8 | 0 |
| longLeggedDoji | conf | 212 | 52.8% | -0.0857 | -0.3703 | 1 | 0 |
| hammer | conf | 81 | 48.1% | -0.1503 | -0.3769 | 0 | 0 |
| bullishHarami | raw | 2032 | 48.5% | -0.1462 | -0.3796 | 9 | 1 |
| hammer | raw | 568 | 47.0% | -0.1672 | -0.3820 | 3 | 1 |
| tweezersBottom | raw | 557 | 46.9% | -0.1764 | -0.4036 | 3 | 1 |
| tweezersTop | conf | 243 | 49.0% | -0.1514 | -0.4129 | 1 | 0 |
| shootingStar | conf | 41 | 46.3% | -0.1911 | -0.4269 | 0 | 0 |
| darkCloudCover | raw | 748 | 45.1% | -0.2092 | -0.4298 | 6 | 1 |
| bearishHarami | raw | 2065 | 46.9% | -0.1921 | -0.4532 | 13 | 0 |
| tweezersTop | raw | 701 | 47.1% | -0.1926 | -0.4608 | 2 | 0 |
| longLeggedDoji | raw | 1606 | 46.7% | -0.2191 | -0.5252 | 6 | 1 |
| invertedHammer | conf | 55 | 40.0% | -0.3293 | -0.5878 | 0 | 0 |
| invertedHammer | raw | 292 | 45.9% | -0.2518 | -0.5911 | 0 | 0 |
| hangingMan | conf | 76 | 42.1% | -0.3120 | -0.6202 | 1 | 0 |
| hangingMan | raw | 466 | 45.7% | -0.2817 | -0.6733 | 1 | 0 |

## CADCHF · 1D — 3642 bars (2013-01-01 → 2026-12-24, yahoo-CADCHF=X) · 2851 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bearishEngulfing | conf | 1 | 100.0% | 0.9173 | 0.7520 | 0 | 0 |
| bearishEngulfing | raw | 7 | 85.7% | 0.6012 | 0.3750 | 0 | 0 |
| invertedHammer | conf | 44 | 81.8% | 0.5049 | 0.2421 | 0 | 0 |
| hangingMan | conf | 69 | 69.6% | 0.2445 | -0.0491 | 0 | 0 |
| invertedHammer | raw | 206 | 78.6% | 0.3221 | -0.1793 | 1 | 0 |
| hangingMan | raw | 244 | 77.5% | 0.2842 | -0.2459 | 0 | 1 |
| piercingLine | raw | 2 | 50.0% | -0.0853 | -0.2558 | 0 | 0 |
| morningStar | conf | 6 | 50.0% | -0.0863 | -0.2589 | 0 | 0 |
| bullishHarami | raw | 7 | 57.1% | 0.0021 | -0.2793 | 0 | 0 |
| eveningStar | raw | 43 | 48.8% | -0.1184 | -0.3088 | 1 | 0 |
| longLeggedDoji | conf | 248 | 46.4% | -0.1993 | -0.4526 | 2 | 0 |
| bearishHarami | raw | 4 | 50.0% | -0.1538 | -0.4615 | 0 | 0 |
| tweezersTop | raw | 21 | 52.4% | -0.1243 | -0.4680 | 0 | 0 |
| longLeggedDoji | raw | 1215 | 51.5% | -0.1478 | -0.5042 | 3 | 6 |
| morningStar | raw | 37 | 37.8% | -0.3304 | -0.5047 | 1 | 0 |
| eveningStar | conf | 16 | 37.5% | -0.3415 | -0.5246 | 1 | 0 |
| tweezersTop | conf | 10 | 50.0% | -0.1777 | -0.5332 | 0 | 0 |
| tweezersBottom | raw | 16 | 37.5% | -0.4130 | -0.7390 | 0 | 0 |
| shootingStar | conf | 45 | 22.2% | -0.6531 | -0.8483 | 0 | 0 |
| shootingStar | raw | 197 | 23.9% | -0.6413 | -0.8783 | 0 | 0 |
| gravestoneDoji | raw | 236 | 22.0% | -0.6766 | -0.9111 | 0 | 0 |
| hammer | raw | 236 | 20.3% | -0.7085 | -0.9391 | 4 | 1 |
| tweezersBottom | conf | 5 | 20.0% | -0.7152 | -0.9455 | 0 | 0 |
| dragonflyDoji | raw | 349 | 19.2% | -0.7293 | -0.9557 | 4 | 1 |
| gravestoneDoji | conf | 60 | 16.7% | -0.7710 | -0.9798 | 0 | 0 |
| hammer | conf | 36 | 16.7% | -0.7801 | -1.0071 | 1 | 0 |
| dragonflyDoji | conf | 55 | 14.5% | -0.8165 | -1.0313 | 1 | 0 |
| bullishHarami | conf | 2 | 0.0% | -1.1003 | -1.3010 | 0 | 0 |
| bullishEngulfing | conf | 3 | 0.0% | -1.1033 | -1.3099 | 0 | 0 |
| bullishEngulfing | raw | 6 | 0.0% | -1.1198 | -1.3593 | 1 | 0 |
| darkCloudCover | raw | 1 | 0.0% | -1.1214 | -1.3643 | 0 | 0 |
| bearishHarami | conf | 1 | 0.0% | -1.1584 | -1.4753 | 0 | 0 |

## CADJPY · 1D — 3641 bars (2013-01-01 → 2026-12-24, yahoo-CADJPY=X) · 3054 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bearishEngulfing | conf | 1 | 100.0% | 0.9465 | 0.8394 | 0 | 0 |
| piercingLine | conf | 1 | 100.0% | 0.8568 | 0.5705 | 0 | 0 |
| eveningStar | conf | 5 | 80.0% | 0.5071 | 0.3214 | 1 | 0 |
| invertedHammer | conf | 45 | 75.6% | 0.3950 | 0.1628 | 0 | 0 |
| hangingMan | conf | 54 | 75.9% | 0.3617 | 0.0481 | 0 | 0 |
| bearishHarami | raw | 3 | 66.7% | 0.1843 | -0.1138 | 0 | 0 |
| piercingLine | raw | 3 | 66.7% | 0.1769 | -0.1360 | 0 | 0 |
| invertedHammer | raw | 255 | 78.4% | 0.3309 | -0.1446 | 0 | 1 |
| bullishHarami | raw | 2 | 50.0% | -0.0802 | -0.2406 | 0 | 0 |
| morningStar | raw | 32 | 50.0% | -0.0870 | -0.2609 | 0 | 0 |
| longLeggedDoji | conf | 193 | 52.8% | -0.0570 | -0.2851 | 2 | 0 |
| hangingMan | raw | 270 | 78.1% | 0.2694 | -0.3177 | 0 | 3 |
| bearishEngulfing | raw | 6 | 50.0% | -0.1409 | -0.4226 | 0 | 0 |
| morningStar | conf | 10 | 40.0% | -0.2752 | -0.4257 | 0 | 0 |
| eveningStar | raw | 29 | 44.8% | -0.2147 | -0.4373 | 4 | 0 |
| darkCloudCover | raw | 5 | 60.0% | -0.0192 | -0.4577 | 0 | 0 |
| bullishEngulfing | raw | 4 | 50.0% | -0.1698 | -0.5094 | 0 | 0 |
| longLeggedDoji | raw | 1072 | 50.0% | -0.1804 | -0.5412 | 5 | 3 |
| tweezersBottom | raw | 15 | 40.0% | -0.3451 | -0.6352 | 0 | 0 |
| tweezersTop | raw | 22 | 45.5% | -0.2739 | -0.6397 | 0 | 0 |
| gravestoneDoji | conf | 70 | 32.9% | -0.4446 | -0.6482 | 0 | 0 |
| shootingStar | conf | 55 | 32.7% | -0.4491 | -0.6565 | 0 | 0 |
| dragonflyDoji | conf | 64 | 28.1% | -0.5274 | -0.7072 | 0 | 0 |
| tweezersTop | conf | 5 | 40.0% | -0.3876 | -0.7629 | 0 | 0 |
| dragonflyDoji | raw | 367 | 26.4% | -0.5760 | -0.7853 | 2 | 0 |
| tweezersBottom | conf | 4 | 25.0% | -0.6010 | -0.8030 | 0 | 0 |
| hammer | conf | 43 | 23.3% | -0.6254 | -0.8066 | 0 | 0 |
| hammer | raw | 269 | 24.9% | -0.6099 | -0.8260 | 2 | 0 |
| shootingStar | raw | 290 | 25.5% | -0.6158 | -0.8681 | 0 | 1 |
| gravestoneDoji | raw | 388 | 24.7% | -0.6313 | -0.8837 | 0 | 1 |
| bullishEngulfing | conf | 1 | 0.0% | -1.0784 | -1.2353 | 0 | 0 |
| bearishHarami | conf | 1 | 0.0% | -1.0823 | -1.2468 | 0 | 0 |
| bullishHarami | conf | 1 | 0.0% | -1.1060 | -1.3180 | 0 | 0 |
| darkCloudCover | conf | 1 | 0.0% | -1.1063 | -1.3189 | 0 | 0 |

## CHFJPY · 1D — 3641 bars (2013-01-01 → 2026-12-24, yahoo-CHFJPY=X) · 3027 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bearishEngulfing | conf | 1 | 100.0% | 0.9064 | 0.7191 | 0 | 0 |
| bullishEngulfing | conf | 4 | 75.0% | 0.3582 | 0.0745 | 0 | 0 |
| bullishEngulfing | raw | 7 | 71.4% | 0.3016 | 0.0477 | 0 | 0 |
| hangingMan | conf | 70 | 75.7% | 0.3570 | 0.0424 | 0 | 0 |
| invertedHammer | conf | 68 | 69.1% | 0.2542 | -0.0020 | 0 | 0 |
| bearishHarami | raw | 4 | 75.0% | 0.3264 | -0.0209 | 0 | 0 |
| bearishEngulfing | raw | 5 | 60.0% | 0.0663 | -0.2010 | 0 | 0 |
| morningStar | conf | 6 | 50.0% | -0.0758 | -0.2275 | 1 | 0 |
| invertedHammer | raw | 253 | 74.7% | 0.2450 | -0.2533 | 0 | 2 |
| bullishHarami | conf | 2 | 50.0% | -0.0941 | -0.2822 | 0 | 0 |
| morningStar | raw | 28 | 50.0% | -0.0943 | -0.2828 | 2 | 0 |
| hangingMan | raw | 298 | 79.2% | 0.2914 | -0.2936 | 2 | 2 |
| eveningStar | conf | 9 | 44.4% | -0.1866 | -0.3374 | 0 | 0 |
| piercingLine | raw | 2 | 50.0% | -0.1172 | -0.3517 | 0 | 0 |
| eveningStar | raw | 34 | 44.1% | -0.2177 | -0.4179 | 0 | 0 |
| tweezersTop | conf | 7 | 57.1% | -0.0477 | -0.4288 | 0 | 0 |
| longLeggedDoji | conf | 219 | 44.8% | -0.2313 | -0.4838 | 2 | 0 |
| tweezersTop | raw | 12 | 50.0% | -0.1803 | -0.5410 | 0 | 0 |
| longLeggedDoji | raw | 1125 | 48.3% | -0.2203 | -0.5915 | 7 | 3 |
| hammer | conf | 55 | 32.7% | -0.4419 | -0.6349 | 1 | 0 |
| dragonflyDoji | conf | 75 | 30.7% | -0.4838 | -0.6781 | 1 | 0 |
| shootingStar | conf | 47 | 31.9% | -0.4787 | -0.7126 | 0 | 0 |
| gravestoneDoji | conf | 62 | 29.0% | -0.5317 | -0.7563 | 0 | 0 |
| dragonflyDoji | raw | 357 | 27.2% | -0.5739 | -0.8085 | 3 | 1 |
| hammer | raw | 280 | 25.4% | -0.6133 | -0.8541 | 3 | 1 |
| tweezersBottom | raw | 11 | 27.3% | -0.5966 | -0.8807 | 0 | 0 |
| shootingStar | raw | 235 | 23.4% | -0.6566 | -0.9059 | 2 | 1 |
| gravestoneDoji | raw | 338 | 20.7% | -0.7101 | -0.9587 | 2 | 1 |
| bullishHarami | raw | 5 | 20.0% | -0.7197 | -0.9590 | 0 | 0 |
| tweezersBottom | conf | 5 | 20.0% | -0.7373 | -1.0120 | 0 | 0 |
| bearishHarami | conf | 1 | 0.0% | -1.1428 | -1.4284 | 0 | 0 |
| darkCloudCover | raw | 1 | 0.0% | -1.1917 | -1.5751 | 0 | 0 |
| darkCloudCover | conf | 1 | 0.0% | -1.1917 | -1.5751 | 0 | 0 |

## DOGEUSDT · 4H — 16381 bars (2019-07-05 → 2026-12-25, binance-spot) · 12068 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeWhiteSoldiers | raw | 33 | 72.7% | 0.4194 | 0.3490 | 6 | 0 |
| threeWhiteSoldiers | conf | 10 | 70.0% | 0.3522 | 0.2565 | 0 | 0 |
| threeBlackCrows | raw | 13 | 53.8% | 0.0423 | -0.0271 | 7 | 0 |
| marubozuBearish | conf | 36 | 58.3% | 0.0985 | -0.0378 | 2 | 0 |
| marubozuBearish | raw | 102 | 55.9% | 0.0591 | -0.0581 | 5 | 0 |
| marubozuBullish | raw | 112 | 54.5% | 0.0332 | -0.0791 | 5 | 0 |
| threeBlackCrows | conf | 2 | 50.0% | -0.0373 | -0.1118 | 3 | 0 |
| hammer | conf | 51 | 56.9% | 0.0386 | -0.1586 | 0 | 0 |
| hangingMan | conf | 69 | 60.9% | 0.0840 | -0.1828 | 0 | 0 |
| darkCloudCover | conf | 248 | 56.0% | 0.0152 | -0.1962 | 3 | 0 |
| eveningStar | raw | 441 | 51.9% | -0.0449 | -0.2118 | 11 | 0 |
| bearishEngulfing | raw | 1398 | 51.6% | -0.0503 | -0.2137 | 35 | 0 |
| bearishHarami | conf | 483 | 55.9% | 0.0044 | -0.2229 | 4 | 0 |
| darkCloudCover | raw | 588 | 53.6% | -0.0344 | -0.2459 | 11 | 3 |
| bearishEngulfing | conf | 674 | 50.3% | -0.0810 | -0.2548 | 8 | 0 |
| bullishEngulfing | raw | 1319 | 47.0% | -0.1400 | -0.3003 | 29 | 2 |
| eveningStar | conf | 207 | 48.8% | -0.1163 | -0.3005 | 4 | 0 |
| bearishHarami | raw | 1439 | 52.6% | -0.0662 | -0.3029 | 15 | 1 |
| shootingStar | conf | 42 | 52.4% | -0.0714 | -0.3094 | 0 | 0 |
| bullishEngulfing | conf | 501 | 46.5% | -0.1522 | -0.3168 | 4 | 0 |
| tweezersTop | conf | 201 | 52.2% | -0.0765 | -0.3190 | 2 | 0 |
| marubozuBullish | conf | 30 | 43.3% | -0.1976 | -0.3261 | 1 | 0 |
| morningStar | conf | 169 | 46.8% | -0.1526 | -0.3277 | 1 | 0 |
| shootingStar | raw | 358 | 49.2% | -0.1239 | -0.3381 | 3 | 0 |
| morningStar | raw | 433 | 45.7% | -0.1703 | -0.3399 | 7 | 0 |
| piercingLine | conf | 205 | 47.8% | -0.1426 | -0.3400 | 1 | 0 |
| piercingLine | raw | 627 | 46.7% | -0.1658 | -0.3665 | 7 | 0 |
| tweezersTop | raw | 511 | 50.1% | -0.1234 | -0.3742 | 3 | 1 |
| bullishHarami | conf | 442 | 46.2% | -0.1842 | -0.3988 | 3 | 0 |
| longLeggedDoji | conf | 158 | 50.0% | -0.1450 | -0.4350 | 0 | 0 |
| bullishHarami | raw | 1532 | 45.1% | -0.2133 | -0.4441 | 16 | 1 |
| hammer | raw | 488 | 43.4% | -0.2385 | -0.4531 | 6 | 0 |
| hangingMan | raw | 333 | 54.9% | -0.0859 | -0.4558 | 2 | 0 |
| longLeggedDoji | raw | 1143 | 49.5% | -0.1586 | -0.4566 | 8 | 0 |
| gravestoneDoji | raw | 101 | 41.6% | -0.2686 | -0.4690 | 1 | 0 |
| dragonflyDoji | raw | 123 | 41.5% | -0.2752 | -0.4841 | 2 | 0 |
| gravestoneDoji | conf | 11 | 45.5% | -0.2265 | -0.4976 | 0 | 0 |
| tweezersBottom | raw | 473 | 42.3% | -0.2757 | -0.5184 | 4 | 1 |
| tweezersBottom | conf | 161 | 40.4% | -0.3056 | -0.5316 | 1 | 0 |
| invertedHammer | conf | 70 | 44.3% | -0.2611 | -0.5548 | 0 | 0 |
| invertedHammer | raw | 309 | 46.6% | -0.2403 | -0.5850 | 0 | 0 |
| dragonflyDoji | conf | 10 | 20.0% | -0.7096 | -0.9287 | 0 | 0 |

## DOTUSDT · 4H — 13921 bars (2020-08-18 → 2026-12-25, binance-spot) · 10183 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeBlackCrows | conf | 11 | 81.8% | 0.5984 | 0.5225 | 1 | 0 |
| threeWhiteSoldiers | conf | 6 | 66.7% | 0.2934 | 0.2134 | 1 | 0 |
| threeBlackCrows | raw | 27 | 63.0% | 0.2234 | 0.1517 | 2 | 0 |
| marubozuBearish | raw | 95 | 56.8% | 0.0883 | -0.0086 | 3 | 0 |
| shootingStar | conf | 32 | 65.6% | 0.1975 | -0.0326 | 0 | 0 |
| marubozuBullish | conf | 48 | 56.3% | 0.0657 | -0.0530 | 3 | 0 |
| eveningStar | conf | 207 | 58.0% | 0.0767 | -0.0888 | 0 | 0 |
| eveningStar | raw | 373 | 56.6% | 0.0522 | -0.1062 | 3 | 0 |
| marubozuBullish | raw | 156 | 51.9% | -0.0138 | -0.1182 | 12 | 0 |
| bearishEngulfing | conf | 624 | 53.7% | -0.0074 | -0.1695 | 5 | 0 |
| marubozuBearish | conf | 42 | 50.0% | -0.0595 | -0.1784 | 0 | 0 |
| bearishEngulfing | raw | 1316 | 52.6% | -0.0279 | -0.1871 | 18 | 0 |
| threeWhiteSoldiers | raw | 45 | 44.4% | -0.1443 | -0.2107 | 10 | 0 |
| longLeggedDoji | conf | 117 | 58.1% | 0.0247 | -0.2508 | 0 | 0 |
| shootingStar | raw | 282 | 53.9% | -0.0348 | -0.2605 | 0 | 0 |
| darkCloudCover | raw | 494 | 51.6% | -0.0717 | -0.2799 | 4 | 1 |
| morningStar | conf | 124 | 46.8% | -0.1407 | -0.2931 | 1 | 0 |
| bearishHarami | conf | 409 | 52.1% | -0.0701 | -0.2935 | 2 | 0 |
| gravestoneDoji | conf | 7 | 57.1% | -0.0051 | -0.3011 | 0 | 0 |
| morningStar | raw | 349 | 46.4% | -0.1505 | -0.3083 | 6 | 0 |
| hammer | conf | 29 | 48.3% | -0.1276 | -0.3138 | 0 | 0 |
| bullishEngulfing | raw | 1169 | 45.8% | -0.1612 | -0.3143 | 22 | 2 |
| gravestoneDoji | raw | 74 | 50.0% | -0.1082 | -0.3246 | 0 | 0 |
| bearishHarami | raw | 1142 | 52.0% | -0.0822 | -0.3272 | 8 | 3 |
| darkCloudCover | conf | 198 | 48.5% | -0.1302 | -0.3299 | 1 | 0 |
| piercingLine | conf | 141 | 46.8% | -0.1560 | -0.3404 | 2 | 0 |
| bullishEngulfing | conf | 415 | 43.6% | -0.2022 | -0.3511 | 6 | 0 |
| piercingLine | raw | 481 | 45.7% | -0.1801 | -0.3697 | 6 | 0 |
| tweezersBottom | conf | 117 | 47.0% | -0.1645 | -0.3737 | 2 | 0 |
| tweezersTop | raw | 437 | 50.1% | -0.1240 | -0.3765 | 1 | 0 |
| bullishHarami | conf | 344 | 46.5% | -0.1732 | -0.3801 | 1 | 1 |
| invertedHammer | conf | 45 | 48.9% | -0.1529 | -0.4144 | 0 | 0 |
| tweezersBottom | raw | 418 | 46.7% | -0.1868 | -0.4265 | 3 | 0 |
| hangingMan | conf | 64 | 53.1% | -0.1014 | -0.4291 | 0 | 0 |
| bullishHarami | raw | 1273 | 45.0% | -0.2145 | -0.4440 | 8 | 3 |
| tweezersTop | conf | 158 | 44.3% | -0.2255 | -0.4485 | 1 | 0 |
| dragonflyDoji | raw | 92 | 43.5% | -0.2376 | -0.4518 | 0 | 0 |
| hammer | raw | 377 | 43.0% | -0.2500 | -0.4690 | 2 | 0 |
| longLeggedDoji | raw | 950 | 48.9% | -0.1709 | -0.4707 | 0 | 0 |
| dragonflyDoji | conf | 5 | 40.0% | -0.3286 | -0.5857 | 0 | 0 |
| invertedHammer | raw | 231 | 46.3% | -0.2529 | -0.6116 | 2 | 0 |
| hangingMan | raw | 283 | 49.1% | -0.2343 | -0.6675 | 0 | 0 |

## ETCUSDT · 4H — 18705 bars (2018-06-12 → 2026-12-25, binance-spot) · 13274 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeBlackCrows | raw | 20 | 75.0% | 0.4657 | 0.3971 | 8 | 0 |
| threeBlackCrows | conf | 7 | 71.4% | 0.3890 | 0.3100 | 2 | 0 |
| marubozuBearish | raw | 122 | 55.7% | 0.0598 | -0.0501 | 3 | 0 |
| threeWhiteSoldiers | raw | 39 | 51.3% | -0.0050 | -0.0662 | 5 | 0 |
| eveningStar | raw | 495 | 54.3% | 0.0048 | -0.1595 | 8 | 0 |
| bearishEngulfing | conf | 776 | 54.1% | -0.0022 | -0.1714 | 3 | 0 |
| marubozuBullish | raw | 180 | 48.9% | -0.0773 | -0.1875 | 12 | 0 |
| bearishEngulfing | raw | 1577 | 52.6% | -0.0291 | -0.1900 | 34 | 2 |
| eveningStar | conf | 251 | 52.2% | -0.0431 | -0.2169 | 2 | 0 |
| marubozuBearish | conf | 59 | 47.5% | -0.1145 | -0.2418 | 1 | 0 |
| bullishHarami | conf | 414 | 52.2% | -0.0552 | -0.2526 | 4 | 0 |
| darkCloudCover | raw | 626 | 51.4% | -0.0742 | -0.2800 | 10 | 1 |
| morningStar | raw | 547 | 47.5% | -0.1288 | -0.2877 | 6 | 0 |
| gravestoneDoji | raw | 113 | 50.4% | -0.0921 | -0.2939 | 0 | 0 |
| morningStar | conf | 229 | 46.7% | -0.1456 | -0.3057 | 1 | 0 |
| bullishEngulfing | raw | 1524 | 46.3% | -0.1521 | -0.3094 | 37 | 2 |
| bearishHarami | raw | 1510 | 51.7% | -0.0833 | -0.3163 | 12 | 0 |
| bearishHarami | conf | 516 | 50.8% | -0.0962 | -0.3195 | 5 | 0 |
| bullishEngulfing | conf | 551 | 45.7% | -0.1658 | -0.3269 | 5 | 0 |
| darkCloudCover | conf | 266 | 48.5% | -0.1319 | -0.3356 | 2 | 0 |
| tweezersTop | conf | 245 | 49.4% | -0.1231 | -0.3448 | 3 | 0 |
| piercingLine | conf | 179 | 46.4% | -0.1642 | -0.3473 | 1 | 0 |
| marubozuBullish | conf | 57 | 42.1% | -0.2213 | -0.3482 | 1 | 0 |
| tweezersTop | raw | 592 | 49.8% | -0.1205 | -0.3549 | 4 | 1 |
| bullishHarami | raw | 1542 | 48.4% | -0.1436 | -0.3685 | 21 | 4 |
| hammer | raw | 485 | 46.8% | -0.1737 | -0.3932 | 4 | 0 |
| piercingLine | raw | 611 | 45.0% | -0.1984 | -0.3956 | 3 | 0 |
| dragonflyDoji | raw | 130 | 45.4% | -0.1938 | -0.3969 | 2 | 0 |
| shootingStar | raw | 435 | 46.2% | -0.1845 | -0.4017 | 0 | 0 |
| hammer | conf | 38 | 44.7% | -0.2064 | -0.4087 | 0 | 0 |
| hangingMan | conf | 72 | 50.0% | -0.1394 | -0.4181 | 0 | 0 |
| tweezersBottom | raw | 550 | 46.9% | -0.1817 | -0.4213 | 6 | 0 |
| longLeggedDoji | conf | 154 | 49.4% | -0.1512 | -0.4277 | 0 | 0 |
| tweezersBottom | conf | 163 | 44.2% | -0.2215 | -0.4313 | 0 | 0 |
| shootingStar | conf | 40 | 42.5% | -0.2557 | -0.4670 | 0 | 0 |
| longLeggedDoji | raw | 1321 | 48.0% | -0.1876 | -0.4827 | 4 | 0 |
| invertedHammer | raw | 313 | 49.2% | -0.1757 | -0.4952 | 3 | 0 |
| hangingMan | raw | 347 | 50.4% | -0.1609 | -0.5001 | 3 | 0 |
| invertedHammer | conf | 56 | 42.9% | -0.2643 | -0.5072 | 0 | 0 |
| threeWhiteSoldiers | conf | 7 | 28.6% | -0.4677 | -0.5459 | 1 | 0 |
| dragonflyDoji | conf | 10 | 30.0% | -0.4981 | -0.6942 | 0 | 0 |
| gravestoneDoji | conf | 11 | 27.3% | -0.5787 | -0.8270 | 0 | 0 |

## ETHUSDT · 4H — 20491 bars (2017-08-17 → 2026-12-25, binance-spot) · 15252 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeBlackCrows | conf | 9 | 77.8% | 0.5180 | 0.4429 | 2 | 0 |
| threeBlackCrows | raw | 27 | 70.4% | 0.3737 | 0.3064 | 6 | 0 |
| dragonflyDoji | conf | 9 | 77.8% | 0.4337 | 0.1901 | 0 | 0 |
| hangingMan | conf | 92 | 65.2% | 0.1674 | -0.1064 | 1 | 0 |
| threeWhiteSoldiers | raw | 61 | 49.2% | -0.0489 | -0.1139 | 11 | 0 |
| threeWhiteSoldiers | conf | 10 | 50.0% | -0.0437 | -0.1311 | 1 | 0 |
| marubozuBullish | raw | 161 | 47.8% | -0.0910 | -0.1860 | 10 | 0 |
| bullishEngulfing | conf | 707 | 51.9% | -0.0409 | -0.1990 | 2 | 0 |
| marubozuBearish | raw | 96 | 47.9% | -0.0970 | -0.2075 | 9 | 0 |
| marubozuBullish | conf | 49 | 46.9% | -0.1147 | -0.2218 | 3 | 0 |
| tweezersBottom | conf | 181 | 55.3% | -0.0048 | -0.2244 | 0 | 0 |
| bullishEngulfing | raw | 1753 | 50.3% | -0.0721 | -0.2264 | 38 | 1 |
| bearishEngulfing | raw | 1780 | 49.6% | -0.0900 | -0.2544 | 43 | 3 |
| morningStar | raw | 550 | 49.3% | -0.0948 | -0.2553 | 14 | 0 |
| eveningStar | raw | 544 | 48.7% | -0.1114 | -0.2827 | 10 | 1 |
| hammer | conf | 55 | 50.9% | -0.0836 | -0.2871 | 0 | 0 |
| eveningStar | conf | 264 | 48.9% | -0.1123 | -0.2914 | 5 | 0 |
| morningStar | conf | 202 | 47.0% | -0.1410 | -0.3041 | 5 | 0 |
| piercingLine | conf | 266 | 48.9% | -0.1184 | -0.3102 | 4 | 0 |
| shootingStar | conf | 60 | 51.7% | -0.0842 | -0.3194 | 0 | 0 |
| bearishEngulfing | conf | 766 | 46.3% | -0.1585 | -0.3293 | 11 | 0 |
| marubozuBearish | conf | 39 | 43.6% | -0.1952 | -0.3293 | 2 | 0 |
| gravestoneDoji | raw | 96 | 51.0% | -0.0971 | -0.3330 | 0 | 0 |
| shootingStar | raw | 444 | 51.6% | -0.0902 | -0.3337 | 1 | 0 |
| bullishHarami | conf | 561 | 49.0% | -0.1246 | -0.3347 | 7 | 0 |
| dragonflyDoji | raw | 160 | 48.1% | -0.1366 | -0.3349 | 0 | 0 |
| piercingLine | raw | 755 | 47.9% | -0.1400 | -0.3379 | 8 | 0 |
| darkCloudCover | raw | 695 | 47.8% | -0.1490 | -0.3579 | 5 | 0 |
| tweezersBottom | raw | 556 | 48.6% | -0.1451 | -0.3777 | 4 | 0 |
| hammer | raw | 603 | 46.8% | -0.1710 | -0.3836 | 3 | 1 |
| bearishHarami | conf | 604 | 48.0% | -0.1553 | -0.3865 | 4 | 0 |
| darkCloudCover | conf | 260 | 45.8% | -0.1875 | -0.3934 | 1 | 0 |
| bullishHarami | raw | 1944 | 47.3% | -0.1676 | -0.3937 | 17 | 1 |
| bearishHarami | raw | 1938 | 46.8% | -0.1892 | -0.4376 | 10 | 0 |
| gravestoneDoji | conf | 12 | 50.0% | -0.1523 | -0.4569 | 0 | 0 |
| longLeggedDoji | raw | 1484 | 48.6% | -0.1742 | -0.4660 | 4 | 1 |
| longLeggedDoji | conf | 191 | 47.6% | -0.1914 | -0.4800 | 0 | 0 |
| tweezersTop | raw | 660 | 43.6% | -0.2546 | -0.5093 | 4 | 0 |
| tweezersTop | conf | 233 | 41.2% | -0.2915 | -0.5226 | 1 | 0 |
| hangingMan | raw | 438 | 50.0% | -0.1898 | -0.5694 | 3 | 0 |
| invertedHammer | raw | 298 | 40.9% | -0.3490 | -0.6845 | 0 | 1 |
| invertedHammer | conf | 48 | 35.4% | -0.4309 | -0.7094 | 0 | 0 |

## EURAUD · 1D — 3641 bars (2013-01-01 → 2026-12-24, yahoo-EURAUD=X) · 3050 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bearishEngulfing | conf | 1 | 100.0% | 0.9246 | 0.7737 | 0 | 0 |
| eveningStar | conf | 8 | 100.0% | 0.9214 | 0.7642 | 0 | 0 |
| bearishHarami | conf | 1 | 100.0% | 0.8534 | 0.5601 | 0 | 0 |
| darkCloudCover | raw | 2 | 100.0% | 0.7662 | 0.2985 | 0 | 0 |
| darkCloudCover | conf | 2 | 100.0% | 0.7662 | 0.2985 | 0 | 0 |
| invertedHammer | conf | 78 | 84.6% | 0.5518 | 0.2707 | 0 | 0 |
| hangingMan | conf | 59 | 74.6% | 0.3737 | 0.1380 | 0 | 0 |
| eveningStar | raw | 30 | 66.7% | 0.2336 | 0.0341 | 1 | 0 |
| bearishEngulfing | raw | 6 | 66.7% | 0.2077 | -0.0436 | 0 | 0 |
| bearishHarami | raw | 3 | 66.7% | 0.1828 | -0.1184 | 0 | 0 |
| invertedHammer | raw | 267 | 77.5% | 0.3074 | -0.1789 | 1 | 0 |
| hangingMan | raw | 272 | 74.3% | 0.2485 | -0.2250 | 1 | 0 |
| longLeggedDoji | conf | 206 | 45.1% | -0.2172 | -0.4574 | 0 | 0 |
| morningStar | raw | 31 | 41.9% | -0.2603 | -0.4583 | 0 | 0 |
| morningStar | conf | 8 | 37.5% | -0.3246 | -0.4739 | 0 | 0 |
| longLeggedDoji | raw | 1059 | 51.5% | -0.1474 | -0.5008 | 2 | 7 |
| tweezersBottom | conf | 10 | 40.0% | -0.3331 | -0.5992 | 0 | 0 |
| tweezersBottom | raw | 19 | 42.1% | -0.3074 | -0.6063 | 0 | 0 |
| shootingStar | conf | 44 | 31.8% | -0.4625 | -0.6602 | 1 | 0 |
| bullishEngulfing | raw | 7 | 42.9% | -0.3321 | -0.7105 | 0 | 0 |
| gravestoneDoji | conf | 50 | 28.0% | -0.5379 | -0.7338 | 1 | 0 |
| bullishHarami | raw | 6 | 33.3% | -0.4686 | -0.7393 | 0 | 0 |
| tweezersTop | raw | 16 | 31.3% | -0.5111 | -0.7833 | 0 | 0 |
| dragonflyDoji | conf | 73 | 26.0% | -0.5854 | -0.7974 | 0 | 0 |
| hammer | conf | 53 | 26.4% | -0.5807 | -0.7987 | 0 | 0 |
| gravestoneDoji | raw | 328 | 24.1% | -0.6290 | -0.8504 | 2 | 1 |
| shootingStar | raw | 255 | 23.9% | -0.6333 | -0.8566 | 2 | 1 |
| dragonflyDoji | raw | 407 | 23.1% | -0.6647 | -0.9179 | 4 | 0 |
| hammer | raw | 317 | 23.0% | -0.6673 | -0.9231 | 3 | 0 |
| tweezersTop | conf | 6 | 16.7% | -0.7722 | -0.9832 | 0 | 0 |
| bullishEngulfing | conf | 3 | 0.0% | -1.1150 | -1.3450 | 0 | 0 |
| bullishHarami | conf | 1 | 0.0% | -1.2223 | -1.6670 | 0 | 0 |

## EURCAD · 1D — 3641 bars (2013-01-01 → 2026-12-24, yahoo-EURCAD=X) · 2977 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bullishHarami | raw | 5 | 100.0% | 0.8294 | 0.4883 | 0 | 0 |
| piercingLine | raw | 1 | 100.0% | 0.8244 | 0.4731 | 0 | 0 |
| bullishHarami | conf | 4 | 100.0% | 0.8210 | 0.4630 | 0 | 0 |
| invertedHammer | conf | 64 | 82.8% | 0.5097 | 0.2165 | 0 | 0 |
| hangingMan | conf | 52 | 73.1% | 0.3333 | 0.0767 | 0 | 0 |
| invertedHammer | raw | 254 | 82.3% | 0.3732 | -0.1718 | 0 | 0 |
| hangingMan | raw | 236 | 77.1% | 0.3005 | -0.1832 | 2 | 0 |
| bearishHarami | raw | 5 | 60.0% | 0.0537 | -0.2389 | 0 | 0 |
| morningStar | raw | 43 | 48.8% | -0.1165 | -0.3029 | 0 | 0 |
| morningStar | conf | 10 | 40.0% | -0.2834 | -0.4503 | 0 | 0 |
| eveningStar | conf | 7 | 42.9% | -0.2458 | -0.4516 | 0 | 0 |
| eveningStar | raw | 40 | 40.0% | -0.2857 | -0.4571 | 0 | 0 |
| longLeggedDoji | conf | 222 | 42.8% | -0.2668 | -0.5122 | 1 | 0 |
| longLeggedDoji | raw | 1146 | 50.3% | -0.1793 | -0.5483 | 3 | 5 |
| tweezersTop | raw | 12 | 33.3% | -0.4551 | -0.6988 | 0 | 0 |
| tweezersBottom | conf | 7 | 42.9% | -0.3404 | -0.7354 | 0 | 0 |
| dragonflyDoji | conf | 66 | 28.8% | -0.5342 | -0.7540 | 0 | 0 |
| hammer | conf | 49 | 28.6% | -0.5410 | -0.7659 | 0 | 0 |
| tweezersBottom | raw | 17 | 41.2% | -0.3739 | -0.7688 | 0 | 0 |
| shootingStar | conf | 47 | 25.5% | -0.5904 | -0.7923 | 0 | 0 |
| hammer | raw | 266 | 27.8% | -0.5734 | -0.8329 | 1 | 0 |
| gravestoneDoji | conf | 61 | 22.9% | -0.6395 | -0.8367 | 0 | 0 |
| dragonflyDoji | raw | 338 | 26.9% | -0.5896 | -0.8458 | 1 | 0 |
| shootingStar | raw | 243 | 24.7% | -0.6229 | -0.8563 | 0 | 1 |
| gravestoneDoji | raw | 350 | 22.0% | -0.6752 | -0.9055 | 0 | 2 |
| tweezersTop | conf | 5 | 20.0% | -0.7217 | -0.9652 | 0 | 0 |
| bearishEngulfing | conf | 1 | 0.0% | -1.0853 | -1.2560 | 0 | 0 |
| bearishHarami | conf | 1 | 0.0% | -1.1255 | -1.3766 | 0 | 0 |
| bearishEngulfing | raw | 3 | 0.0% | -1.1299 | -1.3896 | 0 | 0 |
| bullishEngulfing | conf | 1 | 0.0% | -1.1438 | -1.4314 | 0 | 0 |
| bullishEngulfing | raw | 3 | 0.0% | -1.1456 | -1.4367 | 0 | 0 |

## EURCHF · 1D — 3641 bars (2013-01-01 → 2026-12-24, yahoo-EURCHF=X) · 2866 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| marubozuBullish | raw | 1 | 100.0% | 0.9416 | 0.8248 | 0 | 0 |
| hangingMan | conf | 57 | 86.0% | 0.5516 | 0.2161 | 0 | 0 |
| bullishEngulfing | raw | 5 | 80.0% | 0.4433 | 0.1300 | 0 | 1 |
| darkCloudCover | raw | 1 | 100.0% | 0.6851 | 0.0554 | 0 | 0 |
| bearishHarami | raw | 3 | 66.7% | 0.2306 | 0.0252 | 0 | 0 |
| invertedHammer | conf | 66 | 80.3% | 0.4041 | 0.0001 | 0 | 0 |
| tweezersTop | conf | 7 | 71.4% | 0.2216 | -0.1922 | 0 | 0 |
| morningStar | raw | 26 | 57.7% | 0.0261 | -0.2292 | 1 | 0 |
| hangingMan | raw | 219 | 80.4% | 0.2999 | -0.3148 | 0 | 1 |
| eveningStar | raw | 39 | 51.3% | -0.0947 | -0.3354 | 0 | 0 |
| eveningStar | conf | 12 | 50.0% | -0.1136 | -0.3409 | 0 | 0 |
| invertedHammer | raw | 240 | 81.7% | 0.2914 | -0.3926 | 1 | 2 |
| bearishEngulfing | raw | 4 | 50.0% | -0.1456 | -0.4369 | 0 | 0 |
| tweezersTop | raw | 12 | 58.3% | -0.0442 | -0.4659 | 0 | 0 |
| longLeggedDoji | conf | 232 | 46.6% | -0.2209 | -0.5246 | 2 | 0 |
| longLeggedDoji | raw | 1188 | 48.4% | -0.2424 | -0.6634 | 8 | 4 |
| shootingStar | conf | 50 | 30.0% | -0.5170 | -0.7510 | 0 | 0 |
| morningStar | conf | 7 | 28.6% | -0.5509 | -0.7956 | 0 | 0 |
| bullishHarami | conf | 3 | 33.3% | -0.4885 | -0.7988 | 0 | 0 |
| gravestoneDoji | conf | 74 | 27.0% | -0.5820 | -0.8272 | 1 | 0 |
| hammer | raw | 215 | 27.4% | -0.5984 | -0.8929 | 5 | 0 |
| dragonflyDoji | raw | 297 | 24.2% | -0.6561 | -0.9380 | 6 | 0 |
| gravestoneDoji | raw | 322 | 21.7% | -0.6995 | -0.9679 | 2 | 4 |
| shootingStar | raw | 227 | 20.3% | -0.7279 | -0.9942 | 1 | 3 |
| bullishHarami | raw | 4 | 25.0% | -0.7041 | -1.1124 | 0 | 1 |
| tweezersBottom | conf | 6 | 16.7% | -0.8221 | -1.1330 | 0 | 0 |
| hammer | conf | 39 | 12.8% | -0.8752 | -1.1385 | 0 | 0 |
| dragonflyDoji | conf | 49 | 12.2% | -0.8842 | -1.1425 | 0 | 0 |
| bearishEngulfing | conf | 1 | 0.0% | -1.0586 | -1.1758 | 0 | 0 |
| tweezersBottom | raw | 19 | 15.8% | -0.9062 | -1.3503 | 0 | 1 |
| piercingLine | conf | 1 | 0.0% | -1.1672 | -1.5015 | 0 | 0 |
| piercingLine | raw | 2 | 0.0% | -1.2591 | -1.7774 | 0 | 1 |

## EURGBP · 1D — 3641 bars (2013-01-01 → 2026-12-24, yahoo-EURGBP=X) · 2969 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| invertedHammer | conf | 51 | 86.3% | 0.5833 | 0.2989 | 0 | 0 |
| hangingMan | conf | 52 | 84.6% | 0.5437 | 0.2466 | 0 | 0 |
| eveningStar | raw | 37 | 56.8% | 0.0392 | -0.1528 | 1 | 0 |
| hangingMan | raw | 242 | 81.8% | 0.3487 | -0.2267 | 0 | 1 |
| longLeggedDoji | conf | 229 | 53.3% | -0.0611 | -0.3143 | 3 | 0 |
| invertedHammer | raw | 267 | 78.3% | 0.2562 | -0.3624 | 1 | 0 |
| morningStar | raw | 18 | 44.4% | -0.2128 | -0.4161 | 0 | 0 |
| eveningStar | conf | 10 | 40.0% | -0.2876 | -0.4629 | 0 | 0 |
| bearishEngulfing | raw | 4 | 50.0% | -0.1553 | -0.4658 | 0 | 0 |
| morningStar | conf | 7 | 42.9% | -0.2618 | -0.4996 | 0 | 0 |
| longLeggedDoji | raw | 1186 | 51.2% | -0.1713 | -0.5611 | 7 | 2 |
| hammer | conf | 42 | 35.7% | -0.3959 | -0.6163 | 1 | 0 |
| gravestoneDoji | conf | 61 | 36.1% | -0.3919 | -0.6182 | 4 | 0 |
| shootingStar | conf | 42 | 35.7% | -0.3982 | -0.6231 | 4 | 0 |
| tweezersBottom | conf | 7 | 42.9% | -0.3060 | -0.6324 | 0 | 0 |
| tweezersTop | raw | 13 | 38.5% | -0.3982 | -0.7330 | 0 | 0 |
| tweezersBottom | raw | 23 | 39.1% | -0.3952 | -0.7508 | 0 | 0 |
| bearishHarami | raw | 3 | 33.3% | -0.4915 | -0.8078 | 0 | 0 |
| dragonflyDoji | conf | 68 | 26.5% | -0.5902 | -0.8296 | 1 | 0 |
| gravestoneDoji | raw | 323 | 25.4% | -0.6138 | -0.8569 | 6 | 5 |
| tweezersTop | conf | 6 | 33.3% | -0.5087 | -0.8593 | 0 | 0 |
| shootingStar | raw | 229 | 24.9% | -0.6256 | -0.8724 | 5 | 3 |
| hammer | raw | 242 | 25.6% | -0.6168 | -0.8753 | 1 | 0 |
| dragonflyDoji | raw | 341 | 25.5% | -0.6209 | -0.8833 | 2 | 0 |
| marubozuBullish | raw | 1 | 0.0% | -1.0158 | -1.0474 | 0 | 0 |
| bullishHarami | conf | 1 | 0.0% | -1.0488 | -1.1464 | 0 | 0 |
| bullishEngulfing | raw | 4 | 25.0% | -0.7176 | -1.1527 | 0 | 0 |
| bullishEngulfing | conf | 1 | 0.0% | -1.0812 | -1.2437 | 0 | 0 |
| bullishHarami | raw | 2 | 0.0% | -1.0967 | -1.2900 | 0 | 0 |
| bearishHarami | conf | 1 | 0.0% | -1.1429 | -1.4286 | 0 | 0 |

## EURJPY · 1D — 3641 bars (2013-01-01 → 2026-12-24, yahoo-EURJPY=X) · 3145 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bearishEngulfing | conf | 1 | 100.0% | 0.9165 | 0.7495 | 0 | 0 |
| eveningStar | conf | 7 | 71.4% | 0.3336 | 0.1437 | 0 | 0 |
| invertedHammer | conf | 59 | 74.6% | 0.3698 | 0.1265 | 0 | 0 |
| hangingMan | conf | 70 | 75.7% | 0.3714 | 0.0858 | 1 | 0 |
| tweezersTop | conf | 6 | 66.7% | 0.2082 | -0.0420 | 0 | 0 |
| invertedHammer | raw | 278 | 75.2% | 0.2572 | -0.2357 | 0 | 3 |
| longLeggedDoji | conf | 213 | 52.6% | -0.0770 | -0.3342 | 1 | 0 |
| morningStar | raw | 32 | 46.9% | -0.1592 | -0.3526 | 0 | 0 |
| hangingMan | raw | 314 | 77.7% | 0.2391 | -0.3910 | 1 | 2 |
| eveningStar | raw | 32 | 46.9% | -0.1763 | -0.4039 | 0 | 0 |
| longLeggedDoji | raw | 1132 | 49.3% | -0.1967 | -0.5620 | 4 | 4 |
| tweezersTop | raw | 21 | 47.6% | -0.2348 | -0.6091 | 0 | 0 |
| hammer | conf | 52 | 26.9% | -0.5544 | -0.7401 | 0 | 0 |
| dragonflyDoji | conf | 69 | 26.1% | -0.5694 | -0.7518 | 0 | 0 |
| hammer | raw | 278 | 28.8% | -0.5388 | -0.7676 | 4 | 1 |
| dragonflyDoji | raw | 349 | 27.2% | -0.5693 | -0.7967 | 5 | 1 |
| bearishEngulfing | raw | 6 | 33.3% | -0.5115 | -0.8678 | 0 | 0 |
| morningStar | conf | 7 | 14.3% | -0.7910 | -0.9445 | 0 | 0 |
| gravestoneDoji | raw | 376 | 22.1% | -0.6898 | -0.9524 | 2 | 0 |
| bullishEngulfing | raw | 6 | 16.7% | -0.7670 | -0.9676 | 0 | 0 |
| shootingStar | raw | 275 | 21.4% | -0.7040 | -0.9703 | 2 | 0 |
| tweezersBottom | raw | 16 | 25.0% | -0.6625 | -0.9876 | 0 | 0 |
| gravestoneDoji | conf | 57 | 15.8% | -0.7888 | -0.9980 | 2 | 0 |
| shootingStar | conf | 49 | 12.2% | -0.8650 | -1.0847 | 2 | 0 |
| bullishEngulfing | conf | 2 | 0.0% | -1.0787 | -1.2361 | 0 | 0 |
| bullishHarami | raw | 1 | 0.0% | -1.1208 | -1.3624 | 0 | 0 |
| tweezersBottom | conf | 4 | 0.0% | -1.1569 | -1.4708 | 0 | 0 |

## EURNOK · 1D — 3641 bars (2013-01-01 → 2026-12-24, yahoo-EURNOK=X) · 2993 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| marubozuBullish | conf | 1 | 100.0% | 0.8992 | 0.6976 | 0 | 0 |
| hangingMan | conf | 49 | 75.5% | 0.3876 | 0.1424 | 0 | 0 |
| bullishEngulfing | conf | 3 | 66.7% | 0.2497 | 0.0825 | 0 | 0 |
| invertedHammer | conf | 72 | 76.4% | 0.3769 | 0.0751 | 0 | 0 |
| eveningStar | conf | 17 | 64.7% | 0.2162 | 0.0603 | 0 | 0 |
| bearishHarami | raw | 8 | 62.5% | 0.1504 | -0.0488 | 0 | 0 |
| hangingMan | raw | 233 | 79.0% | 0.3471 | -0.1175 | 1 | 0 |
| eveningStar | raw | 42 | 54.8% | 0.0074 | -0.1682 | 1 | 0 |
| invertedHammer | raw | 297 | 83.8% | 0.3945 | -0.1700 | 0 | 1 |
| bullishEngulfing | raw | 4 | 50.0% | -0.0777 | -0.2330 | 0 | 0 |
| bearishHarami | conf | 2 | 50.0% | -0.0940 | -0.2821 | 0 | 0 |
| marubozuBullish | raw | 2 | 50.0% | -0.1037 | -0.3110 | 0 | 0 |
| longLeggedDoji | conf | 223 | 49.3% | -0.1347 | -0.3772 | 1 | 0 |
| morningStar | conf | 7 | 42.9% | -0.2401 | -0.4345 | 0 | 0 |
| bullishHarami | raw | 4 | 50.0% | -0.1485 | -0.4456 | 0 | 0 |
| tweezersTop | raw | 19 | 47.4% | -0.1918 | -0.4701 | 0 | 0 |
| morningStar | raw | 35 | 42.9% | -0.2524 | -0.4715 | 0 | 0 |
| tweezersBottom | raw | 21 | 47.6% | -0.2021 | -0.5110 | 0 | 0 |
| longLeggedDoji | raw | 1098 | 49.9% | -0.1810 | -0.5395 | 6 | 2 |
| tweezersBottom | conf | 12 | 41.7% | -0.3037 | -0.5777 | 0 | 0 |
| piercingLine | raw | 3 | 33.3% | -0.4393 | -0.6512 | 0 | 0 |
| hammer | conf | 42 | 33.3% | -0.4477 | -0.6764 | 0 | 0 |
| dragonflyDoji | conf | 53 | 30.2% | -0.5076 | -0.7302 | 0 | 0 |
| dragonflyDoji | raw | 282 | 28.7% | -0.5526 | -0.8067 | 3 | 1 |
| hammer | raw | 223 | 28.7% | -0.5565 | -0.8174 | 2 | 1 |
| shootingStar | raw | 301 | 23.6% | -0.6403 | -0.8644 | 2 | 1 |
| gravestoneDoji | raw | 384 | 22.7% | -0.6567 | -0.8763 | 5 | 2 |
| shootingStar | conf | 44 | 20.4% | -0.6912 | -0.8918 | 2 | 0 |
| tweezersTop | conf | 6 | 16.7% | -0.7702 | -0.9772 | 0 | 0 |
| gravestoneDoji | conf | 57 | 15.8% | -0.7830 | -0.9806 | 2 | 0 |
| bearishEngulfing | raw | 7 | 14.3% | -0.8109 | -1.0042 | 0 | 0 |
| marubozuBearish | raw | 1 | 0.0% | -1.0196 | -1.0587 | 0 | 0 |
| darkCloudCover | raw | 1 | 0.0% | -1.0890 | -1.2670 | 0 | 0 |
| darkCloudCover | conf | 1 | 0.0% | -1.0890 | -1.2670 | 0 | 0 |
| piercingLine | conf | 2 | 0.0% | -1.0893 | -1.2678 | 0 | 0 |
| bearishEngulfing | conf | 2 | 0.0% | -1.0929 | -1.2786 | 0 | 0 |
| bullishHarami | conf | 1 | 0.0% | -1.1091 | -1.3272 | 0 | 0 |

## EURNZD · 1D — 3641 bars (2013-01-01 → 2026-12-24, yahoo-EURNZD=X) · 3054 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| tweezersTop | conf | 1 | 100.0% | 0.9183 | 0.7549 | 0 | 0 |
| bullishHarami | conf | 2 | 100.0% | 0.8981 | 0.6944 | 0 | 0 |
| darkCloudCover | raw | 2 | 100.0% | 0.8811 | 0.6434 | 0 | 0 |
| bearishEngulfing | conf | 1 | 100.0% | 0.8452 | 0.5356 | 0 | 0 |
| bearishEngulfing | raw | 4 | 100.0% | 0.8415 | 0.5244 | 0 | 0 |
| bearishHarami | conf | 5 | 80.0% | 0.5071 | 0.3212 | 0 | 0 |
| bullishHarami | raw | 8 | 75.0% | 0.3804 | 0.1413 | 0 | 0 |
| hangingMan | conf | 59 | 72.9% | 0.3352 | 0.0904 | 0 | 0 |
| invertedHammer | conf | 52 | 69.2% | 0.2410 | -0.0464 | 0 | 0 |
| bearishHarami | raw | 8 | 62.5% | 0.1412 | -0.0764 | 0 | 0 |
| hangingMan | raw | 269 | 77.3% | 0.3205 | -0.1313 | 0 | 1 |
| longLeggedDoji | conf | 211 | 53.5% | -0.0501 | -0.2926 | 0 | 0 |
| invertedHammer | raw | 237 | 75.1% | 0.2360 | -0.2964 | 0 | 1 |
| eveningStar | raw | 33 | 48.5% | -0.1211 | -0.3027 | 1 | 0 |
| morningStar | conf | 9 | 44.4% | -0.1855 | -0.3343 | 0 | 0 |
| eveningStar | conf | 9 | 44.4% | -0.1888 | -0.3443 | 0 | 0 |
| morningStar | raw | 33 | 39.4% | -0.2987 | -0.4717 | 0 | 0 |
| tweezersTop | raw | 15 | 46.7% | -0.2059 | -0.4842 | 0 | 0 |
| longLeggedDoji | raw | 1099 | 49.9% | -0.1782 | -0.5292 | 2 | 3 |
| dragonflyDoji | conf | 55 | 32.7% | -0.4504 | -0.6602 | 0 | 0 |
| gravestoneDoji | conf | 47 | 29.8% | -0.4991 | -0.6888 | 0 | 0 |
| shootingStar | conf | 41 | 26.8% | -0.5573 | -0.7450 | 0 | 0 |
| shootingStar | raw | 261 | 28.7% | -0.5395 | -0.7681 | 1 | 0 |
| bullishEngulfing | raw | 6 | 33.3% | -0.4796 | -0.7720 | 0 | 0 |
| hammer | conf | 42 | 26.2% | -0.5849 | -0.8022 | 0 | 0 |
| gravestoneDoji | raw | 339 | 26.0% | -0.5953 | -0.8243 | 1 | 0 |
| tweezersBottom | raw | 17 | 23.5% | -0.6621 | -0.9275 | 0 | 0 |
| dragonflyDoji | raw | 391 | 21.5% | -0.6955 | -0.9457 | 0 | 2 |
| hammer | raw | 315 | 21.6% | -0.6945 | -0.9469 | 0 | 2 |
| tweezersBottom | conf | 7 | 14.3% | -0.8329 | -1.0700 | 0 | 0 |
| marubozuBullish | conf | 1 | 0.0% | -1.0886 | -1.2657 | 0 | 0 |
| marubozuBullish | raw | 2 | 0.0% | -1.0908 | -1.2723 | 0 | 0 |
| piercingLine | raw | 1 | 0.0% | -1.1085 | -1.3255 | 0 | 0 |
| bullishEngulfing | conf | 2 | 0.0% | -1.1193 | -1.3578 | 0 | 0 |

## EURPLN · 1D — 3641 bars (2013-01-01 → 2026-12-24, yahoo-EURPLN=X) · 2674 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| eveningStar | conf | 6 | 83.3% | 0.5640 | 0.3588 | 0 | 0 |
| bearishHarami | conf | 1 | 100.0% | 0.7787 | 0.3361 | 0 | 0 |
| invertedHammer | conf | 62 | 90.3% | 0.6373 | 0.2989 | 0 | 0 |
| hangingMan | conf | 37 | 81.1% | 0.4849 | 0.2114 | 0 | 0 |
| bearishHarami | raw | 8 | 75.0% | 0.3050 | -0.0849 | 0 | 0 |
| hangingMan | raw | 178 | 80.9% | 0.3765 | -0.1063 | 0 | 0 |
| darkCloudCover | raw | 6 | 66.7% | 0.1626 | -0.1790 | 0 | 0 |
| darkCloudCover | conf | 3 | 66.7% | 0.1549 | -0.2019 | 0 | 0 |
| bullishEngulfing | conf | 7 | 57.1% | 0.0061 | -0.2674 | 0 | 0 |
| morningStar | conf | 6 | 50.0% | -0.0964 | -0.2892 | 0 | 0 |
| invertedHammer | raw | 249 | 85.5% | 0.3697 | -0.3127 | 0 | 0 |
| bullishHarami | conf | 4 | 50.0% | -0.1050 | -0.3150 | 0 | 0 |
| tweezersTop | raw | 34 | 52.9% | -0.0856 | -0.3745 | 1 | 0 |
| morningStar | raw | 26 | 46.2% | -0.1892 | -0.4138 | 1 | 0 |
| longLeggedDoji | conf | 258 | 45.0% | -0.2381 | -0.5129 | 3 | 0 |
| longLeggedDoji | raw | 1161 | 50.0% | -0.1882 | -0.5664 | 8 | 2 |
| eveningStar | raw | 30 | 36.7% | -0.3748 | -0.5912 | 0 | 0 |
| bullishEngulfing | raw | 15 | 40.0% | -0.3313 | -0.5940 | 0 | 0 |
| tweezersTop | conf | 10 | 40.0% | -0.3371 | -0.6113 | 1 | 0 |
| bullishHarami | raw | 10 | 40.0% | -0.3701 | -0.7104 | 0 | 0 |
| hammer | conf | 33 | 30.3% | -0.5091 | -0.7395 | 0 | 0 |
| dragonflyDoji | conf | 44 | 29.5% | -0.5229 | -0.7506 | 0 | 0 |
| tweezersBottom | raw | 30 | 40.0% | -0.3889 | -0.7666 | 0 | 0 |
| bearishEngulfing | conf | 6 | 33.3% | -0.4854 | -0.7894 | 0 | 0 |
| bearishEngulfing | raw | 10 | 30.0% | -0.5410 | -0.8229 | 0 | 0 |
| dragonflyDoji | raw | 193 | 24.9% | -0.6299 | -0.8846 | 0 | 1 |
| tweezersBottom | conf | 11 | 27.3% | -0.6000 | -0.8908 | 0 | 0 |
| gravestoneDoji | raw | 291 | 21.6% | -0.6773 | -0.8978 | 5 | 2 |
| shootingStar | conf | 46 | 21.7% | -0.6779 | -0.9032 | 0 | 0 |
| hammer | raw | 150 | 24.7% | -0.6430 | -0.9156 | 0 | 1 |
| gravestoneDoji | conf | 56 | 19.6% | -0.7138 | -0.9270 | 0 | 0 |
| shootingStar | raw | 252 | 20.2% | -0.7125 | -0.9471 | 5 | 3 |
| piercingLine | conf | 1 | 0.0% | -1.0854 | -1.2562 | 0 | 0 |
| piercingLine | raw | 2 | 0.0% | -1.1127 | -1.3380 | 0 | 0 |

## EURSEK · 1D — 3641 bars (2013-01-01 → 2026-12-24, yahoo-EURSEK=X) · 2879 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| darkCloudCover | conf | 2 | 100.0% | 0.8593 | 0.5779 | 0 | 0 |
| bullishEngulfing | raw | 3 | 100.0% | 0.7962 | 0.3886 | 0 | 0 |
| bullishEngulfing | conf | 2 | 100.0% | 0.7939 | 0.3817 | 0 | 0 |
| bearishEngulfing | conf | 4 | 75.0% | 0.3918 | 0.1753 | 0 | 0 |
| morningStar | conf | 14 | 71.4% | 0.3099 | 0.0727 | 0 | 0 |
| invertedHammer | conf | 62 | 77.4% | 0.3883 | 0.0681 | 0 | 0 |
| hangingMan | conf | 40 | 75.0% | 0.3465 | 0.0395 | 0 | 0 |
| bearishEngulfing | raw | 8 | 75.0% | 0.3359 | 0.0077 | 0 | 0 |
| tweezersBottom | conf | 8 | 62.5% | 0.1078 | -0.1765 | 0 | 0 |
| eveningStar | conf | 9 | 55.6% | 0.0077 | -0.1993 | 0 | 0 |
| morningStar | raw | 39 | 56.4% | 0.0149 | -0.2117 | 1 | 0 |
| invertedHammer | raw | 250 | 80.4% | 0.3200 | -0.2559 | 1 | 1 |
| eveningStar | raw | 40 | 52.5% | -0.0579 | -0.2737 | 0 | 0 |
| hangingMan | raw | 223 | 76.7% | 0.2529 | -0.3086 | 0 | 0 |
| tweezersTop | conf | 7 | 57.1% | -0.0076 | -0.3086 | 0 | 0 |
| marubozuBullish | raw | 2 | 50.0% | -0.1043 | -0.3129 | 0 | 0 |
| tweezersTop | raw | 16 | 56.3% | -0.0231 | -0.3194 | 0 | 0 |
| darkCloudCover | raw | 4 | 50.0% | -0.1141 | -0.3422 | 0 | 0 |
| longLeggedDoji | conf | 252 | 52.0% | -0.0928 | -0.3578 | 2 | 0 |
| piercingLine | raw | 2 | 50.0% | -0.1777 | -0.5331 | 0 | 0 |
| longLeggedDoji | raw | 1184 | 49.2% | -0.1998 | -0.5689 | 6 | 9 |
| tweezersBottom | raw | 21 | 47.6% | -0.2368 | -0.6151 | 0 | 0 |
| bullishHarami | raw | 9 | 44.4% | -0.3181 | -0.7319 | 0 | 0 |
| gravestoneDoji | conf | 60 | 28.3% | -0.5428 | -0.7616 | 0 | 0 |
| bullishHarami | conf | 3 | 33.3% | -0.4818 | -0.7786 | 0 | 0 |
| shootingStar | conf | 44 | 25.0% | -0.6119 | -0.8356 | 0 | 0 |
| shootingStar | raw | 254 | 25.2% | -0.6141 | -0.8503 | 0 | 1 |
| gravestoneDoji | raw | 311 | 24.8% | -0.6211 | -0.8536 | 0 | 1 |
| hammer | conf | 38 | 21.1% | -0.6794 | -0.8804 | 0 | 0 |
| dragonflyDoji | conf | 59 | 20.3% | -0.6930 | -0.8925 | 1 | 0 |
| dragonflyDoji | raw | 267 | 21.7% | -0.6844 | -0.9222 | 5 | 1 |
| hammer | raw | 208 | 21.6% | -0.6891 | -0.9326 | 2 | 0 |
| bearishHarami | raw | 10 | 20.0% | -0.7589 | -1.0767 | 0 | 0 |
| bearishHarami | conf | 5 | 20.0% | -0.7749 | -1.1248 | 0 | 0 |
| marubozuBullish | conf | 1 | 0.0% | -1.0830 | -1.2491 | 0 | 0 |

## EURSGD · 1D — 3641 bars (2013-01-01 → 2026-12-24, yahoo-EURSGD=X) · 2821 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bullishHarami | conf | 1 | 100.0% | 0.8708 | 0.6123 | 0 | 0 |
| hangingMan | conf | 56 | 85.7% | 0.5715 | 0.2861 | 1 | 0 |
| bearishHarami | conf | 1 | 100.0% | 0.7588 | 0.2765 | 0 | 0 |
| invertedHammer | conf | 52 | 82.7% | 0.4702 | 0.1030 | 1 | 0 |
| eveningStar | conf | 12 | 58.3% | 0.0619 | -0.1475 | 0 | 0 |
| bearishHarami | raw | 5 | 60.0% | 0.0778 | -0.1667 | 0 | 0 |
| bearishEngulfing | conf | 5 | 60.0% | 0.0685 | -0.1945 | 0 | 0 |
| invertedHammer | raw | 188 | 80.8% | 0.3267 | -0.2540 | 1 | 0 |
| hangingMan | raw | 254 | 81.1% | 0.3246 | -0.2702 | 2 | 3 |
| tweezersBottom | conf | 10 | 60.0% | 0.0387 | -0.2838 | 1 | 0 |
| eveningStar | raw | 36 | 50.0% | -0.1061 | -0.3183 | 1 | 0 |
| bearishEngulfing | raw | 9 | 55.6% | -0.0470 | -0.3632 | 0 | 0 |
| tweezersTop | raw | 23 | 60.9% | 0.0165 | -0.3853 | 0 | 0 |
| morningStar | conf | 7 | 42.9% | -0.2411 | -0.4376 | 0 | 0 |
| longLeggedDoji | conf | 217 | 48.4% | -0.1751 | -0.4607 | 1 | 0 |
| tweezersBottom | raw | 22 | 50.0% | -0.1590 | -0.4770 | 1 | 0 |
| tweezersTop | conf | 11 | 54.5% | -0.0995 | -0.4805 | 0 | 0 |
| bullishHarami | raw | 4 | 50.0% | -0.1602 | -0.4807 | 0 | 0 |
| piercingLine | raw | 2 | 50.0% | -0.1727 | -0.5181 | 0 | 0 |
| longLeggedDoji | raw | 1174 | 49.4% | -0.2085 | -0.6017 | 4 | 3 |
| morningStar | raw | 27 | 33.3% | -0.4242 | -0.6060 | 0 | 0 |
| shootingStar | conf | 59 | 30.5% | -0.4957 | -0.7076 | 0 | 0 |
| dragonflyDoji | conf | 65 | 27.7% | -0.5533 | -0.7677 | 0 | 0 |
| gravestoneDoji | conf | 60 | 26.7% | -0.5676 | -0.7694 | 0 | 0 |
| darkCloudCover | conf | 2 | 50.0% | -0.2683 | -0.8049 | 0 | 0 |
| hammer | conf | 46 | 26.1% | -0.5884 | -0.8087 | 0 | 0 |
| shootingStar | raw | 188 | 24.5% | -0.6298 | -0.8680 | 4 | 2 |
| gravestoneDoji | raw | 233 | 23.2% | -0.6570 | -0.8979 | 5 | 2 |
| dragonflyDoji | raw | 347 | 21.0% | -0.7077 | -0.9647 | 0 | 0 |
| hammer | raw | 272 | 20.6% | -0.7198 | -0.9829 | 0 | 0 |
| bullishEngulfing | raw | 6 | 16.7% | -0.7822 | -1.0134 | 0 | 0 |
| darkCloudCover | raw | 3 | 33.3% | -0.5625 | -1.0208 | 0 | 0 |
| piercingLine | conf | 1 | 0.0% | -1.0891 | -1.2672 | 0 | 0 |
| bullishEngulfing | conf | 2 | 0.0% | -1.1025 | -1.3076 | 0 | 0 |

## EURUSD · 1D — 3639 bars (2013-01-01 → 2026-12-24, yahoo-EURUSD=X) · 2912 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| hangingMan | conf | 52 | 76.9% | 0.4026 | 0.1309 | 1 | 0 |
| eveningStar | conf | 12 | 66.7% | 0.2339 | 0.0349 | 1 | 0 |
| invertedHammer | conf | 53 | 67.9% | 0.2115 | -0.0824 | 0 | 0 |
| morningStar | conf | 5 | 60.0% | 0.1051 | -0.0846 | 0 | 0 |
| eveningStar | raw | 36 | 55.6% | 0.0094 | -0.1940 | 2 | 0 |
| hangingMan | raw | 203 | 76.3% | 0.2662 | -0.2556 | 1 | 0 |
| morningStar | raw | 28 | 53.6% | -0.0468 | -0.2833 | 0 | 0 |
| tweezersBottom | raw | 10 | 60.0% | 0.0064 | -0.3807 | 0 | 0 |
| longLeggedDoji | conf | 236 | 49.1% | -0.1422 | -0.3926 | 0 | 0 |
| invertedHammer | raw | 243 | 72.0% | 0.1623 | -0.3938 | 0 | 1 |
| tweezersTop | conf | 2 | 50.0% | -0.1716 | -0.5149 | 0 | 0 |
| tweezersTop | raw | 8 | 50.0% | -0.1854 | -0.5562 | 0 | 0 |
| bullishHarami | raw | 2 | 50.0% | -0.1871 | -0.5612 | 0 | 0 |
| longLeggedDoji | raw | 1188 | 49.2% | -0.2062 | -0.5851 | 1 | 3 |
| tweezersBottom | conf | 2 | 50.0% | -0.2043 | -0.6129 | 0 | 0 |
| hammer | conf | 37 | 29.7% | -0.5005 | -0.6907 | 0 | 0 |
| darkCloudCover | raw | 3 | 33.3% | -0.4545 | -0.6967 | 0 | 0 |
| bearishEngulfing | raw | 3 | 33.3% | -0.4557 | -0.7003 | 0 | 0 |
| gravestoneDoji | conf | 70 | 28.6% | -0.5310 | -0.7358 | 0 | 0 |
| shootingStar | conf | 53 | 26.4% | -0.5751 | -0.7819 | 0 | 0 |
| shootingStar | raw | 241 | 29.5% | -0.5353 | -0.7844 | 1 | 1 |
| gravestoneDoji | raw | 342 | 28.4% | -0.5533 | -0.7943 | 1 | 1 |
| dragonflyDoji | conf | 54 | 24.1% | -0.6147 | -0.8071 | 0 | 0 |
| bearishHarami | raw | 3 | 33.3% | -0.5211 | -0.8965 | 0 | 0 |
| hammer | raw | 246 | 21.9% | -0.6807 | -0.9203 | 2 | 0 |
| dragonflyDoji | raw | 335 | 20.9% | -0.7007 | -0.9380 | 2 | 0 |
| darkCloudCover | conf | 1 | 0.0% | -1.0701 | -1.2102 | 0 | 0 |
| bullishEngulfing | conf | 2 | 0.0% | -1.0966 | -1.2899 | 0 | 0 |
| bullishEngulfing | raw | 5 | 0.0% | -1.1069 | -1.3207 | 0 | 0 |
| bearishEngulfing | conf | 1 | 0.0% | -1.1820 | -1.5459 | 0 | 0 |
| bearishHarami | conf | 1 | 0.0% | -1.2503 | -1.7508 | 0 | 0 |

## GBPAUD · 1D — 3641 bars (2013-01-01 → 2026-12-24, yahoo-GBPAUD=X) · 3000 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bullishHarami | conf | 1 | 100.0% | 0.9392 | 0.8177 | 0 | 0 |
| invertedHammer | conf | 59 | 89.8% | 0.6616 | 0.3917 | 0 | 0 |
| hangingMan | conf | 63 | 81.0% | 0.4868 | 0.2222 | 0 | 0 |
| bullishEngulfing | raw | 4 | 75.0% | 0.3241 | -0.0277 | 0 | 0 |
| invertedHammer | raw | 262 | 80.2% | 0.3605 | -0.1246 | 1 | 1 |
| tweezersTop | conf | 8 | 62.5% | 0.1143 | -0.1571 | 0 | 0 |
| hangingMan | raw | 285 | 79.7% | 0.3320 | -0.1901 | 0 | 0 |
| eveningStar | raw | 23 | 47.8% | -0.1426 | -0.3409 | 1 | 0 |
| eveningStar | conf | 7 | 42.9% | -0.2274 | -0.3964 | 0 | 0 |
| longLeggedDoji | conf | 182 | 45.6% | -0.2096 | -0.4531 | 0 | 0 |
| longLeggedDoji | raw | 1097 | 49.1% | -0.1913 | -0.5392 | 3 | 6 |
| bearishEngulfing | conf | 2 | 50.0% | -0.1884 | -0.5651 | 0 | 0 |
| morningStar | raw | 22 | 36.4% | -0.3776 | -0.5873 | 1 | 0 |
| tweezersTop | raw | 19 | 47.4% | -0.2324 | -0.5918 | 0 | 0 |
| morningStar | conf | 6 | 33.3% | -0.4216 | -0.5981 | 0 | 0 |
| hammer | conf | 52 | 30.8% | -0.4887 | -0.6968 | 0 | 0 |
| shootingStar | conf | 33 | 30.3% | -0.4955 | -0.6986 | 0 | 0 |
| bearishEngulfing | raw | 8 | 37.5% | -0.4000 | -0.6999 | 0 | 0 |
| gravestoneDoji | conf | 47 | 29.8% | -0.5058 | -0.7088 | 0 | 0 |
| bullishHarami | raw | 3 | 33.3% | -0.4828 | -0.7818 | 0 | 0 |
| dragonflyDoji | conf | 70 | 24.3% | -0.6162 | -0.8201 | 0 | 0 |
| tweezersBottom | raw | 20 | 30.0% | -0.5402 | -0.8206 | 0 | 0 |
| dragonflyDoji | raw | 369 | 24.9% | -0.6197 | -0.8563 | 2 | 1 |
| gravestoneDoji | raw | 336 | 22.9% | -0.6541 | -0.8790 | 0 | 0 |
| tweezersBottom | conf | 8 | 25.0% | -0.6274 | -0.8823 | 0 | 0 |
| hammer | raw | 279 | 22.9% | -0.6612 | -0.9010 | 1 | 1 |
| shootingStar | raw | 248 | 21.4% | -0.6851 | -0.9102 | 0 | 0 |
| piercingLine | conf | 3 | 0.0% | -1.0887 | -1.2661 | 0 | 0 |
| piercingLine | raw | 4 | 0.0% | -1.1046 | -1.3137 | 0 | 0 |
| darkCloudCover | raw | 3 | 33.3% | -0.6769 | -1.3639 | 0 | 0 |
| bullishEngulfing | conf | 1 | 0.0% | -1.1894 | -1.5681 | 0 | 0 |

## GBPCAD · 1D — 3641 bars (2013-01-01 → 2026-12-24, yahoo-GBPCAD=X) · 2944 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bearishHarami | conf | 1 | 100.0% | 0.9253 | 0.7759 | 0 | 0 |
| invertedHammer | conf | 61 | 83.6% | 0.5335 | 0.2562 | 2 | 0 |
| hangingMan | conf | 58 | 82.8% | 0.5199 | 0.2494 | 0 | 0 |
| eveningStar | conf | 5 | 60.0% | 0.1089 | -0.0734 | 0 | 0 |
| hangingMan | raw | 251 | 81.7% | 0.3625 | -0.1795 | 1 | 0 |
| invertedHammer | raw | 252 | 81.8% | 0.3629 | -0.1812 | 2 | 2 |
| piercingLine | raw | 2 | 50.0% | -0.0849 | -0.2547 | 0 | 0 |
| piercingLine | conf | 2 | 50.0% | -0.0849 | -0.2547 | 0 | 0 |
| bullishEngulfing | raw | 2 | 50.0% | -0.1157 | -0.3471 | 0 | 0 |
| bullishEngulfing | conf | 2 | 50.0% | -0.1157 | -0.3471 | 0 | 0 |
| bearishHarami | raw | 2 | 50.0% | -0.1159 | -0.3478 | 0 | 1 |
| longLeggedDoji | conf | 238 | 48.3% | -0.1550 | -0.3979 | 1 | 0 |
| morningStar | conf | 7 | 42.9% | -0.2294 | -0.4024 | 0 | 0 |
| eveningStar | raw | 28 | 42.9% | -0.2362 | -0.4230 | 2 | 0 |
| morningStar | raw | 20 | 40.0% | -0.2840 | -0.4520 | 0 | 0 |
| dragonflyDoji | conf | 58 | 36.2% | -0.3777 | -0.5813 | 0 | 0 |
| longLeggedDoji | raw | 1164 | 47.5% | -0.2301 | -0.5907 | 2 | 3 |
| hammer | conf | 39 | 35.9% | -0.3853 | -0.5918 | 0 | 0 |
| tweezersBottom | conf | 3 | 33.3% | -0.4430 | -0.6622 | 0 | 0 |
| tweezersBottom | raw | 20 | 30.0% | -0.5191 | -0.7574 | 0 | 0 |
| bearishEngulfing | conf | 3 | 33.3% | -0.4772 | -0.7650 | 0 | 0 |
| bullishHarami | raw | 6 | 33.3% | -0.4805 | -0.7748 | 0 | 1 |
| bearishEngulfing | raw | 8 | 37.5% | -0.4335 | -0.8006 | 0 | 0 |
| dragonflyDoji | raw | 330 | 24.6% | -0.6270 | -0.8629 | 1 | 1 |
| tweezersTop | raw | 14 | 28.6% | -0.5786 | -0.8785 | 0 | 0 |
| shootingStar | raw | 240 | 22.9% | -0.6605 | -0.8981 | 1 | 0 |
| tweezersTop | conf | 7 | 28.6% | -0.5855 | -0.8993 | 0 | 0 |
| hammer | raw | 242 | 22.7% | -0.6650 | -0.9040 | 1 | 1 |
| shootingStar | conf | 37 | 18.9% | -0.7195 | -0.9152 | 0 | 0 |
| gravestoneDoji | raw | 343 | 21.9% | -0.6823 | -0.9215 | 1 | 0 |
| gravestoneDoji | conf | 61 | 18.0% | -0.7445 | -0.9549 | 0 | 0 |
| bullishHarami | conf | 1 | 0.0% | -1.0719 | -1.2156 | 0 | 0 |

## GBPCHF · 1D — 3641 bars (2013-01-01 → 2026-12-24, yahoo-GBPCHF=X) · 2999 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bullishHarami | conf | 4 | 100.0% | 0.8825 | 0.6476 | 0 | 0 |
| bullishHarami | raw | 5 | 100.0% | 0.8568 | 0.5704 | 0 | 0 |
| invertedHammer | conf | 45 | 84.4% | 0.5691 | 0.3296 | 0 | 0 |
| hangingMan | conf | 55 | 74.6% | 0.3550 | 0.0832 | 0 | 0 |
| eveningStar | conf | 10 | 60.0% | 0.1224 | -0.0328 | 0 | 0 |
| invertedHammer | raw | 240 | 80.0% | 0.3346 | -0.1963 | 0 | 1 |
| eveningStar | raw | 30 | 53.3% | -0.0382 | -0.2479 | 1 | 1 |
| hangingMan | raw | 263 | 76.8% | 0.2595 | -0.2938 | 0 | 1 |
| morningStar | raw | 36 | 50.0% | -0.1024 | -0.3073 | 0 | 0 |
| longLeggedDoji | conf | 212 | 51.9% | -0.0875 | -0.3378 | 1 | 0 |
| morningStar | conf | 13 | 46.2% | -0.1641 | -0.3383 | 0 | 0 |
| bearishEngulfing | raw | 5 | 60.0% | 0.0140 | -0.3580 | 0 | 0 |
| bearishEngulfing | conf | 2 | 50.0% | -0.1312 | -0.3935 | 0 | 0 |
| tweezersBottom | raw | 17 | 58.8% | -0.0197 | -0.4121 | 0 | 0 |
| bullishEngulfing | raw | 5 | 40.0% | -0.2724 | -0.4172 | 0 | 0 |
| tweezersTop | conf | 7 | 42.9% | -0.2835 | -0.5647 | 0 | 0 |
| longLeggedDoji | raw | 1136 | 49.1% | -0.2015 | -0.5693 | 4 | 3 |
| bearishHarami | raw | 5 | 40.0% | -0.3236 | -0.5707 | 0 | 0 |
| tweezersTop | raw | 20 | 35.0% | -0.4527 | -0.7580 | 0 | 0 |
| hammer | conf | 36 | 25.0% | -0.6087 | -0.8260 | 0 | 0 |
| shootingStar | conf | 52 | 25.0% | -0.6096 | -0.8289 | 0 | 0 |
| dragonflyDoji | raw | 353 | 25.2% | -0.6133 | -0.8483 | 6 | 1 |
| shootingStar | raw | 270 | 25.9% | -0.6064 | -0.8563 | 0 | 1 |
| gravestoneDoji | conf | 71 | 23.9% | -0.6331 | -0.8570 | 0 | 0 |
| dragonflyDoji | conf | 57 | 22.8% | -0.6521 | -0.8687 | 0 | 0 |
| gravestoneDoji | raw | 355 | 25.4% | -0.6189 | -0.8708 | 0 | 1 |
| hammer | raw | 233 | 24.0% | -0.6367 | -0.8715 | 4 | 1 |
| tweezersBottom | conf | 3 | 33.3% | -0.5669 | -1.0342 | 0 | 0 |
| bullishEngulfing | conf | 3 | 0.0% | -1.0624 | -1.1873 | 0 | 0 |
| darkCloudCover | raw | 1 | 0.0% | -1.1394 | -1.4181 | 0 | 0 |
| bearishHarami | conf | 1 | 0.0% | -1.1598 | -1.4795 | 0 | 0 |

## GBPJPY · 1D — 3641 bars (2013-01-01 → 2026-12-24, yahoo-GBPJPY=X) · 3110 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| piercingLine | raw | 1 | 100.0% | 0.9338 | 0.8013 | 0 | 0 |
| bearishEngulfing | conf | 2 | 100.0% | 0.8872 | 0.6616 | 0 | 0 |
| darkCloudCover | raw | 1 | 100.0% | 0.8407 | 0.5221 | 0 | 0 |
| invertedHammer | conf | 65 | 73.9% | 0.3561 | 0.1144 | 0 | 0 |
| hangingMan | conf | 67 | 74.6% | 0.3466 | 0.0548 | 0 | 0 |
| eveningStar | raw | 32 | 65.6% | 0.2095 | 0.0036 | 2 | 0 |
| morningStar | raw | 34 | 61.8% | 0.1433 | -0.0406 | 0 | 0 |
| invertedHammer | raw | 266 | 79.0% | 0.3629 | -0.0693 | 1 | 1 |
| bearishEngulfing | raw | 9 | 77.8% | 0.3330 | -0.1122 | 0 | 0 |
| eveningStar | conf | 12 | 58.3% | 0.0446 | -0.1994 | 0 | 0 |
| tweezersTop | raw | 21 | 66.7% | 0.1322 | -0.2700 | 0 | 0 |
| bearishHarami | raw | 5 | 80.0% | 0.3028 | -0.2915 | 0 | 0 |
| hangingMan | raw | 300 | 76.7% | 0.2363 | -0.3577 | 1 | 3 |
| morningStar | conf | 9 | 44.4% | -0.1935 | -0.3584 | 0 | 0 |
| tweezersTop | conf | 9 | 55.6% | -0.0512 | -0.3758 | 0 | 0 |
| longLeggedDoji | conf | 193 | 48.2% | -0.1538 | -0.3888 | 0 | 0 |
| tweezersBottom | raw | 22 | 45.5% | -0.2259 | -0.4959 | 0 | 0 |
| longLeggedDoji | raw | 1075 | 47.8% | -0.2225 | -0.5802 | 3 | 5 |
| bullishHarami | raw | 5 | 40.0% | -0.3441 | -0.6324 | 0 | 1 |
| tweezersBottom | conf | 8 | 37.5% | -0.3985 | -0.6954 | 0 | 0 |
| dragonflyDoji | raw | 363 | 27.0% | -0.5658 | -0.7774 | 1 | 1 |
| hammer | raw | 276 | 24.6% | -0.6130 | -0.8245 | 1 | 1 |
| hammer | conf | 43 | 20.9% | -0.6739 | -0.8589 | 0 | 0 |
| dragonflyDoji | conf | 64 | 20.3% | -0.6876 | -0.8753 | 0 | 0 |
| shootingStar | raw | 285 | 21.8% | -0.6915 | -0.9447 | 1 | 1 |
| gravestoneDoji | raw | 385 | 21.8% | -0.6908 | -0.9452 | 1 | 1 |
| bullishEngulfing | raw | 5 | 20.0% | -0.7220 | -0.9660 | 0 | 0 |
| shootingStar | conf | 42 | 16.7% | -0.7699 | -0.9764 | 0 | 1 |
| gravestoneDoji | conf | 58 | 13.8% | -0.8267 | -1.0318 | 0 | 1 |
| bullishHarami | conf | 1 | 0.0% | -1.0538 | -1.1614 | 0 | 0 |
| bullishEngulfing | conf | 2 | 0.0% | -1.0986 | -1.2958 | 0 | 0 |

## GBPNZD · 1D — 3641 bars (2013-01-01 → 2026-12-24, yahoo-GBPNZD=X) · 3430 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| marubozuBullish | raw | 1 | 100.0% | 0.9362 | 0.8085 | 0 | 0 |
| bearishEngulfing | raw | 2 | 100.0% | 0.9132 | 0.7395 | 0 | 0 |
| bearishEngulfing | conf | 2 | 100.0% | 0.9132 | 0.7395 | 0 | 0 |
| tweezersBottom | conf | 7 | 85.7% | 0.6072 | 0.3929 | 0 | 0 |
| invertedHammer | conf | 93 | 77.4% | 0.4170 | 0.1543 | 0 | 0 |
| darkCloudCover | raw | 5 | 80.0% | 0.4060 | 0.0179 | 0 | 0 |
| hangingMan | conf | 74 | 71.6% | 0.2899 | 0.0050 | 0 | 0 |
| morningStar | conf | 7 | 57.1% | 0.0474 | -0.1435 | 0 | 0 |
| invertedHammer | raw | 339 | 79.1% | 0.3346 | -0.1583 | 1 | 1 |
| eveningStar | conf | 19 | 52.6% | -0.0272 | -0.1870 | 0 | 0 |
| hangingMan | raw | 369 | 76.7% | 0.2759 | -0.2400 | 2 | 0 |
| morningStar | raw | 47 | 51.1% | -0.0676 | -0.2455 | 0 | 0 |
| tweezersBottom | raw | 15 | 53.3% | -0.0584 | -0.3087 | 0 | 0 |
| bullishHarami | conf | 2 | 50.0% | -0.1038 | -0.3113 | 0 | 0 |
| bearishHarami | conf | 2 | 50.0% | -0.1074 | -0.3221 | 0 | 0 |
| bullishHarami | raw | 9 | 55.6% | -0.0347 | -0.3264 | 0 | 0 |
| eveningStar | raw | 45 | 44.4% | -0.1950 | -0.3627 | 1 | 0 |
| longLeggedDoji | conf | 209 | 46.4% | -0.1896 | -0.4253 | 2 | 0 |
| bearishHarami | raw | 6 | 50.0% | -0.1749 | -0.5247 | 0 | 0 |
| longLeggedDoji | raw | 1076 | 49.3% | -0.1894 | -0.5384 | 6 | 7 |
| bullishEngulfing | raw | 7 | 42.9% | -0.3063 | -0.6333 | 0 | 0 |
| dragonflyDoji | conf | 79 | 32.9% | -0.4442 | -0.6491 | 0 | 0 |
| hammer | conf | 83 | 31.3% | -0.4751 | -0.6782 | 0 | 0 |
| tweezersTop | raw | 26 | 30.8% | -0.5130 | -0.7699 | 0 | 0 |
| shootingStar | conf | 48 | 25.0% | -0.5925 | -0.7775 | 0 | 0 |
| gravestoneDoji | conf | 50 | 24.0% | -0.6110 | -0.7930 | 0 | 0 |
| bullishEngulfing | conf | 3 | 33.3% | -0.5069 | -0.8539 | 0 | 0 |
| dragonflyDoji | raw | 386 | 25.1% | -0.6181 | -0.8595 | 1 | 2 |
| hammer | raw | 391 | 24.8% | -0.6251 | -0.8676 | 1 | 2 |
| shootingStar | raw | 339 | 22.4% | -0.6673 | -0.8987 | 0 | 0 |
| gravestoneDoji | raw | 340 | 22.1% | -0.6741 | -0.9046 | 0 | 0 |
| piercingLine | conf | 1 | 0.0% | -1.1045 | -1.3135 | 0 | 0 |
| tweezersTop | conf | 10 | 0.0% | -1.1211 | -1.3632 | 0 | 0 |
| piercingLine | raw | 3 | 0.0% | -1.1215 | -1.3644 | 0 | 0 |

## GBPSEK · 1D — 3641 bars (2013-01-01 → 2026-12-24, yahoo-GBPSEK=X) · 2855 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bullishHarami | conf | 2 | 100.0% | 0.9327 | 0.7981 | 0 | 0 |
| bullishEngulfing | conf | 7 | 85.7% | 0.6155 | 0.4179 | 0 | 0 |
| invertedHammer | conf | 35 | 88.6% | 0.6389 | 0.3739 | 0 | 0 |
| bullishEngulfing | raw | 14 | 78.6% | 0.4498 | 0.2065 | 1 | 0 |
| bullishHarami | raw | 4 | 75.0% | 0.3649 | 0.0947 | 1 | 1 |
| hangingMan | conf | 81 | 74.1% | 0.3035 | -0.0525 | 0 | 0 |
| morningStar | raw | 37 | 59.5% | 0.1032 | -0.0687 | 1 | 0 |
| eveningStar | raw | 31 | 54.8% | 0.0021 | -0.1874 | 1 | 0 |
| eveningStar | conf | 9 | 55.6% | 0.0113 | -0.1884 | 0 | 0 |
| invertedHammer | raw | 176 | 77.3% | 0.2950 | -0.2060 | 1 | 0 |
| morningStar | conf | 12 | 50.0% | -0.0771 | -0.2313 | 1 | 0 |
| darkCloudCover | conf | 2 | 50.0% | -0.0775 | -0.2324 | 0 | 0 |
| bearishEngulfing | conf | 2 | 50.0% | -0.0973 | -0.2920 | 0 | 0 |
| longLeggedDoji | conf | 235 | 52.3% | -0.0767 | -0.3238 | 1 | 0 |
| bearishHarami | raw | 11 | 54.5% | -0.0475 | -0.3244 | 0 | 0 |
| tweezersBottom | conf | 6 | 50.0% | -0.1109 | -0.3326 | 0 | 0 |
| hangingMan | raw | 308 | 77.3% | 0.2523 | -0.3339 | 0 | 1 |
| tweezersBottom | raw | 21 | 47.6% | -0.1868 | -0.4651 | 0 | 0 |
| tweezersTop | conf | 13 | 53.8% | -0.1076 | -0.4768 | 0 | 0 |
| bearishHarami | conf | 2 | 50.0% | -0.1624 | -0.4873 | 0 | 0 |
| longLeggedDoji | raw | 1146 | 50.6% | -0.1586 | -0.5003 | 4 | 1 |
| hammer | conf | 55 | 34.5% | -0.4061 | -0.6001 | 0 | 0 |
| bearishEngulfing | raw | 6 | 33.3% | -0.4453 | -0.6693 | 0 | 0 |
| dragonflyDoji | conf | 72 | 30.6% | -0.4849 | -0.6770 | 2 | 0 |
| tweezersTop | raw | 37 | 43.2% | -0.3315 | -0.7243 | 0 | 0 |
| dragonflyDoji | raw | 322 | 28.0% | -0.5467 | -0.7580 | 6 | 2 |
| hammer | raw | 234 | 26.5% | -0.5773 | -0.7917 | 2 | 2 |
| darkCloudCover | raw | 4 | 25.0% | -0.6224 | -0.8672 | 0 | 0 |
| gravestoneDoji | raw | 279 | 19.7% | -0.7208 | -0.9509 | 1 | 0 |
| shootingStar | raw | 198 | 19.2% | -0.7289 | -0.9544 | 1 | 0 |
| gravestoneDoji | conf | 51 | 13.7% | -0.8260 | -1.0271 | 0 | 0 |
| shootingStar | conf | 38 | 13.2% | -0.8433 | -1.0563 | 0 | 0 |
| piercingLine | raw | 1 | 0.0% | -1.0752 | -1.2256 | 0 | 0 |

## GBPUSD · 1D — 3639 bars (2013-01-01 → 2026-12-24, yahoo-GBPUSD=X) · 3287 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bullishHarami | conf | 1 | 100.0% | 0.9424 | 0.8272 | 0 | 0 |
| darkCloudCover | raw | 2 | 100.0% | 0.9213 | 0.7640 | 0 | 0 |
| darkCloudCover | conf | 1 | 100.0% | 0.8973 | 0.6920 | 0 | 0 |
| invertedHammer | conf | 74 | 78.4% | 0.4335 | 0.1655 | 0 | 0 |
| bullishHarami | raw | 6 | 66.7% | 0.2334 | 0.0336 | 0 | 0 |
| hangingMan | conf | 74 | 66.2% | 0.1975 | -0.0561 | 0 | 0 |
| bearishEngulfing | raw | 6 | 66.7% | 0.1985 | -0.0712 | 0 | 0 |
| hangingMan | raw | 313 | 78.6% | 0.2990 | -0.2467 | 0 | 0 |
| invertedHammer | raw | 322 | 76.7% | 0.2687 | -0.2622 | 0 | 0 |
| eveningStar | raw | 53 | 52.8% | -0.0497 | -0.2623 | 2 | 0 |
| bullishEngulfing | conf | 2 | 50.0% | -0.0969 | -0.2908 | 0 | 0 |
| eveningStar | conf | 14 | 50.0% | -0.0977 | -0.2931 | 0 | 0 |
| bullishEngulfing | raw | 6 | 50.0% | -0.1036 | -0.3107 | 0 | 0 |
| longLeggedDoji | conf | 198 | 51.5% | -0.0922 | -0.3373 | 0 | 0 |
| morningStar | raw | 47 | 44.7% | -0.1953 | -0.3732 | 1 | 0 |
| shootingStar | conf | 51 | 37.3% | -0.3543 | -0.5531 | 0 | 0 |
| longLeggedDoji | raw | 1118 | 49.4% | -0.1950 | -0.5599 | 3 | 1 |
| gravestoneDoji | conf | 52 | 36.5% | -0.3684 | -0.5666 | 0 | 0 |
| tweezersTop | raw | 23 | 43.5% | -0.3174 | -0.6913 | 0 | 0 |
| morningStar | conf | 14 | 21.4% | -0.6462 | -0.7956 | 0 | 0 |
| gravestoneDoji | raw | 346 | 26.6% | -0.5911 | -0.8368 | 0 | 1 |
| tweezersBottom | raw | 16 | 31.3% | -0.5337 | -0.8510 | 0 | 0 |
| shootingStar | raw | 330 | 25.8% | -0.6084 | -0.8554 | 0 | 1 |
| dragonflyDoji | conf | 55 | 21.8% | -0.6659 | -0.8703 | 1 | 0 |
| hammer | conf | 46 | 21.7% | -0.6703 | -0.8803 | 1 | 0 |
| hammer | raw | 319 | 21.9% | -0.6769 | -0.9086 | 2 | 1 |
| dragonflyDoji | raw | 359 | 21.7% | -0.6813 | -0.9131 | 2 | 2 |
| piercingLine | raw | 1 | 0.0% | -1.0334 | -1.1003 | 0 | 0 |
| tweezersTop | conf | 4 | 25.0% | -0.7397 | -1.2190 | 0 | 0 |
| bearishEngulfing | conf | 1 | 0.0% | -1.0995 | -1.2985 | 0 | 0 |
| tweezersBottom | conf | 3 | 0.0% | -1.1002 | -1.3006 | 0 | 0 |
| bearishHarami | raw | 4 | 0.0% | -1.1452 | -1.4357 | 0 | 0 |

## GER40 · 1D — 3545 bars (2013-01-02 → 2026-12-23, yahoo-^GDAXI) · 1704 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| gravestoneDoji | conf | 1 | 100.0% | 0.9040 | 0.7121 | 0 | 0 |
| threeWhiteSoldiers | conf | 10 | 70.0% | 0.3626 | 0.2877 | 0 | 0 |
| threeBlackCrows | conf | 3 | 66.7% | 0.2987 | 0.2295 | 2 | 0 |
| threeWhiteSoldiers | raw | 35 | 65.7% | 0.2808 | 0.2138 | 0 | 0 |
| piercingLine | conf | 17 | 70.6% | 0.3287 | 0.1626 | 0 | 0 |
| dragonflyDoji | raw | 24 | 66.7% | 0.2275 | 0.0157 | 0 | 0 |
| bullishEngulfing | raw | 104 | 60.6% | 0.1373 | -0.0112 | 0 | 1 |
| bullishEngulfing | conf | 60 | 60.0% | 0.1272 | -0.0183 | 0 | 0 |
| marubozuBullish | raw | 87 | 56.3% | 0.0739 | -0.0311 | 6 | 0 |
| marubozuBullish | conf | 47 | 55.3% | 0.0526 | -0.0550 | 0 | 0 |
| hammer | raw | 90 | 62.2% | 0.1310 | -0.0960 | 0 | 1 |
| invertedHammer | conf | 12 | 58.3% | 0.0789 | -0.0965 | 0 | 0 |
| gravestoneDoji | raw | 16 | 62.5% | 0.1330 | -0.1010 | 0 | 0 |
| marubozuBearish | raw | 88 | 53.4% | 0.0101 | -0.1061 | 3 | 0 |
| dragonflyDoji | conf | 7 | 57.1% | 0.0445 | -0.1523 | 0 | 0 |
| marubozuBearish | conf | 32 | 50.0% | -0.0570 | -0.1709 | 0 | 0 |
| darkCloudCover | raw | 48 | 56.3% | 0.0157 | -0.2028 | 0 | 1 |
| piercingLine | raw | 43 | 53.5% | -0.0237 | -0.2106 | 0 | 1 |
| morningStar | raw | 110 | 48.2% | -0.1069 | -0.2478 | 1 | 0 |
| bullishHarami | raw | 158 | 52.5% | -0.0567 | -0.2715 | 1 | 0 |
| hammer | conf | 24 | 50.0% | -0.0947 | -0.2842 | 0 | 0 |
| longLeggedDoji | conf | 37 | 54.0% | -0.0431 | -0.2914 | 0 | 0 |
| bullishHarami | conf | 59 | 49.1% | -0.1142 | -0.3088 | 0 | 0 |
| darkCloudCover | conf | 17 | 47.1% | -0.1487 | -0.3285 | 0 | 0 |
| morningStar | conf | 53 | 43.4% | -0.1989 | -0.3325 | 1 | 0 |
| shootingStar | raw | 61 | 52.5% | -0.0926 | -0.3761 | 0 | 0 |
| bearishEngulfing | raw | 125 | 44.0% | -0.2075 | -0.3825 | 0 | 1 |
| tweezersBottom | raw | 34 | 47.1% | -0.1790 | -0.4193 | 0 | 0 |
| eveningStar | raw | 80 | 41.3% | -0.2597 | -0.4291 | 0 | 0 |
| eveningStar | conf | 36 | 38.9% | -0.2923 | -0.4326 | 0 | 0 |
| hangingMan | conf | 19 | 47.4% | -0.1817 | -0.4398 | 0 | 0 |
| threeBlackCrows | raw | 15 | 33.3% | -0.3709 | -0.4460 | 3 | 0 |
| shootingStar | conf | 5 | 40.0% | -0.2872 | -0.4615 | 0 | 0 |
| bearishHarami | conf | 29 | 41.4% | -0.2740 | -0.4770 | 0 | 0 |
| bearishEngulfing | conf | 47 | 38.3% | -0.3254 | -0.5081 | 0 | 0 |
| tweezersTop | raw | 60 | 45.0% | -0.2453 | -0.5359 | 0 | 0 |
| tweezersBottom | conf | 15 | 40.0% | -0.3132 | -0.5397 | 0 | 0 |
| longLeggedDoji | raw | 225 | 49.8% | -0.1872 | -0.5527 | 0 | 1 |
| bearishHarami | raw | 122 | 43.4% | -0.2758 | -0.5652 | 0 | 1 |
| tweezersTop | conf | 16 | 37.5% | -0.3669 | -0.6008 | 0 | 0 |
| invertedHammer | raw | 58 | 46.6% | -0.2888 | -0.7284 | 0 | 0 |
| hangingMan | raw | 100 | 42.0% | -0.4494 | -1.0283 | 0 | 0 |

## HANGSENG · 1D — 3440 bars (2013-01-02 → 2026-12-24, yahoo-^HSI) · 1513 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeWhiteSoldiers | conf | 5 | 80.0% | 0.5616 | 0.4849 | 0 | 0 |
| marubozuBearish | raw | 69 | 58.0% | 0.1015 | -0.0144 | 0 | 0 |
| threeBlackCrows | raw | 20 | 55.0% | 0.0535 | -0.0395 | 2 | 0 |
| threeWhiteSoldiers | raw | 17 | 52.9% | 0.0235 | -0.0472 | 0 | 0 |
| marubozuBearish | conf | 27 | 55.6% | 0.0547 | -0.0583 | 0 | 0 |
| shootingStar | conf | 5 | 60.0% | 0.1116 | -0.0653 | 0 | 0 |
| eveningStar | raw | 88 | 54.5% | 0.0134 | -0.1416 | 1 | 0 |
| bullishEngulfing | conf | 35 | 54.3% | 0.0071 | -0.1500 | 0 | 0 |
| tweezersTop | raw | 53 | 64.1% | 0.1322 | -0.1695 | 1 | 1 |
| marubozuBullish | raw | 80 | 48.8% | -0.0744 | -0.1733 | 0 | 1 |
| bearishHarami | conf | 21 | 57.1% | 0.0237 | -0.2147 | 0 | 0 |
| bearishEngulfing | raw | 115 | 51.3% | -0.0630 | -0.2412 | 3 | 0 |
| bearishEngulfing | conf | 45 | 48.9% | -0.1024 | -0.2629 | 1 | 0 |
| bullishEngulfing | raw | 84 | 48.8% | -0.1039 | -0.2642 | 0 | 0 |
| eveningStar | conf | 40 | 47.5% | -0.1219 | -0.2658 | 0 | 0 |
| morningStar | raw | 107 | 46.7% | -0.1332 | -0.2688 | 0 | 1 |
| marubozuBullish | conf | 34 | 44.1% | -0.1718 | -0.2802 | 0 | 1 |
| threeBlackCrows | conf | 14 | 42.9% | -0.1906 | -0.2862 | 0 | 0 |
| piercingLine | conf | 8 | 50.0% | -0.1118 | -0.3355 | 0 | 0 |
| bullishHarami | raw | 157 | 50.3% | -0.1093 | -0.3407 | 0 | 2 |
| bullishHarami | conf | 57 | 47.4% | -0.1557 | -0.3617 | 0 | 0 |
| tweezersBottom | raw | 47 | 48.9% | -0.1401 | -0.3778 | 0 | 0 |
| tweezersBottom | conf | 22 | 45.5% | -0.1867 | -0.3784 | 0 | 0 |
| hammer | conf | 15 | 46.7% | -0.1766 | -0.3966 | 0 | 0 |
| bearishHarami | raw | 72 | 51.4% | -0.1139 | -0.3972 | 2 | 1 |
| tweezersTop | conf | 15 | 53.3% | -0.0984 | -0.4286 | 0 | 0 |
| piercingLine | raw | 34 | 44.1% | -0.2232 | -0.4344 | 0 | 0 |
| morningStar | conf | 50 | 38.0% | -0.3066 | -0.4397 | 0 | 0 |
| darkCloudCover | raw | 62 | 43.5% | -0.2351 | -0.4471 | 1 | 1 |
| hammer | raw | 66 | 43.9% | -0.2458 | -0.4950 | 1 | 0 |
| dragonflyDoji | raw | 12 | 41.7% | -0.2839 | -0.5183 | 1 | 0 |
| shootingStar | raw | 45 | 42.2% | -0.2782 | -0.5235 | 0 | 0 |
| longLeggedDoji | conf | 30 | 36.7% | -0.3704 | -0.5778 | 0 | 0 |
| longLeggedDoji | raw | 188 | 44.1% | -0.2858 | -0.6232 | 0 | 2 |
| invertedHammer | conf | 11 | 36.4% | -0.3953 | -0.6406 | 0 | 0 |
| darkCloudCover | conf | 17 | 29.4% | -0.5013 | -0.6802 | 0 | 0 |
| invertedHammer | raw | 59 | 49.1% | -0.2623 | -0.7529 | 0 | 0 |
| hangingMan | conf | 16 | 37.5% | -0.4184 | -0.7551 | 0 | 0 |
| gravestoneDoji | raw | 11 | 27.3% | -0.5769 | -0.8216 | 0 | 0 |
| hangingMan | raw | 105 | 47.6% | -0.3354 | -0.9109 | 0 | 1 |
| gravestoneDoji | conf | 1 | 0.0% | -1.0739 | -1.2216 | 0 | 0 |
| dragonflyDoji | conf | 1 | 0.0% | -1.1149 | -1.3448 | 0 | 0 |

## JP225 · 1D — 3416 bars (2013-01-04 → 2026-12-25, yahoo-^N225) · 1510 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| gravestoneDoji | conf | 1 | 100.0% | 0.9247 | 0.7740 | 0 | 0 |
| dragonflyDoji | conf | 2 | 100.0% | 0.8579 | 0.5738 | 0 | 0 |
| bullishEngulfing | raw | 80 | 66.3% | 0.2528 | 0.1085 | 1 | 2 |
| bullishEngulfing | conf | 39 | 64.1% | 0.2033 | 0.0457 | 0 | 0 |
| marubozuBullish | raw | 137 | 56.9% | 0.0916 | -0.0025 | 8 | 2 |
| dragonflyDoji | raw | 19 | 68.4% | 0.2423 | -0.0101 | 0 | 0 |
| threeWhiteSoldiers | raw | 23 | 52.2% | 0.0095 | -0.0585 | 6 | 0 |
| marubozuBullish | conf | 57 | 54.4% | 0.0367 | -0.0653 | 2 | 0 |
| gravestoneDoji | raw | 21 | 66.7% | 0.1883 | -0.1018 | 0 | 0 |
| morningStar | conf | 42 | 54.8% | 0.0239 | -0.1188 | 1 | 0 |
| morningStar | raw | 99 | 54.5% | 0.0194 | -0.1237 | 1 | 0 |
| piercingLine | raw | 48 | 56.3% | 0.0339 | -0.1483 | 0 | 0 |
| piercingLine | conf | 21 | 57.1% | 0.0452 | -0.1500 | 0 | 0 |
| tweezersBottom | conf | 9 | 55.6% | -0.0119 | -0.2579 | 0 | 0 |
| bullishHarami | conf | 34 | 50.0% | -0.0889 | -0.2666 | 0 | 0 |
| bullishHarami | raw | 107 | 49.5% | -0.1054 | -0.2974 | 1 | 0 |
| longLeggedDoji | conf | 32 | 50.0% | -0.1005 | -0.3016 | 0 | 0 |
| hammer | raw | 76 | 51.3% | -0.0975 | -0.3451 | 0 | 1 |
| bearishHarami | raw | 102 | 52.9% | -0.0780 | -0.3517 | 1 | 0 |
| marubozuBearish | conf | 32 | 40.6% | -0.2428 | -0.3534 | 0 | 0 |
| tweezersTop | raw | 41 | 53.7% | -0.0730 | -0.3652 | 0 | 0 |
| threeWhiteSoldiers | conf | 8 | 37.5% | -0.2897 | -0.3690 | 2 | 0 |
| bearishEngulfing | raw | 79 | 44.3% | -0.2026 | -0.3801 | 0 | 2 |
| eveningStar | raw | 82 | 42.7% | -0.2306 | -0.3992 | 1 | 0 |
| tweezersBottom | raw | 31 | 48.4% | -0.1549 | -0.4003 | 0 | 0 |
| marubozuBearish | raw | 96 | 37.5% | -0.3062 | -0.4186 | 1 | 3 |
| invertedHammer | raw | 54 | 57.4% | -0.0463 | -0.4351 | 1 | 0 |
| hammer | conf | 11 | 45.5% | -0.2062 | -0.4369 | 0 | 0 |
| invertedHammer | conf | 16 | 43.8% | -0.2299 | -0.4397 | 1 | 0 |
| threeBlackCrows | raw | 10 | 30.0% | -0.4288 | -0.4864 | 4 | 0 |
| eveningStar | conf | 37 | 35.1% | -0.3727 | -0.5234 | 1 | 0 |
| shootingStar | raw | 61 | 45.9% | -0.2326 | -0.5339 | 0 | 0 |
| bearishHarami | conf | 37 | 37.8% | -0.3515 | -0.5681 | 1 | 0 |
| darkCloudCover | raw | 40 | 37.5% | -0.3570 | -0.5711 | 0 | 0 |
| tweezersTop | conf | 10 | 40.0% | -0.3283 | -0.5850 | 0 | 0 |
| bearishEngulfing | conf | 22 | 31.8% | -0.4458 | -0.6101 | 0 | 0 |
| longLeggedDoji | raw | 178 | 43.3% | -0.3089 | -0.6571 | 1 | 0 |
| hangingMan | conf | 33 | 27.3% | -0.5671 | -0.7921 | 0 | 0 |
| shootingStar | conf | 3 | 33.3% | -0.4975 | -0.8258 | 0 | 0 |
| darkCloudCover | conf | 14 | 14.3% | -0.7968 | -0.9618 | 0 | 0 |
| hangingMan | raw | 90 | 37.8% | -0.4901 | -0.9814 | 0 | 0 |
| threeBlackCrows | conf | 3 | 0.0% | -1.0337 | -1.1011 | 0 | 0 |

## LINKUSDT · 4H — 17399 bars (2019-01-16 → 2026-12-25, binance-spot) · 12386 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeWhiteSoldiers | raw | 57 | 61.4% | 0.1963 | 0.1327 | 12 | 0 |
| marubozuBullish | raw | 188 | 58.0% | 0.1106 | 0.0128 | 7 | 0 |
| threeBlackCrows | conf | 16 | 56.3% | 0.0857 | 0.0070 | 3 | 0 |
| gravestoneDoji | conf | 8 | 62.5% | 0.1493 | -0.0520 | 0 | 0 |
| threeBlackCrows | raw | 35 | 48.6% | -0.0653 | -0.1386 | 6 | 0 |
| marubozuBullish | conf | 59 | 50.8% | -0.0391 | -0.1512 | 2 | 0 |
| marubozuBearish | raw | 139 | 49.6% | -0.0584 | -0.1609 | 7 | 0 |
| shootingStar | conf | 28 | 57.1% | 0.0351 | -0.1803 | 1 | 0 |
| eveningStar | raw | 415 | 53.0% | -0.0225 | -0.1880 | 9 | 0 |
| gravestoneDoji | raw | 88 | 56.8% | 0.0281 | -0.1883 | 0 | 0 |
| threeWhiteSoldiers | conf | 11 | 45.5% | -0.1247 | -0.1922 | 3 | 0 |
| bullishEngulfing | conf | 556 | 51.1% | -0.0544 | -0.2062 | 7 | 1 |
| bullishEngulfing | raw | 1412 | 50.8% | -0.0602 | -0.2117 | 33 | 2 |
| eveningStar | conf | 203 | 51.7% | -0.0520 | -0.2249 | 1 | 0 |
| morningStar | raw | 424 | 50.0% | -0.0764 | -0.2293 | 6 | 1 |
| piercingLine | conf | 195 | 52.3% | -0.0462 | -0.2309 | 5 | 0 |
| bearishEngulfing | raw | 1454 | 49.7% | -0.0851 | -0.2417 | 40 | 1 |
| piercingLine | raw | 594 | 52.2% | -0.0544 | -0.2508 | 8 | 1 |
| bearishEngulfing | conf | 658 | 49.2% | -0.0962 | -0.2581 | 14 | 0 |
| darkCloudCover | conf | 244 | 51.2% | -0.0753 | -0.2752 | 0 | 0 |
| darkCloudCover | raw | 658 | 51.2% | -0.0775 | -0.2810 | 2 | 2 |
| morningStar | conf | 196 | 47.4% | -0.1278 | -0.2814 | 1 | 1 |
| marubozuBearish | conf | 46 | 43.5% | -0.1880 | -0.3030 | 3 | 0 |
| shootingStar | raw | 342 | 50.6% | -0.0977 | -0.3164 | 1 | 0 |
| bearishHarami | conf | 454 | 48.9% | -0.1298 | -0.3453 | 6 | 0 |
| hangingMan | conf | 69 | 52.2% | -0.0879 | -0.3507 | 0 | 0 |
| bearishHarami | raw | 1441 | 49.7% | -0.1232 | -0.3570 | 11 | 3 |
| tweezersBottom | raw | 548 | 49.3% | -0.1315 | -0.3652 | 6 | 2 |
| tweezersTop | conf | 222 | 48.6% | -0.1404 | -0.3672 | 0 | 0 |
| bullishHarami | conf | 416 | 45.9% | -0.1844 | -0.3897 | 3 | 0 |
| bullishHarami | raw | 1488 | 47.5% | -0.1650 | -0.3957 | 12 | 2 |
| invertedHammer | conf | 60 | 50.0% | -0.1374 | -0.4121 | 0 | 0 |
| tweezersTop | raw | 616 | 47.2% | -0.1753 | -0.4155 | 0 | 0 |
| hammer | raw | 423 | 45.9% | -0.1938 | -0.4160 | 7 | 1 |
| tweezersBottom | conf | 169 | 44.4% | -0.2137 | -0.4163 | 0 | 0 |
| dragonflyDoji | raw | 116 | 44.0% | -0.2277 | -0.4416 | 0 | 0 |
| longLeggedDoji | conf | 135 | 47.4% | -0.1913 | -0.4702 | 1 | 0 |
| longLeggedDoji | raw | 1132 | 48.7% | -0.1759 | -0.4746 | 3 | 0 |
| hammer | conf | 31 | 38.7% | -0.3328 | -0.5468 | 0 | 0 |
| hangingMan | raw | 339 | 48.7% | -0.2321 | -0.6433 | 1 | 0 |
| dragonflyDoji | conf | 9 | 33.3% | -0.4474 | -0.6756 | 0 | 0 |
| invertedHammer | raw | 288 | 41.0% | -0.3719 | -0.7546 | 1 | 2 |

## LTCUSDT · 4H — 19784 bars (2017-12-13 → 2026-12-25, binance-spot) · 14729 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeWhiteSoldiers | raw | 49 | 61.2% | 0.1929 | 0.1296 | 4 | 0 |
| threeBlackCrows | conf | 11 | 54.5% | 0.0466 | -0.0420 | 2 | 0 |
| dragonflyDoji | conf | 14 | 57.1% | 0.0399 | -0.1659 | 0 | 0 |
| marubozuBullish | conf | 58 | 50.0% | -0.0584 | -0.1753 | 1 | 0 |
| marubozuBullish | raw | 170 | 47.1% | -0.1117 | -0.2176 | 6 | 0 |
| eveningStar | conf | 260 | 51.1% | -0.0636 | -0.2371 | 2 | 0 |
| eveningStar | raw | 529 | 50.5% | -0.0730 | -0.2379 | 7 | 0 |
| bullishHarami | conf | 554 | 52.0% | -0.0642 | -0.2719 | 3 | 0 |
| piercingLine | conf | 249 | 49.8% | -0.0937 | -0.2732 | 4 | 0 |
| bearishEngulfing | conf | 858 | 48.6% | -0.1125 | -0.2815 | 14 | 0 |
| bullishEngulfing | raw | 1718 | 47.3% | -0.1308 | -0.2828 | 34 | 2 |
| bearishEngulfing | raw | 1757 | 47.9% | -0.1247 | -0.2886 | 37 | 1 |
| hangingMan | conf | 93 | 55.9% | -0.0196 | -0.2953 | 1 | 0 |
| bullishEngulfing | conf | 680 | 46.3% | -0.1509 | -0.3056 | 9 | 1 |
| piercingLine | raw | 692 | 48.7% | -0.1227 | -0.3160 | 5 | 1 |
| bullishHarami | raw | 1864 | 50.4% | -0.1047 | -0.3291 | 8 | 2 |
| shootingStar | conf | 54 | 50.0% | -0.1106 | -0.3319 | 0 | 0 |
| hammer | raw | 548 | 49.3% | -0.1208 | -0.3331 | 6 | 1 |
| darkCloudCover | raw | 707 | 49.2% | -0.1217 | -0.3339 | 7 | 1 |
| dragonflyDoji | raw | 148 | 48.6% | -0.1304 | -0.3373 | 0 | 1 |
| darkCloudCover | conf | 279 | 48.8% | -0.1301 | -0.3403 | 3 | 0 |
| tweezersTop | conf | 286 | 49.3% | -0.1274 | -0.3541 | 2 | 0 |
| morningStar | raw | 566 | 44.0% | -0.1984 | -0.3551 | 6 | 1 |
| tweezersTop | raw | 695 | 50.5% | -0.1143 | -0.3630 | 3 | 0 |
| bearishHarami | raw | 1759 | 50.1% | -0.1224 | -0.3705 | 16 | 3 |
| marubozuBearish | raw | 123 | 39.8% | -0.2592 | -0.3711 | 2 | 0 |
| bearishHarami | conf | 601 | 48.3% | -0.1490 | -0.3772 | 4 | 0 |
| gravestoneDoji | conf | 13 | 46.2% | -0.1823 | -0.3932 | 0 | 0 |
| shootingStar | raw | 420 | 47.4% | -0.1677 | -0.3985 | 2 | 0 |
| longLeggedDoji | conf | 188 | 52.1% | -0.1045 | -0.3986 | 0 | 0 |
| hammer | conf | 40 | 45.0% | -0.2000 | -0.3999 | 0 | 0 |
| tweezersBottom | conf | 186 | 45.2% | -0.1997 | -0.4055 | 0 | 0 |
| morningStar | conf | 250 | 41.2% | -0.2544 | -0.4112 | 1 | 1 |
| tweezersBottom | raw | 552 | 44.2% | -0.2284 | -0.4534 | 0 | 0 |
| longLeggedDoji | raw | 1394 | 49.4% | -0.1610 | -0.4572 | 6 | 1 |
| threeWhiteSoldiers | conf | 3 | 33.3% | -0.3788 | -0.4697 | 1 | 0 |
| threeBlackCrows | raw | 26 | 30.8% | -0.4216 | -0.4957 | 8 | 0 |
| invertedHammer | conf | 55 | 45.5% | -0.2270 | -0.4993 | 0 | 0 |
| marubozuBearish | conf | 47 | 34.0% | -0.3865 | -0.5211 | 0 | 0 |
| gravestoneDoji | raw | 100 | 39.0% | -0.3284 | -0.5451 | 0 | 0 |
| hangingMan | raw | 440 | 49.8% | -0.1982 | -0.5855 | 1 | 0 |
| invertedHammer | raw | 300 | 45.7% | -0.2641 | -0.6189 | 0 | 0 |

## NAS100 · 1D — 3517 bars (2013-01-02 → 2026-12-24, yahoo-^NDX) · 1632 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeBlackCrows | conf | 1 | 100.0% | 0.9555 | 0.8664 | 0 | 0 |
| tweezersTop | conf | 14 | 71.4% | 0.3440 | 0.1749 | 0 | 0 |
| dragonflyDoji | raw | 15 | 66.7% | 0.2533 | 0.0932 | 0 | 0 |
| marubozuBullish | conf | 57 | 61.4% | 0.1736 | 0.0648 | 3 | 0 |
| marubozuBullish | raw | 125 | 60.0% | 0.1499 | 0.0496 | 3 | 0 |
| bullishEngulfing | conf | 58 | 62.1% | 0.1711 | 0.0306 | 0 | 0 |
| bullishEngulfing | raw | 103 | 59.2% | 0.1120 | -0.0328 | 0 | 1 |
| morningStar | conf | 64 | 57.8% | 0.0927 | -0.0344 | 0 | 0 |
| morningStar | raw | 113 | 57.5% | 0.0840 | -0.0490 | 0 | 0 |
| piercingLine | raw | 42 | 57.1% | 0.0675 | -0.0832 | 0 | 0 |
| piercingLine | conf | 13 | 53.8% | 0.0070 | -0.1327 | 0 | 0 |
| threeWhiteSoldiers | raw | 42 | 47.6% | -0.0845 | -0.1583 | 4 | 0 |
| darkCloudCover | conf | 13 | 53.8% | -0.0046 | -0.1676 | 0 | 0 |
| gravestoneDoji | conf | 7 | 57.1% | 0.0330 | -0.1866 | 0 | 0 |
| hammer | raw | 67 | 53.7% | -0.0172 | -0.2007 | 0 | 0 |
| threeBlackCrows | raw | 9 | 44.4% | -0.1454 | -0.2140 | 0 | 0 |
| bearishHarami | conf | 36 | 52.8% | -0.0441 | -0.2434 | 0 | 0 |
| tweezersTop | raw | 58 | 58.6% | 0.0301 | -0.2546 | 0 | 0 |
| threeWhiteSoldiers | conf | 14 | 42.9% | -0.1806 | -0.2561 | 3 | 0 |
| bullishHarami | raw | 117 | 49.6% | -0.1066 | -0.3027 | 0 | 0 |
| eveningStar | conf | 35 | 45.7% | -0.1657 | -0.3256 | 0 | 0 |
| bearishEngulfing | conf | 45 | 42.2% | -0.2222 | -0.3553 | 0 | 0 |
| marubozuBearish | conf | 32 | 40.6% | -0.2499 | -0.3747 | 1 | 0 |
| bearishEngulfing | raw | 145 | 42.8% | -0.2307 | -0.4025 | 0 | 0 |
| shootingStar | conf | 15 | 46.7% | -0.1822 | -0.4131 | 0 | 0 |
| marubozuBearish | raw | 73 | 38.4% | -0.2945 | -0.4176 | 2 | 0 |
| tweezersBottom | raw | 40 | 45.0% | -0.2120 | -0.4359 | 0 | 0 |
| eveningStar | raw | 87 | 39.1% | -0.3020 | -0.4693 | 1 | 0 |
| hammer | conf | 23 | 39.1% | -0.3031 | -0.4746 | 0 | 0 |
| tweezersBottom | conf | 15 | 40.0% | -0.2931 | -0.4793 | 0 | 0 |
| invertedHammer | raw | 49 | 59.2% | -0.0483 | -0.5123 | 0 | 0 |
| bullishHarami | conf | 42 | 38.1% | -0.3307 | -0.5158 | 0 | 0 |
| bearishHarami | raw | 113 | 46.9% | -0.2138 | -0.5176 | 0 | 1 |
| longLeggedDoji | conf | 20 | 40.0% | -0.3155 | -0.5465 | 0 | 0 |
| dragonflyDoji | conf | 3 | 33.3% | -0.4071 | -0.5547 | 0 | 0 |
| darkCloudCover | raw | 47 | 40.4% | -0.3205 | -0.5786 | 0 | 1 |
| hangingMan | conf | 17 | 47.1% | -0.2387 | -0.5985 | 0 | 0 |
| invertedHammer | conf | 9 | 33.3% | -0.4314 | -0.6274 | 0 | 0 |
| shootingStar | raw | 60 | 38.3% | -0.3826 | -0.6811 | 0 | 0 |
| longLeggedDoji | raw | 161 | 44.1% | -0.3070 | -0.6850 | 0 | 2 |
| gravestoneDoji | raw | 18 | 27.8% | -0.5670 | -0.8121 | 0 | 0 |
| hangingMan | raw | 130 | 40.0% | -0.5599 | -1.2796 | 1 | 2 |

## NATGAS · 1D — 3518 bars (2013-01-02 → 2026-12-24, yahoo-NG=F) · 1669 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| gravestoneDoji | conf | 1 | 100.0% | 0.9619 | 0.8856 | 0 | 0 |
| threeBlackCrows | conf | 4 | 75.0% | 0.4659 | 0.3977 | 0 | 0 |
| threeWhiteSoldiers | raw | 11 | 63.6% | 0.2403 | 0.1755 | 0 | 0 |
| dragonflyDoji | raw | 9 | 66.7% | 0.2415 | 0.0577 | 0 | 0 |
| gravestoneDoji | raw | 10 | 60.0% | 0.1122 | -0.0635 | 0 | 0 |
| marubozuBearish | conf | 24 | 54.2% | 0.0334 | -0.0664 | 2 | 0 |
| hammer | raw | 33 | 63.6% | 0.1593 | -0.0677 | 0 | 0 |
| piercingLine | raw | 50 | 56.0% | 0.0338 | -0.1385 | 0 | 0 |
| bullishEngulfing | raw | 146 | 53.4% | -0.0048 | -0.1515 | 0 | 2 |
| morningStar | conf | 38 | 52.6% | -0.0198 | -0.1648 | 0 | 0 |
| invertedHammer | conf | 5 | 60.0% | 0.0779 | -0.1662 | 0 | 0 |
| morningStar | raw | 100 | 53.0% | -0.0172 | -0.1715 | 0 | 0 |
| bullishEngulfing | conf | 57 | 50.9% | -0.0535 | -0.1956 | 0 | 0 |
| marubozuBearish | raw | 40 | 47.5% | -0.0993 | -0.1979 | 2 | 0 |
| bearishEngulfing | conf | 64 | 48.4% | -0.0986 | -0.2332 | 1 | 0 |
| shootingStar | raw | 49 | 51.0% | -0.0788 | -0.2772 | 0 | 0 |
| bearishEngulfing | raw | 165 | 46.1% | -0.1474 | -0.2847 | 3 | 0 |
| tweezersTop | raw | 76 | 51.3% | -0.0893 | -0.3204 | 0 | 0 |
| eveningStar | raw | 93 | 44.1% | -0.1902 | -0.3339 | 2 | 1 |
| threeBlackCrows | raw | 19 | 36.8% | -0.2937 | -0.3548 | 0 | 0 |
| bearishHarami | conf | 62 | 46.8% | -0.1626 | -0.3588 | 0 | 0 |
| tweezersTop | conf | 23 | 47.8% | -0.1549 | -0.3776 | 0 | 0 |
| bullishHarami | conf | 61 | 45.9% | -0.1870 | -0.3971 | 0 | 0 |
| marubozuBullish | raw | 21 | 38.1% | -0.2913 | -0.3977 | 2 | 0 |
| bullishHarami | raw | 215 | 49.3% | -0.1425 | -0.3996 | 0 | 1 |
| hammer | conf | 4 | 50.0% | -0.1354 | -0.4063 | 0 | 0 |
| hangingMan | conf | 8 | 50.0% | -0.1368 | -0.4105 | 0 | 0 |
| piercingLine | conf | 18 | 38.9% | -0.2996 | -0.4542 | 0 | 0 |
| shootingStar | conf | 5 | 40.0% | -0.2873 | -0.4619 | 0 | 0 |
| bearishHarami | raw | 160 | 43.1% | -0.2530 | -0.4840 | 0 | 2 |
| marubozuBullish | conf | 9 | 33.3% | -0.3897 | -0.5025 | 1 | 0 |
| tweezersBottom | raw | 91 | 44.0% | -0.2492 | -0.5058 | 0 | 0 |
| tweezersBottom | conf | 23 | 39.1% | -0.3175 | -0.5176 | 0 | 0 |
| longLeggedDoji | raw | 214 | 46.7% | -0.2251 | -0.5446 | 0 | 2 |
| eveningStar | conf | 41 | 31.7% | -0.4358 | -0.5758 | 2 | 0 |
| darkCloudCover | conf | 18 | 33.3% | -0.4183 | -0.5882 | 1 | 0 |
| darkCloudCover | raw | 68 | 33.8% | -0.4158 | -0.6002 | 1 | 0 |
| longLeggedDoji | conf | 22 | 31.8% | -0.4863 | -0.7317 | 0 | 0 |
| invertedHammer | raw | 38 | 47.4% | -0.2828 | -0.7431 | 0 | 0 |
| hangingMan | raw | 42 | 47.6% | -0.2875 | -0.7673 | 0 | 1 |
| threeWhiteSoldiers | conf | 3 | 0.0% | -1.0429 | -1.1286 | 0 | 0 |
| dragonflyDoji | conf | 1 | 0.0% | -1.0816 | -1.2449 | 0 | 0 |

## NEARUSDT · 4H — 13583 bars (2020-10-14 → 2026-12-25, binance-spot) · 10073 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeWhiteSoldiers | conf | 6 | 83.3% | 0.6347 | 0.5708 | 1 | 0 |
| threeWhiteSoldiers | raw | 43 | 69.8% | 0.3649 | 0.3041 | 7 | 0 |
| threeBlackCrows | raw | 30 | 60.0% | 0.1634 | 0.0902 | 1 | 0 |
| marubozuBullish | raw | 147 | 55.1% | 0.0521 | -0.0476 | 12 | 0 |
| threeBlackCrows | conf | 4 | 50.0% | -0.0404 | -0.1212 | 0 | 0 |
| shootingStar | conf | 51 | 58.8% | 0.0765 | -0.1234 | 0 | 0 |
| bullishEngulfing | conf | 478 | 54.8% | 0.0224 | -0.1253 | 4 | 0 |
| morningStar | conf | 144 | 54.2% | 0.0048 | -0.1523 | 2 | 1 |
| marubozuBullish | conf | 34 | 47.1% | -0.1124 | -0.2195 | 3 | 0 |
| bearishEngulfing | conf | 573 | 50.1% | -0.0760 | -0.2314 | 2 | 0 |
| bearishHarami | conf | 384 | 53.4% | -0.0333 | -0.2352 | 0 | 0 |
| morningStar | raw | 346 | 50.3% | -0.0749 | -0.2363 | 4 | 1 |
| bullishEngulfing | raw | 1181 | 49.4% | -0.0885 | -0.2401 | 15 | 0 |
| eveningStar | conf | 157 | 49.7% | -0.0879 | -0.2509 | 1 | 0 |
| marubozuBearish | raw | 124 | 45.2% | -0.1489 | -0.2532 | 5 | 1 |
| eveningStar | raw | 345 | 48.7% | -0.1034 | -0.2580 | 6 | 1 |
| bearishEngulfing | raw | 1247 | 48.0% | -0.1148 | -0.2658 | 15 | 1 |
| darkCloudCover | raw | 498 | 50.0% | -0.0930 | -0.2791 | 4 | 0 |
| tweezersTop | raw | 429 | 52.2% | -0.0664 | -0.2876 | 0 | 0 |
| darkCloudCover | conf | 195 | 48.7% | -0.1164 | -0.2978 | 2 | 0 |
| bullishHarami | conf | 354 | 48.6% | -0.1262 | -0.3222 | 1 | 0 |
| marubozuBearish | conf | 47 | 42.5% | -0.2077 | -0.3251 | 2 | 0 |
| tweezersTop | conf | 151 | 48.3% | -0.1332 | -0.3333 | 0 | 0 |
| bearishHarami | raw | 1166 | 50.0% | -0.1115 | -0.3345 | 2 | 2 |
| piercingLine | raw | 463 | 48.4% | -0.1351 | -0.3404 | 2 | 0 |
| shootingStar | raw | 314 | 48.1% | -0.1413 | -0.3474 | 2 | 0 |
| longLeggedDoji | conf | 114 | 51.7% | -0.0941 | -0.3523 | 0 | 0 |
| hangingMan | conf | 47 | 51.1% | -0.1076 | -0.3653 | 0 | 0 |
| piercingLine | conf | 148 | 46.0% | -0.1767 | -0.3679 | 1 | 0 |
| gravestoneDoji | raw | 76 | 46.1% | -0.1772 | -0.3738 | 1 | 0 |
| gravestoneDoji | conf | 11 | 45.5% | -0.1870 | -0.3791 | 0 | 0 |
| dragonflyDoji | raw | 101 | 46.5% | -0.1763 | -0.3904 | 0 | 0 |
| tweezersBottom | conf | 132 | 44.7% | -0.2068 | -0.4084 | 0 | 0 |
| bullishHarami | raw | 1214 | 46.1% | -0.1952 | -0.4308 | 7 | 2 |
| invertedHammer | conf | 37 | 48.6% | -0.1637 | -0.4370 | 0 | 0 |
| tweezersBottom | raw | 464 | 46.1% | -0.1985 | -0.4404 | 3 | 0 |
| hammer | conf | 38 | 42.1% | -0.2568 | -0.4545 | 0 | 0 |
| hammer | raw | 372 | 43.3% | -0.2481 | -0.4755 | 2 | 1 |
| dragonflyDoji | conf | 12 | 41.7% | -0.2776 | -0.4995 | 0 | 0 |
| longLeggedDoji | raw | 903 | 44.7% | -0.2519 | -0.5454 | 2 | 1 |
| hangingMan | raw | 263 | 45.6% | -0.2843 | -0.6781 | 0 | 0 |
| invertedHammer | raw | 245 | 41.2% | -0.3726 | -0.7667 | 1 | 1 |

## NZDCAD · 1D — 3640 bars (2013-01-01 → 2026-12-24, yahoo-NZDCAD=X) · 3422 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| piercingLine | conf | 1 | 100.0% | 0.9290 | 0.7871 | 0 | 0 |
| hangingMan | conf | 94 | 78.7% | 0.4462 | 0.1895 | 0 | 0 |
| bearishEngulfing | conf | 4 | 75.0% | 0.3797 | 0.1391 | 0 | 0 |
| invertedHammer | conf | 78 | 74.4% | 0.3622 | 0.1123 | 0 | 0 |
| bullishEngulfing | conf | 3 | 66.7% | 0.2398 | 0.0527 | 0 | 0 |
| morningStar | conf | 8 | 62.5% | 0.1518 | -0.0446 | 0 | 0 |
| darkCloudCover | raw | 3 | 66.7% | 0.1948 | -0.0823 | 0 | 0 |
| morningStar | raw | 54 | 59.3% | 0.0862 | -0.1116 | 2 | 0 |
| hangingMan | raw | 341 | 79.2% | 0.3408 | -0.1446 | 1 | 1 |
| bullishEngulfing | raw | 7 | 57.1% | 0.0344 | -0.1825 | 0 | 1 |
| bearishEngulfing | raw | 10 | 60.0% | 0.0644 | -0.2067 | 0 | 0 |
| tweezersBottom | conf | 5 | 60.0% | 0.0641 | -0.2077 | 0 | 0 |
| invertedHammer | raw | 328 | 76.2% | 0.2766 | -0.2191 | 1 | 0 |
| longLeggedDoji | conf | 207 | 50.7% | -0.1021 | -0.3354 | 3 | 0 |
| tweezersBottom | raw | 24 | 50.0% | -0.1496 | -0.4487 | 0 | 0 |
| eveningStar | conf | 8 | 37.5% | -0.3226 | -0.4678 | 0 | 0 |
| bullishHarami | raw | 12 | 50.0% | -0.1589 | -0.4767 | 0 | 0 |
| eveningStar | raw | 44 | 36.4% | -0.3553 | -0.5204 | 0 | 0 |
| bullishHarami | conf | 4 | 50.0% | -0.1766 | -0.5298 | 0 | 0 |
| longLeggedDoji | raw | 1074 | 50.0% | -0.1769 | -0.5308 | 8 | 3 |
| shootingStar | conf | 67 | 32.8% | -0.4394 | -0.6316 | 1 | 0 |
| tweezersTop | raw | 24 | 41.7% | -0.3232 | -0.6361 | 0 | 1 |
| bearishHarami | conf | 6 | 33.3% | -0.4423 | -0.6603 | 0 | 0 |
| gravestoneDoji | conf | 67 | 31.3% | -0.4696 | -0.6625 | 1 | 0 |
| piercingLine | raw | 4 | 25.0% | -0.5911 | -0.7734 | 0 | 0 |
| bearishHarami | raw | 11 | 27.3% | -0.5676 | -0.7937 | 0 | 0 |
| gravestoneDoji | raw | 381 | 26.5% | -0.5857 | -0.8174 | 1 | 2 |
| shootingStar | raw | 379 | 25.9% | -0.5997 | -0.8333 | 1 | 1 |
| tweezersTop | conf | 7 | 28.6% | -0.5775 | -0.8752 | 0 | 0 |
| hammer | conf | 50 | 20.0% | -0.7070 | -0.9210 | 0 | 0 |
| dragonflyDoji | conf | 51 | 19.6% | -0.7153 | -0.9302 | 0 | 0 |
| hammer | raw | 349 | 21.2% | -0.6958 | -0.9354 | 0 | 0 |
| dragonflyDoji | raw | 353 | 20.7% | -0.7058 | -0.9445 | 1 | 0 |

## NZDCHF · 1D — 3639 bars (2013-01-01 → 2026-12-24, yahoo-NZDCHF=X) · 3243 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| invertedHammer | conf | 64 | 76.6% | 0.4014 | 0.1417 | 1 | 0 |
| bearishHarami | conf | 4 | 75.0% | 0.3690 | 0.1071 | 0 | 0 |
| darkCloudCover | raw | 4 | 75.0% | 0.3688 | 0.1063 | 0 | 0 |
| hangingMan | conf | 89 | 73.0% | 0.3313 | 0.0724 | 0 | 0 |
| bearishHarami | raw | 7 | 71.4% | 0.2912 | 0.0164 | 0 | 1 |
| hangingMan | raw | 367 | 78.8% | 0.3081 | -0.2256 | 1 | 2 |
| invertedHammer | raw | 295 | 75.6% | 0.2633 | -0.2340 | 2 | 0 |
| bearishEngulfing | conf | 3 | 66.7% | 0.1383 | -0.2518 | 0 | 0 |
| eveningStar | conf | 12 | 50.0% | -0.0940 | -0.2821 | 0 | 0 |
| morningStar | raw | 43 | 46.5% | -0.1653 | -0.3564 | 4 | 0 |
| eveningStar | raw | 41 | 46.3% | -0.1709 | -0.3664 | 1 | 0 |
| bearishEngulfing | raw | 7 | 57.1% | -0.0285 | -0.3711 | 0 | 0 |
| longLeggedDoji | conf | 204 | 46.6% | -0.1833 | -0.4126 | 2 | 0 |
| piercingLine | raw | 4 | 50.0% | -0.1552 | -0.4657 | 0 | 0 |
| bullishEngulfing | raw | 12 | 41.7% | -0.2775 | -0.4992 | 0 | 0 |
| longLeggedDoji | raw | 1037 | 50.0% | -0.1697 | -0.5070 | 6 | 5 |
| tweezersBottom | conf | 8 | 37.5% | -0.3590 | -0.5770 | 0 | 0 |
| bullishEngulfing | conf | 8 | 37.5% | -0.3645 | -0.5934 | 0 | 0 |
| bullishHarami | raw | 8 | 37.5% | -0.3747 | -0.6240 | 0 | 1 |
| tweezersTop | raw | 26 | 38.5% | -0.3746 | -0.6624 | 0 | 0 |
| hammer | conf | 61 | 29.5% | -0.5081 | -0.7045 | 0 | 0 |
| dragonflyDoji | conf | 64 | 28.1% | -0.5352 | -0.7307 | 0 | 0 |
| hammer | raw | 348 | 26.2% | -0.5905 | -0.8175 | 3 | 0 |
| dragonflyDoji | raw | 356 | 25.0% | -0.6106 | -0.8318 | 3 | 0 |
| gravestoneDoji | raw | 317 | 23.7% | -0.6457 | -0.8834 | 2 | 3 |
| shootingStar | raw | 316 | 22.1% | -0.6764 | -0.9152 | 1 | 2 |
| gravestoneDoji | conf | 66 | 18.2% | -0.7374 | -0.9393 | 1 | 0 |
| tweezersBottom | raw | 18 | 22.2% | -0.6944 | -0.9719 | 0 | 0 |
| shootingStar | conf | 62 | 16.1% | -0.7788 | -0.9816 | 1 | 0 |
| tweezersTop | conf | 10 | 20.0% | -0.7278 | -0.9833 | 0 | 0 |
| morningStar | conf | 10 | 10.0% | -0.8789 | -1.0366 | 0 | 0 |
| darkCloudCover | conf | 1 | 0.0% | -1.0971 | -1.2913 | 0 | 0 |
| bullishHarami | conf | 1 | 0.0% | -1.1570 | -1.4710 | 0 | 0 |

## NZDJPY · 1D — 3640 bars (2013-01-01 → 2026-12-24, yahoo-NZDJPY=X) · 3049 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| piercingLine | raw | 1 | 100.0% | 0.8624 | 0.5872 | 0 | 0 |
| piercingLine | conf | 1 | 100.0% | 0.8624 | 0.5872 | 0 | 0 |
| invertedHammer | conf | 52 | 78.8% | 0.4623 | 0.2330 | 0 | 0 |
| bullishHarami | raw | 4 | 75.0% | 0.3798 | 0.1395 | 0 | 0 |
| hangingMan | conf | 60 | 75.0% | 0.3596 | 0.0788 | 0 | 0 |
| invertedHammer | raw | 271 | 79.7% | 0.3602 | -0.1075 | 0 | 0 |
| bullishEngulfing | raw | 5 | 60.0% | 0.0891 | -0.1326 | 0 | 0 |
| eveningStar | raw | 29 | 55.2% | 0.0097 | -0.1777 | 0 | 0 |
| eveningStar | conf | 13 | 53.8% | -0.0100 | -0.1840 | 0 | 0 |
| bearishHarami | raw | 2 | 50.0% | -0.0650 | -0.1951 | 1 | 0 |
| hangingMan | raw | 269 | 76.6% | 0.2585 | -0.2877 | 0 | 3 |
| bullishEngulfing | conf | 2 | 50.0% | -0.1065 | -0.3195 | 0 | 0 |
| morningStar | conf | 17 | 41.2% | -0.2389 | -0.3636 | 0 | 0 |
| longLeggedDoji | conf | 210 | 45.7% | -0.2062 | -0.4473 | 3 | 0 |
| morningStar | raw | 38 | 36.8% | -0.3381 | -0.4881 | 1 | 0 |
| longLeggedDoji | raw | 1067 | 47.2% | -0.2287 | -0.5754 | 12 | 4 |
| dragonflyDoji | conf | 56 | 30.4% | -0.4899 | -0.6839 | 0 | 0 |
| dragonflyDoji | raw | 340 | 29.7% | -0.5132 | -0.7277 | 8 | 0 |
| hammer | raw | 267 | 28.8% | -0.5316 | -0.7484 | 5 | 0 |
| tweezersBottom | raw | 17 | 29.4% | -0.5275 | -0.7590 | 1 | 0 |
| hammer | conf | 42 | 26.2% | -0.5722 | -0.7643 | 0 | 0 |
| shootingStar | conf | 45 | 24.4% | -0.6201 | -0.8382 | 1 | 0 |
| gravestoneDoji | conf | 62 | 22.6% | -0.6554 | -0.8695 | 0 | 0 |
| tweezersBottom | conf | 5 | 20.0% | -0.7077 | -0.9232 | 0 | 0 |
| bearishEngulfing | raw | 5 | 20.0% | -0.7082 | -0.9247 | 0 | 0 |
| shootingStar | raw | 285 | 22.1% | -0.6807 | -0.9263 | 3 | 2 |
| gravestoneDoji | raw | 381 | 21.8% | -0.6865 | -0.9310 | 2 | 2 |
| tweezersTop | raw | 22 | 18.2% | -0.7704 | -1.0385 | 0 | 0 |
| tweezersTop | conf | 9 | 11.1% | -0.9063 | -1.1633 | 0 | 0 |
| bullishHarami | conf | 1 | 0.0% | -1.0641 | -1.1922 | 0 | 0 |
| darkCloudCover | raw | 2 | 0.0% | -1.1048 | -1.3144 | 0 | 0 |
| bearishEngulfing | conf | 2 | 0.0% | -1.1140 | -1.3421 | 0 | 0 |
| bearishHarami | conf | 0 | — | — | — | 1 | 0 |

## NZDUSD · 1D — 3639 bars (2013-01-01 → 2026-12-24, yahoo-NZDUSD=X) · 3148 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bearishEngulfing | conf | 1 | 100.0% | 0.9209 | 0.7628 | 0 | 0 |
| bullishEngulfing | conf | 2 | 100.0% | 0.8732 | 0.6197 | 0 | 0 |
| hangingMan | conf | 67 | 73.1% | 0.3490 | 0.1215 | 0 | 0 |
| bearishHarami | conf | 3 | 66.7% | 0.2584 | 0.1085 | 0 | 0 |
| invertedHammer | conf | 66 | 69.7% | 0.2806 | 0.0540 | 0 | 0 |
| bearishEngulfing | raw | 3 | 66.7% | 0.1912 | -0.0931 | 0 | 0 |
| hangingMan | raw | 270 | 79.3% | 0.3524 | -0.1132 | 0 | 3 |
| bullishHarami | raw | 3 | 66.7% | 0.1844 | -0.1134 | 0 | 0 |
| bullishHarami | conf | 3 | 66.7% | 0.1844 | -0.1134 | 0 | 0 |
| darkCloudCover | conf | 2 | 50.0% | -0.0911 | -0.2733 | 0 | 0 |
| eveningStar | raw | 37 | 48.6% | -0.1113 | -0.2798 | 2 | 0 |
| bullishEngulfing | raw | 4 | 50.0% | -0.0934 | -0.2803 | 0 | 0 |
| invertedHammer | raw | 284 | 74.7% | 0.2258 | -0.3084 | 0 | 0 |
| longLeggedDoji | conf | 173 | 50.9% | -0.0934 | -0.3149 | 0 | 0 |
| tweezersTop | raw | 19 | 57.9% | -0.0024 | -0.3229 | 0 | 0 |
| eveningStar | conf | 9 | 44.4% | -0.1897 | -0.3468 | 0 | 0 |
| tweezersTop | conf | 6 | 50.0% | -0.1175 | -0.3525 | 0 | 0 |
| morningStar | raw | 30 | 40.0% | -0.2822 | -0.4467 | 0 | 0 |
| tweezersBottom | conf | 6 | 50.0% | -0.1577 | -0.4732 | 0 | 0 |
| hammer | conf | 32 | 37.5% | -0.3439 | -0.5318 | 0 | 0 |
| tweezersBottom | raw | 20 | 45.0% | -0.2498 | -0.5495 | 0 | 0 |
| dragonflyDoji | conf | 42 | 35.7% | -0.3785 | -0.5641 | 0 | 0 |
| morningStar | conf | 9 | 33.3% | -0.4155 | -0.5797 | 0 | 0 |
| longLeggedDoji | raw | 1080 | 46.6% | -0.2437 | -0.5941 | 4 | 5 |
| bearishHarami | raw | 6 | 33.3% | -0.4409 | -0.6562 | 0 | 0 |
| gravestoneDoji | conf | 77 | 29.9% | -0.4934 | -0.6749 | 0 | 0 |
| shootingStar | conf | 50 | 30.0% | -0.4952 | -0.6856 | 0 | 0 |
| shootingStar | raw | 300 | 25.7% | -0.6072 | -0.8483 | 3 | 2 |
| gravestoneDoji | raw | 406 | 24.9% | -0.6193 | -0.8530 | 6 | 3 |
| hammer | raw | 281 | 24.2% | -0.6333 | -0.8678 | 0 | 0 |
| dragonflyDoji | raw | 370 | 21.6% | -0.6834 | -0.9151 | 0 | 0 |
| darkCloudCover | raw | 5 | 20.0% | -0.7123 | -0.9368 | 0 | 0 |
| piercingLine | raw | 2 | 0.0% | -1.1825 | -1.5475 | 0 | 0 |

## RUSSELL2000 · 1D — 3517 bars (2013-01-02 → 2026-12-24, yahoo-^RUT) · 2290 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| dragonflyDoji | conf | 5 | 80.0% | 0.4913 | 0.2738 | 0 | 0 |
| threeWhiteSoldiers | conf | 19 | 63.2% | 0.2278 | 0.1571 | 1 | 0 |
| hammer | conf | 14 | 71.4% | 0.3250 | 0.1179 | 0 | 0 |
| invertedHammer | conf | 16 | 68.8% | 0.2497 | -0.0009 | 0 | 0 |
| marubozuBullish | conf | 157 | 55.4% | 0.0562 | -0.0478 | 2 | 0 |
| piercingLine | conf | 17 | 58.8% | 0.1010 | -0.0500 | 0 | 0 |
| bullishEngulfing | raw | 111 | 55.9% | 0.0490 | -0.0873 | 1 | 0 |
| threeWhiteSoldiers | raw | 46 | 50.0% | -0.0341 | -0.1023 | 9 | 1 |
| marubozuBullish | raw | 312 | 52.2% | -0.0056 | -0.1066 | 11 | 0 |
| bullishEngulfing | conf | 52 | 51.9% | -0.0295 | -0.1653 | 0 | 0 |
| dragonflyDoji | raw | 40 | 57.5% | 0.0424 | -0.1729 | 0 | 0 |
| tweezersBottom | raw | 70 | 58.6% | 0.0545 | -0.1793 | 0 | 0 |
| marubozuBearish | conf | 68 | 48.5% | -0.0922 | -0.2178 | 1 | 0 |
| tweezersBottom | conf | 24 | 54.2% | -0.0264 | -0.2459 | 0 | 0 |
| bearishEngulfing | raw | 125 | 48.8% | -0.1023 | -0.2590 | 1 | 0 |
| piercingLine | raw | 50 | 50.0% | -0.0868 | -0.2604 | 0 | 0 |
| hammer | raw | 104 | 52.9% | -0.0555 | -0.2820 | 0 | 0 |
| marubozuBearish | raw | 185 | 44.3% | -0.1735 | -0.2935 | 4 | 0 |
| threeBlackCrows | raw | 35 | 40.0% | -0.2322 | -0.2966 | 1 | 0 |
| morningStar | raw | 109 | 43.1% | -0.2118 | -0.3602 | 2 | 1 |
| eveningStar | conf | 43 | 44.2% | -0.2006 | -0.3692 | 0 | 0 |
| eveningStar | raw | 94 | 43.6% | -0.2089 | -0.3713 | 0 | 1 |
| bullishHarami | conf | 70 | 45.7% | -0.1851 | -0.3838 | 0 | 0 |
| bearishHarami | raw | 196 | 51.0% | -0.1265 | -0.4203 | 1 | 2 |
| morningStar | conf | 53 | 39.6% | -0.2796 | -0.4238 | 0 | 0 |
| bullishHarami | raw | 201 | 44.8% | -0.2118 | -0.4264 | 2 | 0 |
| tweezersTop | conf | 28 | 46.4% | -0.1919 | -0.4328 | 0 | 0 |
| darkCloudCover | raw | 69 | 44.9% | -0.2123 | -0.4340 | 0 | 0 |
| bearishEngulfing | conf | 34 | 38.2% | -0.3031 | -0.4386 | 0 | 0 |
| shootingStar | raw | 71 | 49.3% | -0.1557 | -0.4391 | 0 | 0 |
| bearishHarami | conf | 51 | 45.1% | -0.2239 | -0.4756 | 0 | 0 |
| darkCloudCover | conf | 20 | 40.0% | -0.2986 | -0.4959 | 0 | 0 |
| shootingStar | conf | 7 | 42.9% | -0.2676 | -0.5172 | 0 | 0 |
| longLeggedDoji | raw | 121 | 49.6% | -0.1782 | -0.5182 | 0 | 0 |
| threeBlackCrows | conf | 7 | 28.6% | -0.4622 | -0.5295 | 0 | 0 |
| invertedHammer | raw | 79 | 53.2% | -0.1409 | -0.5492 | 0 | 0 |
| tweezersTop | raw | 100 | 43.0% | -0.2795 | -0.5584 | 0 | 0 |
| gravestoneDoji | raw | 19 | 42.1% | -0.2958 | -0.5715 | 0 | 0 |
| longLeggedDoji | conf | 16 | 37.5% | -0.3767 | -0.6302 | 0 | 0 |
| hangingMan | conf | 22 | 36.4% | -0.4529 | -0.8132 | 0 | 0 |
| hangingMan | raw | 114 | 41.2% | -0.4690 | -1.0562 | 0 | 2 |
| gravestoneDoji | conf | 1 | 0.0% | -1.1404 | -1.4213 | 0 | 0 |

## SOLUSDT · 4H — 13967 bars (2020-08-11 → 2026-12-25, binance-spot) · 10219 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeBlackCrows | conf | 4 | 100.0% | 0.9700 | 0.9100 | 0 | 0 |
| threeBlackCrows | raw | 17 | 82.3% | 0.6154 | 0.5520 | 3 | 0 |
| dragonflyDoji | conf | 10 | 70.0% | 0.2975 | 0.0924 | 0 | 0 |
| marubozuBullish | raw | 144 | 59.7% | 0.1459 | 0.0488 | 8 | 0 |
| threeWhiteSoldiers | conf | 12 | 58.3% | 0.1256 | 0.0434 | 1 | 0 |
| marubozuBearish | conf | 38 | 60.5% | 0.1538 | 0.0404 | 0 | 0 |
| marubozuBullish | conf | 49 | 59.2% | 0.1313 | 0.0266 | 1 | 0 |
| hammer | conf | 44 | 63.6% | 0.1691 | -0.0381 | 0 | 0 |
| marubozuBearish | raw | 118 | 53.4% | 0.0190 | -0.0787 | 6 | 0 |
| threeWhiteSoldiers | raw | 45 | 48.9% | -0.0546 | -0.1195 | 3 | 0 |
| bullishEngulfing | conf | 495 | 54.1% | 0.0065 | -0.1461 | 9 | 0 |
| piercingLine | conf | 158 | 54.4% | -0.0061 | -0.1954 | 2 | 0 |
| darkCloudCover | conf | 162 | 54.3% | -0.0106 | -0.2047 | 3 | 0 |
| bullishEngulfing | raw | 1196 | 50.5% | -0.0659 | -0.2176 | 28 | 1 |
| darkCloudCover | raw | 496 | 53.0% | -0.0386 | -0.2368 | 3 | 2 |
| bearishEngulfing | conf | 574 | 49.3% | -0.0923 | -0.2490 | 4 | 0 |
| eveningStar | raw | 380 | 49.5% | -0.0915 | -0.2536 | 4 | 0 |
| tweezersBottom | conf | 157 | 52.2% | -0.0581 | -0.2634 | 0 | 1 |
| bearishEngulfing | raw | 1247 | 47.6% | -0.1241 | -0.2777 | 19 | 0 |
| eveningStar | conf | 194 | 49.0% | -0.1079 | -0.2825 | 0 | 0 |
| bullishHarami | conf | 375 | 51.7% | -0.0714 | -0.2836 | 4 | 0 |
| morningStar | conf | 163 | 46.6% | -0.1484 | -0.3102 | 1 | 0 |
| bearishHarami | conf | 376 | 50.5% | -0.0983 | -0.3161 | 4 | 0 |
| shootingStar | conf | 36 | 50.0% | -0.1068 | -0.3203 | 0 | 0 |
| morningStar | raw | 366 | 45.6% | -0.1667 | -0.3252 | 3 | 0 |
| piercingLine | raw | 514 | 48.3% | -0.1350 | -0.3350 | 2 | 1 |
| bearishHarami | raw | 1286 | 49.5% | -0.1273 | -0.3632 | 6 | 1 |
| tweezersBottom | raw | 443 | 49.4% | -0.1315 | -0.3720 | 1 | 1 |
| shootingStar | raw | 254 | 47.2% | -0.1704 | -0.4009 | 0 | 0 |
| bullishHarami | raw | 1272 | 46.9% | -0.1802 | -0.4150 | 10 | 1 |
| longLeggedDoji | conf | 125 | 48.8% | -0.1578 | -0.4255 | 0 | 0 |
| tweezersTop | conf | 156 | 46.2% | -0.1956 | -0.4330 | 0 | 0 |
| hammer | raw | 362 | 45.0% | -0.2112 | -0.4346 | 4 | 0 |
| tweezersTop | raw | 452 | 44.9% | -0.2234 | -0.4668 | 1 | 2 |
| longLeggedDoji | raw | 860 | 48.8% | -0.1712 | -0.4670 | 3 | 1 |
| dragonflyDoji | raw | 100 | 42.0% | -0.2708 | -0.4923 | 2 | 0 |
| hangingMan | conf | 42 | 45.2% | -0.2315 | -0.5040 | 0 | 0 |
| gravestoneDoji | raw | 71 | 39.4% | -0.3232 | -0.5470 | 0 | 0 |
| invertedHammer | conf | 41 | 41.5% | -0.3092 | -0.5860 | 0 | 0 |
| hangingMan | raw | 274 | 43.8% | -0.3140 | -0.6937 | 0 | 2 |
| gravestoneDoji | conf | 11 | 27.3% | -0.5602 | -0.7715 | 0 | 0 |
| invertedHammer | raw | 204 | 39.7% | -0.3964 | -0.7774 | 0 | 0 |

## SPX500 · 1D — 3517 bars (2013-01-02 → 2026-12-24, yahoo-^GSPC) · 1833 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| gravestoneDoji | conf | 1 | 100.0% | 0.8977 | 0.6931 | 0 | 0 |
| threeWhiteSoldiers | raw | 39 | 61.5% | 0.1941 | 0.1207 | 2 | 0 |
| dragonflyDoji | conf | 3 | 66.7% | 0.2476 | 0.0762 | 0 | 0 |
| marubozuBullish | raw | 190 | 60.5% | 0.1604 | 0.0602 | 10 | 1 |
| threeWhiteSoldiers | conf | 11 | 54.5% | 0.0559 | -0.0142 | 1 | 0 |
| marubozuBullish | conf | 92 | 55.4% | 0.0556 | -0.0506 | 4 | 0 |
| eveningStar | conf | 41 | 58.5% | 0.0851 | -0.0861 | 0 | 0 |
| threeBlackCrows | conf | 4 | 50.0% | -0.0380 | -0.1139 | 0 | 0 |
| hammer | raw | 67 | 58.2% | 0.0589 | -0.1517 | 0 | 0 |
| bullishEngulfing | raw | 112 | 53.6% | -0.0069 | -0.1635 | 1 | 2 |
| morningStar | raw | 97 | 51.5% | -0.0414 | -0.1861 | 2 | 0 |
| dragonflyDoji | raw | 20 | 55.0% | -0.0041 | -0.2122 | 0 | 0 |
| bullishHarami | raw | 163 | 54.6% | -0.0194 | -0.2422 | 0 | 1 |
| piercingLine | raw | 52 | 50.0% | -0.0823 | -0.2469 | 0 | 1 |
| morningStar | conf | 53 | 47.2% | -0.1289 | -0.2736 | 0 | 0 |
| marubozuBearish | conf | 27 | 44.4% | -0.1686 | -0.2836 | 0 | 0 |
| tweezersTop | conf | 16 | 50.0% | -0.0959 | -0.2877 | 0 | 0 |
| hammer | conf | 10 | 50.0% | -0.0980 | -0.2939 | 0 | 0 |
| eveningStar | raw | 85 | 49.4% | -0.1069 | -0.2972 | 1 | 0 |
| bullishEngulfing | conf | 56 | 46.4% | -0.1479 | -0.3010 | 1 | 0 |
| darkCloudCover | conf | 15 | 46.7% | -0.1477 | -0.3097 | 0 | 0 |
| bullishHarami | conf | 59 | 49.1% | -0.1185 | -0.3216 | 0 | 0 |
| marubozuBearish | raw | 97 | 41.2% | -0.2285 | -0.3351 | 1 | 0 |
| longLeggedDoji | conf | 31 | 51.6% | -0.1020 | -0.3706 | 0 | 0 |
| threeBlackCrows | raw | 17 | 35.3% | -0.3274 | -0.3938 | 0 | 0 |
| bearishEngulfing | conf | 31 | 38.7% | -0.2903 | -0.4194 | 0 | 0 |
| tweezersBottom | raw | 36 | 44.4% | -0.2219 | -0.4434 | 0 | 0 |
| piercingLine | conf | 23 | 39.1% | -0.2978 | -0.4585 | 0 | 0 |
| hangingMan | conf | 23 | 43.5% | -0.2515 | -0.4937 | 0 | 0 |
| bearishHarami | conf | 46 | 41.3% | -0.2873 | -0.5141 | 0 | 0 |
| invertedHammer | raw | 50 | 54.0% | -0.1322 | -0.5566 | 0 | 0 |
| darkCloudCover | raw | 54 | 40.7% | -0.3124 | -0.5667 | 0 | 1 |
| shootingStar | conf | 3 | 33.3% | -0.4163 | -0.5823 | 0 | 0 |
| bearishEngulfing | raw | 123 | 35.0% | -0.3957 | -0.5854 | 0 | 0 |
| tweezersBottom | conf | 19 | 31.6% | -0.4620 | -0.6491 | 0 | 0 |
| tweezersTop | raw | 75 | 42.7% | -0.3193 | -0.6646 | 0 | 0 |
| shootingStar | raw | 46 | 43.5% | -0.3094 | -0.6673 | 0 | 0 |
| bearishHarami | raw | 162 | 42.0% | -0.3322 | -0.6756 | 1 | 3 |
| longLeggedDoji | raw | 180 | 43.3% | -0.3361 | -0.7417 | 1 | 0 |
| gravestoneDoji | raw | 11 | 36.4% | -0.4585 | -0.8302 | 0 | 0 |
| hangingMan | raw | 126 | 42.9% | -0.4220 | -0.9801 | 0 | 3 |
| invertedHammer | conf | 10 | 20.0% | -0.7341 | -1.0022 | 0 | 0 |

## TRXUSDT · 4H — 18709 bars (2018-06-11 → 2026-12-25, binance-spot) · 14184 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeWhiteSoldiers | conf | 23 | 60.9% | 0.1724 | 0.0824 | 3 | 0 |
| marubozuBullish | raw | 341 | 58.4% | 0.1114 | -0.0001 | 15 | 0 |
| threeWhiteSoldiers | raw | 111 | 52.3% | 0.0075 | -0.0677 | 10 | 0 |
| threeBlackCrows | raw | 71 | 50.7% | -0.0204 | -0.0895 | 10 | 0 |
| marubozuBullish | conf | 142 | 54.9% | 0.0349 | -0.0925 | 5 | 0 |
| threeBlackCrows | conf | 20 | 50.0% | -0.0438 | -0.1315 | 3 | 0 |
| morningStar | conf | 263 | 55.9% | 0.0328 | -0.1374 | 1 | 0 |
| marubozuBearish | raw | 213 | 50.7% | -0.0422 | -0.1547 | 21 | 0 |
| bullishEngulfing | raw | 1677 | 53.2% | -0.0178 | -0.1810 | 27 | 0 |
| bullishEngulfing | conf | 737 | 53.0% | -0.0236 | -0.1929 | 3 | 0 |
| morningStar | raw | 549 | 52.3% | -0.0380 | -0.2050 | 5 | 1 |
| eveningStar | conf | 249 | 53.8% | -0.0179 | -0.2064 | 7 | 0 |
| dragonflyDoji | conf | 20 | 55.0% | -0.0030 | -0.2089 | 0 | 0 |
| piercingLine | conf | 241 | 52.7% | -0.0438 | -0.2392 | 1 | 0 |
| dragonflyDoji | raw | 131 | 54.2% | -0.0260 | -0.2460 | 0 | 0 |
| eveningStar | raw | 553 | 50.3% | -0.0826 | -0.2587 | 16 | 0 |
| piercingLine | raw | 650 | 52.3% | -0.0581 | -0.2666 | 4 | 0 |
| marubozuBearish | conf | 84 | 45.2% | -0.1611 | -0.2927 | 6 | 0 |
| bearishEngulfing | raw | 1665 | 48.3% | -0.1221 | -0.2978 | 41 | 0 |
| bearishEngulfing | conf | 739 | 47.4% | -0.1414 | -0.3188 | 11 | 0 |
| hammer | raw | 482 | 51.2% | -0.0914 | -0.3239 | 4 | 1 |
| tweezersBottom | raw | 645 | 52.9% | -0.0702 | -0.3253 | 4 | 0 |
| bullishHarami | raw | 1615 | 52.1% | -0.0805 | -0.3269 | 6 | 2 |
| bullishHarami | conf | 526 | 49.6% | -0.1161 | -0.3332 | 0 | 0 |
| shootingStar | raw | 400 | 49.3% | -0.1367 | -0.3802 | 4 | 0 |
| tweezersBottom | conf | 214 | 48.1% | -0.1534 | -0.3856 | 0 | 0 |
| longLeggedDoji | conf | 152 | 53.9% | -0.0820 | -0.4039 | 1 | 0 |
| bearishHarami | conf | 506 | 48.6% | -0.1541 | -0.4069 | 5 | 0 |
| hammer | conf | 69 | 46.4% | -0.1844 | -0.4082 | 0 | 0 |
| darkCloudCover | raw | 611 | 45.8% | -0.1919 | -0.4088 | 4 | 1 |
| bearishHarami | raw | 1718 | 49.1% | -0.1521 | -0.4212 | 10 | 2 |
| darkCloudCover | conf | 213 | 44.1% | -0.2201 | -0.4255 | 2 | 0 |
| tweezersTop | raw | 601 | 48.8% | -0.1605 | -0.4317 | 1 | 0 |
| tweezersTop | conf | 224 | 46.9% | -0.1879 | -0.4386 | 0 | 0 |
| gravestoneDoji | raw | 101 | 44.5% | -0.2189 | -0.4389 | 1 | 0 |
| longLeggedDoji | raw | 1094 | 48.2% | -0.2013 | -0.5309 | 3 | 0 |
| invertedHammer | conf | 56 | 41.1% | -0.3106 | -0.5746 | 0 | 0 |
| invertedHammer | raw | 296 | 47.0% | -0.2706 | -0.6901 | 2 | 1 |
| shootingStar | conf | 33 | 30.3% | -0.5183 | -0.7671 | 1 | 0 |
| hangingMan | conf | 77 | 39.0% | -0.4094 | -0.7867 | 0 | 0 |
| hangingMan | raw | 464 | 43.1% | -0.3802 | -0.8648 | 0 | 0 |
| gravestoneDoji | conf | 9 | 22.2% | -0.6781 | -0.9231 | 1 | 0 |

## UK100 · 1D — 3534 bars (2013-01-02 → 2026-12-24, yahoo-^FTSE) · 3497 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeBlackCrows | conf | 2 | 100.0% | 0.9678 | 0.9035 | 1 | 0 |
| threeWhiteSoldiers | conf | 11 | 72.7% | 0.4156 | 0.3377 | 3 | 1 |
| gravestoneDoji | conf | 4 | 75.0% | 0.3848 | 0.1544 | 0 | 0 |
| eveningStar | conf | 44 | 59.1% | 0.1021 | -0.0573 | 0 | 0 |
| piercingLine | conf | 75 | 60.0% | 0.1090 | -0.0731 | 0 | 0 |
| hammer | conf | 15 | 60.0% | 0.1055 | -0.0835 | 0 | 0 |
| piercingLine | raw | 168 | 59.5% | 0.0925 | -0.1034 | 0 | 1 |
| marubozuBullish | raw | 182 | 52.8% | 0.0010 | -0.1068 | 8 | 1 |
| eveningStar | raw | 96 | 54.2% | -0.0007 | -0.1687 | 0 | 0 |
| threeWhiteSoldiers | raw | 45 | 46.7% | -0.1045 | -0.1802 | 11 | 1 |
| shootingStar | conf | 12 | 58.3% | 0.0457 | -0.1962 | 0 | 0 |
| marubozuBearish | conf | 45 | 48.9% | -0.0884 | -0.2207 | 3 | 0 |
| dragonflyDoji | raw | 22 | 54.5% | -0.0162 | -0.2304 | 0 | 0 |
| marubozuBearish | raw | 131 | 45.8% | -0.1379 | -0.2457 | 7 | 0 |
| bullishHarami | conf | 145 | 53.8% | -0.0315 | -0.2462 | 1 | 0 |
| bullishEngulfing | raw | 429 | 48.3% | -0.1095 | -0.2587 | 7 | 2 |
| darkCloudCover | conf | 53 | 50.9% | -0.0806 | -0.2795 | 0 | 0 |
| bullishHarami | raw | 408 | 54.7% | -0.0311 | -0.2797 | 1 | 1 |
| morningStar | raw | 91 | 47.3% | -0.1340 | -0.2922 | 1 | 0 |
| marubozuBullish | conf | 90 | 43.3% | -0.1894 | -0.3014 | 2 | 0 |
| threeBlackCrows | raw | 26 | 38.5% | -0.2591 | -0.3159 | 8 | 0 |
| hammer | raw | 98 | 50.0% | -0.1059 | -0.3177 | 0 | 0 |
| dragonflyDoji | conf | 2 | 50.0% | -0.1081 | -0.3242 | 0 | 0 |
| bearishEngulfing | raw | 402 | 45.3% | -0.1802 | -0.3516 | 3 | 1 |
| bearishEngulfing | conf | 168 | 44.0% | -0.1986 | -0.3576 | 1 | 0 |
| morningStar | conf | 46 | 43.5% | -0.2132 | -0.3786 | 0 | 0 |
| tweezersTop | raw | 107 | 53.3% | -0.0882 | -0.3954 | 0 | 1 |
| bearishHarami | conf | 131 | 47.3% | -0.1687 | -0.3992 | 0 | 0 |
| hangingMan | conf | 22 | 54.5% | -0.0743 | -0.4047 | 0 | 0 |
| tweezersTop | conf | 34 | 44.1% | -0.2238 | -0.4362 | 0 | 0 |
| darkCloudCover | raw | 166 | 45.8% | -0.2038 | -0.4429 | 0 | 2 |
| bullishEngulfing | conf | 237 | 38.4% | -0.3068 | -0.4563 | 3 | 0 |
| bearishHarami | raw | 439 | 49.0% | -0.1699 | -0.4688 | 0 | 2 |
| tweezersBottom | conf | 37 | 43.2% | -0.2518 | -0.4850 | 0 | 0 |
| longLeggedDoji | raw | 174 | 51.1% | -0.1528 | -0.5044 | 0 | 0 |
| tweezersBottom | raw | 103 | 47.6% | -0.2014 | -0.5071 | 0 | 0 |
| shootingStar | raw | 100 | 41.0% | -0.3226 | -0.6077 | 0 | 1 |
| longLeggedDoji | conf | 27 | 37.0% | -0.4119 | -0.7172 | 0 | 0 |
| invertedHammer | raw | 102 | 45.1% | -0.3290 | -0.7910 | 0 | 0 |
| invertedHammer | conf | 19 | 31.6% | -0.5217 | -0.8282 | 0 | 0 |
| gravestoneDoji | raw | 28 | 25.0% | -0.6321 | -0.8962 | 0 | 0 |
| hangingMan | raw | 119 | 44.5% | -0.3968 | -0.9718 | 0 | 2 |

## UKOIL · 1D — 3507 bars (2013-01-02 → 2026-12-24, yahoo-BZ=F) · 1780 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| piercingLine | conf | 25 | 60.0% | 0.1152 | -0.0544 | 0 | 0 |
| darkCloudCover | raw | 74 | 60.8% | 0.1209 | -0.0698 | 0 | 0 |
| marubozuBearish | raw | 41 | 53.7% | 0.0254 | -0.0701 | 0 | 0 |
| threeBlackCrows | raw | 8 | 50.0% | -0.0344 | -0.1031 | 2 | 0 |
| marubozuBullish | raw | 49 | 51.0% | -0.0286 | -0.1266 | 2 | 0 |
| bullishEngulfing | conf | 73 | 53.4% | 0.0004 | -0.1358 | 1 | 0 |
| tweezersBottom | conf | 25 | 56.0% | 0.0333 | -0.1401 | 0 | 0 |
| piercingLine | raw | 62 | 56.5% | 0.0391 | -0.1408 | 0 | 0 |
| marubozuBullish | conf | 24 | 50.0% | -0.0506 | -0.1518 | 1 | 0 |
| bullishEngulfing | raw | 166 | 52.4% | -0.0206 | -0.1581 | 1 | 0 |
| longLeggedDoji | conf | 22 | 59.1% | 0.0586 | -0.1880 | 0 | 0 |
| bearishHarami | conf | 50 | 54.0% | -0.0126 | -0.1978 | 0 | 0 |
| darkCloudCover | conf | 24 | 54.2% | -0.0104 | -0.1979 | 0 | 0 |
| bearishEngulfing | conf | 74 | 50.0% | -0.0735 | -0.2205 | 0 | 0 |
| threeWhiteSoldiers | raw | 18 | 44.4% | -0.1484 | -0.2230 | 2 | 0 |
| bullishHarami | conf | 76 | 51.3% | -0.0632 | -0.2422 | 0 | 0 |
| marubozuBearish | conf | 15 | 46.7% | -0.1283 | -0.2516 | 0 | 0 |
| gravestoneDoji | raw | 13 | 53.8% | -0.0337 | -0.2548 | 0 | 0 |
| tweezersTop | conf | 24 | 50.0% | -0.0879 | -0.2637 | 0 | 0 |
| eveningStar | conf | 42 | 47.6% | -0.1207 | -0.2667 | 0 | 0 |
| bearishEngulfing | raw | 158 | 46.8% | -0.1400 | -0.2934 | 4 | 0 |
| tweezersTop | raw | 82 | 53.7% | -0.0532 | -0.3058 | 0 | 0 |
| morningStar | raw | 95 | 45.3% | -0.1669 | -0.3112 | 0 | 0 |
| bullishHarami | raw | 203 | 49.3% | -0.1239 | -0.3420 | 0 | 1 |
| bearishHarami | raw | 166 | 51.2% | -0.0989 | -0.3448 | 0 | 0 |
| hammer | raw | 61 | 49.2% | -0.1286 | -0.3531 | 0 | 1 |
| eveningStar | raw | 92 | 41.3% | -0.2496 | -0.4008 | 1 | 0 |
| morningStar | conf | 46 | 39.1% | -0.2860 | -0.4232 | 0 | 0 |
| invertedHammer | conf | 7 | 42.9% | -0.2441 | -0.4466 | 0 | 0 |
| shootingStar | raw | 48 | 43.8% | -0.2465 | -0.4896 | 0 | 0 |
| tweezersBottom | raw | 77 | 41.6% | -0.2800 | -0.5023 | 0 | 0 |
| invertedHammer | raw | 48 | 52.1% | -0.1574 | -0.5556 | 0 | 0 |
| dragonflyDoji | raw | 19 | 36.8% | -0.3663 | -0.5725 | 0 | 0 |
| longLeggedDoji | raw | 218 | 44.0% | -0.2749 | -0.5862 | 0 | 0 |
| dragonflyDoji | conf | 3 | 33.3% | -0.4339 | -0.6351 | 0 | 0 |
| shootingStar | conf | 3 | 33.3% | -0.4355 | -0.6399 | 0 | 0 |
| threeBlackCrows | conf | 5 | 20.0% | -0.6326 | -0.6978 | 1 | 0 |
| hangingMan | raw | 66 | 47.0% | -0.3065 | -0.7984 | 0 | 2 |
| hangingMan | conf | 9 | 22.2% | -0.6750 | -0.9138 | 0 | 0 |
| hammer | conf | 6 | 16.7% | -0.7739 | -0.9882 | 0 | 0 |
| threeWhiteSoldiers | conf | 5 | 0.0% | -1.0519 | -1.1558 | 0 | 0 |

## UNIUSDT · 4H — 13746 bars (2020-09-17 → 2026-12-25, binance-spot) · 9718 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeBlackCrows | conf | 7 | 100.0% | 0.9650 | 0.8951 | 1 | 0 |
| threeWhiteSoldiers | conf | 7 | 85.7% | 0.6734 | 0.5916 | 0 | 0 |
| threeWhiteSoldiers | raw | 37 | 62.2% | 0.2110 | 0.1464 | 8 | 0 |
| threeBlackCrows | raw | 24 | 58.3% | 0.1321 | 0.0630 | 6 | 0 |
| marubozuBullish | raw | 168 | 55.4% | 0.0563 | -0.0455 | 9 | 1 |
| marubozuBearish | raw | 122 | 51.6% | -0.0197 | -0.1248 | 3 | 1 |
| bullishEngulfing | conf | 435 | 54.0% | 0.0053 | -0.1449 | 2 | 1 |
| darkCloudCover | conf | 172 | 54.6% | -0.0048 | -0.2004 | 2 | 0 |
| hangingMan | conf | 72 | 59.7% | 0.0585 | -0.2135 | 0 | 0 |
| piercingLine | conf | 140 | 52.1% | -0.0448 | -0.2201 | 1 | 0 |
| marubozuBullish | conf | 62 | 46.8% | -0.1218 | -0.2363 | 2 | 0 |
| bullishEngulfing | raw | 1108 | 49.5% | -0.0866 | -0.2382 | 19 | 2 |
| darkCloudCover | raw | 469 | 52.9% | -0.0417 | -0.2401 | 6 | 1 |
| bearishEngulfing | raw | 1172 | 49.7% | -0.0849 | -0.2409 | 24 | 1 |
| gravestoneDoji | raw | 62 | 53.2% | -0.0408 | -0.2514 | 0 | 1 |
| bearishHarami | conf | 342 | 53.2% | -0.0449 | -0.2634 | 4 | 0 |
| shootingStar | raw | 302 | 53.0% | -0.0514 | -0.2733 | 0 | 1 |
| tweezersBottom | conf | 151 | 51.7% | -0.0696 | -0.2750 | 1 | 1 |
| eveningStar | raw | 342 | 47.7% | -0.1251 | -0.2816 | 6 | 0 |
| morningStar | conf | 149 | 47.0% | -0.1387 | -0.2953 | 0 | 0 |
| piercingLine | raw | 443 | 49.7% | -0.1052 | -0.3019 | 4 | 0 |
| bearishHarami | raw | 1065 | 51.9% | -0.0769 | -0.3078 | 11 | 1 |
| morningStar | raw | 344 | 46.2% | -0.1539 | -0.3106 | 1 | 0 |
| bearishEngulfing | conf | 496 | 46.2% | -0.1572 | -0.3183 | 3 | 0 |
| bullishHarami | conf | 336 | 48.5% | -0.1283 | -0.3252 | 1 | 0 |
| tweezersTop | raw | 479 | 51.8% | -0.0863 | -0.3299 | 2 | 0 |
| marubozuBearish | conf | 48 | 41.7% | -0.2242 | -0.3394 | 0 | 0 |
| dragonflyDoji | raw | 83 | 48.2% | -0.1449 | -0.3623 | 0 | 0 |
| tweezersTop | conf | 186 | 48.9% | -0.1388 | -0.3733 | 0 | 0 |
| tweezersBottom | raw | 442 | 48.4% | -0.1493 | -0.3846 | 4 | 2 |
| eveningStar | conf | 166 | 42.8% | -0.2256 | -0.3876 | 2 | 0 |
| bullishHarami | raw | 1125 | 47.9% | -0.1593 | -0.3945 | 5 | 0 |
| hammer | raw | 352 | 46.0% | -0.1911 | -0.4142 | 1 | 0 |
| hammer | conf | 36 | 41.7% | -0.2620 | -0.4527 | 0 | 0 |
| longLeggedDoji | conf | 119 | 47.1% | -0.2000 | -0.4824 | 0 | 0 |
| longLeggedDoji | raw | 898 | 47.3% | -0.2039 | -0.5048 | 2 | 1 |
| hangingMan | raw | 271 | 52.8% | -0.1480 | -0.5548 | 0 | 0 |
| shootingStar | conf | 36 | 36.1% | -0.3795 | -0.5829 | 0 | 0 |
| invertedHammer | conf | 59 | 40.7% | -0.3226 | -0.5949 | 0 | 0 |
| dragonflyDoji | conf | 6 | 33.3% | -0.4315 | -0.6280 | 0 | 0 |
| gravestoneDoji | conf | 6 | 33.3% | -0.4363 | -0.6423 | 0 | 0 |
| invertedHammer | raw | 286 | 43.7% | -0.3232 | -0.7178 | 0 | 1 |

## US30 · 1D — 3517 bars (2013-01-02 → 2026-12-24, yahoo-^DJI) · 2032 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| dragonflyDoji | conf | 2 | 100.0% | 0.8648 | 0.5943 | 0 | 0 |
| threeBlackCrows | conf | 6 | 66.7% | 0.3021 | 0.2395 | 0 | 0 |
| threeWhiteSoldiers | raw | 46 | 56.5% | 0.0922 | 0.0157 | 3 | 1 |
| tweezersBottom | conf | 17 | 64.7% | 0.1978 | 0.0051 | 0 | 0 |
| tweezersTop | conf | 14 | 71.4% | 0.2858 | 0.0003 | 0 | 0 |
| marubozuBullish | raw | 204 | 57.4% | 0.0965 | -0.0045 | 7 | 1 |
| marubozuBullish | conf | 94 | 54.3% | 0.0304 | -0.0789 | 3 | 1 |
| threeBlackCrows | raw | 14 | 50.0% | -0.0297 | -0.0890 | 1 | 0 |
| morningStar | raw | 90 | 54.4% | 0.0180 | -0.1237 | 0 | 0 |
| hammer | conf | 13 | 61.5% | 0.1074 | -0.1395 | 0 | 0 |
| hangingMan | conf | 25 | 64.0% | 0.1346 | -0.1562 | 0 | 0 |
| bullishEngulfing | conf | 71 | 52.1% | -0.0329 | -0.1832 | 0 | 0 |
| bullishEngulfing | raw | 136 | 51.5% | -0.0431 | -0.1881 | 0 | 2 |
| tweezersBottom | raw | 49 | 57.1% | 0.0272 | -0.2041 | 0 | 0 |
| piercingLine | conf | 19 | 52.6% | -0.0352 | -0.2110 | 0 | 0 |
| morningStar | conf | 44 | 50.0% | -0.0703 | -0.2110 | 0 | 0 |
| piercingLine | raw | 54 | 51.8% | -0.0515 | -0.2287 | 0 | 0 |
| bearishEngulfing | conf | 38 | 47.4% | -0.1264 | -0.2738 | 1 | 0 |
| bearishHarami | conf | 43 | 53.5% | -0.0491 | -0.2867 | 0 | 0 |
| bullishHarami | conf | 67 | 50.7% | -0.0871 | -0.2913 | 0 | 0 |
| bullishHarami | raw | 189 | 51.8% | -0.0739 | -0.2958 | 1 | 0 |
| tweezersTop | raw | 83 | 59.0% | 0.0157 | -0.3142 | 0 | 0 |
| bearishEngulfing | raw | 128 | 45.3% | -0.1828 | -0.3608 | 2 | 1 |
| darkCloudCover | conf | 11 | 45.5% | -0.1824 | -0.3653 | 0 | 0 |
| eveningStar | raw | 85 | 43.5% | -0.2153 | -0.3872 | 1 | 0 |
| marubozuBearish | conf | 38 | 36.8% | -0.3144 | -0.4170 | 0 | 0 |
| eveningStar | conf | 44 | 40.9% | -0.2625 | -0.4239 | 0 | 0 |
| hammer | raw | 89 | 44.9% | -0.2155 | -0.4443 | 0 | 0 |
| invertedHammer | conf | 9 | 44.4% | -0.2268 | -0.4582 | 0 | 0 |
| gravestoneDoji | raw | 20 | 50.0% | -0.1542 | -0.4626 | 0 | 0 |
| longLeggedDoji | conf | 28 | 46.4% | -0.2073 | -0.4789 | 0 | 0 |
| marubozuBearish | raw | 112 | 32.1% | -0.4110 | -0.5187 | 2 | 0 |
| bearishHarami | raw | 189 | 50.3% | -0.1695 | -0.5190 | 0 | 1 |
| dragonflyDoji | raw | 23 | 39.1% | -0.3303 | -0.5561 | 0 | 0 |
| shootingStar | raw | 76 | 46.1% | -0.2404 | -0.5634 | 0 | 0 |
| threeWhiteSoldiers | conf | 15 | 26.7% | -0.5044 | -0.5797 | 1 | 0 |
| darkCloudCover | raw | 68 | 35.3% | -0.4203 | -0.6727 | 0 | 1 |
| shootingStar | conf | 3 | 33.3% | -0.4503 | -0.6843 | 0 | 0 |
| longLeggedDoji | raw | 188 | 43.6% | -0.3171 | -0.6959 | 0 | 0 |
| invertedHammer | raw | 49 | 49.0% | -0.2591 | -0.7363 | 0 | 0 |
| hangingMan | raw | 115 | 53.0% | -0.2444 | -0.8551 | 0 | 1 |

## USDCAD · 1D — 3639 bars (2013-01-01 → 2026-12-24, yahoo-USDCAD=X) · 3055 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| morningStar | conf | 5 | 100.0% | 0.9116 | 0.7348 | 1 | 0 |
| bullishHarami | conf | 1 | 100.0% | 0.8916 | 0.6748 | 0 | 0 |
| bullishEngulfing | raw | 4 | 100.0% | 0.8897 | 0.6690 | 0 | 0 |
| bullishEngulfing | conf | 2 | 100.0% | 0.8812 | 0.6437 | 0 | 0 |
| bearishEngulfing | conf | 1 | 100.0% | 0.8791 | 0.6372 | 0 | 0 |
| invertedHammer | conf | 58 | 77.6% | 0.4173 | 0.1484 | 0 | 0 |
| morningStar | raw | 33 | 69.7% | 0.3071 | 0.1335 | 3 | 0 |
| hangingMan | conf | 53 | 67.9% | 0.2254 | -0.0406 | 1 | 0 |
| bearishEngulfing | raw | 3 | 66.7% | 0.1729 | -0.1480 | 0 | 0 |
| invertedHammer | raw | 230 | 77.0% | 0.2860 | -0.2204 | 0 | 2 |
| eveningStar | conf | 10 | 50.0% | -0.0791 | -0.2374 | 0 | 0 |
| eveningStar | raw | 34 | 47.1% | -0.1473 | -0.3243 | 0 | 0 |
| hangingMan | raw | 233 | 74.3% | 0.2065 | -0.3504 | 1 | 0 |
| bullishHarami | raw | 2 | 50.0% | -0.1510 | -0.4529 | 0 | 0 |
| longLeggedDoji | conf | 222 | 46.9% | -0.1939 | -0.4554 | 1 | 0 |
| longLeggedDoji | raw | 1232 | 48.6% | -0.2227 | -0.6130 | 3 | 7 |
| shootingStar | conf | 37 | 32.4% | -0.4624 | -0.6846 | 0 | 0 |
| gravestoneDoji | conf | 50 | 30.0% | -0.5115 | -0.7346 | 0 | 0 |
| dragonflyDoji | conf | 55 | 29.1% | -0.5251 | -0.7390 | 0 | 0 |
| hammer | conf | 37 | 27.0% | -0.5710 | -0.7942 | 0 | 0 |
| tweezersTop | raw | 15 | 33.3% | -0.4986 | -0.8290 | 0 | 0 |
| dragonflyDoji | raw | 319 | 27.0% | -0.5908 | -0.8508 | 1 | 2 |
| tweezersBottom | raw | 17 | 29.4% | -0.5612 | -0.8601 | 0 | 0 |
| hammer | raw | 230 | 26.1% | -0.6106 | -0.8754 | 1 | 2 |
| shootingStar | raw | 281 | 24.6% | -0.6386 | -0.8980 | 0 | 0 |
| gravestoneDoji | raw | 394 | 23.4% | -0.6612 | -0.9177 | 0 | 1 |
| tweezersBottom | conf | 4 | 25.0% | -0.6832 | -1.0496 | 0 | 0 |
| darkCloudCover | raw | 1 | 0.0% | -1.0834 | -1.2502 | 0 | 0 |
| darkCloudCover | conf | 1 | 0.0% | -1.0834 | -1.2502 | 0 | 0 |
| bearishHarami | raw | 3 | 33.3% | -0.6867 | -1.3936 | 0 | 0 |
| tweezersTop | conf | 5 | 0.0% | -1.1770 | -1.5310 | 0 | 0 |
| bearishHarami | conf | 1 | 0.0% | -1.1861 | -1.5583 | 0 | 0 |
| piercingLine | raw | 1 | 0.0% | -1.4145 | -2.2434 | 0 | 0 |

## USDCHF · 1D — 3639 bars (2013-01-01 → 2026-12-24, yahoo-USDCHF=X) · 2915 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bearishEngulfing | conf | 1 | 100.0% | 0.8799 | 0.6396 | 0 | 0 |
| bearishEngulfing | raw | 4 | 100.0% | 0.8497 | 0.5490 | 0 | 0 |
| bearishHarami | conf | 1 | 100.0% | 0.8256 | 0.4767 | 0 | 0 |
| invertedHammer | conf | 49 | 81.6% | 0.4989 | 0.2312 | 0 | 0 |
| bullishHarami | conf | 4 | 75.0% | 0.3850 | 0.1549 | 0 | 0 |
| eveningStar | conf | 3 | 66.7% | 0.2600 | 0.1133 | 0 | 0 |
| piercingLine | raw | 3 | 66.7% | 0.2343 | 0.0362 | 0 | 0 |
| hangingMan | conf | 59 | 72.9% | 0.3150 | 0.0296 | 0 | 0 |
| invertedHammer | raw | 236 | 81.8% | 0.3703 | -0.1604 | 0 | 1 |
| bullishEngulfing | raw | 2 | 50.0% | -0.0624 | -0.1873 | 0 | 0 |
| bullishHarami | raw | 7 | 57.1% | 0.0254 | -0.2096 | 0 | 0 |
| tweezersTop | conf | 3 | 66.7% | 0.1388 | -0.2504 | 0 | 0 |
| morningStar | raw | 26 | 50.0% | -0.1051 | -0.3153 | 0 | 0 |
| bearishHarami | raw | 3 | 66.7% | 0.1043 | -0.3537 | 0 | 0 |
| longLeggedDoji | conf | 208 | 49.0% | -0.1415 | -0.3861 | 1 | 0 |
| hangingMan | raw | 233 | 74.3% | 0.1835 | -0.4194 | 0 | 0 |
| eveningStar | raw | 23 | 43.5% | -0.2298 | -0.4284 | 0 | 0 |
| morningStar | conf | 5 | 40.0% | -0.2970 | -0.4910 | 0 | 0 |
| longLeggedDoji | raw | 1117 | 48.3% | -0.2181 | -0.5880 | 4 | 4 |
| tweezersBottom | conf | 5 | 40.0% | -0.3332 | -0.5996 | 0 | 0 |
| gravestoneDoji | conf | 79 | 32.9% | -0.4460 | -0.6545 | 0 | 0 |
| hammer | conf | 38 | 31.6% | -0.4658 | -0.6605 | 0 | 0 |
| shootingStar | conf | 50 | 30.0% | -0.4954 | -0.6861 | 0 | 0 |
| dragonflyDoji | conf | 57 | 29.8% | -0.4995 | -0.6915 | 0 | 0 |
| hammer | raw | 222 | 28.4% | -0.5494 | -0.7834 | 2 | 2 |
| dragonflyDoji | raw | 322 | 27.0% | -0.5747 | -0.8048 | 2 | 2 |
| tweezersTop | raw | 20 | 30.0% | -0.5521 | -0.8563 | 0 | 0 |
| shootingStar | raw | 267 | 25.8% | -0.6091 | -0.8609 | 1 | 1 |
| gravestoneDoji | raw | 392 | 24.5% | -0.6397 | -0.8988 | 1 | 1 |
| tweezersBottom | raw | 17 | 29.4% | -0.5748 | -0.9010 | 0 | 0 |
| piercingLine | conf | 1 | 0.0% | -1.0497 | -1.1491 | 0 | 0 |
| bullishEngulfing | conf | 1 | 0.0% | -1.0635 | -1.1906 | 0 | 0 |

## USDHKD · 1D — 3639 bars (2013-01-01 → 2026-12-24, yahoo-USDHKD=X) · 2560 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bullishHarami | conf | 5 | 80.0% | 0.0129 | -1.1612 | 0 | 0 |
| bullishHarami | raw | 8 | 62.5% | -0.3818 | -1.6455 | 0 | 0 |
| invertedHammer | conf | 58 | 93.1% | 0.0103 | -1.6934 | 0 | 0 |
| dragonflyDoji | raw | 178 | 19.1% | -1.0078 | -1.7873 | 7 | 1 |
| morningStar | raw | 28 | 53.6% | -0.5522 | -1.7993 | 0 | 0 |
| hangingMan | conf | 52 | 75.0% | -0.2673 | -1.8020 | 2 | 0 |
| hammer | raw | 104 | 26.9% | -0.9443 | -1.9097 | 4 | 1 |
| eveningStar | raw | 26 | 26.9% | -0.9591 | -1.9541 | 1 | 0 |
| morningStar | conf | 13 | 84.6% | -0.2007 | -1.9868 | 0 | 0 |
| shootingStar | conf | 29 | 27.6% | -0.9858 | -2.0609 | 2 | 0 |
| eveningStar | conf | 10 | 30.0% | -0.9610 | -2.0829 | 1 | 0 |
| tweezersTop | raw | 25 | 48.0% | -0.7261 | -2.0984 | 0 | 0 |
| hammer | conf | 24 | 25.0% | -1.0455 | -2.1364 | 0 | 0 |
| bearishEngulfing | raw | 12 | 50.0% | -0.7137 | -2.1411 | 1 | 0 |
| dragonflyDoji | conf | 33 | 15.2% | -1.1801 | -2.1465 | 0 | 0 |
| shootingStar | raw | 213 | 18.8% | -1.1711 | -2.2645 | 2 | 3 |
| bullishEngulfing | raw | 15 | 73.3% | -0.4652 | -2.3290 | 0 | 0 |
| gravestoneDoji | raw | 289 | 20.1% | -1.1948 | -2.3871 | 2 | 3 |
| bullishEngulfing | conf | 10 | 80.0% | -0.4007 | -2.4020 | 0 | 0 |
| invertedHammer | raw | 199 | 86.9% | -0.3226 | -2.4452 | 1 | 1 |
| bearishEngulfing | conf | 5 | 40.0% | -0.9850 | -2.5549 | 1 | 0 |
| marubozuBullish | conf | 1 | 100.0% | -0.2041 | -2.6123 | 0 | 0 |
| longLeggedDoji | conf | 285 | 48.8% | -0.8874 | -2.6131 | 3 | 0 |
| longLeggedDoji | raw | 1169 | 51.7% | -0.8612 | -2.6502 | 14 | 4 |
| gravestoneDoji | conf | 50 | 32.0% | -1.1608 | -2.7623 | 2 | 0 |
| tweezersBottom | conf | 22 | 63.6% | -0.7469 | -2.7861 | 0 | 0 |
| piercingLine | conf | 3 | 33.3% | -1.1667 | -2.8335 | 0 | 0 |
| tweezersBottom | raw | 34 | 67.7% | -0.7292 | -2.8935 | 2 | 0 |
| darkCloudCover | conf | 3 | 33.3% | -1.2084 | -2.9584 | 0 | 0 |
| darkCloudCover | raw | 7 | 14.3% | -1.4769 | -3.0020 | 0 | 0 |
| tweezersTop | conf | 7 | 28.6% | -1.2952 | -3.0284 | 0 | 0 |
| hangingMan | raw | 174 | 74.7% | -0.7092 | -3.1162 | 3 | 0 |
| bearishHarami | conf | 6 | 0.0% | -1.7104 | -3.1312 | 0 | 0 |
| piercingLine | raw | 7 | 28.6% | -1.3951 | -3.3282 | 0 | 0 |
| bearishHarami | raw | 20 | 20.0% | -1.5219 | -3.3658 | 0 | 0 |
| marubozuBullish | raw | 2 | 100.0% | -0.4876 | -3.4628 | 0 | 0 |

## USDJPY · 1D — 3639 bars (2013-01-01 → 2026-12-24, yahoo-USDJPY=X) · 3116 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| piercingLine | conf | 1 | 100.0% | 0.9406 | 0.8219 | 0 | 0 |
| bullishHarami | conf | 1 | 100.0% | 0.9071 | 0.7212 | 0 | 0 |
| piercingLine | raw | 2 | 100.0% | 0.9028 | 0.7083 | 0 | 0 |
| bearishEngulfing | conf | 1 | 100.0% | 0.7443 | 0.2329 | 0 | 0 |
| hangingMan | conf | 78 | 83.3% | 0.5187 | 0.2228 | 0 | 0 |
| invertedHammer | conf | 75 | 74.7% | 0.3648 | 0.1078 | 0 | 0 |
| bearishEngulfing | raw | 4 | 75.0% | 0.2828 | -0.1516 | 0 | 0 |
| invertedHammer | raw | 277 | 78.3% | 0.3173 | -0.1818 | 0 | 1 |
| bullishEngulfing | conf | 3 | 66.7% | 0.1273 | -0.2847 | 0 | 0 |
| morningStar | raw | 51 | 49.0% | -0.1150 | -0.3057 | 1 | 0 |
| bullishEngulfing | raw | 7 | 57.1% | -0.0200 | -0.3456 | 0 | 0 |
| morningStar | conf | 18 | 44.4% | -0.2024 | -0.3849 | 1 | 0 |
| longLeggedDoji | conf | 200 | 49.5% | -0.1369 | -0.3906 | 2 | 0 |
| hangingMan | raw | 314 | 78.7% | 0.2495 | -0.3980 | 0 | 3 |
| tweezersTop | raw | 22 | 54.5% | -0.1015 | -0.4865 | 0 | 0 |
| shootingStar | conf | 54 | 40.7% | -0.2870 | -0.4905 | 0 | 0 |
| eveningStar | conf | 8 | 37.5% | -0.3443 | -0.5330 | 0 | 0 |
| bullishHarami | raw | 2 | 50.0% | -0.1839 | -0.5517 | 0 | 0 |
| tweezersBottom | conf | 9 | 44.4% | -0.2592 | -0.5555 | 0 | 0 |
| eveningStar | raw | 24 | 37.5% | -0.3524 | -0.5573 | 1 | 2 |
| longLeggedDoji | raw | 1020 | 48.2% | -0.2247 | -0.6036 | 4 | 5 |
| dragonflyDoji | conf | 77 | 33.8% | -0.4256 | -0.6273 | 0 | 0 |
| gravestoneDoji | conf | 68 | 33.8% | -0.4273 | -0.6347 | 0 | 0 |
| tweezersBottom | raw | 20 | 40.0% | -0.3531 | -0.6594 | 0 | 0 |
| hammer | conf | 62 | 32.3% | -0.4595 | -0.6688 | 0 | 0 |
| hammer | raw | 281 | 31.0% | -0.4943 | -0.7213 | 1 | 0 |
| tweezersTop | conf | 6 | 33.3% | -0.4659 | -0.7309 | 0 | 0 |
| dragonflyDoji | raw | 373 | 29.5% | -0.5218 | -0.7449 | 1 | 0 |
| shootingStar | raw | 294 | 26.9% | -0.5962 | -0.8633 | 0 | 0 |
| gravestoneDoji | raw | 402 | 23.9% | -0.6531 | -0.9144 | 0 | 0 |
| bearishHarami | conf | 3 | 0.0% | -1.0833 | -1.2498 | 0 | 0 |
| bearishHarami | raw | 4 | 0.0% | -1.0879 | -1.2636 | 0 | 0 |

## USDMXN · 1D — 3642 bars (2013-01-01 → 2026-12-24, yahoo-USDMXN=X) · 2586 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeWhiteSoldiers | conf | 3 | 66.7% | 0.2860 | 0.1914 | 1 | 0 |
| hangingMan | conf | 27 | 74.1% | 0.3602 | 0.1178 | 0 | 0 |
| tweezersBottom | conf | 27 | 70.4% | 0.2953 | 0.0711 | 0 | 0 |
| darkCloudCover | conf | 9 | 66.7% | 0.2394 | 0.0517 | 0 | 0 |
| invertedHammer | conf | 36 | 77.8% | 0.3860 | 0.0468 | 0 | 0 |
| morningStar | conf | 25 | 64.0% | 0.1929 | 0.0188 | 0 | 0 |
| threeWhiteSoldiers | raw | 9 | 55.6% | 0.0726 | -0.0043 | 2 | 0 |
| threeBlackCrows | raw | 4 | 50.0% | -0.0473 | -0.1419 | 0 | 0 |
| piercingLine | raw | 33 | 60.6% | 0.0905 | -0.1526 | 0 | 0 |
| piercingLine | conf | 12 | 58.3% | 0.0529 | -0.1746 | 0 | 0 |
| bearishEngulfing | raw | 102 | 51.0% | -0.0594 | -0.2173 | 0 | 4 |
| tweezersBottom | raw | 70 | 60.0% | 0.0551 | -0.2346 | 0 | 0 |
| hangingMan | raw | 123 | 74.8% | 0.2520 | -0.2357 | 0 | 0 |
| bullishEngulfing | raw | 75 | 52.0% | -0.0552 | -0.2455 | 1 | 1 |
| tweezersTop | raw | 56 | 53.6% | -0.0450 | -0.2780 | 0 | 0 |
| bullishEngulfing | conf | 41 | 48.8% | -0.1133 | -0.2910 | 1 | 0 |
| morningStar | raw | 63 | 49.2% | -0.1080 | -0.2924 | 0 | 1 |
| invertedHammer | raw | 141 | 76.6% | 0.2565 | -0.2942 | 0 | 1 |
| tweezersTop | conf | 19 | 47.4% | -0.1422 | -0.3213 | 0 | 0 |
| bullishHarami | raw | 102 | 54.9% | -0.0427 | -0.3241 | 0 | 2 |
| bearishEngulfing | conf | 44 | 45.5% | -0.1716 | -0.3330 | 0 | 0 |
| bearishHarami | conf | 22 | 45.5% | -0.1962 | -0.4068 | 0 | 0 |
| eveningStar | raw | 59 | 42.4% | -0.2378 | -0.4082 | 0 | 1 |
| longLeggedDoji | conf | 159 | 45.3% | -0.2072 | -0.4329 | 2 | 0 |
| bullishHarami | conf | 40 | 45.0% | -0.2145 | -0.4436 | 0 | 0 |
| bearishHarami | raw | 86 | 43.0% | -0.2713 | -0.5349 | 0 | 0 |
| longLeggedDoji | raw | 799 | 49.4% | -0.1882 | -0.5420 | 3 | 1 |
| gravestoneDoji | conf | 40 | 35.0% | -0.3900 | -0.5700 | 0 | 0 |
| eveningStar | conf | 28 | 32.1% | -0.4319 | -0.5814 | 0 | 0 |
| darkCloudCover | raw | 44 | 34.1% | -0.4213 | -0.6275 | 0 | 0 |
| marubozuBearish | conf | 7 | 28.6% | -0.4951 | -0.6282 | 0 | 0 |
| marubozuBearish | raw | 18 | 27.8% | -0.5100 | -0.6410 | 1 | 1 |
| dragonflyDoji | conf | 33 | 30.3% | -0.4911 | -0.6854 | 1 | 0 |
| shootingStar | raw | 154 | 29.9% | -0.5031 | -0.7040 | 2 | 1 |
| gravestoneDoji | raw | 212 | 28.8% | -0.5199 | -0.7106 | 2 | 1 |
| hammer | raw | 175 | 32.0% | -0.4952 | -0.7656 | 1 | 0 |
| marubozuBullish | raw | 10 | 20.0% | -0.6603 | -0.7808 | 1 | 0 |
| hammer | conf | 28 | 25.0% | -0.5937 | -0.7810 | 1 | 0 |
| shootingStar | conf | 23 | 26.1% | -0.5844 | -0.7967 | 0 | 0 |
| dragonflyDoji | raw | 223 | 27.8% | -0.5749 | -0.8367 | 1 | 0 |
| marubozuBullish | conf | 5 | 0.0% | -1.0679 | -1.2036 | 1 | 0 |

## USDNOK · 1D — 3639 bars (2013-01-01 → 2026-12-24, yahoo-USDNOK=X) · 3016 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| darkCloudCover | raw | 1 | 100.0% | 0.8724 | 0.6172 | 0 | 0 |
| darkCloudCover | conf | 1 | 100.0% | 0.8724 | 0.6172 | 0 | 0 |
| piercingLine | raw | 1 | 100.0% | 0.8578 | 0.5734 | 0 | 0 |
| invertedHammer | conf | 56 | 78.6% | 0.4528 | 0.2155 | 1 | 0 |
| hangingMan | conf | 49 | 73.5% | 0.3421 | 0.0876 | 0 | 0 |
| bearishEngulfing | conf | 3 | 66.7% | 0.2208 | -0.0043 | 0 | 0 |
| eveningStar | raw | 28 | 60.7% | 0.1153 | -0.0827 | 1 | 0 |
| longLeggedDoji | conf | 230 | 57.8% | 0.0431 | -0.1839 | 1 | 0 |
| hangingMan | raw | 221 | 76.0% | 0.2819 | -0.1950 | 1 | 2 |
| invertedHammer | raw | 268 | 78.0% | 0.3050 | -0.2045 | 2 | 2 |
| eveningStar | conf | 10 | 50.0% | -0.0904 | -0.2712 | 0 | 0 |
| bullishEngulfing | raw | 8 | 50.0% | -0.1044 | -0.3132 | 1 | 0 |
| morningStar | conf | 9 | 44.4% | -0.1810 | -0.3207 | 0 | 0 |
| bullishHarami | raw | 6 | 50.0% | -0.1549 | -0.4647 | 0 | 1 |
| bullishEngulfing | conf | 5 | 40.0% | -0.2900 | -0.4701 | 0 | 0 |
| tweezersBottom | raw | 16 | 56.3% | -0.0816 | -0.4949 | 0 | 0 |
| longLeggedDoji | raw | 1198 | 49.5% | -0.1791 | -0.5171 | 4 | 1 |
| morningStar | raw | 33 | 36.4% | -0.3644 | -0.5476 | 1 | 0 |
| bearishHarami | raw | 5 | 40.0% | -0.3187 | -0.5562 | 0 | 0 |
| bearishEngulfing | raw | 6 | 33.3% | -0.4284 | -0.6187 | 0 | 0 |
| shootingStar | conf | 37 | 35.1% | -0.4075 | -0.6280 | 0 | 0 |
| tweezersBottom | conf | 3 | 33.3% | -0.4584 | -0.7086 | 0 | 0 |
| bullishHarami | conf | 3 | 33.3% | -0.4585 | -0.7089 | 0 | 0 |
| dragonflyDoji | conf | 59 | 27.1% | -0.5514 | -0.7388 | 1 | 0 |
| tweezersTop | raw | 27 | 37.0% | -0.4216 | -0.7463 | 0 | 0 |
| hammer | conf | 44 | 27.3% | -0.5522 | -0.7474 | 1 | 0 |
| gravestoneDoji | conf | 54 | 27.8% | -0.5485 | -0.7566 | 0 | 0 |
| dragonflyDoji | raw | 291 | 24.1% | -0.6332 | -0.8617 | 3 | 0 |
| gravestoneDoji | raw | 378 | 23.0% | -0.6493 | -0.8686 | 1 | 2 |
| shootingStar | raw | 279 | 22.6% | -0.6584 | -0.8783 | 1 | 2 |
| hammer | raw | 220 | 23.6% | -0.6453 | -0.8814 | 3 | 0 |
| marubozuBearish | raw | 1 | 0.0% | -1.0185 | -1.0556 | 1 | 0 |
| tweezersTop | conf | 4 | 0.0% | -1.1470 | -1.4410 | 0 | 0 |
| bearishHarami | conf | 1 | 0.0% | -1.1580 | -1.4741 | 0 | 0 |

## USDSEK · 1D — 3639 bars (2013-01-01 → 2026-12-24, yahoo-USDSEK=X) · 2880 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bearishEngulfing | conf | 2 | 100.0% | 0.8825 | 0.6474 | 0 | 0 |
| bearishHarami | conf | 1 | 100.0% | 0.8779 | 0.6338 | 0 | 0 |
| bearishHarami | raw | 3 | 100.0% | 0.8445 | 0.5334 | 0 | 0 |
| invertedHammer | conf | 48 | 85.4% | 0.5848 | 0.3378 | 0 | 0 |
| hangingMan | conf | 42 | 83.3% | 0.5436 | 0.2974 | 0 | 0 |
| eveningStar | conf | 9 | 66.7% | 0.2550 | 0.0983 | 0 | 0 |
| bullishEngulfing | conf | 3 | 66.7% | 0.2469 | 0.0740 | 0 | 0 |
| morningStar | raw | 41 | 63.4% | 0.1839 | 0.0152 | 2 | 0 |
| morningStar | conf | 8 | 62.5% | 0.1568 | -0.0295 | 0 | 0 |
| bullishHarami | raw | 6 | 66.7% | 0.1902 | -0.0962 | 0 | 1 |
| invertedHammer | raw | 231 | 81.0% | 0.3600 | -0.1580 | 1 | 2 |
| bullishHarami | conf | 1 | 100.0% | 0.6120 | -0.1639 | 0 | 0 |
| hangingMan | raw | 234 | 78.6% | 0.3199 | -0.1855 | 0 | 1 |
| eveningStar | raw | 37 | 48.6% | -0.1114 | -0.2801 | 0 | 0 |
| longLeggedDoji | conf | 203 | 50.2% | -0.1098 | -0.3393 | 1 | 0 |
| bearishEngulfing | raw | 6 | 50.0% | -0.1151 | -0.3452 | 0 | 0 |
| tweezersBottom | conf | 6 | 50.0% | -0.1332 | -0.3995 | 0 | 0 |
| bullishEngulfing | raw | 8 | 50.0% | -0.1344 | -0.4031 | 0 | 0 |
| tweezersTop | conf | 7 | 42.9% | -0.2584 | -0.4894 | 0 | 0 |
| tweezersTop | raw | 22 | 40.9% | -0.2981 | -0.5305 | 0 | 0 |
| longLeggedDoji | raw | 1140 | 48.2% | -0.2103 | -0.5572 | 6 | 3 |
| tweezersBottom | raw | 16 | 37.5% | -0.4109 | -0.7328 | 0 | 0 |
| gravestoneDoji | conf | 58 | 25.9% | -0.5800 | -0.7746 | 1 | 0 |
| hammer | raw | 220 | 25.4% | -0.6008 | -0.8207 | 1 | 0 |
| hammer | conf | 40 | 22.5% | -0.6434 | -0.8301 | 0 | 0 |
| dragonflyDoji | raw | 286 | 23.1% | -0.6442 | -0.8556 | 2 | 0 |
| gravestoneDoji | raw | 336 | 22.9% | -0.6507 | -0.8687 | 3 | 2 |
| dragonflyDoji | conf | 51 | 19.6% | -0.6976 | -0.8771 | 0 | 0 |
| shootingStar | raw | 263 | 21.3% | -0.6830 | -0.9008 | 3 | 2 |
| shootingStar | conf | 34 | 17.6% | -0.7433 | -0.9359 | 1 | 0 |
| darkCloudCover | raw | 1 | 0.0% | -1.1018 | -1.3055 | 0 | 0 |
| piercingLine | raw | 1 | 0.0% | -1.2055 | -1.6165 | 0 | 0 |

## USDSGD · 1D — 3639 bars (2013-01-01 → 2026-12-24, yahoo-USDSGD=X) · 2901 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| tweezersBottom | conf | 3 | 100.0% | 0.8746 | 0.6238 | 0 | 0 |
| hangingMan | conf | 58 | 79.3% | 0.4320 | 0.1237 | 0 | 0 |
| invertedHammer | conf | 54 | 75.9% | 0.3693 | 0.0707 | 0 | 0 |
| invertedHammer | raw | 231 | 81.4% | 0.3390 | -0.2385 | 0 | 1 |
| morningStar | raw | 34 | 52.9% | -0.0451 | -0.2530 | 0 | 0 |
| tweezersBottom | raw | 10 | 60.0% | 0.0473 | -0.2582 | 0 | 0 |
| eveningStar | raw | 32 | 53.1% | -0.0493 | -0.2729 | 1 | 0 |
| bullishEngulfing | conf | 2 | 50.0% | -0.1027 | -0.3081 | 0 | 0 |
| hangingMan | raw | 261 | 78.5% | 0.2674 | -0.3396 | 0 | 2 |
| bearishHarami | raw | 9 | 55.6% | -0.0402 | -0.3428 | 0 | 0 |
| bullishHarami | conf | 2 | 50.0% | -0.1227 | -0.3680 | 0 | 0 |
| longLeggedDoji | conf | 191 | 50.3% | -0.1365 | -0.4200 | 1 | 0 |
| morningStar | conf | 7 | 42.9% | -0.2476 | -0.4572 | 0 | 0 |
| bullishEngulfing | raw | 7 | 42.9% | -0.2672 | -0.5160 | 0 | 0 |
| gravestoneDoji | conf | 60 | 40.0% | -0.3116 | -0.5347 | 0 | 0 |
| shootingStar | conf | 45 | 35.6% | -0.4023 | -0.6292 | 0 | 0 |
| bullishHarami | raw | 5 | 40.0% | -0.3466 | -0.6398 | 0 | 0 |
| longLeggedDoji | raw | 1097 | 49.1% | -0.2271 | -0.6467 | 3 | 4 |
| bearishEngulfing | raw | 7 | 28.6% | -0.5541 | -0.8051 | 0 | 0 |
| dragonflyDoji | conf | 55 | 25.4% | -0.5995 | -0.8168 | 0 | 1 |
| bearishHarami | conf | 3 | 33.3% | -0.5013 | -0.8371 | 0 | 0 |
| hammer | conf | 45 | 24.4% | -0.6205 | -0.8392 | 0 | 0 |
| gravestoneDoji | raw | 328 | 24.4% | -0.6431 | -0.9049 | 3 | 2 |
| shootingStar | raw | 251 | 23.1% | -0.6692 | -0.9320 | 3 | 2 |
| hammer | raw | 252 | 24.6% | -0.6505 | -0.9356 | 0 | 1 |
| dragonflyDoji | raw | 335 | 23.0% | -0.6765 | -0.9490 | 0 | 2 |
| tweezersTop | conf | 4 | 25.0% | -0.6499 | -0.9496 | 1 | 0 |
| tweezersTop | raw | 13 | 23.1% | -0.7033 | -1.0329 | 1 | 0 |
| darkCloudCover | raw | 2 | 0.0% | -1.1030 | -1.3091 | 0 | 0 |
| darkCloudCover | conf | 2 | 0.0% | -1.1030 | -1.3091 | 0 | 0 |
| eveningStar | conf | 8 | 0.0% | -1.1175 | -1.3526 | 0 | 0 |
| piercingLine | raw | 2 | 0.0% | -1.1483 | -1.4450 | 0 | 0 |

## USDTRY · 1D — 3639 bars (2013-01-01 → 2026-12-24, yahoo-USDTRY=X) · 2927 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| bullishHarami | conf | 1 | 100.0% | 0.8027 | 0.4081 | 0 | 0 |
| morningStar | raw | 43 | 81.4% | 0.5252 | 0.3197 | 0 | 0 |
| invertedHammer | conf | 55 | 80.0% | 0.4513 | 0.1539 | 0 | 0 |
| hangingMan | conf | 24 | 79.2% | 0.4339 | 0.1350 | 0 | 0 |
| bullishEngulfing | raw | 10 | 70.0% | 0.2981 | 0.0943 | 0 | 0 |
| morningStar | conf | 8 | 62.5% | 0.1540 | -0.0379 | 0 | 0 |
| eveningStar | conf | 7 | 57.1% | 0.0502 | -0.1350 | 1 | 0 |
| invertedHammer | raw | 252 | 81.8% | 0.3674 | -0.1677 | 0 | 1 |
| eveningStar | raw | 31 | 45.2% | -0.1981 | -0.4008 | 3 | 0 |
| dragonflyDoji | conf | 36 | 38.9% | -0.3153 | -0.5014 | 0 | 0 |
| tweezersBottom | raw | 10 | 50.0% | -0.1865 | -0.5594 | 0 | 0 |
| bearishHarami | raw | 7 | 42.9% | -0.2876 | -0.5771 | 0 | 0 |
| hammer | conf | 27 | 33.3% | -0.4278 | -0.6166 | 0 | 0 |
| dragonflyDoji | raw | 177 | 33.9% | -0.4373 | -0.6679 | 2 | 0 |
| bullishHarami | raw | 4 | 50.0% | -0.2239 | -0.6716 | 0 | 0 |
| longLeggedDoji | conf | 199 | 44.2% | -0.3015 | -0.6733 | 0 | 0 |
| tweezersBottom | conf | 3 | 33.3% | -0.4691 | -0.7405 | 0 | 0 |
| hammer | raw | 139 | 26.6% | -0.5848 | -0.8192 | 1 | 0 |
| longLeggedDoji | raw | 1180 | 39.7% | -0.4379 | -0.9001 | 2 | 4 |
| hangingMan | raw | 209 | 63.6% | -0.1211 | -0.9086 | 1 | 0 |
| shootingStar | conf | 34 | 20.6% | -0.7112 | -0.9572 | 0 | 0 |
| shootingStar | raw | 345 | 16.8% | -0.7961 | -1.0609 | 1 | 0 |
| gravestoneDoji | raw | 466 | 15.7% | -0.8187 | -1.0828 | 5 | 0 |
| tweezersTop | raw | 26 | 26.9% | -0.6714 | -1.0911 | 0 | 0 |
| gravestoneDoji | conf | 49 | 12.2% | -0.8885 | -1.1554 | 0 | 0 |
| tweezersTop | conf | 2 | 0.0% | -1.1037 | -1.3110 | 0 | 0 |
| bearishEngulfing | conf | 1 | 0.0% | -1.1302 | -1.3905 | 0 | 0 |
| marubozuBearish | raw | 1 | 0.0% | -1.1422 | -1.4267 | 0 | 0 |
| marubozuBearish | conf | 1 | 0.0% | -1.1422 | -1.4267 | 0 | 0 |
| bearishEngulfing | raw | 6 | 0.0% | -1.2389 | -1.7166 | 0 | 0 |
| bearishHarami | conf | 1 | 0.0% | -1.3317 | -1.9950 | 0 | 0 |
| marubozuBullish | raw | 0 | — | — | — | 1 | 0 |

## USDZAR · 1D — 3638 bars (2013-01-01 → 2026-12-24, yahoo-USDZAR=X) · 2859 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| marubozuBearish | raw | 1 | 100.0% | 0.9219 | 0.7658 | 0 | 0 |
| bearishHarami | conf | 2 | 100.0% | 0.9112 | 0.7337 | 0 | 0 |
| bullishHarami | conf | 3 | 100.0% | 0.7942 | 0.3826 | 0 | 0 |
| invertedHammer | conf | 69 | 82.6% | 0.5233 | 0.2656 | 0 | 0 |
| hangingMan | conf | 42 | 81.0% | 0.5007 | 0.2641 | 0 | 0 |
| bearishHarami | raw | 7 | 71.4% | 0.3380 | 0.1569 | 0 | 0 |
| eveningStar | conf | 12 | 66.7% | 0.2654 | 0.1295 | 0 | 0 |
| bullishHarami | raw | 5 | 80.0% | 0.4202 | 0.0606 | 0 | 0 |
| darkCloudCover | raw | 3 | 66.7% | 0.2219 | -0.0009 | 0 | 0 |
| hangingMan | raw | 208 | 76.4% | 0.3291 | -0.0703 | 1 | 2 |
| morningStar | conf | 7 | 57.1% | 0.0536 | -0.1250 | 0 | 0 |
| eveningStar | raw | 33 | 54.5% | 0.0182 | -0.1273 | 0 | 0 |
| invertedHammer | raw | 285 | 83.5% | 0.3907 | -0.1683 | 0 | 0 |
| tweezersTop | conf | 4 | 50.0% | -0.1110 | -0.3330 | 0 | 0 |
| darkCloudCover | conf | 2 | 50.0% | -0.1201 | -0.3602 | 0 | 0 |
| bullishEngulfing | raw | 8 | 50.0% | -0.1344 | -0.4031 | 0 | 0 |
| morningStar | raw | 32 | 43.8% | -0.2187 | -0.4060 | 2 | 1 |
| longLeggedDoji | conf | 205 | 44.9% | -0.2117 | -0.4301 | 0 | 0 |
| tweezersBottom | raw | 20 | 55.0% | -0.0795 | -0.4385 | 0 | 0 |
| longLeggedDoji | raw | 1085 | 50.1% | -0.1575 | -0.4781 | 2 | 2 |
| bearishEngulfing | raw | 4 | 50.0% | -0.1627 | -0.4880 | 0 | 0 |
| tweezersBottom | conf | 7 | 42.9% | -0.2849 | -0.5690 | 0 | 0 |
| shootingStar | conf | 33 | 33.3% | -0.4320 | -0.6294 | 1 | 0 |
| dragonflyDoji | conf | 52 | 28.8% | -0.5160 | -0.7017 | 1 | 0 |
| tweezersTop | raw | 13 | 30.8% | -0.5248 | -0.8050 | 0 | 0 |
| shootingStar | raw | 275 | 24.4% | -0.6111 | -0.8079 | 3 | 2 |
| dragonflyDoji | raw | 266 | 24.1% | -0.6300 | -0.8524 | 1 | 0 |
| gravestoneDoji | raw | 383 | 21.9% | -0.6598 | -0.8566 | 3 | 3 |
| hammer | conf | 36 | 19.4% | -0.6994 | -0.8760 | 1 | 0 |
| gravestoneDoji | conf | 60 | 20.0% | -0.6982 | -0.8947 | 1 | 0 |
| hammer | raw | 208 | 21.1% | -0.6895 | -0.9145 | 1 | 0 |
| bearishEngulfing | conf | 1 | 0.0% | -1.0965 | -1.2894 | 0 | 0 |

## USOIL · 1D — 3517 bars (2013-01-02 → 2026-12-24, yahoo-CL=F) · 1769 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| dragonflyDoji | conf | 1 | 100.0% | 0.9134 | 0.7403 | 0 | 0 |
| threeBlackCrows | conf | 6 | 66.7% | 0.2942 | 0.2158 | 0 | 0 |
| bullishEngulfing | conf | 75 | 62.7% | 0.1838 | 0.0449 | 0 | 0 |
| invertedHammer | conf | 6 | 66.7% | 0.2230 | 0.0023 | 0 | 0 |
| threeBlackCrows | raw | 11 | 54.5% | 0.0555 | -0.0154 | 1 | 0 |
| piercingLine | conf | 25 | 60.0% | 0.1236 | -0.0291 | 0 | 0 |
| piercingLine | raw | 73 | 60.3% | 0.1156 | -0.0642 | 0 | 0 |
| marubozuBearish | raw | 28 | 53.6% | 0.0242 | -0.0702 | 0 | 0 |
| tweezersBottom | conf | 26 | 61.5% | 0.1289 | -0.0750 | 0 | 0 |
| threeWhiteSoldiers | raw | 12 | 50.0% | -0.0356 | -0.1069 | 2 | 0 |
| bullishEngulfing | raw | 170 | 55.3% | 0.0349 | -0.1071 | 0 | 0 |
| eveningStar | conf | 48 | 54.2% | 0.0060 | -0.1486 | 0 | 0 |
| bearishEngulfing | raw | 188 | 52.7% | -0.0214 | -0.1706 | 7 | 1 |
| bullishHarami | conf | 68 | 54.4% | 0.0000 | -0.1764 | 0 | 0 |
| bearishEngulfing | conf | 80 | 50.0% | -0.0731 | -0.2193 | 1 | 0 |
| eveningStar | raw | 89 | 49.4% | -0.0881 | -0.2418 | 1 | 0 |
| morningStar | raw | 86 | 48.8% | -0.0979 | -0.2472 | 1 | 0 |
| gravestoneDoji | conf | 2 | 50.0% | -0.0829 | -0.2486 | 0 | 0 |
| morningStar | conf | 44 | 47.7% | -0.1191 | -0.2665 | 0 | 0 |
| tweezersBottom | raw | 87 | 54.0% | -0.0369 | -0.2716 | 0 | 0 |
| marubozuBullish | raw | 21 | 42.9% | -0.1907 | -0.2863 | 0 | 0 |
| darkCloudCover | conf | 19 | 47.4% | -0.1347 | -0.2988 | 0 | 0 |
| tweezersTop | raw | 83 | 53.0% | -0.0614 | -0.3046 | 0 | 0 |
| bullishHarami | raw | 207 | 50.2% | -0.1075 | -0.3321 | 1 | 0 |
| hangingMan | conf | 7 | 57.1% | -0.0159 | -0.3333 | 0 | 0 |
| marubozuBullish | conf | 10 | 40.0% | -0.2493 | -0.3480 | 0 | 0 |
| hammer | conf | 4 | 50.0% | -0.1171 | -0.3513 | 0 | 0 |
| darkCloudCover | raw | 72 | 45.8% | -0.1750 | -0.3582 | 0 | 0 |
| marubozuBearish | conf | 10 | 40.0% | -0.2538 | -0.3614 | 0 | 0 |
| invertedHammer | raw | 42 | 59.5% | 0.0042 | -0.3682 | 0 | 0 |
| tweezersTop | conf | 27 | 44.4% | -0.2083 | -0.4027 | 0 | 0 |
| bearishHarami | raw | 176 | 47.2% | -0.1814 | -0.4304 | 0 | 0 |
| shootingStar | conf | 5 | 40.0% | -0.2825 | -0.4475 | 0 | 0 |
| hammer | raw | 48 | 43.8% | -0.2359 | -0.4578 | 0 | 0 |
| longLeggedDoji | conf | 29 | 41.4% | -0.2751 | -0.4805 | 0 | 0 |
| longLeggedDoji | raw | 235 | 44.3% | -0.2672 | -0.5718 | 2 | 2 |
| shootingStar | raw | 41 | 36.6% | -0.3823 | -0.6104 | 0 | 0 |
| bearishHarami | conf | 51 | 33.3% | -0.4385 | -0.6487 | 0 | 0 |
| gravestoneDoji | raw | 10 | 30.0% | -0.4843 | -0.6529 | 0 | 0 |
| hangingMan | raw | 61 | 42.6% | -0.3674 | -0.8070 | 1 | 0 |
| dragonflyDoji | raw | 10 | 20.0% | -0.7021 | -0.9064 | 0 | 0 |
| threeWhiteSoldiers | conf | 1 | 0.0% | -1.0446 | -1.1339 | 0 | 0 |

## XAGUSD · 1D — 3516 bars (2013-01-02 → 2026-12-24, yahoo-SI=F) · 1972 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeWhiteSoldiers | conf | 8 | 75.0% | 0.4474 | 0.3423 | 0 | 0 |
| threeWhiteSoldiers | raw | 35 | 68.6% | 0.3345 | 0.2607 | 0 | 0 |
| longLeggedDoji | conf | 3 | 66.7% | 0.2590 | 0.1105 | 0 | 0 |
| darkCloudCover | conf | 12 | 66.7% | 0.2513 | 0.0871 | 0 | 0 |
| piercingLine | raw | 32 | 65.6% | 0.2266 | 0.0548 | 0 | 0 |
| morningStar | conf | 35 | 60.0% | 0.1371 | 0.0113 | 0 | 0 |
| bullishEngulfing | conf | 24 | 58.3% | 0.1031 | -0.0240 | 0 | 0 |
| bullishHarami | conf | 21 | 61.9% | 0.1372 | -0.0645 | 0 | 0 |
| invertedHammer | conf | 11 | 63.6% | 0.1588 | -0.0689 | 0 | 0 |
| marubozuBullish | raw | 374 | 56.1% | 0.0583 | -0.0712 | 2 | 2 |
| threeBlackCrows | raw | 40 | 50.0% | -0.0347 | -0.1042 | 8 | 0 |
| marubozuBullish | conf | 149 | 54.4% | 0.0234 | -0.1043 | 0 | 0 |
| morningStar | raw | 107 | 50.5% | -0.0553 | -0.1845 | 1 | 0 |
| bullishEngulfing | raw | 71 | 50.7% | -0.0527 | -0.1862 | 2 | 1 |
| bearishEngulfing | raw | 92 | 50.0% | -0.0629 | -0.1887 | 1 | 0 |
| tweezersTop | conf | 19 | 52.6% | -0.0332 | -0.2047 | 0 | 0 |
| darkCloudCover | raw | 33 | 51.5% | -0.0560 | -0.2285 | 0 | 0 |
| threeBlackCrows | conf | 23 | 43.5% | -0.1669 | -0.2398 | 2 | 0 |
| bearishEngulfing | conf | 42 | 47.6% | -0.1123 | -0.2416 | 1 | 0 |
| piercingLine | conf | 8 | 50.0% | -0.0867 | -0.2602 | 0 | 0 |
| bearishHarami | conf | 29 | 51.7% | -0.0707 | -0.2811 | 0 | 0 |
| marubozuBearish | conf | 153 | 45.1% | -0.1633 | -0.2939 | 6 | 0 |
| bullishHarami | raw | 100 | 51.0% | -0.0943 | -0.3230 | 0 | 0 |
| marubozuBearish | raw | 356 | 44.1% | -0.1875 | -0.3265 | 15 | 0 |
| longLeggedDoji | raw | 46 | 54.4% | -0.0638 | -0.3652 | 0 | 0 |
| tweezersBottom | raw | 35 | 51.4% | -0.1086 | -0.3830 | 0 | 0 |
| eveningStar | raw | 82 | 40.2% | -0.2638 | -0.4013 | 1 | 0 |
| hangingMan | conf | 15 | 46.7% | -0.1882 | -0.4312 | 0 | 0 |
| tweezersTop | raw | 38 | 44.7% | -0.2356 | -0.4962 | 0 | 0 |
| gravestoneDoji | conf | 13 | 38.5% | -0.3252 | -0.5139 | 0 | 0 |
| shootingStar | conf | 10 | 40.0% | -0.3049 | -0.5146 | 0 | 0 |
| bearishHarami | raw | 90 | 43.3% | -0.2633 | -0.5233 | 1 | 1 |
| eveningStar | conf | 36 | 33.3% | -0.4010 | -0.5365 | 0 | 0 |
| hammer | conf | 8 | 37.5% | -0.3472 | -0.5415 | 0 | 0 |
| shootingStar | raw | 73 | 43.8% | -0.2888 | -0.6200 | 0 | 0 |
| tweezersBottom | conf | 8 | 37.5% | -0.3778 | -0.6333 | 0 | 0 |
| invertedHammer | raw | 77 | 54.5% | -0.1617 | -0.6669 | 0 | 0 |
| hammer | raw | 80 | 35.0% | -0.4270 | -0.6810 | 0 | 0 |
| hangingMan | raw | 77 | 54.5% | -0.1882 | -0.7464 | 0 | 0 |
| gravestoneDoji | raw | 54 | 37.0% | -0.4349 | -0.7862 | 0 | 0 |
| dragonflyDoji | conf | 7 | 28.6% | -0.5836 | -0.8937 | 0 | 0 |
| dragonflyDoji | raw | 45 | 22.2% | -0.7448 | -1.1232 | 0 | 0 |

## XAUUSD · 1D — 3517 bars (2013-01-02 → 2026-12-24, yahoo-GC=F) · 1911 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeBlackCrows | conf | 8 | 75.0% | 0.4599 | 0.3798 | 0 | 0 |
| threeWhiteSoldiers | raw | 27 | 66.7% | 0.2948 | 0.2179 | 3 | 0 |
| invertedHammer | conf | 11 | 81.8% | 0.4925 | 0.2046 | 0 | 0 |
| threeBlackCrows | raw | 22 | 63.6% | 0.2316 | 0.1493 | 1 | 0 |
| threeWhiteSoldiers | conf | 11 | 63.6% | 0.2240 | 0.1266 | 2 | 0 |
| tweezersBottom | conf | 19 | 68.4% | 0.2767 | 0.0932 | 0 | 0 |
| morningStar | conf | 51 | 64.7% | 0.2164 | 0.0609 | 0 | 0 |
| bullishEngulfing | raw | 129 | 61.2% | 0.1508 | 0.0028 | 2 | 0 |
| bullishEngulfing | conf | 59 | 59.3% | 0.1136 | -0.0321 | 0 | 0 |
| morningStar | raw | 108 | 59.3% | 0.1085 | -0.0449 | 1 | 1 |
| marubozuBullish | conf | 54 | 57.4% | 0.0817 | -0.0513 | 1 | 0 |
| marubozuBullish | raw | 130 | 56.9% | 0.0740 | -0.0549 | 4 | 3 |
| piercingLine | conf | 31 | 58.1% | 0.0710 | -0.1096 | 0 | 0 |
| tweezersBottom | raw | 47 | 63.8% | 0.1436 | -0.1224 | 1 | 0 |
| bullishHarami | conf | 58 | 58.6% | 0.0685 | -0.1392 | 1 | 0 |
| bearishEngulfing | conf | 61 | 52.5% | -0.0287 | -0.1845 | 1 | 0 |
| eveningStar | conf | 43 | 51.2% | -0.0532 | -0.2063 | 0 | 0 |
| darkCloudCover | conf | 19 | 52.6% | -0.0361 | -0.2136 | 0 | 0 |
| marubozuBearish | raw | 134 | 50.0% | -0.0735 | -0.2206 | 4 | 0 |
| piercingLine | raw | 79 | 51.9% | -0.0586 | -0.2518 | 1 | 0 |
| eveningStar | raw | 89 | 47.2% | -0.1299 | -0.2773 | 1 | 0 |
| bearishEngulfing | raw | 155 | 47.1% | -0.1357 | -0.2910 | 4 | 1 |
| dragonflyDoji | conf | 2 | 50.0% | -0.1111 | -0.3333 | 0 | 0 |
| marubozuBearish | conf | 40 | 42.5% | -0.2286 | -0.3858 | 1 | 0 |
| bullishHarami | raw | 176 | 48.3% | -0.1572 | -0.4034 | 1 | 1 |
| darkCloudCover | raw | 61 | 44.3% | -0.2110 | -0.4034 | 0 | 0 |
| invertedHammer | raw | 79 | 67.1% | 0.0804 | -0.4423 | 0 | 0 |
| tweezersTop | raw | 71 | 43.7% | -0.2446 | -0.4804 | 0 | 0 |
| bearishHarami | raw | 154 | 45.5% | -0.2289 | -0.5048 | 2 | 3 |
| bearishHarami | conf | 46 | 41.3% | -0.2854 | -0.5084 | 2 | 0 |
| longLeggedDoji | conf | 14 | 42.9% | -0.2707 | -0.5262 | 0 | 0 |
| hammer | raw | 60 | 46.7% | -0.2209 | -0.5293 | 0 | 0 |
| gravestoneDoji | raw | 21 | 47.6% | -0.2132 | -0.5443 | 0 | 0 |
| gravestoneDoji | conf | 3 | 33.3% | -0.4132 | -0.5729 | 0 | 0 |
| shootingStar | raw | 57 | 42.1% | -0.3006 | -0.5859 | 0 | 1 |
| tweezersTop | conf | 20 | 35.0% | -0.3984 | -0.5951 | 0 | 0 |
| longLeggedDoji | raw | 188 | 44.7% | -0.2730 | -0.6063 | 0 | 2 |
| dragonflyDoji | raw | 19 | 36.8% | -0.4179 | -0.7274 | 0 | 0 |
| hammer | conf | 6 | 33.3% | -0.4699 | -0.7429 | 0 | 0 |
| hangingMan | conf | 7 | 28.6% | -0.5825 | -0.8905 | 0 | 0 |
| hangingMan | raw | 68 | 42.6% | -0.4267 | -0.9859 | 0 | 0 |
| shootingStar | conf | 6 | 0.0% | -1.1118 | -1.3353 | 0 | 0 |

## XCUUSD · 1D — 3517 bars (2013-01-02 → 2026-12-24, yahoo-HG=F) · 2183 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeWhiteSoldiers | raw | 55 | 54.5% | 0.0550 | -0.0169 | 5 | 0 |
| morningStar | raw | 111 | 58.6% | 0.1044 | -0.0291 | 0 | 0 |
| threeWhiteSoldiers | conf | 15 | 53.3% | 0.0330 | -0.0345 | 0 | 0 |
| morningStar | conf | 50 | 56.0% | 0.0565 | -0.0704 | 0 | 0 |
| bullishEngulfing | raw | 138 | 55.1% | 0.0318 | -0.1074 | 1 | 0 |
| marubozuBullish | raw | 325 | 52.0% | -0.0231 | -0.1493 | 5 | 2 |
| bearishEngulfing | conf | 49 | 51.0% | -0.0516 | -0.1958 | 0 | 0 |
| bullishEngulfing | conf | 54 | 48.1% | -0.1072 | -0.2474 | 0 | 0 |
| longLeggedDoji | conf | 19 | 52.6% | -0.0521 | -0.2614 | 0 | 0 |
| hammer | conf | 16 | 50.0% | -0.0893 | -0.2679 | 0 | 0 |
| marubozuBullish | conf | 146 | 46.6% | -0.1372 | -0.2745 | 0 | 0 |
| hangingMan | conf | 23 | 52.2% | -0.0700 | -0.2970 | 0 | 0 |
| threeBlackCrows | raw | 40 | 40.0% | -0.2343 | -0.3028 | 1 | 0 |
| bearishEngulfing | raw | 118 | 45.8% | -0.1589 | -0.3072 | 3 | 0 |
| marubozuBearish | raw | 217 | 43.8% | -0.1910 | -0.3241 | 5 | 0 |
| eveningStar | raw | 121 | 43.8% | -0.1940 | -0.3341 | 1 | 1 |
| marubozuBearish | conf | 86 | 43.0% | -0.2076 | -0.3438 | 1 | 0 |
| bullishHarami | conf | 45 | 46.7% | -0.1630 | -0.3557 | 0 | 0 |
| eveningStar | conf | 43 | 41.9% | -0.2281 | -0.3588 | 0 | 0 |
| dragonflyDoji | conf | 7 | 42.9% | -0.2172 | -0.3659 | 0 | 0 |
| longLeggedDoji | raw | 113 | 55.8% | -0.0468 | -0.3706 | 0 | 0 |
| shootingStar | raw | 85 | 51.8% | -0.1038 | -0.3820 | 0 | 1 |
| darkCloudCover | raw | 35 | 45.7% | -0.1851 | -0.3838 | 0 | 0 |
| hammer | raw | 108 | 48.1% | -0.1562 | -0.3947 | 0 | 0 |
| piercingLine | raw | 57 | 42.1% | -0.2447 | -0.4183 | 2 | 0 |
| bearishHarami | raw | 144 | 47.9% | -0.1675 | -0.4192 | 0 | 1 |
| bullishHarami | raw | 131 | 46.6% | -0.1864 | -0.4219 | 0 | 0 |
| dragonflyDoji | raw | 40 | 47.5% | -0.1788 | -0.4365 | 0 | 0 |
| tweezersBottom | raw | 52 | 46.2% | -0.1974 | -0.4382 | 0 | 0 |
| invertedHammer | conf | 19 | 42.1% | -0.2633 | -0.4742 | 0 | 0 |
| tweezersBottom | conf | 23 | 43.5% | -0.2492 | -0.4867 | 0 | 0 |
| shootingStar | conf | 12 | 41.7% | -0.2766 | -0.4964 | 0 | 0 |
| piercingLine | conf | 25 | 36.0% | -0.3585 | -0.5156 | 1 | 0 |
| bearishHarami | conf | 46 | 39.1% | -0.3259 | -0.5428 | 0 | 0 |
| invertedHammer | raw | 81 | 51.8% | -0.1767 | -0.6042 | 0 | 1 |
| darkCloudCover | conf | 11 | 36.4% | -0.3861 | -0.6127 | 0 | 0 |
| threeBlackCrows | conf | 12 | 25.0% | -0.5401 | -0.6202 | 0 | 0 |
| gravestoneDoji | raw | 28 | 39.3% | -0.3643 | -0.6643 | 0 | 1 |
| tweezersTop | raw | 43 | 34.9% | -0.4283 | -0.6804 | 0 | 0 |
| hangingMan | raw | 111 | 52.3% | -0.2026 | -0.6980 | 0 | 0 |
| tweezersTop | conf | 10 | 30.0% | -0.5127 | -0.7381 | 0 | 0 |
| gravestoneDoji | conf | 5 | 0.0% | -1.0714 | -1.2143 | 0 | 0 |

## XLMUSDT · 4H — 18775 bars (2018-05-31 → 2026-12-25, binance-spot) · 13658 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| gravestoneDoji | conf | 8 | 87.5% | 0.6415 | 0.4244 | 0 | 0 |
| threeBlackCrows | conf | 14 | 71.4% | 0.3765 | 0.2724 | 0 | 0 |
| threeWhiteSoldiers | raw | 46 | 63.0% | 0.2301 | 0.1686 | 9 | 0 |
| threeWhiteSoldiers | conf | 8 | 62.5% | 0.2105 | 0.1314 | 0 | 0 |
| threeBlackCrows | raw | 34 | 61.8% | 0.1935 | 0.1098 | 5 | 0 |
| shootingStar | conf | 41 | 61.0% | 0.1123 | -0.1021 | 0 | 0 |
| darkCloudCover | conf | 281 | 59.1% | 0.0818 | -0.1175 | 2 | 0 |
| marubozuBearish | conf | 87 | 52.9% | -0.0069 | -0.1356 | 4 | 0 |
| marubozuBullish | conf | 74 | 51.3% | -0.0299 | -0.1436 | 0 | 0 |
| bearishEngulfing | conf | 784 | 55.2% | 0.0207 | -0.1472 | 12 | 0 |
| bearishEngulfing | raw | 1602 | 54.2% | 0.0058 | -0.1524 | 38 | 1 |
| eveningStar | raw | 486 | 53.5% | -0.0104 | -0.1712 | 6 | 1 |
| eveningStar | conf | 241 | 53.5% | -0.0138 | -0.1825 | 2 | 0 |
| marubozuBearish | raw | 192 | 49.0% | -0.0759 | -0.1861 | 16 | 0 |
| bearishHarami | conf | 568 | 56.5% | 0.0242 | -0.1880 | 2 | 0 |
| marubozuBullish | raw | 219 | 47.9% | -0.0928 | -0.1963 | 8 | 0 |
| darkCloudCover | raw | 670 | 54.8% | -0.0030 | -0.2000 | 2 | 0 |
| hangingMan | conf | 71 | 57.8% | 0.0120 | -0.2738 | 0 | 0 |
| longLeggedDoji | conf | 144 | 56.3% | -0.0138 | -0.2915 | 0 | 0 |
| morningStar | conf | 197 | 47.2% | -0.1367 | -0.2983 | 1 | 0 |
| morningStar | raw | 510 | 47.3% | -0.1365 | -0.2998 | 6 | 0 |
| bearishHarami | raw | 1550 | 52.3% | -0.0703 | -0.3038 | 10 | 2 |
| tweezersTop | conf | 243 | 51.4% | -0.0844 | -0.3107 | 0 | 0 |
| bullishEngulfing | conf | 563 | 46.5% | -0.1498 | -0.3108 | 4 | 0 |
| bullishEngulfing | raw | 1539 | 45.9% | -0.1611 | -0.3207 | 26 | 1 |
| bullishHarami | conf | 431 | 48.3% | -0.1411 | -0.3537 | 5 | 0 |
| tweezersTop | raw | 628 | 51.1% | -0.1044 | -0.3577 | 0 | 1 |
| tweezersBottom | conf | 211 | 47.4% | -0.1580 | -0.3698 | 1 | 0 |
| shootingStar | raw | 398 | 48.0% | -0.1511 | -0.3730 | 2 | 1 |
| gravestoneDoji | raw | 102 | 47.1% | -0.1659 | -0.3800 | 1 | 0 |
| dragonflyDoji | raw | 124 | 46.8% | -0.1733 | -0.3910 | 1 | 0 |
| piercingLine | raw | 637 | 45.4% | -0.1988 | -0.4111 | 5 | 0 |
| bullishHarami | raw | 1648 | 47.1% | -0.1762 | -0.4147 | 18 | 1 |
| tweezersBottom | raw | 657 | 47.2% | -0.1781 | -0.4216 | 3 | 0 |
| piercingLine | conf | 185 | 43.2% | -0.2323 | -0.4265 | 2 | 0 |
| longLeggedDoji | raw | 1167 | 48.8% | -0.1775 | -0.4828 | 3 | 0 |
| hammer | raw | 477 | 39.0% | -0.3309 | -0.5525 | 7 | 1 |
| dragonflyDoji | conf | 11 | 36.4% | -0.3834 | -0.6047 | 0 | 0 |
| hangingMan | raw | 406 | 50.5% | -0.2187 | -0.6758 | 1 | 0 |
| invertedHammer | conf | 68 | 35.3% | -0.4275 | -0.6944 | 0 | 0 |
| invertedHammer | raw | 387 | 40.3% | -0.4070 | -0.8334 | 3 | 0 |
| hammer | conf | 39 | 23.1% | -0.6396 | -0.8418 | 0 | 0 |

## XPDUSD · 1D — 3514 bars (2013-01-02 → 2026-12-24, yahoo-PA=F) · 634 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| longLeggedDoji | conf | 1 | 100.0% | 0.9648 | 0.8943 | 0 | 0 |
| threeBlackCrows | conf | 4 | 100.0% | 0.9604 | 0.8812 | 0 | 0 |
| tweezersTop | conf | 2 | 100.0% | 0.9406 | 0.8218 | 0 | 0 |
| threeWhiteSoldiers | conf | 3 | 100.0% | 0.9402 | 0.8207 | 0 | 0 |
| hangingMan | conf | 2 | 100.0% | 0.9155 | 0.7464 | 0 | 0 |
| threeWhiteSoldiers | raw | 10 | 90.0% | 0.7637 | 0.6912 | 1 | 0 |
| threeBlackCrows | raw | 23 | 78.3% | 0.5367 | 0.4796 | 2 | 0 |
| bullishEngulfing | conf | 4 | 75.0% | 0.4398 | 0.3194 | 0 | 0 |
| bullishEngulfing | raw | 9 | 66.7% | 0.2564 | 0.1026 | 0 | 0 |
| tweezersTop | raw | 10 | 60.0% | 0.1323 | -0.0031 | 0 | 0 |
| morningStar | raw | 33 | 57.6% | 0.0912 | -0.0294 | 1 | 0 |
| marubozuBullish | raw | 167 | 56.3% | 0.0579 | -0.0778 | 3 | 1 |
| marubozuBullish | conf | 75 | 52.0% | -0.0211 | -0.1433 | 1 | 1 |
| morningStar | conf | 16 | 50.0% | -0.0555 | -0.1664 | 1 | 0 |
| bearishEngulfing | raw | 26 | 46.2% | -0.1186 | -0.2020 | 0 | 0 |
| piercingLine | raw | 2 | 50.0% | -0.0687 | -0.2060 | 0 | 0 |
| tweezersBottom | conf | 2 | 50.0% | -0.0690 | -0.2069 | 0 | 0 |
| hangingMan | raw | 10 | 80.0% | 0.3278 | -0.2165 | 0 | 0 |
| bullishHarami | raw | 23 | 52.2% | -0.0613 | -0.2709 | 0 | 0 |
| bullishHarami | conf | 10 | 50.0% | -0.0920 | -0.2759 | 0 | 0 |
| eveningStar | conf | 11 | 45.5% | -0.1538 | -0.2797 | 0 | 0 |
| marubozuBearish | raw | 158 | 44.3% | -0.1721 | -0.2884 | 6 | 0 |
| eveningStar | raw | 25 | 44.0% | -0.1806 | -0.3019 | 0 | 0 |
| marubozuBearish | conf | 60 | 41.7% | -0.2173 | -0.3186 | 1 | 0 |
| bearishEngulfing | conf | 11 | 36.4% | -0.3095 | -0.3832 | 0 | 0 |
| bearishHarami | raw | 18 | 44.4% | -0.2187 | -0.4340 | 0 | 0 |
| longLeggedDoji | raw | 9 | 44.4% | -0.2799 | -0.6175 | 0 | 0 |
| darkCloudCover | raw | 6 | 33.3% | -0.4307 | -0.6256 | 0 | 0 |
| shootingStar | raw | 25 | 40.0% | -0.3495 | -0.6485 | 0 | 0 |
| gravestoneDoji | raw | 17 | 41.2% | -0.3351 | -0.6524 | 0 | 0 |
| dragonflyDoji | raw | 16 | 43.8% | -0.3153 | -0.6960 | 0 | 0 |
| tweezersBottom | raw | 8 | 37.5% | -0.4044 | -0.7132 | 0 | 0 |
| hammer | raw | 12 | 25.0% | -0.6359 | -0.9078 | 0 | 0 |
| bearishHarami | conf | 1 | 0.0% | -1.0531 | -1.1594 | 0 | 0 |
| hammer | conf | 1 | 0.0% | -1.0665 | -1.1995 | 0 | 0 |
| gravestoneDoji | conf | 2 | 0.0% | -1.0666 | -1.1997 | 0 | 0 |
| invertedHammer | raw | 13 | 46.2% | -0.4653 | -1.2419 | 0 | 0 |
| darkCloudCover | conf | 1 | 0.0% | -1.0851 | -1.2554 | 0 | 0 |
| invertedHammer | conf | 1 | 0.0% | -1.0930 | -1.2790 | 0 | 0 |
| dragonflyDoji | conf | 1 | 0.0% | -1.1038 | -1.3115 | 0 | 0 |
| shootingStar | conf | 2 | 0.0% | -1.1922 | -1.5767 | 0 | 0 |

## XPTUSD · 1D — 3515 bars (2013-01-02 → 2026-12-24, yahoo-PL=F) · 822 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| piercingLine | conf | 2 | 100.0% | 0.9297 | 0.7890 | 0 | 0 |
| dragonflyDoji | conf | 1 | 100.0% | 0.9195 | 0.7584 | 0 | 0 |
| threeBlackCrows | conf | 4 | 75.0% | 0.4659 | 0.3976 | 0 | 0 |
| shootingStar | conf | 4 | 75.0% | 0.4119 | 0.2358 | 0 | 0 |
| threeWhiteSoldiers | raw | 24 | 62.5% | 0.2176 | 0.1529 | 2 | 3 |
| bullishEngulfing | conf | 5 | 60.0% | 0.1425 | 0.0275 | 0 | 0 |
| morningStar | conf | 14 | 57.1% | 0.0896 | -0.0170 | 0 | 0 |
| bullishHarami | conf | 8 | 62.5% | 0.1547 | -0.0359 | 0 | 0 |
| piercingLine | raw | 10 | 60.0% | 0.1200 | -0.0401 | 0 | 0 |
| bullishHarami | raw | 22 | 59.1% | 0.0890 | -0.0966 | 0 | 0 |
| threeWhiteSoldiers | conf | 12 | 50.0% | -0.0340 | -0.1019 | 0 | 0 |
| eveningStar | conf | 18 | 55.6% | 0.0361 | -0.1138 | 0 | 0 |
| marubozuBullish | raw | 187 | 52.9% | -0.0032 | -0.1273 | 3 | 3 |
| marubozuBullish | conf | 77 | 50.6% | -0.0426 | -0.1537 | 1 | 0 |
| bullishEngulfing | raw | 21 | 52.4% | -0.0204 | -0.1564 | 0 | 0 |
| threeBlackCrows | raw | 13 | 46.2% | -0.1074 | -0.1683 | 3 | 0 |
| eveningStar | raw | 38 | 50.0% | -0.0636 | -0.1909 | 0 | 0 |
| gravestoneDoji | conf | 6 | 50.0% | -0.0763 | -0.2288 | 0 | 0 |
| morningStar | raw | 32 | 46.9% | -0.1195 | -0.2335 | 1 | 0 |
| marubozuBearish | raw | 196 | 44.9% | -0.1654 | -0.2920 | 10 | 0 |
| bearishHarami | conf | 8 | 50.0% | -0.0983 | -0.2950 | 0 | 0 |
| shootingStar | raw | 24 | 58.3% | 0.0046 | -0.3196 | 0 | 1 |
| tweezersTop | raw | 18 | 50.0% | -0.1067 | -0.3200 | 0 | 0 |
| marubozuBearish | conf | 76 | 40.8% | -0.2452 | -0.3670 | 3 | 0 |
| bearishHarami | raw | 26 | 42.3% | -0.2657 | -0.4893 | 0 | 1 |
| dragonflyDoji | raw | 17 | 52.9% | -0.1374 | -0.5299 | 0 | 0 |
| bearishEngulfing | conf | 16 | 31.3% | -0.4321 | -0.5464 | 0 | 0 |
| bearishEngulfing | raw | 30 | 30.0% | -0.4550 | -0.5650 | 0 | 0 |
| darkCloudCover | raw | 6 | 33.3% | -0.4161 | -0.5817 | 0 | 0 |
| tweezersTop | conf | 9 | 33.3% | -0.4175 | -0.5860 | 0 | 0 |
| tweezersBottom | conf | 6 | 33.3% | -0.4313 | -0.6273 | 0 | 0 |
| longLeggedDoji | conf | 3 | 33.3% | -0.4402 | -0.6539 | 0 | 0 |
| longLeggedDoji | raw | 17 | 47.1% | -0.2747 | -0.7065 | 0 | 0 |
| gravestoneDoji | raw | 28 | 42.9% | -0.3437 | -0.7454 | 0 | 0 |
| hammer | raw | 31 | 38.7% | -0.4155 | -0.7949 | 0 | 0 |
| invertedHammer | conf | 4 | 25.0% | -0.6061 | -0.8184 | 0 | 0 |
| tweezersBottom | raw | 8 | 25.0% | -0.6107 | -0.8322 | 0 | 0 |
| invertedHammer | raw | 29 | 37.9% | -0.5491 | -1.1644 | 0 | 0 |
| hangingMan | conf | 1 | 0.0% | -1.0669 | -1.2006 | 0 | 0 |
| hammer | conf | 2 | 0.0% | -1.0829 | -1.2487 | 0 | 0 |
| darkCloudCover | conf | 4 | 0.0% | -1.0967 | -1.2901 | 0 | 0 |
| hangingMan | raw | 18 | 27.8% | -0.8225 | -1.5787 | 0 | 0 |

## XRPUSDT · 4H — 18937 bars (2018-05-04 → 2026-12-25, binance-spot) · 14190 pattern signals

| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |
|---------|------|--------|------|----------|------------|------|------|
| threeBlackCrows | conf | 9 | 66.7% | 0.2941 | 0.2156 | 1 | 0 |
| threeWhiteSoldiers | raw | 32 | 59.4% | 0.1587 | 0.1010 | 3 | 0 |
| threeBlackCrows | raw | 25 | 60.0% | 0.1666 | 0.0997 | 5 | 0 |
| threeWhiteSoldiers | conf | 7 | 57.1% | 0.1079 | 0.0381 | 1 | 0 |
| marubozuBearish | raw | 127 | 52.0% | -0.0131 | -0.1179 | 6 | 1 |
| marubozuBullish | raw | 127 | 51.2% | -0.0236 | -0.1182 | 7 | 0 |
| marubozuBearish | conf | 45 | 53.3% | 0.0037 | -0.1223 | 5 | 0 |
| eveningStar | conf | 252 | 57.1% | 0.0542 | -0.1232 | 2 | 0 |
| marubozuBullish | conf | 35 | 51.4% | -0.0294 | -0.1455 | 2 | 0 |
| bearishEngulfing | conf | 816 | 54.8% | 0.0081 | -0.1670 | 8 | 0 |
| bearishEngulfing | raw | 1651 | 54.0% | -0.0034 | -0.1714 | 36 | 1 |
| eveningStar | raw | 496 | 53.8% | -0.0088 | -0.1795 | 6 | 0 |
| shootingStar | conf | 44 | 56.8% | 0.0192 | -0.2152 | 0 | 0 |
| shootingStar | raw | 362 | 54.7% | -0.0221 | -0.2542 | 2 | 0 |
| darkCloudCover | raw | 693 | 53.0% | -0.0466 | -0.2582 | 10 | 1 |
| bullishEngulfing | raw | 1613 | 48.9% | -0.1024 | -0.2638 | 35 | 2 |
| bearishHarami | conf | 620 | 54.5% | -0.0292 | -0.2682 | 4 | 0 |
| darkCloudCover | conf | 266 | 52.3% | -0.0598 | -0.2696 | 2 | 0 |
| bullishEngulfing | conf | 616 | 47.9% | -0.1250 | -0.2905 | 9 | 0 |
| bearishHarami | raw | 1717 | 53.5% | -0.0526 | -0.2963 | 15 | 4 |
| tweezersTop | raw | 616 | 53.1% | -0.0615 | -0.3079 | 4 | 1 |
| gravestoneDoji | raw | 84 | 51.2% | -0.0875 | -0.3100 | 1 | 0 |
| tweezersTop | conf | 250 | 52.4% | -0.0721 | -0.3123 | 4 | 0 |
| morningStar | conf | 228 | 46.1% | -0.1618 | -0.3275 | 2 | 0 |
| hangingMan | conf | 87 | 55.2% | -0.0407 | -0.3289 | 0 | 0 |
| morningStar | raw | 508 | 45.5% | -0.1718 | -0.3344 | 7 | 0 |
| bullishHarami | conf | 530 | 47.7% | -0.1500 | -0.3594 | 1 | 0 |
| dragonflyDoji | conf | 15 | 46.7% | -0.1670 | -0.3676 | 0 | 0 |
| piercingLine | conf | 262 | 46.2% | -0.1749 | -0.3720 | 2 | 0 |
| longLeggedDoji | conf | 188 | 52.1% | -0.0967 | -0.3753 | 0 | 0 |
| piercingLine | raw | 759 | 45.5% | -0.1924 | -0.3955 | 10 | 0 |
| dragonflyDoji | raw | 157 | 44.6% | -0.2086 | -0.4094 | 3 | 0 |
| bullishHarami | raw | 1818 | 46.6% | -0.1827 | -0.4118 | 13 | 1 |
| hammer | conf | 52 | 42.3% | -0.2461 | -0.4307 | 1 | 0 |
| gravestoneDoji | conf | 11 | 45.5% | -0.2093 | -0.4460 | 0 | 0 |
| tweezersBottom | raw | 545 | 45.7% | -0.2090 | -0.4544 | 2 | 0 |
| invertedHammer | conf | 70 | 47.1% | -0.1924 | -0.4630 | 0 | 0 |
| tweezersBottom | conf | 173 | 43.4% | -0.2442 | -0.4666 | 0 | 0 |
| hammer | raw | 570 | 42.5% | -0.2568 | -0.4687 | 7 | 0 |
| longLeggedDoji | raw | 1373 | 48.1% | -0.1844 | -0.4759 | 5 | 2 |
| hangingMan | raw | 412 | 49.8% | -0.1798 | -0.5298 | 3 | 0 |
| invertedHammer | raw | 311 | 44.7% | -0.2681 | -0.5920 | 1 | 0 |

_Generated by `tools/eyeofra-backtest.js`. Research only._
