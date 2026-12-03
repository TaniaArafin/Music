"use client";

import { Visualizer } from "./Visualizer";

// Small bars next to the song title in the player bar. Hidden on very small screens.
export function MiniVisualizer() {
  return (
    <div className="hidden h-8 w-16 shrink-0 sm:block">
      <Visualizer mode="bars" barCount={12} gap={2} label="Audio visualizer" className="block h-full w-full" />
    </div>
  );
}
