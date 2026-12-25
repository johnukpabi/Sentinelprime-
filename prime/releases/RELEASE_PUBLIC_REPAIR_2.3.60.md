# Sentinel FX Prime — Public Desk Repair Release

Release artifact: `sentinel-prime-public-repair-2.3.60.js`

- Build contract: `2.3.60`
- SHA-256: `338ff30114f41919b3f6c4d8c5b982cf67655aa2564ef79ed08a84d3166631f3`
- Packed files: 177
- Contents: no-login guest guards, desk-chart default, corrected public asset cache revision, Yahoo Finance delayed Forex-only fallback when no OANDA token is available, and the public favicon.
- Feed boundary: no Yahoo substitution for metals, silver, or oil; those markets remain unavailable without OANDA.
- Verification: Node syntax, packed-payload inspection, and isolated guest-mode browser/network checks passed.

This artifact contains no `data/` directory, no environment variables, no credentials, no owner/member records, and no signed links.

Deployment status: release artifact only. A GitLab or host deployment bridge is still required before any claim that the public host runs this file.
