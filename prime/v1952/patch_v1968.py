# v1.9.68 — 🛡 NINE AGENTS · ALL-IN-ONE: Super + PRIME X + PRIME X II combined into the Nine Agents section. Apply on a clean v1.9.67 tree.
B = '/home/user/prime/app/src/'
a = open(B + 'public/app.js', encoding='utf-8').read()
mk = '/* v1.9.67 🛡 NINE AGENTS · 🔒 STRICT SIGNALS'; assert a.count(mk) == 1
a = a[:a.index(mk)] + open('/home/user/prime/v1952/nine_ui3.js', encoding='utf-8').read()
x = "['nine', '🛡 NINE AGENTS'], "; assert a.count(x) == 1; a = a.replace(x, "['nine', '🛡 ALL-IN-ONE · Nine Agents'], ")
open(B + 'public/app.js', 'w', encoding='utf-8').write(a)
print('patched v1.9.68')
