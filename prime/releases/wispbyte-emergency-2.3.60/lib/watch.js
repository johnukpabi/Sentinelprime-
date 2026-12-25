// Prime v1.9.48 🛰 JARVIS WATCH (owner: "Every council must be automatically ran… The AI should pull up data going to affect the signal or any
// forming, 100% proactive" + "Everything must have one thing in mind: produce very good stronger signals or forming").
// Every 2 minutes, by itself, for EVERY open signal (Prime, 📒 Forming, 💠 PRIME X, 🧠 PRIME X II) and every Forming plan that is building:
//   📰 high-impact news for either currency soon / just released · 🏦 opposite A/B supply-demand zone in the way or price inside one
//   🧲 Wyckoff against · 📉 H4/H1 structure against · ⛔ price eating into the stop · plus the supports (zone under price, Wyckoff with it, near TP)
// → 🟢 CLEAR / 🟡 CAUTION / 🔴 DANGER. PRIME X II signals never fire on 🔴. Owner gets a push when a grade gets worse, and the Super AI explains it.
// Each closed trade keeps the grade it had at entry, so the live record per grade shows whether Watch really makes signals stronger.
'use strict';
const H = 3600e3;
module.exports = function makeWatch({ load, save, isdOne, priceOf, BY, calendar = () => [], items = () => [], ai = null, sendOwner = () => {}, log = () => {} }) {
  const ST = load('watch.json', null) || { it: {}, rec: [] }; ST.it = ST.it || {}; ST.rec = ST.rec || [];
  let last = [], busy = false, aiQ = [];
  const persist = () => { const cut = Date.now() - 3 * 86400e3; for (const k of Object.keys(ST.it)) if (ST.it[k].seen < cut) delete ST.it[k]; ST.rec = ST.rec.slice(-600); save('watch.json', ST); };
  function check(x, now) {
    const a = BY[x.sym]; if (!a) return null; const px = priceOf(x.sym); if (!(px > 0)) return null;
    const F = [], add = (lvl, t) => F.push({ lvl, t }), d = x.d, dp = a.dp, r = v => (+v).toFixed(dp);
    // 📰 news
    const cc = a.ccy || []; for (const e of calendar() || []) { if (!e || e.impact !== 'High' || !cc.includes(e.country)) continue; const m = Math.round((e.t - now) / 60e3);
      if (m >= 0 && m <= 90) add(m <= 30 ? 'red' : 'amber', `📰 ${e.country} ${String(e.title || 'high-impact news').slice(0, 40)} in ${m} min`);
      else if (m < 0 && m >= -20) add('amber', `📰 ${e.country} ${String(e.title || 'news').slice(0, 40)} just released (${-m} min ago), price can jump`); }
    // 🏦 zones + 🧲 Wyckoff + 📉 structure (H4 and H1)
    const tgt = x.tp != null ? +x.tp : x.entry != null && x.sl != null ? +x.entry + d * 2 * Math.abs(x.entry - x.sl) : px + d * 1e9;
    for (const tf of ['H4', 'H1']) { let v = null; try { v = isdOne(x.sym, tf, now); } catch (e) { v = null; } if (!v) continue; const A = v.atr || 0;
      for (const z of v.zones || []) { if (z.st === 'broken' || !/^A|^B/.test(z.grade)) continue;
        if (z.d === -d && px >= z.bot && px <= z.top) add('red', `🏦 price is INSIDE a ${tf} ${z.grade} ${d > 0 ? 'supply' : 'demand'} zone ${r(z.bot)}–${r(z.top)}`);
        else if (z.d === -d) { const edge = d > 0 ? z.bot : z.top; if ((edge - px) * d > 0 && (tgt - edge) * d > 0 && Math.abs(edge - px) < 3 * A) add('amber', `🏦 ${tf} ${z.grade} ${d > 0 ? 'supply' : 'demand'} at ${r(edge)} stands before the target`); }
        else if (z.d === d && px >= z.bot - 0.3 * A && px <= z.top + 0.3 * A) add('green', `🏦 ${tf} ${z.grade} ${d > 0 ? 'demand' : 'supply'} zone supports it (${r(z.bot)}–${r(z.top)})`); }
      if (v.wy) { if (v.wy.d === -d && 'CDE'.includes(v.wy.phase)) add('amber', `🧲 ${tf} Wyckoff ${v.wy.type === 'ACC' ? 'accumulation' : 'distribution'} Phase ${v.wy.phase} is against it`); else if (v.wy.d === d && 'BCDE'.includes(v.wy.phase)) add('green', `🧲 ${tf} Wyckoff ${v.wy.type === 'ACC' ? 'accumulation' : 'distribution'} Phase ${v.wy.phase} is with it`); }
      if (v.trend === -d) add('amber', `📉 ${tf} structure trend is against it`); else if (v.trend === d) add('green', `📈 ${tf} structure trend is with it`); }
    // ⛔ / 🎯 trade progress
    let used = null, prog = null;
    if (x.open && x.entry != null && x.sl != null) { const risk = Math.abs(x.entry - x.sl); if (risk > 0) { used = (x.entry - px) * d / risk;
        if (used >= 0.7) add('red', `⛔ price has used ${Math.round(used * 100)}% of the way to the stop`); else if (used >= 0.4) add('amber', `⛔ price has used ${Math.round(used * 100)}% of the way to the stop`);
        if (x.tp != null && x.tp !== x.entry) { prog = (px - x.entry) / (x.tp - x.entry); if (prog >= 0.75 && prog < 1) add('green', `🎯 ${Math.round(prog * 100)}% of the way to the target`); } } }
    const reds = F.filter(f => f.lvl === 'red').length, ambers = F.filter(f => f.lvl === 'amber').length, greens = F.filter(f => f.lvl === 'green').length;
    const lvl = reds || ambers >= 3 ? 'red' : ambers ? 'amber' : 'green';
    return { lvl, F, greens, px, used: used == null ? null : Math.round(Math.max(0, used) * 100), prog: prog == null ? null : Math.round(Math.max(0, Math.min(1, prog)) * 100), score: Math.max(0, Math.min(100, 70 + greens * 8 - ambers * 15 - reds * 40)) };
  }
  const RANK = { green: 0, amber: 1, red: 2 };
  function queueAi(x, w) {
    if (!ai) return; const s = ST.it[x.key]; if (!s || (s.aiAt && Date.now() - s.aiAt < 45 * 60e3) || aiQ.includes(x.key) || aiQ.length >= 6 || (!x.open && !(x.pct >= 70))) return; aiQ.push(x.key); s.aiAt = Date.now();
    Promise.resolve().then(() => ai(x, w)).then(t => { if (ST.it[x.key]) ST.it[x.key].note = String(t || '').slice(0, 900); }).catch(e => { if (ST.it[x.key]) ST.it[x.key].noteErr = String(e.message || e).slice(0, 90); })
      .finally(() => { aiQ = aiQ.filter(k => k !== x.key); persist(); });
  }
  function tick() {
    if (busy) return; busy = true; const now = Date.now(); const out = [];
    try { for (const x of items() || []) { if (!x || !x.key || !x.sym || !x.d) continue; let w = null; try { w = check(x, now); } catch (e) { w = null; } if (!w) continue;
        const prev = ST.it[x.key]; const worse = prev && RANK[w.lvl] > RANK[prev.lvl];
        const s = ST.it[x.key] = Object.assign(prev || { first: w.lvl, firstAt: now, kind: x.kind, sym: x.sym, d: x.d }, { lvl: w.lvl, score: w.score, F: w.F, seen: now, open: !!x.open });
        if (!prev || worse) { if (worse || w.lvl !== 'green') queueAi(x, w);
          if ((worse || (!prev && w.lvl === 'red')) && x.open) { try { sendOwner({ edge: true, tag: 'satellite', p: w.lvl === 'red' ? 5 : 4, id: 'watch-' + x.key + '-' + w.lvl, sym: x.sym,
            title: `🛰 JARVIS WATCH ${w.lvl === 'red' ? '🔴 DANGER' : '🟡 CAUTION'} · ${x.d > 0 ? 'BUY' : 'SELL'} ${x.sym} (${x.kind})`, body: w.F.filter(f => f.lvl !== 'green').map(f => f.t).join(' · ').slice(0, 300) }); } catch (e) { } } }
        out.push({ ...x, ...w, note: s.note || null, first: s.first }); }
      for (const [k, s] of Object.entries(ST.it)) if (s.open && now - s.seen > 6 * 60e3 && !s.closed) { s.closed = now; }   // left the open list → closed (result added by recResult)
      last = out.sort((p, q) => RANK[q.lvl] - RANK[p.lvl] || (q.open ? 1 : 0) - (p.open ? 1 : 0)); persist();
    } catch (e) { log('[watch] ' + e.message); } finally { busy = false; }
  }
  // the grade a signal had when it was FIRST seen (≈ its entry) → live record per grade
  function recResult(key, r) { const s = ST.it[key]; if (!s || r == null || s.rdone) return; s.rdone = 1; ST.rec.push({ key, kind: s.kind, sym: s.sym, lvl: s.first, r: +r, at: Date.now() }); persist(); }
  function grade(key) { const s = ST.it[key]; return s ? { lvl: s.lvl, first: s.first, score: s.score } : null; }
  function recByGrade() { const o = {}; for (const g of ['green', 'amber', 'red']) { const L = ST.rec.filter(x => x.lvl === g); o[g] = { n: L.length, w: L.filter(x => x.r > 0).length, r: +L.reduce((s, x) => s + x.r, 0).toFixed(2), win: L.length ? +(100 * L.filter(x => x.r > 0).length / L.length).toFixed(1) : null }; } return o; }
  function payload(own) { return { at: Date.now(), items: (own ? last : last.filter(x => x.pub)).slice(0, 40).map(x => ({ key: x.key, kind: x.kind, sym: x.sym, d: x.d, open: !!x.open, pct: x.pct || null, lvl: x.lvl, score: x.score, F: x.F, note: x.note, entry: x.entry, sl: x.sl, tp: x.tp, px: x.px, used: x.used, prog: x.prog, dp: BY[x.sym] ? BY[x.sym].dp : 5 })), rec: own ? recByGrade() : null }; }
  function start() { setTimeout(tick, 110e3).unref?.(); setInterval(tick, 120e3).unref?.(); }
  return { start, tick, check, grade, recResult, payload, _st: ST };
};
