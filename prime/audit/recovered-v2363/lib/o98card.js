'use strict';
/* v2.0.43 🖤 OBSIDIAN 98 SIGNAL CARD — owner: "Yes" (build a premium card per signal, like the SYS-CX infographics, but from
   Obsidian's real numbers so it is the same every time). Pure function of (trade, the desk's own closed candles). */
const ema = (a, n) => { const k = 2 / (n + 1), o = new Array(a.length); let e = a[0]; for (let i = 0; i < a.length; i++) { e = i ? a[i] * k + e * (1 - k) : a[0]; o[i] = e; } return o; };
function rsi(c, n = 14) { const o = new Array(c.length).fill(null); let g = 0, l = 0; for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0);
    if (i <= n) { g += up; l += dn; if (i === n) { g /= n; l /= n; o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } } else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } } return o; }
function atr(B, n = 14) { const o = new Array(B.length).fill(null); let a = null; for (let i = 1; i < B.length; i++) { const tr = Math.max(B[i].h - B[i].l, Math.abs(B[i].h - B[i - 1].c), Math.abs(B[i].l - B[i - 1].c)); a = a == null ? tr : (a * (n - 1) + tr) / n; o[i] = a; } return o; }
const r = (v, dp) => v == null || !isFinite(v) ? null : +(+v).toFixed(dp);
function pivots(B, k = 3) { const H = [], L = []; for (let i = k; i < B.length - k; i++) { let hi = true, lo = true; for (let j = 1; j <= k; j++) { if (B[i - j].h > B[i].h || B[i + j].h > B[i].h) hi = false; if (B[i - j].l < B[i].l || B[i + j].l < B[i].l) lo = false; } if (hi) H.push({ i, p: B[i].h }); if (lo) L.push({ i, p: B[i].l }); } return { H, L }; }

