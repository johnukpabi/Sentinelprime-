# Prime v1.5.2 — push alert when a FORMING setup reaches Prime Quality >= 60 (owner request). Display alert only: NOT a signal, never traded.
def sub(p, old, new, cnt=1):
    t = open(p).read(); assert t.count(old) == cnt, (p[-12:], old[:80], t.count(old)); open(p, 'w').write(t.replace(old, new)); print('ok', p.split('/')[-1], old[:45].replace('\n', ' '))
SV = '/home/user/prime/app/src/server.js'; PU = '/home/user/prime/app/src/lib/push.js'; SW = '/home/user/prime/app/src/public/sw.js'; M = '/home/user/prime/app/src/lib/members.js'
# members: endpoints of members that have ALL given sections fully unlocked
sub(M, "  const setCt = (m, ct) =>", "  function endpointsWith(ks) { const out = []; for (const m of Object.values(D.list)) if (!m.off && !expired(m) && m.did && ks.every(k => has(m, k))) out.push(...(m.endpoints || [])); return out; }\n  const setCt = (m, ct) =>")
sub(M, "addEndpoint, dropEndpoint, alertEndpoints, setCt,", "addEndpoint, dropEndpoint, alertEndpoints, endpointsWith, setCt,")
# push: generic targeted send (not logged, not in /api/alerts)
sub(PU, "// OWNER alerts: go ONLY to the owner's own phones", """// TARGETED alerts (v1.5.2 forming alerts): only the given phones + the given ntfy topic. Not logged, never in /api/alerts.
async function sendTo(info, endpoints, topic) {
  const msg = { id: 'x-' + Date.now(), at: Date.now(), ...info };
  const nt = topic ? ntfyTo(topic, msg, ORIGIN) : Promise.resolve(false);
  const mine = subs.filter(s => s.key === keys.pub && endpoints.includes(s.endpoint));
  const res = await Promise.allSettled(mine.map(async s => {
    const aud = new URL(s.endpoint).origin, h = { Authorization: `vapid t=${vapidJWT(aud)}, k=${keys.pub}`, TTL: '3600', Urgency: 'high' };
    let body = null; if (s.p256dh && s.auth) { try { body = encrypt(s, JSON.stringify(msg)); h['Content-Encoding'] = 'aes128gcm'; h['Content-Type'] = 'application/octet-stream'; } catch { body = null; } }
    h['Content-Length'] = String(body ? body.length : 0);
    const r = await fetch(s.endpoint, { method: 'POST', headers: h, body }); if (r.status === 404 || r.status === 410) unsubscribe(s.endpoint); if (!r.ok) throw new Error('push ' + r.status); return 1;
  }));
  const ok = res.filter(r => r.status === 'fulfilled').length; console.log(`[push] FORMING ${info.dir} ${info.sym} Q${info.pq} → ${ok}/${mine.length} phones`);
  return { sent: ok, total: mine.length, ntfy: await nt };
}
// OWNER alerts: go ONLY to the owner's own phones""")
sub(PU, "module.exports = { setGate, sendOwner,", "module.exports = { setGate, sendOwner, sendTo,")
sub(PU, "  if (i.brief) return { t: i.title, b: i.body, tags: 'sunrise', p: 4 };",
 "  if (i.brief) return { t: i.title, b: i.body, tags: 'sunrise', p: 4 };\n  if (i.forming) return { t: `🧩 FORMING · ${i.dir} ${i.sym} · Quality ${i.pq}/100 · NOT A SIGNAL`, b: `Provisional plan (${i.fam}) · Entry ${n(i.entry)} · ⛔ SL ${n(i.sl)} · TP1 ${n(i.tp1)} · progress ${i.pct}%\\nWait for the real signal — do not enter yet.`, tags: 'jigsaw', p: 4 };")
# service worker branch
sub(SW, "      else if (s && s.brief) {", "      else if (s && s.forming) { title = `🧩 FORMING · ${s.dir} ${s.sym} · Quality ${s.pq}/100`; body = `NOT A SIGNAL yet · ${s.fam} · progress ${s.pct}%\\nEntry ${s.entry} · ⛔ SL ${s.sl} · TP1 ${s.tp1}\\nWait for the real signal before entering.`; tag = 'form-' + s.sym; url = '/?tab=forming&sym=' + encodeURIComponent(s.sym); }\n      else if (s && s.brief) {")
# server loop
sub(SV, "Push.setGate(() =>", """// ── v1.5.2 FORMING ALERTS (owner Nov 10: "alerts on a forming on a quality score from 60% upward"). Display alert only — never a
// signal, never sent to cTrader. Once per setup (market + direction); re-arms when quality falls under 55 or the setup goes away.
// Max 3 per market per Lagos day. Goes to the owner's phones + owner ntfy + members with Push alerts AND Forming fully unlocked.
const FORM_ALERT_Q = 60, FORM_ALERT_RESET = 55, FORM_ALERT_DAY = 3, FA = { seeded: false, on: {}, day: '', n: {} };
function formAlerts() {
  if (!S || !Object.keys(S).length) return; let rows; try { rows = formingPayload().markets; } catch { return; }
  const now = Date.now(), day = new Date(now + 3600e3).toISOString().slice(0, 10); if (FA.day !== day) { FA.day = day; FA.n = {}; }
  const fire = [];
  for (const m of rows) {
    const f = m.f, q = f && f.pq && f.pq.q != null ? +f.pq.q : null, pl = f && f.plan, live = f && f.d && pl && q != null && !['closed', 'off', 'go'].includes(f.stage) && !m.open;
    const rec = FA.on[m.sym];
    if (!live || q < FORM_ALERT_RESET || (rec && rec.d !== f.d)) { if (rec && (!live || q < FORM_ALERT_RESET || rec.d !== f.d)) delete FA.on[m.sym]; if (!live || q < FORM_ALERT_RESET) continue; }
    if (q < FORM_ALERT_Q || FA.on[m.sym]) continue;
    FA.on[m.sym] = { d: f.d, at: now, q };
    if (!FA.seeded || !m.live || (FA.n[m.sym] || 0) >= FORM_ALERT_DAY) continue;   // first pass after a restart only remembers what is already up
    FA.n[m.sym] = (FA.n[m.sym] || 0) + 1;
    fire.push({ forming: true, id: 'form-' + m.sym + '-' + now, sym: m.sym, dir: f.d === 1 ? 'BUY' : 'SELL', pq: Math.round(q), band: f.pq.band || '', fam: pl.fam || f.best || 'PRIME', pct: Math.round(f.pct || pl.progress || 0),
      entry: +(+pl.entry).toFixed(m.dp), sl: +(+pl.sl).toFixed(m.dp), tp1: pl.tps && pl.tps[0] != null ? +(+pl.tps[0]).toFixed(m.dp) : null });
  }
  FA.seeded = true;
  for (const info of fire) {
    say('FORM', `🧩 ${info.sym} ${info.dir} forming · Quality ${info.pq}/100 → alert sent (not a signal)`, info.sym, 'info');
    Push.sendTo(info, [...(owner.endpoints || []), ...MB.endpointsWith(['alerts', 'forming'])], owner.topic || null).catch(e => console.error('[form alert]', e.message));
  }
}
setTimeout(() => setInterval(formAlerts, 60e3), 120e3);
Push.setGate(() =>""")
sub(SW, "const CACHE = 'sentinel-fxprime-v1-5-2-lite';", "const CACHE = 'sentinel-fxprime-v1-5-2-falert';")
