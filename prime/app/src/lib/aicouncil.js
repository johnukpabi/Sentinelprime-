// v1.9.48 🧠 JARVIS AI COUNCIL for 🏦 Institutional S&D (owner Nov 15: "add Jarvis, Grok, ChatGPT, DeepSeek … every available AI").
// Jarvis = the chief: he sends the best zones to every AI seat, collects their votes (TAKE / WATCH / SKIP) and merges them with the
// 16-part zone score. Seats: GPT (OpenAI GPT-OSS, free) · DeepSeek · Grok · Gemini · Kimi · Llama · Qwen · free mix.
// OWNER-ONLY 🧪 TEST: never a member signal, never auto-trades, never changes a Prime rule. Every vote is tracked on live prices
// (fill at the zone, stop beyond it, target 1.5R, spread counted), so each AI gets an honest win/loss record.
// Keys are pasted by the owner in the Owner panel (never in chat), stored in data/aikeys.json (chmod 600), never sent to any phone.
'use strict';
const fs = require('fs'), path = require('path');
const SEATS = [
  { k: 'gpt', name: 'GPT', ic: '🟢', by: 'OpenAI GPT-OSS 120B', how: 'free — no key needed (NVIDIA or Groq key upgrades it to the 120B model)' },
  { k: 'deepseek', name: 'DeepSeek', ic: '🐋', by: 'DeepSeek V4.1', how: 'your own DeepSeek key (platform.deepseek.com), or a free NVIDIA key (build.nvidia.com)' },
  { k: 'kimi', name: 'Kimi', ic: '🌙', by: 'Moonshot Kimi K2.6', how: 'free NVIDIA key' },
  { k: 'nemotron', name: 'Nemotron', ic: '🟩', by: 'NVIDIA Nemotron 3 Ultra 550B', how: 'free NVIDIA key (or OpenRouter key)' },
  { k: 'mistral', name: 'Mistral', ic: '🌀', by: 'Mistral Large 4', how: 'free NVIDIA key' },
  { k: 'glm', name: 'GLM', ic: '🔶', by: 'Zhipu GLM 5.3', how: 'free NVIDIA key' },
  { k: 'minimax', name: 'MiniMax', ic: '🔺', by: 'MiniMax M3.1', how: 'free NVIDIA key' },
  { k: 'qwen', name: 'Qwen', ic: '🔷', by: 'Alibaba Qwen 3.8', how: 'free Groq key (console.groq.com)' },
  { k: 'gemini', name: 'Gemini', ic: '✨', by: 'Google Gemini', how: 'Gemini key (aistudio.google.com, free) or John\'s Gemini key' },
  { k: 'llama', name: 'Llama', ic: '🦙', by: 'Llama (Groq or NVIDIA Llama-Nemotron)', how: 'free Groq or NVIDIA key' },
  { k: 'grok', name: 'Grok', ic: '✖️', by: 'xAI Grok', how: 'xAI key (console.x.ai) — needs xAI credit' },
  { k: 'mix', name: 'Free mix', ic: '🎲', by: 'OpenRouter free models', how: 'free OpenRouter key (openrouter.ai/keys)' },
];
const KEYS = ['deepseek', 'nvidia', 'xai', 'openrouter', 'groq', 'gemini'];
const DS = 'https://api.deepseek.com/chat/completions';
const NV = 'https://integrate.api.nvidia.com/v1/chat/completions', GQ = 'https://api.groq.com/openai/v1/chat/completions', OR = 'https://openrouter.ai/api/v1/chat/completions', XA = 'https://api.x.ai/v1/chat/completions';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const wat = t => new Date(t + 3600e3).toISOString().slice(5, 16).replace('T', ' ');

