import { describe, expect, it } from "vitest";
import { bestSample, clockOffset, expectedPosition, needsResync, offsetFromSamples, roundTrip } from "../sync";

describe("clock offset", () => {
  it("uses offset = serverTime - (sent + rtt / 2)", () => {
    const sample = { sent: 1000, received: 1100, serverTime: 5050 };
    expect(roundTrip(sample)).toBe(100);
    expect(clockOffset(sample)).toBe(5050 - (1000 + 50));
  });

  it("picks the sample with the lowest round-trip time", () => {
    const samples = [
      { sent: 0, received: 300, serverTime: 10_000 },
      { sent: 1000, received: 1040, serverTime: 11_020 },
      { sent: 2000, received: 2200, serverTime: 12_500 },
    ];
    expect(bestSample(samples)).toBe(samples[1]);
    expect(offsetFromSamples(samples)).toBe(11_020 - (1000 + 20));
  });

  it("ignores impossible samples and returns 0 with nothing to go on", () => {
    expect(bestSample([{ sent: 100, received: 50, serverTime: 0 }])).toBeNull();
    expect(offsetFromSamples([])).toBe(0);
  });
});

describe("expectedPosition", () => {
  it("advances with server time while playing", () => {
    expect(expectedPosition({ isPlaying: true, positionSec: 10, at: 1000 }, 3500)).toBe(12.5);
  });

  it("stays put while paused", () => {
    expect(expectedPosition({ isPlaying: false, positionSec: 10, at: 1000 }, 99_000)).toBe(10);
  });

  it("never goes backwards when the clock is slightly behind", () => {
    expect(expectedPosition({ isPlaying: true, positionSec: 10, at: 5000 }, 4000)).toBe(10);
  });

  it("is clamped to the track length", () => {
    expect(expectedPosition({ isPlaying: true, positionSec: 170, at: 0 }, 60_000, 180)).toBe(180);
  });
});

describe("needsResync", () => {
  it("only re-seeks beyond half a second of drift", () => {
    expect(needsResync(10.4, 10)).toBe(false);
    expect(needsResync(10.5, 10)).toBe(false);
    expect(needsResync(10.51, 10)).toBe(true);
    expect(needsResync(9.3, 10)).toBe(true);
  });
});
