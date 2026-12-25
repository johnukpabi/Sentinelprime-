# v1.9.69 ⚡ LITE MODE for free backup hosts (Wispbyte / SillyDev = Pterodactyl: SERVER_PORT / P_SERVER_UUID set). alwaysdata unchanged.
R='/home/user/prime/app/src/'
def rep(p,a,b,n=1):
    s=open(R+p).read(); c=s.count(a); assert c==n,(p,a[:60],c); s=s.replace(a,b); open(R+p,'w').write(s)
rep('server.js',"const http = require('http'), fs = require('fs'), path = require('path');\n",
"const http = require('http'), fs = require('fs'), path = require('path');\n"
"const PRIME_LITE = process.env.PRIME_LITE === '1' || (process.env.PRIME_LITE !== '0' && !!(process.env.P_SERVER_UUID || process.env.SERVER_PORT));   /* v1.9.69 free backup host (Wispbyte / SillyDev): keep CPU low */\n"
"if (PRIME_LITE) { process.env.PRIME_LITE = '1'; if (process.env.SP_OFF == null) process.env.SP_OFF = '1'; console.log('[LITE] free backup host: light mode on (slower price polls, slower live rotation, Nine Agents desk runs on the main host only)'); }\n")
rep('server.js',"  if ((tickN = (tickN + 1) % 3) !== 0) return;","  if ((tickN = (tickN + 1) % (PRIME_LITE ? 9 : 3)) !== 0) return;   // v1.9.69 LITE: one batch every 45 s")
rep('server.js',"setInterval(() => { try { SUPER.boardStep(); } catch (e) { } }, 20e3)","setInterval(() => { try { SUPER.boardStep(); } catch (e) { } }, PRIME_LITE ? 60e3 : 20e3)")
rep('lib/feeds.js',"  loop(pollOKX, 8000);   /* v1.9.53b light mode (was 3 s) */\n  loop(pollYahoo, 12000);   /* v1.9.53b light mode (was 6 s) */\n  loop(pollOanda, 5000);",
"  const LT = process.env.PRIME_LITE === '1';   /* v1.9.69 free backup host: slower polls */\n  loop(pollOKX, LT ? 30000 : 8000);   /* v1.9.53b light mode (was 3 s) */\n  loop(pollYahoo, LT ? 45000 : 12000);   /* v1.9.53b light mode (was 6 s) */\n  loop(pollOanda, LT ? 20000 : 5000);")
# C++ scanner: rebuild only when the source really changed (was: every restart, because unpacking rewrites the file = new date)
rep('sp/engine.js',"    try { if (fs.existsSync(out) && fs.statSync(out).mtimeMs > fs.statSync(src).mtimeMs) { BIN = out; mode = 'cpp'; why = 'C++ engine ready'; return res(mode); } } catch (e) { }\n    execFile('g++', ['-O2', '-std=c++17', '-o', out, src], { timeout: 120000 }, err => {\n      if (err) { mode = 'js'; why = 'no C++ compiler on this server — same maths in JavaScript'; }\n      else { BIN = out; mode = 'cpp'; why = 'C++ engine compiled'; }",
"    let h = ''; try { h = require('crypto').createHash('md5').update(fs.readFileSync(src)).digest('hex'); if (fs.existsSync(out) && fs.readFileSync(out + '.md5', 'utf8') === h) { BIN = out; mode = 'cpp'; why = 'C++ engine ready'; return res(mode); } } catch (e) { }   /* v1.9.69 no rebuild on every restart */\n    execFile('nice', ['-n', '19', 'g++', '-O2', '-std=c++17', '-o', out, src], { timeout: 180000 }, err => {\n      if (err) { mode = 'js'; why = 'no C++ compiler on this server — same maths in JavaScript'; }\n      else { BIN = out; mode = 'cpp'; why = 'C++ engine compiled'; try { fs.writeFileSync(out + '.md5', h); } catch (e) { } }")
print('lite patched')
# LITE: closed-bar scan every 15 min (backup host only) and a gentle boot (2 markets at a time instead of 6)
rep('server.js',"  const boundary = Math.floor((Date.now() - 4000) / F.TF.m5) * F.TF.m5;","  const STEP = PRIME_LITE ? 3 * F.TF.m5 : F.TF.m5, boundary = Math.floor((Date.now() - 4000) / STEP) * STEP;   // v1.9.69 LITE: full scan every 15 min")
rep('server.js',"  await pool(order, 6, async a => {","  await pool(order, PRIME_LITE ? 2 : 6, async a => { if (PRIME_LITE) await new Promise(r => setTimeout(r, 400));")
print('lite boot/scan patched')
# LITE: skip the boot-time 3-day history replay (owner-only BT seed records; the main host still does it)
rep('server.js',"st.btDone = true; const n = historyTest(st, P);","st.btDone = true; const n = PRIME_LITE ? 0 : historyTest(st, P);")
print('lite history skip patched')
