import { afterEach, describe, expect, it, vi } from "vitest";
import { measureClockOffset } from "../clock";

afterEach(() => vi.restoreAllMocks());

describe("measureClockOffset", () => {
  it("pings 3 times and keeps the fastest round trip", async () => {
    // Each ping: [sent, received] local times, and the server time it reports.
    const pings = [
      { sent: 0, received: 400, server: 9_000 },
      { sent: 1000, received: 1020, server: 6_010 }, // fastest: offset = 6010 - 1010 = 5000
      { sent: 2000, received: 2300, server: 1_000 },
    ];
    const times = pings.flatMap((p) => [p.sent, p.received]);
    vi.spyOn(Date, "now").mockImplementation(() => times.shift() ?? 0);
    let call = 0;
    const fetchImpl = vi.fn(async () => Response.json({ now: pings[call++].server }));

    await expect(measureClockOffset(fetchImpl as unknown as typeof fetch)).resolves.toBe(5000);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("returns 0 when every ping fails", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("offline");
    });
    await expect(measureClockOffset(fetchImpl as unknown as typeof fetch)).resolves.toBe(0);
  });
});
