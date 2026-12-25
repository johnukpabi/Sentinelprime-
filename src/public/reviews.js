/* ⭐ v2.3.12 — REAL member reviews.
   Members: "⭐ Leave a review" button (More tab, above the Owner button) + a middle-screen ask right after a real 98 TP hit.
   Owner: ⭐ REVIEWS card in 👑 Owner panel › Members — approve / hide / reply / delete, copy the review-request message.
   Only approved reviews from signed-in members appear on the /join page. Nothing is invented. */
(function () {
  'use strict';
  if (window.__SFX_RV) return; window.__SFX_RV = 1;
  var G = '#f2c94c', MINE = null, ASKED = false, OWN = null, OWN_AT = 0, busy = false;
  var X = function (t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var STARS = function (n, big) { var s = ''; for (var i = 1; i <= 5; i++) s += '<span style="color:' + (i <= n ? G : '#3a3d45') + '">★</span>'; return '<span style="letter-spacing:' + (big ? 4 : 2) + 'px">' + s + '</span>'; };
  var isOwner = function () { try { return !!(ME && ME.owner && !ME.viewer); } catch (e) { return false; } };
  var isPublicGuest = function () { try { return !!(ME && ME.guest); } catch (e) { return false; } };
  var j = function (u, b) { return fetch(u, b ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b), credentials: 'same-origin' } : { cache: 'no-store', credentials: 'same-origin' }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (x) { if (!r.ok && !x.error) x.error = 'HTTP ' + r.status; return x; }); }); };
  var tst = function (t) { try { toast(t, 3200); } catch (e) { } };

  var REQ_MSG = 'Hello family 👋🏾\n\nIf Sentinel FX Prime / OBSIDIAN 98 has helped your trading, please take 1 minute to leave an honest review inside the app:\n\n📲 Open the app → More → ⭐ Leave a review\n(or tap the stars when the app asks you after a TP hit)\n\nGood or bad, every review helps us improve and helps new traders decide. Thank you 🙏🏾\n\n— Greg Ballerz · GB_FX';

  /* ── styles ─────────────────────────────────────────────────────────────── */
  var css = document.createElement('style');
  css.textContent = '#rvOv{position:fixed;inset:0;z-index:10050;background:rgba(0,0,0,.78);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px}' +
    '#rvBox{width:100%;max-width:420px;max-height:92vh;overflow:auto;background:linear-gradient(160deg,#16120a,#08080a 55%,#0d0b06);border:1.5px solid #8a6210;border-radius:22px;padding:18px 16px 16px;box-shadow:0 0 0 1px rgba(242,201,76,.15),0 20px 60px rgba(0,0,0,.7),0 0 40px rgba(242,201,76,.12);color:#eef1f5;font:15px/1.45 Inter,system-ui,sans-serif;animation:rvIn .28s ease-out}' +
    '@keyframes rvIn{from{transform:scale(.92);opacity:0}to{transform:none;opacity:1}}' +
    '#rvBox h3{margin:0;padding:0;border:0!important;background:none;font:900 17px Orbitron,system-ui;letter-spacing:.06em;color:' + G + ';text-align:center}#rvBox .sub{color:#aab2bc;font-size:13px;text-align:center;margin-top:4px;border:0!important;padding-top:0!important}' +
    '#rvSt{display:flex;justify-content:center;gap:6px;margin:14px 0 4px}#rvSt button{background:none;border:0;font-size:40px;line-height:1;color:#3a3d45;cursor:pointer;padding:0 2px;transition:transform .12s}#rvSt button.on{color:' + G + ';text-shadow:0 0 14px rgba(242,201,76,.55)}#rvSt button:active{transform:scale(1.25)}' +
    '#rvLbl{text-align:center;color:#ffe9a8;font-weight:800;min-height:20px;font-size:13.5px}' +
    '#rvBox textarea,#rvBox input{width:100%;box-sizing:border-box;margin-top:9px;padding:11px 12px;border-radius:12px;border:1.5px solid #2f323a;background:#050608;color:#fff;font:15px Inter,system-ui}#rvBox textarea{min-height:96px;resize:vertical}' +
    '#rvBox .row{display:flex;gap:8px}#rvBox .row input{flex:1}' +
    '#rvBox .go{width:100%;margin-top:12px;padding:14px;border:0;border-radius:13px;font:900 15px Inter,system-ui,sans-serif;background:linear-gradient(180deg,#f6cc4c,#cc7e0b);color:#1a1205;cursor:pointer}#rvBox .lt{width:100%;margin-top:8px;padding:11px;border-radius:12px;border:1.5px solid #2f323a;background:#101116;color:#cbd5e1;font:700 14px Inter,system-ui,sans-serif;cursor:pointer}' +
    '#rvBox .ms{color:#fca5a5;font-size:13px;min-height:16px;margin-top:6px;text-align:center}#rvBox .nt{color:#7c8590;font-size:11.5px;text-align:center;margin-top:8px}' +
    '.rvBtn{width:100%;margin-top:14px;padding:13px;border-radius:13px;border:1.5px solid #8a6210;background:linear-gradient(135deg,#1a1406,#0a0907);color:' + G + ';font:900 15px Inter,system-ui,sans-serif;cursor:pointer}' +
    '#rvOwn{margin-top:14px;border:1.5px solid #8a6210;border-radius:16px;background:linear-gradient(160deg,#141008,#08080a);padding:13px}#rvOwn .it{border-top:1px solid #1d1f25;padding:10px 0}#rvOwn .b{display:inline-block;padding:7px 11px;margin:6px 6px 0 0;border-radius:10px;border:1px solid #2f323a;background:#101116;color:#eef1f5;font:700 12.5px Inter,system-ui,sans-serif;cursor:pointer}#rvOwn .b.ok{border-color:#1f6b3e;color:#2bf07a}#rvOwn .b.no{color:#fca5a5}#rvOwn .pill{font:800 10.5px Inter,system-ui,sans-serif;border-radius:20px;padding:2px 8px;margin-left:6px}';
  document.head.appendChild(css);

  /* ── member: the review box ─────────────────────────────────────────────── */
  var WORDS = ['', 'Poor', 'Not great', 'Okay', 'Very good', 'Excellent'];
  function open(why) {
    if (document.getElementById('rvOv')) return;
    var m = MINE && MINE.mine, st = m ? m.stars : 0, win = why === 'ask' && MINE && MINE.win;
    var ov = document.createElement('div'); ov.id = 'rvOv';
    var head = win ? '🎯 TP HIT · ' + X(win.sym) : (m ? '⭐ YOUR REVIEW' : '⭐ RATE SENTINEL FX PRIME');
    var sub = win ? 'Another target just landed. How is Sentinel FX Prime working for you?' : (m ? (m.st === 'ok' ? '✅ Your review is live on the join page. You can edit it below.' : m.st === 'hide' ? 'Your review is not shown right now. You can edit it below.' : '⏳ Your review is waiting for the owner to check it.') : 'Tell other traders about your honest experience.');
    ov.innerHTML = '<div id="rvBox"><h3>' + head + '</h3><div class="sub">' + sub + '</div>' +
      '<div id="rvSt">' + [1, 2, 3, 4, 5].map(function (i) { return '<button data-s="' + i + '" aria-label="' + i + ' stars">★</button>'; }).join('') + '</div><div id="rvLbl"></div>' +
      '<textarea id="rvTx" maxlength="600" placeholder="What do you like? What should be better? (e.g. the 98 signals, the alerts, the lot calculator…)">' + X(m ? m.text : '') + '</textarea>' +
      '<div class="row"><input id="rvNm" maxlength="40" placeholder="Your name" value="' + X(m ? m.fullName : (MINE && MINE.name) || '') + '"><input id="rvCt" maxlength="30" placeholder="City (optional)" value="' + X(m ? m.city : '') + '"></div>' +
      '<button class="go" id="rvGo">' + (m ? 'UPDATE MY REVIEW' : 'SEND MY REVIEW') + '</button><button class="lt" id="rvLt">' + (why === 'ask' ? 'Maybe later' : 'Close') + '</button>' +
      '<div class="ms" id="rvMs"></div><div class="nt">Shown with your first name and last initial (e.g. "Tunde A.") after the owner approves it.</div></div>';
    document.body.appendChild(ov);
    var paint = function () { ov.querySelectorAll('#rvSt button').forEach(function (b) { b.classList.toggle('on', +b.dataset.s <= st); }); document.getElementById('rvLbl').textContent = WORDS[st] || 'Tap the stars'; };
    ov.querySelectorAll('#rvSt button').forEach(function (b) { b.onclick = function () { st = +b.dataset.s; paint(); }; }); paint();
    var close = function () { ov.remove(); };
    document.getElementById('rvLt').onclick = function () { if (why === 'ask' && !m) j('api/review', { later: true }).catch(function () { }); close(); };
    ov.addEventListener('click', function (e) { if (e.target === ov) document.getElementById('rvLt').click(); });
    document.getElementById('rvGo').onclick = function () {
      var ms = document.getElementById('rvMs'), b = this;
      if (!st) { ms.textContent = 'Tap the stars first (1 to 5)'; return; }
      var tx = document.getElementById('rvTx').value.trim(); if (tx.length < 8) { ms.textContent = 'Write a few words about your experience'; return; }
      if (isOwner()) { ms.style.color = '#ffe9a8'; ms.textContent = '👑 Owner preview: this is exactly what members see. Owner reviews are not saved.'; return; }
      b.disabled = true; b.textContent = 'Sending…';
      j('api/review', { stars: st, text: tx, name: document.getElementById('rvNm').value, city: document.getElementById('rvCt').value }).then(function (r) {
        if (r.error) { ms.textContent = r.error; b.disabled = false; b.textContent = m ? 'UPDATE MY REVIEW' : 'SEND MY REVIEW'; return; }
        document.getElementById('rvBox').innerHTML = '<h3>🙏 THANK YOU</h3><div style="text-align:center;font-size:34px;margin:12px 0">' + STARS(st, 1) + '</div><div class="sub">Your review was sent. It goes live on the join page as soon as the owner checks it.</div><button class="go" id="rvOk">DONE</button>';
        document.getElementById('rvOk').onclick = close; load();
      }).catch(function () { ms.textContent = 'No connection — try again'; b.disabled = false; });
    };
  }
  window.sfxReview = open;

  function load() {
    /* The review state endpoint is member-only. Owner mode has its separate
       /api/owner/reviews path below, so avoid an expected 404 on every refresh. */
    if (typeof ME === 'undefined' || !ME) return;
    if (isPublicGuest() || isOwner()) { MINE = null; place(); return; }
    if (busy) return; busy = true;
    j('api/review/mine').then(function (r) { busy = false; if (!r || r.error || r.can == null) return; MINE = r; place();
      if (r.ask && !ASKED && !document.hidden && !document.getElementById('rvOv')) { ASKED = true; setTimeout(function () { open('ask'); }, 1500); }
    }).catch(function () { busy = false; });
  }
  /* "⭐ Leave a review" button above every 👑 Owner button in More (members see it; owner sees a preview) */
  function place() {
    var ok = (MINE && MINE.can) || isOwner();
    document.querySelectorAll('#bOwner').forEach(function (o) {
      var p = o.previousElementSibling; if (p && p.classList && p.classList.contains('rvBtn')) { if (!ok) p.remove(); return; }
      if (!ok) return;
      var b = document.createElement('button'); b.className = 'rvBtn'; b.type = 'button';
      b.innerHTML = MINE && MINE.mine ? '⭐ My review · ' + STARS(MINE.mine.stars) : '⭐ Leave a review';
      b.onclick = function () { open('btn'); }; o.parentNode.insertBefore(b, o);
    });
  }

  /* ── owner: ⭐ REVIEWS card in Owner panel › Members ───────────────────── */
  function ownCall(b) { var k = ''; try { k = owKey; } catch (e) { } return j('api/owner/reviews', Object.assign({ key: k, did: (typeof DID !== 'undefined' ? DID : '') }, b || {})); }
  function ownHTML() {
    var R = OWN; if (!R) return '<b style="color:' + G + ';font:900 14px Orbitron">⭐ REVIEWS</b><div style="color:#9aa3ad;font-size:12.5px;margin-top:6px">Loading…</div>';
    var P = R.pub, top = '<div style="display:flex;align-items:center;gap:10px"><b style="flex:1;color:' + G + ';font:900 14px Orbitron;letter-spacing:.05em">⭐ MEMBER REVIEWS</b>' + (R.pending ? '<span class="pill" style="background:#3a2a05;color:#ffe9a8">' + R.pending + ' to check</span>' : '') + '</div>' +
      '<div style="display:flex;align-items:center;gap:12px;margin-top:8px"><div style="font:900 30px Orbitron;color:#ffe9a8">' + (P.n ? P.avg.toFixed(1) : '—') + '</div><div><div>' + STARS(Math.round(P.avg)) + '</div><div style="color:#9aa3ad;font-size:12px">' + P.n + ' live on /join · ' + R.pending + ' waiting · ' + R.hidden + ' hidden</div></div></div>' +
      '<div style="margin-top:8px"><span class="b" data-rvc="1">📋 Copy the review-request message</span><a class="b" href="/join" target="_blank" style="text-decoration:none">🔗 See the join page</a></div>';
    var L = R.list.map(function (r) {
      var badge = r.st === 'pending' ? '<span class="pill" style="background:#3a2a05;color:#ffe9a8">⏳ waiting</span>' : r.st === 'ok' ? '<span class="pill" style="background:#0d2a18;color:#2bf07a">✅ live</span>' : '<span class="pill" style="background:#2a0d0d;color:#fca5a5">🙈 hidden</span>';
      return '<div class="it"><div>' + STARS(r.stars) + badge + (r.p98 ? '<span class="pill" style="background:#1a1406;color:' + G + '">🖤 98</span>' : '') + '</div><div style="margin-top:4px">' + X(r.text) + '</div>' +
        '<div style="color:#9aa3ad;font-size:12px;margin-top:4px">' + X(r.fullName) + (r.city ? ' · ' + X(r.city) : '') + ' · shown as "' + X(r.name) + '" · ' + new Date(r.edited || r.t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '</div>' +
        (r.reply ? '<div style="margin-top:5px;padding:7px 9px;border-left:3px solid #8a6210;background:#0d0a03;border-radius:6px;font-size:12.5px;color:#e8d9a8"><b>Your reply:</b> ' + X(r.reply) + '</div>' : '') +
        '<div>' + (r.st !== 'ok' ? '<span class="b ok" data-rvo="approve" data-id="' + r.id + '">✅ Approve</span>' : '') + (r.st !== 'hide' ? '<span class="b" data-rvo="hide" data-id="' + r.id + '">🙈 Hide</span>' : '') + '<span class="b" data-rvo="reply" data-id="' + r.id + '">💬 Reply</span><span class="b no" data-rvo="delete" data-id="' + r.id + '">🗑 Delete</span></div></div>';
    }).join('');
    return top + (L || '<div style="color:#9aa3ad;font-size:12.5px;margin-top:10px;line-height:1.45">No reviews yet. Send the request message to your members (button above). Members are also asked automatically after a 98 TP hits.</div>');
  }
  function ownPaint() { var c = document.getElementById('rvOwn'); if (c) c.innerHTML = ownHTML(); }
  function ownLoad(force) { if (!force && Date.now() - OWN_AT < 60e3) return; OWN_AT = Date.now(); ownCall({ op: 'list' }).then(function (r) { if (r && r.rv) { OWN = r.rv; ownPaint(); } }).catch(function () { }); }
  function ownPlace() {
    var g = document.querySelector('#ownerTab [data-owg="mem"]'); if (!g || document.getElementById('rvOwn')) return;
    var c = document.createElement('div'); c.id = 'rvOwn'; c.innerHTML = ownHTML(); g.insertBefore(c, g.firstChild); ownLoad();
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-rvo],[data-rvc]'); if (!t) return;
    if (t.dataset.rvc) { var done = function () { tst('📋 Copied — paste it in your WhatsApp / Telegram groups'); }; try { navigator.clipboard.writeText(REQ_MSG).then(done, function () { prompt('Copy this message:', REQ_MSG); }); } catch (x) { prompt('Copy this message:', REQ_MSG); } return; }
    var op = t.dataset.rvo, b = { op: op, id: t.dataset.id };
    if (op === 'delete' && !confirm('Delete this review for good?')) return;
    if (op === 'reply') { var cur = (OWN && OWN.list.find(function (r) { return r.id === b.id; }) || {}).reply || ''; var v = prompt('Your public reply (shown under the review):', cur); if (v == null) return; b.reply = v; }
    ownCall(b).then(function (r) { if (r.error) tst(r.error); if (r.rv) { OWN = r.rv; ownPaint(); } if (!r.error) tst(op === 'approve' ? '✅ Live on the join page' : op === 'hide' ? '🙈 Hidden' : op === 'delete' ? '🗑 Deleted' : '💬 Reply saved'); }).catch(function () { tst('No connection'); });
  });

  var tm = null;
  new MutationObserver(function () { if (tm) return; tm = setTimeout(function () { tm = null; place(); if (isOwner() || (typeof owKey !== 'undefined' && owKey)) ownPlace(); }, 250); }).observe(document.body, { childList: true, subtree: true });
  addEventListener('sfx-identity', load);
  setTimeout(load, 20e3); setInterval(function () { if (!document.hidden) load(); }, 15 * 60e3);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(load, 3000); });
})();
