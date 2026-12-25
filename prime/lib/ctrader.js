// Sentinel FX Prime v1.3 · cTrader Open API auto-execution (owner only, OFF by default).
// Copies each newly PUBLISHED live Prime signal to the owner's cTrader account: market order, SL = Prime stop, TP = Prime TP1.
// Prop-firm guards (owner Nov 10, PipFarm challenge): risk % per trade, max open trades, worst-case DAILY loss stop and
// worst-case TOTAL loss stop (counts every open copied trade as if it hit its SL), grade filter, LIVE accounts blocked unless allowed.
// Prime's trading rules are NOT changed here — this module only executes what Prime already published.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), https = require('https');
const WS = require('./ws');

const PT = { APP_AUTH: 2100, APP_AUTH_RES: 2101, ACC_AUTH: 2102, ACC_AUTH_RES: 2103, NEW_ORDER: 2106, AMEND: 2110, CLOSE: 2111,
  ASSETS: 2112, ASSETS_RES: 2113, SYMBOLS: 2114, SYMBOLS_RES: 2115, SYMBOL_BY_ID: 2116, SYMBOL_BY_ID_RES: 2117, TRADER: 2121, TRADER_RES: 2122,
  RECONCILE: 2124, RECONCILE_RES: 2125, EXEC: 2126, ORDER_ERR: 2132, ERR: 2142, TOKEN_INVALID: 2147, CLIENT_DISC: 2148,
  ACCOUNTS: 2149, ACCOUNTS_RES: 2150, REFRESH: 2173, REFRESH_RES: 2174, HEARTBEAT: 51, COMMON_ERR: 50 };
const LABEL = 'SentinelPrime';
const DEF = { on: false, riskPct: 0.25, maxOpen: 3, dayLossPct: 1, maxLossPct: 5, startBal: 0, commLot: 6, grades: ['A+', 'B+'], allowLive: false };
const BROKER_EXITS = new Set(['STOPPED', 'TP1 WIN', 'TP2 WIN', 'TP3 WIN', 'TP1 · BE', 'TP2 · BE', 'BREAK-EVEN', 'TP1 · rest SL']);   // left to the broker's own SL / TP
const wsUrl = env => process.env.CTRADER_WS_URL || (env === 'live' ? 'wss://live.ctraderapi.com:5036' : 'wss://demo.ctraderapi.com:5036');
const tokenUrl = () => process.env.CTRADER_TOKEN_URL || 'https://openapi.ctrader.com/apps/token';
const redirectUri = () => process.env.CTRADER_REDIRECT_URI || ((process.env.RENDER_EXTERNAL_URL || 'https://sentinel-fx-prime.onrender.com').replace(/\/+$/, '') + '/ctrader/callback');
const dayKey = t => new Date(t).toISOString().slice(0, 10);   // UTC day

function getJSON(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { Accept: 'application/json' }, timeout: 20000 }, res => {
      let b = ''; res.on('data', d => (b += d)); res.on('end', () => { try { resolve(JSON.parse(b)); } catch { reject(new Error('token endpoint returned HTTP ' + res.statusCode)); } });
    });
    req.on('timeout', () => req.destroy(new Error('token endpoint timeout'))); req.on('error', reject);
  });
}

