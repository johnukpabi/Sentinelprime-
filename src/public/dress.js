/* v2.3.20 owner: "Let each folders have there own Christmas designs" — EVERY folder now has its own design:
   HOME = Christmas Eve (holly) · SIGNALS = Candy Cane Lane · ANALYSIS = Northern Lights · LOTS = Gift Wrap ·
   TRADE = Christmas Lights · NEWS = Silent Night Frost · SETTINGS = Fireside · OWNER = Royal Velvet.
   FOLDER THEMES — one unique Christmas identity per engine folder.
   SUPER SIGNAL = Champion's Gold · WALL STREET = Emerald Exchange · OBSIDIAN 98 = Noir Panther
   SNIPER X 90 = Precision Ice · ORACLE ANALYST = Midnight Oracle · default = OBSIDIAN NOËL
   Every layer is pointer-events:none. Nothing covers a title or a control. */
window.SFX_DRESS = (function () {
  var VERSION = '2026-12-20.3';   /* must match <script src="dress.js?v=..."> */
  var savedBar = null, stamped = [], current = null, timer = null, observing = false;

  /* ---------- shared SVG makers ---------- */
  function flakeSVG(stroke, w, extra) {
    var arms = '';
    for (var i = 0; i < 6; i++) {
      arms += '<g transform="rotate(' + (i * 60) + ')">' +
        '<line x1="0" y1="-19" x2="0" y2="19" stroke="' + stroke + '" stroke-width="' + w + '"/>' +
        '<line x1="0" y1="-14" x2="-5" y2="-8.5" stroke="' + stroke + '" stroke-width="' + (w * .7) + '"/>' +
        '<line x1="0" y1="-14" x2="5" y2="-8.5" stroke="' + stroke + '" stroke-width="' + (w * .7) + '"/>' +
        '</g>';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48">' + arms +
      '<circle r="1.8" fill="' + stroke + '"/>' + (extra || '') + '</svg>';
  }

  function laurelSVG(flip) {
    var leaves = '';
    for (var i = 0; i < 8; i++) {
      var t = i / 7, x = 10 + t * 68, y = 96 - t * 86;
      leaves += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="13" ry="5" fill="none" ' +
        'stroke="url(#lg)" stroke-width="1" transform="rotate(' + (-32 - t * 14).toFixed(1) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 110"' + (flip ? ' style="transform:scaleX(-1)"' : '') + '>' +
      '<defs><linearGradient id="lg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#8f6a1f"/><stop offset="1" stop-color="#f6dfa4"/></linearGradient></defs>' +
      '<path d="M8 108 Q 26 62 82 12" fill="none" stroke="url(#lg)" stroke-width="1.2"/>' + leaves + '</svg>';
  }

  function candleSVG() {
    var out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 60">';
    var pts = [[6, 30, 14], [26, 22, 22], [46, 26, 16], [66, 14, 30], [86, 20, 20], [106, 10, 26], [126, 16, 12]];
    pts.forEach(function (p, i) {
      var up = i % 2 === 0;
      var col = up ? '#5fbf8c' : '#d8455c';
      out += '<line x1="' + (p[0] + 5) + '" y1="' + (p[1] - 6) + '" x2="' + (p[0] + 5) + '" y2="' + (p[1] + p[2] + 6) + '" stroke="' + col + '" stroke-width=".8" opacity=".8"/>';
      out += '<rect x="' + p[0] + '" y="' + p[1] + '" width="10" height="' + p[2] + '" rx="1.4" fill="none" stroke="' + col + '" stroke-width="1"/>';
    });
    out += '</svg>';
    return out;
  }

  function starSVG() {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
      '<defs><radialGradient id="sg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff8e2"/><stop offset=".45" stop-color="#f0cd7a" stop-opacity=".75"/><stop offset="1" stop-color="#c8993a" stop-opacity="0"/></radialGradient></defs>' +
      '<circle cx="32" cy="32" r="30" fill="url(#sg)" opacity=".55"/>' +
      '<path d="M32 4 L34.6 29.4 L60 32 L34.6 34.6 L32 60 L29.4 34.6 L4 32 L29.4 29.4 Z" fill="#fff3cf"/>' +
      '<circle cx="32" cy="32" r="2.1" fill="#fffdf4"/></svg>';
  }

  function medallionSVG(txt) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 90">' +
      '<defs><linearGradient id="mg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dfa4"/><stop offset="1" stop-color="#8f6a1f"/></linearGradient></defs>' +
      '<circle cx="45" cy="45" r="41" fill="none" stroke="url(#mg2)" stroke-width="1.2"/>' +
      '<circle cx="45" cy="45" r="35" fill="none" stroke="url(#mg2)" stroke-width=".5" opacity=".8"/>' +
      '<text x="45" y="53" text-anchor="middle" font-family="Georgia,serif" font-size="22" letter-spacing="1" fill="url(#mg2)">' + txt + '</text>' +
      '</svg>';
  }

  function flourishSVG() {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 46 46">' +
      '<defs><linearGradient id="cf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffeec8"/><stop offset="1" stop-color="#8f6a1f"/></linearGradient></defs>' +
      '<path d="M1.5 46 L1.5 13 Q1.5 1.5 13 1.5 L46 1.5" fill="none" stroke="url(#cf)" stroke-width="1.15"/>' +
      '<path d="M6.5 46 L6.5 17 Q6.5 6.5 17 6.5 L46 6.5" fill="none" stroke="url(#cf)" stroke-width=".5" opacity=".6"/></svg>';
  }


  /* ---------- v2.3.20 makers ---------- */
  function hollySVG() {
    var leaf = function (rot) { return '<path transform="rotate(' + rot + ' 30 30)" d="M30 30 Q36 24 34 18 Q40 20 44 15 Q45 21 51 21 Q49 26 55 29 Q49 31 49 37 Q43 34 39 38 Q37 32 30 30Z" fill="#0f5a2c" stroke="#e2c27a" stroke-width=".8"/>'; };
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' + leaf(0) + leaf(70) + leaf(150) +
      '<circle cx="28" cy="31" r="4.2" fill="#d4202f"/><circle cx="34" cy="35" r="4.2" fill="#e0303d"/><circle cx="25" cy="37" r="4" fill="#c11a28"/>' +
      '<circle cx="27" cy="29.6" r="1.2" fill="#ffd6d6" opacity=".8"/><circle cx="33" cy="33.6" r="1.2" fill="#ffd6d6" opacity=".8"/></svg>';
  }
  function mintSVG() {
    var seg = ''; for (var i = 0; i < 8; i++) seg += '<path transform="rotate(' + (i * 45) + ' 20 20)" d="M20 20 L20 3 A17 17 0 0 1 32 8 Z" fill="' + (i % 2 ? '#ffffff' : '#e3263a') + '"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#fff"/>' + seg + '<circle cx="20" cy="20" r="18" fill="none" stroke="#fff" stroke-width="1.6"/></svg>';
  }
  function bowSVG() {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 60"><defs><linearGradient id="bw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1c2"/><stop offset=".5" stop-color="#e2b34a"/><stop offset="1" stop-color="#8f6a1f"/></linearGradient></defs>' +
      '<path d="M40 26 C26 6 6 8 10 22 C12 32 30 32 40 26Z" fill="url(#bw)"/><path d="M40 26 C54 6 74 8 70 22 C68 32 50 32 40 26Z" fill="url(#bw)"/>' +
      '<path d="M38 28 L26 56 L33 52 L36 58 L40 30Z" fill="url(#bw)"/><path d="M42 28 L54 56 L47 52 L44 58 L40 30Z" fill="url(#bw)"/><ellipse cx="40" cy="27" rx="6" ry="5.4" fill="#f2c94c" stroke="#8f6a1f" stroke-width=".8"/></svg>';
  }
  function confSVG(c) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect x="2" y="0" width="6" height="10" rx="1" fill="' + c + '"/></svg>'; }
  function frostSVG() {
    var b = '';
    [[0, 0, 88, 34], [0, 0, 34, 88], [0, 0, 70, 70]].forEach(function (l) {
      b += '<line x1="' + l[0] + '" y1="' + l[1] + '" x2="' + l[2] + '" y2="' + l[3] + '"/>';
      for (var k = 1; k < 4; k++) { var t = k / 4, x = l[2] * t, y = l[3] * t, d = 14 - k * 3;
        b += '<line x1="' + x.toFixed(1) + '" y1="' + y.toFixed(1) + '" x2="' + (x + d).toFixed(1) + '" y2="' + (y - d * .3).toFixed(1) + '"/>' +
             '<line x1="' + x.toFixed(1) + '" y1="' + y.toFixed(1) + '" x2="' + (x - d * .3).toFixed(1) + '" y2="' + (y + d).toFixed(1) + '"/>'; }
    });
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g stroke="#dff1ff" stroke-width="1.1" stroke-linecap="round" fill="none">' + b + '</g></svg>';
  }
  function moonSVG() {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><defs><radialGradient id="mn" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fffbe8"/><stop offset="1" stop-color="#d9e6ff"/></radialGradient></defs>' +
      '<circle cx="30" cy="30" r="28" fill="#cfe0ff" opacity=".12"/><path d="M38 8 A22 22 0 1 0 52 40 A18 18 0 1 1 38 8Z" fill="url(#mn)"/></svg>';
  }
  function crownSVG() {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 56"><defs><linearGradient id="cr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1c2"/><stop offset="1" stop-color="#b8861c"/></linearGradient></defs>' +
      '<path d="M8 46 L4 14 L22 30 L40 6 L58 30 L76 14 L72 46Z" fill="none" stroke="url(#cr)" stroke-width="2.2" stroke-linejoin="round"/><line x1="8" y1="52" x2="72" y2="52" stroke="url(#cr)" stroke-width="2.4"/>' +
      '<circle cx="40" cy="6" r="3" fill="#e9d7ff"/><circle cx="4" cy="14" r="2.4" fill="#e9d7ff"/><circle cx="76" cy="14" r="2.4" fill="#e9d7ff"/></svg>';
  }
  function fall(n, svg, minSz, maxSz, minDur, maxDur, op) {
    var src = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
    for (var i = 0; i < n; i++) {
      var f = document.createElement('img'); f.className = 'sfx-flake'; f.src = src;
      var sz = minSz + Math.random() * (maxSz - minSz);
      f.style.cssText = 'left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 90).toFixed(1) + '%;width:' + sz.toFixed(1) + 'px;height:' + sz.toFixed(1) + 'px;opacity:' + (op * (.55 + Math.random() * .5)).toFixed(2) + ';animation-duration:' + (minDur + Math.random() * (maxDur - minDur)).toFixed(0) + 's;animation-delay:-' + (Math.random() * maxDur).toFixed(0) + 's';
      document.body.appendChild(f);
    }
  }
  function img(cls, svg) { var im = document.createElement('img'); im.className = cls; im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg); document.body.appendChild(im); return im; }
  function div(cls) { var d = document.createElement('div'); d.className = cls; document.body.appendChild(d); return d; }

  /* ---------- shared infrastructure ---------- */
  var INFRA = [
    '.sfx-dz{position:fixed;inset:0;pointer-events:none;z-index:3;overflow:hidden}',
    '.sfx-dz i{position:absolute;border-radius:50%;will-change:transform}',
    '@keyframes sfxDrift{0%{transform:translate3d(0,-30px,0)}100%{transform:translate3d(24px,980px,0)}}',
    '@keyframes sfxFall{0%{transform:translate3d(0,-24px,0) rotate(0)}100%{transform:translate3d(30px,980px,0) rotate(140deg)}}',
    '@keyframes sfxTurn{0%{transform:rotate(0)}100%{transform:rotate(360deg)}}',
    '@keyframes sfxTwinkle{0%,100%{opacity:.15}50%{opacity:.9}}',
    '@keyframes sfxBreathe{0%,100%{opacity:.35}50%{opacity:.75}}',
    '@keyframes sfxSweep{0%{transform:translateX(-140%) rotate(12deg)}58%,100%{transform:translateX(240%) rotate(12deg)}}',
    '@keyframes sfxMarquee{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}',
    '@keyframes sfxRise{0%{transform:translate3d(0,0,0);opacity:0}12%{opacity:1}100%{transform:translate3d(18px,-760px,0);opacity:0}}',
    '@keyframes sfxAur{0%{transform:translateX(-7%) skewX(-6deg)}100%{transform:translateX(7%) skewX(6deg)}}',
    '@keyframes sfxBulb{0%,100%{opacity:.35;filter:brightness(.7)}50%{opacity:1;filter:brightness(1.25)}}',
    '.xmas-bar{background:linear-gradient(180deg,#07120d,#040c09)!important;position:relative;overflow:hidden!important}',
    '.xmas-bar::after{content:"";position:absolute;left:12%;right:12%;bottom:0;height:1px;pointer-events:none;' +
      'background:linear-gradient(90deg,transparent,rgba(255,236,186,.85),transparent)}',
    '.sfx-rib{display:block;font-family:Georgia,"Times New Roman",serif;font-size:9.5px;font-weight:400;' +
      'letter-spacing:.44em;text-indent:.44em;text-transform:uppercase;line-height:1.2;' +
      'background:linear-gradient(180deg,#fff8e2 0%,#f0d291 40%,#c39a45 64%,#8a651c 100%);' +
      '-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;' +
      'filter:drop-shadow(0 1px 0 rgba(0,0,0,.7))}',
    '.sfx-card{position:relative}',
    '.sfx-hair{position:absolute;left:13px;right:13px;top:0;height:1px;z-index:7;pointer-events:none}',
    '.sfx-flake{position:fixed;z-index:4;pointer-events:none;animation:sfxFall linear infinite}',
    '.sfx-corner{position:fixed;width:40px;height:40px;z-index:6;pointer-events:none;opacity:.8}',
    '.sfx-corner.tl{left:3px;top:3px}',
    '.sfx-corner.tr{right:3px;top:3px;transform:scaleX(-1)}',
    '.sfx-sweep{position:fixed;inset:-20% -40%;z-index:3;pointer-events:none;' +
      'background:linear-gradient(115deg,transparent 44%,rgba(255,240,200,.10) 50%,transparent 56%);' +
      'animation:sfxSweep 24s cubic-bezier(.45,0,.25,1) infinite}',
    '.sfx-vig{position:fixed;inset:0;pointer-events:none;z-index:2;background:radial-gradient(120% 78% at 50% 44%,transparent 58%,rgba(0,0,0,.32) 100%)}',
    '.sfx-halo{position:fixed;left:50%;bottom:-150px;width:520px;height:360px;transform:translateX(-50%);z-index:1;pointer-events:none;' +
      'background:radial-gradient(closest-side,rgba(240,205,122,.16),transparent 70%);animation:sfxBreathe 18s ease-in-out infinite}',
    /* v2.2.01 — the first layer injected an emoji tree through ::after; engrave it instead */
    'html.xmas #txSplash .net::after{content:" \u00B7 MERRY CHRISTMAS"!important;' +
      'font-family:Georgia,"Times New Roman",serif!important;font-weight:400!important;letter-spacing:.22em!important;' +
      'background:linear-gradient(180deg,#fff8e2,#f0d291 45%,#c39a45 70%,#8a651c);' +
      '-webkit-background-clip:text;background-clip:text;color:transparent!important;-webkit-text-fill-color:transparent}'
  ].join('\n');

  function themeCSS(o) {
    return INFRA + '\n' +
      'body{background-image:' + o.ground + '!important;background-attachment:fixed!important}\n' +
      '.xmas-bar{border-bottom:1px solid ' + o.barLine + '!important}\n' +
      '.card,.ic,.cd,.exc{border-color:' + o.cardLine + '!important;box-shadow:' + (o.cardShadow || '0 0 0 1px rgba(226,193,124,.05),0 12px 28px rgba(0,0,0,.45)') + '!important}\n' +
      '.sfx-hair{background:linear-gradient(90deg,transparent,' + o.hair + ',transparent)}\n' +
      (o.extra || '');
  }

  var THEMES = {

    /* ============ v2.3.20 HOME · CHRISTMAS EVE (holly + red & gold snow) ============ */
    eve: {
      ground: 'radial-gradient(120% 50% at 50% -8%,rgba(196,30,48,.24),transparent 62%),radial-gradient(90% 40% at 50% 106%,rgba(240,205,122,.18),transparent 70%),linear-gradient(180deg,rgba(26,4,8,.40),rgba(6,3,3,.36))',
      barLine: 'rgba(230,80,90,.40)', cardLine: 'rgba(226,120,110,.30)', hair: 'rgba(255,190,170,.8)',
      cardShadow: 'inset 0 0 22px rgba(140,16,30,.16),0 12px 28px rgba(0,0,0,.5)',
      extra: ['.sfx-holly{position:fixed;top:-2px;width:50px;height:50px;z-index:45;pointer-events:none;opacity:.95;filter:drop-shadow(0 2px 5px rgba(0,0,0,.7))}', '.sfx-glowR{position:fixed;left:-10%;top:-6vh;width:120%;height:40vh;z-index:5;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(60% 70% at 50% 0%,rgba(230,30,50,.42),transparent 70%);animation:sfxBreathe 10s ease-in-out infinite}', '.sfx-holly.l{left:2px}.sfx-holly.r{right:2px;transform:scaleX(-1)}',
        '.sfx-flake{filter:drop-shadow(0 0 5px rgba(255,170,150,.45))}'].join('\n')
    },
    /* ============ v2.3.20 SIGNALS · CANDY CANE LANE ============ */
    candy: {
      ground: 'radial-gradient(115% 50% at 50% -8%,rgba(60,200,150,.16),transparent 62%),radial-gradient(90% 40% at 50% 106%,rgba(200,30,50,.20),transparent 70%),linear-gradient(180deg,rgba(4,16,12,.40),rgba(6,4,5,.36))',
      barLine: 'rgba(240,90,100,.40)', cardLine: 'rgba(150,230,200,.26)', hair: 'rgba(255,200,205,.8)',
      extra: ['.sfx-band{position:fixed;top:0;bottom:0;width:6px;z-index:45;pointer-events:none;opacity:.62;background:repeating-linear-gradient(-45deg,#e3263a 0 7px,#fff 7px 14px);box-shadow:0 0 8px rgba(227,38,58,.45)}',
        '.sfx-band.l{left:0}.sfx-band.r{right:0}', '.sfx-flake{filter:drop-shadow(0 0 4px rgba(255,120,130,.45))}'].join('\n')
    },
    /* ============ v2.3.20 ANALYSIS · NORTHERN LIGHTS ============ */
    aurora: {
      ground: 'radial-gradient(120% 50% at 50% -10%,rgba(30,180,140,.14),transparent 64%),radial-gradient(80% 40% at 50% 108%,rgba(90,50,170,.22),transparent 72%),linear-gradient(180deg,rgba(2,10,16,.46),rgba(3,3,12,.40))',
      barLine: 'rgba(110,240,200,.32)', cardLine: 'rgba(120,220,210,.26)', hair: 'rgba(160,255,220,.6)',
      cardShadow: 'inset 0 0 24px rgba(20,120,110,.14),0 12px 28px rgba(0,0,0,.5)',
      extra: ['.sfx-aurora{position:fixed;left:-20%;top:-4vh;width:140%;height:56vh;z-index:5;pointer-events:none;opacity:1;filter:blur(10px);mix-blend-mode:screen;' +
          'background:linear-gradient(100deg,transparent 6%,rgba(40,255,170,.55) 24%,rgba(60,210,255,.42) 44%,rgba(190,90,255,.55) 64%,rgba(40,255,170,.36) 82%,transparent 95%);' +
          '-webkit-mask-image:linear-gradient(180deg,#000 30%,transparent);mask-image:linear-gradient(180deg,#000 30%,transparent);animation:sfxAur 14s ease-in-out infinite alternate}',
        '.sfx-star{position:absolute;border-radius:50%;background:#e6fff6;animation:sfxTwinkle ease-in-out infinite}'].join('\n')
    },
    /* ============ v2.3.20 LOTS · GIFT WRAP (gold ribbon, bow, confetti) ============ */
    gift: {
      ground: 'radial-gradient(120% 50% at 50% -8%,rgba(150,14,34,.28),transparent 62%),radial-gradient(90% 40% at 50% 106%,rgba(240,205,122,.16),transparent 70%),linear-gradient(180deg,rgba(22,3,7,.44),rgba(8,3,4,.40))',
      barLine: 'rgba(240,205,122,.40)', cardLine: 'rgba(240,205,122,.30)', hair: 'rgba(255,228,170,.85)',
      extra: ['.sfx-ribbon{position:fixed;top:0;bottom:0;width:6px;z-index:45;pointer-events:none;opacity:.75;background:linear-gradient(90deg,#8f6a1f,#ffe9a8 50%,#8f6a1f);box-shadow:0 0 8px rgba(242,201,76,.5)}', '.sfx-ribbon.l{left:0}.sfx-ribbon.r{right:0}', '.sfx-glowG{position:fixed;left:-10%;top:-6vh;width:120%;height:38vh;z-index:5;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(60% 70% at 50% 0%,rgba(210,20,40,.36),rgba(242,201,76,.12) 50%,transparent 72%)}',
        '.sfx-bow{position:fixed;right:-2px;top:96px;width:58px;height:44px;z-index:6;pointer-events:none;opacity:.85;filter:drop-shadow(0 2px 6px rgba(0,0,0,.6))}'].join('\n')
    },
    /* ============ v2.3.20 TRADE · CHRISTMAS LIGHTS (twinkling bulbs down both sides) ============ */
    lights: {
      ground: 'radial-gradient(115% 50% at 50% -8%,rgba(255,190,70,.12),transparent 62%),radial-gradient(90% 40% at 50% 106%,rgba(20,90,60,.30),transparent 70%),linear-gradient(180deg,rgba(6,8,6,.44),rgba(3,4,4,.40))',
      barLine: 'rgba(255,210,110,.36)', cardLine: 'rgba(255,214,140,.24)', hair: 'rgba(255,230,170,.75)',
      extra: ['.sfx-lights{position:fixed;top:0;bottom:0;width:14px;z-index:45;pointer-events:none;background:linear-gradient(#1d3b22,#1d3b22) 50% 0/1px 100% no-repeat}',
        '.sfx-lights.l{left:0}.sfx-lights.r{right:0}',
        '.sfx-lights i{position:absolute;left:3px;width:8px;height:11px;border-radius:50% 50% 45% 45%;animation:sfxBulb ease-in-out infinite}',
        '.sfx-lights i::before{content:"";position:absolute;left:2px;top:-3px;width:4px;height:4px;border-radius:1px;background:#3b4a3c}'].join('\n')
    },
    /* ============ v2.3.20 NEWS · SILENT NIGHT FROST (moon, frosted corners, snowfall) ============ */
    frost: {
      ground: 'radial-gradient(120% 52% at 50% -8%,rgba(70,110,200,.22),transparent 62%),radial-gradient(85% 42% at 50% 108%,rgba(16,30,70,.46),transparent 72%),linear-gradient(180deg,rgba(3,7,20,.48),rgba(2,4,12,.42))',
      barLine: 'rgba(190,215,255,.34)', cardLine: 'rgba(190,215,255,.24)', hair: 'rgba(225,238,255,.7)',
      cardShadow: 'inset 0 0 22px rgba(60,90,170,.16),0 12px 28px rgba(0,0,0,.5)',
      extra: ['.sfx-frost{position:fixed;top:0;width:110px;height:110px;z-index:45;pointer-events:none;opacity:.7;filter:drop-shadow(0 0 3px rgba(200,230,255,.8))}', '.sfx-frost.l{left:0}.sfx-frost.r{right:0;transform:scaleX(-1)}',
        '.sfx-moon{position:fixed;right:16px;top:104px;width:46px;height:46px;z-index:4;pointer-events:none;opacity:.75;filter:drop-shadow(0 0 12px rgba(230,240,255,.5))}',
        '.sfx-flake{filter:drop-shadow(0 0 4px rgba(220,235,255,.6))}'].join('\n')
    },
    /* ============ v2.3.20 SETTINGS · FIRESIDE (warm glow, rising embers) ============ */
    hearth: {
      ground: 'radial-gradient(120% 50% at 50% -8%,rgba(200,120,50,.14),transparent 62%),radial-gradient(100% 46% at 50% 108%,rgba(230,110,30,.30),transparent 72%),linear-gradient(180deg,rgba(16,9,4,.44),rgba(10,5,2,.40))',
      barLine: 'rgba(255,170,90,.36)', cardLine: 'rgba(230,160,100,.26)', hair: 'rgba(255,200,140,.8)',
      cardShadow: 'inset 0 0 22px rgba(160,70,20,.14),0 12px 28px rgba(0,0,0,.5)',
      extra: ['.sfx-fire{position:fixed;left:50%;bottom:-170px;width:150vw;height:380px;transform:translateX(-50%);z-index:5;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(closest-side,rgba(255,120,30,.62),rgba(220,70,10,.24) 60%,transparent 75%);animation:sfxBreathe 5s ease-in-out infinite}', '.sfx-fireT{position:fixed;left:-10%;top:-6vh;width:120%;height:34vh;z-index:5;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(60% 70% at 50% 0%,rgba(255,140,40,.34),transparent 70%)}',
        '.sfx-dz i.em{animation:sfxRise linear infinite;border-radius:50%}'].join('\n')
    },
    /* ============ v2.3.20 OWNER · ROYAL VELVET ============ */
    velvet: {
      ground: 'radial-gradient(120% 52% at 50% -8%,rgba(120,50,170,.26),transparent 62%),radial-gradient(90% 40% at 50% 106%,rgba(240,205,122,.14),transparent 70%),linear-gradient(180deg,rgba(14,4,22,.46),rgba(6,3,10,.40))',
      barLine: 'rgba(210,170,255,.34)', cardLine: 'rgba(200,170,240,.26)', hair: 'rgba(240,220,255,.7)',
      extra: ['.sfx-crown{position:fixed;right:8px;top:100px;width:56px;height:40px;z-index:6;pointer-events:none;opacity:.85;filter:drop-shadow(0 0 8px rgba(242,201,76,.5))}', '.sfx-glowV{position:fixed;left:-10%;top:-6vh;width:120%;height:38vh;z-index:5;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(60% 70% at 50% 0%,rgba(160,70,240,.40),transparent 70%)}', '.sfx-flake{filter:drop-shadow(0 0 5px rgba(240,215,160,.5))}'].join('\n')
    },
    /* ============ SUPER SIGNAL · CHAMPION'S GOLD ============ */
    champion: {
      ground: 'radial-gradient(120% 52% at 50% -8%,rgba(240,205,122,.20),transparent 62%),' +
        'radial-gradient(90% 40% at 50% 106%,rgba(16,74,52,.34),transparent 70%),' +
        'linear-gradient(180deg,rgba(20,13,3,.30),rgba(3,8,6,.30))',
      barLine: 'rgba(226,193,124,.36)', cardLine: 'rgba(230,196,126,.34)', hair: 'rgba(250,228,176,.85)',
      extra: [
        /* radiant gold rays behind the hero, barely there */
        '.sfx-rays{position:fixed;left:50%;top:-6%;width:160vw;height:70vh;transform:translateX(-50%);z-index:2;pointer-events:none;' +
          'background:repeating-conic-gradient(from -18deg at 50% 0%,rgba(240,205,122,.055) 0deg 5deg,transparent 5deg 14deg);' +
          'animation:sfxBreathe 14s ease-in-out infinite;-webkit-mask-image:radial-gradient(70% 90% at 50% 0%,#000 30%,transparent 78%);' +
          'mask-image:radial-gradient(70% 90% at 50% 0%,#000 30%,transparent 78%)}',
        '.sfx-laurel{position:fixed;top:172px;width:66px;height:78px;z-index:4;pointer-events:none;opacity:.45}',
        '.sfx-laurel.l{left:2px}.sfx-laurel.r{right:2px}',
        '.sfx-flake{filter:drop-shadow(0 0 5px rgba(255,226,160,.5))}'
      ].join('\n')
    },

    /* ============ WALL STREET · EMERALD EXCHANGE ============ */
    exchange: {
      ground: 'radial-gradient(115% 55% at 50% -10%,rgba(24,120,84,.40),transparent 64%),' +
        'radial-gradient(80% 40% at 50% 108%,rgba(150,110,40,.30),transparent 72%),' +
        'linear-gradient(180deg,rgba(2,20,14,.42),rgba(1,9,7,.36))',
      barLine: 'rgba(120,200,150,.30)', cardLine: 'rgba(120,200,150,.26)', hair: 'rgba(180,232,196,.55)',
      cardShadow: 'inset 0 0 24px rgba(10,84,56,.22),0 12px 28px rgba(0,0,0,.5)',
      extra: [
        '.sfx-candles{position:fixed;right:3px;top:106px;width:104px;height:42px;z-index:4;pointer-events:none;opacity:.5}',
        '.sfx-flake{filter:drop-shadow(0 0 4px rgba(140,230,180,.35))}'
      ].join('\n')
    },

    /* ============ OBSIDIAN 98 · NOIR PANTHER ============ */
    noir: {
      ground: 'radial-gradient(110% 50% at 50% -10%,rgba(226,186,104,.10),transparent 60%),' +
        'radial-gradient(90% 44% at 50% 106%,rgba(6,40,28,.34),transparent 72%),' +
        'linear-gradient(180deg,rgba(2,4,3,.55),rgba(1,3,2,.5))',
      barLine: 'rgba(226,193,124,.34)', cardLine: 'rgba(226,193,124,.30)', hair: 'rgba(247,225,175,.85)',
      extra: [
        '.sfx-medal{position:fixed;right:10px;top:148px;width:48px;height:48px;z-index:6;pointer-events:none;opacity:.55}',
        '.sfx-flake{filter:drop-shadow(0 0 7px rgba(255,226,160,.4))}'
      ].join('\n')
    },

    /* ============ SNIPER X 90 · PRECISION ICE ============ */
    ice: {
      ground: 'radial-gradient(115% 52% at 50% -9%,rgba(120,170,220,.16),transparent 62%),' +
        'radial-gradient(85% 42% at 50% 108%,rgba(10,44,72,.42),transparent 72%),' +
        'linear-gradient(180deg,rgba(3,10,16,.40),rgba(2,7,11,.36))',
      barLine: 'rgba(160,200,236,.30)', cardLine: 'rgba(160,200,236,.28)', hair: 'rgba(206,232,255,.6)',
      cardShadow: 'inset 0 0 22px rgba(30,90,140,.18),0 12px 28px rgba(0,0,0,.5)',
      extra: [
        /* precision reticle ticks on all four edges — static, faint */
        '.sfx-reticle{position:fixed;inset:0;z-index:2;pointer-events:none;opacity:.30;' +
          'background:' +
          'linear-gradient(#bfe0ff,#bfe0ff) left 50% top 0/1px 14px no-repeat,' +
          'linear-gradient(#bfe0ff,#bfe0ff) right 50% top 0/1px 14px no-repeat,' +
          'linear-gradient(#bfe0ff,#bfe0ff) left 50% bottom 0/1px 14px no-repeat,' +
          'linear-gradient(#bfe0ff,#bfe0ff) right 50% bottom 0/1px 14px no-repeat,' +
          'linear-gradient(#bfe0ff,#bfe0ff) left 0 top 50%/14px 1px no-repeat,' +
          'linear-gradient(#bfe0ff,#bfe0ff) right 0 top 50%/14px 1px no-repeat}',
        '.sfx-flake{filter:drop-shadow(0 0 5px rgba(190,225,255,.55))}'
      ].join('\n')
    },

    /* ============ ORACLE ANALYST · MIDNIGHT ORACLE ============ */
    oracle: {
      ground: 'radial-gradient(120% 55% at 50% -10%,rgba(84,64,160,.30),transparent 64%),' +
        'radial-gradient(80% 40% at 50% 108%,rgba(84,60,20,.30),transparent 72%),' +
        'linear-gradient(180deg,rgba(8,6,26,.50),rgba(3,3,10,.42))',
      barLine: 'rgba(190,170,240,.28)', cardLine: 'rgba(170,150,230,.26)', hair: 'rgba(214,198,255,.55)',
      cardShadow: 'inset 0 0 24px rgba(60,44,130,.20),0 12px 28px rgba(0,0,0,.5)',
      extra: [
        '.sfx-star{position:absolute;border-radius:50%;background:#ddd2ff;animation:sfxTwinkle ease-in-out infinite}',
        '.sfx-north{position:fixed;right:20px;top:498px;width:54px;height:54px;z-index:4;pointer-events:none;' +
          'opacity:.55;animation:sfxBreathe 9s ease-in-out infinite}',
        '.sfx-flake{filter:drop-shadow(0 0 5px rgba(200,190,255,.4))}'
      ].join('\n')
    }
  };

  /* ---------- folder detection ---------- */
  /* text of small, actually-rendered containers only — the app keeps whole
     hidden screens in the DOM, so document-wide text lies. */
  function visText() {
    var out = [];
    document.querySelectorAll('div,span,b,u,h1,h2,h3,p,section').forEach(function (e) {
      if (!e.offsetParent) return;
      if (e.children.length > 3) return;
      var t = e.textContent;
      if (t && t.length < 120) out.push(t);
    });
    return (' ' + out.join(' ') + ' ').replace(/\s+/g, ' ');
  }

  /* Measured truth table (live app, 12 Dec):
       HOME        pxHome shown                                    → noir
       ORACLE      #orcFrame height > 200                          → oracle
       SUPER SIG   globe hero (#pxPH) + "EVERY ENGINE"             → champion
       WALL ST     globe hero + "GOLD + CRYPTO SECTION"            → exchange
       OBSIDIAN 98 "TOP-DOWN ANALYSIS" + "OBSIDIAN 98"             → noir
       SNIPER X 90 "TOP-DOWN ANALYSIS"                             → ice
       anything else (Signals, Forms…)                             → noir   */
  /* v2.3.20 every folder its own design — read the folder the app is on */
  var TABMAP = { home: 'eve', signal: 'candy', chart: 'aurora', analysis: 'aurora', screener: 'aurora', d98: 'noir', c98: 'noir', m98: 'noir', lab98: 'noir',
    lotz: 'gift', forming: 'lights', news: 'frost', more: 'hearth', locked: 'hearth', owner: 'velvet', keys: 'velvet', myct: 'velvet',
    x90: 'ice', sniper: 'ice', n90: 'ice', super: 'champion', ws: 'exchange', oracle: 'oracle' };
  function detect() {
    var of = document.getElementById('orcFrame');
    if (of && of.offsetHeight > 200) return 'oracle';
    try { var tb = (typeof tab !== 'undefined') ? tab : null; if (tb && TABMAP[tb]) return TABMAP[tb]; } catch (e) { }
    var h = document.getElementById('pxHome');
    if (h && h.offsetHeight > 100) return 'noir';
    var ph = document.getElementById('pxPH');
    var globe = ph && !(!ph.offsetParent) && ph.offsetHeight > 100;
    var t = visText();
    if (globe) {
      if (/EVERY ENGINE/.test(t)) return 'champion';
      if (/GOLD \+ CRYPTO SECTION/.test(t)) return 'exchange';
      return 'noir';
    }
    if (/TOP-DOWN ANALYSIS/.test(t)) return /OBSIDIAN 98/.test(t) ? 'noir' : 'ice';
    return 'noir';
  }

  /* ---------- clean ---------- */
  /* v2.1.99 — retire the first Christmas layer (emoji snow, santa cap, old ribbon).
     It still ships inside public/index.html; the dresser hides it so one hand draws the page. */
  function hushOld() {
    var old = document.querySelector('.xmas-snow');
    if (old) old.style.display = 'none';
    document.querySelectorAll('.xcap').forEach(function (e) { e.style.display = 'none'; });
    /* the corner badge and ribbon carried emoji glyphs — remove the glyphs, keep the text */
    document.querySelectorAll('.xmas-bar,#xmBadge,.xbadge,.xcap').forEach(function (e) {
      var t = e.textContent || '';
      if (/[\u2600-\u27BF\uD83C-\uD83E]/.test(t)) {
        e.textContent = t.replace(/[\u2600-\u27BF\uD83C-\uD83E\uFE0F]/g, ' ').replace(/\s+/g, ' ').trim();
      }
    });
  }

  function clear(keepObserver) {
    hushOld();
    ['.sfx-dz', '.sfx-flake', '.sfx-hair', '.sfx-corner', '.sfx-vig', '.sfx-rays', '.sfx-laurel',
     '.sfx-candles', '.sfx-medal', '.sfx-reticle', '.sfx-north', '.sfx-sweep', '.sfx-halo',
     '.sfx-holly', '.sfx-band', '.sfx-aurora', '.sfx-ribbon', '.sfx-bow', '.sfx-lights', '.sfx-frost', '.sfx-moon', '.sfx-fire', '.sfx-crown', '.sfx-glowR', '.sfx-glowG', '.sfx-glowV', '.sfx-fireT']
      .forEach(function (s) { document.querySelectorAll(s).forEach(function (e) { e.remove(); }); });
    var st = document.getElementById('sfx-dress-css'); if (st) st.remove();
    document.querySelectorAll('.sfx-card').forEach(function (e) { e.classList.remove('sfx-card'); });
    var bar = document.querySelector('.xmas-bar');
    if (bar && savedBar !== null) bar.innerHTML = savedBar;
    document.documentElement.removeAttribute('data-sfx-dress');
    stamped = [];
  }

  /* ---------- flakes ---------- */
  function snow(n, tone, minSz, maxSz, minDur, maxDur, op) {
    var src = 'data:image/svg+xml;utf8,' + encodeURIComponent(flakeSVG(tone[0], tone[1], tone[2]));
    for (var i = 0; i < n; i++) {
      var f = document.createElement('img');
      f.className = 'sfx-flake'; f.src = src;
      var sz = minSz + Math.random() * (maxSz - minSz);
      f.style.cssText = 'left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 90).toFixed(1) + '%;' +
        'width:' + sz.toFixed(1) + 'px;height:' + sz.toFixed(1) + 'px;opacity:' + (op * (.5 + Math.random() * .6)).toFixed(2) + ';' +
        'animation-duration:' + (minDur + Math.random() * (maxDur - minDur)).toFixed(0) + 's;' +
        'animation-delay:-' + (Math.random() * maxDur).toFixed(0) + 's';
      document.body.appendChild(f);
    }
  }

  function dust(n, color, minSz, maxSz, minDur, maxDur, op) {
    var z = document.createElement('div'); z.className = 'sfx-dz'; document.body.appendChild(z);
    for (var i = 0; i < n; i++) {
      var d = document.createElement('i');
      var sz = minSz + Math.random() * (maxSz - minSz);
      d.style.cssText = 'left:' + (Math.random() * 100).toFixed(2) + '%;top:' + (Math.random() * 96).toFixed(2) + '%;' +
        'width:' + sz.toFixed(1) + 'px;height:' + sz.toFixed(1) + 'px;opacity:' + (op * (.4 + Math.random() * .7)).toFixed(2) + ';' +
        'background:radial-gradient(circle,' + color + ',transparent 72%);' +
        'animation:sfxDrift linear infinite;animation-duration:' + (minDur + Math.random() * (maxDur - minDur)).toFixed(0) + 's;' +
        'animation-delay:-' + (Math.random() * maxDur).toFixed(0) + 's';
      z.appendChild(d);
    }
  }

  function ornaments(sel, maker) {
    document.querySelectorAll(sel).forEach(function (c) {
      c.classList.add('sfx-card');
      if (!c.querySelector(':scope > .sfx-hair')) {
        var h = document.createElement('span'); h.className = 'sfx-hair'; c.appendChild(h);
        stamped.push(h);
      }
    });
  }

  /* the Oracle folder is its own document — decorate it from inside */
  function dressOracleFrame() {
    var of = document.getElementById('orcFrame');
    if (!of) return;
    var doc = null;
    try { doc = of.contentDocument; } catch (e) { return; }
    if (!doc || !doc.body) return;
    if (doc.getElementById('sfx-orc-css')) return;
    var st = doc.createElement('style'); st.id = 'sfx-orc-css';
    st.textContent =
      'body{background-image:' +
      'radial-gradient(120% 55% at 50% -10%,rgba(84,64,160,.26),transparent 64%),' +
      'radial-gradient(80% 40% at 50% 108%,rgba(84,60,20,.24),transparent 72%),' +
      'linear-gradient(180deg,rgba(8,6,26,.42),rgba(3,3,10,.36))!important;background-attachment:fixed!important}' +
      '.sfxOf{position:fixed;inset:0;pointer-events:none;z-index:3}' +
      '.sfxOf i{position:absolute;border-radius:50%;background:#ddd2ff;animation:ofTw ease-in-out infinite}' +
      '@keyframes ofTw{0%,100%{opacity:.12}50%{opacity:.85}}';
    doc.head.appendChild(st);
    var z = doc.createElement('div'); z.className = 'sfxOf';
    for (var i = 0; i < 34; i++) {
      var s2 = doc.createElement('i');
      var sz = .8 + Math.random() * 1.7;
      s2.style.cssText = 'left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 100).toFixed(1) + '%;' +
        'width:' + sz.toFixed(1) + 'px;height:' + sz.toFixed(1) + 'px;' +
        'animation-duration:' + (4 + Math.random() * 6).toFixed(1) + 's;animation-delay:-' + (Math.random() * 8).toFixed(1) + 's';
      z.appendChild(s2);
    }
    doc.body.appendChild(z);
  }

  /* ---------- apply ---------- */
  function apply(force) {
    clear();
    var kind = force || detect();
    var splash = document.getElementById('txSplash');
    var onSplash = !!(splash && splash.offsetHeight > 400);
    document.documentElement.setAttribute('data-sfx-dress', kind);
    var styles = document.createElement('style');
    styles.id = 'sfx-dress-css';
    styles.textContent = themeCSS(THEMES[kind]);
    document.head.appendChild(styles);

    /* the opening screen: same emerald velvet and a whisper of gold dust, nothing more */
    if (onSplash) {
      var stS = document.createElement('style');
      stS.textContent =
        '#txSplash{background-image:' +
        'radial-gradient(110% 50% at 50% 20%,rgba(226,186,104,.12),transparent 62%),' +
        'radial-gradient(90% 40% at 50% 104%,rgba(9,64,44,.45),transparent 70%)!important}' +
        '#txSplash .net{font-family:Georgia,serif!important;letter-spacing:.22em!important;' +
        'background:linear-gradient(180deg,#fff8e2,#f0d291 45%,#c39a45 70%,#8a651c);' +
        '-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;' +
        'border-color:rgba(226,193,124,.34)!important}' +
        '#txSplash .globe{filter:drop-shadow(0 0 26px rgba(240,205,122,.22))}';
      document.head.appendChild(stS);
      dust(16, 'rgba(255,240,205,.9)', 1.2, 2.4, 40, 64, .34);
    }

    /* engraved ribbon, once */
    var bar = document.querySelector('.xmas-bar');
    if (bar) {
      if (savedBar === null) savedBar = bar.innerHTML;
      var RIB = { eve: 'Merry Christmas \u00B7 A Prosperous New Year', candy: 'Season\u2019s Greetings \u00B7 Sweet Signals', aurora: 'Joy to the World \u00B7 Clear Skies Ahead',
        noir: 'Merry Christmas \u00B7 Obsidian 98', gift: 'The Gift of Precision \u00B7 Merry Christmas', lights: 'Deck the Charts \u00B7 Happy Holidays', frost: 'Silent Night \u00B7 Holy Night',
        hearth: 'Warm Wishes \u00B7 Happy New Year', velvet: 'Merry Christmas \u00B7 The Owner\u2019s Suite', ice: 'Merry Christmas \u00B7 Sniper X 90', champion: 'Merry Christmas \u00B7 Super Signal',
        exchange: 'Merry Christmas \u00B7 Wall Street', oracle: 'Merry Christmas \u00B7 The Oracle' };
      bar.innerHTML = '<span class="sfx-rib">' + (RIB[kind] || 'Merry Christmas \u00B7 A Prosperous New Year') + '</span>';
    }

    /* vignette */
    var v = document.createElement('div'); v.className = 'sfx-vig'; document.body.appendChild(v);
    var hl = document.createElement('div'); hl.className = 'sfx-halo'; document.body.appendChild(hl);
    ornaments('.card,.ic,.cd,.exc');

    var gold = ['#f0cd7a', 1];
    var ice = ['#cfe6ff', .9];
    var mint = ['#9fe0b8', .9];
    var lilac = ['#cfc2ff', .9];

    if (kind === 'champion') {
      var rays = document.createElement('div'); rays.className = 'sfx-rays'; document.body.appendChild(rays);
      dust(20, 'rgba(255,236,186,.9)', 1.2, 2.8, 34, 56, .5);
      snow(11, gold, 10, 20, 42, 70, .5);
      [['l', 'left:2px'], ['r', 'right:2px']].forEach(function (p) {
        var im = document.createElement('img');
        im.className = 'sfx-laurel ' + p[0];
        im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(laurelSVG(p[0] === 'r'));
        document.body.appendChild(im);
      });
    } else if (kind === 'exchange') {
      snow(13, mint, 10, 18, 40, 66, .48);
      dust(12, 'rgba(180,240,200,.8)', 1.2, 2.6, 36, 58, .40);
      var cd = document.createElement('img');
      cd.className = 'sfx-candles';
      cd.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(candleSVG());
      document.body.appendChild(cd);
    } else if (kind === 'noir') {
      var sw = document.createElement('div'); sw.className = 'sfx-sweep'; document.body.appendChild(sw);
      dust(24, 'rgba(255,240,205,.85)', 1.3, 3.0, 38, 60, .34);
      snow(9, gold, 11, 22, 52, 84, .40);
      var isFolder = /TOP-DOWN ANALYSIS/.test(visText());
      if (!isFolder) {
        var md = document.createElement('img');
        md.className = 'sfx-medal';
        md.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(medallionSVG('98'));
        document.body.appendChild(md);
      }
      [['tl', 'left:3px;top:3px'], ['tr', 'right:3px;top:3px']].forEach(function (c) {
        var im = document.createElement('img');
        im.className = 'sfx-corner ' + c[0];
        im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(flourishSVG());
        document.body.appendChild(im);
      });
    } else if (kind === 'ice') {
      var rt = document.createElement('div'); rt.className = 'sfx-reticle'; document.body.appendChild(rt);
      snow(18, ice, 9, 17, 30, 52, .55);
      dust(14, 'rgba(200,230,255,.75)', 1.2, 2.6, 30, 48, .34);
    } else if (kind === 'eve') {
      img('sfx-holly l', hollySVG()); img('sfx-holly r', hollySVG()); div('sfx-glowR');
      snow(9, gold, 10, 19, 44, 72, .5); snow(8, ['#ff9a9a', .9], 8, 15, 40, 66, .45);
      dust(14, 'rgba(255,200,170,.85)', 1.2, 2.6, 36, 58, .36);
    } else if (kind === 'candy') {
      div('sfx-band l'); div('sfx-band r');
      fall(12, mintSVG(), 9, 16, 44, 76, .55);
      dust(10, 'rgba(255,255,255,.8)', 1.2, 2.4, 34, 56, .32);
    } else if (kind === 'aurora') {
      div('sfx-aurora');
      var za = document.createElement('div'); za.className = 'sfx-dz';
      for (var ia = 0; ia < 40; ia++) { var sa = document.createElement('i'); sa.className = 'sfx-star'; var sza = .8 + Math.random() * 1.8;
        sa.style.cssText = 'left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 70).toFixed(1) + '%;width:' + sza.toFixed(1) + 'px;height:' + sza.toFixed(1) + 'px;animation-duration:' + (3 + Math.random() * 6).toFixed(1) + 's;animation-delay:-' + (Math.random() * 8).toFixed(1) + 's;opacity:.6';
        za.appendChild(sa); }
      document.body.appendChild(za);
      snow(7, ['#e6fff6', .8], 8, 14, 50, 80, .35);
    } else if (kind === 'gift') {
      div('sfx-ribbon l'); div('sfx-ribbon r'); div('sfx-glowG'); img('sfx-bow', bowSVG());
      ['#f2c94c', '#e3263a', '#ffe9a8', '#c11a28', '#2bb673'].forEach(function (c) { fall(3, confSVG(c), 5, 9, 30, 54, .55); });
      dust(10, 'rgba(255,230,170,.85)', 1.2, 2.6, 36, 58, .34);
    } else if (kind === 'lights') {
      var COL = ['#ff4d4d', '#ffd34d', '#4dff88', '#4db8ff', '#ff7ae0'];
      ['l', 'r'].forEach(function (side, si) {
        var w = div('sfx-lights ' + side);
        for (var y = 16, j = 0; y < 2400; y += 48, j++) { var b = document.createElement('i'); var c = COL[(j + si * 2) % COL.length];
          b.style.cssText = 'top:' + y + 'px;background:' + c + ';box-shadow:0 0 8px 2px ' + c + ';animation-duration:' + (1.6 + (j % 3) * .7).toFixed(1) + 's;animation-delay:-' + ((j * .37) % 2).toFixed(2) + 's';
          w.appendChild(b); }
      });
      snow(8, gold, 9, 16, 46, 76, .38);
    } else if (kind === 'frost') {
      img('sfx-frost l', frostSVG()); img('sfx-frost r', frostSVG()); img('sfx-moon', moonSVG());
      snow(24, ['#eef6ff', .8], 7, 15, 26, 46, .55);
      dust(18, 'rgba(230,240,255,.85)', 1, 2.2, 24, 40, .4);
    } else if (kind === 'hearth') {
      div('sfx-fire'); div('sfx-fireT');
      var ze = document.createElement('div'); ze.className = 'sfx-dz';
      for (var ie = 0; ie < 26; ie++) { var e = document.createElement('i'); e.className = 'em'; var sze = 1.5 + Math.random() * 2.6, ce = ['#ffb347', '#ff7a1a', '#ffd27a', '#ff5a1f'][ie % 4];
        e.style.cssText = 'left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (92 + Math.random() * 10).toFixed(1) + '%;width:' + sze.toFixed(1) + 'px;height:' + sze.toFixed(1) + 'px;background:' + ce + ';box-shadow:0 0 6px 1px ' + ce + ';animation-duration:' + (9 + Math.random() * 10).toFixed(1) + 's;animation-delay:-' + (Math.random() * 18).toFixed(1) + 's';
        ze.appendChild(e); }
      document.body.appendChild(ze);
    } else if (kind === 'velvet') {
      div('sfx-sweep'); div('sfx-glowV'); img('sfx-crown', crownSVG());
      snow(10, gold, 10, 18, 46, 76, .42); dust(16, 'rgba(235,215,255,.8)', 1.2, 2.6, 36, 58, .34);
    } else if (kind === 'oracle') {
      /* twinkling starfield */
      var z = document.createElement('div'); z.className = 'sfx-dz';
      for (var i = 0; i < 46; i++) {
        var s = document.createElement('i'); s.className = 'sfx-star';
        var sz = .8 + Math.random() * 1.8;
        s.style.cssText = 'left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 100).toFixed(1) + '%;' +
          'width:' + sz.toFixed(1) + 'px;height:' + sz.toFixed(1) + 'px;' +
          'animation-duration:' + (4 + Math.random() * 6).toFixed(1) + 's;animation-delay:-' + (Math.random() * 8).toFixed(1) + 's;' +
          'opacity:.5;' + (i % 9 === 0 ? 'background:#f6dfa4' : '');
        z.appendChild(s);
      }
      document.body.appendChild(z);
      var ns = document.createElement('img');
      ns.className = 'sfx-north';
      ns.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(starSVG());
      document.body.appendChild(ns);
      snow(10, lilac, 9, 16, 46, 74, .42);
      dressOracleFrame();
    }
    current = kind;
    watch();
    return kind;
  }

  /* follow in-app navigation: recolor the moment a new folder paints */
  function watch() {
    if (observing || typeof MutationObserver === 'undefined') return;
    observing = true;
    new MutationObserver(function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var k = detect();
        if (k !== current) apply(k);
      }, 650);
    }).observe(document.body, { childList: true, subtree: true });
  }

  return { apply: apply, clear: clear, detect: detect, watch: watch, ver: VERSION };
})();

/* ---------- boot: dress whatever page is showing, and follow the owner ---------- */
(function () {
  function boot() {
    try {
      var cur = document.documentElement.getAttribute('data-sfx-dress'), want = window.SFX_DRESS.detect();
      if (cur && want === cur) return;
      var k = window.SFX_DRESS.apply(want);
      document.documentElement.setAttribute('data-dress-ver', (window.SFX_DRESS && window.SFX_DRESS.ver) || '?');
      document.documentElement.setAttribute('data-dress-kind', k || '?');
      try { console.log('[dress] ' + ((window.SFX_DRESS && window.SFX_DRESS.ver) || '?') + ' -> ' + k); } catch (e) { }
    } catch (e) { try { console.log('[dress] FAIL ' + e.message); } catch (e2) { } }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  /* the shell swaps screens in place — re-check when it does */
  setInterval(boot, 900);   /* v2.3.20 cheap: the folder is read from the app, the page is only re-dressed when it changes */
})();
