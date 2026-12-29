import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { baseSeries, EUR_ENTRY, EUR_LAST, EUR_TP, formatAtr, snapshotOf, UNIVERSE } from "./engine.ts";

describe("EURUSD desk tape", () => {
  it("prints the working counter-trend long", () => {
    const snap = snapshotOf("EURUSD");
    const window = baseSeries("EURUSD").slice(-140);
    const hi = Math.max(...window.map((bar) => bar.h));
    const lo = Math.min(...window.map((bar) => bar.l));
    assert.equal(snap.last, EUR_LAST);
    assert.equal(formatAtr("EURUSD", snap.atr), "0.00085");
    assert.equal(snap.trend, 1);
    assert.equal(snap.haBull, true);
    assert.equal(snap.htf, "bearish");
    assert.equal(snap.call, "COUNTER-TREND BUY");
    assert.ok(snap.flow > 0.05);
    assert.ok(snap.supertrend < EUR_ENTRY);
    assert.ok(lo < EUR_ENTRY && lo <= snap.supportLow + 1e-8);
    assert.ok(hi >= EUR_TP[1] && hi < EUR_TP[2]);
  });

  it("scans the rest of the book without throwing", () => {
    for (const inst of UNIVERSE) {
      const snap = snapshotOf(inst.symbol);
      assert.ok(Number.isFinite(snap.atr) && snap.atr > 0, inst.symbol);
      assert.ok(Number.isFinite(snap.last), inst.symbol);
    }
  });
});
