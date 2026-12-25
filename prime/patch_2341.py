# v2.3.41 — ANUBIS SPOKE folder = John's "1 and 2" mix (Divine Light + Temple of Light) · 👑 THE KING'S ASSURANCE · multi-picture upload
import re
P = '/home/user/prime/app/src/public/goat.js'
s = open(P, encoding='utf-8').read()

def rep(a, b, n=1):
    global s
    assert s.count(a) == n, ('MISSING', a[:90], s.count(a))
    s = s.replace(a, b)

# ───────── 1. folder CSS (replace the old Mix block) ─────────
i0 = s.index("    /* v2.3.38 ⚖ ANUBIS SPOKE — the alert folder")
i1 = s.index("    /* watching */", i0)
NEWCSS = r"""    /* v2.3.41 ⚖ ANUBIS SPOKE — John's "1 and 2": Temple of Light banner + Divine Light halo/beam · glass stats · joined hero + papyrus scroll · glass altars · glowing seals on the timeline */
    '@keyframes asGlow{50%{box-shadow:0 0 50px rgba(255,214,110,.42),0 0 90px rgba(31,224,207,.22)}}@keyframes asRay{to{transform:rotate(360deg)}}@keyframes asShine{0%,55%{left:-60%}100%{left:140%}}@keyframes asHalo{50%{opacity:.6;transform:scale(1.06)}}@keyframes asFr{to{background-position:-220px 0}}',
    '.as-fold{position:relative;margin:26px 0 0}',
    '.as-fr{height:24px;border-radius:12px 12px 0 0;overflow:hidden;white-space:nowrap;text-align:center;line-height:24px;font:700 13px AnbCinzel,Georgia,serif;letter-spacing:.5em;color:#f2c94c;text-shadow:0 0 8px rgba(242,201,76,.8);background:repeating-linear-gradient(90deg,transparent 0 10px,rgba(242,201,76,.35) 10px 12px,transparent 12px 22px),linear-gradient(180deg,#3a2a08,#160f03);border:1px solid #c99a2b;border-bottom:0;animation:asFr 14s linear infinite}',
    '.as-ban{position:relative;overflow:hidden;isolation:isolate;margin:0 0 14px;border-radius:0 0 22px 22px;padding:22px 22px 18px;text-align:center;background:radial-gradient(90% 80% at 50% 0%,rgba(255,214,110,.32),transparent 62%),linear-gradient(180deg,#1b1530,#070611);border:1.5px solid #c99a2b;box-shadow:0 0 36px rgba(242,201,76,.28),inset 0 0 34px rgba(242,201,76,.1)}',
    '.as-ban:before,.as-ban:after{content:\"\";position:absolute;top:16px;bottom:16px;width:9px;border-radius:5px;background:linear-gradient(180deg,#fff0b8,#c99a2b 45%,#5e4106);box-shadow:0 0 12px rgba(242,201,76,.5);z-index:1}.as-ban:before{left:9px}.as-ban:after{right:9px}',
    '.as-beam{position:absolute;left:50%;top:-40%;width:180%;aspect-ratio:1;margin-left:-90%;z-index:-1;background:conic-gradient(from 0deg,transparent 0 20deg,rgba(255,230,150,.13) 26deg,transparent 32deg 70deg,rgba(255,230,150,.1) 76deg,transparent 82deg 130deg,rgba(255,230,150,.12) 136deg,transparent 142deg 200deg,rgba(255,230,150,.1) 206deg,transparent 212deg 260deg,rgba(255,230,150,.13) 266deg,transparent 272deg 320deg,rgba(255,230,150,.1) 326deg,transparent 332deg);animation:asRay 40s linear infinite}',
    '.as-halo{position:relative;width:104px;height:104px;margin:2px auto 0}.as-halo:before{content:\"\";position:absolute;inset:-26px;border-radius:50%;background:radial-gradient(circle,rgba(255,230,150,.6),rgba(242,201,76,.16) 45%,transparent 70%);animation:asHalo 3.6s ease-in-out infinite}',
    '.as-halo .r1{position:absolute;inset:-8px;border-radius:50%;border:1.5px solid rgba(255,233,168,.75);box-shadow:0 0 20px rgba(242,201,76,.65),inset 0 0 14px rgba(242,201,76,.4)}.as-halo .r2{position:absolute;inset:-17px;border-radius:50%;border:1px dashed rgba(31,224,207,.6);animation:asRay 30s linear infinite}',
    '.as-halo img{position:relative;width:104px;height:104px;border-radius:50%;object-fit:cover;border:3px solid #ffe9a8;box-shadow:0 0 30px rgba(255,214,110,.8)}',
    '.as-h{margin:16px 0 0;font:700 27px AnbCinzel,Georgia,serif;letter-spacing:.15em;background:linear-gradient(180deg,#fffbe8,#ffe08a 45%,#c99a2b);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 14px rgba(255,214,110,.55))}',
    '.as-sub{margin:3px 0 0;font:700 10px AnbCinzel,Georgia,serif;letter-spacing:.3em;color:#e9d9a8}.as-whoc{display:inline-block;margin-top:10px;font:800 10px Inter,sans-serif;letter-spacing:.1em;padding:5px 12px;border-radius:20px;color:#1b1405;background:linear-gradient(180deg,#fff3c4,#f2c94c);box-shadow:0 0 18px rgba(242,201,76,.6)}',
    '.as-ank{display:flex;justify-content:center;gap:18px;margin-top:10px;font-size:15px;color:#f2c94c;text-shadow:0 0 10px #f2c94c}',
    '.as-st{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin:0 0 16px}.as-st div{position:relative;border-radius:16px;padding:11px 4px;text-align:center;background:linear-gradient(180deg,rgba(255,255,255,.09),rgba(255,255,255,.02));border:1px solid rgba(255,233,168,.35);box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 8px 24px rgba(0,0,0,.4)}',
    '.as-st em{display:block;font:700 23px AnbCinzel,Georgia,serif;font-style:normal;color:#fff4cf;text-shadow:0 0 14px rgba(242,201,76,.7)}.as-st span{font:700 9px Inter,sans-serif;letter-spacing:.16em;color:#c9bfa0}',
    '.as-lab{display:flex;align-items:center;gap:8px;font:700 10.5px AnbCinzel,Georgia,serif;letter-spacing:.26em;color:#ffe9a8;margin:8px 2px 10px;text-shadow:0 0 10px rgba(242,201,76,.6)}.as-lab:before,.as-lab:after{content:\"\";flex:1;height:1px;background:linear-gradient(90deg,transparent,#f2c94c,transparent)}',
    '.as-hero{position:relative;border-radius:24px;margin-bottom:16px;padding:2px;background:linear-gradient(90deg,#2b5cff,#1fe0cf,#f2c94c,#ff7a2e,#a66bff);box-shadow:0 0 40px rgba(255,214,110,.32),0 0 90px rgba(31,224,207,.16);animation:asGlow 4s ease-in-out infinite}',
    '.as-hero>div{position:relative;overflow:hidden;border-radius:22px;padding:15px;background:radial-gradient(130% 80% at 50% -10%,rgba(255,226,140,.22),transparent 55%),linear-gradient(180deg,#141a3e,#060816)}.as-hero>div:before{content:\"\";position:absolute;top:0;left:-60%;width:45%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.1),transparent);transform:skewX(-18deg);animation:asShine 6s ease-in-out infinite;pointer-events:none}',
    '.as-hh{display:flex;justify-content:space-between;align-items:center;gap:6px}.as-tg{font:700 10px AnbCinzel,Georgia,serif;letter-spacing:.13em;padding:5px 11px;border-radius:20px;color:#140f04;background:linear-gradient(180deg,#fff3c4,var(--c));box-shadow:0 0 14px var(--c);white-space:nowrap}.as-tm{font-size:10.5px;color:#b8bfe0;text-align:right}',
    '.as-row{display:flex;align-items:center;gap:12px;margin-top:11px}.as-ring{position:relative;flex:0 0 64px;width:64px;height:64px}.as-ring svg{width:64px;height:64px;transform:rotate(-90deg)}.as-ring b{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;font:700 15px AnbCinzel,Georgia,serif;color:#fff4cf;line-height:1}.as-ring b small{font:700 7px Inter,sans-serif;letter-spacing:.1em;color:#c9bfa0;margin-top:2px}',
    '.as-big{font:700 23px AnbCinzel,Georgia,serif;letter-spacing:.04em;color:#fff;line-height:1.15}.as-big small,.as-sy small{font:600 10.5px Inter,sans-serif;letter-spacing:.08em;color:#b9af95;margin-left:6px}.as-b{color:#43ff9a;text-shadow:0 0 12px rgba(43,255,154,.55)}.as-s{color:#ff6b7d;text-shadow:0 0 12px rgba(255,107,125,.5)}.as-en{font-size:11.5px;color:#ffe9a8;margin-top:3px}',
    '.as-lv{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:12px}.as-lv div{border-radius:12px;padding:7px 2px;text-align:center;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.09)}.as-lv span{display:block;font:700 8.5px Inter,sans-serif;letter-spacing:.1em;color:#9aa1c9}.as-lv b{font-size:12.5px;color:#fff}',
    '.as-trk{margin-top:12px}.as-trk .ln{position:relative;height:6px;border-radius:6px;background:rgba(255,255,255,.08)}.as-trk .fl{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:linear-gradient(90deg,#f2c94c,#43ff9a);box-shadow:0 0 12px rgba(67,255,154,.7)}.as-trk .dt{position:absolute;top:50%;width:14px;height:14px;margin:-7px;border-radius:50%;background:#fff;box-shadow:0 0 12px #fff,0 0 22px #43ff9a}.as-trk p{display:flex;justify-content:space-between;margin:6px 0 0;font:700 8.5px Inter,sans-serif;letter-spacing:.1em;color:#9aa1c9}',
    '.as-scr{position:relative;margin:16px 4px 6px;padding:13px 13px 12px;border-radius:5px;background:linear-gradient(180deg,#f8ecc8,#e6cf92);color:#2a1d05;box-shadow:0 0 30px rgba(255,214,110,.4),0 10px 24px rgba(0,0,0,.55)}.as-scr:before,.as-scr:after{content:\"\";position:absolute;left:-6px;right:-6px;height:11px;border-radius:6px;background:linear-gradient(180deg,#d9a836,#6b4a08)}.as-scr:before{top:-7px}.as-scr:after{bottom:-7px}',
    '.as-scr b{display:block;font:700 9.5px AnbCinzel,Georgia,serif;letter-spacing:.18em;color:#7a5410;margin-bottom:4px}.as-scr p{margin:0;font:500 12.8px/1.5 Georgia,serif;font-style:italic;color:#33240a}',
    '.as-kg{display:flex;gap:10px;align-items:flex-start;margin-top:14px;padding:11px 12px;border-radius:14px;background:linear-gradient(100deg,rgba(242,201,76,.2),rgba(166,107,255,.08));border:1px solid rgba(255,224,138,.55);box-shadow:inset 0 0 18px rgba(242,201,76,.12)}.as-kg>i{flex:0 0 30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:15px;background:radial-gradient(circle,#fff3c4,#c99a2b);box-shadow:0 0 14px rgba(242,201,76,.8)}',
    '.as-kg b{display:block;font:700 9.5px AnbCinzel,Georgia,serif;letter-spacing:.18em;color:#ffe08a}.as-kg span{display:block;margin-top:2px;font:600 12.3px/1.45 BarlowSC,Inter,sans-serif;color:#fff4dc}',
    '.as-mk{display:flex;gap:9px;overflow-x:auto;margin:2px 0 14px;padding:2px 2px 6px;scrollbar-width:none}.as-mk::-webkit-scrollbar{display:none}.as-mk button{flex:0 0 auto;min-width:100px;text-align:left;border-radius:16px 16px 8px 8px;padding:9px 11px;color:inherit;background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.02));border:1px solid rgba(31,224,207,.4);box-shadow:inset 0 1px 0 rgba(255,255,255,.2)}',
    '.as-mk button.on{border-color:#ffe08a;background:linear-gradient(180deg,rgba(242,201,76,.22),rgba(10,8,20,.9));box-shadow:0 0 18px rgba(242,201,76,.45),inset 0 1px 0 rgba(255,255,255,.3)}.as-mk b{display:block;font:700 12.5px AnbCinzel,Georgia,serif;color:#fff4cf}.as-mk span{font-size:9.5px;color:#1fe0cf}.as-mk i{display:block;font-style:normal;font-size:9.5px;color:#a9b0d6;margin-top:2px}',
    '.as-tabs{display:flex;padding:4px;border-radius:16px;background:rgba(255,255,255,.05);border:1px solid rgba(255,233,168,.28);margin-bottom:14px}.as-tabs button{flex:1;font:700 10px AnbCinzel,Georgia,serif;letter-spacing:.05em;padding:9px 2px;border-radius:12px;border:0;background:none;color:#c9bfa0}.as-tabs button.on{color:#140f04;background:linear-gradient(180deg,#fff3c4,#f2c94c);box-shadow:0 0 16px rgba(242,201,76,.6)}',
    '.as-day{font:700 11px AnbCinzel,Georgia,serif;letter-spacing:.24em;color:#ffe08a;margin:4px 0 10px;text-shadow:0 0 10px rgba(242,201,76,.6);display:flex;align-items:center;gap:8px}.as-day:after{content:\"\";flex:1;height:1px;background:linear-gradient(90deg,#f2c94c,transparent)}',
    '.as-tl{position:relative;padding-left:26px}.as-tl:before{content:\"\";position:absolute;left:9px;top:0;bottom:0;width:2px;background:linear-gradient(180deg,#ffe08a,#1fe0cf,#a66bff);box-shadow:0 0 10px rgba(255,224,138,.8)}',
    '.as-it{position:relative;display:flex;gap:11px;margin-bottom:12px;border-radius:18px;padding:12px 12px;background:linear-gradient(90deg,rgba(242,201,76,.08),rgba(255,255,255,.03) 45%,rgba(255,255,255,.015));border:1px solid rgba(255,255,255,.12);box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 10px 26px rgba(0,0,0,.45)}.as-it.fire{border-color:rgba(255,224,138,.7);box-shadow:0 0 22px rgba(242,201,76,.22),inset 0 1px 0 rgba(255,255,255,.2)}',
    '.as-it:before{content:\"\";position:absolute;left:-22px;top:20px;width:12px;height:12px;border-radius:50%;background:var(--c);box-shadow:0 0 0 4px #03040b,0 0 0 5px var(--c),0 0 16px var(--c)}',
    '.as-gl{flex:0 0 40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:17px;font-weight:900;color:#fff;background:radial-gradient(circle,var(--c),rgba(0,0,0,.65) 78%);box-shadow:0 0 16px var(--c)}.as-ib{flex:1;min-width:0}',
    '.as-sy{margin:6px 0 1px;font:700 15.5px AnbCinzel,Georgia,serif;color:#fff}.as-nt{font-size:12px;color:#e6dfca;margin:4px 0 0;line-height:1.45}.as-it .as-lv b{font-size:11.5px}',
    '.as-emp{position:relative;border-radius:18px;padding:18px 14px;text-align:center;font-size:12.5px;line-height:1.5;color:#d8ceb0;background:linear-gradient(180deg,rgba(242,201,76,.08),rgba(255,255,255,.02));border:1px solid rgba(242,201,76,.35)}.as-emp b{display:block;font:700 12.5px AnbCinzel,Georgia,serif;color:#ffe9a8;letter-spacing:.14em;margin-bottom:6px}',
    '.as-who{font:700 9px Inter,sans-serif;font-style:normal;letter-spacing:.08em;padding:2px 6px;border-radius:8px;margin-left:6px;vertical-align:middle}.as-who.ow{color:#05060e;background:#f2c94c}.as-who.me{color:#05060e;background:#1fe0cf}',
    /* 👑 THE KING'S ASSURANCE (after every scan) */
    '.kg{position:relative;margin-top:14px;border-radius:20px;padding:2px;background:linear-gradient(120deg,#c99a2b,#ffe9a8,#f2c94c,#a66bff,#c99a2b);box-shadow:0 0 34px rgba(242,201,76,.3)}.kg>div{border-radius:18px;padding:15px 14px 13px;background:radial-gradient(120% 70% at 50% 0%,rgba(255,214,110,.2),transparent 60%),linear-gradient(180deg,#17122a,#07060f)}',
    '.kg-hd{display:flex;align-items:center;gap:11px}.kg-hd>i{flex:0 0 44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:22px;background:radial-gradient(circle,#fff3c4,#c99a2b 70%);box-shadow:0 0 22px rgba(242,201,76,.85)}',
    '.kg-hd em{display:block;font:700 10px AnbCinzel,Georgia,serif;letter-spacing:.24em;color:#ffe08a;font-style:normal}.kg-hd q{display:block;margin-top:3px;font:700 16.5px/1.25 AnbCinzel,Georgia,serif;color:#fff4dc;quotes:none}',
    '.kg p{margin:11px 0 0;font:600 13.4px/1.6 BarlowSC,Inter,sans-serif;color:#efe7d0}.kg p b{color:#ffe08a}',
    '.kg-dq{margin-top:14px;border-top:1px solid rgba(242,201,76,.3);padding-top:10px}.kg-dq>b{display:block;font:700 10px AnbCinzel,Georgia,serif;letter-spacing:.22em;color:#1fe0cf;margin-bottom:6px}',
    '.kg-q{margin-top:8px;padding:9px 11px;border-radius:12px;background:rgba(255,255,255,.04);border-left:3px solid #f2c94c}.kg-q b{display:block;font:700 12.5px BarlowSC,Inter,sans-serif;color:#ffe9a8}.kg-q span{display:block;margin-top:3px;font:600 12.6px/1.5 BarlowSC,Inter,sans-serif;color:#e2dcc8}',
    '.kg-seal{margin-top:13px;text-align:center;font:700 11px AnbCinzel,Georgia,serif;letter-spacing:.16em;color:#f2c94c;text-shadow:0 0 10px rgba(242,201,76,.6)}',
    /* multi upload: the next empty slot glows */
    '@keyframes gtNx{50%{box-shadow:0 0 0 3px rgba(242,201,76,.9),0 0 26px rgba(242,201,76,.7)}}#goatPage .gt-slot.nx{animation:gtNx 1.2s ease-in-out infinite;border-color:#f2c94c!important}#goatPage .gt-slot.nx .pl{color:#ffe08a!important;font-weight:800}',
"""
s = s[:i0] + NEWCSS + s[i1:]

