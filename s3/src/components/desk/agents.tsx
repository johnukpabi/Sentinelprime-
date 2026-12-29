import { Activity, ChartCandlestick, ScanSearch, Shield } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatAtr, formatPx, pct, qtyLabel, type Snapshot } from "@/lib/desk/engine";
import { useDesk, type AgentId, type Position } from "@/lib/desk/store";

type AgentCard = {
  id: AgentId;
  index: string;
  name: string;
  blurb: string;
  icon: LucideIcon;
};

const AGENTS: AgentCard[] = [
  {
    id: "atr",
    index: "01",
    name: "Quant ATR Volatility Desk",
    blurb: "True range and Wilder ATR.",
    icon: Activity,
  },
  {
    id: "ha",
    index: "02",
    name: "Supertrend & Heikin-Ashi",
    blurb: "HA body plus supertrend side.",
    icon: ChartCandlestick,
  },
  {
    id: "screen",
    index: "03",
    name: "Multi-Market Screener",
    blurb: "4H bias against 5m order flow.",
    icon: ScanSearch,
  },
  {
    id: "risk",
    index: "04",
    name: "Risk & Break-Even Manager",
    blurb: "Scale-outs and stop to entry.",
    icon: Shield,
  },
];

function statusFor(
  id: AgentId,
  snap: Snapshot,
  book: Snapshot,
  position: Position | undefined,
  on: boolean,
): { pill: string; line: string; tone: "up" | "down" | "muted" | "fg" } {
  if (!on) return { pill: "OFFLINE", line: "This desk is not voting.", tone: "muted" };
  if (id === "atr") {
    return {
      pill: "ACTIVE",
      line: `ATR ${formatAtr(snap.symbol, snap.atr)} · TR ${formatAtr(snap.symbol, snap.tr)} · ${snap.regime}`,
      tone: "fg",
    };
  }
  if (id === "ha") {
    const pill = snap.haBull ? "HA BULL CONFIRMED" : snap.haBear ? "HA BEAR CONFIRMED" : "HA MIXED";
    const side = snap.trend === 1 ? "Supertrend support" : "Supertrend resistance";
    return {
      pill,
      line: `${side} ${formatPx(snap.symbol, snap.supertrend)} · streak ${snap.haStreak}`,
      tone: snap.haBull ? "up" : snap.haBear ? "down" : "muted",
    };
  }
  if (id === "screen") {
    return {
      pill: book.call,
      line: `${book.htf === "bearish" ? "Bearish" : "Bullish"} 4H · flow ${pct(book.flow)}`,
      tone: book.call.endsWith("BUY") ? "up" : book.call.endsWith("SELL") ? "down" : "muted",
    };
  }
  if (position?.status === "open" && position.beActive) {
    return { pill: "BREAK-EVEN ACTIVE", line: `Stop is entry ${formatPx(position.symbol, position.entry)}`, tone: "up" };
  }
  if (position?.status === "open") {
    return {
      pill: "RISK LIVE",
      line: `Stop ${formatPx(position.symbol, position.stop)} · ${qtyLabel(position.symbol, position.qty)} left`,
      tone: "fg",
    };
  }
  return { pill: "FLAT", line: "No open risk on this name.", tone: "muted" };
}

