import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  formatAtr,
  formatPx,
  formatStamp,
  instrument,
  money,
  pct,
  planFrom,
  pnlUsd,
  qtyLabel,
  ST_MULT,
  type Snapshot,
} from "@/lib/desk/engine";
import { equityOf, useDesk, type Position } from "@/lib/desk/store";

function TargetRow({
  index,
  price,
  hit,
  symbol,
}: {
  index: number;
  price: number;
  hit: boolean;
  symbol: string;
}) {
  return (
    <li className="flex items-center justify-between gap-3 py-1.5">
      <span className="flex items-center gap-2 text-sm">
        <span className={cn("grid size-5 place-items-center rounded-sm border", hit ? "border-up text-up" : "border-line text-subtle")}>
          {hit ? <Check className="size-3" strokeWidth={2.5} aria-hidden="true" /> : null}
        </span>
        TP {index}
      </span>
      <span className={cn("font-mono text-sm tabular-nums", hit ? "text-up" : "text-fg")}>
        {formatPx(symbol, price)}
        <span className="ml-2 text-xs text-muted">{hit ? "hit" : "open"}</span>
      </span>
    </li>
  );
}

export function Ticket({
  book,
  snap,
  position,
}: {
  book: Snapshot;
  snap: Snapshot;
  position: Position | undefined;
}) {
  const riskPct = useDesk((state) => state.riskPct);
  const setRiskPct = useDesk((state) => state.setRiskPct);
  const balance = useDesk((state) => state.balance);
  const positions = useDesk((state) => state.positions);
  const live = useDesk((state) => state.live);
  const notice = useDesk((state) => state.notice);
  const agentsOn = useDesk((state) => state.agentsOn);
  const timeframe = useDesk((state) => state.timeframe);
  const workIdea = useDesk((state) => state.workIdea);
  const closePosition = useDesk((state) => state.closePosition);
  const fillLastTarget = useDesk((state) => state.fillLastTarget);
  const stopOut = useDesk((state) => state.stopOut);
  const symbol = snap.symbol;
  const inst = instrument(symbol);
  const plan = position ? null : planFrom(snap.call === "STAND ASIDE" ? book : snap);
  const open = position?.status === "open" ? position : undefined;
  const mark = snap.last;
  const openPnl = open ? pnlUsd(symbol, open.entry, mark, open.side, open.qty) : 0;
  const equity = equityOf(balance, positions, live);
  const preview = plan ? planFrom(snap) : null;
  const sideLabel = open ? (open.side === "buy" ? "Long" : "Short") : preview?.side === "buy" ? "Long idea" : preview?.side === "sell" ? "Short idea" : "Flat";
  const call = book.call;
  const htf = `${book.htf === "bearish" ? "BEARISH" : "BULLISH"} 4H`;

  return (
    <aside className="desk-ticket flex min-h-0 flex-col overflow-y-auto border-line bg-surface">
      <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <p className="text-xs text-muted">{inst.class === "fx" ? "FX" : "Crypto"} · {inst.name}</p>
          <h2 className="text-lg font-medium tracking-tight">{symbol}</h2>
        </div>
        <p className={cn("rounded-sm px-2 py-1 text-xs font-medium", call.endsWith("BUY") ? "bg-up-soft text-up" : call.endsWith("SELL") ? "bg-down-soft text-down" : "bg-elevated text-muted")}>
          {call}
        </p>
      </div>

      <div className="flex flex-col gap-4 px-4 py-4">
        <div>
          <p className="text-xs text-muted">{sideLabel}</p>
          <h3 className="mt-1 text-sm font-medium">Take-profit targets</h3>
          <ul className="mt-2 divide-y divide-line">
            {(open ?? position)?.tp.map((price, index) => (
              <TargetRow key={price} index={index + 1} price={price} hit={(open ?? position)?.tpHit[index] ?? false} symbol={symbol} />
            )) ??
              preview?.tp.map((price, index) => (
                <TargetRow key={price} index={index + 1} price={price} hit={false} symbol={symbol} />
              ))}
            {!position && !preview ? <li className="py-2 text-sm text-muted">No targets. The book is standing aside.</li> : null}
          </ul>
          <p className="mt-3 font-mono text-xs text-muted tabular-nums">
            SENT: {formatStamp((open ?? position)?.sentAt ?? book.flipAt)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-lg border border-line p-3">
          <div>
            <p className="text-xs text-muted">{symbol} Screener</p>
            <p className="mt-1 text-sm font-medium">{htf}</p>
          </div>
          <div>
            <p className="text-xs text-muted">
              {symbol} {timeframe} Supertrend
            </p>
            <p className="mt-1 font-mono text-xs tabular-nums leading-5">
              ATR = {formatAtr(symbol, snap.atr)} | Multiplier = {ST_MULT.toFixed(1)}
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
          <div>
            <dt className="text-xs text-muted">Entry</dt>
            <dd className="font-mono tabular-nums">{open || position ? formatPx(symbol, (open ?? position)!.entry) : preview ? formatPx(symbol, preview.entry) : "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{open?.beActive ? "Break-even" : "Stop"}</dt>
            <dd className="font-mono tabular-nums">
              {open || position ? formatPx(symbol, (open ?? position)!.stop) : preview ? formatPx(symbol, preview.stop) : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{snap.trend === 1 ? "Supertrend support" : "Supertrend resistance"}</dt>
            <dd className="font-mono tabular-nums">{formatPx(symbol, snap.supertrend)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Support low</dt>
            <dd className="font-mono tabular-nums">{formatPx(symbol, snap.supportLow)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Last true range</dt>
            <dd className="font-mono tabular-nums">{formatAtr(symbol, snap.tr)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Order flow</dt>
            <dd className={cn("font-mono tabular-nums", snap.flow >= 0 ? "text-up" : "text-down")}>{pct(snap.flow)}</dd>
          </div>
        </dl>

        {open?.beActive ? (
          <p className="text-sm text-muted">
            Break-even is active. Initial stop was {formatPx(symbol, open.initialStop)}. After TP1 the risk manager moved the stop to entry.
          </p>
        ) : null}

        {open ? (
          <div className="grid grid-cols-2 gap-3 rounded-lg bg-elevated p-3">
            <div>
              <p className="text-xs text-muted">Runner</p>
              <p className="font-mono text-sm tabular-nums">{qtyLabel(symbol, open.qty)}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Open P&L</p>
              <p className={cn("font-mono text-sm tabular-nums", openPnl >= 0 ? "text-up" : "text-down")}>{money(openPnl)}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Realized</p>
              <p className={cn("font-mono text-sm tabular-nums", open.realized >= 0 ? "text-up" : "text-down")}>{money(open.realized)}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Opened</p>
              <p className="font-mono text-sm tabular-nums">{qtyLabel(symbol, open.qtyOpened)}</p>
            </div>
          </div>
        ) : null}

        <label className="block text-xs text-muted" htmlFor="risk-pct">
          Risk on the next idea · {(riskPct * 100).toFixed(2)}% of {money(equity, false)}
          <input
            id="risk-pct"
            type="range"
            min={0.25}
            max={2}
            step={0.25}
            value={riskPct * 100}
            onChange={(event) => setRiskPct(Number(event.target.value) / 100)}
            className="mt-2 w-full"
          />
        </label>

        {notice ? <p className="text-sm text-muted">{notice}</p> : null}

        <div className="grid grid-cols-1 gap-2">
          {open ? (
            <>
              <button type="button" onClick={() => closePosition(open.id)} className="h-11 rounded-sm bg-accent text-sm font-medium text-ink">
                {open.tpHit[0] ? "Close runner" : "Close at tape"}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => fillLastTarget(open.id)} className="h-11 rounded-sm border border-line bg-elevated text-sm font-medium">
                  Fill TP3
                </button>
                <button type="button" onClick={() => stopOut(open.id)} className="h-11 rounded-sm border border-line text-sm font-medium text-down">
                  {open.beActive ? "Stop at entry" : "Stop out"}
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              disabled={!preview || !agentsOn.screen}
              onClick={() => workIdea()}
              className="h-11 rounded-sm bg-accent text-sm font-medium text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              {preview ? `Work ${preview.side === "buy" ? "long" : "short"}` : "Stand aside"}
            </button>
          )}
          {!agentsOn.risk ? <p className="text-xs text-muted">Risk manager is off. New targets will not move the stop to entry.</p> : null}
        </div>
      </div>
    </aside>
  );
}
