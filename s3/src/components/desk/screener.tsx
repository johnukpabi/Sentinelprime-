import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { formatAtr, formatPx, instrument, pct, type Snapshot } from "@/lib/desk/engine";
import { useDesk } from "@/lib/desk/store";
import { biasShort, biasTone } from "@/components/desk/watchlist";

type SortKey = "symbol" | "last" | "change24" | "atr" | "flow" | "call";

const COLS: { key: SortKey; label: string }[] = [
  { key: "symbol", label: "Symbol" },
  { key: "last", label: "Price" },
  { key: "change24", label: "24h" },
  { key: "atr", label: "ATR" },
  { key: "flow", label: "Flow" },
  { key: "call", label: "Call" },
];

export function Screener({ rows, working }: { rows: Snapshot[]; working: Set<string> }) {
  const setSymbol = useDesk((state) => state.setSymbol);
  const setPane = useDesk((state) => state.setPane);
  const symbol = useDesk((state) => state.symbol);
  const [sort, setSort] = useState<SortKey>("call");
  const [dir, setDir] = useState<1 | -1>(1);
  const ideas = rows.filter((row) => row.call !== "STAND ASIDE").length;

  const ordered = useMemo(() => {
    const next = rows.slice();
    next.sort((a, b) => {
      const av = a[sort];
      const bv = b[sort];
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
      return String(av).localeCompare(String(bv)) * dir;
    });
    return next;
  }, [rows, sort, dir]);

  const toggle = (key: SortKey) => {
    if (sort === key) setDir((value) => (value === 1 ? -1 : 1));
    else {
      setSort(key);
      setDir(key === "symbol" ? 1 : -1);
    }
  };

  return (
    <section className="pane-book flex min-h-0 flex-1 flex-col bg-bg">
      <div className="flex items-end justify-between gap-3 px-4 py-3">
        <div>
          <h2 className="text-lg font-medium">Screener</h2>
          <p className="text-sm text-muted">{ideas} ideas across FX and crypto. Scan is 5-minute versus 4-hour.</p>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="book-table w-full border-collapse text-left text-sm whitespace-nowrap">
          <thead className="sticky top-0 bg-surface">
            <tr className="border-b border-line text-xs text-muted">
              {COLS.map((col) => (
                <th key={col.key} className="px-3 py-2 font-medium">
                  <button type="button" onClick={() => toggle(col.key)} className="h-11">
                    {col.label}
                    {sort === col.key ? (dir === 1 ? " asc" : " desc") : ""}
                  </button>
                </th>
              ))}
              <th className="px-3 py-2 font-medium">HA</th>
              <th className="px-3 py-2 font-medium">Supertrend</th>
              <th className="px-3 py-2 font-medium">4H</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((row) => {
              const tone = biasTone(row.call);
              return (
                <tr key={row.symbol} className={cn("border-b border-line", row.symbol === symbol ? "bg-elevated" : "")}>
                  <td className="px-3 py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSymbol(row.symbol);
                        setPane("chart");
                      }}
                      className="h-11 text-left font-medium"
                    >
                      {row.symbol}
                      <span className="mt-0.5 block text-xs font-normal text-muted">
                        {instrument(row.symbol).class === "fx" ? "FX" : "Crypto"}
                        {working.has(row.symbol) ? " · Working" : ""}
                      </span>
                    </button>
                  </td>
                  <td className="px-3 font-mono tabular-nums">{formatPx(row.symbol, row.last)}</td>
                  <td className={cn("px-3 font-mono tabular-nums", row.change24 >= 0 ? "text-up" : "text-down")}>{pct(row.change24)}</td>
                  <td className="px-3 font-mono tabular-nums">{formatAtr(row.symbol, row.atr)}</td>
                  <td className={cn("px-3 font-mono tabular-nums", row.flow >= 0 ? "text-up" : "text-down")}>{pct(row.flow)}</td>
                  <td className={cn("px-3 font-medium", tone === "up" ? "text-up" : tone === "down" ? "text-down" : "text-muted")}>
                    {biasShort(row.call)}
                  </td>
                  <td className="px-3 text-muted">{row.haBull ? "Bull" : row.haBear ? "Bear" : "Mixed"}</td>
                  <td className="px-3 text-muted">{row.trend === 1 ? "Support" : "Resistance"}</td>
                  <td className="px-3 text-muted">{row.htf === "bearish" ? "Bearish" : "Bullish"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
