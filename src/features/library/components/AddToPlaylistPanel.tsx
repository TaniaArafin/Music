"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toTrackRef, type TrackDTO } from "@/features/catalog/types";
import { addTrackToPlaylist, createPlaylistWithTrack, getMyPlaylists, type PlaylistSummary } from "../playlists";
import { SIGN_IN_REQUIRED } from "../schemas";
import { notify } from "../notify";

type Props = {
  track: TrackDTO;
  /** Closes the whole track menu. */
  onDone: () => void;
  onBack: () => void;
};

const item = "block w-full truncate px-4 py-2 text-left text-sm text-eggplant-800 hover:bg-eggplant-50 disabled:opacity-50";

/** The "Add to playlist" view inside the track "..." menu. */
export function AddToPlaylistPanel({ track, onDone, onBack }: Props) {
  const router = useRouter();
  const [playlists, setPlaylists] = useState<PlaylistSummary[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();

  // Load the list fresh every time the panel opens, so new playlists show up.
  useEffect(() => {
    let cancelled = false;
    getMyPlaylists()
      .then((result) => {
        if (cancelled) return;
        if (!result.ok) setLoadError(result.error);
        else if (!result.data.signedIn) router.push("/login");
        else setPlaylists(result.data.playlists);
      })
      .catch(() => !cancelled && setLoadError("Couldn’t load your playlists."));
    return () => {
      cancelled = true;
    };
  }, [router]);

  function finish(result: { ok: true; message: string } | { ok: false; error: string }) {
    if (!result.ok && result.error === SIGN_IN_REQUIRED) {
      router.push("/login");
      return;
    }
    notify(result.ok ? result.message : result.error);
    onDone();
  }

  function add(playlist: PlaylistSummary) {
    startTransition(async () => {
      const result = await addTrackToPlaylist(playlist.id, toTrackRef(track));
      finish(result.ok ? { ok: true, message: `Added to “${result.data.playlistName}”` } : result);
    });
  }

  function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const result = await createPlaylistWithTrack(name, toTrackRef(track));
      finish(result.ok ? { ok: true, message: `Created “${result.data.playlistName}”` } : result);
    });
  }

  return (
    <div aria-busy={pending}>
      <button type="button" role="menuitem" className={`${item} font-semibold`} onClick={onBack}>
        ‹ Add to playlist
      </button>
      <div className="border-t border-eggplant-100" />
      {creating ? (
        <form onSubmit={create} className="space-y-2 px-3 py-2">
          <label htmlFor={`new-playlist-${track.id}`} className="sr-only">
            Playlist name
          </label>
          <input
            id={`new-playlist-${track.id}`}
            autoFocus
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Playlist name"
            className="w-full rounded-lg border border-eggplant-200 px-3 py-1.5 text-sm text-eggplant-900 outline-none focus:border-blossom-400 focus:ring-2 focus:ring-blossom-200"
          />
          <button
            type="submit"
            disabled={pending || name.trim() === ""}
            className="w-full rounded-full bg-blossom-600 py-1.5 text-sm font-semibold text-white hover:bg-blossom-700 disabled:opacity-50"
          >
            {pending ? "Creating…" : "Create and add"}
          </button>
        </form>
      ) : (
        <button type="button" role="menuitem" className={`${item} text-blossom-700`} onClick={() => setCreating(true)}>
          + New playlist
        </button>
      )}
      <div className="max-h-56 overflow-y-auto">
        {loadError && <p className="px-4 py-2 text-sm text-red-600">{loadError}</p>}
        {!playlists && !loadError && <p className="px-4 py-2 text-sm text-eggplant-700">Loading…</p>}
        {playlists?.map((playlist) => (
          <button key={playlist.id} type="button" role="menuitem" disabled={pending} className={item} onClick={() => add(playlist)}>
            {playlist.name}
            <span className="ml-1 text-xs text-eggplant-700">({playlist.trackCount})</span>
          </button>
        ))}
      </div>
    </div>
  );
}
