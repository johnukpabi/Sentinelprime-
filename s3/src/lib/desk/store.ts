import { create } from "zustand";
import { pollLive } from "@/lib/desk/livefeed";   /* v2.3.107 real Prime feeds */
import {
  baseSeries,
  EUR_ENTRY,
  EUR_INITIAL_STOP,
  EUR_TP,
  lotStep,
  planFrom,
  pnlUsd,
  SIGNAL_SENT,
  sizeQty,
  snapshotOf,
  stepLive,
  UNIVERSE,
  type Side,
  type Timeframe,
} from "@/lib/desk/engine";

export type AgentId = "atr" | "ha" | "screen" | "risk";
export type Pane = "chart" | "ticket" | "agents" | "book";
export type BookFilter = "all" | "fx" | "crypto" | "ideas";

export type Position = {
  id: string;
  symbol: string;
  side: Side;
  entry: number;
  initialStop: number;
  stop: number;
  tp: [number, number, number];
  tpHit: [boolean, boolean, boolean];
  qtyOpened: number;
  qty: number;
  legs: [number, number, number];
  realized: number;
  sentAt: number;
  beActive: boolean;
  status: "open" | "closed";
};

type DeskState = {
  symbol: string;
  timeframe: Timeframe;
  mode: "ha" | "ohlc";
  riskPct: number;
  balance: number;
  positions: Position[];
  live: Record<string, number>;
  tick: number;
  clock: number | null;
  query: string;
  filter: BookFilter;
  pane: Pane;
  agent: AgentId | null;
  agentsOn: Record<AgentId, boolean>;
  notice: string | null;
  setSymbol: (symbol: string) => void;
  setTimeframe: (timeframe: Timeframe) => void;
  setMode: (mode: "ha" | "ohlc") => void;
  setRiskPct: (riskPct: number) => void;
  setQuery: (query: string) => void;
  setFilter: (filter: BookFilter) => void;
  setPane: (pane: Pane) => void;
  setAgent: (agent: AgentId | null) => void;
  toggleAgent: (agent: AgentId) => void;
  setClock: (clock: number) => void;
  advance: () => void;
  workIdea: () => void;
  closePosition: (id: string) => void;
  fillLastTarget: (id: string) => void;
  stopOut: (id: string) => void;
  reset: () => void;
  hydrate: (partial: Persisted | null) => void;
};

export type Persisted = {
  symbol: string;
  timeframe: Timeframe;
  mode: "ha" | "ohlc";
  riskPct: number;
  positions: Position[];
  agentsOn: Record<AgentId, boolean>;
};

const STORAGE_KEY = "meridian-desk-v1";
const START_BALANCE = 100_000;

export function splitLegs(symbol: string, qty: number): [number, number, number] {
  const step = lotStep(symbol);
  const places = step < 1 ? Math.round(-Math.log10(step)) : 0;
  const fix = (value: number) => Number(Math.max(0, value).toFixed(places));
  if (qty <= step * 1.5) return [fix(qty), 0, 0];
  const third = Math.floor(qty / 3 / step) * step;
  const a = fix(Math.max(third, step));
  const b = fix(Math.min(Math.max(third, step), Math.max(0, qty - a)));
  const c = fix(qty - a - b);
  return [a, b, c];
}

function seedPosition(): Position {
  const sized = sizeQty("EURUSD", START_BALANCE, 0.005, EUR_ENTRY, EUR_INITIAL_STOP);
  const legs = splitLegs("EURUSD", sized);
  const opened = legs[0] + legs[1] + legs[2];
  const realized =
    pnlUsd("EURUSD", EUR_ENTRY, EUR_TP[0], "buy", legs[0]) + pnlUsd("EURUSD", EUR_ENTRY, EUR_TP[1], "buy", legs[1]);
  return {
    id: "eurusd-working",
    symbol: "EURUSD",
    side: "buy",
    entry: EUR_ENTRY,
    initialStop: EUR_INITIAL_STOP,
    stop: EUR_ENTRY,
    tp: EUR_TP,
    tpHit: [true, true, false],
    qtyOpened: opened,
    qty: legs[2],
    legs,
    realized,
    sentAt: SIGNAL_SENT,
    beActive: true,
    status: "open",
  };
}

