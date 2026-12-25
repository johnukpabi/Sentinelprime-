#!/usr/bin/env python3
# v1.5.8 (on top of v1.5.5 + patch_traxa_lookonly.py): Home = all signals list · ☰ Sections · Education = 6 video lessons.
# Videos live in the GitLab repo (edu/edu{n}-v1.mp4), are downloaded once into data/edu and streamed with Range (seeking). Posters ship in the bundle.
import pathlib, shutil
S = pathlib.Path('/home/user/prime/app/src'); P = S / 'public'
srv = (S / 'server.js').read_text(); sw = (P / 'sw.js').read_text()
assert 'eduVideo' not in srv, 'already patched'
old = "const MIME = {"; assert srv.count(old) == 1
srv = srv.replace(old, """// v1.5.8 Education video lessons — stored in the GitLab repo, fetched once to data/edu, then served from disk with Range (seeking) support
const EDU_SRC = process.env.EDU_SRC || 'https://gitlab.com/gregballerz/sentinel-fx-prime/-/raw/main/edu/', EDU_DIR = path.join(DATA, 'edu'), eduGet = {};
function eduFetch(name) {
  const f = path.join(EDU_DIR, name);
  if (fs.existsSync(f)) return Promise.resolve(f);
  return eduGet[name] || (eduGet[name] = (async () => {
    fs.mkdirSync(EDU_DIR, { recursive: true });
    for (let k = 0; k < 3; k++) {
      try { const r = await fetch(EDU_SRC + name); if (r.ok) { const b = Buffer.from(await r.arrayBuffer()); if (b.length > 100000) { fs.writeFileSync(f + '.part', b); fs.renameSync(f + '.part', f); return f; } } } catch {}
      await new Promise(z => setTimeout(z, 2000 * (k + 1)));
    }
    throw new Error('lesson video unavailable');
  })().finally(() => { delete eduGet[name]; }));
}
async function eduVideo(name, req, res) {
  let vf; try { vf = await eduFetch(name); } catch { return send(res, 503, 'The lesson video is still loading. Try again in a minute.', 'text/plain'); }
  const size = fs.statSync(vf).size, rg = /bytes=(\\d*)-(\\d*)/.exec(req.headers.range || '');
  const h = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=604800' };
  if (rg) {
    const a = rg[1] === '' ? Math.max(0, size - (+rg[2] || 0)) : +rg[1], b = rg[1] !== '' && rg[2] !== '' ? Math.min(+rg[2], size - 1) : size - 1;
    if (a >= size || a > b) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); return res.end(); }
    res.writeHead(206, { ...h, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': b - a + 1 });
    return req.method === 'HEAD' ? res.end() : fs.createReadStream(vf, { start: a, end: b }).pipe(res);
  }
  res.writeHead(200, { ...h, 'Content-Length': size });
  return req.method === 'HEAD' ? res.end() : fs.createReadStream(vf).pipe(res);
}
setTimeout(() => { (async () => { for (let i = 1; i <= 6; i++) await eduFetch(`edu${i}-v1.mp4`).catch(() => {}); })(); }, 90e3);   // warm the cache after boot
const MIME = {""")
old2 = "    // in-app video tutorial: streamed with seeking (Range) support"; assert srv.count(old2) == 1
srv = srv.replace(old2, "    { const m = /^\\/edu\\/(edu[1-6]-v\\d+\\.mp4)$/.exec(url.pathname); if (m) return eduVideo(m[1], req, res); }\n" + old2)
(S / 'server.js').write_text(srv)
E = P / 'edu'; E.mkdir(exist_ok=True)
for n in range(1, 7): shutil.copy(f'/home/user/prime/traxa/edu_posters/edu{n}.jpg', E / f'edu{n}.jpg')
assert sw.count('sentinel-fxprime-v1-5-7-look') == 1
(P / 'sw.js').write_text(sw.replace('sentinel-fxprime-v1-5-7-look', 'sentinel-fxprime-v1-5-8-edu'))
# Android app v1.2: old native splash removed (only the new web welcome remains). Same key → installs as an update.
shutil.copy('/home/user/prime/traxa/SentinelFXPrime-v1.2.apk', P / 'SentinelFXPrime.apk')
dl = (P / 'download.html').read_text(); import re
assert dl.count('Android app v1.1') == 1
dl2 = dl.replace('Android app v1.1', 'Android app v1.2')
(P / 'download.html').write_text(dl2)
print('edu route + posters + sw + apk 1.2 ok')
