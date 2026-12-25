// 🧬 AI LAB · backtest worker — one of the parallel workers of the backtest grid. Loads the frozen snapshot, runs its share of the variants through the gauntlet.
'use strict';
const { parentPort, workerData } = require('worker_threads');
const DATA = require('./data'), GT = require('./gauntlet');
function work({ dir, sym, variants, cut, seed }) {
  const F = DATA.create({ dir }).features(sym), out = [];
  for (const v of variants) { try { out.push(GT.run(F, v, cut, seed + v.id)); } catch (e) { out.push({ id: v.id, fam: v.fam, p: v.p, side: v.side, dies: 0, err: String(e.message).slice(0, 80) }); } }
  return out;
}
if (parentPort && workerData) parentPort.postMessage(work(workerData));
module.exports = { work };
