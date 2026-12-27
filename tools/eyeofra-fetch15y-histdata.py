#!/usr/bin/env python3
"""SENTINEL PRIME · EYE OF RA — 15-year 4H fetcher (HistData M1 -> 4H).

Owner order 2026-12-27: "Go 15yrs". Yahoo 1h only reaches ~2y back, so the
non-crypto 4H lanes need a long-history source. HistData.com serves free
Generic-ASCII 1-minute bars: one yearly zip per pair for past years, monthly
zips for the current year, via a small form flow (GET the download page,
echo its hidden fields incl. token tk to POST /get.php). Timestamps are
vendor-documented EST (UTC-5); we add 5h to place bars in UTC and bucket
them into UTC-aligned 4H candles (bucket kept when >=60 minute bars).

Universe: every non-crypto symbol of the hunt100 arsenal that HistData
carries, 2012-2025 yearly + 2026 monthly (~15y span). App-symbol mapping for
the few different codes: WTIUSD->USOIL, BCOUSD->UKOIL, SPXUSD->SPX500,
NSXUSD->NAS100, UKXGBP->UK100. EURSGD / platinum / palladium / copper /
natgas / most indices are not carried by HistData and are skipped (the 2y
Yahoo set still covers EURSGD separately in the audit).

Output: tools/eyeofra-data-4h15/<APPSYM>-4H.json
  {symbol, timeframe:'4H', source:'histdata-<CODE>-m1-agg4h', fetchedAt,
   bars:[{t,o,h,l,c,complete}]}
plus tools/eyeofra-data-4h15-manifest.json. Resumable (existing outputs
with >10000 bars are skipped unless --force). Research only; data files
are local research data like eyeofra-data/ (not committed).
"""
import argparse
import http.cookiejar
import io
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor

import pandas as pd

TOOLS = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(TOOLS, "eyeofra-data-4h15")
MANIFEST = os.path.join(TOOLS, "eyeofra-data-4h15-manifest.json")
PAGE = "https://www.histdata.com/download-free-forex-historical-data/?/ascii/1-minute-bar-quotes/{code}/{when}"
POST = "https://www.histdata.com/get.php"
YEARS = list(range(2012, 2026))          # yearly zips
CUR_YEAR, CUR_MONTHS = 2026, list(range(1, 13))  # monthly zips

CODE_FOR = {  # app symbol -> HistData code (only where they differ)
    "USOIL": "WTIUSD", "UKOIL": "BCOUSD", "SPX500": "SPXUSD",
    "NAS100": "NSXUSD", "UK100": "UKXGBP",
}
EXTRA_SYMS = ["XAUUSD", "XAGUSD", "USOIL", "UKOIL", "SPX500", "NAS100", "UK100"]
SKIP_SYMS = {"EURSGD", "XPTUSD", "XPDUSD", "XCUUSD", "NATGAS", "US30", "GER40", "JP225", "ASX200", "HANGSENG", "RUSSELL2000"}  # not carried by HistData; EURSGD covered by the 2y Yahoo set


def universe():
    rep = json.load(open(os.path.join(TOOLS, "eyeofra-hunt100-report.json")))
    syms = []
    for d in rep["datasets"]:
        s = d["symbol"]
        if d["tf"] == "1D" and s not in SKIP_SYMS:
            syms.append(s)
    for s in EXTRA_SYMS:  # metals/energy/index proxies already in 1D list; keep order unique
        if s not in syms:
            syms.append(s)
    return syms


def fetch_zip(code, when):
    """One download-page GET + hidden-field POST -> zip bytes."""
    cj = http.cookiejar.CookieJar()
    op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
    page = PAGE.format(code=code.lower(), when=when)
    html = op.open(urllib.request.Request(page, headers={"User-Agent": "Mozilla/5.0"}), timeout=30).read().decode("utf-8", "ignore")
    fields = dict(re.findall(r'name="([^"]+)" id="\1" value="([^"]*)"', html))
    if not fields.get("tk"):
        raise RuntimeError("no tk token on download page")
    req = urllib.request.Request(
        POST, data=urllib.parse.urlencode(fields).encode(),
        headers={"User-Agent": "Mozilla/5.0", "Referer": page})
    return op.open(req, timeout=90).read()


