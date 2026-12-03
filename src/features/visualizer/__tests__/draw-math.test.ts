import { describe, expect, it } from "vitest";
import {
  barHeights,
  fitCanvas,
  idleLevels,
  layoutBars,
  levelsFromFrequencies,
  MAX_CANVAS_SIDE,
  pickBins,
  wavePoints,
} from "../draw-math";

describe("fitCanvas", () => {
  it("scales the bitmap by devicePixelRatio", () => {
    expect(fitCanvas(64, 32, 2)).toEqual({ width: 128, height: 64, scale: 2 });
  });

  it("falls back to 1 for a missing or invalid ratio", () => {
    expect(fitCanvas(100, 50, 0)).toEqual({ width: 100, height: 50, scale: 1 });
    expect(fitCanvas(100, 50, Number.NaN)).toEqual({ width: 100, height: 50, scale: 1 });
  });

  it("caps very large bitmaps", () => {
    const { width, height } = fitCanvas(5000, 3000, 3);
    expect(width).toBe(MAX_CANVAS_SIDE);
    expect(height).toBe(MAX_CANVAS_SIDE);
  });

  it("handles a zero-size canvas", () => {
    expect(fitCanvas(0, 0, 2)).toEqual({ width: 0, height: 0, scale: 2 });
  });
});

describe("pickBins", () => {
  it("returns one range per bar, in order, without gaps or overlaps", () => {
    const ranges = pickBins(1024, 48);
    expect(ranges).toHaveLength(48);
    for (let i = 0; i < ranges.length; i++) {
      expect(ranges[i].end).toBeGreaterThan(ranges[i].start);
      if (i > 0) expect(ranges[i].start).toBe(ranges[i - 1].end);
    }
  });

  it("skips the DC bin and the empty top of the spectrum", () => {
    const ranges = pickBins(1024, 32, 0.7);
    expect(ranges[0].start).toBe(1);
    expect(ranges.at(-1)?.end).toBe(Math.round(1024 * 0.7));
  });

  it("gives low frequencies narrower ranges than high ones (log scale)", () => {
    const ranges = pickBins(1024, 24);
    const first = ranges[0].end - ranges[0].start;
    const last = ranges.at(-1)!.end - ranges.at(-1)!.start;
    expect(last).toBeGreaterThan(first * 5);
  });

  it("never asks for more bars than there are bins", () => {
    const ranges = pickBins(8, 20, 1);
    expect(ranges.length).toBeLessThanOrEqual(8);
    expect(ranges.every((r) => r.end - r.start >= 1)).toBe(true);
  });

  it("returns nothing for empty input", () => {
    expect(pickBins(0, 10)).toEqual([]);
    expect(pickBins(1024, 0)).toEqual([]);
  });
});

describe("levelsFromFrequencies", () => {
  it("averages each range and normalises to 0..1", () => {
    const data = Uint8Array.from([0, 255, 255, 0, 51]);
    expect(levelsFromFrequencies(data, [{ start: 1, end: 3 }, { start: 3, end: 5 }])).toEqual([1, 51 / 2 / 255]);
  });

  it("treats ranges outside the data as silent", () => {
    expect(levelsFromFrequencies(Uint8Array.from([10]), [{ start: 5, end: 8 }])).toEqual([0]);
  });
});

describe("barHeights", () => {
  it("maps silence to the minimum and full level to the max height", () => {
    expect(barHeights([0, 1], 100, 4)).toEqual([4, 100]);
  });

  it("is monotonic and stays within bounds", () => {
    const heights = barHeights([0, 0.1, 0.4, 0.8, 1, 2, -1, Number.NaN], 50, 2);
    expect(heights.slice(0, 5)).toEqual([...heights.slice(0, 5)].sort((a, b) => a - b));
    for (const h of heights) {
      expect(h).toBeGreaterThanOrEqual(2);
      expect(h).toBeLessThanOrEqual(50);
    }
  });

  it("lifts quiet levels with the gamma curve", () => {
    expect(barHeights([0.25], 100, 0)[0]).toBeGreaterThan(25);
  });
});

describe("layoutBars", () => {
  it("fills the width with bottom-aligned bars and gaps", () => {
    const bars = layoutBars([10, 20, 30], 64, 32, 2);
    expect(bars).toHaveLength(3);
    expect(bars[0].x).toBe(0);
    const last = bars[2];
    expect(last.x + last.width).toBeCloseTo(64);
    expect(bars[1].y + bars[1].height).toBe(32);
    expect(bars[1].x - (bars[0].x + bars[0].width)).toBeCloseTo(2);
  });

  it("drops the gap when bars would be thinner than a pixel", () => {
    const bars = layoutBars(new Array(50).fill(5), 60, 10, 2);
    expect(bars[1].x).toBeCloseTo(bars[0].width);
  });

  it("clamps heights to the box", () => {
    expect(layoutBars([500], 10, 32)[0]).toMatchObject({ y: 0, height: 32 });
  });
});

describe("wavePoints", () => {
  it("maps 128 (silence) to the middle and the extremes to the edges", () => {
    const points = wavePoints(Uint8Array.from([128, 0, 255, 128]), 300, 100);
    expect(points.map((p) => p.x)).toEqual([0, 100, 200, 300]);
    expect(points[0].y).toBe(50);
    expect(points[1].y).toBe(100);
    expect(points[2].y).toBeCloseTo(0.39, 1);
    expect(points[3].y).toBe(50);
  });

  it("downsamples long buffers to maxPoints spanning the full width", () => {
    const points = wavePoints(new Uint8Array(2048).fill(128), 640, 80, 256);
    expect(points).toHaveLength(256);
    expect(points[0].x).toBe(0);
    expect(points.at(-1)?.x).toBe(640);
  });

  it("returns nothing for empty data or no width", () => {
    expect(wavePoints(new Uint8Array(0), 100, 10)).toEqual([]);
    expect(wavePoints(Uint8Array.from([128, 128]), 0, 10)).toEqual([]);
  });
});

describe("idleLevels", () => {
  it("is deterministic and low", () => {
    const levels = idleLevels(12);
    expect(levels).toEqual(idleLevels(12));
    expect(Math.max(...levels)).toBeLessThan(0.3);
  });
});
