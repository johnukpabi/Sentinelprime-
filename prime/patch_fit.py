# Prime v1.5.3 — "price fit" on every provisional plan: shows where live price is vs the plan entry (pending retest / at entry /
# past TP1 / zone broken), so plans never look like they don't match the chart. Display only — no rule changes.
def sub(p, old, new, cnt=1):
    t = open(p).read(); assert t.count(old) == cnt, (p[-12:], old[:80], t.count(old)); open(p, 'w').write(t.replace(old, new)); print('ok', p.split('/')[-1], old[:45].replace('\n', ' '))
A = '/home/user/prime/app/src/public/app.js'; H = '/home/user/prime/app/src/public/index.html'; SV = '/home/user/prime/app/src/server.js'; PU = '/home/user/prime/app/src/lib/push.js'; SW = '/home/user/prime/app/src/public/sw.js'
sub(A, "function renderPlanPanel() {", r"""// v1.5.3 PRICE FIT: where is live price compared with a provisional plan? (owner Nov 11: plan levels did not match the live price)
function planFit(p, px, dp, sym) {
  if (!p || px == null || !isFinite(px) || p.entry == null || p.sl == null) return null;
  const d = p.side === 'BUY' ? 1 : -1, tp = (p.tps || []).map(v => typeof v === 'number' ? v : v && v.price).find(Number.isFinite);
  const risk = Math.abs(p.entry - p.sl) || 1e-9, tol = 0.12 * risk, pipSz = sym && FIATPAIR.test(sym) ? (/JPY$/.test(sym) ? 0.01 : 0.0001) : 0;
  const amt = v => pipSz ? (Math.abs(v) / pipSz).toFixed(1) + ' pips' : fmt(Math.abs(v), Math.min(dp, 2));
  const rel = (px - p.entry) * d, now = fmt(px, dp), E = fmt(p.entry, dp);
  if ((px - p.sl) * d <= 0) return { state: 'void', html: `<div class="pfit void">⛔ <b>Price ${now} is beyond the stop loss</b> — this zone is broken. Ignore this plan; it is not a trade.</div>` };
  if (Math.abs(px - p.entry) <= tol) return { state: 'at', html: `<div class="pfit at">📍 <b>Price ${now} is AT the entry</b> (${amt(px - p.entry)} away). Still NOT a signal — wait for the agents to confirm.</div>` };
  if (rel > 0) { const past = tp != null && (px - tp) * d >= 0;
    return { state: past ? 'past' : 'pend', html: `<div class="pfit ${past ? 'past' : 'pend'}">⏳ <b>PENDING RETEST</b> · price now <b>${now}</b> is <b>${amt(px - p.entry)} ${px < p.entry ? 'BELOW' : 'ABOVE'}</b> the entry. ${p.side} only if price comes back <b>${d === 1 ? 'DOWN' : 'UP'} to ${E}</b>.${past ? ` Price has already passed TP1 ${fmt(tp, dp)} — <b>do not chase it</b>.` : ''} Entry, SL and TP1 are measured from ${E}, not from today's price.</div>` }; }
  return { state: 'inside', html: `<div class="pfit in">⚠️ <b>Price ${now}</b> is ${amt(px - p.entry)} past the entry, toward the stop (inside the zone). Not a signal — wait for the agents.</div>` };
}
const livePx = (sym, fb) => prices[sym] && isFinite(prices[sym][0]) ? prices[sym][0] : fb != null ? fb : (M && M.sym === sym && M.candles && M.candles.length ? M.candles[M.candles.length - 1][4] : null);
function renderPlanPanel() {""")
# plan panel card
sub(A, "<div>${target}</div>${p.provisional ? `<small>", "<div>${target}</div>${p.provisional ? ((planFit(p, livePx(sel), dp, sel) || {}).html || '') : ''}${p.provisional ? `<small>")
# forming card (analysis)
sub(A, "  <small class=\"fp-n\">${formed ? 'Formed ' + esc(formed) + ' · ' : ''}Setup progress ${p.progress || 0}%${lock ? ` · levels held until ${esc(lock)} WAT` : p.unheld ? ` · ${esc(p.unheld)} veto: levels follow live price, not held` : ''}.",
 "  ${(planFit(p, livePx(sym), dp, sym) || {}).html || ''}<small class=\"fp-n\">${formed ? 'Formed ' + esc(formed) + ' · ' : ''}Setup progress ${p.progress || 0}%${lock ? ` · levels held until ${esc(lock)} WAT` : p.unheld ? ` · ${esc(p.unheld)} veto: levels are not held and can move with the zone` : ''}.")
