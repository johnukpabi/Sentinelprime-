# Eye of Ra — NEW FAMILIES Hunt (harmonics · divergence · liquidity/FVG)

- **Research only — liveDeploymentAllowed = false.** The strict gate still decides anything live.
- Method: new-family kinds (harmonics XABCD gartley/bat/butterfly/crab, RSI/MACD regular divergence, liquidity sweeps, FVG form/touch with displacement) x mode(raw/conf) x plan(0.5R/1R) on TRUE OANDA 1D/1W/4H (2015->now). Dual frozen splits from shared replay cache: 65/35 and 50/50, 50-bar purge; selection by train; tests untouched. All detectors causal (events at confirmation bars). Candidates tested = 7068 (multiple-testing inflation declared).
- Candidates tested: **7068** across 51 instruments × 1D/1W/4H · 65/35 club (100.00%, ≥5 test): **36** · 50/50 club (100.00%, ≥10 test): **3**
- ⚠️ With 7068 combos tried, some 100%s are luck. Trust grows with test trade count — read the n column.

## 🏆 50/50 DEEP-TEST CLUB — 100.00% (≥10 test trades)

| Symbol | TF | Kind | Mode | Plan | Train win (n) | Test trades | Test exp TRIPLE |
|--------|----|------|------|------|---------------|-------------|-----------------|
| USDMXN | 1D | sweepBullish | conf | 0.5R | 52.6% (19) | **17** | 0.2251 |
| GBPAUD | 1D | sweepBullish | conf | 0.5R | 75.0% (4) | **11** | 0.2624 |
| EURUSD | 4H | bearishDivMACD | conf | 0.5R | 57.1% (14) | **10** | 0.1905 |

## 65/35 CLUB — 100.00% (≥5 test trades), top 30 by test trades

| Symbol | TF | Kind | Mode | Plan | Train win (n) | Test trades | Test exp TRIPLE |
|--------|----|------|------|------|---------------|-------------|-----------------|
| AUDJPY | 1D | fvgTouchBullish | conf | 0.5R | 63.2% (19) | **16** | 0.3107 |
| USDMXN | 1D | sweepBullish | conf | 0.5R | 63.0% (27) | **12** | 0.2214 |
| NAS100 | 1W | fvgTouchBullish | raw | 0.5R | 85.0% (20) | **11** | 0.2413 |
| USDCHF | 4H | bearishDivMACD | conf | 0.5R | 87.0% (23) | **10** | 0.1525 |
| GBPAUD | 1D | sweepBullish | conf | 0.5R | 83.3% (6) | **9** | 0.2679 |
| GBPUSD | 1W | sweepBearish | raw | 0.5R | 73.3% (15) | **8** | 0.1511 |
| NATGAS | 4H | bearishDivMACD | conf | 0.5R | 72.2% (18) | **8** | 0.3459 |
| AUDNZD | 1D | fvgTouchBearish | conf | 0.5R | 81.8% (11) | **7** | 0.2265 |
| AUDNZD | 1D | fvgTouchBearish | conf | 1R | 63.6% (11) | **7** | 0.7265 |
| GER40 | 1D | bullishDivMACD | raw | 0.5R | 58.8% (17) | **7** | 0.2735 |
| UK100 | 1D | fvgTouchBearish | conf | 0.5R | 92.3% (13) | **7** | 0.0537 |
| GER40 | 1W | fvgFormBullish | conf | 0.5R | 80.0% (10) | **7** | 0.3930 |
| NZDUSD | 1W | fvgFormBearish | conf | 0.5R | 77.8% (9) | **7** | 0.3669 |
| EURNOK | 1D | fvgTouchBullish | conf | 0.5R | 66.7% (12) | **6** | 0.2784 |
| GBPNZD | 1D | bullishDivRSI | raw | 0.5R | 77.8% (9) | **6** | 0.2502 |
| GBPJPY | 1W | sweepBullish | raw | 0.5R | 55.6% (18) | **6** | 0.0412 |
| EURCAD | 4H | bullishDivRSI | conf | 0.5R | 71.4% (14) | **6** | 0.0845 |
| EURCAD | 4H | bullishDivRSI | conf | 1R | 57.1% (14) | **6** | 0.5845 |
| AUDCAD | 1D | bearishDivMACD | conf | 0.5R | 60.0% (5) | **5** | 0.3034 |
| GBPAUD | 1D | sweepBearish | conf | 0.5R | 25.0% (4) | **5** | 0.2942 |
| GBPAUD | 1D | sweepBearish | conf | 1R | 25.0% (4) | **5** | 0.7942 |
| GBPCAD | 1D | bullishDivMACD | raw | 0.5R | 45.0% (20) | **5** | 0.2961 |
| GBPCAD | 1D | bullishDivMACD | raw | 1R | 40.0% (20) | **5** | 0.7961 |
| GBPCAD | 1D | bullishDivRSI | raw | 0.5R | 50.0% (16) | **5** | 0.3016 |
| GBPJPY | 1D | bullishDivMACD | raw | 0.5R | 75.0% (16) | **5** | 0.0538 |
| UK100 | 1D | sweepBullish | conf | 0.5R | 36.4% (11) | **5** | 0.2253 |
| UK100 | 1D | sweepBullish | conf | 1R | 18.2% (11) | **5** | 0.7253 |
| EURSEK | 1W | fvgFormBearish | conf | 0.5R | 50.0% (4) | **5** | 0.3552 |
| GBPCAD | 1W | fvgFormBullish | conf | 0.5R | 100.0% (7) | **5** | 0.3457 |
| GBPCAD | 1W | fvgFormBullish | conf | 1R | 85.7% (7) | **5** | 0.8457 |

