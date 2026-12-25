// Pack /home/user/prime/app/src into one self-unpacking server.js (same format as the other Sentinel bundles).
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const SRC = '/home/user/prime/app/src', OUT = process.argv[2] || '/home/user/Sentinel_FX_Prime_server.js';
const BIN = /\.(png|jpe?g|apk|gif|webp|ico|mp3|mp4|woff2?|pdf|xlsx)$/i, FILES = {};
/* Production pack stays intentionally narrow. Eye of Ra / Candle DNA is an inactive, non-production research tree;
   it must never become live merely because it exists in the working source directory. Unit tests stay local too. */
const SKIP = rel => /(^|\/)eyeofra(?:\/|$)/.test(rel) || rel === 'public/eyeofra-map.js' || /\.test\.js$/i.test(rel);
(function walk(d) { for (const n of fs.readdirSync(d).sort()) { const f = path.join(d, n), rel = path.relative(SRC, f); if (SKIP(rel)) continue; if (fs.statSync(f).isDirectory()) { if (!['data', 'node_modules'].includes(n)) walk(f); } else FILES[rel] = BIN.test(n) ? { b64: fs.readFileSync(f).toString('base64') } : fs.readFileSync(f, 'utf8'); } })(SRC);
const gz = zlib.gzipSync(Buffer.from(JSON.stringify(FILES)), { level: 9 }).toString('base64');
const out = `// SENTINEL FX PRIME by Greg Ballerz (GB_FX) - 28 forex pairs + Gold & Silver, 4 strict agents (OANDA), single-file version for easy upload (phone friendly).
// The desk files are stored compressed below; on start they are unpacked into ./app and run. Nothing to install.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const FILES = JSON.parse(zlib.gunzipSync(Buffer.from('${gz}', 'base64')).toString('utf8'));
const dir = path.join(__dirname, 'app');
for (const [rel, body] of Object.entries(FILES)) {
  const f = path.join(dir, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, typeof body === 'string' ? body : Buffer.from(body.b64, 'base64'));
}
require(path.join(dir, 'server.js'));
`;
fs.writeFileSync(OUT, out); console.log('files', Object.keys(FILES).length, Object.keys(FILES).join(' '), '\nbytes', out.length);