function worksheet(id: AgentId, snap: Snapshot, book: Snapshot, position: Position | undefined): string[] {
  if (id === "atr") {
    return [
      "True range is the widest of high minus low, the gap from the prior close up to the high, and the gap down to the low.",
      "Wilder ATR seeds with a 14-bar average, then each bar is (prior ATR × 13 + this true range) / 14.",
      `Latest true range ${formatAtr(snap.symbol, snap.tr)}. ATR ${formatAtr(snap.symbol, snap.atr)} against a 50-bar ATR average of ${formatAtr(snap.symbol, snap.atrSma)}. Regime is ${snap.regime}.`,
    ];
  }
  if (id === "ha") {
    return [
      "Heikin-Ashi close is the average of open, high, low, and close. The next open is the midpoint of the prior HA bar.",
      "A confirmed bull is two HA bars in a row with a real body and no meaningful lower wick. A confirmed bear is the mirror.",
      `Supertrend is (high + low) / 2 ± ${snap.multiplier.toFixed(1)} × ATR, and the band only ratchets in the trend's favor. ${snap.trend === 1 ? "Price is above it, so the line is support." : "Price is below it, so the line is resistance."}`,
    ];
  }
  if (id === "screen") {
    return [
      "The book scans FX and crypto on the 5-minute tape. Four-hour supertrend sets the higher-timeframe bias.",
      "Order flow is the close location of the last 12 bars, weighted by volume. A close near the high counts as buying.",
      `This name is ${book.call.toLowerCase()}. Four-hour bias is ${book.htf}. Five-minute flow is ${pct(book.flow)}.`,
    ];
  }
  if (position?.status === "open") {
    return [
      `Entry ${formatPx(position.symbol, position.entry)}. Initial stop ${formatPx(position.symbol, position.initialStop)}. Targets ${position.tp.map((price) => formatPx(position.symbol, price)).join(" · ")}.`,
      "A third comes off at each target. When the first target prints, the stop moves to the entry so the runner is a free trade.",
      position.beActive
        ? "Break-even is on. Open risk on the runner is flat unless the tape trades back through entry."
        : "Break-even has not triggered. The stop is still the initial risk.",
    ];
  }
  return ["Nothing is working on this symbol. Size comes from the risk slider when you take the next idea."];
}

export function Agents({
  snap,
  book,
  position,
}: {
  snap: Snapshot;
  book: Snapshot;
  position: Position | undefined;
}) {
  const agent = useDesk((state) => state.agent);
  const setAgent = useDesk((state) => state.setAgent);
  const agentsOn = useDesk((state) => state.agentsOn);
  const toggleAgent = useDesk((state) => state.toggleAgent);
  const focus = AGENTS.find((item) => item.id === agent);

  return (
    <section className="desk-agents border-t border-line bg-bg px-3 py-2">
      <div className="agent-grid">
        {AGENTS.map((item) => {
          const status = statusFor(item.id, snap, book, position, agentsOn[item.id]);
          const Icon = item.icon;
          const selected = agent === item.id;
          return (
            <article
              key={item.id}
              className={cn("flex items-center gap-2 rounded-lg bg-surface px-3 py-2", selected ? "ring-1 ring-accent" : "")}
            >
              <button type="button" onClick={() => setAgent(item.id)} className="min-w-0 flex-1 text-left">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="font-mono text-xs text-muted">{item.index}</span>
                  <Icon className="size-3.5 shrink-0 text-muted" aria-hidden="true" />
                  <span className="min-w-0 text-sm font-medium leading-snug">{item.name}</span>
                </span>
                <span
                  className={cn(
                    "mt-1 block truncate text-xs font-medium",
                    status.tone === "up" ? "text-up" : status.tone === "down" ? "text-down" : status.tone === "fg" ? "text-fg" : "text-muted",
                  )}
                >
                  {status.pill}
                </span>
                <span className="block truncate font-mono text-xs tabular-nums text-muted">{status.line}</span>
              </button>
              <button
                type="button"
                onClick={() => toggleAgent(item.id)}
                aria-pressed={agentsOn[item.id]}
                className={cn(
                  "h-11 shrink-0 self-center rounded-sm px-3 text-xs font-medium",
                  agentsOn[item.id] ? "bg-elevated text-fg" : "text-subtle",
                )}
              >
                {agentsOn[item.id] ? "On" : "Off"}
              </button>
            </article>
          );
        })}
      </div>
      {focus ? (
        <div className="mt-2 rounded-lg border border-line bg-surface px-4 py-3">
          <p className="text-sm font-medium">{focus.name}</p>
          <p className="text-xs text-muted">{focus.blurb}</p>
          <ul className="mt-2 flex flex-col gap-2">
            {worksheet(focus.id, snap, book, position).map((line) => (
              <li key={line} className="text-sm text-muted">
                {line}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
