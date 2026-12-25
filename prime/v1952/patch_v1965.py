# v1.9.65 — 🛡 SENTINEL PRIVATE (Nine Agents, hybrid quant + AI) hosted inside Prime. Owner only, paper mode.
# The desk lives in app/src/sp/ with its own feeds, engine, AI, risk and checkpoint. Prime only: starts it, serves /private + /api/private (owner only), one owner button.
R = '/home/user/prime/app/src/'
def rep(f, a, b, n=1):
    p = R + f; s = open(p).read(); c = s.count(a)
    assert c == n, (f, c, a[:80]); open(p, 'w').write(s.replace(a, b))
rep('server.js', "const SUPER = require('./lib/super')({",
"/* v1.9.65 🛡 SENTINEL PRIVATE — the Nine Agents desk (hybrid quant + AI). Own folder ./sp, own data feeds (Binance/Bybit/OKX + Yahoo forex), own C++ engine, own AI, own risk + checkpoint. Reads nothing from Prime. */\n"
"let SP = null; try { SP = require('./sp/desk')({ dataDir: DATA, notify: (t, b) => { try { Push.sendOwner({ title: t, body: b, tag: 'shield', p: 4 }, owner.endpoints || [], owner.topic).catch(() => {}); } catch (e) { } }, log: m => console.log(m) }); if (process.env.SP_OFF !== '1') SP.start(); } catch (e) { console.error('[SP] not started', e.message); }\n"
"const SP_PAGE = () => { try { return fs.readFileSync(path.join(__dirname, 'sp', 'page.html')); } catch (e) { return 'Sentinel Private page missing'; } };\n"
"const SUPER = require('./lib/super')({")
rep('server.js', "    if (url.pathname === '/api/super') return",
"    if (url.pathname === '/private' || url.pathname === '/private/') { if (req.who !== 'owner') { res.writeHead(302, { Location: '/', 'Cache-Control': 'no-store' }); return res.end(); } res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }); return res.end(SP_PAGE()); }   // v1.9.65 🛡\n"
"    if (url.pathname === '/api/private') { if (req.who !== 'owner' || !SP) return send(res, 403, { error: 'Owner only', locked: 'private' }); if (req.method === 'POST') return send(res, 200, SP.cmd(await readBody(req))); return send(res, 200, SP.payload()); }   // v1.9.65 🛡 owner only\n"
"    if (url.pathname === '/api/super') return")
rep('public/app.js', """All your settings are in the Owner panel now: members, auto-trade, markets, signal settings, alerts and system.</div>""",
"""All your settings are in the Owner panel now: members, auto-trade, markets, signal settings, alerts and system.</div>
  <a href="/private" class="btn" style="display:block;width:100%;text-align:center;text-decoration:none;margin:-4px 0 16px;padding:13px;border-color:#0e5a43;color:#19e6a1;background:#06140f;font-weight:800;letter-spacing:.06em">🛡 SENTINEL PRIVATE · Nine Agents</a>""")
print('patched v1.9.65')
