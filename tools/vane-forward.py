#!/usr/bin/env python3
"""VANE forward tracker - the live proof path (Phase 3).

Each run: (1) resolves open journal entries against fresh candles from the running
app (stop-first tie, expiry = close of last expiry bar), (2) checks every symbol/TF
for a NEW frozen-rule signal on the last CLOSED bar and journals it once.

Usage:  VANE_BASE=http://127.0.0.1:3200 python3 tools/vane-forward.py
(the mirror needs no auth; the live Railway app needs owner cookies - pass via env
VANE_COOKIE=sfx_own=...; sfx_odev=... if pointing at live.)
Journal: tools/vane-forward-journal.jsonl  (one JSON object per event/signal)
NOTE: a tracker only proves anything if run continuously - schedule it (cron/owner
machine) every few minutes; a one-off run just seeds the journal.
"""
import importlib.util, json, os, sys, time, urllib.request
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('vanebt', os.path.join(HERE, 'vane-backtest.py'))
bt = importlib.util.module_from_spec(spec); spec.loader.exec_module(bt)

BASE = os.environ.get('VANE_BASE', 'http://127.0.0.1:3200').rstrip('/')
JOURNAL = os.path.join(HERE, 'vane-forward-journal.jsonl')
SYMBOLS = ['BTC', 'ETH', 'SOL', 'NVDA', 'AAPL', 'SPX', 'GOLD', 'EURUSD', 'GBPUSD', 'USDJPY', 'INDEX']
TFS = ['15m', '1H']
COOKIE = os.environ.get('VANE_COOKIE', '')

def fetch_candles(sym, tf):
    url = f'{BASE}/api/vane/candles?symbol={sym}&tf={tf}'
    req = urllib.request.Request(url, headers=dict(bt.UA, **({'Cookie': COOKIE} if COOKIE else {}), ))
    with urllib.request.urlopen(req, timeout=30) as r: d = json.load(r)
    out = []
    for x in d.get('candles', []):
        g = lambda *ks: next((x[k] for k in ks if k in x and x[k] is not None), None)
        t = g('t', 'time', 'ts'); c = g('c', 'close')
        if t is None or c is None: continue
        if t < 1e11: t = int(t * 1000)
        out.append({'t': int(t), 'o': float(g('o', 'open') or c), 'h': float(g('h', 'high') or c),
                    'l': float(g('l', 'low') or c), 'c': float(c), 'v': float(g('v', 'volume') or 0)})
    out.sort(key=lambda b: b['t'])
    return out

def load_journal():
    rows = []
    if os.path.exists(JOURNAL):
        with open(JOURNAL) as f:
            for line in f:
                line = line.strip()
                if line: rows.append(json.loads(line))
    return rows

def append(row):
    with open(JOURNAL, 'a') as f: f.write(json.dumps(row) + '\n')

