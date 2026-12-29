import { useEffect, useRef } from "react";
import type { Candle } from "@/lib/desk/engine";

export type ChartLevel = {
  id: string;
  price: number;
  label: string;
  tone: "up" | "down" | "fg" | "muted";
  hit?: boolean;
};

type PriceChartProps = {
  candles: Candle[];
  supertrend: number[];
  direction: number[];
  levels: ChartLevel[];
  digits: number;
  mode: "ha" | "ohlc";
};

type Palette = {
  fg: string;
  muted: string;
  subtle: string;
  line: string;
  up: string;
  down: string;
  surface: string;
  bg: string;
};

function palette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const pick = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return {
    fg: pick("--color-fg", "#e7e9ec"),
    muted: pick("--color-muted", "#a7b0ba"),
    subtle: pick("--color-subtle", "#707a86"),
    line: pick("--color-line", "#2a313a"),
    up: pick("--color-up", "#3c9a72"),
    down: pick("--color-down", "#d16156"),
    surface: pick("--color-surface", "#12161b"),
    bg: pick("--color-bg", "#0b0d10"),
  };
}

function toneColor(colors: Palette, tone: ChartLevel["tone"]): string {
  if (tone === "up") return colors.up;
  if (tone === "down") return colors.down;
  if (tone === "muted") return colors.muted;
  return colors.fg;
}