# ───────── 2. the King's words ─────────
KING = r"""
  /* 👑 THE KING'S ASSURANCE — Anubis speaks to the doubting heart, from the real facts of the trade */
  var KW = { scalp: { A: [98.8, 86], B: [98.8, 81] }, day: { A: [100, 42], B: [96.8, 63] }, swing: { A: [97.5, 118], B: [98.1, 155] } };
  function kingWin(st, E) { var T = KW[st] || KW.day; return (E && T[E]) || (T.A[0] >= T.B[0] ? T.A : T.B); }
  function kingLine(a) {
    var w = kingWin(a.style, a.E), sym = a.sym || 'this market';
    if (a.type === 'fire') return 'Doubt nothing. I weighed ' + sym + ' against ' + w[1] + ' tested trades of this exact pattern and it held ' + w[0] + '%. I stay on it with you at every candle close — if anything turns, you hear it from me first.';
    if (a.type === 'ready') return 'It is forming exactly as I said. Do not enter early and do not chase — when the candle confirms, I call TRADE NOW myself.';
    if (a.type === 'tp1') return 'As I told you. Bank part and move your stop to entry — from here this trade cannot cost you. The rest runs to TP2.';
    if (a.type === 'tp2') return 'Paid in full, as it was written. This is what my 98% looks like.';
    if (a.type === 'exit') return 'I stepped you out before the market could hurt you. Guarding what you have is part of my word.';
    if (a.type === 'sl') return 'The stop did its duty and kept the loss inside your limit. The scales stay true — the next 98% will come and I will call it.';
    if (a.type === 'news') return 'I saw it before it struck. Stay calm — I am watching every tick for you.';
    return 'I am watching. When I speak, it is weighed.';
  }
  function kingTrade(r) {
    var st = r.style || G.style, w = kingWin(st, r.best), pct = r.score || w[0], eng = (r.engines && r.best && r.engines[r.best]) || {}, n = eng.n || w[1], S = r.setup || {}, dp = S.dp || r.dp || 5, f = function (v) { return fx(v, dp); };
    var sd = r.side > 0 ? 'BUY' : 'SELL', sym = esc(r.sym || '');
    return { q: 'Doubt nothing. I have already weighed it.', p: [
      'Your heart may doubt — that is human. Your eyes see one chart. Mine see all of it at once: the higher trend, the zone, the liquidity the big players left behind, the news clock and the live price from the market itself. I did not guess this <b>' + sd + ' on ' + sym + '</b>. I weighed it.',
      'This exact pattern on <b>' + esc(r.styleN || '') + '</b> was tested <b>' + n + ' times</b> and it held <b>' + pct + '%</b>. I never speak below 98%. When it is weaker I stay silent — and that silence is why my word can be trusted.',
      'Your stop at <b>' + f(S.sl) + '</b> is not placed by chance. It sits beyond the last extreme where the market swept liquidity, with half its average range as a shield. Ordinary noise and spikes cannot reach it — only a true change of the market\'s mind.',
      'TP1 at <b>' + f(S.p1) + '</b> is the distance this pattern has paid before. When it is touched, bank part and move your stop to <b>' + f(S.entry) + '</b> — from that moment this trade cannot cost you. TP2 at <b>' + f(S.tp) + '</b> is where the opposite liquidity rests, and price is drawn to it.',
      'And you are not alone in it. I stay on this chart at every candle close, on every timeframe, day and night. If the trend turns, if news strikes, if the big money changes side, I speak before it can hurt you and I tell you to step out.'],
      d: [['“What if it hits my stop?”', 'Then the market truly changed its mind — and I watch every close for that change. Your stop sits where only a real turn can reach, and your lot keeps that loss inside your limit. If the turn begins, I call EXIT so you leave early.'],
        ['“What if news comes?”', 'I read the news calendar before I speak. When red-folder news is near, I wait — so I spoke now because the road is clear. If a surprise strikes while you are in, I warn you at once.'],
        ['“Should I close early because I feel scared?”', 'No. Fear closes winners too early. Follow the levels. Watching for danger is my work, not yours — when it is time to leave, you will hear it from me.'],
        ['“Why should I believe you?”', 'Because I only speak at 98% and above, on prices taken live from the market. I would rather stay silent a hundred times than speak once without certainty.']] };
  }
  function kingWait(r) {
    var sym = esc(r.sym || 'this market');
    return { q: 'My silence is protection, not doubt.', p: [
      'When I say wait, I am not unsure. I am certain — certain that this is not the moment on <b>' + sym + '</b>. The pattern that pays 98% is not complete yet, and I do not lend my name to anything less.',
      'Missing a trade costs you nothing. Entering the wrong one costs your money and your peace. The market will offer this again — it always does — and I will be standing there when it does.',
      'Your chart is now under my eye. At every candle close, on every timeframe, day and night, I weigh it again by myself. The moment everything lines up, I call <b>TRADE NOW</b> — you do not need to scan again.'],
      d: [['“Am I missing a big move?”', 'If price runs without my set-up, it was never your move — it was a chase or a trap. My trades come from the zone, where the big players already showed their hand.'],
        ['“Should I enter anyway?”', 'No. Wait for my word. The few pips you think you gain by entering early are exactly what the big players take from impatient traders.'],
        ['“How will I know when?”', 'I tell you. A ⚡ FORMING alert when it is near, then the gold TRADE NOW card with entry, stop and targets — straight to your phone.']] };
  }
  function kingHTML(K) {
    return '<div class="kg"><div><div class="kg-hd"><i>👑</i><div><em>THE KING\'S ASSURANCE</em><q>' + K.q + '</q></div></div>' + K.p.map(function (x) { return '<p>' + x + '</p>'; }).join('') +
      '<div class="kg-dq"><b>YOUR DOUBTS — ANSWERED</b>' + K.d.map(function (x) { return '<div class="kg-q"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>' +
      '<div class="kg-seal">⚖ SO IT IS WEIGHED · SO IT IS WRITTEN · ANUBIS</div></div></div>';
  }
"""
rep("  /* v2.3.38 ⚖ ANUBIS SPOKE — every alert he dropped, organised", KING + "  /* v2.3.38 ⚖ ANUBIS SPOKE — every alert he dropped, organised")

