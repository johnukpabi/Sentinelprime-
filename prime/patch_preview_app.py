# Prime v1.5.1 — app: stylish LITE locks (cards, banners, chart/agent cover, screener rows), FULL/LITE/LOCKED labels.
def sub(p, old, new, cnt=1):
    t = open(p).read(); assert t.count(old) == cnt, (p[-10:], old[:80], t.count(old)); open(p, 'w').write(t.replace(old, new)); print('ok', p.split('/')[-1], old[:45].replace('\n', ' '))
A = '/home/user/prime/app/src/public/app.js'; H = '/home/user/prime/app/src/public/index.html'
CSS = r"""<style>/* v1.5.1 PRIME LITE locks */
#nav button{position:relative}
#nav button.lk{opacity:.45}#nav button.lk::after{content:'🔒';position:absolute;top:2px;right:8px;font-size:10px}
#nav button.lite::after{content:'LITE';position:absolute;top:2px;right:3px;font:900 7px/1 var(--mono);letter-spacing:.4px;padding:2px 3px;border-radius:4px;background:linear-gradient(90deg,#ffe08a,#c9a54a);color:#1a1300}
.lkc{position:relative;overflow:hidden;border-radius:14px;margin:8px 0;padding:12px 13px 13px;background:radial-gradient(120% 140% at 100% 0%,rgba(246,204,76,.18),transparent 55%),linear-gradient(135deg,#18120a,#0a0a0b 60%,#130d03);box-shadow:0 0 0 1.5px #8a6210,0 8px 26px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,230,150,.08)}
.lkc::before,.lkban::before{content:'';position:absolute;inset:-40% -60%;background:linear-gradient(105deg,transparent 42%,rgba(255,221,120,.15) 50%,transparent 58%);animation:lkShine 3.8s ease-in-out infinite;pointer-events:none}
@keyframes lkShine{0%{transform:translateX(-60%)}60%,100%{transform:translateX(60%)}}
.lkc .lk1{display:flex;align-items:center;gap:9px;position:relative}
.lk-ic{width:36px;height:36px;flex:none;border-radius:11px;display:grid;place-items:center;font-size:17px;background:linear-gradient(145deg,#ffe08a,#c9a54a 55%,#8a6210);box-shadow:0 0 14px rgba(246,204,76,.45),inset 0 1px 0 #fff8;animation:lkPulse 2.4s ease-in-out infinite}
@keyframes lkPulse{50%{box-shadow:0 0 24px rgba(246,204,76,.8),inset 0 1px 0 #fff8}}
.lkc .lk-s{font:800 16px var(--mono);color:#fff;letter-spacing:.5px}
.lkc .lk-n{font-size:11px;color:#b9a77a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lk-vip{margin-left:auto;flex:none;font:900 9.5px/1 var(--mono);letter-spacing:1.6px;padding:6px 9px;border-radius:99px;color:#1a1300;background:linear-gradient(90deg,#ffe08a,#f6cc4c 45%,#c9a54a);box-shadow:0 2px 10px rgba(246,204,76,.35)}
.lkc .lk-q{display:inline-flex;align-items:center;gap:8px;margin-top:10px;position:relative;font:800 12px var(--mono);color:#ffe08a;padding:6px 10px;border-radius:9px;border:1px solid #8a6210;background:rgba(246,204,76,.08)}
.lkc .lk-q i{display:inline-block;width:64px;height:6px;border-radius:9px;background:#2a2006;overflow:hidden;position:relative}
.lkc .lk-q i b{position:absolute;left:0;top:0;bottom:0;border-radius:9px;background:linear-gradient(90deg,#c9a54a,#ffe08a)}
.lkc .lk-blur{position:relative;margin-top:10px;display:flex;gap:6px;flex-wrap:wrap;filter:blur(4px);opacity:.75;user-select:none;pointer-events:none}
.lkc .lk-blur span{padding:6px 10px;border-radius:8px;font:700 12px var(--mono);background:#1d1608;color:#e6d39c;border:1px solid #3a2a08}
.lkc .lk-blur span.r{background:#3a0d0d;color:#ffb3b3;border-color:#7a1d1d}.lkc .lk-blur span.g{background:#0d2a17;color:#9ff0b8;border-color:#1d6b3a}
.lkc .lk-cta{position:relative;margin-top:10px;padding-top:9px;border-top:1px dashed #3a2a08;font-size:11.5px;color:#d8c48a;line-height:1.45}.lkc .lk-cta b{color:#fff}
.lkban{position:relative;overflow:hidden;border-radius:14px;margin:8px 0 10px;padding:13px 14px;background:linear-gradient(120deg,#2a1d05,#0d0a03 55%,#1d1404);box-shadow:0 0 0 1.5px #c9a54a,0 6px 22px rgba(0,0,0,.5)}
.lkban .t{position:relative;font:900 12.5px var(--mono);letter-spacing:2.5px;background:linear-gradient(90deg,#fff1c2,#f6cc4c,#c9a54a);-webkit-background-clip:text;background-clip:text;color:transparent}
.lkban .d{position:relative;font-size:12px;color:#e6d9b0;margin-top:5px;line-height:1.5}.lkban .d b{color:#fff}
.lkban .k{position:relative;display:flex;gap:6px;margin-top:9px;flex-wrap:wrap}
.lkban .k span{font:700 11px var(--mono);padding:4px 9px;border-radius:99px;border:1px solid #6b4a08;color:#ffe08a;background:#1a1405}
.mlk{position:relative;overflow:hidden;min-height:140px}
.mlk>*{filter:blur(9px) saturate(.4);pointer-events:none;user-select:none}
.mlk::after{content:attr(data-lk);position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;white-space:pre-line;padding:18px;font:800 13.5px/1.6 system-ui;color:#ffe08a;text-shadow:0 2px 10px #000;background:radial-gradient(circle at 50% 42%,rgba(52,36,6,.82),rgba(5,6,8,.95) 72%);box-shadow:inset 0 0 0 1.5px #8a6210;border-radius:inherit}
.mc.lk{background:linear-gradient(90deg,#3a2a08,#1a1405);color:#ffe08a;border:1px solid #8a6210}
.lkpage{position:relative;overflow:hidden;text-align:center;padding:34px 18px 26px;border-radius:16px;background:radial-gradient(90% 70% at 50% 0%,rgba(246,204,76,.22),transparent 60%),linear-gradient(160deg,#1a1306,#070708 65%);box-shadow:0 0 0 1.5px #8a6210}
.lkpage::before{content:'';position:absolute;inset:-40% -60%;background:linear-gradient(105deg,transparent 42%,rgba(255,221,120,.13) 50%,transparent 58%);animation:lkShine 4s ease-in-out infinite;pointer-events:none}
.lkpage .big{width:78px;height:78px;margin:0 auto;border-radius:24px;display:grid;place-items:center;font-size:38px;background:linear-gradient(145deg,#ffe08a,#c9a54a 55%,#7a5510);box-shadow:0 0 30px rgba(246,204,76,.5),inset 0 2px 0 #fff8;animation:lkPulse 2.4s ease-in-out infinite}
</style>
</head>"""
sub(H, "<style>#nav button.lk{opacity:.45;position:relative}#nav button.lk::after{content:'🔒';position:absolute;top:2px;right:8px;font-size:10px}</style>\n</head>", CSS)
sub(H, '  <section data-tabs="signal" id="today"></section>', '  <section data-tabs="signal" id="lockSigs"></section>\n  <section data-tabs="signal" id="today"></section>')
# helpers (after FEAT_ICON)
sub(A, "async function loadMe() { if (SNAP) return;",
r"""const pvK = k => ((ME && ME.all) || []).some(f => f.k === k && f.pv);
const PVLOW = () => (ME && ME.pvLow) || 50;
const bandOf = (q, b) => b || (q >= 75 ? 'STRONG' : q >= 50 ? 'GOOD' : 'STANDARD');
function lockCard(x, kind, scoreName) {
  const q = Math.round(x.mlock ? x.mlock.q : x.q), band = bandOf(q, x.mlock ? x.mlock.band : x.band), k = kind || (x.mlock && x.mlock.kind) || 'Strong setup';
  return `<div class="lkc"><div class="lk1"><span class="lk-ic">🔒</span><div style="min-width:0"><div class="lk-s">${esc(x.sym)}</div><div class="lk-n">${esc(x.name || '')}${x.name ? ' · ' : ''}${esc(k)}</div></div><span class="lk-vip">👑 FULL</span></div>
  <div class="lk-q">⭐ ${esc(scoreName || 'Prime Quality')} ${q}/100 · ${esc(band)}<i><b style="width:${Math.max(4, Math.min(100, q))}%"></b></i></div>
  <div class="lk-blur"><span class="g">▲▼ ●●●●</span><span>Entry ●.●●●●●</span><span class="r">⛔ STOP LOSS ●.●●●●●</span><span>TP1 ●.●●●●●</span></div>
  <div class="lk-cta">🔑 Direction, entry, stop loss and TP are locked. Ask the owner to unlock <b>FULL access</b>${ME && ME.code ? ` · your code <b>${esc(ME.code)}</b>` : ''}</div></div>`;
}
function liteBanner(kind, n) {
  return `<div class="lkban"><div class="t">👑 PRIME LITE</div><div class="d">You see <b>1 strong ${kind}</b> plus every low-score one (score under ${PVLOW()}). ${n ? `<b>${n} more strong ${kind}${n === 1 ? ' is' : 's are'} locked</b> 🔒` : 'No other strong ones right now.'}</div>
  <div class="k"><span>🔓 1 strong</span><span>👁 low scores</span><span>🔒 ${n} locked</span><span>👑 FULL = everything</span></div></div>`;
}
function renderLockSigs() {
  const el = $('#lockSigs'); if (!el) return; const L = (D && D.lockedSigs) || [];
  el.innerHTML = ME && !ME.owner && L.length ? liteBanner('live signal', L.length) + L.map(x => lockCard(x, 'Live signal · ' + (x.fam || 'PRIME'))).join('') : '';
}
const MLK_IDS = ['chartCard', 'agTop', 'G1', 'ag4', 'agFVG', 'G4', 'ag9', 'agZ', 'agS'];
function applyMLock() {
  const lk = M && M.mlock && M.sym === sel ? M.mlock : null;
  MLK_IDS.forEach((id, i) => { const e = document.getElementById(id); if (!e) return; e.classList.toggle('mlk', !!lk);
    if (lk) e.dataset.lk = i < 2 ? `🔒  ${sel} · STRONG SETUP\nPrime Quality ${Math.round(lk.q)}/100 ${bandOf(lk.q, lk.band)}\n\nChart levels and agent details are locked.\n👑 Ask the owner for FULL access` : `🔒 ${sel} · FULL access only`; });
}
async function loadMe() { if (SNAP) return;""")
# nav + tab guard: only non-LITE sections can be fully locked
sub(A, "const lk = !!(mem && fk && !(ME.feats || []).includes(fk)); b.classList.toggle('lk', lk);",
 "const off = !!(mem && fk && !(ME.feats || []).includes(fk)); b.classList.toggle('lk', off && !pvK(fk)); b.classList.toggle('lite', off && pvK(fk));")
