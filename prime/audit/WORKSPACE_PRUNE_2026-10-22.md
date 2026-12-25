# Workspace prune — 2026-10-22

Purpose: bring the shared workspace back below its storage cap without touching the current Sentinel source, verified v2.3.60 baseline, AMUN-RA research source, or the live AMUN-RA sandbox.

Removed only:

- obsolete root release bundles v2.3.61, v2.3.62, v2.3.64 and v2.3.65;
- an unreferenced old build bundle (`builds/prime_2346.js`);
- temporary screenshots and a browser-only fixture created while testing the AMUN-RA concept/sandbox;
- superseded AMUN-RA interface preview images from the removed, unvalidated release;
- an obsolete Anubis owner-check screenshot after retaining the current source and rollback audit evidence.

The stopped Candle DNA folder and two old AMUN-RA snapshot folders were first compressed into verified archives under `audit/frozen-artifacts/`, with SHA-256 checksums, before their duplicate working trees were removed.

Retained:

- `app/src/` current verified Sentinel source;
- verified fallback package `Sentinel_FX_Prime_v2363_owner-device-enrollment.js` (SHA-256 recorded in the release audit);
- `audit/recovered-v2363/`, AMUN-RA quarantine/archive records, and all active AMUN-RA research and sandbox files.