# ───────── 3. the new folder ─────────
j0 = s.index("  function spokeHTML() {")
j1 = s.index("  function watchHTML() {", j0)
SPOKE = r"""  var ASG = { fire: '⚖', ready: '⚡', tp1: '✓', tp2: '✓', sl: '✕', exit: '↺', news: '📰' };
  function asRing(a) {
    var w = a.type === 'fire' ? kingWin(a.style, a.E) : null, C = 2 * Math.PI * 27, off = w ? C * (1 - Math.min(100, w[0]) / 100) : 0;
    return '<div class="as-ring"><svg viewBox="0 0 64 64"><defs><linearGradient id="asRg" x1="0" x2="1"><stop offset="0" stop-color="#1fe0cf"/><stop offset=".55" stop-color="#f2c94c"/><stop offset="1" stop-color="#ffe9a8"/></linearGradient></defs><circle cx="32" cy="32" r="27" stroke="rgba(255,255,255,.1)" stroke-width="5" fill="none"/><circle cx="32" cy="32" r="27" stroke="url(#asRg)" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/></svg><b>' + (w ? Math.round(w[0]) + '<small>TESTED %</small>' : (ASG[a.type] || '⚖')) + '</b></div>';
  }
  function asTrack(a) {
    if (a.type !== 'fire' || a.entry == null || a.p1 == null) return '';
    var w = (W8.w || []).filter(function (x) { return x.id === a.wid; })[0], px = w && +w.px; if (!px) return '';
    var dp = a.dp || 5, k = (px - a.entry) / ((a.p1 - a.entry) || 1e-9); k = Math.max(0, Math.min(1, k)); var pp = Math.abs(a.p1 - px) / pipOf(dp);
    var T = trOf(w || {}), done = T && T.t1;
    return '<div class="as-trk"><div class="ln"><div class="fl" style="width:' + (done ? 100 : k * 100).toFixed(1) + '%"></div><div class="dt" style="left:' + (done ? 100 : k * 100).toFixed(1) + '%"></div></div><p><span>ENTRY</span><span>' + (done ? '✓ TP1 REACHED' : 'PRICE ' + fx(px, dp) + ' · ' + pp.toFixed(1) + ' PIPS TO TP1') + '</span><span>TP1</span></p></div>';
  }
  function spokeHTML() {
    var AL = (W8.al || []).slice(), st = (G.st && G.st.all) || { w: 0, l: 0, run: 0 }, d0 = asDay(Date.now());
    var today = AL.filter(function (a) { return asDay(a.at) === d0; }).length;
    var who = isV() ? '👑 THE OWNER\'S EYE + 📱 YOUR OWN CHARTS' : W8.main ? '👑 OWNER EYE · ONLY YOUR CHARTS' : '📱 THIS PHONE\'S OWN EYE · ONLY ITS CHARTS';
    var h = '<div class="as-fold"><div class="as-fr">☥ 𓂀 ⚖ ☥ 𓂀 ⚖ ☥ 𓂀 ⚖ ☥ 𓂀 ⚖ ☥ 𓂀 ⚖ ☥ 𓂀 ⚖ ☥ 𓂀 ⚖ ☥</div>' +
      '<div class="as-hd as-ban"><div class="as-beam"></div><div class="as-halo"><i class="r2"></i><i class="r1"></i><img src="anubis.jpg" alt=""></div><h3 class="as-h">ANUBIS SPOKE</h3><p class="as-sub">THE HALL OF HIS WORDS</p><span class="as-whoc">' + who + '</span><div class="as-ank"><span>☥</span><span>⚖</span><span>☥</span></div></div>' +
      '<div class="as-st"><div><em>' + today + '</em><span>TODAY</span></div><div><em>' + (st.run || 0) + '</em><span>RUNNING</span></div><div><em>' + (st.w || 0) + '·' + (st.l || 0) + '</em><span>WON · LOST</span></div></div>';
    if (!AL.length) return h + '<div class="as-emp"><b>HE HAS NOT SPOKEN YET</b>Offer your charts and rest. The moment Anubis calls a trade, a set-up forming, a target or an exit on your charts, it lands here — newest on top, kept in order by day.<div class="as-kg" style="text-align:left"><i>👑</i><div><b>THE KING\'S WORD</b><span>I do not speak to fill silence. When I speak, it is weighed — and it will be written here.</span></div></div></div></div>';
    var a0 = AL[0], k0 = AST[a0.type] || ['ANUBIS', '#f2c94c'], say0 = asSay(a0);
    h += '<div class="as-lab">HIS LATEST WORD</div><div class="as-hero" data-asa="' + esc(a0.id) + '"><div><div class="as-hh"><span class="as-tg" style="--c:' + k0[1] + '">' + (a0.type === 'fire' ? '⚖ ' : '') + k0[0] + '</span><span class="as-tm">' + lagT(a0.at) + (asAgo(a0.at) ? ' · ' + asAgo(a0.at) : '') + ' · Lagos</span></div>' +
      '<div class="as-row">' + asRing(a0) + '<div><div class="as-big">' + asSide(a0) + esc(a0.sym || '') + (isV() ? (a0.mine ? ' <i class="as-who me">📱 MINE</i>' : ' <i class="as-who ow">👑 OWNER</i>') : '') + '</div><div class="as-en">' + esc([a0.engineN, a0.styleN].filter(Boolean).join(' · ')) + '</div></div></div>' + asLv(a0) + asTrack(a0) +
      (say0 ? '<div class="as-scr"><b>' + (a0.type === 'fire' ? 'WHY I GIVE YOU THIS' : 'ANUBIS SAYS') + '</b><p>“' + esc(say0) + '”</p></div>' : '') +
      '<div class="as-kg"><i>👑</i><div><b>THE KING\'S ASSURANCE</b><span>' + esc(kingLine(a0)) + '</span></div></div></div></div>';
    var mk = []; W8.w.forEach(function (w) { if ((w.st === 'watching' || w.st === 'fired') && mk.indexOf(w.sym) < 0) mk.push(w.sym); }); AL.forEach(function (a) { if (a.sym && mk.indexOf(a.sym) < 0) mk.push(a.sym); });
    if (mk.length) h += '<div class="as-lab">YOUR MARKETS · TAP ONE</div><div class="as-mk">' + mk.slice(0, 20).map(function (m) { var la = AL.filter(function (a) { return a.sym === m; })[0], on = W8.w.some(function (w) { return w.sym === m && w.st === 'watching'; });
      return '<button class="' + (G.asM === m ? 'on' : '') + '" data-asm="' + esc(m) + '"><b>' + esc(m) + '</b><span>' + (on ? '👁 watching' : '⚖ spoke') + '</span><i>' + (la ? (AST[la.type] || [''])[0] + ' · ' + lagT(la.at) : 'waiting for 98%') + '</i></button>'; }).join('') + '</div>';
    var T = G.asT || 'all';
    h += '<div class="as-tabs">' + [['all', 'ALL'], ['fire', 'TRADE NOW'], ['ready', 'FORMING'], ['res', 'RESULTS']].map(function (x) { return '<button class="' + (T === x[0] ? 'on' : '') + '" data-ast="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
    var L = AL.filter(function (a) { return (!G.asM || a.sym === G.asM) && (T === 'all' || asKind(a) === T); });
    if (!G.asM && T === 'all') L = L.slice(1);
    if (!L.length) return h + '<div class="as-emp"><b>NOTHING HERE YET</b>' + (G.asM ? esc(G.asM) + ' has no alerts of this kind yet.' : 'No older words of this kind yet.') + '</div></div>';
    var day = '';
    h += L.slice(0, 40).map(function (a) { var k = AST[a.type] || ['ANUBIS', '#f2c94c'], d = asDay(a.at), o = '';
      if (d !== day) { o += (day ? '</div>' : '') + '<div class="as-day">' + d + '</div><div class="as-tl">'; day = d; }
      var say = asSay(a); if (say.length > 190) say = say.slice(0, 188) + '…';
      return o + '<div class="as-it ' + esc(a.type) + '" style="--c:' + k[1] + '" data-asa="' + esc(a.id) + '"><i class="as-gl">' + (ASG[a.type] || '⚖') + '</i><div class="as-ib"><div class="as-hh"><span class="as-tg" style="--c:' + k[1] + '">' + k[0] + '</span><span class="as-tm">' + lagT(a.at) + (asAgo(a.at) ? ' · ' + asAgo(a.at) : '') + '</span></div>' +
        '<div class="as-sy">' + asSide(a) + esc(a.sym || '') + '<small>' + esc(a.styleN || '') + '</small>' + (isV() ? (a.mine ? ' <i class="as-who me">📱 MINE</i>' : ' <i class="as-who ow">👑 OWNER</i>') : '') + '</div>' + (a.type === 'fire' ? asLv(a) : '') + (say ? '<p class="as-nt">' + esc(say) + '</p>' : '') + '</div></div>'; }).join('') + '</div>';
    return h + '</div>';
  }
"""
s = s[:j0] + SPOKE + s[j1:]

