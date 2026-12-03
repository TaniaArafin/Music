"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { ensureTrack } from "@/features/catalog/persist";
import { trackRefSchema } from "@/features/catalog/types";
import { fail, ok, type ActionResult } from "@/lib/result";

/** Saves a play to the listener's history. Called after 30 seconds of playback. */
export async function recordPlay(input: unknown): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) return fail("Sign in to keep a listening history.");

  const ref = trackRefSchema.safeParse(input);
  if (!ref.success) return fail("Unknown track.");

  try {
    const trackId = await ensureTrack(ref.data);
    if (!trackId) return fail("Unknown track.");
    await db.playHistory.create({ data: { userId: session.user.id, trackId } });
    return ok(undefined);
  } catch {
    return fail("Couldn’t save your listening history.");
  }
}
