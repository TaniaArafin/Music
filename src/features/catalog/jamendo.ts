import "server-only";
import { cacheLife } from "next/cache";
import type { z } from "zod";
import { env } from "@/lib/env";
import {
  buildJamendoUrl,
  jamendoAlbumSchema,
  jamendoArtistSchema,
  jamendoResponseSchema,
  jamendoTrackSchema,
  mapJamendoAlbum,
  mapJamendoArtist,
  mapJamendoTrack,
} from "./jamendo-map";
import type { AlbumDTO, ArtistDTO, TrackDTO } from "./types";

// The only code that talks to Jamendo. It runs on the server, so the client ID stays private.

export class CatalogUnavailableError extends Error {
  constructor(message = "The music catalog is unavailable right now.") {
    super(message);
    this.name = "CatalogUnavailableError";
  }
}

/**
 * Fetches one Jamendo endpoint and caches the raw JSON for an hour.
 * It never throws: errors don't survive the cache boundary, so failures return null
 * (cached for only a few seconds) and request() turns them into CatalogUnavailableError.
 */
async function fetchJamendo(url: string): Promise<unknown | null> {
  "use cache";
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`Jamendo returned ${response.status}`);
    const json: unknown = await response.json();
    cacheLife("hours");
    return json;
  } catch {
    cacheLife("seconds");
    return null;
  }
}

async function request<T extends z.ZodType>(
  path: string,
  item: T,
  params: Record<string, string | number | undefined>,
): Promise<z.infer<T>[]> {
  if (!env.JAMENDO_CLIENT_ID) throw new CatalogUnavailableError("JAMENDO_CLIENT_ID is not set.");
  const url = buildJamendoUrl(path, env.JAMENDO_CLIENT_ID, { imagesize: 300, ...params });

  const json = await fetchJamendo(url.toString());
  const parsed = jamendoResponseSchema(item).safeParse(json);
  if (!parsed.success || parsed.data.headers.status !== "success") throw new CatalogUnavailableError();
  return parsed.data.results;
}

const TRACK_DEFAULTS = { audioformat: "mp32", include: "musicinfo" } as const;

export async function getPopularTracks(limit = 20): Promise<TrackDTO[]> {
  const rows = await request("tracks", jamendoTrackSchema, { ...TRACK_DEFAULTS, order: "popularity_week", limit });
  return rows.map(mapJamendoTrack);
}

export async function getTracksByTag(tag: string, limit = 20): Promise<TrackDTO[]> {
  const rows = await request("tracks", jamendoTrackSchema, {
    ...TRACK_DEFAULTS,
    fuzzytags: tag,
    order: "popularity_total",
    limit,
  });
  return rows.map(mapJamendoTrack);
}

export async function searchTracks(query: string, limit = 30): Promise<TrackDTO[]> {
  const rows = await request("tracks", jamendoTrackSchema, {
    ...TRACK_DEFAULTS,
    search: query,
    order: "relevance",
    limit,
  });
  return rows.map(mapJamendoTrack);
}

export async function searchAlbums(query: string, limit = 8): Promise<AlbumDTO[]> {
  const rows = await request("albums", jamendoAlbumSchema, { namesearch: query, limit });
  return rows.map(mapJamendoAlbum);
}

export async function searchArtists(query: string, limit = 8): Promise<ArtistDTO[]> {
  const rows = await request("artists", jamendoArtistSchema, { namesearch: query, limit });
  return rows.map(mapJamendoArtist);
}

export async function getTrack(externalId: string): Promise<TrackDTO | null> {
  const rows = await request("tracks", jamendoTrackSchema, { ...TRACK_DEFAULTS, id: externalId });
  return rows[0] ? mapJamendoTrack(rows[0]) : null;
}

export async function getPopularAlbums(limit = 12): Promise<AlbumDTO[]> {
  const rows = await request("albums", jamendoAlbumSchema, { order: "popularity_week", limit });
  return rows.map(mapJamendoAlbum);
}

export async function getPopularArtists(limit = 12): Promise<ArtistDTO[]> {
  const rows = await request("artists", jamendoArtistSchema, { order: "popularity_week", limit, hasimage: "true" });
  return rows.map(mapJamendoArtist);
}

export async function getAlbum(id: string): Promise<{ album: AlbumDTO; tracks: TrackDTO[] } | null> {
  const [albums, tracks] = await Promise.all([
    request("albums", jamendoAlbumSchema, { id }),
    request("tracks", jamendoTrackSchema, { ...TRACK_DEFAULTS, album_id: id, order: "id", limit: 100 }),
  ]);
  if (!albums[0]) return null;
  return { album: mapJamendoAlbum(albums[0]), tracks: tracks.map(mapJamendoTrack) };
}

export async function getArtist(
  id: string,
): Promise<{ artist: ArtistDTO; tracks: TrackDTO[]; albums: AlbumDTO[] } | null> {
  const [artists, tracks, albums] = await Promise.all([
    request("artists", jamendoArtistSchema, { id }),
    request("tracks", jamendoTrackSchema, { ...TRACK_DEFAULTS, artist_id: id, order: "popularity_total", limit: 30 }),
    request("albums", jamendoAlbumSchema, { artist_id: id, limit: 20 }),
  ]);
  if (!artists[0]) return null;
  return {
    artist: mapJamendoArtist(artists[0]),
    tracks: tracks.map(mapJamendoTrack),
    albums: albums.map(mapJamendoAlbum),
  };
}