function progress(pos: Position, price: number, riskOn: boolean): Position {
  if (pos.status !== "open" || !Number.isFinite(price)) return pos;
  const hit = (level: number) => (pos.side === "buy" ? price >= level : price <= level);
  const stopped = pos.side === "buy" ? price <= pos.stop : price >= pos.stop;
  if (stopped) {
    return {
      ...pos,
      status: "closed",
      qty: 0,
      realized: pos.realized + pnlUsd(pos.symbol, pos.entry, pos.stop, pos.side, pos.qty),
    };
  }
  let changed = false;
  const tpHit: [boolean, boolean, boolean] = [pos.tpHit[0], pos.tpHit[1], pos.tpHit[2]];
  let realized = pos.realized;
  let qty = pos.qty;
  let stop = pos.stop;
  let beActive = pos.beActive;
  for (let i = 0; i < 3; i++) {
    if (tpHit[i] || !hit(pos.tp[i])) continue;
    tpHit[i] = true;
    changed = true;
    const leg = Math.min(qty, pos.legs[i]);
    realized += pnlUsd(pos.symbol, pos.entry, pos.tp[i], pos.side, leg);
    qty = Math.max(0, qty - leg);
    if (i === 0 && riskOn && !beActive) {
      stop = pos.entry;
      beActive = true;
    }
  }
  if (!changed) return pos;
  const closed = tpHit[2] || qty <= 0;
  return {
    ...pos,
    tpHit,
    realized,
    qty: closed ? 0 : qty,
    stop,
    beActive,
    status: closed ? "closed" : "open",
  };
}

function markOf(symbol: string, live: Record<string, number>): number {
  return live[symbol] ?? baseSeries(symbol)[baseSeries(symbol).length - 1]?.c ?? 0;
}

const initialAgents: Record<AgentId, boolean> = { atr: true, ha: true, screen: true, risk: true };

export const useDesk = create<DeskState>((set, get) => ({
  symbol: "EURUSD",
  timeframe: "5m",
  mode: "ha",
  riskPct: 0.005,
  balance: START_BALANCE,
  positions: [],   /* v2.3.107 live board starts flat - no fake seeded runner */
  live: {},
  tick: 0,
  clock: null,
  query: "",
  filter: "all",
  pane: "chart",
  agent: null,
  agentsOn: initialAgents,
  notice: null,
  setSymbol: (symbol) => set({ symbol, pane: get().pane === "book" ? "book" : "chart" }),
  setTimeframe: (timeframe) => set({ timeframe }),
  setMode: (mode) => set({ mode }),
  setRiskPct: (riskPct) => set({ riskPct }),
  setQuery: (query) => set({ query }),
  setFilter: (filter) => set({ filter }),
  setPane: (pane) => set({ pane }),
  setAgent: (agent) => set({ agent: get().agent === agent ? null : agent }),
  toggleAgent: (agent) => set({ agentsOn: { ...get().agentsOn, [agent]: !get().agentsOn[agent] } }),
  setClock: (clock) => set({ clock }),
  advance: () => {
    const state = get();
    pollLive(state.symbol, state.timeframe);   /* v2.3.107 throttled live polling */
    const live: Record<string, number> = {};
    for (const inst of UNIVERSE) {
      const prev = state.live[inst.symbol] ?? markOf(inst.symbol, {});
      live[inst.symbol] = stepLive(inst.symbol, prev, state.tick);
    }
    let changed = false;
    const positions = state.positions.map((pos) => {
      if (pos.status !== "open") return pos;
      const next = progress(pos, live[pos.symbol] ?? markOf(pos.symbol, live), state.agentsOn.risk);
      if (next !== pos) changed = true;
      return next;
    });
    let notice = state.notice;
    if (changed) {
      const flipped = positions.find((pos, i) => pos !== state.positions[i]);
      if (flipped?.status === "closed" && flipped.tpHit[2]) notice = `${flipped.symbol} last target filled.`;
      else if (flipped?.status === "closed") notice = `${flipped.symbol} stopped at ${flipped.beActive ? "break-even" : "the stop"}.`;
      else if (flipped?.beActive && !state.positions.find((pos) => pos.id === flipped.id)?.beActive) {
        notice = `${flipped.symbol} stop moved to entry.`;
      }
    }
    set({ live, tick: state.tick + 1, positions: changed ? positions : state.positions, notice });
  },
  workIdea: () => {
    const state = get();
    if (!state.agentsOn.screen) {
      set({ notice: "Screener is off. Turn it on before working a new idea." });
      return;
    }
    const open = state.positions.find((pos) => pos.symbol === state.symbol && pos.status === "open");
    if (open) {
      set({ notice: `${state.symbol} already has a working position.` });
      return;
    }
    const snap = snapshotOf(state.symbol, state.live[state.symbol]);
    const plan = planFrom(snap);
    if (!plan) {
      set({ notice: `${state.symbol} is stand-aside. No idea to work.` });
      return;
    }
    const equity = equityOf(state.balance, state.positions, state.live);
    const qty = sizeQty(state.symbol, equity, state.riskPct, plan.entry, plan.stop);
    const legs = splitLegs(state.symbol, qty);
    const position: Position = {
      id: `${state.symbol}-${state.tick}`,
      symbol: state.symbol,
      side: plan.side,
      entry: plan.entry,
      initialStop: plan.stop,
      stop: plan.stop,
      tp: plan.tp,
      tpHit: [false, false, false],
      qtyOpened: qty,
      qty: legs[0] + legs[1] + legs[2],
      legs,
      realized: 0,
      sentAt: state.clock ?? Date.UTC(2026, 9, 23, 15, 20, 0),
      beActive: false,
      status: "open",
    };
    set({
      positions: [position, ...state.positions],
      notice: `${state.symbol} ${plan.side === "buy" ? "long" : "short"} working.`,
      pane: "ticket",
    });
  },
  closePosition: (id) => {
    const state = get();
    const positions = state.positions.map((pos) => {
      if (pos.id !== id || pos.status !== "open") return pos;
      const price = markOf(pos.symbol, state.live);
      return {
        ...pos,
        status: "closed" as const,
        qty: 0,
        realized: pos.realized + pnlUsd(pos.symbol, pos.entry, price, pos.side, pos.qty),
      };
    });
    set({ positions, notice: "Runner closed at the tape." });
  },
  fillLastTarget: (id) => {
    const state = get();
    const positions = state.positions.map((pos) => {
      if (pos.id !== id || pos.status !== "open") return pos;
      const price = pos.tp[2];
      const tpHit: [boolean, boolean, boolean] = [true, true, true];
      return {
        ...pos,
        tpHit,
        status: "closed" as const,
        qty: 0,
        beActive: true,
        stop: pos.entry,
        realized: pos.realized + pnlUsd(pos.symbol, pos.entry, price, pos.side, pos.qty),
      };
    });
    const pos = state.positions.find((row) => row.id === id);
    const live = pos ? { ...state.live, [pos.symbol]: pos.tp[2] } : state.live;
    set({ positions, live, notice: pos ? `${pos.symbol} TP3 filled.` : state.notice });
  },
  stopOut: (id) => {
    const state = get();
    const positions = state.positions.map((pos) => {
      if (pos.id !== id || pos.status !== "open") return pos;
      return {
        ...pos,
        status: "closed" as const,
        qty: 0,
        realized: pos.realized + pnlUsd(pos.symbol, pos.entry, pos.stop, pos.side, pos.qty),
      };
    });
    const pos = state.positions.find((row) => row.id === id);
    const live = pos ? { ...state.live, [pos.symbol]: pos.stop } : state.live;
    set({ positions, live, notice: pos?.beActive ? "Stopped at break-even." : "Stopped out." });
  },
  reset: () => {
    set({
      symbol: "EURUSD",
      timeframe: "5m",
      mode: "ha",
      riskPct: 0.005,
      balance: START_BALANCE,
      positions: [],   /* v2.3.107 live board starts flat - no fake seeded runner */
      live: {},
      tick: 0,
      query: "",
      filter: "all",
      pane: "chart",
      agent: null,
      agentsOn: initialAgents,
      notice: "Book reset. Live board starting flat.",
    });
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  },
  hydrate: (partial) => {
    if (!partial) return;
    const positions = Array.isArray(partial.positions) && partial.positions.length > 0 ? partial.positions : get().positions;
    set({
      symbol: partial.symbol || "EURUSD",
      timeframe: partial.timeframe || "5m",
      mode: partial.mode === "ohlc" ? "ohlc" : "ha",
      riskPct: typeof partial.riskPct === "number" ? partial.riskPct : 0.005,
      positions: positions.map(normalizePosition),
      agentsOn: { ...initialAgents, ...partial.agentsOn },
    });
  },
}));

