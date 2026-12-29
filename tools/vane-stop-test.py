#!/usr/bin/env python3
"""VANE stop-width test (owner: 'Stop loss is very close', 2026-12-29).
Same frozen gates/outcome/costs as vane-research2 V0 on 1H long samples; only the
RISK (stop distance) formula varies:
  S0_current   risk = max(ATR14, entry*floor)                      (shipped v2.3.101/102)
  S1_x15       risk = 1.5 x S0
  S2_x20       risk = 2.0 x S0
  S3_swing     risk from 20-bar swing extreme +/- 0.25*ATR buffer, clamped [max(ATR,floor), 2% of entry]
Pre-declared pick rule: the WIDEST variant whose pooled netAvgR is >= S0's (widening must
not worsen expectancy); preference order S3 > S1 > S2 if they qualify. No edge claim either way.
Run: python3 tools/vane-stop-test.py -> tools/vane-stop-test-report.{json,md}
"""
import bisect, importlib.util, json, os
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('vanebt', os.path.join(HERE, 'vane-backtest.py'))
bt = importlib.util.module_from_spec(spec); spec.loader.exec_module(bt)
TF_MS = 3600000; HTF_MS = 14400000; EXP = 24

def risk_of(mode, bars, i, entry, atr, floor):
    base = max(atr, entry * floor)
    if mode == 'S0_current': return base
    if mode == 'S1_x15': return 1.5 * base
    if mode == 'S2_x20': return 2.0 * base
    # S3_swing handled by caller (needs direction) - placeholder
    return base

def scan(bars, sym, ind, hb, hstarts, mode):
    floor = bt.FLOOR.get(sym, 0.0008); rt = bt.COST_RT.get(sym, 0.0005)
    trades = []; streak = 0; raw_dir = ''; cooldown = -1; n = len(bars)
    hs = [b['h'] for b in bars]; ls = [b['l'] for b in bars]
    start = next((i for i in range(n) if ind['sma50'][i] is not None and ind['rsi'][i] is not None and ind['atr'][i] is not None), n)
    for i in range(max(start, 50 if mode == 'S4_swing50' else 20), n - 1):
        score, bidv, totv = bt.tape_vote(ind, bars, i)
        rd = 'LONG' if score >= 0.4 else 'SHORT' if score <= -0.4 else ''
        if rd:
            if rd == raw_dir: streak += 1
            else: raw_dir = rd; streak = 1
        else:
            raw_dir = ''; streak = 0
        if i <= cooldown or not rd or streak < 2: continue
        agree = bidv if rd == 'LONG' else totv - bidv
        if abs(score) < 1.2 or agree < 4 or totv < 5: continue
        rv = ind['rsi'][i]
        if rd == 'LONG' and rv is not None and rv > 75: continue
        if rd == 'SHORT' and rv is not None and rv < 25: continue
        t_close = bars[i]['t'] + TF_MS
        if not bt.in_session(sym, t_close): continue
        hi = bisect.bisect_right(hstarts, t_close - HTF_MS) - 1
        if hi < 55: continue
        if rd == 'LONG' and not (hb[hi] > 0): continue
        if rd == 'SHORT' and not (hb[hi] < 0): continue
        entry = bars[i]['c']; atr = ind['atr'][i]
        if mode in ('S3_swing', 'S4_swing50'):
            W = 50 if mode == 'S4_swing50' else 20
            if rd == 'LONG':
                raw_risk = entry - (min(ls[i - W + 1:i + 1]) - 0.25 * atr)
            else:
                raw_risk = (max(hs[i - W + 1:i + 1]) + 0.25 * atr) - entry
            risk = min(max(raw_risk, atr, entry * floor), entry * 0.02)
        else:
            risk = risk_of(mode, bars, i, entry, atr, floor)
        if risk <= 0: continue
        sgn = 1 if rd == 'LONG' else -1
        stop = entry - sgn * risk; tp1 = entry + sgn * risk
        outcome = None; obar = min(i + EXP, n - 1)
        for j in range(i + 1, obar + 1):
            b = bars[j]
            hit_stop = b['l'] <= stop if sgn > 0 else b['h'] >= stop
            hit_tp = b['h'] >= tp1 if sgn > 0 else b['l'] <= tp1
            if hit_stop: outcome, obar = -1.0, j; break
            if hit_tp: outcome, obar = 1.0, j; break
        if outcome is None:
            outcome = bt.clamp((bars[obar]['c'] - entry) * sgn / risk, -1.0, 1.0)
        cost_r = entry * rt / risk
        trades.append({'t': bars[i]['t'], 'dir': rd, 'grossR': round(outcome, 4), 'netR': round(outcome - cost_r, 4),
                       'costR': round(cost_r, 4), 'riskPct': round(risk / entry * 100, 4)})
        cooldown = obar
    return trades

