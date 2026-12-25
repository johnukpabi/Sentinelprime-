# v2.3.44 ANUBIS LUX — same design, enhanced (John: "the same design already on Anubis, enhance it very well")
# Adds a CSS layer + tiny DOM extras. Logic untouched. Run once on prime/app/src.
import re, sys
P = '/home/user/prime/app/src/public/goat.js'
s = open(P).read()
assert 'lx-emb' not in s, 'already applied'

# 1) hero extras: god-rays, embers, floor glow, live pills
old = "'<div class=\"al-pt\"><img src=\"anubis.jpg\" alt=\"\"><div class=\"al-eye\"></div></div><div class=\"al-gz\"></div>' +"
assert s.count(old) == 1
new = ("'<div class=\"lx-ray\"></div><div class=\"lx-emb\">' + lxEmb() + '</div><div class=\"lx-floor\"></div>' +\n      " + old)
s = s.replace(old, new)

old = "'<div class=\"al-tt\"><h1>ANUBIS</h1><p>THE GOD KING · SEES ALL · 98%+ ONLY</p><div class=\"al-tk\"><i></i><span id=\"anbTk\"></span></div></div></div>';"
assert s.count(old) == 1
new = ("'<div class=\"al-tt\"><h1>ANUBIS</h1><p>THE GOD KING · SEES ALL · 98%+ ONLY</p><div class=\"al-tk\"><i></i><span id=\"anbTk\"></span></div>' +\n"
       "      '<div class=\"lx-pills\"><span><i class=\"c\"></i>EYE OPEN · 24/7</span><span><i class=\"g\"></i>EVERY CANDLE CLOSE</span><span><i class=\"v\"></i>LIVE PRICES</span></div></div></div>';")
s = s.replace(old, new)

# 2) HUD icons
old = "'</b><span>WATCHING</span></div>"
assert s.count(old) == 1
s = s.replace(old, "'</b><span>👁 WATCHING</span></div>")
old = "'</b><span>WON</span></div>"
assert s.count(old) == 1
s = s.replace(old, "'</b><span>✓ WON</span></div>")
old = "'</b><span>LOST</span></div></div>';"
assert s.count(old) == 1
s = s.replace(old, "'</b><span>✕ LOST</span></div></div>';")

# 3) helper + CSS layer + reveal-on-scroll, placed right after aliveTop's helpers
anchor = "  function watchingN() {"
assert s.count(anchor) == 1
helper = r"""  function lxEmb() { var h = ''; for (var i = 0; i < 18; i++) { var x = (i * 53 + 7) % 100, d = 7 + (i * 37 % 9), dl = -(i * 1.3 % 9), z = 2 + (i * 7 % 4); h += '<i style="left:' + x + '%;width:' + z + 'px;height:' + z + 'px;animation-duration:' + d + 's;animation-delay:' + dl.toFixed(1) + 's"></i>'; } return h; }
"""
s = s.replace(anchor, helper + anchor)

