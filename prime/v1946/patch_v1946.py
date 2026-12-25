import random
S = '/home/user/prime/app/src/'
def rd(p): return open(S + p, encoding='utf8').read()
def wr(p, s): open(S + p, 'w', encoding='utf8').write(s)
def rep(s, a, b, n=1):
    c = s.count(a); assert c == n, (c, a[:120]); return s.replace(a, b)

# ───────── accounts.js: strong passwords (8+, A-Z, a-z, 0-9, symbol) for NEW / CHANGED passwords; login is unchanged
s = rd('lib/accounts.js')
s = rep(s, "  const pwOk = pw =>", "  const PW_MSG = 'Password needs 8+ characters with all 4: a capital letter (A-Z), a small letter (a-z), a number (0-9) and a symbol (like ! @ # $)';\n  const pwStrong = pw => typeof pw === 'string' && pw.length >= 8 && pw.length <= 100 && /[a-z]/.test(pw) && /[A-Z]/.test(pw) && /[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw);   /* v1.9.46 */\n  const pwOk = pw =>")
s = rep(s, "    if (!pwOk(pw)) return { error: 'Password must be 6 to 100 characters' };", "    if (!pwStrong(pw)) return { error: PW_MSG };", 2)
s = rep(s, "      if (!pwOk(pw)) throw new Error('Password must be 6 to 100 characters');", "      if (!pwStrong(pw)) throw new Error(PW_MSG);")
s = rep(s, "for (let i = 0; i < 8; i++) pw += A[r[i] % A.length]; }", "for (let i = 0; i < 8; i++) pw += A[r[i] % A.length]; const x = crypto.randomBytes(3); pw = 'ABCDEFGHJKMNPQRSTUVWXYZ'[x[0] % 23] + pw + (x[1] % 8 + 2) + '#@$%&*!?'[x[2] % 8]; }")
wr('lib/accounts.js', s)

# ───────── server.js: new stylish log-in / sign-up page
s = rd('server.js')
s = rep(s, "const LOCK_OPEN = new Set(['/privacy',", "const LOCK_OPEN = new Set(['/fonts/inter.woff2', '/fonts/orbitron.woff2', '/privacy',")
def ico(p, col='#a8925a'):
    svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='" + col + "' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>" + p + "</svg>"
    return 'url("data:image/svg+xml,' + svg.replace('<', '%3C').replace('>', '%3E').replace('#', '%23') + '")'
MAIL = ico("<rect x='2' y='4' width='20' height='16' rx='2'/><path d='m22 6-10 7L2 6'/>")
LOCK = ico("<rect x='3' y='11' width='18' height='11' rx='2'/><path d='M7 11V7a5 5 0 0 1 10 0v4'/>")
USER = ico("<circle cx='12' cy='8' r='4'/><path d='M4 21v-1a7 7 0 0 1 16 0v1'/>")
GLOBE = ico("<circle cx='12' cy='12' r='10'/><path d='M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20'/>")
KEY = ico("<circle cx='7.5' cy='15.5' r='4.5'/><path d='m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3'/>")
SHIELD = ico("<path d='M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'/><path d='m9 12 2 2 4-4'/>")
CHEV = ico("<path d='m6 9 6 6 6-6'/>", '#d4af37')
random.seed(7); cs = []; y = 60.0
for i in range(34):
    o = y; c = o + random.uniform(-9, 9); h = max(o, c) + random.uniform(1, 6); l = min(o, c) - random.uniform(1, 6); y = c
    col = '#27ed60' if c < o else '#ff4d4f'; x = 8 + i * 17
    cs.append(f"<line x1='{x+4}' y1='{l:.1f}' x2='{x+4}' y2='{h:.1f}' stroke='{col}' stroke-width='1.2'/><rect x='{x}' y='{min(o,c):.1f}' width='8' height='{max(abs(c-o),1.5):.1f}' fill='{col}' rx='1'/>")
