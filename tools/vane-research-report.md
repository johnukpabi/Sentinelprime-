# VANE signal-family research — 2026-12-29 08:08 UTC

Pre-declared variants on the frozen v2.3.101 baseline, 1H long samples, identical costs.
PASS needs pooled net > 0 in BOTH halves + gross > 0 + n>=300. Declared before running.

| Variant | n | TP1 hit% | Gross avgR | Net avgR | Net sumR | Half1 net | Half2 net | Series both-halves+ | PASS |
|---|---|---|---|---|---|---|---|---|---|
| V0_baseline | 12920 | 49.5 | -0.007 | -0.2358 | -3046.22 | -0.2096 | -0.2619 | 0/11 | no |
| V1_strongHTF | 12920 | 49.5 | -0.007 | -0.2358 | -3046.22 | -0.2096 | -0.2619 | 0/11 | no |
| V2_breakout | 3108 | 49.3 | -0.0142 | -0.245 | -761.4 | -0.215 | -0.2748 | 0/11 | no |
| V3_activeVol | 5857 | 49.2 | -0.0111 | -0.1877 | -1099.41 | -0.1812 | -0.1942 | 0/11 | no |
| V4_break+vol | 1306 | 50.9 | 0.0197 | -0.1615 | -210.92 | -0.1816 | -0.1566 | 0/10 | no |
| V5_trendPower | 5762 | 49.7 | -0.0041 | -0.2129 | -1226.51 | -0.1981 | -0.2276 | 0/11 | no |

Note: V1_strongHTF is mathematically identical to V0 — the HTF bias is EMA21(±1) + SMA50(±1), so a passing bias (±2/0) is always full-strength already. The >0 gate was already requiring both to agree.

Verdict: NO variant passes. The shipped rules remain the honest desk; no edge claimed. Next lever is execution cost or new information (news/spread-aware), not more vote tweaking.