def agg(tr):
    if not tr: return {'n': 0}
    n = len(tr)
    return {'n': n, 'tp1HitPct': round(100 * sum(1 for t in tr if t['grossR'] >= 1.0) / n, 1),
            'grossAvgR': round(sum(t['grossR'] for t in tr) / n, 4),
            'netAvgR': round(sum(t['netR'] for t in tr) / n, 4),
            'netSumR': round(sum(t['netR'] for t in tr), 2),
            'avgRiskPct': round(sum(t['riskPct'] for t in tr) / n, 3),
            'avgCostR': round(sum(t['costR'] for t in tr) / n, 4)}

def main():
    series = []
    for s in ('BTC', 'ETH', 'SOL'):
        bars, _ = bt.binance_bars(s, '1H', 1095); series.append((s, bars))
    for s in bt.YAHOO:
        bars, _ = bt.yahoo_bars(s, '1H', 729); series.append((s, bars))
    prepped = []
    for sym, bars in series:
        ind = bt.compute_ind(bars)
        htf = bt.agg4h(bars); hb = bt.htf_bias_series(htf); hstarts = [b['t'] for b in htf]
        prepped.append((sym, bars, ind, hb, hstarts))
    results = {}
    for mode in ('S0_current', 'S1_x15', 'S2_x20', 'S3_swing', 'S4_swing50'):
        all_tr, p1, p2 = [], [], []
        for sym, bars, ind, hb, hstarts in prepped:
            tr = scan(bars, sym, ind, hb, hstarts, mode)
            all_tr += tr
            h = len(tr) // 2
            if h: p1 += tr[:h]; p2 += tr[h:]
        A, A1, A2 = agg(all_tr), agg(p1), agg(p2)
        results[mode] = {'all': A, 'half1NetAvgR': A1.get('netAvgR'), 'half2NetAvgR': A2.get('netAvgR')}
        print(f"{mode}: n={A['n']} riskPct={A.get('avgRiskPct')} tp1={A.get('tp1HitPct')} gross={A.get('grossAvgR')} net={A.get('netAvgR')} H1={A1.get('netAvgR')} H2={A2.get('netAvgR')}", flush=True)
    base_net = results['S0_current']['all'].get('netAvgR', -9)
    pick = None
    for cand in ('S3_swing', 'S1_x15', 'S2_x20'):
        a = results[cand]['all']
        if a.get('netAvgR') is not None and a['netAvgR'] >= base_net:
            pick = cand; break
    now = datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')
    rep = {'generated': now, 'pickRule': 'widest variant (pref S3>S1>S2) with pooled netAvgR >= S0', 'pick': pick, 'results': results}
    with open(os.path.join(HERE, 'vane-stop-test-report.json'), 'w') as f: json.dump(rep, f, indent=1)
    L = [f'# VANE stop-width test — {now}', '', 'Owner: "Stop loss is very close". Only the risk formula varies; gates/outcome/costs frozen (1H long samples).', '',
         '| Mode | n | Avg risk % | TP1 hit% | Gross avgR | Net avgR | Half1 net | Half2 net |', '|---|---|---|---|---|---|---|---|']
    for m in ('S0_current', 'S1_x15', 'S2_x20', 'S3_swing', 'S4_swing50'):
        r = results[m]; a = r['all']
        L.append(f"| {m} | {a['n']} | {a.get('avgRiskPct')} | {a.get('tp1HitPct')} | {a.get('grossAvgR')} | {a.get('netAvgR')} | {r['half1NetAvgR']} | {r['half2NetAvgR']} |")
    L.append('')
    L.append('Pick (pre-declared rule): ' + (pick or 'none qualifies — widening worsens expectancy; owner preference still applied via smallest widening (S1_x15)'))
    with open(os.path.join(HERE, 'vane-stop-test-report.md'), 'w') as f: f.write('\n'.join(L) + '\n')
    print('\n'.join(L))

if __name__ == '__main__':
    main()
