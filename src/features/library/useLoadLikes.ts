"use client";

import { useEffect } from "react";
import type { TrackDTO } from "@/features/catalog/types";
import { getLikedTrackIds } from "./likes";
import { useLikesStore } from "./likes-store";

/**
 * Asks the server which of these tracks the user likes, for lists on pages that don't
 * pass liked state in (browse, search, album, artist). Pass `skip` when the page did.
 */
export function useLoadLikes(tracks: TrackDTO[], skip: boolean) {
  // A string key, so a new array with the same tracks doesn't trigger another request.
  const key = tracks.map((t) => t.id).join(",");

  useEffect(() => {
    if (skip || key === "") return;
    let cancelled = false;
    const ids = key.split(",");
    getLikedTrackIds(ids)
      .then((result) => {
        if (!cancelled && result.ok) useLikesStore.getState().load(ids, result.data.likedIds, result.data.signedIn);
      })
      .catch(() => {
        // Liked state is a nice-to-have here; the buttons still work without it.
      });
    return () => {
      cancelled = true;
    };
  }, [key, skip]);
}
