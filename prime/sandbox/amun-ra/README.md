# AMUN-RA Sentinel Sandbox

A real local sandbox service for **AMUN-RA · Sovereign Candle Intelligence**.

## What it does

- serves a private Sentinel-style AMUN-RA screen;
- exposes real local API routes for status, the versioned pattern catalogue, a cross-market/all-timeframe evidence map, completed-candle inspection, and forming-candle watch-only inspection;
- runs the real AMUN-RA detector for completed pattern anatomy/context inspection, while keeping forming-candle observations explicitly provisional;
- displays the 4-market × 8-supported-timeframe research matrix: forex, metals, indices, and crypto across M1, M5, M15, M30, H1, H4, D1, and W1;
- reads the AMUN-RA research gate and shows its actual blocked/ready state.

## Local API

- `GET /api/status` — sandbox state, research gate, and matrix summary.
- `GET /api/catalog` — versioned pattern definitions.
- `GET /api/coverage` — the 32-cell cross-market/timeframe coverage map.
- `POST /api/inspect` — completed-candle anatomy only: `{ "bars": [...] }`.
- `POST /api/forming-inspect` — watch-only forming anatomy: `{ "completedBars": [...], "formingBar": {...} }`.

## What it cannot do

- no production Sentinel route or package imports this service;
- no remote feed is requested;
- no live alert, push, cTrader action, member data, owner device, or setting can be changed;
- no inspection response is a signal, performance result, probability, or trade;
- no API can approve a release.

## Run

```bash
cd /home/user/prime/sandbox/amun-ra
npm test
PORT=8091 npm start
```

This is the solid running sandbox stage. It is not a production release.
