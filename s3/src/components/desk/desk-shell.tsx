import { useEffect, useMemo } from "react";
import { Agents } from "@/components/desk/agents";
import { PriceChart, type ChartLevel } from "@/components/desk/price-chart";
import { Screener } from "@/components/desk/screener";
import { Ticket } from "@/components/desk/ticket";
import { SymbolTape, Watchlist } from "@/components/desk/watchlist";
import { cn } from "@/lib/cn";
import {
  ANCHOR_END,
  chartPack,
  formatClock,
  formatPx,
  instrument,
  money,
  pct,
  sessions,
  snapshotOf,
  TIMEFRAMES,
  UNIVERSE,
  type Snapshot,
} from "@/lib/desk/engine";
import { equityOf, readPersisted, useDesk, writePersisted, type Position } from "@/lib/desk/store";

function levelsFor(position: Position | undefined, snap: Snapshot): ChartLevel[] {
  const levels: ChartLevel[] = [];
  const shown = position;
  if (shown) {
    levels.push({ id: "entry", price: shown.entry, label: "Entry", tone: "fg" });
    if (!(shown.beActive && shown.stop === shown.entry)) {
      levels.push({ id: "stop", price: shown.stop, label: "Stop", tone: "down" });
    }
    shown.tp.forEach((price, index) => {
      levels.push({
        id: `tp${index + 1}`,
        price,
        label: `TP${index + 1}`,
        tone: "up",
        hit: shown.tpHit[index],
      });
    });
  }
  levels.push({
    id: "st",
    price: snap.supertrend,
    label: snap.trend === 1 ? "Supertrend Support" : "Supertrend Resistance",
    tone: snap.trend === 1 ? "up" : "down",
  });
  levels.push({ id: "low", price: snap.supportLow, label: "Support Low", tone: "muted" });
  return levels;
}

function mergeLevels(levels: ChartLevel[]): ChartLevel[] {
  const sorted = levels.slice().sort((a, b) => a.price - b.price);
  const merged: ChartLevel[] = [];
  for (const level of sorted) {
    const prev = merged[merged.length - 1];
    if (prev && Math.abs(prev.price - level.price) / Math.max(Math.abs(level.price), 1e-9) < 0.00005) {
      prev.label = `${prev.label} · ${level.label}`;
      if (level.hit) prev.hit = true;
    } else merged.push({ ...level });
  }
  return merged;
}

