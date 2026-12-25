# AMUN-RA · Sovereign Candle Intelligence
## Research protocol v1 — private, offline, no production linkage

**Status:** PRE-REGISTRATION / DATA-INTAKE ONLY

This is a new AMUN-RA research track. It does not import, execute, or rely on the inactive `research/candle-dna/` runners or results. It is not imported by Sentinel server code or the production pack.

## Non-negotiable delivery sequence

1. Freeze pattern definitions, conflict rules, contexts, outcome rules, cost model, and selection rules in versioned artefacts.
2. Acquire and inventory point-in-time historical data with source, venue/broker, entitlement, retrieval date, session calendar, timeframe, and SHA-256 provenance.
3. Run quality checks before detection. Reject malformed OHLC, duplicates, unrecorded gaps, future/incomplete bars, and unverified costs.
4. Produce an append-only occurrence ledger: every detected pattern, including the ones that fail.
5. Replay pre-registered entries, invalidation, exit/holding rules, spread, fees, and adverse slippage. Ambiguous intrabar TP/SL must be marked conservative rather than optimistically resolved.
6. Report every candidate and every search-family member. No winner-only reporting.
7. Keep in-sample selection, chronological walk-forward, and a locked untouched out-of-sample period separate.
8. Break results down by instrument, venue/broker, asset class, timeframe, session, year, volatility/trend regime, and cost stress.
9. Show John the actual ledger and report — wins, losses, false positives, misses, drawdown, expectancy, and abstentions.
10. Only after written approval may a separately engineered owner-only completed-candle observation feature be considered. It will never auto-trade.

## Pattern catalogue governance

A pattern definition is a versioned object, not a marketing name. Every catalogue entry must specify:

- stable identifier and version;
- directional/neutral bias and family;
- exact OHLC geometry and tolerances;
- required preceding trend, volatility, and location context;
- minimum warm-up/data requirements;
- conflict group and deterministic precedence rule;
- invalidation rule and how a miss is counted;
- decision bar (completed bar only) and exact availability timestamp;
- entry, stop, exit/holding, and censoring rules;
- applicable asset classes/timeframes and explicit exclusions.

Initial research families are: doji/indecision; hammer and shooting-star rejection; marubozu; engulfing; harami; inside/outside bars; tweezers; morning/evening stars; three soldiers/crows; and multi-bar continuation/reversal structures. A family is not considered covered until every enabled definition is versioned, tested on fixtures, and represented in the occurrence ledger.

Conflicts must not be hidden. When a completed bar matches more than one definition, the ledger records all raw matches, the conflict group, and the deterministic selected hypothesis (or abstention). It may not silently select the best performer after outcomes are known.

## Historical data controls

Each file must enter through `data/manifest.json` and pass `preflight.js` before it can be scanned. The manifest requires, at minimum:

- source and dataset identifiers, licence/permission status, retrieval timestamp, file hash, file count;
- instrument canonical symbol, asset class, venue or broker, quote currency, price precision, timezone, session calendar, and timeframe;
- bar start/end timestamps, confirmation of completed bars only, and known/allowed market closures;
- a versioned cost model in price units: actual adverse spread, round-trip commission equivalent, base/double/triple adverse slippage, and the currency/units of each cost;
- data quality notes including amendments, corporate-action handling for equities, rolls for futures, exchange outages, and vendor corrections.

A raw OHLC file is not enough. The run must halt if file hashes differ, timestamps are non-monotonic, OHLC is malformed, gaps are unexplained, final bars could have been forming, or costs are missing.

## Multi-market / all-timeframe evidence matrix

AMUN-RA’s initial evidence matrix has 32 required cells: **forex, metals, indices, and crypto** across **M1, M5, M15, M30, H1, H4, D1, and W1**. A cell is only marked covered after an admissible dataset for that market/timeframe passes preflight. Coverage is an intake fact, not a performance result; each cell still requires separate cost-aware replay, walk-forward, and locked-OOS evidence.

## Required evidence ledger fields

One immutable row per pattern occurrence: run ID, code hash, catalogue version, data-manifest hash, source, venue/broker, instrument, asset class, timeframe, session, bar timestamps, context/regime, all raw matches, selected/abstained match, planned entry/stop/targets/holding limit, actual fill assumptions, lifecycle, net outcome in R and currency units, MAE/MFE, exit reason, and all cost components. The ledger is hash-chained and must verify cleanly before it is reviewed.

A second ledger records candidate search and elimination. It preserves every attempted hypothesis and parameter family so that a good-looking survivor cannot erase failed variants.

## Required reporting

No aggregate headline without its denominators. Each candidate report must include occurrence count, eligible/abstained count, win/loss/time-out counts, net and average R, median R, profit factor where defined, maximum drawdown, duration, confidence intervals, false-positive definition/count, missed-pattern definition/count, and unavailable-data count.

Results must be reported separately for base, double, and triple cost stress; each calendar year; each instrument; each asset class; each timeframe; each session; each declared regime; each venue/broker; and any material data-quality exclusion.

## Anti-overfitting and chronology controls

- Detection and decision use only data available at the close of the decision bar.
- Training labels whose outcome crosses a test boundary are purged; an embargo is applied around fold boundaries.
- Selection is frozen from in-sample results before each walk-forward test.
- The untouched out-of-sample data partition is locked before selection and cannot be used to choose definitions, thresholds, exits, or instruments.
- Search-wide statistics and the complete candidate ledger are mandatory; performance from a single selected pattern is insufficient.
- Failure, insufficient data, and negative expectancy are valid report outcomes. The system must abstain rather than invent confidence.

## Release gate

A report may recommend *review*, never deployment. It must show all required data-quality, ledger, cost, coverage, walk-forward, and untouched-OOS evidence. John then reviews the actual results on a current authenticated owner device. Only his explicit release approval can open a separate integration task.
