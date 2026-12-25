# v1.9.52r — owner Nov 16 (screenshot 144615): "Prime x and xll show have these also" = the Setups | Performance bar (no Analysis) on
#   PRIME X and PRIME X II; "the back options still not working properly" = rebuilt back button: Android WebView skips history entries that
#   were added without a tap (p re-armed after each back), so back now walks a real stack built only on taps:
#   signal page → Performance → tab → Home → leave. Apply on v1952p + patch q.
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a[:80],s.count(a)); return s.replace(a,b)
p='app/src/public/app.js'; s=open(p).read(); assert 'v1.9.52r' not in s and 'v1.9.52q' in s
i=s.index('\n/* v1.9.52p 📱 phone BACK button'); s=s[:i]+'\n'
s += r'''
/* v1.9.52r PRIME X / PRIME X II · Setups | Performance (owner Nov 16 — like Signals, no Analysis) */
var PXV = (function () {
  var v = 'set', obs = {};
  function roots() { return [document.getElementById('txEdge'), document.getElementById('txIsd')].filter(Boolean); }
  function kind(c) { if (c.classList.contains('pxh')) return 'b'; if (c.classList.contains('dcbox')) return 'p';
    var t = (c.textContent || '').trim().slice(0, 40); if (/^📊 LIVE RECORD/.test(t)) return 'b'; if (/^👑 Owner only · test results/.test(t)) return 'p'; return 's'; }
  function tag(r) { for (var i = 0; i < r.children.length; i++) { var c = r.children[i], k = kind(c); c.classList.toggle('pvP', k === 'p'); c.classList.toggle('pvB', k === 'b'); } r.setAttribute('data-pv', v); }
  function seg() {
    var sw = document.getElementById('pxSw'); if (!sw) return;
    var g = document.getElementById('pxSeg');
    if (!g) { g = document.createElement('div'); g.id = 'pxSeg'; g.className = 'tx-seg'; g.innerHTML = '<button data-v="set">Setups</button><button data-v="perf">Performance</button>';
      g.addEventListener('click', function (e) { e.stopPropagation(); var b = e.target.closest('button'); if (!b) return; set(b.getAttribute('data-v')); window.scrollTo(0, 0); }); sw.appendChild(g); }
    g.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-v') === v); });
  }
  function set(x) { v = x === 'perf' ? 'perf' : 'set'; roots().forEach(tag); seg(); }
  function tick() { seg(); roots().forEach(function (r) { if (!obs[r.id] || obs[r.id].el !== r) { var o = new MutationObserver(function () { tag(r); }); o.observe(r, { childList: true }); obs[r.id] = { el: r, o: o }; tag(r); } if (r.getAttribute('data-pv') !== v) tag(r); }); }
  setInterval(function () { try { tick(); } catch (e) { } }, 700);
  var css = document.createElement('style');
  css.textContent = '#pxSw{flex-wrap:wrap}#pxSeg{flex:1 1 100%;margin-top:4px}#pxSeg button{border:0!important;background:none;color:#b8bec9}#pxSeg button.on{background:var(--tx-grad)!important;color:#071018!important}' +
    '#txEdge[data-pv=perf]>:not(.pvP):not(.pvB),#txIsd[data-pv=perf]>:not(.pvP):not(.pvB){display:none!important}#txEdge[data-pv=set]>.pvP,#txIsd[data-pv=set]>.pvP{display:none!important}';
  document.head.appendChild(css);
  return { get: function () { return v; }, set: set, reset: function () { if (v !== 'set') set('set'); } };
})();

/* v1.9.52r 📱 phone BACK button — a real stack built only on taps (the WebView skips entries added without a tap) */
(function () {
  var IGN = 0, APPLY = false, lastTab = null;
  function fdOpen() { var o = document.getElementById('fdO'); return !!(o && o.style.display !== 'none'); }
  function sgOpen() { try { return tab === 'signal' && !!document.querySelector('#txSetups #txBack, #txSetups #txFbBack'); } catch (e) { return false; } }
  function cur() { var t = typeof tab !== 'undefined' ? tab : 'home'; return { gbk: 1, tab: t, pv: (t === 'edge' || t === 'isd') ? PXV.get() : 'set', sg: sgOpen() ? 1 : 0, fd: fdOpen() ? 1 : 0 }; }
  function lvl(x) { return (x.tab && x.tab !== 'home' ? 1 : 0) + (x.pv === 'perf' ? 1 : 0) + (x.sg ? 1 : 0) + (x.fd ? 1 : 0); }
  function same(a, b) { return a.tab === b.tab && a.pv === b.pv && a.sg === b.sg && a.fd === b.fd; }
  function base() { return { gbk: 1, d: 0, tab: 'home', pv: 'set', sg: 0, fd: 0 }; }
  function other() { var h = history.state; return !!(h && !h.gbk && (h.pc || h.pfv)); }
  function sync() {
    if (APPLY || IGN || other()) return;
    var s = history.state && history.state.gbk ? history.state : null; if (!s) { try { history.replaceState(base(), ''); } catch (e) { } s = base(); }
    var c = cur(); if (same(c, s)) return;
    var L1 = lvl(s), L2 = lvl(c);
    try {
      if (L2 > L1) { c.d = (s.d || 0) + 1; history.pushState(c, ''); }
      else if (L2 < L1) { var n = Math.min(s.d || 0, L1 - L2); c.d = (s.d || 0) - n; if (n > 0) { IGN = 1; history.go(-n); setTimeout(function () { if (IGN) { IGN = 0; try { history.replaceState(c, ''); } catch (e) { } } }, 700); history._gbkNext = c; } else history.replaceState(c, ''); }
      else { c.d = s.d || 0; history.replaceState(c, ''); }
    } catch (e) { }
  }
  function apply(ns) {
    APPLY = true;
    try {
      if (!ns.fd && fdOpen()) { var o = document.getElementById('fdO'); o.style.display = 'none'; clearInterval(o._t); document.body.style.overflow = ''; }
      var t = ns.tab || 'home';
      if (t !== tab) setTab(t);
      if (!ns.sg && sgOpen()) { var b = document.querySelector('#txSetups #txBack, #txSetups #txFbBack'); if (b) b.click(); }
      if ((t === 'edge' || t === 'isd') && PXV.get() !== (ns.pv || 'set')) PXV.set(ns.pv || 'set');
    } catch (e) { }
    APPLY = false;
    try { var c = cur(); c.d = ns.d || 0; history.replaceState(c, ''); } catch (e) { }
  }
  addEventListener('popstate', function (ev) {
    var h = ev.state;
    if (IGN) { IGN = 0; var c = history._gbkNext; history._gbkNext = null; if (c) { c.d = h && h.gbk ? (h.d || 0) : 0; try { history.replaceState(c, ''); } catch (e) { } } return; }
    if (h && !h.gbk && (h.pc || h.pfv)) return;                 /* chat / photo viewer layer */
    if (document.querySelector('#pcBox.on')) return;
    setTimeout(function () { apply(h && h.gbk ? h : base()); }, 0);
  });
  ['click', 'pointerup', 'touchend'].forEach(function (k) { document.addEventListener(k, function () { setTimeout(sync, 60); }, true); });
  try { var _st = setTab; setTab = function (t) { var was = typeof tab !== 'undefined' ? tab : null; var r = _st.apply(this, arguments);
    try { if (tab !== was && !((was === 'edge' || was === 'isd') && (tab === 'edge' || tab === 'isd'))) PXV.reset(); } catch (e) { }
    if (!APPLY) setTimeout(sync, 60); return r; }; } catch (e) { }
  try { if (!(history.state && history.state.gbk)) history.replaceState(base(), ''); } catch (e) { }
})();
'''
open(p,'w').write(s); print('r ok')
