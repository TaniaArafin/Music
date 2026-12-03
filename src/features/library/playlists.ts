"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { ensureTrack } from "@/features/catalog/persist";
import { trackRefSchema } from "@/features/catalog/types";
import { fail, ok, type ActionResult } from "@/lib/result";
import { isSameSet, planReorder } from "./reorder";
import { idSchema, playlistDetailsSchema, SIGN_IN_REQUIRED, type FormState } from "./schemas";
import { currentUserId, isUniqueViolation, refreshLibrary } from "./server";

export type PlaylistSummary = { id: string; name: string; trackCount: number };

/** Loads a playlist only when the user owns it, so every edit below is authorized. */
async function findOwned(playlistId: unknown, userId: string) {
  const id = idSchema.safeParse(playlistId);
  if (!id.success) return null;
  return db.playlist.findFirst({ where: { id: id.data, ownerId: userId }, select: { id: true, name: true } });
}

function readDetails(formData: FormData) {
  return playlistDetailsSchema.safeParse({
    name: formData.get("name") ?? "",
    description: formData.get("description") ?? undefined,
  });
}

function detailsErrors(error: z.ZodError): FormState {
  return { fieldErrors: z.flattenError(error).fieldErrors };
}

/** For the "Add to playlist" menu. */
export async function getMyPlaylists(): Promise<ActionResult<{ signedIn: boolean; playlists: PlaylistSummary[] }>> {
  const userId = await currentUserId();
  if (!userId) return ok({ signedIn: false, playlists: [] });
  try {
    const rows = await db.playlist.findMany({
      where: { ownerId: userId },
      orderBy: { updatedAt: "desc" },
      select: { id: true, name: true, _count: { select: { tracks: true } } },
    });
    return ok({ signedIn: true, playlists: rows.map((p) => ({ id: p.id, name: p.name, trackCount: p._count.tracks })) });
  } catch {
    return fail("Couldn’t load your playlists.");
  }
}

/** The create form on the library page. Opens the new playlist on success. */
export async function createPlaylist(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await currentUserId();
  if (!userId) redirect("/login");

  const details = readDetails(formData);
  if (!details.success) return detailsErrors(details.error);

  let id: string;
  try {
    ({ id } = await db.playlist.create({ data: { ownerId: userId, ...details.data }, select: { id: true } }));
  } catch {
    return { error: "Couldn’t create the playlist. Please try again." };
  }
  refreshLibrary();
  redirect(`/playlist/${id}`);
}

export async function updatePlaylistDetails(playlistId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await currentUserId();
  if (!userId) return { error: SIGN_IN_REQUIRED };
  const playlist = await findOwned(playlistId, userId);
  if (!playlist) return { error: "Playlist not found." };

  const details = readDetails(formData);
  if (!details.success) return detailsErrors(details.error);

  try {
    await db.playlist.update({ where: { id: playlist.id }, data: details.data });
  } catch {
    return { error: "Couldn’t save your changes. Please try again." };
  }
  refreshLibrary(`/playlist/${playlist.id}`);
  return { ok: true };
}

export async function setPlaylistPublic(playlistId: unknown, isPublic: unknown): Promise<ActionResult> {
  const userId = await currentUserId();
  if (!userId) return fail(SIGN_IN_REQUIRED);
  const playlist = await findOwned(playlistId, userId);
  const value = z.boolean().safeParse(isPublic);
  if (!playlist || !value.success) return fail("Playlist not found.");

  try {
    await db.playlist.update({ where: { id: playlist.id }, data: { isPublic: value.data } });
  } catch {
    return fail("Couldn’t change who can see this playlist.");
  }
  refreshLibrary(`/playlist/${playlist.id}`);
  return ok(undefined);
}

export async function deletePlaylist(playlistId: unknown): Promise<ActionResult> {
  const userId = await currentUserId();
  if (!userId) return fail(SIGN_IN_REQUIRED);
  const playlist = await findOwned(playlistId, userId);
  if (!playlist) return fail("Playlist not found.");

  try {
    // PlaylistTrack rows go with it (onDelete: Cascade).
    await db.playlist.delete({ where: { id: playlist.id } });
  } catch {
    return fail("Couldn’t delete the playlist. Please try again.");
  }
  refreshLibrary(`/playlist/${playlist.id}`);
  redirect("/library");
}

