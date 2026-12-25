'use strict';
/* AMUN-RA SENTINEL SANDBOX
   A real local service for owner research work. It is intentionally isolated:
   no production server import, no feed request, no push, no broker, no writes
   outside its own sandbox, and no route that can activate a release. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const ROOT = path.resolve(__dirname, '..', '..');
const RESEARCH = path.join(ROOT, 'research', 'amun-ra');
const PUBLIC = path.join(__dirname, 'public');
const { all } = require(path.join(RESEARCH, 'src', 'catalog'));
const { scan, cleanBars } = require(path.join(RESEARCH, 'src', 'detector'));
const { run } = require(path.join(RESEARCH, 'src', 'pipeline'));

const PORT = +process.env.PORT || 8091;
const MAX_BODY = 600 * 1024;
const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const HTML_HEADERS = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'self'" };

function send(res, code, body) { res.writeHead(code, JSON_HEADERS); res.end(JSON.stringify(body)); }
function text(res, code, body, type) { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(body); }
function readJson(req) {
  return new Promise((resolve, reject) => {
    let bytes = 0, chunks = [];
    req.on('data', c => { bytes += c.length; if (bytes > MAX_BODY) { reject(Object.assign(new Error('body too large'), { code: 413 })); req.destroy(); return; } chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (_) { reject(Object.assign(new Error('invalid JSON'), { code: 400 })); } });
    req.on('error', reject);
  });
}
function researchStatus() {
  const report = run({ root: RESEARCH, manifestPath: path.join(RESEARCH, 'data', 'manifest.json'), write: false });
  return {
    app: 'AMUN-RA · Sovereign Candle Intelligence',
    environment: 'SENTINEL_SANDBOX',
    productionLinked: false,
    alertsEnabled: false,
    autoTradeEnabled: false,
    ownerOnly: true,
    researchStatus: report.status,
    releaseEligible: false,
    reason: report.message || report.reason || 'Research only.',
    catalogueVersion: require(path.join(RESEARCH, 'src', 'catalog')).VERSION,
    patterns: all().length,
    readiness: report.readiness || null,
    coverage: report.coverage || null
  };
}
function inspection(body) {
  const raw = body && body.bars;
  if (!Array.isArray(raw)) return { ok: false, error: 'Paste a JSON array of completed OHLC candles first.' };
  if (raw.length > 10000) return { ok: false, error: 'Maximum is 10,000 candles per sandbox inspection.' };
  const bars = cleanBars(raw);
  if (bars.length < 21) return { ok: false, error: 'At least 21 valid completed candles are needed for a causal reading.', input: raw.length, accepted: bars.length };
  const result = scan(bars), event = result.events.at(-1);
  return {
    ok: true,
    mode: 'PATTERN_ANATOMY_ONLY',
    input: raw.length,
    accepted: result.bars.length,
    discarded: raw.length - result.bars.length,
    decisionAt: event ? event.decisionAt : null,
    context: event ? event.context : null,
    rawMatches: event ? event.raw : [],
    selected: event ? event.selected : [],
    suppressed: event ? event.suppressed : [],
    note: 'This is a sandbox geometry/context reading from supplied completed candles. It is not a trade, alert, probability, or historical-performance result.'
  };
}
function formingInspection(body) {
  const historyInput = body && body.completedBars, formingInput = body && body.formingBar;
  if (!Array.isArray(historyInput) || !formingInput || typeof formingInput !== 'object') return { ok: false, error: 'Provide completedBars plus one formingBar for a provisional reading.' };
  if (historyInput.length > 10000) return { ok: false, error: 'Maximum is 10,000 completed candles per forming inspection.' };
  const completed = cleanBars(historyInput), candidate = cleanBars([formingInput])[0];
  if (!candidate) return { ok: false, error: 'The forming candle needs valid t, o, h, l, c values.' };
  if (completed.length < 20) return { ok: false, error: 'At least 20 valid completed candles are needed before a forming-candle watch.' , input: historyInput.length, accepted: completed.length };
  if (candidate.t <= completed.at(-1).t) return { ok: false, error: 'The forming candle timestamp must be later than the last completed candle.' };
  const result = scan([...completed, candidate]), event = result.events.at(-1);
  return {
    ok: true,
    mode: 'FORMING_CANDLE_WATCH_ONLY',
    final: false,
    input: historyInput.length + 1,
    acceptedCompleted: completed.length,
    decisionAt: candidate.t,
    context: event ? event.context : null,
    rawMatches: event ? event.raw : [],
    provisional: event ? event.selected : [],
    suppressed: event ? event.suppressed : [],
    note: 'This forming candle can change before close. Matches are provisional anatomy only: they are not confirmed patterns, signals, alerts, trades, or performance results.'
  };
}
function serveAsset(res, name, type) {
  try { text(res, 200, fs.readFileSync(path.join(PUBLIC, name)), type); } catch (_) { text(res, 404, 'Not found', 'text/plain; charset=utf-8'); }
}
function handler(req, res) {
  const url = new URL(req.url, 'http://sandbox.local');
  if (req.method === 'GET' && url.pathname === '/api/status') return send(res, 200, researchStatus());
  if (req.method === 'GET' && url.pathname === '/api/catalog') return send(res, 200, { catalogue: all(), count: all().length, mode: 'VERSIONED_DEFINITIONS_ONLY' });
  if (req.method === 'GET' && url.pathname === '/api/coverage') return send(res, 200, researchStatus().coverage || { cells: [], totalCells: 0, coveredCells: 0, complete: false });
  if (req.method === 'POST' && url.pathname === '/api/inspect') return readJson(req).then(body => send(res, 200, inspection(body))).catch(e => send(res, e.code || 400, { ok: false, error: e.message || 'Could not read inspection data.' }));
  if (req.method === 'POST' && url.pathname === '/api/forming-inspect') return readJson(req).then(body => send(res, 200, formingInspection(body))).catch(e => send(res, e.code || 400, { ok: false, error: e.message || 'Could not read forming inspection data.' }));
  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) { try { res.writeHead(200, HTML_HEADERS); res.end(fs.readFileSync(path.join(PUBLIC, 'index.html'))); } catch (_) { text(res, 500, 'Sandbox page unavailable', 'text/plain; charset=utf-8'); } return; }
  if (req.method === 'GET' && url.pathname === '/app.js') return serveAsset(res, 'app.js', 'application/javascript; charset=utf-8');
  if (req.method === 'GET' && url.pathname === '/style.css') return serveAsset(res, 'style.css', 'text/css; charset=utf-8');
  return send(res, 404, { error: 'Not found' });
}
function createServer() { return http.createServer(handler); }
if (require.main === module) createServer().listen(PORT, '0.0.0.0', () => process.stdout.write(`AMUN-RA sandbox on http://0.0.0.0:${PORT}\n`));
module.exports = { createServer, inspection, formingInspection, researchStatus };
