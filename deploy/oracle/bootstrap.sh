#!/usr/bin/env bash
# SentinelFXPrime — Oracle Cloud Always Free (24/7) bootstrap installer.
# Target: Ubuntu 24.04 LTS, ARM64 (VM.Standard.A1.Flex) — also works on x86_64.
# Run as root (guide: download script, then `sudo bash bootstrap.sh`).
# Optional env vars:
#   DOMAIN=xxx.duckdns.org   -> Caddyfile gets auto-HTTPS for that name
#   OANDA_API_TOKEN=...      -> written into /etc/sentinel/env at first install
# Idempotent: safe to re-run. Existing /etc/sentinel/env is never overwritten.
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/johnukpabi/Sentinelprime-.git}"
BRANCH="${BRANCH:-main}"
APP_DIR="/opt/sentinel"
DATA_ROOT="/var/lib/sentinel"
DATA_DIR_PATH="$DATA_ROOT/data"
ENV_FILE="/etc/sentinel/env"
PORT="${PORT:-3000}"

export DEBIAN_FRONTEND=noninteractive

echo "== SentinelFXPrime 24/7 installer =="
echo "Repo: $REPO_URL (branch $BRANCH)"

# --- base packages -------------------------------------------------------
apt-get update -y
apt-get install -y ca-certificates curl gnupg git ufw unattended-upgrades

# --- Node.js 22 (NodeSource apt repo, ARM64 + x86_64) --------------------
if ! command -v node >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_22.x -o /tmp/nodesource_setup.sh
  bash /tmp/nodesource_setup.sh
  apt-get install -y nodejs
fi
echo "Node: $(node -v)"

# --- Caddy (automatic HTTPS when a domain is set) ------------------------
if ! command -v caddy >/dev/null 2>&1; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
    | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
    | tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null
  apt-get update -y
  apt-get install -y caddy
fi

# --- app user ------------------------------------------------------------
id sentinel >/dev/null 2>&1 || \
  useradd --system --no-create-home --shell /usr/sbin/nologin sentinel

# --- application code -----------------------------------------------------
if [ -d "$APP_DIR/.git" ]; then
  echo "Updating existing install in $APP_DIR ..."
  git -C "$APP_DIR" fetch --depth 1 origin "$BRANCH"
  git -C "$APP_DIR" reset --hard "origin/$BRANCH"
else
  rm -rf "$APP_DIR"
  git clone --depth 1 --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
fi

# --- persistent data dir (this is what survives every update) ------------
mkdir -p "$DATA_DIR_PATH" "$DATA_ROOT/backups"
# Seed missing files only (same rule the app uses at boot) — never overwrite.
cp -rn "$APP_DIR/src/data/." "$DATA_DIR_PATH/" 2>/dev/null || true
chown -R sentinel:sentinel "$DATA_ROOT"

# --- environment / secrets (created once, chmod 600, never committed) ----
mkdir -p "$(dirname "$ENV_FILE")"
if [ ! -f "$ENV_FILE" ]; then
  TOKEN_FILLED="${OANDA_API_TOKEN:-}"
  cat > "$ENV_FILE" <<EOF
# SentinelFXPrime environment — SECRET file. Never commit, never share.
PORT=$PORT
DATA_DIR=$DATA_DIR_PATH
OANDA_API_TOKEN=$TOKEN_FILLED
OANDA_ENV=practice
EOF
  chmod 600 "$ENV_FILE"
  echo "Created $ENV_FILE"
else
  echo "Keeping existing $ENV_FILE (not overwritten)"
fi

# --- systemd units ---------------------------------------------------------
for unit in sentinel.service sentinel-backup.service sentinel-backup.timer; do
  if [ -f "$APP_DIR/deploy/oracle/$unit" ]; then
    cp "$APP_DIR/deploy/oracle/$unit" "/etc/systemd/system/$unit"
  fi
done

# --- Caddyfile -------------------------------------------------------------
# With DOMAIN set -> automatic HTTPS. Without -> plain HTTP on the server IP
# (temporary: add a DuckDNS name later, then re-run with DOMAIN= set).
if [ -n "${DOMAIN:-}" ]; then
  printf '%s {\n\treverse_proxy 127.0.0.1:%s\n}\n' "$DOMAIN" "$PORT" > /etc/caddy/Caddyfile
  echo "Caddy: HTTPS for $DOMAIN"
elif [ ! -f /etc/caddy/Caddyfile ]; then
  printf ':80 {\n\treverse_proxy 127.0.0.1:%s\n}\n' "$PORT" > /etc/caddy/Caddyfile
  echo "Caddy: HTTP on port 80 (no DOMAIN given yet)"
else
  echo "Caddy: keeping existing /etc/caddy/Caddyfile"
fi

# --- firewall (OS side — OCI security list must also allow 80/443) --------
ufw allow OpenSSH >/dev/null 2>&1 || true
ufw allow 80/tcp >/dev/null 2>&1 || true
ufw allow 443/tcp >/dev/null 2>&1 || true
ufw --force enable >/dev/null 2>&1 || true

# --- enable + start ---------------------------------------------------------
systemctl daemon-reload
systemctl enable --now unattended-upgrades >/dev/null 2>&1 || true
systemctl enable sentinel.service >/dev/null 2>&1 || true
systemctl restart sentinel.service || true
systemctl enable --now sentinel-backup.timer >/dev/null 2>&1 || true
systemctl enable caddy.service >/dev/null 2>&1 || true
systemctl restart caddy.service || true

# --- verify -------------------------------------------------------------------
echo "Waiting for the app on 127.0.0.1:$PORT ..."
OK=""
for _ in $(seq 1 20); do
  if curl -fsS -o /dev/null "http://127.0.0.1:$PORT/" 2>/dev/null; then OK=1; break; fi
  sleep 1
done

PUB_IP="$(curl -fsS --max-time 5 https://ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}')"
echo
echo "================ DONE ================"
if [ -n "$OK" ]; then
  echo "App is responding locally on port $PORT."
else
  echo "App did not answer yet on port $PORT — check: systemctl status sentinel"
  journalctl -u sentinel -n 30 --no-pager || true
fi
if [ -n "${DOMAIN:-}" ]; then
  echo "Site: https://$DOMAIN"
else
  echo "Site: http://$PUB_IP   (add a DuckDNS domain later for HTTPS — see guide)"
fi
if grep -q '^OANDA_API_TOKEN=$' "$ENV_FILE"; then
  echo
  echo "*** ACTION NEEDED: OANDA token is empty. ***"
  echo "    sudo nano $ENV_FILE   -> paste OANDA_API_TOKEN from Railway Variables"
  echo "    then: sudo systemctl restart sentinel"
fi
echo "Data dir (persistent): $DATA_DIR_PATH"
echo "Nightly backup timer:  systemctl status sentinel-backup.timer"
echo "Logs: journalctl -u sentinel -f"
