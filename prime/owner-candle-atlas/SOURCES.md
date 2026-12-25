# Research and source-code intake register

The request is to go wide. The safe way to do that is to use a licence, security and parity gate—not to copy unreviewed code from arbitrary repositories.

## Reviewed reference shortlist

| Project | Licence | Why it is useful | Intake decision |
|---|---|---|---|
| [TA-Lib](https://github.com/TA-Lib/ta-lib) | BSD-3-Clause | Mature reference implementation with pattern recognition plus batch/streaming APIs. | **Parity reference only, phase 2.** Keep notices if any source or derived tables are imported. Native dependency assessment required before deployment. |
| [cm45t3r/candlestick](https://github.com/cm45t3r/candlestick) | MIT | Modern JavaScript pattern catalogue and explicit warning that candle shape needs trend context. | **Review reference only, phase 2.** Do not install into the production host until runtime/version, supply-chain and test parity are checked. |
| [technicalindicators](https://github.com/anandanand84/technicalindicators) | MIT | Indicator implementation reference. Its README states pattern detection was removed in v3. | **Not an initial dependency.** Retain only as a study reference. |

## Current implementation provenance

`app/src/lib/candle-atlas/index.js` is original Sentinel code written for this deployment. It imports no third-party package and makes no external network call. Its definitions are deliberately transparent and unit-tested with synthetic OHLC fixtures.

## Intake rules before any future dependency or code import

1. Confirm repository owner, licence, release tag and integrity hash.
2. Preserve required licence, copyright and NOTICE material.
3. Pin the exact version; never use an unbounded `latest` range.
4. Audit transitive dependencies and native-build requirements.
5. Add deterministic parity fixtures before changing live output.
6. Prove that incomplete candles, bad OHLC data and stale data cannot generate a candidate.
7. Measure memory/CPU on the actual 256 MB production plan before enabling continuous scanning.
8. Keep every external source separate from the owner key, device data, private member data, and API credentials.

No external repository is authorised to execute code, access private data, or change the running system merely because it appears in this research register.
