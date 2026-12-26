# Sentinel Prime on Oracle Cloud Always Free (100% free home)

Owner decision 2026-12-26: **free only.** Fly.io rejected (card + possible billing).
Oracle Always Free VM = real server, 24/7, never sleeps, no Wispbyte-style CPU lockout,
$0 for the free resources (2 AMD micro VMs, or Ampere A1 ARM totalling 2 OCPU / 12GB).

The assistant pushes updates **from the sandbox** over SSH:
`bash deploy/oracle/deploy-from-sandbox.sh ubuntu@<VM_PUBLIC_IP>`
(packed tarball, no `.git`, no research data, never any token).

## Part A — John creates the free VM (one time, ~15 min)

1. Go to **cloud.oracle.com** → **Start for free** → sign up with your email.
   - Home region is **permanent**: pick the closest one offered (try South Africa
     Central if listed, otherwise Frankfurt or London).
   - A card may be asked only to verify identity; Always Free resources stay $0.
2. Sign in → menu **Compute → Instances → Create instance**:
   - Name: `sentinel-prime`
   - Image: **Canonical Ubuntu** (Arm/aarch64), e.g. Ubuntu 22.04
   - Shape: **Ampere A1 (Arm)** → **2 OCPUs, 12 GB memory** (the free total)
     - If creating fails with *out of host capacity*: try again later or another
       availability domain, or use shape **VM.Standard.E2.1.Micro** (1GB, x86) —
       then tell the assistant which shape succeeded.
   - SSH keys: choose **Paste public key** and paste the one-line key from
     `SentinelPrime-Oracle.pub` in the workspace root (also shown in chat).
   - Networking: tick **Assign a public IPv4 address**.
   - Boot volume: defaults are fine.
3. **Create instance.** Wait until state = **Running**, copy its **Public IPv4**, send it to the assistant here.
4. Open the app port: **Networking → Virtual cloud networks → your VCN → Security Lists →
   Default Security List → Add Ingress Rule**: TCP, source `0.0.0.0/0`, destination port **3000**.
   (Later, with Caddy HTTPS on 80/443, port 3000 ingress can be removed.)

## Part B — Assistant sets up and deploys (after John sends the IP)

```bash
# 1) Node 20 on the VM (Ubuntu ARM)
ssh -i ~/.oracle-sentinel/id_ed25519 ubuntu@<IP> \
  'curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt-get install -y nodejs && node -v'

# 2) Deploy the app + systemd service (idempotent, rerun for every update)
bash deploy/oracle/deploy-from-sandbox.sh ubuntu@<IP>

# 3) Secrets file on the VM only (owner pastes a fresh practice token in chat;
#    assistant writes it straight over SSH — never in repo, memory, or logs):
#    ~/sentinel-prime/.env  ->  OANDA_API_TOKEN=... / OANDA_ENV=practice
#    then:  ssh ... 'sudo systemctl restart sentinel-prime'
```

Verify: `http://<IP>:3000/` loads the app; console shows `[LITE]` engaged and the
five OANDA engines loading with no 401 / waiting-line spam.

## Part C — Domain (after the IP works)

- Point `sentinelprime.dpdns.org` (A record) at the VM public IP in the dpdns panel.
- Optional HTTPS phase: install Caddy on the VM, reverse-proxy `sentinelprime.dpdns.org`
  → `127.0.0.1:3000`, open 80/443, then close public 3000.

## Fallback until the VM is ready

Wispbyte `prime` stays the backup home: unlocks **2026-12-26 06:26 UTC (07:26 Lagos)** —
tap **Start once** after that time. The two homes never run at the same time with the
same `.env` token unless John says so (state files live in `src/data` on each host).

## Key custody

- Public key: `SentinelPrime-Oracle.pub` (safe to share; paste into Oracle).
- Private key: `/home/user/.oracle-sentinel/id_ed25519` in the sandbox only —
  never printed, never committed, never put in chat.
