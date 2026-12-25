#!/usr/bin/env bash
# Sentinel FX Prime 2.3.60 — Oracle Always Free host installer.
# Run only on a fresh Ubuntu VM after the existing Prime data directory has been
# transferred securely into /opt/sentinel-prime/data with sentinel ownership.
set -Eeuo pipefail

APP_ROOT=/opt/sentinel-prime
RUN_USER=sentinel
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)

if [ "$(id -u)" -ne 0 ]; then
  echo "Run with sudo: sudo bash install.sh"
  exit 1
fi

if [ ! -d "$APP_ROOT/data" ]; then
  echo "Refusing to start an empty Prime host. Transfer the existing data directory securely first."
  exit 12
fi

# The verified 2.3.60 release currently uses Cloudflare's linux-amd64 client.
# Refuse an Arm VM rather than create a host that cannot publish HTTPS.
if [ "$(uname -m)" != "x86_64" ]; then
  echo "This verified kit requires an x86_64 VM. Use Oracle VM.Standard.E2.1.Micro, not Ampere A1."
  exit 13
fi

if ! id "$RUN_USER" >/dev/null 2>&1; then
  useradd --system --create-home --home-dir /home/sentinel --shell /usr/sbin/nologin "$RUN_USER"
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y --no-install-recommends ca-certificates curl nodejs

NODE_MAJOR=$(node -p "process.versions.node.split('.')[0]")
if [ "$NODE_MAJOR" -lt 18 ]; then
  echo "Node.js 18 or later is required; installed version is $(node --version)."
  exit 1
fi

install -d -m 0750 -o "$RUN_USER" -g "$RUN_USER" "$APP_ROOT"
install -m 0750 -o "$RUN_USER" -g "$RUN_USER" "$HERE/prime-loader.js" "$APP_ROOT/prime-loader.js"
install -m 0644 "$HERE/sentinel-prime.service" /etc/systemd/system/sentinel-prime.service

# The service reads existing state only from the already-present data directory.
# Ownership changes only permit the dedicated service account to use retained state.
chown -R "$RUN_USER:$RUN_USER" "$APP_ROOT/data"

systemctl daemon-reload
systemctl enable sentinel-prime.service
systemctl start sentinel-prime.service
systemctl --no-pager --full status sentinel-prime.service
