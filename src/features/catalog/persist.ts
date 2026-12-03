import "server-only";
import { db } from "@/lib/db";
import type { Track } from "@/generated/prisma/client";
import { getTrack } from "./jamendo";
import type { TrackDTO, TrackRef } from "./types";

/**
 * Makes sure a track exists in our database and returns its row id.
 * Jamendo tracks are looked up on Jamendo by id, so the data always comes from the source.
 * Returns null when the track can't be found.
 */
export async function ensureTrack(ref: TrackRef): Promise<string | null> {
  if (ref.source === "UPLOAD") {
    const row = await db.track.findUnique({ where: { id: ref.id }, select: { id: true } });
    return row?.id ?? null;
  }

  const existing = await db.track.findUnique({
    where: { source_externalId: { source: "JAMENDO", externalId: ref.externalId } },
    select: { id: true },
  });
  if (existing) return existing.id;

  const track = await getTrack(ref.externalId);
  if (!track) return null;

  const row = await db.track.upsert({
    where: { source_externalId: { source: "JAMENDO", externalId: ref.externalId } },
    update: {},
    create: {
      source: "JAMENDO",
      externalId: ref.externalId,
      title: track.title,
      artistName: track.artistName,
      artistId: track.artistId,
      albumName: track.albumName,
      albumId: track.albumId,
      durationSec: track.durationSec,
      audioUrl: track.audioUrl,
      coverUrl: track.coverUrl,
    },
    select: { id: true },
  });
  return row.id;
}

/** Converts a Track row into the shared TrackDTO shape. */
export function trackFromRow(row: Track): TrackDTO {
  return {
    id: row.source === "JAMENDO" && row.externalId ? `j_${row.externalId}` : row.id,
    source: row.source,
    externalId: row.externalId,
    title: row.title,
    artistName: row.artistName,
    artistId: row.artistId,
    albumName: row.albumName,
    albumId: row.albumId,
    durationSec: row.durationSec,
    audioUrl: row.audioUrl,
    coverUrl: row.coverUrl,
  };
}
