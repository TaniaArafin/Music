import "server-only";
import { refresh, revalidatePath } from "next/cache";
import { auth } from "@/auth";

/** The signed-in user's id, or null. Server Actions call this themselves instead of trusting the client. */
export async function currentUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

/**
 * Refreshes pages after a library change. Library data is per user and never cached with
 * "use cache", so there is no tag to update:
 * - refresh() re-renders the page the user is on, in the same round trip as the action.
 * - revalidatePath() drops other affected pages from the client router cache, so they
 *   show fresh data the next time the user navigates to them.
 */
export function refreshLibrary(...paths: string[]) {
  for (const path of new Set(["/library", ...paths])) revalidatePath(path);
  refresh();
}

/** Prisma's error code for a unique constraint violation. */
export function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}
