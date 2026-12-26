# Railway deploy (fastest free path) — owner steps, ~5 minutes

Why: sign in with GitHub, import the repo, done. No credit card (Free plan:
$5/month usage credits, up to 0.5 GB RAM per service). It sleeps when idle
and wakes on the next visit. Stay on Free — never tap any upgrade/Hobby.

## Steps
1. Open https://railway.com → **Login with GitHub** (the johnukpabi account).
2. **New Project → Deploy from GitHub repo → `Sentinelprime-`** (branch `main`).
   If it asks to install the Railway GitHub app, allow that one repo.
3. Open the service → **Variables** → add these four (⋮ Add variable each time):
   - `OANDA_API_TOKEN` = your fresh **practice** personal token from OANDA
     (token only — no quotes, no "Bearer", no spaces)
   - `OANDA_ENV` = `practice`
   - `PRIME_LITE` = `1`
   - `X90E_OFF` = `1`
4. **Settings → Networking → Generate Domain.** Wait for the deploy to go green.
5. Send me the `*.up.railway.app` address. I verify the live app myself
   (desk feeds, D98 error) before saying it works.

## Honest notes
- Free plan sleeps after idle time; the next visit wakes it (first load is slow).
- Files/settings reset on a fresh redeploy (no volume on Free) — signals state
  rebuilds from feeds; member/settings data would need re-entry after a redeploy.
- $5 of monthly credit covers this app at LITE usage; if credits ever run out
  the service pauses until the next month — it cannot charge you (no card on file).
- Backup if Railway sleep/credit bothers you: Bot-Hosting (bot-hosting.net)
  free tier never sleeps, GitHub import, but only 256 MB RAM and a Renew
  click every 4 days. Same four variables, start command:
  `node --max-old-space-size=192 server.js`, entry file `server.js`.
