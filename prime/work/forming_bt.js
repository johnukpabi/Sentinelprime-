// ANUBIS backtest on the real weigh() — guards ON vs OFF, plus the live 🔄 turn-EXIT rule.
// node anubis_bt.js <style> [SYMS]   (Yahoo candles in /tmp/xd)
const fs = require('fs'), ANB = require('/home/user/prime/app/src/lib/anubis'), SMC = require('/home/user/prime/app/src/lib/goatsmc');
const STYLE = process.argv[2] || 'day';
const SY = process.argv[3] ? process.argv[3].split(',') : ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD', 'EURJPY', 'GBPJPY', 'EURGBP', 'AUDJPY', 'EURAUD', 'EURCAD', 'GBPCAD', 'GBPCHF', 'CADJPY', 'CHFJPY', 'NZDJPY', 'AUDCAD', 'EURCHF'];
const load = (s, iv) => { try { const j = JSON.parse(fs.readFileSync(`/tmp/xd/${s}_${iv}.json`)).chart.result[0], q = j.indicators.quote[0];
  return j.timestamp.map((t, i) => ({ t: t * 1000, o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i] })).filter(x => x.o != null && x.c != null && x.h != null && x.l != null && x.h >= x.l); } catch (e) { return []; } };
const agg = (cs, ms, off = 0) => { const o = []; let cur = null; for (const c of cs) { const b = Math.floor((c.t - off) / ms) * ms + off; if (!cur || cur.t !== b) { cur = { t: b, o: c.o, h: c.h, l: c.l, c: c.c }; o.push(cur); } else { cur.h = Math.max(cur.h, c.h); cur.l = Math.min(cur.l, c.l); cur.c = c.c; } } return o; };
const M = 60e3, H = 3600e3, D = 86400e3, C = ANB.CFG[STYLE];
const SLOTS = { scalp: ['1H', '30m', '15m', '5m'], day: ['4H', '1H', '30m', '15m'], swing: ['W1', 'D1', '4H', '1H'] }[STYLE];
function tfs(s) {
  if (STYLE === 'day') { const m15 = load(s, '15m'), h1 = load(s, '1h'); return [agg(h1, 4 * H), h1, agg(m15, 30 * M), m15]; }
  if (STYLE === 'scalp') { const m5 = load(s, '5m'), m15 = load(s, '15m'), h1 = load(s, '1h'); return [h1, agg(m15, 30 * M), m15, m5]; }
  const h1 = load(s, '1h'), d1 = load(s, '1d'); return [agg(d1, 7 * D, 4 * D), d1, agg(h1, 4 * H), h1];
}
const pip = s => /JPY/.test(s) ? 0.01 : 0.0001;

