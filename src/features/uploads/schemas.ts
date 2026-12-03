import { z } from "zod";

// Shared by the upload form (to check before uploading anything) and the Server Action.

/** Two hours. A 16MB file can't hold much more at any reasonable bitrate. */
export const MAX_DURATION_SEC = 2 * 60 * 60;

export const AUDIO_EXTENSIONS = ["mp3", "ogg", "wav"] as const;
/** For the file input's `accept`. Browsers report wav under several names. */
export const AUDIO_ACCEPT = ".mp3,.ogg,.wav,audio/mpeg,audio/ogg,audio/wav,audio/x-wav,audio/wave";
export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";

export const uploadDetailsSchema = z.object({
  title: z.string().trim().min(1, "Give your song a title.").max(120, "Keep the title under 120 characters."),
  artistName: z.string().trim().min(1, "Add an artist name.").max(80, "Keep the artist name under 80 characters."),
  durationSec: z
    .number({ message: "We couldn’t read the length of this file." })
    .int()
    .positive("We couldn’t read the length of this file.")
    .max(MAX_DURATION_SEC, "Songs can be at most 2 hours long."),
});

export type UploadDetails = z.infer<typeof uploadDetailsSchema>;

/** What our UploadThing routes hand back after a file is stored (see core.ts). */
export const uploadedFileSchema = z.object({
  key: z.string().min(1).max(200),
  url: z.url({ protocol: /^https$/ }),
  signature: z.string().regex(/^[0-9a-f]{64}$/),
});

export type UploadedFile = z.infer<typeof uploadedFileSchema>;

export function hasAudioExtension(fileName: string): boolean {
  const ext = fileName.split(".").pop()?.toLowerCase();
  return (AUDIO_EXTENSIONS as readonly string[]).includes(ext ?? "");
}
