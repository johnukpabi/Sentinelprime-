'use strict';
/* v2.0.27 📈 TradingView script for each Desk 98 signal — a JS port of Gemini-TradingAgents gemini_tradingagents/pine.py (MIT, 51bodila).
   Pine Script v6 indicator with the run's levels as input defaults: entry, stop, T1, T2, RISK 1R box, REWARD box, LONG/SHORT label, verdict panel.
   Template = pine_template.pine (copied verbatim from pine.py TEMPLATE). Paste into TradingView's Pine Editor → "Add to chart". */
const fs = require('fs'), path = require('path');
let TPL = ''; try { TPL = fs.readFileSync(path.join(__dirname, 'pine_template.pine'), 'utf8'); } catch (e) { }
const one = (x, n = 70) => { x = String(x == null ? '' : x).replace(/\s+/g, ' ').replace(/\\/g, '/').replace(/"/g, "'").trim(); return x.length > n ? x.slice(0, n - 1) + '…' : (x || 'n/a'); };
const num = x => { const v = +x; if (!isFinite(v)) return '0.0'; let t = v.toFixed(8).replace(/0+$/, ''); return t.endsWith('.') ? t + '0' : t; };
function render(v, when) { const d = new Date(when || Date.now()); let out = TPL;
  const map = { NOTE: v.note || '', SYMBOL: one(v.symbol), SIDE: v.side || 'none', VERDICT: v.verdict || 'NO-GO', ENTRY: num(v.entry), STOP: num(v.stop), T1: num(v.t1), T2: num(v.t2),
    Y: d.getUTCFullYear(), MO: d.getUTCMonth() + 1, D: d.getUTCDate(), H: d.getUTCHours(), MI: d.getUTCMinutes(),
    REGIME: one(v.regime), THESIS: one(v.thesis), BACKTEST: one(v.backtest), COMMITTEE: one(v.committee), RULES: one(v.rules), SIZE: one(v.size) };
  for (const [k, val] of Object.entries(map)) out = out.split('{{' + k + '}}').join(String(val)); return out; }
module.exports = { render, ok: () => !!TPL };
