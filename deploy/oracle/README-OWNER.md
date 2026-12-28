# Sentinel on a free 24/7 server (Oracle Cloud) — John's step-by-step

**What this gives you:** our own small server that runs 24 hours a day, costs **$0/month**
(Oracle's "Always Free" tier), and — most importantly — has a **real disk**. Updates and
restarts no longer wipe Anubis history or logins the way Railway did.

**Your jobs are only:** (1) create the free Oracle account, (2) create one small virtual
server, (3) paste one installer command. Everything else is already prepared in `deploy/oracle/`.

> 🔒 **Never send anyone** (including me): your card details, Oracle password, the SSH
> private-key file, or the OANDA token. Those only ever get typed into Oracle/Railway/the
> server's own screens — never into this chat.

You'll need: an email address you control, a card for Oracle's one-time verification
(a temporary hold, usually $0–$1, released automatically — the server itself is free),
and ~30 minutes. A phone works for Parts 1–2; Part 3 needs an SSH app (free **Termius**
app works) or any computer/Mac Terminal.

---

## Part 1 — Create the free Oracle account

1. Go to **oracle.com/cloud/free** → **Start for free**.
2. Enter your email, click the verification link Oracle sends, set a strong password.
3. When asked for your **home region**, pick **Frankfurt (eu-frankfurt-1)**.
   - ⚠️ Home region **cannot be changed later**. Frankfurt is a big region (capacity for
     free servers appears there most often) and Lagos→Frankfurt delay is fine (~100 ms).
   - Johannesburg (`af-johannesburg-1`) is closer to Nigeria but has a smaller free pool.
4. Fill your name/address, then the card verification Oracle asks for.
5. Turn on **two-step verification (MFA)** when prompted — use an authenticator app.
6. Your account comes with a 30-day trial credit **plus** Always Free resources. We only
   use Always Free ones — never click "upgrade", never enable paid shapes.

## Part 2 — Create the free server (VM)

In the Oracle console: **☰ Menu → Compute → Instances → Create instance**, then:

| Setting | Choose |
|---|---|
| Name | `sentinel-24-7` |
| Image | **Canonical Ubuntu 24.04** (the Arm/aarch64 one: *VM.Standard.A1.Flex* goes with it) |
| Shape | **VM.Standard.A1.Flex** → Edit → **1 OCPU, 2 GB memory** |
| Networking | Public IPv4 address: **Enabled** |
| SSH keys | **Generate a key pair** → **Download private key** (e.g. `ssh-key-2026-12-28.key`) and keep it somewhere safe. Oracle cannot recover it for you. |

Why 1 OCPU / 2 GB — on purpose: the whole free allowance is 1,500 OCPU-hours + 9,000 GB-hours
per month, and this shape uses only ~744 + ~1,488. It's plenty for Sentinel (the app uses
well under half a GB), and Oracle can reclaim free servers it judges "idle" — on a small
shape the app legitimately uses a healthy share of the memory, so it never looks idle.

Click **Create**. Wait until Status = **Running**, then copy the **Public IPv4 address**.

If you get **"Out of host capacity"**: pick a different Availability Domain in the same
region and retry, or wait a day and retry — free capacity comes and goes. Don't accept any
paid shape. (Fallback that also works with the same installer: shape
**VM.Standard.E2.1.Micro** — the older free x86 shape, 1 GB each, up to two.)

### Open the website ports (80 and 443)

1. On the instance page → **Networking** tab → click the **Default security list**.
2. **Add Ingress Rules** twice: Source `0.0.0.0/0`, IP protocol **TCP**, Destination port
   range `80` — then again for `443`. (Port 22/SSH is already allowed by default.)
3. Optional but recommended: **Networking → Reserved public IPs → Create** one and assign
   it to this server, so the address never changes if the VM restarts.

## Part 3 — Connect to the server (SSH)