sub(A, "if (mem) { const fk = TAB_FEAT[tab]; if ((fk && !(ME.feats || []).includes(fk)) || tab === 'owner') setTab(tab);",
 "if (mem) { const fk = TAB_FEAT[tab]; if ((fk && !(ME.feats || []).includes(fk) && !pvK(fk)) || tab === 'owner') setTab(tab);")
sub(A, "const fk = TAB_FEAT[t]; if (fk && !(ME.feats || []).includes(fk)) { lockedTab(t, fk); t = 'locked'; }",
 "const fk = TAB_FEAT[t]; if (fk && !(ME.feats || []).includes(fk) && !pvK(fk)) { lockedTab(t, fk); t = 'locked'; }")
sub(A, "if (t && TAB_FEAT[t] && (ME.feats || []).includes(TAB_FEAT[t])) setTab(t); }", "if (t && TAB_FEAT[t] && ((ME.feats || []).includes(TAB_FEAT[t]) || pvK(TAB_FEAT[t]))) setTab(t); }")
# stylish fully-locked page
sub(A, """  el.innerHTML = `<div style="text-align:center;padding:34px 14px"><div style="font-size:46px">🔒</div><h2 style="color:#f6cc4c;font-size:18px;margin:10px 0 6px">${esc(f.label)} — locked</h2>
  <div class="mut" style="font-size:13px;line-height:1.5">Only the owner can unlock this section for your phone.<br>Ask the owner and give them your code <b style="color:#fff;user-select:all">${esc(ME.code || '')}</b>.</div>
  <button class="btn gold" id="lkBack" style="margin-top:16px">← Back to signals</button></div>`;""",
 """  el.innerHTML = `<div class="lkpage"><div class="big">🔒</div><div class="lk-vip" style="display:inline-block;margin:16px 0 0">👑 FULL ACCESS ONLY</div>
  <h2 style="position:relative;color:#fff;font-size:20px;margin:12px 0 6px;letter-spacing:.3px">${esc(f.label)}</h2>
  <div style="position:relative;font-size:13px;line-height:1.55;color:#d8c48a">This section is locked for your phone.<br>Only the owner can unlock it.</div>
  <div style="position:relative;margin:14px auto 0;max-width:260px;padding:10px;border-radius:12px;border:1px dashed #8a6210;background:#0d0a03"><div style="font-size:11px;color:#b9a77a">Send the owner your code</div><div style="font:800 18px var(--mono);color:#ffe08a;letter-spacing:.06em;user-select:all;margin-top:3px">${esc(ME.code || '')}</div></div>
  <button class="btn gold" id="lkBack" style="position:relative;margin-top:16px">← Back to signals</button></div>`;""")
