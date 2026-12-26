'use strict';
/* SENTINEL PRIME · EYE OF RA — causal swing pivots (research only).
   A pivot at bar i (strict extreme over [i-L, i+L]) is only KNOWN at i+L —
   confirm index is carried so detectors never peek into the future. */

function pivots(bars, L = 5) {
  const hs = [], ls = [];
  for (let i = L; i < bars.length - L; i++) {
    let isH = true, isL = true;
    for (let j = i - L; j <= i + L; j++) {
      if (j === i) continue;
      if (bars[j].h >= bars[i].h) isH = false;
      if (bars[j].l <= bars[i].l) isL = false;
      if (!isH && !isL) break;
    }
    if (isH) hs.push({ idx: i, price: bars[i].h, confirm: i + L, kind: 'H' });
    if (isL) ls.push({ idx: i, price: bars[i].l, confirm: i + L, kind: 'L' });
  }
  return { hs, ls };
}

module.exports = { pivots };
