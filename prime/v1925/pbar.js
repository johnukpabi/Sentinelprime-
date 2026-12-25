// Prime v1.9.25 memory: read-only candles packed into one Float64Array per series.
// A plain {t,o,h,l,c} candle costs ~144 bytes in V8 (every price is a separate boxed number);
// a packed one costs ~80. Used for the OANDA BID/ASK tracker candles (2 × 2000 per market).
'use strict';
class PB {
  constructor(a, i) { this.a = a; this.i = i; }
  get t() { return this.a[this.i]; } get o() { return this.a[this.i + 1]; } get h() { return this.a[this.i + 2]; }
  get l() { return this.a[this.i + 3]; } get c() { return this.a[this.i + 4]; }
  toJSON() { return { t: this.t, o: this.o, h: this.h, l: this.l, c: this.c }; }
}
function pack(list) {
  const a = new Float64Array(list.length * 5), out = new Array(list.length);
  for (let k = 0; k < list.length; k++) { const b = list[k], i = k * 5; a[i] = b.t; a[i + 1] = b.o; a[i + 2] = b.h; a[i + 3] = b.l; a[i + 4] = b.c; out[k] = new PB(a, i); }
  return out;
}
module.exports = { PB, pack };
