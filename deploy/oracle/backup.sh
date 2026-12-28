#!/usr/bin/env bash
# Nightly backup of SentinelFXPrime persistent data.
# Env overrides (used by the systemd unit / tests):
#   SENTINEL_DATA_DIR  default /var/lib/sentinel/data
#   BACKUP_DIR         default /var/lib/sentinel/backups
# Keeps 14 days locally. If an rclone remote named "dropbox:" is configured,
# today's archive is also copied to dropbox:SentinelBackups/ (best effort —
# a Dropbox outage never fails the local backup).
set -euo pipefail

SRC="${SENTINEL_DATA_DIR:-/var/lib/sentinel/data}"
DEST_DIR="${BACKUP_DIR:-/var/lib/sentinel/backups}"
mkdir -p "$DEST_DIR"

TS="$(date +%F-%H%M%S)"
OUT="$DEST_DIR/sentinel-data-$TS.tgz"

tar czf "$OUT" -C "$SRC" .
# Prune local archives older than 14 days.
find "$DEST_DIR" -name 'sentinel-data-*.tgz' -mtime +14 -delete 2>/dev/null || true

if command -v rclone >/dev/null 2>&1 && rclone listremotes 2>/dev/null | grep -q '^dropbox:'; then
  rclone copyto "$OUT" "dropbox:SentinelBackups/$(basename "$OUT")" --quiet || true
fi

echo "backup written: $OUT ($(du -h "$OUT" | awk '{print $1}'))"
