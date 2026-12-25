# v1.5.5: paper tracker follows BOTH variants — 'safe' (score + progress + safety checks) and 'raw' (score + progress only)
B='/home/user/prime/app/src/'
def sub(f,old,new,count=1):
    s=open(B+f).read(); n=s.count(old)
    assert n==count,(f,n,old[:80]); s=s.replace(old,new); open(B+f,'w').write(s)
F='lib/forming-log.js'
sub(F,"  const open = () => L.paper.filter(t => !t.end);","  const open = v => L.paper.filter(t => !t.end && (v == null || (t.v || 'safe') === v));")
sub(F,"""    const seen = new Set();
    for (const m of rows || []) {""","""    const seen = new Set();
    for (const v of ['safe', 'raw']) for (const m of rows || []) {""")
sub(F,"""      const key = `${f.d}|${pl.fam || f.best}`; seen.add(m.sym);
      const arm = L.armed[m.sym]; if (arm && arm !== key) delete L.armed[m.sym];
      const q = f.pq && f.pq.q != null ? +f.pq.q : null, pct = +(f.pct || pl.progress || 0);
      if (q == null || q < QMIN || pct < PMIN || L.armed[m.sym]) continue;
      if (safety(f).length || m.open) continue;   // a confirmed Prime signal already open on this market → 1 trade per market""","""      const key = `${f.d}|${pl.fam || f.best}`, ak = v + ':' + m.sym; seen.add(ak);
      const arm = L.armed[ak]; if (arm && arm !== key) delete L.armed[ak];
      const q = f.pq && f.pq.q != null ? +f.pq.q : null, pct = +(f.pct || pl.progress || 0);
      if (q == null || q < QMIN || pct < PMIN || L.armed[ak]) continue;
      if ((v === 'safe' && safety(f).length) || m.open) continue;   // a confirmed Prime signal already open on this market → 1 trade per market""")
sub(F,"""      if (L.rest[m.sym] === watDay(now) || open().some(t => t.sym === m.sym) || open().length >= MAX_OPEN) continue;
      L.armed[m.sym] = key;""","""      if (L.rest[ak] === watDay(now) || open(v).some(t => t.sym === m.sym) || open(v).length >= MAX_OPEN) continue;
      L.armed[ak] = key;""")
sub(F,"""      const t = { id: 'F' + m.sym + now.toString(36), sym: m.sym,""","""      const t = { id: (v === 'safe' ? 'F' : 'FR') + m.sym + now.toString(36), v, fails: safety(f), sym: m.sym,""")
sub(F,"""      say('FORM', `📒 ${t.sym}""","""      say('FORM', `📒 ${v === 'raw' ? '[score only] ' : ''}${t.sym}""")
sub(F,"""      try { onEntry(t); } catch""","""      if (v === 'safe') try { onEntry(t); } catch""")
sub(F,"""    for (const s of Object.keys(L.armed)) if (!seen.has(s)) delete L.armed[s];""","""    for (const s of Object.keys(L.armed)) if (!seen.has(s)) delete L.armed[s];   // keys are 'safe:SYM' / 'raw:SYM'""")
sub(F,"""    if (R < 0) L.rest[t.sym] = watDay(now);""","""    if (R < 0) L.rest[(t.v || 'safe') + ':' + t.sym] = watDay(now);""")
sub(F,"""    say('FORM', `📒 ${t.sym} ${t.side} forming paper trade closed""","""    say('FORM', `📒 ${t.v === 'raw' ? '[score only] ' : ''}${t.sym} ${t.side} forming paper trade closed""")
sub(F,"""    const P = L.paper.slice().sort((a, b) => b.at - a.at);
    return { qMin: QMIN, pMin: PMIN, since: L.since, usd: riskUSD(),
      paper: { open: P.filter(t => !t.end).map(t => ({ ...t, now: priceOf(t.sym) })), done: P.filter(t => t.end).slice(0, 60), sum: summary(L.paper, 'pnl'), sumR: summary(L.paper, 'R') },""","""    const P = L.paper.slice().sort((a, b) => b.at - a.at), pv = v => {
      const all = L.paper.filter(t => (t.v || 'safe') === v), Q = P.filter(t => (t.v || 'safe') === v);
      return { open: Q.filter(t => !t.end).map(t => ({ ...t, now: priceOf(t.sym) })), done: Q.filter(t => t.end).slice(0, 60), sum: summary(all, 'pnl'), sumR: summary(all, 'R') }; };
    return { qMin: QMIN, pMin: PMIN, since: L.since, usd: riskUSD(), paper: pv('safe'), raw: pv('raw'),""")
# UI
A='public/app.js'
sub(A,"""  const P = F.paper, dp = t => (t.dp != null ? t.dp : 5);
  const openRows = P.open.map(""","""  const P = F.paper, RW = F.raw || { open: [], done: [], sum: { n: 0, wins: 0, losses: 0, win: null, total: 0, dd: 0 } }, dp = t => (t.dp != null ? t.dp : 5);
  const rwRows = RW.open.concat(RW.done.slice(0, 25)).map(t => row(`<b>${esc(t.sym)}</b> ${t.side} · ${t.end ? esc(t.why) : 'open @ ' + t.entry.toFixed(dp(t))}<br><small class="mut">${esc(t.fam)} · Q ${t.q} · ${t.pct}%${t.fails && t.fails.length ? ' · ⚠ ' + esc(t.fails.join(', ')) + ' failed' : ''} · ${t2(t.at)}</small>`, t.end ? `${money(t.pnl)}<br><small>${t.R >= 0 ? '+' : ''}${t.R}R</small>` : 'open', t.end ? col(t.pnl) : '#f6cc4c')).join('');
  const openRows = P.open.map(""")
sub(A,"""    ${doneRows ? `<details style="margin-top:8px"><summary style="cursor:pointer;font-size:12px;color:#9fe870">Closed paper trades (${P.done.length} shown)</summary>${doneRows}</details>` : ''}""","""    ${doneRows ? `<details style="margin-top:8px"><summary style="cursor:pointer;font-size:12px;color:#9fe870">Closed paper trades (${P.done.length} shown)</summary>${doneRows}</details>` : ''}
    <div style="margin-top:12px;font-weight:800;font-size:12px;color:#ffcf7a">🧪 Score + progress only <span class="mut" style="font-weight:400;font-size:11px">no safety checks — like taking every plan at Quality ≥ ${F.qMin} and ≥ ${F.pMin}% (test: 67% wins, −585R)</span></div>
    ${tiles(RW.sum, '$')}
    ${rwRows ? `<details style="margin-top:6px"><summary style="cursor:pointer;font-size:12px;color:#ffcf7a">Score-only paper trades (${RW.open.length} open · ${RW.done.length} closed)</summary>${rwRows}</details>` : ''}""")
sub(A,"""<div style="margin-top:12px;font-weight:800;font-size:12.5px;color:#fff">🧪 Paper tracker <span""","""<div style="margin-top:12px;font-weight:800;font-size:12.5px;color:#fff">🧪 Paper tracker · with safety checks <span""")
print('ok')
