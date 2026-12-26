# Eye of Ra — Backtested Performers

- Source hunt: `tools/eyeofra-hunt.js` · researchId `EYE_OF_RA_ARSENAL_V1`
- Instruments: **75** · Candidates tested: **2400** (32 variants × instruments)
- Ledger manifest hash: `099cc98eab0e4e4f9fb63bc4472afce2d08b0b9fa9c129fd62a07b19642e278c`
- Scope: owner order 2026-12-26: 10yrs+ backtest, all 54 app instruments + more (D98 LIST 51 OANDA + BTC/ETH/SOL + extras)
- **Research only — liveDeploymentAllowed = false.** Train rankings below are *not* proof; only the frozen unseen test counts, and thin samples prove nothing.

## 1) Frozen unseen-test performers (judged on never-seen data)

| # | Instrument | TF | Variant | Test trades | Win% | Exp BASE | Exp DOUBLE | Exp TRIPLE | Gate verdict |
|---|-----------|----|---------|-------------|------|----------|------------|------------|--------------|
| 1 | EURJPY | 1D | trend=off zone=1 mom=ON risk=×1.5 | 3 | 66.7% | 1.5925 | 1.5183 | 1.4442 | below gate (win 66.7% < 98%) |
| 2 | EURJPY | 1D | trend=ON zone=1 mom=ON risk=×1.5 | 2 | 50.0% | 0.9235 | 0.8471 | 0.7706 | below gate (win 50.0% < 98%) |
| 3 | EURJPY | 1D | trend=off zone=1.5 mom=ON risk=×1.5 | 7 | 42.9% | 0.6379 | 0.5614 | 0.4850 | below gate (win 42.9% < 98%) |
| 4 | UKOIL | 1D | trend=ON zone=1 mom=ON risk=×1.5 | 5 | 40.0% | 0.5355 | 0.4710 | 0.4065 | below gate (win 40.0% < 98%) |
| 5 | UKOIL | 1D | trend=off zone=0.75 mom=ON risk=×1.5 | 3 | 33.3% | 0.2687 | 0.2040 | 0.1394 | below gate (win 33.3% < 98%) |

## 2) All instruments ranked by best TRAIN variant (strict triple-cost expectancy)

Train = first 60% of each instrument history. Ranking here only orders the hunt — it is **not** out-of-sample proof.

