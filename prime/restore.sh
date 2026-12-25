#!/bin/bash
# Restore working state after a sandbox reset: tokens → ~/.deploy, live bundle → work/, unpack → app/src, backtest data (background).
set -e; cd /home/user/prime
mkdir -p ~/.deploy work builds research/data && chmod 700 ~/.deploy
cp .gitlab-token ~/.deploy/gitlab-token; cp .oanda-token ~/.deploy/oanda-token; chmod 600 ~/.deploy/*
curl -s -H "PRIVATE-TOKEN: $(cat ~/.deploy/gitlab-token)" "https://gitlab.com/api/v4/projects/88712757/repository/files/server.js/raw?ref=main" -o work/live.js
bash unpack_local.sh work/live.js
