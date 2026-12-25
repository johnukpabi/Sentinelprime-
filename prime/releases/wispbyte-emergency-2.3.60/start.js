/*
  SENTINEL FX PRIME — Wispbyte emergency launcher, release 2.3.60

  This launcher is deliberately LOCAL-ONLY:
  - it never downloads an old server.js from GitLab;
  - it starts the complete 2.3.60 release stored beside this file;
  - it preserves the existing ./data directory (members, owner records and settings);
  - it creates HTTPS via Cloudflare before the mobile app is pointed at it.

  Required Wispbyte start command: node start.js
  Optional environment: CF_TUNNEL_TOKEN for a stable, named Cloudflare Tunnel.
  Without a token it creates a temporary https://*.trycloudflare.com address and saves it in tunnel-url.txt.
*/
'use strict';
const fs = require('fs');
const https = require('https');
const http = require('http');
const path = require('path');
const { spawn } = require('child_process');

const DIR = __dirname;
const PORT = String(process.env.SERVER_PORT || process.env.PORT || '8080');
const MEMORY = Math.max(192, Math.min(640, Number(process.env.HEAP_MB || 360) || 360));
const SERVER = path.join(DIR, 'server.js');
const CLOUDFLARED = path.join(DIR, 'cloudflared');
const CF_DOWNLOAD = 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64';
const log = (...args) => console.log('[prime-recovery]', new Date().toISOString(), ...args);

if (!fs.existsSync(SERVER)) {
  log('FATAL: server.js is missing. Re-upload the complete Prime 2.3.60 emergency release.');
  process.exit(1);
}

function download(url, target, hops = 0) {
  return new Promise((resolve, reject) => {
    const request = https.get(url, { headers: { 'User-Agent': 'SentinelFXPrime-recovery/2.3.60' } }, response => {
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location && hops < 5) {
        response.resume();
        return download(new URL(response.headers.location, url).toString(), target, hops + 1).then(resolve, reject);
      }
      if (response.statusCode !== 200) {
        response.resume();
        return reject(new Error('download HTTP ' + response.statusCode));
      }
      const partial = target + '.part';
      const out = fs.createWriteStream(partial, { mode: 0o755 });
      response.pipe(out);
      out.on('finish', () => out.close(() => {
        try { fs.renameSync(partial, target); fs.chmodSync(target, 0o755); resolve(); }
        catch (error) { reject(error); }
      }));
      out.on('error', error => { try { fs.unlinkSync(partial); } catch (_) {} reject(error); });
    });
    request.setTimeout(30000, () => request.destroy(new Error('download timeout')));
    request.on('error', reject);
  });
}

function waitForDesk(ms = 90000) {
  const deadline = Date.now() + ms;
  return new Promise((resolve, reject) => {
    const tryOnce = () => {
      const request = http.get({ host: '127.0.0.1', port: PORT, path: '/api/health', timeout: 7000 }, response => {
        response.resume();
        // 423 means Prime is deliberately showing its owner/login/maintenance gate;
        // the server is alive and the HTTPS tunnel must still come up for the app to reach it.
        if (response.statusCode === 200 || response.statusCode === 423) return resolve();
        if (Date.now() >= deadline) return reject(new Error('desk returned HTTP ' + response.statusCode));
        setTimeout(tryOnce, 1200);
      });
      request.on('error', () => {
        if (Date.now() >= deadline) return reject(new Error('desk did not become healthy in time'));
        setTimeout(tryOnce, 1200);
      });
      request.on('timeout', () => request.destroy());
    };
    tryOnce();
  });
}

let restarting = false;
function startPrime() {
  const env = { ...process.env, PORT, IP: '0.0.0.0', PRIME_SPLIT: '0' };
  const prime = spawn(process.execPath, [
    '--max-old-space-size=' + MEMORY,
    '--max-semi-space-size=2',
    '--optimize-for-size',
    'server.js'
  ], { cwd: DIR, env, stdio: 'inherit' });
  prime.on('exit', (code, signal) => {
    log('Prime process stopped', 'code=' + code, 'signal=' + (signal || 'none'));
    if (restarting) return;
    restarting = true;
    setTimeout(() => { restarting = false; log('Restarting Prime after clean stop'); startPrime(); }, 6000).unref();
  });
  prime.on('error', error => log('Prime process error:', error.message));
  return prime;
}

let tunnelStarted = false;
async function startTunnel() {
  if (tunnelStarted || process.env.NO_TUNNEL === '1') return;
  tunnelStarted = true;
  if (!fs.existsSync(CLOUDFLARED)) {
    log('Downloading Cloudflare tunnel client…');
    await download(CF_DOWNLOAD, CLOUDFLARED);
  }
  const named = String(process.env.CF_TUNNEL_TOKEN || '').trim();
  const args = named
    ? ['tunnel', '--no-autoupdate', '--protocol', 'http2', 'run', '--token', named]
    : ['tunnel', '--no-autoupdate', '--protocol', 'http2', '--url', 'http://127.0.0.1:' + PORT];
  const tunnel = spawn(CLOUDFLARED, args, { cwd: DIR, env: process.env });
  const inspect = data => {
    const text = String(data);
    process.stdout.write('[cloudflare] ' + text);
    const match = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
    if (match) {
      fs.writeFileSync(path.join(DIR, 'tunnel-url.txt'), match[0] + '\n');
      log('HTTPS ADDRESS READY:', match[0]);
      log('Open that address once in Chrome, then put the same HTTPS address into Prime app Settings → Server address.');
    }
  };
  tunnel.stdout.on('data', inspect);
  tunnel.stderr.on('data', inspect);
  tunnel.on('exit', (code, signal) => {
    log('Cloudflare tunnel stopped', 'code=' + code, 'signal=' + (signal || 'none'));
    tunnelStarted = false;
    setTimeout(() => startTunnel().catch(error => log('Tunnel restart failed:', error.message)), 10000).unref();
  });
  tunnel.on('error', error => log('Cloudflare tunnel error:', error.message));
  if (named) log('Cloudflare named tunnel started. Use its already-configured HTTPS hostname.');
  else log('Cloudflare quick tunnel requested; the HTTPS address will be printed and saved to tunnel-url.txt.');
}

(async () => {
  log('Starting local Sentinel FX Prime 2.3.60', 'port=' + PORT, 'heap=' + MEMORY + 'MB');
  log('Existing data directory is retained:', fs.existsSync(path.join(DIR, 'data')) ? 'yes' : 'new/empty');
  startPrime();
  await waitForDesk();
  log('Prime health check passed on local port ' + PORT + '.');
  await startTunnel();
})().catch(error => {
  log('FATAL recovery launcher error:', error.message);
  process.exitCode = 1;
});

process.on('SIGTERM', () => { restarting = true; process.exit(0); });
process.on('SIGINT', () => { restarting = true; process.exit(0); });
