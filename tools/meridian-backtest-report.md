# Meridian Desk (sentinelprime3 /s3/) - frozen proof replay

Generated 2026-12-29T11:49:41Z. Rules frozen = shipped desk logic, no tuning. Entry at signal-bar close (5m book).
Management: thirds at TP1/TP2/TP3 (1R/2R/3R), stop-first same-bar, TP1 -> stop to break-even,
24h horizon exit at close (desk live has no timeout). Non-overlapping per symbol. Costs subtracted in R.
Crypto: Binance spot 5m ~2y, real volume in orderFlow (as designed). FX: Yahoo 5m ~60d SHORT SAMPLE,
equal-weight flow = the shipped Prime FX path (FX feeds carry v=0). Price rounding ignored.

## Aggregates

- Crypto (primary, long sample): n=66003 TP1hit 49.7% TP3 15.0% grossAvgR -0.0289 **netAvgR -0.4137** netSumR -27306.19 avgCostR 0.3849 outcomes {'TP3': 9922, 'STOP': 33111, 'BE': 22423, 'TIMEOUT': 547}
  halves (chronological): H1 net -0.3568 (n=33001) · H2 net -0.4707 (n=33002)
- FX (short sample only): n=3030 netAvgR -0.5065 TP1hit 48.8%
- Crypto by call: WITH-TREND n=39869 net -0.419 · COUNTER-TREND n=26134 net -0.4057
- Crypto by side: BUY n=31821 net -0.435 · SELL n=34182 net -0.3939

## Per symbol

| Symbol | Bars | From | n | TP1% | Gross avgR | Net avgR | Net sumR | H1 net | H2 net | CostR |
|---|---|---|---|---|---|---|---|---|---|---|
| BTCUSD | 210240 | 2024-12-29 | 5774 | 49.4 | -0.0259 | -0.7793 | -4499.92 | -0.7641 | -0.7945 | 0.7534 |
| ETHUSD | 210240 | 2024-12-29 | 5475 | 49.6 | -0.023 | -0.4478 | -2451.84 | -0.3734 | -0.5222 | 0.4249 |
| SOLUSD | 210240 | 2024-12-29 | 5132 | 50.7 | -0.0059 | -0.3371 | -1729.76 | -0.2534 | -0.4207 | 0.3311 |
| XRPUSD | 210240 | 2024-12-29 | 5448 | 49.4 | -0.0398 | -0.4175 | -2274.36 | -0.3394 | -0.4955 | 0.3776 |
| BNBUSD | 210240 | 2024-12-29 | 5649 | 50.8 | -0.0009 | -0.5749 | -3247.63 | -0.5356 | -0.6142 | 0.574 |
| ADAUSD | 210240 | 2024-12-29 | 5388 | 49.2 | -0.0325 | -0.3074 | -1656.29 | -0.2937 | -0.3211 | 0.2749 |
| DOGEUSD | 210240 | 2024-12-29 | 5328 | 50.6 | -0.0042 | -0.3235 | -1723.49 | -0.234 | -0.413 | 0.3193 |
| AVAXUSD | 210240 | 2024-12-29 | 5521 | 49.1 | -0.0398 | -0.3264 | -1801.98 | -0.2522 | -0.4005 | 0.2866 |
| LINKUSD | 210240 | 2024-12-29 | 5163 | 48.2 | -0.0585 | -0.3383 | -1746.63 | -0.2891 | -0.3875 | 0.2798 |
| LTCUSD | 210240 | 2024-12-29 | 5456 | 49.3 | -0.059 | -0.4126 | -2250.89 | -0.3355 | -0.4896 | 0.3535 |
| DOTUSD | 210240 | 2024-12-29 | 5609 | 49.1 | -0.0552 | -0.3309 | -1855.96 | -0.2843 | -0.3775 | 0.2757 |
| ATOMUSD | 210240 | 2024-12-29 | 6060 | 50.9 | -0.0042 | -0.3412 | -2067.42 | -0.2915 | -0.3908 | 0.337 |
| EURUSD | 16694 | 2026-10-06 | 539 | 50.8 | 0.0281 | -0.3667 | -197.66 | -0.3418 | -0.3915 | 0.3948 |
| GBPUSD | 16723 | 2026-10-06 | 502 | 47.6 | -0.0446 | -0.6153 | -308.86 | -0.6221 | -0.6084 | 0.5707 |
| USDJPY | 16661 | 2026-10-06 | 316 | 43.4 | -0.1721 | -0.5656 | -178.73 | -0.4806 | -0.6506 | 0.3935 |
| AUDUSD | 16868 | 2026-10-06 | 629 | 51.0 | 0.0645 | -0.4492 | -282.54 | -0.5289 | -0.3697 | 0.5137 |
| USDCHF | 16650 | 2026-10-06 | 299 | 49.2 | -0.0646 | -0.4417 | -132.07 | -0.4941 | -0.3896 | 0.3771 |
| USDCAD | 16688 | 2026-10-06 | 104 | 51.9 | -0.0649 | -0.3958 | -41.16 | -0.1133 | -0.6783 | 0.3309 |
| NZDUSD | 16818 | 2026-10-06 | 641 | 48.0 | 0.0144 | -0.6143 | -393.76 | -0.5873 | -0.6412 | 0.6287 |

Reading: an edge claim needs netAvgR > 0 in BOTH chronological halves on the long-sample crypto aggregate after costs.
**Verdict: FAIL - Meridian desk logic is NOT proven stronger: net-negative after costs and/or halves disagree (see above)**.
Sensitivity (same 66,003 trades): grossAvgR is negative in BOTH halves before any costs (H1 -0.0082, H2 -0.0495), and even at a maker-style 0.05% round-trip cost netAvgR stays negative in both halves (-0.0953 / -0.1548). The FAIL is not a cost-accounting artifact.
Comparison (frozen Vane harness, tools/vane-backtest-report.md): Vane 1H netAvgR -0.2358, 15m netAvgR -0.6017 - also unproven.
FX rows are ~60-day samples: descriptive only, never proof. Horizon 288 bars caps trades the live paper book would hold longer.
