#!/usr/bin/env python3
"""VANE Phase-3 proof harness (FROZEN rules = shipped v2.3.101, no tuning).

Replays the exact live Vane logic on historical closed bars:
  votes: EMA9/21 spread, SMA50, VWAP(daily UTC reset), MACD hist, RSI14, Stoch14/3
  gates: rawDir |score|>=0.4, 2 consecutive closed bars, |score|>=1.2, >=4 votes agree,
         RSI>75 blocks LONG / RSI<25 blocks SHORT, Lagos session gate, HTF bias (15m->1H, 1H->4H)
         (news gate skipped: no historical news feed - stated in report)
  entry = close of confirming bar; risk R = max(ATR14 simple-mean, entry*floor)
  outcome: TP1=+1R / stop=-1R within expiry bars (15m:32, 1H:24), same bar both -> stop first,
           timeout exits at close. Non-overlapping signals.
  costs: round-trip % per asset subtracted in R (net columns). Gross also reported.

Data: Binance klines REST (crypto 15m ~2y, 1H ~3y), Yahoo chart API (60m ~2y, 15m ~59d SHORT SAMPLE).
Run:  python3 tools/vane-backtest.py   -> writes tools/vane-backtest-report.{json,md}
"""
import bisect, json, math, os, sys, time, urllib.request, urllib.parse
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.environ.get('VANE_BT_CACHE', '/tmp/vane-bt')
os.makedirs(CACHE, exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (Vane research; contact owner)'}

TF_MS = {'15m': 900000, '1H': 3600000}
EXPIRY = {'15m': 32, '1H': 24}
FLOOR = {s: 0.0005 for s in ('BTC', 'ETH', 'SOL')}
FLOOR.update({s: 0.0008 for s in ('EURUSD', 'GBPUSD', 'USDJPY', 'GOLD', 'NVDA', 'AAPL', 'SPX', 'INDEX')})
COST_RT = {'BTC': 0.0020, 'ETH': 0.0020, 'SOL': 0.0020, 'EURUSD': 0.0002, 'GBPUSD': 0.0003,
           'USDJPY': 0.0003, 'GOLD': 0.0003, 'NVDA': 0.0006, 'AAPL': 0.0006, 'SPX': 0.0004, 'INDEX': 0.0004}
HTF_OF = {'15m': '1H', '1H': '4H'}
US_NAMES = ('NVDA', 'AAPL', 'SPX', 'INDEX')

def clamp(v, a, b): return max(a, min(b, v))

# ---------- indicator math (mirrors src/public/vane/indicators.js) ----------
def ema_arr(v, p):
    o = [None] * len(v); k = 2.0 / (p + 1); prev = None; s = 0.0; cnt = 0
    for i, x in enumerate(v):
        if x is None: continue
        if prev is None:
            s += x; cnt += 1
            if cnt == p: prev = s / p; o[i] = prev
        else:
            prev = x * k + prev * (1 - k); o[i] = prev
    return o

def sma_arr(v, p):
    o = [None] * len(v); run = []
    s = 0.0
    for i, x in enumerate(v):
        if x is None: run = []; s = 0.0; continue
        run.append(x); s += x
        if len(run) > p: s -= run.pop(0)
        if len(run) == p: o[i] = s / p
    return o

def rsi_arr(c, p=14):
    o = [None] * len(c)
    if len(c) <= p: return o
    g = l = 0.0
    for i in range(1, p + 1):
        d = c[i] - c[i - 1]
        if d >= 0: g += d
        else: l -= d
    g /= p; l /= p
    o[p] = 100.0 if l == 0 else 100 - 100 / (1 + g / l)
    for i in range(p + 1, len(c)):
        d = c[i] - c[i - 1]
        up = d if d > 0 else 0.0; dn = -d if d < 0 else 0.0
        g = (g * (p - 1) + up) / p; l = (l * (p - 1) + dn) / p
        o[i] = 100.0 if l == 0 else 100 - 100 / (1 + g / l)
    return o

def compute_ind(bars):
    c = [b['c'] for b in bars]
    ema9 = ema_arr(c, 9); ema21 = ema_arr(c, 21); sma50 = sma_arr(c, 50)
    vwap = [None] * len(bars); pv = vv = 0.0; day = None
    for i, b in enumerate(bars):
        d = b['t'] // 86400000
        if d != day: day = d; pv = vv = 0.0
        tp = (b['h'] + b['l'] + b['c']) / 3.0
        pv += tp * (b.get('v') or 0); vv += (b.get('v') or 0)
        vwap[i] = pv / vv if vv else None
    e12 = ema_arr(c, 12); e26 = ema_arr(c, 26)
    macd = [(e12[i] - e26[i]) if (e12[i] is not None and e26[i] is not None) else None for i in range(len(c))]
    signal = ema_arr(macd, 9)
    hist = [(macd[i] - signal[i]) if (macd[i] is not None and signal[i] is not None) else None for i in range(len(c))]
    rsi = rsi_arr(c, 14)
    raw = [None] * len(c)
    for i in range(13, len(c)):
        seg = bars[i - 13:i + 1]
        hh = max(x['h'] for x in seg); ll = min(x['l'] for x in seg)
        raw[i] = 50.0 if hh == ll else 100 * (c[i] - ll) / (hh - ll)
    sk = sma_arr(raw, 3); sd = sma_arr(sk, 3)
    atr = [None] * len(c)
    for i in range(14, len(c)):
        s = 0.0
        for j in range(i - 13, i + 1):
            tr = max(bars[j]['h'] - bars[j]['l'], abs(bars[j]['h'] - bars[j - 1]['c']), abs(bars[j]['l'] - bars[j - 1]['c']))
            s += tr
        atr[i] = s / 14.0
    return {'ema9': ema9, 'ema21': ema21, 'sma50': sma50, 'vwap': vwap, 'hist': hist, 'rsi': rsi, 'sk': sk, 'sd': sd, 'atr': atr}

def tape_vote(ind, bars, i):
    """Mirrors tapeRead() vote math at bar i. Returns (score, bidVotes, totalVotes)."""
    c = bars[i]['c']; score = 0.0; bid = 0; tot = 0
    def vote(pts):
        nonlocal score, bid, tot
        tot += 1
        if pts > 0.05: bid += 1
        score += pts
    e9, e21 = ind['ema9'][i], ind['ema21'][i]
    if e9 is not None and e21 is not None:
        vote(clamp((e9 - e21) / e21 * 100 * 140, -1.2, 1.2))
    s50 = ind['sma50'][i]
    if s50 is not None: vote(clamp((c - s50) / s50 * 100 * 28, -1.1, 1.1))
    vw = ind['vwap'][i]
    if vw is not None: vote(clamp((c - vw) / vw * 100 * 35, -1.2, 1.2))
    hn, hp = ind['hist'][i], ind['hist'][i - 1] if i >= 1 else None
    if hn is not None and hp is not None:
        vote(0.9 if (hn > 0 and hn >= hp) else -0.9 if (hn < 0 and hn <= hp) else 0.45 if hn > 0 else -0.45)
    r = ind['rsi'][i]
    if r is not None:
        pts = 0.7 if 55 <= r <= 72 else -0.7 if 28 <= r <= 45 else 0.3 if r > 75 else -0.3 if r < 25 else 0.0
        vote(pts)
    k, d, kp = ind['sk'][i], ind['sd'][i], ind['sk'][i - 1] if i >= 1 else None
    if k is not None and d is not None and kp is not None:
        vote(0.55 if (k > d and k >= kp) else -0.55 if (k < d and k <= kp) else 0.0)
    return clamp(score, -5, 5), bid, tot

def htf_bias_series(bars):
    """Bias (-2..2) per bar index using THAT bar's close vs EMA21/SMA50 (bar must be closed to count)."""
    ind = compute_ind(bars); out = [0] * len(bars)
    for i, b in enumerate(bars):
        e21, s50 = ind['ema21'][i], ind['sma50'][i]
        if e21 is None: continue
        v = 1 if b['c'] > e21 else -1
        if s50 is not None: v += 1 if b['c'] > s50 else -1
        out[i] = v
    return out

def agg4h(bars):
    out = []; cur = None
    for b in bars:
        key = b['t'] // 14400000
        if cur is None or key != cur['key']:
            cur = {'key': key, 't': b['t'], 'o': b['o'], 'h': b['h'], 'l': b['l'], 'c': b['c'], 'v': b.get('v') or 0}
            out.append(cur)
        else:
            cur['h'] = max(cur['h'], b['h']); cur['l'] = min(cur['l'], b['l']); cur['c'] = b['c']; cur['v'] += b.get('v') or 0
    for b in out: b.pop('key', None)
    return out

def in_session(sym, t_ms):
    m = ((t_ms // 60000) + 60) % 1440  # Lagos = UTC+1
    if sym in US_NAMES: return 930 <= m < 1350
    return 480 <= m < 1320

def scan(bars, sym, tf, htf_bars):
    """Frozen-rule replay. htf_bars must already be the HTF series (1H for 15m; 4H-agg for 1H)."""
    ind = compute_ind(bars)
    hb = htf_bias_series(htf_bars); hstarts = [b['t'] for b in htf_bars]
    htf_ms = TF_MS[HTF_OF[tf]] if HTF_OF[tf] in TF_MS else 14400000
    tf_ms = TF_MS[tf]; exp = EXPIRY[tf]; floor = FLOOR.get(sym, 0.0008)
    trades = []; streak = 0; raw_dir = ''; cooldown = -1
    n = len(bars)
    start = next((i for i in range(n) if ind['sma50'][i] is not None and ind['rsi'][i] is not None and ind['atr'][i] is not None), n)
    for i in range(start, n - 1):
        score, bidv, totv = tape_vote(ind, bars, i)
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
        if not in_session(sym, t_close): continue
        hi = bisect.bisect_right(hstarts, t_close - htf_ms) - 1
        if hi < 55: continue
        hbias = hb[hi]
        if rd == 'LONG' and not (hbias > 0): continue
        if rd == 'SHORT' and not (hbias < 0): continue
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
            outcome = clamp((bars[obar]['c'] - entry) * sgn / risk, -1.0, 1.0)
        cost_r = entry * COST_RT.get(sym, 0.0005) / risk
        trades.append({'t': bars[i]['t'], 'dir': rd, 'entry': entry, 'risk': risk,
                       'grossR': round(outcome, 4), 'netR': round(outcome - cost_r, 4),
                       'costR': round(cost_r, 4), 'bars': obar - i,
                       'tp1': outcome == 1.0 and obar > i and ((bars[obar]['h'] >= tp1) if sgn > 0 else (bars[obar]['l'] <= tp1))})
        cooldown = obar
    return trades

# ---------- data ----------
def http_json(url, tries=3):
    for a in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=30) as r: return json.load(r)
        except Exception as e:
            if a == tries - 1: raise
            time.sleep(2 * (a + 1))

def cache_path(name): return os.path.join(CACHE, name)

def binance_bars(sym, tf, days):
    name = f'bin-{sym}-{tf}-{days}d.json'; cp = cache_path(name)
    if os.path.exists(cp):
        with open(cp) as f: return json.load(f), f'cache {name}'
    bsym = {'BTC': 'BTCUSDT', 'ETH': 'ETHUSDT', 'SOL': 'SOLUSDT'}[sym]
    iv = '15m' if tf == '15m' else '1h'
    end = int(time.time() * 1000); start = end - days * 86400000
    out = []; cur = start
    hosts = ['https://api.binance.com', 'https://data-api.binance.vision']
    while cur < end:
        url = f'{hosts[0]}/api/v3/klines?symbol={bsym}&interval={iv}&startTime={cur}&endTime={end}&limit=1000'
        try: rows = http_json(url)
        except Exception:
            url = f'{hosts[1]}/api/v3/klines?symbol={bsym}&interval={iv}&startTime={cur}&endTime={end}&limit=1000'
            rows = http_json(url)
        if not rows: break
        for r in rows: out.append({'t': int(r[0]), 'o': float(r[1]), 'h': float(r[2]), 'l': float(r[3]), 'c': float(r[4]), 'v': float(r[5])})
        cur = int(rows[-1][0]) + 1
        if len(rows) < 1000: break
        time.sleep(0.15)
    with open(cp, 'w') as f: json.dump(out, f)
    return out, f'Binance {bsym} {iv} {days}d'

YAHOO = {'EURUSD': 'EURUSD=X', 'GBPUSD': 'GBPUSD=X', 'USDJPY': 'USDJPY=X', 'GOLD': 'GC=F',
         'NVDA': 'NVDA', 'AAPL': 'AAPL', 'SPX': '^GSPC', 'INDEX': '^NDX'}

def yahoo_bars(sym, tf, days):
    name = f'yah-{sym}-{tf}-{days}d.json'; cp = cache_path(name)
    if os.path.exists(cp):
        with open(cp) as f: return json.load(f), f'cache {name}'
    iv = '15m' if tf == '15m' else '60m'
    end = int(time.time()); start = end - days * 86400
    q = urllib.parse.quote(YAHOO[sym], safe='')
    url = f'https://query1.finance.yahoo.com/v8/finance/chart/{q}?period1={start}&period2={end}&interval={iv}&includePrePost=false'
    d = http_json(url)
    res = d['chart']['result'][0]; ts = res['timestamp']; quo = res['indicators']['quote'][0]
    out = []
    for i, t in enumerate(ts):
        if quo['close'][i] is None: continue
        out.append({'t': int(t) * 1000, 'o': float(quo['open'][i] or quo['close'][i]), 'h': float(quo['high'][i] or quo['close'][i]),
                    'l': float(quo['low'][i] or quo['close'][i]), 'c': float(quo['close'][i]), 'v': float(quo['volume'][i] or 0)})
    with open(cp, 'w') as f: json.dump(out, f)
    return out, f'Yahoo {YAHOO[sym]} {iv} {days}d'

def stats(trades):
    if not trades: return {'n': 0}
    n = len(trades); tp = sum(1 for t in trades if t['grossR'] >= 1.0)
    g = [t['grossR'] for t in trades]; nt = [t['netR'] for t in trades]
    h = n // 2
    def agg(x): return {'n': len(x), 'avgR': round(sum(x) / len(x), 4) if x else None, 'sumR': round(sum(x), 2) if x else None}
    return {'n': n, 'tp1HitPct': round(100 * tp / n, 1), 'gross': agg(g), 'net': agg(nt),
            'half1Net': agg(nt[:h]) if h else agg(nt), 'half2Net': agg(nt[h:]) if h else agg([]),
            'avgCostR': round(sum(t['costR'] for t in trades) / n, 4)}

def main():
    now = datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')
    plan = []
    for s in ('BTC', 'ETH', 'SOL'):
        plan.append((s, '15m', lambda s=s: binance_bars(s, '15m', 730), lambda s=s: binance_bars(s, '1H', 1095)))
        plan.append((s, '1H', lambda s=s: binance_bars(s, '1H', 1095), None))
    for s in YAHOO:
        plan.append((s, '1H', lambda s=s: yahoo_bars(s, '1H', 729), None))
        plan.append((s, '15m', lambda s=s: yahoo_bars(s, '15m', 59), lambda s=s: yahoo_bars(s, '1H', 729)))
    results = {}; all_trades = []
    for sym, tf, fmain, fhtf in plan:
        key = f'{sym} {tf}'
        try:
            bars, src = fmain()
            if tf == '15m':
                if fhtf: hbars, hsrc = fhtf()
                else: hbars, hsrc = binance_bars(sym, '1H', 1095)
                htf = hbars
            else:
                one_h = bars
                htf = agg4h(one_h); hsrc = f'{src} aggregated to 4H'
            trades = scan(bars, sym, tf, htf)
            # drop the still-forming final bar effect: scan uses closed bars only by construction (i <= n-2)
            st = stats(trades); st['bars'] = len(bars); st['source'] = src; st['htfSource'] = hsrc
            st['from'] = datetime.fromtimestamp(bars[0]['t'] / 1000, timezone.utc).strftime('%Y-%m-%d') if bars else None
            st['to'] = datetime.fromtimestamp(bars[-1]['t'] / 1000, timezone.utc).strftime('%Y-%m-%d') if bars else None
            results[key] = st; all_trades += [(key, t) for t in trades]
            print(f"{key}: bars={len(bars)} n={st.get('n')} tp1={st.get('tp1HitPct')} netAvg={st.get('net',{}).get('avgR')} netSum={st.get('net',{}).get('sumR')}", flush=True)
        except Exception as e:
            results[key] = {'error': f'{type(e).__name__}: {e}'}
            print(f'{key}: FAILED {e}', flush=True)
    agg = stats([t for _, t in all_trades])
    agg15 = stats([t for k, t in all_trades if k.endswith(' 15m')])
    agg1h = stats([t for k, t in all_trades if k.endswith(' 1H')])
    rep = {'generated': now, 'rules': 'FROZEN v2.3.101 live logic; news gate skipped (no historical feed)',
           'costsRoundTripPct': COST_RT, 'aggregate': agg, 'aggregate15m': agg15, 'aggregate1H': agg1h, 'results': results}
    with open(os.path.join(HERE, 'vane-backtest-report.json'), 'w') as f: json.dump(rep, f, indent=1)
    L = [f'# VANE backtest report — {now}', '', 'Frozen rules = shipped v2.3.101 live logic replayed on closed bars.',
         'News gate skipped (no historical news feed). Costs subtracted per asset (round-trip %). Same-bar TP+stop = stop first. 15m Yahoo rows are SHORT SAMPLES (~59d).', '']
    L.append(f"AGGREGATE all: n={agg.get('n')} TP1hit={agg.get('tp1HitPct')}% grossAvgR={agg.get('gross',{}).get('avgR')} netAvgR={agg.get('net',{}).get('avgR')} netSumR={agg.get('net',{}).get('sumR')}")
    L.append(f"AGGREGATE 15m only: n={agg15.get('n')} netAvgR={agg15.get('net',{}).get('avgR')} netSumR={agg15.get('net',{}).get('sumR')} | 1H only: n={agg1h.get('n')} netAvgR={agg1h.get('net',{}).get('avgR')} netSumR={agg1h.get('net',{}).get('sumR')}")
    L.append('')
    L.append('| Symbol TF | Bars | From | n signals | TP1 hit% | Gross avgR | Net avgR | Net sumR | Half1 net avgR | Half2 net avgR | Avg costR |')
    L.append('|---|---|---|---|---|---|---|---|---|---|---|')
    for k in sorted(results):
        r = results[k]
        if 'error' in r: L.append(f'| {k} | DATA FAILED: {r["error"]} | | | | | | | | | |'); continue
        L.append(f"| {k} | {r['bars']} | {r['from']} | {r['n']} | {r.get('tp1HitPct')} | {r.get('gross',{}).get('avgR')} | {r.get('net',{}).get('avgR')} | {r.get('net',{}).get('sumR')} | {r.get('half1Net',{}).get('avgR')} | {r.get('half2Net',{}).get('avgR')} | {r.get('avgCostR')} |")
    L.append('')
    L.append('Reading: an edge claim needs netAvgR > 0 in BOTH chronological halves across the long-sample rows after costs.')
    L.append('Anything less = still unproven. Forward journal (tools/vane-forward.py) is the live proof path.')
    with open(os.path.join(HERE, 'vane-backtest-report.md'), 'w') as f: f.write('\n'.join(L) + '\n')
    print('\n'.join(L))

if __name__ == '__main__':
    main()