CANDLES = "<svg class='bgc' viewBox='0 0 590 120' preserveAspectRatio='none' aria-hidden='true'>" + ''.join(cs) + "</svg>"
CSS = """<style>
@font-face{font-family:Inter;src:url(/fonts/inter.woff2) format('woff2');font-weight:100 900;font-display:swap}
@font-face{font-family:Orbitron;src:url(/fonts/orbitron.woff2) format('woff2');font-weight:400 900;font-display:swap}
*{box-sizing:border-box}html{background:#000}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:28px 14px 90px;background:#000;color:#e8e8e8;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;position:relative;overflow-x:hidden}
body:before{content:'';position:fixed;inset:0;pointer-events:none;background:radial-gradient(640px 420px at 50% -8%,rgba(212,175,55,.26),transparent 70%),radial-gradient(520px 420px at 105% 105%,rgba(59,158,255,.12),transparent 70%),radial-gradient(420px 360px at -10% 80%,rgba(212,175,55,.10),transparent 70%)}
body:after{content:'';position:fixed;inset:0;pointer-events:none;background-image:linear-gradient(rgba(212,175,55,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(212,175,55,.06) 1px,transparent 1px);background-size:34px 34px;-webkit-mask-image:radial-gradient(ellipse at 50% 40%,#000 25%,transparent 75%);mask-image:radial-gradient(ellipse at 50% 40%,#000 25%,transparent 75%)}
.bgc{position:fixed;left:0;right:0;bottom:0;width:100%;height:34vh;opacity:.13;pointer-events:none;z-index:0}
#f{position:relative;z-index:1;width:min(400px,100%);padding:26px 22px 20px;border-radius:22px;text-align:center;background:linear-gradient(180deg,rgba(20,18,12,.90),rgba(6,6,8,.94));-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 24px 70px rgba(0,0,0,.7),0 0 60px rgba(212,175,55,.08)}
#f:before{content:'';position:absolute;inset:0;border-radius:22px;padding:1.2px;background:linear-gradient(140deg,#f8dc85,#8a6210 35%,rgba(138,98,16,.15) 60%,#d4af37);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none}
#f.anim{animation:pop .35s ease}@keyframes pop{from{opacity:.55;transform:translateY(6px) scale(.99)}to{opacity:1;transform:none}}
.logo{width:74px;height:74px;margin:0 auto;border-radius:50%;padding:3px;background:conic-gradient(from 0deg,#f8dc85,#8a6210,#d4af37,#f8dc85);box-shadow:0 0 0 6px rgba(212,175,55,.08),0 0 34px rgba(212,175,55,.35);animation:glow 3.2s ease-in-out infinite}
.logo img{width:100%;height:100%;border-radius:50%;display:block;background:#000;object-fit:cover}
@keyframes glow{50%{box-shadow:0 0 0 9px rgba(212,175,55,.05),0 0 48px rgba(212,175,55,.5)}}
h1{font-family:Orbitron,Inter,sans-serif;font-size:21px;font-weight:800;letter-spacing:.14em;margin:14px 0 2px;background:linear-gradient(180deg,#fff3c4,#f6cc4c 45%,#b8901f);-webkit-background-clip:text;background-clip:text;color:transparent}
.by{font-size:11.5px;color:#8f8462;letter-spacing:.08em}
#tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:18px 0 12px;padding:4px;border-radius:13px;background:#0a0a0c;border:1px solid #2a2410}
#tabs button{border:0;background:transparent;color:#9b8b5a;font:700 14px Inter,sans-serif;padding:10px 6px;border-radius:10px;cursor:pointer;transition:all .2s}
#tabs button.on{background:linear-gradient(180deg,#f8dc85,#d4af37);color:#1a1300;box-shadow:0 4px 16px rgba(212,175,55,.35)}
#sub{margin:4px 0 14px;color:#a49a7e;font-size:13.5px;line-height:1.5}
#why{margin:0 0 12px;color:#ff9b9b;font-size:13px;line-height:1.45}#why:empty{display:none}
#perk{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:-4px 0 14px}
#perk span{font-size:11.5px;color:#e8d9ae;padding:5px 9px;border-radius:999px;background:rgba(212,175,55,.08);border:1px solid rgba(212,175,55,.25)}
.in{display:block;width:100%;padding:13px 14px 13px 42px;margin:0 0 10px;border-radius:12px;border:1px solid #2b2b30;background:#0a0a0c no-repeat 14px center/18px;color:#fff;font:500 16px Inter,sans-serif;outline:none;transition:border-color .2s,box-shadow .2s}
.in::placeholder{color:#6f6a5a}.in:focus{border-color:#d4af37;box-shadow:0 0 0 3px rgba(212,175,55,.18)}
#em{background-image:%MAIL%}#pw,#pw2{background-image:%LOCK%}#fn,#ln{background-image:%USER%}#rc{background-image:%SHIELD%;letter-spacing:.25em;text-align:center}#k{background-image:%KEY%}
#co{-webkit-appearance:none;appearance:none;background-image:%GLOBE%,%CHEV%;background-position:14px center,right 14px center;background-size:18px,16px;padding-right:38px}
#co option{background:#0a0a0c;color:#fff}
#tl,#db{padding-left:14px}#db{color-scheme:dark;min-height:50px}
#dc{flex:none;display:flex;align-items:center;padding:0 13px;margin-bottom:10px;border-radius:12px;border:1px solid #2b2b30;background:#12100a;color:#f6cc4c;font-weight:800;font-size:15px}
.lbl{color:#a49a7e;font-size:12px;margin:0 0 5px 3px;text-align:left}
#shw{display:flex;align-items:center;gap:7px;justify-content:flex-end;margin:-4px 2px 10px;color:#8f8462;font-size:12px;cursor:pointer}#shw input{accent-color:#d4af37;margin:0}
#pr{margin:-2px 0 12px;padding:10px 12px;border-radius:12px;background:#08080a;border:1px solid #232018;text-align:left}
#pr .t{font-size:12px;color:#a49a7e;display:flex;justify-content:space-between;align-items:center}
#pr .bar{height:5px;border-radius:9px;background:#1b1a16;margin:7px 0 8px;overflow:hidden}#pbar{height:100%;width:0;border-radius:9px;transition:width .25s,background .25s}
#pr .g{display:grid;grid-template-columns:1fr 1fr;gap:5px 10px}
#pr [data-r]{font-size:12px;color:#7d7766;display:flex;align-items:center;gap:6px}#pr [data-r]:before{content:'○';color:#4a463b;font-weight:700}
#pr [data-r].ok{color:#b8f5c8}#pr [data-r].ok:before{content:'✓';color:#27ed60}
#pfC{gap:9px;align-items:flex-start;text-align:left;margin:2px 0 6px;color:#a49a7e;font-size:12.5px;line-height:1.5}#pfC input{flex:none;width:18px;height:18px;margin:1px 0 0;accent-color:#d4af37}
a{color:#f6cc4c}
#go{position:relative;overflow:hidden;width:100%;margin-top:8px;padding:14px;border:0;border-radius:12px;background:linear-gradient(180deg,#f8dc85,#d4af37 55%,#b8901f);color:#1a1300;font:800 15px Inter,sans-serif;letter-spacing:.08em;cursor:pointer;box-shadow:0 10px 26px rgba(212,175,55,.32),inset 0 1px 0 rgba(255,255,255,.55)}
#go:after{content:'';position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.55),transparent);transform:skewX(-20deg);animation:shine 3.6s ease-in-out infinite}
@keyframes shine{0%,60%{left:-60%}100%{left:130%}}#go:active{transform:translateY(1px)}
#sg{width:100%;margin-top:10px;padding:12px;border-radius:12px;border:1px solid #3a3115;background:transparent;color:#e8c766;font:700 14px Inter,sans-serif;cursor:pointer}
#m{min-height:0;margin:12px 0 0;font-size:13px;line-height:1.45}#m:not(:empty){padding:10px 12px;border-radius:11px;background:rgba(255,255,255,.035);border:1px solid #2b2b30}
#ios{margin:14px 0 0;padding:10px 12px;border-radius:11px;background:#141005;border:1px solid #5a4a17;color:#e8d9ae;font-size:12.5px;line-height:1.45;text-align:left}
#fp{display:inline-block;margin-top:14px;color:#f6cc4c;font-size:13.5px;font-weight:700;text-decoration:none}
.trust{display:flex;justify-content:center;flex-wrap:wrap;gap:6px 12px;margin:16px 0 0;padding-top:14px;border-top:1px solid #1d1b14;color:#8f8462;font-size:11.5px}
.foot{margin-top:10px;color:#6f6a5a;font-size:11px;line-height:1.55}.foot a{color:#a8925a;text-decoration:none}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>"""
for k, v in {'%MAIL%': MAIL, '%LOCK%': LOCK, '%USER%': USER, '%SHIELD%': SHIELD, '%KEY%': KEY, '%GLOBE%': GLOBE, '%CHEV%': CHEV}.items(): CSS = CSS.replace(k, v)
FORM = """<body>""" + CANDLES + """
<form id="f" autocomplete="on">
<div class="logo"><img src="/icon-192.png" alt=""></div>
<h1>SENTINEL FX PRIME</h1><div class="by">by Greg Ballerz · GB_FX</div>
<div id="tabs"><button type="button" data-m="login" class="on">Log in</button><button type="button" data-m="signup">Sign up</button></div>
<p id="sub">Log in with your email and password.</p>
<p id="why">%%WHY%%</p>
<div id="perk" style="display:none"><span>📒 Free Forming preview</span><span>🤖 John AI helper</span><span>🔑 Code unlocks the rest</span></div>
<div id="pfA" style="display:none;gap:8px"><input id="fn" class="in" autocomplete="given-name" placeholder="First name" style="min-width:0"><input id="ln" class="in" autocomplete="family-name" placeholder="Last name" style="min-width:0"></div>
<input id="em" class="in" type="email" autocomplete="email" inputmode="email" placeholder="Email address">
<input id="rc" class="in" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6-digit code from the email" style="display:none">
<div id="pfB" style="display:none;text-align:left"><select id="co" class="in"></select><div style="display:flex;gap:8px"><span id="dc">+234</span><input id="tl" class="in" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="Phone number" style="min-width:0"></div><div class="lbl">Date of birth</div><input id="db" class="in" type="date"></div>
<input id="pw" class="in" type="password" autocomplete="current-password" placeholder="Password">
<label id="shw"><input id="shwc" type="checkbox"> Show password</label>
<input id="pw2" class="in" type="password" autocomplete="new-password" placeholder="Type the password again" style="display:none">
<div id="pr" style="display:none"><div class="t"><span>🔐 Strong password</span><span id="pn">0 / 5</span></div><div class="bar"><div id="pbar"></div></div><div class="g"><span data-r="0">8+ characters</span><span data-r="1">A–Z capital</span><span data-r="2">a–z small</span><span data-r="3">0–9 number</span><span data-r="4" style="grid-column:1/3">Symbol like ! @ # $ %</span></div></div>
<label id="pfC" style="display:none"><input id="tc" type="checkbox"><span>I am 18 or older and I agree to the <a href="/terms" target="_blank">Terms</a> and <a href="/privacy" target="_blank">Privacy Policy</a>.</span></label>
<input id="k" class="in" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="GB-XXXX-XXXX" style="display:none;text-align:center;letter-spacing:.08em;text-transform:uppercase">
<button id="go">LOG IN</button>
<button id="sg" type="button" style="display:none">Back to log in</button>
<p id="m"></p>
<p id="ios" style="display:none">📱 <b>iPhone:</b> install Prime first. Tap <b>Share ⬆</b> → <b>Add to Home Screen</b>, open Prime from the new icon and log in <b>there</b>. Need help? <a href="/download">Install guide</a></p>
<a id="fp" href="#">🔑 Forgot password?</a><a id="oc" href="#" style="display:none"></a>
<div class="trust"><span>🔒 Secure log-in</span><span>✉️ Email confirmed</span><span>📱 1 phone per account</span></div>
<div class="foot">Trading carries a high risk of loss. Signals are not financial advice.<br><a href="/terms" target="_blank">Terms</a> · <a href="/privacy" target="_blank">Privacy</a> · <a id="sw" href="#">Owner login</a></div>
</form>
"""
i = s.index('const LOCK_PAGE2 = `'); a = s.index('<meta name="theme-color" content="#05090f">', i); s = s[:a] + '<meta name="theme-color" content="#000000">' + s[a + len('<meta name="theme-color" content="#05090f">'):]
a = s.index('<link rel="icon" href="/icon-192.png"></head>', i); s = s[:a] + '<link rel="icon" href="/icon-192.png">' + CSS + '</head>' + s[a + len('<link rel="icon" href="/icon-192.png"></head>'):]
a = s.index('\n<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#05090f', i); b = s.index('</form>\n', a) + len('</form>\n')
s = s[:a] + '\n' + FORM + s[b:]
for bad in ['`', '${', '\\']: assert bad not in CSS + FORM, bad
HOOK = ("function rules(){const p=E('pw').value,t=[p.length>=8,/[A-Z]/.test(p),/[a-z]/.test(p),/[0-9]/.test(p),/[^A-Za-z0-9]/.test(p)],n=t.filter(Boolean).length;"
 "document.querySelectorAll('#pr [data-r]').forEach(e=>e.classList.toggle('ok',t[+e.dataset.r]));E('pbar').style.width=(n*20)+'%';E('pbar').style.background=n<3?'#ff4d4f':n<5?'#f6cc4c':'#27ed60';E('pn').textContent=n+' / 5';return n===5}\n"
 "E('pw').addEventListener('input',rules);E('shwc').onchange=()=>{const t=E('shwc').checked?'text':'password';E('pw').type=t;E('pw2').type=t};\n"
 "document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>setMode(b.dataset.m));\n"
 "function hook(x){const ac=x==='login'||x==='signup';E('tabs').style.display=ac?'':'none';document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.m===x));E('sg').style.display=ac?'none':'';E('perk').style.display=x==='signup'?'':'none';"
 "E('pr').style.display=(x==='signup'||x==='reset')?'':'none';E('shw').style.display=E('pw').style.display==='none'?'none':'';const c=E('f');c.classList.remove('anim');void c.offsetWidth;c.classList.add('anim');rules()}\n"
 "const _sm=setMode;setMode=function(x){_sm(x);hook(x)};\n")
