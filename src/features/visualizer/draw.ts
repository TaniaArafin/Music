// Canvas drawing. The math lives in draw-math.ts; this file only paints.
import { barHeights, layoutBars, levelsFromFrequencies, wavePoints, type BinRange } from "./draw-math";

export type Palette = { light: string; mid: string; deep: string };

const FALLBACK: Palette = { light: "#e8b4bc", mid: "#dc909d", deep: "#c76d93" };

/** Read the blossom and viola colours from the CSS variables in globals.css. */
export function readPalette(element: Element): Palette {
  const style = getComputedStyle(element);
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return {
    light: read("--color-blossom-300", FALLBACK.light),
    mid: read("--color-blossom-400", FALLBACK.mid),
    deep: read("--color-viola-500", FALLBACK.deep),
  };
}

export function clear(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.clearRect(0, 0, width, height);
}

export function paintBars(
  ctx: CanvasRenderingContext2D,
  levels: number[],
  width: number,
  height: number,
  palette: Palette,
  gap: number,
) {
  const minHeight = Math.max(1, height * 0.06);
  const bars = layoutBars(barHeights(levels, height, minHeight), width, height, gap);
  const gradient = ctx.createLinearGradient(0, height, 0, 0);
  gradient.addColorStop(0, palette.deep);
  gradient.addColorStop(0.6, palette.mid);
  gradient.addColorStop(1, palette.light);
  ctx.fillStyle = gradient;
  const radius = Math.min(3, bars[0]?.width ?? 0) / 2;
  for (const bar of bars) {
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") ctx.roundRect(bar.x, bar.y, bar.width, bar.height, [radius, radius, 0, 0]);
    else ctx.rect(bar.x, bar.y, bar.width, bar.height);
    ctx.fill();
  }
}

export function paintFrequencyBars(
  ctx: CanvasRenderingContext2D,
  data: Uint8Array,
  ranges: BinRange[],
  width: number,
  height: number,
  palette: Palette,
  gap: number,
) {
  paintBars(ctx, levelsFromFrequencies(data, ranges), width, height, palette, gap);
}

export function paintWave(
  ctx: CanvasRenderingContext2D,
  data: ArrayLike<number> | null,
  width: number,
  height: number,
  palette: Palette,
  lineWidth: number,
) {
  const points = data ? wavePoints(data, width, height) : [{ x: 0, y: height / 2 }, { x: width, y: height / 2 }];
  if (points.length < 2) return;
  const gradient = ctx.createLinearGradient(0, 0, width, 0);
  gradient.addColorStop(0, palette.mid);
  gradient.addColorStop(1, palette.deep);
  ctx.strokeStyle = gradient;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.stroke();
}
