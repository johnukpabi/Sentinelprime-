# Prime v1.1 — Prime Quality Score (display only; never blocks or creates a signal). Run once on a fresh v1.0 source.
R='/home/user/prime/app/src/'
def sub(path, old, new, cnt=1):
    s=open(R+path).read(); n=s.count(old); assert n==cnt, (path, old[:70], n); open(R+path,'w').write(s.replace(old,new))
sub('lib/prime-route.js', "function htfTrend(d1, T) {",
"""/** 4H trend at time T from closed 4H candles: close vs EMA50 and EMA20 vs EMA50 (same rule as the research). */
function h4Trend(h4, T) {
  if (!Array.isArray(h4) || h4.length < 60) return 0;
  const k = lastClosed(h4, H4, T); if (k < 55) return 0;
  const c = h4.slice(0, k + 1).map(x => x.c), f = ema(c, 20), s = ema(c, 50), n = c.length - 1;
  return c[n] > s[n] && f[n] > s[n] ? 1 : c[n] < s[n] && f[n] < s[n] ? -1 : 0;
}

/** PRIME QUALITY SCORE 0-100 = how strongly each of the 4 agents passes (25 points each). A grade for the trader — it never blocks or creates a signal.
 *  ① HTF: Weekly, Daily and 4H agreeing with the trade · ② Structure: TREND = zone freshness · REVERSION = stretch beyond 3 ATR (3 → 10 pts, 4.5+ → 25)
 *  ③ Risk Guardian: spread vs stop (≤ 1% = 25, 3% = 0) · ④ News Shield: no high-impact news window = 25. */
function primeQuality(o) {
  const cl = v => Math.max(0, Math.min(1, v)), d = o.d || 0;
  const n = d ? [o.htf && o.htf.w, o.htf && o.htf.d, o.d4].filter(v => v === d).length : 0;
  const q1 = 25 * n / 3;
  const az = Math.abs(o.z || 0);
  const q2 = o.fam === 'REVERSION' ? (az >= OPT.z ? 10 + 15 * cl((az - OPT.z) / 1.5) : 10 * cl(az / OPT.z)) : o.ageH == null ? 0 : 10 + 15 * cl((4 - o.ageH) / 3);
  const q3 = o.cost == null || !isFinite(o.cost) ? 0 : 25 * cl((0.03 - o.cost) / 0.025);
  const q4 = o.news && o.news.block ? 0 : 25;
  const q = Math.round(q1 + q2 + q3 + q4);
  return { q, band: q >= 80 ? 'ELITE' : q >= 70 ? 'STRONG' : q >= 60 ? 'GOOD' : 'STANDARD', parts: { htf: Math.round(q1), structure: Math.round(q2), risk: Math.round(q3), news: q4 }, htfN: n };
}

function htfTrend(d1, T) {""")
sub('lib/prime-route.js', "  const cn = council(P, j, r.d, r.dist, OPT.k * r.dist, r.cost, nw), q = E.quality(P, j, r.d, { news: nw });",
"  const cn = council(P, j, r.d, r.dist, OPT.k * r.dist, r.cost, nw), q = E.quality(P, j, r.d, { news: nw });\n  const htf = htfTrend(hist && hist.d1, T), pq = primeQuality({ fam: 'REVERSION', d: r.d, htf, d4: h4Trend(hist && hist.h4, T), z: r.z, cost: r.cost, news: nw });")
sub('lib/prime-route.js', "    prime: { fam: 'REVERSION', z: r.z, a4: r.A4, ema50: r.ema50 } };",
"    pq, prime: { fam: 'REVERSION', z: r.z, a4: r.A4, ema50: r.ema50, pq } };")
sub('lib/prime-route.js', "  const out = { z: r.z, need: OPT.z, pct, d: r.d, cost: r.cost, spreadOk: r.cost <= OPT.maxCostPct / 100, stopA4: OPT.slA4 };",
"  const out = { z: r.z, need: OPT.z, pct, d: r.d, cost: r.cost, spreadOk: r.cost <= OPT.maxCostPct / 100, stopA4: OPT.slA4 };\n  out.pq = primeQuality({ fam: 'REVERSION', d: r.d, htf: htfTrend(hist && hist.d1, T), d4: h4Trend(hist && hist.h4, T), z: r.z, cost: r.cost, news: null });")
sub('lib/prime-route.js', "module.exports = { OPT, htfTrend,", "module.exports = { OPT, h4Trend, primeQuality, htfTrend,")
sub('lib/fvg-route.js', "  const cn = council(P, j, s.d, s.dist, opt.k * s.dist, cost, nw, s.atr), q = E.quality(P, j, s.d, { news: nw });",
"  const cn = council(P, j, s.d, s.dist, opt.k * s.dist, cost, nw, s.atr), q = E.quality(P, j, s.d, { news: nw });\n  const pq = PR.primeQuality({ fam: 'TREND', d: s.d, htf, d4: PR.h4Trend(hist && hist.h4, T), ageH: (T - s.zone.born) / 3600e3, cost, news: nw });")
sub('lib/fvg-route.js', "metals: mg, htf, prime: { fam: 'TREND', htf } };", "metals: mg, htf, pq, prime: { fam: 'TREND', htf, pq } };")
sub('lib/fvg-route.js', "  out.q = null; out.qMin = 0;",
"""  const d4 = PR.h4Trend(hist && hist.h4, T);
  out.pq = d && z ? PR.primeQuality({ fam: 'TREND', d, htf, d4, ageH: (T - (c.m15[z.born] ? c.m15[z.born].t + M15 : T)) / 3600e3, cost, news: nw }) : null;
  out.q = out.pq ? out.pq.q : null; out.qMin = 0;""")
