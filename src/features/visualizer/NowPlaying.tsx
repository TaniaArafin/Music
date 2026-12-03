"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { CoverImage } from "@/features/catalog/components/CoverImage";
import { Skeleton } from "@/components/ui/Skeleton";
import { selectCurrentTrack, usePlayerStore } from "@/features/player/store";
import type { VisualizerMode } from "./draw-math";
import { Visualizer } from "./Visualizer";

const MODES: { value: VisualizerMode; label: string }[] = [
  { value: "bars", label: "Bars" },
  { value: "wave", label: "Wave" },
];

// The saved queue is restored after the first render, so wait for it before showing "nothing playing".
function useHydrated() {
  return useSyncExternalStore(
    (callback) => usePlayerStore.persist.onFinishHydration(callback),
    () => usePlayerStore.persist.hasHydrated(),
    () => false,
  );
}

export function NowPlaying() {
  const hydrated = useHydrated();
  const track = usePlayerStore(selectCurrentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const [mode, setMode] = useState<VisualizerMode>("bars");

  if (!hydrated && !track) {
    return (
      <div className="rounded-3xl bg-white p-6 shadow-sm md:p-10" aria-busy="true">
        <span className="sr-only">Loading the player</span>
        <div className="flex flex-col items-center gap-6 md:flex-row">
          <Skeleton className="h-64 w-64" />
          <div className="w-full flex-1 space-y-3">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-5 w-1/3" />
          </div>
        </div>
      </div>
    );
  }

  if (!track) {
    return (
      <div className="rounded-3xl bg-white p-10 text-center shadow-sm ring-1 ring-eggplant-100">
        <h2 className="font-serif text-2xl font-semibold text-eggplant-950">Nothing is playing yet</h2>
        <p className="mt-2 text-eggplant-700">Pick a song and the visualizer will dance along with it.</p>
        <Link
          href="/browse"
          className="mt-6 inline-flex rounded-full bg-blossom-600 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-blossom-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blossom-300"
        >
          Browse music
        </Link>
      </div>
    );
  }

  return (
    <section aria-labelledby="now-playing-title" className="overflow-hidden rounded-3xl bg-eggplant-950 text-white shadow-xl">
      <div className="flex flex-col items-center gap-8 p-6 md:flex-row md:items-end md:p-10">
        <CoverImage src={track.coverUrl} alt={`Cover of ${track.title}`} size={288} className="h-56 w-56 max-w-full rounded-2xl shadow-2xl md:h-72 md:w-72" />
        <div className="min-w-0 flex-1 text-center md:text-left">
          <p className="text-sm font-medium uppercase tracking-widest text-blossom-300">{isPlaying ? "Now playing" : "Paused"}</p>
          <h2 id="now-playing-title" className="mt-2 font-serif text-3xl font-bold break-words md:text-5xl">
            {track.title}
          </h2>
          {track.artistId && track.source === "JAMENDO" ? (
            <Link href={`/artist/${track.artistId}`} className="mt-2 inline-block text-lg text-eggplant-200 hover:text-blossom-300">
              {track.artistName}
            </Link>
          ) : (
            <p className="mt-2 text-lg text-eggplant-200">{track.artistName}</p>
          )}
          {track.albumName && <p className="mt-1 text-sm text-eggplant-300">{track.albumName}</p>}

          <div role="group" aria-label="Visualizer style" className="mt-6 inline-flex rounded-full bg-white/10 p-1">
            {MODES.map((m) => (
              <button
                key={m.value}
                type="button"
                aria-pressed={mode === m.value}
                onClick={() => setMode(m.value)}
                className={`rounded-full px-5 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blossom-300 ${
                  mode === m.value ? "bg-blossom-600 text-white" : "text-eggplant-100 hover:bg-white/10"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="px-6 pb-6 md:px-10 md:pb-10">
        <Visualizer
          mode={mode}
          barCount={64}
          gap={3}
          lineWidth={3}
          label={`Audio visualizer for ${track.title}`}
          className="block h-48 w-full md:h-64"
        />
      </div>
    </section>
  );
}
