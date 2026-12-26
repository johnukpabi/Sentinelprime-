#!/usr/bin/env bash
# Sentinel Prime — deploy/update the Oracle Always Free VM FROM THE SANDBOX.
# Usage: bash deploy/oracle/deploy-from-sandbox.sh ubuntu@<VM_PUBLIC_IP>
# Packs the repo (no .git, no research datasets/reports), scp's it to the VM,
# unpacks over ~/sentinel-prime, installs/refreshes the systemd unit, restarts.
# Idempotent: safe to run for first install and every later update.
# Secrets are never in the tarball: the VM .env (OANDA token) is written
# separately by hand over SSH and is excluded by name below if present locally.
set -euo pipefail
VM="${1:?usage: deploy-from-sandbox.sh ubuntu@<VM_PUBLIC_IP>}"
KEY="${SENTINEL_DEPLOY_KEY:-/home/user/.oracle-sentinel/id_ed25519}"
REPO="${SENTINEL_REPO:-/home/user/sentinel-fx-prime-github/SentinelFXPrime}"
TGZ="$(mktemp /tmp/sentinel-prime-XXXXXX.tgz)"

cd "$REPO"
tar --exclude=.git \
    --exclude=tools/eyeofra-data \
    --exclude='tools/eyeofra-*-report*.json' \
    --exclude=.env \
    --exclude=node_modules \
    --exclude=__pycache__ \
    -czf "$TGZ" .
echo "[deploy] packed $(du -h "$TGZ" | cut -f1) -> $VM"

ssh -i "$KEY" -o StrictHostKeyChecking=accept-new -o BatchMode=yes "$VM" 'mkdir -p ~/sentinel-prime'
scp -i "$KEY" "$TGZ" "$VM":~/sentinel-prime.tgz
ssh -i "$KEY" -o BatchMode=yes "$VM" '
  tar -xzf ~/sentinel-prime.tgz -C ~/sentinel-prime &&
  sudo install -m 644 ~/sentinel-prime/deploy/oracle/sentinel-prime.service /etc/systemd/system/sentinel-prime.service &&
  sudo systemctl daemon-reload &&
  sudo systemctl enable --now sentinel-prime &&
  sleep 2 &&
  echo "[vm] service: $(systemctl is-active sentinel-prime)" &&
  echo "[vm] http://127.0.0.1:3000/ -> $(curl -s -o /dev/null -w "%{http_code}" --max-time 10 http://127.0.0.1:3000/ || echo FAIL)"
'
rm -f "$TGZ"
echo "[deploy] done: http://$(echo "$VM" | cut -d@ -f2):3000/"
