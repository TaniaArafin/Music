"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { usePlayerStore, selectCurrentTrack } from "@/features/player/store";
import { PauseIcon, PlayIcon } from "@/features/player/icons";
import { formatDuration, type TrackDTO } from "../types";
import { CoverImage } from "./CoverImage";
import { TrackMenu } from "./TrackMenu";
import { LikeButton } from "@/features/library/components/LikeButton";
import { useLoadLikes } from "@/features/library/useLoadLikes";

type TrackListProps = {
  tracks: TrackDTO[];
  /** Show the album cover on each row (off on album pages, where every row has the same cover). */
  showCover?: boolean;
  emptyMessage?: string;
  /**
   * TrackDTO ids the signed-in user has liked, when the page already knows them.
   * Leave it out and the list asks the server itself.
   */
  likedIds?: string[];
  /** Extra controls per row (for example playlist editing). Only usable from Client Components. */
  rowActions?: (track: TrackDTO, index: number) => ReactNode;
};

export function TrackList({ tracks, showCover = true, emptyMessage = "No songs here yet.", likedIds, rowActions }: TrackListProps) {
  const current = usePlayerStore(selectCurrentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const locked = usePlayerStore((s) => s.controlledBy !== null);
  const { playQueue, toggle } = usePlayerStore.getState();
  useLoadLikes(tracks, likedIds !== undefined);

  if (tracks.length === 0) return <p className="py-8 text-center text-eggplant-700">{emptyMessage}</p>;

  return (
    <ol className="divide-y divide-eggplant-100 rounded-2xl bg-white shadow-sm ring-1 ring-eggplant-100">
      {tracks.map((track, index) => {
        const active = current?.id === track.id;
        const label = active && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`;
        return (
          <li key={track.id} className={`group flex items-center gap-3 px-3 py-2 md:px-4 ${active ? "bg-blossom-50" : "hover:bg-eggplant-50"}`}>
            <button
              type="button"
              disabled={locked}
              onClick={() => (active ? toggle() : playQueue(tracks, index))}
              aria-label={label}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-blossom-600 hover:bg-blossom-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blossom-400 disabled:opacity-40"
            >
              {active && isPlaying ? <PauseIcon /> : <PlayIcon />}
            </button>
            {showCover && <CoverImage src={track.coverUrl} alt="" size={44} className="rounded-md" />}
            <div className="min-w-0 flex-1">
              <p className={`truncate font-medium ${active ? "text-blossom-700" : "text-eggplant-950"}`}>{track.title}</p>
              <p className="truncate text-sm text-eggplant-700">
                {track.artistId && track.source === "JAMENDO" ? (
                  <Link href={`/artist/${track.artistId}`} className="hover:text-blossom-600 hover:underline">
                    {track.artistName}
                  </Link>
                ) : (
                  track.artistName
                )}
                {track.albumName && track.albumId && (
                  <>
                    {" · "}
                    <Link href={`/album/${track.albumId}`} className="hover:text-blossom-600 hover:underline">
                      {track.albumName}
                    </Link>
                  </>
                )}
              </p>
            </div>
            {rowActions?.(track, index)}
            <LikeButton track={track} initialLiked={likedIds?.includes(track.id)} />
            <span className="hidden text-sm tabular-nums text-eggplant-700 sm:inline">{formatDuration(track.durationSec)}</span>
            <TrackMenu track={track} />
          </li>
        );
      })}
    </ol>
  );
}