sub('lib/fvg-route.js', "    rv.plan.missing = rs.filter(v => !v[1]).map(v => v[0]);",
"    rv.plan.missing = rs.filter(v => !v[1]).map(v => v[0]);\n    out.pq = PR.primeQuality({ fam: 'REVERSION', d: rv.d, htf, d4, z: rv.z, cost: rv.cost, news: nw }); out.q = out.pq.q;")
sub('server.js', "if (r.prime) s.prime = r.prime;", "if (r.prime) s.prime = r.prime; if (r.pq) s.pq = r.pq;")
sub('server.js', "Push.sendAll({ id: s.id, sym: a.sym, dir: s.side, grade: s.grade, route: s.route, q: s.q,", "Push.sendAll({ id: s.id, sym: a.sym, dir: s.side, grade: s.grade, route: s.route, q: s.q, pq: s.pq ? s.pq.q : null,")
sub('server.js', "bt: !!s.bt, stretch:", "bt: !!s.bt, pq: s.pq || null, prime: s.prime ? { fam: s.prime.fam, z: s.prime.z } : null, stretch:")
A='public/app.js'
sub(A, "function slTag(sl, entry, dp, sym, note) {",
"""// PRIME QUALITY SCORE — 4 agents x 25 points. A grade only: it never blocks or creates a signal.
function pqBadge(pq) { if (!pq || pq.q == null) return '—'; return `<span class="pqb ${pq.band || ''}">${pq.q}/100 · ${pq.band || ''}</span>`; }
function pqParts(pq) { if (!pq || !pq.parts) return ''; const p = pq.parts; return `① HTF ${p.htf}/25 · ② Structure ${p.structure}/25 · ③ Risk ${p.risk}/25 · ④ News ${p.news}/25`; }
function slTag(sl, entry, dp, sym, note) {""")
sub(A, " · Quality score: <b>${f && f.q != null ? `${f.q}/100` : '—'}</b>${f && f.q != null ? ` · ${f.q >= f.qMin ? 'passes' : `needs ${f.qMin}+`}` : ' · waiting for a directional setup'}</span>",
 " · Prime Quality: ${f && f.pq ? pqBadge(f.pq) : '<b>—</b>'}${f && f.pq ? '' : ' · waiting for a directional setup'}</span>${f && f.pq ? `<br><span class=\"pqp\">${pqParts(f.pq)}</span>` : ''}")
sub(A, "  <div class=\"note y\">⭐ <b>Quality ${s.q}/100</b>",
 "  ${s.pq ? `<div class=\"note y\">⭐ <b>Prime Quality</b> ${pqBadge(s.pq)}<div style=\"margin-top:5px;font:500 12px/1.5 var(--cond);color:#d8c48a\">${pqParts(s.pq)}</div><div style=\"margin-top:4px;font-size:11.5px;color:#9fb0bf\">A grade of how strongly the 4 agents passed — every agent already passed for this signal.</div></div>` : ''}\n  <div class=\"note y\" style=\"${s.pq ? 'display:none' : ''}\">⭐ <b>Quality ${s.q}/100</b>")
sub(A, "While a setup forms, a <b>provisional plan</b> is shown with its levels locked — it is not a signal until every agent passes. ",
 "<b>Prime Quality</b> (0–100) grades how strongly the 4 agents pass — 25 points each: ① Weekly / Daily / 4H agreement · ② zone freshness or stretch size · ③ low spread vs stop · ④ no news. ELITE 80+ · STRONG 70+ · GOOD 60+. It is a grade, not an extra filter: in the 2-year test, higher scores were not reliably better in both years. While a setup forms, a <b>provisional plan</b> is shown with its levels locked — it is not a signal until every agent passes. ")
sub(A, "alertBanner(`${x.side === 'BUY' ? '🟢' : '🔴'} ${x.side} ${x.sym} · ${x.grade} ${famN(x)}`",
 "alertBanner(`${x.side === 'BUY' ? '🟢' : '🔴'} ${x.side} ${x.sym} · ${x.grade} ${famN(x)}${x.pq ? ' · Q' + x.pq.q : ''}`")
sub('public/index.html', ".slbig{", ".pqb{display:inline-block;padding:1px 8px;border-radius:6px;font:800 12.5px/1.5 system-ui,sans-serif;border:1px solid #7c8a99;color:#cfd8e3;background:rgba(124,138,153,.12)}.pqb.GOOD{border-color:#60a5fa;color:#93c5fd;background:rgba(96,165,250,.12)}.pqb.STRONG{border-color:#27ed60;color:#86efac;background:rgba(39,237,96,.12)}.pqb.ELITE{border-color:#f6cc4c;color:#ffe08a;background:rgba(246,204,76,.16)}.pqp{font-size:11.5px;color:#9fb0bf}\n.slbig{")
sub('lib/push.js', "· ⛔ SL ${n(i.sl)} · ${i.fam ? 'PRIME ' + i.fam : i.route}`,", "· ⛔ SL ${n(i.sl)} · ${i.fam ? 'PRIME ' + i.fam : i.route}${i.pq != null ? ' · Q' + i.pq : ''}`,")
sub('public/sw.js', "· ⛔ SL ${s.sl} · ${s.fam ? 'PRIME ' + s.fam : s.route}`;", "· ⛔ SL ${s.sl} · ${s.fam ? 'PRIME ' + s.fam : s.route}${s.pq != null ? ' · Q' + s.pq : ''}`;")
sub('public/sw.js', "sentinel-fxprime-v1-0", "sentinel-fxprime-v1-1-quality")
print('PATCH OK')
