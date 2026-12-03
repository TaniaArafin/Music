import { offsetFromSamples, type ClockSample } from "./sync";

const PINGS = 3;

/** Pings /api/time three times and returns serverTime - localTime in ms (0 if every ping fails). */
export async function measureClockOffset(fetchImpl: typeof fetch = fetch): Promise<number> {
  const samples: ClockSample[] = [];
  for (let i = 0; i < PINGS; i++) {
    try {
      const sent = Date.now();
      const response = await fetchImpl("/api/time", { cache: "no-store" });
      const received = Date.now();
      if (!response.ok) continue;
      const body = (await response.json()) as { now?: unknown };
      if (typeof body.now === "number") samples.push({ sent, received, serverTime: body.now });
    } catch {
      // Try the next ping.
    }
  }
  return offsetFromSamples(samples);
}
