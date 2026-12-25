/* 🎄 OBSIDIAN 98 — Christmas carols: soft instruments instantly, real choir a moment later.
   Nothing to download for the first sound: the notes are played live by the phone.
   The real public-domain choir recordings then fade in underneath as they arrive and take over.
   App only: silence the moment the screen is left, back when you return. No button on the board. */
(function () {
  'use strict';
  if (window.__SFX_XMAS) return;
  window.__SFX_XMAS = 1;

  var KEY = 'sfx.xmas', PAUSED = true;   /* John: pause all songs for now */
  try { localStorage.setItem(KEY, 'off'); } catch (e) { }

  /* ── real recordings (public domain, LibriVox Christmas Carol Collection 2015) ───────── */
  /* v2.3.05 owner: "change that Christmas songs to real Christmas songs" — full studio recordings of the
     best-known Christmas songs (United States Air Force Band of Mid-America, 2020 — US Government work,
     public domain). Served from the server's data folder, not packed into the app. */
  /* v2.3.11 owner: "the song background must be actual singing" — every track is now SUNG by a choir or singer
     (U.S. Army Band "Pershing's Own" Chorus — Christmas With The Chorus; USAF Singing Sergeants; Beniamino Gigli).
     All public domain (US Government works / pre-1930 recording). */
  var REAL = [
    { f: '01', n: 'Joy to the World — Army Chorus' },
    { f: '02', n: 'Hark! The Herald Angels Sing — Army Chorus' },
    { f: '03', n: 'Silent Night — Army Chorus' },
    { f: '04', n: 'Angels We Have Heard on High — a cappella' },
    { f: '05', n: 'O Come All Ye Faithful (Adeste Fideles) — Gigli' },
    { f: '06', n: 'Good King Wenceslas — Army Chorus' },
    { f: '07', n: 'O Christmas Tree — Army Chorus' },
    { f: '08', n: "Here We Come A-Wassailing — Singing Sergeants" },
    { f: '09', n: 'Gesù Bambino — Army Chorus' },
    { f: '10', n: "Lo, How a Rose E'er Blooming — Army Chorus" }
  ];
  var REAL_ONLY = true;   /* no synthetic bells any more — only the real songs play */
  var AUD = '/xmas/song/', fails = 0;
  var cur = 0, el = null, realOn = false, started = false;

  /* ── v2.3.45 John: "make each folder I open play a song that represents them, but homepage plays Christmas songs".
     HOME keeps the carols. Every other folder plays its own piece (loops, resumes where you left it, cross-fades
     when you move). All public-domain recordings except where credited (see /music-credits.html). ───────── */
  var FS = {
    anubis:   'Anubis — the god king',
    obsidian: 'Obsidian 98 — the panther',
    sniper:   'Sniper X 90 — precision',
    super:    'Super Signal — the champion',
    wallst:   'Wall Street — gold and money',
    oracle:   'Oracle — midnight',
    signals:  'Signals',
    analysis: 'Analysis',
    lots:     'Lots',
    trade:    'Trade',
    news:     'News',
    settings: 'Settings',
    owner:    'Owner — royal'
  };
  /* dress kinds (one per folder, from dress.js) → song */
  var KIND2 = { candy: 'signals', aurora: 'analysis', gift: 'lots', lights: 'trade', frost: 'news', hearth: 'settings',
    velvet: 'owner', noir: 'obsidian', ice: 'sniper', champion: 'super', exchange: 'wallst', oracle: 'oracle' };
  var VOLF = 0.55, mode = 'carols', fpos = {}, bad = {};
  function want() {
    var k = null;
    try { if (typeof tab !== 'undefined' && tab === 'goat') k = 'anubis'; } catch (e) { }
    if (!k) { try { var d = window.SFX_DRESS && window.SFX_DRESS.detect ? window.SFX_DRESS.detect() : null; k = d && d !== 'eve' ? KIND2[d] || null : null; } catch (e) { } }
    return k && FS[k] && !bad[k] ? k : 'carols';
  }
  function fadeKill(a) {
    if (!a) return; a.onended = null; a.ontimeupdate = null; a.onerror = null;
    var v = a.volume || 0, t = setInterval(function () { v -= 0.09; if (v <= 0) { clearInterval(t); try { a.pause(); a.removeAttribute('src'); a.load(); } catch (e) { } } else { try { a.volume = v; } catch (e) { } } }, 40);
  }
  function playFolder(k) {
    fadeKill(el);
    var me = el = new Audio('/fsong/' + k + '.mp3?v=1');
    me.preload = 'auto'; me.loop = true; me.volume = 0;
    me.onerror = function () { if (me !== el) return; bad[k] = 1; realOn = false; el = null; mode = 'carols'; if (started && !document.hidden) realPlay(cur); };
    if (fpos[k]) me.addEventListener('loadedmetadata', function () { try { me.currentTime = fpos[k] % (me.duration || 1e9); } catch (e) { } }, { once: true });
    var p = me.play(); if (!p || !p.then) return;
    p.then(function () { if (me !== el) return; realOn = true; fails = 0;
      var v = 0, up = setInterval(function () { v = Math.min(1, v + 0.07); try { me.volume = VOLF * v; } catch (e) { } if (v >= 1 || me !== el) clearInterval(up); }, 100);
    }).catch(function () { realOn = false; });
  }
  setInterval(function () {
    var w = want(); if (w === mode) return;
    if (mode !== 'carols' && el) { try { fpos[mode] = el.currentTime; } catch (e) { } }
    mode = w;
    if (!started || document.hidden) { if (el) { fadeKill(el); el = null; } return; }
    if (mode === 'carols') realPlay(cur, true); else playFolder(mode);
  }, 600);

  /* ── the instrument that starts instantly ──────────────────────────────────────────── */
  var F = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00
  };
  /* Silent Night, slow 3/4 — the sweetest of the set, kept as the fallback instrument part */
  var SONG = { beat: 0.92, m: [
    ['G3', 3], ['G3', 3], ['C5', 1], ['C5', 2], ['C5', 3], ['A4', 3],
    ['C5', 1], ['C5', 2], ['C5', 3], ['A4', 3],
    ['C5', 2], ['E5', 1], ['G5', 3], ['G5', 2], ['E5', 1], ['A5', 3],
    ['G5', 3], ['E5', 2], ['D5', 1], ['C5', 2], ['A4', 1], ['G4', 3]
  ] };

  var ACX = null, master = null, timer = null, playing = false, ni = 0, nextT = 0;

  function pref() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function ACTX() { return window.AudioContext || window.webkitAudioContext; }

  function init() {
    if (ACX || !ACTX()) return;
    ACX = new (ACTX())();
    master = ACX.createGain(); master.gain.value = 0.26;
    var dly = ACX.createDelay(1), fb = ACX.createGain(), wet = ACX.createGain();
    dly.delayTime.value = 0.38; fb.gain.value = 0.22; wet.gain.value = 0.16;
    master.connect(dly); dly.connect(fb); fb.connect(dly); dly.connect(wet);
    var out = ACX.createDynamicsCompressor();
    master.connect(out); wet.connect(out); out.connect(ACX.destination);
  }

  /* music-box bell: soft sine body, a shimmer an octave up, a warm octave below */
  function bell(freq, t, dur) {
    var env = ACX.createGain(); env.connect(master);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.19, t + 0.06);
    env.gain.setTargetAtTime(0.0001, t + 0.06, Math.max(0.20, dur * 0.6));
    var o1 = ACX.createOscillator(); o1.type = 'sine'; o1.frequency.value = freq;
    var o2 = ACX.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 2;
    var o3 = ACX.createOscillator(); o3.type = 'triangle'; o3.frequency.value = freq / 2;
    var g2 = ACX.createGain(); g2.gain.value = 0.10;
    var g3 = ACX.createGain(); g3.gain.value = 0.16;
    o1.connect(env); o2.connect(g2); g2.connect(env); o3.connect(g3); g3.connect(env);
    var end = t + Math.max(1.6, dur + 1.2);
    [o1, o2, o3].forEach(function (o) { o.start(t); o.stop(end); });
  }

  function schedule() {
    if (!playing || !ACX) return;
    if (realOn || REAL_ONLY) return;          /* the real song is playing — the instrument rests */
    var ahead = ACX.currentTime + 0.8, guard = 0;
    while (nextT < ahead && guard++ < 120) {
      if (ni >= SONG.m.length) { ni = 0; nextT += 2.2; continue; }   /* breath, then round again */
      var nt = SONG.m[ni++], f = F[nt[0]], dur = nt[1] * SONG.beat;
      if (f) bell(f, nextT, dur);
      nextT += dur;
    }
  }

  /* ── the real recordings: load quietly in the background, play one, then the next ───── */
  function realPlay(i, resumeAt) {
    if (!REAL.length || mode !== 'carols') return;   /* v2.3.45 carols belong to HOME only */
    cur = ((i % REAL.length) + REAL.length) % REAL.length;
    try { fadeKill(el); } catch (e) { }
    el = new Audio(AUD + REAL[cur].f + '.mp3?v=sung1');
    el.preload = 'auto';
    /* v2.1.97 owner: "a bit slower" — the choir plays at 88 % of tempo, unhurried and sweet.
       (preservesPitch is on, so the voices stay in their true key) */
    try { el.preservesPitch = true; el.mozPreservesPitch = true; el.webkitPreservesPitch = true; el.playbackRate = 0.88; } catch (e) { }
    el.volume = 0;
    /* when a recording ends: the bells cover the gap at once, the next carol follows */
    el.onended = function () {
      if (!started || document.hidden || mode !== 'carols') return;
      realOn = false;
      setTimeout(function () { if (started && !document.hidden) realPlay(cur + 1); }, 600);   /* straight into the next song */
    };
    /* fade the recording out over its last second so the hand-back to the bells is smooth */
    el.ontimeupdate = function () {
      try { var d = el.duration; if (d && isFinite(d) && d - el.currentTime < 1.2) el.volume = Math.max(0, 0.62 * (d - el.currentTime) / 1.2); } catch (e) { }
    };
    el.onerror = function () { realOn = false; if (started && ++fails < REAL.length * 2) setTimeout(function () { if (started && !document.hidden) realPlay(cur + 1); }, 2500); };
    var p = el.play();
    if (!p || !p.then) return;
    p.then(function () {
      if (resumeAt && el.duration && isFinite(el.duration)) { try { el.currentTime = 0; } catch (e) { } }
      try { el.playbackRate = 0.88; } catch (e) { }
      realOn = true; fails = 0;
      /* fade the choir up under the bells, then let the bells fall away */
      var v = 0, up = setInterval(function () {
        v = Math.min(1, v + 0.08);
        try { el.volume = 0.62 * v; master.gain.value = 0.26 * (1 - v * 0.85); } catch (e) { }
        if (v >= 1) clearInterval(up);
      }, 120);
    }).catch(function () { realOn = false; if (started) schedule(); });      /* still locked or no data */
  }

  function start() {
    if (PAUSED || !ACTX() || pref() === 'off') { stop(); return; }
    init();
    if (ACX.state === 'suspended') { try { ACX.resume(); } catch (e) { } }
    if (!playing) { playing = true; if (nextT < ACX.currentTime) nextT = ACX.currentTime + 0.15; }
    started = true;
    schedule();
    if (!timer) timer = setInterval(schedule, 200);
    if (el) { var p = el.play(); if (p && p.catch) p.catch(function () { }); }
    else { mode = want(); if (mode === 'carols') realPlay(cur, true); else playFolder(mode); }        /* first real carol; the bells start at once either way */
  }

  function stop() {
    playing = false; started = false;
    if (timer) { clearInterval(timer); timer = null; }
    if (el) { try { el.pause(); } catch (e) { } }
    if (ACX && ACX.state === 'running') { try { ACX.suspend(); } catch (e) { } }
  }

  function boot() {
    if (!ACTX()) return;
    /* the one unlock phones demand — any touch anywhere */
    ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(function (ev) {
      document.addEventListener(ev, function () { if (!started) start(); }, { capture: true, passive: true });
    });
    /* v2.2.12 owner, 14 Dec: "This music is playing in background". One event was doing all the work,
       and on several Android builds visibilitychange arrives late — or not at all when the screen is
       locked — while Chrome happily keeps an <audio> element alive once it has started. So four signals
       are watched instead of one, the carol is RELEASED rather than muted (pause alone can leave the
       stream held open), and a one-second watchdog catches any state the events missed. */
    function silence() { stop(); try { if (el) { el.pause(); el.onended = null; el.ontimeupdate = null; el.removeAttribute('src'); try { el.load(); } catch (e) { } el = null; } realOn = false; } catch (e) { } }
    document.addEventListener('visibilitychange', function () { if (document.hidden) silence(); else start(); });
    window.addEventListener('pagehide', silence);
    window.addEventListener('blur', function () { setTimeout(function () { if (document.hidden) silence(); }, 150); });
    document.addEventListener('freeze', silence);
    document.addEventListener('resume', function () { if (!document.hidden) start(); });
    ['pointercancel', 'touchcancel'].forEach(function (ev) { document.addEventListener(ev, function () { if (document.hidden) silence(); }, { capture: true, passive: true }); });
    setInterval(function () { try { if (document.hidden && (started || (el && !el.paused) || (ACX && ACX.state === 'running'))) silence(); } catch (e) { } }, 1000);
    start();                                   /* try straight away if the browser allows */
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