export function PriceChart({ candles, supertrend, direction, levels, digits, mode }: PriceChartProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const hoverRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const draw = () => {
      const width = wrap.clientWidth;
      const height = wrap.clientHeight;
      if (width < 8 || height < 8) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const colors = palette();
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, width, height);
      if (candles.length < 2) return;

      const padL = 8;
      const rail = width < 520 ? 84 : width < 900 ? 118 : 146;
      const padR = rail + 8;
      const padT = 14;
      const padB = 22;
      const plotW = Math.max(24, width - padL - padR);
      const plotH = Math.max(24, height - padT - padB);
      let min = Infinity;
      let max = -Infinity;
      for (const bar of candles) {
        min = Math.min(min, bar.l);
        max = Math.max(max, bar.h);
      }
      for (const level of levels) {
        min = Math.min(min, level.price);
        max = Math.max(max, level.price);
      }
      if (!Number.isFinite(min) || !Number.isFinite(max) || min === max) {
        min -= 1;
        max += 1;
      }
      const span = max - min;
      min -= span * 0.08;
      max += span * 0.1;
      const yOf = (price: number) => padT + ((max - price) / (max - min)) * plotH;
      const slot = plotW / candles.length;

      ctx.fillStyle = colors.surface;
      ctx.fillRect(padL + plotW, 0, width - padL - plotW, height);
      ctx.strokeStyle = colors.line;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL + plotW + 0.5, padT);
      ctx.lineTo(padL + plotW + 0.5, padT + plotH);
      ctx.stroke();

      for (let i = 0; i < 4; i++) {
        const y = padT + (plotH * i) / 3;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + plotW, y);
        ctx.stroke();
      }

      const bodyW = Math.max(2, Math.min(9, slot * 0.62));
      candles.forEach((bar, i) => {
        const x = padL + slot * i + slot / 2;
        const up = bar.c >= bar.o;
        ctx.strokeStyle = up ? colors.up : colors.down;
        ctx.fillStyle = up ? colors.up : colors.down;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, yOf(bar.h));
        ctx.lineTo(x, yOf(bar.l));
        ctx.stroke();
        const y1 = yOf(Math.max(bar.o, bar.c));
        const y2 = yOf(Math.min(bar.o, bar.c));
        const h = Math.max(1.2, y2 - y1);
        ctx.globalAlpha = mode === "ha" ? 0.95 : up ? 0.92 : 0.55;
        ctx.fillRect(x - bodyW / 2, y1, bodyW, h);
        ctx.globalAlpha = 1;
        if (mode === "ohlc" && !up) {
          ctx.strokeRect(x - bodyW / 2 + 0.5, y1 + 0.5, bodyW - 1, h - 1);
        }
      });

      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      for (let i = 1; i < candles.length; i++) {
        const value = supertrend[i];
        const prev = supertrend[i - 1];
        const dir = direction[i];
        if (value === undefined || prev === undefined || !Number.isFinite(value) || !Number.isFinite(prev) || !dir) continue;
        ctx.beginPath();
        ctx.moveTo(padL + slot * (i - 1) + slot / 2, yOf(prev));
        ctx.lineTo(padL + slot * i + slot / 2, yOf(value));
        ctx.strokeStyle = dir === 1 ? colors.up : colors.down;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      const hover = hoverRef.current;
      if (hover !== null && candles[hover]) {
        const x = padL + slot * hover + slot / 2;
        ctx.strokeStyle = colors.subtle;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, padT + plotH);
        ctx.stroke();
        ctx.setLineDash([]);
        const bar = candles[hover];
        const stamp = new Date(bar.t);
        const tip = `${String(stamp.getUTCDate()).padStart(2, "0")} ${stamp.getUTCHours().toString().padStart(2, "0")}:${stamp.getUTCMinutes().toString().padStart(2, "0")}  ${bar.c.toFixed(digits)}`;
        ctx.font = '500 11px "IBM Plex Mono", ui-monospace, monospace';
        const tipW = ctx.measureText(tip).width + 10;
        const tipX = Math.min(Math.max(padL, x - tipW / 2), padL + plotW - tipW);
        ctx.fillStyle = colors.surface;
        ctx.fillRect(tipX, 2, tipW, 16);
        ctx.fillStyle = colors.fg;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(tip, tipX + 5, 10);
      }

      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1;
      for (const level of levels) {
        const y = yOf(level.price);
        ctx.strokeStyle = toneColor(colors, level.tone);
        ctx.globalAlpha = level.hit ? 0.4 : 0.75;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + plotW, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.setLineDash([]);

      ctx.font = '500 11px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textBaseline = "middle";
      const px = (level: ChartLevel) => level.price.toFixed(digits);
      const tags = levels.map((level) => {
        const narrow = width < 520;
        let text = `${level.label} ${px(level)}`;
        if (level.id === "entry") text = `Entry ${px(level)}`;
        else if (level.id === "stop") text = `Stop ${px(level)}`;
        else if (level.id.startsWith("tp")) text = `${level.id.toUpperCase()} ${px(level)}`;
        else if (level.id === "st") text = narrow ? `ST ${px(level)}` : level.tone === "up" ? `ST support ${px(level)}` : `ST resist ${px(level)}`;
        else if (level.id === "low") text = narrow ? `Low ${px(level)}` : `Support low ${px(level)}`;
        if (ctx.measureText(text).width > rail - 16) {
          if (level.id === "st") text = `ST ${px(level)}`;
          else if (level.id === "low") text = `Low ${px(level)}`;
        }
        return { ...level, y: yOf(level.price), text };
      });
      tags.sort((a, b) => a.y - b.y);
      const boxH = 18;
      for (let i = 1; i < tags.length; i++) {
        const prev = tags[i - 1];
        const tag = tags[i];
        if (!prev || !tag) continue;
        if (tag.y < prev.y + boxH + 2) tag.y = prev.y + boxH + 2;
      }
      const lastTag = tags[tags.length - 1];
      if (lastTag && lastTag.y > padT + plotH - 2) {
        const shift = lastTag.y - (padT + plotH - 2);
        for (const tag of tags) tag.y -= shift;
      }
      const firstTag = tags[0];
      if (firstTag && firstTag.y < padT + 2) {
        const shift = padT + 2 - firstTag.y;
        for (const tag of tags) tag.y += shift;
      }

      const railX = padL + plotW + 8;
      const labelW = rail - 14;
      for (const tag of tags) {
        const color = toneColor(colors, tag.tone);
        const y = Math.max(padT + 8, Math.min(tag.y, padT + plotH - 8));
        const price = tag.price.toFixed(digits);
        const name = tag.text.replace(price, "").trim();
        ctx.globalAlpha = tag.hit ? 0.7 : 1;
        ctx.fillStyle = color;
        ctx.textAlign = "left";
        ctx.fillText(name, railX, y);
        ctx.textAlign = "right";
        const priceX = railX + labelW - (tag.hit ? 12 : 0);
        ctx.fillText(price, priceX, y);
        ctx.globalAlpha = 1;
        if (tag.hit) {
          const markX = priceX + 9;
          ctx.beginPath();
          ctx.moveTo(markX - 5, y);
          ctx.lineTo(markX - 2, y + 3);
          ctx.lineTo(markX + 3, y - 3);
          ctx.strokeStyle = colors.up;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }

      const last = candles[candles.length - 1];
      if (last) {
        const y = Math.max(padT + 8, Math.min(yOf(last.c), padT + plotH - 8));
        if (!tags.some((tag) => Math.abs(tag.y - y) < 16)) {
          const label = last.c.toFixed(digits);
          const box = ctx.measureText(label).width + 10;
          ctx.fillStyle = last.c >= last.o ? colors.up : colors.down;
          ctx.fillRect(width - box - 4, y - 8, box, 16);
          ctx.fillStyle = colors.bg;
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText(label, width - box, y);
        }
      }

      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = colors.muted;
      const first = candles[0];
      const end = candles[candles.length - 1];
      const spanMs = first && end ? end.t - first.t : 0;
      const showDay = spanMs > 18 * 60 * 60 * 1000;
      const step = Math.max(1, Math.floor(candles.length / 4));
      for (let i = 0; i < candles.length; i += step) {
        const bar = candles[i];
        if (!bar) continue;
        const x = padL + slot * i;
        const d = new Date(bar.t);
        const hh = `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
        const label = showDay ? `${d.getUTCDate()} ${hh}` : hh;
        ctx.fillText(label, x, height - 6);
      }
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(wrap);
    const node = wrap;
    const move = (event: PointerEvent) => {
      const rect = node.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const rail = rect.width < 520 ? 84 : rect.width < 900 ? 118 : 146;
      const plotW = rect.width - 8 - (rail + 8);
      const index = Math.floor(((x - 8) / Math.max(plotW, 1)) * candles.length);
      hoverRef.current = index >= 0 && index < candles.length ? index : null;
      draw();
    };
    const leave = () => {
      hoverRef.current = null;
      draw();
    };
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerleave", leave);
    return () => {
      observer.disconnect();
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerleave", leave);
    };
  }, [candles, supertrend, direction, levels, digits, mode]);

  const last = candles[candles.length - 1];
  const summary = last
    ? `${mode === "ha" ? "Heikin-Ashi" : "Candles"}. Last ${last.c.toFixed(digits)}. ${levels.map((level) => `${level.label} ${level.price.toFixed(digits)}${level.hit ? " hit" : ""}`).join(", ")}`
    : "Chart";

  return (
    <div ref={wrapRef} className="chart-frame relative min-h-0 flex-1">
      <canvas ref={ref} role="img" aria-label={summary} className="block h-full w-full" />
    </div>
  );
}
