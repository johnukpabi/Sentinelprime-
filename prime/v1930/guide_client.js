  function jGuide(j, opt) {   /* v1.9.30 John opens the screen and KEEPS GUIDING on it (his voice keeps talking: no stop) */
    try {
      if (!opt || !opt.vm) { isOpen = false; setTimeout(place, 50); box.classList.remove('on'); $j('#jhOw').classList.remove('on'); $j('#jhSet').classList.remove('on'); }
      const g = j.go || {};
      if (g.sym && typeof choose === 'function' && typeof D !== 'undefined' && D && D.markets && D.markets.some(m => m.sym === g.sym)) { choose(g.sym, false); try { renderAll(); } catch (e) { } }
      if (g.tab) { setTab(g.tab); window.scrollTo(0, 0); }
      if (opt && opt.vm) return;
      if (!document.getElementById('jgCss')) { const st = document.createElement('style'); st.id = 'jgCss';
        st.textContent = '#jgCard{display:none;position:fixed;left:10px;right:10px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:2147480000;background:linear-gradient(180deg,#14121f,#0b0a12);border:1.5px solid #6d5bd0;border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.6),0 0 18px rgba(124,92,214,.35);color:#ecebf4;font-size:13.5px;line-height:1.45;max-width:560px;margin:0 auto}#jgCard.on{display:block;animation:jgIn .25s ease}@keyframes jgIn{from{transform:translateY(12px);opacity:0}to{transform:none;opacity:1}}' +
          '#jgCard .jgH{display:flex;justify-content:space-between;align-items:center;padding:8px 10px 4px 12px;font-weight:800;font-size:12.5px;color:#c4b5fd}#jgCard .jgH button{background:none;border:0;color:#a1a1aa;font-size:18px;padding:2px 6px;cursor:pointer}' +
          '#jgCard .jgB{padding:0 12px 6px;max-height:34vh;overflow:auto}#jgCard .jgA{display:flex;gap:8px;padding:6px 10px 10px}#jgCard .jgA button{flex:1;background:#1c1830;border:1px solid #4c3d7a;color:#ecebf4;border-radius:11px;padding:8px;font-weight:700;font-size:12.5px;cursor:pointer}#jgCard .jgA button.go{background:linear-gradient(180deg,#f6cc4c,#c8961e);color:#1a1000;border-color:#c8961e}';
        document.head.appendChild(st); }
      let c = document.getElementById('jgCard'); if (!c) { c = document.createElement('div'); c.id = 'jgCard'; document.body.appendChild(c); }
      const e4 = s => String(s == null ? '' : s).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
      const txt = e4(j.a).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
      c.dataset.tab = typeof tab !== 'undefined' ? tab : '';
      c.innerHTML = '<div class="jgH"><span>🤖 ' + NM() + ' · guiding you' + (g.label ? ' · ' + e4(g.label) : '') + '</span><button data-a="x" aria-label="Close">✕</button></div><div class="jgB">' + txt + '</div><div class="jgA"><button data-a="say">🔊 Listen</button><button data-a="ask" class="go">💬 Ask ' + NM() + '</button></div>';
      c.classList.add('on');
      c.onclick = e => { const a = e.target.closest('button'); if (!a) return; const k = a.dataset.a; if (k === 'x') c.classList.remove('on'); else if (k === 'say') { try { speak(j.a); } catch (er) { } } else if (k === 'ask') { c.classList.remove('on'); open(); } };
      if (!window.__jgIv) window.__jgIv = setInterval(() => { const cc = document.getElementById('jgCard'); if (cc && cc.classList.contains('on') && typeof tab !== 'undefined' && cc.dataset.tab && tab !== cc.dataset.tab) cc.classList.remove('on'); }, 1000);
    } catch (e) { console.error('john guide', e); }
  }
