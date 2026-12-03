import "server-only";
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { auth } from "@/auth";
import { hasAudioExtension } from "./schemas";
import { signUpload } from "./signature";

const f = createUploadthing();

async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) throw new UploadThingError({ code: "FORBIDDEN", message: "Sign in to upload." });
  return { userId: session.user.id };
}

export const uploadRouter = {
  audio: f({ audio: { maxFileSize: "16MB", maxFileCount: 1 } })
    .middleware(async ({ files }) => {
      const user = await requireUser();
      // UploadThing's "audio" type allows any audio format; we only want ones every browser plays.
      if (files.some((file) => !hasAudioExtension(file.name))) {
        throw new UploadThingError({ code: "BAD_REQUEST", message: "Upload an MP3, OGG or WAV file." });
      }
      return user;
    })
    .onUploadComplete(({ metadata, file }) => ({
      key: file.key,
      url: file.ufsUrl,
      signature: signUpload(metadata.userId, "audio", file.key, file.ufsUrl),
    })),

  cover: f({ image: { maxFileSize: "4MB", maxFileCount: 1 } })
    .middleware(requireUser)
    .onUploadComplete(({ metadata, file }) => ({
      key: file.key,
      url: file.ufsUrl,
      signature: signUpload(metadata.userId, "cover", file.key, file.ufsUrl),
    })),
} satisfies FileRouter;

export type UploadRouter = typeof uploadRouter;