/** Appends a track to the end of a playlist, unless it is already in it. */
async function appendTrack(playlistId: string, trackId: string): Promise<"added" | "duplicate"> {
  // Two adds at the same moment can pick the same next position; the unique
  // constraint rejects one of them, so try once more with a fresh max.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await db.$transaction(async (tx) => {
        const existing = await tx.playlistTrack.findFirst({ where: { playlistId, trackId }, select: { id: true } });
        if (existing) return "duplicate" as const;
        const last = await tx.playlistTrack.aggregate({ where: { playlistId }, _max: { position: true } });
        await tx.playlistTrack.create({ data: { playlistId, trackId, position: (last._max.position ?? -1) + 1 } });
        // Touch updatedAt so recently edited playlists sort first in the menu.
        await tx.playlist.update({ where: { id: playlistId }, data: { updatedAt: new Date() } });
        return "added" as const;
      });
    } catch (error) {
      if (attempt === 0 && isUniqueViolation(error)) continue;
      throw error;
    }
  }
  throw new Error("unreachable");
}

export async function addTrackToPlaylist(playlistId: unknown, ref: unknown): Promise<ActionResult<{ playlistName: string }>> {
  const userId = await currentUserId();
  if (!userId) return fail(SIGN_IN_REQUIRED);
  const playlist = await findOwned(playlistId, userId);
  if (!playlist) return fail("Playlist not found.");
  const track = trackRefSchema.safeParse(ref);
  if (!track.success) return fail("Unknown track.");

  try {
    const trackId = await ensureTrack(track.data);
    if (!trackId) return fail("Unknown track.");
    const result = await appendTrack(playlist.id, trackId);
    if (result === "duplicate") return fail(`Already in “${playlist.name}”.`);
  } catch {
    return fail("Couldn’t add the song. Please try again.");
  }
  refreshLibrary(`/playlist/${playlist.id}`);
  return ok({ playlistName: playlist.name });
}

/** "New playlist" in the track menu: creates the playlist with this track already in it. */
export async function createPlaylistWithTrack(name: unknown, ref: unknown): Promise<ActionResult<{ playlistId: string; playlistName: string }>> {
  const userId = await currentUserId();
  if (!userId) return fail(SIGN_IN_REQUIRED);
  const details = playlistDetailsSchema.safeParse({ name });
  if (!details.success) return fail(details.error.issues[0]?.message ?? "Invalid name.");
  const track = trackRefSchema.safeParse(ref);
  if (!track.success) return fail("Unknown track.");

  try {
    const trackId = await ensureTrack(track.data);
    if (!trackId) return fail("Unknown track.");
    const playlist = await db.playlist.create({
      data: { ownerId: userId, name: details.data.name, tracks: { create: { trackId, position: 0 } } },
      select: { id: true, name: true },
    });
    refreshLibrary();
    return ok({ playlistId: playlist.id, playlistName: playlist.name });
  } catch {
    return fail("Couldn’t create the playlist. Please try again.");
  }
}

export async function removeFromPlaylist(playlistId: unknown, entryId: unknown): Promise<ActionResult> {
  const userId = await currentUserId();
  if (!userId) return fail(SIGN_IN_REQUIRED);
  const playlist = await findOwned(playlistId, userId);
  const entry = idSchema.safeParse(entryId);
  if (!playlist || !entry.success) return fail("Song not found.");

  try {
    // Leaves a gap in the positions, which is fine: only their order matters.
    await db.playlistTrack.deleteMany({ where: { id: entry.data, playlistId: playlist.id } });
  } catch {
    return fail("Couldn’t remove the song. Please try again.");
  }
  refreshLibrary(`/playlist/${playlist.id}`);
  return ok(undefined);
}

const entryIdsSchema = z.array(idSchema).max(1000);

/** Saves a new order. `orderedEntryIds` must list every PlaylistTrack id of the playlist exactly once. */
export async function reorderPlaylist(playlistId: unknown, orderedEntryIds: unknown): Promise<ActionResult> {
  const userId = await currentUserId();
  if (!userId) return fail(SIGN_IN_REQUIRED);
  const playlist = await findOwned(playlistId, userId);
  const ordered = entryIdsSchema.safeParse(orderedEntryIds);
  if (!playlist || !ordered.success) return fail("Playlist not found.");

  try {
    const current = await db.playlistTrack.findMany({ where: { playlistId: playlist.id }, select: { id: true } });
    if (!isSameSet(current.map((e) => e.id), ordered.data)) {
      return fail("This playlist changed somewhere else. Reload the page and try again.");
    }

    const { temporary, final } = planReorder(ordered.data);
    const write = (u: { id: string; position: number }) =>
      db.playlistTrack.update({ where: { id: u.id }, data: { position: u.position } });
    // One transaction: both passes succeed together or nothing changes.
    await db.$transaction([
      ...temporary.map(write),
      ...final.map(write),
      db.playlist.update({ where: { id: playlist.id }, data: { updatedAt: new Date() } }),
    ]);
  } catch {
    return fail("Couldn’t save the new order. Please try again.");
  }
  refreshLibrary(`/playlist/${playlist.id}`);
  return ok(undefined);
}
