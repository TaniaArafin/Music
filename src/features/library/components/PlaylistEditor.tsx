"use client";

import { useOptimistic, useTransition } from "react";
import { TrackList } from "@/features/catalog/components/TrackList";
import { moveItem } from "../reorder";
import { removeFromPlaylist, reorderPlaylist } from "../playlists";
import type { PlaylistEntry } from "../queries";
import { notify } from "../notify";

type Props = { playlistId: string; entries: PlaylistEntry[]; likedIds?: string[] };

type Change = { type: "move"; from: number; to: number } | { type: "remove"; entryId: string };

function applyChange(entries: PlaylistEntry[], change: Change): PlaylistEntry[] {
  return change.type === "move" ? moveItem(entries, change.from, change.to) : entries.filter((e) => e.entryId !== change.entryId);
}

const iconButton =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-eggplant-700 hover:bg-eggplant-100 hover:text-eggplant-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blossom-400 disabled:pointer-events-none disabled:opacity-30";

/** The owner's view of a playlist: the usual track list plus Move up, Move down and Remove on every row. */
export function PlaylistEditor({ playlistId, entries, likedIds }: Props) {
  // Edits show at once; when the action finishes, refresh() brings the saved order back as props.
  const [shown, change] = useOptimistic(entries, applyChange);
  const [, startTransition] = useTransition();

  function move(from: number, to: number) {
    const next = moveItem(shown, from, to);
    startTransition(async () => {
      change({ type: "move", from, to });
      const result = await reorderPlaylist(playlistId, next.map((e) => e.entryId));
      if (!result.ok) notify(result.error);
    });
  }

  function remove(entry: PlaylistEntry) {
    startTransition(async () => {
      change({ type: "remove", entryId: entry.entryId });
      const result = await removeFromPlaylist(playlistId, entry.entryId);
      notify(result.ok ? `Removed “${entry.track.title}”` : result.error);
    });
  }

  return (
    <TrackList
      tracks={shown.map((e) => e.track)}
      likedIds={likedIds}
      emptyMessage="This playlist is empty. Add songs from any “…” menu."
      rowActions={(track, index) => (
        <div className="flex items-center">
          <button type="button" className={iconButton} disabled={index === 0} onClick={() => move(index, index - 1)} aria-label={`Move ${track.title} up`}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 15l6-6 6 6" />
            </svg>
          </button>
          <button
            type="button"
            className={iconButton}
            disabled={index === shown.length - 1}
            onClick={() => move(index, index + 1)}
            aria-label={`Move ${track.title} down`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
          <button type="button" className={iconButton} onClick={() => remove(shown[index])} aria-label={`Remove ${track.title} from this playlist`}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      )}
    />
  );
}
