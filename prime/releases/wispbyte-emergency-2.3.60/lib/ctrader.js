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
  CANCEL_ORDER: 2108, RECONCILE: 2124, RECONCILE_RES: 2125, EXEC: 2126, ORDER_ERR: 2132, ERR: 2142, TOKEN_INVALID: 2147, CLIENT_DISC: 2148,
  ACCOUNTS: 2149, ACCOUNTS_RES: 2150, REFRESH: 2173, REFRESH_RES: 2174, HEARTBEAT: 51, COMMON_ERR: 50 };
const LABEL = 'SentinelPrime';
// v1.4.8 "0.25 × stop" copy mode — exactly the tested setup: Prime REVERSION signals on the 21 crosses, cost filter, 120 h time stop
const IDX_AL = { US500: ['US SP 500', 'US500', 'SPX500', 'SP500', 'USSPX', 'US 500'], NAS100: ['USTECH', 'NAS100', 'USTEC', 'NDX', 'NASDAQ'], US30: ['WALLSTREET', 'US30', 'DJ30', 'DOW'], DE30: ['GERMANY', 'DE30', 'DE40', 'GER40', 'GER30'], UK100: ['UK 100', 'UK100', 'FTSE'], JP225: ['JAPAN', 'JP225', 'JPN225', 'NIKKEI'] };   /* v2.2.93 Deriv names: US SP 500, US Tech 100 */
const OIL_AL = { USOIL: ['XTIUSD', 'WTIUSD', 'USOUSD', 'WTI', 'USCRUDE', 'SPOTCRUDE', 'CRUDEOIL', 'CRUDE', 'OILUSD', 'CL'], UKOIL: ['XBRUSD', 'BRENTUSD', 'UKOUSD', 'BRENT', 'UKBRENT', 'SPOTBRENT', 'BRN'] };
const TPK = { x025: 0.25, x040: 0.4 }, TP_TS_H = 120, TP_MAXC = 0.03;   // v1.4.9: + 0.4 × stop
const SPRF = { EURGBP: .00015, EURJPY: .028, GBPJPY: .032, AUDJPY: .021, CADJPY: .035, CHFJPY: .038, NZDJPY: .033, EURAUD: .00036, EURCAD: .00034, EURCHF: .00023, EURNZD: .00059,
  GBPAUD: .00046, GBPCAD: .0005, GBPCHF: .0004, GBPNZD: .00105, AUDCAD: .00025, AUDCHF: .00025, AUDNZD: .00034, NZDCAD: .00043, NZDCHF: .00034, CADCHF: .00025 };   // max(table, live) spread per cross
const tpCost = sym => SPRF[sym] != null ? SPRF[sym] + 0.8 * (/JPY/.test(sym) ? 0.01 : 0.0001) : null;   // + $6/lot commission ≈ 0.8 pip
const DEF = { on: false, riskPct: 0.25, maxOpen: 3, dayLossPct: 1, maxLossPct: 5, startBal: 0, tradeAmt: 0, maxLossUSD: 0, tpMode: 'prime', commLot: 6, grades: ['A+', 'B+'], allowLive: false, formOn: false, extOn: false, superOn: false, obLimit: true, d98On: true, d98RiskPct: 1, d98MaxPct: 3, d98Max: 4, d98Tp1Only: true, d98Tp1Max: 8, d98All: true };   /* v2.0.91 owner: "send every setup published ... only tp 1" — single target at TP1, every 98 setup (not just A+), no R filter (owner's explicit choice; TP1 median is only 0.019R) */   /* v2.0.37 owner: "this 98 should send trades automatically" — 🖤 Obsidian 98 + 🖤 OBSIDIAN · ₿ BTC·ETH own switch, own size (risk % of the amount), own open-trade limit */   /* v1.9.95 obLimit: 🧱 Order Blocks as real LIMIT orders at the broker */   /* v1.9.92 extOn: 🏦/💧/📺 rule trades only · superOn: 🏆 Super */   // v1.5.5 formOn: forming auto-trade, DEMO only
const BROKER_EXITS = new Set(['STOPPED', 'TP1 WIN', 'TP2 WIN', 'TP3 WIN', 'TP1 · BE', 'TP2 · BE', 'BREAK-EVEN', 'TP1 · rest SL']);   // left to the broker's own SL / TP
const wsUrl = env => process.env.CTRADER_WS_URL || (env === 'live' ? 'wss://live.ctraderapi.com:5036' : 'wss://demo.ctraderapi.com:5036');
const tokenUrl = () => process.env.CTRADER_TOKEN_URL || 'https://openapi.ctrader.com/apps/token';
const redirectUri = () => process.env.CTRADER_REDIRECT_URI || ((process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_URL || 'https://sentinel-fx-prime.onrender.com').replace(/\/+$/, '') + '/ctrader/callback');
const dayKey = t => new Date(t).toISOString().slice(0, 10);   // UTC day

function getJSON(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { Accept: 'application/json' }, timeout: 20000 }, res => {
      let b = ''; res.on('data', d => (b += d)); res.on('end', () => { try { resolve(JSON.parse(b)); } catch { reject(new Error('token endpoint returned HTTP ' + res.statusCode)); } });
    });
    req.on('timeout', () => req.destroy(new Error('token endpoint timeout'))); req.on('error', reject);
  });
}

