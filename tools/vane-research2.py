#!/usr/bin/env python3
"""VANE execution-family research #2 (pre-declared BEFORE running; no tuning after).

Question: is the problem the signal, or the market-at-close execution + tiny-R trades?
Variants (all share the exact vane-research V0 gates: closed bars, 2-bar confirm,
|score|>=1.2, >=4 votes, RSI blocks, Lagos session, HTF bias; 1H long samples only):
  V0_baseline   market entry at signal close (reference, identical to research #1)
  R1_pullback   LIMIT entry at 0.5R retracement from signal close, window 8 bars.
                Stop anchored at signal price (entryRef -/+ R0) => risk-from-fill = 0.5R0.
                TP1 = fill +/- 1x risk-from-fill (= signal price). If price first reaches
                signal+1R (move ran away / live-app MISSED) the order CANCELS (checked
                before fill each bar - conservative). Fill-bar stop touch = stopped.
                Outcome horizon 24 bars from fill, stop-first ties. R reported in
                risk-from-fill units; costs use the SAME frozen round-trip % (no maker gift).
  R2_touch      LIMIT entry at the signal price itself, window 3 bars, stop/TP = +/-1R0
                from fill, same cancel-if-ran-away rule. Tests pure don't-chase.
  R3_costGate   baseline market entry, but SKIP signals whose cost drag exceeds 0.25R
                (entry*RT / R0 > 0.25) - refuse trades too small vs their costs.
PASS CRITERION (declared): pooled netAvgR > 0 in BOTH chronological halves (taker costs)
AND grossAvgR > 0 AND filled-trade n >= 300. Maker-halved costs shown only as sensitivity.
Run: python3 tools/vane-research2.py -> tools/vane-research2-report.{json,md}
"""
import bisect, importlib.util, json, os
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('vanebt', os.path.join(HERE, 'vane-backtest.py'))
bt = importlib.util.module_from_spec(spec); spec.loader.exec_module(bt)

TF = '1H'; TF_MS = 3600000; HTF_MS = 14400000; EXP = bt.EXPIRY[TF]

def resolve_from(bars, j0, sgn, entry, stop, tp1, risk_unit):
    """Walk from fill bar j0 (inclusive, stop-first) up to EXP bars. Returns (R, obar)."""
    n = len(bars); last = min(j0 + EXP - 1, n - 1)
    for j in range(j0, last + 1):
        b = bars[j]
        hit_stop = b['l'] <= stop if sgn > 0 else b['h'] >= stop
        hit_tp = b['h'] >= tp1 if sgn > 0 else b['l'] <= tp1
        if hit_stop: return -1.0, j
        if hit_tp: return 1.0, j
    return bt.clamp((bars[last]['c'] - entry) * sgn / risk_unit, -1.0, 1.0), last

def scan(bars, sym, ind, hb, hstarts, variant):
    floor = bt.FLOOR.get(sym, 0.0008); rt = bt.COST_RT.get(sym, 0.0005)
    trades = []; attempts = 0
    streak = 0; raw_dir = ''; cooldown = -1; n = len(bars)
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
        t_close = bars[i]['t'] + TF_MS
        if not bt.in_session(sym, t_close): continue
        hi = bisect.bisect_right(hstarts, t_close - HTF_MS) - 1
        if hi < 55: continue
        hbias = hb[hi]
        if rd == 'LONG' and not (hbias > 0): continue
        if rd == 'SHORT' and not (hbias < 0): continue
        attempts += 1
        sgn = 1 if rd == 'LONG' else -1
        entry_ref = bars[i]['c']; R0 = max(ind['atr'][i], entry_ref * floor)
        if R0 <= 0: continue
        if variant == 'V0_baseline':
            entry = entry_ref; risk = R0
            stop = entry - sgn * risk; tp1 = entry + sgn * risk
            outcome, obar = resolve_from(bars, i + 1, sgn, entry, stop, tp1, risk)
            cost_r = entry * rt / risk
            trades.append({'t': bars[i]['t'], 'dir': rd, 'grossR': round(outcome, 4), 'netR': round(outcome - cost_r, 4), 'costR': round(cost_r, 4)})
            cooldown = obar; continue
        if variant == 'R3_costGate':
            cost_r = entry_ref * rt / R0
            if cost_r > 0.25: continue
            entry = entry_ref; risk = R0
            stop = entry - sgn * risk; tp1 = entry + sgn * risk
            outcome, obar = resolve_from(bars, i + 1, sgn, entry, stop, tp1, risk)
            trades.append({'t': bars[i]['t'], 'dir': rd, 'grossR': round(outcome, 4), 'netR': round(outcome - cost_r, 4), 'costR': round(cost_r, 4)})
            cooldown = obar; continue
        # limit variants R1 / R2
        if variant == 'R1_pullback':
            depth, window = 0.5, 8
            fill = entry_ref - sgn * depth * R0
            stop = entry_ref - sgn * R0
            risk_ff = abs(entry_ref - stop) - depth * R0  # 0.5*R0
            tp1 = fill + sgn * risk_ff
        else:  # R2_touch
            depth, window = 0.0, 3
            fill = entry_ref
            stop = entry_ref - sgn * R0
            risk_ff = R0
            tp1 = fill + sgn * risk_ff
        missed = entry_ref + sgn * R0
        filled = False; obar = i; outcome = None
        for j in range(i + 1, min(i + window, n - 1) + 1):
            b = bars[j]; obar = j
            ran_away = b['h'] >= missed if sgn > 0 else b['l'] <= missed
            if ran_away: break  # cancelled: move ran to +1R before any pullback fill
            touched = b['l'] <= fill if sgn > 0 else b['h'] >= fill
            if touched:
                filled = True
                outcome, obar = resolve_from(bars, j, sgn, fill, stop, tp1, risk_ff)
                break
        cooldown = obar
        if not filled: continue
        cost_r = fill * rt / risk_ff
        trades.append({'t': bars[i]['t'], 'dir': rd, 'grossR': round(outcome, 4), 'netR': round(outcome - cost_r, 4), 'costR': round(cost_r, 4)})
    return trades, attempts