# forming tab row
sub(A, "${(f.plan.tps || []).map((v, i) => ` · TP${i + 1} ${fmt(v, m.dp)}`).join('')}</span>` : ''}</div>${x}</div>`;",
 "${(f.plan.tps || []).map((v, i) => ` · TP${i + 1} ${fmt(v, m.dp)}`).join('')}</span>${(planFit(f.plan, livePx(m.sym, m.price), m.dp, m.sym) || {}).html || ''}` : ''}</div>${x}</div>`;")
# briefing line
sub(A, "${x.plan.unheld ? ' · not held' : ''}</span>`", "${x.plan.unheld ? ' · not held' : ''}</span>${(() => { const ft = planFit({ side: x.plan.side, entry: x.plan.entry, sl: x.plan.sl, tps: [x.plan.tp] }, livePx(x.sym, x.price), x.dp, x.sym); return ft ? ft.html : ''; })()}`")
sub(H, "#nav button{position:relative}", """#nav button{position:relative}
.pfit{margin:7px 0 4px;padding:8px 10px;border-radius:9px;font-size:12px;line-height:1.45;border:1px solid}
.pfit.pend{background:rgba(56,189,248,.08);border-color:#0e7490;color:#bae6fd}.pfit.past{background:rgba(245,158,11,.10);border-color:#b45309;color:#fde68a}
.pfit.at{background:rgba(34,197,94,.10);border-color:#15803d;color:#bbf7d0}.pfit.in{background:rgba(250,204,21,.08);border-color:#a16207;color:#fef08a}
.pfit.void{background:rgba(239,68,68,.12);border-color:#b91c1c;color:#fecaca}.pfit b{color:#fff}""")
# server: forming alerts carry price-fit and skip broken / already-past-TP1 plans
sub(SV, "    FA.on[m.sym] = { d: f.d, at: now, q };",
 "    const px = +m.price, dd = f.d, tp1 = pl.tps && pl.tps[0] != null ? +pl.tps[0] : null;\n"
 "    if (!isFinite(px) || (px - pl.sl) * dd <= 0 || (tp1 != null && (px - tp1) * dd >= 0)) continue;   // v1.5.3: no alert if price is beyond the SL or already past TP1\n"
 "    FA.on[m.sym] = { d: f.d, at: now, q };")
sub(SV, "      entry: +(+pl.entry).toFixed(m.dp), sl: +(+pl.sl).toFixed(m.dp),", "      now: +(+m.price).toFixed(m.dp), pend: Math.abs(m.price - pl.entry) > 0.12 * Math.abs(pl.entry - pl.sl) ? (f.d === 1 ? 'down' : 'up') : '',\n      entry: +(+pl.entry).toFixed(m.dp), sl: +(+pl.sl).toFixed(m.dp),")
sub(PU, "b: `Provisional plan (${i.fam}) · Entry ${n(i.entry)} · ⛔ SL ${n(i.sl)} · TP1 ${n(i.tp1)} · progress ${i.pct}%\\nWait for the real signal — do not enter yet.`",
 "b: `Price now ${n(i.now)}${i.pend ? ` · ${i.dir} only if price comes back ${i.pend.toUpperCase()} to ${n(i.entry)}` : ' · at the entry'}\\nProvisional plan (${i.fam}) · Entry ${n(i.entry)} · ⛔ SL ${n(i.sl)} · TP1 ${n(i.tp1)} · progress ${i.pct}%\\nWait for the real signal — do not enter yet.`")
sub(SW, "body = `NOT A SIGNAL yet · ${s.fam} · progress ${s.pct}%\\nEntry ${s.entry} · ⛔ SL ${s.sl} · TP1 ${s.tp1}\\nWait for the real signal before entering.`;",
 "body = `NOT A SIGNAL · price now ${s.now}${s.pend ? ` · ${s.dir} only if price comes back ${s.pend.toUpperCase()} to ${s.entry}` : ' · at the entry'}\\nEntry ${s.entry} · ⛔ SL ${s.sl} · TP1 ${s.tp1} · ${s.fam} ${s.pct}%\\nWait for the real signal before entering.`;")
sub(SW, "const CACHE = 'sentinel-fxprime-v1-5-2-falert';", "const CACHE = 'sentinel-fxprime-v1-5-3-fit';")
