"use client";

import { useEffect, useRef, useState } from "react";
import { usePlayerStore } from "@/features/player/store";
import { AddToPlaylistPanel } from "@/features/library/components/AddToPlaylistPanel";
import type { TrackDTO } from "../types";

// The "..." menu on every track row.
export function TrackMenu({ track }: { track: TrackDTO }) {
  const [open, setOpen] = useState(false);
  // The menu swaps its content for the playlist picker instead of opening a nested flyout.
  const [view, setView] = useState<"main" | "playlists">("main");
  const ref = useRef<HTMLDivElement>(null);
  const { addToQueue, playNext } = usePlayerStore.getState();

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const item = "block w-full px-4 py-2 text-left text-sm text-eggplant-800 hover:bg-eggplant-50";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setView("main");
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`More options for ${track.title}`}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-eggplant-700 hover:bg-eggplant-100 hover:text-eggplant-700"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-1 w-56 overflow-hidden rounded-xl bg-white py-1 shadow-xl ring-1 ring-eggplant-100">
          {view === "playlists" ? (
            <AddToPlaylistPanel track={track} onBack={() => setView("main")} onDone={() => setOpen(false)} />
          ) : (
            <>
              <button type="button" role="menuitem" className={item} onClick={() => { playNext(track); setOpen(false); }}>
                Play next
              </button>
              <button type="button" role="menuitem" className={item} onClick={() => { addToQueue(track); setOpen(false); }}>
                Add to queue
              </button>
              <button type="button" role="menuitem" className={item} onClick={() => setView("playlists")}>
                Add to playlist ›
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
