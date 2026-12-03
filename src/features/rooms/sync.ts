// Pure clock-sync and playback-sync math. No DOM, no network, so it is easy to test.

export type ClockSample = {
  /** Local Date.now() when the request was sent. */
  sent: number;
  /** Local Date.now() when the response arrived. */
  received: number;
  /** Server Date.now() from the response. */
  serverTime: number;
};

/** Listeners re-seek when they drift further than this from the host. */
export const DRIFT_THRESHOLD_SEC = 0.5;

export const roundTrip = (sample: ClockSample): number => sample.received - sample.sent;

/** The sample with the lowest round-trip time is the most trustworthy. */
export function bestSample(samples: readonly ClockSample[]): ClockSample | null {
  let best: ClockSample | null = null;
  for (const sample of samples) {
    if (roundTrip(sample) < 0) continue;
    if (!best || roundTrip(sample) < roundTrip(best)) best = sample;
  }
  return best;
}

/** offset = serverTime - (sent + rtt / 2). Add it to Date.now() to get server time. */
export function clockOffset(sample: ClockSample): number {
  return sample.serverTime - (sample.sent + roundTrip(sample) / 2);
}

/** Offset from the best of several samples, or 0 when there are none. */
export function offsetFromSamples(samples: readonly ClockSample[]): number {
  const best = bestSample(samples);
  return best ? clockOffset(best) : 0;
}

export type PlaybackSnapshot = {
  isPlaying: boolean;
  positionSec: number;
  /** Server time in ms when positionSec was true. */
  at: number;
};

/** Where playback should be right now: positionSec + (serverNow - at) / 1000 while playing. */
export function expectedPosition(snapshot: PlaybackSnapshot, serverNow: number, durationSec?: number): number {
  const elapsed = snapshot.isPlaying ? Math.max(0, serverNow - snapshot.at) / 1000 : 0;
  const position = Math.max(0, snapshot.positionSec + elapsed);
  return durationSec && durationSec > 0 ? Math.min(position, durationSec) : position;
}

export function needsResync(currentTime: number, expected: number, threshold = DRIFT_THRESHOLD_SEC): boolean {
  return Math.abs(currentTime - expected) > threshold;
}
