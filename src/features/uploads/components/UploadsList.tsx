"use client";

import { useOptimistic, useTransition } from "react";
import { TrackList } from "@/features/catalog/components/TrackList";
import type { TrackDTO } from "@/features/catalog/types";
import { notify } from "@/features/library/notify";
import { deleteUpload } from "../actions";

/** The user's uploads, with a delete button on each row. */
export function UploadsList({ tracks, likedIds }: { tracks: TrackDTO[]; likedIds: string[] }) {
  const [shown, hide] = useOptimistic(tracks, (state, id: string) => state.filter((t) => t.id !== id));
  const [, startTransition] = useTransition();

  function remove(track: TrackDTO) {
    if (!window.confirm(`Delete “${track.title}”? It will also disappear from every playlist.`)) return;
    startTransition(async () => {
      hide(track.id);
      const result = await deleteUpload(track.id);
      notify(result.ok ? `Deleted “${track.title}”` : result.error);
    });
  }

  return (
    <TrackList
      tracks={shown}
      likedIds={likedIds}
      emptyMessage="You haven’t uploaded any songs yet."
      rowActions={(track) => (
        <button
          type="button"
          onClick={() => remove(track)}
          aria-label={`Delete ${track.title}`}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-eggplant-300 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3" />
          </svg>
        </button>
      )}
    />
  );
}
