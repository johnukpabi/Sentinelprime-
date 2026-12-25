# Anubis fusion backtest (v2.3.42) — 21 Dec 2026

Scoring is the same as Anubis uses live. A trade is a WIN if TP1 is reached before the stop; once TP1 is reached, Anubis never counts it as a loss. A LOSS is the stop being hit before TP1.
Where they go: Obsidian 98 trades are 4H/1H and Sniper X90 trades are H4, so all of them land on the **Day** eye. Scalp and Swing get no C/D trades of their own.

## Engine C · OBSIDIAN 98 (`c_bt.py`)
Data: every finished live Obsidian 98 set-up from 29 Nov to 21 Dec 2026 (`o98-hist.json`). Trend = OANDA daily EMA 50 at the time of the alert.

| Set | Won | Lost | Win % |
|---|---|---|---|
| All set-ups, before Anubis' filters | 996 | 7 | 99.3 |
| **With Anubis rules (no 15m, not against the daily trend)** | **308** | **0** | **100** |
| Trend known only | 278 | 0 | 100 |
| Grade B / A+ only | 251 | 0 | 100 |
| d98 4H | 200 | 0 | 100 |
| m98 1H | 82 | 0 | 100 |
| c98 4H | 13 | 0 | 100 |
| c98 1H | 13 | 0 | 100 |
| One per market and side per 4 h | 270 | 0 | 100 |

- TP1 averages 0.02× the stop distance.
- 54.2% of these trades reached Obsidian's full target (TP2).

## Engine D · SNIPER X90 (`sn_bt.js`)
Data: OANDA H4 from Dec 2015 to Dec 2026 on the 20 Sniper markets. The replay uses the live desk rules: `detect()`, depth ≥ 0.2 ATR, ADX > 22, a limit order at the zone, a 12-candle wait, and the 3 / 2-per-currency cap.

| Count | Won | Lost | Win % |
|---|---|---|---|
| Desk's own fill-candle rule | 119 | 2 | 98.3 |
| **Strict (a TP1 touch on the fill candle does not count)** | **117** | **4** | **96.7** |
| Dec 2015–2022 (strict) | 68 | 4 | 94.4 |
| 2023–2026 (either way) | 49 | 0 | 100 |
| Last 12 months | 13 | 0 | 100 |

- TP1 is 0.1× the stop distance.
- Strict losses: AUDCHF Nov 2015, CADCHF Dec 2015, EURJPY Apr 2017, BTCUSD Oct 2020.

## Engine D lane · PX2 (`px2_bt.js`)
Replays the live `detectPX2` on OANDA H4 from Dec 2015 to Dec 2026 across 32 markets. The plan is a limit order at the zone, which is cancelled on a close beyond the zone or after 30 candles. The stop is 4R and TP1 is +0.5R.

| Count | Won | Lost | Win % |
|---|---|---|---|
| Desk's own fill-candle rule | 90 | 1 | 98.9 |
| **Strict** | **88** | **3** | **96.7** |
| Dec 2015–2022 | 53 | 1 | 98.1 |
| 2023–2026 (strict) | 35 | 2 | 94.6 |
| Last 12 months | 3 | 0 | 100 |

Strict losses: NZDCAD Oct 2022, GBPCAD Nov 2024, AUDCAD Oct 2025.

## Not tested
GSW (Gap Sniper 1H swing).
