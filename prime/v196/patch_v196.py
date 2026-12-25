# v1.9.6: hide manual Setup Builder fields in CRT desk (owner: "Hide them remove it from there")
import re,sys
B='/home/user/prime/app/src/'
def rep(p,a,b,n=1):
    s=open(B+p,encoding='utf-8').read(); c=s.count(a)
    assert c==n,(p,a[:60],c); s=s.replace(a,b); open(B+p,'w',encoding='utf-8').write(s)
P='public/crt/index.html'
s=open(B+P,encoding='utf-8').read()
a=s.index('          <div class="f-row">\n            <div class="field"><label>CRT High (CRH)</label>')
b=s.index('          <div class="f-row c3" style="margin-top:8px">')
assert a<b and b-a<3000
s=s[:a]+'          <div id="crtHid" style="display:none" aria-hidden="true">\n'+s[a:b]+'          </div>\n'+s[b:]
open(B+P,'w',encoding='utf-8').write(s)
# sw + iframe cache
import glob,subprocess
out=subprocess.run(['grep','-rl','v1-9-5-crtform',B],capture_output=True,text=True).stdout.split()
for f in out:
    t=open(f,encoding='utf-8').read().replace('v1-9-5-crtform','v1-9-6-crthide'); open(f,'w',encoding='utf-8').write(t)
out=subprocess.run(['grep','-rl','crt/index.html?v=195',B+'public'],capture_output=True,text=True).stdout.split()
for f in out:
    t=open(f,encoding='utf-8').read().replace('crt/index.html?v=195','crt/index.html?v=196'); open(f,'w',encoding='utf-8').write(t)
print('ok',out)