LUX = r"""
  /* ── v2.3.44 ANUBIS LUX: same design, every surface lifted ───────────────────────── */
  var LUX = [
    '@keyframes lxUp{0%{transform:translateY(0) scale(.6);opacity:0}12%{opacity:1}100%{transform:translateY(-470px) scale(1.15);opacity:0}}',
    '@keyframes lxRay{to{transform:translate(-50%,-50%) rotate(360deg)}}@keyframes lxBr{0%,100%{opacity:.55}50%{opacity:1}}@keyframes lxIn{from{opacity:0;transform:translateY(22px) scale(.985)}to{opacity:1;transform:none}}',
    '@keyframes lxMarch{to{background-position:40px 0,-40px 100%,0 -40px,100% 40px}}@keyframes lxGlow{0%,100%{box-shadow:0 0 0 1px rgba(242,201,76,.25),0 0 18px rgba(242,201,76,.12)}50%{box-shadow:0 0 0 1px rgba(242,201,76,.6),0 0 34px rgba(242,201,76,.32)}}',
    /* hero */
    '#goatPage.alv .al-hero{height:506px}',
    '#goatPage.alv .lx-ray{position:absolute;left:50%;top:174px;width:620px;height:620px;transform:translate(-50%,-50%);pointer-events:none;z-index:0;opacity:.5;background:repeating-conic-gradient(from 0deg,rgba(255,226,122,.16) 0deg 4deg,transparent 4deg 18deg);-webkit-mask:radial-gradient(circle,#000 18%,transparent 62%);mask:radial-gradient(circle,#000 18%,transparent 62%);animation:lxRay 90s linear infinite}',
    '#goatPage.alv .al-halo,#goatPage.alv .al-pt,#goatPage.alv .al-tt{z-index:2}#goatPage.alv .al-pt{position:absolute}#goatPage.alv .al-pt:after{content:"";position:absolute;inset:0;border-radius:50%;box-shadow:inset 0 0 40px rgba(0,0,0,.65)}',
    '#goatPage.alv .al-halo:before{content:"";position:absolute;inset:34px;border-radius:50%;background:radial-gradient(circle,rgba(242,201,76,.38),rgba(31,224,207,.14) 55%,transparent 70%);filter:blur(14px);animation:lxBr 4s ease-in-out infinite}',
    '#goatPage.alv .lx-emb{position:absolute;inset:0;pointer-events:none;z-index:3;overflow:hidden}#goatPage.alv .lx-emb i{position:absolute;bottom:-10px;border-radius:50%;background:radial-gradient(circle,#fff6d0,#f2c94c 45%,rgba(242,201,76,0) 72%);box-shadow:0 0 8px rgba(242,201,76,.9);animation:lxUp 9s linear infinite}',
    '#goatPage.alv .lx-emb i:nth-child(3n){background:radial-gradient(circle,#e6fffb,#1fe0cf 45%,transparent 72%);box-shadow:0 0 8px rgba(31,224,207,.9)}#goatPage.alv .lx-emb i:nth-child(5n){background:radial-gradient(circle,#f3e8ff,#a66bff 45%,transparent 72%);box-shadow:0 0 8px rgba(166,107,255,.9)}',
    '#goatPage.alv .lx-floor{position:absolute;left:8%;right:8%;bottom:6px;height:2px;z-index:2;background:linear-gradient(90deg,transparent,#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff,transparent);box-shadow:0 0 18px rgba(242,201,76,.7),0 -12px 40px rgba(31,224,207,.25)}',
    '#goatPage.alv .al-tt h1{filter:drop-shadow(0 4px 18px rgba(242,201,76,.35))}#goatPage.alv .al-tt p{color:#f2dc9b;text-shadow:0 0 12px rgba(242,201,76,.45)}',
    '#goatPage.alv .lx-pills{display:flex;justify-content:center;flex-wrap:wrap;gap:6px;margin:10px 8px 0}#goatPage.alv .lx-pills span{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:20px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);font:800 9px BarlowSC,sans-serif;letter-spacing:1.3px;color:#d7dcff}',
    '#goatPage.alv .lx-pills i{width:6px;height:6px;border-radius:50%;animation:anbBlink 1.8s infinite}#goatPage.alv .lx-pills i.c{background:#1fe0cf;box-shadow:0 0 8px #1fe0cf}#goatPage.alv .lx-pills i.g{background:#f2c94c;box-shadow:0 0 8px #f2c94c;animation-delay:.6s}#goatPage.alv .lx-pills i.v{background:#2bf07a;box-shadow:0 0 8px #2bf07a;animation-delay:1.2s}',
    /* HUD — each tile its own colour, glass + glow */
    '#goatPage.alv .al-hud div{padding:14px 4px 11px;border-radius:18px;border:1px solid transparent;background:linear-gradient(165deg,rgba(14,18,44,.92),rgba(5,7,20,.92)) padding-box,linear-gradient(160deg,var(--hc,#1fe0cf),rgba(255,255,255,.06) 60%) border-box;box-shadow:0 10px 26px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.08)}',
    '#goatPage.alv .al-hud div:nth-child(1){--hc:#1fe0cf}#goatPage.alv .al-hud div:nth-child(2){--hc:#2bf07a}#goatPage.alv .al-hud div:nth-child(3){--hc:#ff5a6e}',
    '#goatPage.alv .al-hud div:after{content:"";position:absolute;left:22%;right:22%;top:0;height:2px;border-radius:2px;background:var(--hc);box-shadow:0 0 12px var(--hc)}',
    '#goatPage.alv .al-hud b{font-size:26px;filter:drop-shadow(0 0 10px rgba(255,255,255,.12))}#goatPage.alv .al-hud span{display:block;margin-top:3px;color:#c9cff5}',
    /* section labels — gold, carved */
    '#goatPage.alv .alk{font:700 10.5px AnbCinzel,Georgia,serif;letter-spacing:3.4px;color:#f2dc9b;text-shadow:0 0 10px rgba(242,201,76,.35)}#goatPage.alv .alk:before{content:"✦";color:#f2c94c;font-size:10px;margin-right:2px}',
    '#goatPage.alv .alk:after{height:1px;background:linear-gradient(90deg,rgba(242,201,76,.75),rgba(31,224,207,.35) 50%,transparent)}',
    /* scales — glow under the strong pan */
    '#goatPage.alv .al-en:not(.rest){box-shadow:0 18px 40px rgba(242,201,76,.16),0 0 30px rgba(31,224,207,.12)}#goatPage.alv .al-en:not(.rest):after{content:"";position:absolute;left:15%;right:15%;bottom:-1px;height:2px;background:#f2c94c;box-shadow:0 0 16px #f2c94c;border-radius:2px}',
    /* style switch */
    '#goatPage.alv .al-seg{border:1px solid transparent;background:linear-gradient(rgba(8,10,26,.9),rgba(8,10,26,.9)) padding-box,linear-gradient(90deg,rgba(43,92,255,.5),rgba(31,224,207,.4),rgba(242,201,76,.5),rgba(166,107,255,.5)) border-box}',
    /* empty chart slots — marching gold edges + a weighed seal */
    '#goatPage.alv .gt-slot:not(.has){border:0;background:linear-gradient(90deg,rgba(242,201,76,.75) 50%,transparent 0) 0 0/20px 1.5px repeat-x,linear-gradient(90deg,rgba(31,224,207,.75) 50%,transparent 0) 0 100%/20px 1.5px repeat-x,linear-gradient(0deg,rgba(242,201,76,.75) 50%,transparent 0) 0 0/1.5px 20px repeat-y,linear-gradient(0deg,rgba(31,224,207,.75) 50%,transparent 0) 100% 0/1.5px 20px repeat-y,radial-gradient(80% 90% at 50% 50%,rgba(242,201,76,.07),rgba(4,8,20,.85) 70%);animation:lxMarch 2.2s linear infinite}',
    '#goatPage.alv .gt-slot:not(.has):before{content:"⚖";position:absolute;left:50%;top:50%;transform:translate(-50%,-62%);font-size:44px;color:rgba(242,201,76,.10);pointer-events:none}',
    '#goatPage.alv .gt-slot.nx{animation:lxMarch 1.1s linear infinite,lxGlow 1.8s ease-in-out infinite}#goatPage.alv .gt-slot.nx .pl{color:#ffe9a8;text-shadow:0 0 10px rgba(242,201,76,.8)}',
    '#goatPage.alv .gt-slot.has{box-shadow:0 0 0 1px rgba(43,240,122,.35),0 8px 24px rgba(0,0,0,.5),0 0 22px rgba(43,240,122,.18)}',
    /* weigh button — gold rim */
    '#goatPage.alv .gt-go{border:1.5px solid rgba(255,240,190,.75);text-shadow:0 1px 0 rgba(255,255,255,.35)}#goatPage.alv .gt-go:before{content:"☥";position:absolute;left:22px;top:50%;transform:translateY(-50%);font-size:20px;color:#05060e;opacity:.6}',
    /* verdict ring — living frame */
    '#goatPage.alv .gt-v.goat{border:0;background:linear-gradient(160deg,rgba(12,22,26,.96),rgba(5,8,20,.96));box-shadow:0 18px 50px rgba(43,240,122,.16),0 0 0 1px rgba(242,201,76,.18)}',
    '#goatPage.alv .gt-v.goat:before{content:"";position:absolute;inset:0;border-radius:20px;padding:1.6px;background:var(--JC);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:anbSpin 5s linear infinite;pointer-events:none}',
    '#goatPage.alv .gt-v.goat .gt-ring{filter:drop-shadow(0 0 14px rgba(43,240,122,.55))}',
    /* Anubis speaks — the sacred scroll */
    '#anbSpeak{box-shadow:0 22px 60px rgba(0,0,0,.55),0 0 40px rgba(242,201,76,.10)}#anbSpeak:after{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:linear-gradient(90deg,#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff);background-size:300%;animation:anbFlow 6s linear infinite}',
    '#anbSpeak .sp-hd{padding-bottom:10px;border-bottom:1px solid rgba(242,201,76,.18)}#anbSpeak q{text-shadow:0 0 18px rgba(255,233,168,.25)}',
    '#anbSpeak .sp-str{background:linear-gradient(90deg,rgba(242,201,76,.18),rgba(242,201,76,.04));border-color:rgba(242,201,76,.5);box-shadow:0 0 20px rgba(242,201,76,.12);font-weight:800;letter-spacing:.3px}',
    '#anbSpeak .sp-s{position:relative;margin-top:14px;padding:11px 12px 6px 14px;border-radius:14px;background:rgba(255,255,255,.028);border:1px solid rgba(255,255,255,.06)}#anbSpeak .sp-s:before{content:"";position:absolute;left:0;top:12px;bottom:12px;width:3px;border-radius:3px;background:var(--sc,#9aa1c9);box-shadow:0 0 10px var(--sc,#9aa1c9)}',
    '#anbSpeak .sp-s.sg{--sc:#1fe0cf}#anbSpeak .sp-s.sk{--sc:#2bf07a}#anbSpeak .sp-s.spw{--sc:#f2c94c}#anbSpeak .sp-s.sp{--sc:#a66bff}#anbSpeak .sp-s:not(.sg):not(.sk):not(.spw):not(.sp){--sc:#7cc4ff}',
    /* trade levels card */
    '#goatPage.alv .gt-lv span{border-radius:12px;box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 6px 16px rgba(0,0,0,.35)}#goatPage.alv .gt-lv span.g{box-shadow:0 0 0 1px rgba(43,240,122,.55),0 0 18px rgba(43,240,122,.22)}#goatPage.alv .gt-lv span.r{box-shadow:0 0 0 1px rgba(255,90,110,.5),0 0 18px rgba(255,90,110,.18)}',
    '#goatPage.alv .gt-lot b{font-size:34px;background:linear-gradient(90deg,#fff1b8,#f2c94c,#1fe0cf);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 12px rgba(242,201,76,.35))}',
    '#goatPage.alv .gt-use{box-shadow:0 10px 30px rgba(43,240,122,.3)}',
    /* timeline + watch rows */
    '#goatPage.alv .as-it{box-shadow:0 10px 28px rgba(0,0,0,.4)}#goatPage.alv .as-it.fire{box-shadow:0 0 0 1px rgba(242,201,76,.45),0 14px 34px rgba(242,201,76,.14)}',
    '#goatPage.alv .al-row{position:relative;margin-bottom:10px;padding:12px;border:1px solid rgba(255,255,255,.07)!important;border-radius:16px;background:linear-gradient(160deg,rgba(16,20,48,.75),rgba(6,8,22,.75))}#goatPage.alv .al-row:before{content:"";position:absolute;left:0;top:14px;bottom:14px;width:3px;border-radius:3px;background:#1fe0cf;box-shadow:0 0 10px #1fe0cf}',
    '#goatPage.alv .al-row:has(.al-th.amb){border-color:rgba(242,201,76,.35)!important;box-shadow:0 0 22px rgba(242,201,76,.12)}#goatPage.alv .al-row:has(.al-th.amb):before{background:#f2c94c;box-shadow:0 0 10px #f2c94c}',
    '#goatPage.alv .al-row:has(.al-th.grn){border-color:rgba(43,240,122,.35)!important}#goatPage.alv .al-row:has(.al-th.grn):before{background:#2bf07a;box-shadow:0 0 10px #2bf07a}#goatPage.alv .al-row:has(.al-th.off):before{background:#3a3f66;box-shadow:none}',
    /* cards rise in as you scroll */
    '#goatPage.alv .lx-rv{opacity:0}#goatPage.alv .lx-rv.lx-in{animation:lxIn .7s cubic-bezier(.2,.9,.25,1) both}',
    '@media (prefers-reduced-motion:reduce){#goatPage.alv .lx-emb,#goatPage.alv .lx-ray{display:none}#goatPage.alv .lx-rv{opacity:1}}'
  ];
  CSS += '\n' + LUX.join('\n');
  var lxIO = null;
  function lxReveal() {
    try {
      var g = document.getElementById('goatPage'); if (!g || !g.classList.contains('alv') || !('IntersectionObserver' in window)) return;
      if (!lxIO) lxIO = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('lx-in'); lxIO.unobserve(e.target); } }); }, { rootMargin: '0px 0px -40px 0px' });
      var H = window.innerHeight || 800;
      g.querySelectorAll('.gt-card,.gt-v,.al-row,.as-it,.as-hero,.al-sc,.gt-slots,.as-st,.as-mk').forEach(function (el) {
        if (el.__lx) return; el.__lx = 1;
        if (el.getBoundingClientRect().top > H) { el.classList.add('lx-rv'); lxIO.observe(el); }
      });
    } catch (e) { }
  }
  setInterval(lxReveal, 700);
"""
anchor2 = "  ALV.push('#goatPage .al-rd{"
assert s.count(anchor2) == 1
i = s.index(anchor2); j = s.index('\n', i); j = s.index('\n', j + 1)  # after the following CSS += line
s = s[:j + 1] + LUX + s[j + 1:]
open(P, 'w').write(s)
print('ok')
