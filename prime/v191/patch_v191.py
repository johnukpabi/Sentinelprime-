# Sentinel FX Prime v1.9.1 "CRT Desk live" — the CRT Desk tab now runs on Prime's live OANDA feed.
# Apply to app/src unpacked from builds/v190.js. Needs prime/v191/crt/* (python3 v191/make_crt_live.py).
import os, shutil
SRC = '/home/user/prime/app/src'; HERE = '/home/user/prime/v191'
def rd(p): return open(os.path.join(SRC, p), encoding='utf-8').read()
def wr(p, s): open(os.path.join(SRC, p), 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1):
    c = s.count(a); assert c == n, (a[:80], c); return s.replace(a, b)

# 1) the live CRT page
for f in ['index.html', 'crt-cheat-sheet.pdf', 'crt-practice-journal.xlsx']: shutil.copy(os.path.join(HERE, 'crt', f), os.path.join(SRC, 'public/crt', f))

# 2) server.js — /api/crt: live price, today's change (from 00:00 UTC), last OANDA spread, decimals for the 9 CRT markets
s = rd('server.js')
s = rep(s, "    if (url.pathname === '/api/news') return send(res, 200, newsPayload());", """    if (url.pathname === '/api/crt') return send(res, 200, crtPayload());   // v1.9.1 CRT Desk live feed
    if (url.pathname === '/api/news') return send(res, 200, newsPayload());""")
s = rep(s, "function marketPayload(sym, tf) {", """const CRT_SYMS = ['XAUUSD', 'XAGUSD', 'EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD'];
function crtPayload() {   // v1.9.1 CRT Desk (display only — no signals, no orders)
  const d0 = new Date(); d0.setUTCHours(0, 0, 0, 0); const t0 = d0.getTime();
  const list = CRT_SYMS.filter(sym => BY[sym] && S[sym]).map(sym => {
    const a = BY[sym], st = S[sym], p = F.live[sym], m5 = st.m5 || [], last = m5.length ? m5[m5.length - 1].c : null;
    const price = p && Number.isFinite(p.price) ? p.price : last;
    let open = null; for (let i = m5.length - 1; i >= 0 && m5[i].t >= t0; i--) open = m5[i].o;
    if (open == null && m5.length) { const lt = m5[m5.length - 1].t, dd = new Date(lt); dd.setUTCHours(0, 0, 0, 0); const f = m5.find(b => b.t >= dd.getTime()); open = f ? f.o : null; }
    const ba = st.ba, sp = ba && ba.ask.length && ba.bid.length ? ba.ask[ba.ask.length - 1].c - ba.bid[ba.bid.length - 1].c : null;
    return { sym, dp: a.dp, price: r(price, a.dp), live: F.isLive(a), chg: price != null && open ? r((price / open - 1) * 100, 2) : null, chgAbs: price != null && open ? r(price - open, a.dp) : null,
      spread: sp != null && sp >= 0 ? r(sp, a.dp) : null, at: p ? p.at : null };
  });
  return { now: Date.now(), list };
}
function marketPayload(sym, tf) {""")
wr('server.js', s)

# 3) sw cache name (fresh shell after restart)
w = rd('public/sw.js'); w = rep(w, "const CACHE = 'sentinel-fxprime-v1-9-0-crt';", "const CACHE = 'sentinel-fxprime-v1-9-1-crtlive';"); wr('public/sw.js', w)

# 4) app.js — iframe URL busts the old cached page; tab comment
a = rd('public/app.js')
a = rep(a, 'src="/crt/index.html" allow="clipboard-write"></iframe>', 'src="/crt/index.html?v=191" allow="clipboard-write"></iframe>')
wr('public/app.js', a)
print('v1.9.1 patch ok')
