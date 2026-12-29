#!/usr/bin/env python3
"""VANE strengthening screen #3 (owner order 'All' incl. make Vane stronger, 2026-12-29).

Replays CURRENT shipped server logic (vaneforward scan: tapeVote gates |score|>=1.2 + agree>=4 +
2-bar + RSI extremes + Lagos session + HTF bias; 50-bar swing stop min ATR/floor cap 2%; TP1=1R;
expiry 15m:32/1H:24; costs RT% subtracted) on cached long-sample bars (tools/vane-backtest.py
indicators reused verbatim). Primary = 1H all 11 instruments (Binance 3y BTC/ETH/SOL, Yahoo 2y rest).
Variants: score/agree thresholds, TP mult, expiry, swing length, risk floor, pullback mode; round-2 combos.
PASS (house rule): 1H aggregate net>0 in BOTH halves after costs AND gross>0 both halves AND >=6/11 symbols net-positive AND n>=800.
Server-side news/spread gates not replayable historically (declared, same as frozen harness).
Run: python3 tools/vane-research3.py -> tools/vane-research3-report.{md,json}
"""
import bisect, importlib.util, json, os
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('vb', os.path.join(HERE, 'vane-backtest.py'))
vb = importlib.util.module_from_spec(spec); spec.loader.exec_module(vb)

CACHE = vb.CACHE
TFMS = {'15m': 900000, '1H': 3600000}
EXP0 = {'15m': 32, '1H': 24}
WIN0 = {'15m': 24, '1H': 8}
SYMS1H = ['BTC', 'ETH', 'SOL', 'EURUSD', 'GBPUSD', 'USDJPY', 'GOLD', 'NVDA', 'AAPL', 'SPX', 'INDEX']
SYMS15 = ['BTC', 'ETH', 'SOL']

def load(sym, tf):
    if sym in ('BTC', 'ETH', 'SOL'):
        fn = f'bin-{sym}-{tf}-{"1095" if tf == "1H" else "730"}d.json'
    else:
        fn = f'yah-{sym}-{tf}-729d.json'
    return json.load(open(os.path.join(CACHE, fn)))

def htf_lookup_series(htf_bars, tfms_htf):
    """Ends + bias per HTF bar (bias at that bar's close vs EMA21/SMA50 - server htfBias on closed bars)."""
    bias = vb.htf_bias_series(htf_bars)
    ends = [b['t'] + tfms_htf for b in htf_bars]
    return ends, bias

def scan3(bars, sym, tf, htf_ends, htf_bias, P):
    n = len(bars)
    ind = vb.compute_ind(bars)
    tfms = TFMS[tf]
    score_min = P.get('score_min', 1.2); agree_min = P.get('agree_min', 4)
    swing_n = P.get('swing', 50); tp_mult = P.get('tp_mult', 1.0)
    exp_bars = max(1, round(EXP0[tf] * P.get('exp_mult', 1.0)))
    floor_mult = P.get('floor_mult', 1.0)
    floor = vb.FLOOR.get(sym, 0.0008) * floor_mult
    cost = vb.COST_RT.get(sym, 0.0005)
    mode = P.get('mode', 'baseline')
    trades = []
    next_allowed = 60
    prev_dir = ''
    for i in range(1, n):
        score, bid, tot = vb.tape_vote(ind, bars, i)
        d = 'LONG' if score >= 0.4 else ('SHORT' if score <= -0.4 else '')
        cur_dir = d
        if i < next_allowed or not d or d != prev_dir:
            prev_dir = d; continue
        prev_dir = d
        agree = bid if d == 'LONG' else tot - bid
        if abs(score) < score_min or agree < agree_min: continue
        rsi = ind['rsi'][i]
        if d == 'LONG' and rsi is not None and rsi > 75: continue
        if d == 'SHORT' and rsi is not None and rsi < 25: continue
        sig_close_t = bars[i]['t'] + tfms
        if not vb.in_session(sym, sig_close_t): continue
        k = bisect.bisect_right(htf_ends, sig_close_t) - 1
        if k < 0: continue
        hb = htf_bias[k]
        if d == 'LONG' and not (hb > 0): continue
        if d == 'SHORT' and not (hb < 0): continue
        atr = ind['atr'][i]
        if atr is None or atr <= 0: continue
        entry = bars[i]['c']; sgn = 1 if d == 'LONG' else -1
        seg = bars[max(0, i - swing_n + 1):i + 1]
        if len(seg) < swing_n: continue
        if d == 'LONG':
            raw = entry - (min(x['l'] for x in seg) - 0.25 * atr)
        else:
            raw = (max(x['h'] for x in seg) + 0.25 * atr) - entry
        risk = min(max(raw, atr, entry * floor), entry * 0.02)
        if not (risk > 0) or risk != risk: continue
        stop = entry - sgn * risk
        if mode == 'pullback':
            fill = entry - sgn * 0.5 * risk; risk_ff = 0.5 * risk
            tp = fill + sgn * risk_ff * tp_mult; missed = entry + sgn * risk
            w_end = min(i + WIN0[tf], n - 1)
            fill_j = None; cancel_j = None
            for j in range(i + 1, w_end + 1):
                bj = bars[j]
                if (sgn > 0 and bj['h'] >= missed) or (sgn < 0 and bj['l'] <= missed):
                    cancel_j = j; break
                if (sgn > 0 and bj['l'] <= fill) or (sgn < 0 and bj['h'] >= fill):
                    fill_j = j; break
            if cancel_j is not None:
                next_allowed = cancel_j + 1; continue
            if fill_j is None:
                next_allowed = w_end + 1; continue
            exit_j = min(fill_j + exp_bars, n - 1)
            gross = None; tp1 = False; done_j = exit_j
            for j in range(fill_j + 1, exit_j + 1):
                bj = bars[j]
                if (sgn > 0 and bj['l'] <= stop) or (sgn < 0 and bj['h'] >= stop):
                    gross = -1.0; done_j = j; break
                if (sgn > 0 and bj['h'] >= tp) or (sgn < 0 and bj['l'] <= tp):
                    gross = tp_mult; tp1 = True; done_j = j; break
            if gross is None:
                gross = vb.clamp((bars[exit_j]['c'] - fill) * sgn / risk_ff, -1, tp_mult)
            cost_r = fill * cost / risk_ff
            trades.append((bars[i]['t'], gross, gross - cost_r, tp1, sym))
            next_allowed = done_j + 1
        else:
            tp = entry + sgn * risk * tp_mult
            exit_j = min(i + exp_bars, n - 1)
            gross = None; tp1 = False; done_j = exit_j
            for j in range(i + 1, exit_j + 1):
                bj = bars[j]
                if (sgn > 0 and bj['l'] <= stop) or (sgn < 0 and bj['h'] >= stop):
                    gross = -1.0; done_j = j; break
                if (sgn > 0 and bj['h'] >= tp) or (sgn < 0 and bj['l'] <= tp):
                    gross = tp_mult; tp1 = True; done_j = j; break
            if gross is None:
                gross = vb.clamp((bars[exit_j]['c'] - entry) * sgn / risk, -1, tp_mult)
            cost_r = entry * cost / risk
            trades.append((bars[i]['t'], gross, gross - cost_r, tp1, sym))
            next_allowed = done_j + 1
    return trades

