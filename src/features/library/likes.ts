"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { ensureTrack } from "@/features/catalog/persist";
import { trackRefSchema } from "@/features/catalog/types";
import { fail, ok, type ActionResult } from "@/lib/result";
import { SIGN_IN_REQUIRED } from "./schemas";
import { currentUserId, refreshLibrary } from "./server";

/**
 * Likes or unlikes a track. `liked` is the state the user wants, not a flip, so a fast
 * double click can't leave the server out of step with what the button shows.
 */
export async function toggleLike(input: unknown, liked: unknown): Promise<ActionResult<{ liked: boolean }>> {
  const userId = await currentUserId();
  if (!userId) return fail(SIGN_IN_REQUIRED);

  const ref = trackRefSchema.safeParse(input);
  const wanted = z.boolean().safeParse(liked);
  if (!ref.success || !wanted.success) return fail("Unknown track.");

  try {
    const trackId = await ensureTrack(ref.data);
    if (!trackId) return fail("Unknown track.");

    if (wanted.data) {
      await db.like.upsert({
        where: { userId_trackId: { userId, trackId } },
        update: {},
        create: { userId, trackId },
      });
    } else {
      await db.like.deleteMany({ where: { userId, trackId } });
    }
  } catch {
    return fail("Couldn’t update your liked songs. Please try again.");
  }

  refreshLibrary();
  return ok({ liked: wanted.data });
}

const trackIdsSchema = z.array(z.string().min(1).max(64)).max(200);

/**
 * Tells a track list which of its tracks the user has liked. Takes TrackDTO ids
 * (`j_<jamendoId>` or an upload's row id) and returns the liked ones.
 */
export async function getLikedTrackIds(input: unknown): Promise<ActionResult<{ signedIn: boolean; likedIds: string[] }>> {
  const userId = await currentUserId();
  if (!userId) return ok({ signedIn: false, likedIds: [] });

  const ids = trackIdsSchema.safeParse(input);
  if (!ids.success) return fail("Invalid track list.");

  const externalIds = ids.data.filter((id) => id.startsWith("j_")).map((id) => id.slice(2));
  const rowIds = ids.data.filter((id) => !id.startsWith("j_"));
  if (externalIds.length === 0 && rowIds.length === 0) return ok({ signedIn: true, likedIds: [] });

  try {
    const likes = await db.like.findMany({
      where: {
        userId,
        track: {
          OR: [
            { source: "JAMENDO", externalId: { in: externalIds } },
            { source: "UPLOAD", id: { in: rowIds } },
          ],
        },
      },
      select: { track: { select: { id: true, source: true, externalId: true } } },
    });
    const likedIds = likes.map(({ track }) =>
      track.source === "JAMENDO" && track.externalId ? `j_${track.externalId}` : track.id,
    );
    return ok({ signedIn: true, likedIds });
  } catch {
    return fail("Couldn’t load your liked songs.");
  }
}