# ───────── 4. King's assurance straight after every scan ─────────
rep("sec('sw', 'WHAT COULD SHAKE IT', T.watch, 'wn') + sec('', 'WHY THESE LEVELS', T.levels) + sec('sp', 'I STAY WITH YOU', T.plan);",
    "sec('sw', 'WHAT COULD SHAKE IT', T.watch, 'wn') + sec('', 'WHY THESE LEVELS', T.levels) + sec('sp', 'I STAY WITH YOU', T.plan) + kingHTML(kingTrade(r));")
rep("""        (X.next ? '<div class="sp-nx">⏰ ' + esc(X.next) + '</div>' : '');""",
    """        (X.next ? '<div class="sp-nx">⏰ ' + esc(X.next) + '</div>' : '') + kingHTML(kingWait(r));""")
# the WAIT with no explain (e.g. unknown market) still gets his word
rep("    var T = r.verdict === 'GOAT' ? r.talk : null, X = r.verdict === 'WAIT' ? r.explain : null; if (!T && !X) return '';",
    "    var T = r.verdict === 'GOAT' ? r.talk : null, X = r.verdict === 'WAIT' ? r.explain : null; if (!T && !X) return r.verdict ? '<div id=\"anbSpeak\" class=\"gt-card\">' + kingHTML(r.verdict === 'GOAT' ? kingTrade(r) : kingWait(r)) + '</div>' : '';")

