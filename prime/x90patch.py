p='td/sniper.js'; s=open(p).read()
def rep(a,b,c=1):
    global s
    assert s.count(a)==c,(s.count(a),a[:90]); s=s.replace(a,b)
rep("/* v2.1.0 🎯 SNIPER X — built my way","""/* v2.0.2 🎯 SNIPER X 90 — owner Nov 25 "I need your build to outmatch mine" → picked SNIPER X 90 (the win-rate mode).
   SAME entries as SNIPER X + ONE new entry rule: the sweep must run ≥ 0.2 ATR past the level (fake sweeps were 9 of the 17 losers).
   MANAGEMENT: stop 3× the structural stop · ½ off at 0.3× the structural risk (= +0.1R) · then the stop goes to entry + 0.15× (= +0.05R) · the rest runs to the liquidity target.
   Research (research/td/hi2.js, hi4.js, x90.js — same detect(), closed candles, stop first, costs paid, cap 3 / 2 per currency):
   2016–23 never seen 138 trades · 94.2% won · +5.1R · PF 1.63 | 2023–26 51 · 98.0% · +3.9R · PF 4.92 | all 189 · 95.2% · +9.0R · PF 2.0 · worst drop −2.5R · never 2 losses in a row.
   Head-to-head on the owner's 🧱 OB 90% plan window (Jan 2025–Oct 2026, no cap): SNIPER X 90 33 trades · 100% · +3.4R · 0 losses vs OB 90% plan 65 · 96.9% · +4.8R · 2 losses.
   Honest: an average win is +0.10R and a loss is −1R, so one loss erases about 10 wins.
   ---- v2.0.1 🎯 SNIPER X — built my way""")
rep("tpLook: 240, part: 0.5, partAt: 1, lock: 0.2, maxOpen: 3, maxCcy: 2 };","tpLook: 240, part: 0.5, partAt: 1, lock: 0.2, maxOpen: 3, maxCcy: 2, minDepth: 0.2, slx: 3, q1: 0.3, qLock: 0.15 };   // v2.0.2 X90: depth + slx/q1/qLock (× structural risk)")
rep("const BAND = { 5: -3.53, 10: -4.04, 15: -4.54, 20: -4.96, 25: -4.95, 30: -5.17, 40: -4.78, 50: -4.94, 60: -4.23, 80: -3.29, 100: -2.14 };   // research p5 of the total R after n trades\nconst MED = { 5: 0.7, 10: 1.57, 15: 2.41, 20: 3.17, 25: 4.04, 30: 4.89, 40: 6.52, 50: 8.06, 60: 9.85, 80: 13.01, 100: 16.28 };",
"const BAND = { 5: -0.75, 10: -1.16, 15: -1.17, 20: -1.13, 25: -1.24, 30: -1.18, 40: -1.04, 50: -0.81, 60: -0.77, 80: -0.26, 100: 0.26 };   // X90 research p5 of the total R after n trades (x90.js, 10,000 runs)\nconst MED = { 5: 0.33, 10: 0.65, 15: 0.96, 20: 1.07, 25: 1.33, 30: 1.61, 40: 1.96, 50: 2.5, 60: 2.92, 80: 3.91, 100: 4.93 };")
rep("  const rOf = (s, px) => +((s.tp1 ? P.part * P.partAt : 0) + left(s) * (px - s.entry) * s.side / R1(s) - costOf(s.sym, s.entry) / R1(s)).toFixed(2);",
"""  const L1 = s => s.p1 != null ? s.p1 : s.entry + s.side * P.partAt * R1(s), LK = s => s.lockLvl != null ? s.lockLvl : s.entry + s.side * P.lock * R1(s);   // X90 levels (older trades: +1R / +0.2R)
  const rr = (s, v) => +((v - s.entry) * s.side / R1(s)).toFixed(2);
  const rOf = (s, px) => +((s.tp1 ? P.part * (L1(s) - s.entry) * s.side / R1(s) : 0) + left(s) * (px - s.entry) * s.side / R1(s) - costOf(s.sym, s.entry) / R1(s)).toFixed(2);""")
rep("streak: st, streakWarn: st > 7, state: n < 10 ? 'learning' : tot < lo ? 'outside' : st > 7 ? 'streak' : 'normal' };\n    if (st === 8) emit('streak', { why: `${st} losses in a row — longer than 95% of the research runs (7)` });",
"streak: st, streakWarn: st >= 3, state: n < 10 ? 'learning' : tot < lo ? 'outside' : st >= 3 ? 'streak' : 'normal' };\n    if (st === 3) emit('streak', { why: `${st} losses in a row — the research never had more than 1 in a row (95% of shuffled runs ≤ 2)` });")
rep("""        const sl = s.beFrom && B.t >= s.beFrom ? s.slLock : s.sl, e = s.entry, lv1 = e + s.side * P.partAt * R1(s);
        if (s.side > 0 ? B.l <= sl : B.h >= sl) { close(s, sl, s.tp1 && sl === s.slLock ? 'rest stopped at +' + P.lock + 'R (½ already banked at +' + P.partAt + 'R)' : 'stop loss', Math.min(now, B.t + H4)); break; }""",
"""        const sl = s.beFrom && B.t >= s.beFrom ? s.slLock : s.sl, e = s.entry, lv1 = L1(s);
        if (s.side > 0 ? B.l <= sl : B.h >= sl) { close(s, sl, s.tp1 && sl === s.slLock ? 'rest stopped at +' + rr(s, s.slLock) + 'R (½ already banked at +' + rr(s, lv1) + 'R) — still a win' : 'stop loss', Math.min(now, B.t + H4)); break; }""")
