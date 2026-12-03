"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { buttonClass } from "@/components/ui/Button";
import { formatDuration } from "@/features/catalog/types";
import { FieldError, FormError, inputClass, labelClass } from "@/features/library/components/fields";
import { SIGN_IN_REQUIRED } from "@/features/library/schemas";
import { notify } from "@/features/library/notify";
import { createUploadedTrack } from "../actions";
import { useUploadThing } from "../client";
import { AUDIO_ACCEPT, hasAudioExtension, IMAGE_ACCEPT, uploadDetailsSchema, type UploadedFile } from "../schemas";

type FieldErrors = Partial<Record<"title" | "artistName" | "durationSec" | "audio", string[]>>;

/** Reads a file's length with an off-screen <audio> element. Resolves null when the browser can't decode it. */
function readDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = "metadata";
    const done = (value: number | null) => {
      URL.revokeObjectURL(url);
      audio.removeAttribute("src");
      resolve(value);
    };
    audio.onloadedmetadata = () => done(Number.isFinite(audio.duration) && audio.duration > 0 ? Math.round(audio.duration) : null);
    audio.onerror = () => done(null);
    audio.src = url;
  });
}

export function UploadForm({ defaultArtistName }: { defaultArtistName: string }) {
  const router = useRouter();
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [durationSec, setDurationSec] = useState<number | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [progress, setProgress] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const audioUpload = useUploadThing("audio", { onUploadProgress: (p) => setProgress(`Uploading song… ${Math.round(p)}%`) });
  const coverUpload = useUploadThing("cover", { onUploadProgress: (p) => setProgress(`Uploading cover… ${Math.round(p)}%`) });

  async function pickAudio(file: File | undefined) {
    setAudioFile(file ?? null);
    setDurationSec(null);
    setFieldErrors((e) => ({ ...e, audio: undefined, durationSec: undefined }));
    if (!file) return;
    if (!hasAudioExtension(file.name)) {
      setFieldErrors((e) => ({ ...e, audio: ["Choose an MP3, OGG or WAV file."] }));
      return;
    }
    const seconds = await readDuration(file);
    if (seconds === null) setFieldErrors((e) => ({ ...e, audio: ["We couldn’t read this audio file. Try another one."] }));
    setDurationSec(seconds);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setFormError(undefined);

    // Check everything before uploading, so a missing title doesn't waste an upload.
    const details = uploadDetailsSchema.safeParse({
      title: form.get("title"),
      artistName: form.get("artistName"),
      durationSec: durationSec ?? undefined,
    });
    const errors: FieldErrors = details.success ? {} : z.flattenError(details.error).fieldErrors;
    if (!audioFile) errors.audio = ["Choose an audio file."];
    else if (errors.durationSec) errors.audio = errors.durationSec;
    setFieldErrors(errors);
    if (!details.success || !audioFile) return;

    startTransition(async () => {
      try {
        let cover: UploadedFile | undefined;
        if (coverFile) {
          const [uploaded] = (await coverUpload.startUpload([coverFile])) ?? [];
          if (!uploaded) throw new Error("Cover upload failed");
          cover = uploaded.serverData;
        }
        const [uploadedAudio] = (await audioUpload.startUpload([audioFile])) ?? [];
        if (!uploadedAudio) throw new Error("Audio upload failed");

        setProgress("Saving…");
        const result = await createUploadedTrack({ ...details.data, audio: uploadedAudio.serverData, cover });
        if (!result.ok) {
          if (result.error === SIGN_IN_REQUIRED) router.push("/login");
          setFormError(result.error);
          return;
        }
        notify(`“${details.data.title}” is in your library`);
        router.push("/library");
      } catch (error) {
        // UploadThing errors carry a readable message (wrong type, too big, signed out).
        setFormError(error instanceof Error && error.message ? error.message : "The upload failed. Please try again.");
      } finally {
        setProgress(null);
      }
    });
  }

  const busy = pending || audioUpload.isUploading || coverUpload.isUploading;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-3xl bg-white p-6 shadow-xl md:p-8">
      <div>
        <label htmlFor="upload-title" className={labelClass}>
          Title
        </label>
        <input
          id="upload-title"
          name="title"
          required
          maxLength={120}
          aria-invalid={fieldErrors.title ? true : undefined}
          aria-describedby={fieldErrors.title ? "upload-title-error" : undefined}
          className={inputClass}
        />
        <FieldError id="upload-title-error" messages={fieldErrors.title} />
      </div>

      <div>
        <label htmlFor="upload-artist" className={labelClass}>
          Artist name
        </label>
        <input
          id="upload-artist"
          name="artistName"
          required
          maxLength={80}
          defaultValue={defaultArtistName}
          aria-invalid={fieldErrors.artistName ? true : undefined}
          aria-describedby={fieldErrors.artistName ? "upload-artist-error" : undefined}
          className={inputClass}
        />
        <FieldError id="upload-artist-error" messages={fieldErrors.artistName} />
      </div>

      <div>
        <label htmlFor="upload-audio" className={labelClass}>
          Audio file <span className="font-normal text-eggplant-700">(MP3, OGG or WAV, up to 16MB)</span>
        </label>
        <input
          id="upload-audio"
          type="file"
          accept={AUDIO_ACCEPT}
          required
          onChange={(e) => void pickAudio(e.target.files?.[0])}
          aria-invalid={fieldErrors.audio ? true : undefined}
          aria-describedby={fieldErrors.audio ? "upload-audio-error" : durationSec ? "upload-audio-length" : undefined}
          className="block w-full text-sm text-eggplant-700 file:mr-4 file:rounded-full file:border-0 file:bg-blossom-50 file:px-4 file:py-2 file:font-semibold file:text-blossom-700 hover:file:bg-blossom-100"
        />
        {durationSec !== null && (
          <p id="upload-audio-length" className="mt-1 text-sm text-eggplant-700">
            Length: {formatDuration(durationSec)}
          </p>
        )}
        <FieldError id="upload-audio-error" messages={fieldErrors.audio} />
      </div>

      <div>
        <label htmlFor="upload-cover" className={labelClass}>
          Cover image <span className="font-normal text-eggplant-700">(optional, JPG, PNG or WebP, up to 4MB)</span>
        </label>
        <input
          id="upload-cover"
          type="file"
          accept={IMAGE_ACCEPT}
          onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
          className="block w-full text-sm text-eggplant-700 file:mr-4 file:rounded-full file:border-0 file:bg-blossom-50 file:px-4 file:py-2 file:font-semibold file:text-blossom-700 hover:file:bg-blossom-100"
        />
      </div>

      <FormError message={formError} />

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={busy} className={buttonClass("primary", "px-10")}>
          {busy ? "Uploading…" : "Upload song"}
        </button>
        {progress && (
          <p role="status" className="text-sm text-eggplant-700">
            {progress}
          </p>
        )}
      </div>
    </form>
  );
}
