# 🔑 The Five Key Levels: deep test
**OHP · OLP · FVG · Order Block · Rejection Block** · tested 14 Nov 2026 · OANDA candles **2009 → 2026** · 28 forex pairs + Gold + Silver · Daily, H4 and H1.
Then checked on **22 more markets the search never saw** (oil, gas, indices, BTC, platinum, copper, exotic FX).

---

## The answer in one table

| Level | H1 | H4 | Daily (on the 30 markets) | Daily on 22 unseen markets | Verdict |
|---|---|---|---|---|---|
| **Order Block** | ❌ loses | ❌ loses | ⚠️ +0.10R (about the same as luck) | ❌ −0.06R | **No edge** |
| **Rejection Block** | ❌ loses | ❌ loses | ⚠️ +0.10R (about the same as luck) | ❌ −0.11R | **No edge** |
| **FVG** | ❌ loses | ❌ ≈ 0 | ❌ best filtered rule failed on 2019-26 | n/a | Raw Daily FVG is only slightly positive |
| **OHP / OLP**, sweep + shift | ❌ | ❌ +0.06R (fails) | ✅ **+0.43R a trade on 2019-26** | ❌ **−0.08R** | **Fragile: works on the 30 markets, failed on new markets** |
| OHP / OLP, breakout + retest | ❌ | ❌ | ❌ | n/a | No edge |

**Plain answer:** after **19,206 rule versions**, nothing on H1 or H4 works. Order Block, Rejection Block and FVG with filters show no edge.
One Daily rule stood out: the **liquidity sweep + shift** (OHP/OLP). It made **+0.43R a trade** on years the search never saw (2019-26), but it **lost on 22 other markets**.

---

## How the deep test worked
- **12 setup versions:**
  - Order Block: entry at the edge or the middle.
  - Rejection Block: entry at the wick base or the middle.
  - OHP/OLP: sweep + shift, or breakout + retest.
  - FVG: entry at the edge or the 50% line, with two stop positions.
- **2 random control setups**, put through exactly the same search.
- **11 filters, combined up to 3 at a time**, each tested at TP 1R, 2R and 3R:
  - trend: 200 EMA, 50 EMA slope, higher-timeframe trend
  - price location: discount/premium
  - candle and zone: displacement, tight zone, confluence
  - volatility: rising or calm
  - entry timing: quick fill, London/NY session
- **No look-ahead.** A level only counts after its candles close.
- **Hard fills:**
  - A limit order only fills if price trades through it by one spread.
  - If the stop and the target are both inside the same candle, it counts as a loss.
- **Spread** is charged on every trade. Rules were picked at 1.5× spread and checked at 2.5×.
- **Rules were picked on 2009-2018 only**, then tested on 2019-2026.

### Luck baseline (the same search on random trades)
| | Daily | H4 | H1 |
|---|---|---|---|
| Rule versions searched | 4,422 | 7,149 | 7,635 |
| Top 40 real rules, average on 2019-26 | **+0.045R** | −0.034R | −0.112R |
| Top 40 random rules, average on 2019-26 | −0.080R | −0.081R | −0.192R |
| Rules that pass (real / random) | 11 / 3 | 0 / 0 | 0 / 0 |

---

## 💧 The one survivor: Daily liquidity sweep + shift
**OLP → BUY (OHP is the mirror → SELL):**
1. A Daily wick takes the old 20-day low and the candle closes back above it.
2. Within 5 days, a Daily candle **closes above that sweep candle's high**. Only the first shift counts.
3. At that close, all three filters must pass:
   - the 100-day EMA is rising over 20 days
   - price is in the lower half of the 50-day range
   - volatility is calm (14-day ATR below 0.9 × the 100-day ATR)
4. **Enter at the next Daily open.** Stop goes 0.1 ATR beyond the sweep wick. Target is **3R**. The trade closes after 100 Daily candles if neither is hit.

| Check | Result |
|---|---|
| Rules picked on 2009-2018 | 307 trades, +0.19R a trade |
| **Unseen years 2019-2026** | 213 trades, **+0.43R** a trade, 37% won |
| One trade per market at a time | 471 trades, +0.26R |
| Double / triple spread | +0.28R / +0.26R |
| Losing years | 5 of 18 |
| Markets that made money | 20 of 30 (Gold −6.2R, Silver −1.1R) |
| BUY vs SELL | BUY +0.09R · SELL **+0.47R** |
| Worst drop · longest losing run | 28R · 19 losses in a row |
| **22 unseen markets** | ❌ −0.08R (exotic FX −0.11R on 2019-26, commodities −0.23R, indices −0.40R) |
| Live app code vs research code | same signal days 94% of the time · replay 2019-26: 191 trades, +0.40R, 36% won |

**What to expect:** about 29 trades a year across all 30 markets, about 1 win in 3, and long losing runs. It is not a 90%-win system.
