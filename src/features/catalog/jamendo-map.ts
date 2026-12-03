import { z } from "zod";
import type { AlbumDTO, ArtistDTO, TrackDTO } from "./types";

// Jamendo sometimes sends numbers as strings and empty strings for missing values.
const id = z.coerce.string();
const text = z.string().nullish().transform((v) => (v ? v : null));

export const jamendoTrackSchema = z.object({
  id,
  name: z.string(),
  duration: z.coerce.number(),
  artist_id: id.nullish(),
  artist_name: z.string(),
  album_id: id.nullish(),
  album_name: text,
  album_image: text,
  image: text,
  audio: z.string(),
});

export const jamendoAlbumSchema = z.object({
  id,
  name: z.string(),
  artist_id: id,
  artist_name: z.string(),
  image: text,
  releasedate: text,
});

export const jamendoArtistSchema = z.object({
  id,
  name: z.string(),
  image: text,
});

export function jamendoResponseSchema<T extends z.ZodType>(item: T) {
  return z.object({
    headers: z.object({
      status: z.string(),
      code: z.coerce.number().optional(),
      error_message: z.string().optional(),
    }),
    results: z.array(z.unknown()).transform((rows) =>
      // Skip rows that don't match instead of failing the whole page.
      rows.flatMap((row) => {
        const parsed = item.safeParse(row);
        return parsed.success ? [parsed.data as z.infer<T>] : [];
      }),
    ),
  });
}

export function mapJamendoTrack(t: z.infer<typeof jamendoTrackSchema>): TrackDTO {
  return {
    id: `j_${t.id}`,
    source: "JAMENDO",
    externalId: t.id,
    title: t.name,
    artistName: t.artist_name,
    artistId: t.artist_id ?? null,
    albumName: t.album_name,
    albumId: t.album_id && t.album_id !== "0" ? t.album_id : null,
    durationSec: Math.round(t.duration),
    audioUrl: t.audio,
    coverUrl: t.album_image ?? t.image,
  };
}

export function mapJamendoAlbum(a: z.infer<typeof jamendoAlbumSchema>): AlbumDTO {
  return {
    id: a.id,
    name: a.name,
    artistName: a.artist_name,
    artistId: a.artist_id,
    coverUrl: a.image,
    releaseDate: a.releasedate,
  };
}

export function mapJamendoArtist(a: z.infer<typeof jamendoArtistSchema>): ArtistDTO {
  return { id: a.id, name: a.name, imageUrl: a.image };
}

export function buildJamendoUrl(path: string, clientId: string, params: Record<string, string | number | undefined>) {
  const url = new URL(`https://api.jamendo.com/v3.0/${path.replace(/^\/|\/$/g, "")}/`);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("format", "json");
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
  }
  return url;
}
