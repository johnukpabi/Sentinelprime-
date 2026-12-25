/* v2 · Sentinel FX Prime starter for free 24/7 hosts (SillyDev / Wispbyte). Plain Node, no npm needed.
   1) downloads the latest Prime from GitLab (keeps the old copy if the download fails)
   2) starts Prime on the host port (SERVER_PORT) with low memory
   3) starts a free Cloudflare https tunnel and saves the https address to tunnel-url.txt */
const fs = require('fs'), https = require('https'), path = require('path'), { spawn } = require('child_process');
const DIR = __dirname, PORT = process.env.SERVER_PORT || process.env.PORT || '8080';
const SRC = 'https://gitlab.com/gregballerz/sentinel-fx-prime/-/raw/main/server.js';
const CF = 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64';
try { fs.readFileSync(path.join(DIR, 'secrets.env'), 'utf8').split(/\r?\n/).forEach(l => { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2]; }); } catch (e) { }
function get(url, file, n = 0) { return new Promise((ok, no) => { https.get(url, { headers: { 'User-Agent': 'prime-start' } }, r => {
  if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && n < 6) { r.resume(); return get(new URL(r.headers.location, url).href, file, n + 1).then(ok, no); }
  if (r.statusCode !== 200) { r.resume(); return no(new Error('HTTP ' + r.statusCode)); }
  const t = file + '.part', w = fs.createWriteStream(t); r.pipe(w); w.on('finish', () => { w.close(() => { fs.renameSync(t, file); ok(); }); }); w.on('error', no); }).on('error', no); }); }
if (!process.env.NTFY_TOPIC) process.env.NTFY_TOPIC = 'prime-backup-standby-' + require('crypto').randomBytes(6).toString('hex'); /* backup = no public alerts */
const log = (...a) => console.log('[start]', new Date().toISOString().slice(11, 19), ...a);
function run(cmd, args, env, tag, onLine) { const p = spawn(cmd, args, { cwd: DIR, env: Object.assign({}, process.env, env) });
  const f = d => String(d).split('\n').forEach(l => { if (!l) return; if (onLine) onLine(l); if (tag !== 'cf' || /https:\/\/|ERR|error/i.test(l)) console.log('[' + tag + '] ' + l); });
  p.stdout.on('data', f); p.stderr.on('data', f); return p; }
(async () => {
  const prime = path.join(DIR, 'prime.js');
  try { await get(SRC, prime); log('Prime downloaded', fs.statSync(prime).size, 'bytes'); } catch (e) { log('download failed, using old copy:', e.message); }
  if (!fs.existsSync(prime)) { log('no prime.js - stop'); process.exit(1); }
  if (process.env.SPLIT === '1') { /* separate process (uses ~60 MB more) */
    const startPrime = () => { const p = run(process.execPath, ['--max-old-space-size=' + (process.env.HEAP_MB || 150), '--max-semi-space-size=2', '--optimize-for-size', 'prime.js'], { PORT, IP: '0.0.0.0' }, 'prime');
      p.on('exit', c => { log('Prime exited', c, '- restarting in 5s'); setTimeout(startPrime, 5000); }); };
    startPrime();
  } else { /* same process = lowest memory; if Prime crashes the host restarts the server */
    try { const v8 = require('v8'); ['--max-old-space-size=' + (process.env.HEAP_MB || 120), '--max-semi-space-size=2', '--optimize-for-size'].forEach(f => v8.setFlagsFromString(f)); } catch (e) { }
    process.env.PORT = PORT; process.env.IP = '0.0.0.0'; require(prime);
  }
  if (process.env.NO_TUNNEL === '1') return;
  await new Promise(r => setTimeout(r, (+process.env.TUNNEL_WAIT_S || 90) * 1000)); /* let Prime warm up first = lower memory peak */
  const cf = path.join(DIR, 'cloudflared');
  if (!fs.existsSync(cf)) { try { await get(CF, cf); fs.chmodSync(cf, 0o755); log('cloudflared downloaded'); } catch (e) { log('cloudflared download failed:', e.message); return; } }
  const startCf = () => { const args = process.env.CF_TUNNEL_TOKEN ? ['tunnel', '--no-autoupdate', '--protocol', 'http2', 'run', '--token', process.env.CF_TUNNEL_TOKEN] : ['tunnel', '--no-autoupdate', '--protocol', 'http2', '--url', 'http://127.0.0.1:' + PORT];
    const p = run(cf, args, {}, 'cf', l => { const m = l.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/); if (m) { fs.writeFileSync(path.join(DIR, 'tunnel-url.txt'), m[0] + '\n'); log('HTTPS ADDRESS:', m[0]); } });
    p.on('exit', c => { log('tunnel exited', c, '- restarting in 10s'); setTimeout(startCf, 10000); }); };
  startCf();
})();
setInterval(() => { const m = process.memoryUsage(); log('ok · memory', Math.round(m.rss / 1048576) + ' MB · up', Math.round(process.uptime() / 60) + ' min'); }, 600000).unref();
process.on('exit', c => log('STOPPED code', c, '· memory', Math.round(process.memoryUsage().rss / 1048576) + ' MB'));
