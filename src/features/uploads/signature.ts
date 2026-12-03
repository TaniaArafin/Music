import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

// After UploadThing stores a file, our upload route signs (user, kind, key, url) and the
// browser passes that signature back to the createUploadedTrack action. The action only
// accepts files our own route produced for the same user, so nobody can point a track at
// someone else's file or at an arbitrary URL.

export type UploadKind = "audio" | "cover";

export function signUpload(userId: string, kind: UploadKind, key: string, url: string): string {
  return createHmac("sha256", env.AUTH_SECRET).update(`upload:${userId}:${kind}:${key}:${url}`).digest("hex");
}

export function verifyUpload(userId: string, kind: UploadKind, file: { key: string; url: string; signature: string }): boolean {
  const expected = Buffer.from(signUpload(userId, kind, file.key, file.url), "hex");
  const given = Buffer.from(file.signature, "hex");
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** UploadThing file URLs look like https://<app>.ufs.sh/f/<key>. */
export function fileKeyFromUrl(url: string): string | null {
  try {
    const match = new URL(url).pathname.match(/^\/f\/([^/]+)$/);
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}