for bad in ['`', '${', '\\']: assert bad not in HOOK, bad
s = rep(s, "E('fp').onclick=e=>{e.preventDefault();setMode('forgot')};", HOOK + "E('fp').onclick=e=>{e.preventDefault();setMode('forgot')};")
s = rep(s, "if(mode==='signup'&&pw!==E('pw2').value){", "if(mode==='signup'&&!rules()){m.style.color='#fca5a5';m.textContent='Make your password stronger: 8+ characters with a capital letter, a small letter, a number and a symbol';return}if(mode==='signup'&&pw!==E('pw2').value){")
s = rep(s, "let prof=null;if(mode==='signup'){prof=pv();", "let prof=null;if(mode==='signup'&&!rules()){m.style.color='#fca5a5';m.textContent='Make your password stronger: 8+ characters with a capital letter, a small letter, a number and a symbol';return}if(mode==='signup'){prof=pv();")
s = rep(s, "if(pw.length<6)return bad('Password must be at least 6 characters');", "if(!rules())return bad('Make your password stronger: 8+ characters with a capital letter, a small letter, a number and a symbol');")
s = rep(s, "const PRIME_BUILD = '1.9.45';", "const PRIME_BUILD = '1.9.46';")
wr('server.js', s)

# ───────── app.js: matching look for "Check your email" + "My details", reset prompt hint
s = rd('public/app.js')
GL = "background:linear-gradient(180deg,rgba(20,18,12,.95),rgba(6,6,8,.97));border:1px solid #8a6210;border-radius:20px;box-shadow:0 24px 70px rgba(0,0,0,.7),0 0 50px rgba(212,175,55,.12)"
s = rep(s, "o.style.cssText = 'position:fixed;inset:0;z-index:2147478000;background:#05090f;", "o.style.cssText = 'position:fixed;inset:0;z-index:2147478000;background:radial-gradient(640px 420px at 50% -8%,rgba(212,175,55,.24),transparent 70%),#000;")
s = rep(s, 'width:min(360px,92vw);background:#0b1520;border:1px solid #6b571d;border-radius:14px;padding:24px 20px;text-align:center', 'width:min(370px,92vw);' + GL + ';padding:26px 20px;text-align:center')
s = rep(s, '<h2 style="color:#f6cc4c;font-size:18px;margin:8px 0 6px;letter-spacing:.04em">CHECK YOUR EMAIL</h2>', '<h2 style="font-family:Orbitron,sans-serif;color:#f6cc4c;font-size:18px;margin:8px 0 6px;letter-spacing:.1em">CONFIRM YOUR EMAIL</h2>')
s = rep(s, "<br>Look in <b>Spam</b> too.</div>", "<br>Type it below to confirm your email. Look in <b>Spam</b> too.</div>")
s = rep(s, '<p id="vfM" style="min-height:18px;margin:10px 0 0;font-size:12.5px;color:#fca5a5"></p></div>`;', '<p id="vfM" style="min-height:18px;margin:10px 0 0;font-size:12.5px;color:#fca5a5"></p><div class="mut" style="font-size:11.5px;line-height:1.45">Wrong email? Tap Log out and sign up again with the right one.</div></div>`;')
s = rep(s, 'width:min(370px,94vw);background:#0b1520;border:1px solid #6b571d;border-radius:14px;padding:20px 18px;text-align:center;margin:auto', 'width:min(370px,94vw);' + GL + ';padding:22px 18px;text-align:center;margin:auto')
s = rep(s, "o.style.cssText = 'position:fixed;inset:0;z-index:2147477000;background:#05090fee;", "o.style.cssText = 'position:fixed;inset:0;z-index:2147477000;background:radial-gradient(640px 420px at 50% -8%,rgba(212,175,55,.2),transparent 70%),#000000f2;")
s = rep(s, "prompt('New password for ' + x.email + '\\n(leave empty = Prime makes one)', '')", "prompt('New password for ' + x.email + '\\n(8+ characters with A-Z, a-z, 0-9 and a symbol — or leave empty and Prime makes one)', '')")
s = rep(s, "const MINE = '1.9.45';", "const MINE = '1.9.46';")
wr('public/app.js', s)
s = rd('public/sw.js'); s = rep(s, "sentinel-fxprime-v1-9-45-details", "sentinel-fxprime-v1-9-46-style"); wr('public/sw.js', s)
print('v1.9.46 patched')
