# VANE execution-family research #2 — 2026-12-29 08:14 UTC

Pre-declared: R1 pullback limit (0.5R, 8-bar window, cancel-if-ran-away), R2 touch limit (3 bars), R3 cost gate (skip if cost>0.25R). Same frozen costs, 1H long samples.
PASS needs pooled taker-net > 0 in BOTH halves + gross > 0 + n>=300. Maker column is sensitivity only.

| Variant | Attempts | Filled n | Gross avgR | Net avgR (taker) | NetMaker sens. | Half1 net | Half2 net | Series both+ | PASS |
|---|---|---|---|---|---|---|---|---|---|
| V0_baseline | 12920 | 12920 | -0.007 | -0.2358 | -0.1214 | -0.2096 | -0.2619 | 0/11 | no |
| R1_pullback | 15744 | 9935 | 0.2424 | -0.2178 | 0.0123 | -0.1713 | -0.2642 | 1/11 | no |
| R2_touch | 12922 | 10797 | -0.1898 | -0.4137 | -0.3017 | -0.3966 | -0.4307 | 0/11 | no |
| R3_costGate | 20014 | 8686 | -0.0114 | -0.1645 | -0.0879 | -0.1659 | -0.1631 | 0/11 | no |

Verdict: NO variant passes. Execution tweaks on the same signal do not manufacture an edge; the forward record + genuinely new information (news/spread data) remain the honest paths.
