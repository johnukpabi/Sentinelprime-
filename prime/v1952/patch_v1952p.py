# v1.9.52p — owner Nov 16 "once I press back it automatically closes the app": the phone BACK button now closes the open signal page
#   (PRIME X / PRIME X II page and the Signal-dashboard page), then goes back to Home; only Home + back leaves the app. Apply on v1952o.
p='app/src/public/app.js'; s=open(p).read()
assert 'v1.9.52p' not in s
s += r'''
/* v1.9.52p 📱 phone BACK button: signal page → close it · any other tab → Home · Home → leave the app */
(function () {
  var armed = false;
  function others() { return !!(document.querySelector('#pcBox.on') || document.querySelector('#pfV.on')); }
  function fdOpen() { var o = document.getElementById('fdO'); return !!(o && o.style.display !== 'none'); }
  function sgOpen() { try { return tab === 'signal' && !!document.querySelector('#txSetups #txBack, #txSetups #txFbBack'); } catch (e) { return false; } }
  function need() { try { return fdOpen() || sgOpen() || (typeof tab !== 'undefined' && tab !== 'home'); } catch (e) { return false; } }
  function arm() { if (armed || !need()) return; try { history.pushState({ gbk: 1 }, ''); armed = true; } catch (e) { } }
  addEventListener('popstate', function () {
    try {
      if (history.state && history.state.gbk) return;   /* something above our guard (chat, photo) was closed */
      if (others()) return;
      armed = false;
      if (fdOpen()) { var o = document.getElementById('fdO'); o.style.display = 'none'; clearInterval(o._t); document.body.style.overflow = ''; }
      else if (sgOpen()) { var b = document.querySelector('#txSetups #txBack, #txSetups #txFbBack'); if (b) b.click(); }
      else if (tab !== 'home') setTab('home');
      setTimeout(arm, 60);
    } catch (e) { }
  }, true);
  document.addEventListener('click', function () { setTimeout(arm, 80); }, true);
  try { var _st = setTab; setTab = function () { var r = _st.apply(this, arguments); setTimeout(arm, 80); return r; }; } catch (e) { }
})();
'''
open(p,'w').write(s); print('p ok')