const STATES = new Map();   // v1.5: OAuth state -> account instance (owner or member)
function create({ dataDir, file = 'ctrader.json', sharedCreds = null, member = false, say = () => {}, notifyOwner = () => {}, priceOf = () => null, BY = {}, typicalStop = () => null, markets = () => [] }) {
  const FILE = path.join(dataDir, file);
  let S = { creds: null, login: null, accounts: [], accountId: null, accountEnv: null, cfg: { ...DEF }, trades: {}, log: [], day: null, savedAt: 0 };
  try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); S = { ...S, ...j, cfg: { ...DEF, ...(j.cfg || {}) } }; } catch {}
  const R = { ws: null, open: false, authed: false, msgId: 1, pending: new Map(), hb: null, re: null, backoff: 5000, symByName: {}, symInfo: {}, balance: null, currency: null, moneyDigits: 2,
    isLimitedRisk: false, connecting: false, lastErr: '', states: new Map(), wiped: false, balAt: 0 };

  const save = () => { try { fs.mkdirSync(dataDir, { recursive: true }); S.savedAt = Date.now(); fs.writeFileSync(FILE, JSON.stringify(S), { mode: 0o600 }); } catch (e) { console.error('ctrader save', e.message); } };
  const log = (msg, lvl = 'ok') => { S.log.unshift({ at: Date.now(), msg: String(msg).slice(0, 300), lvl }); S.log = S.log.slice(0, 60); say('CT', '🤖 cTrader: ' + msg, null, lvl === 'err' ? 'warn' : 'ok'); save(); };
  const creds = () => (member ? (sharedCreds && sharedCreds()) : S.creds) || null;
  const configured = () => { const c = creds(); return !!(c && c.clientId && c.clientSecret); };
  const acc = () => S.accounts.find(a => a.id === S.accountId) || null;

  // ── encrypted phone backup (Render's disk is wiped on every restart). AES-256-GCM, key derived from the owner key.
  const bkKey = k => crypto.scryptSync('ctbk|' + String(k || '').trim(), 'sentinel-fxprime-ctbk-v1', 32, { N: 1 << 14, r: 8, p: 1 });
  function backupBlob(ownerKey) {
    if (member || !S.login || !configured() || !ownerKey) return null;
    const keep = Object.fromEntries(Object.entries(S.trades).filter(([, t]) => t.status === 'open' || t.status === 'sending' || t.status === 'pending').concat(Object.entries(S.trades).sort((a, b) => b[1].at - a[1].at).slice(0, 12)));
    const body = JSON.stringify({ creds: S.creds, login: S.login, accountId: S.accountId, accountEnv: S.accountEnv, cfg: S.cfg, trades: keep, day: S.day, at: Date.now() });
    const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', bkKey(ownerKey), iv);
    const enc = Buffer.concat([c.update(zlibGz(body)), c.final()]);
    return 'ctbk1.' + Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64url');
  }
  function zlibGz(s) { return require('zlib').gzipSync(Buffer.from(s)); }
  function restore(blob, ownerKey) {
    if (member || S.login || typeof blob !== 'string' || !blob.startsWith('ctbk1.') || !ownerKey) return false;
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
  function send(payloadType, payload = {}, expect, tag) {
    return new Promise((resolve, reject) => {
      if (!R.ws || !R.open) return reject(new Error('cTrader not connected'));
      const clientMsgId = 'p' + (R.msgId++);
      if (tag) { R.byMsg = R.byMsg || new Map(); R.byMsg.set(clientMsgId, tag); setTimeout(() => R.byMsg.delete(clientMsgId), 180000).unref?.(); }   /* v2.2.93 ORDER_ERR has no orderId — match it by the message id */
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
    if (R.dead || !configured() || !S.login || R.connecting) return;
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
        await send(PT.APP_AUTH, { clientId: creds().clientId, clientSecret: creds().clientSecret }, PT.APP_AUTH_RES);
        if (S.login.expAt && S.login.expAt - Date.now() < 7 * 864e5) await refreshToken();
        const al = await send(PT.ACCOUNTS, { accessToken: S.login.accessToken }, PT.ACCOUNTS_RES);
        S.accounts = (al.ctidTraderAccount || []).map(a => ({ id: +a.ctidTraderAccountId, live: !!a.isLive, login: a.traderLogin || null, broker: a.brokerTitleShort || a.brokerName || '' }));
        if (!S.accounts.length) throw new Error('no cTrader accounts were shared with this app — connect again and tick your account');
        if (!S.accountId || !acc()) S.accountId = (S.accounts.find(a => !a.live) || S.accounts[0]).id;
        const want = acc().live ? 'live' : 'demo';
        if (want !== env && !process.env.CTRADER_WS_URL) { S.accountEnv = want; save(); R.connecting = false; return connect(); }   // demo and live are separate servers
        S.accountEnv = want; if (want === 'live' && S.cfg.formOn && !S.cfg.allowLive) { S.cfg.formOn = false; save(); }   /* v1.9.34 live allowed with allowLive */   // v1.5.5 forming auto-trade is DEMO only
        await send(PT.ACC_AUTH, { ctidTraderAccountId: S.accountId, accessToken: S.login.accessToken }, PT.ACC_AUTH_RES);
        R.authed = true; R.connecting = false; R.backoff = 5000; R.lastErr = '';
        await loadAccount(); await loadSymbols(); await reconcile();
        if (R.access) { const AW = ['', 'CLOSE-ONLY', 'NO TRADING', 'NO LOGIN'][R.access] || 'BLOCKED'; log(`⛔ account ${(acc() || {}).login || S.accountId} is ${AW} at the broker — new trades cannot be placed. Pick another account in the owner panel.`, 'err'); if (R.accWarned !== S.accountId) { R.accWarned = S.accountId; notifyOwner('⛔ cTrader account blocked', `Account ${(acc() || {}).login || S.accountId} is ${AW} — auto-trades cannot open. Switch account in the owner panel.`); } }
        const a = acc(); log(`connected to ${a.live ? 'LIVE' : 'DEMO'} account ${a.login || a.id}${a.broker ? ' (' + a.broker + ')' : ''} · balance ${fmtMoney(R.balance)} ${R.currency || ''}`);
        if (R.balance && (!S.cfg.startBal || (S.cfg.startAcct && S.cfg.startAcct !== S.accountId))) { if (S.cfg.startBal) log(`new account → loss limits now start from its balance ${fmtMoney(R.balance)}`); S.cfg.startBal = R.balance; }   /* v1.9.85 */
        if (R.balance && S.cfg.startAcct !== S.accountId) { S.cfg.startAcct = S.accountId; save(); }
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
    R.moneyDigits = tr.moneyDigits != null ? +tr.moneyDigits : 2; R.balance = +tr.balance / 10 ** R.moneyDigits; R.isLimitedRisk = !!tr.isLimitedRisk; R.balAt = Date.now(); R.access = +tr.accessRights || 0;   /* v2.2.93 0 full · 1 close-only · 2 no trading · 3 no login */
    if (!R.currency) { try { const as = await send(PT.ASSETS, { ctidTraderAccountId: S.accountId }, PT.ASSETS_RES); const x = (as.asset || []).find(z => +z.assetId === +tr.depositAssetId); R.currency = x ? x.name : null; } catch {} }
    const dk = dayKey(Date.now()); if (!S.day || S.day.k !== dk) { S.day = { k: dk, start: R.balance }; save(); }
  }
  async function loadSymbols() {
    const r = await send(PT.SYMBOLS, { ctidTraderAccountId: S.accountId }, PT.SYMBOLS_RES); R.symByName = {};
    for (const s of r.symbol || []) if (s.enabled !== false) { const n = String(s.symbolName || '').toUpperCase(), k = n.replace(/[^A-Z]/g, ''); if (!R.symByName[n]) R.symByName[n] = +s.symbolId; if (!R.symByName[k]) R.symByName[k] = +s.symbolId; }
  }
  async function symbol(sym) {
    let id = R.symByName[sym] || (IDX_AL[sym] ? null : R.symByName[sym.replace(/[^A-Z]/g, '')]) || Object.entries(R.symByName).find(([n]) => n.startsWith(sym))?.[1];
    if (!id && (OIL_AL[sym] || IDX_AL[sym])) for (const n of (OIL_AL[sym] || IDX_AL[sym])) { id = R.symByName[n] || Object.entries(R.symByName).find(([k]) => k.startsWith(n))?.[1]; if (id) break; }   // v1.8.7 oil names per broker
    if (!id) return null;
    if (!R.symInfo[id]) { const r = await send(PT.SYMBOL_BY_ID, { ctidTraderAccountId: S.accountId, symbolId: [id] }, PT.SYMBOL_BY_ID_RES); const s = (r.symbol || [])[0]; if (!s) return null; R.symInfo[id] = s; }
    return { id, ...R.symInfo[id] };
  }
  async function reconcile() {
    const r = await send(PT.RECONCILE, { ctidTraderAccountId: S.accountId }, PT.RECONCILE_RES);
    const live = new Set((r.position || []).filter(p => !p.tradeData || !p.tradeData.label || p.tradeData.label === LABEL).map(p => +p.positionId));
    for (const t of Object.values(S.trades)) if (t.status === 'open' && t.acct === S.accountId && t.posId && !live.has(+t.posId)) { t.status = 'closed'; t.why = 'closed at the broker (SL / TP / manual)'; t.closedAt = Date.now(); }
    /* v1.9.95 🧱 limit orders: still waiting? filled while we were offline? */
    const ords = new Set((r.order || []).map(o => +o.orderId)), used = new Set(Object.values(S.trades).filter(t => t.posId).map(t => +t.posId));
    for (const t of Object.values(S.trades)) if (t.limit && t.status === 'pending' && t.acct === S.accountId && t.orderId && !ords.has(+t.orderId)) {
      const p = (r.position || []).find(q => q.tradeData && +q.tradeData.symbolId === +t.symId && q.tradeData.label === LABEL && +q.tradeData.openTimestamp >= t.at && !used.has(+q.positionId) && (+q.tradeData.tradeSide === (t.d === 1 ? 1 : 2)));
      if (p) { t.posId = +p.positionId; t.status = 'open'; t.openAt = +p.tradeData.openTimestamp; t.fill = +p.price || null; used.add(t.posId); log(`🧱 LIMIT ${t.side} ${t.sym} filled while the app was reconnecting`); }
      else { t.status = 'closed'; t.closedAt = Date.now(); t.why = 'limit order no longer at the broker (filled + closed, cancelled or expired while the app was offline) — check cTrader History'; } }
    save();
  }

  function onMessage(raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    const p = m.payload || {}, pend = m.clientMsgId && R.pending.get(m.clientMsgId);
    if (pend && (m.payloadType === pend.expect)) { clearTimeout(pend.t); R.pending.delete(m.clientMsgId); pend.resolve(p); }
    else if (pend && (m.payloadType === PT.ERR || m.payloadType === PT.COMMON_ERR)) { clearTimeout(pend.t); R.pending.delete(m.clientMsgId); pend.reject(new Error(p.description || p.errorCode || 'cTrader error')); }
    switch (m.payloadType) {
      case PT.EXEC: return onExec(p);
      case PT.ORDER_ERR: { const t = findTrade(p.orderId, p.positionId, null) || (m.clientMsgId && R.byMsg && R.byMsg.get(m.clientMsgId)) || null; if (p.errorCode === 'TRADING_NOT_ALLOWED') { R.access = R.access || 1; p.description = 'this cTrader account does not allow new trades (close-only / challenge ended) — pick another account in the owner panel'; } if (!t) { log('order rejected: ' + (p.description || p.errorCode), 'err'); return; } if (t && t.status === 'sending') { t.status = 'error'; t.why = 'order rejected: ' + (p.description || p.errorCode); save(); log(`${t.side} ${t.sym} rejected: ${p.description || p.errorCode}`, 'err'); notifyOwner('🤖 cTrader order rejected', `${t.side} ${t.sym}: ${p.description || p.errorCode}`); } return; }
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
    if (t.limit && +p.executionType === 2 && t.status === 'sending') { t.status = 'pending'; save(); log(`🧱 LIMIT ${t.side} ${t.sym} placed at the broker · ${t.lots} lots @ ${t.entry} · SL ${t.sl} · TP ${t.tp} · risk $${t.riskUSD}`);
      notifyOwner('🧱 cTrader LIMIT ' + t.side + ' ' + t.sym, `Waiting at the block: ${t.lots} lots @ ${t.entry} · SL ${t.sl} · TP ${t.tp} · risk $${t.riskUSD} (${S.accountEnv === 'live' ? 'LIVE' : 'DEMO'})`); return; }
    if (t.limit && (+p.executionType === 5 || +p.executionType === 6) && (t.status === 'pending' || t.status === 'sending')) { t.status = 'cancelled'; t.why = t.why || (+p.executionType === 6 ? 'limit order expired at the broker' : 'limit order cancelled'); t.closedAt = Date.now(); save(); log(`🧱 LIMIT ${t.side} ${t.sym} ${+p.executionType === 6 ? 'expired' : 'cancelled'} · ${t.why}`); return; }
    if (+p.executionType === 3 && pos.positionId && (t.status === 'sending' || (t.limit && t.status === 'pending'))) {
      t.posId = +pos.positionId; t.fill = +(o.executionPrice || pos.price || 0) || null; t.status = 'open'; t.openAt = Date.now(); save();
      log(`${t.side} ${t.sym} filled · ${t.lots} lots @ ${t.fill} (${S.accountEnv === 'live' ? 'LIVE' : 'DEMO'})`);
      notifyOwner('🤖 cTrader ' + t.side + ' ' + t.sym, `${t.side} ${t.lots} lots @ ${t.fill} · SL ${t.sl} · TP ${t.tp} (${S.accountEnv === 'live' ? 'LIVE' : 'DEMO'})`);
      send(PT.AMEND, { ctidTraderAccountId: S.accountId, positionId: t.posId, stopLoss: t.beDone && t.bookEntry ? t.bookEntry : t.sl, takeProfit: t.tp || undefined }).catch(e => log('could not lock SL/TP: ' + e.message, 'err'));   // exact Prime levels
      loadAccount().catch(() => {});
      return;
    }
    const cdP = t.p98 && pos.positionId && +pos.positionStatus !== 2 && p.deal && p.deal.closePositionDetail;   /* v2.0.37 98: the ¼ closed at T1 */
    if (cdP && cdP.grossProfit != null && (p.deal.dealId == null ? t.pnlPart == null : !(t.partDeals || []).includes(String(p.deal.dealId)))) { const md = cdP.moneyDigits != null ? +cdP.moneyDigits : R.moneyDigits; t.partDeals = (t.partDeals || []).concat(p.deal.dealId != null ? [String(p.deal.dealId)] : []); t.pnlPart = +((+t.pnlPart || 0) + (+cdP.grossProfit + +(cdP.swap || 0) + +(cdP.commission || 0)) / 10 ** md).toFixed(2); save(); }   /* v2.0.40 T1 + T2 parts add up */
    const cd = pos.positionId && +pos.positionStatus === 2 && p.deal && p.deal.closePositionDetail;
    if (cd && cd.grossProfit != null && t.pnl == null) { const md = cd.moneyDigits != null ? +cd.moneyDigits : R.moneyDigits; t.pnl = +((+cd.grossProfit + +(cd.swap || 0) + +(cd.commission || 0)) / 10 ** md + (+t.pnlPart || 0)).toFixed(2); save(); }   // v1.5.5 $ result
    if (pos.positionId && +pos.positionStatus === 2 && p.deal && +p.deal.executionPrice > 0 && t.exitPx == null) { t.exitPx = +p.deal.executionPrice; save(); }   // v1.6.0 real exit price
    if (pos.positionId && +pos.positionStatus === 2 && t.status === 'open') {   // position closed (SL / TP / our close / manual)
      t.status = 'closed'; t.closedAt = Date.now(); t.why = t.why || 'closed at the broker'; save(); log(`${t.side} ${t.sym} position closed${t.pnl != null ? ` · ${t.pnl >= 0 ? '+' : ''}$${t.pnl}` : ''}`); loadAccount().catch(() => {});
    }
  }

  // ── money: USD loss per 1 unit of base currency for a price move `dist` (null when we cannot convert safely)
  function usdPerUnit(a, dist, price) {
    if (a.sym === 'XAUUSD' || a.sym === 'XAGUSD' || a.cls === 'energy') return dist;   // v1.9.0 oil is priced in USD per barrel
    const q = a.quote || (a.ccy && a.ccy[1]) || a.sym.slice(3);
    if (q === 'USD') return dist;
    if (a.sym.startsWith('USD')) return price > 0 ? dist / price : null;
    const direct = priceOf(q + 'USD'), inv = priceOf('USD' + q);
    if (direct > 0) return dist * direct; if (inv > 0) return dist / inv; return null;
  }
  // v1.4.6 — sizing base: the owner's "Amount to trade" ($), never more than the real cTrader balance; 0 = whole balance.
  function sizeBase() {
    const amt = +S.cfg.tradeAmt || 0, bal = R.balance;
    if (amt > 0) return bal > 0 ? Math.min(amt, bal) : amt;
    return bal > 0 ? bal : 0;
  }
  // Lot-size preview for every Prime market at the current amount (typical Prime stop from its own recent signals, 0.01 lot steps).
  let PV = { at: 0, key: '', rows: [] };
  function preview() {
    const base = sizeBase(), capUSD = +S.cfg.maxLossUSD || 0, q25 = TPK[S.cfg.tpMode] != null, K = TPK[S.cfg.tpMode] || 0.08, key = base + '|' + S.cfg.riskPct + '|' + S.cfg.commLot + '|' + capUSD + '|' + S.cfg.tpMode;
    if (PV.key === key && Date.now() - PV.at < 60e3) return PV.rows;
    const risk = capUSD > 0 ? capUSD : base * S.cfg.riskPct / 100, rows = [];
    for (const a of markets()) {
      try {
        if (q25 && SPRF[a.sym] == null) { rows.push({ sym: a.sym, off: true }); continue; }
        const dist = typicalStop(a.sym), px = priceOf(a.sym); if (!(dist > 0) || !(px > 0)) { rows.push({ sym: a.sym, na: true }); continue; }
        const per = usdPerUnit(a, dist, px); if (!(per > 0)) { rows.push({ sym: a.sym, na: true }); continue; }
        const contract = a.contract || (a.cls === 'forex' ? 100000 : 100);
        const commUnit = a.cls === 'crypto' ? (+S.cfg.commLot || 0) * px / 100000 : (+S.cfg.commLot || 0) / contract;
        const perLot = (per + commUnit) * contract, minLot = 0.01;   // $ lost per 1.00 lot if Prime's stop is hit
        const lots = Math.floor(risk / perLot * 100 + 1e-9) / 100, minRisk = minLot * perLot;
        const ok = lots >= minLot || (!capUSD && minRisk <= 1.5 * risk);
        const L = ok ? Math.max(lots, minLot) : 0, winLot = (K * per - commUnit) * contract;   // $ per 1.00 lot at TP (Prime TP1 ≈ 0.08 × stop)
        rows.push({ sym: a.sym, stop: +dist.toPrecision(4), lots: L, win: +(L * winLot).toFixed(2), risk: +(ok ? L * perLot : minRisk).toFixed(2), ok,
          need: capUSD > 0 ? Math.ceil(minRisk) : Math.ceil(minRisk / 1.5 / (S.cfg.riskPct / 100)) });   // $-cap mode: smallest max-loss that fits 0.01 lot   // smallest amount that can trade this market at the current risk %
      } catch { rows.push({ sym: a.sym, na: true }); }
    }
    PV = { at: Date.now(), key, rows }; return rows;
  }
  const openTrades = () => Object.values(S.trades).filter(t => (t.status === 'open' || t.status === 'sending' || t.status === 'pending') && t.acct === S.accountId);   /* v1.9.95 a waiting 🧱 limit order reserves its risk */
  const openRisk = () => openTrades().filter(t => !t.p98).reduce((s, t) => s + (+t.riskUSD || 0), 0);   /* v2.0.37 98 trades have their own size rule */

  async function onSignal(sig, a) {
    const FM = !!(sig && sig.forming);   // v1.5.5 forming paper entry → DEMO account only
    const PX = !!(sig && sig.px), pxOn = !member && S.cfg.pxMode !== false;   /* v1.9.42 owner: PRIME X signals replace main Prime signals */
    const SU = PX && sig.px === 'SUPER';   /* v1.9.92 🏆 Super: own switch (works even when Forming / main auto-trade are off) */
    if (sig && FM && sig.ext === 'OB' && sig.ref && !sig.limit && !S.trades[sig.id]) {   /* v1.9.95 the block's LIMIT order is already at the broker → the Forming entry takes it over (no second order) */
      const L = Object.values(S.trades).find(t => t.obRef === sig.ref && t.acct === S.accountId && (t.status === 'pending' || t.status === 'open' || t.status === 'sending'));
      if (L) { delete S.trades[L.id]; L.lid = L.id; L.id = sig.id; S.trades[sig.id] = L; save(); log(`🧱 ${L.side} ${L.sym}: Forming entry linked to the limit order already at the broker (${L.status}) — no second order`); return L; } }
    const P98 = FM && (sig.ext === 'D98' || sig.ext === 'C98' || sig.ext === 'M98' || sig.ext === 'E98');
    /* v2.0.91 owner: "only tp 1" — single target at TP1 for every 98 setup. Declared here so the cap check below can see it. */
    const TP1ONLY = !!P98 && sig && S.cfg.d98Tp1Only !== false && sig.p1 != null && +sig.p1 > 0;
    if (!sig || !a || !(P98 ? S.cfg.d98On !== false && !member : FM ? (S.cfg.formOn || (sig.ext && S.cfg.extOn)) && !member : SU ? S.cfg.superOn && !member : PX ? S.cfg.on && pxOn : S.cfg.on && !pxOn) || S.trades[sig.id]) return;
    const LIM = !!(FM && sig.limit);   /* v1.9.95 🧱 real LIMIT order at the block */
    const rec = S.trades[sig.id] = { id: sig.id, sym: sig.sym, side: sig.side, d: sig.d, grade: sig.grade, at: Date.now(), status: 'skipped', why: '', acct: S.accountId, sl: sig.sl, tp: sig.tps && sig.tps[0], kind: FM ? 'forming' : PX ? 'px' : 'signal', src: PX ? sig.px : undefined, ...(LIM ? { limit: true, ext: 'OB', obRef: sig.ref, entry: +sig.entry, exp: sig.exp || null } : {}) };
    const skip = why => { rec.why = why; save(); log(`skipped ${FM ? 'forming ' : ''}${sig.side} ${sig.sym}: ${why}`, 'err'); return rec; };
    try {
      if (S.accountEnv === 'live' && !S.cfg.allowLive) return skip('live account blocked (switch on "Allow a LIVE account" to permit it)');
      if (!FM && !PX && !(S.cfg.grades || []).includes(sig.grade)) return skip(`grade ${sig.grade} is not in the copy list`);
      if ((FM || PX) && P98 && S.cfg.d98All !== false) { if (openTrades().some(t => t.sym === sig.sym && t.p98)) return skip('a 98 trade is already open on this market'); }
      else if ((FM || PX) && openTrades().some(t => t.sym === sig.sym)) return skip('a trade is already open on this market');
      if (!R.authed) return skip('cTrader not connected');
      if (R.access) return skip(`this cTrader account is ${['', 'CLOSE-ONLY', 'NO TRADING', 'NO LOGIN'][R.access] || 'blocked'} at the broker — switch account in the owner panel`);   /* v2.2.93 */
      if (Date.now() - (sig.t || 0) > 15 * 60e3) return skip('signal is older than 15 minutes');
      const D98CAP = TP1ONLY ? (+S.cfg.d98Tp1Max || 8) : (+S.cfg.d98Max || 4);   /* v2.0.91 TP1-only fills fast, so it gets its own cap */
      if (P98 ? openTrades().filter(t => t.p98).length >= D98CAP : openTrades().filter(t => !t.p98).length >= S.cfg.maxOpen) return skip(P98 ? `max open 98 trades (${D98CAP}) reached` : `max open trades (${S.cfg.maxOpen}) reached`);
      if (R.currency && R.currency !== 'USD') return skip(`account currency ${R.currency} — only USD accounts are supported`);
      if (Date.now() - R.balAt > 60e3) await loadAccount();
      const s = await symbol(sig.sym); if (!s) return skip(`${sig.sym} is not available on this account`);
      const q25 = !FM && !PX && TPK[S.cfg.tpMode] != null, K = TPK[S.cfg.tpMode], ML = `"${K} × stop" mode`;
      if (q25 && !(sig.prime && sig.prime.fam === 'REVERSION' && SPRF[sig.sym] != null)) return skip(`${ML} copies only Prime's cross-pair REVERSION signals (the tested setup) — ${sig.sym} skipped`);
      const NOTP = (PX || (FM && sig.ext)) && !(sig.tps && +sig.tps[0] > 0);   /* v1.9.75 🏦/💧 rule exits */   /* v1.9.42 🧲 Lone Gap has no fixed TP */
      /* v2.0.91 owner: "only tp 1" — the single target IS TP1. The ladder's T3/T2 remain on the chart and in Forming,
         but the order that reaches the broker is entry -> SL -> TP1 and nothing else. */
      const entry = +sig.entry, sl = +sig.sl, dist = Math.abs(entry - sl),
            tp = TP1ONLY ? +sig.p1 : (NOTP ? null : q25 ? entry + sig.d * K * dist : +sig.tps[0]),
            tpd = NOTP && !TP1ONLY ? 0 : Math.abs(tp - entry);
      if (!(dist > 0 && (NOTP || tpd > 0))) return skip('invalid levels');
      if (q25 && tpCost(sig.sym) / dist > TP_MAXC) return skip(`${ML}: spread + commission is ${(100 * tpCost(sig.sym) / dist).toFixed(1)}% of the stop (max 3%, as tested)`);
      if (q25) { rec.tp = tp; rec.tpMode = S.cfg.tpMode; rec.tsAt = (sig.t || Date.now()) + TP_TS_H * 3600e3; }
      const px = priceOf(sig.sym) || entry;
      if (!LIM && !NOTP && (sig.d === 1 ? px >= tp : px <= tp)) return skip('price is already at Prime TP1');
      if (LIM && (sig.d === 1 ? px <= entry : px >= entry)) return skip('price is already through the block entry — the Forming signal handles it');
      if (sig.d === 1 ? px <= sl : px >= sl) return skip('price is already beyond Prime SL');
      const dRisk = PX ? Math.abs(px - sl) : dist;   /* v1.9.42 PRIME X: size on the real distance from the price now to the book SL */
      if (PX && (dRisk > 1.6 * dist || dRisk < 0.4 * dist)) return skip('price moved too far from the PRIME X entry');
      const per = usdPerUnit(a, dRisk, px); if (!(per > 0)) return skip('cannot convert this pair to USD right now');
      const contract = a.cls === 'energy' && +s.lotSize > 0 ? +s.lotSize / 100 : a.contract || (a.cls === 'forex' ? 100000 : 100);   // v1.8.7 oil: broker's own lot size
      const commUnit = a.cls === 'crypto' ? (+S.cfg.commLot || 0) * px / 100000 : (+S.cfg.commLot || 0) / contract;   // crypto: $commLot per $100k traded
      const perUnit = per + commUnit;   // loss per unit if SL is hit, commission included
      const bal = R.balance, base = sizeBase(), capUSD = P98 ? 0 : +S.cfg.maxLossUSD || 0, risk = P98 ? base * (+S.cfg.d98RiskPct || 1) / 100 : (capUSD > 0 ? capUSD : base * S.cfg.riskPct / 100) * ((PX || (FM && sig.ext === 'AIL')) && sig.riskX > 0 ? sig.riskX : 1);   /* v2.0.6 🧬 AI LAB ladder: micro ×0.1 · half ×0.5 · full ×1 */   // v1.4.6 amount · v1.4.7 owner $ cap per trade
      const step = +s.stepVolume || 100, minV = +s.minVolume || step, maxV = +s.maxVolume || 1e12;
      let vol = Math.floor((risk / perUnit) * 100 / step) * step;   // volume is in 0.01 units
      if (vol < minV && capUSD > 0) return skip(`the smallest size (0.01 lot) on ${sig.sym} would lose $${((minV / 100) * perUnit).toFixed(2)} at Prime's stop — more than your $${capUSD} max loss per trade`);
      if (P98 && vol < minV) { vol = minV; if ((vol / 100) * perUnit > base * (+S.cfg.d98MaxPct || 3) / 100) return skip(`98: the smallest size (0.01 lot) on ${sig.sym} would lose $${((vol / 100) * perUnit).toFixed(2)} at the 98 stop — more than ${+S.cfg.d98MaxPct || 3}% of $${base.toFixed(2)}`); }
      if (vol < minV) { vol = minV; if ((vol / 100) * perUnit > 1.5 * risk) return skip(`amount $${base.toFixed(2)} is too small for ${sig.sym}: the smallest size (0.01 lot) risks $${((vol / 100) * perUnit).toFixed(2)}, more than 1.5× the ${S.cfg.riskPct}% risk ($${risk.toFixed(2)}) — raise the amount`); }
      vol = Math.min(vol, maxV);
      const riskUSD = (vol / 100) * perUnit;
      // prop-firm worst-case guards: every open copied trade counted as a full SL loss
      const dayStart = (S.day && S.day.k === dayKey(Date.now()) && S.day.start) || bal, dayLost = Math.max(0, dayStart - bal);
      const oR = P98 ? 0 : openRisk();   /* v2.0.37 98 trades: guards count the real losses only (the 98 stop is wide by design) */
      if (S.cfg.dayLossPct > 0 && dayLost + oR + (P98 ? 0 : riskUSD) > dayStart * S.cfg.dayLossPct / 100) return skip(`daily loss stop: today −$${dayLost.toFixed(2)} + open risk $${openRisk().toFixed(2)} + this $${riskUSD.toFixed(2)} would exceed ${S.cfg.dayLossPct}%`);
      const start = +S.cfg.startBal || bal, totLost = Math.max(0, start - bal);
      if (S.cfg.maxLossPct > 0 && totLost + oR + (P98 ? 0 : riskUSD) > start * S.cfg.maxLossPct / 100) return skip(`total loss stop: −$${totLost.toFixed(2)} + open risk + this trade would exceed ${S.cfg.maxLossPct}% of $${start.toFixed(2)}`);
      const digits = +s.digits || 5, q = 10 ** Math.max(0, 5 - digits), rel = x => Math.max(q, Math.round(x * 1e5 / q) * q);
      const rnd = x => +x.toFixed(digits);
      const coid = ('SP' + sig.id).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 50);
      Object.assign(rec, { status: 'sending', why: '', coid, vol, symId: s.id, lots: +(vol / 100 / contract).toFixed(2), riskUSD: +riskUSD.toFixed(2), sl: rnd(sl), tp: tp == null ? null : rnd(tp) });
      if (PX) { rec.digits = digits; rec.tsAt = sig.ts || null; rec.bookEntry = entry; rec.r0 = dist; }
      if (P98) Object.assign(rec, { p98: sig.ext, ext: sig.ext, digits, step, minV, contract, t1: sig.p1 != null ? rnd(+sig.p1) : null, lock: sig.lock != null ? rnd(+sig.lock) : null });
      save();
      const order = { ctidTraderAccountId: S.accountId, symbolId: s.id, orderType: 1, tradeSide: sig.d === 1 ? 1 : 2, volume: vol, relativeStopLoss: rel(dRisk), ...(NOTP ? {} : { relativeTakeProfit: rel(PX ? Math.abs(tp - px) : tpd) }), label: LABEL, comment: (FM ? `Prime ${sig.ext ? sig.ext + ' ' : 'FORMING '}${sig.sym}` : SU ? `Prime SUPER ${sig.sym}` : PX ? `Prime X ${sig.px} ${sig.sym}` : `Prime ${sig.grade} ${sig.sym}`).slice(0, 100), clientOrderId: coid };
      if (LIM) { delete order.relativeStopLoss; delete order.relativeTakeProfit; Object.assign(order, { orderType: 2, limitPrice: rnd(entry), stopLoss: rnd(sl), takeProfit: rnd(tp), comment: `Prime OB LIMIT ${sig.sym}`,
        ...(sig.exp > Date.now() ? { timeInForce: 1, expirationTimestamp: Math.round(sig.exp) } : {}) }); }
      if (R.isLimitedRisk) order.guaranteedStopLoss = true;
      await send(PT.NEW_ORDER, order, undefined, rec);
      log(`sent ${sig.side} ${sig.sym} · ${rec.lots} lots (${capUSD > 0 ? 'max loss $' + capUSD : 'sized on $' + base.toFixed(2)}) · risk $${rec.riskUSD} · SL ${rec.sl} · TP ${rec.tp}`);
      setTimeout(() => { if (rec.status === 'sending') { rec.status = 'error'; rec.why = LIM ? 'cTrader did not confirm the limit order within 60 s — check the cTrader app' : 'no fill confirmation from cTrader within 60 s — check the cTrader app'; save(); log(`${sig.side} ${sig.sym}: no fill confirmation`, 'err'); } }, 60000).unref?.();
    } catch (e) { if (rec.status === 'sending' || rec.status === 'skipped') { rec.status = 'error'; rec.why = e.message; save(); log(`${sig.side} ${sig.sym} failed: ${e.message}`, 'err'); } }
    return rec;
  }
  /* v1.9.95 remove the block's waiting LIMIT order (block cancelled / desk trade finished without a broker fill). A filled one is left to its own SL / TP. */
  async function cancelLimit(obRef, why) { const t = Object.values(S.trades).find(x => x.obRef === obRef && x.limit && (x.status === 'pending' || x.status === 'sending') && x.acct === S.accountId); if (!t) return null;
    t.why = why || 'block order removed';
    if (!t.orderId || !R.authed) { log(`🧱 could not cancel LIMIT ${t.side} ${t.sym} (${!t.orderId ? 'no order id yet' : 'cTrader not connected'}) — remove it in cTrader`, 'err'); return t; }
    try { await send(PT.CANCEL_ORDER, { ctidTraderAccountId: S.accountId, orderId: +t.orderId }); log(`🧱 cancelling LIMIT ${t.side} ${t.sym} · ${t.why}`); } catch (e) { log(`🧱 cancel LIMIT ${t.sym} failed: ${e.message}`, 'err'); }
    return t; }
  async function onSignalClosed(sig) {
    const t = sig && S.trades[sig.id]; if (!t || t.status !== 'open' || !t.posId) return;
    if (BROKER_EXITS.has(sig.status)) return;   // SL / TP are handled by the broker's own orders
    if (TPK[t.tpMode] != null && /TP|BE|BREAK/.test(String(sig.status))) return;   // v1.4.8: the copy has its own wider TP and 120 h time stop
    try { await send(PT.CLOSE, { ctidTraderAccountId: S.accountId, positionId: t.posId, volume: t.vol }); t.status = 'closed'; t.closedAt = Date.now(); t.why = `Prime exit: ${sig.status}`; save(); log(`closed ${t.side} ${t.sym} — Prime exit (${sig.status})`); }
    catch (e) { log(`could not close ${t.side} ${t.sym}: ${e.message}`, 'err'); }
  }

  // ── OAuth
  function authUrl() {
    const state = crypto.randomBytes(16).toString('hex'); STATES.set(state, { exp: Date.now() + 15 * 60e3, inst: API });
    for (const [k, v] of STATES) if (v.exp < Date.now()) STATES.delete(k);
    return `https://id.ctrader.com/my/settings/openapi/grantingaccess/?client_id=${encodeURIComponent(creds().clientId)}&redirect_uri=${encodeURIComponent(redirectUri())}&scope=trading&product=web&state=${state}`;
  }
  async function oauthCallback(params) {
    if (!configured()) throw new Error('save the cTrader app Client ID and Secret first');
    const state = String(params.get('state') || ''), ent = state && STATES.get(state), exp = ent && ent.inst === API && ent.exp;
    if (!state || !exp || exp < Date.now()) throw new Error('this login link has expired — tap Connect cTrader again');
    STATES.delete(state);
    if (params.get('error')) throw new Error('access was not granted (' + String(params.get('error')).slice(0, 60) + ')');
    const code = String(params.get('code') || ''); if (!code) throw new Error('no authorisation code received');
    const q = new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri(), client_id: creds().clientId, client_secret: creds().clientSecret });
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
      balance: R.balance, currency: R.currency, sizeBase: +sizeBase().toFixed(2), preview: preview(), dayStart: S.day && S.day.start, openRisk: +openRisk().toFixed(2), cfg: S.cfg, redirect: redirectUri(),
      clientIdTail: creds() && creds().clientId ? String(creds().clientId).slice(-4) : '', lastErr: R.lastErr, access: R.access || 0, needRestore: !S.login,
      account: a ? { live: a.live, login: a.login, broker: a.broker } : null,
      trades: Object.values(S.trades).sort((x, y) => y.at - x.at).slice(0, 30).map(t => ({ id: t.id, sym: t.sym, side: t.side, status: t.status === 'open' && t.acct && S.accountId && t.acct !== S.accountId ? 'prev acct' : t.status, prevAcct: t.status === 'open' && !!t.acct && !!S.accountId && t.acct !== S.accountId ? (((S.accounts || []).find(a => a.id === t.acct) || {}).login || t.acct) : undefined, lots: t.lots, fill: t.fill, why: t.why, at: t.at, riskUSD: t.riskUSD, kind: t.kind || 'signal', pnl: t.pnl, exitPx: t.exitPx || null, tp: t.tp || null, limit: t.limit || undefined, entry: t.limit ? t.entry : undefined, obRef: t.obRef || undefined })),
      log: S.log.slice(0, 20), bk: backupBlob(ownerKey), wiped: R.wiped };
  }
  async function ownerApi(p, body = {}, ownerKey) {
    if (!S.login && typeof body.ctBk === 'string' && body.ctBk) restore(body.ctBk, ownerKey);
    const op = p.replace(/^\/api\/owner\/ctrader\/?/, '');
    try {
      if (op === 'creds') {
        if (member) throw new Error('not allowed');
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
        if (body.tpMode === 'prime' || TPK[body.tpMode] != null) { if (c.tpMode !== body.tpMode) log(body.tpMode !== 'prime' ? `TP for copies: ${TPK[body.tpMode]} × stop (cross REVERSION signals only, 5-day time stop)` : 'TP for copies: Prime TP1'); c.tpMode = body.tpMode; PV.key = ''; }
        if (body.maxLossUSD != null && Number.isFinite(+body.maxLossUSD)) { c.maxLossUSD = Math.min(1e6, Math.max(0, Math.round(+body.maxLossUSD * 100) / 100)); PV.key = ''; log(c.maxLossUSD > 0 ? `max loss per trade set to $${c.maxLossUSD} — every lot is sized to fit it` : 'max loss per trade cleared — lots follow the risk %'); }
        if (body.tradeAmt != null && Number.isFinite(+body.tradeAmt)) { c.tradeAmt = Math.min(1e9, Math.max(0, Math.round(+body.tradeAmt * 100) / 100)); PV.key = ''; log(c.tradeAmt > 0 ? `amount to trade set to $${c.tradeAmt} — lot sizes follow it` : 'amount to trade cleared — lots follow the whole balance'); }
        if (Array.isArray(body.grades)) c.grades = body.grades.filter(g => ['A+', 'B+'].includes(g));
        if (typeof body.allowLive === 'boolean') { c.allowLive = body.allowLive; log(body.allowLive ? 'LIVE accounts allowed' : 'LIVE accounts blocked'); if (!c.allowLive && S.accountEnv === 'live' && c.formOn) { c.formOn = false; log('forming auto-trade OFF — LIVE accounts blocked'); } }
        if (typeof body.formOn === 'boolean' && body.formOn !== c.formOn) {   // v1.5.5
          if (member) throw new Error('not allowed');
          if (body.formOn && !R.authed) throw new Error('connect cTrader first');
          if (body.formOn && S.accountEnv === 'live' && !c.allowLive) throw new Error('switch on "Allow a LIVE account" first');
          c.formOn = body.formOn; log(c.formOn ? `FORMING AUTO-TRADE ON (${S.accountEnv === 'live' ? 'LIVE' : 'DEMO'} account · Quality ≥ 70 + progress ≥ 80%)` : 'forming auto-trade OFF');
        }
        for (const [k, on, off] of [['extOn', '🏦/📺 RULE TRADES AUTO-TRADE ON (Wall Street Forming rules + Fed day + Liquidity + Order Blocks, without normal Forming)', 'rule-trade auto-trade OFF'], ['superOn', '🏆 SUPER AUTO-TRADE ON (first plan · stop follows Super into profit · 10-day time stop)', 'Super auto-trade OFF']])   /* v1.9.92 */
          if (typeof body[k] === 'boolean' && body[k] !== !!c[k]) { if (member) throw new Error('not allowed'); if (body[k] && !R.authed) throw new Error('connect cTrader first'); if (body[k] && S.accountEnv === 'live' && !c.allowLive) throw new Error('switch on "Allow a LIVE account" first'); c[k] = body[k]; log(c[k] ? on : off); }
        if (typeof body.obLimit === 'boolean' && !member && body.obLimit !== c.obLimit) { c.obLimit = body.obLimit; log(c.obLimit ? '🧱 Order Blocks: real LIMIT orders at the broker (placed when the block forms)' : '🧱 Order Blocks: market order when the block fills (no limit orders)'); }   /* v1.9.95 */
        if (typeof body.pxMode === 'boolean' && !member) { c.pxMode = body.pxMode; log(body.pxMode ? '💠 PRIME X signals will be copied (main Prime signals stop)' : 'main Prime signals will be copied again (PRIME X copies stop)'); }
        if (typeof body.on === 'boolean' && body.on !== c.on) {
          if (body.on && !R.authed) throw new Error('connect cTrader first');
          c.on = body.on; log(c.on ? 'AUTO-TRADE ON' : 'auto-trade OFF');
        }
        if (body.accountId != null && +body.accountId !== S.accountId) {
          const a = S.accounts.find(x => x.id === +body.accountId); if (!a) throw new Error('unknown account');
          S.accountId = a.id; S.accountEnv = a.live ? 'live' : 'demo'; S.day = null; if (a.live && c.formOn && !c.allowLive) { c.formOn = false; log('forming auto-trade OFF — LIVE accounts are not allowed'); } c.startBal = 0; R.currency = null; R.symInfo = {}; save(); log(`switching to ${a.live ? 'LIVE' : 'DEMO'} account ${a.login || a.id}`); R.connecting = false; connect();
        }
        save();
      }
      return status(ownerKey);
    } catch (e) { return { ...status(ownerKey), error: e.message }; }
  }

  // periodic: balance refresh + new UTC day snapshot
  R.t1 = setInterval(() => { if (R.authed) loadAccount().catch(() => {}); }, 60e3); R.t1.unref?.();
  R.t2 = setInterval(async () => {   // v1.4.8: 120 h time stop for "0.25 × stop" copies (as in the test)
    if (!R.authed) return;
    for (const t of Object.values(S.trades)) if ((TPK[t.tpMode] != null || t.kind === 'px') && t.status === 'open' && t.posId && t.tsAt && Date.now() >= t.tsAt && t.acct === S.accountId) {
      try { await send(PT.CLOSE, { ctidTraderAccountId: S.accountId, positionId: t.posId, volume: t.vol }); t.status = 'closed'; t.closedAt = Date.now(); t.why = t.kind === 'px' ? 'PRIME X time stop' : `5-day time stop (${TPK[t.tpMode]} × stop mode)`; save(); log(`closed ${t.side} ${t.sym} — 5-day time stop`); }
      catch (e) { log(`could not close ${t.side} ${t.sym}: ${e.message}`, 'err'); }
    }
  }, 5 * 60e3); R.t2.unref?.();
  if (S.login && configured()) setTimeout(connect, member ? 3000 + Math.random() * 20000 : 1500);
  const brief = () => ({ linked: !!S.login, connected: R.authed, on: !!S.cfg.on, env: S.accountEnv || null, open: openTrades().length });
  function destroy(wipe) { R.dead = true; clearInterval(R.t1); clearInterval(R.t2); disconnectSocket(); if (wipe) { try { fs.unlinkSync(FILE); } catch {} } }
  const formTrades = () => Object.values(S.trades).filter(t => t.kind === 'forming').sort((x, y) => y.at - x.at).slice(0, 60).map(t => ({ id: t.id, sym: t.sym, side: t.side, status: t.status, lots: t.lots, fill: t.fill, why: t.why, at: t.at, riskUSD: t.riskUSD, pnl: t.pnl, closedAt: t.closedAt }));
  const tradeOf = id => (S.trades[id] ? { ...S.trades[id], env: S.accountEnv } : null);
  /* v1.9.42 PRIME X copies follow the PRIME X book: close when the book closes · stop → entry when the book moves it */
  async function extClose(id, why) { const t = S.trades[id]; if (!t || t.kind !== 'forming' || t.status !== 'open' || !t.posId || t.acct !== S.accountId || !R.authed) return;   /* v1.9.75 🏦/💧 rule exit */
    try { await send(PT.CLOSE, { ctidTraderAccountId: S.accountId, positionId: t.posId, volume: t.vol }); t.status = 'closed'; t.closedAt = Date.now(); t.why = why || 'rule exit'; save(); log(`closed ${t.side} ${t.sym} — ${t.why}`); }
    catch (e) { log(`could not close ${t.side} ${t.sym}: ${e.message}`, 'err'); } }
  async function pxClose(id, why) { const t = S.trades[id]; if (!t || t.kind !== 'px' || t.status !== 'open' || !t.posId || t.acct !== S.accountId || !R.authed) return;
    try { await send(PT.CLOSE, { ctidTraderAccountId: S.accountId, positionId: t.posId, volume: t.vol }); t.status = 'closed'; t.closedAt = Date.now(); t.why = why || 'PRIME X closed'; save(); log(`closed ${t.side} ${t.sym} — ${t.why}`); }
    catch (e) { log(`could not close ${t.side} ${t.sym}: ${e.message}`, 'err'); } }
  async function pxBE(id, px) { const t = S.trades[id]; if (!t || t.kind !== 'px' || t.beDone || !(px > 0)) return; t.beDone = true; t.bookEntry = +(+px).toFixed(t.digits || 5); save();
    if (t.status !== 'open' || !t.posId || t.acct !== S.accountId || !R.authed) return;
    try { await send(PT.AMEND, { ctidTraderAccountId: S.accountId, positionId: t.posId, stopLoss: t.bookEntry, takeProfit: t.tp || undefined }); t.sl = t.bookEntry; save(); log(`${t.side} ${t.sym}: stop moved to entry ${t.bookEntry} (PRIME X +1R)`); }
    catch (e) { log(`could not move the stop on ${t.sym}: ${e.message}`, 'err'); } }
  async function superSL(id, sl) { const t = S.trades[id]; if (!t || t.kind !== 'px' || t.src !== 'SUPER' || t.status !== 'open' || !t.posId || t.acct !== S.accountId || !R.authed || !(sl > 0)) return;   /* v1.9.92 🏆 stop follows Super's lock / trail */
    const d = t.side === 'BUY' ? 1 : -1, v = +(+sl).toFixed(t.digits || 5), step = 0.1 * (t.r0 || Math.abs(t.bookEntry - t.sl) || 0); if (!((v - t.sl) * d > step)) return;
    try { await send(PT.AMEND, { ctidTraderAccountId: S.accountId, positionId: t.posId, stopLoss: v, takeProfit: t.tp || undefined }); t.sl = v; save(); log(`${t.side} ${t.sym}: 🏆 Super stop moved to ${v}`); } catch (e) { log(`could not move the Super stop on ${t.sym}: ${e.message}`, 'err'); } }
  /* v2.0.37 98 plan at the broker: close ¼ at T1, then the stop on the rest → T1 (lock). If the stop can't be placed there (price already back through T1) the rest is closed now. */
  async function p98Part(id, frac, lock) { const t = S.trades[id]; if (!t || !t.p98 || t.partDone || t.status !== 'open' || !t.posId || t.acct !== S.accountId || !R.authed) return; t.partDone = true; t.vol0 = t.vol0 || t.vol; save();
    const step = +t.step || 100, minV = +t.minV || step, pv = Math.floor((+t.vol * (+frac || 0.25)) / step) * step, ctr = +t.contract || 100000;
    try { if (pv >= minV && t.vol - pv >= minV) { await send(PT.CLOSE, { ctidTraderAccountId: S.accountId, positionId: t.posId, volume: pv }); t.vol -= pv; t.lots = +(t.vol / 100 / ctr).toFixed(2); t.partLots = +(pv / 100 / ctr).toFixed(2); save(); log(`✂️ 98 ${t.side} ${t.sym}: ¼ closed at T1 (${t.partLots} lots) · ${t.lots} lots run on`); }
      else log(`✂️ 98 ${t.side} ${t.sym}: size too small to split — the whole trade runs on with the stop at T1`); } catch (e) { log(`98 ${t.sym}: could not close ¼: ${e.message}`, 'err'); }
    if (!(lock > 0)) return; const v = +(+lock).toFixed(t.digits || 5);
    try { await send(PT.AMEND, { ctidTraderAccountId: S.accountId, positionId: t.posId, stopLoss: v, takeProfit: t.tp || undefined }); t.sl = v; save(); log(`🔒 98 ${t.side} ${t.sym}: stop moved to T1 ${v} — the rest is a locked win`); }
    catch (e) { log(`98 ${t.sym}: stop could not go to ${v} (${e.message}) — closing the rest now`, 'err'); await extClose(id, '98 lock (stop could not be moved)'); } }
  async function p98Part2(id, frac, sl2) { const t = S.trades[id]; if (!t || !t.p98 || !t.partDone || t.part2Done || t.status !== 'open' || !t.posId || t.acct !== S.accountId || !R.authed) return; t.part2Done = true; save();   /* v2.0.40 T3: ¼ of the original size closed at T2 + stop → T2 */
    const step = +t.step || 100, minV = +t.minV || step, pv = Math.floor((+(t.vol0 || t.vol) * (+frac || 0.25)) / step) * step, ctr = +t.contract || 100000;
    try { if (pv >= minV && t.vol - pv >= minV) { await send(PT.CLOSE, { ctidTraderAccountId: S.accountId, positionId: t.posId, volume: pv }); t.vol -= pv; t.lots = +(t.vol / 100 / ctr).toFixed(2); t.part2Lots = +(pv / 100 / ctr).toFixed(2); save(); log(`✂️ 98 ${t.side} ${t.sym}: ¼ more closed at T2 (${t.part2Lots} lots) · ${t.lots} lots run to T3`); }
      else log(`✂️ 98 ${t.side} ${t.sym}: size too small to split at T2 — the rest runs to T3 with the stop at T2`); } catch (e) { log(`98 ${t.sym}: could not close ¼ at T2: ${e.message}`, 'err'); }
    if (!(sl2 > 0)) return; const v = +(+sl2).toFixed(t.digits || 5);
    try { await send(PT.AMEND, { ctidTraderAccountId: S.accountId, positionId: t.posId, stopLoss: v, takeProfit: t.tp || undefined }); t.sl = v; save(); log(`🔒 98 ${t.side} ${t.sym}: stop moved to T2 ${v} — the runner goes for T3`); }
    catch (e) { log(`98 ${t.sym}: stop could not go to T2 ${v} (${e.message}) — the stop stays at T1`, 'err'); } }
  function set98(b = {}) { if (member) return null; const c = S.cfg; if (typeof b.on === 'boolean' && b.on !== (c.d98On !== false)) { c.d98On = b.on; log(b.on ? '🎯 98 AUTO-TRADE ON (Obsidian 98 + OBSIDIAN · BTC·ETH → cTrader · ¼ at T1 · stop → T1)' : '98 auto-trade OFF'); }
    if (b.riskPct != null && Number.isFinite(+b.riskPct)) { c.d98RiskPct = Math.min(3, Math.max(0.1, +(+b.riskPct).toFixed(2))); log(`98 risk per trade: ${c.d98RiskPct}% of the amount`); }
    if (typeof b.tp1Only === 'boolean' && b.tp1Only !== (c.d98Tp1Only !== false)) { c.d98Tp1Only = b.tp1Only; log(b.tp1Only ? '🎯 98 TARGET = TP1 ONLY (single target at the broker)' : '🎯 98 TARGET = full ladder (T2/T3 back on)'); }
    if (b.max != null && Number.isFinite(+b.max)) { c.d98Max = Math.min(30, Math.max(1, Math.round(+b.max))); log(`98 max open: ${c.d98Max}`); }   /* v2.2.93 */
    if (b.tp1Max != null && Number.isFinite(+b.tp1Max)) { c.d98Tp1Max = Math.min(30, Math.max(1, Math.round(+b.tp1Max))); log(`98 TP1-only max open: ${c.d98Tp1Max}`); }
    if (typeof b.all === 'boolean' && b.all !== (c.d98All !== false)) { c.d98All = b.all; log(b.all ? '98: sending EVERY published setup (not just A+)' : '98: sending A+ setups only'); }
    save(); return st98(); }
  const st98 = () => ({ on: S.cfg.d98On !== false, riskPct: +S.cfg.d98RiskPct || 1, maxPct: +S.cfg.d98MaxPct || 3, max: +S.cfg.d98Max || 4, tp1Only: S.cfg.d98Tp1Only !== false, tp1Max: +S.cfg.d98Tp1Max || 8, all: S.cfg.d98All !== false, connected: !!R.authed, env: S.accountEnv || null, acct: (acc() || {}).login || S.accountId || null, base: +sizeBase().toFixed(2),
    trades: Object.values(S.trades).filter(t => t.p98).sort((x, y) => y.at - x.at).slice(0, 12).map(t => ({ id: t.id, ext: t.p98, sym: t.sym, side: t.side, status: t.status, why: t.why, lots: t.lots, partLots: t.partLots || null, fill: t.fill || null, sl: t.sl, tp: t.tp, t1: t.t1, riskUSD: t.riskUSD, pnl: t.pnl, at: t.at, closedAt: t.closedAt || null })) });
  const API = { p98Part, p98Part2, set98, st98, tradeOf, brief, destroy, ownerApi, oauthCallback, status, onSignal, onSignalClosed, cancelLimit, restore, backupBlob, redirectUri, formTrades, pxClose, pxBE, extClose, superSL, _st: () => S, _r: () => R };
  return API;
}
// v1.5: one callback URL for every account — the OAuth state says which account asked
async function routeCallback(params) { const e = STATES.get(String(params.get('state') || '')); if (!e || e.exp < Date.now()) throw new Error('this login link has expired — tap Connect cTrader again'); await e.inst.oauthCallback(params); return e.inst; }
module.exports = { create, redirectUri, routeCallback };
