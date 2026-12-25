'use strict';
const $ = s => document.querySelector(s);
const esc = x => String(x == null ? '' : x).replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
let readerMode = 'completed';

async function api(path, options) {
  const r = await fetch(path, options);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Sandbox request failed');
  return j;
}

function setStatus(s) {
  $('#environment').textContent = s.environment || 'SENTINEL SANDBOX';
  $('#researchState').textContent = String(s.researchStatus || 'UNKNOWN').replaceAll('_', ' ');
  $('#patternCount').textContent = (s.patterns || 0) + ' PATTERNS';
  $('#statusReason').textContent = s.reason || 'Research controls are active.';
  const coverage = s.coverage || {};
  $('#matrixState').textContent = Number.isFinite(coverage.coveredCells) ? `${coverage.coveredCells}/${coverage.totalCells} CELLS` : 'WAITING';
  $('#matrixNote').textContent = coverage.complete ? 'All required market/timeframe cells are recorded.' : 'No result is inferred from incomplete coverage.';
  const gates = (s.readiness && s.readiness.checks) || [];
  $('#gates').innerHTML = gates.length ? gates.map(g => '<div class="gate"><div><b>' + esc(g.id.replaceAll('-', ' ').toUpperCase()) + '</b><p>' + esc(g.detail) + '</p></div><span class="state ' + (g.ok ? 'ok' : '') + '">' + (g.ok ? 'BUILT' : 'WAITING') + '</span></div>').join('') : '<p class="muted">Research controls are unavailable.</p>';
}

function setCatalogue(d) {
  $('#catalogueCount').textContent = d.count + ' VERSIONED DEFINITIONS';
  $('#catalogueGrid').innerHTML = d.catalogue.map(p => '<article class="pattern"><small>' + esc(p.family.toUpperCase()) + ' · V' + esc(p.version) + '</small><h4>' + esc(p.name) + '</h4><p>' + esc(p.definition) + '</p><span class="bias">' + esc(p.bias.toUpperCase()) + '</span></article>').join('');
}

function setCoverage(c) {
  const frames = c.supportedTimeframes || [];
  const markets = c.requiredAssetClasses || [];
  const cells = new Map((c.cells || []).map(x => [`${x.assetClass}|${x.timeframe}`, x]));
  $('#coverageState').textContent = Number.isFinite(c.coveredCells) ? `${c.coveredCells} OF ${c.totalCells} REQUIRED CELLS RECORDED` : 'COVERAGE UNAVAILABLE';
  if (!frames.length || !markets.length) { $('#coverageMatrix').innerHTML = '<p class="muted">The evidence map is unavailable.</p>'; return; }
  let html = '<div class="matrix-scroll"><div class="matrix-grid"><div class="matrix-label head">MARKET</div>' + frames.map(f => '<div class="matrix-head">' + esc(f) + '</div>').join('');
  for (const market of markets) {
    html += '<div class="matrix-label">' + esc(market.toUpperCase()) + '</div>';
    for (const frame of frames) {
      const cell = cells.get(`${market}|${frame}`) || {}, covered = cell.status === 'COVERED';
      html += '<div class="matrix-cell ' + (covered ? 'covered' : 'waiting') + '"><b>' + (covered ? 'RECORDED' : 'WAITING') + '</b><span>' + (covered ? esc((cell.instruments || []).join(', ') || 'dataset') : 'qualified data') + '</span></div>';
    }
  }
  $('#coverageMatrix').innerHTML = html + '</div></div>';
  const incomplete = (c.missingCells || 0) > 0;
  $('#coverageSummary').innerHTML = '<div><label>EVIDENCE CELLS</label><b>' + esc(c.coveredCells) + ' / ' + esc(c.totalCells) + '</b></div><div><label>REQUIRED MARKETS</label><b>' + esc(markets.length) + '</b></div><div><label>SUPPORTED TIMEFRAMES</label><b>' + esc(frames.length) + '</b></div><div><label>STATUS</label><b class="' + (incomplete ? 'amber' : 'green') + '">' + (incomplete ? 'BUILDING CORPUS' : 'COVERAGE RECORDED') + '</b></div>';
}

function matchCard(m, status) {
  const flag = status === 'confirmed' ? '<em>CONFIRMED</em>' : status === 'provisional' ? '<em class="forming">PROVISIONAL</em>' : status === 'suppressed' ? '<em class="supp">CONFLICT HELD</em>' : '';
  return '<div class="match"><b>' + esc(m.name || m.patternId) + flag + '</b><span>' + esc(m.why || 'Definition matched.') + '</span></div>';
}

