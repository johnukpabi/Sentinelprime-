import sys
p='app/src/public/app.js'; s=open(p).read()
def rep(a,b,n=1):
    global s
    c=s.count(a); assert c==n,(a[:60],c); s=s.replace(a,b)
rep("    if (txOpen) return renderDetail(sNow, force);",
"    if (txOpen) { try { return renderDetail(sNow, force); } catch (e) { return fbDetail(sNow, e); } }   /* v1.9.52j: a broken box can never block a signal again */")
rep("  function openSig(id) {",
"""  function fbDetail(s, e) {   /* v1.9.52j: simple safe view if the full detail fails */
    const el = $('#txSetups'); if (!el || !s) return; const dp = s.dp, tps = (s.tps || []).slice(0, oneTP(s) ? 1 : 3), sl = s.sl0 || s.sl;
    const row = (k, v, c) => '<div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #222"><span style="color:#aaa">' + k + '</span><b style="color:' + c + '">' + (v == null ? '-' : num(v, dp)) + '</b></div>';
    el.innerHTML = '<div class="tx-box tx-fb"><div class="tx-rel" style="display:none"></div><button class="tx-more" id="txFbBack" style="margin:0 0 12px">&lsaquo; Back</button><div class="tx-h2" style="margin-bottom:8px">' + esc(s.sym) + ' &middot; ' + esc(s.side || '') + '</div>' + row('ENTRY', s.entry, '#fff') + row('STOP LOSS', sl, '#ff4d4f') + tps.map((v, j) => row('TP' + (j + 1), v, '#2bee62')).join('') + '<div class="tx-note" style="margin-top:10px">Status: ' + esc(String(s.status || '')) + '</div></div>';
    const b = el.querySelector('#txFbBack'); if (b) b.onclick = closeSig;
    try { console.error('detail failed', e); } catch (x) { }
  }
  document.addEventListener('click', ev => {   /* v1.9.52j: every signal card opens, even if its own tap handler was lost */
    const c = ev.target && ev.target.closest ? ev.target.closest('.tx-sc[data-id], .tx-mini[data-id]') : null;
    if (!c || c.classList.contains('eb') || !c.dataset.id || (txOpen === c.dataset.id && tab === 'signal')) return;
    try { openSig(c.dataset.id); } catch (e) { try { console.error(e); } catch (x) { } }
  }, true);
  function openSig(id) {""")
open(p,'w').write(s); print('j ok')