rep("s.tp1 = Math.min(now, B.t + H4); s.beFrom = B.t + H4; s.slLock = e + s.side * P.lock * R1(s); save(); log('[SNIPER] ½ banked +1R ' + s.id); emit('tp1', s); }",
    "s.tp1 = Math.min(now, B.t + H4); s.beFrom = B.t + H4; s.slLock = LK(s); save(); log('[SNIPER] ½ banked ' + s.id); emit('tp1', s); }")
rep("""          if (g && Date.now() - (b[i].t + H4) < 8 * H) { done.add(g.key); S.done.push(g.key); S.done = S.done.slice(-800);""",
"""          if (g && Date.now() - (b[i].t + H4) < 8 * H) { done.add(g.key); S.done.push(g.key); S.done = S.done.slice(-800);
            const dep = Math.abs(g.sweep.ext - g.sweep.lvl) / g.atr; if (dep < P.minDepth) { save(); log('[SNIPER] fake sweep skipped ' + m.sym + ' (' + dep.toFixed(2) + ' ATR past the level)'); continue; }""")
rep("""            const s = { id: 'SN' + (++S.seq) + '-' + m.sym, sym: m.sym, name: m.name, dp: m.dp, ...g, t: Date.now(), st: 'pending', px0: b[i].c, now: b[i].c,""",
"""            const s = { id: 'SN' + (++S.seq) + '-' + m.sym, sym: m.sym, name: m.name, dp: m.dp, ...g, mode: 'x90', slS: g.sl, sl: g.entry - g.side * P.slx * g.risk, p1: g.entry + g.side * P.q1 * g.risk, lockLvl: g.entry + g.side * P.qLock * g.risk, rrS: g.rr, rr: Math.abs(g.tp - g.entry) / (P.slx * g.risk), depth: +(Math.abs(g.sweep.ext - g.sweep.lvl) / g.atr).toFixed(2), t: Date.now(), st: 'pending', px0: b[i].c, now: b[i].c,""")
rep("of the 60-candle range` };","of the 60-candle range · sweep ran ${(Math.abs(g.sweep.ext - g.sweep.lvl) / g.atr).toFixed(2)} ATR past the level (a real stop hunt)` };")
L=s.split('\n'); k=[i for i,l in enumerate(L) if l.startswith("      test: { old:")]; assert len(k)==1
assert L[k[0]+3].strip().startswith("failed:"), L[k[0]+3][:40]
L[k[0]:k[0]+4]=["""      test: { mode: 'x90', old: { span: '2016–2023 (never seen)', n: 138, win: 94.2, r: 5.1, pf: 1.63, dd: -2.5 }, now: { span: '2023–2026', n: 51, win: 98.0, r: 3.9, pf: 4.92, dd: -1.0 }, all: { n: 189, win: 95.2, full: 4.8, r: 9.0, avg: 0.048, avgWin: 0.10, pf: 2.0, dd: -2.5, streak: 1, perYear: 17.5 },
        years: { 2016: [14, 92.9, -0.12], 2017: [15, 100, 1.34], 2018: [27, 88.9, -0.76], 2019: [19, 100, 2.3], 2020: [15, 93.3, 0.67], 2021: [18, 94.4, 0.71], 2022: [15, 93.3, 0.62], 2023: [19, 94.7, 0.62], 2024: [11, 100, 1.16], 2025: [20, 100, 2.53], 2026: [16, 93.8, -0.02] },
        mc50: { p5: -0.81, p50: 2.5, p95: 5.27, pLoss: 10.3, dd50: -1.01, dd95: -3.03, st50: 1, st95: 2 },
        h2h: { span: 'Jan 2025 – Oct 2026 · same months, same costs, no cap', rows: [['🧱 Your OB 90% plan', 65, '96.9%', '+4.8R', 2, '−1.8R'], ['🎯 SNIPER X 90', 33, '100%', '+3.4R', 0, '0']] },
        failed: ['without the real-sweep rule: 92.7% / 94.4% won', 'stop only 2× wider: 89.9% won in 2016–23', 'quick target at 0.5×: about 89% won', '1H version: −19.9R', 'FVG without the order block: −59.7R'] } }; }"""]
s='\n'.join(L)
open(p,'w').write(s)
print('patched')
