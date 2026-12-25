# Prime v1.9.23 — 💠 PRIME X v2 (owner: "Go more deeper"). Lone Gap only WITH the 150-day trend · held up to 60 Daily candles · max 4 Daily trades open.
# Rules chosen on 2009–2019 only, checked on 2020–2026. Window 2025-03→2026-11: +83.6R, worst drop 6.7R, 6/21 losing months, win 80.9% (3.15× Prime Plus). Research: prime/research/primex/.
import shutil
B = '/home/user/prime/app/src'
def rep(s, a, b, n=1):
    assert s.count(a) == n, (a[:90], s.count(a)); return s.replace(a, b)
shutil.copy('/home/user/prime/v1923/stack.js', B + '/lib/edge-stack.js')
a = open(B + '/public/app.js').read()
for x, y in [
("const ex = x.src === 'PLUS' ? `TP ${fx(x.tp, x.dp)} = 0.25× stop (close all) · SL locked · time stop ${wt(x.until)}` : x.src === 'LONE' ? `No fixed TP: exit when a Daily candle CLOSES back past ${fx(x.edge, x.dp)} (inside the gap) or after 30 Daily candles. SL moves to entry once price reaches +1R.`",
 "const ex = x.src === 'PLUS' ? `TP ${fx(x.tp, x.dp)} = 0.25× stop (close all) · SL locked · time stop ${wt(x.until)}` : x.src === 'LONE' ? `No fixed TP: exit when a Daily candle CLOSES back past ${fx(x.edge, x.dp)} (inside the gap) or after ${x.maxB || 30} Daily candles (${wt(x.until).slice(0, 5)}). SL moves to entry once price reaches +1R.`"),
("Nothing open right now. Plus fires about 11 times a week; Lone Gap and Daily Fade only a few times a month (they check each Daily close).",
 "Nothing open right now. Plus fires about 11 times a week; Lone Gap and Daily Fade only about 2 times a month (they check each Daily close)."),
("<div class=\"sm mut\" style=\"margin-top:6px\">Longer test, live code, 2009–2026: 🧲 Lone Gap ${B.long.lone.n} trades, ${sgn(B.long.lone.avg)}R per trade (older 70% ${sgn(B.long.lone.train)}R, newest 30% ${sgn(B.long.lone.test)}R) · ↩ Daily Fade ${B.long.fade.n} trades, ${sgn(B.long.fade.avg)}R (newest 30% ${sgn(B.long.fade.test)}R).</div>",
 "<div class=\"sm mut\" style=\"margin-top:6px\">Daily part over 17 years (2009–2026, 30 markets): ${B.long.all.n} trades, ${sgn(B.long.all.avg)}R per trade, worst drop ${B.long.all.dd}R. Rules picked on 2009–2019 only: ${sgn(B.long.all.train)}R there, ${sgn(B.long.all.test)}R on 2020–2026 (new data). With double trading costs: +${B.long.costs2}R. On Gold/Silver with the same exits: 🧲 Lone Gap ${sgn(B.long.control.lone)}R per trade vs ${sgn(B.long.control.bigCandle)}R for other big candles and ${sgn(B.long.control.anyDay)}R for random entries in the trend direction, so it is a real edge, not just gold rising.</div>\n          <div class=\"sm\" style=\"margin-top:8px\"><b class=\"gd\">What changed in v2:</b><br>• ${B.v2.map(esc).join('<br>• ')}</div>"),
("<b>Straight talk:</b> the goal was 3× Prime with 95% wins. The best real result is about <b>2× Prime Plus</b>, and the win rate is about <b>80%</b>, not 95%. Lone Gap wins only about 1 trade in 5, but its wins are big (about +3R), so expect long losing runs.",
 "<b>Straight talk:</b> the goal was 3× Prime with 95% wins. v2 made <b>${B.x.profit}× Prime Plus</b> in the test months, but the win rate is about <b>${B.rows.find(r => r.k === 'stack').win}%</b>, not 95%. Lone Gap wins only about 1 trade in 5 and is mostly Gold/Silver BUYS: its wins are big (often +3R to +10R), but expect long losing runs, and a long gold fall would hurt it. Some months make most of the profit (e.g. Dec 2025)."),
("<div class=\"sm\">• Risk the same amount on every 💎 Plus and 🧲 Lone Gap trade (1R). ↩ Daily Fade uses half (½R).",
 "<div class=\"sm\">• Never more than 4 Daily trades (🧲 + ↩) open at the same time; the app skips new ones until a slot frees.<br>• 🧲 Lone Gap only fires in the direction of the 150-day trend.<br>• Risk the same amount on every 💎 Plus and 🧲 Lone Gap trade (1R). ↩ Daily Fade uses half (½R)."),
("${ED.scanner.lastErr ? ' · ⚠ ' + esc(ED.scanner.lastErr) : ''} · checks every 30 min.</div>",
 "${ED.scanner.lastErr ? ' · ⚠ ' + esc(ED.scanner.lastErr) : ''} · checks every 30 min${ED.scanner.skipped ? ` · skipped ${ED.scanner.skipped} (last: ${esc(ED.scanner.lastSkip.id.split('|').slice(0, 2).join(' '))} · ${esc(ED.scanner.lastSkip.why)})` : ''}.</div>"),
("<div class=\"exh\">💠 PRIME X · EDGE STACK</div>", "<div class=\"exh\">💠 PRIME X · EDGE STACK <span style=\"font-size:11px;color:#8b8b94\">v2</span></div>"),
]: a = rep(a, x, y)
open(B + '/public/app.js', 'w').write(a)
w = open(B + '/public/sw.js').read(); w = rep(w, "sentinel-fxprime-v1-9-22-primex", "sentinel-fxprime-v1-9-23-primex2"); open(B + '/public/sw.js', 'w').write(w)
print('ok')
