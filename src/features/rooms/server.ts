import "server-only";
import { db } from "@/lib/db";
import { trackFromRow } from "@/features/catalog/persist";
import type { Track } from "@/generated/prisma/client";
import type { RoomStateMessage } from "./types";

type RoomWithTrack = {
  currentTrack: Track | null;
  isPlaying: boolean;
  positionSec: number;
  stateUpdatedAt: Date;
};

export function roomStateFromRow(room: RoomWithTrack): RoomStateMessage {
  const track = room.currentTrack ? trackFromRow(room.currentTrack) : null;
  return {
    type: "state",
    trackId: track?.id ?? null,
    track,
    isPlaying: Boolean(track) && room.isPlaying,
    positionSec: room.positionSec,
    at: room.stateUpdatedAt.getTime(),
  };
}

export type RoomDetails = {
  code: string;
  hostId: string;
  hostName: string;
  state: RoomStateMessage;
};

/** The saved room, so late joiners and reconnecting clients can catch up. */
export async function loadRoom(code: string): Promise<RoomDetails | null> {
  const room = await db.room.findUnique({
    where: { code },
    include: { currentTrack: true, host: { select: { name: true } } },
  });
  if (!room) return null;
  return {
    code: room.code,
    hostId: room.hostId,
    hostName: room.host.name ?? "The host",
    state: roomStateFromRow(room),
  };
}
