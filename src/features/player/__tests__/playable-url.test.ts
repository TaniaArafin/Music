import { describe, expect, it } from "vitest";
import type { TrackDTO } from "@/features/catalog/types";
import { playableUrl } from "../playable-url";

const base: TrackDTO = {
  id: "j_42",
  source: "JAMENDO",
  externalId: "42",
  title: "t",
  artistName: "a",
  artistId: null,
  albumName: null,
  albumId: null,
  durationSec: 1,
  audioUrl: "https://prod-1.storage.jamendo.com/?trackid=42",
  coverUrl: null,
};

describe("playableUrl", () => {
  it("streams Jamendo tracks through the same-origin proxy", () => {
    expect(playableUrl(base)).toBe("/api/stream/42");
  });

  it("plays uploads from their own URL", () => {
    expect(playableUrl({ ...base, source: "UPLOAD", externalId: null, audioUrl: "https://x.ufs.sh/f/abc" })).toBe("https://x.ufs.sh/f/abc");
  });
});
