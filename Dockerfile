# SentinelFXPrime — container build (Northflank Sandbox / any Docker host)
# Zero npm dependencies: the app runs on plain Node >= 20.
# Platform provides PORT (app binds 0.0.0.0:$PORT, default 3000).
# Set DATA_DIR to a mounted persistent volume (e.g. /data) so deploys
# never wipe history/logins. Boot seeds missing data files only.
FROM node:22-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app

COPY . .

EXPOSE 3000
CMD ["node", "--max-old-space-size=320", "src/server.js"]