## Family scoreboard

| Family | Combos | Club 65/35 | Club 50/50 | Best deep-test win (≥10) | Positive triple-exp |
|--------|--------|------------|------------|--------------------------|--------------------|
| harmonics | 960 | 0 | 0 | — | 0/0 |
| divergence | 2436 | 13 | 1 | 100.00% | 57/1012 |
| sweep | 1224 | 9 | 2 | 100.00% | 40/869 |
| fvg | 2448 | 14 | 0 | 95.00% | 136/1929 |

## Top 25 by deep-test (50/50) win rate (≥10 test trades)

| Symbol | TF | Kind | Mode | Plan | Train win | Test win | Test n | Exp TRIPLE |
|--------|----|------|------|------|-----------|----------|--------|------------|
| USDMXN | 1D | sweepBullish | conf | 0.5R | 52.6% | 100.00% | 17 | 0.2251 |
| GBPAUD | 1D | sweepBullish | conf | 0.5R | 75.0% | 100.00% | 11 | 0.2624 |
| EURUSD | 4H | bearishDivMACD | conf | 0.5R | 57.1% | 100.00% | 10 | 0.1905 |
| AUDJPY | 1D | fvgTouchBullish | conf | 0.5R | 60.0% | 95.00% | 20 | 0.2383 |
| GBPNZD | 1D | bullishDivMACD | raw | 0.5R | 63.6% | 92.86% | 14 | -0.0057 |
| USDCHF | 4H | bearishDivMACD | conf | 0.5R | 89.5% | 92.86% | 14 | 0.0853 |
| CADCHF | 1W | fvgFormBearish | raw | 0.5R | 57.9% | 92.59% | 27 | 0.2480 |
| XAUUSD | 1W | fvgFormBullish | raw | 0.5R | 77.8% | 92.31% | 39 | 0.2727 |
| XPDUSD | 1D | bullishDivRSI | raw | 0.5R | 75.0% | 92.31% | 13 | 0.1190 |
| SPX500 | 1W | sweepBearish | raw | 0.5R | 60.0% | 92.31% | 13 | 0.0121 |
| SPX500 | 1W | sweepBearish | raw | 1R | 60.0% | 92.31% | 13 | 0.4736 |
| NATGAS | 4H | bearishDivMACD | conf | 0.5R | 71.4% | 91.67% | 12 | 0.2404 |
| EURSEK | 4H | bearishDivMACD | conf | 0.5R | 73.7% | 90.91% | 22 | -0.0383 |
| GER40 | 1D | bullishDivMACD | raw | 0.5R | 50.0% | 90.91% | 11 | 0.1301 |
| NZDUSD | 1W | fvgFormBearish | conf | 0.5R | 75.0% | 90.91% | 11 | 0.2218 |
| UKOIL | 4H | bullishDivMACD | conf | 0.5R | 80.0% | 90.91% | 11 | 0.1971 |
| USDMXN | 4H | bullishDivMACD | conf | 0.5R | 89.5% | 90.48% | 21 | -0.1351 |
| EURJPY | 1D | bullishDivMACD | raw | 0.5R | 64.3% | 90.00% | 10 | 0.0556 |
| EURNOK | 1D | fvgTouchBullish | conf | 0.5R | 66.7% | 90.00% | 10 | 0.1423 |
| CADCHF | 1W | fvgFormBearish | conf | 0.5R | 100.0% | 90.00% | 10 | 0.2117 |
| EURPLN | 1W | sweepBearish | raw | 0.5R | 66.7% | 90.00% | 10 | 0.1093 |
| NAS100 | 1W | fvgTouchBearish | raw | 0.5R | 66.7% | 90.00% | 10 | 0.0138 |
| NATGAS | 4H | bearishDivRSI | conf | 0.5R | 80.0% | 90.00% | 10 | 0.2069 |
| EURPLN | 4H | bearishDivMACD | conf | 0.5R | 84.2% | 89.47% | 19 | -0.0366 |
| EURCAD | 1D | fvgFormBullish | conf | 0.5R | 64.1% | 89.29% | 28 | 0.1532 |

_Runtime 1901s · generated by `tools/eyeofra-huntnew.js` · research only._
