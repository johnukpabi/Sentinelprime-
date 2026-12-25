#!/usr/bin/env node
/*
 * Publish the current safe Sentinel FX Prime project to GitHub without ever
 * reading a credential file. Authentication comes only from GITHUB_TOKEN.
 *
 * Required:
 *   GITHUB_TOKEN       GitHub fine-grained token with Contents read/write for GITHUB_REPO
 *   GITHUB_REPO        exact owner/repository, for example owner/sentinel-fx-prime
 *
 * Optional:
 *   GITHUB_BRANCH      defaults to main
 *   GITHUB_MESSAGE     defaults to a dated Prime source/release commit
 *   GITHUB_SCOPE       full (default) publishes the entire safe project tree;
 *                      current publishes only the current source/release set
 *
 * Full-safe mirror includes all publishable Prime source, patches, research,
 * tests, documentation, public assets and release tooling under prime/ plus a
 * deployable root server.js and source convenience copy. It never reads or
 * publishes live data, .env files, credentials, keys, tokens, signed links,
 * sensitive screenshots, opaque archives or host state. It also never deletes
 * files already in a repository. Use a new/private repository for the first
 * publish, then make a deliberate mirror-cleanup tool if needed.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const https = require('https');
const { execFileSync } = require('child_process');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'app', 'src');
const RELEASE = path.join(ROOT, 'releases', 'sentinel-prime-public-repair-2.3.60.js');
const token = String(process.env.GITHUB_TOKEN || '').trim();
const repo = String(process.env.GITHUB_REPO || '').trim();
const branch = String(process.env.GITHUB_BRANCH || 'main').trim();
const message = String(process.env.GITHUB_MESSAGE || 'Publish full safe Sentinel FX Prime project mirror and verified 2.3.60 public-desk repair').trim();
const dryRun = process.env.GITHUB_DRY_RUN === '1';
const scope = String(process.env.GITHUB_SCOPE || 'full').trim().toLowerCase();
const exportDir = String(process.env.GITHUB_EXPORT_DIR || '').trim();

if (!fs.existsSync(SRC) || !fs.existsSync(RELEASE)) throw new Error('Prime source or verified release artifact is missing.');

const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const blockedBase = new Set([
  '.env', '.git-credentials', '.netrc', '.gitlab-token', '.oanda-token', '.owner-key',
  'ad-pass', 'id_rsa', 'id_ed25519', 'known_hosts'
]);
const blockedPart = new Set(['data', 'node_modules', '.git', '.ssh', '.deploy', '__pycache__', 'uploads', 'keystore', 'screens', 'shots']);
function allowed(rel) {
  const p = rel.split('/');
  if (p.some(x => blockedPart.has(x))) return false;
  const base = p[p.length - 1].toLowerCase();
  if (base.startsWith('.')) return false;
  if (blockedBase.has(base) || base === 'apps.md') return false;
  if (/^(?:.*(?:token|secret|credential|password|private[-_]?key|signed[-_]?url).*)$/i.test(base)) return false;
  if (/\.(?:pem|p12|pfx|jks|keystore|zip|tar|tgz|gz|idsig)$/i.test(base)) return false;
  const isImage = /\.(?:png|jpe?g|webp|gif|ico)$/i.test(base);
  if (isImage && !rel.startsWith('app/src/public/')) return false; // current public UI assets only; no personal/audit captures
  return true;
}
function addTree(out, disk, remotePrefix) {
  for (const ent of fs.readdirSync(disk, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(disk, ent.name);
    const localRel = path.relative(ROOT, full).split(path.sep).join('/');
    if (!allowed(localRel)) continue;
    const remote = `${remotePrefix}/${ent.name}`.replace(/^\//, '');
    if (ent.isDirectory()) addTree(out, full, remote);
    else if (ent.isFile()) out.set(remote, fs.readFileSync(full));
  }
}
function request(method, apiPath, body) {
  return new Promise((resolve, reject) => {
    const payload = body == null ? null : Buffer.from(JSON.stringify(body));
    const req = https.request({
      hostname: 'api.github.com', path: apiPath, method,
      headers: {
        'User-Agent': 'sentinel-fx-prime-publisher',
        'Accept': 'application/vnd.github+json',
        'Authorization': `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': payload.length } : {})
      }
    }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8'); let json = {};
        try { json = text ? JSON.parse(text) : {}; } catch (_) { json = { message: text.slice(0, 300) }; }
        if (res.statusCode < 200 || res.statusCode >= 300) return reject(new Error(`GitHub ${method} ${apiPath} → HTTP ${res.statusCode}: ${String(json.message || '').slice(0, 240)}`));
        resolve(json);
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}
async function mapLimit(items, limit, fn) {
  const results = new Array(items.length); let next = 0;
  async function worker() { while (true) { const i = next++; if (i >= items.length) return; results[i] = await fn(items[i], i); } }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
function credentialLikeFiles(entries) {
  const findings = [];
  const risky = /(?:-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bghp_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b|\bglpat-[A-Za-z0-9_-]{20,}\b|\bAIza[\w-]{20,}\b|\bsk-[A-Za-z0-9_-]{20,}\b)/;
  for (const [name, bytes] of entries) {
    if (!/\.(?:js|json|md|txt|yml|yaml|sh|py|html|css)$/i.test(name)) continue;
    if (risky.test(bytes.toString('utf8'))) findings.push(name);
  }
  return findings;
}
function makeBareImportRepo(entries) {
  const bare = path.resolve(exportDir);
  if (!bare.startsWith('/tmp/') || bare === '/tmp') throw new Error('GITHUB_EXPORT_DIR must be a new directory under /tmp/.');
  const work = `${bare}-work`;
  fs.rmSync(bare, { recursive: true, force: true });
  fs.rmSync(work, { recursive: true, force: true });
  fs.mkdirSync(work, { recursive: true });
  for (const [name, bytes] of entries) {
    const output = path.resolve(work, name);
    if (!output.startsWith(work + path.sep)) throw new Error(`Unsafe export path: ${name}`);
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, bytes, { mode: 0o644 });
  }
  execFileSync('git', ['init', '--initial-branch=main', work], { stdio: 'pipe' });
  execFileSync('git', ['-C', work, 'config', 'user.name', 'Sentinel FX Prime Release'], { stdio: 'pipe' });
  execFileSync('git', ['-C', work, 'config', 'user.email', 'release@sentinel-prime.invalid'], { stdio: 'pipe' });
  execFileSync('git', ['-C', work, 'add', '--all'], { stdio: 'pipe' });
  execFileSync('git', ['-C', work, 'commit', '-m', message], { stdio: 'pipe' });
  execFileSync('git', ['clone', '--bare', work, bare], { stdio: 'pipe' });
  execFileSync('git', ['--git-dir', bare, 'update-server-info'], { stdio: 'pipe' });
  const commit = execFileSync('git', ['--git-dir', bare, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  fs.rmSync(work, { recursive: true, force: true });
  return { bare, commit };
}

(async () => {
  if (!['full', 'current'].includes(scope)) throw new Error('GITHUB_SCOPE must be full or current.');
  const files = new Map();
  if (scope === 'full') addTree(files, ROOT, 'prime');
  addTree(files, SRC, 'src');
  const releaseBytes = fs.readFileSync(RELEASE);
  files.set('server.js', releaseBytes);
  files.set('tools/pack.js', fs.readFileSync(path.join(ROOT, 'pack.js')));
  files.set('tools/pack2.js', fs.readFileSync(path.join(ROOT, 'pack2.js')));
  files.set('tools/push-github-safe.js', fs.readFileSync(__filename));
  files.set('.gitignore', Buffer.from([
    '# Prime never commits mutable state or secrets', 'data/', '.env', '.env.*', '*.pem', '*.p12', '*.pfx', '*.jks', '*.keystore',
    '*token*', '*secret*', '*credential*', '.ssh/', 'node_modules/', 'uploads/', '',
  ].join('\n')));
  const safeSources = [...files.entries()].filter(([p]) => p.startsWith('src/'));
  const projectFiles = [...files.entries()].filter(([p]) => p.startsWith('prime/'));
  const manifest = {
    product: 'Sentinel FX Prime', build: '2.3.60', release: 'server.js', scope,
    releaseSha256: sha256(releaseBytes), packedSourceFiles: safeSources.length, projectFiles: projectFiles.length,
    generatedAt: new Date().toISOString(),
    policy: 'Full safe mirror: excludes mutable state, credentials, secret files, signed links, sensitive screenshots, opaque archives and host data.'
  };
  files.set('release-manifest.json', Buffer.from(JSON.stringify(manifest, null, 2) + '\n'));
  files.set('RELEASE.md', Buffer.from([
    '# Sentinel FX Prime — safe GitHub mirror', '',
    `- Build contract: **${manifest.build}**`, `- Verified release SHA-256: \`${manifest.releaseSha256}\``,
    `- Full safe project tree: \`prime/\` (${manifest.projectFiles} files)`, `- Current editable source convenience copy: \`src/\` (${manifest.packedSourceFiles} files)`, '',
    'This mirror intentionally excludes mutable `data/`, credentials, keys, tokens, user/member records, signed links, sensitive screenshots, opaque archives and host-specific state.',
    'The `server.js` at repository root is the self-unpacking, checksum-verified release artifact built from the source tree.',
    'A GitHub commit alone is not a production deployment. The target host must explicitly pull/redeploy this exact commit while retaining its own state.', ''
  ].join('\n')));

  const entries = [...files.entries()].sort(([a], [b]) => a.localeCompare(b));
  const findings = credentialLikeFiles(entries);
  if (findings.length) throw new Error(`Potential credential-like content found in ${findings.length} file(s): ${findings.join(', ')}. Refusing to publish.`);
  const totalBytes = entries.reduce((n, [, bytes]) => n + bytes.length, 0);
  if (exportDir) {
    const exported = makeBareImportRepo(entries);
    console.log(JSON.stringify({ ok: true, exportOnly: true, scope, files: entries.length, totalBytes, bareRepository: exported.bare, commit: exported.commit, releaseSha256: manifest.releaseSha256 }, null, 2));
    return;
  }
  if (dryRun) {
    console.log(JSON.stringify({ ok: true, dryRun: true, scope, files: entries.length, totalBytes, sourceFiles: manifest.packedSourceFiles, projectFiles: manifest.projectFiles, releaseSha256: manifest.releaseSha256 }, null, 2));
    return;
  }
  if (!token) throw new Error('GITHUB_TOKEN environment variable is required.');
  if (!/^[^/\s]+\/[^/\s]+$/.test(repo)) throw new Error('GITHUB_REPO must be exact owner/repository.');

  const remote = `/repos/${encodeURIComponent(repo)}`;
  const refPath = `${remote}/git/ref/heads/${encodeURIComponent(branch)}`;
  let parent = null;
  try { parent = (await request('GET', refPath)).object.sha; } catch (e) {
    if (!/HTTP 404/.test(e.message)) throw e;
  }
  const blobs = await mapLimit(entries, 8, async ([file, bytes]) => {
    const x = await request('POST', `${remote}/git/blobs`, { content: bytes.toString('base64'), encoding: 'base64' });
    return { path: file, mode: '100644', type: 'blob', sha: x.sha };
  });
  const tree = await request('POST', `${remote}/git/trees`, { tree: blobs });
  const commit = await request('POST', `${remote}/git/commits`, { message, tree: tree.sha, parents: parent ? [parent] : [] });
  if (parent) await request('PATCH', refPath, { sha: commit.sha, force: false });
  else await request('POST', `${remote}/git/refs`, { ref: `refs/heads/${branch}`, sha: commit.sha });
  console.log(JSON.stringify({ ok: true, repository: repo, branch, commit: commit.sha, files: blobs.length, releaseSha256: manifest.releaseSha256 }, null, 2));
})().catch(error => { console.error(error.message); process.exitCode = 1; });
