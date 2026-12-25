/*
 * Sentinel FX Prime — Uppcoder retained-state restorer
 *
 * Reads a one-time download URL only from PRIME_STATE_ARCHIVE_URL at runtime.
 * It never logs that URL, never saves it, never overwrites existing retained
 * data, and never starts Prime. Start Prime only after the restored state is
 * verified.
 */
'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const DATA = path.join(ROOT, 'data');
const STATUS = path.join(ROOT, 'prime-restore-status.log');
const ARCHIVE_URL = String(process.env.PRIME_STATE_ARCHIVE_URL || '').trim();
const EXPECTED_SHA256 = String(
  process.env.PRIME_STATE_ARCHIVE_SHA256 ||
  'ee414e2df71e9999c115b6c9dafb0a34f5bb6e52321fbd9527d6a587a52741ca'
).toLowerCase();

function report(message) {
  const line = `[prime restore] ${new Date().toISOString()} ${message}`;
  console.log(line);
  fs.appendFileSync(STATUS, `${line}\n`, { mode: 0o600 });
}

function requireArchiveUrl() {
  if (!ARCHIVE_URL) {
    throw new Error('PRIME_STATE_ARCHIVE_URL is not configured; automatic startup refuses a blank state');
  }
  return ARCHIVE_URL;
}

function tarText(bytes, offset, length) {
  return bytes.subarray(offset, offset + length).toString('utf8').replace(/\0.*$/, '');
}

function tarSize(bytes, offset) {
  const raw = bytes.subarray(offset, offset + 12).toString('ascii').replace(/\0.*$/, '').trim();
  if (!/^[0-7]*$/.test(raw)) throw new Error('invalid TAR size');
  return parseInt(raw || '0', 8);
}

function safePath(name) {
  return Boolean(name) && !path.isAbsolute(name) && !name.split(/[\\/]+/).includes('..');
}

function ensureDataIsAbsentOrEmpty() {
  try {
    const stat = fs.statSync(DATA);
    if (!stat.isDirectory()) throw new Error('data exists but is not a directory');
    if (fs.readdirSync(DATA).length) throw new Error('retained data already exists; refusing to overwrite it');
    fs.rmdirSync(DATA);
  } catch (error) {
    if (error && error.code !== 'ENOENT') throw error;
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
      const name = tarText(header, 0, 100);
      if (!name) break;
      const prefix = tarText(header, 345, 155);
      const entry = prefix ? `${prefix}/${name}` : name;
      const type = String.fromCharCode(header[156] || 0);
      const size = tarSize(header, 124);
      const bodyStart = offset + 512;
      const bodyEnd = bodyStart + size;

      if (bodyEnd > bytes.length) throw new Error('truncated TAR entry');
      if (!safePath(entry) || !entry.startsWith('data/')) throw new Error('invalid retained-state archive path');
      const relative = entry.slice('data/'.length);
      if (!safePath(relative)) throw new Error('unsafe retained-state path');
      if (type && type !== '0') throw new Error('unsupported TAR entry type');

      const target = path.resolve(stage, relative);
      if (!target.startsWith(`${stage}${path.sep}`)) throw new Error('archive path escaped staging directory');
      fs.mkdirSync(path.dirname(target), { recursive: true, mode: 0o700 });
      fs.writeFileSync(target, bytes.subarray(bodyStart, bodyEnd), { mode: 0o600 });
      written += 1;
      offset = bodyEnd + ((512 - (size % 512)) % 512);
    }

    if (!written) throw new Error('archive had no regular files');
    if (fs.existsSync(DATA)) throw new Error('data appeared during restore; refusing to overwrite it');
    fs.renameSync(stage, DATA);
    return written;
  } catch (error) {
    fs.rmSync(stage, { recursive: true, force: true });
    throw error;
  }
}

async function main() {
  const archiveUrl = requireArchiveUrl();
  ensureDataIsAbsentOrEmpty();

  report('downloading retained state archive');
  const response = await fetch(archiveUrl, { redirect: 'follow' });
  if (!response.ok) throw new Error(`state download HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const actual = crypto.createHash('sha256').update(bytes).digest('hex');
  if (actual !== EXPECTED_SHA256) throw new Error('state archive checksum mismatch');

  const count = restoreTar(bytes);
  report(`restored ${count} retained state files at host-root data/`);
}

main().catch(error => {
  report(`FAILED: ${error && error.message ? error.message : String(error)}`);
  process.exit(1);
});
