# Sentinel FX Prime on Northflank (free Sandbox fallback). Pulls the latest server.js from GitLab on every start, like alwaysdata.
FROM node:20-alpine
RUN apk add --no-cache curl
WORKDIR /srv
ENV PORT=8080
EXPOSE 8080
# Persistent volume must be mounted at /srv/app/data (members, accounts, records live there)
CMD sh -c "curl -fsSL --retry 5 --retry-delay 5 -o prime.new 'https://gitlab.com/gregballerz/sentinel-fx-prime/-/raw/main/server.js' && mv prime.new prime.js; exec node --max-old-space-size=400 prime.js"