| Rank | Instrument | TF | Best variant | Train trades | Win% | Exp BASE | Exp DOUBLE | Exp TRIPLE | Sample |
|------|-----------|----|--------------|--------------|------|----------|------------|------------|--------|
| 1 | XAGUSD | 1D | trend=ON zone=0.75 mom=ON risk=×1.5 | 1 | 100.0% | 2.9332 | 2.8664 | 2.7997 | ⚠ thin |
| 2 | XPDUSD | 1D | trend=ON zone=0.75 mom=ON risk=×1.5 | 1 | 100.0% | 2.9323 | 2.8646 | 2.7970 | ⚠ thin |
| 3 | UKOIL | 1D | trend=ON zone=0.75 mom=ON risk=×1.5 | 6 | 83.3% | 2.2674 | 2.2015 | 2.1357 | ⚠ thin |
| 4 | EURJPY | 1D | trend=ON zone=0.75 mom=ON risk=×1.5 | 5 | 80.0% | 2.1212 | 2.0425 | 1.9637 | ⚠ thin |
| 5 | USOIL | 1D | trend=off zone=1 mom=ON risk=×1.5 | 23 | 56.5% | 1.1958 | 1.1306 | 1.0655 | small |
| 6 | GBPCHF | 1D | trend=ON zone=0.75 mom=ON risk=×1.5 | 9 | 55.6% | 1.1465 | 1.0707 | 0.9950 | small |
| 7 | EURGBP | 1D | trend=ON zone=1 mom=ON risk=×1 | 14 | 57.1% | 1.1699 | 1.0541 | 0.9383 | small |
| 8 | USDTRY | 1D | trend=ON zone=1.5 mom=ON risk=×1.5 | 30 | 53.3% | 1.0631 | 0.9930 | 0.9228 | ok |
| 9 | LTCUSDT | 4H | trend=ON zone=0.75 mom=ON risk=×1.5 | 8 | 50.0% | 0.9343 | 0.8687 | 0.8030 | small |
| 10 | USDNOK | 1D | trend=ON zone=0.75 mom=off risk=×1.5 | 14 | 50.0% | 0.9284 | 0.8569 | 0.7853 | small |
| 11 | JP225 | 1D | trend=ON zone=0.75 mom=ON risk=×1.5 | 4 | 50.0% | 0.9269 | 0.8538 | 0.7806 | ⚠ thin |
| 12 | CADJPY | 1D | trend=ON zone=0.75 mom=ON risk=×1.5 | 6 | 50.0% | 0.9239 | 0.8477 | 0.7716 | ⚠ thin |
| 13 | NZDCAD | 1D | trend=ON zone=0.75 mom=off risk=×1 | 23 | 52.2% | 0.9750 | 0.8631 | 0.7511 | small |
| 14 | BTCUSDT | 4H | trend=off zone=0.75 mom=off risk=×1.5 | 23 | 47.8% | 0.8472 | 0.7814 | 0.7155 | small |
| 15 | TRXUSDT | 4H | trend=ON zone=0.75 mom=ON risk=×1 | 8 | 50.0% | 0.8987 | 0.7975 | 0.6962 | small |
| 16 | GBPCAD | 1D | trend=off zone=0.75 mom=ON risk=×1 | 18 | 50.0% | 0.8861 | 0.7722 | 0.6583 | small |
| 17 | GBPAUD | 1D | trend=ON zone=0.75 mom=ON risk=×1.5 | 9 | 44.4% | 0.7037 | 0.6297 | 0.5557 | small |
| 18 | GBPNZD | 1D | trend=ON zone=0.75 mom=off risk=×1 | 22 | 45.5% | 0.7073 | 0.5964 | 0.4855 | small |
| 19 | CADCHF | 1D | trend=ON zone=1 mom=ON risk=×1 | 11 | 45.5% | 0.7030 | 0.5878 | 0.4726 | small |
| 20 | EURCHF | 1D | trend=off zone=1.5 mom=ON risk=×1.5 | 42 | 42.9% | 0.6222 | 0.5302 | 0.4382 | ok |
| 21 | EURUSD | 1D | trend=off zone=0.75 mom=off risk=×1 | 18 | 44.4% | 0.6615 | 0.5452 | 0.4290 | small |
| 22 | NZDJPY | 1D | trend=off zone=1.5 mom=ON risk=×1.5 | 22 | 40.9% | 0.5631 | 0.4898 | 0.4165 | small |
| 23 | EURNOK | 1D | trend=off zone=0.75 mom=off risk=×1.5 | 22 | 40.9% | 0.5595 | 0.4827 | 0.4058 | small |
| 24 | GER40 | 1D | trend=ON zone=1 mom=ON risk=×1.5 | 10 | 40.0% | 0.5308 | 0.4615 | 0.3923 | small |
| 25 | GBPJPY | 1D | trend=ON zone=0.75 mom=ON risk=×1.5 | 5 | 40.0% | 0.5272 | 0.4544 | 0.3816 | ⚠ thin |
| 26 | NATGAS | 1D | trend=ON zone=0.75 mom=off risk=×1.5 | 26 | 38.5% | 0.4751 | 0.4118 | 0.3485 | small |
| 27 | XRPUSDT | 4H | trend=off zone=0.75 mom=ON risk=×1.5 | 13 | 38.5% | 0.4736 | 0.4088 | 0.3440 | small |
| 28 | ADAUSDT | 4H | trend=ON zone=0.75 mom=ON risk=×1.5 | 8 | 37.5% | 0.4360 | 0.3721 | 0.3081 | small |
| 29 | USDSGD | 1D | trend=ON zone=1.5 mom=ON risk=×1 | 21 | 42.9% | 0.5756 | 0.4369 | 0.2982 | small |
| 30 | XPTUSD | 1D | trend=off zone=0.75 mom=off risk=×1.5 | 8 | 37.5% | 0.4297 | 0.3595 | 0.2892 | small |
| 31 | US30 | 1D | trend=off zone=0.75 mom=off risk=×1.5 | 16 | 37.5% | 0.4293 | 0.3586 | 0.2878 | small |
| 32 | USDHKD | 1D | trend=off zone=1 mom=off risk=×1.5 | 54 | 57.4% | 0.9592 | 0.6221 | 0.2849 | ok |
| 33 | EURSEK | 1D | trend=off zone=none mom=off risk=×1.5 | 362 | 37.9% | 0.4336 | 0.3534 | 0.2732 | ok |
| 34 | AUDUSD | 1D | trend=ON zone=1 mom=ON risk=×1 | 15 | 40.0% | 0.4889 | 0.3779 | 0.2668 | small |
| 35 | GBPUSD | 1D | trend=ON zone=1.5 mom=ON risk=×1.5 | 30 | 36.7% | 0.3900 | 0.3133 | 0.2367 | ok |
| 36 | USDMXN | 1D | trend=off zone=0.75 mom=off risk=×1.5 | 33 | 36.4% | 0.3804 | 0.3062 | 0.2320 | ok |
| 37 | NAS100 | 1D | trend=off zone=none mom=off risk=×1.5 | 302 | 36.1% | 0.3730 | 0.3023 | 0.2316 | ok |
| 38 | GBPSEK | 1D | trend=ON zone=0.75 mom=off risk=×1.5 | 25 | 36.0% | 0.3676 | 0.2952 | 0.2228 | small |
| 39 | NZDUSD | 1D | trend=ON zone=1.5 mom=off risk=×1 | 39 | 38.5% | 0.4278 | 0.3172 | 0.2066 | ok |
| 40 | XLMUSDT | 4H | trend=off zone=1.5 mom=ON risk=×1.5 | 43 | 34.9% | 0.3299 | 0.2644 | 0.1990 | ok |
| 41 | USDZAR | 1D | trend=off zone=1.5 mom=off risk=×1.5 | 86 | 34.9% | 0.3271 | 0.2589 | 0.1906 | ok |
| 42 | SPX500 | 1D | trend=off zone=none mom=off risk=×1.5 | 360 | 35.3% | 0.3367 | 0.2623 | 0.1878 | ok |
| 43 | EURCAD | 1D | trend=off zone=1 mom=ON risk=×1.5 | 20 | 35.0% | 0.3242 | 0.2483 | 0.1725 | small |
| 44 | NZDCHF | 1D | trend=off zone=1 mom=off risk=×1 | 32 | 37.5% | 0.3897 | 0.2793 | 0.1690 | ok |
| 45 | AUDJPY | 1D | trend=ON zone=1.5 mom=off risk=×1 | 54 | 37.0% | 0.3740 | 0.2666 | 0.1591 | ok |
| 46 | ETHUSDT | 4H | trend=off zone=1 mom=off risk=×1.5 | 65 | 33.9% | 0.2889 | 0.2239 | 0.1590 | ok |
| 47 | USDCAD | 1D | trend=ON zone=1.5 mom=off risk=×1.5 | 49 | 34.7% | 0.3094 | 0.2310 | 0.1527 | ok |
| 48 | NEARUSDT | 4H | trend=off zone=0.75 mom=off risk=×1 | 25 | 36.0% | 0.3437 | 0.2475 | 0.1512 | small |
| 49 | EURNZD | 1D | trend=off zone=0.75 mom=off risk=×1 | 27 | 37.0% | 0.3697 | 0.2579 | 0.1461 | small |
| 50 | DOTUSDT | 4H | trend=off zone=0.75 mom=off risk=×1.5 | 18 | 33.3% | 0.2689 | 0.2044 | 0.1400 | small |
| 51 | SOLUSDT | 4H | trend=ON zone=none mom=ON risk=×1.5 | 172 | 32.0% | 0.2151 | 0.1511 | 0.0871 | ok |
| 52 | DOGEUSDT | 4H | trend=ON zone=1.5 mom=off risk=×1.5 | 103 | 32.0% | 0.2159 | 0.1503 | 0.0847 | ok |
| 53 | ETCUSDT | 4H | trend=ON zone=none mom=ON risk=×1.5 | 210 | 30.9% | 0.1731 | 0.1081 | 0.0431 | ok |
| 54 | AUDCAD | 1D | trend=off zone=1 mom=ON risk=×1.5 | 16 | 31.3% | 0.1723 | 0.0946 | 0.0168 | small |
| 55 | LINKUSDT | 4H | trend=ON zone=none mom=ON risk=×1.5 | 197 | 29.9% | 0.1334 | 0.0688 | 0.0042 | ok |
| 56 | XAUUSD | 1D | trend=off zone=none mom=off risk=×1.5 | 360 | 30.6% | 0.1490 | 0.0757 | 0.0025 | ok |
| 57 | BNBUSDT | 4H | trend=ON zone=0.75 mom=ON risk=×1.5 | 10 | 30.0% | 0.1340 | 0.0679 | 0.0019 | small |
| 58 | ATOMUSDT | 4H | trend=off zone=0.75 mom=ON risk=×1.5 | 10 | 30.0% | 0.1334 | 0.0668 | 0.0002 | small |
| 59 | USDCHF | 1D | trend=ON zone=0.75 mom=ON risk=×1 | 6 | 33.3% | 0.2170 | 0.1006 | -0.0157 | ⚠ thin |
| 60 | USDSEK | 1D | trend=ON zone=none mom=off risk=×1 | 288 | 32.6% | 0.1955 | 0.0855 | -0.0245 | ok |
| 61 | USDJPY | 1D | trend=off zone=1.5 mom=off risk=×1.5 | 74 | 29.7% | 0.1109 | 0.0326 | -0.0457 | ok |
| 62 | CHFJPY | 1D | trend=ON zone=0.75 mom=off risk=×1 | 22 | 31.8% | 0.1581 | 0.0436 | -0.0710 | small |
| 63 | RUSSELL2000 | 1D | trend=off zone=none mom=off risk=×1 | 361 | 31.0% | 0.1354 | 0.0298 | -0.0758 | ok |
| 64 | XCUUSD | 1D | trend=off zone=none mom=off risk=×1.5 | 361 | 28.0% | 0.0499 | -0.0193 | -0.0885 | ok |
| 65 | AVAXUSDT | 4H | trend=off zone=1 mom=ON risk=×1.5 | 11 | 27.3% | 0.0253 | -0.0403 | -0.1059 | small |
| 66 | AUDNZD | 1D | trend=off zone=0.75 mom=off risk=×1.5 | 18 | 27.8% | 0.0336 | -0.0438 | -0.1213 | small |
| 67 | ASX200 | 1D | trend=off zone=1.5 mom=off risk=×1 | 86 | 30.2% | 0.0973 | -0.0146 | -0.1266 | ok |
| 68 | EURSGD | 1D | trend=ON zone=1 mom=ON risk=×1 | 13 | 30.8% | 0.1101 | -0.0106 | -0.1313 | small |
| 69 | HANGSENG | 1D | trend=ON zone=none mom=ON risk=×1.5 | 168 | 26.8% | 0.0013 | -0.0688 | -0.1389 | ok |
| 70 | EURAUD | 1D | trend=ON zone=0.75 mom=off risk=×1.5 | 26 | 26.9% | 0.0015 | -0.0739 | -0.1492 | small |
| 71 | UK100 | 1D | trend=ON zone=1 mom=ON risk=×1 | 11 | 27.3% | -0.0186 | -0.1281 | -0.2376 | small |
| 72 | BCHUSDT | 4H | trend=ON zone=none mom=ON risk=×1 | 179 | 26.3% | -0.0484 | -0.1470 | -0.2456 | ok |
| 73 | UNIUSDT | 4H | trend=off zone=none mom=off risk=×1 | 317 | 25.2% | -0.0876 | -0.1846 | -0.2817 | ok |
| 74 | EURPLN | 1D | trend=off zone=1.5 mom=off risk=×1 | 81 | 25.9% | -0.0864 | -0.2099 | -0.3334 | ok |
| 75 | AUDCHF | 1D | trend=off zone=none mom=ON risk=×1.5 | 271 | 22.1% | -0.1882 | -0.2620 | -0.3358 | ok |

## 3) Honest counts

- Candidates with ≥8 train trades: **2236** of 2400; of those, positive triple-cost train expectancy: **422**.
- Instruments whose best train variant has ≥8 trades: **67** of 75 (thin/noisy best on the rest: **8**).
- Frozen unseen performers: **5** — verdicts in section 1 (win% must reach 98% with a real sample to pass the gate; none does).

## 4) What this means

- The 10yr+ × 75-instrument arena now exists and judges every rule the same strict way (frozen selection, unseen test, triple costs).
- **No performer above is proven.** Treating any train ranking as an edge would be exactly the self-deception the gate exists to block.
- Next evidence upgrades: true 4H 2015→now for the 51 app instruments (needs owner OANDA token), more checkpoints/trades per variant, then re-freeze and re-test.

_Generated by `tools/eyeofra-performers.js` from `tools/eyeofra-hunt-report.json`. Regenerate after every hunt: `node tools/eyeofra-performers.js`._
