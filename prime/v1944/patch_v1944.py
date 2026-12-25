# Prime v1.9.44 — Brevo closed the owner's account (Nov 15) → emails now go through the owner's own Gmail (App password). Simple box in Owner → Members → 👤 Accounts.
import sys, shutil, re
R = '/home/user/prime/app/src/'
def rd(f): return open(R + f, encoding='utf-8').read()
def wr(f, s): open(R + f, 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1, f=''):
    c = s.count(a)
    if c != n: sys.exit('COUNT %s %d!=%d: %r' % (f, c, n, a[:100]))
    return s.replace(a, b)
shutil.copy('/home/user/prime/v1944/mailer.js', R + 'lib/mailer.js')
A = 'public/app.js'; a = rd(A)
i0 = a.find('  <details style="margin-top:10px" ${M.ready ? \'\' : \'open\'}><summary'); i1 = a.find('</details>', i0) + len('</details>')
assert i0 > 0 and i1 > i0
a = a[:i0] + """  <details style="margin-top:10px" ${M.ready ? '' : 'open'}><summary style="cursor:pointer;color:#5fd4ff;font-weight:700;font-size:13px">✉️ Email setup (your Gmail · free)${M.ready ? ` · ${M.sentToday}/500 today` : ''}</summary>
    <div class="mut" style="font-size:11.5px;line-height:1.55;margin-top:6px">1. Google account → Security → turn ON <b>2-Step Verification</b>.<br>2. Open <b>myaccount.google.com/apppasswords</b> → name it <b>Prime</b> → Create → copy the 16 letters.<br>3. Fill in below → Save → Send test.</div>
    ${inp('maUser', M.user, 'Your Gmail address', 'email')}${inp('maPass', '', M.passTail ? 'App password (saved ••••' + M.passTail + ')' : '16-letter App password', 'password')}${inp('maOwn', M.owner, 'Where to send sign-up alerts (empty = same Gmail)', 'email')}
    <div class="tg-row" style="margin-top:8px"><span>Email me on every sign-up</span><button class="sw ${M.notify ? 'on' : ''}" id="maNot"></button></div>
    <div style="display:flex;gap:8px;margin-top:8px"><button class="btn gold" id="maSave" style="flex:1">💾 Save</button><button class="btn" id="maTest" style="flex:1">📨 Send test</button></div>
    ${M.lastErr ? `<div style="color:#ff9b9b;font-size:11.5px;margin-top:6px">Last error: ${esc(M.lastErr)}</div>` : ''}${M.ready ? '' : '<div style="color:#f6cc4c;font-size:11.5px;margin-top:6px">Until email is set up, new accounts are NOT email-checked (they can still sign up and log in).</div>'}</details>""" + a[i1:]
a = rep(a, "  if (g('maSave')) g('maSave').onclick = () => run('mail', { mail: { key: g('maKey').value.trim() || undefined, from: g('maFrom').value.trim(), owner: g('maOwn').value.trim() } }, 'Email settings saved');\n  if (g('maTest')) g('maTest').onclick = () => run('mail', { mail: { key: g('maKey').value.trim() || undefined, from: g('maFrom').value.trim(), owner: g('maOwn').value.trim(), test: true } }, r => '📨 Test email sent to ' + (r.tested || 'you') + ' — check Spam too');",
  "  const mv = () => ({ user: g('maUser').value.trim(), pass: g('maPass').value.trim() || undefined, owner: g('maOwn').value.trim() });\n"
  "  if (g('maSave')) g('maSave').onclick = () => run('mail', { mail: mv() }, 'Email settings saved');\n"
  "  if (g('maTest')) g('maTest').onclick = () => { toast('📨 Sending…', 9000); run('mail', { mail: { ...mv(), test: true } }, r => '📨 Test email sent to ' + (r.tested || 'you') + ' — check Spam too'); };", f=A)
a = rep(a, "MINE = '1.9.43'", "MINE = '1.9.44'", f=A)
wr(A, a)
S = 'server.js'; t = rd(S); t = rep(t, "PRIME_BUILD = '1.9.43';", "PRIME_BUILD = '1.9.44';", f=S); wr(S, t)
W = 'public/sw.js'; w = rd(W); w = rep(w, 'sentinel-fxprime-v1-9-43-accounts', 'sentinel-fxprime-v1-9-44-gmail', f=W); wr(W, w)
print('v1.9.44 patched')
