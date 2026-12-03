"use client";

import { useActionState, useOptimistic, useTransition } from "react";
import { buttonClass } from "@/components/ui/Button";
import { deletePlaylist, setPlaylistPublic, updatePlaylistDetails } from "../playlists";
import type { FormState } from "../schemas";
import { notify } from "../notify";
import { FieldError, FormError, inputClass, labelClass } from "./fields";

type Props = { playlist: { id: string; name: string; description: string | null; isPublic: boolean } };

/** Owner-only controls: edit name and description, public switch, delete. */
export function PlaylistSettings({ playlist }: Props) {
  const [state, formAction, saving] = useActionState(updatePlaylistDetails.bind(null, playlist.id), {} as FormState);
  const [isPublic, setShownPublic] = useOptimistic(playlist.isPublic);
  const [busy, startTransition] = useTransition();

  function togglePublic() {
    const next = !isPublic;
    startTransition(async () => {
      setShownPublic(next);
      const result = await setPlaylistPublic(playlist.id, next);
      notify(result.ok ? (next ? "Anyone with the link can now view this playlist" : "This playlist is now private") : result.error);
    });
  }

  function remove() {
    if (!window.confirm(`Delete “${playlist.name}”? This can’t be undone.`)) return;
    startTransition(async () => {
      // On success the action redirects to /library, so only a failure comes back.
      const result = await deletePlaylist(playlist.id);
      if (!result.ok) notify(result.error);
    });
  }

  return (
    <details className="group rounded-2xl bg-white shadow-sm ring-1 ring-eggplant-100">
      <summary className="cursor-pointer list-none px-5 py-4 font-semibold text-eggplant-900 marker:hidden hover:text-blossom-700">
        <span aria-hidden="true" className="mr-2 inline-block transition group-open:rotate-90">›</span>
        Edit playlist
      </summary>
      <div className="space-y-6 border-t border-eggplant-100 px-5 py-5">
        <form action={formAction} className="space-y-4">
          <div>
            <label htmlFor="playlist-name" className={labelClass}>
              Name
            </label>
            <input
              id="playlist-name"
              name="name"
              required
              maxLength={80}
              defaultValue={playlist.name}
              aria-invalid={state.fieldErrors?.name ? true : undefined}
              aria-describedby={state.fieldErrors?.name ? "playlist-name-error" : undefined}
              className={inputClass}
            />
            <FieldError id="playlist-name-error" messages={state.fieldErrors?.name} />
          </div>
          <div>
            <label htmlFor="playlist-description" className={labelClass}>
              Description <span className="font-normal text-eggplant-700">(optional)</span>
            </label>
            <textarea
              id="playlist-description"
              name="description"
              rows={3}
              maxLength={300}
              defaultValue={playlist.description ?? ""}
              aria-invalid={state.fieldErrors?.description ? true : undefined}
              aria-describedby={state.fieldErrors?.description ? "playlist-description-error" : undefined}
              className={inputClass}
            />
            <FieldError id="playlist-description-error" messages={state.fieldErrors?.description} />
          </div>
          <FormError message={state.error} />
          <div className="flex items-center gap-3">
            <button type="submit" disabled={saving} className={buttonClass("primary", "py-2")}>
              {saving ? "Saving…" : "Save changes"}
            </button>
            {state.ok && !saving && (
              <p role="status" className="text-sm text-eggplant-700">
                Saved.
              </p>
            )}
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-eggplant-100 pt-5">
          <label className="flex cursor-pointer items-center gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={isPublic}
              aria-labelledby="playlist-public-label"
              onClick={togglePublic}
              className={`relative h-6 w-11 rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blossom-400 ${isPublic ? "bg-blossom-600" : "bg-eggplant-200"}`}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${isPublic ? "left-5.5" : "left-0.5"}`} />
            </button>
            <span id="playlist-public-label" className="text-sm text-eggplant-800">
              Public: anyone with the link can view it
            </span>
          </label>
          <button
            type="button"
            onClick={remove}
            disabled={busy}
            className="rounded-full px-5 py-2 text-sm font-semibold text-red-600 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-50"
          >
            Delete playlist
          </button>
        </div>
      </div>
    </details>
  );
}
