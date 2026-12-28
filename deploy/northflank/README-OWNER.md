# Sentinel on Northflank Sandbox (free + always-on fallback)

Use this if Oracle capacity blocks you. Northflank's free **Sandbox** plan gives
2 services + 1 database and up to **$20/month of free resources**, always on with
no sleeping. A payment method is required on file to prevent abuse (their pricing
page says so) — but while usage stays inside the $20 sandbox pool, you are billed $0.
Sentinel at ~0.5 vCPU / 1 GB counts about $12/month against Northflank's free pool
(their nf-compute-50 plan is listed at $12/month), plus a 1 GiB persistent volume
(~$0.12 of the pool) and minor egress. **That counter is Northflank's free allowance
meter — it is not a bill to you, and on the Sandbox plan your balance due is $0.**
**Check the Billing/usage screen after day 1:** balance due should show $0. If it
ever shows anything else, tell me immediately and I'll shrink the service.

**You never push updates.** After this one-time setup, every code update is pushed
by me to GitHub and Northflank redeploys automatically — no uploads, no SSH, and
no weekly renewals on your side.

> 🔒 Never send anyone (including me) your card details, passwords, or the OANDA token.
> The token only gets pasted into Northflank's environment-variable boxes.

## Steps

1. **Sign up** at northflank.com → choose the free **Sandbox** plan when asked.
   Add the verification payment method it requests.
2. **New project** (name it `sentinel`) → **Add service** → **Build with GitHub**:
   - Repository: `johnukpabi/Sentinelprime-`, branch `main`
   - Build: **Dockerfile** (now shipped at the repo root; buildpack Node is the fallback)
3. **Networking:** service port `3000`, healthcheck path `/`.
   (If Northflank assigns its own `PORT` value in the environment, Sentinel uses
   `$PORT` automatically — then set the service port to that same number.)
4. **Service size:** closest available plan to **0.5 vCPU / 1 GB RAM**.
   (Avoid going below 512 MB — the Eye scan needs headroom.)
5. **Volumes → Add volume:** mount path `/data`, size **1 GiB**.
   This disk is what keeps Anubis history and logins across deploys.
6. **Environment variables** (add these in the service's Env section):
   - `DATA_DIR` = `/data`
   - `OANDA_API_TOKEN` = copy from Railway dashboard → your service → Variables
   - `OANDA_ENV` = `practice`
7. **Deploy.** Open the generated `*.run.app` address:
   - [ ] Login lock screen → sign in with your owner key (new server = new device enrolment)
   - [ ] Anubis → WIN HISTORY shows the 3 TP1 wins (ETHUSD ×2, CADJPY)
   - [ ] Eye → all 74 markets listed
   - [ ] Open it on your phone once and allow notifications again
8. **Cost watch (important):** open Billing/Usage after the first day and again
   after a week. Expected: free pool covering everything (meter ≈ $12 of the $20 pool), balance due $0. Set any usage alert/limit the console offers (e.g. alert at $15).
   If usage ever approaches $20, tell me — I'll shrink the plan before it can bill.
9. Keep the Railway copy running as a spare for about a week, same as the Oracle plan.

## Updating later

Every push to GitHub `main` rebuilds the container automatically. Data on the
`/data` volume is never touched by updates (app seeds missing files only).

## Trouble?

| Symptom | Fix |
|---|---|
| Service keeps restarting / OOM in logs | Choose the next bigger size (512 MB is too small for the Eye scan) |
| Site loads, prices fail | `OANDA_API_TOKEN` missing/wrong in Env (Part 6) |
| Wins missing after a deploy | Volume not mounted at `/data`, or `DATA_DIR` not set — check Parts 5–6. The phone self-restore (v2.3.83) also re-sends Anubis wins automatically. |
| Usage cap worries | Open Billing/Usage and screenshot the numbers for me (screenshots are safe — they contain no secrets) |
