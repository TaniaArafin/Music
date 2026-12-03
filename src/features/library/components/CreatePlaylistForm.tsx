"use client";

import { useActionState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { createPlaylist } from "../playlists";
import type { FormState } from "../schemas";
import { FieldError, FormError, inputClass } from "./fields";

export function CreatePlaylistForm() {
  const [state, formAction, pending] = useActionState(createPlaylist, {} as FormState);
  const nameError = state.fieldErrors?.name;

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-eggplant-100 sm:flex-row sm:items-start">
      <div className="flex-1">
        <label htmlFor="new-playlist-name" className="sr-only">
          New playlist name
        </label>
        <input
          id="new-playlist-name"
          name="name"
          required
          maxLength={80}
          placeholder="New playlist name"
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? "new-playlist-name-error" : undefined}
          className={inputClass}
        />
        <FieldError id="new-playlist-name-error" messages={nameError} />
        <FormError message={state.error} />
      </div>
      <button type="submit" disabled={pending} className={buttonClass("primary", "py-2.5")}>
        {pending ? "Creating…" : "Create playlist"}
      </button>
    </form>
  );
}
