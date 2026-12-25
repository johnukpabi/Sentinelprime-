/* Sentinel FX Prime 2.3.60 native Wispbyte bootstrap.
   Small replacement for the host's existing prime.js. It fetches only the verified
   current launcher, checks its SHA-256, then runs it. */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const https = require('https');

const DIR = __dirname;
const FILE = path.join(DIR, 'sentinel-prime-recovery-2.3.60.js');
const TEMP = FILE + '.download';
const SHA256 = 'e2d9d09353d8cfe60f48227e345e162d5fb1a8f6493525cfcd238ab1952ea619';
const URL = 'https://drive.usercontent.google.com/download?id=1AMiyijzCStprRInlcLDyrh05Bakjk4Sm&export=download&confirm=t';

function valid() {
  try {
    return fs.existsSync(FILE) && crypto.createHash('sha256').update(fs.readFileSync(FILE)).digest('hex') === SHA256;
  } catch (_) {
    return false;
  }
}

function legacyDownload(url, redirects = 0) {
  return new Promise((resolve, reject) => {
    https.get(url, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects < 5) {
        res.resume();
        return resolve(legacyDownload(new URL(res.headers.location, url).toString(), redirects + 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error('download HTTP ' + res.statusCode));
      }
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('error', reject);
      res.on('end', () => resolve(Buffer.concat(chunks)));
    }).on('error', reject);
  });
}

async function download() {
  console.log('[prime] fetching verified Prime 2.3.60 release…');
  const bytes = typeof fetch === 'function'
    ? Buffer.from(await (async () => { const r = await fetch(URL); if (!r.ok) throw new Error('download HTTP ' + r.status); return r.arrayBuffer(); })())
    : await legacyDownload(URL);
  fs.writeFileSync(TEMP, bytes);
  fs.renameSync(TEMP, FILE);
}

(async () => {
  if (!valid()) await download();
  if (!valid()) throw new Error('Prime 2.3.60 checksum did not match');
  console.log('[prime] verified Prime 2.3.60 — starting');
  const child = spawn(process.execPath, [FILE], { cwd: DIR, env: process.env, stdio: 'inherit' });
  child.on('exit', code => process.exit(code == null ? 1 : code));
  child.on('error', error => { console.error('[prime] start failed:', error.message); process.exit(1); });
})().catch(error => { try { fs.unlinkSync(TEMP); } catch (_) {} console.error('[prime] recovery failed:', error.message); process.exit(1); });
