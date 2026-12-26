# Sentinel Prime on Render (free, no credit card) — second home

Chosen 2026-12-26 after Oracle card verification rejected the owner's card.
Render free web service: **no credit card required**, deploys from GitHub on
every push (`render.yaml` Blueprint, autoDeploy on). The assistant pushes
updates from the sandbox by pushing to GitHub (owner's scoped token, pasted
in chat, used once, deleted — the same flow as pushes #1–#3).

## Honest free-tier behavior (Render docs)

- Sleeps after **15 minutes without inbound traffic**; wakes in ~1 minute on
  the next HTTP request (loading page shown meanwhile).
- Inbound traffic at least every 15 minutes prevents sleep entirely.
  A service pinged 24/7 uses ~720–744 of the **750 free instance-hours/month** —
  one service fits, two would not.
- Filesystem is **ephemeral**: app state under `src/data` resets on redeploy/
  restart/spin-down (prices re-seed; panel `.env` values must live in dashboard
  Environment, not files).
- Free RAM 512MB — start command caps heap at 320MB, lite mode on.

## John — connect Render (one time, ~5 min, phone is fine)

1. Assistant first pushes this repo (incl. `render.yaml`) to GitHub main.
2. Go to **render.com** → **Sign up with GitHub** (no card).
3. Dashboard → **New → Blueprint** → select repo **johnukpabi/Sentinelprime-** →
   **Apply**. Render reads `render.yaml` and deploys the free service.
4. In the service → **Environment** tab, add (paste token **only here**, never in chat):
   - `OANDA_API_TOKEN` = your practice token
   - `OANDA_ENV` = `practice`
   (PRIME_LITE=1 and X90E_OFF=1 already come from render.yaml.)
5. Open the `*.onrender.com` URL → app should load; first wake can take ~1 minute.

## Assistant — update flow from the sandbox

```bash
# owner pastes a fresh scoped GitHub token (repo Contents read/write) in chat
git push https://<token>@github.com/johnukpabi/Sentinelprime-.git main
# token deleted immediately; Render auto-deploys the push; verify onrender URL
```

## Keep-awake option (only if John wants 24/7 engines)

Point any free uptime pinger (e.g. cron-job.org) at the onrender URL every
10 minutes. That uses ~720–744 free hours/month — within the 750 allowance
for this single service. Without it, engines run whenever the app is visited
and for 15 minutes after.

## Homes (never two live with the same token at once unless John says so)

1. **Wispbyte** `prime` — backup, unlocks 2026-12-26 06:26 UTC (07:26 Lagos).
2. **Render** `sentinel-prime` — this pack; no card, GitHub auto-deploy.
3. **Oracle Always Free** — pack ready in `deploy/oracle/`; needs a physical
   credit card Oracle accepts (owner's debit was rejected 2026-12-26).
4. **Serv00** — last-resort free SSH/Node (512MB RAM, manual signup approval).
