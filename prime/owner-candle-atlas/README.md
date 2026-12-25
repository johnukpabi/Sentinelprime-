# AMUN-RA · Sovereign Candle Intelligence

**Private owner-only candlestick intelligence foundation for Sentinel FX Prime.**

This is a separate system from the inactive Candle DNA research archive. It does not start, modify, or reuse Candle DNA runners or datasets.

## Product identity

- **Product:** Sentinel Apex Candle Atlas
- **Owner research seat:** Anubis Oracle
- **Purpose:** inspect the latest *completed* OHLC candles across the live Sentinel universe and identify transparent candlestick geometry in market context.
- **Access model:** owner-panel UI only; the data endpoint is under `/api/owner/candle-atlas` and therefore passes the established owner-device and owner-key guard.
- **Current mode:** read-only research. No automated orders, no member surface, no background alert broadcast.

## Honest operating rule

No financial-market tool can truthfully promise a 100% win rate or zero mistakes. A candlestick formation is geometry, not certainty. The Atlas therefore never labels geometry as a win rate or a guarantee.

A future pattern alert can be considered only after it has an auditable, pre-registered evidence record that includes costs, walk-forward testing, untouched out-of-sample testing, multiple instruments/timeframes, and adverse-regime testing. Until then every result is an observation, not a signal.

## First delivery

- Owner-only **Candle Atlas** panel section with a premium dark obsidian / gold / cyan presentation.
- Read-only scan of the current Sentinel in-memory OHLC adapter.
- Latest completed candle only — the in-progress candle is excluded.
- Current adapter frames: `M5`, `M15`, `M30`, `H1`, `H4`, `D1`, `W1` where available.
- Transparent named-geometry library: doji, wick rejection / hammer / shooting star, marubozu, engulfing, harami, inside/outside bar, tweezers, morning/evening star, and three soldiers/crows.
- Context-aware labels: the same candle shape is not blindly called a reversal without checking trend context.
- Geometry score is a structural-fit score only, explicitly not a probability.
- Coverage dashboard reports ready/warming/unavailable market-frame combinations rather than pretending every global instrument is already fed.

## Growth architecture

The core is deliberately adapter-driven:

```text
licensed OHLC adapter → normalisation / completed-bar guard → pattern geometry
                    → context / regime labels → evidence ledger → owner-only policy gate
```

New instrument classes, exchanges, brokers and timeframes can be added only by adding an OHLC adapter with source, latency, session and entitlement metadata. The scanner itself does not assume a particular decimal precision, asset class, or broker.

## Non-negotiable controls

1. Owner route authentication remains server-side. Client-side hiding is never the access control.
2. No raw browser ID grants owner access; this continues to use the deployed signed owner-device protocol.
3. No pattern scan can place, amend or close an order.
4. No result can be shown as `100%`, `certain`, `guaranteed`, or as a verified win rate without a reproducible ledger.
5. External open-source references are reviewed for licence and behaviour before reuse; arbitrary internet source code is never copied into production.

See `SOURCES.md` for the first audited reference shortlist and `ROADMAP.md` for the staged coverage plan.
