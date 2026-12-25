# Candle Atlas coverage roadmap

## Now — secure research seat

- Owner-only read-only dashboard.
- Current Sentinel OHLC universe, when data is locally ready.
- Seven derived timeframes: M5 / M15 / M30 / H1 / H4 / D1 / W1.
- Geometry catalogue with explicit context labels.
- No auto-trade, no member display, no push alerts.

## Next — evidence engine

- Immutable candle/source snapshots for every occurrence.
- Pre-registered outcome definitions (entry convention, stop/target, horizon, spread, commission and slippage).
- Separate in-sample, walk-forward and untouched out-of-sample ledgers.
- Regime stratification: trend/range, volatility, session, news and liquidity.
- Instrument and timeframe coverage matrix.
- Failure review: false positives, missed detections, feed gaps and changed definitions.

## Then — controlled owner alerts

Only after a pattern family meets its evidence policy:

- The owner chooses an explicit alert policy.
- One completed-bar alert per instrument / timeframe / occurrence key.
- Deduplication and expiry are mandatory.
- Every alert displays the source, timeframe, data freshness, pattern definition, invalidation and evidence status.
- No cTrader linkage or automatic execution is introduced by Candle Atlas.

## Global coverage principle

“Every instrument and timeframe” is an adapter and licensing programme, not a truthful checkbox. The system can accept any valid OHLC adapter, but live availability depends on licensed source coverage, market sessions, history depth and data freshness. The dashboard will always show actual coverage rather than claim markets it cannot currently observe.
