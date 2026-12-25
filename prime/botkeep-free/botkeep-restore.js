/*
 * Sentinel FX Prime Botkeep state restore gate.
 * State archive URL is supplied only at runtime in PRIME_STATE_ARCHIVE_URL.
 * This file contains no state, credentials, or signed download link.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const DATA = path.join(ROOT, 'data');
const STATUS = path.join(ROOT, 'prime-restore-status.log');
const ARCHIVE_URL = String(process.env.PRIME_STATE_ARCHIVE_URL || '').trim();
const ARCHIVE_SHA256 = String(process.env.PRIME_STATE_ARCHIVE_SHA256 || 'ee414e2df71e9999c115b6c9dafb0a34f5bb6e52321fbd9527d6a587a52741ca').toLowerCase();

function report(message) {
  const line = `[prime restore] ${new Date().toISOString()} ${message}`;
  console.log(line);
  try { fs.appendFileSync(STATUS, line + '\n', { mode: 0o600 }); } catch (_) {}
}

function statePresent() {
  try {
    return fs.statSync(DATA).isDirectory() && fs.readdirSync(DATA).length > 0;
  } catch (_) {
    return false;
  }
}

function clearOnlyEmptyDataDirectory() {
  try {
    const stat = fs.statSync(DATA);
    if (!stat.isDirectory()) throw new Error('data exists but is not a directory');
    if (fs.readdirSync(DATA).length) return true;
    fs.rmdirSync(DATA);
  } catch (error) {
    if (error && error.code !== 'ENOENT') throw error;
  }
  return false;
}

function tarName(bytes, offset, length) {
  return bytes.subarray(offset, offset + length).toString('utf8').replace(/\0.*$/, '');
}

function tarSize(bytes, offset) {
  const raw = bytes.subarray(offset, offset + 12).toString('ascii').replace(/\0.*$/, '').trim();
  if (!/^[0-7]*$/.test(raw)) throw new Error('invalid TAR size');
  return parseInt(raw || '0', 8);
}

function isSafeRelativeTarPath(name) {
  return !!name && !path.isAbsolute(name) && !name.split(/[\\/]+/).includes('..');
}

function repairOnlyKnownNestedRestore() {
  try {
    const rootEntries = fs.readdirSync(DATA);
    const nested = path.join(DATA, 'data');
    if (rootEntries.length !== 1 || rootEntries[0] !== 'data' || !fs.statSync(nested).isDirectory() || !fs.readdirSync(nested).length) return false;
    const parked = path.join(ROOT, `.data-repair-${process.pid}`);
    fs.renameSync(nested, parked);
    fs.rmdirSync(DATA);
    fs.renameSync(parked, DATA);
    report('repaired an earlier nested data/data restore without changing any state files');
    return true;
  } catch (_) {
    return false;
  }
}

function restoreTar(bytes) {
  const stage = path.join(ROOT, `.data-restore-${process.pid}`);
  fs.rmSync(stage, { recursive: true, force: true });
  fs.mkdirSync(stage, { recursive: true, mode: 0o700 });

  let offset = 0;
  let written = 0;
  try {
    while (offset + 512 <= bytes.length) {
      const header = bytes.subarray(offset, offset + 512);
      const name = tarName(header, 0, 100);
      if (!name) break;
      const prefix = tarName(header, 345, 155);
      const fullName = prefix ? `${prefix}/${name}` : name;
      const type = String.fromCharCode(header[156] || 0);
      const size = tarSize(header, 124);
      const bodyStart = offset + 512;
      const bodyEnd = bodyStart + size;
      if (bodyEnd > bytes.length) throw new Error('truncated TAR entry');
      if (!isSafeRelativeTarPath(fullName)) throw new Error('unsafe TAR path');
      if (!fullName.startsWith('data/')) throw new Error('expected retained-state archive root data/');
      const relativeName = fullName.slice('data/'.length);
      if (!isSafeRelativeTarPath(relativeName)) throw new Error('unsafe retained-state path');
      if (type && type !== '0') throw new Error('unsupported TAR entry type');

      const target = path.resolve(stage, relativeName);
      if (!target.startsWith(stage + path.sep)) throw new Error('TAR path escaped staging directory');
      fs.mkdirSync(path.dirname(target), { recursive: true, mode: 0o700 });
      fs.writeFileSync(target, bytes.subarray(bodyStart, bodyEnd), { mode: 0o600 });
      written += 1;
      offset = bodyEnd + ((512 - (size % 512)) % 512);
    }
    if (!written) throw new Error('archive had no regular files');
    if (fs.existsSync(DATA)) throw new Error('data directory appeared during restore');
    fs.renameSync(stage, DATA);
    return written;
  } catch (error) {
    fs.rmSync(stage, { recursive: true, force: true });
    throw error;
  }
}

async function main() {
  repairOnlyKnownNestedRestore();
  if (statePresent()) {
    report('retained data found; starting Prime without download');
    require('./start-prime.js');
    return;
  }
  if (clearOnlyEmptyDataDirectory()) {
    report('retained data found after empty-directory check; starting Prime without download');
    require('./start-prime.js');
    return;
  }
  if (!ARCHIVE_URL) throw new Error('PRIME_STATE_ARCHIVE_URL is not set');

  report('downloading retained state archive');
  const response = await fetch(ARCHIVE_URL, { redirect: 'follow' });
  if (!response.ok) throw new Error(`state download HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const actual = crypto.createHash('sha256').update(bytes).digest('hex');
  if (actual !== ARCHIVE_SHA256) throw new Error('state archive checksum mismatch');

  const count = restoreTar(bytes);
  report(`restored ${count} retained state files; starting Prime`);
  require('./start-prime.js');
}

main().catch(error => {
  report(`FAILED: ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});
