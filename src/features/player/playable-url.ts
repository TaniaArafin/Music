import type { TrackDTO } from "@/features/catalog/types";

/** Jamendo audio goes through our same-origin proxy (see app/api/stream), so CORS never blocks it. */
export function playableUrl(track: TrackDTO): string {
  if (track.source === "JAMENDO" && track.externalId && /^\d+$/.test(track.externalId)) {
    return `/api/stream/${track.externalId}`;
  }
  return track.audioUrl;
}
