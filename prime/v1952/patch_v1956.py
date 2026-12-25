# v1.9.56 🏆 SUPER 2.0 (🚀 MAX + 🛡 LOCK plans, live profit lock, outside tools Supertrend + RSI-2) — apply AFTER patch_v1955.py on a clean 53e.
import shutil
R = '/home/user/prime/app/src/'
def rep(path, a, b, n=1):
    s = open(R + path).read(); c = s.count(a)
    assert c == n, f'{path}: expected {n} got {c} for: {a[:90]}'
    open(R + path, 'w').write(s.replace(a, b))
shutil.copy('/home/user/prime/v1952/src56_super.js', R + 'lib/super.js')
S = 'server.js'
i0 = "  send: (k, s) => { try { const f = v => (+v).toFixed(s.dp), buy = s.d > 0, el = s.tier === 'ELITE';"
s = open(R + S).read(); a = s.index(i0); b = s.index("  ai: async s => {", a)
new = r"""  costOf: sym => { const a = BY[sym]; return a && a.sprPx != null && isFinite(a.sprPx) ? a.sprPx * 1.3 : 0; },
  send: (k, s, p) => { try { const f = v => (+v).toFixed(s.dp), buy = s.d > 0, el = s.tier === 'ELITE', nm = q => q.k === 'MAX' ? '🚀 MAX' : '🛡 LOCK';
    let title, body;
    if (k === 'signal') { title = `🏆 SUPER SIGNAL${el ? ' 👑' : ''} · ${buy ? '🟢 BUY' : '🔴 SELL'} ${s.sym} · ${s.plans.map(nm).join(' + ')}`;
      body = `🕒 Released ${watHM(s.at)} WAT · entry ${f(s.plans[0].entry)} (market now)\n` + s.plans.map(q => `${nm(q)}: ⛔ SL ${f(q.sl)} · 🎯 TP ${f(q.tp)} (${q.tpR}R) · stop moves into profit at +${q.lockAt}R`).join('\n') + `\nFrom ${s.src === 'F' ? '📒 Forming' : '💎 Plus'} Q${s.q} + every Super check passed. You get an alert when the stop is locked into profit.`; }
    else if (k === 'lock') { title = `🔒 SUPER ${nm(p)} ${s.sym}: stop moved into PROFIT`; body = `New stop ${f(p.sl)} (+${p.lockTo}R). Move your stop loss now — from here this trade keeps a small profit even if price turns.${p.k === 'MAX' ? ' From +1R the stop trails 1R behind the best price.' : ''}`; }
    else if (k === 'pclose') { title = `${p.R > 0 ? '✅' : '❌'} SUPER ${nm(p)} ${s.side} ${s.sym} · ${p.why} · ${p.R >= 0 ? '+' : ''}${(+p.R).toFixed(2)}R`; body = `Closed at ${f(p.exit)}. Every Super result is counted in the record.`; }
    else return;
    const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['super', 'alerts'])])];
    Push.sendTo({ super: true, go: 'super', tag: 'trophy', p: k === 'signal' ? 5 : 4, id: s.id + '-' + k + (p ? p.k : ''), sym: s.sym, title, body }, eps, owner.topic).catch(() => {}); say('SUPER', title, s.sym, k === 'pclose' && p.R <= 0 ? 'warn' : 'ok'); } catch (e) { console.error('[super push]', e.message); } },
"""
s = s[:a] + new + s[b:]; open(R + S, 'w').write(s)
rep(S, "setInterval(() => { try { SUPER.track(); } catch (e) { } }, 600e3).unref?.();", "setInterval(() => { try { SUPER.track(); } catch (e) { console.error('[super track]', e.message); } }, 60e3).unref?.();")
rep(S, "plans: ${(s.chk || []).concat", "plans: ${(s.chk || []).concat", 0)
rep(S, "A 🏆 SUPER SIGNAL just fired: ${s.side} ${s.sym} entry ${s.entry} SL ${s.sl} TP ${s.tp}", "A 🏆 SUPER SIGNAL just fired: ${s.side} ${s.sym} entry ${s.plans[0].entry} plans ${s.plans.map(q => q.k + ' SL ' + q.sl + ' TP ' + q.tp).join(' / ')}")
print('56 server ok')
# UI: replace the v1.9.55 dashboard block (appended at the end of app.js) with SUPER 2.0
A = R + 'public/app.js'; s = open(A).read(); m = '\n/* ───────── v1.9.55 🏆 SUPER SIGNAL'
assert s.count(m) == 1, 'ui marker'
s = s[:s.index(m)] + '\n' + open('/home/user/prime/v1952/src56_super_ui.js').read(); open(A, 'w').write(s); print('56 ui ok')
