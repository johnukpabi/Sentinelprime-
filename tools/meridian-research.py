#!/usr/bin/env python3
"""MERIDIAN variant research (owner order: 'make it stronger', 2026-12-29).

Screen + round-2 combos over the frozen desk logic, judged by the house rule:
PASS = aggregate netAvgR > 0 in BOTH chronological halves (after 0.20% RT costs),
grossAvgR > 0 in both halves, >=8/12 symbols net-positive, n>=1000.
Baseline variant must reproduce tools/meridian-backtest.py (net -0.4137R, n=66003) or the run is void.
Axes: TF basis (5m/15m/1H book), stop (ATR mult / 50-bar swing), Supertrend (period/mult),
filters (strong-HA only, flow strength, with-trend only, Lagos session, vol regime),
exits (legs+BE / TP1-only / legs no-BE). Data: /tmp/meridian-bt cache (Binance 5m 2y, 12 crypto).
Run: python3 tools/meridian-research.py -> tools/meridian-research-report.{md,json}
"""
import importlib.util, json, math, os
from collections import deque
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('mb', os.path.join(HERE, 'meridian-backtest.py'))
mb = importlib.util.module_from_spec(spec); spec.loader.exec_module(mb)
supertrend_arrays = mb.supertrend_arrays
decide_call = mb.decide_call

COST = mb.COST_CRYPTO

def resample(bars, f):
    if f <= 1: return list(bars)
    out = []
    for i in range(0, len(bars), f):
        seg = bars[i:i + f]
        out.append((seg[0][0], seg[0][1], max(b[2] for b in seg), min(b[3] for b in seg), seg[-1][4], sum(b[5] for b in seg)))
    return out

def compute_htf_dir(bars5):
    """Exact copy of meridian-backtest HTF construction (closed 4H ST(10,3) + partial-bar step)."""
    n = len(bars5)
    h = [b[2] for b in bars5]; l = [b[3] for b in bars5]; c = [b[4] for b in bars5]
    nh4 = (n + 47) // 48
    h4h = []; h4l = []; h4c = []
    for k in range(nh4):
        seg = slice(k * 48, min((k + 1) * 48, n))
        h4h.append(max(h[seg])); h4l.append(min(l[seg])); h4c.append(c[min((k + 1) * 48, n) - 1])
    _hl, hd, h4up, h4lo, h4atr = supertrend_arrays(h4h, h4l, h4c, 10, 3.0)
    htf_dir = [0] * n
    for k in range(nh4):
        lo_i = k * 48; hi_i = min((k + 1) * 48, n)
        if k < 10:
            for i in range(lo_i, hi_i): htf_dir[i] = -1
            continue
        atr_prev = h4atr[k - 1]; up_prev = h4up[k - 1]; lo_prev = h4lo[k - 1]
        dir_prev = hd[k - 1]; prev_close = h4c[k - 1]
        ph = -math.inf; pl = math.inf
        for i in range(lo_i, hi_i):
            if h[i] > ph: ph = h[i]
            if l[i] < pl: pl = l[i]
            hl2 = (ph + pl) / 2
            tr_p = max(ph - pl, abs(ph - prev_close), abs(pl - prev_close))
            atr_p = (atr_prev * 9 + tr_p) / 10
            bu = hl2 + 3 * atr_p; bl = hl2 - 3 * atr_p
            bu = bu if (bu < up_prev or prev_close > up_prev) else up_prev
            bl = bl if (bl > lo_prev or prev_close < lo_prev) else lo_prev
            if dir_prev == 1: d = -1 if c[i] < bl else 1
            elif dir_prev == -1: d = 1 if c[i] > bu else -1
            else: d = 1 if c[i] >= hl2 else -1
            htf_dir[i] = d
    return htf_dir

def rolling_swing_prev(bars, win=50):
    """swinglow[i]=min(l[i-win..i-1]), swinghigh[i]=max(h[i-win..i-1]) via deques."""
    n = len(bars); l = [b[3] for b in bars]; h = [b[2] for b in bars]
    slo = [math.nan] * n; shi = [math.nan] * n
    dqlo = deque(); dqhi = deque()
    for i in range(n):
        while dqlo and dqlo[0] < i - win: dqlo.popleft()
        while dqhi and dqhi[0] < i - win: dqhi.popleft()
        if dqlo: slo[i] = l[dqlo[0]]
        if dqhi: shi[i] = h[dqhi[0]]
        while dqlo and l[dqlo[-1]] >= l[i]: dqlo.pop()
        dqlo.append(i)
        while dqhi and h[dqhi[-1]] <= h[i]: dqhi.pop()
        dqhi.append(i)
    return slo, shi

