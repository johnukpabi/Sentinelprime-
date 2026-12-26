# Eye of Ra — WALK-FORWARD Hunt (TRUE OANDA daily/weekly)

- **Research only — liveDeploymentAllowed = false.** The strict gate still decides anything live.
- Method: pattern(12) x mode(11 incl confHTF) x plan(0.5R/1R) on TRUE OANDA-aggregated 1D + 1W (2015->now). Two validations: (A) 50/50 frozen split purge50; (B) 4-fold expanding walk-forward (test slices 40-55/55-70/70-85/85-100%, purge50 each). WF-100 = pooled WF winRate 1.0, pooled closed>=20, every fold with >=3 closed also 100%. Trades computed once per (bar,side,plan), bucketed by fold. All indicators causal. Candidates tested = 26774 (multiple-testing inflation declared).
- Candidates tested: **26774** · **WF-100 club (pooled 100.00%, ≥20 trades, no losing fold): 0** · 50/50-split club (≥10 test): 21 · gate-size near-misses (WF ≥98%, ≥40 trades): 0
- ⚠️ Multiple-testing inflation declared: with 26774 combos, pooled samples and fold consistency are the trust metric.

## 🏆 WF-100 CLUB — 100.00% on every walk-forward fold

| Symbol | TF | Pattern | Mode | Plan | Pooled trades | Exp BASE | Exp TRIPLE | Folds W/N | 50/50 test |
|--------|----|---------|------|------|---------------|----------|------------|-----------|------------|
| — | no combo held 100.00% across all folds at ≥20 pooled trades | | | | | | | | |

## 🎯 Gate-size near-misses — WF pooled win ≥98% with ≥40 trades

| Symbol | TF | Pattern | Mode | Plan | Pooled trades | Pooled win | Exp TRIPLE | Min fold win |
|--------|----|---------|------|------|---------------|------------|------------|--------------|
| — | none reached 98% at 40+ pooled trades | | | | | | | |

## 50/50-SPLIT CLUB — 100.00% on the deep test half (≥10 trades)

| Symbol | TF | Pattern | Mode | Plan | Test trades | Exp TRIPLE |
|--------|----|---------|------|------|-------------|------------|
| GBPNZD | 1D | piercingLine | confST | 0.5R | **undefined** | — |
| XAGUSD | 1D | darkCloudCover | confST | 0.5R | **undefined** | — |
| GBPAUD | 1D | eveningStar | confRoc | 0.5R | **undefined** | — |
| USDSGD | 1D | eveningStar | confRoc | 0.5R | **undefined** | — |
| USDSGD | 1D | eveningStar | confST | 0.5R | **undefined** | — |
| JP225 | 1D | eveningStar | confRoc | 0.5R | **undefined** | — |
| XAGUSD | 1D | darkCloudCover | confRoc | 0.5R | **undefined** | — |
| XAGUSD | 1D | darkCloudCover | confSlope | 0.5R | **undefined** | — |
| XAGUSD | 1D | darkCloudCover | confWide | 0.5R | **undefined** | — |
| XAUUSD | 1D | morningStar | confStoch | 0.5R | **undefined** | — |
| USDJPY | 1W | bullishEngulfing | conf | 0.5R | **undefined** | — |
| USDJPY | 1W | bullishEngulfing | confHTF | 0.5R | **undefined** | — |
| EURNOK | 1D | morningStar | confSlope | 0.5R | **undefined** | — |
| GBPAUD | 1D | eveningStar | confWide | 0.5R | **undefined** | — |
| USDJPY | 1W | bullishEngulfing | confSlope | 0.5R | **undefined** | — |
| JP225 | 1D | eveningStar | confSlope | 0.5R | **undefined** | — |
| NATGAS | 1D | eveningStar | confRoc | 0.5R | **undefined** | — |
| USDJPY | 1D | hammer | conf | 0.5R | **undefined** | — |
| USDJPY | 1D | hammer | confSlope | 0.5R | **undefined** | — |
| EURPLN | 1W | shootingStar | raw | 0.5R | **undefined** | — |
| USDJPY | 1W | bullishEngulfing | confStoch | 0.5R | **undefined** | — |

## Stack lift (walk-forward)

| Mode | Combos | WF-100 | Split club | Gate-size ≥98% |
|------|--------|--------|------------|---------------|
| raw | 2434 | 0 | 1 | 0 |
| conf | 2434 | 0 | 2 | 0 |
| score2 | 2434 | 0 | 0 | 0 |
| confStoch | 2434 | 0 | 2 | 0 |
| confRoc | 2434 | 0 | 5 | 0 |
| confAdx25 | 2434 | 0 | 0 | 0 |
| confST | 2434 | 0 | 3 | 0 |
| confSlope | 2434 | 0 | 5 | 0 |
| confWide | 2434 | 0 | 2 | 0 |
| confAll | 2434 | 0 | 0 | 0 |
| confHTF | 2434 | 0 | 1 | 0 |

## Biggest WF samples (≥40 pooled trades), best win rates

| Symbol | TF | Pattern | Mode | Plan | Pooled trades | Pooled win | Exp TRIPLE |
|--------|----|---------|------|------|---------------|------------|------------|
| XPTUSD | 1D | bullishEngulfing | conf | 0.5R | undefined | NaN% | — |
| USDSEK | 1D | morningStar | raw | 0.5R | undefined | NaN% | — |
| USDSEK | 1D | morningStar | score2 | 0.5R | undefined | NaN% | — |
| AUDUSD | 1D | bullishEngulfing | confSlope | 0.5R | undefined | NaN% | — |
| XPTUSD | 1D | bullishEngulfing | confStoch | 0.5R | undefined | NaN% | — |
| GBPJPY | 1D | piercingLine | raw | 0.5R | undefined | NaN% | — |
| EURCAD | 1D | morningStar | raw | 0.5R | undefined | NaN% | — |
| EURCAD | 1D | morningStar | score2 | 0.5R | undefined | NaN% | — |
| US30 | 1D | eveningStar | raw | 0.5R | undefined | NaN% | — |
| USDJPY | 1D | bullishEngulfing | confHTF | 0.5R | undefined | NaN% | — |
| AUDUSD | 1D | bullishEngulfing | conf | 0.5R | undefined | NaN% | — |
| GBPJPY | 1D | piercingLine | score2 | 0.5R | undefined | NaN% | — |
| US30 | 1D | eveningStar | score2 | 0.5R | undefined | NaN% | — |
| XPTUSD | 1D | bullishEngulfing | score2 | 0.5R | undefined | NaN% | — |
| AUDCAD | 1D | bullishEngulfing | raw | 0.5R | undefined | NaN% | — |
| XPTUSD | 1D | bullishEngulfing | raw | 0.5R | undefined | NaN% | — |
| AUDCAD | 1D | bullishEngulfing | conf | 0.5R | undefined | NaN% | — |
| EURUSD | 1D | morningStar | raw | 0.5R | undefined | NaN% | — |
| EURUSD | 1D | morningStar | score2 | 0.5R | undefined | NaN% | — |
| XAUUSD | 1D | morningStar | raw | 0.5R | undefined | NaN% | — |

_Runtime 46s · generated by `tools/eyeofra-huntwf.js` · research only._