# member More page: FULL / LITE / LOCKED
sub(A, """const rows = all.map(f => `<div class="tg-row"><span>${FEAT_ICON[f.k] || '•'} ${esc(f.label)}</span><span style="font:700 12px var(--mono);color:${fs.includes(f.k) ? '#27ed60' : '#8a6210'}">${fs.includes(f.k) ? '🔓 OPEN' : '🔒 LOCKED'}</span></div>`).join('');""",
 """const rows = all.map(f => { const full = fs.includes(f.k), st = full ? ['🔓 FULL', '#27ed60'] : f.pv ? ['👁 LITE', '#f6cc4c'] : ['🔒 LOCKED', '#8a6210']; return `<div class="tg-row"><span>${FEAT_ICON[f.k] || '•'} ${esc(f.label)}</span><span style="font:800 12px var(--mono);color:${st[1]}">${st[0]}</span></div>`; }).join('');""")
sub(A, "${open} of ${all.length} sections open</div></div>", "${open} of ${all.length} sections FULL</div></div>")
sub(A, """<div class="mut" style="font-size:11.5px;margin-top:6px">Locked sections can only be opened by the owner.</div>""",
 """<div class="mut" style="font-size:11.5px;margin-top:6px;line-height:1.45">👁 <b>LITE</b> = 1 strong setup + every low-score one (score under ${PVLOW()}); the other strong setups show as 🔒. Only the owner can unlock <b>FULL</b>.</div>""")