def run_once():
    now_iso = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    rows = load_journal()
    open_entries = {}
    for r in rows:
        if r.get('event') == 'OPEN': open_entries[r['id']] = r
        elif r.get('event') == 'RESOLVED': open_entries.pop(r['id'], None)
    # 1) resolve opens
    for eid, e in list(open_entries.items()):
        try:
            bars = fetch_candles(e['symbol'], e['tf'])
        except Exception as ex:
            print(f"resolve {eid}: fetch failed {ex}"); continue
        tf_ms = bt.TF_MS[e['tf']]; exp = bt.EXPIRY[e['tf']]
        sgn = 1 if e['dir'] == 'LONG' else -1
        stop, tp1 = e['stop'], e['tp1']
        after = [b for b in bars if b['t'] > e['entryT']]
        outcome = None; obar = None
        for j, b in enumerate(after[:exp]):
            hit_stop = b['l'] <= stop if sgn > 0 else b['h'] >= stop
            hit_tp = b['h'] >= tp1 if sgn > 0 else b['l'] <= tp1
            if hit_stop: outcome, obar = -1.0, j; break
            if hit_tp: outcome, obar = 1.0, j; break
        if outcome is None:
            if len(after) >= exp:
                b = after[exp - 1]
                outcome = bt.clamp((b['c'] - e['entry']) * sgn / e['risk'], -1.0, 1.0); obar = exp - 1
            else:
                continue  # still running
        net = round(outcome - e['costR'], 4)
        append({'event': 'RESOLVED', 'id': eid, 'at': now_iso, 'outcomeR': outcome, 'netR': net, 'bars': (obar + 1) if obar is not None else None})
        print(f"RESOLVED {eid} {e['symbol']} {e['tf']} {e['dir']} grossR={outcome} netR={net}")
    # 2) look for fresh signals on last closed bar
    seen = {r['id'] for r in rows if r.get('event') == 'OPEN'}
    new = 0
    for sym in SYMBOLS:
        for tf in TFS:
            try:
                bars = fetch_candles(sym, tf)
                if len(bars) < 120: continue
                closed = bars[:-1] if len(bars) > 1 else bars  # last array bar = forming
                if tf == '15m':
                    htf = fetch_candles(sym, '1H')
                else:
                    htf = bt.agg4h(fetch_candles(sym, '1H'))
                if len(htf) < 60 or len(closed) < 120: continue
                # direct last-closed-bar gate check (mirrors live computeLevels; live app has no cooldown)
                ind = bt.compute_ind(closed); i = len(closed) - 1
                score, bidv, totv = bt.tape_vote(ind, closed, i)
                pscore, _, _ = bt.tape_vote(ind, closed, i - 1)
                rd = 'LONG' if score >= 0.4 else 'SHORT' if score <= -0.4 else ''
                prd = 'LONG' if pscore >= 0.4 else 'SHORT' if pscore <= -0.4 else ''
                if not rd or rd != prd: continue  # needs 2 closed bars the same way
                agree = bidv if rd == 'LONG' else totv - bidv
                if abs(score) < 1.2 or agree < 4: continue
                rv = ind['rsi'][i]
                if rd == 'LONG' and rv is not None and rv > 75: continue
                if rd == 'SHORT' and rv is not None and rv < 25: continue
                t_close = closed[i]['t'] + bt.TF_MS[tf]
                if not bt.in_session(sym, t_close): continue
                hb = bt.htf_bias_series(htf); hs = [b['t'] for b in htf]
                htf_ms = bt.TF_MS[bt.HTF_OF[tf]] if bt.HTF_OF[tf] in bt.TF_MS else 14400000
                hi = bt.bisect.bisect_right(hs, t_close - htf_ms) - 1
                if hi < 55: continue
                if rd == 'LONG' and not (hb[hi] > 0): continue
                if rd == 'SHORT' and not (hb[hi] < 0): continue
                entry0 = closed[i]['c']; risk0 = max(ind['atr'][i], entry0 * bt.FLOOR.get(sym, 0.0008))
                last = {'t': closed[i]['t'], 'dir': rd, 'entry': entry0, 'risk': risk0,
                        'costR': entry0 * bt.COST_RT.get(sym, 0.0005) / risk0}
                sgn = 1 if last['dir'] == 'LONG' else -1
                eid = f"{sym}-{tf}-{last['t']}-{last['dir']}"
                if eid in seen: continue
                e = {'event': 'OPEN', 'id': eid, 'at': now_iso, 'symbol': sym, 'tf': tf, 'dir': last['dir'],
                     'entryT': last['t'], 'entry': last['entry'], 'risk': last['risk'],
                     'stop': last['entry'] - sgn * last['risk'], 'tp1': last['entry'] + sgn * last['risk'],
                     'costR': last['costR'], 'expiresAt': last['t'] + bt.TF_MS[tf] + bt.EXPIRY[tf] * bt.TF_MS[tf]}
                append(e); seen.add(eid); new += 1
                print(f"OPEN {eid} entry={last['entry']} risk={last['risk']:.4f}")
            except Exception as ex:
                print(f"{sym} {tf}: skipped ({ex})")
    print(f"forward run done {now_iso}: {new} new signal(s); journal={JOURNAL}")

if __name__ == '__main__':
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument('--loop', type=int, default=0, help='seconds between runs (0 = run once)')
    ap.add_argument('--cycles', type=int, default=0, help='stop after N cycles (0 = forever while looping)')
    a = ap.parse_args()
    n = 0
    while True:
        run_once(); n += 1
        if not a.loop or (a.cycles and n >= a.cycles): break
        time.sleep(a.loop)
