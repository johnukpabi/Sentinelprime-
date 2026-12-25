#!/usr/bin/env bash
# Usage: ./verify-build.sh https://your-public-https-address
set -Eeuo pipefail

BASE=${1:?Usage: ./verify-build.sh https://your-public-https-address}
BASE=${BASE%/}
RESPONSE=$(curl --fail --silent --show-error --max-time 30 "$BASE/api/build")

if [ "$RESPONSE" != '{"b":"2.3.60"}' ]; then
  printf 'Unexpected build response: %s\n' "$RESPONSE" >&2
  exit 1
fi

printf 'Verified: %s/api/build -> %s\n' "$BASE" "$RESPONSE"
