import { z } from "zod";
import type { TrackDTO } from "@/features/catalog/types";

/** What the server publishes on `room:<code>` after every host action, and what late joiners load. */
export type RoomStateMessage = {
  type: "state";
  trackId: string | null;
  /** Full track so listeners can play it without another request. */
  track: TrackDTO | null;
  isPlaying: boolean;
  positionSec: number;
  /** Server time in ms when positionSec was true. */
  at: number;
};

const trackSchema = z.object({
  id: z.string(),
  source: z.enum(["JAMENDO", "UPLOAD"]),
  externalId: z.string().nullable(),
  title: z.string(),
  artistName: z.string(),
  artistId: z.string().nullable(),
  albumName: z.string().nullable(),
  albumId: z.string().nullable(),
  durationSec: z.number(),
  audioUrl: z.string(),
  coverUrl: z.string().nullable(),
});

// Listeners check incoming messages before acting on them.
export const roomStateMessageSchema = z.object({
  type: z.literal("state"),
  trackId: z.string().nullable(),
  track: trackSchema.nullable(),
  isPlaying: z.boolean(),
  positionSec: z.number().nonnegative(),
  at: z.number(),
});

export type PresenceData = { name: string };

export const presenceDataSchema = z.object({ name: z.string().max(100) });

export type RoomMember = { clientId: string; name: string };
