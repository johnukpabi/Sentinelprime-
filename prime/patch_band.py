# Prime v1.5.2 — LITE: also lock forming setups at 50–60% setup progress; Analysis: agents ↓ locked on every market for LITE members.
def sub(p, old, new, cnt=1):
    t = open(p).read(); assert t.count(old) == cnt, (p[-10:], old[:80], t.count(old)); open(p, 'w').write(t.replace(old, new)); print('ok', p.split('/')[-1], old[:45].replace('\n', ' '))
SV = '/home/user/prime/app/src/server.js'; A = '/home/user/prime/app/src/public/app.js'; H = '/home/user/prime/app/src/public/index.html'
sub(SV, "const PV_LOW = 50;", "const PV_LOW = 50, PV_BAND = [50, 60];   // v1.5.2 owner: in LITE also lock setups at 50–60% setup progress")
sub(SV, "return new Map(xs.slice(1).map(x => [x[0], { q: x[1], band: x[2] || '' }])); };", "return new Map(xs.slice(1).map(x => [x[0], { q: x[1], band: x[2] || '', pct: x[3] == null ? null : x[3] }])); };")
sub(SV, "    if (q != null && q >= PV_LOW && f.d && !['closed', 'off'].includes(f.stage)) fx.push([a.sym, q, f.pq.band]);",
 "    const fp = f && f.pct != null ? Math.round(+f.pct) : null, inBand = fp != null && fp >= PV_BAND[0] && fp < PV_BAND[1];\n"
 "    if (f && f.d && !['closed', 'off'].includes(f.stage) && ((q != null && q >= PV_LOW) || inBand)) fx.push([a.sym, q == null ? 0 : q, f.pq && f.pq.band, fp]);")
sub(SV, "const lk = v.FL.get(x.sym); if (lk) return { ...lockStub(x, lk, 'Forming setup'),",
 "const lk = v.FL.get(x.sym); if (lk) return { ...lockStub(x, lk, lk.pct != null ? `Forming setup · ${lk.pct}% formed` : 'Forming setup'),")
sub(SV, "preview: v.FL.size || v.RL.size ? { strongLocked: v.FL.size, low: PV_LOW } : null,", "preview: v.FL.size || v.RL.size ? { strongLocked: v.FL.size, low: PV_LOW, band: PV_BAND } : null,")
# app
sub(A, """function liteBanner(kind, n) {
  return `<div class="lkban"><div class="t">👑 PRIME LITE</div><div class="d">You see <b>1 strong ${kind}</b> plus every low-score one (score under ${PVLOW()}). ${n ? `<b>${n} more strong ${kind}${n === 1 ? ' is' : 's are'} locked</b> 🔒` : 'No other strong ones right now.'}</div>
  <div class="k"><span>🔓 1 strong</span><span>👁 low scores</span><span>🔒 ${n} locked</span><span>👑 FULL = everything</span></div></div>`;""",
"""function liteBanner(kind, n, band) {
  return `<div class="lkban"><div class="t">👑 PRIME LITE</div><div class="d">You see <b>1 strong ${kind}</b> plus low-score ones (score under ${PVLOW()})${band ? `. Setups at <b>${band[0]}–${band[1]}% progress</b> are locked too` : ''}. ${n ? `<b>${n} ${kind}${n === 1 ? ' is' : 's are'} locked</b> 🔒` : 'Nothing else is locked right now.'}</div>
  <div class="k"><span>🔓 1 strong</span><span>👁 low scores</span>${band ? `<span>🔒 ${band[0]}–${band[1]}% formed</span>` : ''}<span>🔒 ${n} locked</span><span>👑 FULL = everything</span></div></div>`;""")
sub(A, "liteBanner('setup', FM.preview.strongLocked)", "liteBanner('setup', FM.preview.strongLocked, FM.preview.band)")
sub(A, """function applyMLock() {
  const lk = M && M.mlock && M.sym === sel ? M.mlock : null;
  MLK_IDS.forEach((id, i) => { const e = document.getElementById(id); if (!e) return; e.classList.toggle('mlk', !!lk);
    if (lk) e.dataset.lk""", """function applyMLock() {
  const lk = M && M.mlock && M.sym === sel ? M.mlock : null, agLk = !!(ME && !ME.owner && !(ME.feats || []).includes('analysis'));   // v1.5.2: LITE = agents ↓ locked on every market
  MLK_IDS.forEach((id, i) => { const e = document.getElementById(id); if (!e) return; const on = !!lk || (agLk && i > 0); e.classList.toggle('mlk', on);
    if (!lk && on) e.dataset.lk = i === 1 ? `🔒  PRIME AGENTS · LITE\\nThe 4 agents' checks, zones and plan details\\nare for FULL access only.\\n\\n👑 Ask the owner to unlock Analysis${ME && ME.code ? '\\nYour code: ' + ME.code : ''}` : '🔒 Agent details · 👑 FULL access only';
    else if (lk) e.dataset.lk""")
sub(H, ".mlk>*{filter:blur(9px) saturate(.4);pointer-events:none;user-select:none}", ".mlk>*{filter:blur(9px) saturate(.4);pointer-events:none;user-select:none}\n.mlk:empty{display:none}")
SW = '/home/user/prime/app/src/public/sw.js'
sub(SW, "const CACHE = 'sentinel-fxprime-v1-5-1-lite';", "const CACHE = 'sentinel-fxprime-v1-5-2-lite';")
