import { beforeEach, describe, expect, it } from "vitest";
import type { TrackDTO } from "@/features/catalog/types";
import { initialPlayerState, MAX_FAILURES_IN_A_ROW, shuffleTracks, usePlayerStore } from "../store";

const track = (n: number): TrackDTO => ({
  id: `j_${n}`,
  source: "JAMENDO",
  externalId: String(n),
  title: `Song ${n}`,
  artistName: "Artist",
  artistId: "1",
  albumName: null,
  albumId: null,
  durationSec: 180,
  audioUrl: `https://example.com/${n}.mp3`,
  coverUrl: null,
});
const tracks = [track(1), track(2), track(3)];
const store = () => usePlayerStore.getState();

beforeEach(() => usePlayerStore.setState({ ...initialPlayerState }));

describe("player store", () => {
  it("plays a queue from the chosen song", () => {
    store().playQueue(tracks, 1);
    expect(store().currentIndex).toBe(1);
    expect(store().isPlaying).toBe(true);
  });

  it("stops at the end of the queue when repeat is off", () => {
    store().playQueue(tracks, 2);
    store().next();
    expect(store().currentIndex).toBe(2);
    expect(store().isPlaying).toBe(false);
  });

  it("wraps to the start when repeat is all", () => {
    store().playQueue(tracks, 2);
    store().cycleRepeat();
    expect(store().repeat).toBe("all");
    store().next();
    expect(store().currentIndex).toBe(0);
  });

  it("restarts the same song when repeat is one", () => {
    store().playQueue(tracks, 0);
    store().cycleRepeat();
    store().cycleRepeat();
    store().handleEnded();
    expect(store().currentIndex).toBe(0);
    expect(store().seekRequest?.time).toBe(0);
  });

  it("prev restarts the song after 3 seconds, otherwise goes back", () => {
    store().playQueue(tracks, 1);
    store().prev(10);
    expect(store().currentIndex).toBe(1);
    expect(store().seekRequest?.time).toBe(0);
    store().prev(1);
    expect(store().currentIndex).toBe(0);
  });

  it("shuffle keeps the current song and can be undone", () => {
    store().playQueue(tracks, 1);
    store().toggleShuffle();
    expect(store().queue[store().currentIndex].id).toBe("j_2");
    expect(store().queue).toHaveLength(3);
    store().toggleShuffle();
    expect(store().queue.map((t) => t.id)).toEqual(["j_1", "j_2", "j_3"]);
    expect(store().currentIndex).toBe(1);
  });

  it("skips failed songs and stops after too many failures in a row", () => {
    store().playQueue([...tracks, track(4)], 0);
    for (let i = 0; i < MAX_FAILURES_IN_A_ROW - 1; i++) store().handleError();
    expect(store().isPlaying).toBe(true);
    expect(store().currentIndex).toBe(MAX_FAILURES_IN_A_ROW - 1);
    store().handleError();
    expect(store().isPlaying).toBe(false);
  });

  it("a successful play resets the failure count", () => {
    store().playQueue(tracks, 0);
    store().handleError();
    store().handlePlaying();
    expect(store().failuresInARow).toBe(0);
  });

  it("play next inserts after the current song", () => {
    store().playQueue(tracks, 0);
    store().playNext(track(9));
    expect(store().queue.map((t) => t.id)).toEqual(["j_1", "j_9", "j_2", "j_3"]);
  });

  it("removing a song before the current one keeps the current song", () => {
    store().playQueue(tracks, 2);
    store().removeFromQueue(0);
    expect(store().queue[store().currentIndex].id).toBe("j_3");
  });

  it("clamps volume between 0 and 1", () => {
    store().setVolume(4);
    expect(store().volume).toBe(1);
    store().setVolume(-1);
    expect(store().volume).toBe(0);
  });
});

describe("shuffleTracks", () => {
  it("keeps every item", () => {
    expect(shuffleTracks([1, 2, 3, 4], () => 0.5).sort()).toEqual([1, 2, 3, 4]);
  });
});
