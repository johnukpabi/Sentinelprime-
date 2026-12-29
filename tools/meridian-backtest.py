#!/usr/bin/env python3
"""MERIDIAN DESK (sentinelprime3 /s3/) proof harness - FROZEN logic as shipped in Prime v2.3.108.

Replays the desk's own book logic (s3/src/lib/desk/engine.ts snapshotOf on the 5m base series
+ planFrom + store.ts progress() management) on historical closed 5m bars, no tuning:
  - Wilder ATR14 + Supertrend(14, x3) on 5m -> trend dir
  - HTF: 5m resampled x48 (=4H chunks from series start), Supertrend(10, x3); partial forming
    4H bar computed incrementally from the last closed 4H state (exact vs engine's resample)
  - Heikin-Ashi read: last 2 HA bars strong (body>=50% range, adverse wick<=45% body), streak cap 8
  - orderFlow: last 12 bars close-location, volume-weighted where v>0 else equal-weight
    (crypto = real Binance volume, original design; Prime FX feeds carry v=0 -> v2.3.108 fallback)
  - decideCall exact (WITH-TREND / COUNTER-TREND / STAND ASIDE)
  - planFrom exact: entry=signal-bar close, dist=max(1.5*ATR, 0.85*|entry-supertrend|), TPs at 1R/2R/3R
  - Management exact-ish (bar-level): initial stop checked FIRST each bar (desk progress() stop-first),
    then TP legs (thirds), TP1 moves stop to break-even; same-bar return to entry after TP1 scratches
    the remainder at BE. Horizon 288 bars (24h) then exit at close (desk live has no timeout - stated).
    Non-overlapping per symbol (desk: one working position per symbol). Price rounding to digits ignored.
Costs: round-trip % of entry subtracted in R per trade (crypto 0.20% taker spot; FX per-major spread map).

Data: Binance spot 5m klines (crypto, ~2y long sample), Yahoo 5m 60d (FX, SHORT SAMPLE only).
Run:  python3 tools/meridian-backtest.py   -> writes tools/meridian-backtest-report.{json,md}
"""
import json, math, os, sys, time, urllib.request, urllib.parse
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.environ.get('MERIDIAN_BT_CACHE', '/tmp/meridian-bt')
os.makedirs(CACHE, exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (Meridian research; contact owner)'}

CRYPTO = [('BTCUSD', 'BTCUSDT'), ('ETHUSD', 'ETHUSDT'), ('SOLUSD', 'SOLUSDT'), ('XRPUSD', 'XRPUSDT'),
          ('BNBUSD', 'BNBUSDT'), ('ADAUSD', 'ADAUSDT'), ('DOGEUSD', 'DOGEUSDT'), ('AVAXUSD', 'AVAXUSDT'),
          ('LINKUSD', 'LINKUSDT'), ('LTCUSD', 'LTCUSDT'), ('DOTUSD', 'DOTUSDT'), ('ATOMUSD', 'ATOMUSDT')]
FX = ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCHF', 'USDCAD', 'NZDUSD']
COST_CRYPTO = 0.0020
COST_FX = {'EURUSD': 0.0002, 'GBPUSD': 0.0003, 'USDJPY': 0.0003, 'AUDUSD': 0.0003,
           'USDCHF': 0.0004, 'USDCAD': 0.0004, 'NZDUSD': 0.0004}
HORIZON = 288
WARMUP = 500
DAY_MS = 86400000

def http_get(url):
    req = urllib.request.Request(url, headers=UA)
    return json.loads(urllib.request.urlopen(req, timeout=60).read())

def fetch_binance(pair, days=730):
    fn = os.path.join(CACHE, f'bin-{pair}-5m-{days}d.json')
    if os.path.exists(fn):
        return [tuple(r) for r in json.load(open(fn))]
    now_ms = int(time.time() * 1000)
    start = now_ms - days * DAY_MS
    rows = []
    while start < now_ms:
        url = f'https://data-api.binance.vision/api/v3/klines?symbol={pair}&interval=5m&startTime={start}&endTime={now_ms}&limit=1000'
        for attempt in range(4):
            try:
                data = http_get(url); break
            except Exception as e:
                if attempt == 3: raise
                time.sleep(2 * (attempt + 1))
        if not data: break
        for r in data:
            rows.append((int(r[0]), float(r[1]), float(r[2]), float(r[3]), float(r[4]), float(r[5])))
        start = int(data[-1][0]) + 300000
        if len(data) < 1000: break
    json.dump(rows, open(fn, 'w'))
    return rows

def fetch_yahoo(sym):
    fn = os.path.join(CACHE, f'yah-{sym}-5m-60d.json')
    if os.path.exists(fn):
        return [tuple(r) for r in json.load(open(fn))]
    url = 'https://query1.finance.yahoo.com/v8/finance/chart/' + urllib.parse.quote(sym + '=X') + '?interval=5m&range=60d'
    d = http_get(url)
    res = d['chart']['result'][0]
    ts = res['timestamp']; q = res['indicators']['quote'][0]
    rows = []
    for i, t in enumerate(ts):
        o, h, l, c = q['open'][i], q['high'][i], q['low'][i], q['close'][i]
        if None in (o, h, l, c): continue
        rows.append((int(t) * 1000, float(o), float(h), float(l), float(c), 0.0))
    json.dump(rows, open(fn, 'w'))
    return rows

# ---------- indicator math (mirrors engine.ts exactly) ----------
def wilder_atr(h, l, c, period):
    n = len(c); tr = [0.0] * n; atr = [math.nan] * n
    for i in range(n):
        if i == 0: tr[i] = h[i] - l[i]
        else:
            pc = c[i - 1]
            tr[i] = max(h[i] - l[i], abs(h[i] - pc), abs(l[i] - pc))
    if n < period: return atr
    atr[period - 1] = sum(tr[:period]) / period
    for i in range(period, n):
        atr[i] = (atr[i - 1] * (period - 1) + tr[i]) / period
    return atr

def supertrend_arrays(h, l, c, period, mult):
    """Returns (line, dir, upper, lower, atr) - exact engine.ts supertrend()."""
    n = len(c); atr = wilder_atr(h, l, c, period)
    line = [math.nan] * n; dirs = [0] * n; upper = [math.nan] * n; lower = [math.nan] * n
    prevU = prevL = math.nan; prevDir = 0
    for i in range(n):
        a = atr[i]
        if math.isnan(a): continue
        hl2 = (h[i] + l[i]) / 2
        bu = hl2 + mult * a; bl = hl2 - mult * a
        prevClose = c[i - 1] if i > 0 else c[i]
        if not math.isnan(prevU) and not math.isnan(prevL):
            bu = bu if (bu < prevU or prevClose > prevU) else prevU
            bl = bl if (bl > prevL or prevClose < prevL) else prevL
        if prevDir == 1: d = -1 if c[i] < bl else 1
        elif prevDir == -1: d = 1 if c[i] > bu else -1
        else: d = 1 if c[i] >= hl2 else -1
        upper[i] = bu; lower[i] = bl; dirs[i] = d
        line[i] = bl if d == 1 else bu
        prevU, prevL, prevDir = bu, bl, d
    return line, dirs, upper, lower, atr

def decide_call(htf_bull, trend, ha_bull, ha_bear, streak, flow):
    if not htf_bull and trend == 1 and ha_bull and flow > 0.05: return 'COUNTER-TREND BUY'
    if htf_bull and trend == -1 and ha_bear and flow < -0.05: return 'COUNTER-TREND SELL'
    if htf_bull and trend == 1 and (ha_bull or streak >= 2) and flow > 0: return 'WITH-TREND BUY'
    if not htf_bull and trend == -1 and (ha_bear or streak <= -2) and flow < 0: return 'WITH-TREND SELL'
    if htf_bull and trend == 1 and flow > 0.08: return 'WITH-TREND BUY'
    if not htf_bull and trend == -1 and flow < -0.08: return 'WITH-TREND SELL'
    return 'STAND ASIDE'

def replay(sym, bars, cost_pct):
    n = len(bars)
    if n < WARMUP + 1000: return [], n
    t = [b[0] for b in bars]; o = [b[1] for b in bars]; h = [b[2] for b in bars]
    l = [b[3] for b in bars]; c = [b[4] for b in bars]; v = [b[5] for b in bars]
    st_line, st_dir, _u, _l, atr = supertrend_arrays(h, l, c, 14, 3.0)
    # Heikin-Ashi arrays + streak (running, cap 8 - exact vs readHa backward count)
    hao = [0.0] * n; hac = [0.0] * n; hah = [0.0] * n; hal = [0.0] * n; streak = [0] * n
    s = 0
    for i in range(n):
        cc = (o[i] + h[i] + l[i] + c[i]) / 4
        oo = (hao[i - 1] + hac[i - 1]) / 2 if i > 0 else (o[i] + c[i]) / 2
        hao[i] = oo; hac[i] = cc; hah[i] = max(h[i], oo, cc); hal[i] = min(l[i], oo, cc)
        body = cc - oo
        if body > 0: s = min(s + 1, 8) if s > 0 else 1
        elif body < 0: s = max(s - 1, -8) if s < 0 else -1
        else: s = 0
        streak[i] = s
    def strong_ha(i, d):
        body = hac[i] - hao[i]
        if d == 1 and body <= 0: return False
        if d == -1 and body >= 0: return False
        rng = (hah[i] - hal[i]) or 1e-12
        adverse = (min(hao[i], hac[i]) - hal[i]) if d == 1 else (hah[i] - max(hao[i], hac[i]))
        return abs(body) / rng >= 0.5 and adverse <= abs(body) * 0.45
    # HTF closed 4H bars (factor 48 chunks from series start) + closed-state supertrend(10,3)
    nh4 = (n + 47) // 48
    h4h = []; h4l = []; h4c = []
    for k in range(nh4):
        seg = slice(k * 48, min((k + 1) * 48, n))
        h4h.append(max(h[seg])); h4l.append(min(l[seg])); h4c.append(c[min((k + 1) * 48, n) - 1])
    _hl, _hd, h4up, h4lo, h4atr = supertrend_arrays(h4h, h4l, h4c, 10, 3.0)
    htf_dir = [0] * n
    for k in range(nh4):
        lo_i = k * 48; hi_i = min((k + 1) * 48, n)
        if k < 10:  # before ATR seed: engine dir all-zero here in practice; fallback -1 (bearish)
            for i in range(lo_i, hi_i): htf_dir[i] = -1
            continue
        atr_prev = h4atr[k - 1]; up_prev = h4up[k - 1]; lo_prev = h4lo[k - 1]
        dir_prev = _hd[k - 1]; prev_close = h4c[k - 1]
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
    trades = []
    next_allowed = WARMUP
    i = WARMUP
    while i < n - 1:
        if i < next_allowed:
            i += 1; continue
        a = atr[i]
        if math.isnan(a) or a <= 0 or math.isnan(st_line[i]):
            i += 1; continue
        trend = 1 if st_dir[i] >= 0 else -1
        ha_bull = strong_ha(i, 1) and strong_ha(i - 1, 1)
        ha_bear = strong_ha(i, -1) and strong_ha(i - 1, -1)
        buy = sell = 0.0
        for j in range(max(0, i - 11), i + 1):
            rng = (h[j] - l[j]) or 1e-12
            loc = (c[j] - l[j]) / rng
            loc = 0.0 if loc < 0 else (1.0 if loc > 1 else loc)
            w = v[j] if v[j] > 0 else 1.0
            buy += w * loc; sell += w * (1 - loc)
        flow = (buy - sell) / (buy + sell or 1.0)
        call = decide_call(htf_dir[i] >= 0, trend, ha_bull, ha_bear, streak[i], flow)
        if call == 'STAND ASIDE':
            i += 1; continue
        dirn = 1 if call.endswith('BUY') else -1
        entry = c[i]
        dist = max(1.5 * a, 0.85 * abs(entry - st_line[i]))
        if dist <= 0:
            i += 1; continue
        stop = entry - dirn * dist
        tps = [entry + dirn * dist, entry + 2 * dirn * dist, entry + 3 * dirn * dist]
        hit = [False, False, False]
        realized = 0.0; remaining = 1.0; be = False; outcome = 'TIMEOUT'
        exit_i = min(n - 1, i + HORIZON)
        j = i
        while j < exit_i:
            j += 1
            hj, lj = h[j], l[j]
            if (dirn > 0 and lj <= stop) or (dirn < 0 and hj >= stop):
                realized += remaining * ((stop - entry) * dirn / dist)
                remaining = 0.0; outcome = 'BE' if be else 'STOP'; exit_i = j; break
            tp1_this = False
            for kk in range(3):
                if not hit[kk] and ((dirn > 0 and hj >= tps[kk]) or (dirn < 0 and lj <= tps[kk])):
                    hit[kk] = True
                    realized += (1.0 / 3.0) * ((tps[kk] - entry) * dirn / dist)
                    remaining -= 1.0 / 3.0
                    if kk == 0: be = True; stop = entry; tp1_this = True
            if remaining <= 1e-9:
                outcome = 'TP3'; exit_i = j; break
            if tp1_this and ((dirn > 0 and lj <= entry) or (dirn < 0 and hj >= entry)):
                remaining = 0.0; outcome = 'BE'; exit_i = j; break
        if remaining > 1e-9:
            realized += remaining * ((c[exit_i] - entry) * dirn / dist)
            outcome = 'TIMEOUT'
        cost_r = entry * cost_pct / dist
        trades.append({'sym': sym, 't': t[i], 'call': call, 'side': 'buy' if dirn > 0 else 'sell',
                       'entry': entry, 'dist': dist, 'grossR': round(realized, 4),
                       'netR': round(realized - cost_r, 4), 'costR': round(cost_r, 4),
                       'outcome': outcome, 'tp1': hit[0], 'tp3': hit[2], 'bars': exit_i - i})
        next_allowed = exit_i + 1
        i = exit_i + 1
    return trades, n

def agg(trades):
    n = len(trades)
    if not n: return {'n': 0}
    outs = {}
    for tr in trades: outs[tr['outcome']] = outs.get(tr['outcome'], 0) + 1
    def stats(ts):
        if not ts: return {'n': 0}
        return {'n': len(ts), 'tp1HitPct': round(100.0 * sum(1 for x in ts if x['tp1']) / len(ts), 1),
                'grossAvgR': round(sum(x['grossR'] for x in ts) / len(ts), 4),
                'netAvgR': round(sum(x['netR'] for x in ts) / len(ts), 4),
                'netSumR': round(sum(x['netR'] for x in ts), 2),
                'avgCostR': round(sum(x['costR'] for x in ts) / len(ts), 4)}
    srt = sorted(trades, key=lambda x: x['t'])
    mid = len(srt) // 2
    return {'n': n, 'tp1HitPct': round(100.0 * sum(1 for x in trades if x['tp1']) / n, 1),
            'tp3Pct': round(100.0 * sum(1 for x in trades if x['tp3']) / n, 1),
            'grossAvgR': round(sum(x['grossR'] for x in trades) / n, 4),
            'netAvgR': round(sum(x['netR'] for x in trades) / n, 4),
            'netSumR': round(sum(x['netR'] for x in trades), 2),
            'avgCostR': round(sum(x['costR'] for x in trades) / n, 4),
            'outcomes': outs, 'half1Net': stats(srt[:mid]), 'half2Net': stats(srt[mid:])}

def fmt_date(ms):
    return datetime.fromtimestamp(ms / 1000, timezone.utc).strftime('%Y-%m-%d') if ms else '-'

def main():
    now = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    results = {}; crypto_trades = []; fx_trades = []
    for sym, pair in CRYPTO:
        bars = fetch_binance(pair)
        print(f'{sym}: {len(bars)} bars {fmt_date(bars[0][0])}..{fmt_date(bars[-1][0])}', flush=True)
        tr, nb = replay(sym, bars, COST_CRYPTO)
        results[sym] = {'bars': nb, 'from': fmt_date(bars[0][0]), 'to': fmt_date(bars[-1][0]), 'agg': agg(tr)}
        crypto_trades += tr
        print(f'  -> n={len(tr)} netAvgR={results[sym]["agg"].get("netAvgR")}', flush=True)
    for sym in FX:
        try:
            bars = fetch_yahoo(sym)
        except Exception as e:
            print(f'{sym}: Yahoo fetch failed: {e}', flush=True); continue
        print(f'{sym} (FX short): {len(bars)} bars {fmt_date(bars[0][0])}..{fmt_date(bars[-1][0])}', flush=True)
        tr, nb = replay(sym, bars, COST_FX.get(sym, 0.0003))
        results[sym] = {'bars': nb, 'from': fmt_date(bars[0][0]), 'to': fmt_date(bars[-1][0]),
                        'agg': agg(tr), 'note': 'SHORT SAMPLE ~60d; equal-weight flow (Prime FX v=0 path)'}
        fx_trades += tr
    all_trades = crypto_trades + fx_trades
    rep = {'generated': now,
           'rules': 'FROZEN desk logic (v2.3.108): snapshotOf 5m + planFrom + progress management; horizon 288 bars (24h); same-bar stop-first, TP legs thirds, TP1->BE; cost round-trip % subtracted in R',
           'costsRoundTripPct': {'crypto': COST_CRYPTO, **COST_FX},
           'aggregateCrypto': agg(crypto_trades), 'aggregateFXshort': agg(fx_trades),
           'cryptoWithTrend': agg([x for x in crypto_trades if x['call'].startswith('WITH')]),
           'cryptoCounterTrend': agg([x for x in crypto_trades if x['call'].startswith('COUNTER')]),
           'cryptoBuy': agg([x for x in crypto_trades if x['side'] == 'buy']),
           'cryptoSell': agg([x for x in crypto_trades if x['side'] == 'sell']),
           'results': results}
    json.dump(rep, open(os.path.join(HERE, 'meridian-backtest-report.json'), 'w'), indent=1, default=str)
    ac = rep['aggregateCrypto']; afx = rep['aggregateFXshort']
    h1 = ac.get('half1Net', {}).get('netAvgR'); h2 = ac.get('half2Net', {}).get('netAvgR')
    verdict_pass = (h1 is not None and h2 is not None and h1 > 0 and h2 > 0 and ac.get('netAvgR', -9) > 0)
    L = ['# Meridian Desk (sentinelprime3 /s3/) - frozen proof replay', '',
         f'Generated {now}. Rules frozen = shipped desk logic, no tuning. Entry at signal-bar close (5m book).',
         'Management: thirds at TP1/TP2/TP3 (1R/2R/3R), stop-first same-bar, TP1 -> stop to break-even,',
         '24h horizon exit at close (desk live has no timeout). Non-overlapping per symbol. Costs subtracted in R.',
         'Crypto: Binance spot 5m ~2y, real volume in orderFlow (as designed). FX: Yahoo 5m ~60d SHORT SAMPLE,',
         'equal-weight flow = the shipped Prime FX path (FX feeds carry v=0). Price rounding ignored.', '',
         '## Aggregates', '',
         f"- Crypto (primary, long sample): n={ac.get('n')} TP1hit {ac.get('tp1HitPct')}% TP3 {ac.get('tp3Pct')}% "
         f"grossAvgR {ac.get('grossAvgR')} **netAvgR {ac.get('netAvgR')}** netSumR {ac.get('netSumR')} avgCostR {ac.get('avgCostR')} outcomes {ac.get('outcomes')}",
         f"  halves (chronological): H1 net {h1} (n={ac.get('half1Net',{}).get('n')}) · H2 net {h2} (n={ac.get('half2Net',{}).get('n')})",
         f"- FX (short sample only): n={afx.get('n', 0)} netAvgR {afx.get('netAvgR')} TP1hit {afx.get('tp1HitPct')}%",
         f"- Crypto by call: WITH-TREND n={rep['cryptoWithTrend'].get('n')} net {rep['cryptoWithTrend'].get('netAvgR')} · "
         f"COUNTER-TREND n={rep['cryptoCounterTrend'].get('n')} net {rep['cryptoCounterTrend'].get('netAvgR')}",
         f"- Crypto by side: BUY n={rep['cryptoBuy'].get('n')} net {rep['cryptoBuy'].get('netAvgR')} · "
         f"SELL n={rep['cryptoSell'].get('n')} net {rep['cryptoSell'].get('netAvgR')}", '',
         '## Per symbol', '',
         '| Symbol | Bars | From | n | TP1% | Gross avgR | Net avgR | Net sumR | H1 net | H2 net | CostR |',
         '|---|---|---|---|---|---|---|---|---|---|---|']
    for k, r in results.items():
        a = r['agg']
        L.append(f"| {k} | {r['bars']} | {r['from']} | {a.get('n', 0)} | {a.get('tp1HitPct')} | {a.get('grossAvgR')} | "
                 f"{a.get('netAvgR')} | {a.get('netSumR')} | {a.get('half1Net', {}).get('netAvgR')} | {a.get('half2Net', {}).get('netAvgR')} | {a.get('avgCostR')} |")
    L += ['', 'Reading: an edge claim needs netAvgR > 0 in BOTH chronological halves on the long-sample crypto aggregate after costs.',
          f"**Verdict: {'PASS - both halves net-positive (edge not disproven; still validate forward live before trusting money)' if verdict_pass else 'FAIL - Meridian desk logic is NOT proven stronger: net-negative after costs and/or halves disagree (see above)'}**.",
          'Comparison (frozen Vane harness, tools/vane-backtest-report.md): Vane 1H netAvgR -0.2358, 15m netAvgR -0.6017 - also unproven.',
          'FX rows are ~60-day samples: descriptive only, never proof. Horizon 288 bars caps trades the live paper book would hold longer.', '']
    open(os.path.join(HERE, 'meridian-backtest-report.md'), 'w').write('\n'.join(L))
    print('\n'.join(L))

if __name__ == '__main__':
    main()
