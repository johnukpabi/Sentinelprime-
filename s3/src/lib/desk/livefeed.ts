import type { Candle, Timeframe } from "./engine";

/* v2.3.107 Prime port: REAL live feeds replace the seeded simulator.
   Prices come from /api/s3/prices (Prime market feeds + Vane summaries);
   candles come from /api/s3/candles (Prime marketPayload / Vane engine / Binance fallback).
   The desk engine logic (supertrend, screener, plans) is unchanged - it now runs on real bars. */

const series = new Map<string, Candle[]>();
const prices = new Map<string, number>();
let lastPricesAt = 0;
let lastSweepAt = 0;
const lastCandlesAt = new Map<string, number>();

export function liveSeries(symbol: string, tf: Timeframe): Candle[] {
  return series.get(symbol + "|" + tf) ?? [];
}

export function livePrice(symbol: string): number | undefined {
  return prices.get(symbol);
}

async function fetchPrices(): Promise<void> {
  try {
    const r = await fetch("/api/s3/prices", { cache: "no-store" });
    if (!r.ok) return;
    const d = (await r.json()) as { p?: Record<string, number> };
    if (d && d.p) {
      for (const [k, v] of Object.entries(d.p)) {
        if (typeof v === "number" && v > 0) prices.set(k, v);
      }
    }
  } catch {
    /* offline: keep last real prices */
  }
}

async function fetchCandles(symbol: string, tf: Timeframe): Promise<void> {
  try {
    const r = await fetch("/api/s3/candles?sym=" + encodeURIComponent(symbol) + "&tf=" + encodeURIComponent(tf), { cache: "no-store" });
    if (!r.ok) return;
    const d = (await r.json()) as { candles?: Candle[] };
    if (d && Array.isArray(d.candles) && d.candles.length) {
      series.set(symbol + "|" + tf, d.candles);
    }
  } catch {
    /* keep last real series */
  }
}

async function sweepUniverse5m(): Promise<void> {
  try {
    const eng = await import("./engine");
    for (const inst of eng.UNIVERSE) {
      await fetchCandles(inst.symbol, "5m");
      lastCandlesAt.set(inst.symbol + "|5m", Date.now());
    }
  } catch {
    /* engine not ready yet */
  }
}

/* Called from the desk advance() loop (~every 1.2s); throttled internally. */
export function pollLive(symbol: string, tf: Timeframe): void {
  const now = Date.now();
  if (now - lastPricesAt >= 2000) {
    lastPricesAt = now;
    void fetchPrices();
  }
  const key = symbol + "|" + tf;
  const last = lastCandlesAt.get(key) ?? 0;
  if (now - last >= 12000 || !series.has(key)) {
    lastCandlesAt.set(key, now);
    void fetchCandles(symbol, tf);
  }
  if (tf !== "5m") {
    const k5 = symbol + "|5m";
    const l5 = lastCandlesAt.get(k5) ?? 0;
    if (now - l5 >= 20000 || !series.has(k5)) {
      lastCandlesAt.set(k5, now);
      void fetchCandles(symbol, "5m");
    }
  }
  if (now - lastSweepAt >= 45000) {
    lastSweepAt = now;
    void sweepUniverse5m();
  }
}
