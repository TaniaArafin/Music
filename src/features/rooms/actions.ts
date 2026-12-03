"use server";

import { randomInt } from "node:crypto";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { features } from "@/lib/env";
import { fail, ok, type ActionResult } from "@/lib/result";
import { ensureTrack } from "@/features/catalog/persist";
import { trackRefSchema } from "@/features/catalog/types";
import { Prisma } from "@/generated/prisma/client";
import { generateRoomCode, roomCodeSchema } from "./code";
import { createRateLimiter } from "./rate-limit";
import { publishRoomState } from "./realtime/ably-server";
import { loadRoom, roomStateFromRow } from "./server";
import type { RoomStateMessage } from "./types";

const NOT_SET_UP = "Listen Together isn’t set up yet.";
const MAX_CODE_ATTEMPTS = 5;
const MAX_POSITION_SEC = 6 * 60 * 60;

// Shared between the host controls. Scrubbing is debounced on the client, so this is generous.
const hostControlLimiter = createRateLimiter({ limit: 30, windowMs: 10_000 });
const createRoomLimiter = createRateLimiter({ limit: 5, windowMs: 60_000 });

const positionSchema = z.number().finite().min(0).max(MAX_POSITION_SEC);
const playbackSchema = z.object({ isPlaying: z.boolean(), positionSec: positionSchema });

async function currentUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

export async function createRoom(): Promise<ActionResult<{ code: string }>> {
  if (!features.rooms) return fail(NOT_SET_UP);
  const userId = await currentUserId();
  if (!userId) return fail("Sign in to start a room.");
  if (!createRoomLimiter.take(userId)) return fail("You’re creating rooms too quickly. Try again in a minute.");

  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    const code = generateRoomCode(randomInt);
    try {
      await db.room.create({ data: { code, hostId: userId } });
      return ok({ code });
    } catch (error) {
      // P2002 = unique constraint: the code is taken, so try another one.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") continue;
      return fail("Couldn’t create the room. Please try again.");
    }
  }
  return fail("Couldn’t create the room. Please try again.");
}

/** Checks sign-in, code, host and rate limit. Returns the room's code or an error message. */
async function authorizeHost(codeInput: unknown): Promise<{ ok: true; code: string } | { ok: false; error: string }> {
  if (!features.rooms) return { ok: false, error: NOT_SET_UP };
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: "Sign in to control the room." };
  const code = roomCodeSchema.safeParse(codeInput);
  if (!code.success) return { ok: false, error: "That room doesn’t exist." };
  const room = await db.room.findUnique({ where: { code: code.data }, select: { hostId: true } });
  if (!room) return { ok: false, error: "That room doesn’t exist." };
  if (room.hostId !== userId) return { ok: false, error: "Only the host can control this room." };
  if (!hostControlLimiter.take(userId)) return { ok: false, error: "Slow down a little. Try again in a few seconds." };
  return { ok: true, code: code.data };
}

async function saveAndPublish(code: string, data: Prisma.RoomUncheckedUpdateInput): Promise<ActionResult<RoomStateMessage>> {
  const room = await db.room.update({
    where: { code },
    data: { ...data, stateUpdatedAt: new Date() },
    include: { currentTrack: true },
  });
  const message = roomStateFromRow(room);
  const delivered = await publishRoomState(code, message);
  // The state is saved either way, so listeners catch up when they reconnect.
  if (!delivered) return fail("Saved, but couldn’t reach listeners right now. They’ll catch up on reconnect.");
  return ok(message);
}

export async function setRoomTrack(codeInput: unknown, trackRefInput: unknown, positionInput?: unknown): Promise<ActionResult<RoomStateMessage>> {
  const host = await authorizeHost(codeInput);
  if (!host.ok) return fail(host.error);
  const ref = trackRefSchema.safeParse(trackRefInput);
  if (!ref.success) return fail("Unknown track.");
  const position = positionSchema.optional().safeParse(positionInput);
  if (!position.success) return fail("Invalid position.");

  try {
    const trackId = await ensureTrack(ref.data);
    if (!trackId) return fail("Unknown track.");
    return await saveAndPublish(host.code, { currentTrackId: trackId, isPlaying: true, positionSec: position.data ?? 0 });
  } catch {
    return fail("Couldn’t update the room. Please try again.");
  }
}

export async function setRoomPlayback(codeInput: unknown, input: unknown): Promise<ActionResult<RoomStateMessage>> {
  const host = await authorizeHost(codeInput);
  if (!host.ok) return fail(host.error);
  const playback = playbackSchema.safeParse(input);
  if (!playback.success) return fail("Invalid playback state.");

  try {
    return await saveAndPublish(host.code, playback.data);
  } catch {
    return fail("Couldn’t update the room. Please try again.");
  }
}

/** Used after reconnecting, and when the host comes back, to catch up from the saved state. */
export async function getRoomState(codeInput: unknown): Promise<ActionResult<RoomStateMessage>> {
  if (!features.rooms) return fail(NOT_SET_UP);
  if (!(await currentUserId())) return fail("Sign in to join the room.");
  const code = roomCodeSchema.safeParse(codeInput);
  if (!code.success) return fail("That room doesn’t exist.");
  try {
    const room = await loadRoom(code.data);
    return room ? ok(room.state) : fail("That room doesn’t exist.");
  } catch {
    return fail("Couldn’t load the room.");
  }
}