function showReading(r) {
  const el = $('#result');
  if (!r.ok) { el.className = 'body empty'; el.innerHTML = '<div class="anub">⊘</div><b>AMUN-RA WAITS</b><p>' + esc(r.error) + '</p>'; return; }
  const raw = r.rawMatches || [], confirmed = r.selected || [], provisional = r.provisional || [], suppressed = r.suppressed || [];
  const forming = r.mode === 'FORMING_CANDLE_WATCH_ONLY';
  const context = r.context || {};
  const accepted = forming ? r.acceptedCompleted + ' CLOSED + 1 FORMING' : r.accepted;
  const matches = raw.length ? raw.map(m => {
    const id = m.patternId;
    const status = confirmed.some(x => x.patternId === id) ? 'confirmed' : provisional.some(x => x.patternId === id) ? 'provisional' : suppressed.some(x => x.patternId === id) ? 'suppressed' : '';
    return matchCard(m, status);
  }).join('') : '<div class="match"><b>' + (forming ? 'NO PROVISIONAL PATTERN YET' : 'NO DEFINED PATTERN ON THE LAST COMPLETED CANDLE') + '</b><span>Silence is a valid result. AMUN-RA does not force a label.</span></div>';
  $('#readingKind').textContent = forming ? 'FORMING WATCH · UNCONFIRMED' : 'CONFIRMED PATTERN ANATOMY';
  el.className = 'body read';
  el.innerHTML = '<div class="notice ' + (forming ? 'forming-notice' : '') + '">' + esc(r.note) + '</div><div class="context"><div><label>' + (forming ? 'CLOSED CANDLES' : 'VALID CANDLES') + '</label><b>' + esc(accepted) + '</b></div><div><label>CONTEXT</label><b>' + esc(context.trend || 'unknown').toUpperCase() + '</b></div><div><label>' + (forming ? 'PROVISIONAL MATCHES' : 'RAW MATCHES') + '</label><b>' + esc(raw.length) + '</b></div><div><label>' + (forming ? 'FORMING BAR' : 'DECISION BAR') + '</label><b>' + (r.decisionAt ? esc(new Date(r.decisionAt).toISOString()) : '—') + '</b></div></div>' + matches;
}

function setReaderMode(mode) {
  readerMode = mode;
  const forming = mode === 'forming';
  document.querySelectorAll('.reader').forEach(b => b.classList.toggle('active', b.dataset.reader === mode));
  $('#readerState').textContent = forming ? 'FORMING CANDLE · WATCH ONLY' : 'COMPLETED CANDLE · CONFIRMED ANATOMY';
  $('#readerHelp').innerHTML = forming ? 'Paste an object with <code>completedBars</code> and one <code>formingBar</code>. The final bar may change, so AMUN-RA will label every result provisional.' : 'Paste a JSON array of completed candles. Each candle needs: <code>t, o, h, l, c</code>. AMUN-RA reads the final eligible candle only.';
  $('#bars').placeholder = forming ? '{\n  "completedBars": [{"t": 1704063600000, "o": 1.0840, "h": 1.0846, "l": 1.0835, "c": 1.0842}],\n  "formingBar": {"t": 1704067200000, "o": 1.0842, "h": 1.0854, "l": 1.0840, "c": 1.0850}\n}' : '[\n  {"t": 1704067200000, "o": 1.0842, "h": 1.0850, "l": 1.0836, "c": 1.0847}\n]';
  $('#inspectBtn').textContent = forming ? 'WATCH FORMING CANDLE' : 'WEIGH COMPLETED CANDLES';
  $('#readerFootnote').textContent = forming ? 'Forming results never become confirmed until the candle closes.' : 'Nothing is saved or sent outside this sandbox.';
  $('#readingKind').textContent = forming ? 'FORMING WATCH · UNCONFIRMED' : 'PATTERN ANATOMY ONLY';
}

function wireTabs() {
  document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === b));
    document.querySelectorAll('.panel').forEach(x => x.classList.toggle('active', x.id === b.dataset.panel));
  }));
  document.querySelectorAll('.reader').forEach(b => b.addEventListener('click', () => setReaderMode(b.dataset.reader)));
}

async function inspect() {
  const button = $('#inspectBtn'), field = $('#bars');
  button.disabled = true; button.textContent = readerMode === 'forming' ? 'WATCHING…' : 'WEIGHING…';
  try {
    const payload = JSON.parse(field.value);
    const route = readerMode === 'forming' ? '/api/forming-inspect' : '/api/inspect';
    const body = readerMode === 'forming' ? payload : { bars: payload };
    showReading(await api(route, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }));
  } catch (e) {
    showReading({ ok: false, error: e instanceof SyntaxError ? 'The candle text is not valid JSON yet.' : e.message });
  } finally {
    button.disabled = false;
    button.textContent = readerMode === 'forming' ? 'WATCH FORMING CANDLE' : 'WEIGH COMPLETED CANDLES';
  }
}

(async function boot() {
  wireTabs();
  $('#inspectBtn').addEventListener('click', inspect);
  try {
    const [s, c, coverage] = await Promise.all([api('/api/status'), api('/api/catalog'), api('/api/coverage')]);
    setStatus(s); setCatalogue(c); setCoverage(coverage);
  } catch (e) {
    $('#statusReason').textContent = e.message;
    $('#researchState').textContent = 'UNAVAILABLE';
  }
})();
