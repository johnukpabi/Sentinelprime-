#!/usr/bin/env python3
# v1.9.58 — apply on a CLEAN v1957 unpack (raw c5182ac6, md5 6c839d11).
# 1) FIX: v1.9.57 left "// v1.9.57" in front of "ST.sig.push(s); keep();" → Super Signals were alerted but never saved/tracked.
# 2) 🧪 🚀 MAX+ (owner TEST lane, ACTIVE 45 TradingView scout): MAX signal + 1H RSI-2 (Connors) dip WITH the trade in the last 6 closed 1H candles.
#    Owner only: badge, own record, own alert. Members see nothing new. Never auto-traded. Nothing removed.
R = '/home/user/prime/app/src/'
def rep(path, a, b, n=1):
    s = open(R + path).read(); c = s.count(a); assert c == n, (path, c, a[:90]); open(R + path, 'w').write(s.replace(a, b))
L = 'lib/super.js'
# 1 fix
rep(L, "})() };   // v1.9.57 ST.sig.push(s); keep();", "})(), mxp: pl.mxp ? Object.assign({}, pl.mxp, { ok: !!(pl.mxp.ok && pl.list.some(p => p.k === 'MAX')) }) : null };   /* v1.9.57 + v1.9.58 fix */\n      ST.sig.push(s); keep();")
rep(L, "const VERSION = 'super-3.0';", "const VERSION = 'super-3.1';")
# 2 MAX+ rule (same math as research/tv_bt.js 'RSI-2 Connors' on H1: Wilder RSI-2, SMA-200 side, cross below 10 / above 90)
rep(L, "  const PLAN = { MAX:", """  function mxPlus(h1, d) {   /* v1.9.58 🧪 MAX+ · 1H RSI-2 dip WITH the trade in the last 6 closed 1H candles */
    const c = (h1 || []).slice(0, -1).map(x => +x.c); const n = c.length; if (n < 230) return { ok: false, info: 'not enough 1H candles' };
    const r = new Array(n).fill(null); let g = null, l = null; for (let i = 1; i < n; i++) { const dd = c[i] - c[i - 1], u = Math.max(dd, 0), w = Math.max(-dd, 0); g = g == null ? u : (g + u) / 2; l = l == null ? w : (l + w) / 2; if (i >= 2) r[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); }
    let s = 0; for (let i = 0; i < 200; i++) s += c[i]; let last = 0, lastI = -1, low = null;
    for (let i = 200; i < n; i++) { if (i > 200) s += c[i] - c[i - 200]; const m = s / 200; if (r[i] == null || r[i - 1] == null) continue;
      if (c[i] > m && r[i] < 10 && r[i - 1] >= 10) { last = 1; lastI = i; low = r[i]; } else if (c[i] < m && r[i] > 90 && r[i - 1] <= 90) { last = -1; lastI = i; low = r[i]; } }
    const ago = lastI < 0 ? null : n - 1 - lastI, ok = last === d && ago != null && ago < 6;
    return { ok, ago, r2: r[n - 1] == null ? null : +r[n - 1].toFixed(1), at: low == null ? null : +low.toFixed(1), info: ok ? `1H RSI-2 ${d > 0 ? 'dipped under 10 in an uptrend' : 'spiked over 90 in a downtrend'} ${ago} candle${ago === 1 ? '' : 's'} ago` : last ? `last 1H RSI-2 signal was ${last === d ? ago + ' candles ago (too old)' : 'against the trade'}` : 'no 1H RSI-2 dip yet' };
  }
  const PLAN = { MAX:""")
rep(L, "    const stv = superTrend(h4), r = rsi2(d1), e = px, out = [];", "    const stv = superTrend(h4), r = rsi2(d1), e = px, out = []; let mxp = null; try { mxp = mxPlus(st.h1, t.d); } catch (e) { }")
rep(L, "    return { list: out, st: stv,", "    return { list: out, mxp, st: stv,")
# payload: owner-only MAX+ record + strip mxp for members
rep(L, "const now = Date.now(), open = ST.sig.filter(x => !x.end).map(x => ({ ...x, now: priceOf(x.sym) }));", "const now = Date.now(), open = ST.sig.filter(x => !x.end).map(x => ({ ...x, now: priceOf(x.sym), mxp: own ? x.mxp : undefined }));")
rep(L, "elite: rec(ST.sig.filter(x => x.plans && x.tier === 'ELITE')) },", "elite: rec(ST.sig.filter(x => x.plans && x.tier === 'ELITE')), maxp: own ? (() => { const L = []; for (const s of ST.sig) if (s.mxp && s.mxp.ok) for (const p of s.plans || []) if (p.k === 'MAX') L.push({ end: p.st === 'open' ? null : p.end, R: p.R }); return rec(L); })() : undefined },")
rep(L, "closed: ST.sig.filter(x => x.end).slice(-40).reverse(),", "closed: ST.sig.filter(x => x.end).slice(-40).reverse().map(x => own ? x : { ...x, mxp: undefined }),")
# server: extra owner-only alert when MAX+ is met (member alert unchanged)
S = 'server.js'
rep(S, "say('SUPER', title, s.sym, k === 'pclose' && p.R <= 0 ? 'warn' : 'ok'); } catch (e) { console.error('[super push]'",
    "say('SUPER', title, s.sym, k === 'pclose' && p.R <= 0 ? 'warn' : 'ok');\n    if (k === 'signal' && s.mxp && s.mxp.ok) { const mq = s.plans.find(q => q.k === 'MAX'); if (mq) Push.sendOwner({ edge: true, go: 'super', tag: 'maxp', p: 4, id: s.id + '-maxp', sym: s.sym, title: `🧪 🚀 MAX+ owner TEST · ${buy ? '🟢 BUY' : '🔴 SELL'} ${s.sym}`, body: `${s.mxp.info}. Same 🚀 MAX plan: ⛔ SL ${f(mq.sl)} · 🎯 TP ${f(mq.tp)}. TradingView scout test: 152 trades · 72% · PF 3.21 (MAX alone PF 1.63). Owner test only · not sent to members · never auto-traded.\\n🕒 ${watHM(Date.now())} WAT` }, owner.endpoints || [], owner.topic || null).catch(() => {}); }   /* v1.9.58 */\n    } catch (e) { console.error('[super push]'")