# forming: banner + lock cards + sort
sub(A, "  if (fmF === 'close') rows = rows.filter(m => m.open ||", "  if (fmF === 'close') rows = rows.filter(m => m.mlock || m.open ||")
sub(A, "(ord[fmStage(a)] - ord[fmStage(b)])", "((a.mlock ? 2.5 : ord[fmStage(a)]) - (b.mlock ? 2.5 : ord[fmStage(b)]))")
sub(A, """  <div id="fmRows">${rows.map(m => {
    const f = m.f,""", """  ${FM.preview && ME && !ME.owner ? liteBanner('setup', FM.preview.strongLocked) : ''}
  <div id="fmRows">${rows.map(m => {
    if (m.mlock) return lockCard(m, 'Forming setup');
    const f = m.f,""")
# reversal
sub(A, "  const watch = rows.slice(0, 40).map(m => { const w = m.w;", "  const watch = rows.slice(0, 40).map(m => { if (m.mlock) return lockCard(m, 'Reversal setup', 'Reversal score'); const w = m.w;")
sub(A, """  <div class="fm-sec" style="font-size:12px">Provisional reversal plans now""", """  ${RV.preview && ME && !ME.owner ? liteBanner('reversal setup', RV.preview.strongLocked) : ''}
  <div class="fm-sec" style="font-size:12px">Provisional reversal plans now""")