def aggregate(trades):
    n = len(trades)
    if not n: return {'n': 0}
    srt = sorted(trades); mid = n // 2
    def avg(ts, idx): return round(sum(x[idx] for x in ts) / len(ts), 4) if ts else None
    persym = {}; symn = {}
    for x in trades:
        persym[x[4]] = persym.get(x[4], 0.0) + x[2]; symn[x[4]] = symn.get(x[4], 0) + 1
    return {'n': n, 'tp1Pct': round(100.0 * sum(1 for x in trades if x[3]) / n, 1),
            'grossAvgR': avg(trades, 1), 'netAvgR': avg(trades, 2),
            'grossH1': avg(srt[:mid], 1), 'grossH2': avg(srt[mid:], 1),
            'netH1': avg(srt[:mid], 2), 'netH2': avg(srt[mid:], 2),
            'symsNetPos': sum(1 for s, v in persym.items() if v > 0), 'syms': len(persym),
            'perSymNet': {s: round(persym[s] / symn[s], 4) for s in sorted(persym)}}

def is_pass(a):
    return (a.get('n', 0) >= 800 and (a.get('netAvgR') or -9) > 0 and (a.get('netH1') or -9) > 0 and (a.get('netH2') or -9) > 0
            and (a.get('grossH1') or -9) > 0 and (a.get('grossH2') or -9) > 0 and a.get('symsNetPos', 0) >= 6)

SCREEN = [
    ('V0_CURRENT', {}),
    ('SCORE16', {'score_min': 1.6}), ('SCORE20', {'score_min': 2.0}),
    ('AGREE5', {'agree_min': 5}),
    ('TP15', {'tp_mult': 1.5}), ('TP075', {'tp_mult': 0.75}),
    ('EXP48', {'exp_mult': 2.0}), ('EXP12', {'exp_mult': 0.5}),
    ('SWING100', {'swing': 100}), ('SWING75', {'swing': 75}), ('SWING20', {'swing': 20}),
    ('FLOOR2X', {'floor_mult': 2.0}),
    ('PULLBACK', {'mode': 'pullback'}),
]
GROUPS = {'STOP': ['SWING100', 'SWING75', 'SWING20'], 'TP': ['TP15', 'TP075'],
          'SCORE': ['SCORE16', 'SCORE20', 'AGREE5'], 'EXP': ['EXP48', 'EXP12']}