def agg_file(blob):
    """Zip bytes -> list of (t_ms, o, h, l, c, minute_count) 4H buckets."""
    z = zipfile.ZipFile(io.BytesIO(blob))
    name = [n for n in z.namelist() if n.endswith(".csv")][0]
    df = pd.read_csv(z.open(name), sep=";", header=None,
                     names=["dt", "o", "h", "l", "c", "v"], engine="c")
    if not len(df):
        return []
    idx = pd.to_datetime(df["dt"].values, format="%Y%m%d %H%M%S") + pd.Timedelta(hours=5)
    tmp = pd.DataFrame({"t": idx, "o": df["o"].values, "h": df["h"].values,
                        "l": df["l"].values, "c": df["c"].values})
    g = tmp.set_index("t").resample("4h").agg({"o": "first", "h": "max", "l": "min", "c": "last"})
    cnt = tmp.set_index("t").resample("4h").size()
    out = []
    for t, row in g.iterrows():
        n = int(cnt.loc[t])
        if n < 60 or not pd.notna(row["o"]):
            continue
        out.append((int(t.value // 1_000_000), float(row["o"]), float(row["h"]), float(row["l"]), float(row["c"]), n))
    return out


def fetch_one(task):
    code, when = task
    last = None
    for k in range(3):
        try:
            return when, agg_file(fetch_zip(code, when)), None
        except Exception as e:  # noqa: BLE001 - logged per file, month may not exist yet
            last = f"{type(e).__name__}: {e}"
            time.sleep(2 * (k + 1))
    return when, [], last


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="", help="comma list of app symbols")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--workers", type=int, default=3)
    args = ap.parse_args()

    syms = universe()
    if args.only:
        want = [s.strip().upper() for s in args.only.split(",") if s.strip()]
        missing = [s for s in want if s not in syms]
        if missing:
            print("UNKNOWN/SKIPPED symbols:", missing, flush=True)
        syms = [s for s in syms if s in want]
    os.makedirs(OUT_DIR, exist_ok=True)
    manifest = {}
    if os.path.exists(MANIFEST):
        manifest = json.load(open(MANIFEST))
    print(f"[fetch15y] symbols={len(syms)} workers={args.workers}", flush=True)

    for sym in syms:
        code = CODE_FOR.get(sym, sym)
        out_path = os.path.join(OUT_DIR, f"{sym}-4H.json")
        if not args.force and os.path.exists(out_path):
            try:
                cur = json.load(open(out_path))
                if len(cur.get("bars", [])) > 10000:
                    print(f"{sym} skip (exists {len(cur['bars'])} bars)", flush=True)
                    continue
            except Exception:
                pass
        tasks = [(code, str(y)) for y in YEARS] + [(code, f"{CUR_YEAR}/{m}") for m in CUR_MONTHS]
        buckets = {}
        months_failed = []
        t0 = time.time()
        with ThreadPoolExecutor(max_workers=args.workers) as ex:
            for when, rows, err in ex.map(fetch_one, tasks):
                if err:
                    months_failed.append(f"{when}:{err[:60]}")
                for (t, o, h, l, c, n) in rows:
                    b = buckets.get(t)
                    if b is None:
                        buckets[t] = [o, h, l, c, n]
                    else:
                        b[1] = max(b[1], h); b[2] = min(b[2], l); b[3] = c; b[4] += n
        bars = [{"t": t, "o": round(v[0], 6), "h": round(v[1], 6), "l": round(v[2], 6),
                 "c": round(v[3], 6), "complete": True}
                for t, v in sorted(buckets.items())]
        if bars:
            bars = bars[:-1]  # last bucket may still be forming
        rec = {"symbol": sym, "timeframe": "4H", "source": f"histdata-{code}-m1-agg4h",
               "fetchedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "bars": bars}
        with open(out_path, "w") as f:
            json.dump(rec, f)
        yrs = round((bars[-1]["t"] - bars[0]["t"]) / (365.25 * 86400e3), 2) if len(bars) > 1 else 0
        manifest[sym] = {"file": f"{sym}-4H.json", "histdata": code, "bars": len(bars), "years": yrs,
                         "from": time.strftime("%Y-%m-%d", time.gmtime(bars[0]["t"] / 1000)) if bars else None,
                         "to": time.strftime("%Y-%m-%d", time.gmtime(bars[-1]["t"] / 1000)) if bars else None,
                         "failedFiles": months_failed}
        with open(MANIFEST, "w") as f:
            json.dump(manifest, f, indent=1)
        print(f"{sym} [{code}] 4H={len(bars)} yrs={yrs} {manifest[sym]['from']} -> {manifest[sym]['to']} "
              f"failed={len(months_failed)} in {round(time.time() - t0, 1)}s", flush=True)
        if months_failed:
            print("   failed:", "; ".join(months_failed[:4]), flush=True)
    ok = sum(1 for v in manifest.values() if v.get("bars"))
    print(f"[fetch15y] done batch: {ok} symbols with data in manifest", flush=True)


if __name__ == "__main__":
    main()