A = 'public/app.js'
def repA(a, b, n=1): rep(A, a, b, n)
repA('<span class="tier">\' + (el ? \'👑 ELITE\' : \'🏆 SUPER\') + \'</span> <span class="mut sm">from \'', '<span class="tier">\' + (el ? \'👑 ELITE\' : \'🏆 SUPER\') + \'</span>\' + (own() && s.mxp && s.mxp.ok ? \' <span class="tier" style="background:#2e1065;color:#e9d5ff;border-color:#7c3aed">🧪 🚀 MAX+</span>\' : \'\') + \' <span class="mut sm">from \'')
repA("(s.el || []).map(c => '<span class=\"' + (c.ok ? '' : 'na') + '\">' + (c.ok ? '👑 ' : '· ') + esc(c.l) + '</span>').join('');\n      return '<div class=\"sc'",
    "(s.el || []).map(c => '<span class=\"' + (c.ok ? '' : 'na') + '\">' + (c.ok ? '👑 ' : '· ') + esc(c.l) + '</span>').join('') +\n        (own() && s.mxp ? '<span class=\"' + (s.mxp.ok ? '' : 'na') + '\">' + (s.mxp.ok ? '🧪 ' : '· ') + 'MAX+ · ' + esc(s.mxp.info || '') + '</span>' : '');\n      return '<div class=\"sc'")
repA("[['🚀 MAX', rs.max], ['🛡 LOCK', rs.lock], ['🔭 HTF', rs.htf]].map(", "[['🚀 MAX', rs.max], ['🛡 LOCK', rs.lock], ['🔭 HTF', rs.htf]].concat(rs.maxp ? [['🧪 🚀 MAX+ (owner test)', rs.maxp]] : []).map(")
repA("    function render() {\n      const el = sec(); if (!SU) return;", """    function mxpHtml(U) {   /* v1.9.58 🧪 MAX+ owner TEST lane + 📺 TradingView scout (ACTIVE 45) */
      if (!own() || !U || !U.rec) return ''; const m = U.rec.maxp || {}, op = (U.open || []).filter(s => s.mxp && s.mxp.ok).length;
      return '<details><summary>🧪 🚀 MAX+ · owner TEST lane · ' + (m.n ? m.n + ' closed · ' + m.win + '% · ' + (m.R >= 0 ? '+' : '') + m.R + 'R' : 'live record starting') + (op ? ' · ' + op + ' open' : '') + '</summary><div class=\"in sm\" style=\"line-height:1.5\">' +
        '<div><b>Rule:</b> a 🚀 MAX Super Signal where the 1H RSI-2 (Connors) just dipped WITH the trade (under 10 in an uptrend above the 200 average, or over 90 in a downtrend) within the last 6 closed 1H candles. Same MAX stop, lock and 4R target. The card gets a 🧪 MAX+ badge and you get a separate owner alert.</div>' +
        '<div class=\"gd\" style=\"margin-top:6px\"><b>2-year test (33 markets, costs counted, stop first)</b></div><div>MAX+ 152 trades · 72% win · +89R · PF 3.21 · 26% full stop · Year 1 +0.61R a trade → Year 2 +0.56R a trade (held).</div><div class=\"mut\">MAX alone: 623 · 68% · +123R · PF 1.63 · 30% full stop. MAX+ = fewer trades, each about 3× better, less total R.</div>' +
        '<div class=\"gd\" style=\"margin-top:6px\"><b>📺 TradingView scout</b></div><div class=\"mut\">37 of the most popular TradingView scripts coded and tested on 1H and 4H. Alone, 215 of 222 lost after costs (Squeeze Momentum, SuperTrend, UT Bot, Half Trend, OTT, SSL, QQE, Lorentzian ML, SMC …). As filters, only MAX gained more than luck; LOCK and HTF stay as they are.</div>' +
        '<div style=\"margin-top:6px\">🧪 Owner test only · members do not see it · never auto-traded · goes to members only after your OK.</div></div></details>';
    }
    function render() {
      const el = sec(); if (!SU) return;""")
repA("el.innerHTML = hero + '<h3>🔴 LIVE SUPER SIGNALS</h3>' + open + board +", "el.innerHTML = hero + '<h3>🔴 LIVE SUPER SIGNALS</h3>' + open + mxpHtml(SU) + board +")
print('v1958 patch ok')
