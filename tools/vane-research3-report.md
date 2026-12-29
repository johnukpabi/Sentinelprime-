# VANE strengthening screen #3 (current logic + variants)

Generated 2026-12-29T13:20:08Z. Primary: 1H, 11 instruments, cached long samples (Binance 3y / Yahoo 2y).
House PASS rule: net>0 both halves after costs AND gross>0 both halves AND >=6/11 symbols net-positive AND n>=800.
Frozen reference (pre-swing harness): Vane 1H net -0.2358R - V0_CURRENT here includes the shipped 50-bar swing stop, so expect less-bad, not identical.

| Rank | Variant | Params | n | TP1% | Gross | Net | NetH1 | NetH2 | GrossH1 | GrossH2 | Syms+ | PASS |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | C_ALL | {'swing': 100, 'tp_mult': 1.5, 'score_min': 2.0} | 5349 | 22.0 | 0.0251 | -0.0464 | -0.0484 | -0.0444 | 0.0301 | 0.0201 | 3/11 |  |
| 2 | C_STOP_TP | {'swing': 100, 'tp_mult': 1.5} | 5560 | 22.2 | 0.0215 | -0.0503 | -0.0547 | -0.0459 | 0.0243 | 0.0187 | 3/11 |  |
| 3 | C_STOP_SCORE | {'swing': 100, 'score_min': 2.0} | 5967 | 34.4 | 0.0201 | -0.0528 | -0.0555 | -0.0501 | 0.025 | 0.0152 | 1/11 |  |
| 4 | TP15 | {'tp_mult': 1.5} | 5637 | 22.8 | 0.0171 | -0.058 | -0.0629 | -0.0531 | 0.0179 | 0.0164 | 2/11 |  |
| 5 | SCORE20 | {'score_min': 2.0} | 6063 | 35.5 | 0.0177 | -0.0581 | -0.0611 | -0.055 | 0.0207 | 0.0146 | 1/11 |  |
| 6 | SWING100 | {'swing': 100} | 6222 | 34.5 | 0.0148 | -0.0584 | -0.0623 | -0.0545 | 0.0186 | 0.011 | 1/11 |  |
| 7 | C_STOP_EXP | {'swing': 100} | 6222 | 34.5 | 0.0148 | -0.0584 | -0.0623 | -0.0545 | 0.0186 | 0.011 | 1/11 |  |
| 8 | SWING75 | {'swing': 75} | 6268 | 34.8 | 0.0131 | -0.061 | -0.0637 | -0.0583 | 0.0174 | 0.0087 | 1/11 |  |
| 9 | V0_CURRENT | {} | 6326 | 35.6 | 0.0124 | -0.0636 | -0.0679 | -0.0594 | 0.0143 | 0.0105 | 1/11 |  |
| 10 | SCORE16 | {'score_min': 1.6} | 6252 | 35.5 | 0.0123 | -0.0636 | -0.0685 | -0.0588 | 0.0136 | 0.0111 | 1/11 |  |
| 11 | FLOOR2X | {'floor_mult': 2.0} | 6326 | 35.6 | 0.0124 | -0.0636 | -0.0679 | -0.0594 | 0.0143 | 0.0105 | 1/11 |  |
| 12 | AGREE5 | {'agree_min': 5} | 5542 | 36.5 | 0.0121 | -0.0657 | -0.0679 | -0.0636 | 0.0157 | 0.0084 | 2/11 |  |
| 13 | EXP48 | {'exp_mult': 2.0} | 5441 | 43.8 | 0.011 | -0.0676 | -0.0679 | -0.0672 | 0.0174 | 0.0045 | 1/11 |  |
| 14 | EXP12 | {'exp_mult': 0.5} | 7603 | 25.2 | 0.005 | -0.0686 | -0.0757 | -0.0615 | 0.0035 | 0.0065 | 2/11 |  |
| 15 | TP075 | {'tp_mult': 0.75} | 7026 | 45.1 | 0.007 | -0.0696 | -0.0768 | -0.0624 | 0.0061 | 0.0079 | 1/11 |  |
| 16 | SWING20 | {'swing': 20} | 6649 | 39.3 | 0.0147 | -0.0723 | -0.0744 | -0.0701 | 0.0154 | 0.0141 | 1/11 |  |
| 17 | C_PB_STOP | {'swing': 100, 'tp_mult': 1.5, 'mode': 'pullback'} | 3084 | 36.9 | -0.0071 | -0.173 | -0.1689 | -0.1772 | 0.011 | -0.0253 | 2/11 |  |
| 18 | PULLBACK | {'mode': 'pullback'} | 3414 | 46.8 | -0.0322 | -0.1977 | -0.2019 | -0.1934 | -0.0247 | -0.0397 | 1/11 |  |

## 15m secondary (BTC/ETH/SOL only, 2y)

- V0_CURRENT: n=5429 gross 0.0214 net -0.1158 (H1 -0.0948 / H2 -0.1369)
- C_ALL: n=4683 gross 0.0177 net -0.0966 (H1 -0.0884 / H2 -0.1048)
- C_STOP_TP: n=4706 gross 0.0202 net -0.0943 (H1 -0.0841 / H2 -0.1045)
- C_STOP_SCORE: n=5161 gross 0.0209 net -0.0923 (H1 -0.076 / H2 -0.1087)

Group bests: {'STOP': 'SWING100', 'TP': 'TP15', 'SCORE': 'SCORE20', 'EXP': 'V0_CURRENT'}

**No variant passes the house rule on 1H.**
V0_CURRENT is the shipped logic incl. swing-50 stop. Anything ranked above it is less-bad in-sample; shipping a non-pass requires the damage-reduction precedent (gross positive both halves) and honest labelling - see ship commit if any.
Notes: HTF via time-keyed 4H aggregation (server chunks sequentially over its 200-bar cache - phase differs slightly, declared). VWAP vote absent on zero-volume Yahoo FX bars (same as live). Pullback: cancel-if-missed checked before fill same-bar (pessimistic). News/spread gates not replayable.
