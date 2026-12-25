/* SENTINEL PRIVATE — own AI brain for every agent (hybrid quant + AI). NOT Prime's council.
   Default: Pollinations (free, no key, OpenAI format). Override with SP_AI_URL / SP_AI_KEY / SP_AI_MODEL.
   Calls are queued one at a time (free tier); fast agents can skip the queue and fall back to quant-only. */
const URL_ = process.env.SP_AI_URL || 'https://text.pollinations.ai/openai', KEY = process.env.SP_AI_KEY || '', MODEL = process.env.SP_AI_MODEL || 'openai-fast';
/* free tier = 1 reply every 45 s per server IP -> keep a 46 s gap; with an own key the gap is 1.5 s */
const GAP = KEY ? 1500 : 46000;
let stat = { ok: 0, fail: 0, last: null, err: null, ms: 0, limited: 0 }, Q = Promise.resolve(), pending = 0, lastAt = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function raw(messages, { max = 500, timeout = 45000, skipIfBusy } = {}, again) {
  const wait = lastAt + GAP - Date.now(); if (wait > 0) await sleep(wait);
  const t0 = Date.now(); lastAt = t0;
  try {
    const h = { 'Content-Type': 'application/json' }; if (KEY) h.Authorization = 'Bearer ' + KEY;
    const r = await fetch(URL_, { method: 'POST', headers: h, body: JSON.stringify({ model: MODEL, messages, max_tokens: max, temperature: 0.2 }), signal: AbortSignal.timeout(timeout) });
    if (r.status === 402 || r.status === 429) { const tx = await r.text().catch(() => ''), m = tx.match(/[Rr]etry after (\d+)/); stat.limited++; lastAt = Date.now() + (m ? +m[1] * 1000 : GAP) - GAP + 1500;
      if (!again && !skipIfBusy) { await sleep(Math.max(0, lastAt + GAP - Date.now())); return raw(messages, { max, timeout }, true); } throw new Error('free AI limit (1 reply / 45 s)'); }
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json(), m = j.choices && j.choices[0] && j.choices[0].message; if (!m) throw new Error('no answer');
    stat.ok++; stat.last = Date.now(); stat.err = null; stat.ms = Date.now() - t0; return String(m.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  } catch (e) { stat.fail++; stat.err = e.message; throw e; }
}
function chat(messages, opt = {}) {
  if (opt.skipIfBusy && (pending || Date.now() - lastAt < GAP)) return Promise.reject(new Error('ai busy'));
  pending++; const run = Q.then(() => raw(messages, opt)); Q = run.catch(() => {});
  return run.finally(() => { pending--; });
}
async function say(system, user, max = 350, opt = {}) { try { return (await chat([{ role: 'system', content: system }, { role: 'user', content: user }], { max, ...opt })).slice(0, 1500); } catch (e) { return ''; } }
async function json(system, user, max = 600, opt = {}) {
  for (let k = 0; k < 2; k++) {
    let t; try { t = await chat([{ role: 'system', content: system + '\nReply with ONE JSON object only. No markdown, no extra text.' }, { role: 'user', content: user }], { max, ...opt }); } catch (e) { if (opt.skipIfBusy || k) return null; continue; }
    const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b <= a) continue;
    try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { }
  }
  return null;
}
module.exports = { chat, say, json, busy: () => pending > 0, status: () => ({ provider: KEY ? 'own key' : 'pollinations (free · 1 reply / 45 s)', model: MODEL, ...stat, queue: pending, gapS: GAP / 1000 }) };
