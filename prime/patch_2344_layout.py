# v2.3.44 ANUBIS LAYOUT — levels first, action higher, watch list grouped per market. Run once.
P = '/home/user/prime/app/src/public/goat.js'
s = open(P).read()
assert 'al-grp' not in s, 'already applied'

# 1) action higher: hero + HUD + style, then charts/weigh; the scales move below the result
a = "    return h + scalesHTML() + segHTML();\n  }"
assert s.count(a) == 1
s = s.replace(a, "    return h + segHTML();\n  }")
a = "    if (G.res && !G.busy) h += resHTML(G.res);\n    h += spokeHTML();"
assert s.count(a) == 1
s = s.replace(a, "    if (G.res && !G.busy) h += resHTML(G.res);\n    h += scalesHTML();\n    h += spokeHTML();")

# 2) levels first: the verdict, then ENTRY/STOP/TP + lot, then Anubis speaks
a = "    h += speakHTML(r);\n    var s = r.setup, dp = s && s.dp != null ? s.dp : 5;"
assert s.count(a) == 1
s = s.replace(a, "    var s = r.setup, dp = s && s.dp != null ? s.dp : 5;")
a = "      else if (L) h += '<div class=\"sub\" style=\"margin-top:8px\">The smallest lot loses more than your drawdown on this stop.</div>';\n      h += '</div>';\n    }\n"
assert s.count(a) == 1
s = s.replace(a, a + "    h += speakHTML(r);   /* v2.3.44 levels first, then he speaks */\n")

# 3) watch list grouped per market
a = "    h += L.map(function (w) {\n      var dp = w.dp || 5, f = function (v) { return fx(v, dp); }, t = w.trade, T = trOf(w);"
assert s.count(a) == 1
s = s.replace(a, "    var RW = L.map(function (w) {\n      var dp = w.dp || 5, f = function (v) { return fx(v, dp); }, t = w.trade, T = trOf(w);")
a = "      return r + '</div></div>';\n    }).join('');\n    return h + '</div>';\n  }"
assert s.count(a) == 1
s = s.replace(a, """      return r + '</div></div>';
    });
    /* v2.3.44 one card per market — every style he watches on it sits inside */
    var GP = {}, ORD = [];
    L.forEach(function (w, i) { if (!GP[w.sym]) { GP[w.sym] = []; ORD.push(w.sym); } GP[w.sym].push(i); });
    h += ORD.map(function (k) { var ix = GP[k]; if (ix.length === 1) return RW[ix[0]];
      var sty = ix.map(function (i) { return String(L[i].styleN || '').replace(/ ?trader$/i, '').toUpperCase(); });
      return '<div class="al-grp"><div class="al-gh"><b>' + esc(k) + '</b><span>' + ix.length + ' CHARTS · ' + esc(sty.join(' · ')) + '</span></div>' + ix.map(function (i) { return RW[i]; }).join('') + '</div>'; }).join('');
    return h + '</div>';
  }""")

# 4) CSS for the groups
a = "    /* cards rise in as you scroll */"
assert s.count(a) == 1
s = s.replace(a, """    '#goatPage.alv .al-grp{position:relative;margin-bottom:14px;padding:12px 10px 4px;border-radius:20px;border:1px solid transparent;background:linear-gradient(165deg,rgba(18,20,46,.9),rgba(6,8,22,.9)) padding-box,linear-gradient(150deg,rgba(242,201,76,.7),rgba(31,224,207,.25) 45%,rgba(166,107,255,.35)) border-box;box-shadow:0 14px 34px rgba(0,0,0,.45)}',
    '#goatPage.alv .al-gh{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:0 4px 10px;margin-bottom:8px;border-bottom:1px solid rgba(242,201,76,.18)}#goatPage.alv .al-gh b{font:900 17px AnbCinzel,Georgia,serif;letter-spacing:2.5px;color:#ffe9a8;text-shadow:0 0 14px rgba(242,201,76,.4)}#goatPage.alv .al-gh span{font:800 9.5px BarlowSC,sans-serif;letter-spacing:1.2px;color:#9fe9e0}',
    '#goatPage.alv .al-grp .al-row{margin-bottom:8px;background:rgba(255,255,255,.025)}#goatPage.alv .al-grp .al-row+.al-row{grid-template-columns:44px 1fr}#goatPage.alv .al-grp .al-row+.al-row .al-th{width:44px;height:44px}',
""" + a)
open(P, 'w').write(s)
print('ok')
# --- manual follow-ups (already applied): group rows = dividers + small Stop pill; removed ☥ on the Weigh button;
#     HUD numbers coloured per tile; Hall tiles glow; ✦ before section titles removed.
#     index.html goat.js?v=2.3.44 · PRIME_BUILD 2.3.44 · deployed 16:26 Lagos 21 Dec (backup prime.bak-pre2344.js = 2.3.43).