function build(s, bars, o = {}) {
  const B = (bars || []).filter(b => b && isFinite(b.c)); if (B.length < 60) return { error: 'not enough candles yet' };
  const d = s.side > 0 ? 1 : -1, dp = s.dp != null ? s.dp : o.dp != null ? o.dp : 5, C = B.map(b => b.c), n = B.length - 1;
  const E20 = ema(C, 20), E50 = ema(C, 50), E200 = ema(C, 200), RS = rsi(C), AT = atr(B), M12 = ema(C, 12), M26 = ema(C, 26), MAC = M12.map((v, i) => v - M26[i]), SIG = ema(MAC, 9), HIST = MAC.map((v, i) => v - SIG[i]);
  const px = o.now > 0 ? +o.now : C[n], a = AT[n] || Math.abs(B[n].h - B[n].l) || px * 0.002, aAvg = AT.slice(-100).filter(x => x).reduce((x, y) => x + y, 0) / Math.max(1, AT.slice(-100).filter(x => x).length);
  const wD = s.side > 0 ? 'BUY' : 'SELL', withT = x => x * d > 0;
  /* checks — every one is "with the trade / mixed / against" */
  const tS = withT(px - E50[n]) && withT(E20[n] - E50[n]) ? 2 : withT(px - E50[n]) || withT(E20[n] - E50[n]) ? 1 : 0;
  const sl200 = E200[n] - E200[Math.max(0, n - 20)], tL = withT(px - E200[n]) && withT(sl200) ? 2 : withT(px - E200[n]) || withT(sl200) ? 1 : 0;
  const rv = RS[n], rOk = d > 0 ? (rv >= 50 && rv <= 70 ? 2 : rv > 70 ? 1 : rv >= 40 ? 1 : 0) : (rv <= 50 && rv >= 30 ? 2 : rv < 30 ? 1 : rv <= 60 ? 1 : 0);
  const hNow = HIST[n], crossed = HIST.slice(-6).some((h, i, A) => i && withT(h) && !withT(A[i - 1])), mOk = withT(hNow) ? 2 : withT(hNow - HIST[n - 1]) ? 1 : 0;
  const vr = a / (aAvg || a), vOk = vr >= 0.7 && vr <= 1.6 ? 2 : vr < 0.7 ? 1 : 1;
  const P = pivots(B.slice(-160)), lows = P.L.slice(-3).map(x => x.p), highs = P.H.slice(-3).map(x => x.p);
  const stOk = d > 0 ? (lows.length >= 2 && lows[lows.length - 1] > lows[lows.length - 2] ? 2 : 1) : (highs.length >= 2 && highs[highs.length - 1] < highs[highs.length - 2] ? 2 : 1);
  const hasV = B.slice(-21).some(b => b.v > 0), vAvg = hasV ? B.slice(-21, -1).reduce((x, b) => x + (b.v || 0), 0) / 20 : 0, vLast = hasV ? (B[n].v || 0) : 0, volOk = !hasV ? null : vLast >= vAvg ? 2 : vLast >= 0.7 * vAvg ? 1 : 0;
  const pts = 50 + [0, 8, 15][tS] + [0, 4, 8][tL] + [0, 4, 8][rOk] + [0, 3, 7][mOk] + [0, 3, 5][vOk] + [0, 3, 7][stOk];
  const score = Math.max(55, Math.min(98, Math.round(pts))), grade = score >= 88 ? 'A+' : score >= 80 ? 'A' : score >= 70 ? 'B+' : 'B', gTxt = score >= 88 ? 'Very strong' : score >= 80 ? 'Strong' : score >= 70 ? 'Strong · building' : 'Medium–strong';
  const ARW = v => v === 2 ? 'up' : v === 1 ? 'flat' : 'down';
  const view = [
    { k: 'Trend (short)', v: tS === 2 ? `${d > 0 ? 'Up' : 'Down'} · price ${d > 0 ? 'above' : 'below'} EMA 20 + 50` : tS === 1 ? 'Turning with the trade' : 'Pullback into the setup', ok: ARW(tS) },
    { k: 'Trend (big)', v: tL === 2 ? `${d > 0 ? 'Up' : 'Down'} · EMA 200 ${d > 0 ? 'rising' : 'falling'}` : tL === 1 ? 'Neutral → with the trade' : 'Counter-trend reversal setup', ok: ARW(tL) },
    { k: 'Structure', v: stOk === 2 ? (d > 0 ? 'Higher lows' : 'Lower highs') : 'Stop-hunt sweep → reclaim', ok: ARW(stOk) },
    { k: 'Momentum', v: mOk === 2 ? `MACD ${d > 0 ? 'positive' : 'negative'}${crossed ? ' · fresh cross' : ''}` : mOk === 1 ? 'Building' : 'Reset · room to run', ok: ARW(mOk) },
    { k: 'Volatility (ATR)', v: vr > 1.6 ? 'High · wide range' : vr < 0.7 ? 'Quiet · compression' : 'Normal · healthy range', ok: ARW(vOk) },
    { k: 'Volume', v: volOk == null ? 'n/a for this market' : volOk === 2 ? 'Above average · supports the move' : volOk === 1 ? 'Average' : 'Light', ok: volOk == null ? 'flat' : ARW(volOk) }
  ];
  /* key levels: nearest 3 swing highs above and 3 swing lows below, merged within 0.35 ATR */
  const PA = pivots(B.slice(-260), 3), merge = A => { const out = []; for (const p of A.sort((x, y) => x - y)) if (!out.length || Math.abs(p - out[out.length - 1]) > 0.35 * a) out.push(p); return out; };
  const res = merge(PA.H.map(x => x.p).filter(p => p > px)).slice(0, 3), sup = merge(PA.L.map(x => x.p).filter(p => p < px)).reverse().slice(0, 3);
  const stopNow = s.t2 ? s.tp : s.t1 ? s.lock : s.sl, R1 = Math.abs(s.entry - s.sl), rr = v => R1 ? +(Math.abs(v - s.entry) / R1).toFixed(2) : null;
  const near = d > 0 ? sup[0] : res[0], far = d > 0 ? res[0] : sup[0], f = v => v == null ? '—' : (+v).toFixed(dp);
  const T3 = s.t3 != null ? s.t3 : null;
  const scen = [
    { k: 'main', t: `${d > 0 ? 'Up' : 'Down'} move · main scenario`, x: `${near != null ? `Price holds ${d > 0 ? 'above' : 'below'} ${f(near)} → ` : ''}T1 ${f(s.p1)} → T2 ${f(s.tp)}${T3 != null ? ' → T3 ' + f(T3) : ''}` },
    { k: 'side', t: 'Sideways · pause', x: `${near != null && far != null ? `Range ${f(Math.min(near, far))} – ${f(Math.max(near, far))}: ` : ''}hold the plan, the stop stays at ${f(stopNow)}` },
    { k: 'risk', t: s.t1 ? 'Pullback · protected' : 'Stop level', x: s.t2 ? `Back to ${f(s.tp)} closes the last ½ at T2 (¼ + ¼ already banked)` : s.t1 ? `Back to ${f(s.lock)} closes the rest at T1 (¼ already banked)` : `A move through ${f(s.sl)} closes the trade` }
  ];
  const plan = [
    { k: 'Entry', v: f(s.pubPx || s.entry), x: 'market · now' },
    { k: 'Stop', v: f(s.sl), x: s.t1 ? `now at ${f(stopNow)}` : 'wide · size from the stop' },
    { k: 'T1 · close ¼', v: f(s.p1), x: s.t1 ? '✅ hit' : 'then stop → T1' },
    { k: 'T2 · close ¼', v: f(s.tp), x: s.t2 ? '✅ hit' : T3 != null ? 'then stop → T2' : 'close the rest' },
    ...(T3 != null ? [{ k: 'T3 · last ½', v: f(T3), x: s.end ? 'closed' : s.t2 ? 'running · stop at T2' : 'runner' }] : [])
  ];
  const now = s.end ? [`Closed at ${f(s.exit)}${s.why2 ? ' · ' + s.why2 : ''}.`] : s.t2 ? [`¼ banked at T1 ${f(s.p1)} and ¼ at T2 ${f(s.tp)}.`, `Stop on the last ½ is ${f(s.tp)} (T2) — it can no longer lose.`, `Let the last ½ run to T3 ${f(T3)}.`]
    : s.t1 ? [`¼ banked at T1 ${f(s.p1)} ✅.`, `Stop on the rest is ${f(s.lock)} (T1) — locked.`, `Close ¼ more at T2 ${f(s.tp)}${T3 != null ? ', let the last ½ run to T3 ' + f(T3) : ''}.`]
    : [`${wD} now at the market (${f(s.pubPx || s.entry)}), size from the stop — max 1% of the account.`, T3 != null ? `Split it: ¼ TP ${f(s.p1)} · ¼ TP ${f(s.tp)} · ½ TP ${f(T3)} · all ⛔ ${f(s.sl)}.` : `Split it: ¼ TP ${f(s.p1)} · ¾ TP ${f(s.tp)} · both ⛔ ${f(s.sl)}.`, `At T1 move the stop on the rest to ${f(s.lock)}${T3 != null ? ', at T2 move it to ' + f(s.tp) : ''}.`];
  const K = 90, b0 = Math.max(0, B.length - K), cut = A => A.slice(b0).map(v => r(v, dp + 2));
  return {
    v: 1, sym: s.sym, name: o.name || s.sym, side: wD, d, tf: o.tf || '4H', desk: o.desk || 'Obsidian 98', dp, at: s.t || s.filledAt || Date.now(), px: r(px, dp),
    chg: r(100 * (C[n] - C[n - 1]) / C[n - 1], 2), score, grade, gTxt, view, scen, plan, now, why: s.why || '',
    lv: { res: res.map(x => r(x, dp)), sup: sup.map(x => r(x, dp)), entry: r(s.pubPx || s.entry, dp), sl: r(s.sl, dp), p1: r(s.p1, dp), lock: r(s.lock, dp), tp: r(s.tp, dp), t3: r(T3, dp), stopNow: r(stopNow, dp) },
    ind: { rsi: r(rv, 1), macd: withT(hNow) ? (d > 0 ? 'Positive' : 'Negative') + (crossed ? ' cross' : '') : 'Turning', atr: r(a, dp), ema20: r(E20[n], dp), ema50: r(E50[n], dp), ema200: r(E200[n], dp) },
    st: { t1: !!s.t1, t2: !!s.t2, closed: !!s.end, R: s.r != null ? s.r : null },
    ch: { bars: B.slice(b0).map(b => [b.t, r(b.o, dp + 2), r(b.h, dp + 2), r(b.l, dp + 2), r(b.c, dp + 2)]), e20: cut(E20), e50: cut(E50), e200: cut(E200), rsi: RS.slice(b0).map(v => r(v, 1)), hist: HIST.slice(b0).map(v => r(v, dp + 3)) }
  };
}
module.exports = { build };