module.exports = function makeCouncil({ dataDir, load, save, log = () => {}, emitOwner = () => {} }) {
  const KF = path.join(dataDir, 'aikeys.json');
  let K = {}; try { K = JSON.parse(fs.readFileSync(KF, 'utf8')) || {}; } catch (e) { K = {}; }
  const D = Object.assign({ runs: 0, at: 0, err: null, seat: {}, rev: {}, rec: [], on: true, alerts: true }, load('council.json', {}) || {});
  let saveT = null; const keep = () => { clearTimeout(saveT); saveT = setTimeout(() => { if (D.rec.length > 400) D.rec = D.rec.slice(-400); const rv = Object.entries(D.rev); if (rv.length > 300) D.rev = Object.fromEntries(rv.sort((a, b) => b[1].t - a[1].t).slice(0, 300)); save('council.json', D); }, 3000); saveT.unref && saveT.unref(); };
  const key = k => { const v = String(K[k] || '').trim(); if (v) return v; if (k === 'gemini' || k === 'groq') { try { const a = load('aibot.json', {}) || {}, x = String(a.key || ''); if (k === 'gemini' && /^(AIza|AQ\.)/.test(x)) return x; if (k === 'groq' && /^gsk_/.test(x)) return x; } catch (e) { } } return ''; };
  function setKeys(obj) {
    for (const k of KEYS) if (obj && Object.prototype.hasOwnProperty.call(obj, k)) { const v = String(obj[k] || '').trim(); if (!v || v === 'clear') delete K[k]; else if (/^[\w.\-:]{12,300}$/.test(v)) K[k] = v; else throw new Error('That ' + k + ' key does not look right'); }
    fs.writeFileSync(KF, JSON.stringify(K)); try { fs.chmodSync(KF, 0o600); } catch (e) { }
    setTimeout(() => refreshModels().catch(() => {}), 500);
    return keyView();
  }
  const keyView = () => Object.fromEntries(KEYS.map(k => [k, key(k) ? (K[k] ? 'set' : 'from John') : '']));

  const https = require('https');
  function post1(url, body, hdr, ms) {   // plain https (Node's fetch is not reliable on the host)
    return new Promise((res, rej) => { const u = new URL(url), data = JSON.stringify(body);
      const rq = https.request({ host: u.host, path: u.pathname + u.search, method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data), 'User-Agent': 'SentinelFXPrime/1.9.49', Accept: 'application/json', ...hdr } }, r => {
        let t = ''; r.setEncoding('utf8'); r.on('data', c => { t += c; if (t.length > 2e6) rq.destroy(); }); r.on('end', () => { if (r.statusCode >= 400) return rej(new Error('HTTP ' + r.statusCode + ' ' + t.slice(0, 160))); try { const j = JSON.parse(t); if (j && j.status === 402) return rej(new Error('HTTP 402 ' + t.slice(0, 160))); res(j); } catch (e) { rej(new Error('bad JSON ' + t.slice(0, 80))); } }); });
      rq.setTimeout(ms || 110000, () => rq.destroy(new Error('timeout'))); rq.on('error', rej); rq.end(data); });
  }
  async function post(url, body, hdr, ms) {
    try { return await post1(url, body, hdr, ms); }
    catch (e) { if (/^HTTP 50[23]/.test(String(e.message))) { await sleep(4000); return post1(url, body, hdr, ms); } const w = /HTTP (402|429)[\s\S]*?(?:after |retry.{0,12}?)(\d{1,3})\s*s/i.exec(e.message); if (w && +w[2] <= 60) { await sleep((+w[2] + 1) * 1000); return post1(url, body, hdr, ms); } throw e; }
  }
  const DEAD0 = new Map(), DEAD = { has: k => { const t = DEAD0.get(k); if (t && Date.now() - t > 3600e3) { DEAD0.delete(k); return false; } return !!t; }, add: k => DEAD0.set(k, Date.now()), clear: () => DEAD0.clear() };   // v1.9.49 models a provider said are gone / not allowed (404, 410) — skipped until the next model-list check
  async function oai(url, k, models, sys, user, extra) {
    let err; const ms = models.filter(m => !DEAD.has(url + '|' + m)); if (!ms.length) throw new Error('no model available on this key');
    for (const model of ms) {
      const go = async x => { const j = await post(url, { model, temperature: 0.2, max_tokens: 3500, messages: [{ role: 'system', content: sys }, { role: 'user', content: user }], ...(x || {}) }, k ? { Authorization: 'Bearer ' + k } : {});
        const m = ((j.choices || [])[0] || {}).message || {}; let t = String(m.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim(); if (!t) t = String(m.reasoning_content || m.reasoning || '').trim(); if (!t) throw new Error('empty answer'); return { text: t, model }; };
      try { try { return await go(extra); } catch (e) { if (extra && /^HTTP 400/.test(String(e.message))) return await go(null); throw e; } }
      catch (e) { err = e; if (/^HTTP (404|410)|Not Found|not found|does not exist|end of life|deprecated/i.test(String(e.message))) DEAD.add(url + '|' + model); }
    } throw err || new Error('no model');
  }
  async function gemini(k, sys, user) {
    let err; for (const model of gemPick()) {
      try { const j = await post(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { contents: [{ role: 'user', parts: [{ text: user }] }], systemInstruction: { parts: [{ text: sys }] }, generationConfig: { temperature: 0.2, maxOutputTokens: 1400 } }, { 'x-goog-api-key': k });
        const t = (((((j.candidates || [])[0] || {}).content || {}).parts) || []).map(p => p.text || '').join(''); if (!t.trim()) throw new Error('empty'); return { text: t, model }; }
      catch (e) { err = e; }
    } throw err;
  }
  // v1.9.48 the free no-key AI (Pollinations) takes ONE request at a time → queue every call, keep a gap, retry when it says FREE_LIMIT
  let pq = Promise.resolve(), pLast = 0;
  function polli(s, u) {
    const job = pq.then(async () => { let err;
      for (let k = 0; k < 3; k++) { const gap = 46000 - (Date.now() - pLast); if (gap > 0) await sleep(gap);
        try { const r = await oai('https://text.pollinations.ai/openai', '', ['openai'], s, u, { private: true }); pLast = Date.now(); return r; }
        catch (e) { err = e; pLast = Date.now(); if (!/40[29]|429|FREE_LIMIT|rate|limit/i.test(String(e.message))) throw e; await sleep(46000); } }
      throw err; });
    pq = job.catch(() => {}); return job;
  }
  // v1.9.49 owner's own DeepSeek key (api.deepseek.com) - fast mode first, then the normal model names
  async function dsAsk(k, s, u) {
    try { return await oai(DS, k, ['deepseek-v4-flash'], s, u, { thinking: { type: 'disabled' } }); }
    catch (e) { if (/HTTP 40[12]/.test(String(e.message))) throw e; return oai(DS, k, ['deepseek-v4-flash', 'deepseek-chat', 'deepseek-v4-pro'], s, u); }
  }
  const gemPick = () => { const pref = ['gemini-flash-lite-latest', 'gemini-flash-latest', 'gemini-2.5-flash-lite']; const ids = M.gemini; if (!ids) return pref; const out = pref.filter(x => ids.includes(x)); ids.filter(x => /^gemini-\d[\d.]*-flash(-lite)?$/.test(x) && !out.includes(x)).sort().reverse().slice(0, 2).forEach(x => out.push(x)); return out.length ? out : pref; };
  // v1.9.49 every provider's LIVE model list is read (on start, after a key is saved, every 6 h) so a retired model never breaks a seat
  const M = {}, MURL = { nvidia: 'https://integrate.api.nvidia.com/v1/models', groq: 'https://api.groq.com/openai/v1/models', openrouter: 'https://openrouter.ai/api/v1/models', xai: 'https://api.x.ai/v1/models' };
  function get1(url, k) { return new Promise(res => { try { const u = new URL(url); const rq = https.get({ host: u.host, path: u.pathname, headers: { Accept: 'application/json', 'User-Agent': 'SentinelFXPrime/1.9.49', ...(k ? { Authorization: 'Bearer ' + k } : {}) } }, r => { let t = ''; r.setEncoding('utf8'); r.on('data', c => { t += c; if (t.length > 4e6) rq.destroy(); }); r.on('end', () => { try { const j = JSON.parse(t); res(r.statusCode < 400 ? (j.data || []).map(x => String(x.id || '')).filter(Boolean) : null); } catch (e) { res(null); } }); }); rq.setTimeout(30000, () => rq.destroy()); rq.on('error', () => res(null)); } catch (e) { res(null); } }); }
  async function refreshModels() { for (const p of Object.keys(MURL)) { const k = key(p); if (!k) { delete M[p]; continue; } const ids = await get1(MURL[p], k); if (ids && ids.length) M[p] = ids; }
    const gk = key('gemini'); if (gk) { const g = await new Promise(res => { const rq = https.get({ host: 'generativelanguage.googleapis.com', path: '/v1beta/models?pageSize=300', headers: { 'x-goog-api-key': gk } }, r => { let t = ''; r.on('data', c => t += c); r.on('end', () => { try { res((JSON.parse(t).models || []).filter(x => (x.supportedGenerationMethods || []).includes('generateContent')).map(x => String(x.name).replace('models/', ''))); } catch (e) { res(null); } }); }); rq.setTimeout(30000, () => rq.destroy()); rq.on('error', () => res(null)); }); if (g && g.length) M.gemini = g; }
    DEAD.clear(); log('[council] model lists ' + Object.entries(M).map(([p, v]) => p + ' ' + v.length).join(' · ')); }
  setTimeout(() => refreshModels().catch(() => {}), 20000).unref?.(); setInterval(() => refreshModels().catch(() => {}), 6 * 3600e3).unref?.();
  // preferred names first (only if the provider still lists them), then the newest matching live model
  const pick = (p, pref, rx) => { const ids = M[p]; if (!ids) return pref; const out = pref.filter(x => ids.includes(x)); if (rx) ids.filter(x => rx.test(x) && !out.includes(x) && !/embed|guard|safety|vision|-vl|coder|reward|ocr|whisper|tts|audio|image/i.test(x)).sort().reverse().slice(0, 2).forEach(x => out.push(x)); return out; };
  async function dsAsk(k, s, u) {   // owner's own DeepSeek key (api.deepseek.com): fast non-thinking mode first
    try { return await oai(DS, k, ['deepseek-flash'], s, u, { thinking: { type: 'disabled' } }); }
    catch (e) { if (/HTTP 40[12]|timeout/.test(String(e.message))) throw e; return oai(DS, k, ['deepseek-v4-flash', 'deepseek-chat'], s, u, { thinking: { type: 'disabled' } }); }
  }
  // how each seat is reached (first route with a key wins)
  function route(seat) {
    const ds = key('deepseek'), nv = key('nvidia'), gq = key('groq'), orr = key('openrouter'), xa = key('xai'), gm = key('gemini');
    const live = (url, l) => l.filter(m => !DEAD.has(url + '|' + m)), NX = { chat_template_kwargs: { enable_thinking: false, thinking: false } };
    const mk = (url, k, p, pref, rx, x) => { const l = live(url, pick(p, pref, rx)); return l.length ? (s, u) => oai(url, k, l, s, u, x) : null; };
    const N = (pref, rx) => mk(NV, nv, 'nvidia', pref, rx, NX), G = (pref, rx) => mk(GQ, gq, 'groq', pref, rx, /gpt-oss/.test(pref.join(' ')) ? { reasoning_effort: 'low' } : null), O = (pref, rx) => mk(OR, orr, 'openrouter', pref, rx, { reasoning: { effort: 'low', exclude: true } });
    switch (seat) {
      case 'gpt': return (gq && G(['openai/gpt-oss-120b', 'openai/gpt-oss-20b'], /^openai\/gpt-oss-\d/)) || (nv && N(['openai/gpt-oss-120b', 'openai/gpt-oss-20b'], /^openai\/gpt-oss-\d/)) || ((s, u) => polli(s, u));
      case 'deepseek': { const nvd = nv && N(['deepseek-ai/deepseek-v4.1-flash', 'deepseek-ai/deepseek-v4-flash'], /^deepseek-ai\/deepseek-v\d/); if (ds) return (s, u) => dsAsk(ds, s, u).catch(e => { if (nvd && /HTTP 40[123]|timeout/.test(String(e.message))) return nvd(s, u); throw e; }); } return (nv && N(['deepseek-ai/deepseek-v4.1-flash', 'deepseek-ai/deepseek-v4-flash'], /^deepseek-ai\/deepseek-v\d/)) || (orr && M.openrouter && O([], /^deepseek\/.*:free$/)) || null;
      case 'kimi': return (nv && N(['moonshotai/kimi-k2.6'], /^moonshotai\/kimi/)) || (gq && M.groq && G([], /kimi/)) || (orr && M.openrouter && O([], /^moonshotai\/.*:free$/)) || null;
      case 'nemotron': return (nv && N(['nvidia/nemotron-3-ultra-550b-a55b', 'nvidia/nemotron-3-super-120b-a12b'], /^nvidia\/nemotron-3(\.\d)?-(ultra|super)-\d/)) || (orr && O(['nvidia/nemotron-3-ultra-550b-a55b:free'], /^nvidia\/nemotron.*:free$/)) || null;
      case 'mistral': return (nv && N(['mistralai/mistral-large-4-1t-a52b', 'mistralai/mistral-large'], /^mistralai\/mistral-large/)) || null;
      case 'glm': return (nv && N(['z-ai/glm-5.3-flash'], /^z-ai\/glm/)) || null;
      case 'minimax': return (nv && N(['minimaxai/minimax-m3.1-flash'], /^minimaxai\/minimax/)) || null;
      case 'qwen': return (gq && G(['qwen/qwen3.8-27b'], /^qwen\//)) || (nv && M.nvidia && N([], /^qwen\//)) || null;
      case 'gemini': return gm ? (s, u) => gemini(gm, s, u) : null;
      case 'llama': return (gq && G(['llama-3.3-70b-versatile', 'meta-models/muse-spark-open'], /llama|muse/)) || (nv && N(['nvidia/llama-3.1-nemotron-ultra-253b-v1', 'nvidia/llama-3.1-nemotron-70b-instruct'], /llama-?3\.\d.*(instruct|ultra)/)) || null;
      case 'grok': return xa ? (s, u) => oai(XA, xa, pick('xai', ['grok-4.3', 'grok-4.20'], /^grok-4/).concat(M.xai ? [] : ['grok-4.3']), s, u) : (orr && M.openrouter && O([], /^x-ai\/.*:free$/)) || null;
      case 'mix': return (orr && O(['openrouter/free', 'google/gemma-4-31b-it:free', 'inclusionai/ling-3.2-flash:free'], /:free$/)) || null;
    } return null;
  }
  const SYS = name => `You are ${name}, one voting member of JARVIS's AI COUNCIL inside the Sentinel FX Prime trading app. You review INSTITUTIONAL SUPPLY & DEMAND zones (Sam Seiden style + smart-money concepts).
You get a JSON list of zones that price is near right now. Each has: market, timeframe, side (demand = buy zone, supply = sell zone), formation (RBR/DBR/DBD/RBD), type (Extreme/Flip/Decisional), grade and score out of 100, the 16 components (ok true/false), distance from price in ATR, room to the opposing level in R, trend, curve position, big-money (CFTC) and crowd data, the higher-timeframe zone and the WYCKOFF picture (accumulation/distribution phase A-E, Spring/UTAD, LPS/LPSY).
Vote for EACH zone: TAKE (high-probability reaction: strong fresh zone, price at or very near it, room >= 2R, trend or higher timeframe agree), WATCH (decent but something is missing), SKIP (weak, tested, against the trend, no room, or too far).
Be strict and independent: a deep backtest showed most zones FAIL, so only a few should get TAKE. Never invent prices or news. No disclaimers.
Reply with ONLY a JSON array, nothing else: [{"id":"<zone id>","vote":"TAKE|WATCH|SKIP","conf":0-100,"why":"max 16 words"}]`;
  const W2N = { zero: 0, ten: 10, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100 };
  function fix(j) { return j.replace(/[\u201c\u201d]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/,\s*([\]}])/g, '$1').replace(/:\s*([a-z]+)\s*([,}])/gi, (m, w, e) => ': ' + (W2N[w.toLowerCase()] != null ? W2N[w.toLowerCase()] : JSON.stringify(w)) + e); }
  function norm(arr) { return arr.map(x => ({ id: String(x.id || ''), vote: /take/i.test(x.vote) ? 'TAKE' : /skip/i.test(x.vote) ? 'SKIP' : 'WATCH', conf: Math.max(0, Math.min(100, Math.round(+x.conf || 50))), why: String(x.why || '').replace(/\s+/g, ' ').slice(0, 140) })).filter(x => x.id); }
  function parse(t) {   // v1.9.49 forgiving: many AIs write almost-JSON
    const s = String(t).replace(/<think>[\s\S]*?<\/think>/g, '').replace(/```json|```/g, ''), a = s.indexOf('['), b = s.lastIndexOf(']');
    if (a >= 0 && b > a) { const raw = s.slice(a, b + 1); for (const j of [raw, fix(raw)]) { try { const arr = JSON.parse(j); if (Array.isArray(arr)) { const n = norm(arr); if (n.length) return n; } } catch (e) { } } }
    const out = []; for (const m of s.matchAll(/\{[^{}]*\}/g)) { const o = m[0]; const id = /"?id"?\s*:\s*"([^"]+)"/i.exec(o), v = /"?vote"?\s*:\s*"?(TAKE|WATCH|SKIP)/i.exec(o); if (!id || !v) continue; const c = /"?conf"?\s*:\s*"?(\d{1,3}|[a-z]+)/i.exec(o), w = /"?why"?\s*:\s*"([^"]*)/i.exec(o); out.push({ id: id[1], vote: v[1], conf: c ? (isNaN(+c[1]) ? W2N[c[1].toLowerCase()] : +c[1]) : 50, why: w ? w[1] : '' }); }
    if (out.length) return norm(out); throw new Error('no JSON vote in the answer');
  }

  function brief(z) {   // what each AI sees (no prices it could misuse beyond the zone itself)
    return { id: z.id, market: z.sym, tf: z.tf, side: z.d > 0 ? 'demand (buy zone)' : 'supply (sell zone)', formation: z.form, type: z.type, grade: z.grade, score: z.score, status: z.st, tests: z.tests,
      distance_atr: z.dist_atr, room_R: z.rr, leg_out_atr: z.mult, trend: z.trendTxt, curve_pos: z.curvePos, higher_tf: z.htfTxt || 'none',
      components: Object.fromEntries((z.comps || []).map(c => [c.k, c.ok == null ? 'n/a' : c.ok ? 'yes' : 'no'])), money: z.moneyTxt || 'n/a', wyckoff: z.wyTxt || 'n/a' };
  }
  async function test() {   // v1.9.49 owner 🧪: ping every AI with a tiny question, report time / model / error
    const live = SEATS.map(s => [s, route(s.k)]); const t0 = Date.now();
    const out = await Promise.all(live.map(async ([s, fn]) => { if (!fn) return { k: s.k, name: s.name, off: true };
      const a = Date.now(); try { const r = await fn('Reply with ONLY this JSON and nothing else: [{"id":"t1","vote":"WATCH","conf":50,"why":"test"}]', 'Test.'); const ok = (() => { try { return parse(r.text).length > 0; } catch (e) { return false; } })(); return { k: s.k, name: s.name, ok, model: r.model, ms: Date.now() - a, err: ok ? null : 'answered but not in vote format' }; }
      catch (e) { return { k: s.k, name: s.name, ok: false, ms: Date.now() - a, err: String(e.message || e).slice(0, 160) }; } }));
    D.test = { at: Date.now(), ms: Date.now() - t0, out }; keep(); return D.test;
  }
  let busy = false;
  async function run(zones, why) {
    if (busy) return { busy: true }; if (!zones || !zones.length) { D.err = 'No zone near price right now'; keep(); return { none: true }; }
    busy = true; const t0 = Date.now();
    try {
      const list = zones.slice(0, 8), user = 'ZONES (now ' + new Date().toISOString().slice(0, 16) + ' UTC):\n' + JSON.stringify(list.map(brief));
      const live = SEATS.map(s => [s, route(s.k)]).filter(x => x[1]);
      const res = await Promise.all(live.map(async ([s, fn]) => { const st = D.seat[s.k] = D.seat[s.k] || {}; const a = Date.now();
        try { const r = await fn(SYS(s.name), user); const v = parse(r.text); st.ok = Date.now(); st.model = r.model; st.err = null; st.ms = Date.now() - a; return [s.k, v]; }
        catch (e) { st.err = String(e.message || e).slice(0, 160); st.fail = Date.now(); return [s.k, null]; } }));
      const V = Object.fromEntries(res.filter(x => x[1]));
      for (const z of list) {
        const votes = {}; for (const [k, arr] of Object.entries(V)) { const x = arr.find(y => y.id === z.id); if (x) votes[k] = x; }
        const vs = Object.values(votes), n = vs.length, nT = vs.filter(x => x.vote === 'TAKE').length, wsum = vs.reduce((s, x) => s + (x.conf || 1), 0);
        const ai = n ? Math.round(100 * vs.reduce((s, x) => s + (x.vote === 'TAKE' ? 1 : x.vote === 'WATCH' ? 0.5 : 0) * (x.conf || 1), 0) / (wsum || 1)) : null;
        const jv = n && z.score >= 70 && ai >= 65 && nT >= Math.max(2, Math.ceil(n / 2)) ? 'TAKE' : n && ai >= 40 && z.score >= 55 ? 'WATCH' : 'SKIP';
        const top = vs.filter(x => x.vote === jv).sort((a, b) => b.conf - a.conf)[0];
        const prev = D.rev[z.id];
        D.rev[z.id] = { id: z.id, sym: z.sym, tf: z.tf, d: z.d, grade: z.grade, score: z.score, t: Date.now(), votes, n, nT, ai, jv, why: top ? top.why : (n ? 'Mixed votes' : 'No AI answered') };
        // 🧪 track every reviewed zone once (the honest record): entry at the proximal line, stop beyond the distal, target 1.5R (or the opposing level if nearer, min 1R)
        if (!D.rec.some(r => r.id === z.id) && z.stop != null && z.st !== 'in') {
          const risk = Math.abs(z.prox - z.stop); let tp = z.prox + z.d * 1.5 * risk; if (z.opp != null && (z.opp - z.prox) * z.d >= risk && (z.opp - tp) * z.d < 0) tp = z.opp;
          D.rec.push({ id: z.id, sym: z.sym, dp: z.dp, tf: z.tf, d: z.d, grade: z.grade, score: z.score, entry: z.prox, sl: z.stop, tp, cost: z.cost || 0, t: Date.now(), st: 'wait', votes: Object.fromEntries(Object.entries(votes).map(([k, x]) => [k, x.vote])), jv });
          if (jv === 'TAKE' && D.alerts && (!prev || prev.jv !== 'TAKE')) emitOwner({ title: `🧪 JARVIS TEST · ${z.sym} ${z.d > 0 ? 'BUY zone' : 'SELL zone'} ${z.tf}`, body: `AI Council: ${nT}/${n} TAKE · zone ${z.grade} ${z.score}/100 · limit ${z.prox} · SL ${z.stop} · TP ${+tp.toPrecision(7)}. Owner test only — not a signal.` });
        }
      }
      D.runs++; D.at = Date.now(); D.err = Object.keys(V).length ? null : 'No AI seat answered (see each seat)'; D.why = why || 'auto'; D.ms = Date.now() - t0; keep();
      return { ok: true, seats: Object.keys(V).length, zones: list.length };
    } catch (e) { D.err = e.message; keep(); return { error: e.message }; }
    finally { busy = false; }
  }
  // follow every recorded zone on 5m candles: wait → filled → win / loss (fill bar: only the stop counts) · expiry: H1 2d, H4 5d, D 12d
  function track(m5Of, now = Date.now()) {
    let ch = false;
    for (const r of D.rec) {
      if (r.st === 'win' || r.st === 'loss' || r.st === 'expired' || r.st === 'broken' || r.st === 'time') continue;
      const m = m5Of(r.sym); if (!m || !m.length) continue; const life = r.tf === 'D' ? 12 : r.tf === 'H4' ? 5 : 2;
      for (const b of m) { if (b.t < (r.last || r.t)) continue; if (b.t + 300e3 > now) break; r.last = b.t + 1;
        if (r.st === 'wait') {
          if (r.d > 0 ? b.l <= r.sl : b.h >= r.sl) { r.st = 'broken'; r.end = b.t; ch = true; break; }   // ran through the whole zone before a clean fill → counts as "zone failed"
          if (r.d > 0 ? b.l <= r.entry : b.h >= r.entry) { r.st = 'open'; r.fill = b.t; ch = true; continue; }
          if (b.t - r.t > life * 864e5) { r.st = 'expired'; r.end = b.t; ch = true; break; }
        } else if (r.st === 'open') {
          const risk = Math.abs(r.entry - r.sl) || 1e-9, c = (r.cost || 0) / risk;
          if (r.d > 0 ? b.l <= r.sl : b.h >= r.sl) { r.st = 'loss'; r.r = +(-1 - c).toFixed(2); r.end = b.t; ch = true; break; }
          if (r.d > 0 ? b.h >= r.tp : b.l <= r.tp) { r.st = 'win'; r.r = +(Math.abs(r.tp - r.entry) / risk - c).toFixed(2); r.end = b.t; ch = true; break; }
          if (b.t - r.fill > life * 2 * 864e5) { const rr = ((b.c - r.entry) * r.d) / risk - c; r.st = 'time'; r.r = +rr.toFixed(2); r.end = b.t; ch = true; break; }
        }
      }
    }
    if (ch) keep();
  }
  function stats(list) { const done = list.filter(r => r.r != null), w = done.filter(r => r.r > 0).length, R = done.reduce((s, r) => s + r.r, 0);
    return { n: done.length, w, l: done.length - w, win: done.length ? Math.round(100 * w / done.length) : null, R: +R.toFixed(2), open: list.filter(r => r.st === 'open').length, wait: list.filter(r => r.st === 'wait').length }; }
  function record() {
    const R = D.rec, by = {};
    for (const s of SEATS) { const take = R.filter(r => r.votes && r.votes[s.k] === 'TAKE'), skip = R.filter(r => r.votes && r.votes[s.k] === 'SKIP' && r.st !== 'wait' && r.st !== 'open');
      const skipRight = skip.filter(r => r.st === 'loss' || r.st === 'broken' || (r.r != null && r.r <= 0)).length; by[s.k] = { take: stats(take), skipN: skip.length, skipRight }; }
    return { all: stats(R), jarvis: stats(R.filter(r => r.jv === 'TAKE')), watch: stats(R.filter(r => r.jv === 'WATCH')), skip: stats(R.filter(r => r.jv === 'SKIP')), by };
  }
  // v1.9.49 plain-words reason for a failing AI (shown to the owner)
  function simple(e) { e = String(e || ''); if (!e) return '';
    if (/HTTP 401|HTTP 403|Authorization failed|invalid.*key|Authentication/i.test(e)) return 'key refused — paste a new key';
    if (/HTTP 402|Insufficient Balance|credit/i.test(e)) return 'no balance on this key — top up';
    if (/HTTP 429|rate|quota|RESOURCE_EXHAUSTED|FREE_LIMIT/i.test(e)) return 'busy / daily free limit reached — will retry later';
    if (/HTTP 404|HTTP 410|not found|end of life|deprecated|no model available/i.test(e)) return 'model not available on this key — switched off until the next model check';
    if (/HTTP 50\d|unavailable|overloaded/i.test(e)) return 'provider is down for a moment — will retry';
    if (/timeout|ETIMEDOUT|ECONNRESET|socket/i.test(e)) return 'too slow to answer this time — will retry';
    if (/JSON|vote format|empty/i.test(e)) return 'answered in the wrong format — will retry';
    return e.slice(0, 80); }
  function payload(own) {
    if (!own) return { locked: true };
    const seats = SEATS.map(s => { const st = D.seat[s.k] || {}; return { ...s, on: !!route(s.k), ok: st.ok || null, err: st.err || null, why: simple(st.err), model: st.model || null, ms: st.ms || null }; });
    const rev = Object.values(D.rev).sort((a, b) => b.t - a.t).slice(0, 24);
    return { at: D.at, next: D.next || null, runs: D.runs, err: D.err, ms: D.ms, busy, on: D.on, alerts: D.alerts, seats, keys: keyView(), rev, rec: R0(D.rec.slice(-60).reverse()), stats: record(), test: D.test ? { ...D.test, out: D.test.out.map(o => ({ ...o, why: simple(o.err) })) } : null };
  }
  const R0 = l => l.map(r => ({ ...r, cost: undefined }));
  const forZone = id => D.rev[id] || null;
  function brief2() { const s = record(); const j = s.jarvis; return `🧠 JARVIS AI COUNCIL (owner 🧪 test): ${D.runs} reviews · seats answering ${SEATS.filter(x => (D.seat[x.k] || {}).ok && !(D.seat[x.k] || {}).err).map(x => x.name).join(', ') || 'none yet'} · Jarvis TAKE record ${j.n} closed, ${j.w} won, ${j.R >= 0 ? '+' : ''}${j.R}R · last run ${D.at ? wat(D.at) + ' WAT' : 'never'}`; }
  // v1.9.48 🧠 PRIME X II SUPER AI: ⚡ quick = the strongest AI that answers · 🧠 deep = 3 AIs in parallel, then Jarvis merges them into one answer
  const ORDER = ['deepseek', 'kimi', 'gpt', 'nemotron', 'mistral', 'glm', 'qwen', 'gemini', 'minimax', 'grok', 'llama', 'mix'];
  async function ask(sys, user, deep) {
    const order = ORDER.filter(k => route(k)); if (!order.length) throw new Error('No AI is available right now');
    const nm = k => (SEATS.find(x => x.k === k) || {}).name || k;
    const one = async (k, s2, u2) => { const t0 = Date.now(); const r = await route(k)(s2 || sys, u2 || user); const text = String(r.text || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim(); if (!text) throw new Error('empty'); return { k, name: nm(k), model: r.model, text, ms: Date.now() - t0 }; };
    const first = async (s2, u2, skip) => { let err; for (const k of order) { if (skip && skip.includes(k)) continue; try { return await one(k, s2, u2); } catch (e) { err = e; D.seat[k] = Object.assign(D.seat[k] || {}, { err: String(e.message || e).slice(0, 120) }); } } throw err || new Error('no AI answered'); };
    if (!deep) { const a = await first(); return { answer: a, views: [a], mode: 'quick' }; }
    const picks = order.slice(0, 3); let views = (await Promise.allSettled(picks.map(k => one(k)))).filter(x => x.status === 'fulfilled').map(x => x.value);
    if (!views.length) { const a = await first(null, null, picks); return { answer: a, views: [a], mode: 'quick' }; }
    if (views.length === 1) return { answer: views[0], views, mode: 'deep' };
    const mergeU = `THE QUESTION AND LIVE DATA:\n${user}\n\n${views.length} AIs answered:\n` + views.map(v => `=== ${v.name} ===\n${v.text.slice(0, 2600)}`).join('\n\n') + `\n\nYou are Jarvis, chair of the council. Write ONE final answer: keep what the AIs agree on, say clearly where they disagree, delete anything not supported by the live data. Same format and language as asked.`;
    let fin = null; try { fin = await first(sys, mergeU); } catch (e) { fin = null; }
    return { answer: fin ? { ...fin, name: 'Jarvis (merged ' + views.map(v => v.name).join(' + ') + ')' } : views[0], views, mode: 'deep' };
  }
  return { test, _parse: t => parse(t), _route: route, _pick: (p, pref, rx) => pick(p, pref, rx), _refresh: refreshModels, ask, run, track, payload, setKeys, keyView, forZone, brief: brief2, SEATS, _D: D, set: o => { if (o.on != null) D.on = !!o.on; if (o.alerts != null) D.alerts = !!o.alerts; keep(); }, liveSeats: () => SEATS.filter(s => route(s.k)).map(s => s.k) };
};
