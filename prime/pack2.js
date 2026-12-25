// Repack app/src into a COPY of the live prime.js — keeps the other agent's launcher (history pack etc.), swaps only the FILES blob.
// node pack2.js <base prime.js> <out.js>
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const SRC = '/home/user/prime/app/src', [BASE, OUT] = process.argv.slice(2);
const BIN = /\.(png|jpe?g|apk|gif|webp|ico|mp3|mp4|woff2?|pdf|xlsx)$/i, FILES = {};
(function walk(d) { for (const n of fs.readdirSync(d).sort()) { const f = path.join(d, n), rel = path.relative(SRC, f); if (fs.statSync(f).isDirectory()) { if (!['data', 'node_modules'].includes(n)) walk(f); } else FILES[rel] = BIN.test(n) ? { b64: fs.readFileSync(f).toString('base64') } : fs.readFileSync(f, 'utf8'); } })(SRC);
const b = fs.readFileSync(BASE, 'utf8'), m = b.match(/const FILES = JSON\.parse\(zlib\.gunzipSync\(Buffer\.from\('([^']+)'/); if (!m) throw new Error('FILES blob not found');
const gz = zlib.gzipSync(Buffer.from(JSON.stringify(FILES)), { level: 9 }).toString('base64');
const out = b.slice(0, m.index) + m[0].replace(m[1], gz) + b.slice(m.index + m[0].length);
fs.writeFileSync(OUT, out); console.log('files', Object.keys(FILES).length, 'bytes', out.length);
