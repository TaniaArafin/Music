"use client";

import { usePlayerStore } from "@/features/player/store";
import { PlayIcon } from "@/features/player/icons";
import { buttonClass } from "@/components/ui/Button";
import type { TrackDTO } from "../types";

export function PlayAllButton({ tracks, label = "Play all" }: { tracks: TrackDTO[]; label?: string }) {
  const locked = usePlayerStore((s) => s.controlledBy !== null);
  return (
    <button
      type="button"
      disabled={tracks.length === 0 || locked}
      onClick={() => usePlayerStore.getState().playQueue(tracks, 0)}
      className={buttonClass("primary", "px-8")}
    >
      <PlayIcon /> {label}
    </button>
  );
}
