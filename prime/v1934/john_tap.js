  /* v1.9.34 owner Nov 14: "John is not fast in opening" + "Give John full access to click on anything but not codes"
     1 INSTANT OPEN: the page opens on the phone straight away (no waiting for the AI); his guide text fills in when it arrives.
     2 TAP ANYTHING inside Prime: "tap Swing", "click Guide", "press Listen", "open Gap Sniper and tap Intraday", "scroll down", "go back".
       Never touches access codes / unlock / passwords. Delete / trade / pause / send style buttons need a "yes" first. */
  const JN_NAV = [
    [/\b(signals? ?board|edge ?board|today'?s best|best signal of the day)\b/i, 'edge', '💠 PRIME X'],
    [/\b(gap ?sniper|sniper|sniper desk)\b/i, 'gs', '🎯 Gap Sniper'],
    [/\b(prime ?x|edge ?stack|pro (page|section|button|tab))\b|\bthe pro\b|\bpro\b/i, 'edge', '💠 PRIME X'],
    [/\b(key ?level ?agents?|agents?|robots?|bots?)\b/i, 'agents', '🤖 Key Level Agents'],
    [/\bkey ?levels?\b/i, 'keys', '🔑 Key Levels'],
    [/\b(prime ?plus|plus)\b/i, 'plus', '💎 Prime Plus'],
    [/\bforming\b/i, 'forming', '🧩 Forming'],
    [/\brevers(al|als|e)\b/i, 'reversal', '🔄 Reversal'],
    [/\b(money ?flow|flow)\b/i, 'flow', '💰 Money Flow'],
    [/\b(news|calendar|headlines?)\b/i, 'news', '📰 News'],
    [/\b(stats|results?|performance|record|monthly)\b/i, 'stats', '📊 Stats'],
    [/\b(guides?|tutorials?|lessons?|videos?)\b/i, 'guides', '📚 Guides'],
    [/\b(owner ?(panel|page|desk))\b/i, 'owner', '👑 Owner panel'],
    [/\b(signals?|setups?)\b/i, 'signal', '⚡ Signals'],
    [/\b(charts?)\b/i, 'chart', '📈 Chart'],
    [/\bmenu\b/i, 'more', '☰ Menu'],
    [/\bhome( ?page| ?screen)?\b/i, 'home', '🏠 Home'],
  ];
  const JN_MKT = { GOLD: 'XAUUSD', XAU: 'XAUUSD', SILVER: 'XAGUSD', XAG: 'XAGUSD', BITCOIN: 'BTCUSD', BTC: 'BTCUSD', ETHEREUM: 'ETHUSD', ETH: 'ETHUSD', BRENT: 'UKOIL', OIL: 'USOIL', WTI: 'USOIL', CABLE: 'GBPUSD', FIBER: 'EURUSD' };
  const JN_PRE = /^(?:(?:hey |hi |ok |okay )?(?:john|jane)[, ]+)?(?:(?:please|abeg|kindly|oya|now|can you|could you|will you|just)\s+)*/i;
  const JN_VERB = /^(?:open(?: up)?|pull (?:it |that |am )?up|bring (?:it |that |am )?up|show(?: me)?|take me(?: to)?|go(?: over| back)? to|goto|navigate to|launch|display|load|carry me(?: go)?(?: to)?|switch(?: it| me)?(?: over| back)? to|switch over to|change (?:it |me )?to|move (?:me )?to|jump to|flip to|put (?:me )?on|show am|open am|enter|view|i want to see|let me see|make i see)\s+/i;
  const JN_VERB_ANY = new RegExp('\\b' + JN_VERB.source.slice(1), 'i');
  const JN_Q = /^(what|why|how|when|who|which|where|is|are|was|were|do|does|did|can|could|should|would|will|explain|tell)\b/i;
  function jNavLocal(q) {
    const raw = String(q || '').replace(/[\u2019]/g, "'").replace(/[.!]+$/, '').trim(); if (!raw || /\?/.test(raw) || !me) return null;
    const who = me && me.owner ? 'owner' : 'member';
    let s = raw.replace(JN_PRE, ''), rest = null;
    const v = JN_VERB.exec(s) || (!JN_Q.test(s) && !/\b(don'?t|do not|never|not|no need|stop|wont|won'?t)\b/i.test(s) ? JN_VERB_ANY.exec(s) : null);   /* "I said you should switch over to prime x" */
    if (v) rest = s.slice(v.index + v[0].length);
    else if (s.split(/\s+/).length <= 4 && !JN_Q.test(s) && !/\b(is|are|was|were|not|no|good|bad|bet|better|best|work|working|win|lose|loss|buy|sell)\b/i.test(s)) rest = s;   /* "prime x now", "gap sniper" */
    if (rest == null) return null;
    rest = rest.replace(/\b(and|then)\b.*$/i, '').trim(); if (!rest || rest.split(/\s+/).length > 6) return null;
    let tab = null, label = null; for (const [rx, t, l] of JN_NAV) if (rx.test(rest)) { if (t === 'owner' && who !== 'owner') continue; tab = t; label = l; break; }
    const U = rest.toUpperCase(); let sym = (/\b([A-Z]{6})\b/.exec(U) || [])[1] || null; if (sym && !/(USD|EUR|GBP|JPY|AUD|NZD|CAD|CHF|XAU|XAG|ZAR|MXN|SEK|NOK|SGD|PLN)/.test(sym)) sym = null;
    if (!sym) for (const k in JN_MKT) if (new RegExp('\\b' + k + '\\b').test(U)) { sym = JN_MKT[k]; break; }
    if (!tab && sym && /\b(chart|price|market)\b/i.test(rest)) { tab = 'chart'; label = '📈 Chart'; }
    if (!tab) return null; return { tab, label, sym: sym || undefined };
  }
  window.JN_LOCAL = jNavLocal;
  /* ---- tap anything ---- */
  const JT_NO = /\b(access ?codes?|codes?|unlock(?: all)?|passwords?|passcode|pin|otp|tokens?|secret|api ?keys?|owner ?key|redeem|licen[cs]e)\b/i;   /* owner: "but not codes" */
  const JT_NOID = /(^|[\s_-])(codes?|unlock|password|passcode|token|secret)([\s_-]|$)/i;
  const JT_NOSEL = '[data-jtno],[data-ma],[data-mf],[data-mid],[data-md],#mMake,#mName,#mDays,#owGo,#owOut,#jhKey';
  const JT_ASK = /\b(delete|remove|revoke|erase|wipe|clear all|reset|log ?out|sign ?out|pause|ban|block|kick|trade|place order|execute|go live|auto.?trade|connect|disconnect|send|pay|call|close (?:all|trade|position)|end (?:live|call)|cancel)\b/i;
  const JT_SEL = 'button,a[href],[role=button],[role=tab],[role=link],[role=switch],[onclick],input[type=checkbox],input[type=radio],summary,label[for],[data-tab],[data-t],[data-sym],[data-a],[data-k],[data-f],[data-v],[tabindex]';
  const jtNorm = x => String(x || '').toLowerCase().replace(/[\u2019']/g, '').replace(/[^\p{L}\p{N}%&+/]+/gu, ' ').replace(/\s+/g, ' ').trim();
  const jtSkip = el => !!el.closest('#jhBox,#jvO,#jhSet,#jhOw,#jhFab,#bJohn,#lock,#lockScreen,#unlock,.lock,#pcBox') || el.matches('input[type=password],input[type=text],input[type=number],input:not([type]),textarea,select');
  function jtLabel(el) { return jtNorm([el.getAttribute('aria-label'), el.innerText || el.textContent, el.getAttribute('title'), el.value && el.type !== 'text' ? el.value : ''].filter(Boolean).join(' ')).slice(0, 200); }
  function jtCodeZone(el) {
    if (el.closest(JT_NOSEL)) return true;
    for (let e = el, i = 0; e && e !== document.body && i < 6; e = e.parentElement, i++) { const idc = (e.id || '') + ' ' + (typeof e.className === 'string' ? e.className : '') + ' ' + (e.getAttribute('name') || ''); if (JT_NOID.test(idc)) return true; }
    return false;
  }
  function jtFind(target) {
    const t = jtNorm(target).replace(/\b(the|a|an|button|btn|tab|option|link|icon|on it|for me|please|now)\b/g, ' ').replace(/\s+/g, ' ').trim(); if (!t) return { none: 1 };
    const tw = t.split(' '), out = [];
    const docs = [[document, window]];   /* + same-origin frames on screen (Gap Sniper desk is an iframe) */
    for (const f of document.querySelectorAll('iframe')) { try { const fr = f.getBoundingClientRect(); if (fr.width > 40 && fr.height > 40 && f.contentDocument && f.contentDocument.body) docs.push([f.contentDocument, f.contentWindow]); } catch (e) { } }
    let n = 0;
    for (const [doc, win] of docs) { const vh = win.innerHeight;
    for (const el of doc.body.querySelectorAll('*')) {
      if (++n > 9000) break;
      if (!(el.matches(JT_SEL) || (el.children.length <= 6 && win.getComputedStyle(el).cursor === 'pointer'))) continue;
      if (jtSkip(el)) continue;
      const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue;
      const cs = win.getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0 || cs.pointerEvents === 'none') continue;
      const L = jtLabel(el); if (!L) continue;
      let sc = 0;
      if (L === t) sc = 100; else if (L.startsWith(t + ' ') || L.endsWith(' ' + t)) sc = 85; else if ((' ' + L + ' ').includes(' ' + t + ' ')) sc = 70 - Math.min(25, L.length / 8);
      else if (tw.length > 1 && tw.every(w => (' ' + L + ' ').includes(' ' + w + ' '))) sc = 50 - Math.min(20, L.length / 10);
      else if (t.length >= 4 && L.replace(/ /g, '').includes(t.replace(/ /g, ''))) sc = 40 - Math.min(20, L.length / 10);
      if (!sc) continue;
      const inView = r.bottom > 0 && r.top < vh; if (inView) sc += 6;
      out.push({ el, L, sc, area: r.width * r.height });
    } }
    if (!out.length) return { none: 1 };
    out.sort((a, b) => b.sc - a.sc || a.area - b.area);
    const best = out[0];
    if (JT_NO.test(best.L) || JT_NO.test(t) || jtCodeZone(best.el)) return { blocked: 1 };
    return best;
  }
  let JT_PEND = null, JT_LAST = [], JT_CUR = '', JT_BACK = false;
  setInterval(() => { const t = typeof tab !== 'undefined' ? tab : ''; if (t !== JT_CUR) { if (JT_CUR && !JT_BACK) { JT_LAST.push(JT_CUR); JT_LAST = JT_LAST.slice(-12); } JT_BACK = false; JT_CUR = t; } }, 250);   /* page history for "go back" */
  function jtFlash(el) {
    try { el.scrollIntoView({ block: 'center', behavior: 'instant' }); } catch { try { el.scrollIntoView(); } catch {} }
    const o = el.style.outline, of = el.style.outlineOffset, bs = el.style.boxShadow;
    el.style.outline = '2.5px solid #f6cc4c'; el.style.outlineOffset = '2px'; el.style.boxShadow = '0 0 16px rgba(246,204,76,.75)';
    setTimeout(() => { el.style.outline = o; el.style.outlineOffset = of; el.style.boxShadow = bs; }, 900);
  }
  function jtTap(el) {
    jtFlash(el);
    setTimeout(() => { try { el.click(); } catch (e) { console.error('john tap', e); } }, 140);
  }
  const jtHide = jo => { if (jo && jo.vm) return; try { isOpen = false; setTimeout(place, 50); box.classList.remove('on'); $j('#jhOw').classList.remove('on'); $j('#jhSet').classList.remove('on'); } catch {} };
  const jtName = L => { const w = String(L).split(' ').slice(0, 6).join(' '); return w.length > 40 ? w.slice(0, 40) + '…' : w; };
  function jtStep(part, jo, delay) {   // one action → { msg, run } (run = do it now) or null
    const s = String(part || '').replace(/[\u2019]/g, "'").replace(/[.!]+$/, '').trim(), sl = s.toLowerCase().replace(JN_PRE, '');
    let m;
    if ((m = /^scroll(?: (?:it|the page|page))?(?: (down|up|to the top|to the bottom|top|bottom))?(?: (?:a bit|small|more|again))?$/.exec(sl)) || (m = /^go (?:to )?(?:the )?(top|bottom)(?: of the page)?$/.exec(sl))) {
      const d = m[1] || 'down';
      return { msg: /top/.test(d) ? 'Back at the top.' : /bottom/.test(d) ? 'At the bottom.' : d === 'up' ? 'Scrolled up.' : 'Scrolled down.', run: () => { jtHide(jo); setTimeout(() => { if (/top/.test(d)) scrollTo({ top: 0 }); else if (/bottom/.test(d)) scrollTo({ top: document.body.scrollHeight }); else scrollBy({ top: (d === 'up' ? -1 : 1) * innerHeight * 0.7 }); }, 60); } };
    }
    if (/^(?:go back|back|go back to the last (?:page|screen)|previous (?:page|screen))$/.test(sl)) {
      const prev = JT_LAST.length ? JT_LAST[JT_LAST.length - 1] : null;
      if (!prev || typeof setTab !== 'function') return null;
      return { msg: 'Back.', run: () => { jtHide(jo); JT_LAST.pop(); JT_BACK = true; setTab(prev); scrollTo(0, 0); } };
    }
    if ((m = /^(?:tap|click|press|hit|touch|select|choose|pick|toggle|push|click on|tap on|press on)\s+(?:on\s+)?(.+)$/.exec(sl))) {
      const target = m[1].replace(/\s+(?:button|tab)$/, '');
      if (JT_NO.test(target)) return { msg: 'I don\'t touch access codes, unlock or passwords' + (me && me.owner ? ', Boss' : '') + ' — that part stays with you.' };
      const f = jtFind(target);
      if (f.blocked) return { msg: 'That one is part of the access codes, so I leave it for you' + (me && me.owner ? ', Boss' : '') + '.' };
      if (f.none) return { none: 1, target };
      const nm = jtName(f.L);
      if (f.L.length <= 40 && JT_ASK.test(f.L)) { JT_PEND = { el: f.el, nm, at: Date.now() }; return { msg: 'Should I tap “' + nm + '”? Say yes and I\'ll do it.', run: () => jtFlash(f.el) }; }
      return { msg: 'Done — I tapped “' + nm + '”.', run: () => { jtHide(jo); setTimeout(() => jtTap(f.el), 60); } };
    }
    const nv = jNavLocal(s);
    if (nv) return { msg: 'Opened ' + nv.label + (nv.sym ? ' on ' + nv.sym : '') + '.', nav: nv, run: () => { window.PRIME_GO && PRIME_GO(nv.tab, { sym: nv.sym, keep: 1 }); } };
    return null;
  }
  function jInApp(q, jo) {
    const s = String(q || '').replace(/[\u2019]/g, "'").replace(/[.!]+$/, '').trim(), sl = s.toLowerCase();
    if (JT_PEND) {
      const p = JT_PEND; JT_PEND = null;
      if (Date.now() - p.at < 90e3 && /^(?:yes|yeah|yep|yup|ok|okay|sure|do it|go ahead|confirm|tap it|press it|abeg do am|oya|na so|correct)\b/.test(sl.replace(JN_PRE, ''))) {
        if (!document.body.contains(p.el)) return 'That button is gone from the screen now — tell me again.';
        jtHide(jo); setTimeout(() => jtTap(p.el), 60); return 'Done — I tapped “' + p.nm + '”.';
      }
      if (/^(?:no|nope|don'?t|do not|cancel|leave it|stop)\b/.test(sl.replace(JN_PRE, ''))) return 'Okay, I left it.';
    }
    if (JN_Q.test(sl.replace(JN_PRE, '')) || /\?/.test(s)) return null;
    const parts = s.replace(JN_PRE, '').split(/\s*(?:,\s*)?\b(?:and then|then|and|after that)\b\s+(?=(?:tap|click|press|hit|select|choose|pick|toggle|open|go|take|show|scroll|switch|pull|bring)\b)/i).filter(Boolean);
    const isTapCmd = x => /^(?:tap|click|press|hit|touch|select|choose|pick|toggle|push|scroll|go back|back$|go (?:to )?(?:the )?(?:top|bottom))/i.test(x.replace(JN_PRE, ''));
    if (parts.length === 1 && !isTapCmd(parts[0])) return null;   // plain "open X" → the instant-open path in send()
    if (parts.length > 3) return null;
    const msgs = []; let t = 0, none = null;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (i > 0 && isTapCmd(p)) {   // later taps run on the NEW screen → find the button when it's time
        const at = t; t += 900; msgs.push('then I\'ll ' + p.replace(JN_PRE, '').replace(/^(\w+)/, x => x.toLowerCase()) + '.');
        setTimeout(() => { const st = jtStep(p, jo); if (st && st.run) st.run(); else if (st && st.none) window.toast && toast('🤖 I can\'t see “' + st.target + '” on this screen'); else if (st && st.msg) window.toast && toast('🤖 ' + st.msg); }, at);
        continue;
      }
      const st = jtStep(p, jo);
      if (!st) return i === 0 ? null : msgs.join(', ');
      if (st.none) { none = st.target; break; }
      msgs.push(st.msg); if (st.run) { const r = st.run; i === 0 ? r() : setTimeout(r, t); }
      t += st.nav ? 1100 : 700;
    }
    if (none != null) {   /* the screen may still be loading (Gap Sniper wakes up slowly) → keep looking for ~6 s, then say so */
      const first = parts.findIndex(p => isTapCmd(p)), rest = parts.slice(Math.max(0, first));
      let k = 0; const iv = setInterval(() => {
        k++; const st = jtStep(rest[0], jo);
        if (st && st.run && !st.none) { clearInterval(iv); st.run(); window.toast && toast('🤖 ' + st.msg); rest.slice(1).forEach((p, i) => setTimeout(() => { const s2 = jtStep(p, jo); if (s2 && s2.run) s2.run(); }, 900 * (i + 1))); return; }
        if (st && !st.none && st.msg) { clearInterval(iv); window.toast && toast('🤖 ' + st.msg); return; }
        if (k >= 10) { clearInterval(iv);
          if (window.SentinelApp && typeof SentinelApp.phoneDo === 'function' && bgSt().acc) { try { SentinelApp.phoneDo(String(q)); } catch (e) { } return; }   // full app: phone control tries
          window.toast && toast('🤖 I can\'t see “' + none + '” on this screen. Say the words written on the button.'); }
      }, 600);
      return 'Looking for “' + none + '”…';
    }
    return msgs.join(' ').replace(/\. then I'll/g, ', then I\'ll') || null;
  }
