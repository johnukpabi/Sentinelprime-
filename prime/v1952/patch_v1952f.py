import sys
B='/home/user/prime/app/src/'
def rep(f,a,b,n=1):
    s=open(B+f).read(); c=s.count(a)
    if c!=n: sys.exit(f'FAIL {f}: {c}x {a[:80]!r}')
    open(B+f,'w').write(s.replace(a,b))
# exit price + time stop in the PRIME X payload
rep('lib/edge-stack.js',"r: x.r, end: x.closed || null, fam: x.fam, until: x.ts,","r: x.r, end: x.closed || null, exitPx: x.exitPx != null ? x.exitPx : null, fam: x.fam, until: x.ts,")
rep('lib/edge-stack.js',"st: t.st, r: t.r, end: t.end || null,","st: t.st, r: t.r, end: t.end || null, exitPx: t.exitPx != null ? t.exitPx : t.exit != null ? t.exit : null,")
# global helper: plain reason why a trade closed
rep('public/app.js',"function planLockTime(p) {",
r"""function closeWhy(x) {   /* v1.9.52f transparency: why a trade left the open list */
  if (!x || !x.end || x.st === 'open') return '';
  const dp = x.dp != null ? x.dp : 5, f = v => v == null || !isFinite(+v) ? '—' : (+v).toFixed(dp), T = t => planFormedTime({ formedAt: t }) || '—', E = s => String(s || '').replace(/[<>&"]/g, '');
  const r = x.r != null ? x.r : x.R, ex = x.exitPx != null ? x.exitPx : x.exit, st = x.st || (r > 0 ? 'win' : r < 0 ? 'loss' : 'be'), w = x.why ? ' · ' + E(x.why) : '';
  if (st === 'time') { const late = x.until && x.end - x.until > 2 * 3600e3, h = x.until && x.t ? Math.round((x.until - x.t) / 3600e3) : null;
    return `⏱ Closed by the ${h ? h + '-hour ' : ''}time stop. It ran out on ${T(x.until)}${late ? ' while the market was closed (weekend)' : ''}, so the trade was closed at the first price after that${late ? ', when the market reopened' : ''}: ${f(ex)} on ${T(x.end)}.`; }
  if (st === 'win') return `✅ Price reached the take profit ${f(x.tp)} · closed ${T(x.end)}${w}.`;
  if (st === 'loss') return `❌ Price reached the stop loss ${f(x.slNow || x.sl)} · closed ${T(x.end)}${w}.`;
  return `Closed at ${f(ex)} on ${T(x.end)}${w}.`;
}
function planLockTime(p) {""")
# PRIME X closed cards: show the reason
rep('public/app.js','<div class="sm mut" style="margin-top:4px">${ex}${x.why ? \' · \' + esc(x.why) : \'\'}</div></div>`;',
 '${x.st !== \'open\' && x.end ? `<div class="sm" style="margin-top:4px;color:#e5e7eb">${closeWhy(x)}</div>` : \'\'}<div class="sm mut" style="margin-top:4px">${ex}${x.why ? \' · \' + esc(x.why) : \'\'}</div></div>`;')
# Signal Board: closed in the last 48 h stay visible with result + reason
rep('public/app.js',"""        ${L.length ? L.map(x => x.html).join('') : `<div class="sm mut">No open trade right now${wkend() ? ' (weekend: markets closed)' : ''}. New signals appear here by themselves and you get a push.</div>`}</div>`;
    }""","""        ${L.length ? L.map(x => x.html).join('') : `<div class="sm mut">No open trade right now${wkend() ? ' (weekend: markets closed)' : ''}. New signals appear here by themselves and you get a push.</div>`}${recentHtml()}</div>`;
    }
    function recentClosed() {   /* v1.9.52f: nothing disappears — trades closed in the last 48 h stay on the board with the result and the reason */
      const now = Date.now(), H = 48 * 3600e3, out = [], ok = x => x && x.end && now - x.end < H;
      ((EG && EG.plus) || []).filter(x => x.st !== 'open' && ok(x)).forEach(x => out.push([x, 'plus']));
      ((EG && EG.daily) || []).filter(x => x.st !== 'open' && !x.test && ok(x)).forEach(x => out.push([x, 'daily']));
      ((FS && FS.done) || []).filter(ok).forEach(x => out.push([x, 'form']));
      return out.sort((a, b) => b[0].end - a[0].end);
    }
    function cCard([x, kind]) {
      const up = x.d > 0, r = x.r != null ? x.r : x.R, usd = r != null && x.riskUSD != null ? r * x.riskUSD : null, ex = x.exitPx != null ? x.exitPx : x.exit;
      const lab = kind === 'form' ? '📒 FORMING SIGNAL' : kind === 'plus' ? '💎 PLUS' : x.src === 'LONE' ? '🧲 LONE GAP' : '↩ DAILY FADE';
      const res = x.st === 'time' ? '⏱ TIME STOP' : r > 0 ? '✅ WIN' : r < 0 ? '❌ LOSS' : '➖ FLAT';
      return `<div class="tr" style="opacity:.92;border-style:dashed"><div class="rw"><span><span class="bdg">${lab}</span><b class="${up ? 'up' : 'dn'}">${up ? '▲ BUY' : '▼ SELL'}</b> <b>${e2(x.sym)}</b></span><b class="${r > 0 ? 'up' : r < 0 ? 'dn' : 'mut'}">CLOSED · ${res} ${r != null ? (r >= 0 ? '+' : '') + (+r).toFixed(2) + 'R' : ''}</b></div>
        <div class="rw"><span class="mut">Entry → exit</span><b>${fx(x.entry, x.dp)} → ${ex != null ? fx(ex, x.dp) : '—'}</b></div>
        <div class="rw"><span class="mut">Opened · closed</span><span>${watT(x.t || x.at || x.fillT)} → ${watT(x.end)} WAT</span></div>${usd != null ? `<div class="rw"><span class="mut">Result</span><b class="${usd >= 0 ? 'up' : 'dn'}">${usd >= 0 ? '+' : '−'}$${Math.abs(usd).toFixed(2)}</b></div>` : ''}
        <div class="sm" style="margin-top:4px">${closeWhy(x)}</div></div>`;
    }
    function recentHtml() { const C = recentClosed(); if (!C.length) return '';
      return `<div class="sm" style="margin:12px 0 4px;font-weight:800;color:#cbd5e1">📁 CLOSED IN THE LAST 48 HOURS (${C.length}) · nothing is deleted — every result stays in the record</div>${C.map(cCard).join('')}`; }""")
print('patched OK')
