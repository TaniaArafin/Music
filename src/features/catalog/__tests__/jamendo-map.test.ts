import { describe, expect, it } from "vitest";
import { buildJamendoUrl, jamendoResponseSchema, jamendoTrackSchema, mapJamendoTrack } from "../jamendo-map";
import { formatDuration, toTrackRef, trackRefSchema } from "../types";

const raw = {
  id: "1532771",
  name: "Night Drive",
  duration: "214",
  artist_id: "7",
  artist_name: "Luna",
  album_id: "99",
  album_name: "Neon",
  album_image: "https://usercontent.jamendo.com/a.jpg",
  image: "",
  audio: "https://prod-1.storage.jamendo.com/?trackid=1532771&format=mp31",
};

describe("Jamendo mapping", () => {
  it("converts a Jamendo track into a TrackDTO", () => {
    const dto = mapJamendoTrack(jamendoTrackSchema.parse(raw));
    expect(dto).toEqual({
      id: "j_1532771",
      source: "JAMENDO",
      externalId: "1532771",
      title: "Night Drive",
      artistName: "Luna",
      artistId: "7",
      albumName: "Neon",
      albumId: "99",
      durationSec: 214,
      audioUrl: raw.audio,
      coverUrl: raw.album_image,
    });
  });

  it("skips rows that don't match instead of failing the page", () => {
    const parsed = jamendoResponseSchema(jamendoTrackSchema).parse({
      headers: { status: "success" },
      results: [raw, { id: 1 }],
    });
    expect(parsed.results).toHaveLength(1);
  });

  it("builds URLs with the client id and skips empty params", () => {
    const url = buildJamendoUrl("tracks", "abc", { search: "lofi", tags: "" });
    expect(url.toString()).toBe("https://api.jamendo.com/v3.0/tracks/?client_id=abc&format=json&search=lofi");
  });
});

describe("track refs", () => {
  it("only accept numeric Jamendo ids", () => {
    expect(trackRefSchema.safeParse({ source: "JAMENDO", externalId: "12" }).success).toBe(true);
    expect(trackRefSchema.safeParse({ source: "JAMENDO", externalId: "../x" }).success).toBe(false);
  });

  it("are built from a TrackDTO", () => {
    expect(toTrackRef(mapJamendoTrack(jamendoTrackSchema.parse(raw)))).toEqual({ source: "JAMENDO", externalId: "1532771" });
  });

  it("format durations", () => {
    expect(formatDuration(214)).toBe("3:34");
    expect(formatDuration(Number.NaN)).toBe("0:00");
  });
});
