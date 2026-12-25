#!/usr/bin/env bash
# Configure Prime on alwaysdata via the API. Token in ~/.deploy/alwaysdata-token (chmod 600), account gbfxprime.
# Keeps any OANDA_API_TOKEN line the owner already typed into the site's Environment box.
set -euo pipefail
ACC=gbfxprime; T=$(cat ~/.deploy/alwaysdata-token); API=https://api.alwaysdata.com/v1
A=(-s --user "$T account=$ACC:")
SITES=$(curl "${A[@]}" "$API/site/")
echo "$SITES" | python3 -c "import sys,json; [print('site', s['id'], s.get('type'), s.get('addresses')) for s in json.load(sys.stdin)]"
ID=$(echo "$SITES" | python3 -c "import sys,json; s=[x for x in json.load(sys.stdin) if any('gbfxprime.alwaysdata.net' in a for a in x.get('addresses',[]))]; print(s[0]['id'] if s else '')")
[ -n "$ID" ] || { echo "no site for gbfxprime.alwaysdata.net"; exit 1; }
CUR=$(curl "${A[@]}" "$API/site/$ID/")
OANDA=$(echo "$CUR" | python3 -c "import sys,json,re; e=json.load(sys.stdin).get('environment') or ''; m=re.search(r'OANDA_API_TOKEN=(\S+)', e); print(m.group(1) if m and 'paste' not in m.group(1) else '')")
ENV="OANDA_ENV=practice PUBLIC_URL=https://gbfxprime.alwaysdata.net"; [ -n "$OANDA" ] && ENV="OANDA_API_TOKEN=$OANDA $ENV"
CMD="sh -c \"curl -fsSL -o prime.js 'https://gitlab.com/api/v4/projects/88712757/repository/files/server.js/raw?ref=main' || true; exec node prime.js\""
BODY=$(python3 -c "import json,sys; print(json.dumps({'type':'nodejs','command':sys.argv[1],'working_directory':'','environment':sys.argv[2],'max_idle_time':0,'ssl_force':True}))" "$CMD" "$ENV")
curl "${A[@]}" -X PATCH -H 'Content-Type: application/json' -d "$BODY" -w ' PATCH %{http_code}\n' "$API/site/$ID/"
curl "${A[@]}" -X POST -w ' restart %{http_code}\n' "$API/site/$ID/restart/"
echo "OANDA token present: $([ -n "$OANDA" ] && echo yes || echo NO - owner must add OANDA_API_TOKEN=... in Environment)"