def agg(trades):
    if not trades: return {'n': 0, 'grossAvgR': None, 'netAvgR': None, 'netSumR': None, 'netMakerAvgR': None}
    n = len(trades)
    return {'n': n, 'tp1HitPct': round(100 * sum(1 for t in trades if t['grossR'] >= 1.0) / n, 1),
            'grossAvgR': round(sum(t['grossR'] for t in trades) / n, 4),
            'netAvgR': round(sum(t['netR'] for t in trades) / n, 4),
            'netSumR': round(sum(t['netR'] for t in trades), 2),
            'netMakerAvgR': round(sum(t['grossR'] - t['costR'] * 0.5 for t in trades) / n, 4),
            'avgCostR': round(sum(t['costR'] for t in trades) / n, 4)}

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
    print(f'{len(series)} series prepped', flush=True)
    results = {}
    for variant in ('V0_baseline', 'R1_pullback', 'R2_touch', 'R3_costGate'):
        all_tr, p1, p2, attempts = [], [], [], 0
        both = 0; tested = 0
        for sym, bars, ind, hb, hstarts in prepped:
            tr, att = scan(bars, sym, ind, hb, hstarts, variant)
            attempts += att; all_tr += tr
            h = len(tr) // 2
            if h >= 20:
                tested += 1
                if (agg(tr[:h])['netAvgR'] or -9) > 0 and (agg(tr[h:])['netAvgR'] or -9) > 0: both += 1
                p1 += tr[:h]; p2 += tr[h:]
            print(f'  {variant} {sym}: attempts={att} filled={len(tr)} netAvg={agg(tr)["netAvgR"]}', flush=True)
        A, A1, A2 = agg(all_tr), agg(p1), agg(p2)
        passed = (A1['netAvgR'] is not None and A2['netAvgR'] is not None and A1['netAvgR'] > 0 and A2['netAvgR'] > 0
                  and (A['grossAvgR'] or -9) > 0 and A['n'] >= 300)
        results[variant] = {'all': A, 'half1': A1, 'half2': A2, 'attempts': attempts,
                            'seriesTested': tested, 'seriesBothHalvesNetPositive': both, 'PASS': bool(passed)}
        print(f"{variant}: attempts={attempts} n={A['n']} gross={A['grossAvgR']} net={A['netAvgR']} H1={A1['netAvgR']} H2={A2['netAvgR']} PASS={passed}\n", flush=True)
    now = datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')
    rep = {'generated': now, 'scope': '1H long samples; R1/R2 R in risk-from-fill units; frozen costs, news skipped',
           'passCriterion': 'pooled taker-net>0 both halves AND gross>0 AND n>=300', 'results': results}
    with open(os.path.join(HERE, 'vane-research2-report.json'), 'w') as f: json.dump(rep, f, indent=1)
    L = [f'# VANE execution-family research #2 — {now}', '',
         'Pre-declared: R1 pullback limit (0.5R, 8-bar window, cancel-if-ran-away), R2 touch limit (3 bars), R3 cost gate (skip if cost>0.25R). Same frozen costs, 1H long samples.',
         'PASS needs pooled taker-net > 0 in BOTH halves + gross > 0 + n>=300. Maker column is sensitivity only.', '',
         '| Variant | Attempts | Filled n | Gross avgR | Net avgR (taker) | NetMaker sens. | Half1 net | Half2 net | Series both+ | PASS |',
         '|---|---|---|---|---|---|---|---|---|---|']
    for v in ('V0_baseline', 'R1_pullback', 'R2_touch', 'R3_costGate'):
        r = results[v]
        L.append(f"| {v} | {r['attempts']} | {r['all']['n']} | {r['all']['grossAvgR']} | {r['all']['netAvgR']} | {r['all'].get('netMakerAvgR')} | {r['half1']['netAvgR']} | {r['half2']['netAvgR']} | {r['seriesBothHalvesNetPositive']}/{r['seriesTested']} | {'YES' if r['PASS'] else 'no'} |")
    L.append('')
    passed = [v for v, r in results.items() if r['PASS']]
    L.append('Verdict: ' + (('PASS: ' + ', '.join(passed) + ' — candidate for forward-tracker confirmation, not an automatic live change.') if passed else 'NO variant passes. Execution tweaks on the same signal do not manufacture an edge; the forward record + genuinely new information (news/spread data) remain the honest paths.'))
    with open(os.path.join(HERE, 'vane-research2-report.md'), 'w') as f: f.write('\n'.join(L) + '\n')
    print('\n'.join(L))

if __name__ == '__main__':
    main()