- **Mac/Linux:** open Terminal → `ssh -i ~/Downloads/ssh-key-2026-12-28.key ubuntu@YOUR_SERVER_IP`
- **Windows:** use PuTTY (ask me and I'll adapt the steps for you).
- **Phone:** install **Termius** (free) → add a host: address = server IP, username =
  `ubuntu`, Import the private key file you downloaded → connect.

You should see a prompt like `ubuntu@sentinel-24-7:~$`.

## Part 4 — Install Sentinel (one paste)

In that SSH window, paste this **single command**:

```bash
curl -fsSL https://raw.githubusercontent.com/johnukpabi/Sentinelprime-/main/deploy/oracle/bootstrap.sh -o /tmp/bootstrap.sh && sudo bash /tmp/bootstrap.sh
```

It installs Node 22 + the HTTPS helper (Caddy), downloads Sentinel, starts it as a
24/7 service with a persistent data disk at `/var/lib/sentinel/data`, sets up nightly
backups, and opens the firewall. Takes a few minutes. The app has zero npm dependencies,
so there's nothing else to build.

Then give the app its market-data key (it starts without it, but prices need it):

1. Open your current **Railway** dashboard → your service → **Variables** → copy
   **`OANDA_API_TOKEN`** (and note `OANDA_ENV` = `practice`).
2. On the server: `sudo nano /etc/sentinel/env`
3. Paste the token after `OANDA_API_TOKEN=` (no quotes). Save: `Ctrl+O`, `Enter`, `Ctrl+X`.
4. Restart: `sudo systemctl restart sentinel`

## Part 5 — Check it works

Open **http://YOUR_SERVER_IP** in your phone browser:

- [ ] Login lock screen appears → sign in with your owner key (new server = new device enrolment, same as before)
- [ ] Anubis page → WIN HISTORY shows the 3 TP1 wins (ETHUSD ×2, CADJPY)
- [ ] Eye page → all **74 markets** listed
- [ ] Open the site once on your phone and allow notifications again (push enrols per-server)

Keep the Railway copy running as a spare for about a week. Once the Oracle server has
proven itself, we'll switch your home-screen icon to the new address and retire Railway.

## Part 6 — Give it a proper HTTPS address (recommended, ~5 minutes)

Right now the site is `http://IP` while we set up a name. Get a free name:

1. **duckdns.org** → sign in → create a subdomain, e.g. `sentinelng.duckdns.org` →
   set its IP to your server's public IP → note the **token** shown on the page.
2. On the server, keep that IP updated automatically:
   `crontab -e` → add this line (with your subdomain + token):
   `*/10 * * * * curl -fsS "https://www.duckdns.org/update?domains=sentinelng&token=YOUR_TOKEN&ip=" >/dev/null 2>&1`
3. Re-run the installer with your domain (Caddy then gets a free, trusted HTTPS certificate
   automatically):
   `sudo DOMAIN=sentinelng.duckdns.org bash /tmp/bootstrap.sh`
4. Open **https://sentinelng.duckdns.org** — done, padlock and all.

## Part 7 — Backups (already switched on)

- Every night at ~03:30 the server saves a dated copy of all data (logins, Anubis
  trades/alerts, settings) in `/var/lib/sentinel/backups`, keeping 14 days.
- Optional extra: tell me **"backup on"** and I'll walk you through 5 minutes of
  `rclone config` (Dropbox) — after that, nightly copies also land in your Dropbox
  `/SentinelBackups` folder automatically.
- The phone self-restore shipped in v2.3.83 still protects Anubis history even in the
  worst case. Belt, braces, and a second belt.

## If something goes wrong

| Symptom | Fix |
|---|---|
| "Out of host capacity" when creating the VM | Different Availability Domain, or wait a day and retry. Never pick a paid shape. |
| SSH: `Permission denied (publickey)` | You're using the wrong key file — it must be the private key Oracle generated in Part 2. In Termius, re-import that exact `.key` file. |
| Site won't load at all | Check Part 2 ports (80/443 ingress) are added; then on the server run `sudo ufw status` and `systemctl status sentinel`. |
| Site loads but markets/prices fail | The OANDA token step (Part 4) isn't filled — check `sudo nano /etc/sentinel/env`. |
| I messed up a step | Nothing is broken permanently. Tell me what the screen says (a screenshot is fine — screenshots never contain your keys) and we'll fix it together. |

## Updating Sentinel later

Pushes to GitHub still deploy the code as before. On the Oracle server, an update is:
`sudo bash /tmp/bootstrap.sh` again (it pulls the latest code, restarts the service,
and **never touches existing data**). Or tell me *"update the Oracle server"* and I'll
prepare the exact command.
