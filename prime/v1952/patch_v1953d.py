# v1.9.53d 🧲 WYCKOFF ENGINE "very very advanced": H4 warnings with ⭐ trend, 🎯 SPRING II owner-TEST lane, checks after every H4 close, Jarvis Watch on lane trades.
import shutil
B='/home/user/prime/app/src/'
def rep(f,a,b,n=1):
    p=B+f; s=open(p).read(); c=s.count(a); assert c==n,(f,a[:70],c); s=s.replace(a,b); open(p,'w').write(s)
s=open(B+'server.js').read(); assert 'v1.9.53d' not in s and 'v1.9.53c' in s
a=s.index('// v1.9.53b 🧲 WYCKOFF EARLY WARNINGS'); e0=s.index("setInterval(() => { try { WYW.track(); } catch (e) { } }, 120e3).unref?.();"); e=e0+len("setInterval(() => { try { WYW.track(); } catch (e) { } }, 120e3).unref?.();")
NEW = r"""// v1.9.53d 🧲 WYCKOFF ENGINE — early warnings (H4, ⭐ = Daily trend agrees) + 🎯 SPRING II owner-TEST lane (the only version that won in both test years). Never auto-traded.
const WYW = require('./lib/wy-warn')({ load, save, S, isdOne, priceOf, log: m => console.log(m),
  costOf: sym => { const a = BY[sym]; return a && a.sprPx != null && isFinite(a.sprPx) ? a.sprPx * 1.3 : 0; },
  markets: () => ON().filter(a => a.cls !== 'synthetic' && a.src !== 'deriv' && S[a.sym] && S[a.sym].snap),
  send: x => { const r = v => (+v).toFixed(x.dp), buy = x.d > 0;
    const title = `🧲 WYCKOFF EARLY WARNING${x.star ? ' ⭐' : ''} · ${buy ? '🟢 BUY side' : '🔴 SELL side'} · ${x.sym} H4`;
    const body = (x.kind === 'C' ? (buy ? `Phase C SPRING: stops under support ${r(x.sup)} were taken and price came back in.` : `Phase C UTAD: stops above resistance ${r(x.res)} were taken and price came back in.`)
      : (buy ? `Phase D SIGN OF STRENGTH: price broke out above the range ${r(x.res)}.` : `Phase D SIGN OF WEAKNESS: price broke out below the range ${r(x.sup)}.`))
      + (x.star ? ' ⭐ The Daily 50/200 trend agrees.' : ' The Daily trend does not agree, so be careful.')
      + ` Level to watch ${r(x.goal)} · cancelled if price goes back past ${r(x.inval)}. ⚠️ Early warning, NOT a trade: no entry, nothing auto-traded.\n🕒 ${watHM(x.at)} WAT`;
    try { const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['isd', 'alerts'])])]; Push.sendTo({ wyw: true, id: x.id, sym: x.sym, title, body, tag: 'magnet', p: 3 }, eps, owner.topic || null).catch(e => console.error('[wyw push]', e.message)); } catch (e) { console.error('[wyw]', e.message); } },
  sendOwner: (t, k) => { try { const r = v => (+v).toFixed(t.dp), buy = t.d > 0;
    const x = k === 'open' ? { title: `🎯 SPRING II · ${buy ? '🟢 BUY' : '🔴 SELL'} ${t.sym} · 🧪 owner TEST`, body: `🧲 H4 ${buy ? 'Spring' : 'UTAD'} + Daily 50/200 trend agrees · Entry ${r(t.entry)} · ⛔ SL ${r(t.sl)} · 🎯 TP ${r(t.tp)} (other side of the range) · time stop 160 h · never auto-traded.\n🕒 ${watHM(t.t)} WAT` }
      : { title: `${t.R > 0 ? '✅' : '❌'} SPRING II ${buy ? 'BUY' : 'SELL'} ${t.sym} · ${t.why === 'TP' ? 'TP hit' : t.why === 'SL' ? 'Stop loss' : 'Time stop'} · ${t.R > 0 ? '+' : ''}${t.R}R`, body: `Closed at ${r(t.exit)} · 🧪 owner TEST lane, costs included.\n🕒 ${watHM(t.end)} WAT` };
    Push.sendOwner({ edge: true, tag: 'dart', p: 4, id: t.id + (k === 'open' ? '' : '-x'), ...x }, owner.endpoints || [], owner.topic || null).catch(e => console.error('[wylane push]', e.message)); } catch (e) { console.error('[wylane]', e.message); } },
  ai: async (x, kind) => { const ctx = px2AiCtx(x.sym, 'owner', true);
    const q = kind === 'lane' ? `A 🎯 SPRING II owner-TEST trade just opened: ${x.d > 0 ? 'BUY' : 'SELL'} ${x.sym} entry ${x.entry} SL ${x.sl} TP ${x.tp} (H4 Wyckoff ${x.d > 0 ? 'Spring' : 'UTAD'} + Daily 50/200 trend agrees; range ${x.sup}–${x.res}).\nIn under 100 words: why it fits Wyckoff, what supports it (zones, trend, money flow), the main risk (news, opposite zone), and what would cancel it.\n\nLIVE DATA:\n${ctx}`
      : `A 🧲 Wyckoff early warning just fired: ${x.sym} H4 ${x.type === 'ACC' ? 'ACCUMULATION' : 'DISTRIBUTION'} Phase ${x.kind} (${x.kind === 'C' ? (x.d > 0 ? 'Spring' : 'UTAD') : (x.d > 0 ? 'Sign of Strength' : 'Sign of Weakness')})${x.star ? ', Daily 50/200 trend agrees' : ', Daily trend does NOT agree'}. Range ${x.sup}–${x.res}, level to watch ${x.goal}, cancelled past ${x.inval}.\nIn under 90 words: what this means, what to wait for before any trade, and the main risk. It is a warning, not a trade.\n\nLIVE DATA:\n${ctx}`;
    const r = await COUNCIL.ask(SAI_SYS, q, false); return r && r.answer ? r.answer.name + ': ' + r.answer.text : null; } });
setTimeout(() => { try { WYW.scan(Date.now(), true); } catch (e) { } setInterval(() => { try { WYW.scan(); } catch (e) { console.error('[wyw]', e.message); } }, 5 * 60e3).unref?.(); }, 6 * 60e3).unref?.();   /* checks right after each new H4 candle, else every 20 min */
setInterval(() => { try { WYW.track(); } catch (e) { } }, 120e3).unref?.();"""
s=s[:a]+NEW+s[e:]; open(B+'server.js','w').write(s)
rep('server.js',"wyw: (() => { try { return WYW.payload(); } catch (e) { return null; } })(),","wyw: (() => { try { return WYW.payload(req.who === 'owner'); } catch (e) { return null; } })(),")
rep('server.js',"  items: () => { const L = [], now = Date.now();","  items: () => { const L = [], now = Date.now();\n    try { for (const t of WYW.openTrades()) L.push({ key: 'W:' + t.id, kind: 'SPRING II (Wyckoff)', sym: t.sym, d: t.d, entry: t.entry, sl: t.sl, tp: t.tp, open: true, pub: false }); } catch (e) { }   /* v1.9.53d Jarvis Watch guards the Spring II trades */")
shutil.copy('/home/user/prime/v1952/src53/wy-warn.js', B+'lib/wy-warn.js')
# app fold
A='public/app.js'; t=open(B+A).read()
i=t.index("    function wywHtml() {   /* v1.9.53b */"); j=t.index("    function watchHtml() {")
NEWH = r"""    function wywHtml() {   /* v1.9.53d 🧲 Wyckoff engine */
      const W = PX && PX.wyw; if (!W) return '<div class="sm mut">Loading…</div>'; const R = W.rec || {}, L = W.list || [], LN = W.lane, f = (v, dp) => (+v).toFixed(dp == null ? 5 : dp);
      const st = x => x.st === 'reached' ? '✅ reached its level' : x.st === 'failed' ? '❌ cancelled' : x.st === 'expired' ? '⏱ expired' : '👀 watching';
      const lane = LN ? `<div class="ownx" style="padding:10px;margin:8px 0;border-radius:12px;border:1px solid rgba(212,175,55,.45)"><div class="sm"><b>🎯 SPRING II · Wyckoff lane · 🧪 owner TEST</b> · never auto-traded</div>
        <div class="sm mut">Rule: H4 Spring / UTAD + Daily 50/200 trend agrees · SL past the Spring ± 0.3 ATR · TP = other side of the range · time stop 160 h.<br>2-year test: ${e2(LN.test || '')}</div>
        <div class="sm" style="margin-top:4px"><b>Live record</b> · ${LN.rec.n} closed · ✅ ${LN.rec.wins} · ❌ ${LN.rec.losses}${LN.rec.win != null ? ' · ' + LN.rec.win + '% win' : ''} · ${LN.rec.R >= 0 ? '+' : ''}${LN.rec.R}R · 🟢 ${LN.rec.open} open</div>
        ${(LN.list || []).map(t => `<div class="sm" style="margin-top:6px;padding-top:6px;border-top:1px solid rgba(255,255,255,.08)"><b>${t.d > 0 ? '🟢 BUY' : '🔴 SELL'} ${e2(t.sym)}</b> · ${t.end ? (t.R > 0 ? '✅ ' : '❌ ') + (t.why === 'TP' ? 'TP hit' : t.why === 'SL' ? 'Stop loss' : 'Time stop') + ' · ' + (t.R > 0 ? '+' : '') + t.R + 'R' : '🟢 Running'}<br><span class="mut">Entry ${f(t.entry, t.dp)} · ⛔ SL ${f(t.sl, t.dp)} · 🎯 TP ${f(t.tp, t.dp)} · ${new Date(t.t).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })} WAT</span>${t.ai ? `<br>🧠 ${e2(t.ai)}` : ''}</div>`).join('') || '<div class="sm mut" style="margin-top:4px">No Spring II trade yet. It fires only on a fresh H4 Spring/UTAD with the Daily trend (about 8 a month across all markets in the test).</div>'}</div>` : '';
      return `<div class="sm mut" style="margin:4px 0 8px">Wyckoff now works by itself: right after every new H4 candle it checks every market and warns you when a <b>Spring / UTAD</b> (Phase C) or a <b>Sign of Strength / Weakness</b> breakout (Phase D) appears. <b>⭐</b> = the Daily 50/200 trend agrees. <b>Early warning, not a trade</b>: no entry, nothing auto-traded. (H1 was dropped: every H1 version lost money in the 2-year test.)</div>${lane}
        <div class="sm"><b>🧲 Early warnings · live record</b> · ${R.n || 0} finished · ✅ ${R.reached || 0} reached · ❌ ${R.failed || 0} cancelled · ⏱ ${R.expired || 0} expired · 👀 ${R.open || 0} watching</div>
        ${L.map(x => `<div class="ownx" style="padding:8px;margin:6px 0;border-radius:10px"><div class="sm"><b>${x.star ? '⭐ ' : ''}${x.d > 0 ? '🟢 BUY side' : '🔴 SELL side'} ${e2(x.sym)} ${e2(x.tf)}</b> · Phase ${e2(x.kind)} ${x.kind === 'C' ? (x.d > 0 ? 'Spring' : 'UTAD') : (x.d > 0 ? 'Sign of Strength' : 'Sign of Weakness')} · ${st(x)}</div>
          <div class="sm mut">${new Date(x.at).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })} WAT · range ${f(x.sup, x.dp)}–${f(x.res, x.dp)} · watch ${f(x.goal, x.dp)} · cancelled past ${f(x.inval, x.dp)}</div>${x.ai ? `<div class="sm" style="margin-top:4px">🧠 ${e2(x.ai)}</div>` : ''}</div>`).join('') || '<div class="sm mut">No warning yet. The first check runs 6 minutes after a restart.</div>'}`;
    }
"""
t=t[:i]+NEWH+t[j:]; open(B+A,'w').write(t)
rep(A,"${sec2('wyw', `🧲 WYCKOFF EARLY WARNINGS · ${(PX && PX.wyw && PX.wyw.rec && PX.wyw.rec.open) || 0} live`, () => wywHtml())}","${sec2('wyw', `🧲 WYCKOFF ENGINE · warnings ${(PX && PX.wyw && PX.wyw.rec && PX.wyw.rec.open) || 0} live${PX && PX.wyw && PX.wyw.lane ? ' · 🎯 Spring II ' + PX.wyw.lane.rec.open + ' open' : ''}`, () => wywHtml())}   <!-- v1.9.53d -->")
print('53d ok')
# a 🧲 warning tap opens PRIME X II (?tab=isd was not handled)
rep(A,"if (q.get('tab') === 'keys' || q.get('tab') === 'agents' || q.get('tab') === 'news') {","if (q.get('tab') === 'isd') setTimeout(() => { try { setTab('isd'); } catch {} }, 900);   /* v1.9.53d */ if (q.get('tab') === 'keys' || q.get('tab') === 'agents' || q.get('tab') === 'news') {")
print('53d tab ok')
