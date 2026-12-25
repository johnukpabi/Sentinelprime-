# AMUN-RA release audit — 22 October 2026

## What was checked now

- Public browser route: the Sentinel login page loaded normally.
- Public build endpoint: `2.3.65`.
- Public health endpoint: responded normally and reports the site is locked.
- Unauthenticated request to the owner candle endpoint: blocked by the active maintenance lock (`401`, `locked`). No owner credential or owner device was used, so this is **not** an owner-panel acceptance test.
- The deterministic Candle Atlas source test passed. This establishes only code behaviour for a few synthetic OHLC cases; it establishes **no market edge**.
- All inactive `eyeofra` local unit tests passed. They are not AMUN-RA results, are excluded from the production bundle, and must not be presented as real-market validation.

## Material issue found: development source drift

The known v2.3.65 production bundle contains 179 packed files. I safely unpacked it into `audit/recovered-v2365/`; this did not touch production or the active source tree.

The active workspace source is not a complete copy of that deployed bundle:

| Production file recovered from v2.3.65 | Workspace state |
|---|---|
| `server.js` | present, but declares v2.3.64 rather than v2.3.65 |
| `public/index.html` | present, but lacks the v2.3.65 AMUN-RA script include |
| `public/candle-atlas.js` | missing |
| `public/amun-ra.jpg` | missing |
| `lib/candle-atlas/index.js` | present and hash-identical |

The recovered v2.3.65 Candle Atlas core was separately syntax-checked and passed its isolated synthetic compatibility test. The full production source recovery is staged only. It must be reconciled into a controlled source-of-truth workflow before any future build, never silently rebuilt from this drifted tree.

## Evidence status

There is no qualifying AMUN-RA historical OHLC corpus in the workspace. There is therefore no honest basis for any of the following:

- backtest performance, win rate, expectancy, drawdown, or hit rate;
- coverage claims by venue, instrument, session, timeframe, or asset class;
- false-positive or missed-pattern analysis;
- walk-forward or untouched out-of-sample results;
- alert eligibility or owner acceptance.

The old `research/candle-dna/` material remains untouched and has not been run. It is not being used as AMUN-RA evidence.

## Immediate controls now in force

1. No AMUN-RA production change, release claim, alert, notification, trading link, or scope expansion.
2. The live release state will not be changed until John explicitly chooses whether it is removed or retained as a clearly marked private alpha.
3. New research is being built in `research/amun-ra/`, completely separate from Candle DNA and excluded from the production pack.
4. The research pipeline must fail closed when provenance, complete-bar, cost, gap, chronology, or frozen-split evidence is absent.

## Release rule

No historical evidence + no completed test report + no authenticated owner demonstration + no John approval = no AMUN-RA release.

## Rollback completed after John's instruction

AMUN-RA has now been removed from production and the pre-AMUN-RA owner-panel baseline has been restored.

- Before changing anything, the active v2.3.65 bundle and all five AMUN-RA production artefacts were copied into a dated remote rollback snapshot. Nothing was discarded.
- The remote `prime.js`, `app/server.js`, and `app/public/index.html` now hash-match the verified pre-AMUN-RA package.
- The deployed `candle-atlas.js`, `amun-ra.jpg`, and `lib/candle-atlas/` artefacts have been removed. Public checks return `404` for both AMUN-RA static files and the public HTML no longer references AMUN-RA.
- The service was restarted normally. The public login page loaded in Chromium after restart; public build and health endpoints returned HTTP 200.
- The recovered pre-AMUN-RA bundle's internal build label is `2.3.60` even though its retained package filename is `v2363`. I did not manufacture a version number: the current public endpoint correctly reports the actual restored source label, `2.3.60`.
- The maintenance lock remains active by its prior configuration. No owner credentials were used, so an authenticated owner-panel acceptance test was not performed in this rollback.
- The local production source has been reconciled to the exact 176-file pre-AMUN-RA package. A freshly packed local integrity build matched every one of those files and contains no AMUN-RA file. The former deployed core is preserved only under `research/amun-ra/quarantine/`; it is not production code.

The separate offline AMUN-RA protocol and fail-closed historical-data preflight remain in `research/amun-ra/`. Their tests pass, but they have produced no signals, performance figures, or market claims because no verified historical corpus has been admitted.