/* 🔮 FORMING test — the live watcher, candle by candle: levels named → READY when price touches → TRADE NOW → TP1 / stop (+ day turn-EXIT) */
const R = { fm: 0, fmT: 0, fmW: 0, fmL: 0, fmLead: [], ready: 0, conv: 0, lead: [], tr: 0, trR: 0, w: 0, l: 0, x: 0, xw: 0, wR: 0, lR: 0, pips: 0 };
const KMAX = { scalp: 12, day: 8, swing: 6 }[STYLE];
for (const s of SY) {
  const B = tfs(s); if (B.some(b => b.length < 100)) continue; const st = B[3], dp = /JPY/.test(s) ? 3 : 5, spr = pip(s) * 1.2;
  const idx = [0, 0, 0, 0]; let busy = 0, lv = [], readyAt = null, readySide = 0, fmAt = null, fmSide = 0;
  for (let i = 300; i < st.length - 1; i++) {
    const now = st[i].t + C.ms[3];
    for (let k = 0; k < 4; k++) while (idx[k] < B[k].length && B[k][idx[k]].t + C.ms[k] <= now) idx[k]++;
    if (st[i].t < busy) continue;
    /* READY: did the candle that just closed touch a named level? */
    const b0 = st[i];
    for (const L of lv) { if (L.hit) continue; if ((L.cross === 'above' && b0.h >= L.p) || (L.cross === 'below' && b0.l <= L.p)) { L.hit = 1; R.ready++; if (readyAt == null) { readyAt = i; readySide = L.side; } } }
    if (readyAt != null && i - readyAt > KMAX) readyAt = null;
    const get = slot => { const k = SLOTS.indexOf(slot); return B[k].slice(Math.max(0, idx[k] - 330), idx[k]); };
    let W; try { W = ANB.weigh({ style: STYLE, slots: SLOTS, get, livePx: st[i].c, dp, now, sym: s, news: [] }); } catch (e) { continue; }
    if (fmAt != null && i - fmAt > KMAX) fmAt = null;
    if (!W.trade || !W.best) { const hr = new Date(now).getUTCHours(), inS = STYLE === 'swing' || (hr >= C.ses[0] && hr < C.ses[1]);
      if (fmAt == null && inS) for (const E of ['A', 'B']) { const e = W.engines[E]; if (!e || !e.ok || !e.no) continue; const m = /waiting for a strong .* (bullish|bearish) candle/.exec(e.no) || (E === 'B' ? /price is not on a live (bullish|bearish)/.exec(e.no) : null); if (m) { fmAt = i; fmSide = m[1] === 'bullish' ? 1 : -1; R.fm++; break; } }
      const X = W.explain || {}; if (X.lv) { lv = X.lv.map(x => Object.assign({ hit: (lv.find(y => y.p === x.p && y.side === x.side) || {}).hit || 0 }, x)); } continue; }
    const t = W.trade, d = t.side; R.tr++; const fromReady = readyAt != null && readySide === d, fromFm = fmAt != null && fmSide === d; if (fromFm) { R.fmT++; R.fmLead.push((i - fmAt) * C.ms[3] / 60e3); } if (fromReady) { R.conv++; R.trR++; R.lead.push((i - readyAt) * C.ms[3] / 60e3); }
    let res = null, j = i + 1, xr = null;
    for (; j < st.length; j++) { const b = st[j];
      const hitSL = d > 0 ? b.l <= t.sl : b.h + spr >= t.sl, hitT = d > 0 ? b.h >= t.p1 + spr : b.l + spr <= t.p1;
      if (hitSL) { res = 'L'; break; } if (hitT) { res = 'W'; break; }
      if (!xr && ANB.EXIT_ON_TURN[STYLE]) { const r = SMC.read(st.slice(Math.max(0, j - 319), j + 1)); if (ANB.turned(r, d, j - i)) xr = { j, px: b.c }; } }
    if (!res) break;
    const pw = Math.abs(t.p1 - t.entry) / pip(s), pl = Math.abs(t.sl - t.entry) / pip(s);
    if (xr && xr.j < j) { R.x++; if (res === 'W') R.xw++; R.pips += (xr.px - t.entry) * d / pip(s) - 1.2; }
    else { R[res === 'W' ? 'w' : 'l']++; R.pips += res === 'W' ? pw : -pl; if (fromReady) R[res === 'W' ? 'wR' : 'lR']++; if (fromFm) R[res === 'W' ? 'fmW' : 'fmL']++; }
    busy = st[j].t; lv = []; readyAt = null; fmAt = null;
  }
}
const pc = (w, l) => w + l ? (w * 100 / (w + l)).toFixed(1) + '% (' + w + '/' + (w + l) + ')' : '—';
const md = a => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : 0;
console.log(STYLE, '| FORMING', R.fm, '→ TRADE', R.fmT, '(' + (R.fm ? (R.fmT * 100 / R.fm).toFixed(0) : 0) + '%)', '| FORMING trades win', pc(R.fmW, R.fmL), '| median FORMING warning', md(R.fmLead).toFixed(0), 'min', '| READY alerts', R.ready, '| READY→TRADE', R.conv, '| trades', R.tr, '(after a READY', R.trR + ')', '| win', pc(R.w, R.l), '| after READY', pc(R.wR, R.lR), '| turn-exits', R.x, '| pips', R.pips.toFixed(0), '| median warning', md(R.lead).toFixed(0), 'min');
