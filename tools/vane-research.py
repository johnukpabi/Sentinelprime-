#!/usr/bin/env python3
"""VANE signal-family research (pre-declared variants, NO tuning after seeing results).

Baseline = shipped v2.3.101 rules (identical gates/outcome/costs to vane-backtest.py).
Variants add ONE principled idea each on top of the baseline gates:
  V1 strongHTF   : higher-timeframe bias must be full-strength (both EMA21 and SMA50 agree, |bias|=2)
  V2 breakout    : V1 + close breaks the prior 20-bar high/low (Donchian confirmation)
  V3 activeVol   : V1 + ATR% at/above its own 200-bar rolling mean (trade only active markets)
  V4 break+vol   : V2 + V3 combined
  V5 trendPower  : baseline + EMA9-21 separation >= 0.75 x ATR in the lean direction
Scope: 1H only (long samples; 15m cost drag already shown fatal in vane-backtest).
Costs/outcome identical to the frozen backtest. News gate skipped (no historical feed).
PASS CRITERION (declared before running): pooled netAvgR > 0 in BOTH chronological
half-samples AND grossAvgR > 0 with n >= 300. Anything else = not proven.
Run: python3 tools/vane-research.py -> tools/vane-research-report.{json,md}
"""
import bisect, importlib.util, json, os
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('vanebt', os.path.join(HERE, 'vane-backtest.py'))
bt = importlib.util.module_from_spec(spec); spec.loader.exec_module(bt)

VARIANTS = ['V0_baseline', 'V1_strongHTF', 'V2_breakout', 'V3_activeVol', 'V4_break+vol', 'V5_trendPower']

def prep(bars):
    ind = bt.compute_ind(bars)
    hs = [b['h'] for b in bars]; ls = [b['l'] for b in bars]
    hh20 = [None] * len(bars); ll20 = [None] * len(bars)
    for i in range(20, len(bars)):
        hh20[i] = max(hs[i - 20:i]); ll20[i] = min(ls[i - 20:i])
    atrpct = [(ind['atr'][i] / bars[i]['c']) if ind['atr'][i] else None for i in range(len(bars))]
    roll = [None] * len(bars); s = 0.0; cnt = 0
    vals = []
    for i, v in enumerate(atrpct):
        if v is None: vals = []; s = 0.0; cnt = 0; continue
        vals.append(v); s += v; cnt += 1
        if len(vals) > 200: s -= vals.pop(0)
        if cnt >= 200: roll[i] = s / 200.0
    return ind, hh20, ll20, atrpct, roll

def scan_variant(bars, sym, ind, hh20, ll20, atrpct, roll, hb, hstarts, variant):
    tf = '1H'; tf_ms = 3600000; htf_ms = 14400000; exp = bt.EXPIRY[tf]; floor = bt.FLOOR.get(sym, 0.0008)
    trades = []; streak = 0; raw_dir = ''; cooldown = -1; n = len(bars)
    start = next((i for i in range(n) if ind['sma50'][i] is not None and ind['rsi'][i] is not None and ind['atr'][i] is not None), n)
    for i in range(start, n - 1):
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
        t_close = bars[i]['t'] + tf_ms
        if not bt.in_session(sym, t_close): continue
        hi = bisect.bisect_right(hstarts, t_close - htf_ms) - 1
        if hi < 55: continue
        hbias = hb[hi]
        if rd == 'LONG' and not (hbias > 0): continue
        if rd == 'SHORT' and not (hbias < 0): continue
        # --- variant extras ---
        if variant in ('V1_strongHTF', 'V2_breakout', 'V3_activeVol', 'V4_break+vol'):
            if abs(hbias) != 2: continue
        if variant in ('V2_breakout', 'V4_break+vol'):
            if hh20[i] is None: continue
            if rd == 'LONG' and not (bars[i]['c'] > hh20[i]): continue
            if rd == 'SHORT' and not (bars[i]['c'] < ll20[i]): continue
        if variant in ('V3_activeVol', 'V4_break+vol'):
            if roll[i] is None or atrpct[i] is None or atrpct[i] < roll[i]: continue
        if variant == 'V5_trendPower':
            e9, e21 = ind['ema9'][i], ind['ema21'][i]
            if e9 is None or e21 is None: continue
            diff = e9 - e21
            if rd == 'LONG' and not (diff >= 0.75 * ind['atr'][i]): continue
            if rd == 'SHORT' and not (diff <= -0.75 * ind['atr'][i]): continue
        entry = bars[i]['c']; risk = max(ind['atr'][i], entry * floor)
        if risk <= 0: continue
        sgn = 1 if rd == 'LONG' else -1
        stop = entry - sgn * risk; tp1 = entry + sgn * risk
        outcome = None; obar = min(i + exp, n - 1)
        for j in range(i + 1, obar + 1):
            b = bars[j]
            hit_stop = b['l'] <= stop if sgn > 0 else b['h'] >= stop
            hit_tp = b['h'] >= tp1 if sgn > 0 else b['l'] <= tp1
            if hit_stop: outcome, obar = -1.0, j; break
            if hit_tp: outcome, obar = 1.0, j; break
        if outcome is None:
            outcome = bt.clamp((bars[obar]['c'] - entry) * sgn / risk, -1.0, 1.0)
        cost_r = entry * bt.COST_RT.get(sym, 0.0005) / risk
        trades.append({'t': bars[i]['t'], 'dir': rd, 'grossR': round(outcome, 4), 'netR': round(outcome - cost_r, 4), 'costR': round(cost_r, 4)})
        cooldown = obar
    return trades