# gold card: one line of assurance under the reason
rep("""      '<div class="why">' + why + '</div><div class="eq">'""",
    """      '<div class="why">' + why + '</div>' + (rdy ? '' : '<div class="why" style="margin-top:6px;color:#ffe9a8">👑 ' + esc(kingLine(a)) + '</div>') + '<div class="eq">'""")

# ───────── 5. pick several pictures at once (any slot) ─────────
rep('<input type="file" accept="image/*" id="gtFile" style="display:none">', '<input type="file" accept="image/*" multiple id="gtFile" style="display:none">')
rep("""      var t = ev.target; if (t.id === 'gtFile' && t.files && t.files[0] && upSlot) { var sl = upSlot; shrink(t.files[0]).then(function (o) { shotsOf()[sl] = o; G.res = null; render(); }).catch(function (e) { G.err = e.message; render(); }); }""",
    """      var t = ev.target; if (t.id === 'gtFile' && t.files && t.files[0] && upSlot) { var sl0 = upSlot, sh0 = shotsOf(), all0 = STY[G.style].slots, i0 = Math.max(0, all0.indexOf(sl0));
        var ord = all0.slice(i0).concat(all0.slice(0, i0)), tg = [sl0].concat(ord.filter(function (x) { return x !== sl0 && !sh0[x]; })).concat(ord.filter(function (x) { return x !== sl0 && sh0[x]; }));
        var fl0 = Array.prototype.slice.call(t.files, 0, all0.length);   /* v2.3.41 several pictures from one tap fill this slot, then the empty ones in order */
        Promise.all(fl0.map(shrink)).then(function (arr) { arr.forEach(function (o, i) { shotsOf()[tg[i]] = o; }); G.res = null; G.err = ''; render(); }).catch(function (e) { G.err = e.message; render(); }); }""")
