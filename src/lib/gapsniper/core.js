// Sentinel FX Prime v1.9.12 · 🎯 GB_FX GAP SNIPER inside Prime (owner: "add it on sentinel prime separate and lock it from users ·
// it is an advanced indicator and only I can grant it"). Same engine as the Gap Sniper app v1.0.1: HTF FVG + iFVG on 28 FX + Gold + Silver,
// 3 lanes, 4-agent panel, early gap peek with the live survival chance, Future Map, honest live tracking. WATCH-ONLY: never trades.
// Memory: the 30-market candle loop starts when someone with access opens the page and stops after 3 idle hours (owner can keep it 24/7).
'use strict';
const fs = require('fs'), path = require('path');
const LIVE = require('./live'), AN = require('./analyse'), TEST = require('./lone');   // v1.9.16 owner-only Daily TEST setups

const NXC = require('./nextc');   // v1.9.20
module.exports = function createGS({ dataDir, emit = () => {}, emitOwner = () => {}, log = () => {}, news = () => null }) {
  AN.setNews(news);   // v1.9.18 📰 live news desk (calendar + headlines) for every Gap Sniper market
  const CURS = s => /^(XAU|XAG)/.test(s) ? ['USD'] : [s.slice(0, 3), s.slice(3)];
  const ENTS = s => /^XAU/.test(s) ? ['GOLD', 'USD'] : /^XAG/.test(s) ? ['SILVER', 'USD'] : CURS(s);
  const toneOf = (s, eff) => { eff = eff || {}; const g = k => eff[k] || 0; return /^XAU/.test(s) ? g('GOLD') - 0.5 * g('USD') : /^XAG/.test(s) ? g('SILVER') - 0.5 * g('USD') : g(s.slice(0, 3)) - g(s.slice(3)); };
  function soonOf(s) { if (LIVE.SYN[s]) return null; try { const n = news(); if (!n || !n.calendar) return null; const cc = CURS(s), now = Date.now(); const e = n.calendar.filter(e => e.impact === 'High' && cc.includes(e.country) && e.t > now - 30 * 60e3 && e.t < now + 4 * 3600e3).sort((a, b) => a.t - b.t)[0]; return e ? { t: e.t, c: e.country, title: e.title } : null; } catch { return null; } }
  function newsOf(s) { if (LIVE.SYN[s]) return null; try { const n = news(); if (!n) return null; const cc = CURS(s), ks = ENTS(s), now = Date.now();
    const cal = (n.calendar || []).filter(e => (e.impact === 'High' || e.impact === 'Medium') && cc.includes(e.country) && e.t > now - 2 * 3600e3 && e.t < now + 72 * 3600e3).sort((a, b) => a.t - b.t).slice(0, 8).map(e => ({ t: e.t, c: e.country, title: e.title, imp: e.impact, f: e.forecast || '', p: e.previous || '' }));
    const items = (n.items || []).filter(it => ks.some(k => (it.ents || []).includes(k) || (it.effects && it.effects[k] !== undefined))).slice(0, 10).map(it => ({ t: it.t, title: it.title, link: it.link || '', src: it.source || it.feed || '', brk: !!it.breaking, tone: Math.sign(toneOf(s, it.effects)) }));
    return { cal, items, at: n.fastAt || n.at || null }; } catch { return null; } }
  function barsOf(s, ln) { const L = AN.LANES[ln], g = L.G === 'W' ? 'D' : L.G, arr = LIVE.M[s][g] || [], fb = LIVE.M[s].form[g]; const out = arr.slice(-250).map(b => [b.t, b.o, b.h, b.l, b.c]); if (fb) out.push([fb.t, fb.o, fb.h, fb.l, fb.c, 1]); return out; }   // v1.9.19
  function nextOf(s, ln) { try { const L = AN.LANES[ln], g = L.G === 'W' ? 'D' : L.G, m = LIVE.M[s], px = m.form.M15 ? m.form.M15.c : 0; return NXC.of(m[g], m.form[g], g, LIVE.dpOf(s), px); } catch (e) { return null; } }   // v1.9.20 🔮 projected candles (built on request)
  function topNews() { try { const n = news(); return n && n.items ? n.items.filter(x => x.moving).slice(0, 10).map(it => ({ t: it.t, title: it.title, link: it.link || '', src: it.source || it.feed || '', brk: !!it.breaking })) : []; } catch { return []; } }
  const DATA = path.join(dataDir, 'gs'); try { fs.mkdirSync(DATA, { recursive: true }); } catch {}
  const load = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')); } catch { return d; } };
  const save = (f, o) => { try { fs.writeFileSync(path.join(DATA, f) + '.tmp', JSON.stringify(o)); fs.renameSync(path.join(DATA, f) + '.tmp', path.join(DATA, f)); } catch (e) { log('[gs] save ' + f + ' ' + e.message); } };
  const WAT = t => new Date(t + 3600e3).toISOString().slice(11, 16);
  const IDLE = 3 * 3600e3;

  let VIEW = {}, feed = load('feed.json', []), trades = load('trades.json', []), peeks = load('peeks.json', []), projs = load('projs.json', []), tests = load('tests.json', []);
  const seen = load('seen.json', {}), cfg = load('cfg.json', { always: false });
  const START = load('start.json', null) || (() => { const s = { t: Date.now() }; save('start.json', s); return s; })();
  let lastView = 0, busy = false, booted = false;
  function ev(e) { e.at = Date.now(); feed.unshift(e); if (feed.length > 400) feed.length = 400; return e; }
  const dayKey = t => new Date(t + 3600e3).toISOString().slice(0, 10);
  const perDay = {}, primed = {};
  const cap = s => { const k = s + '|' + dayKey(Date.now()); perDay[k] = (perDay[k] || 0) + 1; return perDay[k] <= 5; };   // max 5 alerts per market per day

  function analyse(kind) {
    const nv = {}, md = LIVE.M;
    for (const s of LIVE.SYMS) { nv[s] = {}; for (const L of Object.values(AN.LANES)) { try { const v = AN.laneView(s, L, md[s], md[s].spread, LIVE.dpOf(s)); if (v) nv[s][L.key] = v; } catch (e) { log('[gs] analyse ' + s + ' ' + L.key + ' ' + e.message); } } }
    const first = kind === 'boot' && !booted; booted = true;   // after a (re)start: remember what is already there, no flood of old events
    for (const s of LIVE.SYMS) for (const [ln, v] of Object.entries(nv[s])) {
      const lname = AN.LANES[ln].name, syn = !!LIVE.SYN[s], synFirst = syn && !primed[s + '|' + ln]; if (syn) primed[s + '|' + ln] = 1;   /* v1.9.25 synthetics: feed only (no alerts, no results) */
      for (const z of v.gaps) {
        const prev = seen[z.id]; if (prev === z.st) continue; seen[z.id] = z.st; if (first) continue;
        if (synFirst) continue;   /* synthetics just loaded: remember what is there, no flood of old gaps */
        if (syn && !(z.st === 'fresh' || z.st === 'touched' || z.st === 'invalid')) continue;
        const side = z.d > 0 ? 'BUY' : 'SELL', zone = `${z.bot}–${z.top}`;
        if (!prev && (z.st === 'fresh' || z.st === 'touched')) ev({ type: 'gap', sym: s, lane: ln, d: z.d, grade: z.grade, text: `New ${v.tf} ${z.kind} ${z.d > 0 ? 'bullish' : 'bearish'} gap ${zone} · grade ${z.grade}${z.fake ? ' · ⚠ fake candle (' + z.fake.join(', ') + ')' : ''}${z.news ? ' · 📰 news candle' : ''}` });
        else if (z.st === 'touched' && prev === 'fresh') ev({ type: 'touch', sym: s, lane: ln, d: z.d, grade: z.grade, text: `Price reached the ${v.tf} ${z.kind} gap ${zone} · waiting for a confirmation candle` });
        else if (z.st === 'done' && prev === 'setup') ev({ type: 'result', sym: s, lane: ln, d: z.d, text: `${side} setup ${z.result === 'win' ? 'hit TP ✅' : z.result === 'loss' ? 'hit SL ❌' : 'closed on time stop'} · ${v.tf} ${z.kind} gap ${zone}` });
        else if (z.st === 'invalid') ev({ type: 'invalid', sym: s, lane: ln, d: z.d, text: `${v.tf} ${z.kind} gap ${zone} FAILED (closed through)${z.kind === 'FVG' ? ' → flips to an inverse gap (iFVG)' : ''}` });
        else if (z.st === 'setup' && z.skip) { if (z.setup && Date.now() - z.setup.t < 3 * 3600e3) ev({ type: 'skip', sym: s, lane: ln, d: z.d, text: `⚠ ${side} setup SKIPPED · ${v.tf} ${z.kind} gap ${zone} has a fake candle (${(z.fake || []).join(', ')})` }); }   // v1.9.18
        else if (z.st === 'setup' && z.setup && Date.now() - z.setup.t < 3 * 3600e3) {
          const S = z.setup; ev({ type: 'setup', sym: s, lane: ln, d: z.d, grade: z.grade, text: `${side} setup · ${lname} · entry ${S.entry} · SL ${S.sl} · TP ${S.tp} (1R) · grade ${z.grade}` });
          if (!trades.some(t => t.id === z.id)) trades.unshift({ id: z.id, sym: s, lane: ln, d: z.d, kind: z.kind, grade: z.grade, entry: S.entry, sl: S.sl, tp: S.tp, t: S.t, until: S.until, costPx: v.cost, st: 'open' });
          if (z.grade !== 'C' && cap(s)) emit({ id: 'gs-' + z.id, sym: s, title: `🎯 GAP SNIPER ${z.d > 0 ? '🟢' : '🔴'} ${side} ${s} · ${lname} · grade ${z.grade}`, body: `Entry ${S.entry} · ⛔ SL ${S.sl} · TP ${S.tp} (1R)\n${v.tf} ${z.kind} gap ${zone}. Watch-only — check the 4 agents first.` });
        }
      }
      if (v.forming && !syn) {
        const f = v.forming, id = `${s}|${ln}|${f.t0}|${f.d}`; let pk = peeks.find(p => p.id === id);
        if (!pk) {
          pk = { id, sym: s, lane: ln, d: f.d, t0: f.t0, closeAt: f.closeAt, px: v.future.px, st: 'open', costPx: v.cost, atr: v.future.atr, seen: Date.now(), pct0: f.pct, surv0: f.survive };
          peeks.unshift(pk);
          if (!first) ev({ type: 'peek', sym: s, lane: ln, d: f.d, text: `⚡ ${v.tf} ${f.d > 0 ? 'bullish' : 'bearish'} gap FORMING (${f.pct}% of the candle done${f.survive != null ? ` · ${f.survive}% chance it stays to the close` : ''}) · closes ${WAT(f.closeAt)} WAT` });
        }
        // one alert per early gap, when its survival chance first reaches 80% (4H and Daily gaps — 1H gaps are too many)
        if (!pk.pushed && ln !== 'INTRADAY' && f.survive != null && f.survive >= 80) { pk.pushed = Date.now(); if (first) continue;   // already ≥ 80% when Gap Sniper started → no late alert
          if (cap(s)) emit({ id: 'gs-pk-' + id, sym: s, title: `⚡ GAP SNIPER ${s} ${v.tf} gap forming ${f.d > 0 ? 'UP' : 'DOWN'} · ${f.survive}% stays`, body: `The ${v.tf} candle closing ${WAT(f.closeAt)} WAT is making a ${f.d > 0 ? 'bullish' : 'bearish'} gap ${f.bot}–${f.top}. ${f.survive}% chance it is still there at the close. Not a buy/sell signal on its own.` }); }
      }
    }
    // v1.9.16 🔭 forecasts: record each one, check it when the next candle closes (honest live record)
    for (const s of LIVE.SYMS) for (const [ln, v] of Object.entries(nv[s])) { const f = v.proj; if (!f) continue; const id = `${s}|${ln}|${f.t2}|${f.d}`;
      if (!projs.some(x => x.id === id)) { projs.unshift({ id, sym: s, lane: ln, d: f.d, t2: f.t2, edge: f.edge, atr: f.atr, p: f.p, st: 'open', seen: Date.now() });
        if (!first && ln !== 'INTRADAY') ev({ type: 'proj', sym: s, lane: ln, d: f.d, text: `🔭 ${v.tf} gap forecast ${f.d > 0 ? 'UP' : 'DOWN'}: next candle completes a gap ${f.p}% of the time (zone ${f.bot}–${f.top}) · not a trade` }); } }
    for (const x of projs) { if (x.st !== 'open') continue; const g = LIVE.M[x.sym][AN.LANES[x.lane].G]; const i = g.findIndex(b => b.t === x.t2);
      if (i < 0) { if (Date.now() - x.seen > 10 * 864e5) x.st = 'void'; continue; } const b3 = g[i + 1]; if (!b3) continue;
      x.held = (x.d > 0 ? b3.l - x.edge : x.edge - b3.h) >= 0.1 * x.atr; x.st = 'done'; }
    if (projs.length > 3000) projs.length = 3000;
    // v1.9.16 🧪 OWNER-ONLY TEST (Daily LONE GAP + DAILY FADE): recorded + followed honestly, alerts ONLY to the owner's phones, never in the shared feed
    try { for (const sg of TEST.scan(LIVE.M, LIVE.SYMS.filter(s => !LIVE.SYN[s]), LIVE.dpOf)) { if (tests.some(t => t.id === sg.id)) continue;
        const t = { ...sg, st: 'open', costPx: AN.costOf(sg.sym, LIVE.M[sg.sym].spread), seen: Date.now() }; tests.unshift(t);
        if (!first || Date.now() - sg.fillT < 12 * 3600e3) emitOwner({ id: 'gs-t-' + t.id, sym: t.sym, title: `🧪 OWNER TEST · ${t.type === 'LONE' ? 'LONE GAP' : 'DAILY FADE'} ${t.d > 0 ? '🟢 LONG' : '🔴 SHORT'} ${t.sym}`,
          body: `Entry ≈ ${t.entry} (today's Daily open) · ⛔ SL ${t.sl} · ${t.type === 'LONE' ? `no fixed TP: exit when a Daily candle closes back beyond ${t.edge}` : `TP ${t.tp} (2R)`}. TEST only · members don't see it · no auto-trade.` }); }
      for (const t of tests) { if (t.st !== 'open') continue; TEST.follow(t, LIVE.M);
        if (t.st !== 'open' && t.st !== 'void') emitOwner({ id: 'gs-tr-' + t.id, sym: t.sym, title: `🧪 TEST ${t.type === 'LONE' ? 'LONE GAP' : 'DAILY FADE'} ${t.sym} ${t.d > 0 ? 'LONG' : 'SHORT'} closed · ${t.r >= 0 ? '+' : ''}${t.r}R`, body: `Exit ${t.exit}${t.why ? ' (' + t.why + ')' : ''} · entry ${t.entry}. Owner TEST record.` }); }
      if (tests.length > 500) tests.length = 500;
    } catch (e) { log('[gs] test ' + e.message); }
    if (peeks.length > 3000) peeks.length = 3000; if (trades.length > 3000) trades.length = 3000;
    VIEW = nv; resolve();
    const ids = Object.keys(seen); if (ids.length > 8000) for (const k of ids.slice(0, ids.length - 6000)) delete seen[k];
    save('feed.json', feed); save('trades.json', trades); save('peeks.json', peeks); save('seen.json', seen); save('projs.json', projs); save('tests.json', tests);
  }
  // live tracking: TP 1R / SL (SL first if both in one 15m bar) / time stop, costs included
  function resolve() {
    for (const t of trades) { if (t.st !== 'open') continue; const b = LIVE.M[t.sym].M15; const risk = Math.abs(t.entry - t.sl); if (!(risk > 0)) { t.st = 'void'; continue; }
      for (const x of b) { if (x.t < t.t) continue; const hitS = t.d > 0 ? x.l <= t.sl : x.h >= t.sl, hitT = t.d > 0 ? x.h >= t.tp : x.l <= t.tp;
        if (hitS) { t.st = 'loss'; t.r = -1; t.end = x.t; break; } if (hitT) { t.st = 'win'; t.r = 1; t.end = x.t; break; }
        if (x.t + 15 * 60e3 >= t.until) { t.st = 'time'; t.r = (x.c - t.entry) * t.d / risk; t.end = x.t; break; } }
      if (t.st !== 'open') t.r = +(t.r - t.costPx / risk).toFixed(3); }
    for (const p of peeks) { if (p.st !== 'open' || Date.now() < p.closeAt + 60e3) continue; const L = AN.LANES[p.lane], g = LIVE.M[p.sym][L.G]; const i = g.findIndex(b => b.t === p.t0); if (i < 2) { if (Date.now() - p.closeAt > 864e5) p.st = 'void'; continue; }
      const b0 = g[i - 2], b2 = g[i]; p.held = p.d > 0 ? b2.l > b0.h : b2.h < b0.l; p.move = +(((b2.c - p.px) * p.d - p.costPx) / p.atr).toFixed(3); p.st = 'done'; }
  }
  function stats() {
    const done = trades.filter(t => ['win', 'loss', 'time'].includes(t.st)), pk = peeks.filter(p => p.st === 'done'), pp = pk.filter(p => p.surv0 != null);
    const by = k => { const o = {}; for (const t of done) { const x = o[t[k]] = o[t[k]] || { n: 0, w: 0, r: 0 }; x.n++; if (t.r > 0) x.w++; x.r += t.r; } for (const x of Object.values(o)) x.r = +x.r.toFixed(2); return o; };
    return { since: START.t, setups: { n: done.length, wins: done.filter(t => t.r > 0).length, r: +done.reduce((s, t) => s + t.r, 0).toFixed(2), open: trades.filter(t => t.st === 'open').length, byLane: by('lane'), byGrade: by('grade') },
      peeks: { n: pk.length, held: pk.filter(p => p.held).length, avgMove: pk.length ? +(pk.reduce((s, p) => s + p.move, 0) / pk.length).toFixed(3) : 0, predicted: pp.length ? Math.round(pp.reduce((s, p) => s + p.surv0, 0) / pp.length) : null },
      proj: (() => { const o = {}; for (const x of projs) { if (x.st !== 'done') continue; const q = o[x.lane] = o[x.lane] || { n: 0, held: 0, p: 0 }; q.n++; q.held += x.held ? 1 : 0; q.p += x.p; } for (const q of Object.values(o)) q.p = Math.round(q.p / q.n); return o; })(),
      recent: trades.slice(0, 60) };
  }
  // v1.9.16 owner-only TEST record
  function testRec() { const o = { LONE: { n: 0, w: 0, r: 0, open: 0 }, FADE: { n: 0, w: 0, r: 0, open: 0 } }; for (const t of tests) { const q = o[t.type]; if (!q) continue; if (t.st === 'open') { q.open++; continue; } if (t.st === 'void') continue; q.n++; if (t.r > 0) q.w++; q.r += t.r; } for (const q of Object.values(o)) q.r = +q.r.toFixed(2); return o; }
  const testsLive = () => tests.filter(t => t.st === 'open' || Date.now() - (t.end || 0) < 3 * 864e5);
  function overview() {
    const out = [];
    for (const s of LIVE.SYMS) { const m = LIVE.M[s], px = m.form.M15 ? m.form.M15.c : (m.M15.length ? m.M15[m.M15.length - 1].c : null); if (px == null) continue;
      const dOpen = m.form.D ? m.form.D.o : null, lanes = {};
      for (const [ln, v] of Object.entries(VIEW[s] || {})) {
        const act = v.gaps.filter(z => z.st === 'fresh' || z.st === 'touched'), set = v.setups.filter(z => Date.now() < z.setup.until).sort((a, b) => b.setup.t - a.setup.t)[0];
        const up = v.future.levels.filter(l => l.side === 'up').sort((a, b) => a.distA - b.distA)[0], dn = v.future.levels.filter(l => l.side === 'down').sort((a, b) => a.distA - b.distA)[0];
        lanes[ln] = { gaps: act.length, bull: act.filter(z => z.d > 0).length, bear: act.filter(z => z.d < 0).length, touched: act.filter(z => z.st === 'touched').length, best: act.reduce((b, z) => b === 'A' || z.grade === 'A' ? 'A' : b === 'B' || z.grade === 'B' ? 'B' : 'C', act.length ? 'C' : null),
          forming: v.forming, proj: v.proj, cp: (v.cpLast || []).filter(x => x.dir).map(x => [x.name, x.dir]).slice(0, 1), setup: set ? { d: set.d, grade: set.grade, ...set.setup } : null, trend: v.trendB, up, dn, band: v.future.band };
      }
      out.push({ s, syn: !!LIVE.SYN[s], name: LIVE.NAME[s] || s.slice(0, 3) + '/' + s.slice(3), dp: LIVE.dpOf(s), px, chg: dOpen ? +((px - dOpen) / dOpen * 100).toFixed(2) : 0, spread: m.spread || (m.form.H1 && m.form.H1.spc / 1e5) || null, nw: soonOf(s), lanes });
    }
    return out;
  }
  // ───────── start / stop (memory on the free server)
  function start(why) {
    if (LIVE.running()) return; booted = false; VIEW = {}; log('[gs] Gap Sniper started (' + why + ')');
    LIVE.boot(kind => { if (busy) return; busy = true; try { analyse(kind); } finally { busy = false; } }).catch(e => log('[gs] boot ' + e.message));
  }
  function stop(why) { if (!LIVE.running()) return; LIVE.stop(); VIEW = {}; log('[gs] Gap Sniper stopped (' + why + ') — candles freed'); }
  const touch = () => { lastView = Date.now(); start('opened'); };
  setInterval(() => { if (LIVE.running() && !cfg.always && Date.now() - lastView > IDLE) stop('3 idle hours'); }, 5 * 60e3).unref?.();
  if (cfg.always) setTimeout(() => start('24/7 on'), 3 * 60e3).unref?.();

  const status = () => ({ ...LIVE.status(), markets: Object.keys(VIEW).length, always: !!cfg.always, idleH: IDLE / 3600e3 });
  // returns { code, body } or null. `who` = 'owner' | 'member' (the member already passed the Prime feature lock)
  function route(p, q, who, method, body) {
    if (p === '/gs/api/me') { touch(); return { code: 200, body: { ok: true, owner: who === 'owner', v: '1.4.1', ...status() } }; }
    if (p === '/gs/api/syn') { touch(); LIVE.synTouch(); return { code: 200, body: { ok: true, ...status() } }; }   // v1.9.25
    if (p === '/gs/api/overview') { touch(); if (q.get('syn')) LIVE.synTouch(); return { code: 200, body: { t: Date.now(), ready: LIVE.status().ready, list: overview(), news: topNews(), st: status(), owner: who === 'owner', ...(who === 'owner' ? { tests: testsLive() } : {}) } }; }
    if (p === '/gs/api/market') { touch(); const s = q.get('s'), ln = q.get('lane') || 'INTRADAY'; if (LIVE.SYN[s]) LIVE.synTouch(); const v = VIEW[s] && VIEW[s][ln]; if (!v) return { code: 404, body: { error: 'not ready' } };
      let fm = v.forming; if (fm) { const pk = peeks.find(x => x.id === `${s}|${ln}|${fm.t0}|${fm.d}`); fm = { ...fm, seen: pk ? pk.seen : null }; }
      return { code: 200, body: { s, name: LIVE.NAME[s] || s, dp: LIVE.dpOf(s), spread: LIVE.M[s].spread || (LIVE.M[s].form.H1 && LIVE.M[s].form.H1.spc / 1e5) || null, ...v, bars: barsOf(s, ln), nextc: nextOf(s, ln), news: newsOf(s), forming: fm, feed: feed.filter(e => e.sym === s).slice(0, 20), ...(who === 'owner' ? { tests: tests.filter(t => t.sym === s).slice(0, 6), testInfo: { LONE: TEST.LONE, FADE: TEST.FADE }, testRec: testRec() } : {}) } }; }
    if (p === '/gs/api/feed') { touch(); return { code: 200, body: { feed: feed.slice(0, 200) } }; }
    if (p === '/gs/api/stats') { touch(); return { code: 200, body: { ...stats(), ...(who === 'owner' ? { tests: tests.slice(0, 40), testRec: testRec(), testInfo: { LONE: TEST.LONE, FADE: TEST.FADE } } : {}) } }; }
    if (p === '/gs/api/cfg' && method === 'POST') {
      if (who !== 'owner') return { code: 403, body: { error: 'Owner only' } };
      if (typeof body.always === 'boolean') { cfg.always = body.always; save('cfg.json', cfg); if (cfg.always) start('24/7 on'); else lastView = Date.now(); }
      return { code: 200, body: { ok: true, always: cfg.always } };
    }
    return null;
  }
  return { route, status, start, stop, _analyse: analyse, _john: () => { const st = stats().setups; return { st, feed: feed.slice(0, 6).map(e => (e.sym || '') + (e.lane ? ' ' + e.lane : '') + ': ' + e.text) }; } };   // v1.9.29
};
