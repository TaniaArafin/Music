"use server";

import { UTApi } from "uploadthing/server";
import { db } from "@/lib/db";
import { features } from "@/lib/env";
import { fail, ok, type ActionResult } from "@/lib/result";
import { idSchema, SIGN_IN_REQUIRED } from "@/features/library/schemas";
import { currentUserId, refreshLibrary } from "@/features/library/server";
import { uploadDetailsSchema, uploadedFileSchema } from "./schemas";
import { fileKeyFromUrl, verifyUpload } from "./signature";

const createSchema = uploadDetailsSchema.extend({
  audio: uploadedFileSchema,
  cover: uploadedFileSchema.optional(),
});

/** Saves a finished upload as a Track. The files are already on UploadThing at this point. */
export async function createUploadedTrack(input: unknown): Promise<ActionResult<{ trackId: string }>> {
  if (!features.uploads) return fail("Uploads aren’t set up yet.");
  const userId = await currentUserId();
  if (!userId) return fail(SIGN_IN_REQUIRED);

  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");
  const { title, artistName, durationSec, audio, cover } = parsed.data;

  if (!verifyUpload(userId, "audio", audio) || (cover && !verifyUpload(userId, "cover", cover))) {
    return fail("We couldn’t verify your upload. Please try again.");
  }

  try {
    const track = await db.track.create({
      data: {
        source: "UPLOAD",
        uploaderId: userId,
        title,
        artistName,
        durationSec,
        audioUrl: audio.url,
        coverUrl: cover?.url ?? null,
      },
      select: { id: true },
    });
    refreshLibrary();
    return ok({ trackId: track.id });
  } catch {
    return fail("Couldn’t save your song. Please try again.");
  }
}

/** Deletes one of the user's own uploads, and its files on UploadThing. */
export async function deleteUpload(trackId: unknown): Promise<ActionResult> {
  const userId = await currentUserId();
  if (!userId) return fail(SIGN_IN_REQUIRED);
  const id = idSchema.safeParse(trackId);
  if (!id.success) return fail("Song not found.");

  const track = await db.track.findFirst({
    where: { id: id.data, uploaderId: userId, source: "UPLOAD" },
    select: { id: true, audioUrl: true, coverUrl: true },
  });
  if (!track) return fail("Song not found.");

  try {
    // Likes, playlist entries and history go with it (onDelete: Cascade); rooms playing it are set to null.
    await db.track.delete({ where: { id: track.id } });
  } catch {
    return fail("Couldn’t delete the song. Please try again.");
  }

  // Storage cleanup is best effort: the song is already gone from the app either way.
  const keys = [track.audioUrl, track.coverUrl].flatMap((url) => {
    const key = url ? fileKeyFromUrl(url) : null;
    return key ? [key] : [];
  });
  if (features.uploads && keys.length > 0) {
    await new UTApi().deleteFiles(keys).catch(() => undefined);
  }

  refreshLibrary();
  return ok(undefined);
}