def agg(trades):
    if not trades: return {'n': 0, 'grossAvgR': None, 'netAvgR': None, 'netSumR': None}
    n = len(trades)
    return {'n': n, 'tp1HitPct': round(100 * sum(1 for t in trades if t['grossR'] >= 1.0) / n, 1),
            'grossAvgR': round(sum(t['grossR'] for t in trades) / n, 4),
            'netAvgR': round(sum(t['netR'] for t in trades) / n, 4),
            'netSumR': round(sum(t['netR'] for t in trades), 2)}

def main():
    series = []
    for s in ('BTC', 'ETH', 'SOL'):
        bars, _ = bt.binance_bars(s, '1H', 1095); series.append((s, bars))
    for s in bt.YAHOO:
        bars, _ = bt.yahoo_bars(s, '1H', 729); series.append((s, bars))
    print(f'{len(series)} series loaded', flush=True)
    results = {}
    for variant in VARIANTS:
        pooled1, pooled2, all_trades = [], [], []
        per_series_both = 0; per_series_tested = 0
        for sym, bars in series:
            ind, hh20, ll20, atrpct, roll = prep(bars)
            htf = bt.agg4h(bars); hb = bt.htf_bias_series(htf); hstarts = [b['t'] for b in htf]
            tr = scan_variant(bars, sym, ind, hh20, ll20, atrpct, roll, hb, hstarts, variant)
            all_trades += tr
            h = len(tr) // 2
            if h >= 20:
                per_series_tested += 1
                a1, a2 = agg(tr[:h]), agg(tr[h:])
                if (a1['netAvgR'] or -9) > 0 and (a2['netAvgR'] or -9) > 0: per_series_both += 1
                pooled1 += tr[:h]; pooled2 += tr[h:]
            print(f'  {variant} {sym}: n={len(tr)} netAvg={agg(tr)["netAvgR"]}', flush=True)
        A, A1, A2 = agg(all_trades), agg(pooled1), agg(pooled2)
        passed = (A1['netAvgR'] is not None and A2['netAvgR'] is not None and A1['netAvgR'] > 0 and A2['netAvgR'] > 0
                  and (A['grossAvgR'] or -9) > 0 and A['n'] >= 300)
        results[variant] = {'all': A, 'half1': A1, 'half2': A2, 'seriesTested': per_series_tested,
                            'seriesBothHalvesNetPositive': per_series_both, 'PASS': bool(passed)}
        print(f"{variant}: n={A['n']} gross={A['grossAvgR']} net={A['netAvgR']} H1net={A1['netAvgR']} H2net={A2['netAvgR']} PASS={passed}\n", flush=True)
    now = datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')
    rep = {'generated': now, 'scope': '1H long samples, frozen costs/outcome, news gate skipped',
           'passCriterion': 'pooled netAvgR>0 both halves AND grossAvgR>0 AND n>=300', 'results': results}
    with open(os.path.join(HERE, 'vane-research-report.json'), 'w') as f: json.dump(rep, f, indent=1)
    L = [f'# VANE signal-family research — {now}', '',
         'Pre-declared variants on the frozen v2.3.101 baseline, 1H long samples, identical costs.',
         'PASS needs pooled net > 0 in BOTH halves + gross > 0 + n>=300. Declared before running.', '',
         '| Variant | n | TP1 hit% | Gross avgR | Net avgR | Net sumR | Half1 net | Half2 net | Series both-halves+ | PASS |',
         '|---|---|---|---|---|---|---|---|---|---|']
    for v in VARIANTS:
        r = results[v]
        L.append(f"| {v} | {r['all']['n']} | {r['all'].get('tp1HitPct')} | {r['all']['grossAvgR']} | {r['all']['netAvgR']} | {r['all']['netSumR']} | {r['half1']['netAvgR']} | {r['half2']['netAvgR']} | {r['seriesBothHalvesNetPositive']}/{r['seriesTested']} | {'YES' if r['PASS'] else 'no'} |")
    L.append('')
    passed = [v for v in VARIANTS if results[v]['PASS']]
    L.append('Verdict: ' + (('PASS: ' + ', '.join(passed) + ' — candidate for forward-tracker confirmation before any live change.') if passed else 'NO variant passes. The shipped rules remain the honest desk; no edge claimed. Next lever is execution cost or new information (news/spread-aware), not more vote tweaking.'))
    with open(os.path.join(HERE, 'vane-research-report.md'), 'w') as f: f.write('\n'.join(L) + '\n')
    print('\n'.join(L))

if __name__ == '__main__':
    main()