export function DeskShell() {
  const symbol = useDesk((state) => state.symbol);
  const timeframe = useDesk((state) => state.timeframe);
  const mode = useDesk((state) => state.mode);
  const pane = useDesk((state) => state.pane);
  const tick = useDesk((state) => state.tick);
  const clock = useDesk((state) => state.clock);
  const balance = useDesk((state) => state.balance);
  const positions = useDesk((state) => state.positions);
  const live = useDesk((state) => state.live);
  const setTimeframe = useDesk((state) => state.setTimeframe);
  const setMode = useDesk((state) => state.setMode);
  const setPane = useDesk((state) => state.setPane);
  const reset = useDesk((state) => state.reset);

  useEffect(() => {
    useDesk.getState().hydrate(readPersisted());
    useDesk.getState().setClock(Date.now());
    const tape = window.setInterval(() => useDesk.getState().advance(), 1200);
    const clocks = window.setInterval(() => useDesk.getState().setClock(Date.now()), 1000);
    const unsub = useDesk.subscribe((state, prev) => {
      if (
        state.symbol === prev.symbol &&
        state.timeframe === prev.timeframe &&
        state.mode === prev.mode &&
        state.riskPct === prev.riskPct &&
        state.positions === prev.positions &&
        state.agentsOn === prev.agentsOn
      ) {
        return;
      }
      writePersisted(state);
    });
    return () => {
      window.clearInterval(tape);
      window.clearInterval(clocks);
      unsub();
    };
  }, []);

  const rows = useMemo(() => {
    const marks = useDesk.getState().live;
    return UNIVERSE.map((inst) => snapshotOf(inst.symbol, marks[inst.symbol]));
  }, [tick]);

  const pack = useMemo(() => {
    const marks = useDesk.getState().live;
    return chartPack(symbol, timeframe, marks[symbol]);
  }, [symbol, timeframe, tick]);

  const working = useMemo(() => {
    const set = new Set<string>();
    for (const pos of positions) if (pos.status === "open") set.add(pos.symbol);
    return set;
  }, [positions]);

  const position = positions.find((pos) => pos.symbol === symbol && pos.status === "open") ?? positions.find((pos) => pos.symbol === symbol);
  const equity = equityOf(balance, positions, live);
  const inst = instrument(symbol);
  const candles = mode === "ha" ? pack.ha : pack.candles;
  const levels = mergeLevels(levelsFor(position, pack.snap));
  const change = pack.book.change24;
  const clockLabel = formatClock(clock ?? ANCHOR_END);
  const session = sessions(clock ?? ANCHOR_END);

  return (
    <div className="desk" data-pane={pane}>
      <header className="desk-head flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-2.5">
        <div className="min-w-0">
          <h1 className="text-lg font-medium tracking-tight">Meridian Desk</h1>
          <p className="text-xs text-muted">Paper book · FX and crypto · not a live broker</p>
        </div>
        <div className="flex max-w-full items-center gap-x-3 overflow-x-auto text-xs whitespace-nowrap">
          {session.map((item) => (
            <span key={item.name} className="inline-flex items-center gap-1.5">
              <span className={cn("size-1.5 rounded-full", item.open ? "bg-up" : "bg-subtle")} aria-hidden="true" />
              {item.name}
              <span className="text-muted">{item.open ? "open" : "closed"}</span>
            </span>
          ))}
          <span className="font-mono text-muted tabular-nums">{clockLabel}</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="font-mono text-sm tabular-nums">{money(equity, false)}</p>
            <p className={cn("font-mono text-xs tabular-nums", equity - balance >= 0 ? "text-up" : "text-down")}>{money(equity - balance)}</p>
          </div>
          <button type="button" onClick={reset} className="h-11 rounded-sm border border-line px-3 text-sm">
            Reset book
          </button>
        </div>
      </header>

      <SymbolTape rows={rows} working={working} />
      <Watchlist rows={rows} working={working} />

      <section className="desk-main flex min-h-0 flex-col">
        <div className="desk-toolbar flex flex-wrap items-end justify-between gap-3 border-b border-line px-4 py-2">
          <div className="min-w-0">
            <p className="text-xs text-muted">
              {inst.class === "fx" ? "FX" : "Crypto"} · {inst.name}
              {position?.status === "open" ? " · working" : ""}
            </p>
            <p className="font-mono text-2xl font-medium tabular-nums tracking-tight leading-none">{formatPx(symbol, pack.snap.last)}</p>
            <p className={cn("mt-1 font-mono text-xs tabular-nums", change >= 0 ? "text-up" : "text-down")}>{pct(change)} · 24h</p>
          </div>
          <div className="flex max-w-full items-center gap-2 overflow-x-auto">
            <div className="hidden rounded-md bg-elevated p-1 lg:flex" role="group" aria-label="View">
              <button
                type="button"
                onClick={() => setPane("chart")}
                aria-pressed={pane !== "book"}
                className={cn("h-11 rounded-sm px-3 text-sm", pane !== "book" ? "bg-accent text-ink" : "text-muted")}
              >
                Chart
              </button>
              <button
                type="button"
                onClick={() => setPane("book")}
                aria-pressed={pane === "book"}
                className={cn("h-11 rounded-sm px-3 text-sm", pane === "book" ? "bg-accent text-ink" : "text-muted")}
              >
                Screener
              </button>
            </div>
            <div className="flex rounded-md bg-elevated p-1" role="group" aria-label="Timeframe">
              {TIMEFRAMES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTimeframe(item)}
                  aria-pressed={timeframe === item}
                  className={cn("h-11 min-w-11 rounded-sm px-2 text-sm", timeframe === item ? "bg-accent text-ink" : "text-muted")}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="flex rounded-md bg-elevated p-1" role="group" aria-label="Candle style">
              <button
                type="button"
                onClick={() => setMode("ha")}
                aria-pressed={mode === "ha"}
                className={cn("h-11 rounded-sm px-3 text-sm", mode === "ha" ? "bg-accent text-ink" : "text-muted")}
              >
                Heikin-Ashi
              </button>
              <button
                type="button"
                onClick={() => setMode("ohlc")}
                aria-pressed={mode === "ohlc"}
                className={cn("h-11 rounded-sm px-3 text-sm", mode === "ohlc" ? "bg-accent text-ink" : "text-muted")}
              >
                Candles
              </button>
            </div>
          </div>
        </div>
        <div className="pane-chart flex min-h-0 flex-1 flex-col">
          <PriceChart
            candles={candles}
            supertrend={pack.st}
            direction={pack.dir}
            levels={levels}
            digits={inst.digits}
            mode={mode}
          />
          <div className="flex gap-x-4 overflow-x-auto border-t border-line px-4 py-2 text-xs text-muted whitespace-nowrap">
            {levels.map((level) => (
              <span key={level.id} className="font-mono tabular-nums">
                {level.label} {formatPx(symbol, level.price)}
                {level.hit ? " hit" : ""}
              </span>
            ))}
          </div>
        </div>
        <Screener rows={rows} working={working} />
      </section>

      <Ticket book={pack.book} snap={pack.snap} position={position} />
      <Agents snap={pack.snap} book={pack.book} position={position} />

      <nav className="desk-nav grid grid-cols-4 border-t border-line bg-surface" aria-label="Desk sections">
        {(
          [
            ["chart", "Chart"],
            ["ticket", "Ticket"],
            ["agents", "Agents"],
            ["book", "Book"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setPane(id)}
            aria-pressed={pane === id}
            className={cn("h-12 text-sm", pane === id ? "text-fg" : "text-muted")}
          >
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
