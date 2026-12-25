// monthly + yearly reads at time `at` for a trade (side s, entry, target). true = the read is WITH / clear for the trade.
const ema = (v, n) => { if (v.length < n) return null; let e = v.slice(0, n).reduce((a, b) => a + b, 0) / n; const k = 2 / (n + 1); for (let i = n; i < v.length; i++) e = v[i] * k + e * (1 - k); return e; };
function feats(M, at, s, entry, target) {
  const cl = M.filter((b, i) => i + 1 < M.length && M[i + 1].t <= at), cur = M.find((b, i) => b.t <= at && (i + 1 >= M.length || M[i + 1].t > at)); if (cl.length < 14 || !cur) return null;
  const e12 = ema(cl.map(b => b.c), 12), e6 = ema(cl.map(b => b.c), 6), lm = cl[cl.length - 1], yr = new Date(at).getUTCFullYear();
  const ly = cl.filter(b => new Date(b.t).getUTCFullYear() === yr - 1), ty = M.filter(b => new Date(b.t).getUTCFullYear() === yr && b.t <= at);
  if (ly.length < 10 || !ty.length) return null;
  const yH = Math.max(...ly.map(b => b.h)), yL = Math.min(...ly.map(b => b.l)), yO = ty[0].o, lo = Math.min(entry, target), hi = Math.max(entry, target), inP = v => v > lo && v < hi, pos = (entry - yL) / (yH - yL);
  return {
    'monthly EMA12 with the trade': (entry - e12) * s > 0,
    'monthly EMA6 with the trade': (entry - e6) * s > 0,
    'last monthly candle with the trade': (lm.c - lm.o) * s > 0,
    'this month moving with the trade': (entry - cur.o) * s > 0,
    'this year moving with the trade (vs year open)': (entry - yO) * s > 0,
    'no last-month high/low before the target': !inP(lm.h) && !inP(lm.l),
    'no last-year high/low before the target': !inP(yH) && !inP(yL),
    'no year open before the target': !inP(yO),
    'not chasing the yearly range (top/bottom 10%)': s > 0 ? pos < 0.9 : pos > 0.1,
  };
}
module.exports = { feats };
