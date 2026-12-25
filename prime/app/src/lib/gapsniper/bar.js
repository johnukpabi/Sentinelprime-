// Prime v1.9.25 memory: one Gap Sniper candle = one small object over a packed number array (~105 bytes instead of ~190).
// Read-only (candles are never edited after loading). Same fields as before: t o h l c v sp spc.
'use strict';
class Bar {
  constructor(t, o, h, l, c, v, sp, spc) { this.a = v || sp || spc ? [t, o, h, l, c, v, sp, spc] : [t, o, h, l, c]; }   // 15m + synthetics have no volume/spread → 5 numbers
  get t() { return this.a[0]; } get o() { return this.a[1]; } get h() { return this.a[2]; } get l() { return this.a[3]; }
  get c() { return this.a[4]; } get v() { return this.a.length > 5 ? this.a[5] : 0; } get sp() { return this.a.length > 5 ? this.a[6] : 0; } get spc() { return this.a.length > 5 ? this.a[7] : 0; }
  toJSON() { return { t: this.t, o: this.o, h: this.h, l: this.l, c: this.c, v: this.v, sp: this.sp, spc: this.spc }; }
}
module.exports = { Bar, bar: (t, o, h, l, c, v, sp, spc) => new Bar(+t, +o, +h, +l, +c, +v || 0, +sp || 0, +spc || 0) };
