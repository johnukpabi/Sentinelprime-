# v1.9.52s — owner Nov 16: "Make everything with prime x and xll views stylish premium". Display-only premium skin for PRIME X (gold) and
#   PRIME X II (cyan): glass panels with gradient hairline borders, glowing hero, Orbitron section titles, accent strip on set-up cards,
#   premium switch + Setups|Performance bar, pill fold rows with chevrons. No data, rule or trade change. Apply on v1952p + q + r.
p='app/src/public/app.js'; s=open(p).read(); assert 'v1.9.52s' not in s and 'v1.9.52r' in s
CSS = (
 "#txEdge{--pa:#d4af37;--pb:#f3d77a;--pl:rgba(212,175,55,.42);--pg:rgba(212,175,55,.18);--pk:#100d06}"
 "#txIsd{--pa:#22d3ee;--pb:#a5f3fc;--pl:rgba(34,211,238,.42);--pg:rgba(34,211,238,.16);--pk:#051215}"
 "#txEdge.card,#txIsd.card{background:transparent!important;border:0!important;box-shadow:none!important;padding:2px 2px 14px!important}"
 # hero
 "#txEdge .pxh,#txIsd .pxh{border-radius:24px!important;padding:18px 16px 16px!important;border:1px solid transparent!important;overflow:hidden;"
 "background:radial-gradient(130% 90% at 100% 0%,var(--pg),transparent 62%) padding-box,radial-gradient(90% 70% at 0% 100%,rgba(255,255,255,.035),transparent 60%) padding-box,linear-gradient(165deg,var(--pk),#060607 70%) padding-box,"
 "linear-gradient(135deg,var(--pb),rgba(255,255,255,.07) 32%,rgba(255,255,255,.03) 62%,var(--pa)) border-box!important;"
 "box-shadow:0 22px 44px rgba(0,0,0,.6),0 0 34px var(--pg)!important}"
 "#txEdge .pxh::after,#txIsd .pxh::after{content:'';position:absolute;left:22px;right:22px;top:0;height:1px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.7),transparent);pointer-events:none}"
 "#txEdge .pxt,#txIsd .pxt{font-size:25px!important;letter-spacing:1.2px!important;text-shadow:0 0 22px var(--pl)}"
 "#txEdge .pxpro,#txIsd .pxpro{animation:pxGlow 2.6s ease-in-out infinite}"
 "@keyframes pxGlow{50%{box-shadow:0 0 18px var(--pa),0 0 4px var(--pb)}}"
 "#txEdge .pxs,#txIsd .pxs{font-size:12.8px!important;line-height:1.55!important;color:#d9d6cc!important}"
 "#txIsd .pxs{color:#cfe6ea!important}"
 "#txEdge .pxk,#txIsd .pxk{gap:8px!important}"
 "#txEdge .pxk div,#txIsd .pxk div,#txEdge .kp div,#txIsd .kp div{border-radius:15px!important;border:1px solid rgba(255,255,255,.08)!important;"
 "background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.012))!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 6px 16px rgba(0,0,0,.35);padding:10px 4px!important}"
 "#txEdge .pxk b,#txIsd .pxk b,#txEdge .kp b,#txIsd .kp b{font-family:Orbitron,Inter,sans-serif!important;font-weight:900!important;letter-spacing:.5px}"
 "#txEdge .pxk b,#txIsd .pxk b{color:var(--pb)!important;text-shadow:0 0 12px var(--pg)}"
 # panels
 "#txEdge .exc,#txIsd .exc,#txIsd .ic{border-radius:22px!important;padding:15px 14px!important;margin:16px 0!important;border:1px solid transparent!important;"
 "background:linear-gradient(180deg,#101014,#08080a) padding-box,linear-gradient(160deg,var(--pl),rgba(255,255,255,.06) 38%,rgba(255,255,255,.03) 70%,var(--pg)) border-box!important;"
 "box-shadow:0 14px 32px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.04)!important}"
 "#txEdge .exc>h4,#txIsd .exc>h4,#txIsd .ic>h4{font:800 12.5px/1.35 Orbitron,Inter,sans-serif!important;letter-spacing:1.1px!important;text-transform:uppercase;color:var(--pb)!important;"
 "text-shadow:0 0 14px var(--pg);margin:0 0 10px!important;padding-bottom:10px;border-bottom:1px solid transparent;"
 "border-image:linear-gradient(90deg,var(--pl),rgba(255,255,255,.04) 70%,transparent) 1}"
 "#txEdge .sm.mut,#txIsd .sm.mut,#txEdge .exc>.mut,#txIsd .exc>.mut{color:#9d9da8!important;line-height:1.55!important}"
 # set-up cards
 "#txEdge .tr,#txIsd .tr,#txIsd .sig,#txIsd .z{position:relative;overflow:hidden;border-radius:17px!important;border:1px solid rgba(255,255,255,.075)!important;border-style:solid!important;"
 "background:linear-gradient(180deg,#131318,#0b0b0e)!important;padding:12px 12px 12px 16px!important;margin:10px 0!important;box-shadow:0 8px 20px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.04)!important}"
 "#txEdge .tr::before,#txIsd .tr::before,#txIsd .sig::before{content:'';position:absolute;left:0;top:12px;bottom:12px;width:3px;border-radius:0 3px 3px 0;background:linear-gradient(180deg,var(--pb),var(--pa));box-shadow:0 0 12px var(--pa)}"
 "#txEdge .tr.fm::before,#txIsd .tr.fm::before{opacity:.5}"
 "#txEdge .tr.open,#txIsd .tr.open,#txIsd .tr.ok{border-color:var(--pl)!important;box-shadow:0 0 0 1px var(--pg),0 12px 28px rgba(0,0,0,.5),0 0 22px var(--pg)!important}"
 # folds
 "#txEdge details.ownx>summary,#txIsd details.ownx>summary{display:flex!important;align-items:center;justify-content:flex-start;flex-wrap:nowrap;gap:6px;padding:14px 15px!important;border-radius:18px!important;"
 "border:1px solid rgba(255,255,255,.085)!important;background:linear-gradient(180deg,#121216,#0a0a0c)!important;box-shadow:0 8px 20px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.04);color:var(--pb)!important;font-weight:800!important}"
 "#txEdge details.ownx>summary::-webkit-details-marker,#txIsd details.ownx>summary::-webkit-details-marker{display:none}"
 "#txEdge details.ownx>summary::before,#txIsd details.ownx>summary::before{content:none!important}"
 "#txEdge details.ownx>summary::after,#txIsd details.ownx>summary::after{content:'\\203A';flex:none;margin-left:auto;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font:700 20px/1 system-ui,sans-serif;"
 "color:var(--pa);background:rgba(255,255,255,.05);border:1px solid var(--pg);transition:transform .2s}"
 "#txEdge details.ownx[open]>summary::after,#txIsd details.ownx[open]>summary::after{transform:rotate(90deg)}"
 "#txEdge details.ownx[open]>summary,#txIsd details.ownx[open]>summary{border-color:var(--pl)!important}"
 "#txIsd details.ownx.gold>summary{color:#f3d77a!important;border-color:rgba(212,175,55,.35)!important}"
 # switch + seg
 "#pxSw{gap:8px!important;margin:2px 0 6px!important}"
 "#pxSw>button{border-radius:18px!important;padding:13px 6px!important;font:800 13px/1 Orbitron,Inter,sans-serif!important;letter-spacing:.8px;border:1px solid rgba(255,255,255,.09)!important;"
 "background:linear-gradient(180deg,#121216,#09090b)!important;color:#8f8f9a!important;box-shadow:0 6px 16px rgba(0,0,0,.4)}"
 "#pxSw>button.on.px1{color:#fff3c4!important;border-color:rgba(243,215,122,.75)!important;background:radial-gradient(120% 120% at 50% 0%,rgba(212,175,55,.35),transparent 65%),linear-gradient(180deg,#231b07,#0c0a04)!important;box-shadow:0 0 22px rgba(212,175,55,.35),inset 0 1px 0 rgba(255,255,255,.12)!important}"
 "#pxSw>button.on.px2{color:#e0fdff!important;border-color:rgba(103,232,249,.75)!important;background:radial-gradient(120% 120% at 50% 0%,rgba(34,211,238,.32),transparent 65%),linear-gradient(180deg,#062328,#04090b)!important;box-shadow:0 0 22px rgba(34,211,238,.32),inset 0 1px 0 rgba(255,255,255,.12)!important}"
 "#pxSeg{margin-top:6px!important;padding:5px!important;border-radius:18px!important;border:1px solid rgba(255,255,255,.08)!important;background:linear-gradient(180deg,rgba(20,20,25,.92),rgba(10,10,12,.92))!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.05),0 8px 18px rgba(0,0,0,.4)}"
 "#pxSeg button{border-radius:14px!important;padding:12px 4px!important;font:700 14px/1 system-ui,-apple-system,Inter,sans-serif!important;color:#a9adb8!important;box-shadow:none!important}"
 "#pxSeg button.on{color:#140f02!important;background:linear-gradient(135deg,#fff1b8,#e3c25a 45%,#b48a22)!important;box-shadow:0 0 18px rgba(212,175,55,.45)!important}"
 "#pxSw:has(.px2.on) #pxSeg button.on{color:#021317!important;background:linear-gradient(135deg,#cffafe,#22d3ee 50%,#0e7490)!important;box-shadow:0 0 18px rgba(34,211,238,.45)!important}"
)
s += "\n/* v1.9.52s 💎 premium skin · PRIME X (gold) + PRIME X II (cyan) — display only */\n(function () { var c = document.createElement('style'); c.id = 'pxPrem'; c.textContent = " + repr(CSS).replace("\\\\203A","\\\\203A") + "; (document.head || document.documentElement).appendChild(c); })();\n"
open(p,'w').write(s); print('s ok')