function create({ dataDir, say = () => {}, notifyOwner = () => {}, priceOf = () => null, BY = {} }) {
  const FILE = path.join(dataDir, 'ctrader.json');
  let S = { creds: null, login: null, accounts: [], accountId: null, accountEnv: null, cfg: { ...DEF }, trades: {}, log: [], day: null, savedAt: 0 };
  try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); S = { ...S, ...j, cfg: { ...DEF, ...(j.cfg || {}) } }; } catch {}
  const R = { ws: null, open: false, authed: false, msgId: 1, pending: new Map(), hb: null, re: null, backoff: 5000, symByName: {}, symInfo: {}, balance: null, currency: null, moneyDigits: 2,
    isLimitedRisk: false, connecting: false, lastErr: '', states: new Map(), wiped: false, balAt: 0 };

  const save = () => { try { fs.mkdirSync(dataDir, { recursive: true }); S.savedAt = Date.now(); fs.writeFileSync(FILE, JSON.stringify(S), { mode: 0o600 }); } catch (e) { console.error('ctrader save', e.message); } };
  const log = (msg, lvl = 'ok') => { S.log.unshift({ at: Date.now(), msg: String(msg).slice(0, 300), lvl }); S.log = S.log.slice(0, 60); say('CT', '🤖 cTrader: ' + msg, null, lvl === 'err' ? 'warn' : 'ok'); save(); };
  const configured = () => !!(S.creds && S.creds.clientId && S.creds.clientSecret);
  const acc = () => S.accounts.find(a => a.id === S.accountId) || null;

  // ── encrypted phone backup (Render's disk is wiped on every restart). AES-256-GCM, key derived from the owner key.
  const bkKey = k => crypto.scryptSync('ctbk|' + String(k || '').trim(), 'sentinel-fxprime-ctbk-v1', 32, { N: 1 << 14, r: 8, p: 1 });
  function backupBlob(ownerKey) {
    if (!S.login || !configured() || !ownerKey) return null;
    const keep = Object.fromEntries(Object.entries(S.trades).filter(([, t]) => t.status === 'open' || t.status === 'sending').concat(Object.entries(S.trades).sort((a, b) => b[1].at - a[1].at).slice(0, 12)));
    const body = JSON.stringify({ creds: S.creds, login: S.login, accountId: S.accountId, accountEnv: S.accountEnv, cfg: S.cfg, trades: keep, day: S.day, at: Date.now() });
    const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', bkKey(ownerKey), iv);
    const enc = Buffer.concat([c.update(zlibGz(body)), c.final()]);
    return 'ctbk1.' + Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64url');
  }
  function zlibGz(s) { return require('zlib').gzipSync(Buffer.from(s)); }
  function restore(blob, ownerKey) {
    if (S.login || typeof blob !== 'string' || !blob.startsWith('ctbk1.') || !ownerKey) return false;
    try {
      const raw = Buffer.from(blob.slice(6), 'base64url'), iv = raw.subarray(0, 12), tag = raw.subarray(12, 28), enc = raw.subarray(28);
      const d = crypto.createDecipheriv('aes-256-gcm', bkKey(ownerKey), iv); d.setAuthTag(tag);
      const j = JSON.parse(require('zlib').gunzipSync(Buffer.concat([d.update(enc), d.final()])).toString('utf8'));
      if (!j.creds || !j.login) return false;
      Object.assign(S, { creds: j.creds, login: j.login, accountId: j.accountId, accountEnv: j.accountEnv, cfg: { ...DEF, ...(j.cfg || {}) }, trades: { ...(j.trades || {}), ...S.trades }, day: j.day || S.day });
      R.wiped = false; save(); log('restored the cTrader login from the owner phone backup (server disk had been wiped)'); connect();
      return true;
    } catch { return false; }
  }

  // ── socket
  function send(payloadType, payload = {}, expect) {
    return new Promise((resolve, reject) => {
      if (!R.ws || !R.open) return reject(new Error('cTrader not connected'));
      const clientMsgId = 'p' + (R.msgId++);
      if (expect) { const t = setTimeout(() => { R.pending.delete(clientMsgId); reject(new Error('cTrader timeout (' + payloadType + ')')); }, 20000); R.pending.set(clientMsgId, { resolve, reject, expect, t }); }
      try { R.ws.send(JSON.stringify({ clientMsgId, payloadType, payload })); } catch (e) { return reject(e); }
      if (!expect) resolve(null);
    });
  }
  function disconnectSocket() {
    clearInterval(R.hb); clearTimeout(R.re); const w = R.ws; R.ws = null; R.open = false; R.authed = false;
    for (const p of R.pending.values()) { clearTimeout(p.t); p.reject(new Error('cTrader connection closed')); } R.pending.clear();
    if (w) { w.onclose = w.onerror = w.onmessage = null; try { w.close(); } catch {} }
  }
  function scheduleReconnect() { clearTimeout(R.re); if (!S.login || !configured()) return; R.re = setTimeout(connect, R.backoff); R.backoff = Math.min(R.backoff * 2, 120000); }

  function connect() {
    if (!configured() || !S.login || R.connecting) return;
    disconnectSocket(); R.connecting = true;
    const env = S.accountEnv === 'live' ? 'live' : 'demo';
    let ws; try { ws = WS.connect(wsUrl(env)); } catch (e) { R.connecting = false; R.lastErr = e.message; scheduleReconnect(); return; }
    R.ws = ws;
    ws.onerror = e => { R.lastErr = (e && e.message) || 'socket error'; };
    ws.onclose = () => { const was = R.authed; R.open = false; R.authed = false; R.connecting = false; clearInterval(R.hb); if (was) log('connection lost — reconnecting', 'err'); scheduleReconnect(); };
    ws.onmessage = m => onMessage(m.data);
    ws.onopen = async () => {
      R.open = true; R.hb = setInterval(() => send(PT.HEARTBEAT, {}).catch(() => {}), 10000);
      try {
        await send(PT.APP_AUTH, { clientId: S.creds.clientId, clientSecret: S.creds.clientSecret }, PT.APP_AUTH_RES);
        if (S.login.expAt && S.login.expAt - Date.now() < 7 * 864e5) await refreshToken();
        const al = await send(PT.ACCOUNTS, { accessToken: S.login.accessToken }, PT.ACCOUNTS_RES);
        S.accounts = (al.ctidTraderAccount || []).map(a => ({ id: +a.ctidTraderAccountId, live: !!a.isLive, login: a.traderLogin || null, broker: a.brokerTitleShort || a.brokerName || '' }));
        if (!S.accounts.length) throw new Error('no cTrader accounts were shared with this app — connect again and tick your account');
        if (!S.accountId || !acc()) S.accountId = (S.accounts.find(a => !a.live) || S.accounts[0]).id;
        const want = acc().live ? 'live' : 'demo';
        if (want !== env && !process.env.CTRADER_WS_URL) { S.accountEnv = want; save(); R.connecting = false; return connect(); }   // demo and live are separate servers
        S.accountEnv = want;
        await send(PT.ACC_AUTH, { ctidTraderAccountId: S.accountId, accessToken: S.login.accessToken }, PT.ACC_AUTH_RES);
        R.authed = true; R.connecting = false; R.backoff = 5000; R.lastErr = '';
        await loadAccount(); await loadSymbols(); await reconcile();
        const a = acc(); log(`connected to ${a.live ? 'LIVE' : 'DEMO'} account ${a.login || a.id}${a.broker ? ' (' + a.broker + ')' : ''} · balance ${fmtMoney(R.balance)} ${R.currency || ''}`);
        if (!S.cfg.startBal && R.balance) { S.cfg.startBal = R.balance; save(); }
      } catch (e) { R.connecting = false; R.lastErr = e.message; log('connect failed: ' + e.message, 'err'); try { R.ws && R.ws.close(); } catch {} }
    };
  }
  const fmtMoney = v => (v == null ? '—' : (+v).toFixed(2));

  async function refreshToken() {
    const r = await send(PT.REFRESH, { refreshToken: S.login.refreshToken }, PT.REFRESH_RES);
    if (r && r.accessToken) { S.login = { accessToken: r.accessToken, refreshToken: r.refreshToken || S.login.refreshToken, expAt: Date.now() + (+r.expiresIn || 2628000) * 1000 }; save(); log('access token renewed'); }
  }
  async function loadAccount() {
    const t = await send(PT.TRADER, { ctidTraderAccountId: S.accountId }, PT.TRADER_RES), tr = t.trader || {};
    R.moneyDigits = tr.moneyDigits != null ? +tr.moneyDigits : 2; R.balance = +tr.balance / 10 ** R.moneyDigits; R.isLimitedRisk = !!tr.isLimitedRisk; R.balAt = Date.now();
    if (!R.currency) { try { const as = await send(PT.ASSETS, { ctidTraderAccountId: S.accountId }, PT.ASSETS_RES); const x = (as.asset || []).find(z => +z.assetId === +tr.depositAssetId); R.currency = x ? x.name : null; } catch {} }
    const dk = dayKey(Date.now()); if (!S.day || S.day.k !== dk) { S.day = { k: dk, start: R.balance }; save(); }
  }
  async function loadSymbols() {
    const r = await send(PT.SYMBOLS, { ctidTraderAccountId: S.accountId }, PT.SYMBOLS_RES); R.symByName = {};
    for (const s of r.symbol || []) if (s.enabled !== false) { const n = String(s.symbolName || '').toUpperCase(), k = n.replace(/[^A-Z]/g, ''); if (!R.symByName[n]) R.symByName[n] = +s.symbolId; if (!R.symByName[k]) R.symByName[k] = +s.symbolId; }
  }
  async function symbol(sym) {
    const id = R.symByName[sym] || R.symByName[sym.replace(/[^A-Z]/g, '')] || Object.entries(R.symByName).find(([n]) => n.startsWith(sym))?.[1];
    if (!id) return null;
    if (!R.symInfo[id]) { const r = await send(PT.SYMBOL_BY_ID, { ctidTraderAccountId: S.accountId, symbolId: [id] }, PT.SYMBOL_BY_ID_RES); const s = (r.symbol || [])[0]; if (!s) return null; R.symInfo[id] = s; }
    return { id, ...R.symInfo[id] };
  }
  async function reconcile() {
    const r = await send(PT.RECONCILE, { ctidTraderAccountId: S.accountId }, PT.RECONCILE_RES);
    const live = new Set((r.position || []).filter(p => !p.tradeData || !p.tradeData.label || p.tradeData.label === LABEL).map(p => +p.positionId));
    for (const t of Object.values(S.trades)) if (t.status === 'open' && t.acct === S.accountId && t.posId && !live.has(+t.posId)) { t.status = 'closed'; t.why = 'closed at the broker (SL / TP / manual)'; t.closedAt = Date.now(); }
    save();
  }

  function onMessage(raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    const p = m.payload || {}, pend = m.clientMsgId && R.pending.get(m.clientMsgId);
    if (pend && (m.payloadType === pend.expect)) { clearTimeout(pend.t); R.pending.delete(m.clientMsgId); pend.resolve(p); }
    else if (pend && (m.payloadType === PT.ERR || m.payloadType === PT.COMMON_ERR)) { clearTimeout(pend.t); R.pending.delete(m.clientMsgId); pend.reject(new Error(p.description || p.errorCode || 'cTrader error')); }
    switch (m.payloadType) {
      case PT.EXEC: return onExec(p);
      case PT.ORDER_ERR: { const t = findTrade(p.orderId, p.positionId, null); if (t && t.status === 'sending') { t.status = 'error'; t.why = 'order rejected: ' + (p.description || p.errorCode); save(); log(`${t.side} ${t.sym} rejected: ${p.description || p.errorCode}`, 'err'); notifyOwner('🤖 cTrader order rejected', `${t.side} ${t.sym}: ${p.description || p.errorCode}`); } return; }
      case PT.TOKEN_INVALID: log('cTrader says the login expired — renewing', 'err'); return refreshToken().then(connect).catch(e => log('renew failed: ' + e.message + ' — tap Connect again', 'err'));
      case PT.CLIENT_DISC: log('cTrader closed the session: ' + (p.reason || ''), 'err'); return;
      case PT.ERR: if (!pend) log('cTrader error: ' + (p.description || p.errorCode), 'err'); return;
    }
  }
  function findTrade(orderId, positionId, clientOrderId) {
    const all = Object.values(S.trades);   // most specific id first: our clientOrderId, then the position, then the order
    return (clientOrderId && all.find(t => t.coid === clientOrderId)) || (positionId && all.find(t => t.posId && +t.posId === +positionId)) || (orderId && all.find(t => t.orderId && +t.orderId === +orderId)) || null;
  }
  function onExec(p) {
    const o = p.order || {}, pos = p.position || {}, t = findTrade(o.orderId, pos.positionId, o.clientOrderId);
    if (!t) return;
    if (o.orderId && !t.orderId) t.orderId = +o.orderId;
    if (+p.executionType === 7 || +p.executionType === 8) { if (t.status === 'sending') { t.status = 'error'; t.why = 'order rejected by the broker'; log(`${t.side} ${t.sym} rejected by the broker`, 'err'); } save(); return; }
    if (+p.executionType === 3 && pos.positionId && t.status === 'sending') {
      t.posId = +pos.positionId; t.fill = +(o.executionPrice || pos.price || 0) || null; t.status = 'open'; t.openAt = Date.now(); save();
      log(`${t.side} ${t.sym} filled · ${t.lots} lots @ ${t.fill} (${S.accountEnv === 'live' ? 'LIVE' : 'DEMO'})`);
      notifyOwner('🤖 cTrader ' + t.side + ' ' + t.sym, `${t.side} ${t.lots} lots @ ${t.fill} · SL ${t.sl} · TP ${t.tp} (${S.accountEnv === 'live' ? 'LIVE' : 'DEMO'})`);
      send(PT.AMEND, { ctidTraderAccountId: S.accountId, positionId: t.posId, stopLoss: t.sl, takeProfit: t.tp }).catch(e => log('could not lock SL/TP: ' + e.message, 'err'));   // exact Prime levels
      loadAccount().catch(() => {});
      return;
    }
    if (pos.positionId && +pos.positionStatus === 2 && t.status === 'open') {   // position closed (SL / TP / our close / manual)
      t.status = 'closed'; t.closedAt = Date.now(); t.why = t.why || 'closed at the broker'; save(); log(`${t.side} ${t.sym} position closed`); loadAccount().catch(() => {});
    }
  }

  // ── money: USD loss per 1 unit of base currency for a price move `dist` (null when we cannot convert safely)
  function usdPerUnit(a, dist, price) {
    if (a.sym === 'XAUUSD' || a.sym === 'XAGUSD') return dist;
    const q = a.quote || (a.ccy && a.ccy[1]) || a.sym.slice(3);
    if (q === 'USD') return dist;
    if (a.sym.startsWith('USD')) return price > 0 ? dist / price : null;
    const direct = priceOf(q + 'USD'), inv = priceOf('USD' + q);
    if (direct > 0) return dist * direct; if (inv > 0) return dist / inv; return null;
  }
  const openTrades = () => Object.values(S.trades).filter(t => (t.status === 'open' || t.status === 'sending') && t.acct === S.accountId);
  const openRisk = () => openTrades().reduce((s, t) => s + (+t.riskUSD || 0), 0);

  async function onSignal(sig, a) {
    if (!sig || !a || !S.cfg.on || S.trades[sig.id]) return;
    const rec = S.trades[sig.id] = { id: sig.id, sym: sig.sym, side: sig.side, d: sig.d, grade: sig.grade, at: Date.now(), status: 'skipped', why: '', acct: S.accountId, sl: sig.sl, tp: sig.tps && sig.tps[0] };
    const skip = why => { rec.why = why; save(); log(`skipped ${sig.side} ${sig.sym}: ${why}`, 'err'); return rec; };
    try {
      if (S.accountEnv === 'live' && !S.cfg.allowLive) return skip('live account blocked (switch on "Allow a LIVE account" to permit it)');
      if (!(S.cfg.grades || []).includes(sig.grade)) return skip(`grade ${sig.grade} is not in the copy list`);
      if (!R.authed) return skip('cTrader not connected');
      if (Date.now() - (sig.t || 0) > 15 * 60e3) return skip('signal is older than 15 minutes');
      if (openTrades().length >= S.cfg.maxOpen) return skip(`max open trades (${S.cfg.maxOpen}) reached`);
      if (R.currency && R.currency !== 'USD') return skip(`account currency ${R.currency} — only USD accounts are supported`);
      if (Date.now() - R.balAt > 60e3) await loadAccount();
      const s = await symbol(sig.sym); if (!s) return skip(`${sig.sym} is not available on this account`);
      const entry = +sig.entry, sl = +sig.sl, tp = +sig.tps[0], dist = Math.abs(entry - sl), tpd = Math.abs(tp - entry);
      if (!(dist > 0 && tpd > 0)) return skip('invalid levels');
      const px = priceOf(sig.sym) || entry;
      if (sig.d === 1 ? px >= tp : px <= tp) return skip('price is already at Prime TP1');
      if (sig.d === 1 ? px <= sl : px >= sl) return skip('price is already beyond Prime SL');
      const per = usdPerUnit(a, dist, px); if (!(per > 0)) return skip('cannot convert this pair to USD right now');
      const contract = a.contract || (a.cls === 'forex' ? 100000 : 100);
      const perUnit = per + (+S.cfg.commLot || 0) / contract;   // loss per unit if SL is hit, commission included
      const bal = R.balance, risk = bal * S.cfg.riskPct / 100;
      const step = +s.stepVolume || 100, minV = +s.minVolume || step, maxV = +s.maxVolume || 1e12;
      let vol = Math.floor((risk / perUnit) * 100 / step) * step;   // volume is in 0.01 units
      if (vol < minV) { vol = minV; if ((vol / 100) * perUnit > 1.5 * risk) return skip(`smallest size risks $${((vol / 100) * perUnit).toFixed(2)} > 1.5× the ${S.cfg.riskPct}% risk`); }
      vol = Math.min(vol, maxV);
      const riskUSD = (vol / 100) * perUnit;
      // prop-firm worst-case guards: every open copied trade counted as a full SL loss
      const dayStart = (S.day && S.day.k === dayKey(Date.now()) && S.day.start) || bal, dayLost = Math.max(0, dayStart - bal);
      if (S.cfg.dayLossPct > 0 && dayLost + openRisk() + riskUSD > dayStart * S.cfg.dayLossPct / 100) return skip(`daily loss stop: today −$${dayLost.toFixed(2)} + open risk $${openRisk().toFixed(2)} + this $${riskUSD.toFixed(2)} would exceed ${S.cfg.dayLossPct}%`);
      const start = +S.cfg.startBal || bal, totLost = Math.max(0, start - bal);
      if (S.cfg.maxLossPct > 0 && totLost + openRisk() + riskUSD > start * S.cfg.maxLossPct / 100) return skip(`total loss stop: −$${totLost.toFixed(2)} + open risk + this trade would exceed ${S.cfg.maxLossPct}% of $${start.toFixed(2)}`);
      const digits = +s.digits || 5, q = 10 ** Math.max(0, 5 - digits), rel = x => Math.max(q, Math.round(x * 1e5 / q) * q);
      const rnd = x => +x.toFixed(digits);
      const coid = ('SP' + sig.id).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 50);
      Object.assign(rec, { status: 'sending', why: '', coid, vol, lots: +(vol / 100 / contract).toFixed(2), riskUSD: +riskUSD.toFixed(2), sl: rnd(sl), tp: rnd(tp) });
      save();
      const order = { ctidTraderAccountId: S.accountId, symbolId: s.id, orderType: 1, tradeSide: sig.d === 1 ? 1 : 2, volume: vol, relativeStopLoss: rel(dist), relativeTakeProfit: rel(tpd), label: LABEL, comment: `Prime ${sig.grade} ${sig.sym}`.slice(0, 100), clientOrderId: coid };
      if (R.isLimitedRisk) order.guaranteedStopLoss = true;
      await send(PT.NEW_ORDER, order);
      log(`sent ${sig.side} ${sig.sym} · ${rec.lots} lots · risk $${rec.riskUSD} · SL ${rec.sl} · TP ${rec.tp}`);
      setTimeout(() => { if (rec.status === 'sending') { rec.status = 'error'; rec.why = 'no fill confirmation from cTrader within 60 s — check the cTrader app'; save(); log(`${sig.side} ${sig.sym}: no fill confirmation`, 'err'); } }, 60000).unref?.();
    } catch (e) { if (rec.status === 'sending' || rec.status === 'skipped') { rec.status = 'error'; rec.why = e.message; save(); log(`${sig.side} ${sig.sym} failed: ${e.message}`, 'err'); } }
    return rec;
  }
  async function onSignalClosed(sig) {
    const t = sig && S.trades[sig.id]; if (!t || t.status !== 'open' || !t.posId) return;
    if (BROKER_EXITS.has(sig.status)) return;   // SL / TP are handled by the broker's own orders
    try { await send(PT.CLOSE, { ctidTraderAccountId: S.accountId, positionId: t.posId, volume: t.vol }); t.status = 'closed'; t.closedAt = Date.now(); t.why = `Prime exit: ${sig.status}`; save(); log(`closed ${t.side} ${t.sym} — Prime exit (${sig.status})`); }
    catch (e) { log(`could not close ${t.side} ${t.sym}: ${e.message}`, 'err'); }
  }

  // ── OAuth
  function authUrl() {
    const state = crypto.randomBytes(16).toString('hex'); R.states.set(state, Date.now() + 15 * 60e3);
    return `https://id.ctrader.com/my/settings/openapi/grantingaccess/?client_id=${encodeURIComponent(S.creds.clientId)}&redirect_uri=${encodeURIComponent(redirectUri())}&scope=trading&product=web&state=${state}`;
  }
  async function oauthCallback(params) {
    if (!configured()) throw new Error('save the cTrader app Client ID and Secret first');
    const state = String(params.get('state') || ''), exp = state && R.states.get(state);
    if (!state || !exp || exp < Date.now()) throw new Error('this login link has expired — tap Connect cTrader again');
    R.states.delete(state);
    if (params.get('error')) throw new Error('access was not granted (' + String(params.get('error')).slice(0, 60) + ')');
    const code = String(params.get('code') || ''); if (!code) throw new Error('no authorisation code received');
    const q = new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri(), client_id: S.creds.clientId, client_secret: S.creds.clientSecret });
    const j = await getJSON(tokenUrl() + '?' + q);
    if (!j || !j.accessToken) throw new Error('cTrader refused the login: ' + String((j && (j.description || j.errorCode)) || 'no token').slice(0, 120));
    S.login = { accessToken: j.accessToken, refreshToken: j.refreshToken, expAt: Date.now() + (+j.expiresIn || 2628000) * 1000 };
    S.accountId = null; S.accountEnv = null; S.cfg.on = false; R.wiped = false; save();
    log('cTrader login approved — connecting…'); notifyOwner('🤖 cTrader connected', 'Auto-trade stays OFF until you switch it on in the owner panel.');
    R.backoff = 5000; R.connecting = false; connect();
    return true;
  }

  // ── owner API
  function status(ownerKey) {
    const a = acc();
    return { configured: configured(), loggedIn: !!S.login, connected: R.authed, env: S.accountEnv, accountId: S.accountId, accounts: S.accounts,
      balance: R.balance, currency: R.currency, dayStart: S.day && S.day.start, openRisk: +openRisk().toFixed(2), cfg: S.cfg, redirect: redirectUri(),
      clientIdTail: S.creds && S.creds.clientId ? String(S.creds.clientId).slice(-4) : '', lastErr: R.lastErr, needRestore: !S.login,
      account: a ? { live: a.live, login: a.login, broker: a.broker } : null,
      trades: Object.values(S.trades).sort((x, y) => y.at - x.at).slice(0, 30).map(t => ({ id: t.id, sym: t.sym, side: t.side, status: t.status, lots: t.lots, fill: t.fill, why: t.why, at: t.at, riskUSD: t.riskUSD })),
      log: S.log.slice(0, 20), bk: backupBlob(ownerKey), wiped: R.wiped };
  }
  async function ownerApi(p, body = {}, ownerKey) {
    if (!S.login && typeof body.ctBk === 'string' && body.ctBk) restore(body.ctBk, ownerKey);
    const op = p.replace(/^\/api\/owner\/ctrader\/?/, '');
    try {
      if (op === 'creds') {
        const id = String(body.clientId || '').trim(), sec = String(body.clientSecret || '').trim();
        if (!/^\d+_[A-Za-z0-9]{4,}$/.test(id)) throw new Error('Client ID looks wrong — copy it from openapi.ctrader.com → Applications → Credentials');
        if (sec.length < 10) throw new Error('Secret looks too short');
        S.creds = { clientId: id, clientSecret: sec }; save(); log('app credentials saved (Client ID …' + id.slice(-4) + ')');
      } else if (op === 'connect') {
        if (!configured()) throw new Error('save the Client ID and Secret first');
        return { ...status(ownerKey), authUrl: authUrl() };
      } else if (op === 'reconnect') { R.backoff = 5000; R.connecting = false; connect(); }
      else if (op === 'disconnect') {
        disconnectSocket(); S.login = null; S.accounts = []; S.accountId = null; S.accountEnv = null; S.cfg.on = false; R.balance = null; R.currency = null; R.wiped = true; save(); log('cTrader login removed — auto-trade OFF');
      } else if (op === 'settings') {
        const c = S.cfg, n = (k, lo, hi) => { if (body[k] != null && Number.isFinite(+body[k])) c[k] = Math.min(hi, Math.max(lo, +body[k])); };
        n('riskPct', 0.05, 2); n('maxOpen', 1, 10); n('dayLossPct', 0, 10); n('maxLossPct', 0, 20); n('commLot', 0, 50); n('startBal', 0, 1e9);
        if (Array.isArray(body.grades)) c.grades = body.grades.filter(g => ['A+', 'B+'].includes(g));
        if (typeof body.allowLive === 'boolean') { c.allowLive = body.allowLive; log(body.allowLive ? 'LIVE accounts allowed' : 'LIVE accounts blocked'); }
        if (typeof body.on === 'boolean' && body.on !== c.on) {
          if (body.on && !R.authed) throw new Error('connect cTrader first');
          c.on = body.on; log(c.on ? 'AUTO-TRADE ON' : 'auto-trade OFF');
        }
        if (body.accountId != null && +body.accountId !== S.accountId) {
          const a = S.accounts.find(x => x.id === +body.accountId); if (!a) throw new Error('unknown account');
          S.accountId = a.id; S.accountEnv = a.live ? 'live' : 'demo'; S.day = null; c.startBal = 0; R.currency = null; R.symInfo = {}; save(); log(`switching to ${a.live ? 'LIVE' : 'DEMO'} account ${a.login || a.id}`); R.connecting = false; connect();
        }
        save();
      }
      return status(ownerKey);
    } catch (e) { return { ...status(ownerKey), error: e.message }; }
  }

  // periodic: balance refresh + new UTC day snapshot
  setInterval(() => { if (R.authed) loadAccount().catch(() => {}); }, 60e3).unref?.();
  if (S.login && configured()) setTimeout(connect, 1500);
  return { ownerApi, oauthCallback, status, onSignal, onSignalClosed, restore, backupBlob, redirectUri, _st: () => S, _r: () => R };
}
module.exports = { create, redirectUri };