class TFSet:
    """Precomputed arrays for one symbol at one timeframe factor."""
    def __init__(self, bars5, f, htf_dir5):
        self.f = f
        bars = resample(bars5, f) if f > 1 else list(bars5)
        self.n = len(bars)
        self.t = [b[0] for b in bars]; self.o = [b[1] for b in bars]; self.h = [b[2] for b in bars]
        self.l = [b[3] for b in bars]; self.c = [b[4] for b in bars]; self.v = [b[5] for b in bars]
        # HTF dir per tf bar = book htf at last 5m bar of chunk
        self.htf = [htf_dir5[min((i + 1) * f - 1, len(htf_dir5) - 1)] for i in range(self.n)]
        # ATR14 + ST combos
        self.atr14 = mb.wilder_atr(self.h, self.l, self.c, 14)
        self.st = {}
        for (p, m) in [(14, 3.0), (14, 2.0), (14, 4.0), (10, 3.0), (20, 3.0)]:
            line, dirs, _u, _l, _a = supertrend_arrays(self.h, self.l, self.c, p, m)
            self.st[(p, m)] = (line, dirs)
        # HA arrays, streak, strong flags
        n = self.n
        hao = [0.0] * n; hac = [0.0] * n; hah = [0.0] * n; hal = [0.0] * n
        self.streak = [0] * n; self.strongB = [False] * n; self.strongS = [False] * n
        s = 0
        for i in range(n):
            cc = (self.o[i] + self.h[i] + self.l[i] + self.c[i]) / 4
            oo = (hao[i - 1] + hac[i - 1]) / 2 if i > 0 else (self.o[i] + self.c[i]) / 2
            hao[i] = oo; hac[i] = cc; hah[i] = max(self.h[i], oo, cc); hal[i] = min(self.l[i], oo, cc)
            body = cc - oo
            if body > 0: s = min(s + 1, 8) if s > 0 else 1
            elif body < 0: s = max(s - 1, -8) if s < 0 else -1
            else: s = 0
            self.streak[i] = s
            rng = (hah[i] - hal[i]) or 1e-12
            ab = abs(body)
            if body > 0:
                adv = min(oo, cc) - hal[i]
                self.strongB[i] = (ab / rng >= 0.5 and adv <= ab * 0.45)
            elif body < 0:
                adv = hah[i] - max(oo, cc)
                self.strongS[i] = (ab / rng >= 0.5 and adv <= ab * 0.45)
        # orderFlow rolling last-12 (v>0 weight else 1)
        self.flow = [0.0] * n
        buy = sell = 0.0
        loc = [0.0] * n; wgt = [0.0] * n
        for i in range(n):
            rng = (self.h[i] - self.l[i]) or 1e-12
            lc = (self.c[i] - self.l[i]) / rng
            loc[i] = 0.0 if lc < 0 else (1.0 if lc > 1 else lc)
            wgt[i] = self.v[i] if self.v[i] > 0 else 1.0
        for i in range(n):
            buy += wgt[i] * loc[i]; sell += wgt[i] * (1 - loc[i])
            if i >= 12:
                buy -= wgt[i - 12] * loc[i - 12]; sell -= wgt[i - 12] * (1 - loc[i - 12])
            self.flow[i] = (buy - sell) / (buy + sell or 1.0)
        # atrSma50 (finite-mean last 50) via prefix sums
        self.atr_ratio = [math.nan] * n
        ps = [0.0]; pc = [0]
        for i in range(n):
            a = self.atr14[i]
            if math.isnan(a): ps.append(ps[-1]); pc.append(pc[-1])
            else: ps.append(ps[-1] + a); pc.append(pc[-1] + 1)
        for i in range(49, n):
            cnt = pc[i + 1] - pc[i - 49]
            if cnt > 0 and not math.isnan(self.atr14[i]):
                self.atr_ratio[i] = self.atr14[i] / ((ps[i + 1] - ps[i - 49]) / cnt)
        self.hour = [int((tt // 3600000) % 24) for tt in self.t]
        self.swinglo, self.swinghi = rolling_swing_prev(bars)
        # candidate indices per ST combo: call != STAND ASIDE (unfiltered)
        self.cands = {}
        for key, (line, dirs) in self.st.items():
            lst = []
            for i in range(1, n):
                trend = 1 if dirs[i] >= 0 else -1
                hb = self.strongB[i] and self.strongB[i - 1]
                hs = self.strongS[i] and self.strongS[i - 1]
                call = decide_call(self.htf[i] >= 0, trend, hb, hs, self.streak[i], self.flow[i])
                if call != 'STAND ASIDE': lst.append(i)
            self.cands[key] = lst

    def run_variant(self, sym, P):
        """Returns list of (t, grossR, netR, tp1) for this symbol/tf variant."""
        f = P.get('tf', 1)
        if f != self.f: return []
        line, dirs = self.st[(P.get('st_period', 14), P.get('st_mult', 3.0))]
        horizon = 288 // f
        start = max(60, -(-500 // f))
        trades = []
        next_allowed = start
        h = self.h; l = self.l; c = self.c; atr = self.atr14; n = self.n
        for i in self.cands[(P.get('st_period', 14), P.get('st_mult', 3.0))]:
            if i < next_allowed or i >= n - 1: continue
            a = atr[i]
            if math.isnan(a) or a <= 0 or math.isnan(line[i]): continue
            trend = 1 if dirs[i] >= 0 else -1
            hb = self.strongB[i] and self.strongB[i - 1]
            hs = self.strongS[i] and self.strongS[i - 1]
            fl = self.flow[i]
            call = decide_call(self.htf[i] >= 0, trend, hb, hs, self.streak[i], fl)
            if call == 'STAND ASIDE': continue
            dirn = 1 if call.endswith('BUY') else -1
            if P.get('with_trend_only') and call.startswith('COUNTER'): continue
            if P.get('strong_only') and not ((dirn > 0 and hb) or (dirn < 0 and hs)): continue
            if abs(fl) < P.get('flow_min', 0.0): continue
            if P.get('session_only') and not (7 <= self.hour[i] < 21): continue
            if P.get('regime_skip') == 'compressed' and self.atr_ratio[i] < 0.82: continue
            if P.get('regime_skip') == 'expanded' and self.atr_ratio[i] > 1.28: continue
            entry = c[i]
            if P.get('stop_mode') == 'swing50':
                if dirn > 0:
                    if math.isnan(self.swinglo[i]): continue
                    dist = max(1.5 * a, entry - self.swinglo[i] + 0.1 * a)
                else:
                    if math.isnan(self.swinghi[i]): continue
                    dist = max(1.5 * a, self.swinghi[i] - entry + 0.1 * a)
            else:
                dist = max(P.get('atr_mult', 1.5) * a, P.get('struct_factor', 0.85) * abs(entry - line[i]))
            if dist <= 0: continue
            stop = entry - dirn * dist
            tpm = P.get('tp_mode', 'legs_be')
            exit_i = min(n - 1, i + horizon)
            realized = 0.0; remaining = 1.0; be = False; tp1hit = False; done = False
            if tpm == 'tp1':
                j = i
                while j < exit_i:
                    j += 1
                    if (dirn > 0 and l[j] <= stop) or (dirn < 0 and h[j] >= stop):
                        realized = -1.0; exit_i = j; done = True; break
                    if (dirn > 0 and h[j] >= entry + dirn * dist) or (dirn < 0 and l[j] <= entry + dirn * dist):
                        realized = 1.0; tp1hit = True; exit_i = j; done = True; break
                if not done:
                    realized = (c[exit_i] - entry) * dirn / dist
            else:
                tps = [entry + dirn * dist, entry + 2 * dirn * dist, entry + 3 * dirn * dist]
                hit = [False, False, False]
                j = i
                while j < exit_i:
                    j += 1
                    hj, lj = h[j], l[j]
                    if (dirn > 0 and lj <= stop) or (dirn < 0 and hj >= stop):
                        realized += remaining * ((stop - entry) * dirn / dist)
                        remaining = 0.0; exit_i = j; break
                    tp1_this = False
                    for kk in range(3):
                        if not hit[kk] and ((dirn > 0 and hj >= tps[kk]) or (dirn < 0 and lj <= tps[kk])):
                            hit[kk] = True
                            realized += (1.0 / 3.0) * (kk + 1)
                            remaining -= 1.0 / 3.0
                            if kk == 0:
                                tp1hit = True
                                if tpm == 'legs_be': be = True; stop = entry
                                tp1_this = True
                    if remaining <= 1e-9: exit_i = j; break
                    if tp1_this and be and ((dirn > 0 and lj <= entry) or (dirn < 0 and hj >= entry)):
                        remaining = 0.0; exit_i = j; break
                if remaining > 1e-9:
                    realized += remaining * ((c[exit_i] - entry) * dirn / dist)
            cost_r = entry * COST / dist
            trades.append((self.t[i], realized, realized - cost_r, tp1hit, sym))
            next_allowed = exit_i + 1
        return trades

def aggregate(trades):
    n = len(trades)
    if not n: return {'n': 0, 'netAvgR': None}
    srt = sorted(trades)
    mid = n // 2
    def avg(ts, idx): return round(sum(x[idx] for x in ts) / len(ts), 4) if ts else None
    persym = {}
    for x in trades: persym[x[4]] = persym.get(x[4], 0.0) + x[2]
    return {'n': n, 'tp1Pct': round(100.0 * sum(1 for x in trades if x[3]) / n, 1),
            'grossAvgR': avg(trades, 1), 'netAvgR': avg(trades, 2),
            'grossH1': avg(srt[:mid], 1), 'grossH2': avg(srt[mid:], 1),
            'netH1': avg(srt[:mid], 2), 'netH2': avg(srt[mid:], 2),
            'symsNetPos': sum(1 for v in persym.values() if v > 0), 'syms': len(persym)}

def is_pass(a):
    return (a['n'] >= 1000 and a['netAvgR'] is not None and a['netAvgR'] > 0 and a['netH1'] > 0 and a['netH2'] > 0
            and a['grossH1'] > 0 and a['grossH2'] > 0 and a['symsNetPos'] >= 8)

BASE = {}
SCREEN = [
    ('BASE', {}),
    ('T15', {'tf': 3}), ('T60', {'tf': 12}),
    ('S20', {'atr_mult': 2.0}), ('S25', {'atr_mult': 2.5}), ('S30', {'atr_mult': 3.0}),
    ('SWING50', {'stop_mode': 'swing50'}),
    ('ST2', {'st_mult': 2.0}), ('ST4', {'st_mult': 4.0}),
    ('STP10', {'st_period': 10}), ('STP20', {'st_period': 20}),
    ('STRONG', {'strong_only': True}), ('FLOW15', {'flow_min': 0.15}), ('FLOW25', {'flow_min': 0.25}),
    ('WITHONLY', {'with_trend_only': True}), ('SESSION', {'session_only': True}),
    ('NOCOMP', {'regime_skip': 'compressed'}), ('NOEXP', {'regime_skip': 'expanded'}),
    ('TP1ONLY', {'tp_mode': 'tp1'}), ('NOBE', {'tp_mode': 'legs_nobe'}),
]
GROUPS = {'TF': ['T15', 'T60'], 'STOP': ['S20', 'S25', 'S30', 'SWING50'],
          'ST': ['ST2', 'ST4', 'STP10', 'STP20'],
          'FILT': ['STRONG', 'FLOW15', 'FLOW25', 'WITHONLY', 'SESSION', 'NOCOMP', 'NOEXP'],
          'TP': ['TP1ONLY', 'NOBE']}

def main():
    now = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    variant_trades = {name: [] for name, _ in SCREEN}
    params_by_name = dict(SCREEN)
    for sym, pair in mb.CRYPTO:
        bars5 = mb.fetch_binance(pair)
        htf5 = compute_htf_dir(bars5)
        sets = {f: TFSet(bars5, f, htf5) for f in (1, 3, 12)}
        for name, P in SCREEN:
            P2 = dict(P); P2.setdefault('tf', 1)
            variant_trades[name] += sets[P2['tf']].run_variant(sym, P2)
        print(f'{sym} done (base n={len(variant_trades["BASE"])})', flush=True)
    results = {name: aggregate(tr) for name, tr in variant_trades.items()}
    base = results['BASE']
    print('BASELINE CHECK:', base, flush=True)
    assert base['n'] == 66003 and abs(base['netAvgR'] - (-0.4137)) < 0.001, 'baseline mismatch - run void'
    # round 2: best per group + combos
    def best_of(names):
        cands = ['BASE'] + names
        return max(cands, key=lambda nm: (results[nm]['netAvgR'] if results[nm]['netAvgR'] is not None else -9))
    bests = {g: best_of(names) for g, names in GROUPS.items()}
    print('group bests:', bests, flush=True)
    combos = {
        'C_TF_STOP': ['TF', 'STOP'], 'C_TF_STOP_FILT': ['TF', 'STOP', 'FILT'],
        'C_STOP_FILT_TP': ['STOP', 'FILT', 'TP'], 'C_ALL': ['TF', 'STOP', 'ST', 'FILT', 'TP'],
        'C_TF_FILT': ['TF', 'FILT'], 'C_STOP_ST': ['STOP', 'ST'],
    }
    combo_params = {}
    for cname, gs in combos.items():
        P = {}
        for g in gs: P.update(params_by_name[bests[g]])
        combo_params[cname] = P
    # run combos (per-symbol again - need sets; reload per sym quickly from cache)
    combo_trades = {c: [] for c in combos}
    for sym, pair in mb.CRYPTO:
        bars5 = mb.fetch_binance(pair)
        htf5 = compute_htf_dir(bars5)
        needed = sorted({dict(P).get('tf', 1) for P in combo_params.values()})
        sets = {f: TFSet(bars5, f, htf5) for f in needed}
        for cname, P in combo_params.items():
            P2 = dict(P); P2.setdefault('tf', 1)
            combo_trades[cname] += sets[P2['tf']].run_variant(sym, P2)
        print(f'{sym} combos done', flush=True)
    for cname, tr in combo_trades.items():
        results[cname] = aggregate(tr); params_by_name[cname] = combo_params[cname]
    ranked = sorted(results.items(), key=lambda kv: (kv[1]['netAvgR'] if kv[1]['netAvgR'] is not None else -9), reverse=True)
    passes = [nm for nm, a in results.items() if is_pass(a)]
    L = ['# Meridian variant research (screen + round-2 combos)', '',
         f'Generated {now}. Baseline reproduced exactly (n=66003, net -0.4137R) before any variant was trusted.',
         'PASS rule: netAvgR>0 both halves after 0.20% RT costs AND gross>0 both halves AND >=8/12 symbols net-pos AND n>=1000.', '',
         '| Rank | Variant | Params | n | TP1% | Gross | Net | NetH1 | NetH2 | GrossH1 | GrossH2 | Syms+ | PASS |',
         '|---|---|---|---|---|---|---|---|---|---|---|---|---|']
    for idx, (nm, a) in enumerate(ranked, 1):
        L.append(f"| {idx} | {nm} | {params_by_name.get(nm, {})} | {a['n']} | {a.get('tp1Pct')} | {a.get('grossAvgR')} | "
                 f"{a.get('netAvgR')} | {a.get('netH1')} | {a.get('netH2')} | {a.get('grossH1')} | {a.get('grossH2')} | {a.get('symsNetPos')}/12 | {'YES' if is_pass(a) else ''} |")
    L += ['', f"Group bests: {bests}", '',
          ('**PASSING variants: ' + ', '.join(passes) + '**') if passes else '**No variant passes.** Best available is the rank-1 row above - strongest does not mean proven.',
           'Multiple-comparison caution: ~26 variants screened on the same 2y sample; a PASS would still need forward paper-book confirmation before any money trust.',
           'Costs 0.20% RT crypto taker. Horizon 24h (288/96/24 bars by TF). Same-bar stop-first, TP1->BE (legs modes).', '']
    open(os.path.join(HERE, 'meridian-research-report.md'), 'w').write('\n'.join(L))
    json.dump({'generated': now, 'baselineCheck': base, 'groupBests': bests,
               'results': {k: v for k, v in results.items()}, 'params': params_by_name, 'passes': passes},
              open(os.path.join(HERE, 'meridian-research-report.json'), 'w'), indent=1, default=str)
    print('\n'.join(L), flush=True)

if __name__ == '__main__':
    main()
