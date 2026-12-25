// Move uploads/ promo/ tutorial/ into a PRIVATE GitLab project (gregballerz/gbfx-media-archive). Resumable: files already in the
// repo with the same git blob id are skipped. Verifies every file by git blob sha1 before printing OK. Never prints the token.
// Usage: node prime/archive_media.js            (upload + verify)    node prime/archive_media.js verify   (verify only)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const TOK = fs.readFileSync(process.env.HOME + '/.deploy/gitlab-token', 'utf8').trim(), API = 'https://gitlab.com/api/v4', H = { 'PRIVATE-TOKEN': TOK };
const NS = 'gregballerz', NAME = 'gbfx-media-archive', DIRS = (process.env.ARCH_DIRS || 'uploads,promo,tutorial').split(','), ROOT = '/home/user', BATCH = 12e6;
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function j(u, o = {}) { for (let k = 0; k < 5; k++) { try { const r = await fetch(API + u, { ...o, headers: { ...H, 'Content-Type': 'application/json', ...(o.headers || {}) } }); const t = await r.text(); let b; try { b = JSON.parse(t); } catch { b = t; } if (r.status >= 500) { await sleep(3000 * (k + 1)); continue; } return { s: r.status, b, h: r.headers }; } catch (e) { await sleep(3000 * (k + 1)); } } throw new Error('network ' + u); }
const blob = buf => crypto.createHash('sha1').update(Buffer.concat([Buffer.from('blob ' + buf.length + '\0'), buf])).digest('hex');
function walk(d, out = []) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, out); else if (e.isFile()) out.push(p); } return out; }
async function tree(id) { const all = {}; let page = 1; for (;;) { const r = await j(`/projects/${id}/repository/tree?recursive=true&per_page=100&page=${page}`); if (r.s === 404) return all; if (!Array.isArray(r.b)) throw new Error('tree ' + r.s); for (const x of r.b) if (x.type === 'blob') all[x.path] = x.id; const nx = r.h.get('x-next-page'); if (!nx) return all; page = +nx; } }
(async () => {
  let p = await j(`/projects/${encodeURIComponent(NS + '/' + NAME)}`);
  if (p.s === 404) { p = await j('/projects', { method: 'POST', body: JSON.stringify({ name: NAME, path: NAME, visibility: 'private', description: 'GB_FX private archive: chat uploads, promo + tutorial working files (moved out of the build workspace). Not used by any live app.', initialize_with_readme: true }) }); console.log('created project', p.s, p.b.visibility); }
  if (!p.b || !p.b.id) throw new Error('project ' + p.s + ' ' + JSON.stringify(p.b).slice(0, 200));
  if (p.b.visibility !== 'private') throw new Error('project is not private!');
  const id = p.b.id; console.log('project id', id, '·', p.b.visibility, '·', p.b.web_url);
  const files = DIRS.flatMap(d => { const a = path.join(ROOT, d); return !fs.existsSync(a) ? [] : fs.statSync(a).isFile() ? [a] : walk(a); }).map(f => path.relative(ROOT, f));
  let have = await tree(id);
  if (process.argv[2] !== 'verify') {
    const todo = files.filter(f => have[f] !== blob(fs.readFileSync(path.join(ROOT, f))));
    console.log('files', files.length, '· to upload', todo.length);
    let batch = [], size = 0, n = 0;
    const flush = async () => {
      if (!batch.length) return;
      const actions = batch.map(f => ({ action: have[f] ? 'update' : 'create', file_path: f, encoding: 'base64', content: fs.readFileSync(path.join(ROOT, f)).toString('base64') }));
      const r = await j(`/projects/${id}/repository/commits`, { method: 'POST', body: JSON.stringify({ branch: 'main', commit_message: `archive ${n + 1}-${n + batch.length}`, actions }) });
      if (r.s !== 201) throw new Error('commit ' + r.s + ' ' + JSON.stringify(r.b).slice(0, 300));
      n += batch.length; console.log('uploaded', n, '/', todo.length, (size / 1e6).toFixed(1) + ' MB batch'); batch = []; size = 0;
    };
    for (const f of todo) { const s = fs.statSync(path.join(ROOT, f)).size; if (size + s > BATCH && batch.length) await flush(); batch.push(f); size += s; }
    await flush();
    have = await tree(id);
  }
  let good = 0; const bad = [];
  for (const f of files) { if (have[f] === blob(fs.readFileSync(path.join(ROOT, f)))) good++; else bad.push(f); }
  console.log(`VERIFY ${good}/${files.length} files match byte-for-byte` + (bad.length ? ' · MISSING/DIFFERENT: ' + bad.slice(0, 10).join(', ') : ''));
  fs.writeFileSync(ROOT + '/prime/archive_verified.json', JSON.stringify({ at: new Date().toISOString(), project: p.b.web_url, good, total: files.length, bad }, null, 1));
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
