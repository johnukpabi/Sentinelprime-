// Upload the 6 Education videos to GitLab gregballerz/sentinel-fx-prime under edu/ (create or update), one commit. Token never printed.
const fs = require('fs'), https = require('https');
const tok = fs.readFileSync('/home/user/prime/.gitlab-token', 'utf8').trim(), P = encodeURIComponent('gregballerz/sentinel-fx-prime'), V = process.argv[2] || 'v1';
function api(method, path, body) { return new Promise((ok, no) => { const b = body ? JSON.stringify(body) : null;
  const r = https.request({ host: 'gitlab.com', path: '/api/v4/projects/' + P + path, method, headers: { 'PRIVATE-TOKEN': tok, 'Content-Type': 'application/json', ...(b ? { 'Content-Length': Buffer.byteLength(b) } : {}) } }, res => { let d = ''; res.on('data', c => d += c); res.on('end', () => ok({ s: res.statusCode, d })); }); r.on('error', no); if (b) r.write(b); r.end(); }); }
(async () => {
  const actions = [];
  for (let n = 1; n <= 6; n++) { const fp = `edu/edu${n}-${V}.mp4`; const ex = await api('GET', `/repository/files/${encodeURIComponent(fp)}?ref=main`);
    actions.push({ action: ex.s === 200 ? 'update' : 'create', file_path: fp, encoding: 'base64', content: fs.readFileSync(`/home/user/prime/edu/out/edu${n}.mp4`).toString('base64') }); }
  const r = await api('POST', '/repository/commits', { branch: 'main', commit_message: `Education video lessons 1-6 (${V})`, actions });
  console.log(r.s, r.s < 300 ? JSON.parse(r.d).short_id : r.d.slice(0, 300));
})();
