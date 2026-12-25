# Prime v1.5 — ctrader.js: one module, many accounts (owner + members). Members use the owner's Open API app (shared creds).
def sub(p, old, new, cnt=1):
    t = open(p).read(); assert t.count(old) == cnt, (old[:80], t.count(old)); open(p, 'w').write(t.replace(old, new)); print('ok', old[:50].replace('\n', ' '))
C = '/home/user/prime/app/src/lib/ctrader.js'
sub(C, "function create({ dataDir, say = () => {},", "const STATES = new Map();   // v1.5: OAuth state -> account instance (owner or member)\nfunction create({ dataDir, file = 'ctrader.json', sharedCreds = null, member = false, say = () => {},")
sub(C, "const FILE = path.join(dataDir, 'ctrader.json');", "const FILE = path.join(dataDir, file);")
sub(C, "const configured = () => !!(S.creds && S.creds.clientId && S.creds.clientSecret);",
 "const creds = () => (member ? (sharedCreds && sharedCreds()) : S.creds) || null;\n  const configured = () => { const c = creds(); return !!(c && c.clientId && c.clientSecret); };")
sub(C, "if (!S.login || !configured() || !ownerKey) return null;", "if (member || !S.login || !configured() || !ownerKey) return null;")
sub(C, "if (S.login || typeof blob !== 'string'", "if (member || S.login || typeof blob !== 'string'")
sub(C, "if (!configured() || !S.login || R.connecting) return;", "if (R.dead || !configured() || !S.login || R.connecting) return;")
sub(C, "{ clientId: S.creds.clientId, clientSecret: S.creds.clientSecret }", "{ clientId: creds().clientId, clientSecret: creds().clientSecret }")
sub(C, "const state = crypto.randomBytes(16).toString('hex'); R.states.set(state, Date.now() + 15 * 60e3);", "const state = crypto.randomBytes(16).toString('hex'); STATES.set(state, { exp: Date.now() + 15 * 60e3, inst: API });\n    for (const [k, v] of STATES) if (v.exp < Date.now()) STATES.delete(k);")
sub(C, "client_id=${encodeURIComponent(S.creds.clientId)}", "client_id=${encodeURIComponent(creds().clientId)}")
sub(C, "const state = String(params.get('state') || ''), exp = state && R.states.get(state);", "const state = String(params.get('state') || ''), ent = state && STATES.get(state), exp = ent && ent.inst === API && ent.exp;")
sub(C, "R.states.delete(state);", "STATES.delete(state);")
sub(C, "client_id: S.creds.clientId, client_secret: S.creds.clientSecret });", "client_id: creds().clientId, client_secret: creds().clientSecret });")
sub(C, "clientIdTail: S.creds && S.creds.clientId ? String(S.creds.clientId).slice(-4) : ''", "clientIdTail: creds() && creds().clientId ? String(creds().clientId).slice(-4) : ''")
sub(C, "if (op === 'creds') {", "if (op === 'creds') {\n        if (member) throw new Error('not allowed');")
sub(C, "setInterval(() => { if (R.authed) loadAccount().catch(() => {}); }, 60e3).unref?.();", "R.t1 = setInterval(() => { if (R.authed) loadAccount().catch(() => {}); }, 60e3); R.t1.unref?.();")
sub(C, "  setInterval(async () => {   // v1.4.8", "  R.t2 = setInterval(async () => {   // v1.4.8")
sub(C, "  }, 5 * 60e3).unref?.();\n  if (S.login && configured()) setTimeout(connect, 1500);\n  return { ownerApi,",
 "  }, 5 * 60e3); R.t2.unref?.();\n  if (S.login && configured()) setTimeout(connect, member ? 3000 + Math.random() * 20000 : 1500);\n"
 "  const brief = () => ({ linked: !!S.login, connected: R.authed, on: !!S.cfg.on, env: S.accountEnv || null, open: openTrades().length });\n"
 "  function destroy(wipe) { R.dead = true; clearInterval(R.t1); clearInterval(R.t2); disconnectSocket(); if (wipe) { try { fs.unlinkSync(FILE); } catch {} } }\n"
 "  const API = { brief, destroy, ownerApi,")
sub(C, "_st: () => S, _r: () => R };\n}\nmodule.exports = { create, redirectUri };",
 "_st: () => S, _r: () => R };\n  return API;\n}\n"
 "// v1.5: one callback URL for every account — the OAuth state says which account asked\n"
 "async function routeCallback(params) { const e = STATES.get(String(params.get('state') || '')); if (!e || e.exp < Date.now()) throw new Error('this login link has expired — tap Connect cTrader again'); await e.inst.oauthCallback(params); return e.inst; }\n"
 "module.exports = { create, redirectUri, routeCallback };")