function normalizePosition(pos: Position): Position {
  const tpHit = pos.tpHit ?? [false, false, false];
  return {
    ...pos,
    tpHit: [Boolean(tpHit[0]), Boolean(tpHit[1]), Boolean(tpHit[2])],
    legs: pos.legs ?? splitLegs(pos.symbol, pos.qtyOpened || pos.qty || lotStep(pos.symbol)),
    status: pos.status === "closed" ? "closed" : "open",
  };
}

export function equityOf(balance: number, positions: Position[], live: Record<string, number>): number {
  let pnl = 0;
  for (const pos of positions) {
    pnl += pos.realized;
    if (pos.status === "open") pnl += pnlUsd(pos.symbol, pos.entry, markOf(pos.symbol, live), pos.side, pos.qty);
  }
  return balance + pnl;
}

export function readPersisted(): Persisted | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Persisted;
    if (!data || typeof data.symbol !== "string" || !Array.isArray(data.positions)) return null;
    return data;
  } catch {
    return null;
  }
}

export function writePersisted(state: DeskState): void {
  const payload: Persisted = {
    symbol: state.symbol,
    timeframe: state.timeframe,
    mode: state.mode,
    riskPct: state.riskPct,
    positions: state.positions,
    agentsOn: state.agentsOn,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* ignore */
  }
}

export function priceOf(symbol: string): number {
  const { live } = useDesk.getState();
  return markOf(symbol, live);
}

export { markOf, START_BALANCE };
