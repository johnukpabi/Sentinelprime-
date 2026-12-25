#!/usr/bin/env python3
# v1.9.60 — apply on a CLEAN v1959 unpack (raw 7b3523da, md5 71a1b002). Owner: "Are they not supposed to show cards" →
# 🏆 Super "NEXT UP" and "Today's Forming signals" become full cards (same look as Super cards). Nothing removed, nothing invented.
R = '/home/user/prime/app/src/'
A = R + 'public/app.js'
s = open(A).read()
a = s.index("      const nxt = (function () {"); b = s.index("})();\n", a) + 6
assert s.count("      const nxt = (function () {") == 1
NEW = r"""      const nxt = (function () { if ((SU.open || []).length) return ''; const FMm = (typeof FM !== 'undefined' && FM && FM.markets) ? FM.markets : [], fs = (window.FSIG && window.FSIG.data && window.FSIG.data()) || {}, wd = function (t) { return new Date(t + 3600e3).toISOString().slice(0, 10); }, tdy = wd(Date.now());   /* v1.9.59 + v1.9.60 cards */
        const fN = FMm.filter(function (m) { return m.ready && m.f && !m.f.off && m.f.stage === 'forming' && m.f.plan && m.f.plan.entry != null; }).sort(function (a, b) { return (b.f.pct || 0) - (a.f.pct || 0); }).slice(0, 6);
        const td = (fs.open || []).concat(fs.done || []).filter(function (t) { return t.at && wd(t.at) === tdy; }).sort(function (a, b) { return b.at - a.at; });
        if (!fN.length && !td.length) return '';
        const W = { spread: 'spread too wide (max 3% of stop)', stretch: '1H stretch at a 1H close', structure: 'fresh 15m FVG / structure', waiting: 'a set-up', news: 'news to pass' };
        const sideP = function (d) { return '<span class="side ' + (d > 0 ? 'b' : 's') + '">' + (d > 0 ? '🟢 BUY' : '🔴 SELL') + '</span>'; };
        const lvB = function (e, sl, tp, dp, pre) { return '<div class="lv"><div><small>' + (pre ? pre + 'entry ≈' : 'Entry') + '</small><b>' + fx(e, dp) + '</b></div><div><small>⛔ Stop' + (pre ? ' ≈' : ' loss') + '</small><b class="dn">' + fx(sl, dp) + '</b></div><div><small>🎯 TP1' + (pre ? ' ≈' : '') + '</small><b class="up">' + (tp == null ? '—' : fx(tp, dp)) + '</b></div></div>'; };
        const qChip = function (q) { q = +q; return '<span class="' + (q >= 85 ? '' : 'no') + '">' + (q >= 85 ? '✓ Quality ' + q + ' · passes Super’s bar (85)' : '✗ Quality ' + (isFinite(q) ? q : '—') + ' · Super needs 85') + '</span>'; };
        const verdict = function (t) { const near = function (x) { return x && x.sym === t.sym && Math.abs((x.at || 0) - t.at) < 30 * 60e3; };
          if ((SU.closed || []).concat(SU.open || []).some(near)) return '<span>🏆 became a SUPER SIGNAL</span>';
          const rj = (SU.rej || []).find(near); if (rj) return '<span class="no">✗ not Super: ' + esc(String(rj.why).slice(0, 110)) + '</span>';
          return +t.q >= 85 ? '<span class="na">✓ quality OK · Super verdict not recorded</span>' : '<span class="no">✗ not Super: quality ' + esc(t.q) + ' (needs 85)</span>'; };
        const bCard = function (m) { const p = m.f.plan, d = p.d, ch = (m.f.agents || []).map(function (a) { const l = String(a[0]).replace(/^[①②③④⑤⑥⑦]\s*/, ''), t = (/·/.test(l) ? l : l + (!a[1] && W[a[2]] ? ' · ' + W[a[2]] : '')).slice(0, 80); return '<span class="' + (a[1] ? '' : 'na') + '">' + (a[1] ? '✓ ' : '⏳ ') + esc(t) + '</span>'; }).join('');
          return '<div class="sc" style="border-style:dashed;border-color:#7a6118"><div class="top"><div><span class="tier" style="background:#1a1405;border-color:#a37c10;color:#ffcf7a">⏳ FORMING · ' + m.f.pct + '% ready</span> <span class="mut sm">📒 ' + esc(p.fam || 'Forming') + '</span><div class="sym">' + esc(m.sym) + '</div></div>' + sideP(d) + '</div>' +
            lvB(p.entry, p.sl, p.tps && p.tps[0], m.dp, 'Planned ') + '<div class="suck">' + qChip(m.f.q) + ch + '</div>' +
            '<div class="sm" style="margin-top:7px;color:#ffcf7a">NOT a signal yet: do not enter. When it fires, Super checks it at once and you get an alert.</div></div>'; };
        const tCard = function (t) { const d = t.d, res = t.end ? '<b class="' + (t.R >= 0 ? 'up' : 'dn') + '">' + (t.R >= 0 ? '✅ ' : '❌ ') + esc(t.why) + ' · ' + (t.R >= 0 ? '+' : '') + (+t.R).toFixed(2) + 'R</b>' : '<b class="gd">🟢 open</b>';
          return '<div class="sc"><div class="top"><div><span class="tier">📒 FORMING SIGNAL</span> <span class="mut sm">Q ' + esc(t.q) + (t.fam ? ' · ' + esc(t.fam) : '') + '</span><div class="sym">' + esc(t.sym) + '</div></div>' + sideP(d) + '</div>' +
            '<div class="row"><span class="mut">🕒 Released ' + wat(t.at) + '</span><span class="sm">' + (t.end ? 'closed ' + wat(t.end) : '') + '</span></div>' +
            lvB(t.entry, t.sl, t.tp, t.dp, '') + '<div class="sm" style="margin-top:7px">' + res + '</div><div class="suck">' + verdict(t) + '</div></div>'; };
        return '<div class="bm"><div class="sm"><b>⏳ NEXT UP FOR SUPER (' + fN.length + ')</b> · Super checks every real 📒 Forming and 💎 Plus signal the moment it fires. Being built now, closest first (NOT signals yet).</div></div>' +
          (fN.length ? fN.map(bCard).join('') : '<div class="bm"><span class="sm mut">Nothing being built right now.</span></div>') +
          (td.length ? '<div class="bm"><div class="sm"><b>📒 TODAY’S FORMING SIGNALS (' + td.length + ') · Super verdict</b></div></div>' + td.map(tCard).join('') : ''); })();
"""
s = s[:a] + NEW + s[b:]
open(A, 'w').write(s); print('v1960 patch ok')
