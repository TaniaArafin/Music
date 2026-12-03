import "server-only";
import { db } from "@/lib/db";
import { trackFromRow } from "@/features/catalog/persist";
import type { TrackDTO } from "@/features/catalog/types";
import { dedupeByKey } from "./reorder";

// Read-only data for the library and playlist pages. Callers pass the id from auth(),
// never one from the client.

const RECENT_LIMIT = 20;

export type PlaylistCardData = { id: string; name: string; trackCount: number; coverUrl: string | null; isPublic: boolean };

/** The user's likes among the given Track rows, as TrackDTO ids (what TrackList expects). */
async function likedAmong(userId: string, rows: { id: string }[], dtos: TrackDTO[]): Promise<string[]> {
  if (rows.length === 0) return [];
  const likes = await db.like.findMany({
    where: { userId, trackId: { in: rows.map((r) => r.id) } },
    select: { trackId: true },
  });
  const liked = new Set(likes.map((l) => l.trackId));
  return rows.flatMap((row, i) => (liked.has(row.id) ? [dtos[i].id] : []));
}

export async function getLibrary(userId: string) {
  const [likeRows, playlistRows, historyRows, uploadRows] = await Promise.all([
    db.like.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 200, include: { track: true } }),
    db.playlist.findMany({
      where: { ownerId: userId },
      orderBy: { updatedAt: "desc" },
      include: {
        _count: { select: { tracks: true } },
        tracks: { orderBy: { position: "asc" }, take: 1, select: { track: { select: { coverUrl: true } } } },
      },
    }),
    // Read more than we show, because the same song is often played several times in a row.
    db.playHistory.findMany({ where: { userId }, orderBy: { playedAt: "desc" }, take: 200, include: { track: true } }),
    db.track.findMany({ where: { uploaderId: userId, source: "UPLOAD" }, orderBy: { createdAt: "desc" } }),
  ]);

  const likedTracks = likeRows.map((l) => trackFromRow(l.track));
  const recentRows = dedupeByKey(historyRows, (h) => h.trackId, RECENT_LIMIT).map((h) => h.track);
  const recentTracks = recentRows.map(trackFromRow);
  const uploads = uploadRows.map(trackFromRow);

  const [recentLiked, uploadsLiked] = await Promise.all([
    likedAmong(userId, recentRows, recentTracks),
    likedAmong(userId, uploadRows, uploads),
  ]);

  const playlists: PlaylistCardData[] = playlistRows.map((p) => ({
    id: p.id,
    name: p.name,
    isPublic: p.isPublic,
    trackCount: p._count.tracks,
    coverUrl: p.tracks[0]?.track.coverUrl ?? null,
  }));

  return {
    likedTracks,
    playlists,
    recent: { tracks: recentTracks, likedIds: recentLiked },
    uploads: { tracks: uploads, likedIds: uploadsLiked },
  };
}

export type PlaylistEntry = { entryId: string; track: TrackDTO };

/**
 * A playlist as `viewerId` may see it: owners always, everyone else only when it is public.
 * Returns null otherwise, so the page can 404 without revealing that a private playlist exists.
 */
export async function getPlaylistForViewer(playlistId: string, viewerId: string | null) {
  const playlist = await db.playlist.findUnique({
    where: { id: playlistId },
    include: {
      owner: { select: { name: true } },
      tracks: { orderBy: { position: "asc" }, include: { track: true } },
    },
  });
  if (!playlist) return null;
  const isOwner = viewerId !== null && playlist.ownerId === viewerId;
  if (!isOwner && !playlist.isPublic) return null;

  const rows = playlist.tracks.map((e) => e.track);
  const entries: PlaylistEntry[] = playlist.tracks.map((e) => ({ entryId: e.id, track: trackFromRow(e.track) }));
  const tracks = entries.map((e) => e.track);
  const likedIds = viewerId ? await likedAmong(viewerId, rows, tracks) : undefined;

  return {
    id: playlist.id,
    name: playlist.name,
    description: playlist.description,
    isPublic: playlist.isPublic,
    ownerName: playlist.owner.name,
    isOwner,
    entries,
    tracks,
    likedIds,
    coverUrl: tracks.find((t) => t.coverUrl)?.coverUrl ?? null,
  };
}
