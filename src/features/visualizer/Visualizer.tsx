"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePlayerStore } from "@/features/player/store";
import { fitCanvas, idleLevels, pickBins, type VisualizerMode } from "./draw-math";
import { clear, paintBars, paintFrequencyBars, paintWave, readPalette } from "./draw";
import { useAnalyser, useDocumentVisible, usePrefersReducedMotion } from "./hooks";

type VisualizerProps = {
  mode: VisualizerMode;
  /** Number of bars in `bars` mode. */
  barCount?: number;
  /** Gap between bars, in CSS pixels. */
  gap?: number;
  /** Stroke width of the wave, in CSS pixels. */
  lineWidth?: number;
  label?: string;
  className?: string;
};

type Size = { width: number; height: number };

/** Shown instead of the animation when the user prefers reduced motion. */
function StaticVisualizer({ mode, barCount, label, className }: { mode: VisualizerMode; barCount: number; label: string; className: string }) {
  const gradientId = useId();
  const levels = idleLevels(barCount).map((l) => Math.min(1, l * 3.2));
  const slot = 100 / barCount;
  return (
    <svg
      role="img"
      aria-label={`${label} (animation is off because reduced motion is on)`}
      viewBox="0 0 100 40"
      preserveAspectRatio="none"
      className={className}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="var(--color-viola-500, #c76d93)" />
          <stop offset="100%" stopColor="var(--color-blossom-300, #e8b4bc)" />
        </linearGradient>
      </defs>
      {mode === "bars" ? (
        levels.map((level, i) => {
          const h = 4 + level * 34;
          return <rect key={i} x={i * slot + slot * 0.15} y={40 - h} width={slot * 0.7} height={h} rx={0.8} fill={`url(#${gradientId})`} />;
        })
      ) : (
        <path
          d="M0 20 C 10 6, 15 6, 25 20 S 40 34, 50 20 S 65 6, 75 20 S 90 34, 100 20"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}

export function Visualizer({ mode, barCount = 48, gap = 3, lineWidth = 2, label = "Audio visualizer", className = "" }: VisualizerProps) {
  const reducedMotion = usePrefersReducedMotion();
  const visible = useDocumentVisible();
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const analyser = useAnalyser(!reducedMotion);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });

  // Track the canvas's CSS size (and so re-fit the bitmap when it, or the zoom level, changes).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [reducedMotion]);

  const animate = isPlaying && visible && analyser !== null && size.width > 0 && size.height > 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.width === 0 || size.height === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width: pixelWidth, height: pixelHeight, scale } = fitCanvas(size.width, size.height, window.devicePixelRatio);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    const { width, height } = size;
    const palette = readPalette(canvas);

    if (!animate || !analyser) {
      // Paused, hidden or not routed yet: one calm still frame, no loop.
      clear(ctx, width, height);
      if (mode === "bars") paintBars(ctx, idleLevels(barCount), width, height, palette, gap);
      else paintWave(ctx, null, width, height, palette, lineWidth);
      return;
    }

    const frequencies = new Uint8Array(analyser.frequencyBinCount);
    const waveform = new Uint8Array(analyser.fftSize);
    const ranges = pickBins(analyser.frequencyBinCount, barCount);
    let frame = 0;
    const draw = () => {
      clear(ctx, width, height);
      if (mode === "bars") {
        analyser.getByteFrequencyData(frequencies);
        paintFrequencyBars(ctx, frequencies, ranges, width, height, palette, gap);
      } else {
        analyser.getByteTimeDomainData(waveform);
        paintWave(ctx, waveform, width, height, palette, lineWidth);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [animate, analyser, mode, size, barCount, gap, lineWidth]);

  if (reducedMotion) return <StaticVisualizer mode={mode} barCount={Math.min(barCount, 24)} label={label} className={className} />;

  return (
    <canvas ref={canvasRef} role="img" aria-label={`${label}, ${mode === "bars" ? "frequency bars" : "waveform"}`} className={className}>
      {label}
    </canvas>
  );
}
