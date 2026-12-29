import { cn } from "@/lib/cn";
import { formatPx, instrument, pct, type Call, type Snapshot } from "@/lib/desk/engine";
import { useDesk, type BookFilter } from "@/lib/desk/store";

export function biasShort(call: Call): string {
  if (call === "COUNTER-TREND BUY") return "CT BUY";
  if (call === "COUNTER-TREND SELL") return "CT SELL";
  if (call === "WITH-TREND BUY") return "BUY";
  if (call === "WITH-TREND SELL") return "SELL";
  return "FLAT";
}

export function biasTone(call: Call): "up" | "down" | "muted" {
  if (call.endsWith("BUY")) return "up";
  if (call.endsWith("SELL")) return "down";
  return "muted";
}

function matches(row: Snapshot, query: string, filter: BookFilter, working: boolean): boolean {
  const q = query.trim().toLowerCase();
  const inst = instrument(row.symbol);
  if (q && !row.symbol.toLowerCase().includes(q) && !inst.name.toLowerCase().includes(q)) return false;
  if (filter === "fx" && inst.class !== "fx") return false;
  if (filter === "crypto" && inst.class !== "crypto") return false;
  if (filter === "ideas" && row.call === "STAND ASIDE" && !working) return false;
  return true;
}

const FILTERS: { id: BookFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "fx", label: "FX" },
  { id: "crypto", label: "Crypto" },
  { id: "ideas", label: "Ideas" },
];

export function Watchlist({ rows, working }: { rows: Snapshot[]; working: Set<string> }) {
  const symbol = useDesk((state) => state.symbol);
  const query = useDesk((state) => state.query);
  const filter = useDesk((state) => state.filter);
  const setSymbol = useDesk((state) => state.setSymbol);
  const setQuery = useDesk((state) => state.setQuery);
  const setFilter = useDesk((state) => state.setFilter);
  const visible = rows.filter((row) => matches(row, query, filter, working.has(row.symbol)));

  return (
    <aside className="desk-watch flex min-h-0 flex-col border-line bg-surface">
      <div className="flex flex-col gap-3 border-b border-line p-3">
        <label className="block text-xs text-muted" htmlFor="desk-search">
          Markets
          <input
            id="desk-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search FX or crypto"
            className="mt-1 h-11 w-full rounded-sm border border-line bg-bg px-3 text-sm text-fg outline-none placeholder:text-subtle"
          />
        </label>
        <div className="grid grid-cols-4 gap-1">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={cn(
                "h-11 rounded-sm text-xs font-medium",
                filter === item.id ? "bg-accent text-ink" : "bg-elevated text-muted",
              )}
              aria-pressed={filter === item.id}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {visible.length === 0 ? (
          <p className="px-3 py-6 text-sm text-muted">Nothing in this filter.</p>
        ) : (
          <ul>
            {visible.map((row) => {
              const active = row.symbol === symbol;
              const tone = biasTone(row.call);
              return (
                <li key={row.symbol}>
                  <button
                    type="button"
                    onClick={() => setSymbol(row.symbol)}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "flex min-h-11 w-full items-center justify-between gap-3 border-b border-line px-3 py-2 text-left",
                      active ? "bg-elevated" : "hover:bg-elevated",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="font-medium">{row.symbol}</span>
                        {working.has(row.symbol) ? <span className="text-xs text-muted">Working</span> : null}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted">{instrument(row.symbol).name}</span>
                    </span>
                    <span className="text-right">
                      <span className="block font-mono text-sm tabular-nums">{formatPx(row.symbol, row.last)}</span>
                      <span className={cn("font-mono text-xs tabular-nums", tone === "up" ? "text-up" : tone === "down" ? "text-down" : "text-muted")}>
                        {biasShort(row.call)} {pct(row.change24)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}

export function SymbolTape({ rows, working }: { rows: Snapshot[]; working: Set<string> }) {
  const symbol = useDesk((state) => state.symbol);
  const setSymbol = useDesk((state) => state.setSymbol);
  return (
    <div className="desk-tape border-b border-line bg-surface">
      <div className="flex gap-2 overflow-x-auto px-3 py-2">
        {rows.map((row) => {
          const tone = biasTone(row.call);
          const active = row.symbol === symbol;
          return (
            <button
              key={row.symbol}
              type="button"
              onClick={() => setSymbol(row.symbol)}
              aria-pressed={active}
              className={cn(
                "h-11 shrink-0 rounded-sm border px-3 text-left",
                active ? "border-accent bg-elevated" : "border-line bg-bg",
              )}
            >
              <span className="block text-xs font-medium">{row.symbol}</span>
              <span className={cn("font-mono text-xs tabular-nums", tone === "up" ? "text-up" : tone === "down" ? "text-down" : "text-muted")}>
                {working.has(row.symbol) ? "Working" : biasShort(row.call)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