# screener row
sub(A, '<div class="mw-chips">${m.ready ? ', """<div class="mw-chips">${m.mlock ? `<span class="mc lk">🔒 Strong setup · ${Math.round(m.mlock.q)}/100 · 👑 FULL only</span>` : m.ready ? """)
# chart cover + signal-tab locked list
sub(A, "M = m; renderChartHead();", "M = m; applyMLock(); renderChartHead();")
sub(A, "  if (tab === 'signal') { renderRadar(); renderFormCard(); renderToday(); }", "  if (tab === 'signal') { renderRadar(); renderFormCard(); renderToday(); renderLockSigs(); }\n  applyMLock();")
# owner card: Full / Lite / Locked chips + summary
sub(A, "  const pct = fs => Math.round(100 * (F.length - fs.length) / (F.length || 1));",
 "  const pct = fs => Math.round(100 * (F.length - fs.length) / (F.length || 1));\n  const sumF = fs => { const full = fs.length, lite = F.filter(f => f.pv && !fs.includes(f.k)).length; return `${full} full · ${lite} lite · ${F.length - full - lite} locked`; };\n  const chipL = (f, on) => on ? `🔓 ${esc(f.label)}` : f.pv ? `👁 ${esc(f.label)} · lite` : `🔒 ${esc(f.label)}`;")
sub(A, '<span class="mut">${pct(m.feats)}% locked</span>', '<span class="mut">${sumF(m.feats)}</span>')
sub(A, """data-mf="${m.id}|${f.k}" style="cursor:pointer">${m.feats.includes(f.k) ? '🔓' : '🔒'} ${esc(f.label)}</button>""", """data-mf="${m.id}|${f.k}" style="cursor:pointer">${chipL(f, m.feats.includes(f.k))}</button>""")
sub(A, """data-mdef="${f.k}" style="cursor:pointer">${def.includes(f.k) ? '🔓' : '🔒'} ${esc(f.label)}</button>""", """data-mdef="${f.k}" style="cursor:pointer">${chipL(f, def.includes(f.k))}</button>""")
sub(A, "New codes open only ${def.length} of ${F.length} sections (${pct(def)}% locked); you unlock more per phone below.",
 "New codes start as <b>${sumF(def)}</b>. 👁 <b>Lite</b> = they see 1 strong setup + every low-score one (under 50); the other strong setups show as 🔒 cards. Tap a section below to give that phone 🔓 <b>Full</b>.")
sub(A, """<button class="btn" data-ma="lock70|${m.id}">🔒 Lock 70%</button>""", """<button class="btn" data-ma="lock70|${m.id}">👁 Back to Lite</button>""")
sub(A, "'🔒 Back to the basic 30% for ' + m.name", "'👁 Back to Lite for ' + m.name")
sub(A, "(s.has(k) ? '🔓 Unlocked ' : '🔒 Locked ')", "(s.has(k) ? '🔓 Full: ' : ((OWM.feats || []).find(f => f.k === k) || {}).pv ? '👁 Lite: ' : '🔒 Locked: ')")
SW = '/home/user/prime/app/src/public/sw.js'
sub(SW, "const CACHE = 'sentinel-fxprime-v1-5-0-members';", "const CACHE = 'sentinel-fxprime-v1-5-1-lite';")
