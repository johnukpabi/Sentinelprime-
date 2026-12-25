# v1.9.52u — owner Nov 16 (screens 153231/153238): "Same thing they are showing" — Setups and Performance looked identical.
#   1) sw() toggled 'on' on EVERY button inside #pxSw (incl. the Setups|Performance buttons) → highlight flickered off. Now only the 2 page buttons.
#   2) Clear split: SETUPS = header + open trades / board / set-ups / forming / tools · PERFORMANCE = 📈 Results + 📊 Live record + closed trades + owner tests.
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a[:80],s.count(a)); return s.replace(a,b)
p='app/src/public/app.js'; s=open(p).read(); assert 'v1.9.52u' not in s and 'v1.9.52t' in s
s=rep(s,"      s.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.g === t));","      s.querySelectorAll(':scope > button').forEach(b => b.classList.toggle('on', b.dataset.g === t));   /* v1.9.52u: not the Setups|Performance buttons */")
s=rep(s,"function kind(c) { if (c.classList.contains('pxh') || c.classList.contains('pxRes')) return 'b'; if (c.classList.contains('dcbox')) return 'p';\n    var t = (c.textContent || '').trim().slice(0, 40); if (/^📊 LIVE RECORD/.test(t)) return 'b';",
        "function kind(c) { if (c.classList.contains('pxRes') || c.classList.contains('dcbox')) return 'p';   /* v1.9.52u: Setups = trades now · Performance = the numbers */\n    var t = (c.textContent || '').trim().slice(0, 40); if (/^📊 LIVE RECORD/.test(t)) return 'p';")
s=rep(s,"b = document.createElement('div'); b.className = 'exc pxRes pvB';","b = document.createElement('div'); b.className = 'exc pxRes pvP';")
open(p,'w').write(s); print('u ok')
