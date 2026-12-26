# Eye of Ra — Backtested Performers

- Source hunt: `tools/eyeofra-hunt100.js` · researchId `EYE_OF_RA_HUNT100_V1`
- Instruments: **75** · Candidates tested: **18000** (32 variants × instruments)
- Ledger manifest hash: `1c58f1a944f875ec1d6a16759df7929620c9ea0ee2641343baa06e05cc5ab6ac`
- Scope: owner order 2026-12-26 'I need 100%': widest honest search for highest frozen-test winRate (75 instruments, asymmetric barrier plans x strict filters)
- **Research only — liveDeploymentAllowed = false.** Train rankings below are *not* proof; only the frozen unseen test counts, and thin samples prove nothing.

## 1) Frozen unseen-test performers (judged on never-seen data)

| # | Instrument | TF | Variant | Test trades | Win% | Exp BASE | Exp DOUBLE | Exp TRIPLE | Gate verdict |
|---|-----------|----|---------|-------------|------|----------|------------|------------|--------------|
| 1 | USOIL | 1D | trend=off zone=1 mom=ON risk=×undefined | 13 | 100.0% | 0.1008 | 0.0766 | 0.0524 | win+cost bars pass (still needs Sentinel review) |
| 2 | USOIL | 1D | trend=off zone=1 mom=off risk=×undefined | 14 | 100.0% | 0.1008 | 0.0766 | 0.0524 | win+cost bars pass (still needs Sentinel review) |
| 3 | USOIL | 1D | trend=off zone=1 mom=off risk=×undefined | 14 | 78.6% | -0.0421 | -0.0663 | -0.0905 | below gate (win 78.6% < 98%, triple-cost ≤ 0) |
| 4 | USOIL | 1D | trend=off zone=1 mom=ON risk=×undefined | 13 | 76.9% | -0.0627 | -0.0869 | -0.1111 | below gate (win 76.9% < 98%, triple-cost ≤ 0) |
| 5 | NEARUSDT | 4H | trend=ON zone=none mom=ON risk=×undefined | 26 | 76.9% | -0.0627 | -0.0869 | -0.1112 | below gate (win 76.9% < 98%, triple-cost ≤ 0) |
| 6 | NEARUSDT | 4H | trend=ON zone=none mom=off risk=×undefined | 26 | 76.9% | -0.0627 | -0.0869 | -0.1112 | below gate (win 76.9% < 98%, triple-cost ≤ 0) |
| 7 | NZDCAD | 1D | trend=off zone=1 mom=ON risk=×undefined | 15 | 80.0% | -0.1291 | -0.1581 | -0.1872 | below gate (win 80.0% < 98%, triple-cost ≤ 0) |
| 8 | NZDCAD | 1D | trend=off zone=1 mom=off risk=×undefined | 15 | 80.0% | -0.1291 | -0.1581 | -0.1872 | below gate (win 80.0% < 98%, triple-cost ≤ 0) |
| 9 | NEARUSDT | 4H | trend=ON zone=none mom=ON risk=×undefined | 26 | 76.9% | -0.1589 | -0.1831 | -0.2073 | below gate (win 76.9% < 98%, triple-cost ≤ 0) |
| 10 | NEARUSDT | 4H | trend=ON zone=none mom=off risk=×undefined | 26 | 76.9% | -0.1589 | -0.1831 | -0.2073 | below gate (win 76.9% < 98%, triple-cost ≤ 0) |

## 2) All instruments ranked by best TRAIN variant (strict triple-cost expectancy)

Train = first 60% of each instrument history. Ranking here only orders the hunt — it is **not** out-of-sample proof.

