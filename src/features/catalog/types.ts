import { z } from "zod";

// The one track shape the whole app uses, for Jamendo tracks and uploads alike.
export type TrackDTO = {
  /** Stable key: `j_<jamendoId>` for Jamendo tracks, the Track row id for uploads. */
  id: string;
  source: "JAMENDO" | "UPLOAD";
  externalId: string | null;
  title: string;
  artistName: string;
  artistId: string | null;
  albumName: string | null;
  albumId: string | null;
  durationSec: number;
  audioUrl: string;
  coverUrl: string | null;
};

export type AlbumDTO = {
  id: string;
  name: string;
  artistName: string;
  artistId: string;
  coverUrl: string | null;
  releaseDate: string | null;
};

export type ArtistDTO = {
  id: string;
  name: string;
  imageUrl: string | null;
};

// What the client sends to Server Actions to point at a track. The server looks the
// track up itself, so a client can never inject its own audio URL or title.
export const trackRefSchema = z.discriminatedUnion("source", [
  z.object({ source: z.literal("JAMENDO"), externalId: z.string().regex(/^\d+$/) }),
  z.object({ source: z.literal("UPLOAD"), id: z.string().min(1).max(64) }),
]);

export type TrackRef = z.infer<typeof trackRefSchema>;

export function toTrackRef(track: TrackDTO): TrackRef {
  return track.source === "JAMENDO"
    ? { source: "JAMENDO", externalId: track.externalId ?? track.id.replace(/^j_/, "") }
    : { source: "UPLOAD", id: track.id };
}

export function formatDuration(totalSec: number): string {
  if (!Number.isFinite(totalSec) || totalSec < 0) return "0:00";
  const sec = Math.floor(totalSec);
  const minutes = Math.floor(sec / 60);
  const seconds = String(sec % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}
