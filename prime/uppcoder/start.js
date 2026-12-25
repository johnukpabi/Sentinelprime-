/*
 * Sentinel FX Prime — Uppcoder startup gate
 *
 * Supervisor runs this as npm start. It refuses a blank Prime start: if
 * host-root data/ is absent, it runs the reviewed state restorer first using
 * only a runtime PRIME_STATE_ARCHIVE_URL. The URL is never printed, written,
 * or passed to Prime. Once state is present, it launches the verified bundle.
 */
'use strict';

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const DATA = path.join(ROOT, 'data');
const RESTORER = path.join(ROOT, 'uppcoder-restore-state.js');
const PRIME = path.join(ROOT, 'server.js');

function hasRetainedData() {
  try {
    return fs.statSync(DATA).isDirectory() && fs.readdirSync(DATA).length > 0;
  } catch (_) {
    return false;
  }
}

function runNode(file, environment) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [file], {
      cwd: ROOT,
      env: environment,
      stdio: 'inherit'
    });
    child.once('error', reject);
    child.once('exit', (code, signal) => resolve({ code, signal }));
  });
}

async function main() {
  if (!fs.existsSync(PRIME)) throw new Error('verified Prime bundle server.js is missing');

  if (!hasRetainedData()) {
    if (!String(process.env.PRIME_STATE_ARCHIVE_URL || '').trim()) {
      throw new Error('retained state is absent; refusing blank Prime start until the startup-only state hand-off is configured');
    }
    if (!fs.existsSync(RESTORER)) throw new Error('Uppcoder state restorer is missing');

    console.log('[prime startup] retained data absent; restoring before Prime starts');
    const restore = await runNode(RESTORER, process.env);
    if (restore.code !== 0) throw new Error(`retained-state restore failed with exit ${restore.code ?? restore.signal}`);
    if (!hasRetainedData()) throw new Error('restorer exited without retained host-root data');
  }

  // Do not forward the one-time state URL to the live Prime process.
  const primeEnv = { ...process.env };
  delete primeEnv.PRIME_STATE_ARCHIVE_URL;
  delete primeEnv.PRIME_STATE_ARCHIVE_SHA256;

  console.log('[prime startup] retained state gate passed; starting verified Prime');
  const started = await runNode(PRIME, primeEnv);
  process.exitCode = Number.isInteger(started.code) ? started.code : 1;
}

main().catch(error => {
  console.error(`[prime startup] FAILED: ${error && error.message ? error.message : String(error)}`);
  process.exitCode = 12;
});