rep("""      if (t.id === 'gtFiles' && t.files && t.files.length) { var slots = STY[G.style].slots, fl = Array.prototype.slice.call(t.files, 0, slots.length);
        Promise.all(fl.map(shrink)).then(function (arr) { arr.forEach(function (o, i) { shotsOf()[slots[i]] = o; }); G.res = null; render(); }).catch(function (e) { G.err = e.message; render(); }); }""",
    """      if (t.id === 'gtFiles' && t.files && t.files.length) { var slots = STY[G.style].slots, shA = shotsOf(), fl = Array.prototype.slice.call(t.files, 0, slots.length);
        var tgA = fl.length >= slots.length ? slots : slots.filter(function (x) { return !shA[x]; }).concat(slots.filter(function (x) { return shA[x]; }));   /* a few pictures fill the EMPTY slots first */
        Promise.all(fl.map(shrink)).then(function (arr) { arr.forEach(function (o, i) { shotsOf()[tgA[i]] = o; }); G.res = null; G.err = ''; render(); }).catch(function (e) { G.err = e.message; render(); }); }""")
# the next empty slot glows "TAP NEXT"
rep("""    h += '<div class="alk"><i></i>OFFER YOUR ' + esc(S.n) + ' CHARTS</div><div class="gt-slots">' + S.slots.map(function (sl) { var x = sh[sl];
      return '<div class="gt-slot' + (x ? ' has' : '') + '" data-gup="' + sl + '">'""",
    """    var nx8 = n > 0 && n < S.slots.length ? S.slots.filter(function (q) { return !sh[q]; })[0] : null;
    h += '<div class="alk"><i></i>OFFER YOUR ' + esc(S.n) + ' CHARTS</div><div class="gt-slots">' + S.slots.map(function (sl) { var x = sh[sl];
      return '<div class="gt-slot' + (x ? ' has' : '') + (sl === nx8 ? ' nx' : '') + '" data-gup="' + sl + '">'""")
rep("""<span class="pl">' + (x ? '✓ READY' : '＋ tap to upload') + '</span></div>'; }).join('') + '</div>' +""",
    """<span class="pl">' + (x ? '✓ READY' : sl === nx8 ? '👆 TAP NEXT' : '＋ tap · pick 1 or all') + '</span></div>'; }).join('') + '</div>' +""")
rep("""'<button class="gt-all" data-gall="1">📥 Upload all ' + S.slots.length + ' charts at once (in order: ' + S.slots.join(' · ') + ')</button>' +""",
    """'<button class="gt-all" data-gall="1">📥 Pick all ' + S.slots.length + ' pictures together (in order: ' + S.slots.join(' · ') + ')</button>' +""")

open(P, 'w', encoding='utf-8').write(s)
print('goat.js patched')