def run_all(variant_params, syms, tf):
    """variant_params: dict name->P. Returns {name: aggregate} for given tf universe."""
    trades = {nm: [] for nm in variant_params}
    for sym in syms:
        bars = load(sym, tf)
        if tf == '1H':
            h4 = vb.agg4h(bars)
            ends, bias = htf_lookup_series(h4, 14400000)
        else:
            hb_bars = load(sym, '1H')
            ends, bias = htf_lookup_series(hb_bars, 3600000)
        for nm, P in variant_params.items():
            trades[nm] += scan3(bars, sym, tf, ends, bias, P)
        print(f'{sym} {tf} done', flush=True)
    return {nm: aggregate(tr) for nm, tr in trades.items()}

def main():
    now = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    params = dict(SCREEN)
    res1h = run_all(params, SYMS1H, '1H')
    print('V0_CURRENT 1H:', res1h['V0_CURRENT'], flush=True)
    def best_of(names, res):
        return max(['V0_CURRENT'] + names, key=lambda nm: (res[nm].get('netAvgR') if res[nm].get('netAvgR') is not None else -9))
    bests = {g: best_of(names, res1h) for g, names in GROUPS.items()}
    print('group bests (1H):', bests, flush=True)
    combos = {
        'C_ALL': ['STOP', 'TP', 'SCORE', 'EXP'],
        'C_STOP_TP': ['STOP', 'TP'],
        'C_STOP_SCORE': ['STOP', 'SCORE'],
        'C_STOP_EXP': ['STOP', 'EXP'],
    }
    combo_params = {}
    for cn, gs in combos.items():
        P = {}
        for g in gs: P.update(params[bests[g]])
        combo_params[cn] = P
    combo_params['C_PB_STOP'] = dict(combo_params['C_STOP_TP']); combo_params['C_PB_STOP']['mode'] = 'pullback'
    res_c = run_all(combo_params, SYMS1H, '1H')
    res1h.update(res_c); params.update(combo_params)
    # 15m secondary: baseline + top-3 by 1H net
    top3 = [nm for nm, _ in sorted(res1h.items(), key=lambda kv: (kv[1].get('netAvgR') if kv[1].get('netAvgR') is not None else -9), reverse=True)[:3]]
    sec_names = list(dict.fromkeys(['V0_CURRENT'] + top3))
    res15 = run_all({nm: params[nm] for nm in sec_names}, SYMS15, '15m')
    ranked = sorted(res1h.items(), key=lambda kv: (kv[1].get('netAvgR') if kv[1].get('netAvgR') is not None else -9), reverse=True)
    passes = [nm for nm, a in res1h.items() if is_pass(a)]
    L = ['# VANE strengthening screen #3 (current logic + variants)', '',
         f'Generated {now}. Primary: 1H, 11 instruments, cached long samples (Binance 3y / Yahoo 2y).',
         'House PASS rule: net>0 both halves after costs AND gross>0 both halves AND >=6/11 symbols net-positive AND n>=800.',
         'Frozen reference (pre-swing harness): Vane 1H net -0.2358R - V0_CURRENT here includes the shipped 50-bar swing stop, so expect less-bad, not identical.', '',
         '| Rank | Variant | Params | n | TP1% | Gross | Net | NetH1 | NetH2 | GrossH1 | GrossH2 | Syms+ | PASS |',
         '|---|---|---|---|---|---|---|---|---|---|---|---|---|']
    for idx, (nm, a) in enumerate(ranked, 1):
        L.append(f"| {idx} | {nm} | {params.get(nm, {})} | {a.get('n', 0)} | {a.get('tp1Pct')} | {a.get('grossAvgR')} | {a.get('netAvgR')} | {a.get('netH1')} | {a.get('netH2')} | {a.get('grossH1')} | {a.get('grossH2')} | {a.get('symsNetPos')}/11 | {'YES' if is_pass(a) else ''} |")
    L += ['', '## 15m secondary (BTC/ETH/SOL only, 2y)', '']
    for nm in sec_names:
        a = res15[nm]
        L.append(f"- {nm}: n={a.get('n')} gross {a.get('grossAvgR')} net {a.get('netAvgR')} (H1 {a.get('netH1')} / H2 {a.get('netH2')})")
    L += ['', f"Group bests: {bests}", '',
          ('**PASSING (1H): ' + ', '.join(passes) + '**') if passes else '**No variant passes the house rule on 1H.**',
          'V0_CURRENT is the shipped logic incl. swing-50 stop. Anything ranked above it is less-bad in-sample; shipping a non-pass requires the damage-reduction precedent (gross positive both halves) and honest labelling - see ship commit if any.',
          'Notes: HTF via time-keyed 4H aggregation (server chunks sequentially over its 200-bar cache - phase differs slightly, declared). VWAP vote absent on zero-volume Yahoo FX bars (same as live). Pullback: cancel-if-missed checked before fill same-bar (pessimistic). News/spread gates not replayable.', '']
    open(os.path.join(HERE, 'vane-research3-report.md'), 'w').write('\n'.join(L))
    json.dump({'generated': now, 'results1H': res1h, 'results15m': res15, 'params': params, 'groupBests': bests, 'passes': passes},
              open(os.path.join(HERE, 'vane-research3-report.json'), 'w'), indent=1, default=str)
    print('\n'.join(L), flush=True)

if __name__ == '__main__':
    main()
