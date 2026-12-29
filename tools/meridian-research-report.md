# Meridian variant research (screen + round-2 combos)

Generated 2026-12-29T12:53:33Z. Baseline reproduced exactly (n=66003, net -0.4137R) before any variant was trusted.
PASS rule: netAvgR>0 both halves after 0.20% RT costs AND gross>0 both halves AND >=8/12 symbols net-pos AND n>=1000.

| Rank | Variant | Params | n | TP1% | Gross | Net | NetH1 | NetH2 | GrossH1 | GrossH2 | Syms+ | PASS |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | C_ALL | {'tf': 12, 'stop_mode': 'swing50', 'st_mult': 4.0, 'strong_only': True, 'tp_mode': 'legs_nobe'} | 5323 | 14.4 | 0.009 | -0.0324 | -0.021 | -0.0437 | 0.017 | 0.0011 | 1/12 |  |
| 2 | C_TF_STOP_FILT | {'tf': 12, 'stop_mode': 'swing50', 'strong_only': True} | 5661 | 13.8 | 0.0014 | -0.0399 | -0.029 | -0.0508 | 0.0085 | -0.0057 | 0/12 |  |
| 3 | C_TF_STOP | {'tf': 12, 'stop_mode': 'swing50'} | 7054 | 15.1 | 0.0017 | -0.042 | -0.0439 | -0.0402 | -0.0047 | 0.0082 | 1/12 |  |
| 4 | C_TF_FILT | {'tf': 12, 'strong_only': True} | 7004 | 38.0 | -0.0153 | -0.1025 | -0.0869 | -0.118 | -0.0077 | -0.0229 | 0/12 |  |
| 5 | T60 | {'tf': 12} | 9280 | 39.6 | -0.0163 | -0.1116 | -0.1074 | -0.1158 | -0.0213 | -0.0113 | 0/12 |  |
| 6 | C_STOP_FILT_TP | {'stop_mode': 'swing50', 'strong_only': True, 'tp_mode': 'legs_nobe'} | 13812 | 43.7 | 0.0248 | -0.1153 | -0.0937 | -0.1369 | 0.0352 | 0.0144 | 0/12 |  |
| 7 | C_STOP_ST | {'stop_mode': 'swing50', 'st_mult': 4.0} | 15431 | 44.0 | 0.025 | -0.1159 | -0.0968 | -0.135 | 0.0307 | 0.0194 | 0/12 |  |
| 8 | SWING50 | {'stop_mode': 'swing50'} | 15781 | 43.7 | 0.0181 | -0.1241 | -0.1074 | -0.1409 | 0.0209 | 0.0153 | 0/12 |  |
| 9 | T15 | {'tf': 3} | 23224 | 50.7 | 0.0144 | -0.1859 | -0.1614 | -0.2105 | 0.0205 | 0.0082 | 0/12 |  |
| — | T15+SWING50 (targeted TF×stop completion) | {'tf': 3, 'stop_mode': 'swing50'} | 10811 | 34.9 | 0.0209 | -0.0703 | -0.0641 | -0.0766 | 0.018 | 0.0237 | 0/12 |  |
| 10 | ST4 | {'st_mult': 4.0} | 41607 | 50.0 | -0.0022 | -0.302 | -0.2696 | -0.3344 | 0.0036 | -0.0081 | 0/12 |  |
| 11 | S30 | {'atr_mult': 3.0} | 47378 | 49.4 | -0.0168 | -0.3133 | -0.2744 | -0.3522 | -0.0043 | -0.0293 | 0/12 |  |
| 12 | NOBE | {'tp_mode': 'legs_nobe'} | 44582 | 49.6 | 0.0127 | -0.3549 | -0.3097 | -0.4001 | 0.0233 | 0.0022 | 0/12 |  |
| 13 | S25 | {'atr_mult': 2.5} | 58541 | 49.6 | -0.0233 | -0.3625 | -0.3152 | -0.4098 | -0.0065 | -0.0401 | 0/12 |  |
| 14 | S20 | {'atr_mult': 2.0} | 63522 | 49.7 | -0.0259 | -0.3908 | -0.3372 | -0.4444 | -0.0054 | -0.0464 | 0/12 |  |
| 15 | TP1ONLY | {'tp_mode': 'tp1'} | 109109 | 49.5 | -0.01 | -0.3915 | -0.3415 | -0.4415 | 0.0002 | -0.0201 | 0/12 |  |
| 16 | STRONG | {'strong_only': True} | 57116 | 49.3 | -0.03 | -0.3929 | -0.3353 | -0.4504 | -0.0059 | -0.0541 | 0/12 |  |
| 17 | WITHONLY | {'with_trend_only': True} | 44624 | 49.6 | -0.0273 | -0.4022 | -0.3484 | -0.456 | -0.0104 | -0.0442 | 0/12 |  |
| 18 | FLOW25 | {'flow_min': 0.25} | 46285 | 49.5 | -0.0316 | -0.4031 | -0.3385 | -0.4676 | -0.0023 | -0.0609 | 0/12 |  |
| 19 | NOCOMP | {'regime_skip': 'compressed'} | 63436 | 49.8 | -0.0277 | -0.4042 | -0.3505 | -0.4579 | -0.0099 | -0.0456 | 0/12 |  |
| 20 | FLOW15 | {'flow_min': 0.15} | 57528 | 49.7 | -0.0279 | -0.4063 | -0.3518 | -0.4607 | -0.008 | -0.0478 | 0/12 |  |
| 21 | STP10 | {'st_period': 10} | 62990 | 49.5 | -0.0297 | -0.4119 | -0.3543 | -0.4695 | -0.0084 | -0.051 | 0/12 |  |
| 22 | BASE | {} | 66003 | 49.7 | -0.0288 | -0.4137 | -0.3568 | -0.4707 | -0.0082 | -0.0495 | 0/12 |  |
| 23 | STP20 | {'st_period': 20} | 68479 | 49.6 | -0.0332 | -0.4161 | -0.3614 | -0.4708 | -0.015 | -0.0515 | 0/12 |  |
| 24 | SESSION | {'session_only': True} | 48333 | 49.6 | -0.0344 | -0.4214 | -0.3701 | -0.4727 | -0.0243 | -0.0446 | 0/12 |  |
| 25 | NOEXP | {'regime_skip': 'expanded'} | 61196 | 49.4 | -0.0338 | -0.4372 | -0.3678 | -0.5066 | -0.0046 | -0.063 | 0/12 |  |
| 26 | ST2 | {'st_mult': 2.0} | 118560 | 49.2 | -0.0587 | -0.5827 | -0.5128 | -0.6526 | -0.038 | -0.0794 | 0/12 |  |

Group bests: {'TF': 'T60', 'STOP': 'SWING50', 'ST': 'ST4', 'FILT': 'STRONG', 'TP': 'NOBE'}

**No variant passes.** Best available is the rank-1 row above - strongest does not mean proven.
Multiple-comparison caution: ~26 variants screened on the same 2y sample; a PASS would still need forward paper-book confirmation before any money trust.
Ship decision (v2.3.109): SWING50 stop shipped at 5m (single mechanism, live feed depth seeds it exactly as tested: prev-50 swing + 1.5xATR floor). T15+SWING50/C_ALL tested stronger in-sample but NOT shipped: live /api/s3 candles are ~160-200 bars, cannot seed the 15m book + 4H-HTF machinery as the 2y replay did - shipping would run a different strategy than tested. Revisit if Prime candle depth is deepened. Honest status: SWING50 net -0.1241R (0/12 symbols net-positive after 0.20% costs) = damage reduction, gross positive both halves (+0.0209/+0.0153), NOT proven profitable.
Costs 0.20% RT crypto taker. Horizon 24h (288/96/24 bars by TF). Same-bar stop-first, TP1->BE (legs modes).
