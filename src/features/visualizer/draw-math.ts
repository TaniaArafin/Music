// Pure drawing math for the visualizer. No DOM here, so it is easy to test.

export type VisualizerMode = "bars" | "wave";

export type BinRange = { start: number; end: number };

export type Point = { x: number; y: number };

export type Bar = { x: number; y: number; width: number; height: number };

// Largest backing-store size we allow for one side of the canvas, so a huge screen with a
// high devicePixelRatio doesn't allocate an enormous bitmap.
export const MAX_CANVAS_SIDE = 4096;

/**
 * Size the canvas bitmap for crisp drawing on high-DPI screens.
 * Returns the bitmap size in device pixels and the scale to apply to the 2D context.
 */
export function fitCanvas(cssWidth: number, cssHeight: number, devicePixelRatio: number) {
  const ratio = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? Math.min(devicePixelRatio, 3) : 1;
  const width = Math.max(0, Math.min(MAX_CANVAS_SIDE, Math.round(cssWidth * ratio)));
  const height = Math.max(0, Math.min(MAX_CANVAS_SIDE, Math.round(cssHeight * ratio)));
  const scale = cssWidth > 0 ? width / cssWidth : ratio;
  return { width, height, scale };
}

/**
 * Choose which FFT bins feed each bar. Bins are spread on a log scale (like hearing), so the
 * bass doesn't get squeezed into one bar and the quiet top octave doesn't fill half the
 * display. Every range has at least one bin, ranges never overlap and they go up in order.
 *
 * @param binCount   analyser.frequencyBinCount
 * @param barCount   number of bars to draw
 * @param usableFraction fraction of the spectrum to show (the top is mostly empty in music)
 */
export function pickBins(binCount: number, barCount: number, usableFraction = 0.7): BinRange[] {
  const bins = Math.max(0, Math.floor(binCount));
  const bars = Math.max(0, Math.floor(barCount));
  if (bins === 0 || bars === 0) return [];

  // Skip bin 0 (DC offset) when there is room for it.
  const first = bins > bars ? 1 : 0;
  const last = Math.max(first + 1, Math.min(bins, Math.round(bins * Math.min(1, Math.max(0.05, usableFraction)))));
  const available = last - first;
  const count = Math.min(bars, available);

  const ranges: BinRange[] = [];
  let start = first;
  for (let i = 0; i < count; i++) {
    const remainingBars = count - i;
    // Log-spaced target edge, then force at least one bin per bar and leave enough for the rest.
    const logEdge = first + Math.round(Math.pow(available, (i + 1) / count));
    const minEnd = start + 1;
    const maxEnd = last - (remainingBars - 1);
    const end = Math.min(maxEnd, Math.max(minEnd, logEdge));
    ranges.push({ start, end });
    start = end;
  }
  // Make the final range reach the end of the usable spectrum.
  if (ranges.length > 0) ranges[ranges.length - 1].end = last;
  return ranges;
}

/** Average byte level (0-255) of each range, normalised to 0..1. */
export function levelsFromFrequencies(data: ArrayLike<number>, ranges: BinRange[]): number[] {
  return ranges.map(({ start, end }) => {
    let sum = 0;
    let n = 0;
    for (let i = start; i < end && i < data.length; i++) {
      sum += data[i];
      n++;
    }
    return n === 0 ? 0 : Math.min(1, Math.max(0, sum / n / 255));
  });
}

/**
 * Turn levels (0..1) into bar heights in pixels. Every bar keeps `minHeight` so silence still
 * shows a gentle baseline. A small curve (gamma) lifts quiet detail without clipping loud bars.
 */
export function barHeights(levels: number[], maxHeight: number, minHeight = 2, gamma = 0.8): number[] {
  const max = Math.max(0, maxHeight);
  const min = Math.min(Math.max(0, minHeight), max);
  return levels.map((level) => {
    const clamped = Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0;
    return min + Math.pow(clamped, gamma) * (max - min);
  });
}

/**
 * Lay out `heights.length` bars across `width`, bottom-aligned in a box of `height`.
 * The gap shrinks automatically when bars would be thinner than 1px.
 */
export function layoutBars(heights: number[], width: number, height: number, gap = 2): Bar[] {
  const count = heights.length;
  if (count === 0 || width <= 0) return [];
  let g = Math.max(0, gap);
  if ((width - g * (count - 1)) / count < 1) g = 0;
  const barWidth = Math.max(0, (width - g * (count - 1)) / count);
  return heights.map((h, i) => {
    const barHeight = Math.min(height, Math.max(0, h));
    return { x: i * (barWidth + g), y: height - barHeight, width: barWidth, height: barHeight };
  });
}

/**
 * Points for the waveform line. Time-domain bytes are centred on 128 (silence), so 128 maps
 * to the vertical middle. `maxPoints` keeps the path cheap on wide canvases.
 */
export function wavePoints(data: ArrayLike<number>, width: number, height: number, maxPoints = 512): Point[] {
  const n = data.length;
  if (n === 0 || width <= 0) return [];
  const count = Math.max(2, Math.min(n, Math.floor(maxPoints)));
  const mid = height / 2;
  const points: Point[] = [];
  for (let i = 0; i < count; i++) {
    const index = Math.round((i / (count - 1)) * (n - 1));
    const v = (data[index] - 128) / 128; // -1..1
    const clamped = Math.min(1, Math.max(-1, v));
    points.push({ x: (i / (count - 1)) * width, y: mid - clamped * mid });
  }
  return points;
}

/** Bars for the idle state (paused or no analyser yet): a soft, deterministic skyline. */
export function idleLevels(count: number): number[] {
  return Array.from({ length: Math.max(0, count) }, (_, i) => 0.12 + 0.1 * Math.abs(Math.sin(i * 1.7)));
}