| Rank | Instrument | TF | Best variant | Train trades | Win% | Exp BASE | Exp DOUBLE | Exp TRIPLE | Sample |
|------|-----------|----|--------------|--------------|------|----------|------------|------------|--------|
| 1 | NZDJPY | 1D | trend=ON zone=none mom=ON risk=×undefined | 8 | 100.0% | 0.4446 | 0.3891 | 0.3337 | small |
| 2 | EURJPY | 1D | trend=off zone=1 mom=ON risk=×undefined | 12 | 100.0% | 0.4428 | 0.3856 | 0.3284 | small |
| 3 | USOIL | 1D | trend=ON zone=1 mom=ON risk=×undefined | 16 | 100.0% | 0.2256 | 0.2012 | 0.1768 | small |
| 4 | DOGEUSDT | 4H | trend=ON zone=1 mom=ON risk=×undefined | 11 | 100.0% | 0.2250 | 0.1999 | 0.1749 | small |
| 5 | GBPAUD | 1D | trend=ON zone=1 mom=ON risk=×undefined | 17 | 100.0% | 0.2223 | 0.1947 | 0.1670 | small |
| 6 | GBPCAD | 1D | trend=ON zone=0.5 mom=ON risk=×undefined | 12 | 100.0% | 0.2218 | 0.1936 | 0.1654 | small |
| 7 | GBPCHF | 1D | trend=ON zone=1 mom=ON risk=×undefined | 12 | 100.0% | 0.2216 | 0.1931 | 0.1647 | small |
| 8 | EURUSD | 1D | trend=ON zone=1 mom=ON risk=×undefined | 10 | 100.0% | 0.2210 | 0.1920 | 0.1630 | small |
| 9 | EURSEK | 1D | trend=ON zone=none mom=ON risk=×undefined | 9 | 100.0% | 0.2192 | 0.1884 | 0.1576 | small |
| 10 | USDSGD | 1D | trend=ON zone=none mom=ON risk=×undefined | 9 | 100.0% | 0.2159 | 0.1818 | 0.1477 | small |
| 11 | LINKUSDT | 4H | trend=ON zone=none mom=ON risk=×undefined | 20 | 95.0% | 0.1633 | 0.1392 | 0.1150 | small |
| 12 | NZDCAD | 1D | trend=off zone=0.5 mom=ON risk=×undefined | 9 | 100.0% | 0.1957 | 0.1413 | 0.0870 | small |
| 13 | US30 | 1D | trend=off zone=1 mom=ON risk=×undefined | 10 | 100.0% | 0.1953 | 0.1406 | 0.0859 | small |
| 14 | USDMXN | 1D | trend=ON zone=1 mom=ON risk=×undefined | 10 | 100.0% | 0.1942 | 0.1384 | 0.0826 | small |
| 15 | UKOIL | 1D | trend=off zone=none mom=ON risk=×undefined | 30 | 96.7% | 0.1600 | 0.1117 | 0.0634 | ok |
| 16 | NEARUSDT | 4H | trend=ON zone=none mom=ON risk=×undefined | 33 | 100.0% | 0.1011 | 0.0772 | 0.0533 | ok |
| 17 | XRPUSDT | 4H | trend=ON zone=none mom=ON risk=×undefined | 16 | 100.0% | 0.1007 | 0.0764 | 0.0521 | small |
| 18 | BCHUSDT | 4H | trend=ON zone=1 mom=ON risk=×undefined | 10 | 100.0% | 0.1005 | 0.0760 | 0.0515 | small |
| 19 | BTCUSDT | 4H | trend=ON zone=1 mom=ON risk=×undefined | 19 | 100.0% | 0.1001 | 0.0752 | 0.0503 | small |
| 20 | AUDNZD | 1D | trend=ON zone=none mom=ON risk=×undefined | 11 | 90.9% | 0.1066 | 0.0768 | 0.0470 | small |
| 21 | AUDCAD | 1D | trend=ON zone=0.5 mom=ON risk=×undefined | 8 | 100.0% | 0.0956 | 0.0662 | 0.0367 | small |
| 22 | XAUUSD | 1D | trend=off zone=none mom=ON risk=×undefined | 25 | 96.0% | 0.1443 | 0.0886 | 0.0329 | small |
| 23 | EURCHF | 1D | trend=ON zone=none mom=ON risk=×undefined | 9 | 100.0% | 0.0920 | 0.0590 | 0.0261 | small |
| 24 | ETHUSDT | 4H | trend=ON zone=none mom=ON risk=×undefined | 33 | 97.0% | 0.0664 | 0.0418 | 0.0173 | ok |
| 25 | AVAXUSDT | 4H | trend=ON zone=none mom=ON risk=×undefined | 27 | 96.3% | 0.0592 | 0.0351 | 0.0110 | small |
| 26 | USDSEK | 1D | trend=off zone=1 mom=ON risk=×undefined | 16 | 93.8% | 0.1175 | 0.0630 | 0.0086 | small |
| 27 | BNBUSDT | 4H | trend=ON zone=none mom=ON risk=×undefined | 26 | 96.2% | 0.0569 | 0.0320 | 0.0072 | small |
| 28 | ATOMUSDT | 4H | trend=ON zone=none mom=ON risk=×undefined | 46 | 95.7% | 0.0520 | 0.0278 | 0.0037 | ok |
| 29 | XLMUSDT | 4H | trend=off zone=none mom=ON risk=×undefined | 40 | 95.0% | 0.0441 | 0.0194 | -0.0053 | ok |
| 30 | NATGAS | 1D | trend=off zone=1 mom=ON risk=×undefined | 11 | 90.9% | 0.0888 | 0.0412 | -0.0064 | small |
| 31 | DOTUSDT | 4H | trend=ON zone=none mom=ON risk=×undefined | 18 | 94.4% | 0.0384 | 0.0144 | -0.0097 | small |
| 32 | CADJPY | 1D | trend=ON zone=none mom=ON risk=×undefined | 14 | 85.7% | 0.0439 | 0.0163 | -0.0112 | small |
| 33 | CHFJPY | 1D | trend=ON zone=none mom=ON risk=×undefined | 20 | 95.0% | 0.0404 | 0.0121 | -0.0163 | small |
| 34 | SOLUSDT | 4H | trend=ON zone=none mom=ON risk=×undefined | 31 | 93.5% | 0.0282 | 0.0040 | -0.0202 | ok |
| 35 | XAGUSD | 1D | trend=off zone=none mom=ON risk=×undefined | 50 | 94.0% | 0.0313 | 0.0051 | -0.0210 | ok |
| 36 | AUDUSD | 1D | trend=off zone=none mom=ON risk=×undefined | 53 | 94.3% | 0.0334 | 0.0054 | -0.0225 | ok |
| 37 | NZDUSD | 1D | trend=ON zone=none mom=ON risk=×undefined | 12 | 91.7% | 0.0897 | 0.0336 | -0.0225 | small |
| 38 | SPX500 | 1D | trend=ON zone=none mom=ON risk=×undefined | 35 | 94.3% | 0.0325 | 0.0044 | -0.0238 | ok |
| 39 | ADAUSDT | 4H | trend=ON zone=1 mom=ON risk=×undefined | 14 | 92.9% | 0.0207 | -0.0033 | -0.0273 | small |
| 40 | EURSGD | 1D | trend=off zone=1 mom=off risk=×undefined | 18 | 94.4% | 0.0319 | 0.0014 | -0.0292 | small |
| 41 | GBPJPY | 1D | trend=off zone=1 mom=ON risk=×undefined | 14 | 92.9% | 0.0175 | -0.0097 | -0.0368 | small |
| 42 | LTCUSDT | 4H | trend=ON zone=none mom=ON risk=×undefined | 24 | 91.7% | 0.0070 | -0.0173 | -0.0415 | small |
| 43 | EURNZD | 1D | trend=off zone=1 mom=ON risk=×undefined | 14 | 92.9% | 0.0156 | -0.0134 | -0.0424 | small |
| 44 | HANGSENG | 1D | trend=ON zone=none mom=ON risk=×undefined | 51 | 92.2% | 0.0103 | -0.0162 | -0.0427 | ok |
| 45 | AUDJPY | 1D | trend=off zone=none mom=ON risk=×undefined | 38 | 92.1% | 0.0090 | -0.0182 | -0.0454 | ok |
| 46 | ETCUSDT | 4H | trend=ON zone=none mom=ON risk=×undefined | 46 | 91.3% | 0.0028 | -0.0215 | -0.0459 | ok |
| 47 | AUDCHF | 1D | trend=ON zone=none mom=ON risk=×undefined | 145 | 91.7% | 0.0043 | -0.0234 | -0.0510 | ok |
| 48 | GER40 | 1D | trend=ON zone=none mom=ON risk=×undefined | 46 | 91.3% | 0.0009 | -0.0253 | -0.0515 | ok |
| 49 | USDNOK | 1D | trend=off zone=none mom=ON risk=×undefined | 35 | 91.4% | 0.0018 | -0.0249 | -0.0517 | ok |
| 50 | ASX200 | 1D | trend=ON zone=none mom=ON risk=×undefined | 24 | 91.7% | 0.0031 | -0.0251 | -0.0533 | small |
| 51 | UK100 | 1D | trend=ON zone=none mom=ON risk=×undefined | 58 | 91.4% | 0.0006 | -0.0269 | -0.0543 | ok |
| 52 | EURCAD | 1D | trend=off zone=none mom=ON risk=×undefined | 36 | 91.7% | 0.0024 | -0.0265 | -0.0554 | ok |
| 53 | CADCHF | 1D | trend=off zone=1 mom=ON risk=×undefined | 12 | 91.7% | 0.0023 | -0.0266 | -0.0555 | small |
| 54 | EURNOK | 1D | trend=off zone=none mom=ON risk=×undefined | 206 | 91.3% | -0.0021 | -0.0309 | -0.0597 | ok |
| 55 | USDTRY | 1D | trend=off zone=none mom=ON risk=×undefined | 42 | 90.5% | -0.0088 | -0.0354 | -0.0621 | ok |
| 56 | RUSSELL2000 | 1D | trend=ON zone=none mom=ON risk=×undefined | 32 | 87.5% | 0.0417 | -0.0104 | -0.0625 | ok |
| 57 | USDJPY | 1D | trend=off zone=none mom=ON risk=×undefined | 340 | 91.2% | -0.0038 | -0.0333 | -0.0628 | ok |
| 58 | USDCAD | 1D | trend=ON zone=none mom=ON risk=×undefined | 33 | 90.9% | -0.0064 | -0.0356 | -0.0647 | ok |
| 59 | UNIUSDT | 4H | trend=off zone=none mom=ON risk=×undefined | 19 | 89.5% | -0.0177 | -0.0420 | -0.0663 | small |
| 60 | EURGBP | 1D | trend=ON zone=none mom=ON risk=×undefined | 160 | 90.6% | -0.0092 | -0.0380 | -0.0667 | ok |
| 61 | GBPSEK | 1D | trend=off zone=none mom=ON risk=×undefined | 10 | 90.0% | -0.0147 | -0.0419 | -0.0691 | small |
| 62 | GBPUSD | 1D | trend=off zone=none mom=off risk=×undefined | 298 | 89.9% | -0.0166 | -0.0450 | -0.0734 | ok |
| 63 | TRXUSDT | 4H | trend=off zone=1 mom=ON risk=×undefined | 18 | 88.9% | -0.0253 | -0.0506 | -0.0758 | small |
| 64 | EURAUD | 1D | trend=ON zone=none mom=ON risk=×undefined | 9 | 88.9% | -0.0280 | -0.0560 | -0.0841 | small |
| 65 | XPTUSD | 1D | trend=off zone=none mom=ON risk=×undefined | 61 | 88.5% | -0.0311 | -0.0581 | -0.0851 | ok |
| 66 | GBPNZD | 1D | trend=off zone=none mom=ON risk=×undefined | 32 | 87.5% | -0.0430 | -0.0703 | -0.0977 | ok |
| 67 | USDZAR | 1D | trend=off zone=none mom=ON risk=×undefined | 38 | 86.8% | -0.0486 | -0.0742 | -0.0998 | ok |
| 68 | JP225 | 1D | trend=off zone=none mom=ON risk=×undefined | 300 | 86.3% | -0.0553 | -0.0818 | -0.1083 | ok |
| 69 | XCUUSD | 1D | trend=off zone=none mom=off risk=×undefined | 317 | 85.8% | -0.0607 | -0.0867 | -0.1127 | ok |
| 70 | EURPLN | 1D | trend=off zone=none mom=off risk=×undefined | 209 | 86.1% | -0.0630 | -0.0949 | -0.1268 | ok |
| 71 | NAS100 | 1D | trend=ON zone=none mom=ON risk=×undefined | 65 | 84.6% | -0.0746 | -0.1011 | -0.1277 | ok |
| 72 | USDCHF | 1D | trend=off zone=none mom=ON risk=×undefined | 153 | 83.7% | -0.0883 | -0.1177 | -0.1472 | ok |
| 73 | NZDCHF | 1D | trend=ON zone=none mom=ON risk=×undefined | 11 | 81.8% | -0.1070 | -0.1344 | -0.1618 | small |
| 74 | XPDUSD | 1D | trend=off zone=none mom=ON risk=×undefined | 253 | 81.4% | -0.1099 | -0.1359 | -0.1618 | ok |
| 75 | USDHKD | 1D | trend=off zone=1 mom=ON risk=×undefined | 25 | 96.0% | -0.0492 | -0.1784 | -0.3077 | small |

## 3) Honest counts

- Candidates with ≥8 train trades: **6794** of 18000; of those, positive triple-cost train expectancy: **792**.
- Instruments whose best train variant has ≥8 trades: **75** of 75 (thin/noisy best on the rest: **0**).
- Frozen unseen performers: **10** — verdicts in section 1 (win% must reach 98% with a real sample to pass the gate; none does).

## 4) What this means

- The 10yr+ × 75-instrument arena now exists and judges every rule the same strict way (frozen selection, unseen test, triple costs).
- **No performer above is proven.** Treating any train ranking as an edge would be exactly the self-deception the gate exists to block.
- Next evidence upgrades: true 4H 2015→now for the 51 app instruments (needs owner OANDA token), more checkpoints/trades per variant, then re-freeze and re-test.

_Generated by `tools/eyeofra-performers.js` from `tools/eyeofra-hunt-report.json`. Regenerate after every hunt: `node tools/eyeofra-performers.js`._
